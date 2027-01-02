  // ================= accounts, cloud saves, chat and ranking (Supabase) =================
  // The local save (SAVE_KEY + persist) stays the only game save. The cloud copy in player_saves is
  // synced on top of it: compare-and-swap on updated_at, so an older device never overwrites a newer save.
  {
    const SB_URL = 'https://kccwtpveezsrgwfnflhf.supabase.co', SB_KEY = 'sb_publishable_oyO2ubBpXo3h1IBB-DPdsQ_gnYaO0Mf';
    const SB_LIB = 'supabase.js';
    const META_KEY = SAVE_KEY + '-cloud', APP_SAVE_VER = 170;
    const RANK_MODES = ['classic', 'timed', 'survival', 'crown', 'rbuild', 'hardcore', 'royale'];
    const NICK_RE = [/^[A-Za-z0-9_]{3,16}$/, /^[А-Яа-яЁё0-9_]{3,16}$/];
    let sb = null, sess = null, canPush = false, pushing = false, pushTimer = null, retryMs = 0, sync = 'guest', pending = null, recoverPending = false, splashOn = true, privacyPending = false;
    let modStatus = null, modStatusBusy = false, modStatusPoll = null, modStatusTick = null, modStatusPromise = null, modLockGuardInstalled = false;
    async function checkPrivacyConsent() {
      if (!sess) return false;
      const { data, error } = await withTimeout(sb.rpc('kapli_has_privacy_consent'), 8000);
      if (error) throw error;
      privacyPending = data !== true;
      if (privacyPending) canPush = false; else { deviceSeen(); recvAlert(); onlineOn(); ageLoad(); }
      return !privacyPending;
    }
    async function acceptPrivacyConsent() {
      if (!sess) throw new Error('Сначала войди в аккаунт');
      const { error } = await withTimeout(sb.rpc('kapli_accept_privacy_policy'), 8000);
      if (error) throw error;
      privacyPending = false; deviceSeen(); onlineOn(); ageLoad();
    }
    // 2.8.1: the profile is loaded before the answer about the policy, so setUser alone never started this: no «в игре», no new messages, no friends' gifts
    function onlineOn() { if (!sess || !Net.uid || FR.timer) return; frStart(); setTimeout(() => pushShowcase(), 3000); }
    // a random mark of this device, so that the owner can be recognised after a forgotten password. The base keeps only its fingerprint, and only once the policy 1.1 is accepted
    // what the request «Забыл пароль» was sent from: a phone, a tablet or a computer (an iPad calls itself a Mac, but has a touch screen)
    const deviceKind = () => { const u = navigator.userAgent, touch = navigator.maxTouchPoints > 1; return /iPad|Tablet/.test(u) || (/Macintosh/.test(u) && touch) || (/Android/.test(u) && !/Mobile/.test(u)) ? 'tablet' : /iPhone|iPod|Android|Mobile/.test(u) ? 'phone' : 'pc'; };
    const DEVICE_KEY = 'kapli3d-device';
    function deviceMark() {
      try {
        let m = localStorage.getItem(DEVICE_KEY);
        if (!/^[0-9a-f]{64}$/.test(m || '')) { m = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem(DEVICE_KEY, m); if (localStorage.getItem(DEVICE_KEY) !== m) return ''; }
        return m;
      } catch (e) { return ''; }
    }
    async function deviceSeen() {
      const uid = sess && sess.user.id; if (!uid || deviceSeen.uid === uid) return; const m = deviceMark(); if (!m) return; deviceSeen.uid = uid;
      try { const { error } = await withTimeout(sb.rpc('kapli_device_seen', { p_mark: m }), 8000); if (error) throw error; }
      catch (e) { if (netErr(e)) deviceSeen.uid = null; }   // no file in the base yet: quietly leave it till the next start
    }
    let meta = {}; try { meta = JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (e) {}
    // ---- talking is open from 14 (sql/057). Kept is only «is talking open», the age and the date of birth are never asked. The first answer stays, the support changes it ----
    const ageKnown = () => { const a = meta.age; return sess && a && a.uid === sess.user.id ? a.open : null; }, ageShut = () => ageKnown() === false;
    function ageKeep(open, sure) { meta.age = { uid: sess.user.id, open, ...(sure ? { sure } : {}) }; saveMeta(); const c = $('chatCard'); if (c && !c.hidden) ageDraw(); }
    async function ageLoad() {   // no file in the base yet: the answer waits on the device and goes there later
      const uid = sess && sess.user.id; if (!uid) return;
      try {
        let { data, error } = await withTimeout(sb.rpc('kapli_age_mine'), 8000); if (error) throw error;
        if (typeof data !== 'boolean' && sess && sess.user.id === uid && ageKnown() !== null) ({ data, error } = await withTimeout(sb.rpc('kapli_age_answer', { p_open: ageKnown() }), 8000)); if (error) throw error;
        if (typeof data === 'boolean' && sess && sess.user.id === uid && data !== ageKnown()) ageKeep(data);
      } catch (e) {}
    }
    // true: may talk. Asks once those who have not answered yet; closed without an answer: nothing changes, it asks again next time
    let ageAsking = null;
    const ageAsk = () => ageAsking = ageAsking || (async () => {
      if (!sess) return true; if (ageKnown() === null) await ageLoad();
      if (ageKnown() === null) {
        let yes = null;
        for (let again = true; again;) {   // «no» closes the talking until the support opens it, so it is asked twice
          again = false; yes = await askBox('Тебе уже есть 14 лет?', '<p>Общий чат, личные сообщения и заявки в друзья открыты с 14 лет. Всё остальное в игре открыто всем.</p><p>Возраст мы не записываем, только открыто ли общение. Ошибёшься в ответе: напиши в поддержку.</p>', 'Да, есть', 'Ещё нет', true);
          if (yes === false) { again = await askBox('Закрыть общение?', '<p>Ты ответил, что тебе ещё нет 14 лет. Чат, личные сообщения и заявки в друзья закроются, потом открыть их сможет только поддержка.</p>', 'Назад к вопросу', 'Да, закрыть', true); if (again === null) yes = null; }
        }
        if (yes === null || !sess) return false; ageKeep(yes, !yes); ageLoad();
      }
      return !ageShut();
    })().finally(() => { ageAsking = null; });
    const AGE_SHUT = 'Общение открыто с 14 лет', AGE_TXT = '<p>Общий чат, личные сообщения и заявки в друзья пока закрыты. Бои, рейтинг, предметы и подарки от друзей работают как обычно.</p>';
    // why it is closed and what to do, not only a line that goes away. A «no» written before 2.10.6 could be a stray Enter: the player may put it right once (sql/070). true: talking is open now
    let ageTelling = false;
    async function ageTell() {
      if (ageTelling || !sess) return false; ageTelling = true; const uid = sess.user.id, mine = () => sess && sess.user.id === uid;
      try {
        let can = false; if (!(meta.age || {}).sure) try { const { data, error } = await withTimeout(sb.rpc('kapli_age_can_again'), 6000); can = !error && data === true; } catch (e) {}
        if (!mine()) return false;
        if (can) {
          if (!await askBox('Тебе уже есть 14 лет?', '<p>Записан ответ «Ещё нет», поэтому чат, личные сообщения и заявки в друзья закрыты. Если это вышло случайно, ответь ещё раз.</p><p>Исправить ответ можно только один раз.</p>', 'Да, есть', 'Ещё нет', true) || !mine()) return false;
          try { const { data, error } = await withTimeout(sb.rpc('kapli_age_again'), 8000); if (error) throw error; if (data === true && mine()) { ageKeep(true); toast('Общение открыто'); return true; } }
          catch (e) { toast('Нет связи. Попробуй ещё раз'); return false; }
        }
        if (await askBox(AGE_SHUT, AGE_TXT, 'Написать в поддержку', 'Закрыть')) supOpen('other');
        return false;
      } finally { ageTelling = false; }
    }
    let ctTab = 'all', ctFrom = 'chat', chatOn = false, sysKeep = null;   // the tab of the chat window, where a private chat was opened from, the general chat is loaded, the request «Забыл пароль» of a guest
    function ageDraw() {   // what stands in the chat window: the messages and the input, the bar of a mute, or the note about 14
      const clan = ctTab !== 'all', shut = ageShut() && !clan, box = $('chatAge');
      $('chatList').hidden = $('chatNote').hidden = shut || clan; $('chatForm').hidden = shut || clan || !!(sess && modStatus && modStatus.active);
      if (shut && !box.firstChild) box.innerHTML = '<b>Общение открыто с 14 лет</b><p>Общий чат, личные сообщения и заявки в друзья пока закрыты. Бои, рейтинг, предметы и подарки от друзей работают как обычно.</p><button class="btn ghost" type="button" data-agesup>Ошибка в ответе?</button>';
      box.hidden = !shut;
    }
    meta.recSent = meta.recSent || {};
    const saveMeta = () => { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    const hashStr = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + ':' + t.length; };
    const localJson = () => { try { return localStorage.getItem(SAVE_KEY) || ''; } catch (e) { return ''; } };
    const summary = j => { try { const o = typeof j === 'string' ? JSON.parse(j) : j; return { lvl: levelInfo(o.xp || 0).level, coins: o.coins || 0, rounds: (o.totals && o.totals.rounds) || 0 }; } catch (e) { return { lvl: 1, coins: 0, rounds: 0 }; } };
    const hasProgress = j => { const m = summary(j); return m.rounds > 0 || m.coins > 0 || m.lvl > 1; };
    const progFp = j => { try { const o = typeof j === 'string' ? JSON.parse(j) : j, T = o.totals || {}, L = a => (a || []).length, sh = o.shards ? Object.values(o.shards).reduce((a, b) => a + b, 0) : 0;
      return [o.xp || 0, o.coins || 0, T.rounds || 0, T.kills || 0, L(o.skins), L(o.fxOwned), L(o.pets), L(o.decor), L(o.ach), L(o.pbg), (o.season || {}).pts || 0, (o.chaos || {}).pts || 0, o.chests || 0, L(o.special), sh, (o.abil && L(o.abil.owned)) || 0, o.hc100k ? 1 : 0, o.badges && o.badges.hc100k || 0].join('|'); } catch (e) { return ''; } };
    const sumTxt = m => `уровень ${m.lvl}, ${m.coins.toLocaleString(KAPLI_LOC)} ◆, раундов: ${m.rounds}`;
    const netErr = e => { const t = String((e && (e.message || e.error_description)) || e || ''); return /fetch|network|timeout|Failed|Load failed/i.test(t); };

    function loadLib() {
      if (window.supabase && window.supabase.createClient) return Promise.resolve();
      if (loadLib.p) return loadLib.p;
      loadLib.p = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = SB_LIB; sc.async = true; sc.onload = () => window.supabase ? res() : rej(new Error('lib')); sc.onerror = () => { loadLib.p = null; rej(new Error('lib')); }; document.head.appendChild(sc); });
      return loadLib.p;
    }
    // the letter's link signs in, then the account's save may restart the page: the window for the new password has to live through that
    const recKeep = v => { try { v ? sessionStorage.setItem('kapliRecover', v) : sessionStorage.removeItem('kapliRecover'); } catch (e) {} }, recKept = () => { try { return !!sess && sessionStorage.getItem('kapliRecover') === sess.user.id; } catch (e) { return false; } };
    async function ensureClient() {
      if (sb) return sb;
      await withTimeout(loadLib(), 9000);
      sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: KAPLI_PLACE.keepLogin, autoRefreshToken: true, detectSessionInUrl: KAPLI_PLACE.keepLogin, storageKey: 'kapli3dtest-auth' } });
      sb.auth.onAuthStateChange((ev, session) => {
        if (ev === 'PASSWORD_RECOVERY') { sess = session; recoverPending = true; recKeep(session.user.id); if (!splashOn) openAccount('recover'); }
        else if (ev === 'SIGNED_OUT') { sess = null; setUser(null); }
        else if (session) sess = session;
      });
      // a place where the sign-in is not kept: it only goes over the game's own reload
      if (KAPLI_PLACE.session) { const s = KAPLI_PLACE.session; KAPLI_PLACE.session = null; try { await withTimeout(sb.auth.setSession(s), 8000); } catch (e) {} }
      return sb;
    }
    KAPLI_PLACE.carry = () => sess ? { access_token: sess.access_token, refresh_token: sess.refresh_token } : null;
    Net.client = ensureClient;   // the room for two (14b-duo.js) talks to the same server
    function setUser(user, nick, publicId) {
      Net.uid = user ? user.id : null; Net.nick = user ? (nick || meta.nick || null) : null;
      Net.shortId = user && publicId != null ? String(publicId).padStart(6, '0') : '';
      Net.email = user ? user.email : '';
      if (user) { setTimeout(() => giftCheck(true), 500); setTimeout(() => syncBadges(), 2500); walletSoon(4000); rwdSoon(6000); setTimeout(coinStart, 4000); setTimeout(roleStart, 5000); }
      if (!user) { canPush = false; setSync('guest'); frStop(); } else { if (!privacyPending) setTimeout(() => pushShowcase(), 3000); if (!privacyPending && Net.uid !== frStart.uid) frStart(); }
      frStart.uid = Net.uid;
      renderChip();
      watchModerationStatus(!!user);
    }
    async function loadProfile() {
      const { data } = await withTimeout(sb.from('player_profiles').select('nickname, public_id').eq('user_id', sess.user.id).maybeSingle(), 8000);
      const nick = data ? data.nickname : (sess.user.user_metadata && sess.user.user_metadata.nickname) || null;
      if (nick) { meta.nick = nick; saveMeta(); }
      setUser(sess.user, nick, data && data.public_id);
    }

    // ---------- personal moderation status ----------
    function ensureModStatusUi() {
      if (!document.getElementById('modStatusStyle')) {
        const style = document.createElement('style');
        style.id = 'modStatusStyle';
        style.textContent = '#modGameLock{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:22px;background:rgba(8,4,18,.97);color:#fff;text-align:center}#modGameLock[hidden]{display:none!important}.mod-game-lock-card{width:min(520px,100%);padding:26px 22px;border:1px solid rgba(255,90,130,.7);border-radius:20px;background:linear-gradient(145deg,#28102d,#100b20);box-shadow:0 18px 70px #000b}.mod-game-lock-title{font-size:1.35rem;font-weight:900;margin-bottom:10px}.mod-game-lock-reason{color:#e8dced;margin:8px 0}.mod-game-lock-clock{font-size:1.5rem;font-weight:900;color:#ff8aa2;font-variant-numeric:tabular-nums;margin-top:14px}';
        document.head.appendChild(style);
      }
      [['chatCard','chatForm','modStatusChat'],['dmCard','dmForm','modStatusDm']].forEach(([cardId,formId,nodeId]) => {
        const form = $(formId);
        if (!form || document.getElementById(nodeId)) return;
        const node = document.createElement('section');
        node.id = nodeId; node.className = 'mod-status'; node.hidden = true;
        node.setAttribute('role', 'status');
        form.parentNode.insertBefore(node, form);   // stands in place of the input: the messages above stay readable
      });
      if (!document.getElementById('modGameLock')) {
        const overlay = document.createElement('section');
        overlay.id = 'modGameLock'; overlay.hidden = true;
        overlay.setAttribute('role', 'alertdialog');
        overlay.setAttribute('aria-modal', 'true');
        document.body.appendChild(overlay);
        // A blocked account must still be able to sign out and switch to another account.
        overlay.addEventListener('click', async e => {
          const btn = e.target.closest('#modLockLogout');
          if (!btn) return;
          btn.disabled = true;
          try { await sb.auth.signOut(); } catch (er) { try { await sb.auth.signOut({ scope: 'local' }); } catch (er2) {} }
          sess = null; canPush = false; modStatus = { active: false }; meta = { recSent: {} }; saveMeta();
          setUser(null); renderModStatus(); openAccount(); renderAll(); toast('Ты вышел из аккаунта');
        });
      }
      if (!modLockGuardInstalled) {
        document.addEventListener('keydown', e => {
          if (sess && modStatus?.active && (modStatus.kind === 'temp_ban' || modStatus.kind === 'ban')) {
            e.preventDefault(); e.stopImmediatePropagation();
          }
        }, true);
        modLockGuardInstalled = true;
      }
    }
    function modEscape(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }
    function modClock(ms) {
      const sec = Math.max(0, Math.ceil(ms / 1000));
      const z = n => String(n).padStart(2, '0'), h = Math.floor(sec / 3600);
      return (h ? h + ':' : '') + z(Math.floor(sec / 60) % 60) + ':' + z(sec % 60);
    }
    function modUnlockAt(value) {
      const date = new Date(value);
      if (!Number.isFinite(date.getTime())) return 'время уточняется';
      return new Intl.DateTimeFormat(KAPLI_LOC, {
        day: 'numeric', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      }).format(date);
    }
    function renderModStatus() {
      ensureModStatusUi();
      const st = modStatus;
      let active = !!(sess && st && st.active), remain = null;
      if (active && st.kind !== 'ban' && !st.unsure) {
        remain = Date.parse(st.ends_at) - Date.now();
        if (!Number.isFinite(remain) || remain <= 0) {
          active = false; modStatus = { active: false }; if (st.kind === 'mute' && (!$('chatCard').hidden || !$('dmCard').hidden)) toast('Можно снова писать');
          if (sess && sb && !modStatusBusy) Promise.resolve().then(refreshModerationStatus);
        }
      }
      const accountBlocked = active && (st.kind === 'temp_ban' || st.kind === 'ban');
      const overlay = document.getElementById('modGameLock');
      if (overlay) {
        overlay.hidden = !accountBlocked;
        if (accountBlocked) {
          const permanent = st.kind === 'ban';
          overlay.innerHTML = '<div class="mod-game-lock-card"><div class="mod-game-lock-title">' +
            (permanent ? '⛔ Аккаунт заблокирован' : '⛔ Временная блокировка аккаунта') +
            '</div><div class="mod-game-lock-reason">Причина: ' + modEscape(st.reason || 'Нарушение правил') +
            '</div><div class="mod-game-lock-reason">Кем выдано: ' + modEscape(st.issuer_role === 'arbiter' ? '⚖️ Арбитр чата' : (st.issuer_role === 'admin' ? '👑 Администратор' : st.issuer_role === 'moderator' ? '🛡️ Модератор' : 'Сотрудник') + (st.issuer_nickname ? ' · ' + st.issuer_nickname : '')) +
            '</div><div>Доступ к игре закрыт до окончания санкции.</div>' +
            (permanent ? '<div class="mod-game-lock-clock">Пожизненный бан</div>' :
              '<div class="mod-game-lock-clock">Разблокировка: ' + modEscape(modUnlockAt(st.ends_at)) + '</div>') +
            '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:16px"><a href="./appeal.html" style="display:inline-block;padding:11px 16px;border:1px solid #a55cae;border-radius:10px;color:#fff;background:#49245e;font-weight:700">📝 Подать апелляцию</a>' +
            '<button type="button" id="modLockLogout" style="padding:11px 16px;border:1px solid #6b5a8f;border-radius:10px;color:#fff;background:#241a3d;font:700 1em inherit;cursor:pointer">🚪 Выйти из аккаунта</button></div>' +
            '</div>';
        }
      }
      ['modStatusChat','modStatusDm'].forEach(id => {
        const node = document.getElementById(id);
        if (!node) return;
        const dm = id === 'modStatusDm', show = active && (dm ? $('dmCard').dataset.system !== '1' : !ageShut() && ctTab === 'all');
        node.hidden = !show; if (dm) $('dmForm').hidden = show || $('dmCard').dataset.system === '1'; else ageDraw();
        if (!show) { node.dataset.k = ''; return; }
        // built once, then only the clock runs: a tap on the button is not lost and nothing is read aloud every second
        const key = [st.kind, st.reason, st.issuer_role, st.issuer_nickname, st.unsure, remain === null].join('|');
        if (node.dataset.k !== key) {
          node.dataset.k = key; const ban = st.kind === 'ban' || st.kind === 'temp_ban';
          const by = st.issuer_role === 'arbiter' ? 'Арбитр чата' : st.issuer_role === 'admin' ? 'Администратор' : st.issuer_role === 'moderator' ? 'Модератор' : '';
          node.innerHTML = `<ui-i n="lock"></ui-i><div class="ms-g"><b>${ban ? 'Аккаунт заблокирован' : 'Писать пока нельзя'}${remain === null ? '' : ' <span class="ms-c" aria-hidden="true"></span>'}</b>` +
            `<small><span>${st.unsure ? 'Узнаём причину и срок' : `Причина: ${modEscape(st.reason || 'Нарушение правил')}`}</span>${by ? ` <span>${by}${st.issuer_nickname ? ' · ' + modEscape(st.issuer_nickname) : ''}</span>` : ''}</small></div><a class="btn ghost" href="./appeal.html">Апелляция</a>`;
        }
        const c = node.querySelector('.ms-c'); if (c) c.textContent = st.kind === 'temp_ban' ? modUnlockAt(st.ends_at) : modClock(remain);
      });
      const locked = active;
      if ($('chatIn')) $('chatIn').disabled = !sess || locked;
      if ($('chatSend')) $('chatSend').disabled = !sess || locked;
      if ($('chatEmojiBtn')) $('chatEmojiBtn').disabled = !sess || locked;
      const dmCanWrite = $('dmCard') && $('dmCard').dataset.canWrite === '1';
      if ($('dmIn')) {
        $('dmIn').disabled = !dmCanWrite || locked;
        $('dmIn').placeholder = locked ? 'Общение временно заблокировано' : dmCanWrite ? 'Сообщение…' : $('dmCard').dataset.system === '1' ? 'Только для чтения' : 'Вы больше не друзья — писать нельзя';
      }
      if ($('dmSend')) $('dmSend').disabled = !dmCanWrite || locked;
    }
    // the server refused a message: the bar comes at once and stays, even if the reason and the time have not arrived yet
    async function modRefused(kind) {
      if (!modStatus?.active) { modStatus = { active: true, kind, unsure: true }; renderModStatus(); }
      if (modStatusPromise) await modStatusPromise; await refreshModerationStatus();
    }
    async function refreshModerationStatus() {
      if (!sess) { modStatus = { active: false }; renderModStatus(); return; }
      if (!sb) return;
      if (modStatusPromise) return modStatusPromise;
      modStatusBusy = true;
      modStatusPromise = (async () => {
        try {
          const { data, error } = await withTimeout(sb.rpc('kapli_mod_my_status'), 7000);
          if (error) throw error;
          modStatus = data && typeof data === 'object' ? data : { active: false };
        } catch (e) {
          if (!modStatus || modStatus.unsure && Date.now() - (modStatus.at = modStatus.at || Date.now()) > 60000) modStatus = { active: false };
        } finally {
          modStatusBusy = false;
          modStatusPromise = null;
          renderModStatus();
        }
      })();
      return modStatusPromise;
    }
    function watchModerationStatus(enabled) {
      clearInterval(modStatusPoll); modStatusPoll = null;
      clearInterval(modStatusTick); modStatusTick = null;
      if (!enabled) {
        modStatus = { active: false };
        renderModStatus();
        return;
      }
      if (!modStatus) modStatus = { active: false };
      ensureModStatusUi();
      refreshModerationStatus();
      modStatusPoll = setInterval(refreshModerationStatus, 10000);
      modStatusTick = setInterval(renderModStatus, 1000);
    }

    // ---------- sync status shown in the menu chip and the account window ----------
    const SYNC_TXT = { guest: ['', 'Профиль · войти или создать аккаунт'], ok: ['ok', '☁ Сохранено в облаке'], pending: ['', '☁ Изменения скоро отправятся'], busy: ['', '☁ Синхронизация…'],
      err: ['warn', '⚠ Нет связи — прогресс сохранён на устройстве'], wait: ['warn', '⚠ Нужно выбрать сохранение'], priv: ['warn', '⚠ Прими новую политику'], newer: ['err', '⚠ Сохранение из новой версии — обнови игру'], off: ['warn', 'Офлайн — прогресс на устройстве'] };
    function setSync(st) { sync = st; renderChip(); }
    function renderChip() {
      const t = SYNC_TXT[sess ? (privacyPending && sync === 'guest' ? 'priv' : sync) : (sync === 'off' ? 'off' : 'guest')] || SYNC_TXT.guest;
      $('acctName').textContent = sess ? (keepN(Net.nick) || 'Аккаунт') : 'Гость';
      $('acctSync').textContent = t[1]; $('acctSync').className = t[0];
      if (!$('accountCard').hidden && !$('acctUser').hidden) $('auSync').textContent = t[1];
    }

    // ---------- cloud save ----------
    function linkTo(uid, cloudAt, hash) { meta.uid = uid; meta.cloudAt = cloudAt; meta.hash = hash || null; meta.fp = hash ? progFp(localJson()) : null; saveMeta(); }
    function backupLocal(tag) { try { localStorage.setItem(SAVE_KEY + '-backup', JSON.stringify({ at: new Date().toISOString(), tag, save: localJson() })); } catch (e) {} }
    function applyCloud(row) {
      backupLocal('before-cloud');
      const json = JSON.stringify(row.save_data);
      try { localStorage.setItem(SAVE_KEY, json); } catch (e) { return; }
      linkTo(sess.user.id, row.updated_at, hashStr(json));
      try { sessionStorage.setItem('kapliFast', '1'); } catch (e) {}
      kapliReload();
    }
    // 2.8.1: a season that ended while the game was closed is paid at the start, before the cloud is read. If this device had nothing new of its own,
    // that payment is not «progress of this device»: the account's save is taken (it was paid on another device or will be paid after the reload)
    const bootFp = progFp(save), bootClean = !!meta.fp && progFp(seasonRaw) === meta.fp;
    async function fetchCloud() {
      const { data, error } = await withTimeout(sb.from('player_saves').select('save_data, updated_at, save_version').eq('user_id', sess.user.id).maybeSingle(), 10000);
      if (error) throw error;
      return data;
    }
    // decides what to do with the local and the cloud save; never merges and never overwrites silently
    async function resolveCloud() {
      if (privacyPending) { canPush = false; return 'warn'; }
      canPush = false; pending = null;
      const uid = sess.user.id, row = await fetchCloud(), lj = localJson(), lh = hashStr(lj);
      // «dirty» = this device earned something since the last sync; changes the game makes by itself on start do not count (they caused false «which save?» questions)
      const mine = meta.uid === uid, dirty = mine && lh !== meta.hash && (!meta.fp || progFp(lj) !== meta.fp);
      if (!row) {
        if (mine || !hasProgress(lj)) { linkTo(uid, null, null); canPush = true; await pushNow(); return 'ok'; }
        pending = { kind: 'transfer' }; setSync('wait'); return 'choice';
      }
      if ((row.save_version || 0) > APP_SAVE_VER) { setSync('newer'); return 'warn'; }
      if (mine && row.updated_at === meta.cloudAt) { canPush = true; if (dirty) schedulePush(1500); else setSync('ok'); return 'ok'; }
      if (hashStr(JSON.stringify(row.save_data)) === lh) { linkTo(uid, row.updated_at, lh); canPush = true; setSync('ok'); return 'ok'; }
      if ((mine && (!dirty || (bootClean && progFp(lj) === bootFp))) || !hasProgress(lj)) { applyCloud(row); return 'reload'; }
      pending = { kind: 'conflict', row }; setSync('wait'); return 'choice';
    }
    function showChoice() {
      if (!pending) return;
      const loc = summary(localJson());
      if (pending.kind === 'transfer') {
        tutModal('Перенести прогресс в аккаунт?', `<p>В аккаунте <b>${escHtml(keepN(Net.nick) || '')}</b> ещё нет сохранения.</p><p>На этом устройстве: <b>${sumTxt(loc)}</b>.</p><p>Перенести этот прогресс в аккаунт? Тогда он будет доступен и на других устройствах.</p>`,
          [['syncTransfer', 'Перенести в аккаунт', 'btn'], ['syncFresh', 'Начать аккаунт с нуля', 'btn ghost']]);
      } else {
        const cl = summary(pending.row.save_data), when = new Date(pending.row.updated_at).toLocaleString(KAPLI_LOC, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
        tutModal('Какой прогресс оставить?', `<p>В аккаунте уже есть сохранение (${when}): <b>${sumTxt(cl)}</b>.</p><p>На этом устройстве: <b>${sumTxt(loc)}</b>.</p><p>Сохранения не объединяются. Тот прогресс, который ты не выберешь, останется копией на этом устройстве.</p>`,
          [['syncUseCloud', 'Прогресс аккаунта', 'btn'], ['syncUseLocal', 'Прогресс этого устройства', 'btn ghost']]);
      }
    }
    $('tutModal').addEventListener('click', async e => {
      const id = e.target.id; if (!/^sync/.test(id) || !pending) return;
      const p = pending; $('tutModal').hidden = true;
      if (id === 'syncTransfer') { linkTo(sess.user.id, null, null); pending = null; canPush = true; await pushNow(); syncBests(); toast('Прогресс перенесён в аккаунт'); if (recoverPending) openAccount('recover'); }
      else if (id === 'syncFresh') {
        backupLocal('guest-before-fresh-account');
        const base = SEASON_BASE, k = Math.max(0, Math.floor((Date.now() - base) / SEASON_LEN)), kc = Math.max(0, Math.floor((Date.now() - CHAOS_BASE) / CHAOS_LEN));
        try { localStorage.setItem(SAVE_KEY, JSON.stringify({ settings: save.settings, seasonEpoch: base + k * SEASON_LEN, chaosEpoch: CHAOS_BASE + kc * CHAOS_LEN, tutSeen: true, tourSeen: true, newsSeen: save.newsSeen })); } catch (er) {}
        linkTo(sess.user.id, null, null); try { sessionStorage.setItem('kapliFast', '1'); } catch (er) {} kapliReload();
      }
      else if (id === 'syncUseCloud') applyCloud(p.row);
      else if (id === 'syncUseLocal') {
        try { localStorage.setItem(SAVE_KEY + '-cloud-backup', JSON.stringify({ at: p.row.updated_at, save: p.row.save_data })); } catch (er) {}
        linkTo(sess.user.id, p.row.updated_at, null); pending = null; canPush = true; await pushNow(); syncBests(); toast('Прогресс устройства сохранён в аккаунт'); if (recoverPending) openAccount('recover');
      }
    });
    function schedulePush(ms) { clearTimeout(pushTimer); pushTimer = setTimeout(pushNow, ms); }
    async function pushNow() {
      clearTimeout(pushTimer);
      if (!sb || !sess || privacyPending || !canPush || pushing || tabLost) return;
      const json = localJson(); if (!json) return;
      const h = hashStr(json); if (h === meta.hash) { setSync('ok'); return; }
      pushing = true; setSync('busy');
      try {
        const body = { save_data: JSON.parse(json), save_version: APP_SAVE_VER, updated_at: new Date().toISOString() };
        const q = meta.cloudAt
          ? sb.from('player_saves').update(body).eq('user_id', sess.user.id).eq('updated_at', meta.cloudAt).select('updated_at')
          : sb.from('player_saves').insert({ user_id: sess.user.id, ...body }).select('updated_at');
        const { data, error } = await withTimeout(q, 12000);
        if (error && error.code !== '23505') throw error;
        if (error || !data || !data.length) {   // the cloud save changed on another device: ask instead of overwriting
          pushing = false; const r = await resolveCloud(); if (r === 'choice' && !splashOn) showChoice(); return;
        }
        meta.cloudAt = data[0].updated_at; meta.hash = h; meta.fp = progFp(json); saveMeta(); retryMs = 0; setSync('ok');
      } catch (e) {
        setSync('err'); retryMs = Math.min(300000, retryMs ? retryMs * 2 : 20000); schedulePush(retryMs);
      } finally { pushing = false; }
      if (hashStr(localJson()) !== meta.hash && canPush && sync === 'ok') schedulePush(4000);
    }
    persistHook = () => { if (sess && canPush) { if (sync !== 'busy') setSync('pending'); schedulePush(8000); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden && sess && canPush) pushNow(); else if (!document.hidden) recheckCloud(); });
    let recheckAt = 0;
    async function recheckCloud() {
      if (!sess || !canPush || pushing || running || splashOn || tabLost || Date.now() - recheckAt < 20000) return;
      recheckAt = Date.now();
      try { const row = await fetchCloud(); if (!row || row.updated_at === meta.cloudAt) return;
        const r = await resolveCloud(); if (r === 'choice') showChoice(); } catch (e) { KapliErr.log(e, 'cloud-recheck'); }
    }
    addEventListener('online', async () => { if (!sess) return; if (!canPush && !pending) { try { const r = await resolveCloud(); if (r === 'choice') showChoice(); } catch (e) { setSync('err'); } } else pushNow(); });
    addEventListener('offline', () => { if (sess) setSync('err'); });

    // ---------- records ----------
    let recDetOffUntil = 0;   // RECORDS-DETAILS-MIGRATION.sql not run yet: records go the old way, without a report
    // 2.7.6: a record's report is kept with the save until the record has really reached the server — a record sent later
    // (no connection or no sign-in at the end of the round) goes with its report too; «no such function» is only remembered for 5 minutes
    async function submitRecord(m, score, det) {
      if (det && RANK_MODES.includes(m)) { save.recDet = { ...(save.recDet || {}), [m]: det }; persist(); }
      det = det || ((save.recDet || {})[m] && save.recDet[m].s === Math.round(score) ? save.recDet[m] : null);
      if (!sb || !sess || privacyPending || !RANK_MODES.includes(m) || !(score > 0)) return false;
      let res = null;
      if (det && Date.now() > recDetOffUntil) {
        res = await sb.rpc('kapli_submit_record_d', { p_mode: m, p_score: Math.round(score), p_details: det }).then(r => r, e => ({ error: e }));
        if (res.error && /PGRST202|could not find the function|kapli_submit_record_d/i.test(`${res.error.code} ${res.error.message}`)) { recDetOffUntil = Date.now() + 5 * 60000; res = null; }
      }
      if (!res) res = await sb.rpc('kapli_submit_record', { p_mode: m, p_score: Math.round(score) }).then(r => r, e => ({ error: e }));
      const { error } = res;
      if (!error) { meta.recSent[m] = score; saveMeta(); if (save.recDet && save.recDet[m] && save.recDet[m].s === Math.round(score)) { delete save.recDet[m]; persist(); } return true; }
      return false;
    }
    // Duo online ratings are submitted only by the authoritative Cloudflare room server.
    async function syncBests() { for (const m of RANK_MODES) { const v = save.bests[m] || 0; if (v > 0 && meta.recSent[m] !== v) await submitRecord(m, v); } }

    // ---------- launch screen ----------
    const STEPS = [['net', 'Подключение'], ['acct', 'Аккаунт'], ['save', 'Сохранение'], ['arena', 'Арена']];
    $('spSteps').innerHTML = STEPS.map(([k, t]) => `<li data-st="${k}"><i></i><span>${t}</span></li>`).join('');
    function step(k, st, msg) { const li = $('spSteps').querySelector(`[data-st="${k}"]`); if (li) li.className = st; if (msg) $('spStatus').textContent = msg; }
    async function prepare() {
      let result = null;
      step('net', 'run', 'Подключение…');
      if (navigator.onLine === false) { step('net', 'warn'); step('acct', 'skip'); step('save', 'ok', 'Нет интернета — играем с сохранением на устройстве'); setSync('off'); }
      else {
        try {
          await ensureClient(); step('net', 'ok');
          step('acct', 'run', 'Проверка аккаунта…');
          const { data } = await withTimeout(sb.auth.getSession(), 8000); sess = data.session; if (recKept()) recoverPending = true;
          if (sess) {
            privacyPending = true; canPush = false;
            await loadProfile().catch(() => setUser(sess.user, meta.nick));
            await refreshModerationStatus();
            if (modStatus?.active && (modStatus.kind === 'temp_ban' || modStatus.kind === 'ban')) {
              step('acct', 'warn', modStatus.kind === 'ban' ? 'Аккаунт заблокирован' : 'Временная блокировка аккаунта');
              step('save', 'warn', 'Доступ к игре закрыт до окончания санкции');
              return 'account_blocked';
            }
            step('acct', 'ok');
            let consentOk = false;
            try { consentOk = await checkPrivacyConsent(); } catch (e) { privacyPending = true; canPush = false; }
            if (consentOk) {
              step('save', 'run', 'Загрузка сохранения…');
              try { result = await resolveCloud(); step('save', result === 'warn' ? 'warn' : 'ok'); if (result === 'ok') syncBests(); }
              catch (e) { step('save', 'warn', 'Облако не ответило — прогресс сохранён на устройстве'); setSync('err'); }
            } else { step('save', 'warn', 'Нужно подтвердить актуальную Политику конфиденциальности'); }
          } else { step('acct', 'skip'); step('save', 'ok', 'Гость — сохранение на устройстве'); }
        } catch (e) { step('net', 'warn'); step('acct', 'skip'); step('save', 'ok', 'Сервер недоступен — играем с сохранением на устройстве'); setSync('off'); }
      }
      if (result === 'reload') return result;
      step('arena', 'run', 'Подготовка арены…');
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      step('arena', 'ok', result === 'choice' ? 'Нужно выбрать сохранение' : 'Готово');
      return result;
    }
    // Three drops run along the raven's ring, fly off it and land exactly on the drops over the game's name. Transform and opacity only: smooth while the game loads.
    function flyDrops() {
      const em = $('spEm').getBoundingClientRect(), cx = em.left + em.width * .5, cy = em.top + em.height * .452, R = em.width * .436, H = R * 1.36;
      const ends = [...$('spTitle').querySelectorAll('.sp-drops i')].map(i => { const r = i.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const on = deg => { const a = deg * Math.PI / 180; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
      return [-150, -30, 90].map((from, n) => {
        const f = [], add = (x, y, o, s) => f.push({ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s})`, opacity: o });
        for (let i = 0; i <= 10; i++) { const t = i / 10, [x, y] = on(from + 100 * t * t); add(x, y, Math.min(1, t * 4), .4 + .6 * Math.min(1, t * 2.5)); }
        const a = (from + 100) * Math.PI / 180, A = on(from + 100), B = [A[0] - Math.sin(a) * H, A[1] + Math.cos(a) * H], D = ends[n], C = [D[0], D[1] - 40];
        for (let i = 1; i <= 10; i++) { const t = i / 10, e = t * (2 - t), q = 1 - e, p = k => q * q * q * A[k] + 3 * q * q * e * B[k] + 3 * q * e * e * C[k] + e * e * e * D[k]; add(p(0), p(1), 1, 1); }
        const el = document.createElement('i'); el.className = 'sp-fly d' + (n + 1); $('splash').append(el);
        el.animate(f, { duration: 1750, fill: 'both' }); return el;
      });
    }
    // the place keeps its own copy of the progress and it differs from this device: the player chooses
    function placeAsk() {
      const c = KAPLI_PLACE.pending; if (!c) return; if (pending) { whenFree(placeAsk, 0); return; }
      const [title, there, here, a, b] = KAPLI_PLACE.ask;
      tutModal(title, `<p>${there}: <b>${sumTxt(summary(c.save))}</b>.</p><p>${here}: <b>${sumTxt(summary(localJson()))}</b>.</p><p>Сохранения не объединяются. Тот прогресс, который ты не выберешь, останется копией на этом устройстве.</p>`, [['plcThere', a, 'btn'], ['plcHere', b, 'btn ghost']]);
    }
    $('tutModal').addEventListener('click', e => { const id = e.target.id; if (id !== 'plcThere' && id !== 'plcHere') return; $('tutModal').hidden = true; if (id === 'plcHere') { persist(); toast('Остаётся прогресс этого устройства'); } KAPLI_PLACE.choose(id === 'plcThere'); });
    KAPLI_PLACE.onask = () => whenFree(placeAsk, 0); if (KAPLI_PLACE.pending) KAPLI_PLACE.onask();

    async function boot() {
      let fast = false; try { fast = sessionStorage.getItem('kapliFast') === '1'; sessionStorage.removeItem('kapliFast'); } catch (e) {}
      const sp = $('splash'), logo = $('spLogo'), title = $('spTitle');
      let skip = false, wake = null; const nap = ms => new Promise(r => { wake = r; setTimeout(r, ms); });
      $('spSkip').addEventListener('click', () => { skip = true; if (wake) wake(); });
      const prep = prepare();
      while (document.querySelector('.lang-pick')) await sleep(120);   // the very first launch: the logo plays after the language is chosen, not under it
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let flying = null;
      if (!fast) {
        setTimeout(() => { $('spSkip').hidden = !logo.isConnected || logo.hidden || logo.classList.contains('off'); }, 900);
        await Promise.race([Promise.all([...logo.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), sleep(1500)]);   // the parts of the logo appear together
        if (!skip) {
          title.classList.toggle('fly', !calm); logo.classList.add('on');
          await nap(1850);
          if (!skip && !calm) flying = flyDrops();
          if (!skip) await nap(900);
        }
        logo.classList.add('off');
      }
      $('spSkip').hidden = true;
      const settle = () => { title.classList.remove('fly'); logo.hidden = true; if (flying) flying.forEach(e => e.remove()); flying = null; };
      if (skip || !flying) settle();
      title.classList.add('on'); title.setAttribute('aria-hidden', 'false');
      const landed = flying ? sleep(860).then(settle) : null;
      const r = await Promise.race([prep, sleep(30000).then(() => 'slow')]);
      if (r === 'reload') return;   // the page reloads with the cloud save
      if (landed) { await landed; await sleep(500); } else await sleep(fast ? 150 : 600);
      sp.classList.add('out'); splashOn = false;
      setTimeout(() => { sp.hidden = true; }, 650);
      if (!pending) RoundKeep.restore();
      if (pending) showChoice(); else if (recoverPending) openAccount('recover'); else if (privacyPending) openAccount('privacy'); else recvStart().then(supStart);
      if (!document.querySelector('.modal:not([hidden])') && !$('menuCard').hidden) $('startBtn').focus();   // an open window keeps its own focus
    }

    // ---------- account window ----------
    let av = 'login', busy = false;
    const msg = (t, ok) => { $('acctMsg').textContent = t || ''; $('acctMsg').className = 'acct-msg' + (t ? (ok ? ' ok' : ' err') : ''); };
    // the eye in a password field: shown only while the player wants it, hidden again when the form is sent or changed
    const pwShow = (b, on) => { const i = b.parentNode.querySelector('input'), t = on ? 'Скрыть пароль' : 'Показать пароль'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', t); b.title = t; }, pwHide = () => document.querySelectorAll('.pw-eye[aria-pressed="true"]').forEach(b => pwShow(b, false));
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.pw-eye'); if (b) { e.preventDefault(); pwShow(b, b.getAttribute('aria-pressed') !== 'true'); } });
    document.addEventListener('submit', pwHide, true); document.addEventListener('visibilitychange', () => { if (document.hidden) pwHide(); });
    let ageReg = null; const agePick = v => { ageReg = v; $('ageWrap').querySelectorAll('[data-age]').forEach(b => b.setAttribute('aria-checked', String(v !== null && (b.dataset.age === '1') === v))); };
    $('ageWrap').addEventListener('click', e => { const b = e.target.closest('[data-age]'); if (b) { agePick(b.dataset.age === '1'); msg(''); } });
    function setView(v) {
      av = v; msg(''); pwHide();
      document.querySelectorAll('[data-av]').forEach(b => b.setAttribute('aria-checked', b.dataset.av === v));
      $('fNickWrap').hidden = $('fPassHint').hidden = $('fEmailHint').hidden = v !== 'reg';
      $('privacyConsentWrap').hidden = $('ageWrap').hidden = v !== 'reg'; if (v !== 'reg') agePick(null); $('privacyConsent').required = v === 'reg';
      if (v !== 'reg') $('privacyConsent').checked = false;
      $('fPass').autocomplete = v === 'reg' ? 'new-password' : 'current-password';
      $('acctSubmit').textContent = v === 'reg' ? 'Создать аккаунт' : 'Войти';
      $('acctForgot').hidden = v === 'reg';
    }
    let acctRet = 'menuCard', recMail = false;   // recMail: opened by the link from a letter, the old password is not asked
    function openAccount(view, ret) {
      if (ret) acctRet = ret; else if ($('accountCard').hidden) acctRet = 'menuCard';
      showCard('accountCard');
      const rec = view === 'recover' && sess, privacy = view === 'privacy' && sess;
      $('acctPrivacy').hidden = !privacy; $('acctRecover').hidden = !rec; $('acctGuest').hidden = !!(sess || rec || privacy); $('acctUser').hidden = !sess || rec || privacy;
      if (sess && !rec) { $('auNick').textContent = keepN(Net.nick) || 'Без ника'; $('auId').textContent = Net.shortId; $('auEmail').textContent = Net.email || ''; renderChip(); $('auDelConfirm').hidden = true; $('auDelete').hidden = false; $('wordForm').hidden = true; }
      if (!sess) { setView(view === 'reg' ? 'reg' : 'login'); $('acctPlace').innerHTML = placeLine(KAPLI_PLACE.save(), 'save'); }
      if (privacy) $('privacyExistingAccept').focus(); else if (rec) { recMail = recoverPending; recoverPending = false; $('recOldRow').hidden = $('recForgot').hidden = recMail; $('recOld').value = $('recPass').value = ''; $('recMsg').textContent = ''; $(recMail ? 'recPass' : 'recOld').focus(); } else $('acctBack').focus();
    }
    const ERR = [
      [/invalid login credentials|invalid_credentials/i, 'Неверный Email или пароль'],
      [/already registered|user_already_exists|already been registered/i, 'Этот Email уже зарегистрирован — попробуй войти'],
      [/password should be at least|weak_password|weak password/i, 'Пароль слишком простой: не короче 6 символов'],
      [/unable to validate email|invalid email|email_address_invalid|invalid format/i, 'Неверный формат Email'],
      [/email not confirmed|email_not_confirmed/i, 'Email не подтверждён — открой ссылку из письма'],
      [/database error saving new user|unexpected_failure/i, 'Ник недопустим или уже занят — выбери другой'],
      [/rate limit|over_email_send_rate_limit|too many/i, 'Слишком много попыток — подожди немного'],
      [/same_password|should be different/i, 'Новый пароль должен отличаться от старого'],
    ];
    const errText = e => { const t = String((e && (e.code || '') + ' ' + (e.message || '')) || e); if (netErr(e)) return 'Нет связи с сервером — проверь интернет'; const f = ERR.find(([re]) => re.test(t)); return f ? f[1] : 'Не получилось: ' + (e && e.message || 'ошибка'); };
    const NICK_ST = { length: 'Ник — от 3 до 16 символов', format: 'Только буквы одного алфавита (латиница или кириллица), цифры и «_»', reserved: 'Такой ник зарезервирован — выбери другой', forbidden: 'Ник содержит недопустимые слова', taken: 'Этот ник уже занят' };
    // quick check in the browser (the server repeats it with the full word list): look-alike letters and digits are folded first
    const NICK_FOLD = { 'а': 'a', 'в': 'b', 'е': 'e', 'ё': 'e', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'и': 'i', 'й': 'i', 'u': 'i', '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', 'l': 'i', '_': '' };
    const NICK_RESERVED = ['admin', 'админ', 'moderator', 'модератор', 'support', 'поддержка', 'саппорт', 'system', 'система', 'developer', 'разработчик', 'official', 'официальн', 'hugin', 'хугин'];
    const nickFold = n => [...n.toLowerCase()].map(ch => NICK_FOLD[ch] ?? ch).join('').replace(/(.)\1+/g, '$1');
    function nickLocal(n) {
      if (n.length < 3 || n.length > 16) return 'length';
      if (!NICK_RE.some(re => re.test(n))) return 'format';
      const f = nickFold(n); return NICK_RESERVED.some(w => f.includes(nickFold(w))) || /^(mod|dev|root|gm|bot|owner)$/.test(f) ? 'reserved' : null;
    }
    $('fNick').addEventListener('input', () => { const n = $('fNick').value.trim(), st = n ? nickLocal(n) : null; $('fNickHint').textContent = st ? NICK_ST[st] : '3–16 символов: латиница или кириллица (не вместе), цифры и «_». Изменить ник потом нельзя.'; $('fNickHint').className = st ? 'err' : ''; });
    document.querySelectorAll('[data-av]').forEach(b => b.addEventListener('click', () => setView(b.dataset.av)));
    $('acctForgot').addEventListener('click', () => recvOpen());
    async function afterSignIn() {
      privacyPending = true; canPush = false;
      await loadProfile().catch(() => setUser(sess.user, meta.nick));
      try {
        if (!(await checkPrivacyConsent())) { openAccount('privacy'); renderAll(); return; }
      } catch (e) { privacyPending = true; canPush = false; openAccount('privacy'); $('privacyExistingMsg').textContent = 'Не удалось проверить согласие. Проверь интернет и попробуй ещё раз.'; renderAll(); return; }
      openAccount();
      try { const r = await resolveCloud(); if (r === 'choice') showChoice(); else if (r === 'ok') syncBests(); }
      catch (e) { setSync('err'); toast('Облако не ответило — прогресс сохранён на устройстве'); }
      renderAll();
    }
    $('acctForm').addEventListener('submit', async e => {
      e.preventDefault(); if (busy) return;
      if (av === 'reg' && !$('privacyConsent').checked) return msg('Для регистрации необходимо принять Политику конфиденциальности');
      const email = $('fEmail').value.trim(), pass = $('fPass').value, nick = $('fNick').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return msg('Введи корректный Email');
      if (pass.length < 6) return msg('Пароль — не короче 6 символов');
      if (av === 'reg' && ageReg === null) return msg('Ответь, есть ли тебе 14 лет');
      if (av === 'reg') { const st = nickLocal(nick); if (st) return msg(NICK_ST[st]); }
      busy = true; $('acctSubmit').disabled = true; msg('Подожди…', true);
      try {
        await ensureClient();
        if (av === 'reg') {
          const chk = await sb.rpc('kapli_nick_status', { p_nick: nick });
          if (!chk.error && chk.data !== 'ok') throw { message: NICK_ST[chk.data] || 'Ник недопустим', nick: true };
          const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: {
            nickname: nick,
            privacy_policy_accepted: true,
            privacy_policy_version: '1.1',
            privacy_policy_accepted_at: new Date().toISOString()
          } } });
          if (error) throw error;
          if (data.user && data.user.identities && !data.user.identities.length) throw { message: 'already registered' };
          if (!data.session) { msg('Аккаунт создан. Подтверди Email по ссылке из письма и войди', true); setView('login'); }
          else { sess = data.session; meta.nick = nick; ageKeep(ageReg); $('fPass').value = ''; await acceptPrivacyConsent(); await afterSignIn(); toast(`Аккаунт «${nick}» создан`); }
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
          if (error) throw error;
          sess = data.session; $('fPass').value = ''; await afterSignIn(); toast(`Вход выполнен: ${Net.nick || email}`);
        }
      } catch (er) { msg(er && er.nick ? er.message : errText(er)); }
      finally { busy = false; $('acctSubmit').disabled = false; }
    });
    $('privacyExistingAccept').addEventListener('click', async () => {
      const check = $('privacyExistingConsent'), out = $('privacyExistingMsg'), btn = $('privacyExistingAccept');
      if (!check.checked) { out.textContent = 'Поставь отметку о согласии, чтобы продолжить.'; out.className = 'acct-msg err'; return; }
      btn.disabled = true; out.textContent = 'Сохраняем подтверждение…'; out.className = 'acct-msg';
      try {
        await acceptPrivacyConsent();
        out.textContent = 'Согласие сохранено.'; out.className = 'acct-msg ok';
        await loadProfile().catch(() => setUser(sess.user, meta.nick));
        openAccount();
        try { const r = await resolveCloud(); if (r === 'choice') showChoice(); else if (r === 'ok') syncBests(); }
        catch (e) { setSync('err'); toast('Облако не ответило — прогресс остался на устройстве'); }
        renderAll(); toast('Политика конфиденциальности принята');
      } catch (e) { out.textContent = errText(e); out.className = 'acct-msg err'; }
      finally { btn.disabled = false; }
    });
    $('privacyExistingLogout').addEventListener('click', async () => {
      try { await sb.auth.signOut(); } catch (e) { try { await sb.auth.signOut({ scope: 'local' }); } catch (er) {} }
      sess = null; privacyPending = false; canPush = false; meta = { recSent: {} }; saveMeta(); setUser(null); openAccount(); renderAll();
    });
    // whoever holds an unlocked phone must not take the account over: the password in use is asked first. A separate request, so the current sign-in stays as it is
    async function passRight(pass) {
      const r = await withTimeout(fetch(SB_URL + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ email: sess.user.email, password: pass }) }), 12000);
      if (r.ok) return true;
      const e = await r.json().catch(() => ({})), t = `${e.error_code || e.code || ''} ${e.msg || e.message || e.error_description || ''}`;
      if (/invalid_credentials|invalid login/i.test(t)) return false;
      throw { code: r.status === 429 ? 'rate limit' : '', message: t.trim() || String(r.status) };
    }
    $('recForgot').addEventListener('click', () => recvOpen());
    $('recForm').addEventListener('submit', async e => {
      e.preventDefault(); if (busy) return; const p = $('recPass').value;
      const old = $('recOld').value, no = (t, f) => { $('recMsg').textContent = t; $('recMsg').className = 'acct-msg err'; $(f).focus(); };
      if (!recMail && !old) return no('Введи нынешний пароль', 'recOld');
      if (p.length < 6) return no('Пароль — не короче 6 символов', 'recPass');
      if (!recMail && old === p) return no('Новый пароль должен отличаться от старого', 'recPass');
      busy = true; $('recSubmit').disabled = true; $('recMsg').textContent = '';
      try { if (!recMail && !await passRight(old)) { no('Нынешний пароль неверный', 'recOld'); return; }
        const { error } = await sb.auth.updateUser({ password: p }); if (error) throw error; recKeep(); $('recPass').value = $('recOld').value = ''; try { await sb.auth.signOut({ scope: 'others' }); } catch (e2) {} toast('Пароль изменён. На других телефонах нужно войти заново'); openAccount(); }
      catch (er) { $('recMsg').textContent = errText(er); $('recMsg').className = 'acct-msg err'; }
      finally { busy = false; $('recSubmit').disabled = false; }
    });
    // ---------- «Забыл пароль»: a request to the administration, answered by the Keeper of accounts (sql/051, server/kapli-recover) ----------
    // The random key of the request stays in this browser: with it a guest reads the answers and sets the new password without signing in
    const RECV_KEY = 'kapli3d-recover';
    const RECV_TXT = {
      got: 'Заявка принята. Проверяем вручную, это может занять несколько дней.',
      taken: 'Заявку взяли в работу. Решение придёт сюда же.', closed: 'Заявка закрыта. Если новый пароль ещё нужен, отправь новую.',
      ask_word: 'Нужно ещё одно подтверждение. Напиши секретное слово. Если не помнишь его, ответь своими словами.',
      ask_friend: 'Нужно ещё одно подтверждение. Напиши ник друга из игры, который подтвердит, что это ты.',
      approved: 'Заявка одобрена. Придумай новый пароль, на это есть 7 дней.',
      denied: 'Мы не смогли подтвердить, что аккаунт твой, поэтому пароль остался прежним. Вспомнишь секретное слово или найдёшь свой телефон — отправь новую заявку.',
      done: 'Пароль изменён. Теперь войди с новым паролем.', word: 'Секретное слово отправлено',
    };
    const RECV_ST = { new: ['Ждёт проверки', ''], work: ['В работе', 'y'], ask: ['Нужен ответ', 'y'], approved: ['Одобрена', 'g'], denied: ['Отказ', 'r'], done: ['Пароль изменён', 'g'], cancelled: ['Закрыта', ''], expired: ['Срок вышел', 'r'] };
    let recvBusy = false, recvAlertId = 0, recvWord = true;
    const recvGet = () => { try { const o = JSON.parse(localStorage.getItem(RECV_KEY)); return o && /^[0-9a-f]{64}$/.test(o.k) ? o : null; } catch (e) { return null; } };
    const recvSave = o => { try { if (o) localStorage.setItem(RECV_KEY, JSON.stringify(o)); else localStorage.removeItem(RECV_KEY); return !o || !!recvGet(); } catch (e) { return false; } };
    const recvErr = e => /PGRST202|could not find the function/i.test(((e && e.code) || '') + ' ' + ((e && e.message) || '')) ? 'Заявки ещё не включены на сервере' : errText(e);
    async function recvRpc(name, args) { await ensureClient(); const { data, error } = await withTimeout(sb.rpc(name, args), 10000); if (error) throw error; return data; }
    const recvMsg = (t, ok) => { const m = $('recvMsg'); if (m) { m.textContent = t || ''; m.className = 'acct-msg' + (t ? (ok ? ' ok' : ' err') : ''); } };
    const recvShow = (h, small) => { $('recvBody').parentNode.classList.toggle('small', !!small); $('recvBody').innerHTML = h; $('recvModal').hidden = false; };
    function recvClose() { $('recvModal').hidden = true; $('recvBody').textContent = ''; if (!$('accountCard').hidden && !$('acctGuest').hidden) $('acctForgot').focus(); }
    const recvAsk = async (f, btn) => { if (recvBusy) return; recvBusy = true; if (btn) btn.disabled = true; try { await f(); } catch (e) { recvMsg(recvErr(e)); } finally { recvBusy = false; if (btn) btn.disabled = false; } };

    // a name in Telegram and nothing else: we do not collect phone numbers
    const TG_RE = /^@[A-Za-z][A-Za-z0-9_]{4,31}$/, TG_BAD = 'Нужно имя в Telegram, например @player. Номер телефона не пиши';
    const tgName = v => { v = v.trim().replace(/^(https?:\/\/)?(t\.me\/)?@?/i, ''); return v ? '@' + v : ''; };
    function recvForm() {
      recvShow(`<h2>Забыл пароль</h2><form class="acct-form recv-two" id="recvForm" novalidate><div class="recv-col">
        <label>Ник<input id="rvNick" maxlength="16" autocapitalize="off" spellcheck="false"></label>
        <label>Почта при регистрации<input id="rvMail" type="email" maxlength="254" autocomplete="email" autocapitalize="off" spellcheck="false"></label>
        <label>Секретное слово, если помнишь<input id="rvWord" type="password" maxlength="40" autocomplete="off"></label>
        <label>Telegram для связи, если хочешь<input id="rvTg" maxlength="48" placeholder="@имя, без номера телефона" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>
        <div class="recv-col"><p class="hint">Так заявку увидит администрация</p>
        <div class="recv-letter"><p>Здравствуйте! Я забыл пароль от аккаунта.</p><p><span>Ник:</span> <b id="rlNick" translate="no">…</b></p><p><span>Почта:</span> <b id="rlMail" translate="no">…</b></p><p id="rlTgRow" hidden><span>Telegram:</span> <b id="rlTg" translate="no"></b></p></div>
        <p class="hint">Отправляй из браузера, в котором уже играл с этим аккаунтом: так его легче подтвердить. Ответ придёт только сюда.</p><p class="recv-warn">Не очищай браузер и не меняй его, пока ждёшь ответа.</p><p class="hint">Как мы храним заявку, сказано в <a href="privacy.html#requests" target="_blank" rel="noopener noreferrer">Политике</a>.</p>
        <p class="acct-msg" id="recvMsg" aria-live="polite"></p><button class="btn" id="rvSend" type="submit">Отправить заявку</button></div></form>`);
      $('rvMail').value = $('fEmail').value.trim();
      const tg = () => tgName($('rvTg').value);
      const draw = () => { $('rlNick').textContent = $('rvNick').value.trim() || '…'; $('rlMail').textContent = $('rvMail').value.trim() || '…'; $('rlTg').textContent = tg(); $('rlTgRow').hidden = !tg(); };
      draw(); $('recvForm').addEventListener('input', () => { recvMsg(''); draw(); }); $('rvNick').focus();
      $('recvForm').addEventListener('submit', e => {
        e.preventDefault(); const nick = $('rvNick').value.trim(), mail = $('rvMail').value.trim();
        if (!nick) return recvMsg('Напиши ник');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return recvMsg('Введи корректный Email');
        if (tg() && !TG_RE.test(tg())) return recvMsg(TG_BAD);
        recvAsk(async () => {
          recvMsg('Подожди…', true);
          // the key is kept before sending: a lost answer does not lose the request
          const k = recvForm.k = recvForm.k || [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
          if (!recvSave({ k, seen: 0 })) throw new Error('браузер не даёт сохранить заявку');
          let r; try { r = await recvRpc('kapli_recover_send', { p_key: k, p_nick: nick, p_mail: mail, p_word: $('rvWord').value || null, p_telegram: tg() || null, p_mark: deviceMark() || null }); }
          catch (er) { if (!netErr(er)) recvSave(null); throw er; }
          if (r !== 'ok') { recvSave(null); return recvMsg('Сегодня заявок слишком много. Попробуй завтра'); }
          recvRpc('kapli_recover_from', { p_key: k, p_device: deviceKind() }).catch(() => {});   // sql/069: without it the request is the same, only the kind of the device is not known
          recvForm.k = ''; await recvLoad();
        }, $('rvSend'));
      });
    }
    // who of the administration took the request or answered it, as in the letters of the Court Arbiter; nothing under what the system does itself
    const staffLine = m => !m.who || m.by === 'player' ? '' : `<p class="recv-who"><span>${m.code === 'taken' ? 'Рассматривает:' : /^(approved|denied|fixed|closed|coins)$/.test(m.code) ? 'Кто решил:' : 'Кто ответил:'}</span> <b${m.who === 'Администрация' ? '' : ' translate="no"'}>${escHtml(m.who)}</b></p>`;
    function recvDraw(st) {
      const o = recvGet(), [name, cls] = RECV_ST[st.status] || RECV_ST.new, last = st.messages.filter(m => m.by !== 'player').at(-1), when = t => new Date(t).toLocaleDateString(KAPLI_LOC, { day: 'numeric', month: 'long' });
      if (o && last) { o.seen = last.id; recvSave(o); }
      const wordAsk = last && last.code === 'ask_word' && recvWord, open = ['new', 'work', 'ask', 'approved'].includes(st.status);
      const rows = st.messages.map(m => `<div class="recv-b${m.by === 'player' ? '' : ' them'}">${m.by === 'player' ? '' : `<b><ui-i n="shield"></ui-i> <span>${m.by === 'keeper' ? 'Хранитель аккаунтов' : 'Поддержка HUGIN'}</span></b> ${m.by === 'keeper' ? '<i class="recv-sys">Система</i> ' : ''}`}<small translate="no">${when(m.at)}</small><br>${m.code ? `<span>${RECV_TXT[m.code] || ''}</span>` : `<span translate="no">${escHtml(m.text)}</span>`}${staffLine(m)}</div>`).join('');
      recvShow(`<div class="recv-top"><h2>Забыл пароль</h2><em class="${cls}">${name}</em></div>
        <p class="hint">Хранитель аккаунтов — это система: он пишет автоматически по решениям администрации. Твои ответы читает администрация.</p>
        ${st.status === 'new' || st.status === 'work' ? '<p class="recv-warn">Не очищай браузер и не меняй его, пока ждёшь ответа.</p>' : ''}
        <div class="recv-list" id="recvList"><div class="recv-b"><span>Заявка на аккаунт</span> <b translate="no">${escHtml(st.nick)}</b> <small translate="no">${when(st.created_at)}</small></div>${rows}</div>
        ${st.status === 'ask' ? `<form class="recv-say" id="recvSay" novalidate><input id="rvSay" ${wordAsk ? 'type="password" maxlength="40" placeholder="Секретное слово"' : 'maxlength="500" placeholder="Твой ответ"'} autocomplete="off"><button class="btn" type="submit">Ответить</button></form>` : ''}
        ${st.status === 'approved' ? '<form class="recv-say" id="recvPass" novalidate><span class="pw"><input id="rvPass" type="password" maxlength="72" placeholder="Новый пароль, от 6 символов" autocomplete="new-password" autocapitalize="off" spellcheck="false"><button class="pw-eye" type="button" aria-label="Показать пароль" title="Показать пароль" aria-pressed="false"><ui-i n="eye"></ui-i></button></span><button class="btn" type="submit">Сохранить</button></form>' : ''}
        <p class="acct-msg" id="recvMsg" aria-live="polite"></p>
        <div class="recv-links">${st.status === 'ask' && last && last.code === 'ask_word' ? `<button class="link-btn" id="rvSwap" type="button">${wordAsk ? 'Не помню слово, отвечу иначе' : 'Вспомнил секретное слово'}</button>` : ''}${st.status === 'done' ? '<button class="btn" id="rvLogin" type="button">Войти</button>' : ''}${open ? '<button class="link-btn" id="rvCancel" type="button">Отменить заявку</button>' : st.status === 'done' ? '' : '<button class="btn ghost" id="rvNew" type="button">Новая заявка</button>'}</div>`);
      $('recvList').scrollTop = 1e6;
      const on = (id, ev, f) => { if ($(id)) $(id).addEventListener(ev, f); };
      on('rvSwap', 'click', () => { recvWord = !recvWord; recvDraw(st); $('rvSay').focus(); });
      on('recvSay', 'submit', e => { e.preventDefault(); const v = $('rvSay').value.trim(); if (!v) return; recvAsk(async () => {
        const r = await recvRpc('kapli_recover_reply', { p_key: recvGet().k, p_text: wordAsk ? '' : v, p_word: wordAsk ? v : null });
        if (r === 'limit') return recvMsg('Слово вводили слишком много раз. Ответь своими словами'); await recvLoad(); }, e.submitter); });
      on('recvPass', 'submit', e => { e.preventDefault(); const p = $('rvPass').value; if (p.length < 6) return recvMsg('Пароль — не короче 6 символов'); recvAsk(async () => {
        recvMsg('Подожди…', true); const { data, error } = await withTimeout(sb.functions.invoke('kapli-recover', { body: { key: recvGet().k, password: p } }), 20000);
        if (error || !data) return recvMsg('Не получилось сохранить пароль. Попробуй ещё раз позже');
        if (data.error === 'weak') return recvMsg('Пароль слишком простой: не короче 6 символов'); await recvLoad(); }, e.submitter); });
      on('rvCancel', 'click', () => { const b = $('rvCancel'); if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Точно отменить?'; return; } recvAsk(async () => { await recvRpc('kapli_recover_cancel', { p_key: recvGet().k }); recvSave(null); recvClose(); toast('Заявка отменена'); }, b); });
      on('rvNew', 'click', () => { recvSave(null); recvForm(); });
      on('rvLogin', 'click', () => { recvSave(null); recvClose(); openAccount('login'); });
    }
    async function recvLoad() {
      const o = recvGet(); if (!o) return recvForm();
      const st = await recvRpc('kapli_recover_state', { p_key: o.k });
      if (!st) { recvSave(null); return recvForm(); }
      recvDraw(st); return st;
    }
    function recvOpen() {
      if (!recvGet()) return recvForm();
      recvShow('<h2>Забыл пароль</h2><p class="hint">Загружаем заявку…</p><p class="acct-msg" id="recvMsg" aria-live="polite"></p>'); recvAsk(recvLoad);
    }
    // the start of the game: a new answer opens by itself, once
    async function recvStart() {
      const o = recvGet(); if (!o) return;
      if (sess) { try { await recvPeek(); frBadge(); } catch (e) {} return; }   // signed in: no window by itself, only the number on «Системные»
      try { const st = await recvRpc('kapli_recover_state', { p_key: o.k }), last = st && st.messages.filter(m => m.by !== 'player').at(-1);
        if (last && last.id > (o.seen || 0) && last.code !== 'got' && !running && !$('menuCard').hidden && !document.querySelector('.modal:not([hidden])')) recvDraw(st); } catch (e) {}
    }
    // the owner is still signed in while somebody asks for a new password of the account
    async function recvAlert() {
      const uid = sess && sess.user.id; if (!uid || recvAlert.uid === uid) return; recvAlert.uid = uid;
      try { const { data, error } = await withTimeout(sb.rpc('kapli_recover_alert'), 8000); if (error) throw error; recvAlertId = data || 0; }
      catch (e) { if (netErr(e)) recvAlert.uid = null; return; }
      if (!recvAlertId) return;
      while (splashOn || running || $('menuCard').hidden || document.querySelector('.modal:not([hidden])')) await sleep(1500);
      if (!sess || sess.user.id !== uid) return;
      recvShow('<h2>Кто-то просит новый пароль</h2><p>Пришла заявка «Забыл пароль» на твой аккаунт. Это ты её отправил?</p><p class="acct-msg" id="recvMsg" aria-live="polite"></p><div class="acct-two"><button class="btn" id="rvNot" type="button">Это не я</button><button class="btn ghost" id="rvMine" type="button">Это я</button></div>', true);
      const say = mine => recvAsk(async () => { await recvRpc('kapli_recover_alert_answer', { p_id: recvAlertId, p_mine: mine }); recvClose(); toast(mine ? 'Спасибо, это поможет быстрее проверить заявку' : 'Спасибо! Администрация увидит, что это не ты'); });
      $('rvNot').addEventListener('click', () => say(false)); $('rvMine').addEventListener('click', () => say(true)); $('rvNot').focus();
    }
    // ---------- «Поддержка»: a request to the administration right in the game (sql/052). A guest is known by the random key of this browser ----------
    const SUP_KEY = 'kapli3d-support', SUP_TG = 'https://t.me/turbodrager';
    const SUP_T = { bug: 'Ошибка', login: 'Не могу войти', reward: 'Награды', other: 'Другое' };
    const SUP_ST = { new: ['Ждёт ответа', ''], checking: ['В работе', 'y'], answered: ['Ждёт ответа', ''], replied: ['Есть ответ', 'g'], closed: ['Закрыто', ''] };
    const SUP_END = { fixed: ['Исправлено', 'g'], denied: ['Не подтвердилось', 'r'], more: ['Нужны подробности', 'y'] };
    const supSt = r => (r.status === 'replied' && SUP_END[(r.messages.filter(m => m.by !== 'player').at(-1) || {}).code]) || SUP_ST[r.status] || SUP_ST.new;
    let supBusy = false, supList = [], supId = 0;
    // the system writes these by a decision of the administration; a person signs «Поддержка HUGIN»
    const SUP_TXT = {
      got: 'Обращение принято. Ответ может занять несколько дней.',
      taken: 'Обращение взяли в работу. Ответ придёт сюда же.',
      fixed: 'Исправили. Обнови игру и проверь, пожалуйста.',
      denied: 'Проверили: проблема не подтвердилась. Если она повторится, напиши, когда и в каком режиме.',
      more: 'Нужно больше подробностей: в каком режиме это было, когда и что происходило перед этим.',
      closed: 'Обращение закрыто. Если вопрос остался, отправь новое.',
      coins: 'Проверили: награда и правда не начислилась. Вот компенсация монетами.',
    };
    const supDraft = { topic: 'bug', text: '', contact: '', report: true };
    const supGet = () => { try { const o = JSON.parse(localStorage.getItem(SUP_KEY)); return o && /^[0-9a-f]{64}$/.test(o.k) ? o : null; } catch (e) { return null; } };
    const supKey = () => { const o = supGet() || { k: supKey.k = supKey.k || [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('') }; return o.k; };
    const supSave = wait => { try { localStorage.setItem(SUP_KEY, JSON.stringify({ k: supKey(), wait })); return !!supGet(); } catch (e) { return false; } };
    const supMsg = (t, ok) => { const m = $('supMsg'); if (m) { m.textContent = t || ''; m.className = 'acct-msg' + (t ? (ok ? ' ok' : ' err') : ''); } };
    const supShow = h => { $('supBody').innerHTML = h; $('supModal').hidden = false; };
    function supClose() { $('supModal').hidden = true; $('supBody').textContent = ''; supId = 0; if (!$('settingsCard').hidden) $('setSup').focus(); else if (!$('infoCard').hidden) $('infoSup').focus(); }
    const supAsk = async (f, btn) => { if (supBusy) return; supBusy = true; if (btn) btn.disabled = true; try { await f(); } catch (e) { if (supOff(e)) supNo(); else supMsg(errText(e)); } finally { supBusy = false; if (btn) btn.disabled = false; } };
    const supOff = e => /PGRST202|could not find the function/i.test(((e && e.code) || '') + ' ' + ((e && e.message) || ''));
    const supWhen = t => new Date(t).toLocaleDateString(KAPLI_LOC, { day: 'numeric', month: 'long' });
    // until its SQL is on the server the old way stays open
    const supNo = () => supShow(`<h2>Поддержка</h2><p>Обращения в игре ещё не включены. Пока напиши нам в Telegram.</p><p class="acct-msg" id="supMsg" aria-live="polite"></p><div class="recv-links"><a class="btn" href="${SUP_TG}" target="_blank" rel="noopener noreferrer">Написать в Telegram</a></div>`);
    async function supLoad() {
      supList = await recvRpc('kapli_support_list', { p_key: supKey() }) || [];
      if (supList.length || supGet()) supSave(supList.some(r => r.status !== 'closed'));
      if (sess && supList.some(r => r.messages.some(m => m.code === 'coins'))) try { await coinLoad(); } catch (e) {}   // coins given while the game is open: the button «Забрать монеты» at once
      return supList;
    }
    function supForm() {
      supId = 0; const d = supDraft, fresh = [...supList].sort((a, b) => b.fresh - a.fresh);
      supShow(`<h2>Поддержка</h2><form class="acct-form recv-two" id="supForm" novalidate><div class="recv-col">
        <p class="hint">О чём вопрос</p><div class="sup-t" role="group" aria-label="О чём вопрос">${Object.entries(SUP_T).map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="${d.topic === k}">${t}</button>`).join('')}</div>
        <button class="btn ghost" id="supPass" type="button" hidden>Забыл пароль? Отправь заявку</button>
        ${fresh.length ? `<p class="hint">Твои обращения</p><div class="sup-mine">${fresh.map(r => { const m = r.messages.at(-1), [n, c] = supSt(r); return `<button type="button" data-id="${r.id}" class="${r.fresh ? 'fresh' : ''}"><span><b>${SUP_T[r.topic]}</b> <span${m.code ? '' : ' translate="no"'}>${m.code ? SUP_TXT[m.code] || '' : escHtml(m.text.slice(0, 60))}</span></span><em class="${c}">${n}</em></button>`; }).join('')}</div>` : '<p class="hint">Ответ придёт в это же окно, это может занять несколько дней.</p>'}${sess ? '' : '<p class="recv-warn">Не очищай браузер и не меняй его, пока ждёшь ответа.</p>'}</div>
        <div class="recv-col"><label>Что случилось<textarea id="supText" maxlength="1000" rows="3"></textarea></label>
        <label id="supConRow">Telegram или почта для связи, если хочешь<input id="supCon" maxlength="254" placeholder="@имя или почта, без номера телефона" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <label class="sup-rep" id="supRepRow"><input type="checkbox" id="supRep"> <span>Приложить отчёт об ошибках: версия игры, устройство, тексты ошибок</span></label>
        <p class="acct-msg" id="supMsg" aria-live="polite"></p><div class="sup-foot"><a class="hint" href="privacy.html#requests" target="_blank" rel="noopener noreferrer">Как мы храним обращения</a><button class="btn" id="supSend" type="submit">Отправить</button></div></div></form>`);
      $('supText').value = d.text; $('supCon').value = d.contact; $('supRep').checked = d.report;
      const draw = () => { document.querySelectorAll('.sup-t [data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === d.topic)); $('supPass').hidden = d.topic !== 'login' || !!sess; };
      draw(); $('supForm').addEventListener('input', () => { supMsg(''); d.text = $('supText').value; d.contact = $('supCon').value; d.report = $('supRep').checked; });
      $('supForm').addEventListener('click', e => { const t = e.target.closest('[data-t]'), r = e.target.closest('[data-id]'); if (t) { d.topic = t.dataset.t; draw(); } if (r) supOne(+r.dataset.id); });
      $('supPass').addEventListener('click', () => { supClose(); recvOpen(); });
      $('supForm').addEventListener('submit', e => {
        e.preventDefault(); const text = d.text.trim(); if (text.length < 3) { supMsg('Напиши, что случилось'); return $('supText').focus(); }
        const mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contact.trim()), tg = mail ? d.contact.trim() : tgName(d.contact); if (tg && !mail && !TG_RE.test(tg)) { supMsg('Нужно имя в Telegram или почта. Номер телефона не пиши'); return $('supCon').focus(); }
        supAsk(async () => {
          supMsg('Подожди…', true); if (!supSave(true)) return supMsg('Браузер не даёт сохранить обращение, ответ потеряется');
          await rwdSync();   // the records of the rounds come before the words
          const r = await recvRpc('kapli_support_send', { p_key: supKey(), p_topic: d.topic, p_text: text, p_contact: tg, p_version: APP_LABEL, p_report: d.report ? errReport().slice(0, 3000) : '' });
          if (r === 'limit') return supMsg('Можно отправить 3 обращения в день. Дополни прошлое или попробуй завтра');
          if (r !== 'ok') return supMsg('Сейчас обращений от гостей слишком много. Попробуй через час или войди в аккаунт');
          d.text = ''; await supLoad(); if (supList[0]) supOne(supList[0].id, true); else supForm();
        }, $('supSend'));
      });
    }
    function supOne(id, sent) {
      const r = supList.find(x => x.id === id); if (!r) return supForm(); supId = id;
      const [name, cls] = supSt(r), open = r.status !== 'closed';
      if (r.fresh) { r.fresh = false; recvRpc('kapli_support_seen', { p_key: supKey(), p_id: id }).catch(() => {}); }
      supShow(`<div class="recv-top"><h2>${SUP_T[r.topic]}</h2><em class="${cls}">${name}</em></div>
        <p class="hint">Помощник поддержки — это система: он пишет автоматически по решениям администрации. Ответ с подписью «Поддержка HUGIN» пишет человек.</p>
        <div class="recv-list" id="supRows">${r.messages.map(m => `<div class="recv-b${m.by === 'player' ? '' : ' them'}">${m.by === 'player' ? '' : `<b><ui-i n="shield"></ui-i> <span>${m.by === 'helper' ? 'Помощник поддержки' : 'Поддержка HUGIN'}</span></b> ${m.by === 'helper' ? '<i class="recv-sys">Система</i> ' : ''}`}<small translate="no">${supWhen(m.at)}</small><br>${m.code ? `<span>${SUP_TXT[m.code] || ''}</span>` : `<span translate="no">${escHtml(m.text)}</span>`}${staffLine(m)}</div>`).join('')}</div>
        ${sent ? '<p class="hint">Ответ откроется сам, когда зайдёшь в игру.</p>' : ''}
        ${open ? '<form class="recv-say" id="supSay" novalidate><input id="supAdd" maxlength="1000" placeholder="Дополнить или ответить" autocomplete="off"><button class="btn" type="submit">Отправить</button></form>' : '<p class="hint">Через 90 дней переписка удалится.</p>'}
        <p class="acct-msg" id="supMsg" aria-live="polite"></p>
        <div class="recv-links"><button class="link-btn" id="supBack" type="button">Все обращения</button>${r.messages.some(m => m.code === 'coins') && coinList.length ? '<button class="btn" id="supCoins" type="button">Забрать монеты</button>' : ''}${open ? '<button class="link-btn" id="supDone" type="button">Вопрос решён</button>' : ''}</div>`);
      if ($('supCoins')) $('supCoins').addEventListener('click', coinDraw);
      $('supRows').scrollTop = 1e6; $('supBack').addEventListener('click', supForm); if (!open) return;
      $('supSay').addEventListener('submit', e => { e.preventDefault(); const v = $('supAdd').value.trim(); if (!v) return; supAsk(async () => {
        const a = await recvRpc('kapli_support_reply', { p_key: supKey(), p_id: id, p_text: v });
        if (a === 'limit') return supMsg('Сегодня сообщений уже много. Продолжим завтра'); await supLoad(); if (supId === id) supOne(id); }, e.submitter); });
      $('supDone').addEventListener('click', () => { const b = $('supDone'); if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Точно закрыть?'; return; } supAsk(async () => { await recvRpc('kapli_support_close', { p_key: supKey(), p_id: id }); await supLoad(); supClose(); toast('Обращение закрыто. Спасибо!'); }, b); });
    }
    function supOpen(topic) {
      if (topic) { supDraft.topic = topic; supDraft.report = true; }
      supList = []; supForm(); supMsg('Подожди…', true);
      supAsk(async () => { await supLoad(); if ($('supModal').hidden) return; if (supList.length) supForm(); else supMsg(''); });
    }
    // ---------- a compensation: the administration gives it by hand, the server gives the coins out once (sql/053) ----------
    // the token of a claim stays on the phone until the coins are saved: a lost answer is asked again and the server repeats it
    const COIN_KEY = 'kapli3d-claim'; let coinList = [];
    const coinHeld = () => { try { const o = JSON.parse(localStorage.getItem(COIN_KEY)); return o && sess && o.uid === sess.user.id && /^[0-9a-f]{32}$/.test(o.t) ? o : null; } catch (e) { return null; } };
    async function coinTake(o) {
      const uid = o.uid, sum = await recvRpc('kapli_coins_claim', { p_id: o.id, p_token: o.t });
      if (!sess || sess.user.id !== uid) return 0;
      if (sum > 0) { save.coins += sum; persist(); renderAll(); walletSoon(1500); }   // the server put them in the wallet already
      localStorage.removeItem(COIN_KEY); coinList = coinList.filter(x => x.id !== o.id); return sum;
    }
    const coinDone = sum => sum > 0 ? toast(`Компенсация получена: +${fmtN(sum)} ◆`) : toast('Эти монеты уже получены');
    async function coinLoad() { coinList = sess ? await recvRpc('kapli_coins_mine', {}) || [] : []; }
    function coinDraw() {
      const c = coinList[0]; if (!c) return supClose(); const bad = c.cause === 'sanction';
      supShow(`<h2>Компенсация</h2><div class="recv-letter"><p><b><ui-i n="${bad ? 'court' : 'shield'}"></ui-i> <span>${bad ? 'Арбитр Суда' : 'Помощник поддержки'}</span></b> <i class="recv-sys">Система</i></p>
        <p>${bad ? 'Наказание сняли: оно было ошибочным. Прости за неудобства.' : 'Проверили: награда и правда не начислилась. Прости за неудобства.'}</p></div>
        <p class="coin-sum" translate="no">+${fmtN(c.amount)} ◆</p><p class="acct-msg" id="supMsg" aria-live="polite"></p><div class="recv-links"><button class="btn" id="coinGet" type="button">Забрать</button></div>`);
      $('coinGet').focus();
      $('coinGet').addEventListener('click', () => supAsk(async () => {
        const o = { uid: sess.user.id, id: c.id, t: [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('') };
        const old = coinHeld(), use = old && old.id === c.id ? old : o;
        try { localStorage.setItem(COIN_KEY, JSON.stringify(use)); } catch (e) { return supMsg('Браузер не даёт сохранить данные. Освободи место и попробуй ещё раз'); }
        coinDone(await coinTake(use)); if (coinList.length) coinDraw(); else supClose();
      }, $('coinGet')));
    }
    async function coinStart() {   // once for a sign-in
      const uid = sess && sess.user.id; if (!uid || coinStart.uid === uid) return; coinStart.uid = uid;
      try { while (!canPush || pending) { if (!sess) return; await sleep(1500); }   // first the player says which save is the right one
        const o = coinHeld(); if (o) coinDone(await coinTake(o)); await coinLoad(); } catch (e) { if (netErr(e)) coinStart.uid = null; return; }
      if (!coinList.length) return;
      for (let i = 0; i < 40; i++) { if (!splashOn && !running && !$('menuCard').hidden && !document.querySelector('.modal:not([hidden])')) return coinDraw(); await sleep(1500); }
    }
    // ---------- «Куратор команды»: letters about a role (sql/074). Written by the server when the role changes, seen only by its owner ----------
    const ROLE_N = { tester: 'Тестировщик' }, ROLE_T = { appoint: 'Ты назначен', off: 'Ты снят с роли', left: 'Ты ушёл с роли' };
    const ROLE_KIT = { tester: { frame: 'fr_tester', title: 'tt_tester', bg: 'bg_tester', t: ['Рамка «Лупа»', 'Фон «Фонарик»'] } };
    let roleList = [];
    async function roleLoad() {
      if (!sess || roleLoad.off) { roleList = []; return; } const uid = sess.user.id;
      try { const l = await recvRpc('kapli_role_letters', {}) || []; if (sess && sess.user.id === uid) roleList = l.filter(x => ROLE_N[x.role] && ROLE_T[x.kind]); }
      catch (e) { if (!supOff(e)) throw e; roleLoad.off = true; }   // its SQL is not on the server yet
    }
    function roleOne(l) {
      const k = ROLE_KIT[l.role], on = l.kind === 'appoint', tt = decorById(k.title) || {}, face = f => pcAvatar({ skin: save.skin, ...(f ? { frame: k.frame } : {}) }, f === 2 ? 50 : 64);
      if (l.fresh) { roleList.forEach(x => { if (x.id <= l.id) x.fresh = false; }); recvRpc('kapli_role_letter_seen', { p_id: l.id }).catch(() => {}); frBadge(); }
      if (on) syncBadges();   // the role came while the game is open: the look is here at once
      supShow(`<div class="rl-h"><b class="ct-h"><ui-i n="friends"></ui-i> <span>Куратор команды</span></b><i class="recv-sys">Система</i></div>
        <div class="rl-me"><span class="rl-av">${face(on ? 1 : 0)}</span><div><h2><span>${ROLE_T[l.kind]}</span>: <span>${ROLE_N[l.role]}</span></h2>${on ? '<p>Тебе выдано оформление роли. Спасибо, что помогаешь игре!</p>' : l.kind === 'left' ? '<p>Спасибо за помощь!</p>' : `<p><b>Причина:</b> <span>${`пункт ${escHtml(l.point)}`}</span>. <span translate="no">${escHtml(l.why)}</span></p>`}</div></div>
        <div class="rl-kit${on ? '' : ' rl-off'}"><div><i class="rl-lens">${LENS}</i><small>Метка</small></div><div>${face(2)}<small>${k.t[0]}</small></div><div><b class="rl-tt">${tt.name || ''}</b><small>Титул</small></div><div><img src="${pbgThumb(k.bg)}" alt=""><small>${k.t[1]}</small></div></div>
        ${on ? '' : `<p><span>Оформление роли убрано. Купленное и заработанное осталось у тебя.</span>${l.kind === 'off' ? ' <span>Не согласен? Кнопка «Обжаловать» в HUGIN ID.</span>' : ''}</p>`}
        <div class="recv-links">${on ? '<button class="btn" id="rlProf" type="button">Посмотреть профиль</button>' : ''}<button class="btn${on ? ' ghost' : ''}" id="rlOk" type="button">Понятно</button></div>`);
      if (on) $('rlProf').addEventListener('click', () => { supClose(); chatStop(); openProfile(); });
      $('rlOk').addEventListener('click', supClose); $('rlOk').focus({ preventScroll: true });
    }
    async function roleStart() {   // once for a sign-in: a new letter opens by itself
      const uid = sess && sess.user.id; if (!uid || roleStart.uid === uid) return; roleStart.uid = uid;
      try { await roleLoad(); } catch (e) { if (netErr(e)) roleStart.uid = null; return; }
      frBadge(); const l = roleList.find(x => x.fresh); if (!l) return;
      for (let i = 0; i < 40; i++) { if (!sess || sess.user.id !== uid || !l.fresh) return; if (!splashOn && !running && !$('menuCard').hidden && !document.querySelector('.modal:not([hidden])')) return roleOne(l); await sleep(1500); }
    }
    // the start of the game: a new answer opens by itself, once
    async function supStart() {
      const o = supGet(); if (!o || !o.wait) return;
      try { await supLoad(); } catch (e) { return; }
      const r = supList.find(x => x.fresh); if (!r) return;
      for (let i = 0; i < 40; i++) { if (!splashOn && !running && !$('menuCard').hidden && !document.querySelector('.modal:not([hidden])')) return supOne(r.id); await sleep(1500); }
    }
    // while a request is open the menu asks again from time to time: the news comes without a restart of the game
    const menuFree = () => !document.hidden && !splashOn && !running && !$('menuCard').hidden && !document.querySelector('.modal:not([hidden])');
    setInterval(() => { if (menuFree()) recvStart().then(() => { if (menuFree()) return supStart(); }); }, 180000);
    $('supX').addEventListener('click', supClose);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('supModal').hidden) { e.stopPropagation(); supClose(); } }, true);
    $('setSup').addEventListener('click', () => supOpen()); $('infoSup').addEventListener('click', () => supOpen()); $('errSend').addEventListener('click', () => supOpen('bug'));
    $('recvX').addEventListener('click', recvClose);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('recvModal').hidden) { e.stopPropagation(); recvClose(); } }, true);
    $('auPass').addEventListener('click', () => openAccount('recover'));
    $('auWord').addEventListener('click', async () => {
      const f = $('wordForm'); f.hidden = !f.hidden; if (f.hidden) return; $('wordMsg').textContent = ''; $('wordIn').value = ''; $('wordIn').focus();
      try { const { data, error } = await withTimeout(sb.rpc('kapli_secret_word_have'), 8000); if (!error && data) { $('wordMsg').textContent = 'Слово уже задано. Новое заменит старое.'; $('wordMsg').className = 'acct-msg ok'; } } catch (e) {}
    });
    $('wordForm').addEventListener('submit', async e => {
      e.preventDefault(); if (busy) return; const w = $('wordIn').value.trim().replace(/\s+/g, ' '), out = (t, ok) => { $('wordMsg').textContent = t; $('wordMsg').className = 'acct-msg ' + (ok ? 'ok' : 'err'); };
      if (w.length < 4) return out('Слово слишком короткое: от 4 символов');
      if (w.toLowerCase() === String(Net.nick || '').toLowerCase() || w.toLowerCase() === String(Net.email || '').toLowerCase()) return out('Ник и почту знают другие. Придумай что-то своё');
      busy = true; $('wordSave').disabled = true;
      try { const { error } = await withTimeout(sb.rpc('kapli_secret_word_set', { p_word: w }), 10000); if (error) throw error; $('wordForm').hidden = true; toast('Секретное слово сохранено. Запомни его'); }
      catch (er) { out(/PGRST202|could not find the function/i.test((er.code || '') + (er.message || '')) ? 'Секретное слово ещё не включено на сервере' : errText(er)); }
      finally { busy = false; $('wordSave').disabled = false; }
    });
    $('auSyncNow').addEventListener('click', async () => {
      if (!sess) return;
      try { if (!canPush) { const r = await resolveCloud(); if (r === 'choice') return showChoice(); } else await pushNow(); toast(sync === 'ok' ? 'Прогресс сохранён в облаке' : 'Не удалось — попробуем ещё раз позже'); }
      catch (e) { setSync('err'); toast('Нет связи с сервером'); }
    });
    $('auCopy').addEventListener('click', () => copyTxt(Net.shortId, 'ID скопирован'));
    $('auLogout').addEventListener('click', async () => {
      if (sess && canPush) await pushNow();
      try { await sb.auth.signOut(); } catch (e) { try { await sb.auth.signOut({ scope: 'local' }); } catch (er) {} }
      sess = null; meta = { recSent: {} }; saveMeta(); setUser(null); openAccount(); renderAll(); toast('Ты вышел из аккаунта. Прогресс остался на устройстве');
    });
    $('auDelete').addEventListener('click', () => { $('auDelConfirm').hidden = false; $('auDelete').hidden = true; $('auDelNo').focus(); });
    $('auDelNo').addEventListener('click', () => { $('auDelConfirm').hidden = true; $('auDelete').hidden = false; });
    $('auDelYes').addEventListener('click', async () => {
      try { const { error } = await sb.rpc('kapli_delete_my_account'); if (error) throw error; }
      catch (e) { toast(netErr(e) ? 'Нет связи с сервером' : 'Удаление ещё не включено на сервере'); return; }
      try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
      sess = null; meta = { recSent: {} }; saveMeta(); setUser(null); openAccount(); renderAll(); toast('Аккаунт удалён');
    });
    $('acctBack').addEventListener('click', () => { recKeep(); const r = acctRet; acctRet = 'menuCard';
      if (r === 'profileCard') { showCard('profileCard'); renderProfile(); $('profAcct').focus(); } else if (r === 'friendsCard') openFriends(); else if (r === 'chatCard') openChat(); else if (r === 'rankCard') { showCard('rankCard'); loadRank(rankMode); } else { showCard('menuCard'); $('acctChip').focus(); } });

    // ---------- profile showcase (others see it in the ranking and the chat) ----------
    const scCache = new Map(); let scTimer = null, scLast = '';
    const roleCache = new Map();
    // ---- test build only: a pretend friend served locally, so the friend screens and a friend's card can be seen without the server ----
    const TN = TEST_MODE ? (() => {
      const now = Date.now(), iso = m => new Date(now - m * 60000).toISOString();
      const fr = { nickname: 'Спектр', public_id: 104729, status: 'friend', online: true, last_seen: iso(0), unread: 2, gift_sent: false };
      const card = { bg: 'bg_ps_gal', frame: 'fr_ps_orbit', title: 'tt_ps_lg', badge: 'legend', skin: 'lg_supernova', lvl: 50, ps: { s: 25, n: 12 },
        shelf: [['ln_boss', 3], ['ln_league', 3], ['ln_combo', 2]], league: 5, chaos: 4, wins: 1240, best: 3812, ach: 14 };
      { let r = 5, g = ''; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
        for (let i = 0; i < 30; i++) { const x = rnd(); g += i >= 16 ? String(2 + (i % 3)) : x < .3 ? '0' : x < .6 ? '1' : x < .82 ? '2' : x < .95 ? '3' : '4'; }
        const t = new Date(now), tk = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
        card.act = { g, t: tk, s: 14, b: 37 }; }
      card.rc = { id: 4, n: 'Неоновый прилив', r: 203, t: 52800, m: 6120, w: 77, c: 26300, x: 30100, ch: { legendary: 1, epic: 3, rare: 4, common: 2 }, fav: ['crown', 94], lg: 5, pts: 27400 };
      const dms = [[1, false, 'Привет! Видел мой новый фон «Галактика»?', 64], [2, true, 'Ага, круто! Это за ✦25?', 61], [3, false, 'Да, вторая ступень престижа. Сыграем в «Захват короны»?', 5], [4, false, 'Я в игре 😉', 2]]
        .map(([id, mine, body, ago]) => ({ id, mine, body, created_at: iso(ago), read_at: mine ? iso(ago - 1) : null }));
      return { fr, card, dms, list: [fr], blocks: [] };
    })() : null;
    if (TN) scCache.set(TN.fr.nickname, TN.card);
    const tnOn = () => TEST_MODE && !sess;
    function tnRpc(fn, a) {
      const f = TN.fr, last = TN.dms[TN.dms.length - 1];
      switch (fn) {
        case 'kapli_friends': return TN.list.map(x => ({ ...x }));
        case 'kapli_blocks': return TN.blocks.map(x => ({ ...x }));
        case 'kapli_dm_threads': return TN.list.filter(x => x.status === 'friend').map(x => ({ nickname: x.nickname, public_id: x.public_id, is_friend: true, online: x.online, last_seen: x.last_seen, last_body: last.body, last_mine: last.mine, last_at: last.created_at, unread: x.unread }));
        case 'kapli_mod_my_system_thread': return [];
        case 'kapli_mod_my_system_messages': return [];
        case 'kapli_mod_my_system_read': return null;
        case 'kapli_dm_history': return TN.dms.filter(m => !a.p_after || m.id > a.p_after).slice().reverse();
        case 'kapli_dm_read': f.unread = 0; return null;
        case 'kapli_dm_send': TN.dms.push({ id: TN.dms.length + 1, mine: true, body: a.p_body, created_at: new Date().toISOString(), read_at: null }); return 'sent';
        case 'kapli_gift_send': if (f.gift_sent) return 'already'; f.gift_sent = true; return 'sent';
        case 'kapli_ping': return { requests: 0, unread: f.unread, gifts: 0 };
        case 'kapli_gifts_claim': return [];
        case 'kapli_friend_remove': TN.list = TN.list.filter(x => x.nickname !== a.p_nick); return 'removed';
        case 'kapli_friend_request': if (TN.list.some(x => x.nickname.toLowerCase() === String(a.p_query).toLowerCase())) return 'already'; TN.list = [...TN.list, f]; f.status = 'friend'; return 'accepted';
        case 'kapli_block': return a.p_on ? 'blocked' : 'unblocked';
        default: return null;
      }
    }
    async function getShowcases(nicks) {
      const need = [...new Set(nicks)].filter(n => n && !scCache.has(n) && n !== Net.nick).slice(0, 50);
      if (need.length) {
        try { await ensureClient(); const { data, error } = await withTimeout(sb.rpc('kapli_showcases', { p_nicks: need }), 9000); if (error) throw error;
          need.forEach(n => scCache.set(n, null)); (data || []).forEach(r => scCache.set(r.nickname, r.data)); }
        catch (e) { need.forEach(n => scCache.set(n, null)); }
      }
      if (Net.nick) scCache.set(Net.nick, myShowcase());
      return scCache;
    }
    async function getRoles(nicks) {
      const need = [...new Set(nicks)].filter(n => n && !roleCache.has(n)).slice(0, 80);
      if (need.length) {
        try {
          await ensureClient();
          const { data, error } = await withTimeout(sb.rpc('kapli_public_roles', { p_nicks: need }), 9000);
          if (error) throw error;
          need.forEach(n => roleCache.set(n, null));
          (data || []).forEach(r => roleCache.set(r.nickname, r.role));
        } catch (e) { need.forEach(n => roleCache.set(n, null)); }
      }
      return roleCache;
    }
    async function getRole(nick) {
      if (!nick) return null;
      const roles = await getRoles([nick]);
      return roles.get(nick) || null;
    }
    function pushShowcase() {
      if (!sess || privacyPending) return; clearTimeout(scTimer);
      scTimer = setTimeout(async () => { const d = myShowcase(); if (d.bgf) d.bg = pbgKey(d.bg, d.bgf); delete d.bgf; const js = JSON.stringify(d); if (js === scLast) return;
        try { await ensureClient(); const { error } = await withTimeout(sb.rpc('kapli_set_showcase', { p: d }), 9000); if (!error) scLast = js; } catch (e) {} }, 1500);
    }
    // a small avatar + title next to a nickname; tapping opens the player's card
    const LENS = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M10 10 L14 14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
    const roleBadge = (role, title) => role === 'tester' ? `<small class="kapli-role-badge tester" title="Тестировщик" aria-label="Тестировщик">${LENS}${title === 'tt_tester' ? '' : 'Тестировщик'}</small>` : role === 'admin' ? '<small class="kapli-role-badge admin" title="Администратор" aria-label="Администратор">👑</small>' : role === 'moderator' ? '<small class="kapli-role-badge moderator" title="Модератор" aria-label="Модератор">🛡️</small>' : '';
    const whoHTML = (nick, d, role) => {
      const ps = d && d.ps && (d.ps.n || d.ps.s >= 10) ? `<small class="ps-nick${d.ps.n ? ' nova' : ''}">${psLabel(d.ps)}</small>` : '';
      const tt = d && d.title && decorById(d.title) ? `<small class="rk-t">${titleTag(d.title)}</small>` : '';
      // line 1: emblem, name, role; line 2: prestige and title
      return `<span class="rk-av">${d ? pcAvatar(d, 34) : ''}</span><span class="rk-n"><span class="rk-l1">${d && d.league !== undefined && !ONLINE_SOON ? rankEmblem(d.league, 18, { still: true }) : ''}<span class="rk-nm">${escHtml(keepN(nick))}</span>${roleBadge(role, d && d.title)}</span>${ps || tt ? `<span class="rk-l2">${ps}${tt}</span>` : ''}</span>`;
    };
    async function decorateWho(root) {
      const els = [...root.querySelectorAll('[data-who]')]; if (!els.length) return;
      const names = els.map(e => e.dataset.who);
      const [m, roles] = await Promise.all([getShowcases(names), getRoles(names)]);
      els.forEach(e => {
        if (!e.isConnected || e.dataset.done) return;
        e.dataset.done = 1;
        e.innerHTML = whoHTML(e.dataset.who, m.get(e.dataset.who), roles.get(e.dataset.who));
      });
    }

    // ---------- chat ----------
    let chatCh = null, chatPoll = null, chatLast = 0, chatRun = 0; const chatIds = new Set();
    // the messages are kept for three days: an older one shows its day too
    const msgTime = t => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? hhmm(t) : `<span>${thrTime(t)}</span> ${hhmm(t)}`; };
    const hhmm = t => new Date(t).toLocaleTimeString(KAPLI_LOC, { hour: '2-digit', minute: '2-digit' });
    // chat emotes: glossy drops (KapliEmo); a fresh message plays its emote once, older ones stay still; tap replays
    const EMO_RE = /:[a-z]+:/g;
    // a Court Arbiter message is written by the server in Russian: translated line by line (a staff comment stays as written)
    const sysTr = b => String(b || '').split('\n').map(l => (window.T ? window.T(l) : l)).join('\n');
    // the same message for the player: what was decided in plain words; the server text stays as it is (sql/036, 038). An unknown text is shown line by line
    const COURT_T = { yes: ['Подтвердилась', 'g'], no: ['Не подтвердилась', ''], free: ['Наказание снято', 'g'], keep: ['Наказание остаётся', 'r'], work: ['На рассмотрении', 'y'] };
    function courtRead(body) {
      const b = String(body || ''), one = re => ((b.match(re) || [])[1] || '').trim(), appeal = /апелляци/i.test(b.replace(/«[^]*»/, ''));
      const id = one(appeal ? /апелляци[яи] [№#](\d+)/i : /(?:жалоба(?: на соперника)?|обращение) №(\d+)/i), head = b.split(/\n(?:КОММЕНТАРИЙ|РАССМОТРЕЛ)/)[0];
      const k = /принята в работу/.test(head) ? 'work' : /Апелляция удовлетворена\./i.test(head) ? 'free' : /Апелляция отклонена\./i.test(head) ? 'keep' : /Жалоба удовлетворена\./.test(head) ? 'yes' : /Жалоба отклонена\./.test(head) ? 'no' : '';
      return { k: id ? k : '', id, appeal, foe: one(/^Игрок, на которого подана жалоба: (.+)$/m), mode: one(/^Режим: (.+)$/m), who: one(k === 'work' ? /^Рассматривает: (.+)$/m : /\nРАССМОТРЕЛ\n(.+)/), note: one(/\nКОММЕНТАРИЙ[^\n]*\n«([^]*?)»(?=\n\nРАССМОТРЕЛ|\s*$)/) };
    }
    const courtNo = c => c.appeal ? `Апелляция №${c.id}` : `Жалоба №${c.id}`;
    const COURT_MORE = { work: 'Решение придёт сюда же.', yes: 'Спасибо за помощь!' };
    const courtLines = b => sysTr(String(b || '').split('\n').filter(l => !/^(⚖️ АРБИТР СУДА|━+)$/.test(l.trim())).join('\n').trim());
    function courtHtml(m) {
      const c = courtRead(m.body), t = COURT_T[c.k], at = new Date(m.created_at).toLocaleString(KAPLI_LOC, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
      return `<b class="ct-h"><ui-i n="court"></ui-i> <span>Арбитр Суда</span> <i class="recv-sys">Система</i> <small translate="no">${at}</small></b>` + (!t ? `<p translate="no">${escHtml(courtLines(m.body))}</p>` :
        `<p><b>${courtNo(c)}</b> <em class="ct-s ${t[1]}">${t[0]}</em>${COURT_MORE[c.k] ? ` <span>${COURT_MORE[c.k]}</span>` : ''}</p>` + (c.foe ? `<p class="ct-d"><span>Соперник:</span> <b translate="no">${escHtml(c.foe)}</b>${c.mode ? `, <span>${escHtml(c.mode)}</span>` : ''}</p>` : '') +
        (c.note ? `<p class="ct-q" translate="no">${escHtml(c.note)}</p>` : '') + (c.who ? `<p class="ct-d"><span>${c.k === 'work' ? 'Рассматривает:' : 'Кто решил:'}</span> ${/^(Администрация|Сотрудник модерации)$/.test(c.who) ? `<b>${c.who}</b>` : `<b translate="no">${escHtml(c.who)}</b>`}</p>` : ''));
    }
    function chatBodyHtml(body, play) {
      return escHtml(String(body || '')).replace(EMO_RE, t => KapliEmo.E[t] ? `<span class="chat-inline-emoji ${play ? 'emo-play' : ''}" data-emote="${t}" role="img" aria-label="${KapliEmo.E[t].n}">${KapliEmo.svg(t)}</span>` : t);
    }
    const emoOnly = body => { const t = String(body || '').match(EMO_RE) || []; return t.length > 0 && t.length <= 6 && t.every(x => KapliEmo.E[x]) && !String(body).replace(EMO_RE, '').trim(); };
    const emoFresh = m => Date.now() - new Date(m.created_at).getTime() < 30000;
    const emoReplay = el => { el.classList.remove('emo-play'); void el.offsetWidth; el.classList.add('emo-play'); };
    const EMO_RECENT = 'kapli3d-emo-recent';
    // gift emotes (lock: true) can be sent only by their owners; everybody sees them in messages
    const emoCanUse = k => !KapliEmo.E[k].lock || (save.emo || []).includes(k);
    const emoGuard = t => t.replace(EMO_RE, k => KapliEmo.E[k] && !emoCanUse(k) ? '' : k).trim();
    function renderEmojiPicker() {
      let rec = []; try { rec = JSON.parse(localStorage.getItem(EMO_RECENT) || '[]').filter(k => KapliEmo.E[k]); } catch (e) {}
      const order = [...rec, ...KapliEmo.ORDER.filter(k => !rec.includes(k))].filter(emoCanUse);
      $('chatEmojiPicker').innerHTML = order.map(k => `<button class="chat-emoji-option" type="button" data-emote="${k}" aria-label="${KapliEmo.E[k].n}" title="${KapliEmo.E[k].n}"><span class="emo-w emo-play" data-emote="${k}">${KapliEmo.svg(k)}</span></button>`).join('');
    }
    function emoUsed(k) { try { const rec = JSON.parse(localStorage.getItem(EMO_RECENT) || '[]').filter(x => x !== k); rec.unshift(k); localStorage.setItem(EMO_RECENT, JSON.stringify(rec.slice(0, 4))); } catch (e) {} }
    renderEmojiPicker();
    function chatAdd(m, atEnd = true) {
      if (chatIds.has(m.id)) return; chatIds.add(m.id);   // chatLast moves only in chatFetch: a live message must not hide the ones missed without a connection
      const list = $('chatList'); list.querySelectorAll('.empty-box, .empty-note, .skel, .sr-only').forEach(x => x.remove());
      const me = Net.nick && m.nickname === Net.nick, near = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
      const li = document.createElement('li'); li.dataset.m = m.id; if (me) li.className = 'me';
      li.innerHTML = `<button type="button" class="ch-who" data-pc="${escHtml(keepN(m.nickname))}" data-who="${escHtml(keepN(m.nickname))}" aria-label="Профиль игрока ${escHtml(keepN(m.nickname))}"><b>${escHtml(keepN(m.nickname))}</b></button><time>${msgTime(m.created_at)}</time>${!me && sess ? `<button class="rep" data-rep="${m.id}" title="Пожаловаться" aria-label="Пожаловаться на сообщение">⚑</button>` : ''}<p translate="no">${chatBodyHtml(m.body, emoFresh(m))}</p>`;
      if (emoOnly(m.body)) li.classList.add('emo-only');
      let at = atEnd ? list.lastElementChild : null; while (at && +at.dataset.m > m.id) at = at.previousElementSibling;   // what was missed stands in its place, not at the end
      if (at) at.after(li); else list.prepend(li);
      while (list.children.length > 120) list.firstChild.remove();
      if (near || me) list.scrollTop = list.scrollHeight;
      clearTimeout(chatAdd.t); chatAdd.t = setTimeout(() => decorateWho($('chatList')).then(() => { if (near || me) list.scrollTop = list.scrollHeight; }), 300);   // the faces make the rows taller: the last message stays whole
    }
    async function chatFetch(newer) {
      let q = sb.from('kapli_chat').select('id, nickname, body, created_at');
      q = newer ? q.gt('id', chatLast).order('id', { ascending: true }).limit(50) : q.order('id', { ascending: false }).limit(60);
      const { data, error } = await withTimeout(q, 9000); if (error) throw error;
      (newer ? data : data.reverse()).forEach(m => { chatAdd(m); chatLast = Math.max(chatLast, m.id); });
    }
    // the four tabs: everybody, private, letters of the system (only to this player), the clan
    const CT_LIST = ['all', 'dm', 'sys', 'clan'], sysThread = () => FR.threads.find(x => x.system), sysNew = () => (sysThread()?.unread || 0) + supList.filter(x => x.fresh).length + (sysKeep && sysKeep.fresh ? 1 : 0) + roleList.filter(x => x.fresh).length;
    const dmNew = () => Math.max(0, FR.counts.unread - (sysThread()?.unread || 0));
    async function openChat(tab) {
      let t = CT_LIST.includes(tab) ? tab : dmNew() ? 'dm' : sysNew() ? 'sys' : 'all'; if (t === 'clan' && ONLINE_SOON) t = 'all';
      if (t === 'all' && sess && !await ageAsk() && !ageShut()) { if (!$('chatCard').hidden) return; t = 'dm'; }   // closed without an answer: the letters of the system stay open
      ctTab = t; applySavedChatTheme('chatCard', 'kapli3d-chat-theme'); showCard('chatCard'); ctShow();
      if (t === 'all') return chatLoad(); $('chatBack').focus(); if (t !== 'clan') return ctLoad();
    }
    function ctShow() {
      document.querySelectorAll('#chatTabs [data-ct]').forEach(x => x.setAttribute('aria-selected', x.dataset.ct === ctTab)); ctCount();
      $('chatClan').hidden = ctTab !== 'clan'; $('chatRows').hidden = $('chatRowsNote').hidden = ctTab !== 'dm' && ctTab !== 'sys'; if (ctTab !== 'dm') $('chatNew').hidden = true; $('chatThemeGear').hidden = ctTab !== 'all';
      if (ctTab !== 'all') { $('chatEmojiPicker').hidden = true; if (!$('chatThemePanel').hidden) $('chatThemeClose').click(); }
      ageDraw(); renderModStatus();
    }
    function ctCount() {
      for (const [k, n] of [['dm', dmNew()], ['sys', sysNew()]]) { const b = document.querySelector(`#chatTabs [data-ct="${k}"] .ct-n`); b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }
    }
    async function ctLoad() {
      const t = ctTab, on = !!sess || tnOn(); $('chatRows').innerHTML = skelHTML(3);
      $('chatRowsNote').textContent = t === 'sys' ? 'Ответы на жалобы, апелляции, заявки и обращения. Их видишь только ты.' : ''; $('chatNew').hidden = t !== 'dm' || !on;
      if (t === 'dm' && !on) { $('chatRows').innerHTML = `<li class="pl-row">${placeLine(KAPLI_PLACE.t.friends, 'acct')}${placeJoin()}</li>`; return; }
      const jobs = on ? [frLoad()] : []; FR.sysErr = null;
      if (t === 'sys') jobs.push(sysMore());
      const res = await Promise.allSettled(jobs); if (on && res[0].status === 'rejected') FR.sysErr = res[0].reason;
      if (!$('chatCard').hidden && ctTab === t) ctDraw(); frBadge();
    }
    // the requests «Забыл пароль» and «Поддержка» live in their own windows, here is the last letter of each
    async function sysMore() {
      await Promise.allSettled([
        sysMore.off || !(sess || supGet()) ? null : supLoad().catch(e => { if (supOff(e)) sysMore.off = true; }),
        recvPeek(), roleLoad()]);
    }
    // the last letter about the request sent from this browser. The one who has remembered the password and signed in sees it too, but only about the own account: a browser may be shared
    async function recvPeek() {
      const o = recvGet(), uid = sess && sess.user.id; if (!o) { sysKeep = null; return; }
      const st = await recvRpc('kapli_recover_state', { p_key: o.k }), m = st && st.messages.filter(x => x.by !== 'player').at(-1);
      if (uid !== (sess && sess.user.id)) return;
      sysKeep = m && (!sess || String(st.nick).toLowerCase() === String(Net.nick).toLowerCase()) ? { m, fresh: m.id > (o.seen || 0) } : null;
    }
    function ctDraw() {
      const row = (attr, cls, head, at, text, n, raw) => `<li class="fr-row th-row ${cls}${n ? ' un' : ''}" ${attr} tabindex="0" role="button">${head}<time class="th-tm">${thrTime(at)}</time><small class="th-pv"${raw ? ' translate="no"' : ''}>${text}</small>${n ? `<i class="th-n">${n}</i>` : ''}</li>`;
      const sysHead = (ic, name, person) => `<b class="ct-h"><ui-i n="${ic}"></ui-i> <span>${name}</span>${person ? '' : ' <i class="recv-sys">Система</i>'}</b>`;
      let html = '';
      if (ctTab === 'dm') {
        const nk = f => escHtml(keepN(f.nickname)), list = FR.threads.filter(x => !x.system);
        html = FR.thrErr || FR.sysErr ? emptyHTML(/kapli_dm_threads|function|PGRST20|schema cache/i.test(String((FR.thrErr || FR.sysErr).message || (FR.thrErr || FR.sysErr).code || '')) ? 'Список переписок ещё не включён на сервере. Открыть переписку можно в «Друзьях».' : frErr(FR.thrErr || FR.sysErr), 'sad')
          : list.length ? list.map(t => row(`data-dmo="${nk(t)}" aria-label="Переписка с ${nk(t)}${t.unread ? `, непрочитанных ${t.unread}` : ''}"`, t.online ? 'on' : '', `<span class="rk-who" data-who="${nk(t)}">${whoHTML(t.nickname, null)}</span>`, t.last_at, `${t.last_mine ? '<i>Ты:</i> ' : ''}${escHtml(keepN(t.last_body))}`, t.unread, true)).join('')
          : emptyHTML('Переписок пока нет. Напиши первым!', 'sleep');
      } else {
        const t = sysThread(), out = [];
        if (t) { const c = courtRead(t.last_body); out.push([t.last_at, row('data-dmo="__kapli_arbiter__"', 'system-thread', sysHead('court', 'Арбитр Суда'), t.last_at, c.k ? `<span>${courtNo(c)}</span>: <span>${COURT_T[c.k][0]}</span>` : escHtml(courtLines(t.last_body)), t.unread, !c.k)]); }
        if (sysKeep) { const m = sysKeep.m; out.push([m.at, row('data-sysk', 'system-thread', sysHead('lock', m.by === 'keeper' ? 'Хранитель аккаунтов' : 'Поддержка HUGIN', m.by !== 'keeper'), m.at, m.code ? RECV_TXT[m.code] || '' : escHtml(m.text || ''), sysKeep.fresh ? 1 : 0, !m.code)]); }
        for (const l of roleList) out.push([l.at, row(`data-sysr="${l.id}"`, 'system-thread', sysHead('friends', 'Куратор команды'), l.at, `<b>${ROLE_T[l.kind]}</b>: <span>${ROLE_N[l.role]}</span>`, l.fresh ? 1 : 0)]);
        for (const q of supList) { const m = q.messages.filter(x => x.by !== 'player').at(-1); if (m) out.push([m.at, row(`data-sysq="${q.id}"`, 'system-thread', sysHead('mail', m.by === 'helper' ? 'Помощник поддержки' : 'Поддержка HUGIN', m.by !== 'helper'), m.at, m.code ? SUP_TXT[m.code] || '' : escHtml(m.text || ''), q.fresh ? 1 : 0, !m.code)]); }
        html = out.length ? out.sort((a, b) => new Date(b[0]) - new Date(a[0])).map(x => x[1]).join('') : FR.sysErr && netErr(FR.sysErr) ? emptyHTML(frErr(FR.sysErr), 'sad') : emptyHTML('Системных сообщений нет. Сюда приходят ответы на жалобы, заявки и обращения.', 'sleep');
      }
      $('chatRows').innerHTML = html; ctCount();
      // a face for everybody: the look of a player who has not shown it is the plain drop
      if (ctTab === 'dm') decorateWho($('chatRows')).then(() => $('chatRows').querySelectorAll('.rk-av:empty').forEach(e => { e.innerHTML = pcAvatar({}, 34); }));
    }
    async function chatLoad() {
      if (ageShut()) { $('chatBack').focus(); return; } if (chatOn) { $('chatList').scrollTop = $('chatList').scrollHeight; return; }
      chatStop(); chatOn = true; const run = ++chatRun, list = $('chatList'); list.innerHTML = skelHTML(6); chatIds.clear(); chatLast = 0;
      $('chatCard').classList.toggle('pl-guest', !sess);
      if (sess) $('chatNote').textContent = 'Не больше одного сообщения в 3 секунды. Будь вежлив: ⚑ — пожаловаться.'; else $('chatNote').innerHTML = placeLine(KAPLI_PLACE.t.chat, 'acct');
      $('chatIn').disabled = $('chatSend').disabled = $('chatEmojiBtn').disabled = !sess; $('chatEmojiPicker').hidden = true; $('chatIn').placeholder = sess ? 'Сообщение…' : 'Войди в аккаунт, чтобы писать';
      try {
        await ensureClient(); await refreshModerationStatus(); await chatFetch(false); list.querySelectorAll('.skel, .sr-only').forEach(x => x.remove());
        if (!list.children.length) list.innerHTML = emptyHTML('Сообщений пока нет — напиши первым!', 'sleep');
        list.scrollTop = list.scrollHeight;
        if (!chatOn || run !== chatRun) return;   // left the window while it was loading (and perhaps opened it again)
        chatCh = sb.channel('kapli-chat').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kapli_chat' }, p => { if (p.new && p.new.id) chatAdd(p.new); }).subscribe();
        chatPoll = setInterval(() => { if (!document.hidden) chatFetch(true).catch(() => {}); }, 7000);
      } catch (e) {
        if (run !== chatRun) return; chatOn = false; list.innerHTML = emptyHTML(netErr(e) ? 'Нет связи с сервером чата.' : /kapli_chat|relation|PGRST20/i.test(String(e.message || e.code)) ? 'Чат ещё не включён на сервере.' : 'Чат сейчас недоступен.', 'sad', 'chat');
      }
    }
    function chatStop() { chatOn = false; clearInterval(chatPoll); chatPoll = null; if (chatCh && sb) { sb.removeChannel(chatCh); chatCh = null; } }
    function closeChat() { chatStop(); showCard('menuCard'); $('chatBtn').focus(); }
    // «Повторить» under «Нет связи»
    $('overlay').addEventListener('click', e => { const b = e.target.closest('[data-retry]'); if (!b) return; ({ chat: () => { chatStop(); openChat('all'); }, rank: () => loadRank(rankMode), friends: () => openFriends(true) })[b.dataset.retry](); });
    let chatBusy = false;
    $('chatForm').addEventListener('submit', async e => {
      e.preventDefault(); const say = $('chatForm').dataset.say || ''; delete $('chatForm').dataset.say;   // a ready phrase: what is being written stays in the field
      const t = emoGuard((say || $('chatIn').value).trim()); if (!t || !sess || chatBusy) return;
      chatBusy = true; $('chatSend').disabled = true;
      try {
        const { data, error } = await withTimeout(sb.from('kapli_chat').insert({ body: t }).select('id, nickname, body, created_at'), 9000);
        if (error) throw error; if (data && data[0]) { if (!say) $('chatIn').value = ''; chatAdd(data[0]); } else { toast('Сообщение не отправлено: проверь текст и соблюдай интервал 3 секунды. Не повторяй одинаковые сообщения.'); }
      } catch (er) {
        const m = String((er && er.message) || '');
        if (!/muted|banned/.test(m)) toast(/age_closed/.test(m) ? AGE_SHUT : /too_fast/.test(m) ? 'Отправлять сообщения можно не чаще одного раза в 3 секунды' : /daily_limit/.test(m) ? 'Достигнут суточный лимит публичного чата — 500 сообщений' : /invalid_message/.test(m) ? 'Сообщение пустое или слишком длинное' : /profile_missing/.test(m) ? 'У аккаунта нет ника' : netErr(er) ? 'Нет связи с сервером' : 'Сообщение не отправлено');
        if (/muted|banned/.test(m)) await modRefused(/banned/.test(m) ? 'temp_ban' : 'mute');
      } finally { chatBusy = false; renderModStatus(); if (!say && !modStatus?.active) $('chatIn').focus(); }
    });
    $('chatEmojiBtn').addEventListener('click', () => {
      if (!sess) return;
      if ($('chatEmojiPicker').hidden) renderEmojiPicker();
      $('chatEmojiPicker').hidden = !$('chatEmojiPicker').hidden;
    });
    $('chatEmojiPicker').addEventListener('click', e => {
      const btn = e.target.closest('[data-emote]'); if (!btn || !sess) return;
      const input = $('chatIn'), token = btn.dataset.emote;
      const start = input.selectionStart ?? input.value.length, end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + token + input.value.slice(end);
      const pos = start + token.length; input.focus(); input.setSelectionRange(pos, pos);
      emoUsed(token); $('chatEmojiPicker').hidden = true;
    });
    const CHAT_REPORT_REASONS = [
      ['insult', 'Оскорбление или унижение'],
      ['threats', 'Угрозы или травля'],
      ['spam', 'Спам или флуд'],
      ['inappropriate', 'Неприемлемый контент'],
      ['advertising', 'Реклама или мошенничество'],
      ['other', 'Другая причина']
    ];
    let chatReportDialog = null, chatReportButton = null, chatReportBusy = false;
    function ensureChatReportDialog() {
      if (chatReportDialog) return chatReportDialog;
      if (!document.getElementById('chatReportDialogStyle')) {
        const style = document.createElement('style');
        style.id = 'chatReportDialogStyle';
        style.textContent = '#chatReportDialog{width:min(460px,calc(100% - 28px));max-width:460px;border:1px solid rgba(120,220,255,.35);border-radius:18px;padding:0;background:#111326;color:#f5f4ff;box-shadow:0 24px 80px #000b}#chatReportDialog::backdrop{background:rgba(4,5,15,.78);backdrop-filter:blur(4px)}#chatReportDialog .crd{padding:20px;display:grid;gap:12px}#chatReportDialog h3{margin:0;font-size:1.12rem}#chatReportDialog p{margin:0;color:#b9bad0;font-size:.86rem;line-height:1.4}#chatReportDialog label{display:grid;gap:6px;font-size:.88rem;font-weight:700}#chatReportDialog select,#chatReportDialog textarea{width:100%;box-sizing:border-box;border:1px solid #454663;border-radius:10px;background:#1a1c35;color:#fff;padding:11px;font:inherit}#chatReportDialog textarea{min-height:92px;resize:vertical}#chatReportDialog .crd-actions{display:flex;gap:9px;justify-content:flex-end;flex-wrap:wrap}#chatReportDialog button{border:1px solid #555878;border-radius:10px;padding:10px 14px;background:#282b4a;color:#fff;font:inherit;font-weight:700}#chatReportDialog button[type=submit]{background:#245b78;border-color:#3d9ac0}#chatReportDialog button:disabled{opacity:.55}';
        document.head.appendChild(style);
      }
      const dialog = document.createElement('dialog');
      dialog.id = 'chatReportDialog';
      dialog.innerHTML = '<form class="crd" id="chatReportForm"><h3>Пожаловаться на сообщение</h3><p>Выбери причину. Пояснение необязательно, но поможет модератору разобраться.</p><label>Причина<select id="chatReportReason" required>' +
        CHAT_REPORT_REASONS.map(([value,label]) => '<option value="' + value + '">' + label + '</option>').join('') +
        '</select></label><label>Пояснение (необязательно)<textarea id="chatReportDetails" maxlength="500" placeholder="Что именно нарушает правила? До 500 символов"></textarea></label><div class="crd-actions"><button type="button" id="chatReportCancel">Отмена</button><button type="submit" id="chatReportSubmit">Отправить жалобу</button></div></form>';
      document.body.appendChild(dialog);
      dialog.querySelector('#chatReportCancel').addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
      dialog.querySelector('#chatReportForm').addEventListener('submit', submitChatReport);
      chatReportDialog = dialog;
      return dialog;
    }
    function openChatReport(button) {
      if (!sess) { toast('Войди в аккаунт, чтобы пожаловаться'); return; }
      chatReportButton = button;
      const dialog = ensureChatReportDialog();
      dialog.querySelector('#chatReportReason').value = 'other';
      dialog.querySelector('#chatReportDetails').value = '';
      dialog.querySelector('#chatReportSubmit').disabled = false;
      if (!dialog.open) dialog.showModal();
    }
    async function submitChatReport(event) {
      event.preventDefault();
      if (chatReportBusy || !chatReportButton || !sess) return;
      const dialog = ensureChatReportDialog();
      const submit = dialog.querySelector('#chatReportSubmit');
      const category = dialog.querySelector('#chatReportReason').value;
      const details = dialog.querySelector('#chatReportDetails').value.trim();
      chatReportBusy = true; submit.disabled = true;
      const { data, error } = await sb.rpc('kapli_chat_report', {
        p_message: Number(chatReportButton.dataset.rep),
        p_reason_category: category,
        p_reason_details: details || null
      }).then(r => r, er => ({ error: er }));
      chatReportBusy = false; submit.disabled = false;
      if (error) { toast(netErr(error) ? 'Нет связи с сервером' : 'Жалоба не отправлена'); return; }
      if (data === 'already') toast('Ты уже пожаловался на это сообщение');
      else if (data === 'none') toast('Это сообщение больше нельзя отправить на проверку');
      else toast('Жалоба отправлена, спасибо');
      if (data === 'reported' || data === 'already' || data === 'none') {
        if (data !== 'reported') chatReportButton.remove();
        else chatReportButton.remove();
        chatReportButton = null;
        dialog.close();
      }
    }
    $('chatList').addEventListener('click', e => {
      const emo = e.target.closest('.chat-inline-emoji'); if (emo) { emoReplay(emo); return; }
      const who = e.target.closest('[data-pc]'); if (who) { openPlayerCard(who.dataset.pc); return; }
      const b = e.target.closest('[data-rep]'); if (!b || b.disabled) return;
      openChatReport(b);
    });
    $('chatBtn').addEventListener('click', () => openChat());
    $('chatBack').addEventListener('click', closeChat);

    // ---------- clans: announced, not built yet ----------
    let clanFrom = 'clanBtn';
    const openClans = from => { clanFrom = from; showCard('clanCard'); $('clanBack').focus(); }, openOnline = () => { showCard('onlineCard'); $('onlineBack').focus(); };
    $('clanBtn').addEventListener('click', () => { if (ONLINE_SOON) openOnline(); else openClans('clanBtn'); });
    $('onlineClans').addEventListener('click', () => openClans('onlineClans'));
    $('onlineBack').addEventListener('click', () => { showCard('menuCard'); $('clanBtn').focus(); });
    $('clanBack').addEventListener('click', () => { showCard(clanFrom === 'onlineClans' ? 'onlineCard' : 'menuCard'); $(clanFrom).focus(); });
    $('chatTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-ct]'); if (b && b.dataset.ct !== ctTab) openChat(b.dataset.ct);
    });
    const ctOpen = li => { const d = li.dataset; if (d.dmo === '__kapli_arbiter__') openDm(d.dmo); else if (d.dmo) frAct('dm', d.dmo); else if (d.sysq) supOne(+d.sysq); else if (d.sysr) { const l = roleList.find(x => x.id === +d.sysr); if (l) roleOne(l); } else recvOpen();
      if (d.sysk !== undefined && sysKeep) sysKeep.fresh = false; if (!d.dmo) { ctDraw(); frBadge(); } };
    $('chatRows').addEventListener('click', e => { const li = e.target.closest('li[role="button"]'); if (li) ctOpen(li); });
    $('chatRows').addEventListener('keydown', e => { const li = e.target.closest('li[role="button"]'); if (li && e.target === li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ctOpen(li); } });
    $('chatAge').addEventListener('click', e => { if (e.target.closest('[data-agesup]')) ageTell(); });
    $('chatClanMore').addEventListener('click', () => { closeChat(); openClans('clanBtn'); });

    // ---------- friends, private messages, block list, gifts, online status (server: FRIENDS-DM-MIGRATION.sql) ----------
    const FR = { list: [], blocks: [], threads: [], thrErr: null, counts: { requests: 0, unread: 0, gifts: 0 }, tab: 'friends', timer: null, ch: null, off: false, dm: null, dmLast: 0, dmPoll: null, dmBusy: false };
    const frErr = e => netErr(e) ? 'Нет связи с сервером.' : /kapli_|function|PGRST20|schema cache/i.test(String((e && (e.message || e.code)) || '')) ? 'Друзья ещё не включены на сервере.' : 'Не получилось, попробуй ещё раз.';
    const thrTime = t => { if (!t) return ''; const d = new Date(t), n = new Date(), day = 864e5, d0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
      if (d >= d0) return hhmm(t); if (d >= d0 - day) return 'вчера'; if (d >= d0 - 6 * day) return d.toLocaleDateString(KAPLI_LOC, { weekday: 'short' });
      return d.toLocaleDateString(KAPLI_LOC, { day: 'numeric', month: 'short' }).replace('.', ''); };
    // 2.7.3: the real time the player was last in the game — «сегодня в 14:05», «вчера в 22:10», «21 ноября в 18:40»
    const agoTxt = t => { if (!t) return 'давно не заходил(а)'; const d = new Date(t), now = new Date(), m = Math.round((now - d) / 6e4);
      if (!(m >= 0)) return 'был(а) недавно'; if (m < 60) return `был(а) ${Math.max(1, m)} мин назад`;
      const hm = d.toLocaleTimeString(KAPLI_LOC, { hour: '2-digit', minute: '2-digit' }), day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), dd = Math.round((day(now) - day(d)) / 864e5);
      if (dd === 0) return `был(а) сегодня в ${hm}`; if (dd === 1) return `был(а) вчера в ${hm}`;
      return `был(а) ${d.toLocaleDateString(KAPLI_LOC, d.getFullYear() === now.getFullYear() ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' })} в ${hm}`; };
    async function frRpc(fn, args) { if (tnOn()) return tnRpc(fn, args || {}); await ensureClient(); const { data, error } = await withTimeout(sb.rpc(fn, args || {}), 9000); if (error) throw error; return data; }
    function frBadge() {
      const put = (b, n) => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }, q = sess ? FR.counts.requests : 0, d = sess ? dmNew() : 0, y = sysNew();
      put($('frBadge'), q); put($('chatBadge'), d + y); ctCount();
      $('frBtn').setAttribute('aria-label', q ? `Друзья: заявок ${q}` : 'Друзья'); $('chatBtn').setAttribute('aria-label', d + y ? `Чат: непрочитанных ${d + y}` : 'Чат');
    }
    // every minute while the game is open: online mark + counters; waiting gifts are claimed into the save
    async function frPing() {
      if (!sess || FR.off || document.hidden) return;
      try {
        const ver = typeof APP_LABEL !== 'undefined' ? APP_LABEL : '';
        let c; try { c = FR.noVer ? await frRpc('kapli_ping') : await frRpc('kapli_ping', { p_ver: ver }); }
        catch (e) { if (!FR.noVer && /PGRST202|Could not find the function/i.test(String((e && (e.message || e.code)) || e))) { FR.noVer = true; c = await frRpc('kapli_ping'); } else throw e; }
        const before = FR.counts, oldSystem = FR.threads.find(x => x.system), oldSystemUnread = oldSystem?.unread || 0, oldSystemLastId = Math.max(oldSystem?.last_id || 0, FR.systemLastId || 0);
        let systemUnread = oldSystemUnread, systemLastId = oldSystemLastId, systemChanged = false;
        try {
          const sys = await frRpc('kapli_mod_my_system_thread');
          if (Array.isArray(sys) && sys[0]?.last_id) {
            systemLastId = sys[0].last_id;
            systemUnread = sys[0].unread || 0;
            systemChanged = systemLastId !== oldSystemLastId;
            const item = { nickname: '__kapli_arbiter__', system: true, last_id: sys[0].last_id, last_body: sys[0].last_body, last_at: sys[0].last_at, last_mine: false, unread: systemUnread };
            const at = FR.threads.findIndex(x => x.system); if (at >= 0) FR.threads[at] = item; else FR.threads.unshift(item);
          } else {
            const hadSystemThread = (FR.threads || []).some(x => x.system);
            FR.threads = (FR.threads || []).filter(x => !x.system);
            systemUnread = 0;
            systemChanged = hadSystemThread;
          }
          FR.systemLastId = systemLastId;
        } catch (_) {}
        FR.counts = { ...(c || FR.counts), unread: ((c && c.unread) || 0) + systemUnread }; frBadge();
        if (systemChanged && !$('chatCard').hidden && ctTab === 'sys') ctDraw();
        if (systemLastId > oldSystemLastId) {
          if (FR.dm === '__kapli_arbiter__' && !$('dmCard').hidden) dmFetch(true).catch(() => {});
          else if ($('chatCard').hidden || ctTab !== 'sys') toast('⚖️ Новое сообщение от Арбитра Суда');
        }
        if (c.requests > before.requests && $('friendsCard').hidden) toast('👥 Новая заявка в друзья');
        if (c.gifts) await frClaim();
      } catch (e) {
        // 2.5: one failed ping used to switch the online mark off until the next sign-in, so a player who kept playing
        // showed «был(а) N дн. назад». Now only a missing server part stops it; an expired session is refreshed and the
        // next minute tries again
        if (netErr(e)) return;
        const t = String((e && (e.message || e.code)) || e || '');
        if (/PGRST202|Could not find the function|does not exist/i.test(t)) FR.off = true;
        else if (/JWT|401|PGRST301|expired/i.test(t)) { try { await sb.auth.refreshSession(); } catch (er) {} }
      }
    }
    async function frClaim() {
      const got = await frRpc('kapli_gifts_claim'); if (!got || !got.length) return;
      const sum = got.reduce((a, g) => a + g.amount, 0); save.coins += sum; persist(); renderAll(); walletSoon(1500);   // the server put them in the wallet already
      toast(got.length === 1 ? `🎁 Подарок от ${got[0].nickname}: +${sum} ◆` : `🎁 Подарки от друзей (${got.length}): +${sum} ◆`);
      FR.counts.gifts = 0;
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && FR.timer) frPing(); });   // back in the game: «в игре» at once, not in a minute
    function frStart() {
      frStop(); FR.off = false; frPing(); FR.timer = setInterval(frPing, 60000);
      ensureClient().then(() => {
        if (!sess) return;
        FR.ch = sb.channel('kapli-dm-' + sess.user.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kapli_dm', filter: `recipient=eq.${sess.user.id}` }, () => {
          if (FR.dm && !$('dmCard').hidden) { dmFetch(true).catch(() => {}); return; }
          FR.counts.unread++; frBadge(); toast('💬 Новое личное сообщение');
          if (!$('friendsCard').hidden || !$('chatCard').hidden) frLoad().catch(() => {});
        }).subscribe();
      }).catch(() => {});
    }
    function frStop() { clearInterval(FR.timer); FR.timer = null; if (FR.ch && sb) { sb.removeChannel(FR.ch); FR.ch = null; } FR.counts = { requests: 0, unread: 0, gifts: 0 }; FR.list = []; FR.threads = []; supList = []; roleList = []; roleLoad.off = false; sysKeep = null; sysMore.off = false; frBadge(); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && sess && FR.timer) frPing(); });

    // ---- the friends window ----
    const frRel = nick => { const n = String(nick).toLowerCase(), f = FR.list.find(x => x.nickname.toLowerCase() === n); if (f) return f.status;
      return FR.blocks.some(x => x.nickname.toLowerCase() === n) ? 'blocked' : 'none'; };
    async function frLoad() {
      if (!sess && !tnOn()) return;
      try { const [l, b, t, sys] = await Promise.all([frRpc('kapli_friends'), frRpc('kapli_blocks'), frRpc('kapli_dm_threads').catch(e => { FR.thrErr = e; return null; }), frRpc('kapli_mod_my_system_thread').catch(() => [])]);
        FR.list = l || []; FR.blocks = b || []; if (t) { FR.threads = t; FR.thrErr = null; }
        FR.threads = (FR.threads || []).filter(x => !x.system);
        if (Array.isArray(sys) && sys[0] && sys[0].last_id) FR.threads.unshift({ nickname: '__kapli_arbiter__', system: true, last_id: sys[0].last_id, last_body: sys[0].last_body, last_at: sys[0].last_at, last_mine: false, unread: sys[0].unread || 0 });
        FR.counts.requests = FR.list.filter(f => f.status === 'incoming').length; FR.counts.unread = FR.list.reduce((a, f) => a + (f.unread || 0), 0) + (FR.threads.find(x => x.system)?.unread || 0); frBadge();
        if (!$('friendsCard').hidden) frRender(); if (!$('chatCard').hidden && (ctTab === 'dm' || ctTab === 'sys')) ctDraw(); }
      catch (e) { if (!$('friendsCard').hidden) $('frList').innerHTML = emptyHTML(frErr(e), 'sad', 'friends'); throw e; }
    }
    function frRender() {
      const fr = FR.list.filter(f => f.status === 'friend'), rq = FR.list.filter(f => f.status !== 'friend');
      const inc = rq.filter(f => f.status === 'incoming').length;
      $('frTabs').innerHTML = [['friends', `<ui-i n="friends"></ui-i> Друзья${fr.length ? ` · ${fr.length}` : ''}`], ['req', `<ui-i n="mail"></ui-i> Заявки${inc ? ` · ${inc}` : ''}`], ['blocked', '<ui-i n="ban"></ui-i> Чёрный список']]
        .map(([k, n]) => `<button class="tab" role="tab" data-frt="${k}" aria-selected="${FR.tab === k}">${n}</button>`).join('');
      const who = f => `<span class="rk-who" data-who="${escHtml(keepN(f.nickname))}">${whoHTML(f.nickname, null)}</span>`;
      const nk = f => escHtml(keepN(f.nickname));
      let html = '';
      if (FR.tab === 'friends') html = fr.length ? fr.map(f => `<li class="fr-row" data-pc="${nk(f)}" tabindex="0" role="button" aria-label="Профиль игрока ${nk(f)}">${who(f)}` +
          `<small class="fr-st ${f.online ? 'on' : ''}">${f.online ? '● в игре' : agoTxt(f.last_seen)}</small>` +
          `<span class="fr-acts"><button class="fr-b" data-fa="dm" data-nick="${nk(f)}" aria-label="Написать ${nk(f)}${f.unread ? `, непрочитанных ${f.unread}` : ''}"><ui-i n="chat"></ui-i>${f.unread ? `<i class="fr-n">${f.unread}</i>` : ''}</button>` +
          `<button class="fr-b" data-fa="gift" data-nick="${nk(f)}" ${f.gift_sent ? 'disabled title="Подарок уже отправлен сегодня"' : 'title="Подарить 100 ◆ (раз в день)"'} aria-label="Подарок для ${nk(f)}"><ui-i n="gift"></ui-i></button></span></li>`).join('')
        : emptyHTML('Друзей пока нет. Найди игрока по нику или ID — или нажми на ник в рейтинге или чате.', 'search');
      else if (FR.tab === 'req') html = rq.length ? rq.map(f => `<li class="fr-row" data-pc="${nk(f)}" tabindex="0" role="button" aria-label="Профиль игрока ${nk(f)}">${who(f)}` +
          (f.status === 'incoming' ? `<small class="fr-st">хочет дружить</small><span class="fr-acts"><button class="btn fr-sm" data-fa="accept" data-nick="${nk(f)}">Принять</button><button class="btn ghost fr-sm" data-fa="decline" data-nick="${nk(f)}">Нет</button></span>`
            : `<small class="fr-st">заявка отправлена</small><span class="fr-acts"><button class="btn ghost fr-sm" data-fa="cancel" data-nick="${nk(f)}">Отменить</button></span>`) + '</li>').join('')
        : emptyHTML('Заявок нет.', 'sleep');
      else html = FR.blocks.length ? FR.blocks.map(f => `<li class="fr-row">${who(f)}<small class="fr-st">заблокирован(а)</small><span class="fr-acts"><button class="btn ghost fr-sm" data-fa="unblock" data-nick="${nk(f)}">Разблокировать</button></span></li>`).join('')
        : emptyHTML('Чёрный список пуст. Заблокированный игрок не может присылать заявки, сообщения и подарки.', 'happy');
      $('frList').innerHTML = html; decorateWho($('frList'));
    }
    async function openFriends(keepTab) {
      showCard('friendsCard'); $('frNote').textContent = '';
      if (tnOn()) $('frNote').innerHTML = placeLine(KAPLI_PLACE.t.friends, 'acct');   // the test shows a pretend friend to a guest, the line would not be seen otherwise
      const on = !!sess || tnOn(); $('frIn').disabled = $('frAddBtn').disabled = !on;
      $('frTabs').hidden = !on;
      if (!on) { $('frTabs').innerHTML = ''; $('frList').innerHTML = `<li class="pl-row">${placeLine(KAPLI_PLACE.t.friends, 'acct')}${placeJoin()}</li>`; $('frBack').focus(); return; }
      if (keepTab !== true) { FR.tab = FR.counts.requests ? 'req' : 'friends'; FR.fromChat = false; }
      $('frList').innerHTML = skelHTML(5); $('frBack').focus();
      try { await frLoad(); frRender(); if (FR.counts.gifts) frClaim().catch(() => {}); } catch (e) {}
    }
    const FA_TXT = { sent: 'Заявка отправлена', accepted: 'Теперь вы друзья!', already: 'Вы уже друзья', pending: 'Заявка уже отправлена — ждём ответа', self: 'Это ты 🙂',
      not_found: 'Игрок не найден — проверь ник или ID', unavailable: 'Нельзя отправить заявку этому игроку', limit: 'Лимит: 200 друзей и 30 открытых заявок',
      declined: 'Заявка отклонена', removed: 'Готово', blocked: 'Игрок в чёрном списке', unblocked: 'Игрок убран из чёрного списка', none: 'Уже неактуально', not_friends: 'Подарки — только друзьям' };
    // one action from the friends window or a player card; returns the server answer
    async function frAct(act, nick) {
      if (!sess && !tnOn()) { toast('Войди в аккаунт'); return null; }
      if (act === 'remove' && !await askBox(`Удалить ${nick} из друзей?`, '<p>Переписка с этим игроком закроется. Подружиться можно будет снова.</p>', 'Удалить', 'Отмена')) return null;
      if (act === 'block' && !await askBox(`Заблокировать ${nick}?`, '<p>Дружба и переписка прекратятся. Убрать игрока из чёрного списка можно в «Друзьях».</p>', 'Заблокировать', 'Отмена')) return null;
      if ((act === 'dm' || act === 'add' || act === 'accept') && sess && !await ageAsk() && !(ageShut() && await ageTell())) return null;
      if (act === 'dm') { openDm(nick); return 'dm'; }
      try {
        const r = act === 'add' ? await frRpc('kapli_friend_request', { p_query: nick })
          : act === 'accept' || act === 'decline' ? await frRpc('kapli_friend_respond', { p_nick: nick, p_accept: act === 'accept' })
          : act === 'cancel' || act === 'remove' ? await frRpc('kapli_friend_remove', { p_nick: nick })
          : act === 'block' || act === 'unblock' ? await frRpc('kapli_block', { p_nick: nick, p_on: act === 'block' })
          : act === 'gift' ? await frRpc('kapli_gift_send', { p_nick: nick }) : null;
        toast(act === 'gift' ? (r === 'sent' ? `🎁 Подарок отправлен: ${nick} получит 100 ◆` : r === 'already' ? 'Сегодня ты уже дарил(а) этому другу' : FA_TXT[r] || r)
          : act === 'cancel' && r === 'removed' ? 'Заявка отменена' : act === 'remove' && r === 'removed' ? `${nick} удалён(а) из друзей` : FA_TXT[r] || r);
        await frLoad().catch(() => {}); return r;
      } catch (e) { const t = String((e && e.message) || ''); if (/age_closed/.test(t)) { ageLoad(); ageTell(); } else toast(/peer_closed/.test(t) ? FA_TXT.unavailable : frErr(e)); return null; }
    }
    $('frBtn').addEventListener('click', () => openFriends());
    $('frBack').addEventListener('click', () => { if (FR.fromChat) { FR.fromChat = false; openChat('dm'); return; } showCard('menuCard'); $('frBtn').focus(); });
    // «Начать переписку» in the chat: straight to the list of friends, the way back leads to the chat
    $('chatNew').addEventListener('click', async () => { FR.tab = 'friends'; FR.fromChat = true; await openFriends(true); if (!$('friendsCard').hidden && FR.tab === 'friends' && $('frList').querySelector('[data-fa="dm"]')) $('frNote').textContent = 'Выбери друга и нажми «Написать».'; });
    $('frTabs').addEventListener('click', e => { const b = e.target.closest('[data-frt]'); if (b) { FR.tab = b.dataset.frt; frRender(); const a = $('frTabs').querySelector(`[data-frt="${FR.tab}"]`); if (a) a.focus(); } });
    $('frAdd').addEventListener('submit', async e => {
      e.preventDefault(); const q = $('frIn').value.trim(); if (!q) return;
      $('frAddBtn').disabled = true; const r = await frAct('add', q); $('frAddBtn').disabled = false;
      if (r) { $('frNote').textContent = FA_TXT[r] || ''; if (r === 'sent' || r === 'accepted') { $('frIn').value = ''; FR.tab = r === 'sent' ? 'req' : 'friends'; frRender(); } }
    });
    $('frList').addEventListener('click', async e => {
      const b = e.target.closest('[data-fa]');
      if (b) { b.disabled = true; await frAct(b.dataset.fa, b.dataset.nick); if (b.isConnected) b.disabled = false; return; }
      const row = e.target.closest('[data-pc]'); if (row) openPlayerCard(row.dataset.pc);
    });
    $('frList').addEventListener('keydown', e => { const r = e.target.closest('[data-pc]'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPlayerCard(r.dataset.pc); } });

    // ---- actions on another player's card ----
    async function pcSocial(nick, box) {
      if ((!sess && !tnOn()) || !nick || nick === Net.nick) { box.innerHTML = sess || nick === Net.nick ? '' : placeLine(KAPLI_PLACE.t.card, 'acct'); return; }
      box.innerHTML = '<p class="empty-note">…</p>';
      try { await frLoad(); } catch (e) { box.innerHTML = `<p class="info-note">${frErr(e)}</p>`; return; }
      const rel = frRel(nick), f = FR.list.find(x => x.nickname.toLowerCase() === nick.toLowerCase()), n = escHtml(keepN(nick));
      const B = (a, t, cls = 'ghost', dis) => `<button class="btn ${cls}" data-fa="${a}" data-nick="${n}" ${dis ? 'disabled' : ''}>${t}</button>`;
      box.innerHTML = (f && f.status === 'friend' ? `<small class="fr-st ${f.online ? 'on' : ''}">${f.online ? '● в игре' : agoTxt(f.last_seen)}</small>` : '') + '<div class="pc-acts">' + (
        rel === 'friend' ? B('dm', `<ui-i n="chat"></ui-i> Написать${f.unread ? ` · ${f.unread}` : ''}`, '') + B('gift', f.gift_sent ? '<ui-i n="gift"></ui-i> Подарено сегодня' : '<ui-i n="gift"></ui-i> Подарить 100 ◆', 'ghost', f.gift_sent) + B('remove', 'Удалить из друзей') + B('block', '<ui-i n="ban"></ui-i> Заблокировать')
        : rel === 'incoming' ? B('accept', '✓ Принять заявку', '') + B('decline', 'Отклонить') + B('block', '<ui-i n="ban"></ui-i> Заблокировать')
        : rel === 'outgoing' ? B('cancel', 'Отменить заявку') + B('block', '<ui-i n="ban"></ui-i> Заблокировать')
        : rel === 'blocked' ? B('unblock', 'Разблокировать')
        : B('add', '<ui-i n="friends"></ui-i> Добавить в друзья', '') + B('block', '<ui-i n="ban"></ui-i> Заблокировать')) + '</div>';
    }
    async function pcSocialClick(e, box) {
      const b = e.target.closest('[data-fa]'); if (!b) return;
      const nick = b.dataset.nick; b.disabled = true;
      if (b.dataset.fa === 'dm') { if (await frAct('dm', nick)) $('pcModal').hidden = true; else b.disabled = false; return; }   // asks about 14 like the other ways into a chat
      await frAct(b.dataset.fa, nick); if (box.isConnected && !$('pcModal').hidden) pcSocial(nick, box);
    }

    // Theme chooser: preview is temporary until Apply; settings are local to this device.
    function readChatTheme(key) { let t='default'; try { t=localStorage.getItem(key)||'default'; } catch(e) {} return ['default','cosmos','aurora','sakura','drops'].includes(t)||chatBgOwned(t)?t:'default'; }   // a crafted scene counts only while it is owned
    function paintChatTheme(cardId, theme) { const card=$(cardId); if(!card)return; card.classList.toggle('chat-themed',theme!=='default'); card.dataset.chatTheme=theme; syncChatBg(card, theme); }
    // Chat scene: an <object> with the theme's SVG, so its animation can be driven from here.
    // It advances at most CHAT_BG_FPS times a second, stands still while the chat scrolls, and stops when the chat is off screen.
    // Until the document loads (or if it cannot be scripted) the CSS background of the card shows the same scene.
    const CHAT_BG_FPS = 30, CHAT_BG_HOLD = 220;
    const chatBgSeen = new Set(); let chatBgRaf = 0, chatBgLast = 0, chatBgHold = 0;
    const chatBgIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? chatBgSeen.add(e.target) : chatBgSeen.delete(e.target)); chatBgKick(); }) : null;
    function chatBgKick() { if (!chatBgRaf && chatBgSeen.size && !document.hidden) { chatBgLast = 0; chatBgRaf = requestAnimationFrame(chatBgTick); } }
    function chatBgTick(now) {
      chatBgRaf = 0; if (!chatBgSeen.size || document.hidden) return;
      chatBgRaf = requestAnimationFrame(chatBgTick);
      if (!chatBgLast) { chatBgLast = now; return; }
      if (now < chatBgHold) { chatBgLast = now; return; }
      const dt = now - chatBgLast; if (dt < 1000 / CHAT_BG_FPS - 2) return;
      chatBgLast = now;
      chatBgSeen.forEach(o => { if (!o._svg) return; o._t += Math.min(dt, 120) / 1000; try { o._svg.setCurrentTime(o._t); } catch (e) {} });
    }
    document.addEventListener('visibilitychange', chatBgKick);
    document.addEventListener('gesturestart', e => e.preventDefault());   // iOS ignores user-scalable=no; this stops its pinch zoom
    function dropChatBg(card, o) { if (chatBgIO) chatBgIO.unobserve(o); chatBgSeen.delete(o); o.remove(); card.classList.remove('chat-bg-on'); }
    function syncChatBg(card, theme) {
      let o = card.querySelector(':scope > .chat-bg');
      if (o && o.dataset.theme === theme) return;
      if (o) dropChatBg(card, o);
      if (theme === 'default' || !chatBgIO) return;
      o = document.createElement('object'); o.className = 'chat-bg'; o.type = 'image/svg+xml'; o.dataset.theme = theme; o.tabIndex = -1; o.setAttribute('aria-hidden', 'true');
      o.addEventListener('load', () => {
        let svg = null; try { svg = o.contentDocument && o.contentDocument.documentElement; } catch (e) {}
        if (!o.isConnected) return;
        if (!svg || !svg.pauseAnimations || !svg.setCurrentTime) { dropChatBg(card, o); return; }
        svg.pauseAnimations(); o._svg = svg; o._t = 0; card.classList.add('chat-bg-on'); chatBgIO.observe(o);
      });
      o.addEventListener('error', () => { if (o.isConnected) dropChatBg(card, o); });
      o.data = 'chat-' + theme + '.svg';
      card.prepend(o);
      if (!card._chatBgScroll) { card._chatBgScroll = true; card.addEventListener('scroll', () => { chatBgHold = performance.now() + CHAT_BG_HOLD; }, { capture: true, passive: true }); }
    }
    let activeThemePreview = null;
    const themeNames = { cosmos: '🌌 Космос', aurora: '🌠 Аврора', sakura: '🌸 Сакура', drops: '💧 Капли', 'chronos-workshop': '⚙ Мастерская часовщика', 'chronos-city': '🕰 Город башенных часов', 'chronos-heart': '✨ Сердце механизма', 'duo-border': '👥 Граница', 'duo-backtoback': '👥 Плечом к плечу', default: 'Стандартный фон' };
    const themeFull = $('themeFullPreview'), themeFullScene = $('themeFullScene'), themeFullTitle = $('themeFullTitle');
    const themeFullApply = $('themeFullApply'), themeFullBack = $('themeFullBack'), themeFullBackBottom = $('themeFullBackBottom');
    const THEME_ORDER = ['cosmos', 'aurora', 'sakura', 'drops', ...CHAT_BG_ALL.map(b => b.id)];
    const themeLocked = t => CHAT_BG_ALL.some(b => b.id === t) && !chatBgOwned(t);
    const lockWhy = t => { const m = CHAT_BG_MODE.find(b => b.id === t); return m ? `${m.need} ${m.unit} в «${MODES[m.mode].name}» (сейчас ${(((save.duo || {})[m.mode] || {}).games || 0)})` : ''; };
    const flipThemeFull = d => { if (!activeThemePreview) return; const i = THEME_ORDER.indexOf(activeThemePreview.pending); openThemeFullPreview(activeThemePreview, THEME_ORDER[(i + d + THEME_ORDER.length) % THEME_ORDER.length]); };
    $('themeFullPrev').addEventListener('click', () => flipThemeFull(-1));
    $('themeFullNext').addEventListener('click', () => flipThemeFull(1));
    function closeThemeFullPreview() { if (!activeThemePreview) return; themeFull.hidden = true; activeThemePreview = null; }
    function openThemeFullPreview(ctx, theme) {
      activeThemePreview = { ...ctx, pending: theme };
      themeFullScene.dataset.themePreview = theme;
      themeFullTitle.textContent = themeNames[theme] || 'Оформление';
      const i = THEME_ORDER.indexOf(theme); $('themeFullN').textContent = i < 0 ? '' : `${i + 1} / ${THEME_ORDER.length}`;
      themeFullApply.textContent = themeLocked(theme) ? (lockWhy(theme) ? `🔒 ${lockWhy(theme)}` : '🔒 Создаётся в мастерской') : 'Применить фон';
      themeFull.hidden = false;
      themeFullApply.focus();
    }
    function commitTheme(ctx, theme) {
      if (themeLocked(theme)) { toast(lockWhy(theme) ? `Этот фон — награда: ${lockWhy(theme)}` : 'Этот фон создаётся в мастерской, серия «Хронос»'); return; }   // looking is free, applying needs the crafted scene
      const key = ctx.keyFn();
      try { if (theme === 'default') localStorage.removeItem(key); else localStorage.setItem(key, theme); } catch (e) {}
      paintChatTheme(ctx.cardId, theme);
      ctx.saved = theme;
      ctx.pending = theme;
      ctx.dismiss(false);
      closeThemeFullPreview();
    }
    themeFullBack.addEventListener('click', closeThemeFullPreview);
    themeFullBackBottom.addEventListener('click', closeThemeFullPreview);
    themeFullApply.addEventListener('click', () => { if (activeThemePreview) commitTheme(activeThemePreview, activeThemePreview.pending); });
    document.addEventListener('keydown', e => { if (!activeThemePreview) return; if (e.key === 'Escape') closeThemeFullPreview(); else if (e.key === 'ArrowLeft') flipThemeFull(-1); else if (e.key === 'ArrowRight') flipThemeFull(1); });
    function setupThemePicker(prefix, cardId, keyFn) {
      const panel=$(prefix+'ThemePanel'), gear=$(prefix+'ThemeGear'), close=$(prefix+'ThemeClose'), reset=$(prefix+'ThemeReset'), apply=$(prefix+'ThemeApply');
      if(!panel||!gear||!close||!reset||!apply)return;
      const ctx = { cardId, keyFn, saved:'default', pending:'default', dismiss:null };
      const choices=[...panel.querySelectorAll('[data-theme-choice]')];
      const mark=()=>choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===ctx.pending)));
      const dismiss=restore=>{if(restore)paintChatTheme(cardId,ctx.saved);panel.hidden=true;gear.setAttribute('aria-expanded','false');};
      ctx.dismiss=dismiss;
      const open=()=>{ctx.saved=readChatTheme(keyFn());ctx.pending=ctx.saved;paintChatTheme(cardId,ctx.pending);mark();choices.forEach(b=>b.classList.toggle('locked',themeLocked(b.dataset.themeChoice)));panel.hidden=false;gear.setAttribute('aria-expanded','true');};
      gear.setAttribute('aria-expanded','false');gear.addEventListener('click',()=>panel.hidden?open():dismiss(true));
      close.addEventListener('click',()=>dismiss(true));
      choices.forEach(b=>b.addEventListener('click',()=>{ctx.pending=b.dataset.themeChoice;paintChatTheme(cardId,ctx.pending);mark();}));
      panel.querySelectorAll('[data-theme-eye]').forEach(b=>b.addEventListener('click',()=>openThemeFullPreview(ctx,b.dataset.themeEye)));
      reset.addEventListener('click',()=>{ctx.pending='default';paintChatTheme(cardId,ctx.pending);mark();});
      apply.addEventListener('click',()=>commitTheme(ctx,ctx.pending));
    }
    // full-screen preview of any chat scene from outside the chat (workshop cards): «Применить» sets it for the general chat once crafted
    Net.previewChatTheme = theme => { const ctx = { cardId: 'chatCard', keyFn: () => 'kapli3d-chat-theme', saved: readChatTheme('kapli3d-chat-theme'), pending: theme, dismiss: () => {} }; openThemeFullPreview(ctx, theme); };
    function applySavedChatTheme(cardId,key) { paintChatTheme(cardId,readChatTheme(key)); }
    setupThemePicker('chat','chatCard',()=> 'kapli3d-chat-theme');
    setupThemePicker('dm','dmCard',()=> 'kapli3d-dm-theme:'+encodeURIComponent((FR.dm||'').toLowerCase()));

    // ---- one private conversation ----
    function dmAdd(m) {
      const list = $('dmList'), old = list.querySelector(`[data-dm="${m.id}"]`);
      if (old) { const rd = m.mine && m.read_at && old.querySelector('.dm-rd'); if (rd) { rd.title = 'Прочитано'; rd.textContent = '✓✓'; } return; }
      list.querySelectorAll('.empty-box, .empty-note, .skel, .sr-only').forEach(x => x.remove());
      FR.dmLast = Math.max(FR.dmLast, m.id);
      const near = list.scrollHeight - list.scrollTop - list.clientHeight < 60, li = document.createElement('li');
      li.dataset.dm = m.id; if (m.system && m.expires_at) li.dataset.expires = String(new Date(m.expires_at).getTime()); if (m.mine) li.className = 'me';
      if (m.system) { li.className = 'court'; li.innerHTML = courtHtml(m); } else li.innerHTML = `<b>${m.mine ? 'Ты' : escHtml(keepN(FR.dm))}</b><time>${msgTime(m.created_at)}${m.mine ? ` <span class="dm-rd" title="${m.read_at ? 'Прочитано' : 'Доставлено'}">${m.read_at ? '✓✓' : '✓'}</span>` : ''}</time>` +
        (!m.mine ? `<button class="rep" data-dmrep="${m.id}" title="Пожаловаться" aria-label="Пожаловаться на сообщение">⚑</button>` : '') + `<p translate="no">${chatBodyHtml(m.body, emoFresh(m))}</p>`; if (emoOnly(m.body)) li.classList.add('emo-only');
      list.appendChild(li); while (list.children.length > 200) list.firstChild.remove();
      if (near || m.mine) list.scrollTop = list.scrollHeight;
    }
    async function dmFetch(newer, poll) {
      const nick = FR.dm, system = nick === '__kapli_arbiter__', before = FR.dmLast;
      const rows = system ? await frRpc('kapli_mod_my_system_messages', { p_after: newer ? FR.dmLast : null, p_limit: 60 })
        : await frRpc('kapli_dm_history', { p_nick: nick, p_after: newer ? FR.dmLast : null, p_limit: 60 });
      if (FR.dm !== nick) return;
      (rows || []).reverse().forEach(m => dmAdd(system ? { ...m, system: true } : m));
      if (system) {
        const now = Date.now();
        $('dmList').querySelectorAll('li[data-expires]').forEach(li => { const until = Number(li.dataset.expires); if (until && until <= now) li.remove(); });
        if (!$('dmList').querySelector('li')) $('dmList').innerHTML = emptyHTML('Новых сообщений нет.', 'sleep');
      }
      if (system && (rows || []).length) { frRpc('kapli_mod_my_system_read').then(() => { const t = FR.threads.find(x => x.system); if (t) { FR.counts.unread = Math.max(0, FR.counts.unread - (t.unread || 0)); t.unread = 0; } frBadge(); if (!$('chatCard').hidden && ctTab === 'sys') ctDraw(); }).catch(() => {}); }
      else if ((rows || []).some(r => !r.mine && r.id > before)) { frRpc('kapli_dm_read', { p_nick: nick }).then(() => { frPing(); FR.threads.forEach(t => { if (t.nickname === nick) t.unread = 0; }); }).catch(() => {}); }
      if (!newer && !poll) $('dmList').scrollTop = $('dmList').scrollHeight;
    }
    function dmInfo() {
      try { if (localStorage.getItem('kapli3d-dm-info') === '1.1') return false; localStorage.setItem('kapli3d-dm-info', '1.1'); } catch (e) { if (FR.dmInfo) return false; FR.dmInfo = true; }
      $('tiName').textContent = 'Как проверяются личные сообщения';
      $('tiBody').innerHTML = '<ul class="ti-list"><li>Каждое сообщение проверяет программа. Она ищет оскорбления, спам и подозрительные фразы.</li><li>Сотрудники не читают переписку. Они видят отдельное сообщение, только если на него пожаловались или его отобрала проверка.</li><li>Не отправляй пароли, адреса и данные карт, даже друзьям.</li><li>Если тебе пишут плохое, нажми ⚑ рядом с сообщением.</li></ul><p class="hint"><a href="privacy.html" target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a></p>';
      tiReturn = $('dmBack'); $('tabInfoModal').hidden = false; $('tiOk').focus(); return true;
    }
    async function openDm(nick) {
      if ($('dmCard').hidden) ctFrom = $('friendsCard').hidden ? 'chat' : 'friends'; $('dmBack').textContent = ctFrom === 'chat' ? '← Чат' : '← Друзья';
      chatStop(); FR.dm = nick; FR.dmLast = 0; showCard('dmCard');
      applySavedChatTheme('dmCard', 'kapli3d-dm-theme:' + encodeURIComponent(nick.toLowerCase()));
      const system = nick === '__kapli_arbiter__';
      // the arbiter only writes: no field, no themes, the explanation is above the messages
      $('dmForm').hidden = $('dmThemeGear').hidden = system; if (system) { $('dmThemePanel').hidden = true; paintChatTheme('dmCard', 'default'); $('dmList').before($('dmNote')); } else $('dmForm').after($('dmNote'));
      const f = system ? null : FR.list.find(x => x.nickname.toLowerCase() === nick.toLowerCase()), st = system ? null : (f || FR.threads.find(x => x.nickname.toLowerCase() === nick.toLowerCase()));
      $('dmHead').innerHTML = system ? '<b class="ct-h"><ui-i n="court"></ui-i> <span>Арбитр Суда</span> <i class="recv-sys">Система</i></b>' :
        `<button type="button" class="ch-who" data-pc="${escHtml(keepN(nick))}" data-who="${escHtml(keepN(nick))}" aria-label="Профиль игрока ${escHtml(keepN(nick))}">${whoHTML(nick, null)}</button>` +
        (st ? `<small class="fr-st ${st.online ? 'on' : ''}">${st.online ? '● в игре' : agoTxt(st.last_seen)}</small>` : '');
      if (!system) decorateWho($('dmHead'));
      $('dmList').innerHTML = skelHTML(4); $('dmNote').textContent = system ? 'Арбитр Суда — это система: он пишет автоматически по решениям администрации и модераторов. Ответить ему нельзя, сообщения видны 48 часов.' : 'Сообщения автоматически проверяются на оскорбления и спам. Сотрудники видят текст, только если на него пожаловались или проверка что-то нашла. ⚑ — пожаловаться.';
      const th = system ? null : FR.threads.find(x => x.nickname.toLowerCase() === nick.toLowerCase());
      const canWrite = !system && (!!(f && f.status === 'friend') || !!(th && th.can_write) || !!(save.badges || {}).creator);
      $('dmCard').dataset.canWrite = canWrite ? '1' : '0'; $('dmCard').dataset.system = system ? '1' : '0';
      $('dmIn').value = ''; $('dmIn').disabled = $('dmSend').disabled = !canWrite; $('dmIn').placeholder = system ? 'Только для чтения' : canWrite ? 'Сообщение…' : 'Вы больше не друзья — писать нельзя';
      renderModStatus();
      if (!system && dmInfo()) { /* the first private chat on this device: how messages are checked */ } else if (canWrite && !matchMedia('(hover: none) and (pointer: coarse)').matches) $('dmIn').focus(); else $('dmBack').focus();
      try { await refreshModerationStatus(); await dmFetch(false); $('dmList').querySelectorAll('.skel, .sr-only').forEach(x => x.remove()); if (!$('dmList').querySelector('li')) $('dmList').innerHTML = emptyHTML(system ? 'Новых сообщений нет.' : 'Сообщений пока нет — напиши первым!', 'sleep'); }
      catch (e) { if (FR.dm === nick) $('dmList').innerHTML = emptyHTML(frErr(e)); }
      if (FR.dm !== nick) return;   // another conversation was opened while this one was loading
      clearInterval(FR.dmPoll); // every fifth time the whole page of messages: «прочитано» changes in the old ones too
      let turn = 0; FR.dmPoll = setInterval(() => { if (!$('dmCard').hidden && !document.hidden) dmFetch(system || !!(++turn % 5), true).catch(() => {}); }, 6000);
    }
    function closeDm() { clearInterval(FR.dmPoll); FR.dmPoll = null; const sys = FR.dm === '__kapli_arbiter__'; FR.dm = null; if (ctFrom === 'friends') openFriends(true); else openChat(sys ? 'sys' : 'dm'); }
    const DM_ERR = { not_friends: 'Писать можно только друзьям', too_fast: 'Отправлять сообщения можно не чаще одного раза в 3 секунды', daily_limit: 'На сегодня лимит сообщений исчерпан', muted: '', banned: '', empty: '', age_closed: AGE_SHUT, peer_closed: 'Этому игроку сейчас нельзя написать' };
    $('dmForm').addEventListener('submit', async e => {
      e.preventDefault(); const say = $('dmForm').dataset.say || ''; delete $('dmForm').dataset.say;
      const t = emoGuard((say || $('dmIn').value).trim()); if (!t || !FR.dm || FR.dmBusy) return;
      FR.dmBusy = true; $('dmSend').disabled = true;
      try {
        const sent = await frRpc('kapli_dm_send', { p_nick: FR.dm, p_body: t });
        if (!sent || !sent.length) { toast('Сообщение не отправлено: проверь текст и соблюдай интервал 3 секунды. Не повторяй одинаковые сообщения.'); }
        else { if (!say) $('dmIn').value = ''; await dmFetch(true); }
      }
      catch (er) { const k = Object.keys(DM_ERR).find(k => String(er.message || '').includes(k)); if (k === 'age_closed') { ageLoad(); ageTell(); } else if (k !== 'muted' && k !== 'banned') toast(k ? DM_ERR[k] || 'Пустое сообщение' : frErr(er)); if (k === 'muted' || k === 'banned') await modRefused(k === 'banned' ? 'temp_ban' : 'mute'); }
      FR.dmBusy = false; renderModStatus(); if (!say && !modStatus?.active && $('dmCard').dataset.canWrite === '1') $('dmIn').focus();
    });
    $('dmBack').addEventListener('click', closeDm);
    $('dmHead').addEventListener('click', e => { const w = e.target.closest('[data-pc]'); if (w) openPlayerCard(w.dataset.pc); });
    $('dmList').addEventListener('click', async e => {
      { const emo = e.target.closest('.chat-inline-emoji'); if (emo) { emoReplay(emo); return; } }
      const b = e.target.closest('[data-dmrep]'); if (!b) return;
      if (!await askBox('Пожаловаться на сообщение?', '<p>Это сообщение увидит модератор. Остальную переписку он не увидит.</p>', 'Пожаловаться', 'Отмена')) return;   // one wrong tap must not send a complaint
      b.disabled = true;
      try { await frRpc('kapli_dm_report', { p_message: +b.dataset.dmrep }); toast('Жалоба отправлена, спасибо. Игрока можно заблокировать в его профиле.'); b.remove(); }
      catch (er) { b.disabled = false; toast(frErr(er)); }
    });

    // ---------- ranking by mode ----------
    // 2.7.14 (owner): ▲ / ▼ — how many places a player moved since the last time you opened this rating (kept on this device);
    // the first look in a session is the base, so the arrows stay while you switch tabs
    const RK_SEEN = 'kapli-rank-seen', rkBase = {};
    // 2.7.15: with 22-RANK-MOVES-MIGRATION.sql the server remembers the places once a day (00:00 Moscow time) — the arrows are the same for everyone;
    // without it (or offline) — the old way, since your last look on this device
    let rkSrvOff = false; const rkSrv = {};
    async function rankSrvBase(key) {
      if (rkSrvOff) return null;
      try { const r = await withTimeout(sb.rpc('kapli_rank_moves', { p_key: key }), 6000); if (r.error) throw r.error; return (rkSrv[key] = Object.fromEntries((r.data || []).map(x => [x.id, x.place]))); }
      catch (e) { if (/PGRST202|kapli_rank_moves|function/i.test(`${e.code} ${e.message}`)) rkSrvOff = true; return null; }
    }
    const mvHtml = (was, pl, day) => was === undefined ? `<i class="rk-mv mv-new" title="Новый в списке${day ? ' за сегодня' : ''}">нов</i>` : was > pl ? `<i class="rk-mv mv-up" title="Поднялся на ${was - pl}${day ? ' за сегодня' : ''}">▲${was - pl}</i>` : was < pl ? `<i class="rk-mv mv-dn" title="Опустился на ${pl - was}${day ? ' за сегодня' : ''}">▼${pl - was}</i>` : '';
    function rankMoves(key, list) {
      const out = new Map(), srv = rkSrv[key.replace(/:me$/, '')];
      if (srv) { if (/:me$/.test(key)) { for (const [, pl] of list) out.set('me', Net.nick ? mvHtml(srv[Net.nick], pl, true) : ''); } else for (const [id, pl] of list) out.set(id, mvHtml(srv[id], pl, true)); return out; }
      let all = {}; try { all = JSON.parse(localStorage.getItem(RK_SEEN) || '{}') || {}; } catch (e) {}
      if (!(key in rkBase)) rkBase[key] = all[key] || null;
      const prev = rkBase[key];
      if (prev) for (const [id, pl] of list) out.set(id, mvHtml(prev[id], pl));
      all[key] = Object.fromEntries(list); try { localStorage.setItem(RK_SEEN, JSON.stringify(all)); } catch (e) {}
      return out;
    }
    const mvTxt = h => h ? ` (${h.replace(/<[^>]+>/g, '').replace('нов', 'новое')}${/за сегодня/.test(h) ? ' за сегодня' : ''})` : '';
    let rankMode = 'classic';
    let rankDiff = 0, rankWeek = false;
    $('rankModes').innerHTML = RANK_MODES.filter(m => !ONLINE_SOON || m !== 'royale').map(m => `<button type="button" data-rm="${m}" aria-pressed="false">${MODES[m].name}</button>`).join('') +
      (ONLINE_SOON ? [] : ['territory', 'duoback']).map(m => `<button type="button" data-rm="${m}" class="rm-duo" aria-pressed="false"><ui-i n="friends"></ui-i> ${MODES[m].name}</button>`).join('') +
      `<button type="button" data-rm="coins" class="rm-coins" aria-pressed="false">◆ Монеты</button>`;
    const weekHead = () => `<li class="rk-diff" role="group" aria-label="За какое время">${['За всё время', 'За неделю'].map((n, i) => `<button type="button" data-rcw="${i}" aria-pressed="${!!i === rankWeek}">${n}</button>`).join('')}</li>`;
    // 2.6: coins earned in the game since 2.6, counted by the server wallet (COINS-RATING-MIGRATION.sql)
    // 2.11: «За неделю» — the same coins since Monday 00:00 Moscow time (071-coins-week.sql). No arrows there: every week begins anew
    async function loadCoinsRank() {
      const list = $('rankList'), week = rankWeek;
      const [{ data, error }] = await Promise.all([withTimeout(sb.rpc(week ? 'kapli_coins_week_top' : 'kapli_coins_top', { p_limit: 20 }), 9000), week ? null : rankSrvBase('coins')]);
      if (rankMode !== 'coins' || week !== rankWeek) return;
      if (error && !sess && error.code === '42501') { if (rankMode === 'coins') list.innerHTML = `<li class="pl-row">${placeLine(KAPLI_PLACE.t.coins, 'rank')}${placeJoin()}</li>`; return; }   // the list is not open to guests yet
      if (error) throw error;
      const mv = week ? new Map() : rankMoves('coins', data.map(r => [r.nickname, r.place]));
      list.innerHTML = weekHead() + (data.length ? data.map(r => `<li class="${r.is_me ? 'me' : ''}" data-pc="${escHtml(keepN(r.nickname))}" tabindex="0" role="button" aria-label="Профиль игрока ${escHtml(keepN(r.nickname))}"><span class="pl">${r.place}${mv.get(r.nickname) || ''}</span><span class="rk-who" data-who="${escHtml(keepN(r.nickname))}">${whoHTML(r.nickname, r.is_me ? myShowcase() : null)}</span><span class="sc">${Number(r.total).toLocaleString(KAPLI_LOC)} ◆</span></li>`).join('')
        : `<li class="rk-empty">${emptyHTML(week ? 'На этой неделе монет ещё никто не заработал — стань первым!' : 'Здесь будут те, кто заработал больше всех монет в игре, — начиная с версии 2.6.', 'search')}</li>`);
      decorateWho(list);
      if (!sess) { $('rankMe').innerHTML = placeLine(KAPLI_PLACE.t.rank, 'rank'); return; }
      const me = await sb.rpc(week ? 'kapli_coins_week_me' : 'kapli_coins_me'); const row = me.data && me.data[0]; if (rankMode !== 'coins' || week !== rankWeek) return;
      if (week) { $('rankMe').textContent = row ? `Твоё место: ${row.place} из ${row.players} · за неделю ${Number(row.total).toLocaleString(KAPLI_LOC)} ◆` : 'Рейтинг начинается заново каждый понедельник. Промокоды и подарки не входят.'; return; }
      $('rankMe').textContent = row ? `Твоё место: ${row.place}${mvTxt(rankMoves('coins:me', [['me', row.place]]).get('me'))} из ${row.players} · заработано ${Number(row.total).toLocaleString(KAPLI_LOC)} ◆ с версии 2.6` : 'Считаются монеты, заработанные в игре с версии 2.6: раунды, достижения, сундуки, лиги. Промокоды и подарки не входят.';
    }
    // the ratings of the modes for two: «Захват территории» — most wins; «Спина к спине» — the best pairs on each difficulty
    async function loadDuoRank(m) {
      const list = $('rankList');
      const DF = ['Обычный', 'Сложный', 'Безумие'];
      const head = m === 'duoback' ? `<li class="rk-diff" role="group" aria-label="Сложность">${DF.map((n, i) => `<button type="button" data-rdf="${i}" aria-pressed="${i === rankDiff}">${n}</button>`).join('')}</li>` : '';
      const [{ data, error }] = await Promise.all([withTimeout(m === 'territory' ? sb.rpc('kapli_duo_territory_top', { p_limit: 20 }) : sb.rpc('kapli_duo_coop_top', { p_diff: rankDiff, p_limit: 20 }), 9000), rankSrvBase(m === 'territory' ? m : m + rankDiff)]); if (error) throw error;
      if (rankMode !== m) return;
      const pid = r => m === 'territory' ? r.nickname : r.nickname + '+' + r.mate_nickname, mv = rankMoves(m === 'territory' ? m : m + rankDiff, data.map(r => [pid(r), r.place]));
      list.innerHTML = head + (data.length ? data.map(r => m === 'territory'
        ? `<li class="${r.is_me ? 'me' : ''}" data-pc="${escHtml(keepN(r.nickname))}" tabindex="0" role="button" aria-label="Профиль игрока ${escHtml(keepN(r.nickname))}"><span class="pl">${r.place}${mv.get(pid(r)) || ''}</span><span class="rk-who" data-who="${escHtml(keepN(r.nickname))}">${whoHTML(r.nickname, r.is_me ? myShowcase() : null)}</span><span class="sc">${r.wins} поб. · ${r.best_share}%</span></li>`
        : `<li class="${r.is_me ? 'me' : ''} rk-pair"><span class="pl">${r.place}${mv.get(pid(r)) || ''}</span><span class="rk-pair-who">${escHtml(keepN(r.nickname))} <i>+</i> ${escHtml(keepN(r.mate_nickname))}<small>${fmtTime(r.time_s)} · боссов ${r.bosses} · ботов ${r.bots} · возвращений ${r.respawns}</small></span><span class="sc">${r.waves} волн</span></li>`).join('')
        : `<li class="rk-empty">${emptyHTML(m === 'territory' ? 'Пока никто не выиграл матч — стань первым!' : 'На этой сложности пока нет забегов — пройдите первыми!', 'search')}</li>`);
      decorateWho(list);
      if (!sess) { $('rankMe').innerHTML = placeLine(KAPLI_PLACE.t.rank, 'rank'); return; }
      if (m === 'territory') { const me = await sb.rpc('kapli_duo_territory_me'); const row = me.data && me.data[0]; $('rankMe').textContent = row ? `Твоё место: ${row.place}${mvTxt(rankMoves('territory:me', [['me', row.place]]).get('me'))} из ${row.total} · побед ${row.wins} из ${row.games} · лучшая доля ${row.best_share}%` : 'У тебя пока нет побед в этом режиме.'; }
      else { const mine = data.find(r => r.is_me); $('rankMe').textContent = mine ? `Ваша лучшая пара: ${mine.place}-е место · ${mine.waves} волн` : 'Рейтинг пар: забег засчитывает сервер игры, когда матч закончен. Матчи напрямую — без рейтинга.'; }
    }
    async function loadRank(m) {
      rankMode = m; document.querySelectorAll('[data-rm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rm === m));
      const list = $('rankList'); list.innerHTML = skelHTML(8); $('rankMe').textContent = '';
      try {
        await ensureClient();
        if (m === 'territory' || m === 'duoback') { await loadDuoRank(m); return; }
        if (m === 'coins') { await loadCoinsRank(); return; }
        if (sess) await syncBests();
        const [{ data, error }] = await Promise.all([withTimeout(sb.rpc('kapli_leaderboard', { p_mode: m, p_limit: 20 }), 9000), rankSrvBase(m)]); if (error) throw error;
        if (rankMode !== m) return;
        const mv = rankMoves(m, data.map(r => [r.nickname, r.place]));
        list.innerHTML = data.length ? data.map(r => `<li class="${r.is_me ? 'me' : ''}" data-pc="${escHtml(keepN(r.nickname))}" tabindex="0" role="button" aria-label="Профиль игрока ${escHtml(keepN(r.nickname))}"><span class="pl">${r.place}${mv.get(r.nickname) || ''}</span><span class="rk-who" data-who="${escHtml(keepN(r.nickname))}">${whoHTML(r.nickname, r.is_me ? myShowcase() : null)}</span><span class="sc">${fmtBest(m, r.score)}</span></li>`).join('')
          : emptyHTML('В этом режиме пока нет рекордов — стань первым!', 'search');
        decorateWho(list);
        if (!sess) { $('rankMe').innerHTML = placeLine(KAPLI_PLACE.t.rank, 'rank'); return; }
        const [me, hd] = await Promise.all([sb.rpc('kapli_my_place', { p_mode: m }), sb.rpc('kapli_my_held').then(r => r, () => ({}))]); if (rankMode !== m) return;
        const row = me.data && me.data[0], held = Array.isArray(hd.data) && hd.data.includes(m);
        if (held) { const li = list.querySelector('li.me .sc'); if (li) li.insertAdjacentHTML('beforeend', '<small class="rk-held">⏳ на проверке</small>'); }
        $('rankMe').textContent = row ? `Твоё место: ${row.place}${mvTxt(rankMoves(m + ':me', [['me', row.place]]).get('me'))} из ${row.total} · ${fmtBest(m, row.score)}${held ? ' · ⏳ рекорд на проверке: другие увидят его после одобрения' : ''}` : 'У тебя пока нет рекорда в этом режиме — сыграй раунд.';
      } catch (e) {
        if (rankMode !== m) return;   // the answer of a rating that is no longer open
        list.innerHTML = (rankMode === 'coins' && rankWeek ? weekHead() : '') + `<li class="rk-empty">` + emptyHTML(netErr(e) ? 'Нет связи с сервером.' : /kapli_|function|PGRST20/i.test(String(e.message || e.code)) ? 'Рейтинг ещё не включён на сервере.' : 'Рейтинг сейчас недоступен.', 'sad', 'rank') + '</li>';
      }
    }
    $('rankModes').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { rankWeek = false; loadRank(b.dataset.rm); } });
    $('rankList').addEventListener('click', e => { const b = e.target.closest('[data-rdf]'); if (b) { e.stopPropagation(); rankDiff = +b.dataset.rdf; loadRank('duoback'); }
      const w = e.target.closest('[data-rcw]'); if (w) { e.stopPropagation(); rankWeek = w.dataset.rcw === '1'; loadRank('coins'); } }, true);
    $('rankList').addEventListener('click', e => { const li = e.target.closest('[data-pc]'); if (li) openPlayerCard(li.dataset.pc); });
    $('rankList').addEventListener('keydown', e => { const li = e.target.closest('[data-pc]'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPlayerCard(li.dataset.pc); } });
    // 2.6: records «на проверке» — the «Создатель» reviews them here (RECORDS-REVIEW-MIGRATION.sql; the server checks the badge itself)
    async function reviewCheck() {
      let btn = $('rankReview');
      if (!sess || !(save.badges || {}).creator) { if (btn) btn.hidden = true; return; }
      let data; try { const r = await withTimeout(sb.rpc('kapli_review_list'), 9000); if (r.error) throw r.error; data = r.data; } catch (e) { if (btn) btn.hidden = true; return; }
      if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.id = 'rankReview'; btn.className = 'btn ghost rank-review'; $('rankMe').after(btn); btn.addEventListener('click', reviewOpen); }
      btn.hidden = false; btn.textContent = `🕵 На проверке (${data.length})`; btn.classList.toggle('has', data.length > 0);
      return data;
    }
    // 2.5.2: the report of a record — how the round went, what looks suspicious, totals and build (RECORDS-DETAILS-MIGRATION.sql)
    const fmtNum = v => Math.round(+v || 0).toLocaleString(KAPLI_LOC);
    const REP_EV = { b: (v, x) => `съел босса «${escHtml(x || '?')}» → масса ${fmtNum(v)}`, d: v => `потерял каплю при массе ${fmtNum(v)} (ушла жизнь)`, a: (v, x) => `способность «${escHtml((abilById(x) || {}).name || x)}»` };
    // the report is written by the player's device: before it is shown every field becomes a finite number or a short plain string
    function recClean(d) {
      const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = v => (Array.isArray(v) ? v : []);
      const num = v => (typeof v === 'number' && isFinite(v) ? v : 0), str = (v, n = 60) => (typeof v === 'string' ? v.slice(0, n) : '');
      const nums = o => Object.fromEntries(Object.entries(obj(o)).slice(0, 80).map(([k, v]) => [k.slice(0, 40), num(v)]));
      const dev = obj(d.dev);
      return { v: str(d.v, 24), s: num(d.s), r: !!d.r, t: num(d.t), wall: num(d.wall), peak: num(d.peak), coins: num(d.coins), lives: typeof d.lives === 'number' ? num(d.lives) : null,
        g: arr(d.g).slice(0, 400).map(num), gs: Math.max(1, num(d.gs)), ev: arr(d.ev).filter(Array.isArray).slice(0, 200).map(e => [num(e[0]), str(e[1], 8), num(e[2]), str(e[3])]),
        st: nums(d.st), ab: nums(d.ab), up: nums(d.up), skin: str(d.skin), ch: str(d.ch), pet: str(d.pet), arena: str(d.arena), fps: num(d.fps), slow: num(d.slow),
        dev: { ua: str(dev.ua, 160), w: num(dev.w), h: num(dev.h), dpr: num(dev.dpr), q: str(dev.q, 16) } };
    }
    function recFlags(rec, d, m) {
      const out = [], timeMode = m === 'survival' || m === 'crown' || LOWER_BETTER[m];
      if (!d) return ['Отчёта нет: рекорд поставлен до версии 2.5.2 или с версии игры без отчётов.'];
      if (d.s !== rec.score) out.push(`Отчёт от другого рекорда (${fmtBest(m, d.s)}), а в рейтинге ${fmtBest(m, rec.score)}.`);
      if (d.wall > 0 && d.t > d.wall * 1.1 + 5) out.push(`Время раунда в игре ${fmtTime(d.t)}, а на часах прошло ${fmtTime(d.wall)} — игра шла быстрее обычного.`);
      if (d.v && d.v !== APP_LABEL) out.push(`Версия игры ${escHtml(d.v)}, сейчас ${APP_LABEL}.`);
      if (!timeMode) {
        if (d.peak < d.s * .95) out.push(`Рекорд ${fmtNum(d.s)} выше пика массы в отчёте (${fmtNum(d.peak)}).`);
        if (d.t >= 30 && d.peak / d.t > 500) out.push(`Очень быстрый рост: в среднем ${fmtNum(Math.round(d.peak / d.t))} массы в секунду.`);
        const g = d.g || [], gs = d.gs || 1, boss = (d.ev || []).filter(e => e[1] === 'b').map(e => e[0]); let n = 0;
        for (let i = 1; i < g.length && n < 3; i++) { const dm = g[i] - g[i - 1], t = i * gs;
          if (dm / gs > 4000 && dm > g[i - 1] * .35 && !boss.some(bt => bt >= t - gs - 2 && bt <= t + 2)) { out.push(`Скачок +${fmtNum(dm)} за ${gs} с на ${fmtTime(t)} — рядом не съеден босс.`); n++; } }
      } else if (m !== 'raid' && d.t + 2 < d.s && !LOWER_BETTER[m]) out.push(`Рекорд ${fmtBest(m, d.s)} больше, чем длился раунд (${fmtTime(d.t)}).`);
      if (d.slow > 0 && d.t > 0 && d.slow / Math.max(1, d.fps * d.t) > .3) out.push(`Много медленных кадров (${fmtNum(d.slow)}): игра сильно тормозила или сворачивалась.`);
      return out;
    }
    function recChart(d) {
      const g = d.g || []; if (g.length < 2) return '<p class="rr-none">Мало данных для графика.</p>';
      const W = 600, H = 130, P = 6, T = Math.max(1, (g.length - 1) * (d.gs || 1)), max = Math.max(1, ...g);
      const X = t => (P + (W - 2 * P) * t / T).toFixed(1), Y = v => (H - P - (H - 2 * P) * v / max).toFixed(1);
      const at = t => g[Math.min(g.length - 1, Math.round(t / (d.gs || 1)))] || 0;
      const pts = g.map((v, i) => `${X(i * (d.gs || 1))},${Y(v)}`).join(' ');
      const marks = (d.ev || []).filter(e => e[1] === 'b' || e[1] === 'd').map(e => `<circle cx="${X(e[0])}" cy="${Y(e[1] === 'b' ? e[2] : at(e[0]))}" r="3.2" class="rr-${e[1]}"><title>${fmtTime(e[0])}</title></circle>`).join('');
      return `<svg class="rr-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Масса по ходу раунда"><polyline points="${P},${H - P} ${W - P},${H - P}" class="rr-ax"/><polyline points="${pts}" class="rr-line"/>${marks}<text x="${P + 2}" y="${P + 10}" class="rr-tx">${fmtNum(max)}</text><text x="${W - P - 2}" y="${H - P - 4}" class="rr-tx" text-anchor="end">${fmtTime(T)}</text></svg>
        <p class="rr-legend"><i class="rr-k b"></i> босс съеден <i class="rr-k d"></i> потеряна капля</p>`;
    }
    async function recRepOpen(nick, m, rej) {
      let M = $('recRepM');
      if (!M) {
        M = document.createElement('div'); M.id = 'recRepM'; M.className = 'modal rec-rep-m'; M.hidden = true;
        M.innerHTML = '<div class="modal-card rr-card" role="dialog" aria-modal="true" aria-labelledby="recRepH"><button class="modal-x" type="button" data-rrx aria-label="Закрыть">×</button><h2 id="recRepH">Отчёт о рекорде</h2><div id="recRepBody"></div></div>';
        document.body.appendChild(M);
        M.addEventListener('click', e => { if (e.target === M || e.target.closest('[data-rrx]')) M.hidden = true; });
      }
      const body = $('recRepBody'), mName = (MODES[m] || {}).name || m;
      $('recRepH').textContent = `${keepN(nick)} · ${mName}`; body.innerHTML = skelHTML(4); M.hidden = false; M.querySelector('[data-rrx]').focus();
      let rec;
      try { const r = await withTimeout(sb.rpc(rej ? 'kapli_rejected_details' : 'kapli_record_details', { p_nick: nick, p_mode: m }), 9000); if (r.error) throw r.error; rec = r.data && r.data[0]; }
      catch (e) { body.innerHTML = `<p class="empty-note">${netErr(e) ? 'Нет связи с сервером.' : /kapli_record_details|kapli_rejected_details|PGRST202|function/i.test(`${e.code} ${e.message}`) ? `Отчёты ещё не включены на сервере (${rej ? 'RECORDS-REJECT-MIGRATION.sql' : 'RECORDS-DETAILS-MIGRATION.sql'}).` : 'Не получилось загрузить отчёт.'}</p>`; return; }
      if (!rec) { body.innerHTML = `<p class="empty-note">${rej ? 'Запись уже удалена: отклонённые рекорды хранятся 7 дней.' : 'Рекорда уже нет.'}</p>`; return; }
      const d = rec.details && typeof rec.details === 'object' ? recClean(rec.details) : null, flags = recFlags(rec, d, m);
      const head = `<p class="rr-score"><b>${fmtBest(m, rec.score)}</b>${rec.prev_score ? ` · было ${fmtBest(m, rec.prev_score)} (×${(rec.score / rec.prev_score).toFixed(1)})` : ' · первый рекорд'}${rej ? ' · <span class="rr-held">🚫 отклонён</span>' : rec.held ? ' · <span class="rr-held">⏳ на проверке</span>' : ''}<small>${new Date(rec.at).toLocaleString(KAPLI_LOC, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></p>`;
      const sus = `<h3>🕵 Подозрительное</h3>${flags.length ? `<ul class="rr-flags">${flags.map(f => `<li>⚠ ${f}</li>`).join('')}</ul>` : '<p class="rr-ok">✓ Ничего подозрительного не нашлось.</p>'}`;
      if (!d) { body.innerHTML = head + sus; return; }
      const st = d.st || {}, row = (k, v) => `<div><span>${k}</span><b>${escHtml(v)}</b></div>`;
      const ev = (d.ev || []).map(e => `<li><time>${fmtTime(e[0])}</time>${(Object.prototype.hasOwnProperty.call(REP_EV, e[1]) ? REP_EV[e[1]] : () => escHtml(e[1]))(e[2], e[3])}</li>`).join('');
      const ab = Object.entries(d.ab || {}).map(([id, l]) => `${escHtml((abilById(id) || {}).name || id)}${l ? ` ${l} ур.` : ''}`).join(', ') || '—';
      const up = UPG.filter(u => (d.up || {})[u.id]).map(u => `${u.name} ${d.up[u.id]}`).join(', ') || '—';
      const skin = (SKINS.find(k => k.id === d.skin) || {}).name || d.skin || '—', pet = (petMap[d.pet] || {}).name || d.pet || '—';
      body.innerHTML = head + sus + `<h3>📈 Ход матча</h3>${recChart(d)}${ev ? `<details class="rr-ev"><summary>События (${(d.ev || []).length})</summary><ul>${ev}</ul></details>` : '<p class="rr-none">Событий нет.</p>'}` +
        `<h3>📋 Итоги</h3><div class="rr-grid">${row('Длительность', fmtTime(d.t))}${row('Пик массы', fmtNum(d.peak))}${row('Съедено капель', fmtNum(st.kills || 0))}${row('Боссов', fmtNum(st.bosses || 0))}${row('Прислужников', fmtNum(st.minions || 0))}${row('Делений', fmtNum(st.splits || 0))}${row('Монет за раунд', fmtNum(d.coins || 0))}${row('Жизней осталось', d.lives != null ? d.lives : '—')}${row('Режим', d.r ? 'лига' : 'обычный')}</div>` +
        `<h3>🧩 Билд</h3><div class="rr-build"><p><span>Способности в раунде:</span> ${ab}</p><p><span>Улучшения:</span> ${escHtml(up)}</p><p><span>Скин:</span> ${escHtml(skin)} · <span>характер:</span> ${escHtml((charById(d.ch) || {}).name || '—')} · <span>питомец:</span> ${escHtml(pet)}${d.arena ? ` · <span>арена:</span> ${escHtml(d.arena)}` : ''}</p></div>` +
        `<h3>📱 Устройство</h3><div class="rr-build"><p>Версия ${escHtml(d.v || '?')} · ${d.fps || '?'} кадров/с в среднем · медленных кадров ${fmtNum(d.slow || 0)} · графика ${escHtml((d.dev || {}).q || '?')}</p><p class="rr-ua">${escHtml((d.dev || {}).ua || '')} · ${(d.dev || {}).w}×${(d.dev || {}).h} ×${(d.dev || {}).dpr}</p></div>`;
    }
    const REJ_WHY = ['Подозрительно быстрый рост массы', 'Игра шла быстрее обычного (ускорение)', 'Рекорд поставлен из-за ошибки игры', 'Нарушение правил игры'];
    const rejPanel = () => `<div class="rv-rej"><p>Причина — игрок получит её личным сообщением от тебя и сможет ответить:</p><div class="rv-chips">${REJ_WHY.map(w => `<button type="button" class="rv-chip" data-rjc="${escHtml(w)}">${escHtml(w)}</button>`).join('')}</div>` +
      `<textarea data-rjt maxlength="150" rows="2" placeholder="Выбери причину выше или напиши свою"></textarea><div class="rv-rj-btns"><button type="button" class="btn ghost" data-rjx>Отмена</button><button type="button" class="btn rv-no" data-rjgo disabled>Удалить и написать</button></div></div>`;
    const rejSync = li => { const t = li && li.querySelector('[data-rjt]'), g = li && li.querySelector('[data-rjgo]'); if (t && g) g.disabled = !t.value.trim(); };
    const rejWhy = msg => { const x = String(msg || '').match(/Причина:\s*(.+?)\.\s*Если не согласен/); return x ? x[1] : String(msg || ''); };
    const rsPanel = l => { const mName = (MODES[l.dataset.mode] || {}).name || l.dataset.mode;
      return `<div class="rv-rej"><p>Сообщение игроку (можно изменить):</p><textarea data-rjt maxlength="300" rows="2">${escHtml(`Твой рекорд ${fmtBest(l.dataset.mode, +l.dataset.score)} в режиме «${mName}» восстановлен и снова виден в рейтинге. Спасибо, что разобрался!`)}</textarea>` +
        `<div class="rv-rj-btns"><button type="button" class="btn ghost" data-rjx>Отмена</button><button type="button" class="btn rv-ok" data-rsgo>Восстановить и написать</button></div></div>`; };
    async function rejLoad() {
      const ul = $('rejList'); ul.innerHTML = skelHTML(2);
      try { const r = await withTimeout(sb.rpc('kapli_rejected_list'), 9000); if (r.error) throw r.error; const mName = k => (MODES[k] || {}).name || k;
        ul.innerHTML = r.data.length ? r.data.map(x => { const left = Math.max(0, 7 - Math.floor((Date.now() - new Date(x.at)) / 864e5));
          return `<li data-nick="${escHtml(keepN(x.nickname))}" data-mode="${escHtml(x.mode)}" data-score="${+x.score || 0}"><div class="rv-who"><b>${escHtml(keepN(x.nickname))}</b> · ${escHtml(mName(x.mode))}<small><b>${fmtBest(x.mode, x.score)}</b> · отклонён ${new Date(x.at).toLocaleString(KAPLI_LOC, { day: 'numeric', month: 'short' })} · ${left > 0 ? `можно вернуть ещё ${left} дн.` : 'последний день'}</small>${x.msg ? `<small class="rj-why">Причина: ${escHtml(rejWhy(x.msg))}</small>` : ''}</div>` +
            `<button type="button" class="btn ghost rv-rep" data-rvrep aria-label="Отчёт о рекорде">📊</button><button type="button" class="btn rv-ok" data-rsok>Восстановить</button></li>`; }).join('')
          : '<li class="review-empty">Отклонённых рекордов нет</li>';
      } catch (e) { ul.innerHTML = `<li class="review-empty">${netErr(e) ? 'Нет связи с сервером.' : /kapli_rejected_list|PGRST202|function/i.test(`${e.code} ${e.message}`) ? 'Список отклонённых ещё не включён: запусти RECORDS-REJECT-MIGRATION.sql.' : 'Не получилось загрузить.'}</li>`; }
    }
    async function rsGo(li) {
      li.querySelectorAll('button, textarea').forEach(x => x.disabled = true);
      try { const r = await withTimeout(sb.rpc('kapli_rejected_restore', { p_nick: li.dataset.nick, p_mode: li.dataset.mode, p_body: li.querySelector('[data-rjt]').value }), 9000); if (r.error) throw r.error;
        toast(r.data === 'kept' ? `У ${li.dataset.nick} уже есть рекорд лучше — он остался, сообщение отправлено` : r.data === 'not rejected' ? 'Запись уже удалена: прошло больше 7 дней' : `Рекорд ${li.dataset.nick} восстановлен, игроку отправлено сообщение`);
        li.remove(); if (!$('rejList').children.length) $('rejList').innerHTML = '<li class="review-empty">Отклонённых рекордов нет</li>'; if (li.dataset.mode === rankMode) loadRank(rankMode);
      } catch (e) { li.querySelectorAll('button, textarea').forEach(x => x.disabled = false); toast(netErr(e) ? 'Нет связи с сервером.' : 'Не получилось — попробуй ещё раз.'); }
    }
    async function reviewOpen() {
      const data = await reviewCheck(); if (!data) return;
      let m = $('reviewM');
      if (!m) {
        m = document.createElement('div'); m.id = 'reviewM'; m.className = 'modal'; m.hidden = true;
        m.innerHTML = `<div class="modal-card review-card" role="dialog" aria-modal="true" aria-labelledby="reviewH"><button class="modal-x" type="button" data-rvx aria-label="Закрыть">×</button><h2 id="reviewH">Рекорды на проверке</h2><p class="review-note">Рекорд держится, если он в 3 раза выше прошлого или первый рекорд слишком большой. До решения его видит только сам игрок.</p><ul class="review-list" id="reviewList"></ul></div>`;
        document.body.appendChild(m);
        m.querySelector('.modal-card').insertAdjacentHTML('beforeend', '<button type="button" class="btn ghost rv-rj-tog" data-rjl aria-expanded="false">🚫 Отклонённые</button><p class="review-note" id="rejNote" hidden>Отклонённый рекорд никто не видит. 7 дней его можно вернуть кнопкой «Восстановить», потом он удаляется.</p><ul class="review-list rej-list" id="rejList" hidden></ul>');
        m.addEventListener('input', e => { if (e.target.matches('[data-rjt]')) rejSync(e.target.closest('li')); });
        m.addEventListener('click', async e => {
          if (e.target === m || e.target.closest('[data-rvx]')) { m.hidden = true; $('rankReview').focus(); return; }
          const rb = e.target.closest('[data-rvrep]'); if (rb) { const l = rb.closest('li'); recRepOpen(l.dataset.nick, l.dataset.mode, !!l.closest('#rejList')); return; }
          { const t = e.target.closest('[data-rjl]'); if (t) { const open = $('rejList').hidden; $('rejList').hidden = $('rejNote').hidden = !open; t.setAttribute('aria-expanded', open); if (open) rejLoad(); return; } }
          { const rs = e.target.closest('[data-rsok]'); if (rs) { const l = rs.closest('li'); if (!l.querySelector('.rv-rej')) { l.insertAdjacentHTML('beforeend', rsPanel(l)); l.querySelector('[data-rjt]').focus(); } return; } }
          { const g = e.target.closest('[data-rsgo]'); if (g) { rsGo(g.closest('li')); return; } }
          { const c = e.target.closest('[data-rjc]'); if (c) { const ta = c.closest('li').querySelector('[data-rjt]'); ta.value = c.dataset.rjc; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); return; } }
          if (e.target.closest('[data-rjx]')) { const p = e.target.closest('.rv-rej'); p.remove(); return; }
          const go = e.target.closest('[data-rjgo]');
          const b = go || e.target.closest('[data-rvok]'); if (!b) return;
          const li = b.closest('li'), ok = !go && b.dataset.rvok === '1';
          if (!ok && !go) { if (!li.querySelector('.rv-rej')) { li.insertAdjacentHTML('beforeend', rejPanel()); li.querySelector('[data-rjt]').focus(); } return; }
          let sent = false;
          li.querySelectorAll('button, textarea').forEach(x => x.disabled = true);
          try {
            if (go) {
              const why = li.querySelector('[data-rjt]').value.trim(), mName = (MODES[li.dataset.mode] || {}).name || li.dataset.mode;
              const body = `Твой рекорд ${fmtBest(li.dataset.mode, +li.dataset.score)} в режиме «${mName}» отклонён. Причина: ${why.replace(/[.!\s]+$/, '')}. Если не согласен — ответь на это сообщение.`;
              let r = await withTimeout(sb.rpc('kapli_review_reject', { p_nick: li.dataset.nick, p_mode: li.dataset.mode, p_body: body }), 9000);
              if (r.error && /PGRST202|could not find the function|kapli_review_reject/i.test(`${r.error.code} ${r.error.message}`)) r = await withTimeout(sb.rpc('kapli_review_record', { p_nick: li.dataset.nick, p_mode: li.dataset.mode, p_ok: false }), 9000);
              else sent = !r.error;
              if (r.error) throw r.error;
            } else { const { error } = await withTimeout(sb.rpc('kapli_review_record', { p_nick: li.dataset.nick, p_mode: li.dataset.mode, p_ok: true }), 9000); if (error) throw error; }
            toast(ok ? `Рекорд ${li.dataset.nick} показан всем` : sent ? `Рекорд ${li.dataset.nick} отклонён (7 дней его можно вернуть), причина отправлена в личные сообщения` : `Рекорд ${li.dataset.nick} удалён, но сообщение не ушло: запусти RECORDS-REJECT-MIGRATION.sql`); li.remove();
            if (!$('reviewList').children.length) $('reviewList').innerHTML = '<li class="review-empty">Проверять нечего ✓</li>';
            reviewCheck(); if (li.dataset.mode === rankMode) loadRank(rankMode); if (!ok && !$('rejList').hidden) rejLoad();
          } catch (er) { li.querySelectorAll('button, textarea').forEach(x => x.disabled = false); rejSync(li); toast(netErr(er) ? 'Нет связи с сервером.' : 'Не получилось — попробуй ещё раз.'); }
        });
      }
      const mName = k => (MODES[k] || {}).name || k;
      $('reviewList').innerHTML = data.length ? data.map(r => `<li data-nick="${escHtml(keepN(r.nickname))}" data-mode="${escHtml(r.mode)}" data-score="${+r.score || 0}"><div class="rv-who"><b>${escHtml(keepN(r.nickname))}</b> · ${escHtml(mName(r.mode))}<small>${r.prev_score != null ? `было ${fmtBest(r.mode, r.prev_score)} → ` : 'первый рекорд: '}<b>${fmtBest(r.mode, r.score)}</b>${r.prev_score ? ` (×${(r.score / r.prev_score).toFixed(1)})` : ''} · ${new Date(r.at).toLocaleString(KAPLI_LOC, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div><button type="button" class="btn ghost rv-rep" data-rvrep aria-label="Отчёт о рекорде">📊</button><button type="button" class="btn rv-ok" data-rvok="1">Показать</button><button type="button" class="btn ghost rv-no" data-rvok="0">Удалить</button></li>`).join('')
        : '<li class="review-empty">Проверять нечего ✓</li>';
      if (!$('rejList').hidden) rejLoad();
      m.hidden = false; m.querySelector('[data-rvx]').focus();
    }
    $('rankBtn').addEventListener('click', () => { reviewCheck(); showCard('rankCard'); loadRank(document.querySelector(`#rankModes [data-rm="${save.mode}"]`) ? save.mode : 'classic'); $('rankBack').focus(); });
    $('rankBack').addEventListener('click', () => { showCard('menuCard'); $('rankBtn').focus(); });

    // ---------- 2.6: the coin wallet on the server (WALLET-MIGRATION.sql, economy V1) ----------
    // save.wal = { uid, q: [{ id, k: 'e' | 's', n, s }] }: the operations not yet confirmed. The server counts each id once,
    // so the queue may be sent again (no answer, another phone with the same cloud save). Its answer is the balance:
    // the coins shown = the wallet + what is still in the queue. Before the first answer for this account the coins on
    // the phone go to the server «as is» (the server caps them) and the queue is not used.
    let walBusy = false, walAgain = false, walOff = false, walTimer = null;
    // 2.7.4: the day limit message stays until the player closes it (it may come a while after the round, or at the next start)
    function walNotice(got, all) {
      let b = $('walBar'); if (!b) { b = document.createElement('div'); b.id = 'walBar'; b.setAttribute('role', 'status'); document.body.appendChild(b);
        b.addEventListener('click', e => { if (e.target.closest('[data-walx]')) b.hidden = true; }); }
      const f = v => v.toLocaleString(KAPLI_LOC);
      b.innerHTML = `<span>💰 Начислено <b>${f(got)}</b> из ${f(all)} ◆. Дневной лимит ${f(WAL_DAY)} ◆ исчерпан — остальное не засчитано. Лимит обновится в ${walResetAt()}.</span><button type="button" data-walx aria-label="Закрыть">×</button>`;
      b.hidden = false;
    }
    // what of the queue goes to the server now. Coins earned on other days without a network do not all fit into one day of the server: what does not fit waits
    // for the next day instead of being refused. `t`: how much the server has already counted today. A purchase made with the waiting coins waits with them.
    const walPick = W => {
      const day = utcDay(), wd = save.walDay && save.walDay.d === day ? save.walDay : null, out = [];
      let room = WAL_DAY - (wd ? wd.t ?? wd.e : 0), bal = save.coins + invPend() - qSum(W.q), held = false;
      for (const o of W.q) { if (out.length >= 200) break;
        if (o.k === 's') { if (held && bal < o.n) continue; bal -= o.n; }
        else if (!o.x) { if (o.n > room) { held = true; continue; } room -= o.n; bal += o.n; }
        out.push(o); }
      return out;
    };
    const walDue = () => !!(save.wal && Array.isArray(save.wal.q) && save.wal.q.length && walPick(save.wal).length);
    const qSum = q => q.reduce((t, o) => t + (o.k === 's' ? -o.n : o.n), 0);
    function walletSoon(ms) { clearTimeout(walTimer); walTimer = setTimeout(walletSync, ms || 6000); }
    async function walletSync() {
      if (walBusy) { walAgain = true; return; }
      if (!sb || !sess || privacyPending || walOff || tabLost) return;
      if (!canPush || pending) { walletSoon(15000); return; }   // canPush: the save on this phone is the account's one (no «which save?» question open)
      if (KAPLI_PLACE.own) KAPLI_PLACE.own(save, sess.user.id);   // a copy kept by the place has only a print of the account
      const uid = sess.user.id, W = save.wal && save.wal.uid === uid && Array.isArray(save.wal.q) ? save.wal : null;
      walBusy = true; walAgain = false;
      try {
        if (!W) {   // the first time for this account on this phone
          const c0 = save.coins;
          const { data, error } = await withTimeout(sb.rpc('kapli_wallet_sync', { p_init: c0, p_ops: [] }), 10000); if (error) throw error;
          if (!data || data.err || typeof data.coins !== 'number' || !sess || sess.user.id !== uid) return;
          const d = save.coins - c0;   // coins that came while the answer was on its way
          save.wal = { uid, q: [] }; save.coins = data.coins;
          if (d > 0) coinsAdd(d, 'late'); else if (d < 0) coinsSpend(-d, 'late');
        } else {
          for (let i = 0; i < 5 && W.q.length; i++) {
            const batch = walPick(W); if (!batch.length) break;
            const { data, error } = await withTimeout(sb.rpc('kapli_wallet_sync', { p_init: 0, p_ops: batch }), 10000); if (error) throw error;
            if (!data || data.err || typeof data.coins !== 'number') return;
            const gone = new Set([...(data.done || []), ...(data.bad || [])]);
            { // 2.7.4: what the server counted today, and a clear line when the day limit cut an earning («начислено X из Y»)
              const day = utcDay(), sum = a => a.reduce((t, o) => t + o.n, 0), done = new Set(data.done || []), bad = new Set(data.bad || []);
              const acc = batch.filter(o => o.k === 'e' && done.has(o.id)), ref = batch.filter(o => o.k === 'e' && bad.has(o.id));
              if (!save.walDay || save.walDay.d !== day) save.walDay = { d: day, e: 0, t: 0 };
              save.walDay.t = Math.min(WAL_DAY, (save.walDay.t ?? save.walDay.e) + sum(acc));
              save.walDay.e = Math.min(WAL_DAY, save.walDay.e + sum(acc.filter(o => !o.d || o.d === day)));
              if (ref.length) { save.walDay.t = WAL_DAY; if (ref.some(o => !o.d || o.d === day)) save.walDay.e = WAL_DAY; walNotice(sum(acc), sum(acc) + sum(ref)); } }
            if ((data.bad || []).length) KapliErr.log(new Error(`wallet refused ${data.bad.length}: ${batch.filter(o => data.bad.includes(o.id)).map(o => o.k + o.n + ':' + o.s).join(',').slice(0, 200)}`), 'wallet');
            W.q = W.q.filter(o => !gone.has(o.id));
            save.coins = Math.max(0, data.coins + qSum(W.q) - invPend());
            if (!gone.size) break;
          }
          if (!walPick(W).length && !walAgain) {   // nothing to send: just take the balance (promo, gifts, the other phone)
            const { data, error } = await withTimeout(sb.rpc('kapli_wallet_sync', { p_init: 0, p_ops: [] }), 10000); if (error) throw error;
            if (data && typeof data.coins === 'number') save.coins = Math.max(0, data.coins + qSum(W.q) - invPend());
          }
        }
        persist(); renderAll(); invSoon(1500);   // the coins are in: now the purchases (and the first inventory sync)
      } catch (e) {
        const t = String((e && (e.message || e.code)) || e || '');
        if (/PGRST202|Could not find the function|does not exist/i.test(t)) walOff = true;   // the server has no wallet yet: coins stay on the phone as before
        else if (!netErr(e)) KapliErr.log(e, 'wallet');
        walletSoon(60000);
      } finally { walBusy = false; if (walAgain) walletSoon(1500); }
    }
    setInterval(() => { if (walDue()) walletSync(); }, 90000);
    document.addEventListener('visibilitychange', () => { if (document.hidden && walDue()) walletSync(); });

    // ---------- the records of round rewards (sql/053): «due» is written before the reward, «paid» after the save. Unpaid = the proof of a lost reward ----------
    const RWD_KEY = 'kapli3d-rounds'; let rwdTimer = null, rwdOff = false, rwdBusy = null;
    const rwdGet = () => { const uid = sess ? sess.user.id : ''; try { const o = JSON.parse(localStorage.getItem(RWD_KEY)); if (o && o.uid === uid && Array.isArray(o.q)) return o; } catch (e) {} return { uid, q: [] }; };
    const rwdPut = o => { try { if (o.q.length) localStorage.setItem(RWD_KEY, JSON.stringify(o)); else localStorage.removeItem(RWD_KEY); } catch (e) {} };
    const rwdSoon = ms => { clearTimeout(rwdTimer); rwdTimer = setTimeout(rwdSync, ms); };
    function rewardDue(m) { if (!sess || rwdOff) return ''; const o = rwdGet(), id = coinOpId(); o.q = [...o.q, { id, m, at: Date.now(), c: null, ok: false }].slice(-60); rwdPut(o); rwdSoon(12000); return id; }
    function rewardPaid(id, c, all) { if (!id || !sess) return; const o = rwdGet(), r = o.q.find(x => x.id === id); if (!r) return; r.c = Math.min(99999999, Math.max(0, Math.round(c || 0))); r.ok = !!all; rwdPut(o); if (all) rwdSoon(3000); }
    const rwdSync = () => rwdBusy = rwdBusy || (async () => {
      if (!sess || rwdOff) return; const o = rwdGet(), now = Date.now(), rows = o.q.filter(x => x.ok || now - x.at > 5000); if (!rows.length) return;
      try { await recvRpc('kapli_round_rewards_log', { p_rows: rows }); const sent = new Set(rows.map(x => x.id)), a = rwdGet(); if (a.uid === o.uid) { a.q = a.q.filter(x => !sent.has(x.id)); rwdPut(a); } }
      catch (e) { if (/PGRST202|Could not find the function/i.test(String((e && e.code) || '') + String((e && e.message) || ''))) rwdOff = true; else rwdSoon(60000); }
    })().finally(() => { rwdBusy = null; });

    // ---------- 2.8: the inventory on the server (sql/039-inventory-core.sql, economy V2 stage 1) ----------
    // save.inv = { uid, q, srv, ref }: q — operations not confirmed yet ({ id, a: 'buy', k, i, n, s, lv } from buyPaid in
    // 02-save.js, { id, a: 'got', k, i } for what the game gave); srv — the server's inventory from its last answer; ref —
    // «kind:id» of things on this phone the server did not take (kept on the phone until the last stage, not sent again).
    // The first answer for an account brings what the phone has; before it purchases are paid the old way.
    // Purchases are sent only when the wallet queue is empty, so the server sees all coins earned before them.
    let invBusy = false, invAgain = false, invOff = false, invTimer = null;
    const INV_LISTS = { skin: () => save.skins, fx: () => save.fxOwned, pet: () => save.pets, deco: () => save.decor, pbg: () => (save.pbg = save.pbg || []),
      hat: () => save.hats, abil: () => save.abil.owned, arena: () => save.arenas };
    function invPend() { const I = save.inv; return I && Array.isArray(I.q) ? I.q.reduce((t, o) => t + (o.a === 'buy' ? o.n : 0), 0) : 0; }
    function invOn() { const I = save.inv, W = save.wal; return !invOff && !walOff && !!(I && I.uid && Array.isArray(I.q) && W && W.uid === I.uid && Array.isArray(W.q)); }
    function invHave() { const h = {}; for (const k in INV_LISTS) h[k] = [...new Set(INV_LISTS[k]() || [])]; h.up = { ...save.up }; h.abup = { ...(save.abil.lv || {}) }; return h; }
    const invHas = (srv, k, i) => Array.isArray(srv && srv[k]) && srv[k].includes(i);
    // things on this phone the server does not have
    const invMissing = srv => { const out = []; for (const k in INV_LISTS) for (const i of new Set(INV_LISTS[k]() || [])) if (!invHas(srv, k, i)) out.push([k, i]); return out; };
    // what the server has and this phone not (another phone, the owner): added here
    function invMerge(srv) {
      for (const k in INV_LISTS) { const L = INV_LISTS[k](); for (const i of (srv[k] || [])) if (!L.includes(i)) L.push(i); }
      for (const [i, l] of Object.entries(srv.up || {})) if ((save.up[i] || 0) < l) save.up[i] = l;
      save.abil.lv = save.abil.lv || {}; for (const [i, l] of Object.entries(srv.abup || {})) if ((save.abil.lv[i] || 0) < l) save.abil.lv[i] = l;
    }
    // a purchase the server refused: the item goes back (the coins were never taken)
    function invRevoke(o, srv) {
      if (o.k === 'up') { save.up[o.i] = (srv.up || {})[o.i] || 0; return; }
      if (o.k === 'abup') { save.abil.lv[o.i] = (srv.abup || {})[o.i] || 0; return; }
      if (!INV_LISTS[o.k] || invHas(srv, o.k, o.i)) return;
      const L = INV_LISTS[o.k](), j = L.indexOf(o.i); if (j >= 0) L.splice(j, 1);
      try {
        if (o.k === 'skin' && save.skin === o.i) { save.skin = 'default'; refreshSkin(); }
        if (o.k === 'fx') { for (const sl in save.fx) if (save.fx[sl] === o.i) save.fx[sl] = null; applyAura(); }
        if (o.k === 'arena' && save.arena === o.i) { save.arena = 'default'; applyArena(); }
        if (o.k === 'pet' && save.pet === o.i) { save.pet = null; applyPet(); }
        if (o.k === 'deco') { if (save.frame === o.i) save.frame = null; if (save.title === o.i) save.title = null; }
        if (o.k === 'abil') { save.abil.bought = (save.abil.bought || []).filter(x => x !== o.i); save.build = save.build.map(x => x === o.i ? null : x); }
        if (o.s === 'arch') save.archived = (save.archived || []).filter(x => x !== o.i);
      } catch (e) { KapliErr.log(e, 'inventory'); }
    }
    function invName(o) {
      const x = o.k === 'skin' ? SKINS.find(v => v.id === o.i) : o.k === 'fx' ? FX.find(v => v.id === o.i) : o.k === 'pet' ? petById(o.i) : o.k === 'deco' ? decorById(o.i)
        : o.k === 'arena' ? ARENAS.find(v => v.id === o.i) : o.k === 'up' ? UPG.find(v => v.id === o.i) : abilById(o.i);
      return `«${x ? x.name : o.i}»`;
    }
    function invSoon(ms) { clearTimeout(invTimer); invTimer = setTimeout(invSync, ms || 6000); }
    async function invSync() {
      if (invBusy) { invAgain = true; return; }
      if (!sb || !sess || privacyPending || walOff || invOff) return;
      if (!canPush || pending) { invSoon(15000); return; }
      if (KAPLI_PLACE.own) KAPLI_PLACE.own(save, sess.user.id);   // a copy kept by the place has only a print of the account
      const uid = sess.user.id, W = save.wal && save.wal.uid === uid && Array.isArray(save.wal.q) ? save.wal : null;
      if (!W || W.q.length) { walletSoon(1000); return; }   // the wallet first; it calls this again when it is done
      invBusy = true; invAgain = false;
      try {
        let I = save.inv && save.inv.uid === uid && Array.isArray(save.inv.q) ? save.inv : null;
        if (!I) {   // the first time for this account: the server takes what the phone has, with checks
          const { data, error } = await withTimeout(sb.rpc('kapli_inventory_sync', { p_have: invHave(), p_ops: [] }), 10000); if (error) throw error;
          if (!data || data.err || !data.inv || !sess || sess.user.id !== uid) { if (data && data.err) KapliErr.log(new Error('inventory: ' + data.err), 'inventory'); return; }
          invMerge(data.inv);
          I = save.inv = { uid, q: [], srv: data.inv, ref: invMissing(data.inv).map(([k, i]) => k + ':' + i) };
          const ref = (data.imported && data.imported.refused) || [];
          if (ref.length) KapliErr.log(new Error(`inventory import refused ${ref.length}: ${ref.map(r => r.k + ':' + r.i).join(',').slice(0, 200)}`), 'inventory');
        } else {
          // what the game gave since the last answer (chests, league, challenges…): the server takes it on trust until the later stages
          for (const [k, i] of invMissing(I.srv)) if (!I.ref.includes(k + ':' + i) && !I.q.some(o => o.k === k && o.i === i)) I.q.push({ id: coinOpId(), a: 'got', k, i, s: 'game' });
          for (let r = 0; r < 5 && (r === 0 || I.q.length); r++) {   // at least once: with nothing to send it brings what changed elsewhere (another phone, the owner)
            const batch = I.q.slice(0, 100), lost = [];
            const { data, error } = await withTimeout(sb.rpc('kapli_inventory_sync', { p_have: null, p_ops: batch }), 10000); if (error) throw error;
            if (!data || data.err || !data.inv) { if (data && data.err) KapliErr.log(new Error('inventory: ' + data.err), 'inventory'); return; }
            const done = new Set(data.done || []), bad = new Set(data.bad || []), wait = new Set(data.wait || []);
            for (const o of batch) {
              if (bad.has(o.id)) { if (o.a === 'got') I.ref.push(o.k + ':' + o.i); else lost.push(o); }
              // the wallet is synced before every try: three times not enough coins means the coins are not there (refused by the wallet)
              else if (wait.has(o.id) && (o.w = (o.w || 0) + 1) >= 3) { bad.add(o.id); lost.push(o); }
            }
            if (bad.size) KapliErr.log(new Error(`inventory refused ${bad.size}: ${batch.filter(o => bad.has(o.id)).map(o => o.a + ':' + o.k + ':' + o.i + ':' + ((data.why || {})[o.id] || 'coins')).join(',').slice(0, 200)}`), 'inventory');
            I.q = I.q.filter(o => !done.has(o.id) && !bad.has(o.id)); I.srv = data.inv;
            invMerge(data.inv);
            for (const o of lost) { invRevoke(o, data.inv); toast(`Покупка не подтверждена сервером: ${invName(o)}. Монеты не списаны`); }
            save.coins = Math.max(0, data.coins + qSum(W.q) - invPend());
            if (!I.q.length || I.q.every(o => batch.includes(o))) break;   // done, or only «wait» left: next time
          }
          if (I.q.length) invSoon(60000);
        }
        persist(); renderAll();
      } catch (e) {
        const t = String((e && (e.message || e.code)) || e || '');
        if (/PGRST202|Could not find the function|does not exist/i.test(t)) invOff = true;   // the server has no inventory yet: purchases are paid the old way
        else if (!netErr(e)) KapliErr.log(e, 'inventory');
        invSoon(60000);
      } finally { invBusy = false; if (invAgain) invSoon(1500); }
    }
    setInterval(() => { if (save.inv && save.inv.q && save.inv.q.length) invSync(); }, 90000);
    document.addEventListener('visibilitychange', () => { if (document.hidden && save.inv && save.inv.q && save.inv.q.length) invSync(); });

    // ---------- 2.6: promo codes and exclusive badges are kept by the server (SECURITY-MIGRATION.sql) ----------
    async function redeemPromo(code) {
      try { await ensureClient(); if (!sess) return { err: 'auth' };
        const { data, error } = await withTimeout(sb.rpc('kapli_redeem_promo', { p_code: code }), 9000); if (error) throw error; return data; }
      catch (e) { return { err: 'net' }; }
    }
    // the exclusive badges the server granted: the ones it does not know are removed from this save (with their frame,
    // title and background), the granted ones come back on a new phone
    const EXCL = ['creator', 'beta', 'vet', 'tester'];
    async function syncBadges() {
      if (!sess || privacyPending) return;
      let mine; try { const { data, error } = await withTimeout(sb.rpc('kapli_my_badges'), 9000); if (error || !Array.isArray(data)) return; mine = data; } catch (e) { return; }
      save.badges = save.badges || {}; save.pbg = save.pbg || []; let changed = false;
      for (const id of EXCL) {
        const has = mine.includes(id), items = ['fr_' + id, 'tt_' + id];
        const pb = PROMO_BADGES.find(x => x.id === id) || {}, bgs = ['bg_' + id, ...(pb.bgs || [])];
        if (has && (!save.badges[id] || (pb.skin && !save.skins.includes(pb.skin)))) { save.badges[id] = save.badges[id] || today; items.forEach(d => { if (!save.decor.includes(d)) save.decor.push(d); }); if (pb.skin && !save.skins.includes(pb.skin)) save.skins.push(pb.skin); changed = true; }
        if (!has && (save.badges[id] || items.some(d => save.decor.includes(d)) || bgs.some(b => save.pbg.includes(b)) || (pb.skin && save.skins.includes(pb.skin)))) {
          delete save.badges[id]; save.decor = save.decor.filter(d => !items.includes(d)); save.pbg = save.pbg.filter(b => !bgs.includes(b));
          if (pb.skin) { save.skins = save.skins.filter(k => k !== pb.skin); if (save.skin === pb.skin) save.skin = 'coral'; }
          if (save.frame === 'fr_' + id) save.frame = null; if (save.title === 'tt_' + id) save.title = null;
          save.pc = save.pc || {}; if (save.pc.badge === id) save.pc.badge = ''; if (bgs.includes(save.pc.bg)) save.pc.bg = 'bg_base';
          changed = true;
        }
      }
      if (changed) { pbgCheck(true); persist(); renderAll(); pushShowcase(); }
    }
    // ---------- 2.6: error reports (the device's journal goes to the server, no personal data) ----------
    const DEV_KEY = 'kapli3d-dev', SENT_KEY = 'kapli3d-errsent';
    const devId = () => { try { let d = localStorage.getItem(DEV_KEY); if (!d) { d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(DEV_KEY, d); } return d; } catch (e) { return ''; } };
    async function errFlush() {
      try {
        const sent = +(localStorage.getItem(SENT_KEY) || 0), fresh = KapliErr.read().filter(e => e.t > sent).slice(-10); if (!fresh.length || !navigator.onLine) return;
        await ensureClient(); if (!sb) return;
        const { error } = await withTimeout(sb.rpc('kapli_err_report', { p_device: devId(), p_ver: typeof APP_LABEL !== 'undefined' ? APP_LABEL : '', p_ua: navigator.userAgent.slice(0, 160), p_items: fresh.map(e => ({ w: e.w, m: e.m, s: e.s, n: e.n })) }), 9000);
        if (!error) localStorage.setItem(SENT_KEY, String(Math.max(...fresh.map(e => e.t))));
      } catch (e) {}
    }
    setTimeout(errFlush, 15000); setInterval(errFlush, 5 * 60000);
    Object.assign(Net, { boot, submitRecord: (m, v, det) => { submitRecord(m, v, det); },   /* 2.7.9: the report went missing here — only (mode, score) were passed on */ redeemPromo, walletSoon, walletSync, rewardDue, rewardPaid, invSoon, invSync, invOn, openAccount, pushShowcase, getShowcases, getRole, pcSocial, pcSocialClick });
    renderChip();
  }

  effects = { speed: 0, shield: 0, double: 0, magnet: 0 };
  stats = { time: 0 }; history = [0];
  bots.forEach(spawnBot);
  rebuildCells();
  if (TEST_MODE) { $('testBadge').hidden = false; document.querySelector('#menuCard h1').innerHTML += ' <button type="button" class="test-badge" data-testopen>ТЕСТ ▾</button>'; }

  // ================= 2.2: activity calendar =================
  // one entry per local day: [rounds, seconds played, best mass]; the last 40 days are kept, the day count and best streak live on
  const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many; };
  const ACT_KEEP = 40;   // a month is shown; a little slack for time zones
  const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayShift = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  function actStreak(from = new Date()) {
    let d = from; if (!save.act[dayKey(d)]) d = dayShift(d, -1);   // today not played yet: the streak still counts up to yesterday
    let n = 0; while (save.act[dayKey(d)]) { n++; d = dayShift(d, -1); }
    return n;
  }
  function actBestStreak() {
    const keys = Object.keys(save.act).sort(); let best = 0, run = 0, prev = null;
    for (const k of keys) { const d = new Date(k + 'T12:00'); run = prev && dayKey(dayShift(prev, 1)) === k ? run + 1 : 1; best = Math.max(best, run); prev = d; }
    return Math.max(best, save.actBest || 0);
  }
  function actPrune() { const cut = dayKey(dayShift(new Date(), -ACT_KEEP)); for (const k of Object.keys(save.act)) if (k < cut) delete save.act[k]; }
  function actLog(sec, mass) {
    const k = dayKey(new Date()), e = save.act[k], was = actLevel(e && e[0]);
    if (!e) save.actDays = (save.actDays || 0) + 1;
    save.act[k] = e ? [e[0] + 1, e[1] + Math.round(sec), Math.max(e[2], Math.round(mass))] : [1, Math.round(sec), Math.round(mass)];
    save.actBest = actBestStreak(); actPrune();
    if (actLevel(save.act[k][0]) !== was) Net.pushShowcase();   // others see today at once, not after the next start of the game; at most four times a day
  }
  const actLevel = r => !r ? 0 : r <= 2 ? 1 : r <= 5 ? 2 : r <= 10 ? 3 : 4;
  // weekday and month names: Russian as written, other languages from the browser (1 Jan 2024 is a Monday)
  const RU_LOC = /^ru/.test(KAPLI_LOC), intlN = (n, f, o) => Array.from({ length: n }, (_, i) => f(i).toLocaleDateString(KAPLI_LOC, o));
  const WD = RU_LOC ? ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'] : intlN(7, i => new Date(2024, 0, 1 + i, 12), { weekday: 'short' }),
    WD_FULL = RU_LOC ? ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'] : intlN(7, i => new Date(2024, 0, 1 + i, 12), { weekday: 'long' });
  const dayMon = d => RU_LOC ? `${d.getDate()} ${MONG[d.getMonth()]}` : d.toLocaleDateString(KAPLI_LOC, { day: 'numeric', month: 'long' });   // «14 декабря» / «December 14»
  const MON = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const MONG = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const wdOf = d => (d.getDay() + 6) % 7;   // Monday = 0
  let actSel = null;
  // the last 30 days as a month calendar: weekday columns, one row per week; lvl(key) → 0…4; own calendar has clickable days
  const ACT_DAYS = 30;
  function actGridHTML(lvl, end, opt = {}) {
    const ek = dayKey(end), first = dayShift(end, -(ACT_DAYS - 1)), fk = dayKey(first), start = dayShift(first, -wdOf(first));
    let cells = '';
    for (let d = start; dayKey(d) <= ek || wdOf(d) !== 0; d = dayShift(d, 1)) {
      const k = dayKey(d), out = k < fk || k > ek, l = out ? 0 : lvl(k), num = d.getDate();
      cells += out ? `<i class="out">${k > ek ? '' : num}</i>` : opt.click ? `<button type="button" class="l${l}${k === ek ? ' today' : ''}${k === opt.sel ? ' sel' : ''}" data-day="${k}" aria-label="${dayMon(d)}: ${opt.label(k)}">${num}</button>` : `<i class="l${l}${k === ek ? ' today' : ''}">${num}</i>`;
    }
    return `<div class="actm"><div class="actm-head">${dayMon(first)} — ${dayMon(end)}</div>` +
      `<div class="actm-wd">${WD.map(d => `<span>${d}</span>`).join('')}</div><div class="actm-grid">${cells}</div></div>` +
      `<div class="actv-leg"><span>меньше</span>${[0, 1, 2, 3, 4].map(l => `<i class="l${l}"></i>`).join('')}<span>больше</span></div>`;
  }
  const actMonthDays = () => { const now = new Date(); let n = 0; for (let i = 0; i < ACT_DAYS; i++) if (save.act[dayKey(dayShift(now, -i))]) n++; return n; };
  // what other players see: 182 day levels as digits (oldest → the day it was sent) plus the counters
  function actPublic() {
    const now = new Date(); let g = '';
    for (let i = ACT_DAYS - 1; i >= 0; i--) { const e = save.act[dayKey(dayShift(now, -i))]; g += actLevel(e && e[0]); }
    return { g, t: dayKey(now), s: actStreak(), b: actBestStreak() };
  }
  // another player's activity, folded under the card
  function actOtherHTML(a) {
    if (!a || typeof a.g !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(a.t || '')) return '';
    const sent = new Date(a.t + 'T12:00'), n = a.g.length, map = {}; let last = '';
    for (let i = 0; i < n; i++) { const k = dayKey(dayShift(sent, -(n - 1 - i))), l = Math.min(4, +a.g[i] || 0); map[k] = l; if (l) last = k; }
    // the month ends today, not on the day the card was sent: a player who left long ago does not look like one who plays now
    const now = new Date(), end = dayKey(now) > a.t ? now : sent;
    // a streak counts only if the card was sent today or yesterday
    const fresh = dayKey(new Date()) === a.t || dayKey(dayShift(new Date(), -1)) === a.t, st = fresh ? +a.s || 0 : 0;
    let md = 0; for (let i = 0; i < ACT_DAYS; i++) if (map[dayKey(dayShift(end, -i))]) md++;
    return `<details class="pc-actv"><summary>🔥 Активность <small>${st ? `серия ${st} ${plural(st, 'день', 'дня', 'дней')} подряд` : `за месяц: ${md} ${plural(md, 'день', 'дня', 'дней')}`}</small></summary>` +
      `<div class="actv"><div class="actv-kpi"><div class="fire"><b>${st ? '🔥 ' : ''}${st}</b><small>${plural(st, 'день', 'дня', 'дней')} подряд</small></div><div><b>${+a.b || 0}</b><small>лучшая серия</small></div><div><b>${md}<small> / ${ACT_DAYS}</small></b><small>дней за месяц</small></div></div>` +
      actGridHTML(k => map[k] || 0, end) + `<p class="info-note" style="margin:6px 0 0">${last ? `<span>Последний бой: ${dayMon(new Date(last + 'T12:00'))}</span><br>` : ''}<span>Отмечены дни, когда игрок закончил хотя бы один бой.</span></p></div></details>`;
  }
  function renderActivity() {
    const box = $('profAct'); if (!box) return;
    const now = new Date();
    const byWd = [0, 0, 0, 0, 0, 0, 0], cut = dayKey(dayShift(now, -(ACT_DAYS - 1))); Object.entries(save.act).forEach(([k, e]) => { if (k >= cut) byWd[wdOf(new Date(k + 'T12:00'))] += e[0]; });
    const md = actMonthDays(), favWd = byWd.some(Boolean) ? byWd.indexOf(Math.max(...byWd)) : -1, streak = actStreak();
    const sel = actSel && save.act[actSel], sd = actSel && new Date(actSel + 'T12:00');
    box.innerHTML = `<div class="actv-kpi"><div class="fire"><b>${streak ? '🔥 ' : ''}${streak}</b><small>${plural(streak, 'день', 'дня', 'дней')} подряд</small></div><div><b>${actBestStreak()}</b><small>лучшая серия</small></div>` +
      `<div><b>${md}<small> / ${ACT_DAYS}</small></b><small>дней за месяц</small></div><div><b>${favWd < 0 ? '—' : WD[favWd][0].toUpperCase() + WD[favWd][1]}</b><small>любимый день</small></div></div>` +
      actGridHTML(k => actLevel(save.act[k] && save.act[k][0]), now, { click: true, sel: actSel, label: k => { const e = save.act[k]; return e ? `${e[0]} ${plural(e[0], 'раунд', 'раунда', 'раундов')}` : 'не играл'; } }) +
      `<p class="actv-day" aria-live="polite">${sel ? `<b>${dayMon(sd)}, ${WD_FULL[wdOf(sd)]}</b> · ${sel[0]} ${plural(sel[0], 'раунд', 'раунда', 'раундов')} · ${Math.max(1, Math.round(sel[1] / 60))} мин · лучшая масса ${sel[2].toLocaleString(KAPLI_LOC)}`
        : actSel ? `<b>${dayMon(sd)}</b> · в этот день ты не играл` : 'Нажми на день — сколько раундов и лучший результат'}</p>` +
      (Object.keys(save.act).length ? '' : '<p class="info-note" style="margin:6px 0 0">Календарь заполняется с этого обновления: каждый сыгранный день подсветится.</p>');
  }
  $('profAct').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; actSel = actSel === b.dataset.day ? null : b.dataset.day; renderActivity(); const nb = $('profAct').querySelector(`[data-day="${b.dataset.day}"]`); if (nb) nb.focus(); });
  // ================= 2.2: season summary =================
  const rcNum = v => Math.max(0, Math.round(+v || 0));
  const rcDur = sec => { const m = Math.round(rcNum(sec) / 60); return m >= 60 ? `${Math.floor(m / 60)} ч${m % 60 ? ` ${m % 60} мин` : ''}` : `${m} мин`; };
  // rc: one summary; prev: the season before (for the arrows); data from another player is checked field by field
  function rcHTML(rc, prev) {
    const id = rcNum(rc.id), r = rcNum(rc.r), w = rcNum(rc.w), lg = Number.isInteger(rc.lg) && rc.lg >= 0 && rc.lg <= 5 ? rc.lg : -1;
    const pl = prev && Number.isInteger(prev.lg) && prev.lg >= 0 && prev.lg <= 5 ? prev.lg : -1;
    const ch = rc.ch && typeof rc.ch === 'object' ? rc.ch : {}, chN = RAR_KEYS.reduce((a, k) => a + rcNum(ch[k]), 0);
    const fav = Array.isArray(rc.fav) && MODES[rc.fav[0]] ? rc.fav : null;
    const delta = (a, b, f = v => v) => prev ? (a > b ? `<span class="rc-up">+${f(a - b)} к прошлому</span>` : a < b ? `<span>−${f(b - a)} к прошлому</span>` : '<span>как в прошлом</span>') : '';
    const dates = id ? `${fmtDate(seasonEnd(id - 1))} — ${fmtDate(seasonEnd(id) - 864e5)}` : '';
    return `<div class="rc"><div class="rc-hd"><b>Итоги сезона ${id}</b><small>${rc.n ? `«${escHtml(String(rc.n).slice(0, 40))}» · ` : ''}${dates}</small></div>` +
      `<div class="rc-big"><div><b>${r.toLocaleString(KAPLI_LOC)}</b><small>${plural(r, 'раунд', 'раунда', 'раундов')}</small>${delta(r, rcNum(prev && prev.r))}</div>` +
      `<div><b>${rcDur(rc.t)}</b><small>в игре</small>${delta(rcNum(rc.t), rcNum(prev && prev.t), rcDur)}</div>` +
      `<div><b>${rcNum(rc.m).toLocaleString(KAPLI_LOC)}</b><small>лучшая масса</small>${prev && rcNum(rc.m) > rcNum(prev.m) ? '<span class="rc-up">новый рекорд сезона</span>' : ''}</div>` +
      `<div><b>${w.toLocaleString(KAPLI_LOC)}</b><small>${plural(w, 'победа', 'победы', 'побед')}</small>${r ? `<span>${Math.round(w / r * 100)}% раундов</span>` : ''}</div></div>` +
      `<div class="rc-two"><div class="rc-bx"><small>Лига</small>${lg < 0 ? '<span class="rc-dim">в рейтинговых боях не участвовал</span>' : `<div class="rc-lg">${pl >= 0 ? `<span>${LG_NAMES[pl]}</span> → ` : ''}<b style="color:${LG_COLS[lg]}">${LG_NAMES[lg]}</b></div><span class="rc-dim">${rcNum(rc.pts).toLocaleString(KAPLI_LOC)} очков лиги</span>`}</div>` +
      `<div class="rc-bx"><small>Из сундуков · ${chN}</small>${chN ? `<div class="rc-drops">${RAR_KEYS.slice().reverse().filter(k => rcNum(ch[k])).map(k => `<i style="--c:${RARITY[k].color}">${RARITY[k].name} ×${rcNum(ch[k])}</i>`).join('')}</div>` : '<span class="rc-dim">сундуков не открыто</span>'}</div>` +
      `<div class="rc-bx"><small>Любимый режим</small>${fav ? `<b>${MODES[fav[0]].name} · ${rcNum(fav[1])} ${plural(rcNum(fav[1]), 'раунд', 'раунда', 'раундов')}</b>` : '<span class="rc-dim">—</span>'}</div>` +
      `<div class="rc-bx"><small>Заработано</small><b class="rc-gold">${rcNum(rc.c).toLocaleString(KAPLI_LOC)} ◆ · ${rcNum(rc.x).toLocaleString(KAPLI_LOC)} опыта</b></div></div></div>`;
  }
  const rcPrev = rc => { const i = save.recaps.indexOf(rc); return i > 0 ? save.recaps[i - 1] : null; };
  let recapCur = null;
  function openRecap(rc) { recapCur = rc; $('recapBody').innerHTML = rcHTML(rc, rcPrev(rc)); $('recapModal').hidden = false; $('recapOk').focus(); }
  function closeRecap() { $('recapModal').hidden = true; if (save.recapShow) { delete save.recapShow; persist(); } }
  $('recapOk').addEventListener('click', closeRecap); $('recapClose').addEventListener('click', closeRecap);
  $('recapModal').addEventListener('click', e => { if (e.target === $('recapModal')) closeRecap(); });
  // the window comes once, after the season ended, when the menu is on screen
  function recapWatch() {
    let n = 0; const t = setInterval(() => {
      if (++n > 120 || !save.recapShow) { clearInterval(t); return; }
      const sp = $('splash'), splashUp = sp && !sp.classList.contains('out') && getComputedStyle(sp).display !== 'none';
      if (splashUp || running || $('menuCard').hidden || !$('tour').hidden || [...document.querySelectorAll('.modal')].some(m => !m.hidden)) return;
      const rc = save.recaps.find(x => x.id === save.recapShow); clearInterval(t); if (rc) openRecap(rc); else { delete save.recapShow; persist(); }
    }, 500);
  }
  function renderRecaps() {
    const box = $('profRecaps'); if (!box) return;
    box.innerHTML = save.recaps.length ? `<details open class="res-drawer"><summary>Итоги сезонов <small class="cnt">${save.recaps.length}</small></summary><div class="rc-list">` +
      save.recaps.slice().reverse().map((rc, i) => `<details class="rc-fold"${i ? '' : ' open'}><summary>Сезон ${rcNum(rc.id)} <small>${rcNum(rc.r)} ${plural(rcNum(rc.r), 'раунд', 'раунда', 'раундов')}${rc.lg >= 0 ? ` · ${LG_NAMES[rc.lg]}` : ''}</small></summary>${rcHTML(rc, rcPrev(rc))}</details>`).join('') + '</div></details>'
      : ONLINE_SOON ? '' : '<p class="info-note" style="margin:0 0 8px">Итоги появятся после первого сыгранного сезона лиги: что сыграно, лучшая масса, лига, сундуки, любимый режим.</p>';
  }
  // what other players see under the card: the last summary, folded
  function rcOtherHTML(rc) {
    if (!rc || typeof rc !== 'object' || !rcNum(rc.id)) return '';
    const lg = Number.isInteger(rc.lg) && rc.lg >= 0 && rc.lg <= 5 ? rc.lg : -1;
    return `<details class="pc-actv pc-rc"><summary>🏆 Итоги сезона ${rcNum(rc.id)} <small>${rcNum(rc.r)} ${plural(rcNum(rc.r), 'раунд', 'раунда', 'раундов')}${lg >= 0 ? ` · ${LG_NAMES[lg]}` : ''}</small></summary>${rcHTML(rc, null)}</details>`;
  }
  // ================= 2.2: share as a picture =================
  // the card and the season summary are drawn on a canvas from the same parts the game uses (background, skin texture, SVG emblems)
  const svgImg = (svg, w, h) => new Promise(res => {
    let t = String(svg); if (!/xmlns=/.test(t)) t = t.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    t = t.replace(/<svg([^>]*?)\swidth="[^"]*"/, '<svg$1').replace(/<svg([^>]*?)\sheight="[^"]*"/, '<svg$1').replace('<svg', `<svg width="${w}" height="${h}"`);
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
  });
  const urlImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const rr = (x, X, Y, W, H, R) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); };
  const FD = '"Russo One", "Arial Black", sans-serif', FB = '"Golos Text", system-ui, sans-serif';
  function fitText(x, t, maxW) { let s = String(t); while (s.length > 1 && x.measureText(s).width > maxW) s = s.slice(0, -2) + '…'; return s; }
  async function drawCard(d, nick) {
    try { await document.fonts.ready; } catch (e) {}
    const W = 1080, H = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.save(); rr(x, 0, 0, W, H, 36); x.clip();
    try { pbgDraw(x, W, H, d.bgf ? pbgKey((pbgById(d.bg) || {}).id, d.bgf) : String(d.bg || '').replace(/_f[123]$/, '') === (pbgById(d.bg) || {}).id ? d.bg : (pbgById(d.bg) || {}).id || 'bg_base', 3.3); } catch (e) { x.fillStyle = '#0b0824'; x.fillRect(0, 0, W, H); }
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(5,4,15,.15)'); gr.addColorStop(.55, 'rgba(5,4,15,.35)'); gr.addColorStop(1, 'rgba(5,4,15,.8)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    // avatar: skin texture in a circle, eyes, frame ornament, badge
    const k = SKINS.find(s => s.id === d.skin) || SKINS[0], fr = decorById(d.frame), AX = 70, AY = 60, AS = 210;
    x.save(); x.beginPath(); x.arc(AX + AS / 2, AY + AS / 2, AS / 2 - 6, 0, Math.PI * 2); x.closePath(); x.fillStyle = '#05040f'; x.fill(); x.clip();
    let su = null; try { su = swatchUrl(k); } catch (e) {}
    const sk = su && await urlImg(su);
    if (sk) x.drawImage(sk, AX, AY, AS, AS);
    else { const g = x.createRadialGradient(AX + AS * .4, AY + AS * .35, 6, AX + AS / 2, AY + AS / 2, AS / 2); g.addColorStop(0, k.accent || '#ffffff'); g.addColorStop(.35, k.color || '#22e6ff'); g.addColorStop(1, '#0b0624'); x.fillStyle = g; x.fillRect(AX, AY, AS, AS); }
    const sh = x.createRadialGradient(AX + AS * .35, AY + AS * .3, 4, AX + AS / 2, AY + AS / 2, AS / 2); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = sh; x.fillRect(AX, AY, AS, AS);
    x.restore();
    [[-1], [1]].forEach(([sx]) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(AX + AS / 2 + sx * 24, AY + AS * .44, 13, 17, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#0b0624'; x.beginPath(); x.arc(AX + AS / 2 + sx * 24 + 3, AY + AS * .44 + 3, 6, 0, Math.PI * 2); x.fill(); });
    if (fr) { const o = await svgImg(frameOrnSVG(fr), AS * 1.44, AS * 1.44); if (o) x.drawImage(o, AX - AS * .22, AY - AS * .22); }
    else { x.strokeStyle = 'rgba(150,120,255,.6)'; x.lineWidth = 5; x.beginPath(); x.arc(AX + AS / 2, AY + AS / 2, AS / 2 - 3, 0, Math.PI * 2); x.stroke(); }
    if (d.badge) { const b = await svgImg(pbBadgeSVG(d.badge), 92, 92); if (b) x.drawImage(b, AX + AS - 70, AY + AS - 70); }
    // name, title, league
    const TX = 330, TW = 520; x.textBaseline = 'alphabetic';
    x.fillStyle = '#fff'; x.font = `64px ${FD}`; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 16; x.fillText(fitText(x, nick, TW), TX, 128); x.shadowBlur = 0;
    let ty = 150; const td = d.title && decorById(d.title);
    if (td) { x.font = `600 30px ${FB}`; const tw = x.measureText(td.name).width + 44; rr(x, TX, ty, tw, 52, 26); x.fillStyle = 'rgba(10,6,30,.75)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 2; x.stroke(); x.fillStyle = td.color || '#ffd23f'; x.fillText(td.name, TX + 22, ty + 36); ty += 70; }
    if (!ONLINE_SOON) { const li = Math.max(0, Math.min(5, d.league || 0)), le = await svgImg(rankEmblem(li, 44, { still: true }), 44, 44);
    if (le) x.drawImage(le, TX, ty); x.font = `600 30px ${FB}`; x.fillStyle = LG_COLS[li]; x.fillText(LG_NAMES[li], TX + 54, ty + 33); }
    // level hexagon with the prestige outline
    const HX = 900, HY = 70, HW = 120, HH = 132, hex = new Path2D(`M${HX + 60} ${HY} L${HX + 114} ${HY + 32} V${HY + 100} L${HX + 60} ${HY + 132} L${HX + 6} ${HY + 100} V${HY + 32} Z`);
    const hg = x.createLinearGradient(HX, HY, HX + HW, HY + HH), st = psStops(d.ps); st.forEach((c, i) => hg.addColorStop(i / Math.max(1, st.length - 1), c));
    x.fillStyle = 'rgba(20,10,50,.82)'; x.fill(hex); x.strokeStyle = hg; x.lineWidth = d.ps ? 7 : 5; x.stroke(hex);
    x.textAlign = 'center'; x.fillStyle = '#cfc9f0'; x.font = `600 17px ${FB}`; x.fillText('УРОВЕНЬ', HX + 60, HY + 52); x.fillStyle = '#fff'; x.font = `56px ${FD}`; x.fillText(String(Math.max(1, Math.min(50, d.lvl || 1))), HX + 60, HY + 108);
    if (d.ps) { const lb = psLabel(d.ps); x.font = `26px ${FD}`; const lw = x.measureText(lb).width + 28; rr(x, HX + 60 - lw / 2, HY - 24, lw, 38, 19); x.fillStyle = '#140c2e'; x.fill(); x.strokeStyle = d.ps.n ? '#ff4fd8' : '#ffd23f'; x.lineWidth = 2.5; x.stroke(); x.fillStyle = d.ps.n ? '#ff8ae6' : '#ffd23f'; x.fillText(lb, HX + 60, HY + 5); }
    x.textAlign = 'left';
    // three numbers
    const stats = [[(d.wins || 0).toLocaleString(KAPLI_LOC), 'побед'], [(d.best || 0).toLocaleString(KAPLI_LOC), 'рекорд «Классики»'], [String(d.ach || 0), 'достижений']];
    let sx = 70; const SY = 320;
    for (const [v, l] of stats) { x.font = `600 22px ${FB}`; const w = Math.max(150, x.measureText(l).width + 40); rr(x, sx, SY, w, 96, 20); x.fillStyle = 'rgba(10,6,30,.66)'; x.fill(); x.strokeStyle = 'rgba(150,120,255,.35)'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#fff'; x.font = `40px ${FD}`; x.fillText(v, sx + 20, SY + 50); x.fillStyle = '#cfc9f0'; x.font = `22px ${FB}`; x.fillText(l, sx + 20, SY + 80); sx += w + 14; }
    // shelf
    const shelf = (Array.isArray(d.shelf) ? d.shelf : []).map(([id, t]) => [achById(id), t]).filter(([a, t]) => a && t).slice(0, 3);
    if (shelf.length) { const bw = (W - 140 - 2 * 14) / 3; let bx = 70; const BY = 438;
      for (const [a, t] of shelf) { const [ac] = achArtOf(a); rr(x, bx, BY, bw, 104, 22); x.fillStyle = 'rgba(10,6,30,.72)'; x.fill(); x.strokeStyle = ac; x.globalAlpha = .7; x.lineWidth = 2.5; x.stroke(); x.globalAlpha = 1;
        const em = await svgImg(achEmblem(a, Math.min(t, a.steps.length), 80), 80, 80); if (em) x.drawImage(em, bx + 14, BY + 12);
        x.fillStyle = '#fff'; x.font = `28px ${FD}`; x.fillText(fitText(x, a.name, bw - 120), bx + 106, BY + 50); x.fillStyle = '#cfc9f0'; x.font = `22px ${FB}`;
        x.fillText(a.steps.length <= 3 ? `${ROM3[Math.min(t, 3)]} · ${METAL_NAME[achMetal(a, t)]}` : `${t} из ${a.steps.length}`, bx + 106, BY + 82); bx += bw + 14; } }
    // signature
    x.textAlign = 'right'; x.font = `30px ${FD}`; x.fillStyle = '#fff'; x.shadowColor = '#ff4fd8'; x.shadowBlur = 18; x.fillText('Капли 3D', W - 44, H - 34); x.shadowBlur = 0;
    x.font = `20px ${FB}`; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText(new Date().toLocaleDateString(KAPLI_LOC, { day: 'numeric', month: 'long', year: 'numeric' }), W - 44, H - 74);
    x.restore();
    x.lineWidth = 4; x.strokeStyle = 'rgba(150,120,255,.6)'; rr(x, 2, 2, W - 4, H - 4, 35); x.stroke();
    return cv;
  }
  async function drawRecap(rc, nick) {
    try { await document.fonts.ready; } catch (e) {}
    const W = 1080, H = 760, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.save(); rr(x, 0, 0, W, H, 36); x.clip();
    const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#1a0b3a'); bg.addColorStop(1, '#07102a'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    [[W, 0, '#ff4fd8', .45], [0, H, '#22e6ff', .35]].forEach(([cx, cy, c, a]) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, 620); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; });
    const id = rcNum(rc.id), r = rcNum(rc.r), w = rcNum(rc.w), lg = Number.isInteger(rc.lg) && rc.lg >= 0 && rc.lg <= 5 ? rc.lg : -1;
    x.fillStyle = '#fff'; x.font = `56px ${FD}`; x.fillText(`Итоги сезона ${id}`, 60, 104);
    x.font = `26px ${FB}`; x.fillStyle = '#cfc9f0'; x.fillText(`${keepN(nick)} · ${rc.n ? `«${String(rc.n).slice(0, 40)}» · ` : ''}${fmtDate(seasonEnd(id - 1))} — ${fmtDate(seasonEnd(id) - 864e5)}`, 60, 148);
    const tiles = [[r.toLocaleString(KAPLI_LOC), plural(r, 'раунд', 'раунда', 'раундов')], [rcDur(rc.t), 'в игре'], [rcNum(rc.m).toLocaleString(KAPLI_LOC), 'лучшая масса'], [w.toLocaleString(KAPLI_LOC), plural(w, 'победа', 'победы', 'побед')]];
    const tw = (W - 120 - 3 * 16) / 4; tiles.forEach(([v, l], i) => { const tx = 60 + i * (tw + 16); rr(x, tx, 190, tw, 150, 24); x.fillStyle = 'rgba(10,6,30,.6)'; x.fill();
      x.fillStyle = '#fff'; x.font = `${v.length > 7 ? 38 : 50}px ${FD}`; x.fillText(v, tx + 24, 272); x.fillStyle = '#cfc9f0'; x.font = `22px ${FB}`; x.fillText(l.toUpperCase(), tx + 24, 312); });
    const fav = Array.isArray(rc.fav) && MODES[rc.fav[0]] ? rc.fav : null, ch = rc.ch || {};
    const boxes = [['ЛИГА', lg < 0 ? 'без рейтинговых боёв' : LG_NAMES[lg], lg < 0 ? '#cfc9f0' : LG_COLS[lg]], ['ЛЮБИМЫЙ РЕЖИМ', fav ? MODES[fav[0]].name : '—', '#fff'],
      ['ИЗ СУНДУКОВ', RAR_KEYS.slice().reverse().filter(k => rcNum(ch[k])).map(k => `${({ legendary: 'лег.', epic: 'эпич.', rare: 'редк.', common: 'обыч.' })[k] || k} ×${rcNum(ch[k])}`).join(' · ') || 'не открывал', '#fff'], ['ЗАРАБОТАНО', `${rcNum(rc.c).toLocaleString(KAPLI_LOC)} ◆ · ${rcNum(rc.x).toLocaleString(KAPLI_LOC)} опыта`, '#ffd23f']];
    const bw2 = (W - 120 - 16) / 2; boxes.forEach(([l, v, c], i) => { const bx = 60 + (i % 2) * (bw2 + 16), by = 364 + Math.floor(i / 2) * 140; rr(x, bx, by, bw2, 124, 24); x.fillStyle = 'rgba(10,6,30,.6)'; x.fill();
      x.fillStyle = '#cfc9f0'; x.font = `22px ${FB}`; x.fillText(l, bx + 24, by + 44); x.fillStyle = c; x.font = `${i === 0 ? '40px ' + FD : '600 28px ' + FB}`; x.fillText(fitText(x, v, bw2 - 48), bx + 24, by + 92); });
    x.textAlign = 'right'; x.font = `30px ${FD}`; x.fillStyle = '#fff'; x.shadowColor = '#ff4fd8'; x.shadowBlur = 18; x.fillText('Капли 3D', W - 44, H - 34); x.shadowBlur = 0; x.textAlign = 'left';
    x.restore(); x.lineWidth = 4; x.strokeStyle = 'rgba(255,79,216,.6)'; rr(x, 2, 2, W - 4, H - 4, 35); x.stroke();
    return cv;
  }
  let shareBlob = null, shareName = 'kapli3d.png';
  async function openShare(make, name, title) {
    shareBlob = null; shareName = name; $('shareTitle').textContent = title; $('sharePv').innerHTML = '<p class="empty-note">Рисую картинку…</p>'; $('shareModal').hidden = false; $('shareClose').focus();
    $('shareGo').hidden = !(navigator.canShare && navigator.share);
    try { const cv = await make(); shareBlob = await new Promise(r => cv.toBlob(r, 'image/png')); const url = cv.toDataURL('image/png');
      $('sharePv').innerHTML = `<img src="${url}" alt="${escHtml(title)}">`; }
    catch (e) { console.warn('share picture:', e); $('sharePv').innerHTML = '<p class="empty-note">Не получилось нарисовать картинку. Попробуй ещё раз.</p>'; }
  }
  $('shareClose').addEventListener('click', () => { $('shareModal').hidden = true; });
  $('shareModal').addEventListener('click', e => { if (e.target === $('shareModal')) $('shareModal').hidden = true; });
  $('shareGo').addEventListener('click', async () => {
    if (!shareBlob) return; const file = new File([shareBlob], shareName, { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Капли 3D' }); else $('shareNote').textContent = 'Этот браузер не умеет отправлять картинки — сохрани её кнопкой «Сохранить».'; }
    catch (e) { if (e && e.name !== 'AbortError') $('shareNote').textContent = 'Отправить не получилось — сохрани картинку кнопкой «Сохранить».'; }
  });
  $('shareSave').addEventListener('click', () => {
    if (!shareBlob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(shareBlob); a.download = shareName; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); $('shareNote').textContent = 'Картинка сохранена в загрузки. Если ничего не скачалось — нажми на картинку и удерживай.';
  });
  $('profShare').addEventListener('click', () => openShare(() => drawCard(myShowcase(), Net.nick || 'Капля'), 'kapli3d-kartochka.png', 'Поделиться карточкой'));
  $('recapShare').addEventListener('click', () => { const rc = recapCur; if (rc) openShare(() => drawRecap(rc, Net.nick || 'Капля'), `kapli3d-sezon-${rc.id}.png`, 'Поделиться итогами'); });
  // ---------- graphics recovery: the browser may take the GPU away (app in background, low memory) and give it back.
  // In the menu we simply restart with the saved progress; during a round we offer a restart instead of ending it on our own.
  const gfx = { lost: 0 };
  function gfxReload() { try { persist(); } catch (e) {} kapliReload(); }
  function gfxWatch(cv) {
    if (!cv || cv.dataset.gfxw) return; cv.dataset.gfxw = 1;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gfx.lost++; }, false);
    cv.addEventListener('webglcontextrestored', () => { if (!running) gfxReload(); else $('gfxBar').hidden = false; }, false);
  }
  gfxWatch(renderer.domElement); gfxWatch($('mbCanvas')); gfxWatch($('imCanvas'));
  let gfxArm = 0;
  $('gfxReload').addEventListener('click', () => {
    if (running && Date.now() - gfxArm > 4000) { gfxArm = Date.now(); $('gfxNote').textContent = 'Идёт раунд — нажми ещё раз, чтобы прервать его и перезагрузить графику'; return; }
    gfxReload();
  });
  $('gfxBarDo').addEventListener('click', gfxReload);
  $('gfxBarX').addEventListener('click', () => { $('gfxBar').hidden = true; });
