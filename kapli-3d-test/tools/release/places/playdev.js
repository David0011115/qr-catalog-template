/* Капли 3D · playdev.ru: the texts of this place and the progress kept by its SDK (/__playdev/sdk.js, loaded before this file). playdev.mjs puts it into the build as js/place.js.
   The place serves every game from an address of its own (kapli-3d.games.playdev.ru), so no other game can read the browser memory and the sign-in is kept as on our site.
   At any other address, where games could share one origin, the sign-in is never written down: it lives in the memory of the page.
   The progress: the local save stays the one the game works with, the place gets a copy {v, at, save}. An empty or broken copy never replaces a good save, and nothing is sent
   until the copy of the place has been read; both changed — the player chooses. */
(function () {
  var KEY = 'blobs3d-save-v2', META = 'kapli3d-place', PD = window.Playdev, wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  var parse = function (t) { try { var o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
  // what the player has earned, without settings and dates. A base may give the keys back in another order
  var ser = function (v) { return v && typeof v === 'object' && !Array.isArray(v) ? '{' + Object.keys(v).sort().map(function (k) { return k + ':' + ser(v[k]); }).join() + '}' : JSON.stringify(v); };
  var fp = function (o) { var T = o.totals || {}, n = function (a) { return Array.isArray(a) ? a.length : 0; };
    return JSON.stringify([o.xp || 0, o.coins || 0, T.rounds || 0, T.kills || 0, (o.season || {}).pts || 0, (o.chaos || {}).pts || 0, o.chests || 0, ser(o.shards || 0), ser(o.up || 0)].concat(['skins', 'fxOwned', 'pets', 'decor', 'ach', 'pbg', 'special'].map(function (k) { return n(o[k]); }), n((o.abil || {}).owned))); };
  var earned = function (o) { return !!o && ((o.xp || 0) > 0 || (o.coins || 0) > 0 || ((o.totals || {}).rounds || 0) > 0); };
  var good = function (c) { return !!c && c.v === 1 && !!c.save && typeof c.save === 'object' && !Array.isArray(c.save) && earned(c.save); };
  var meta = parse(get(META)) || {}, state = PD ? 'off' : 'device', who = '', hold = true, loaded = false, busy = false, again = false, timer = 0, sent = null;
  var OWN = /^[a-z0-9-]+\.games\.playdev\.ru$/.test(location.hostname);
  var P = window.KAPLI_PLACE = {
    id: 'playdev', keepLogin: OWN, pending: null, leaving: false, onask: null,
    t: {
      friends: 'Друзья и сообщения работают с аккаунтом «Капель»',
      chat: 'Читать чат могут все. Чтобы писать, нужен аккаунт «Капель»',
      rank: 'Чтобы попасть в рейтинг, нужен аккаунт «Капель»',
      coins: 'Рейтинг монет открыт игрокам с аккаунтом «Капель»',
      card: 'Чтобы добавить в друзья и написать, нужен аккаунт «Капель»',
      buy: 'Без входа на PlayDev и без аккаунта «Капель» покупка останется только на этом устройстве.',
    },
    save: function () { return { ok: 'Прогресс сохраняется в аккаунте PlayDev', guest: 'Прогресс только на этом устройстве. Войди на PlayDev, чтобы он сохранялся там', ask: 'Нужно выбрать, какой прогресс оставить', off: 'Нет связи с PlayDev, прогресс пока на этом устройстве', device: 'Прогресс только на этом устройстве' }[state]; },
    help: {
      acct: ['Аккаунт «Капель» на PlayDev', [
        ['Играть можно и без него.', 'Можно читать чат, смотреть рекорды и профили игроков.'],
        ['Зачем он нужен.', 'Писать в чате, добавлять друзей и попасть в рейтинг. Подойдёт аккаунт с сайта «Капель».'],
        ['Как создать.', 'Придумай ник и пароль, укажи почту. Ник потом сменить нельзя. Аккаунт открывается в меню: нажми на свой ник вверху.'],
        OWN ? ['Вход запоминается.', 'На этом устройстве входить каждый раз не нужно. Компьютер общий: выйди из аккаунта, когда закончишь.'] : ['Почему вход не запоминается.', 'На PlayDev у всех игр общая память браузера. Мы не оставляем в ней твой вход, чтобы им не могла воспользоваться другая игра. Откроешь «Капли» снова: для чата и друзей войди ещё раз.']]],
      rank: ['Как попасть в рейтинг', [
        ['Рекорды не пропадут.', 'Лучшие результаты хранятся в прогрессе и попадут в рейтинг, когда войдёшь.'],
        ['Монеты.', 'Считаются с первого входа в аккаунт «Капель».'],
        ['Твоё место.', 'Обновляется, пока ты в аккаунте «Капель».']]],
      save: ['Где хранится прогресс', [
        ['Вошёл на PlayDev.', 'Прогресс хранит PlayDev. Он появится и на другом устройстве.'],
        ['Не вошёл на PlayDev.', 'Прогресс только на этом устройстве. Очистишь данные браузера, и он пропадёт.'],
        ['Если что-то пропало.', 'Прогресс на PlayDev мы не видим и вернуть не сможем. Войди в аккаунт «Капель», и копия будет и у нас. Она обновляется, пока ты в аккаунте.']]],
    },
    // the window of the choice, drawn by the game
    ask: ['Какой прогресс оставить?', 'На PlayDev', 'На этом устройстве', 'Оставить с PlayDev', 'Оставить с этого устройства'],
    // «sign in here» in the help about the progress, only for a guest of the place
    login: ['Войти на PlayDev', function () { return state === 'guest' && PD && PD.auth && PD.auth.prompt ? function () { P.flush(); return PD.auth.prompt(); } : null; }],
    saved: function () { if (hold) return; clearTimeout(timer); timer = setTimeout(push, 3000); },
    flush: function () { if (!hold) push(true); },
    choose: function (cloud) { var c = P.pending; if (!c) return; P.pending = null;
      if (cloud) { P.leaving = true; if (adopt(c)) window.kapliReload(); else { P.leaving = false; P.pending = c; } return; }
      put(KEY + '-place-backup', JSON.stringify(c)); hold = false; open(); push(true, true); },
  };
  // the copy goes without the number of the «Капли» account: a one-way print stands in its place. The account itself is put back when its owner signs in (14-net.js) or when the save on this device is his:
  // the coins and things not confirmed by the server yet are kept with it, so nothing is lost or counted twice
  var print = function (id) { var a = 0xdeadbeef, b = 0x41c6ce57; for (var i = 0; i < id.length; i++) { var c = id.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return '#' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  var OWNED = ['wal', 'inv'];
  function veil(o) { var r = Object.assign({}, o); OWNED.forEach(function (k) { var w = r[k]; if (w && w.uid && String(w.uid)[0] !== '#') r[k] = Object.assign({}, w, { uid: print(String(w.uid)) }); }); return r; }
  P.own = function (s, uid) { OWNED.forEach(function (k) { if (s && s[k] && uid && s[k].uid === print(uid)) s[k].uid = uid; }); };
  function link(o, at) { meta = { who: who, fp: fp(o), at: at || 0 }; put(META, JSON.stringify(meta)); }
  function adopt(c) { var old = get(KEY); if (old) put(KEY + '-backup', JSON.stringify({ at: new Date().toISOString(), tag: 'before-place', save: old }));
    var was = parse(old), mine = JSON.parse(JSON.stringify(c.save)); OWNED.forEach(function (k) { if (was && was[k] && was[k].uid) P.own(mine, String(was[k].uid)); });
    if (!put(KEY, JSON.stringify(mine))) return false; link(c.save, c.at); return true; }
  function wantAsk(c) { P.pending = c; hold = true; state = 'ask'; if (P.onask) P.onask(); }
  function open() { hold = false; state = who === 'guest' ? 'guest' : 'ok'; }
  // live: the game is already running on the local save, so taking the other one needs the player's word
  function decide(c, live) {
    var raw = get(KEY), mine = parse(raw), has = earned(mine), same = meta.who === who;
    if (!good(c)) { open(); if (has) P.saved(); return; }
    if (mine && fp(mine) === fp(c.save)) { link(mine, c.at); open(); return; }
    var clean = has && meta.fp && fp(mine) === meta.fp, ours = same && c.at && (c.at === meta.at || c.at === meta.sent);
    if (has && ours) { open(); P.saved(); return; }
    if (!has && !(raw && same && meta.fp && !live) || clean && (same || meta.who && meta.who !== 'guest')) { if (live) return wantAsk(c); if (adopt(c)) open(); return; }
    wantAsk(c);
  }
  // no answer at the start, or the sign-in of the place came later than the page waited: the copy is read again before anything is sent
  function again2() { if (!loaded && !P.pending) read(true).catch(function () { state = 'off'; }); }
  function push(now, any) {
    clearTimeout(timer); if (hold || P.leaving || !loaded) return; if (busy) { again = true; return; }
    var o = parse(get(KEY)); if (!o || !earned(o) && !any) return; var at = Date.now(); if (!now && meta.who === who && sent && sent.raw === JSON.stringify(o)) return;
    busy = true; sent = { at: at, o: o, raw: JSON.stringify(o) }; meta.sent = at; put(META, JSON.stringify(meta));
    // one letter at a time: after a refusal «the copy was changed elsewhere» nothing more may be standing in the queue
    PD.save({ v: 1, at: at, save: veil(o) }); Promise.resolve(PD.flush({ unloading: document.visibilityState === 'hidden' })).then(function (r) { if (r === false) { hold = true; loaded = false; state = 'off'; again2(); return; } link(o, at); if (state === 'off') open(); }, function (e) { if (!P.pending && !(e && e.code === 'save_conflict')) { state = 'off'; } })
      .then(function () { busy = false; if (again) { again = false; P.saved(); } });
  }
  function read(live) {
    return Promise.resolve().then(function () { return PD.ready(); }).then(function (inside) { return inside ? PD.me().then(function (m) { return m && m.user_id != null ? 'u' + m.user_id : Promise.reject(new Error('me')); }) : 'guest'; })
      .then(function (w) { who = w; return PD.load(); }).then(function (c) { if (loaded) return; loaded = true; decide(c, live || P.started); });
  }
  // their button over the game: at first it stands at the top in the middle, right on the mass counter of the battle. Below in the middle nothing is covered; a player may drag it anywhere
  try { if (PD && PD.configure) PD.configure({ buttonPosition: { x: 50, y: 100 } }); } catch (e) {}
  // the full screen is asked from the place: it unfolds the game together with its own button, while requestFullscreen() of the game would unfold only the frame. The game keeps its usual words:
  // document.fullscreenElement and «fullscreenchange» answer for the place, so the pause on leaving the full screen works as on our site
  if (PD && PD.fullscreen && PD.fullscreen.request) {
    var F = PD.fullscreen, root = document.documentElement, full = function () { try { return !!F.isActive(); } catch (e) { return false; } };
    root.requestFullscreen = function () { return full() ? Promise.resolve() : Promise.resolve(F.request()).then(function (ok) { if (ok === false) throw new Error('fullscreen'); }); };
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: function () { return full() ? root : null; } });
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: function () { return true; } });
    if (F.on) F.on('change', function () { document.dispatchEvent(new Event('fullscreenchange')); });
  }
  if (!PD) P.ready = Promise.resolve(); else {
    PD.on('saveConflict', function (e) { var c = e && e.data; hold = true; clearTimeout(timer); if (good(c)) { if (sent && fp(sent.o) === fp(c.save)) { link(c.save, c.at); open(); } else wantAsk(c); } else open(); });
    PD.on('saved', function () { if (sent && !P.pending) { link(sent.o, sent.at); if (state === 'off') open(); } });
    P.ready = Promise.race([read(false).catch(function () { state = 'off'; }), wait(7000)]).then(function () { P.started = true; });
    addEventListener('online', again2); setInterval(again2, 60000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') setTimeout(function () { P.flush(); }, 0); });
  }
  // our own reload keeps the player signed in: the session goes over in the history entry of this page (other games cannot read it) and is wiped at once
  window.kapliReload = function () { var s = !OWN && P.carry && P.carry(); try { if (s) history.replaceState({ kapli: s }, ''); } catch (e) {} location.reload(); };
  // the protection of an update, as js/app.js does on our site: a new build never breaks a round, it waits for the main menu, says so on the small bar and saves first. One try for a version: an old copy from a cache cannot make a circle
  var found = '', look = function () {
    if (found || document.visibilityState !== 'visible') return;
    fetch('js/app.js', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var m = /APP_LABEL = '([\d.]+)'/.exec(t); if (found || !m || m[1] === APP_LABEL) return;
      try { if (sessionStorage.getItem('kapliUpd') === m[1]) return; sessionStorage.setItem('kapliUpd', m[1]); } catch (e) { return; }
      found = m[1]; free();
    }).catch(function () {});
  }, free = function () {
    var busy = true; try { busy = !!window.kapliBusy(); } catch (e) {}
    if (busy) { if (!document.getElementById('updBar')) { var b = document.createElement('div'); b.id = 'updBar'; b.setAttribute('role', 'status'); b.textContent = T('🔄 Новая версия скачана — обновится, когда вернёшься в главное меню'); document.body.appendChild(b); } setTimeout(free, 2000); return; }
    try { window.kapliSave(); } catch (e) {} var go = false, on = function () { if (!go) { go = true; window.kapliReload(); } }; try { Promise.resolve(P.flush && P.flush()).then(on, on); } catch (e) { on(); } setTimeout(on, 3000);
  };
  if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', look); setInterval(look, 30 * 60 * 1000); } P.look = look;   // playdev.mjs reads this file without a page
  try { if (history.state && history.state.kapli) { P.session = history.state.kapli; history.replaceState(null, ''); } } catch (e) {}
  P.en = {
    '🔄 Новая версия скачана — обновится, когда вернёшься в главное меню': '🔄 A new version is downloaded — it will update when you are back in the main menu',
    'Друзья и сообщения работают с аккаунтом «Капель»': 'Friends and messages work with a “Капли” account',
    'Читать чат могут все. Чтобы писать, нужен аккаунт «Капель»': 'Anyone can read the chat. To write, you need a “Капли” account',
    'Чтобы попасть в рейтинг, нужен аккаунт «Капель»': 'To get into the ranking, you need a “Капли” account',
    'Рейтинг монет открыт игрокам с аккаунтом «Капель»': 'The coin ranking is open to players with a “Капли” account',
    'Чтобы добавить в друзья и написать, нужен аккаунт «Капель»': 'To add friends and write, you need a “Капли” account',
    'Без входа на PlayDev и без аккаунта «Капель» покупка останется только на этом устройстве.': 'Without signing in to PlayDev and without a “Капли” account, the purchase stays only on this device.',
    'Прогресс сохраняется в аккаунте PlayDev': 'Progress is saved in your PlayDev account',
    'Прогресс только на этом устройстве. Войди на PlayDev, чтобы он сохранялся там': 'Progress is only on this device. Sign in to PlayDev to save it there',
    'Нужно выбрать, какой прогресс оставить': 'Choose which progress to keep',
    'Нет связи с PlayDev, прогресс пока на этом устройстве': 'No connection to PlayDev, progress stays on this device for now',
    'Прогресс только на этом устройстве': 'Progress is only on this device',
    'Аккаунт «Капель» на PlayDev': 'A “Капли” account on PlayDev',
    'Играть можно и без него.': 'You can play without it.', 'Можно читать чат, смотреть рекорды и профили игроков.': 'You can read the chat and view records and player profiles.',
    'Зачем он нужен.': 'What it is for.', 'Писать в чате, добавлять друзей и попасть в рейтинг. Подойдёт аккаунт с сайта «Капель».': 'Writing in the chat, adding friends and getting into the ranking. An account from the “Капли” site works too.',
    'Как создать.': 'How to create one.', 'Придумай ник и пароль, укажи почту. Ник потом сменить нельзя. Аккаунт открывается в меню: нажми на свой ник вверху.': 'Choose a nickname and a password and enter your email. The nickname cannot be changed later. The account opens from the menu: tap your nickname at the top.',
    'Вход запоминается.': 'You stay signed in.', 'На этом устройстве входить каждый раз не нужно. Компьютер общий: выйди из аккаунта, когда закончишь.': 'You do not need to log in every time on this device. On a shared computer, log out when you finish.',
    'Почему вход не запоминается.': 'Why you are not kept signed in.', 'На PlayDev у всех игр общая память браузера. Мы не оставляем в ней твой вход, чтобы им не могла воспользоваться другая игра. Откроешь «Капли» снова: для чата и друзей войди ещё раз.': 'On PlayDev all games share the browser’s memory. We do not leave your sign-in there, so that another game cannot use it. When you open “Капли” again, log in once more for the chat and friends.',
    'Как попасть в рейтинг': 'How to get into the ranking', 'Рекорды не пропадут.': 'Your records are safe.', 'Лучшие результаты хранятся в прогрессе и попадут в рейтинг, когда войдёшь.': 'Your best results are kept with your progress and will enter the ranking when you log in.',
    'Монеты.': 'Coins.', 'Считаются с первого входа в аккаунт «Капель».': 'Counted from your first login to a “Капли” account.', 'Твоё место.': 'Your place.', 'Обновляется, пока ты в аккаунте «Капель».': 'Updates while you are logged in to your “Капли” account.',
    'Где хранится прогресс': 'Where progress is kept', 'Вошёл на PlayDev.': 'Signed in to PlayDev.', 'Прогресс хранит PlayDev. Он появится и на другом устройстве.': 'PlayDev keeps your progress. It will appear on another device too.',
    'Не вошёл на PlayDev.': 'Not signed in to PlayDev.', 'Прогресс только на этом устройстве. Очистишь данные браузера, и он пропадёт.': 'Progress is only on this device. If you clear the browser data, it will be lost.',
    'Если что-то пропало.': 'If something is lost.', 'Прогресс на PlayDev мы не видим и вернуть не сможем. Войди в аккаунт «Капель», и копия будет и у нас. Она обновляется, пока ты в аккаунте.': 'We cannot see or restore progress kept on PlayDev. Log in to a “Капли” account and we will have a copy too. It updates while you are logged in.',
    'Какой прогресс оставить?': 'Which progress to keep?', 'На PlayDev': 'On PlayDev', 'На этом устройстве': 'On this device', 'Оставить с PlayDev': 'Keep the PlayDev one', 'Оставить с этого устройства': 'Keep this device’s', 'Войти на PlayDev': 'Sign in to PlayDev',
  };
  if (window.KAPLI_DICT && window.KAPLI_DICT.en) for (var k in P.en) window.KAPLI_DICT.en[k] = P.en[k];
})();
