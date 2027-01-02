// Капли 3D · панель модерации. Four sections: «Дела», «Игроки», «Журнал», «Ещё»; a case, a player and a decision open as screens over them.
(() => {
  'use strict';
  // which base this copy works with (js/base.js): the only file of the code that differs between the test panel and the one for the live players
  const BASE = window.BASE;
  const client = window.supabase.createClient(BASE.url, BASE.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: BASE.auth } });
  const T = window.PANEL, $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // the link with the server: '' it is there, 'net' the phone has no internet, 'srv' ten seconds without an answer. gotAt: when the cases came last
  let off = '', gotAt = 0;
  const netErr = e => /failed to fetch|networkerror|load failed/i.test(e?.message || e || ''), offText = () => off === 'net' ? 'Нет интернета' : 'Сервер не отвечает';
  function link(v) {
    if (v && navigator.onLine === false) v = 'net'; if (off === v) return; const was = off; off = v; if (!me) return; draw();
    if (v && !was) toast(offText() + '. Новое не приходит', true); else if (!v) { toast('Связь вернулась'); refreshAll(); }
  }
  const rpc = async (name, args = {}) => {
    const slow = setTimeout(() => link('srv'), 10000);
    try { const { data, error } = await client.rpc(name, args); if (error) { if (netErr(error)) link('srv'); throw error; } link(''); return data; } finally { clearTimeout(slow); }
  };
  addEventListener('offline', () => link('net'));

  // ---------- words, numbers, time ----------
  const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; };
  const cnt = (n, a, b, c) => `${n} ${plural(n, a, b, c)}`;
  const date = v => v ? new Date(v).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '—';
  const span = min => min < 60 ? cnt(min, 'минута', 'минуты', 'минут') : min < 1440 ? cnt(Math.round(min / 60), 'час', 'часа', 'часов') : cnt(Math.round(min / 1440), 'день', 'дня', 'дней');
  // an exact length in the accusative: «1 час 30 минут», «1 минуту»
  const dur = min => { const d = Math.floor(min / 1440), h = Math.floor(min % 1440 / 60), m = min % 60; return [d && cnt(d, 'день', 'дня', 'дней'), h && cnt(h, 'час', 'часа', 'часов'), m && cnt(m, 'минуту', 'минуты', 'минут')].filter(Boolean).join(' '); };
  const ago = v => { const m = Math.floor((Date.now() - new Date(v)) / 60000); return m < 1 ? 'только что' : m < 60 ? m + ' мин назад' : m < 1440 ? Math.floor(m / 60) + ' ч назад' : m < 10080 ? cnt(Math.floor(m / 1440), 'день', 'дня', 'дней') + ' назад' : date(v); };
  const clock = s => { const n = Math.max(0, Math.floor(Number(s) || 0)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
  const num = v => Number(v || 0).toLocaleString('ru-RU');
  const SVG = {
    cases: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>', players: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 2.8-6.3 6.5-6.3s6.5 2.3 6.5 6.3M16 4.8a3.4 3.4 0 010 6.4M18.2 14.4c2 .8 3.3 2.7 3.3 5.6"/>',
    log: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.3l3.5 2"/>', asks: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M4 7.5l8 6 8-6"/>', more: '<path d="M4 7h16M4 12h16M4 17h16"/>', back: '<path d="M15 5l-7 7 7 7"/>', go: '<path d="M9 5l7 7-7 7"/>', sync: '<path d="M20 11a8 8 0 00-14.3-4L4 9M4 4v5h5M4 13a8 8 0 0014.3 4L20 15M20 20v-5h-5"/>',
    yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', nope: '<path d="M7 12h10"/>', ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8L16 9.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>', book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/>',
    crown: '<path d="M4 8l4 4 4-6 4 6 4-4-1.500 9h-13zM5.500 20h13"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l3.6 4.5-3.6 4.5L8.4 12z"/>',
    pad: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5v.1M18 14v.1"/>', shield: '<path d="M12 3l8 3v6c0 4.6-3.3 7.8-8 9-4.7-1.2-8-4.4-8-9V6z"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.2 2.200M16.2 16.200l2.2 2.200M18.4 5.600l-2.2 2.200M7.8 16.200l-2.2 2.2"/>',
    out: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', down: '<path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 20h14"/>',    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>', hand: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M4 7.5l8 6 8-6"/>', mute: '<path d="M4 5h16v11H9l-5 4z"/><path d="M9.5 8l5 5M14.5 8l-5 5"/>', ban: '<circle cx="12" cy="12" r="9"/><path d="M5.8 5.800l12.4 12.4"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    said: '<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v3M12 13.300v.1"/>', doubt: '<path d="M4 5h16v11H9l-5 4z"/><path d="M10.200 8.900a1.900 1.900 0 112.700 1.800c-.6.3-.9.600-.9 1.200M12 13.800v.1"/>', scales: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.500 6a2.700 2.700 0 005 0zM19 7l-2.500 6a2.700 2.700 0 005 0z"/>', study: '<path d="M12 5L2.500 9.500 12 14l9.500-4.500z"/><path d="M6.500 11.700V16c1.600 1.500 3.400 2.200 5.500 2.200s3.900-.7 5.500-2.200v-4.300M21.500 9.500V15"/>', key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l8.500 8.500M16 16l2.500-2.500M13.500 13.500l2-2"/>', badge: '<path d="M12 3l7.500 2.700v5.600c0 4.700-3.100 8-7.500 9.700-4.400-1.700-7.500-5-7.500-9.700V5.700z"/><circle cx="12" cy="10" r="2.300"/><path d="M8.300 16c.6-1.800 2-2.700 3.700-2.700s3.100.9 3.700 2.700"/>', bug: '<rect x="7.500" y="8" width="9" height="12" rx="4.500"/><path d="M9.500 8a2.500 2.500 0 015 0M12 12v8M7.500 12L4 10M7.500 16L4 18M16.500 12l3.500-2M16.500 16l3.500 2"/>', gift: '<path d="M5 11h14v9H5zM4 7.500h16V11H4zM12 7.500V20M12 7.500C9 7.500 7.500 6 8.500 4.500S12 5 12 7.500c0-2.500 2.500-4.500 3.500-3s-.5 3-3.500 3z"/>', crown: '<path d="M4 18h16M4.500 15L3 7l5 3.500L12 5l4 5.500L21 7l-1.500 8z"/>', up: '<path d="M6 15l6-6 6 6"/>', dn: '<path d="M6 9l6 6 6-6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    send: '<path d="M4 12h13M12 6l6 6-6 6"/>', bell: '<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21.5h4"/>', chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6v.1M4.5 12v.1M4.5 18v.1"/>' };
  const I = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${SVG[n]}</svg>`;
  // a medallion with the raven's broken ring, as in HUGIN ID: here the ring only decorates. The colour: how urgent a case is, elsewhere what the line is about (css: .tile.k-…)
  const RG = '<svg class="rg" viewBox="0 0 52 52" aria-hidden="true"><path d="M34.74 6.36A21.5 21.5 0 0 1 34.74 45.64M17.26 45.64A21.5 21.5 0 0 1 17.26 6.36"/></svg>', tile = (ic, k = '') => `<span class="tile ${k}">${RG}${I(ic)}</span>`;
  const WHERE = BASE.live ? '<span class="test prod">Живые игроки</span>' : '<span class="test">Тест</span>';   // in the head of every screen: a decision here must never be taken for one in the other base
  const pill = (t, c = '') => `<span class="pill ${c}">${t}</span>`;
  const after = t => `<p class="after">${I('info')}<span>${t}</span></p>`;
  const dl = rows => { const r = rows.filter(x => x && x[1] !== '' && x[1] !== null && x[1] !== undefined); return r.length ? `<dl>${r.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''; };
  const wait = '<div class="list" aria-label="Загружаем"><div class="card ghost"></div><div class="card ghost"></div></div>';
  const empty = (t, s) => `<div class="empty">${I('ok')}<b>${t}</b><span>${s}</span></div>`;
  const tech = o => !admin ? '' : `<details><summary>Технические данные</summary><div><pre>${esc(typeof o === 'string' ? o : JSON.stringify(o, null, 2))}</pre></div></details>`;

  function errText(e) {
    const m = String(e?.message || e || 'Ошибка'), has = s => m.includes(s);
    if (has('invalid_moderation_settings')) return 'Проверь числа: шаг мута от 1 до 60, пороги должны идти по возрастанию.';
    if (has('self_sanction')) return 'Наказать самого себя нельзя.';
    if (has('admin_protected')) return 'Администратора наказать нельзя.';
    if (has('staff_protected')) return 'Модератора может наказать только администратор.';
    if (has('self_revoke')) return 'Снять наказание с себя нельзя. Это решает администратор.';
    if (has('push_sender')) return 'Уведомления на сервере ещё не включены.';
    if (has('push_denied')) return 'Телефон не разрешил уведомления. Разреши их в настройках браузера.';
    if (has('no_account')) return 'Аккаунта с такой почтой нет, разрешать нечего.';
    if (has('no_worker')) return 'Панель ещё не готова к уведомлениям. Закрой её и открой снова.';
    if (has('moderator_mute_limit')) return 'Модератор может выдать мут не дольше 1 дня. Дольше — решает администратор.';
    if (has('admin_mute_protected')) return 'Этот мут выдал администратор. Снять его может только администратор.';
    if (has('admin_case')) return 'Это дело передано администратору.';
    if (has('self_note')) return 'Заметку о себе написать нельзя.';
    if (has('player_not_found')) return 'Игрок удалил аккаунт.';
    if (has('staff_only')) return 'У этого аккаунта нет доступа к модерации. Попроси администратора назначить тебя.';
    if (has('admin_ban_only') || has('admin_only')) return 'Это может сделать только администратор.';
    if (has('ban_locked')) return 'Бан закрыт: для этого случая он слишком строгий.';
    if (has('ban_text_required')) return 'Напиши, почему бан: хотя бы 3 знака.';
    if (has('too_strict')) return 'По памятке это слишком строго. Передай дело администратору.';
    if (has('too_soft')) return 'По памятке это слишком мягко: можно только на одну ступень мягче.';
    if (has('owner_decides')) return 'Тяжёлое нарушение решает администратор.';
    if (has('reason_required') || has('unban_reason_required')) return 'Напиши причину: от 3 до 500 знаков.';
    if (has('admin_role_protected')) return 'Роль администратора здесь изменить нельзя.';
    if (/invalid login credentials/i.test(m)) return 'Неверная почта или пароль.';
    if (/jwt|refresh token/i.test(m)) return 'Вход устарел. Выйди и войди снова.';
    if (/failed to fetch|networkerror|load failed/i.test(m)) return 'Нет связи с сервером. Проверь интернет и попробуй ещё раз.';
    return 'Не получилось: ' + m;
  }
  function toast(t, bad) { const el = $('toast'); el.textContent = t; el.className = 'toast' + (bad ? ' err' : ''); el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, bad ? 6000 : 3500); }

  // ---------- state ----------
  let me = null, admin = false, myNick = '', bootedFor = null, tab = 'cases', view = 'new', timer = 0, busy = 0;
  let cases = null, casesErr = '', done = null, known = null, players = null, found = null, query = '', pview = 'now', log = null, marks = {}, hand = true, logView = 'all', logQ = '', logKind = '', logOpen = {}, logAll = false, ctype = 'all', recent = [], recentAt = 0;

  // ---------- cases: complaints, appeals and anti-cheat signals in one list ----------
  const COL = { low: '#7f8bab', medium: '#e3b341', high: '#ff9f43', critical: '#ff6b84' };
  function fromQueue(x) {
    const ev = x.evidence || {}, type = ev.case_type || '';
    const chat = x.category === 'chat_report' || type === 'public_chat_report', match = type === 'match_player_report', doubt = type === 'ambiguous_message_review', dm = x.category === 'dm_report';
    const R = Array.isArray(ev.report_reasons) ? ev.report_reasons : [], lv = x.severity_level || 'low';
    const why = T.reasons[ev.reason_category] || ev.reason_label || '';
    return { key: 'q' + x.id, src: 'q', id: x.id, raw: x, ev, uid: x.reported_user_id, nick: x.reported_nickname || 'Профиль не найден', at: x.created_at, status: x.status, who: x.assigned_to, whoNick: x.assigned_nickname, weight: Number(x.severity_score || 0), level: lv, color: COL[lv],
      chat, match, doubt, dm, reports: R, kind: chat ? 'Жалоба на сообщение' : dm ? 'Жалоба на личное сообщение' : match ? 'Жалоба после матча' : doubt ? 'Сообщение на проверку' : 'Жалоба',
      said: ev.text_deleted ? 'Текст удалён по сроку хранения' : chat ? ev.message_body || 'Текст сообщения не сохранён' : match ? why + (ev.reason_details ? ': ' + ev.reason_details : '') : ev.body_snapshot || ev.body || ev.message_body || '', count: chat ? Number(ev.report_count || R.length || 1) : 0, hasReporter: !!x.reporter_user_id || R.length > 0,
      result: x.status === 'resolved' ? ['Нарушение подтверждено', 'bad'] : x.status === 'dismissed' ? ['Нарушения нет', ''] : null };
  }
  function fromAppeal(x) {
    const ban = x.sanction_kind !== 'mute';
    return { key: 'a' + x.id, src: 'a', id: x.id, raw: x, uid: x.user_id, nick: x.nickname || 'Игрок', at: x.created_at, status: x.status, who: x.assigned_to, whoNick: x.assigned_nickname, weight: ban ? 65 : 45, color: '#22e6ff', ban,
      kind: 'Апелляция: снять ' + (x.sanction_kind === 'mute' ? 'мут' : 'бан'), said: x.body, result: x.status === 'accepted' ? ['Наказание снято', 'good'] : x.status === 'rejected' ? ['Оставлено в силе', ''] : null };
  }
  function fromEvent(x) {
    const sure = x.server_verified === true && x.evidence_source === 'server_verified', ev = x.evidence && typeof x.evidence === 'object' ? x.evidence : {};
    return { key: 'e' + x.id, src: 'e', id: x.id, raw: x, ev, sure, uid: x.user_id, nick: x.nickname || 'Игрок', at: x.created_at, status: x.review_status, weight: sure ? 70 : 15, color: '#c58bff',
      kind: 'Античит: ' + (T.events[x.event_type] || T.events.other).toLowerCase(), said: ev.summary || ev.description || '', result: x.review_status === 'confirmed' ? ['Подтвердилось', 'bad'] : x.review_status === 'cleared' ? ['Не подтвердилось', ''] : null };
  }
  // a record held by the server (sql 11, 18, 19 of the game): the same functions as in the game, they answer only the «Создатель»
  let recOff = false; const recSeen = new Map();   // recSeen: what looked suspicious in a report, by the record
  const recKey = x => `${x.mode}|${x.score}|${x.nickname}`;
  function fromRecord(x, gone) {
    return { key: (gone ? 'g' : 'r') + recKey(x), src: 'r', gone, id: recKey(x), raw: x, uid: null, nick: x.nickname || 'Игрок', at: x.at, status: gone ? 'gone' : 'new', get weight() { return 30 + Math.min(25, 6 * (recSeen.get(recKey(x))?.bad || 0)); }, color: '#ffa27a',
      kind: 'Рекорд, ' + (T.modes[x.mode] || x.mode), result: gone ? ['Отклонён', 'bad'] : null,
      said: gone ? `${best(x.mode, x.score)}. ${recWhy(x.msg)}` : x.prev_score ? `Было ${best(x.mode, x.prev_score)}, стало ${best(x.mode, x.score)}` : `Первый рекорд: ${best(x.mode, x.score)}` };
  }
  const missing = e => /PGRST202|could not find the function/i.test(String(e?.code) + ' ' + String(e?.message));   // its SQL has not been run on the server yet
  const markOf = c => marks[c.key], onlyAdmin = c => !admin && !!markOf(c)?.for_admin;
  const isNew = c => (c.status === 'pending' || c.status === 'new') && !onlyAdmin(c);
  const isMine = c => (c.status === 'in_review' && c.who === me.id) || c.status === 'reviewing';
  const pick = v => (cases || []).filter(v === 'new' ? isNew : v === 'mine' ? isMine : c => (c.status === 'in_review' && c.who !== me.id) || (c.status === 'pending' && onlyAdmin(c)));
  const order = L => L.sort((a, b) => !!markOf(b)?.for_admin - !!markOf(a)?.for_admin || b.weight - a.weight || new Date(a.at) - new Date(b.at));

  // sanctions of everyone, for the «Повторно» mark; they change rarely, so not with every check
  async function loadRecent() { if (Date.now() - recentAt < 60000) return; recentAt = Date.now(); try { recent = await rpc('kapli_mod_admin_sanctions', { p_user_id: null }) || []; } catch (_) {} }
  async function loadCases(quiet) {
    if (!me || Date.now() - busy < 20000) return; const my = busy = Date.now(); await loadRecent();   // a request that hangs does not block the next ones for good
    try {
      const calls = [rpc('kapli_mod_admin_queue', { p_status: 'pending' }), rpc('kapli_mod_admin_queue', { p_status: 'in_review' }), rpc('kapli_mod_staff_appeals', { p_status: 'pending' }), rpc('kapli_mod_staff_appeals', { p_status: 'in_review' })];
      if (admin) calls.push(rpc('kapli_mod_admin_events', { p_status: 'new' }), rpc('kapli_mod_admin_events', { p_status: 'reviewing' }), recList('kapli_review_list'));
      const got = hand ? rpc('kapli_mod_admin_handovers').catch(e => { if (missing(e)) hand = false; return null; }) : null;
      const [q1, q2, a1, a2, e1, e2, r1] = await Promise.all(calls), h = await got;
      if (h) marks = Object.fromEntries(h.map(x => [(x.kind === 'queue' ? 'q' : 'a') + x.id, x]));
      cases = order([...[...(q1 || []), ...(q2 || [])].map(fromQueue), ...[...(a1 || []), ...(a2 || [])].map(fromAppeal), ...[...(e1 || []), ...(e2 || [])].map(fromEvent), ...(r1 || []).map(x => fromRecord(x))]); casesErr = ''; gotAt = Date.now();
      const ids = new Set(pick('new').map(c => c.key)), add = known ? [...ids].filter(k => !known.has(k)).length : 0;
      if (quiet && add) signal();
      if (quiet && add) toast(`${add === 1 ? 'Новое дело' : 'Новые дела: ' + add}. Открой «Дела»`);
      known = ids;
    } catch (e) { casesErr = errText(e); }
    if (busy === my) busy = 0; if (!me) return;
    drawNav(); if (tab === 'cases') draw(); recScan();
  }
  async function loadDone() {
    done = null; draw();
    try {
      const calls = [rpc('kapli_mod_admin_queue', { p_status: 'resolved' }), rpc('kapli_mod_admin_queue', { p_status: 'dismissed' }), rpc('kapli_mod_staff_appeals', { p_status: 'accepted' }), rpc('kapli_mod_staff_appeals', { p_status: 'rejected' })];
      if (admin) calls.push(rpc('kapli_mod_admin_events', { p_status: 'confirmed' }), rpc('kapli_mod_admin_events', { p_status: 'cleared' }), recList('kapli_rejected_list'));
      const [q1, q2, a1, a2, e1, e2, r1] = await Promise.all(calls);
      done = [...[...(q1 || []), ...(q2 || [])].map(fromQueue), ...[...(a1 || []), ...(a2 || [])].map(fromAppeal), ...[...(e1 || []), ...(e2 || [])].map(fromEvent), ...(r1 || []).map(x => fromRecord(x, true))].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 100);
    } catch (e) { done = []; toast(errText(e), true); }
    if (tab === 'cases') draw();
  }
  const icon = c => c.src === 'r' ? 'crown' : c.src === 'a' ? 'scales' : c.src === 'e' ? 'shield' : c.match ? 'pad' : c.doubt ? 'doubt' : c.dm ? 'asks' : 'said', heat = c => 'k-' + (c.src === 'r' ? recSeen.get(c.id)?.bad ? 'high' : 'look' : c.src === 'a' ? 'talk' : c.src === 'e' ? 'look' : c.level || 'low');
  const ava = (nick, cls = '') => { const n = String(nick || '?'); let h = 0; for (const ch of n) h = (h * 31 + ch.codePointAt(0)) % 360; return `<span class="ava ${cls}" style="--h:${h}" aria-hidden="true">${esc([...n][0].toUpperCase())}</span>`; };
  const caseCard = (c, first) => { // first: the most urgent one on top, with the main button
    const rep = c.src !== 'a' && c.src !== 'r' && !c.result ? repeats(recent.filter(s => s.user_id === c.uid)).length : 0;
    const mark = c.result ? null : markOf(c);
    const tags = [mark?.for_admin ? pill(admin ? 'Передано тебе' : 'Ждёт администратора', 'warn') : '', c.result ? pill(c.result[0], c.result[1]) : c.level ? pill(T.severity[c.level], c.level === 'critical' ? 'bad' : c.level === 'high' ? 'warn' : '') : '', c.src === 'e' && !c.result ? pill(c.sure ? 'Данные сервера' : 'Только сигнал', c.sure ? 'warn' : '') : '', c.src === 'r' ? recTags(c) : '', rep ? pill('Уже наказывали', 'rep') : '', c.whoNick && c.who !== me.id && !c.result ? pill('Ведёт ' + esc(c.whoNick)) : ''].join('');
    return `<article class="card case${first ? ' first' : ''}">${first ? '<span class="first1">Начни с этого</span>' : ''}<button class="open" data-do="case" data-v="${esc(c.key)}"><span class="row">${tile(icon(c), heat(c))}<span class="g two-l"><span class="nick">${esc(c.nick)}</span><span class="kind">${esc(c.kind)}</span></span><small class="when">${ago(c.at)}${c.count > 1 ? `<b>${cnt(c.count, 'жалоба', 'жалобы', 'жалоб')}</b>` : ''}</small></span>
    ${c.said ? `<span class="said">${esc(c.said)}</span>` : ''}</button>
    <div class="foot">${tags ? `<span class="tags" data-do="case" data-v="${esc(c.key)}">${tags}</span>` : ''}${job?.c?.key === c.key ? '<p class="small">Наказание отправляется…</p>' : c.src === 'r' ? `<button class="b ${first ? 'main' : 'act'}" data-do="case" data-v="${esc(c.key)}">${c.gone ? 'Открыть' : 'Проверить'}</button>` : isNew(c) ? `<button class="b ${first ? 'main' : 'act'}" data-do="take" data-v="${esc(c.key)}">Взять в работу</button>` : isMine(c) ? `<button class="b ${first ? 'main' : 'act'}" data-do="case" data-v="${esc(c.key)}">Решить</button>` : ''}</div></article>`;
  };
  const TYPES = [['all', 'Все'], ['q', 'Жалобы'], ['a', 'Апелляции'], ['e', 'Античит'], ['r', 'Рекорды']];
  function casesHtml() {
    const seg = [['new', 'Новые'], ['mine', 'Мои'], ['done', 'Решённые']].map(([k, t]) => { const n = k === 'done' ? 0 : pick(k).length; return `<button data-do="view" data-v="${k}" aria-pressed="${view === k}">${t}${n ? `<b>${n}</b>` : ''}</button>`; }).join('');
    const all = view === 'done' ? done || [] : [...pick(view), ...(view === 'mine' ? pick('others') : [])], ok = c => ctype === 'all' || c.src === ctype;
    const kinds = TYPES.filter(([k]) => k === 'all' || k === ctype || all.some(c => c.src === k));
    const filter = kinds.length > 2 || ctype !== 'all' ? `<div class="chips filter" role="group" aria-label="Что показывать">${kinds.map(([k, t]) => `<button data-do="ctype" data-v="${k}" aria-pressed="${ctype === k}">${t} <span>${k === 'all' ? all.length : all.filter(c => c.src === k).length}</span></button>`).join('')}</div>` : '';
    const none = (t, d) => ctype === 'all' ? empty(t, d) : empty('Таких дел здесь нет', 'Нажми «Все», чтобы убрать фильтр.');
    let body;
    if (view === 'done') { const L = all.filter(ok); body = done === null ? wait : L.length ? `<div class="list">${L.map(c => caseCard(c)).join('')}</div>` : none('Решённых дел пока нет', 'Здесь появятся закрытые жалобы и апелляции.'); }
    else if (!cases) body = casesErr ? '' : wait;
    else {
      const L = pick(view).filter(ok), others = view === 'mine' ? pick('others').filter(ok) : [];
      body = L.length ? `<div class="list">${L.map((c, i) => caseCard(c, !i)).join('')}</div>` : others.length ? '<p class="small">У тебя нет дел в работе.</p>' : view === 'new' ? none('Новых дел нет', 'Когда придёт жалоба, она появится здесь сама.') : none('У тебя нет дел в работе', 'Возьми дело в «Новых».');
      if (others.length) body += `<h3 class="day">У коллег</h3><div class="list">${others.map(c => caseCard(c)).join('')}</div>`;
    }
    if (ctype === 'r' && all.some(ok)) body += after(view === 'done' ? 'Отклонённый рекорд никто не видит. 7 дней его можно вернуть, потом он удалится.' : 'Видно только тебе. До решения рекорд видит лишь сам игрок.');
    return `<div class="seg">${seg}</div>${filter}${casesErr && !off ? `<p class="card err">${esc(casesErr)}</p>` : ''}${body}`;
  }

  // ---------- records on review (only for the administrator with the «Создатель» badge): the same rules as in the game, js/game/14-net.js ----------
  const recList = async name => { if (recOff) return null; try { return await rpc(name); } catch (e) { if (netErr(e)) throw e; recOff = true; return null; } };   // no badge or no SQL there: the panel works without records
  const RTIME = { survival: 1, crown: 1 }, RLESS = { giant: 1, race: 1 };
  const best = (m, v) => RTIME[m] ? clock(v) : m === 'team' ? cnt(+v || 0, 'победа', 'победы', 'побед') : m === 'raid' ? num(v) + ' урона' : num(v);
  const recWhy = msg => { const x = /Причина:\s*(.+?)\.\s*Если не согласен/.exec(msg || ''); return x ? 'Причина: ' + x[1] : msg || 'Причина не записана'; };
  function recUp(x) { // how much better than before, in words
    if (!x.prev_score || !x.score) return ''; const k = RLESS[x.mode] ? x.prev_score / x.score : x.score / x.prev_score; if (!(k > 1.04)) return '';
    const n = Math.round(k * 10) / 10; return `${RLESS[x.mode] ? 'Лучше' : 'Выше'} в ${n.toLocaleString('ru-RU')} ${Number.isInteger(n) ? plural(n, 'раз', 'раза', 'раз') : 'раза'}`;
  }
  function recTags(c) {
    if (c.gone) { const left = Math.max(0, 7 - Math.floor((Date.now() - new Date(c.at)) / 864e5)); return pill(left ? 'Вернуть можно ещё ' + cnt(left, 'день', 'дня', 'дней') : 'Последний день', left ? '' : 'warn'); }
    const v = recSeen.get(c.id), up = recUp(c.raw); return (up ? pill(up, 'warn') : c.raw.prev_score ? '' : pill('Первый рекорд')) + (!v ? '' : v.none ? pill('Нет отчёта', 'warn') : v.n ? pill(cnt(v.n, 'замечание', 'замечания', 'замечаний'), v.bad ? 'bad' : 'warn') : pill('Замечаний нет', 'good'));
  }
  // the report is written by the player's device: before it is shown every field becomes a finite number or a short plain string
  function recClean(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = v => (Array.isArray(v) ? v : []);
    const n = v => (typeof v === 'number' && isFinite(v) ? v : 0), str = (v, l = 60) => (typeof v === 'string' ? v.slice(0, l) : '');
    const nums = o => Object.fromEntries(Object.entries(obj(o)).slice(0, 80).map(([k, v]) => [k.slice(0, 40), n(v)])), dev = obj(d.dev);
    return { v: str(d.v, 24), s: n(d.s), r: !!d.r, t: n(d.t), wall: n(d.wall), peak: n(d.peak), coins: n(d.coins), lives: typeof d.lives === 'number' ? n(d.lives) : null,
      g: arr(d.g).slice(0, 400).map(v => Math.max(0, n(v))), gs: Math.max(1, n(d.gs)), ev: arr(d.ev).filter(Array.isArray).slice(0, 200).map(e => [n(e[0]), str(e[1], 8), n(e[2]), str(e[3])]),
      st: nums(d.st), ab: nums(d.ab), up: nums(d.up), fps: n(d.fps), slow: n(d.slow), dev: { ua: str(dev.ua, 160), w: n(dev.w), h: n(dev.h), dpr: n(dev.dpr), q: str(dev.q, 16) } };
  }
  // the version of the game now: read once from the game beside the panel
  let gameVer = ''; const plainVer = v => String(v || '').split(' ')[0];
  const verReady = fetch(`../kapli-3d${BASE.live ? '' : '-test'}/js/app.js`).then(r => r.ok ? r.text() : '').then(t => { gameVer = plainVer((/APP_LABEL = '([^']+)'/.exec(t) || [])[1]); }, () => {});
  // [what, in figures, pill, its colour]; bad and warn count as remarks, good only calms down
  function recFlags(x, d) {
    if (!d) return [['Отчёта нет', 'Рекорд поставлен на версии игры без отчётов', 'Проверь', 'warn']];
    const m = x.mode, out = [], add = (...a) => out.push(a), byTime = RTIME[m] || RLESS[m];
    if (d.s !== +x.score) add('Отчёт от другого рекорда', `В отчёте ${best(m, d.s)}, в рейтинге ${best(m, x.score)}`, 'Проверь', 'bad');
    if (!byTime) {
      if (d.peak < d.s * .95) add('Рекорд выше массы в бою', `Самая большая масса ${num(Math.round(d.peak))}`, 'Проверь', 'bad');
      if (d.t >= 30 && d.peak / d.t > 500) add('Очень быстрый рост', `В среднем ${num(Math.round(d.peak / d.t))} в секунду`, 'Проверь', 'bad');
      const J = recJumps(d); if (J.length) add(J.length > 1 ? 'Скачки массы, ' + J.length : 'Скачок массы', `+${num(Math.round(J[0].dm))} за ${d.gs} с, без босса`, 'Проверь', 'bad');
    } else if (!RLESS[m] && d.t + 2 < d.s) add('Рекорд дольше боя', `Бой шёл ${clock(d.t)}`, 'Проверь', 'bad');
    if (d.wall > 0) { const fast = d.t > d.wall * 1.1 + 5; add('Скорость игры', `В бою ${clock(d.t)}, на часах ${clock(d.wall)}`, fast ? 'Ускорена' : 'Обычная', fast ? 'bad' : 'good'); }
    if (d.slow > 0 && d.t > 0 && d.slow / Math.max(1, d.fps * d.t) > .3) add('Игра тормозила', `Медленных кадров ${num(d.slow)}`, 'Учти', 'warn');
    if (d.v && gameVer) { const old = plainVer(d.v) !== gameVer; add('Версия', old ? `Бой на ${esc(plainVer(d.v))}, сейчас ${esc(gameVer)}` : esc(gameVer), old ? 'Другая' : 'Нынешняя', old ? 'warn' : 'good'); }
    return out;
  }
  // a jump of the mass with no boss eaten beside it
  function recJumps(d) {
    const boss = d.ev.filter(e => e[1] === 'b').map(e => e[0]), out = [];
    for (let i = 1; i < d.g.length && out.length < 3; i++) { const dm = d.g[i] - d.g[i - 1], t = i * d.gs; if (dm / d.gs > 4000 && dm > d.g[i - 1] * .35 && !boss.some(b => b >= t - d.gs - 2 && b <= t + 2)) out.push({ i, dm, t }); }
    return out;
  }
  const recSum = (x, d) => { const f = recFlags(x, d); return { none: !d, n: f.filter(a => a[3] !== 'good').length, bad: f.filter(a => a[3] === 'bad').length }; };
  const recGet = c => rpc(c.gone ? 'kapli_rejected_details' : 'kapli_record_details', { p_nick: c.raw.nickname, p_mode: c.raw.mode }).then(r => (r || [])[0] || null);
  // the remarks on the cards: one report after another, each only once
  let scanning = false;
  async function recScan() {
    if (scanning || !cases) return; scanning = true;
    try {
      const L = cases.filter(c => c.src === 'r' && !recSeen.has(c.id)).slice(0, 20); if (!L.length) return; await verReady;
      for (const c of L) { const r = await recGet(c); if (!me) return; if (r) recSeen.set(c.id, recSum(c.raw, recClean(r.details))); }
      if (cases) order(cases); if (tab === 'cases') draw();
    } catch (_) {} finally { scanning = false; }
  }
  function recChart(d, m) {
    const g = d.g; if (g.length < 2) return '<small>Мало данных для графика.</small>';
    const W = 360, H = 88, T1 = (g.length - 1) * d.gs, max = Math.max(1, ...g), X = i => (4 + i * (W - 8) / (g.length - 1)).toFixed(1), Y = v => (H - 6 - v / max * (H - 24)).toFixed(1);
    const line = g.map((v, i) => `${X(i)},${Y(v)}`).join(' '), J = RTIME[m] || RLESS[m] ? [] : recJumps(d), boss = d.ev.filter(e => e[1] === 'b');
    const at = t => Math.max(0, Math.min(g.length - 1, Math.round(t / d.gs))), jx = J[0] && +X(J[0].i), left = jx > W * .7;
    return `<svg class="rc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Масса по ходу боя, больше всего ${num(Math.round(max))}"><polygon class="ar" points="4,${H - 6} ${line} ${W - 4},${H - 6}"/><line class="ax" x1="4" y1="${H - 6}" x2="${W - 4}" y2="${H - 6}"/><polyline class="ln" points="${line}"/>${J.map(j => `<polyline class="jump" points="${X(j.i - 1)},${Y(g[j.i - 1])} ${X(j.i)},${Y(g[j.i])}"/>`).join('')}${boss.map(e => `<circle class="bs" cx="${X(at(e[0]))}" cy="${Y(g[at(e[0])])}" r="4"/>`).join('')}<text x="4" y="11">${num(Math.round(max))}</text>${J[0] ? `<text x="${left ? jx - 14 : jx + 8}" y="${Math.min(H - 10, +Y(g[J[0].i]) + 16)}"${left ? ' text-anchor="end"' : ''}>скачок на ${clock(J[0].t)}</text>` : `<text x="${W - 4}" y="${H - 10}" text-anchor="end">${clock(T1)}</text>`}</svg>` +
      (boss.length || J.length ? `<div class="lg">${boss.length ? '<span><i class="bs"></i>съел босса</span>' : ''}${J.length ? '<span><i class="jump"></i>скачок</span>' : ''}</div>` : '');
  }
  const recHead = c => pill(esc(c.nick)) + pill(esc(T.modes[c.raw.mode] || c.raw.mode) + ', ' + best(c.raw.mode, c.raw.score));
  function recSheet(c) {
    let r, d = null, err = ''; const x = c.raw, m = x.mode;
    const load = () => { err = ''; r = undefined; return Promise.all([recGet(c), verReady]).then(([v]) => { r = v; d = v && recClean(v.details); if (v) recSeen.set(c.id, recSum(x, d)); }, e => { err = errText(e); }).then(() => s.draw()); };
    const s = sheet(() => {
      const up = recUp(x), gone = r === null && !err, F = r ? recFlags(x, d) : [];
      const body = `<div class="tags">${c.gone ? pill('Отклонён', 'bad') : pill('Ждёт решения', 'warn')}${pill(esc(c.nick))}<span class="pill only">Видно только тебе</span></div>
        <div class="card"><div class="row"><span class="g"><b class="big">${best(m, x.score)}</b><small>${esc(T.modes[m] || m)}, ${x.prev_score ? 'было ' + best(m, x.prev_score) : 'первый рекорд'}</small></span>${up ? pill(up, 'warn') : ''}</div></div>` +
        (c.gone && x.msg ? `<p class="quote">${esc(recWhy(x.msg))}</p>` : '') +
        (err ? `<p class="card err">${esc(err)}</p><button class="b wide" data-do="again">Загрузить ещё раз</button>` : r === undefined ? '<div class="card ghost"></div><div class="card ghost"></div>' : gone ? after(c.gone ? 'Записи уже нет: отклонённые рекорды хранятся 7 дней.' : 'Этот рекорд уже разобран.') :
          `<h3 class="day">${F.some(f => f[3] !== 'good') ? 'Что смущает' : 'Замечаний нет'}</h3><div class="card checks">${F.map(f => `<div class="row chk ${f[3]}"><span class="g"><b>${f[0]}</b><small>${f[1]}</small></span>${pill(f[2], f[3])}</div>`).join('')}</div>` +
          (d ? `<h3 class="day">Ход боя</h3><div class="card">${recChart(d, m)}</div><div class="xn"><div><b>${clock(d.t)}</b><small>бой</small></div><div><b>${num(d.st.kills)}</b><small>съел капель</small></div><div><b>${num(d.st.bosses)}</b><small>${plural(d.st.bosses || 0, 'босс', 'босса', 'боссов')}</small></div></div>
          <button class="li" data-do="more"><span class="g"><b>Подробнее</b><small>События, способности, улучшения, устройство</small></span><span class="go">${I('go')}</span></button>` : ''));
      const F1 = F.some(f => f[3] === 'bad');
      return { title: 'Рекорд', body, foot: !r ? '' : c.gone ? '<button class="b main wide" data-do="back7">Вернуть в рейтинг</button>' : `<div class="two"><button class="b" data-do="no">Отклонить</button><button class="b main" data-do="yes">Показать всем</button></div>`,
        on: { again: load, more: () => recMore(c, d), no: () => recNo(c), back7: () => recBack(c),
          yes: () => { const go = async () => recDone(await rpc('kapli_review_record', { p_nick: x.nickname, p_mode: m, p_ok: true }), 'shown', 'Рекорд теперь виден всем');
            return F1 ? ask({ title: 'Показать всем?', ok: 'Показать всем', text: `В отчёте есть замечания. Рекорд ${esc(c.nick)} появится в рейтинге, и отклонить его отсюда уже не получится.`, go }) : go(); } } };
    });
    s.el.classList.add('rec'); load();
  }
  async function recDone(res, want, say) { closeAll(); done = null; await refreshAll(); if (view === 'done' && tab === 'cases') loadDone(); toast([].concat(want).includes(res) ? say : res === 'no such player' ? 'Такого игрока уже нет' : 'Этот рекорд уже разобран', ![].concat(want).includes(res)); }
  function recMore(c, d) {
    const names = (o, dict, f) => Object.entries(o).filter(([k, v]) => v || dict === T.abils).map(([k, v]) => esc(dict[k] || k) + f(v)).join(', ');
    const EV = { b: e => `съел босса «${esc(e[3] || '?')}», масса ${num(Math.round(e[2]))}`, d: e => `потерял каплю при массе ${num(Math.round(e[2]))}`, a: e => `взял «${esc(T.abils[e[3]] || e[3])}»` };
    const s = sheet(() => ({ title: 'Подробнее', body: `<div class="tags">${recHead(c)}</div>` +
      dl([[c.gone ? 'Отклонён' : 'Поставлен', date(c.at)], ['Масса в бою', num(Math.round(d.peak))], ['Монет за бой', num(d.coins)], ['Прислужников', num(d.st.minions)], ['Делений', num(d.st.splits)], ['Осталось жизней', d.lives === null ? '' : num(d.lives)], ['Бой', d.r ? 'В лиге' : 'Обычный'],
        ['Способности', names(d.ab, T.abils, v => v ? ` ${v} ур.` : '')], ['Улучшения', names(d.up, T.upgs, v => ' ' + v)], ['Кадров в секунду', d.fps ? num(d.fps) : ''], ['Медленных кадров', num(d.slow)], ['Графика', esc(d.dev.q)], ['Экран', d.dev.w ? `${d.dev.w} на ${d.dev.h}` : ''], ['Версия', esc(d.v)], ['Браузер', esc(d.dev.ua)]]) +
      (d.ev.length ? `<h3 class="day">События</h3><div class="card evs">${d.ev.map(e => `<p><b>${clock(e[0])}</b> ${EV[e[1]] ? EV[e[1]](e) : esc(e[1])}</p>`).join('')}</div>` : after('Событий в отчёте нет.')) }));
  }
  function recNo(c) {
    const x = c.raw, st = { k: 0, text: '' }, why = () => (st.k === 'own' ? st.text : T.recordWhy[st.k][1]).trim().replace(/[.!\s]+$/, '');
    const msg = () => `Твой рекорд ${best(x.mode, x.score)} в режиме «${T.modes[x.mode] || x.mode}» отклонён. Причина: ${why() || '…'}. Если не согласен, ответь на это сообщение.`;
    const s = sheet(() => ({ title: 'Отклонить рекорд', body: `<div class="tags">${recHead(c)}</div><h3 class="day">Причина</h3><div class="chips tpl" role="group" aria-label="Причина">${T.recordWhy.map(([t], i) => `<button data-do="k" data-v="${i}" aria-pressed="${st.k === i}">${t}</button>`).join('')}<button data-do="k" data-v="own" aria-pressed="${st.k === 'own'}">Своими словами</button></div>` +
      (st.k === 'own' ? `<label class="f">Причина<textarea name="text" maxlength="150">${esc(st.text)}</textarea></label>` : '') +
      `<h3 class="day">Что увидит игрок</h3><div class="letters"><div class="msg ours"><small>Личное сообщение от тебя</small><span id="recMsg">${esc(msg())}</span></div></div>${after('Рекорд исчезнет из рейтинга. 7 дней его можно вернуть: «Дела», «Решённые», «Рекорды».')}`,
      foot: '<button class="b main wide" data-do="send">Отклонить и написать</button>',
      on: { k: v => { st.k = v === 'own' ? v : +v; s.draw(); if (v === 'own') s.el.querySelector('textarea').focus(); }, send: async () => { if (why().length < 3) { toast('Напиши причину, хотя бы 3 знака', true); s.el.querySelector('textarea')?.focus(); return; } await recDone(await rpc('kapli_review_reject', { p_nick: x.nickname, p_mode: x.mode, p_body: msg() }), 'deleted', 'Рекорд отклонён, игроку отправлено сообщение'); } } }));
    s.el.classList.add('rec');
    s.input = (n, v) => { st[n] = v; s.el.querySelector('#recMsg').textContent = msg(); };
  }
  function recBack(c) {
    const x = c.raw; ask({ title: 'Вернуть рекорд?', ok: 'Вернуть и написать', field: 'Сообщение игроку', max: 300, need: true, value: `Твой рекорд ${best(x.mode, x.score)} в режиме «${T.modes[x.mode] || x.mode}» возвращён и снова виден в рейтинге.`, text: 'Рекорд снова увидят все. Если у игрока уже есть результат лучше, останется лучший.',
      go: async v => { const r = await rpc('kapli_rejected_restore', { p_nick: x.nickname, p_mode: x.mode, p_body: v }); await recDone(r, ['restored', 'kept'], r === 'kept' ? 'У игрока уже есть рекорд лучше, он остался' : 'Рекорд возвращён, игроку отправлено сообщение'); } });
  }

  // ---------- requests «forgot the password» (sql/051). Only for the administrator; the player reads them from the Keeper of accounts ----------
  let asks = null, asksDone = null, asksErr = '', aview = 'new', asksKnown = null, asksAt = 0;
  const AST = { new: ['Новая', 'warn'], work: ['В работе', ''], answered: ['Игрок ответил', 'warn'], ask: ['Ждём игрока', ''], approved: ['Разрешено', 'good'], denied: ['Отказ', 'bad'], done: ['Пароль изменён', 'good'], cancelled: ['Закрыта', ''] };
  const askLate = r => r.status === 'approved' && new Date(r.until) < new Date();
  // ordinary requests to the support (sql/052) stand in the same list: their id is 's12'
  const SST = { new: ['Новое', 'warn'], answered: ['Игрок ответил', 'warn'], checking: ['В работе', ''], replied: ['Ждём игрока', ''], closed: ['Закрыто', ''] };
  const isSup = r => String(r.id)[0] === 's', toSup = r => ({ ...r, id: 's' + r.id, sid: r.id });
  let atype = 'all', supOff = false;
  // «Новые»: nobody took it yet; in «В работе» those where the player wrote again come first
  const askWaits = r => r.status === 'new' || r.status === 'answered', askNew = r => !r.assigned_to && askWaits(r);
  const askOf = k => (asks || []).filter(r => k === 'waits' ? askWaits(r) : askNew(r) === (k === 'new')).sort((a, b) => k === 'work' ? (b.status === 'answered') - (a.status === 'answered') : 0);
  const askWho = r => !r.assigned_to ? '' : pill(r.assigned_to === me?.id || r.assigned_to === 'demo' ? 'Ведёте ты' : 'Ведёт ' + esc(r.assigned_nick || 'коллега'));
  // the live base keeps a sanction before the filter (sql/067) is on, but the game does not obey it yet: say so where one is given
  let idle = false;
  const idleSync = () => { if (BASE.live) rpc('kapli_mod_rules_on').then(() => { idle = false; }, e => { idle = missing(e); }); };
  const idleNote = () => idle ? `<p class="note rep">${I('info')}<span><b>Пока не действует в игре.</b> Наказание запишется, но заработает после выпуска 2.10.0, когда включим фильтр.</span></p>` : '';
  const byTime = l => l.sort((a, b) => new Date(b.closed_at || b.updated_at) - new Date(a.closed_at || a.updated_at));
  // each kind has its own SQL: one of them may be missing on the server
  async function askLists(closed) {
    const get = n => rpc(n, { p_closed: closed }).catch(e => { if (missing(e)) return null; throw e; });
    const [a, b] = await Promise.all([get('kapli_recover_admin_list'), get('kapli_support_admin_list')]);
    supOff = !b; if (!a && !b) return null; return byTime([...(a || []), ...(b || []).map(toSup)]);
  }
  async function loadAsks(quiet) {
    if (!me || !admin || (quiet && Date.now() - asksAt < 30000)) return; asksAt = Date.now();
    try {
      const l = await askLists(false); if (!me) return; asks = l || []; asksErr = l ? '' : 'off';
      const ids = new Set(askOf('waits').map(r => r.id + ':' + r.updated_at)), add = asksKnown ? [...ids].filter(k => !asksKnown.has(k)).length : 0; asksKnown = ids;
      if (quiet && add) { signal(); toast('Игрок написал. Открой «Обращения»'); }
    } catch (e) { asks = asks || []; asksErr = errText(e); }
    drawNav(); if (tab === 'asks') draw();
  }
  async function loadAsksDone() { asksDone = null; draw(); try { asksDone = await askLists(true) || []; } catch (e) { asksDone = []; toast(errText(e), true); } if (tab === 'asks') draw(); }
  // a hint, not a decision: the mail is needed always, the phone or the word proves the owner
  function verdict(r) {
    if (r.owner_says === 'not_mine') return ['Лучше отказать', 'bad', 'Хозяин ответил в игре: «Это не я»'];
    if (!r.mail_ok) return ['Лучше отказать', 'bad', 'Аккаунта с такой почтой нет'];
    if (r.owner_says === 'mine') return ['Можно', 'good', 'Хозяин ещё в аккаунте и ответил: «Это я»'];
    const yes = [r.device_ok && 'устройство', r.word_ok && 'секретное слово'].filter(Boolean);
    if (yes.length && r.nick_ok) return ['Можно', 'good', yes[1] ? 'Совпали почта, устройство и секретное слово' : `Совпали почта и ${yes[0]}`];
    return ['Спроси ещё', 'warn', yes.length ? 'Почта верная, но ник от другого аккаунта' : 'Совпала только почта, её могут знать другие'];
  }
  const KIND = r => ({ phone: 'Телефон. ', tablet: 'Планшет. ', pc: 'Компьютер. ' })[r.device] || '';   // sql/069; an older request does not know it
  const supNick = r => r.nick || (r.user_id ? 'Игрок без ника' : 'Гость');
  const askBtn = (r, t) => askNew(r) ? `<button class="b act" data-do="askTake" data-v="${r.id}">Взять в работу</button>` : askWaits(r) ? `<button class="b act" data-do="ask" data-v="${r.id}">${t}</button>` : '';
  // the player reads at once that the request is in work and the nickname of the one who took it, as with complaints and appeals
  async function askTake(id) {
    const r = findAsk(id); if (!r) return; const sup = isSup(r), was = aview;
    if (await (sup ? supAct : askAct)(r, 'take', '', 'Взято в работу. Игрок увидит твой ник')) { if (was === 'new' && !String(id).includes('demo')) aview = 'work'; draw(); const s = stack.find(x => x.ask === String(id)); if (s) s.draw(); else askSheet(id); }
  }
  const takeNote = who => after(`Нажми «Взять в работу», чтобы ответить. ${who} сообщит об этом игроку и покажет твой ник.`);
  const byStaff = m => m.who && m.by !== 'player' ? `<small class="who-l">${m.code === 'taken' ? 'Рассматривает' : 'Ответил'}: ${esc(m.who)}</small>` : '';
  function supCard(r) {
    const s = SST[r.status] || SST.new, last = [...(r.messages || [])].reverse().find(m => m.by === 'player'), t = T.support[r.topic] || T.support.other;
    return `<article class="card case"><button class="open" data-do="ask" data-v="${r.id}"><span class="row">${tile(t[1], r.topic === 'bug' ? 'k-high' : 'k-look')}<span class="g two-l"><span class="nick">${esc(supNick(r))}</span><span class="kind">${t[0]}</span></span><small class="when">${ago(r.closed_at || r.updated_at)}</small></span>${last ? `<span class="said">${esc(last.text)}</span>` : ''}</button>
    <div class="foot"><span class="tags" data-do="ask" data-v="${r.id}">${pill(...s)}${r.status === 'closed' ? '' : askWho(r)}${r.report ? pill('Есть отчёт') : ''}${r.user_id ? '' : pill('Без аккаунта')}</span>${askBtn(r, 'Ответить')}</div></article>`;
  }
  function askCard(r) {
    if (isSup(r)) return supCard(r);
    const s = askLate(r) ? ['Срок вышел', 'warn'] : AST[r.status] || AST.new, v = verdict(r), last = [...(r.messages || [])].reverse().find(m => m.by === 'player' && m.text), open = !r.closed_at;
    return `<article class="card case"><button class="open" data-do="ask" data-v="${r.id}"><span class="row">${tile('key', 'k-talk')}<span class="g two-l"><span class="nick">${esc(r.nick)}</span><span class="kind">Забыл пароль</span></span><small class="when">${ago(r.closed_at || r.updated_at)}</small></span>${last ? `<span class="said">${esc(last.text)}</span>` : ''}</button>
    <div class="foot"><span class="tags" data-do="ask" data-v="${r.id}">${pill(...s)}${open ? askWho(r) : ''}${open && r.status !== 'approved' ? pill(v[0], v[1]) : ''}${r.telegram ? pill('Есть Telegram') : ''}</span>${askBtn(r, 'Проверить')}</div></article>`;
  }
  function asksHtml() {
    const seg = `<div class="seg">${[['new', 'Новые'], ['work', 'В работе'], ['done', 'Закрытые']].map(([k, t]) => { const n = k === 'done' ? 0 : askOf(k).length; return `<button data-do="aview" data-v="${k}" aria-pressed="${aview === k}">${t}${n ? `<b>${n}</b>` : ''}</button>`; }).join('')}</div>`;
    if (asksErr === 'off') return seg + `<div class="empty wait">${I('info')}<b>Обращения ещё не включены</b><span>${BASE.live ? 'Включим сразу после выпуска 2.10.0.' : 'Сначала запусти в тестовой базе файлы 049, 050, 051 и 052.'}</span></div><button class="b wide" data-do="train">Попробовать на учебных</button>`;
    const all = aview === 'done' ? asksDone : asks && askOf(aview), typeOf = r => isSup(r) ? r.topic : 'pass', kinds = [['all', 'Все'], ['bug', 'Ошибка'], ['login', 'Вход'], ['reward', 'Награды'], ['other', 'Другое'], ['pass', 'Забыл пароль']].filter(([k]) => k === 'all' || k === atype || (all || []).some(r => typeOf(r) === k));
    const L = all && all.filter(r => atype === 'all' || typeOf(r) === atype), note = supOff ? `<p class="note rep">${I('info')}<span>Обычные обращения включатся после файла 052, пока здесь только «Забыл пароль».</span></p>` : '';
    const filter = kinds.length > 2 || atype !== 'all' ? `<div class="chips filter" role="group" aria-label="Что показывать">${kinds.map(([k, t]) => `<button data-do="atype" data-v="${k}" aria-pressed="${atype === k}">${t} <span>${(all || []).filter(r => k === 'all' || typeOf(r) === k).length}</span></button>`).join('')}</div>` : '';
    return seg + filter + note + (asksErr ? `<p class="card err">${esc(asksErr)}</p>` : '') + (!L ? wait : L.length ? `<div class="list">${L.map(askCard).join('')}</div>` : aview === 'new' ? empty('Новых обращений нет', 'Когда игрок напишет в поддержку или забудет пароль, это появится здесь само.') : aview === 'work' ? empty('В работе ничего нет', 'Здесь то, что взято тобой в работу.') : empty('Закрытых нет', 'Они хранятся 90 дней, потом удаляются.'));
  }
  const findAsk = id => id === 'demo' ? demo : id === 'sdemo' ? demoSup : [...(asks || []), ...(asksDone || [])].find(r => String(r.id) === String(id));
  async function askAct(r, act, text, say) {
    if (isDemo(r)) { demoAct(r, act, text); toast(say); return true; }
    const ok = await rpc('kapli_recover_admin_act', { p_id: r.id, p_act: act, p_text: text || '' });
    if (ok === false) { closeAll(); await loadAsks(); toast(act === 'take' ? 'Заявку уже взял коллега' : 'Заявка уже закрыта', true); return false; }
    asksDone = null; await loadAsks(); if (aview === 'done') loadAsksDone(); toast(say); return true;
  }
  // ---------- «общение с 14 лет» (sql/057): only the administrator changes the answer of a player, from his request ----------
  function ageBox(id, draw, demoReq) {
    let a = demoReq ? { signed: true, open: demoReq.talk ?? false } : null, err = '';
    const load = () => demoReq ? 0 : rpc('kapli_age_admin_state', { p_id: id }).then(r => { a = r; }, e => { err = /PGRST202|could not find the function/i.test(String(e?.code) + ' ' + String(e?.message)) ? 'off' : errText(e); }).then(draw);
    const html = () => {
      if (err === 'off' || (a && !a.signed)) return ''; const top = '<h3 class="day">Общение с 14 лет</h3>'; if (err) return top + `<p class="card err">${esc(err)}</p>`; if (!a) return '';
      const say = a.open === null ? ['Игрок ещё не ответил', 'Игра спросит, когда он откроет чат', pill('Не спрошен')] : a.open ? ['Общение открыто', 'Чат, личные сообщения и заявки в друзья', pill('Открыто', 'good')] : ['Общение закрыто', 'Игрок ответил, что ему нет 14 лет', pill('Закрыто', 'warn')];
      return top + `<div class="card"><div class="row"><span class="g"><b>${say[0]}</b><small>${say[1]}</small></span>${say[2]}</div></div>` + (a.open === null ? '' : `<button class="b wide" data-do="talk">${a.open ? 'Закрыть общение' : 'Открыть общение'}</button>`);
    };
    const flip = () => { const to = !a.open; ask({ title: to ? 'Открыть общение?' : 'Закрыть общение?', ok: to ? 'Открыть' : 'Закрыть', text: to ? 'Открывай, если игрок подтвердил, что ему есть 14 лет и он ошибся в ответе. Запись появится в журнале.' : 'Чат, личные сообщения и заявки в друзья закроются. Запись появится в журнале.',
      go: async () => { if (demoReq) demoReq.talk = to; else if (!await rpc('kapli_age_admin_set', { p_id: id, p_open: to })) { toast('Изменить не получилось', true); return; } a.open = to; log = null; draw(); toast(to ? 'Общение открыто' : 'Общение закрыто'); } }); };
    return { load, html, flip };
  }
  const KEEP = T.keeper;
  // the training request: lives in memory only, nothing goes to the base; the made-up player answers by himself in a few seconds
  let demo = null, demoSup = null;
  const newDemoSup = () => ({ id: 'sdemo', topic: 'bug', nick: 'Учебный игрок', user_id: 'demo', status: 'new', contact: '@uchebny_igrok', version: '2.8.0', report: 'Капли 3D 2.8.0 (учебный отчёт)\n\nОшибки (0):\nнет', closed_at: null, created_at: stamp(12), updated_at: stamp(12), messages: [{ by: 'player', text: 'После боя с боссом не засчиталась награда.', at: stamp(12) }, { by: 'helper', code: 'got', text: '', at: stamp(12) }] });
  const isDemo = r => r.id === 'demo', stamp = m => new Date(Date.now() - m * 60000).toISOString();
  const newDemo = () => ({ id: 'demo', nick: 'Учебный игрок', mail: 'uchebnaya@example.com', telegram: '@uchebny_igrok', status: 'new', mail_ok: true, nick_ok: true, device: 'phone', device_ok: false, devices: 2, word_ok: null, word_tries: 0, word_set_at: stamp(43200), owner_says: '', asked_before: 0, until: null, closed_at: null, created_at: stamp(5), updated_at: stamp(5),
    messages: [{ by: 'player', code: '', text: 'Купил новый телефон, а пароль не помню.', at: stamp(5) }, { by: 'keeper', code: 'got', text: '', at: stamp(5) }] });
  const demoWho = () => myNick || 'Администрация';
  const demoDraw = () => { if (tab === 'asks') draw(); stack.forEach(s => s.demo && s.draw()); };
  function demoAct(r, act, text) {
    const put = (by, code, t) => { r.messages.push({ by, code, text: t, at: stamp(0), who: by === 'player' || code === 'done' ? '' : demoWho() }); r.updated_at = stamp(0); };
    if (act === 'take') { r.status = 'work'; r.assigned_to = 'demo'; put('keeper', 'taken', ''); demoDraw(); return; }
    if (act === 'say') put('support', '', text); else put('keeper', { approve: 'approved', deny: 'denied' }[act] || act, '');
    r.status = { approve: 'approved', deny: 'denied' }[act] || 'ask'; r.until = act === 'approve' ? stamp(-10080) : null; if (act === 'deny') r.closed_at = stamp(0);
    demoDraw(); if (act === 'deny') return;
    setTimeout(() => {
      if (demo !== r || !me || r.closed_at) return;
      if (act === 'approve') { if (r.status !== 'approved') return; put('keeper', 'done', ''); r.status = 'done'; r.closed_at = stamp(0); }
      else { if (r.status !== 'ask') return; if (act === 'ask_word') { put('player', 'word', ''); r.word_ok = true; r.word_tries = 1; } else put('player', '', act === 'ask_friend' ? 'Мой друг Учебный друг, он подтвердит.' : 'Это мой аккаунт, играю с осени.'); r.status = 'answered'; }
      demoDraw(); toast(act === 'approve' ? 'Учебный игрок задал новый пароль' : 'Учебный игрок ответил');
    }, 4000);
  }
  async function supAct(r, act, text, say) {
    if (r.id === 'sdemo') {
      r.messages.push(act === 'say' ? { by: 'support', text, at: stamp(0), who: demoWho() } : { by: 'helper', code: { close: 'closed', take: 'taken' }[act] || act, text: '', at: stamp(0), who: demoWho() });
      if (act === 'take') { r.status = 'checking'; r.assigned_to = 'demo'; } else if (act !== 'close') { r.status = 'replied'; setTimeout(() => { if (demoSup !== r || !me || r.status !== 'replied') return; r.messages.push({ by: 'player', text: 'Спасибо, теперь понятно!', at: stamp(0) }); r.status = 'answered'; r.updated_at = stamp(0); demoDraw(); toast('Учебный игрок ответил'); }, 4000); }
      else { r.status = 'closed'; r.closed_at = stamp(0); }
      r.updated_at = stamp(0); demoDraw(); toast(say); return true;
    }
    const ok = await rpc('kapli_support_admin_act', { p_id: r.sid, p_act: act, p_text: text || '' });
    asksDone = null; await loadAsks(); if (aview === 'done') loadAsksDone();
    if (ok === false) { closeAll(); toast(act === 'take' ? 'Обращение уже взял коллега' : 'Обращение уже закрыто', true); return false; }
    toast(say); return true;
  }
  // ---------- a compensation in coins: only with a proof kept by the server (sql/053), only by the administrator's hand ----------
  function coinBox(kind, id, draw, demoReq) {
    let c = demoReq ? { can: true, signed: true, given: demoReq.coins || null, proof: { at: stamp(14), mode: 'raid', coins: null }, rounds: [{ at: stamp(14), mode: 'raid', coins: null, paid: false }, { at: stamp(30), mode: 'classic', coins: 340, paid: true }], last: null } : null, err = '';
    const load = () => demoReq ? 0 : rpc('kapli_coins_admin_state', { p_kind: kind, p_id: id }).then(r => { c = r; }, e => { err = /PGRST202|could not find the function/i.test(String(e?.code) + ' ' + String(e?.message)) ? 'off' : errText(e); }).then(draw);
    const line = x => `<div class="row chk"><span class="g"><b>${esc(T.modes[x.mode] || x.mode || 'Бой')}</b><small>${date(x.at)}</small></span>${x.paid ? pill(num(x.coins) + ' ◆ начислено', 'good') : x.coins === null ? pill('Не начислено', 'bad') : pill('Дошло не всё', 'bad')}</div>`;
    const html = () => {
      const top = '<h3 class="day">Компенсация монетами</h3>', sup = kind === 'support';
      if (err) return top + (err === 'off' ? `<p class="note info">${I('info')}<span>${BASE.live ? 'Заработает после выпуска 2.10.0.' : 'Заработает, когда в тестовой базе будет файл 053.'}</span></p>` : `<p class="card err">${esc(err)}</p>`);
      if (!c) return top + '<p class="small">Сверяемся с сервером…</p>';
      const g = c.given, say = g ? ['Выдано ' + num(g.amount) + ' ◆', g.claimed_at ? 'Игрок забрал ' + ago(g.claimed_at) : 'Игрок ещё не забрал', pill('Готово', 'good')]
        : !c.signed ? [sup ? 'Игрок без аккаунта' : 'Наказание не снято', sup ? 'Гостю монеты выдать нельзя' : 'Монеты только за снятое наказание', pill('Нельзя')]
        : !sup ? ['Ошибка подтверждена', 'Апелляция принята, наказание снято', pill('Доказано', 'good')]
        : c.proof ? ['Награда не дошла', (c.proof.coins === null ? 'Бой закончился, а монеты не начислены' : `Монеты пришли (${num(c.proof.coins)} ◆), остальное из награды нет`) + '. Запись прислала игра с телефона игрока', pill('Есть запись', 'warn')]
        : ['Записи нет', 'До этого обращения игра не сообщала о пропавшей награде. По словам монеты не выдаём', pill('Нельзя')];
      return top + `<div class="card"><div class="row"><span class="g"><b>${say[0]}</b><small>${say[1]}</small></span>${say[2]}</div></div>` +
        (sup && c.signed ? (c.rounds || []).length ? `<div class="card checks"><small>Последние бои, как их записала игра игрока</small>${c.rounds.map(line).join('')}</div>` : '<p class="small">Записей о боях у сервера пока нет.</p>' : '') +
        (!g && c.can ? `<button class="b wide" data-do="coins">${I('coin')} Выдать монеты</button>` : '');
    };
    const give = () => {
      const st = { n: '300' }, soon = c.last;
      const s = sheet(() => ({ title: 'Выдать монеты', body: `<div class="chips tpl" role="group" aria-label="Сколько монет">${['300', '500', '1000'].map(n => `<button data-do="n" data-v="${n}" aria-pressed="${st.n === n}">${n} ◆</button>`).join('')}</div>` +
        (soon ? `<p class="note rep">${I('log')}<span><b>Этот игрок уже получал монеты ${ago(soon)}.</b> Обычно не чаще раза в 7 дней. В журнале будет отметка «повторно».</span></p>` : '') +
        after('Игрок сам нажмёт «Забрать» в игре. Выдать можно один раз, отменить нельзя. Запись появится в журнале.'),
        foot: `<button class="b ${soon ? 'bad' : 'main'} wide" data-do="ok">${soon ? 'Всё равно выдать' : 'Выдать'} ${st.n} ◆</button>`,
        on: { n: v => { st.n = v; s.draw(); }, ok: async () => {
          const n = Number(st.n);
          if (demoReq) { demoReq.coins = c.given = { amount: n, claimed_at: null }; demoReq.messages.push({ by: 'helper', code: 'coins', text: '', at: stamp(0), who: demoWho() }); }
          else {
            const r = await rpc('kapli_coins_admin_give', { p_kind: kind, p_id: id, p_amount: n, p_again: !!soon });
            if (r !== 'ok') { closeSheet(); await load(); toast({ already: 'Монеты уже выданы', soon: 'Игрок недавно получал монеты. Открой выдачу ещё раз', noproof: 'Записи о пропавшей награде нет' }[r] || 'Выдать нельзя', true); return; }
            log = null; if (kind === 'support') await loadAsks(); await load();
          }
          closeSheet(); draw(); toast(`Выдано ${n} ◆. Игрок заберёт их в игре`);
        } } }));
    };
    return { load, html, give };
  }
  function supSheet(id) {
    const st = { text: '', rep: false, k: 'fixed' };
    let box = null, age = null;
    const mkBox = () => { const r = findAsk(id), again = () => { if (s.open) s.draw(); }; box = r && admin ? coinBox('support', r.sid, again, r.id === 'sdemo' ? r : null) : null; age = r && admin ? ageBox(r.sid, again, r.id === 'sdemo' ? r : null) : null; };
    const s = sheet(() => {
      const r = findAsk(id); if (!r) return { title: 'Обращение', body: empty('Обращение закрыто', 'Посмотри в «Закрытых».') };
      const t = T.support[r.topic] || T.support.other, open = r.status !== 'closed', fresh = askNew(r), tg = /^@([A-Za-z0-9_]{5,32})$/.exec(r.contact || '');
      return { title: t[2], body: `<div class="tags">${pill(...(SST[r.status] || SST.new))}${open ? askWho(r) : ''}${pill(esc(supNick(r)))}${r.id === 'sdemo' ? pill('Учебное') : ''}${r.user_id ? '' : pill('Без аккаунта')}${r.version ? pill('Версия ' + esc(r.version)) : ''}</div>` +
        `<div class="letters">${(r.messages || []).map(m => `<div class="msg ${m.by === 'player' ? '' : 'ours'}"><small>${m.by === 'player' ? esc(supNick(r)) : m.by === 'helper' ? 'Помощник поддержки, система' : 'Поддержка HUGIN'}, ${ago(m.at)}</small>${m.code ? T.helper[m.code] || '' : esc(m.text)}${byStaff(m)}</div>`).join('')}</div>` +
        (r.report ? `<button class="b wide" data-do="rep" aria-expanded="${st.rep}">${I('list')} ${st.rep ? 'Спрятать отчёт' : 'Отчёт об ошибках'}</button>${st.rep ? `<pre class="card report">${esc(r.report)}</pre>` : ''}` : '') +
        (r.contact ? `<div class="card"><div class="row chk"><span class="g"><b>${tg ? 'Telegram' : 'Почта'}</b><small>${esc(r.contact)}</small></span>${tg ? '<button class="b" data-do="tg">Открыть</button>' : '<button class="b" data-do="mail">Скопировать</button>'}</div></div>` : '') +
        (box && !fresh ? box.html() + age.html() : '') +
        (fresh ? takeNote('Помощник') : open ? `<h3 class="day">Ответ игроку</h3><div class="chips tpl" role="group" aria-label="Что ответить">${T.helperActs.map(([t, k]) => `<button data-do="k" data-v="${k}" aria-pressed="${st.k === k}">${t}</button>`).join('')}</div>` + (st.k === 'say' ? `<label class="f">Игрок увидит его в игре<textarea name="text" maxlength="1000">${esc(st.text)}</textarea></label>${after('Подпись будет «Поддержка HUGIN»: так игрок видит, что пишет человек.')}` : `<div class="letters"><div class="msg ours"><small>Помощник поддержки, система</small>${T.helper[st.k]}</div></div>`) : after('Обращение закрыто. Через 90 дней оно удалится целиком.')),
        foot: fresh ? '<button class="b main wide" data-do="take">Взять в работу</button>' : open ? '<button class="b main wide" data-do="send">Отправить ответ</button><button class="b wide" data-do="end">Закрыть обращение</button>' : id === 'sdemo' ? '<button class="b main wide" data-do="again">Начать заново</button>' : '',
        on: { take: () => askTake(id), coins: () => box.give(), talk: () => age.flip(), rep: () => { st.rep = !st.rep; s.draw(); }, k: v => { st.k = v; s.draw(); }, again: () => { st.k = 'fixed'; demoSup = newDemoSup(); mkBox(); demoDraw(); },
          tg: () => { if (id === 'sdemo') toast('В учебном обращении Telegram не открывается'); else window.open('https://t.me/' + tg[1], '_blank', 'noopener'); },
          mail: async () => { try { await navigator.clipboard.writeText(r.contact); toast('Почта скопирована'); } catch (_) { toast('Не получилось скопировать', true); } },
          send: async () => { const v = st.k === 'say' ? st.text.trim() : ' '; if (!v) { toast('Напиши ответ', true); s.el.querySelector('textarea').focus(); return; } if (await supAct(r, st.k, v.trim(), 'Отправлено. Игрок увидит ответ в игре')) { st.text = ''; st.k = 'say'; if (s.open) s.draw(); } },
          end: () => ask({ title: 'Закрыть обращение?', ok: 'Закрыть', text: `Помощник напишет игроку: «${T.helper.closed}» Через 90 дней обращение удалится.`, go: async () => { if (await supAct(r, 'close', '', 'Обращение закрыто') && r.id !== 'sdemo') closeAll(); } }) } };
    });
    s.input = (n, v) => { st[n] = v; }; s.demo = id === 'sdemo'; s.ask = String(id); mkBox(); if (box) { s.draw(); box.load(); age.load(); }
  }
  function askSheet(id) {
    if (String(id)[0] === 's') return supSheet(id);
    const s = sheet(() => {
      const r = findAsk(id); if (!r) return { title: 'Забыл пароль', body: empty('Заявка закрыта', 'Посмотри в «Закрытых».') };
      const v = verdict(r), open = !r.closed_at, fresh = askNew(r), late = askLate(r), st = late ? ['Срок вышел', 'warn'] : AST[r.status] || AST.new;
      const line = (t, d, p) => `<div class="row chk"><span class="g"><b>${t}</b><small>${d}</small></span>${pill(...p)}</div>`;
      const word = r.word_ok ? ['Знает его, поставлено ' + ago(r.word_set_at), ['Совпало', 'good']] : !r.word_set_at ? ['У этого аккаунта слова нет', ['Не задано']] : r.word_ok === false ? [`Неверно, попыток: ${r.word_tries}`, ['Не совпало', 'bad']] : ['Игрок его не написал', ['Нет ответа']];
      return { title: 'Забыл пароль', body: `<div class="tags">${pill(...st)}${open ? askWho(r) : ''}${isDemo(r) ? pill('Учебная') : pill(esc(r.nick))}${pill('Видно только тебе')}</div>` +
        (r.asked_before ? `<p class="note rep">${I('log')}<span>С этой почты уже просили: ${cnt(r.asked_before, 'раз', 'раза', 'раз')} за 90 дней.</span></p>` : '') +
        (open ? `<h3 class="day">Проверка хозяина</h3><div class="card"><div class="row"><span class="g"><b>${v[0] === 'Можно' ? 'Похоже, это хозяин' : v[1] === 'bad' ? 'Не похоже на хозяина' : 'Пока непонятно'}</b><small>${v[2]}</small></span>${pill(v[0], v[1])}</div></div>` : '') +
        `<div class="card checks">${line('Почта', esc(r.mail), r.mail_ok ? ['Совпало', 'good'] : ['Нет такой', 'bad'])}${r.mail_ok ? line('Ник', esc(r.nick) + (r.nick_ok ? '. Публичный, не доказательство' : ''), r.nick_ok ? ['Совпало'] : ['Другой', 'bad']) + line('Устройство', KIND(r) + (r.device_ok ? 'С него уже входили в аккаунт' : r.devices ? 'С него ещё не входили' : 'Для аккаунта ещё не запомнили ни одного'), r.device_ok ? ['Узнали', 'good'] : ['Незнакомый']) + line('Секретное слово', ...word) : ''}${r.owner_says ? line('Хозяин в игре', r.owner_says === 'mine' ? 'Ответил: «Это я»' : 'Ответил: «Это не я»', r.owner_says === 'mine' ? ['Да', 'good'] : ['Нет', 'bad']) : ''}<div class="row chk"><span class="g"><b>Telegram</b><small>${r.telegram ? esc(r.telegram) : 'Игрок его не оставил, ответ увидит только в игре'}</small></span>${r.telegram ? '<button class="b" data-do="tg">Написать</button>' : pill('Не указан')}</div></div>` +
        `<h3 class="day">Переписка</h3><div class="letters">${(r.messages || []).map(m => `<div class="msg ${m.by === 'player' ? '' : 'ours'}"><small>${m.by === 'player' ? esc(r.nick) : m.by === 'keeper' ? 'Хранитель аккаунтов, система' : 'Поддержка HUGIN'}, ${ago(m.at)}</small>${m.code ? KEEP[m.code] || '' : esc(m.text)}${byStaff(m)}</div>`).join('')}</div>` +
        (fresh ? takeNote('Хранитель') : r.status === 'approved' && !late ? after(`Игрок может задать новый пароль до ${date(r.until)}. Сам пароль ты не увидишь.`) : open ? after('Пароль ты не видишь. Если разрешить, игрок сам задаст новый в том же браузере, из которого писал. На это есть 7 дней.') : ''),
        foot: fresh ? '<button class="b main wide" data-do="take">Взять в работу</button>' : open ? (r.mail_ok && (r.status !== 'approved' || late) ? `<button class="b ${v[1] === 'good' ? 'main' : ''} wide" data-do="yes">Разрешить новый пароль</button>` : '') + `<button class="b ${v[1] === 'warn' ? 'main' : ''} wide" data-do="more">Спросить ещё</button><button class="b ${v[1] === 'bad' ? 'bad' : ''} wide" data-do="no">Отказать</button>` : isDemo(r) ? '<button class="b main wide" data-do="again">Начать заново</button>' : '',
        on: { take: () => askTake(id), again: () => { demo = newDemo(); demoDraw(); }, tg: () => tgSheet(r), more: () => moreSheet(r),
          yes: () => ask({ title: 'Разрешить новый пароль?', ok: 'Разрешить', cls: v[1] === 'good' ? 'main' : 'bad', text: `${v[1] === 'good' ? '' : `<b>${v[0]}.</b> ${v[2]}. Если это чужой человек, он получит аккаунт. `}Хранитель напишет игроку: «${KEEP.approved}»`, go: () => askAct(r, 'approve', '', 'Разрешено. Игрок увидит ответ в игре') }),
          no: () => ask({ title: 'Отказать?', ok: 'Отказать', cls: 'bad', text: `Пароль останется прежним, заявка закроется. Хранитель напишет игроку: «${KEEP.denied}»`, go: async () => { if (await askAct(r, 'deny', '', 'Отказано') && !isDemo(r)) closeAll(); } }) } };
    });
    s.demo = id === 'demo'; s.ask = String(id); return s;
  }
  function moreSheet(r) {
    const st = { k: r.word_set_at && !r.word_ok ? 'ask_word' : 'ask_friend', text: '' };
    const s = sheet(() => ({ title: 'Спросить ещё', body: `<div class="chips tpl" role="group" aria-label="Что спросить">${[['ask_word', 'Секретное слово'], ['ask_friend', 'Друга в игре'], ['say', 'Своими словами']].map(([k, t]) => `<button data-do="k" data-v="${k}" aria-pressed="${st.k === k}">${t}</button>`).join('')}</div>` +
      (st.k === 'say' ? `<label class="f">Сообщение игроку<textarea name="text" maxlength="500">${esc(st.text)}</textarea></label>${after('Подпись будет «Поддержка HUGIN»: так игрок видит, что пишет человек.')}` : `<div class="letters"><div class="msg ours"><small>Хранитель аккаунтов, система</small>${KEEP[st.k]}</div></div>` + (st.k === 'ask_word' && !r.word_set_at ? `<p class="note rep">${I('info')}<span>У этого аккаунта секретного слова нет, ответить будет нечего.</span></p>` : st.k === 'ask_friend' ? after('Когда игрок назовёт друга, напиши этому другу сами и спроси, он ли это. Программа друга не проверяет.') : '')) +
      (r.status === 'approved' ? `<p class="note rep">${I('info')}<span>Разрешение на новый пароль при этом отменится.</span></p>` : ''),
      foot: '<button class="b main wide" data-do="send">Отправить</button>',
      on: { k: v => { st.k = v; s.draw(); }, send: async () => { const t = st.text.trim(); if (st.k === 'say' && t.length < 3) { toast('Напиши сообщение', true); return; } if (await askAct(r, st.k, t, 'Отправлено. Игрок увидит вопрос в игре') && s.open) closeSheet(); } } }));
    s.input = (n, v) => { st[n] = v; };
  }
  function tgSheet(r) {
    const fill = k => T.telegram[k][1].replaceAll('{nick}', r.nick), st = { k: r.status === 'approved' ? 'yes' : r.status === 'denied' ? 'no' : 'more' }; st.text = fill(st.k);
    const copy = async () => { try { await navigator.clipboard.writeText(st.text); return true; } catch (_) { toast('Не получилось скопировать. Выдели текст вручную', true); return false; } };
    const s = sheet(() => ({ title: 'Написать в Telegram', body: `<div class="tags">${pill(esc(r.nick))}${pill(esc(r.telegram), 'rep')}</div><h3 class="day">Готовое сообщение</h3><div class="chips tpl" role="group" aria-label="Готовое сообщение">${Object.entries(T.telegram).map(([k, x]) => `<button data-do="k" data-v="${k}" aria-pressed="${st.k === k}">${x[0]}</button>`).join('')}</div><label class="f">Текст можно поправить<textarea class="tall" name="text" maxlength="1500">${esc(st.text)}</textarea></label>${after('Telegram указал тот, кто отправил заявку. Это не доказательство, что аккаунт его.')}`,
      foot: '<button class="b main wide" data-do="open">Скопировать и открыть Telegram</button><button class="b wide" data-do="copy">Только скопировать</button>',
      on: { k: v => { st.k = v; st.text = fill(v); s.draw(); }, copy: async () => { if (await copy()) toast('Скопировано'); }, open: async () => { if (isDemo(r)) { if (await copy()) toast('Скопировано. В учебной заявке Telegram не открывается'); return; } const w = copy(); window.open('https://t.me/' + r.telegram.slice(1), '_blank', 'noopener'); if (await w) toast('Скопировано. Вставь в чат'); } } }));
    s.input = (n, v) => { st[n] = v; };
  }

  // ---------- sanctions ----------
  const active = s => !s.revoked_at && (s.kind === 'ban' || new Date(s.ends_at) > new Date());
  // the level of a reason; earlier sanctions that count: not cancelled, not by the program, not too old. Advertising and links are counted together
  const levelOf = r => { const k = String(r || '').split(':')[0].trim().toLowerCase(); return (T.causes.find(c => c[0].toLowerCase() === k) || [])[1] || T.oldCauses[k] || 0; };
  const before = (L, lv) => L.filter(s => !s.revoked_at && s.source !== 'automatic' && Math.min(levelOf(s.cause || s.reason), 5) === Math.min(lv, 5) && Date.now() - new Date(s.created_at) < T.levels[lv].days * 864e5).length;
  const repeats = L => L.filter(s => !s.revoked_at && Date.now() - new Date(s.created_at) < T.repeatDays * 864e5);
  const byWhom = s => s.issuer_role === 'arbiter' || s.source === 'automatic' ? 'Арбитр чата, автоматически' : s.issuer_nickname ? esc(s.issuer_nickname) : s.source === 'admin' ? 'Сотрудник' : 'Система';
  const until = s => s.revoked_at ? 'снят' : s.kind === 'ban' ? 'навсегда' : active(s) ? 'до ' + date(s.ends_at) : 'срок прошёл';
  const nowTill = s => s.kind === 'ban' ? T.kinds.ban : `${T.kinds[s.kind]} ${until(s)}`; // «Бан навсегда» says its term itself
  const term = (s, from = s.created_at) => { const m = Math.round((new Date(s.ends_at) - new Date(from)) / 60000); return s.kind === 'ban' || !s.ends_at ? '' : dur(Math.max(1, m)); };
  const nameOf = s => s.kind === 'ban' ? T.kinds.ban : (s.kind === 'mute' ? 'Мут на ' : 'Бан на ') + term(s);
  const sanctionLi = s => `<button class="li" data-do="sanction" data-v="${s.id}">${tile(s.kind === 'mute' ? 'mute' : 'ban', active(s) ? s.kind === 'mute' ? 'k-high' : 'k-critical' : '')}<span class="g"><b>${nameOf(s)}${active(s) ? '' : ' · ' + (s.revoked_at ? 'снят' : 'закончился')}</b><small>${esc(s.reason)} · ${date(s.created_at)}</small></span>${active(s) ? pill(s.kind === 'ban' ? 'навсегда' : 'действует', 'bad') : ''}<span class="go">${I('go')}</span></button>`;
  const mayLift = s => admin || (s.kind === 'mute' && s.issuer_role !== 'admin');
  function sanctionSheet(s, nick, done) {
    const ev = Array.isArray(s.evidence) ? s.evidence : [], can = active(s) && mayLift(s);
    sheet(() => ({ title: 'Наказание ' + esc(nick), body: `<div class="who">${tile(s.kind === 'mute' ? 'mute' : 'ban', 'lg ' + (active(s) ? s.kind === 'mute' ? 'k-high' : 'k-critical' : ''))}<div><b>${nameOf(s)}</b><small>${active(s) ? 'Действует сейчас' : s.revoked_at ? 'Снят' : 'Срок прошёл'}</small></div></div>` + dl([[active(s) ? 'Закончится' : 'Срок до', s.kind === 'ban' ? '' : date(s.ends_at)], ['Причина', esc(s.reason)], ['Выдан', date(s.created_at)], ['Кто выдал', byWhom(s)], ['Снял', s.revoked_at ? esc(s.revoked_by_nickname || '') : ''], ['Почему снят', esc(s.revoke_reason || '')]]) +
      (ev.length ? `<div class="block"><h3>За что</h3>${ev.map(x => `<p class="quote">${esc(x.body_snapshot || 'Пустое сообщение')}</p>`).join('')}</div>` : ''),
      foot: can ? '<button class="b good wide" data-do="revoke">Снять наказание</button>' : active(s) ? after(s.kind === 'mute' ? 'Этот мут выдал администратор. Снять его может только администратор.' : 'Снять бан может только администратор.') : '',
      on: { revoke: () => ask({ title: s.kind === 'mute' ? 'Снять мут?' : 'Снять бан?', text: `${esc(nick)} ${s.kind === 'mute' ? 'сразу снова сможет писать в чат и личные сообщения' : 'сразу снова сможет войти в игру'}. Запись останется в журнале.`, field: 'Почему снимаешь', tpl: 'revoke', need: s.kind !== 'mute', ok: 'Снять', cls: 'good',
        go: async why => { const r = await rpc(s.kind === 'mute' ? 'kapli_mod_admin_revoke_sanction' : 'kapli_mod_admin_revoke_ban', { p_sanction_id: s.id, p_reason: why }); toast(r === false ? 'Наказание уже было снято' : 'Наказание снято'); closeSheet(); closeSheet(); recentAt = 0; refreshAll(); if (done) done(); } }) } }));
  }

  // ---------- screens over the list ----------
  const stack = []; let guard = false;
  function sheet(make) {
    const el = document.createElement('section'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    const from = document.activeElement, s = { el, on: {}, open: true, from };
    s.draw = () => {
      if (!s.open) return; const v = make(s), top = el.querySelector('.in')?.scrollTop || 0, a = document.activeElement, key = el.contains(a) && a.dataset ? [a.dataset.do, a.dataset.v] : null, typing = el.contains(a) && a.name ? [a.name, a.selectionStart] : null;
      el.classList.toggle('low', !!v.low); el.innerHTML = `<header><button class="icon" data-do="back" aria-label="Назад">${I('back')}</button><h2 tabindex="-1">${v.title}</h2>${BASE.live ? WHERE : ''}</header><div class="in">${v.body}</div>${v.foot ? `<footer>${v.foot}</footer>` : ''}`;
      s.on = v.on || {}; el.setAttribute('aria-label', el.querySelector('h2').textContent); el.querySelector('.in').scrollTop = top;
      if (typing) { const n = el.querySelector(`[name="${typing[0]}"]`); if (n) { n.focus(); try { n.setSelectionRange(typing[1], typing[1]); } catch (_) {} } }
      else if (key) [...el.querySelectorAll('[data-do]')].find(b => b.dataset.do === key[0] && b.dataset.v === key[1])?.focus();
    };
    $('toast').hidden = true;   // an old message must not cover the text of a new screen
    stack.push(s); $('sheets').append(el); s.draw(); el.querySelector('h2').focus({ preventScroll: true }); shade();
    if (!guard) { guard = true; history.pushState({ sheet: 1 }, ''); }
    return s;
  }
  function closeSheet() { const s = stack.pop(); if (!s) return; s.open = false; s.el.remove(); shade(); if (stack.length) stack.at(-1).draw(); else if (s.from?.isConnected) s.from.focus(); }
  function closeAll() { while (stack.length) closeSheet(); }
  const shade = () => { $('app').inert = $('nav').inert = stack.length > 0; stack.forEach((s, i) => { s.el.inert = i < stack.length - 1; }); document.body.style.overflow = stack.length ? 'hidden' : ''; };
  addEventListener('popstate', () => { guard = false; if (stack.length) { closeSheet(); if (stack.length) { guard = true; history.pushState({ sheet: 1 }, ''); } } });
  // a decision: what will happen, an optional comment, one button
  const tplChips = (k, name, now) => k && T.replies[k] ? `<div class="chips tpl" role="group" aria-label="Готовые фразы">${T.replies[k].map(([t, v]) => `<button type="button" data-do="tpl" data-v="${esc(name + '|' + v)}" aria-pressed="${now === v}">${esc(t)}</button>`).join('')}</div>` : '';
  // a ready answer replaces another ready one, a second tap removes it, and words typed by hand are kept
  const setTpl = (st, v) => { const i = v.indexOf('|'), n = v.slice(0, i), t = v.slice(i + 1), old = st[n].trim(), ready = Object.values(T.replies).flat().some(x => x[1] === old); st[n] = old === t ? '' : !old || ready ? t : old.includes(t) ? old : old + ' ' + t; };
  function ask(o) {
    const st = { text: o.value || '' };
    const s = sheet(() => ({ title: o.title, body: after(o.text) + (o.field ? `<div class="block"><label class="f">${o.field}${o.need ? '' : ' (можно не писать)'}<textarea name="text" maxlength="${o.max || 500}">${esc(st.text)}</textarea></label>${tplChips(o.tpl, 'text', st.text)}</div>` : ''), foot: `<button class="b ${o.cls || 'main'} wide" data-do="ok">${o.ok}</button>`,
      on: { tpl: v => { setTpl(st, v); s.draw(); }, ok: async () => { const v = st.text.trim(); if (o.need && v.length < 3) { toast('Напиши причину, хотя бы 3 знака', true); s.el.querySelector('textarea').focus(); return; } await o.go(v); if (s.open) closeSheet(); } } }));
    s.input = (n, v) => { st[n] = v; };
  }

  // ---------- one case ----------
  const side = new Map();
  const findCase = k => (cases || []).find(c => c.key === k) || (done || []).find(c => c.key === k) || side.get(k);   // side: cases opened from a player's card
  async function take(c) {
    if (c.uid === me.id) { toast('Это дело о тебе. Его должен решить коллега', true); return; }
    const ok = c.src === 'q' ? await rpc('kapli_mod_admin_resolve_queue', { p_queue_id: c.id, p_status: 'in_review', p_note: '' }) : c.src === 'a' ? await rpc('kapli_mod_admin_claim_appeal', { p_appeal_id: c.id }) : await rpc('kapli_mod_admin_review_event', { p_event_id: c.id, p_status: 'reviewing', p_note: '' });
    await loadCases();
    if (ok === false) { toast('Это дело уже взял коллега', true); return; }
    view = 'mine'; draw(); caseSheet(c.key);
  }
  // the server closes a case for anyone; make sure it is still open and mine before a decision
  async function openMine(c) {
    const rows = c.src === 'q' ? await rpc('kapli_mod_admin_queue', { p_status: 'in_review' }) : c.src === 'a' ? await rpc('kapli_mod_staff_appeals', { p_status: 'in_review' }) : await rpc('kapli_mod_admin_events', { p_status: 'reviewing' });
    if ((rows || []).some(x => x.id === c.id && (c.src === 'e' || x.assigned_to === me.id))) return true;
    return false;
  }
  async function stillMine(c) { if (await openMine(c)) return true; closeAll(); await loadCases(); toast('Дело уже закрыто или его ведёт коллега', true); return false; }
  const finish = async t => { closeAll(); if (t) toast(t); done = null; await refreshAll(); };
  // the end of a complaint: what was decided about each one, an answer to those who complained
  async function closeCase(c, L) {
    if (job && job.q === c.key) await sendJob();
    const V = verdicts(c.key), got = L.filter(p => V[p.uid]), bad = got.some(p => V[p.uid].x != null), rest = L.length - got.length;
    ask({ title: 'Закрыть дело', field: c.hasReporter ? 'Ответ тому, кто пожаловался' : 'Заметка для коллег', max: 600, tpl: c.hasReporter ? (bad ? 'punish' : 'no') : bad ? '' : 'staff', ok: 'Закрыть дело',
      text: got.map(p => `<b>${esc(p.nick)}</b>: ${low(V[p.uid].t)}.`).join('<br>') + (rest ? `<br>Без решения: ${rest}. Они останутся без наказания.` : '') + `<br>${c.hasReporter ? `${c.reports.length > 1 ? 'Все, кто пожаловался, получат' : 'Игрок, который пожаловался, получит'} в игре ответ: «Жалоба ${bad ? 'удовлетворена' : 'отклонена'}».` : 'Дело создала автоматическая проверка, поэтому ответа никто не ждёт.'}`,
      go: async note => { if (!await stillMine(c)) return; const ok = await rpc('kapli_mod_admin_resolve_queue', { p_queue_id: c.id, p_status: bad ? 'resolved' : 'dismissed', p_note: note }); if (ok === false) throw new Error('дело уже закрыто'); setVerdict(c.key); await finish('Дело закрыто'); } });
  }
  // decisions of an open case, kept on this device until it is closed: { case: { player: { t: words, x: step or null for «Не виноват», at } } }
  const VK = BASE.job + 'Verdicts', allVerdicts = () => { try { return JSON.parse(localStorage.getItem(VK)) || {}; } catch (_) { return {}; } }, verdicts = k => allVerdicts()[k] || {};
  { const A = allVerdicts(); let cut = false; for (const k of Object.keys(A)) for (const u of Object.keys(A[k])) if (A[k][u].wait) { delete A[k][u]; cut = true; } if (cut) try { localStorage.setItem(VK, JSON.stringify(A)); } catch (_) {} }   // the page was closed before the ten seconds passed
  function setVerdict(k, uid, v) {
    const A = allVerdicts(); for (const n of Object.keys(A)) if (!Object.values(A[n]).some(x => Date.now() - x.at < 6048e5)) delete A[n];
    if (!uid) delete A[k]; else { A[k] = A[k] || {}; if (v) A[k][uid] = { ...v, at: Date.now() }; else delete A[k][uid]; if (!Object.keys(A[k]).length) delete A[k]; }
    try { localStorage.setItem(VK, JSON.stringify(A)); } catch (_) {}
  }
  function decideAppeal(c, yes) {
    const mute = c.raw.sanction_kind === 'mute';
    ask({ title: yes ? 'Снять наказание?' : 'Оставить в силе?', field: 'Комментарий игроку', max: 600, tpl: yes ? 'free' : 'keep', ok: yes ? 'Снять наказание' : 'Оставить в силе', cls: yes ? 'good' : 'main',
      text: yes ? `${esc(c.nick)} сразу ${mute ? 'сможет писать в чат' : 'сможет войти в игру'} и получит сообщение «Апелляция удовлетворена».` : `Наказание продолжится. ${esc(c.nick)} получит сообщение «Апелляция отклонена». Комментарий поможет понять почему.`,
      go: async note => { if (!await stillMine(c)) return; const ok = await rpc('kapli_mod_admin_review_appeal', { p_appeal_id: c.id, p_decision: yes ? 'accepted' : 'rejected', p_note: note }); if (ok === false) throw new Error('апелляцию уже рассмотрели'); await finish(yes ? 'Наказание снято' : 'Решение отправлено игроку'); } });
  }
  function clearEvent(c) {
    ask({ title: 'Не подтвердилось', field: 'Что проверили', max: 600, tpl: 'clear', ok: 'Закрыть дело', text: 'Игрок ничего не узнает. Дело попадёт в «Решённые».', go: async note => { if (!await stillMine(c)) return; await rpc('kapli_mod_admin_review_event', { p_event_id: c.id, p_status: 'cleared', p_note: note }); await finish('Дело закрыто'); } });
  }
  const history1 = L => { const n = k => L.filter(s => s.kind === k).length, a = n('mute'), b = n('temp_ban') + n('ban'); return a || b ? [a && cnt(a, 'мут', 'мута', 'мутов'), b && cnt(b, 'бан', 'бана', 'банов')].filter(Boolean).join(', ') : 'наказаний не было'; };
  // the common chat for the staff. In the main game nobody may ask whose a message is, so the panel has its own request there (sql/068), closed to the players
  async function chatRows({ uid = null, id = 0, at = null, up = false, n }) {
    if (BASE.live) return await rpc('kapli_mod_staff_chat', { p_user_id: uid, p_id: id || null, p_at: at, p_up: up, p_limit: n }) || [];
    let s = client.from('kapli_chat').select('id, user_id, nickname, body, created_at'); if (uid) s = s.eq('user_id', uid); else s = up ? (id ? s.gte('id', id) : s.gte('created_at', at)) : (id ? s.lt('id', id) : s.lt('created_at', at));
    const { data, error } = await s.order('id', { ascending: up }).limit(n); if (error) throw error; return data || [];
  }
  // what was said in the common chat around a message; the server shows the chat of the last three days, private messages stay private
  function chatAround(c, redraw) {
    const ev = c.ev || {}, x = c.raw, ok = c.src === 'q' && x.source === 'chat' && (c.chat || c.doubt); let rows = null, err = '', n = 6, all = false;
    const id = Number(ev.message_id || (c.chat ? x.source_id : 0)) || 0, at = ev.message_created_at || ev.submitted_at || x.created_at;
    const load = async () => {
      try {
        const [a, b] = await Promise.all([chatRows({ id, at, up: false, n }), chatRows({ id, at, up: true, n: n + 1 })]);
        all = a.length < n && b.length < n + 1; rows = [...a.reverse(), ...b];
      } catch (e) { err = errText(e); }
      redraw();
    };
    if (ok) load();
    return { ok, id, rows: () => rows || [], ready: () => !ok || rows || err, more: () => { n = 20; return load(); }, html: (L, can) => !ok ? (x.source === 'dm' ? '<small>Переписка вокруг личного сообщения не показывается: она видна только её участникам.</small>' : '') : err ? `<small>Переписку загрузить не вышло. ${esc(err)}</small>` : !rows ? '<small>Загружаем разговор…</small>' : !rows.some(r => r.id !== id) ? `<small>${Date.now() - new Date(at) > 2592e5 ? 'Разговора вокруг уже нет: чат хранится 3 дня.' : 'Рядом в чате никто не писал.'}</small>` :
      `<div class="tk">${rows.map(r => { const i = L.findIndex(p => p.uid === r.user_id), hit = r.id === id, t = new Date(r.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); return i < 0 ? `<p class="o"><small>${esc(r.nickname)} · ${t}, писал рядом</small><span>${esc(r.body)}</span></p>` : `<${can ? `button data-do="who" data-v="${esc(r.user_id)}"` : 'p'} class="p${i % 6}${i % 2 ? ' r' : ''}${hit ? ' hit' : ''}"><small><b>${esc(r.nickname)}</b> · ${t}${hit ? ` · <b>${c.doubt ? 'это сообщение на проверке' : 'на это пожаловались'}</b>` : ''}</small><span>${esc(r.body)}</span></${can ? 'button' : 'p'}>`; }).join('')}</div>${n < 20 && !all ? '<button class="link" data-do="more">Показать больше</button>' : ''}` };
  }
  // who takes part in a complaint: the one it is about, those who complained and wrote there, and those added by hand; the rest only wrote nearby
  function people(c, talk, added) {
    const L = [{ uid: c.uid, nick: c.nick, why: c.doubt ? 'Автор сообщения' : 'На это сообщение жалоба' }], R = talk.rows(), x = c.raw, ev = c.ev, names = new Set([...c.reports.map(r => r.reporter_nickname), ev.first_reporter_nickname, ev.reporter_nickname].filter(Boolean));
    if (c.match) L[0].why = 'Жалоба на этого игрока';
    const put = (uid, nick, why) => { if (uid && !L.some(p => p.uid === uid)) L.push({ uid, nick: nick || 'Игрок', why }); };
    if (!talk.ok) put(x.reporter_user_id, ev.reporter_nickname || ev.first_reporter_nickname || c.reports[0]?.reporter_nickname, 'Автор жалобы');
    R.forEach(r => { if (r.user_id && (r.user_id === x.reporter_user_id || names.has(r.nickname))) put(r.user_id, r.nickname, 'Автор жалобы'); });
    R.forEach(r => { if (added.has(r.user_id)) put(r.user_id, r.nickname, 'Участвует в ссоре'); });
    const near = []; R.forEach(r => { if (r.user_id && !L.some(p => p.uid === r.user_id) && !near.some(p => p.uid === r.user_id)) near.push({ uid: r.user_id, nick: r.nickname }); });
    return { L: L.filter(p => p.uid), near };
  }
  // sanctions, warnings and the number of a player, asked once for an open case
  const dossier = async uid => { const [s, w, p] = await Promise.all([rpc('kapli_mod_admin_sanctions', { p_user_id: uid }).catch(() => null), rpc('kapli_mod_admin_warnings', { p_user_id: uid }).catch(() => []), rpc('kapli_mod_admin_find_players', { p_query: uid }).catch(() => [])]); return { s, w: w || [], no: (p || [])[0]?.public_id }; };
  const pastText = (d, skip) => { if (!d) return 'смотрим…'; if (!d.s) return 'история недоступна'; const L = d.s.filter(x => x.id !== skip), a = history1(L), w = d.w.length ? cnt(d.w.length, 'письмо', 'письма', 'писем') : ''; return L.length ? [a, w].filter(Boolean).join(', ') : w || 'чисто'; };
  const loadNotes = uid => uid ? rpc('kapli_mod_admin_notes', { p_user_id: uid }).catch(() => null) : Promise.resolve(null);
  const handOver = c => { const kind = c.src === 'q' ? 'queue' : 'appeal'; return to => async note => { const ok = await rpc('kapli_mod_admin_release_case', { p_kind: kind, p_id: c.id, p_to_admin: to, p_note: note }); if (ok === false) { closeAll(); await loadCases(); toast('Дело уже закрыто или его ведёт коллега', true); return; } await finish(to ? 'Дело передано администратору' : 'Дело снова в «Новых»'); }; };
  const passUp = c => ask({ title: 'Передать администратору', text: 'Дело уйдёт от тебя. Взять его сможет только администратор, он увидит твоё пояснение.', field: 'Почему передаёшь', need: true, tpl: 'handover', ok: 'Передать', go: handOver(c)(true) });
  function release(c) {
    const mine = isMine(c), go = handOver(c);
    const back = () => ask({ title: 'Вернуть в новые?', text: mine ? 'Дело сможет взять любой сотрудник. Игроки об этом не узнают.' : `Дело сейчас ведёт ${esc(c.whoNick || 'коллега')}. Оно вернётся в «Новые», и его сможет взять любой.`, field: 'Что важно знать следующему', ok: 'Вернуть в новые', go: go(false) });
    if (admin) { back(); return; }
    sheet(() => ({ title: 'Передать или вернуть', body: `<button class="li" data-do="up">${tile('badge', 'k-look')}<span class="g"><b>Передать администратору</b><small>Нужен бан, срок больше дня или случай спорный</small></span><span class="go">${I('go')}</span></button><button class="li" data-do="down">${tile('cases', 'k-ease')}<span class="g"><b>Вернуть в новые</b><small>Нет времени или дело о твоём друге</small></span><span class="go">${I('go')}</span></button>`,
      on: { up: () => passUp(c), down: back } }));
  }
  function caseSheet(key) {
    if (/^[rg]/.test(key)) { const c = findCase(key); if (c) recSheet(c); return; }
    if (job?.c?.key === key) { toast('По этому делу уже отправляется наказание'); return; }
    let past = null, notes = []; const added = new Set(), files = new Map(), c0 = findCase(key); if (!c0) return; if (stack.at(-2)?.key === key) { closeSheet(); return; }   // we came to the player from this very case
    const talk = chatAround(c0, () => s.draw()), box = admin && c0.src === 'a' && c0.status === 'accepted' ? coinBox('appeal', c0.id, () => { if (s.open) s.draw(); }) : null;
    const need = L => L.forEach(p => { if (!files.has(p.uid)) { files.set(p.uid, null); dossier(p.uid).then(d => { files.set(p.uid, d); if (s.open) { s.draw(); stack.forEach(z => z.q === key && z.draw()); } }); } });
    const chipOf = p => { const v = verdicts(key)[p.uid]; return v ? pill(v.t, v.x == null ? 'good' : 'bad') : pill('Решить', 'warn'); };
    const who = uid => { const c = findCase(key) || c0, P = people(c, talk, added), p = P.L.find(z => z.uid === uid) || P.near.find(z => z.uid === uid); if (!p) return; if (uid === me.id) { toast('Это ты. Решать по себе нельзя: передай дело коллеге', true); return; } if (!P.L.includes(p)) added.add(uid);
      const code = c.ev.reason_category || c.reports[0]?.reason_category; judge(uid, p.nick, { q: c, file: files.get(uid), cause: uid === c.uid ? T.causeOf[code] : '', i: P.L.includes(p) ? P.L.indexOf(p) : P.L.length, redraw: () => { if (s.open) s.draw(); } }); };
    // more than two: a low sheet with everybody
    const crowd = () => { const z = sheet(() => { const P = people(findCase(key) || c0, talk, added); need(P.L); return { low: true, title: 'Участники: ' + P.L.length, body: P.L.map((p, i) => `<button class="row p${i % 6}" data-do="who" data-v="${esc(p.uid)}">${ava(p.nick)}<span class="g"><b>${esc(p.nick)}</b><small>${p.why}. Раньше: ${pastText(files.get(p.uid))}</small></span>${chipOf(p)}</button>`).join('') + P.near.map(p => `<button class="row o" data-do="add" data-v="${esc(p.uid)}"><span class="g"><b>${esc(p.nick)}</b><small>Писал рядом, в ссоре не участвует</small></span><span class="link">Добавить</span></button>`).join(''), on: { who, add: v => { added.add(v); z.draw(); s.draw(); } } }; }); z.q = key; };
    const s = sheet(() => {
      const c = findCase(key) || c0, mine = isMine(c), own = c.uid === me.id, x = c.raw, can = mine && !own && !c.result, P = c.src === 'q' ? people(c, talk, added) : null;
      if (P) need(P.L);
      let body = P && P.L.length ? (P.L.length > 2 ? `<button class="bar8" data-do="crowd"><span class="st">${P.L.slice(0, 4).map(p => ava(p.nick)).join('')}</span><span class="g"><b>Участники: ${P.L.length}</b><small>${can ? `Решено по ${P.L.filter(p => verdicts(key)[p.uid]).length} из ${P.L.length}` : P.L.map(p => esc(p.nick)).join(', ')}</small></span><span class="go">${I('go')}</span></button>` :
        `<div class="pp${P.L.length > 1 ? ' two' : ''}">${P.L.map((p, i) => `<button class="pc p${i}" data-do="${can ? 'who' : 'player'}" data-v="${esc(p.uid)}"><span class="r">${ava(p.nick)}<b>${esc(p.nick)}</b></span><small>${p.why}</small><small>Раньше: ${pastText(files.get(p.uid))}</small>${can ? chipOf(p) : ''}</button>`).join('')}</div>`) + (P.near.length && P.L.length < 3 ? `<button class="link" data-do="crowd">Рядом писали ещё ${P.near.length}. Добавить в дело</button>` : '') : `<button class="li" data-do="player" data-v="${esc(c.uid || '')}" ${c.uid ? '' : 'disabled'}>${ava(c.nick)}<span class="g"><b>${esc(c.nick)}</b><small>${past ? 'Раньше: ' + history1(past.filter(p => !(c.src === 'a' && p.id === x.sanction_id))) : past === null ? 'Смотрим историю…' : 'История недоступна'}</small></span><span class="go">${I('go')}</span></button>`;
      const rp = past && c.src === 'e' && !c.result ? repeats(past) : [];
      if (rp.length) body += `<p class="note rep">${I('log')}<span><b>Уже наказывали.</b> За ${T.repeatDays} дней: ${history1(rp)}. Последнее: ${esc(rp[0].reason)}, ${ago(rp[0].created_at)}.</span></p>`;
      const mark = c.result ? null : markOf(c);
      if (mark && (mark.note || mark.for_admin)) body += `<p class="note adv">${I('send')}<span><b>${esc(mark.by_nickname || 'Сотрудник')} ${mark.for_admin ? 'передаёт администратору' : 'вернул(а) дело'}.</b> ${esc(mark.note)}</span></p>`;
      if (notes.length) body += `<p class="note info">${I('book')}<span><b>Заметка:</b> ${esc(notes[0].body)}${notes.length > 1 ? ` <small>и ещё ${notes.length - 1} в карточке игрока</small>` : ''}</span></p>`;
      if (own) body += `<p class="card err">Это дело о тебе. Его должен решить коллега.</p>`;
      if (c.src === 'q') {
        const ev = c.ev;
        const inTalk = talk.rows().some(r => r.id === talk.id);
        if (c.chat || c.doubt || c.dm) body += `<div class="block"><h3>${inTalk ? 'Разговор' : c.chat ? 'Сообщение в общем чате' : x.source === 'dm' ? 'Личное сообщение' + (ev.recipient_nickname ? ' для ' + esc(ev.recipient_nickname) : '') : 'Сообщение в общем чате'}, ${date(ev.message_created_at || ev.submitted_at || x.created_at)}</h3>${inTalk ? '' : `<p class="quote">${esc(c.said)}</p>`}${(Array.isArray(ev.more) ? ev.more : []).map(m => `<p class="quote">${esc(m.body)}</p>`).join('')}${talk.html(P.L, can)}${can ? `<p class="note adv">${I('scales')}<span><b>${talk.ok && P.L.length > 1 ? 'Посмотри, кто начал.' : P.L.length > 1 ? 'Реши по каждому.' : 'Прочитай и реши.'}</b> Нажми на ник, чтобы решить.</span></p>` : ''}</div>`;
        else if (c.said) body += `<div class="block"><h3>В чём дело</h3><p class="quote">${esc(c.said)}</p></div>`;
        if (c.doubt) body += after('Никто не жаловался. Автоматическая проверка нашла похожую на нарушение фразу' + (ev.matched_phrase ? ` «${esc(ev.matched_phrase)}»` : '') + '. Реши, было ли это нарушением по смыслу.');
        if (c.reports.length) body += `<div class="block"><h3>Кто и почему пожаловался</h3>${c.reports.map(r => `<div class="card"><span class="row"><b class="g">${esc(r.reporter_nickname || 'Игрок')}</b><small>${ago(r.reported_at)}</small></span><span>${esc(T.reasons[r.reason_category] || T.reasons.other)}${r.reason_details ? ': ' + esc(r.reason_details) : ''}</span></div>`).join('')}</div>`;
        else if (c.chat) body += dl([['Пожаловался', esc(ev.first_reporter_nickname || 'Игрок')], ['Причина', esc(ev.report_reason || 'не указана')]]);
        if (c.match) body += `<div class="block"><h3>Матч</h3>${dl([['Пожаловался', esc(ev.reporter_nickname || 'Игрок')], ['Режим', esc(T.modes[ev.match_mode] || ev.match_mode || '—')], ['Когда', date(ev.match_created_at)]])}</div>${admin && ev.match_id ? `<button class="b" data-do="match" data-v="${esc(ev.match_id)}">${I('pad')}Как шёл этот матч</button>` : ''}` + after('Оба игрока точно были в этом матче: это проверил сервер. Само нарушение — слова игрока.');
        body += `<details><summary>${T.severity[c.level]}: почему так</summary><div><p>${esc(x.severity_reason || 'Оценки нет.')}</p><small>Оценка ${c.weight} из 100 помогает выбрать, с чего начать. Она не доказывает вину.</small></div></details>`;
      } else if (c.src === 'a') {
        const sn = past && past.find(p => p.id === x.sanction_id), ev = sn && Array.isArray(sn.evidence) ? sn.evidence : [];
        body += `<div class="block"><h3>Что пишет игрок</h3><p class="quote">${esc(x.body)}</p></div><div class="block"><h3>За что наказан</h3>${dl([['Наказание', sn ? nameOf(sn) : T.kinds[x.sanction_kind]], ['Срок', x.ends_at ? 'до ' + date(x.ends_at) : 'навсегда'], ['Причина', esc(x.sanction_reason)], ['Кто выдал', sn ? byWhom(sn) : ''], ['Когда', sn ? date(sn.created_at) : ''], ['Состояние', sn && !active(sn) ? until(sn) : '']])}${ev.map(v => `<p class="quote" style="border-color:var(--red)">${esc(v.body_snapshot || 'Пустое сообщение')}</p>`).join('')}${sn && !ev.length ? '<small>Сообщение, за которое выдано наказание, не сохранилось.</small>' : ''}</div>`;
      } else {
        const sg = c.ev.signals && typeof c.ev.signals === 'object' ? Object.entries(c.ev.signals) : [], sm = Array.isArray(c.ev.samples) ? c.ev.samples : [];
        if (c.said) body += `<div class="block"><h3>Что заметила система</h3><p class="quote">${esc(c.said)}</p></div>`;
        body += after(c.sure ? 'Это данные сервера матча, им можно доверять. Но ошибка связи тоже может выглядеть странно: проверь ход матча.' : 'Это сигнал с устройства игрока. Его можно подделать, поэтому наказывать только по нему нельзя.');
        body += dl([['Режим', esc(T.modes[x.match_mode] || x.match_mode || '')], ['Когда', date(x.created_at)]]);
        if (sg.length) body += `<details><summary>Цифры проверки</summary><div>${dl(sg.map(([k, v]) => [esc(({ max_speed: 'Наибольшая скорость', limit: 'Допустимо' })[k] || k.replaceAll('_', ' ')), esc(v)]))}</div></details>`;
        if (x.match_id) body += `<button class="b" data-do="match" data-v="${esc(x.match_id)}">${I('pad')}Как шёл этот матч</button>`;
        if (sm.length) body += `<details><summary>Замеры сервера, последние ${Math.min(12, sm.length)}</summary><div><table><tr><th>Время</th><th>Масса</th><th>Скорость</th></tr>${sm.slice(-12).map(m => `<tr><td>${m.elapsed_ms != null ? clock(m.elapsed_ms / 1000) : '—'}</td><td>${num(m.mass)}</td><td>${esc(m.max_cell_speed ?? '—')}</td></tr>`).join('')}</table></div></details>`;
      }
      if (c.result) body += `<div class="card info"><b>${c.result[0]}</b>${c.whoNick ? `<span>Решил: ${esc(c.whoNick)}</span>` : ''}${x.resolution || x.review_note ? `<span>${esc(x.resolution || x.review_note)}</span>` : ''}</div>`;
      else if (!mine && !isNew(c)) body += `<p class="card info">Дело ведёт ${esc(c.whoNick || 'коллега')}.</p>`;
      if (box) body += box.html();
      body += tech({ дело: c.key, игрок: c.uid, ...(c.ev || {}) });
      const lock = c.src === 'a' && !admin && (c.ban || (past || []).some(p => p.id === x.sanction_id && !mayLift(p)));
      let foot = '';
      if (!own && isNew(c)) foot = '<button class="b main wide" data-do="take">Взять в работу</button>';
      else if (!own && mine) foot = c.src === 'q' ? `<button class="b main wide" data-do="close">Закрыть дело</button>`
        : c.src === 'a' ? (lock ? after(c.ban ? 'Снять бан может только администратор. Ты можешь оставить его в силе.' : 'Этот мут выдал администратор, снять его может только он. Ты можешь оставить мут в силе.') : '') + `<div class="${lock ? '' : 'two'}">${lock ? '' : '<button class="b good" data-do="free">Снять наказание</button>'}<button class="b ${lock ? 'wide' : ''}" data-do="keep">Оставить в силе</button></div>`
        : '<div class="two"><button class="b bad" data-do="punish">Подтвердилось</button><button class="b" data-do="clear">Не подтвердилось</button></div>';
      if (hand && c.src !== 'e' && c.status === 'in_review' && !own && (mine || admin)) foot += `<button class="link center" data-do="release">${I('send')}${mine ? (admin ? 'Вернуть в новые' : 'Передать или вернуть') : 'Забрать у коллеги и вернуть в новые'}</button>`;
      return { title: esc(c.kind), body, foot, on: { coins: () => box.give(), release: () => release(c), more: () => talk.more(), player: v => playerSheet(v, c.nick), match: v => matchSheet(v), take: async () => { closeSheet(); await take(c); }, who, crowd, close: () => { if (!verdicts(key)[c.uid] && c.uid) { toast(`Сначала реши по игроку ${c.nick}`, true); who(c.uid); return; } return closeCase(c, P.L); }, free: () => decideAppeal(c, true), keep: () => decideAppeal(c, false), clear: () => clearEvent(c),
        punish: () => judge(c.uid, c.nick, { c, cause: 'Читы доказаны' }) } };
    });
    s.key = key; s.fresh = uid => files.delete(uid); if (box) box.load();
    if (c0.uid) loadNotes(c0.uid).then(x => { notes = x || []; if (notes.length) s.draw(); });
    if (c0.uid) rpc('kapli_mod_admin_sanctions', { p_user_id: c0.uid }).then(r => { past = r || []; }, () => { past = undefined; }).then(() => s.draw());
    else past = [];
  }

  // ---------- a sanction ----------
  const stepName = x => x === 0 ? 'Письмо' : x === -1 ? 'Бан навсегда' : (x > 0 ? 'Мут на ' : 'Бан на ') + dur(Math.abs(x));
  // one decision about one player: the reason first, then one big button with the term by the memo, the rest beside it. x is a step: see T.levels
  function judge(uid, nick, o = {}) {
    if (!uid) { toast('Профиль игрока не найден, наказать нельзя', true); return; }
    if (uid === me.id) { toast('Наказать самого себя нельзя', true); return; }
    const c = o.c || o.q, st = { cause: o.cause || '', more: false, other: false, lock: false, open: false, ban: 0, text: '' }; let file = o.file || null;
    if (st.cause && !T.causes.find(z => z[0] === st.cause)[2]) st.more = true;
    const calc = () => {
      const lv = levelOf(st.cause); if (!lv || !file?.s) return null;
      const S = T.levels[lv].s, n = before([...file.s, ...file.w], lv), i = Math.min(n, 2), step = S[i], top = admin ? 43200 : 1440;
      const soft = admin ? 0 : i ? S[i - 1] : lv < 3 ? 0 : step;   // one step softer at most; the administrator is free
      return { lv, n, step, soft, top, may: admin || (step >= 0 && step <= 1440), warn: lv !== 4 && step !== 0 && soft === 0, terms: lv === 4 && !admin || soft < 0 ? [] : T.terms.filter(m => m !== step && m >= soft && m <= top && (admin || step < 0 || m < step)) };
    };
    const act = async x => {
      const text = st.text.trim(), k = calc(); if (x < 0 && text.length < 3) { st.ban = x; s.draw(); toast('Напиши, почему бан: хотя бы 3 знака', true); s.el.querySelector('[name=text]')?.focus(); return; }
      if (c && !await stillMine(c)) return;
      const name = low(stepName(x)), j = { uid, nick, name, x, c: o.c, q: o.q?.key, qc: o.q, cause: st.cause, text, reason: [st.cause, text].filter(Boolean).join(': '), kind: x === 0 ? 'warn' : x === -1 ? 'ban' : x > 0 ? 'mute' : 'temp_ban', min: x > 0 || x < -1 ? Math.abs(x) : null, open: x < 0 && (k.step >= 0 || (x === -1 && k.step !== -1)), done: o.done };
      if (o.q) { if (job) await sendJob(); setVerdict(o.q.key, uid, { t: stepName(x), x, wait: true }); }
      if (o.c) closeAll(); else closeSheet();
      await queueJob(j); stack.forEach(z => z.draw());
    };
    const B = (x, t, sub, cls = '') => `<button class="${cls}" data-do="act" data-v="${x}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`;
    const s = sheet(() => {
      const k = calc(), now = (file?.s || []).filter(active), C = T.causes.filter(z => z[2] || st.more), v = o.q && verdicts(o.q.key)[uid], up = hand && c && c.src !== 'e' && !admin;
      const pass = (t, sub) => up ? `<button class="m" data-do="up">${t}<small>${sub}</small></button>` : `<button class="m" disabled>${t}<small>${sub}</small></button>`;
      let act2 = '';
      if (!st.cause) act2 = '<button class="m" disabled>Сначала выбери причину</button>';
      else if (!file) act2 = '<button class="m" disabled>Смотрим историю…</button>';
      else if (!k) act2 = '<button class="m" disabled>История не загрузилась<small>закрой окно и открой снова</small></button>';
      else {
        const ban = k.step < 0, free = admin && (ban || st.open), B7 = ban ? k.step : -10080;
        act2 = k.may ? B(k.step, k.step === 0 ? 'Предупредить письмом' : stepName(k.step), 'по памятке', ban ? 'm red' : 'm') : pass('Передать администратору', `по памятке: ${low(stepName(k.step))}`);
        if (k.warn) act2 += B(0, 'Предупредить', 'только письмо');
        if (k.terms.length) act2 += `<button class="${k.warn ? '' : 'all'}" data-do="other" aria-expanded="${st.other}">Другой срок<small>${admin ? 'до 30 дней' : 'мягче на ступень'}</small></button>`;
        if (st.other) act2 += `<div class="chips third all">${k.terms.map(m => `<button data-do="act" data-v="${m}">${dur(m)}</button>`).join('')}</div>`;
        if (!ban) act2 += `<button class="k" data-do="lock" aria-expanded="${st.lock}">${I(st.open ? 'ban' : 'lock')}Бан<small>${st.open ? 'замок открыт' : 'закрыт для этого случая'}</small></button>`;
        if (st.lock && !st.open) act2 += `<div class="ti"><b>Почему бан закрыт.</b> ${esc(st.cause)}, ${k.n + 1}-й раз: бан здесь слишком строгий. ${admin ? '<button data-do="open">Открыть замок</button>' : up ? 'Думаешь иначе? <button data-do="up">Передать администратору</button>' : ''}</div>`;
        if (free && (st.open || k.step === -10080)) act2 += `<div class="chips half all">${[1440, 4320, 10080].filter(m => -m !== k.step).map(m => `<button data-do="act" data-v="${-m}">Бан на ${dur(m)}</button>`).join('')}${st.open ? '<button data-do="act" data-v="-1">Навсегда</button>' : ''}</div>`;
        if (free && k.step === -10080 && !st.open) act2 += `<button class="k" data-do="open">${I('lock')}Бан навсегда<small>закрыт, нажми, чтобы открыть</small></button>`;
      }
      const wantBan = k && admin && (k.step < 0 || st.open);
      return { low: true, title: esc(nick),
        body: `<p class="small">${file?.no ? `№ ${esc(file.no)} <button class="link in1" data-do="copy">скопировать</button> ` : ''}Раньше: ${pastText(file)}. <button class="link in1" data-do="card">Карточка</button></p>` + idleNote() +
          (now.length ? `<p class="note info">${I('info')}<span>Уже действует: ${now.map(n => low(nowTill(n))).join(', ')}. Новый срок пойдёт с этой минуты.</span></p>` : '') +
          (v ? `<p class="note good">${I('ok')}<span>Уже решено: ${low(v.t)}. ${v.x == null ? 'Можно передумать.' : 'Второе наказание добавится к первому.'}</span></p>` : '') +
          `<h3 class="n"><i>1</i>За что</h3><div class="chips">${C.map(([t]) => `<button data-do="cause" data-v="${t}" aria-pressed="${st.cause === t}">${t}</button>`).join('')}${st.more ? '' : '<button data-do="more">Ещё…</button>'}</div>` +
          (k ? `<div class="lv l${Math.min(k.lv, 5)}"><b>${k.lv < 5 ? T.levels[k.lv].n + ' нарушение' : T.levels[k.lv].n}, ${k.n + 1}-й раз${k.n ? ` за ${T.levels[k.lv].days} дней` : ''}</b></div>` : '') +
          (st.cause ? `<label class="f">${wantBan ? '<b>Напиши, почему бан</b>' : 'Пояснение, его увидит игрок (можно не писать)'}<input name="text" maxlength="300" value="${esc(st.text)}"></label>` : '') +
          `<h3 class="n"><i>2</i>Что делаем</h3><div class="ac">${act2}${o.q && !(v && v.x != null && !v.wait) ? '<button class="all" data-do="clean">Не виноват<small>причина не нужна</small></button>' : ''}</div><small>После нажатия есть 10 секунд, чтобы отменить.</small>`,
        on: { act: x => act(Number(x)), cause: x => { st.cause = x; st.other = st.lock = st.open = false; s.draw(); }, more: () => { st.more = true; s.draw(); }, other: () => { st.other = !st.other; s.draw(); }, lock: () => { st.lock = !st.lock; s.draw(); }, open: () => { st.open = true; s.draw(); s.el.querySelector('[name=text]').focus(); },
          up: () => passUp(c), card: () => playerSheet(uid, nick), copy: async () => { try { await navigator.clipboard.writeText(String(file.no)); toast('Номер скопирован'); } catch (_) { toast('Не получилось скопировать', true); } },
          clean: async () => { if (job?.q === o.q.key && job.uid === uid) { dropJob(); keepJob(''); } setVerdict(o.q.key, uid, { t: 'Не виноват', x: null }); closeSheet(); stack.forEach(z => z.draw()); } } };
    });
    s.input = (n, v) => { st[n] = v; }; if (o.q) s.q = o.q.key;
    if (!file) dossier(uid).then(d => { file = d; if (s.open) s.draw(); });
  }
  // A sanction waits here for ten seconds before it goes to the server: the game asks for sanctions every ten seconds,
  // so one taken back later would already have been seen by the player and written to the log.
  const WAIT = 10; let job = null, jobTimer = 0;
  const jobBox = html => { const el = $('job'); el.innerHTML = html; el.hidden = !html; };
  const keepJob = t => { try { t ? localStorage.setItem(BASE.job, t) : localStorage.removeItem(BASE.job); } catch (_) {} };
  async function queueJob(j) {
    if (job) await sendJob();
    job = { ...j, left: WAIT }; keepJob(`${j.nick}: ${j.name}`);
    jobBox(`<span><b>${esc(j.nick)}: ${esc(j.name)}</b><small aria-hidden="true">Отправим через <i id="jobLeft">${WAIT}</i> с</small></span><button data-do="undo">Отменить</button>`);
    $('toast').hidden = true; clearInterval(jobTimer); jobTimer = setInterval(() => { if (!job) return; job.left--; const n = $('jobLeft'); if (n) n.textContent = Math.max(0, job.left); if (job.left <= 0) sendJob(); }, 1000);
    draw();
  }
  const dropJob = () => { clearInterval(jobTimer); const j = job; job = null; jobBox(''); return j; };
  function undoJob() { const j = dropJob(); if (!j) return; keepJob(''); if (j.q) setVerdict(j.q, j.uid); draw(); stack.forEach(z => z.draw()); toast('Отменено. Игрок ничего не узнает'); if (j.c && !stack.length) caseSheet(j.c.key); }
  async function sendJob() {
    const j = dropJob(); if (!j) return; let letter = true; const c = j.c, fail = t => { if (j.q) setVerdict(j.q, j.uid); draw(); stack.forEach(z => z.q && z.draw()); stack[0]?.draw(); toast(`${j.nick}: ${t}`, true); };
    try {
      if ((c || j.qc) && !await openMine(c || j.qc)) { keepJob(''); await loadCases(); fail('наказание не отправлено. Дело уже закрыто или его ведёт коллега'); return; }
      try { await rpc('kapli_mod_admin_judge', { p_user_id: j.uid, p_kind: j.kind, p_minutes: j.min, p_cause: j.cause, p_text: j.text, p_open: j.open }); }
      catch (e) { if (!missing(e)) throw e; if (j.kind === 'warn') letter = false; else await rpc('kapli_mod_admin_set_sanction', { p_user_id: j.uid, p_kind: j.kind, p_minutes: j.min, p_reason: j.reason }); }   // before file 075
      keepJob('');
    } catch (e) { keepJob(''); fail('наказание не отправлено. ' + errText(e)); return; }
    if (j.q) { setVerdict(j.q, j.uid, { t: letter ? stepName(j.x) : 'Без письма', x: j.x }); stack.forEach(z => z.fresh?.(j.uid)); stack.forEach(z => z.draw()); toast(letter ? `${j.nick}: ${j.name}. Отправлено` : `${j.nick}: нарушение отмечено, но письмо не ушло. Письма заработают после файла 075`, !letter); return; }
    let closed = true;
    if (c) try { const ok = c.src === 'q' ? await rpc('kapli_mod_admin_resolve_queue', { p_queue_id: c.id, p_status: 'resolved', p_note: j.text }) : await rpc('kapli_mod_admin_review_event', { p_event_id: c.id, p_status: 'confirmed', p_note: j.reason }); closed = ok !== false; } catch (_) { closed = false; }
    if (!me) return; await refreshAll(); if (j.done) j.done();
    closed ? toast(`${j.nick}: ${j.name}. ${c ? 'Дело закрыто' : 'Отправлено'}`) : toast(`${j.nick}: ${j.name}, но дело не закрылось. Закрой его как «Нарушение без наказания»: второй раз наказывать не нужно`, true);
  }

  // ---------- a player ----------
  const answerOf = c => String(c.raw.resolution || c.raw.review_note || '').trim();
  const pastCase = c => `<button class="card case" style="--c:${c.color}" data-do="case" data-v="${c.key}"><span class="row"><b class="g">${esc(c.kind)}</b><small>${ago(c.at)}</small></span><span class="said">${esc(c.said)}</span><span class="row">${c.result ? pill(...c.result) : pill('Не решена', 'warn')}<small class="g">${c.whoNick ? (c.result ? 'Решил: ' : 'Ведёт: ') + esc(c.whoNick) : ''}</small><span class="go">${I('go')}</span></span>${c.result && answerOf(c) ? `<small class="ans">Ответ: ${esc(answerOf(c))}</small>` : ''}</button>`;
  // 1. the player's own words in the common chat; the server keeps and shows three days, private messages are not here
  function chatOf(uid, redraw) {
    let rows = null, err = '', n = 5;
    const load = async () => { try { rows = await chatRows({ uid, n: n + 1 }); err = ''; } catch (e) { err = errText(e); } redraw(); };
    load();
    return { more: () => { n = 50; return load(); }, html: () => { const L = (rows || []).slice(0, n); let day = '';
      return `<div class="block"><h3>Писал в общий чат за 3 дня</h3>${err ? `<small>Сообщения загрузить не вышло. ${esc(err)}</small>` : !rows ? '<small>Загружаем сообщения…</small>' : !L.length ? '<small>За это время ничего не писал.</small>' : `<div class="words">${L.map(m => { const t = new Date(m.created_at), dd = t.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }), h = dd === day ? '' : `<small class="d">${day = dd}</small>`; return h + `<p><small>${t.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</small><span>${esc(m.body)}</span></p>`; }).join('')}</div>${rows.length > n ? (n < 50 ? '<button class="link" data-do="moreChat">Показать больше</button>' : '<small>Показаны последние 50.</small>') : ''}`}</div>`; } };
  }
  function playerSheet(uid, nick) {
    if (!uid) return; const d = {}, words = chatOf(uid, () => s.draw());
    const load = () => Promise.allSettled([rpc('kapli_mod_admin_find_players', { p_query: uid }), rpc('kapli_mod_admin_sanctions', { p_user_id: uid }), rpc('kapli_mod_admin_queue', { p_status: 'all' }), rpc('kapli_mod_staff_appeals', { p_status: 'all' }), admin ? rpc('kapli_mod_admin_list_moderators') : Promise.resolve([]), loadNotes(uid)])
      .then(r => { const v = i => r[i].status === 'fulfilled' ? r[i].value || [] : null; d.p = (v(0) || [])[0]; d.s = v(1); d.q = (v(2) || []).filter(x => x.reported_user_id === uid).map(fromQueue); d.a = (v(3) || []).filter(x => x.user_id === uid).map(fromAppeal); [...d.q, ...d.a].forEach(c => side.set(c.key, c)); d.mod = (v(4) || []).some(m => m.user_id === uid); d.n = v(5) && r[5].value; d.ok = true; d.err = r.find(x => x.status === 'rejected')?.reason; s.draw(); });
    const s = sheet(() => {
      const name = d.p?.nickname || nick || 'Игрок', now = (d.s || []).filter(active), self = uid === me.id;
      const body = !d.ok ? wait : (d.err ? `<p class="card err">${esc(errText(d.err))}</p>` : '') +
        `<div class="who">${ava(name, 'big')}<div><b>${esc(name)}</b><small>Номер ${esc(d.p?.public_id ?? '—')}${d.mod ? ' · модератор' : ''}</small>${d.p?.created_at ? `<small>В игре с ${new Date(d.p.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</small>` : ''}</div></div>` +
        (now.length ? now.map(n => `<p class="note rep">${I(n.kind === 'mute' ? 'mute' : 'ban')}<span><b>${nowTill(n)}</b><br>${esc(n.reason)}</span></p>`).join('') : `<p class="note good">${I('ok')}<span>Сейчас не наказан</span></p>`) +
        `<div class="stats">${[[d.s ? d.s.filter(x => x.kind === 'mute').length : '—', 'мут', 'мута', 'мутов'], [d.s ? d.s.filter(x => x.kind !== 'mute').length : '—', 'бан', 'бана', 'банов'], [d.q.length, 'жалоба', 'жалобы', 'жалоб']].map(([n, ...w]) => `<div><b>${n}</b><small>${plural(Number(n) || 0, ...w)}</small></div>`).join('')}</div>` +
        (d.n && !(self && !admin) ? `<div class="block"><h3>Заметки сотрудников</h3>${d.n.map(x => `<div class="card"><span class="note-b">${esc(x.body)}</span><span class="row"><small class="g">${esc(x.author_nickname || 'Сотрудник')}, ${ago(x.created_at)}</small>${x.mine || admin ? `<button class="link" data-do="delNote" data-soft data-v="${x.id}">Удалить</button>` : ''}</span></div>`).join('')}${self ? '' : `<button class="b" data-do="addNote">${d.n.length ? 'Добавить заметку' : 'Написать заметку'}</button>`}</div>` : '') +
        words.html() +
        (d.s?.length ? `<div class="block"><h3>Наказания</h3>${d.s.map(sanctionLi).join('')}</div>` : '') +
        (d.q.length ? `<div class="block"><h3>Жалобы на игрока</h3>${d.q.map(pastCase).join('')}</div>` : '') +
        (d.a.length ? `<div class="block"><h3>Апелляции</h3>${d.a.map(pastCase).join('')}</div>` : '') +
        (admin && !self ? `<button class="link" data-do="role">${d.mod ? 'Снять роль модератора' : 'Назначить модератором'}</button>` : '') + tech('UUID: ' + uid);
      return { title: 'Карточка игрока', body, foot: d.ok && !self ? '<button class="b bad wide" data-do="punish">Наказать</button>' : '',
        on: { moreChat: () => words.more(), addNote: () => ask({ title: 'Заметка об игроке', text: 'Заметку видят только сотрудники. Пиши факты, без личных оценок.', field: 'Что запомнить', need: true, tpl: 'note', ok: 'Сохранить', go: async t => { await rpc('kapli_mod_admin_add_note', { p_user_id: uid, p_body: t }); toast('Заметка сохранена'); load(); } }),
          delNote: v => ask({ title: 'Удалить заметку?', text: 'Её больше никто не увидит, вернуть будет нельзя.', ok: 'Удалить', cls: 'bad', go: async () => { const ok = await rpc('kapli_mod_admin_delete_note', { p_id: Number(v) }); toast(ok ? 'Заметка удалена' : 'Заметки уже нет'); load(); } }),
          punish: () => judge(uid, name, { done: load }), sanction: v => { const x = d.s.find(y => String(y.id) === v); if (x) sanctionSheet(x, name, load); }, role: () => role(uid, name, !d.mod, load) } };
    });
    load();
  }
  const role = (uid, name, on, then) => ask({ title: on ? 'Назначить модератором?' : 'Снять роль?', ok: on ? 'Назначить' : 'Снять роль', cls: on ? 'main' : 'bad', text: on ? `${esc(name)} получит доступ к этой панели: сможет разбирать жалобы и апелляции, выдавать и снимать муты. Баны и настройки останутся у администратора.` : `${esc(name)} больше не сможет войти в панель. Уже принятые решения останутся.`,
    go: async () => { await rpc('kapli_mod_admin_set_moderator', { p_user_id: uid, p_on: on }); toast(on ? 'Модератор назначен' : 'Роль снята'); if (then) then(); } });

  // ---------- section «Игроки» ----------
  async function loadPlayers() {
    try {
      const [a, b] = await Promise.all([rpc('kapli_mod_admin_sanctions', { p_user_id: null }), admin ? rpc('kapli_mod_admin_banned_players') : []]), ids = new Set((a || []).map(x => x.id));
      players = [...(a || []), ...(b || []).filter(x => !ids.has(x.id))];   // the common list is cut at 200, the list of bans is complete
    } catch (e) { players = []; toast(errText(e), true); }
    if (tab === 'players') draw();
  }
  function playersHtml() {
    const L = (players || []).filter(active), M = L.filter(s => s.kind === 'mute'), B = L.filter(s => s.kind !== 'mute'), list = pview === 'mute' ? M : B;
    const item = s => `<button class="li" data-do="player" data-v="${esc(s.user_id)}" data-n="${esc(s.nickname || '')}">${ava(s.nickname)}<span class="g"><b>${esc(s.nickname || 'Без профиля')}</b><small>${esc(s.reason)}</small></span>${pill(s.kind === 'ban' ? 'навсегда' : 'ещё ' + span(Math.max(1, Math.ceil((new Date(s.ends_at) - Date.now()) / 60000))), 'bad')}</button>`;
    return `<form id="find" class="row" style="margin-bottom:14px"><input name="q" class="g" type="search" enterkeyhint="search" placeholder="Ник или номер" aria-label="Ник или номер игрока" value="${esc(query)}"><button class="b main" type="submit">Найти</button></form>` +
      (found ? `<div class="list">${found.length ? found.map(p => `<button class="li" data-do="player" data-v="${esc(p.user_id)}" data-n="${esc(p.nickname)}">${ava(p.nickname)}<span class="g"><b>${esc(p.nickname)}</b><small>Номер ${esc(p.public_id)}</small></span><span class="go">${I('go')}</span></button>`).join('') : '<p class="card">Никого не нашли. Проверь ник или введи номер из профиля игрока.</p>'}<button class="link" data-do="clear">Очистить поиск</button></div>`
        : `<h3 style="margin-bottom:8px">Наказаны сейчас</h3><div class="seg">${[['mute', 'Муты', M], ['now', 'Баны', B]].map(([k, t, a]) => `<button data-do="pview" data-v="${k}" aria-pressed="${(pview === 'mute') === (k === 'mute')}">${t}${a.length ? `<b>${a.length}</b>` : ''}</button>`).join('')}</div>` + (!players ? wait : list.length ? `<div class="list">${list.map(item).join('')}</div>` : empty(pview === 'mute' ? 'Мутов нет' : 'Банов нет', 'Чтобы открыть карточку игрока, найди его по нику.')));
  }
  async function search(q) {
    query = q.trim(); if (query.length < 2) { toast('Введи хотя бы 2 знака', true); return; }
    found = await rpc('kapli_mod_admin_find_players', { p_query: query }) || []; draw();
  }

  // ---------- section «Журнал» ----------
  async function loadLog() { try { const [a, b] = await Promise.all([rpc('kapli_mod_admin_actions'), rpc('kapli_mod_admin_sanctions', { p_user_id: null }).catch(() => [])]); log = a || []; const by = new Map((b || []).map(s => [String(s.id), s])), seen = new Set(); log.forEach(x => { const k = String(x.sanction_id), s = by.get(k); if (!s || /revoked/.test(x.action) || seen.has(k)) return; seen.add(k); x.term = term(s, x.created_at); }); } catch (e) { log = []; toast(errText(e), true); } if (tab === 'log') draw(); }
  // the days are folded, the same punishments of one player by one person are one line; a number above is a filter
  const LK = { mute: ['Муты', 'mute', 'k-high', 'мут', 'мута', 'мутов'], ban: ['Баны', 'ban', 'k-critical', 'бан', 'бана', 'банов'], warn: ['Письма', 'hand', 'k-good', 'письмо', 'письма', 'писем'], off: ['Снято', 'yes', 'k-good', 'снято', 'снято', 'снято'], coin: ['Монеты', 'coin', 'k-prize', 'выдача монет', 'выдачи монет', 'выдач монет'], talk: ['Общение', 'chat', 'k-good', 'правка', 'правки', 'правок'] };
  const logOf = x => x.action === 'warned' ? 'warn' : x.action === 'coins_given' ? 'coin' : /^talk_/.test(x.action) ? 'talk' : /revoked/.test(x.action) ? 'off' : x.sanction_kind === 'mute' ? 'mute' : 'ban', logFrom = () => (log || []).filter(x => logView === 'all' || (logView === 'arbiter') === (x.actor_role === 'arbiter')), logFull = () => (log || []).length >= 200;
  const logWho = x => x.actor_role === 'arbiter' ? 'Арбитр чата' : x.actor_nickname || 'Сотрудник', logDay = v => new Date(v).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', ''), logTime = v => new Date(v).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const logVerb = x => { const k = logOf(x), n = { mute: 'мут', temp_ban: 'бан на срок', ban: 'бан навсегда' }[x.sanction_kind] || 'наказание'; return k === 'warn' ? 'Предупреждение письмом' : k === 'coin' ? 'Выданы монеты' : k === 'talk' ? (x.action === 'talk_opened' ? 'Общение открыто' : 'Общение закрыто') : k === 'off' ? `Снят ${n}${x.action === 'appeal_sanction_revoked' ? ' по апелляции' : ''}` : x.term ? `${x.sanction_kind === 'mute' ? 'Мут' : 'Бан'} на ${x.term}` : n[0].toUpperCase() + n.slice(1); };
  const logSum = l => Object.keys(LK).map(k => [k, l.filter(x => logOf(x) === k).length]).filter(a => a[1]).map(([k, n]) => cnt(n, ...LK[k].slice(3))).join(', ');
  const low = t => /^[А-ЯЁ][а-яё]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
  function logRows(day, l, all) {
    const G = new Map(); l.forEach(x => { const k = [x.target_user_id || x.target_nickname, logOf(x), x.action, x.actor_role, x.actor_nickname].join('|'); G.has(k) ? G.get(k).push(x) : G.set(k, [x]); });
    const A = [...G], more = 'm' + day, cut = !all && !logOpen[more] && A.length > 6 ? 5 : A.length;
    const row = ([k, a]) => { const x = a[0], n = a.length, key = 'g' + day + k, on = n > 1 && (logOpen[key] ?? false), [, ic, c] = LK[logOf(x)], why = [...new Set(a.map(q => q.reason).filter(Boolean))].join(', '), go = `data-do="player" data-v="${esc(x.target_user_id || '')}" data-n="${esc(x.target_nickname || '')}"`;
      return `<button class="li lg1" ${n > 1 ? `data-do="lopen" data-v="${esc(key)}" aria-expanded="${on}"` : go}>${tile(ic, c)}<span class="g"><b>${esc(x.target_nickname || 'Игрок без профиля')}${n > 1 ? ` <span class="xn" aria-label="${n} раз">×${n}</span>` : ''}</b><small>${n > 1 ? LK[logOf(x)][0] : logVerb(x)}${why ? ': ' + esc(low(why)) : ''} · ${esc(logWho(x))}</small></span><small class="when">${logTime(x.created_at)}</small></button>` +
        (on ? `<div class="each">${a.map(q => `<p><b>${logTime(q.created_at)}</b><span>${logVerb(q)}${q.reason ? ': ' + esc(low(q.reason)) : ''}</span></p>`).join('')}${x.target_user_id ? `<button class="link" ${go}>Открыть карточку игрока${I('go')}</button>` : ''}</div>` : ''); };
    return A.slice(0, cut).map(row).join('') + (cut < A.length ? `<button class="link more1" data-do="lopen" data-v="${esc(more)}">Ещё ${A.length - cut}</button>` : '');
  }
  function logList() {
    if (!log) return wait; const q = logQ.trim().toLowerCase(), has = x => !q || [x.target_nickname, logWho(x), x.reason].some(t => String(t || '').toLowerCase().includes(q)), base = logFrom(), L = base.filter(x => (!logKind || logOf(x) === logKind) && has(x));
    const since = Date.now() - 7 * 864e5, last = log.at(-1), part = logFull() && last && new Date(last.created_at) > since, week = part ? base : base.filter(x => new Date(x.created_at) > since);
    const top = log.length ? `<h3 class="day">${part ? 'Последние 200 записей' : 'За 7 дней'}</h3><div class="sum1">${Object.entries(LK).filter(([k]) => (k !== 'coin' || admin) && k !== 'talk' || base.some(x => logOf(x) === k)).map(([k, [t, ic, c]]) => `<button data-do="lkind" data-v="${k}" aria-pressed="${logKind === k}">${tile(ic, c)}<b>${week.filter(x => logOf(x) === k).length}</b><small>${t}</small></button>`).join('')}</div>` : '';
    const days = new Map(); L.forEach(x => { const d = logDay(x.created_at); days.has(d) ? days.get(d).push(x) : days.set(d, [x]); });
    const D = [...days], today = logDay(Date.now()), yest = logDay(Date.now() - 864e5), year = ' ' + new Date().getFullYear(), show = q || logAll || D.length < 6 ? D.length : 4;
    const one = ([d, l], i) => { const key = 'd' + d, on = !!q || (logOpen[key] ?? !i); return `<div class="group day1"><button class="li dh" data-do="lopen" data-v="${esc(key)}" aria-expanded="${on}"><span class="g"><b>${d === today ? 'Сегодня' : d === yest ? 'Вчера' : d.replace(year, '')}</b><small>${logSum(l)}</small></span>${I(on ? 'up' : 'dn')}</button>${on ? logRows(d, l, !!q) : ''}</div>`; };
    return top + (D.length ? D.slice(0, show).map(one).join('') + (show < D.length ? `<button class="b wide" data-do="lall">Раньше: ещё ${cnt(D.length - show, 'день', 'дня', 'дней')}</button>` : '') + (logFull() ? after('В журнале видны последние 200 записей. Более старые наказания есть в карточке игрока.') : '')
      : q ? empty('Ничего не нашли', 'Поиск идёт по нику, сотруднику и причине в последних 200 записях.') : logKind ? empty('Таких записей нет', 'Нажми на число ещё раз, чтобы увидеть всё.') : empty('Записей нет', 'Здесь видно, кто и кого наказал или простил.'));
  }
  function logHtml() {
    const seg = [['all', 'Все'], ['staff', 'Сотрудники'], ['arbiter', 'Арбитр чата']].map(([k, t]) => `<button data-do="lview" data-v="${k}" aria-pressed="${logView === k}">${t}</button>`).join('');
    return `<label class="search">${I('find')}<input id="logq" name="logq" type="search" enterkeyhint="search" placeholder="Игрок, сотрудник или причина" aria-label="Поиск по журналу" value="${esc(logQ)}"></label><div class="seg">${seg}</div><div id="loglist">${logList()}</div>`;
  }

  // ---------- section «Ещё» ----------
  let installEvent = null;
  function moreHtml() {
    const li = (ic, k, t, sub, c = '') => `<button class="li" data-do="${k}">${tile(ic, c && 'k-' + c)}<span class="g"><b>${t}</b><small>${sub}</small></span><span class="go">${I('go')}</span></button>`;
    return `<div class="who me">${ava(myNick || me.email)}<div><b>${esc(myNick || me.email || '')}</b><small class="role">${I(admin ? 'crown' : 'badge')}${admin ? 'Администратор' : 'Модератор'}</small></div></div><h3 class="day">Помощь</h3><div class="group">` + li('book', 'memo', 'Памятка модератора', 'Как разбирать дела и какой срок выбрать', 'ease') + li('study', admin ? 'train' : 'school', 'Обучение', admin ? 'Выдуманные жалобы, обращение и «Забыл пароль»' : schoolDone() ? 'Пройдено. Можно повторить' : 'Пять выдуманных жалоб для тренировки', 'good') + li('key', 'rights', 'Кто что может и видит', 'Права и доступ к данным игроков', 'prize') + '</div><h3 class="day">Управление</h3><div class="group">' +
      (admin ? li('chart', 'stats', 'Статистика', 'Игроки, жалобы, наказания, работа команды', 'look') + li('badge', 'mods', 'Модераторы', 'Список, назначить, снять', 'talk') + (BASE.live ? '' : li('pad', 'matches', 'Матчи вдвоём', 'Как шёл бой по данным сервера', 'critical')) : li('chart', 'stats', 'Моя статистика', 'Сколько дел закрыто и как быстро', 'look')) + li('gear', 'settings', 'Настройки', admin ? 'Срок автоматического мута, срочность дел' : 'Посмотреть, менять может администратор') +
      '</div><h3 class="day">Приложение</h3><div class="group">' + li('bell', 'alerts', 'Уведомления', 'Звук, вибрация, сообщения на телефон', 'high') + (installEvent ? li('down', 'install', 'Установить на телефон', 'Панель откроется как приложение', 'ease') : '') + li('out', 'logout', 'Выйти', 'Игра останется открытой в своём аккаунте') + '</div><h3 class="day" id="lookh">Оформление</h3><div class="seg look" role="group" aria-labelledby="lookh">' +
      [['dark', 'Тёмная'], ['calm', 'Светлая']].map(([k, t]) => `<button data-do="look" data-v="${k}" aria-pressed="${(k === 'calm') === document.documentElement.classList.contains('calm')}">${t}</button>`).join('') + '</div>';
  }
  const memoLevels = () => `<div class="mt">${Object.entries(T.levels).map(([k, l]) => `<div class="lv l${Math.min(k, 5)}"><b>${l.n}</b><small>${l.t}</small><small><b>${l.s.filter((x, i) => !i || x !== l.s[i - 1]).map((x, i) => i ? low(stepName(x)) : stepName(x)).join(' → ')}</b></small></div>`).join('')}</div>`;
  const memoBody = () => `<div class="block">${T.memo.steps.map(([a, b], i) => `<div class="step"><i>${i + 1}</i><div><b>${a}</b><p class="small">${b}</p></div></div>`).join('')}</div><div class="block"><h2>Что за что</h2>${memoLevels()}<p class="small">Стрелка: первый, второй и третий раз. Лёгкие и средние помним 30 дней, остальные 90. Короткие муты Арбитра чата не считаются. Смягчить можно на одну ступень, строже решает администратор.</p></div>` +
    after('Мат и флуд ловит Арбитр чата: он сам выдаёт короткий мут, и с каждым нарушением за день срок растёт.') + `<div class="block"><h2>Чего не делать</h2>${T.memo.never.map(x => `<p class="card">${x}</p>`).join('')}</div>`;
  const memoSheet = first => sheet(() => ({ title: 'Памятка модератора', body: (first ? '<p>Прочитай перед первым делом. Потом памятка всегда лежит в разделе «Ещё».</p>' : '') + memoBody(), foot: '<button class="b main wide" data-do="back">Понятно</button>' }));
  const duties = (h, L) => `<table class="rights"><tr><th>${h}</th><th>Модератор</th><th>Админ</th></tr>${L.map(([t, a, b]) => `<tr><td>${t}</td>${[a, b].map(v => `<td class="${v ? 'y' : 'n'}">${I(v ? 'yes' : 'nope')}<span class="sr">${v ? 'Да' : 'Нет'}</span></td>`).join('')}</tr>`).join('')}</table>`;
  const rightsSheet = () => sheet(() => ({ title: 'Кто что может и видит', body: `<div class="block">${duties('Может', T.rights)}</div><div class="block">${duties('Видит в панели', T.sees)}</div>` + after('То же написано игрокам в политике конфиденциальности. Скрытое закрыто и на сервере, а не только в панели.') + after('<b>Арбитр чата</b> — программа: сама находит мат и флуд и выдаёт короткий мут.<br><b>Арбитр Суда</b> — система: сама пишет игрокам о твоих решениях. Сообщение видно в игре 48 часов.<br><b>Помощник поддержки</b> — система: сама пишет «принято», «проверяем», «исправлено», «закрыто». Решает администратор.<br><b>Поддержка HUGIN</b> — подпись под ответом, который администратор написал своими словами.<br><b>Хранитель аккаунтов</b> — программа: пишет игроку по заявке «Забыл пароль». Решает администратор, пароль не видит никто.') }));
  function modsSheet() {
    let L = null, err = ''; const load = () => rpc('kapli_mod_admin_list_moderators').then(r => { L = r || []; }, e => { err = errText(e); }).then(() => s.draw());
    const s = sheet(() => ({ title: 'Модераторы', body: (err ? `<p class="card err">${esc(err)}</p>` : !L ? wait : L.length ? L.map(m => `<button class="li" data-do="player" data-v="${esc(m.user_id)}" data-n="${esc(m.nickname || '')}">${I('shield')}<span class="g"><b>${esc(m.nickname || 'Без профиля')}</b><small>Назначен ${date(m.granted_at)}</small></span><span class="go">${I('go')}</span></button>`).join('') : '<p>Модераторов пока нет.</p>') + after('Чтобы назначить модератора, найди его в разделе «Игроки», открой карточку и нажми «Назначить модератором» внизу. Там же роль снимается.'), foot: '<button class="b main wide" data-do="goPlayers">Найти игрока</button>', on: { goPlayers: () => { closeAll(); go('players'); $('app').querySelector('input').focus(); } } }));
    load();
  }
  // ---------- «Учебные дела»: nothing here reaches the server ----------
  // «Обучение»: the made-up complaints for everybody, the made-up requests only for the administrator, as the real ones
  function trainSheet() {
    const s = sheet(() => ({ title: 'Обучение', body: `<p class="small">Игроки выдуманы, в базу ничего не уходит. Нажимай любые кнопки.</p><h3 class="day">Жалобы</h3><button class="li" data-do="school">${tile('study', 'k-good')}<span class="g"><b>Учебные дела</b><small>${cnt(T.school.length, 'выдуманная жалоба', 'выдуманные жалобы', 'выдуманных жалоб')}</small></span>${schoolDone() ? pill('Пройдены', 'good') : ''}<span class="go">${I('go')}</span></button><h3 class="day">Обращения</h3><div class="list">${askCard(demoSup = demoSup || newDemoSup()) + askCard(demo = demo || newDemo())}</div>` }));
    s.demo = true;
  }
  const schoolDone = () => { try { return !!localStorage.kapliAdminSchool; } catch (_) { return false; } };
  function schoolSheet() {
    const L = T.school, base = { punish: 'Наказать', soft: 'Предупредить письмом', no: 'Нарушения нет', admin: 'Передать администратору' }; let i = 0, picked = '', right = 0;
    const s = sheet(() => {
      if (i >= L.length) return { title: 'Учебные дела', body: `<div class="empty">${I('ok')}<b>Верно ${right} из ${L.length}</b><span>${right === L.length ? 'Всё верно. Можно браться за настоящие дела.' : 'Перечитай памятку и попробуй ещё раз.'}</span></div>`, foot: `<button class="b main wide" data-do="${right === L.length ? 'back' : 'again'}">${right === L.length ? 'Готово' : 'Пройти ещё раз'}</button>${right === L.length ? '' : '<button class="b wide" data-do="memo">Открыть памятку</button>'}`, on: { again: () => { i = right = 0; s.draw(); } } };
      const q = L[i], ok = q.right.includes(picked), names = q.names || base;
      return { title: `Учебное дело ${i + 1} из ${L.length}`,
        body: `<p class="small">Игроки выдуманы. Никто не получит ни уведомлений, ни наказаний.</p><div class="li">${ava(q.nick)}<span class="g"><b>${esc(q.nick)}</b><small>${esc(q.past)}</small></span></div><div class="block"><h3>${esc(q.why)}</h3><div class="talk">${q.talk.map(([n, t, it]) => `<p class="${it ? 'it' : n === q.nick ? 'his' : ''}"><small>${esc(n)}</small><span>${esc(t)}</span></p>`).join('')}</div></div>` +
          (picked ? `<p class="note ${ok ? 'good' : 'rep'}" id="verdict">${I(ok ? 'ok' : 'info')}<span><b>${ok ? 'Верно.' : 'Лучше иначе: ' + names[q.right[0]].toLowerCase() + '.'}</b> ${esc(q.say)}</span></p>` : ''),
        foot: picked ? `<button class="b main wide" data-do="next">${i + 1 < L.length ? 'Следующее дело' : 'Итог'}</button>` : `<div class="two">${Object.entries(names).map(([k, t]) => `<button class="b" data-do="pick" data-v="${k}">${t}</button>`).join('')}</div>`,
        on: { pick: v => { picked = v; if (q.right.includes(v)) right++; s.draw(); s.el.querySelector('#verdict').scrollIntoView({ block: 'nearest' }); }, next: () => { i++; picked = ''; if (i >= L.length && right === L.length) { try { localStorage.kapliAdminSchool = 1; } catch (_) {} draw(); stack.forEach(x => x.demo && x.draw()); } s.draw(); s.el.querySelector('.in').scrollTop = 0; } } };
    });
  }

  // ---------- «Уведомления» ----------
  const conf = k => { try { return localStorage.getItem('kapliAdmin' + k) !== '0'; } catch (_) { return true; } };
  let audio = null;
  const wake = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (_) {} };
  document.addEventListener('pointerdown', wake, { once: true }); document.addEventListener('keydown', wake, { once: true });   // browsers allow sound only after a touch
  function signal() {
    if (conf('Buzz')) try { navigator.vibrate?.([120, 80, 120]); } catch (_) {}
    if (conf('Sound') && audio?.state === 'running') [[660, 0], [880, .16]].forEach(([f, t]) => { const o = audio.createOscillator(), g = audio.createGain(), a = audio.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(.2, a + .02); g.gain.exponentialRampToValueAtTime(.0001, a + .3); o.connect(g).connect(audio.destination); o.start(a); o.stop(a + .32); });
  }
  const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('no_worker')), 5000))]);
  const pushSub = async () => { const reg = canPush() && await navigator.serviceWorker.getRegistration(); return reg ? reg.pushManager.getSubscription() : null; };
  const sender = async action => { const { data, error } = await client.functions.invoke('mod-push', { body: { action } }); if (error) throw new Error('push_sender'); return data; };
  async function pushOn() {
    const { key } = await sender('key'); if (await Notification.requestPermission() !== 'granted') throw new Error('push_denied');
    const reg = await worker(), raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)); let sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe();
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    try { await rpc('kapli_mod_push_subscribe', { p_endpoint: sub.endpoint }); } catch (e) { await sub.unsubscribe(); throw e; }
  }
  async function pushOff() { const sub = await pushSub(); if (!sub) return; await rpc('kapli_mod_push_unsubscribe', { p_endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
  const pushSync = () => { pushSub().then(sub => sub && rpc('kapli_mod_push_subscribe', { p_endpoint: sub.endpoint })).catch(() => {}); };   // the phone keeps its address, the server may have lost it
  function alertsSheet() {
    let on = null; const look = () => pushSub().then(x => { on = !!x; }, () => { on = false; }).then(() => s.draw());
    const sw = (k, t, sub) => `<button class="li" role="switch" aria-checked="${conf(k)}" data-do="flip" data-v="${k}"><span class="g"><b>${t}</b><small>${sub}</small></span><span class="switch"></span></button>`;
    const s = sheet(() => ({ title: 'Уведомления', body: `<div class="block"><h2>Пока панель открыта</h2>${sw('Sound', 'Звук', 'Два коротких сигнала, когда пришло новое дело')}${navigator.vibrate ? sw('Buzz', 'Вибрация', 'Работает на телефонах с Android') : ''}<button class="b" data-do="try">Проверить</button></div><div class="block"><h2>Когда панель закрыта</h2>` +
      (!canPush() ? after('Этот браузер не умеет получать уведомления. На iPhone сначала добавь панель на экран «Домой» и открой её оттуда.') : Notification.permission === 'denied' ? after('Уведомления запрещены в настройках браузера. Разреши их для этого сайта и вернись сюда.') : on === null ? '<p class="small">Проверяем…</p>' :
        `<p class="note ${on ? 'good' : 'info'}">${I(on ? 'ok' : 'bell')}<span>${on ? 'Этот телефон получает уведомления о новых делах.' : 'Телефон сообщит о новом деле, даже если панель закрыта. Ников и текста жалоб в уведомлении нет.'}</span></p>${on ? '<button class="b" data-do="test">Прислать пробное</button><button class="b" data-do="off">Выключить на этом телефоне</button>' : '<button class="b main" data-do="on">Включить на этом телефоне</button>'}`) + '</div>',
      on: { flip: v => { try { localStorage.setItem('kapliAdmin' + v, conf(v) ? '0' : '1'); } catch (_) {} s.draw(); }, try: () => { wake(); setTimeout(signal, 80); toast(conf('Sound') || conf('Buzz') ? 'Так панель сообщит о новом деле' : 'Звук и вибрация выключены'); }, on: async () => { await pushOn(); await look(); toast('Уведомления включены'); }, off: async () => { await pushOff(); await look(); toast('Уведомления выключены'); },
        test: async () => { const r = await sender('test'); toast(r?.sent ? 'Отправили. Сверни панель, уведомление придёт за несколько секунд' : 'Не дошло. Выключи и включи уведомления заново', !r?.sent); } } }));
    look();
  }

  // ---------- «Статистика» ----------
  const mins = m => m === null || m === undefined ? '—' : m < 1 ? 'меньше минуты' : m < 90 ? cnt(Math.round(m), 'минута', 'минуты', 'минут') : m < 2880 ? cnt(Math.round(m / 60), 'час', 'часа', 'часов') : cnt(Math.round(m / 1440), 'день', 'дня', 'дней');
  function statsSheet() {
    let d = null, h = null, m = null, err = '', n = 7, off = false; const at = { active: null, new: null };
    const helpLoad = want => { if (admin) rpc('kapli_coins_admin_stats', { p_days: want }).then(r => { if (want === n) { m = r; s.draw(); } }, () => {}); if (admin) rpc('kapli_support_admin_stats', { p_days: want }).then(r => r, e => /PGRST202|could not find the function/i.test(String(e?.code) + ' ' + String(e?.message)) ? 'off' : errText(e)).then(r => { if (want === n) { h = r; s.draw(); } }); };
    const load = () => { d = h = m = null; err = ''; s.draw(); const want = n; helpLoad(want); return rpc('kapli_mod_admin_stats', { p_days: n }).then(r => { if (want === n) d = r; }, e => { off = /PGRST202|could not find the function/i.test(String(e?.code) + ' ' + String(e?.message)); err = off ? 'off' : errText(e); }).then(() => s.draw()); };
    const tile = (v, t, sub) => `<div><b>${v}</b><small>${t}</small>${sub ? `<small class="sub">${sub}</small>` : ''}</div>`;
    const was = (now, before) => before === undefined || before === null ? '' : `до этого ${num(before)}`;
    const day = v => new Date(v + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    // one row of columns, one colour; a tap on a column says its day and number
    const columns = (k, title, D) => {
      const seen = D.filter(x => x[k] !== null), max = Math.max(1, ...seen.map(x => x[k])), i = at[k] === null ? D.length - 1 : at[k], x = D[i];
      return `<div class="card plot"><div class="row"><b class="g">${title}</b><span class="read">${i === D.length - 1 ? 'сегодня' : day(x.day)}: <b>${x[k] === null ? 'нет данных' : num(x[k])}</b></span></div><div class="cols" style="--n:${D.length}"><span class="max">${num(max)}</span>${D.map((q, j) => `<button data-do="col" data-v="${k}|${j}" aria-pressed="${j === i}" aria-label="${day(q.day)}: ${q[k] === null ? 'нет данных' : q[k]}"><i style="height:${q[k] ? Math.max(3, q[k] / max * 100) : 0}%"></i></button>`).join('')}</div><div class="row axis"><small class="g">${day(D[0].day)}</small><small>сегодня</small></div></div>`;
    };
    const bars = (title, L) => { if (!L.length) return ''; const max = Math.max(...L.map(x => x[1])); return `<div class="card"><b>${title}</b>${L.map(([t, v]) => `<div class="bar"><span>${esc(t)}</span><b>${num(v)}</b><i style="width:${v / max * 100}%"></i></div>`).join('')}</div>`; };
    const person = x => `<div class="card"><div class="row">${ava(x.nickname)}<span class="g two-l"><b class="nick">${esc(x.nickname)}</b><small>${{ admin: 'Администратор', moderator: 'Модератор' }[x.role] || 'Больше не в команде'}</small></span></div><div class="stats">${tile(num(x.cases + x.appeals), 'закрыто дел')}${tile(mins(x.minutes), 'решает дело')}${tile(num(x.in_work), 'в работе')}</div><p class="small">Наказания: ${history0(x)}.${x.overturned ? ` <b class="warn-t">Снято по апелляции: ${x.overturned}</b>` : x.mutes + x.bans ? ' По апелляции ничего не снято.' : ''}</p></div>`;
    const history0 = x => [x.mutes && cnt(x.mutes, 'мут', 'мута', 'мутов'), x.bans && cnt(x.bans, 'бан', 'бана', 'банов')].filter(Boolean).join(', ') || 'не было';
    // requests to the support and «Забыл пароль»: a separate function of the base (052), the administrator only
    const help = () => {
      const top = '<div class="block"><h2>Обращения</h2>';
      if (!h) return top + wait + '</div>';
      if (typeof h === 'string') return top + (h === 'off' ? `<p class="note info">${I('info')}<span>${BASE.live ? 'Числа появятся после выпуска 2.10.0.' : 'Числа появятся, когда в тестовой базе будет файл 052.'}</span></p>` : `<p class="card err">${esc(h)}</p>`) + '</div>';
      const u = h.support, w = h.pass, k = u.topics, wn = u.waiting + w.waiting;
      return top + (wn ? `<p class="note ${u.oldest && Date.now() - new Date(u.oldest) > 864e5 ? 'rep' : 'info'}">${I('log')}<span><b>${cnt(wn, 'игрок ждёт', 'игрока ждут', 'игроков ждут')} ответа.</b>${u.oldest ? ` Дольше всего: ${ago(u.oldest)}.` : ''}</span></p>` : `<p class="note good">${I('ok')}<span>Все обращения с ответом</span></p>`) +
        `<div class="stats">${tile(num(u.received), 'пришло', was(u.received, u.received_before))}${tile(num(k.bug), 'про ошибки')}${tile(num(u.closed), 'закрыты')}</div>${dl([['Сейчас проверяешь', num(u.checking)], ['Обычно до ответа', mins(u.minutes)]])}` +
        bars('О чём пишут', [...['bug', 'login', 'reward', 'other'].map(x => [T.support[x][0], k[x]]), ['Забыл пароль', w.received]].filter(x => x[1]).sort((a, b) => b[1] - a[1])) +
        `<h2>Забыл пароль</h2><div class="stats">${tile(num(w.received), 'заявок', was(w.received, w.received_before))}${tile(num(w.done), 'пароль изменён')}${tile(num(w.denied), 'отказов')}</div>${m ? `<h2>Компенсации</h2><div class="stats">${tile(num(m.count), 'выдано раз')}${tile(num(m.sum) + ' ◆', 'всего монет')}${tile(num(m.waiting), 'не забрали')}</div>` : ''}</div>`;
    };
    const all = () => {
      const p = d.players, c = d.cases, z = d.sanctions, a = d.appeals, D = d.daily || [], names = { auto: 'Автоматическая проверка' };
      const table = `<details><summary>Числа по дням</summary><div><table><tr><th>День</th><th>Заходили</th><th>Новые</th></tr>${[...D].reverse().map(x => `<tr><td>${day(x.day)}</td><td>${x.active === null ? '—' : num(x.active)}</td><td>${num(x.new)}</td></tr>`).join('')}</table></div></details>`;
      return `<div class="block"><h2>Игроки</h2><div class="live"><i></i><b>${num(p.online)}</b><span>${plural(p.online, 'играет', 'играют', 'играют')} сейчас</span></div><div class="stats">${tile(num(p.day), 'за 24 часа')}${tile(num(p.week), 'за 7 дней')}${tile(num(p.month), 'за 30 дней')}</div>${columns('active', 'Заходили в игру', D)}${columns('new', 'Новые аккаунты', D)}${dl([['Новых за период', `${num(p.new)}, ${was(p.new, p.new_before)}`], ['Всего аккаунтов', num(p.total)]])}${p.since && D.some(x => x.active === null) ? `<p class="small">Посещения по дням записываются с ${day(p.since).replace(/\.$/, '')}.</p>` : ''}${table}<p class="small">Считаются только игроки, вошедшие в аккаунт. Гостей сервер не видит.</p></div>` +
        `<div class="block"><h2>Жалобы</h2>${c.waiting ? `<p class="note ${Date.now() - new Date(c.oldest) > 864e5 ? 'rep' : 'info'}">${I('log')}<span><b>${cnt(c.waiting, 'дело ждёт', 'дела ждут', 'дел ждут')} решения.</b> Самое старое пришло ${ago(c.oldest)}.</span></p>` : `<p class="note good">${I('ok')}<span>Новых дел без ответа нет</span></p>`}<div class="stats">${tile(num(c.received), 'пришло', was(c.received, c.received_before))}${tile(num(c.confirmed), 'подтвердились')}${tile(num(c.dismissed), 'отклонены')}</div>${dl([['Сейчас в работе', num(c.in_work)], ['Обычно до решения', mins(c.minutes)], ['Апелляции', `${num(a.received)}: снято ${num(a.accepted)}, оставлено ${num(a.rejected)}`]])}${bars('На что жалуются', c.reasons.map(x => [names[x.key] || T.reasons[x.key] || T.reasons.other, x.count]))}</div>` +
        help() +
        `<div class="block"><h2>Наказания</h2><div class="stats two-c">${tile(num(z.auto_mutes), 'муты Арбитра чата')}${tile(num(z.mutes), 'муты сотрудников')}${tile(num(z.temp_bans), 'баны на срок')}${tile(num(z.bans), 'баны навсегда')}</div>${bars('За что наказывают', z.reasons.map(x => [x.key, x.count]))}</div>` +
        `<div class="block"><h2>Команда</h2>${d.staff.map(person).join('')}<p class="small">Много закрытых дел — не всегда хорошо. Смотри и на то, сколько наказаний сняли по апелляции.</p></div>`;
    };
    const s = sheet(() => ({ title: admin ? 'Статистика' : 'Моя статистика', body: `<div class="seg" style="margin:0">${[[7, '7 дней'], [30, '30 дней'], [90, '90 дней']].map(([k, t]) => `<button data-do="period" data-v="${k}" aria-pressed="${n === k}">${t}</button>`).join('')}</div>` + (off ? empty('Статистика ещё не подключена', BASE.live ? 'Нужен файл 063 в основной базе.' : 'Нужно один раз запустить файл 042 в тестовой базе.') : err ? `<p class="card err">${esc(err)}</p>` : !d ? wait : d.admin ? all() : (d.staff || []).map(person).join('') + after('«Решает дело» — обычное время от «Взять в работу» до решения.')),
      on: { period: v => { n = Number(v); at.active = at.new = null; load(); }, col: v => { const [k, j] = v.split('|'); at[k] = Number(j); s.draw(); } } }));
    load();
  }
  function settingsSheet() {
    let d = null, err = ''; const F = { mute_step_minutes: 'Шаг автоматического мута, минут', severity_medium_min: '«Обычная» с', severity_high_min: '«Важная» с', severity_critical_min: '«Срочная» с' }, K = Object.keys(F), st = {};
    const load = () => rpc('kapli_mod_admin_get_settings').then(r => { d = r || {}; K.forEach((k, i) => { st[k] = String(d[k] ?? [5, 35, 60, 80][i]); }); }, e => { err = errText(e); }).then(() => s.draw());
    const s = sheet(() => {
      const can = admin && d?.editable === true, f = k => `<label class="f">${F[k]}<input name="${k}" type="number" inputmode="numeric" min="1" max="100" value="${esc(st[k])}" ${can ? '' : 'disabled'}></label>`, n = Number(st.mute_step_minutes) || 5;
      const diff = a => K.filter(k => (a.settings_before || {})[k] !== (a.settings_after || {})[k]).map(k => `${F[k]}: ${esc((a.settings_before || {})[k] ?? '—')} → ${esc((a.settings_after || {})[k] ?? '—')}`).join('<br>') || 'Без изменений';
      return { title: 'Настройки', body: err ? `<p class="card err">${esc(err)}</p>` : !d ? wait : `<div class="block"><h2>Арбитр чата</h2>${f(K[0])}<p class="small">Первое нарушение за день: ${span(n)}, второе: ${span(n * 2)}, третье: ${span(n * 3)} и так далее.</p></div><div class="block"><h2>Срочность жалоб</h2><p class="small">У каждой жалобы есть оценка от 0 до 100. Чем она выше, тем раньше дело стоит в списке.</p><div class="three">${K.slice(1).map(f).join('')}</div></div>` + (can ? after('Новые числа изменят только порядок дел. Уже выданные наказания останутся как есть.') : after('Менять настройки может только администратор.')) +
        (Array.isArray(d.audit) && d.audit.length ? `<details><summary>История изменений</summary><div>${d.audit.map(a => `<div><small>${date(a.created_at)}</small><p>${diff(a)}</p></div>`).join('')}</div></details>` : ''), foot: can ? '<button class="b main wide" data-do="save">Сохранить</button>' : '',
        on: { save: async () => { const v = K.map(k => Number(st[k])); if (v.some(x => !Number.isInteger(x)) || v[0] < 1 || v[0] > 60 || v[1] < 1 || v[1] >= v[2] || v[2] >= v[3] || v[3] > 100) { toast('Проверь числа: шаг от 1 до 60, пороги по возрастанию до 100', true); return; } await rpc('kapli_mod_admin_update_settings', { p_mute_step_minutes: v[0], p_severity_medium_min: v[1], p_severity_high_min: v[2], p_severity_critical_min: v[3] }); toast('Настройки сохранены'); await load(); loadCases(); } } };
    });
    s.input = (n, v) => { st[n] = v; }; load();
  }
  const roleNick = (m, r) => (m.players || []).find(p => p.role === r)?.nickname || 'Игрок';
  const winner = m => { const r = m.result || {}; return m.match_mode === 'territory' ? (r.winner === 'host' ? 'Победа: ' + roleNick(m, 'host') : r.winner === 'guest' ? 'Победа: ' + roleNick(m, 'guest') : 'Ничья') : r.won ? 'Команда победила' : 'Команда не дошла до конца'; };
  function matchSheet(id) {
    let m, err = '';
    const s = sheet(() => ({ title: 'Матч', body: err ? `<p class="card err">${esc(err)}</p>` : m === undefined ? wait : !m ? '<p class="card">Записи этого матча на сервере нет. Она сохраняется, только если матч дошёл до конца.</p>' : `<div class="card"><b>${esc(roleNick(m, 'host'))} ${m.match_mode === 'territory' ? 'против' : 'и'} ${esc(roleNick(m, 'guest'))}</b><span>${esc(T.modes[m.match_mode] || m.match_mode)}, ${clock(m.duration_seconds)}</span><span>${esc(winner(m))}</span><small>${date(m.started_at)}</small></div>` + after('Сервер записывает бой примерно каждые 5 секунд. Ищи резкие скачки массы между строками.') +
      (Array.isArray(m.timeline) && m.timeline.length ? `<table><tr><th>Время</th><th>${esc(roleNick(m, 'host'))}</th><th>${esc(roleNick(m, 'guest'))}</th><th>${m.match_mode === 'territory' ? 'Поле' : 'Волна'}</th></tr>${m.timeline.map(t => { const P = t.players || [], q = r => { const p = P.find(x => x.role === r) || P[r === 'host' ? 0 : 1]; return p ? num(Math.round(p.mass)) : '—'; }, z = t.modeState || {}; return `<tr><td>${clock(t.elapsedSeconds)}</td><td>${q('host')}</td><td>${q('guest')}</td><td>${m.match_mode === 'territory' ? z.share == null ? '—' : Math.round(z.share * 100) + '%' : z.wave || 0}</td></tr>`; }).join('')}</table>` : '<p>Хода боя в записи нет.</p>') + tech({ match_id: m.match_id, source: m.evidence_source, result: m.result, summary: m.summary }) }));
    rpc('kapli_mod_admin_match_evidence', { p_match_id: id, p_limit: 1 }).then(r => { m = (r || [])[0] || null; }, e => { err = errText(e); }).then(() => s.draw());
  }
  function matchesSheet() {
    let L = null, err = '';
    const s = sheet(() => ({ title: 'Матчи вдвоём', body: err ? `<p class="card err">${esc(err)}</p>` : !L ? wait : L.length ? L.map(m => `<button class="li" data-do="match" data-v="${esc(m.match_id)}"><span class="g"><b>${esc(roleNick(m, 'host'))} ${m.match_mode === 'territory' ? 'против' : 'и'} ${esc(roleNick(m, 'guest'))}</b><small>${esc(T.modes[m.match_mode] || m.match_mode)}, ${clock(m.duration_seconds)} · ${ago(m.started_at)}</small></span><span class="go">${I('go')}</span></button>`).join('') : empty('Матчей пока нет', 'Запись появится, когда двое доиграют бой через сервер.'), on: { match: matchSheet } }));
    rpc('kapli_mod_admin_match_evidence', { p_match_id: null, p_limit: 30 }).then(r => { L = r || []; }, e => { err = errText(e); }).then(() => s.draw());
  }

  // ---------- frame ----------
  const TABS = { cases: ['Дела', casesHtml], asks: ['Обращения', asksHtml], players: ['Игроки', playersHtml], log: ['Журнал', logHtml], more: ['Ещё', moreHtml] };
  let drawn = '';
  function draw() {
    if (!me) return; const [t, f] = TABS[tab], html = `<div class="top"><h1>${t}</h1>${WHERE}<button class="icon" data-do="hint" aria-label="Что на этом экране"><b aria-hidden="true">?</b></button>${tab === 'more' ? '' : `<button class="icon" data-do="refresh" aria-label="Обновить">${I('sync')}</button>`}</div>${off ? `<div class="card offline" role="status">${I('info')}<span><b>${offText()}</b><small>${gotAt ? `Дела на экране загружены в ${new Date(gotAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}, могли измениться.` : 'Дела и игроки загружаются с сервера.'} Новое придёт, когда связь вернётся.</small></span></div>` : ''}${f()}`;
    if (html === drawn && !(tab === 'log' && logQ)) return; const a = document.activeElement, typed = $('find')?.q.value, k = $('app').contains(a) ? [a.dataset.do, a.dataset.v, a.name] : null;
    $('app').innerHTML = drawn = html; if (typed !== undefined && $('find') && !found) $('find').q.value = typed;
    if (k) [...$('app').querySelectorAll('[data-do],input')].find(b => b.dataset.do === k[0] && b.dataset.v === k[1] && b.name === k[2])?.focus({ preventScroll: true });
  }
  function drawNav() {
    const d = cases ? pick('new').length + pick('mine').length : 0, q = askOf('waits').length, n = d + q, dots = { cases: d, asks: q }, keys = Object.keys(TABS).filter(k => k !== 'asks' || admin); $('nav').style.setProperty('--n', keys.length);
    $('nav').innerHTML = keys.map(k => `<button data-do="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}>${I(k)}<span>${TABS[k][0]}</span>${dots[k] ? `<span class="dot" aria-label="ждут решения: ${dots[k]}">${dots[k]}</span>` : ''}</button>`).join('');
    document.title = (n ? `(${n}) ` : '') + 'Капли 3D · Модерация'; try { n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.(); } catch (_) {}
  }
  function go(t) { tab = t; drawNav(); draw(); scrollTo(0, 0); if (t === 'cases') { loadCases(); if (view === 'done') loadDone(); } if (t === 'players') loadPlayers(); if (t === 'log') loadLog(); if (t === 'asks') { loadAsks(); if (aview === 'done') loadAsksDone(); } }
  async function refreshAll() { recentAt = 0; recOff = false; await Promise.all([loadCases(), view === 'done' && tab === 'cases' ? loadDone() : 0, tab === 'players' ? loadPlayers() : 0, tab === 'log' ? loadLog() : 0, loadAsks(), aview === 'done' && tab === 'asks' ? loadAsksDone() : 0]); }
  // «?»: what this screen is and what to press first
  const hintSheet = () => { const [a, b] = T.hints[tab]; sheet(() => ({ title: TABS[tab][0], body: `<p>${a}</p><div class="block"><h2>С чего начать</h2><p class="card">${b}</p></div>`, foot: `<button class="b main wide" data-do="back">Понятно</button>${tab === 'more' ? '' : '<button class="b wide" data-do="memo">Памятка модератора</button>'}` })); };
  const ON = {
    hint: hintSheet,
    look: v => { panelTheme(v); try { localStorage.setItem('kapliadmin:theme', v); } catch (_) {} draw(); }, tab: go, view: v => { view = v; draw(); if (v === 'done') loadDone(); }, case: caseSheet, askTake: v => askTake(v), train: trainSheet, take: v => { const c = findCase(v); return c && take(c); }, player: (v, b) => v && playerSheet(v, b.dataset.n), pview: v => { pview = v; draw(); }, lview: v => { logView = v; draw(); }, lkind: v => { logKind = logKind === v ? '' : v; draw(); }, lall: () => { logAll = true; draw(); }, lopen: (v, b) => { logOpen[v] = b.getAttribute('aria-expanded') !== 'true'; draw(); }, ctype: v => { ctype = v; draw(); }, ask: askSheet, atype: v => { atype = v; draw(); }, aview: v => { aview = v; draw(); if (v === 'done') loadAsksDone(); }, undo: undoJob, stats: statsSheet, school: schoolSheet, alerts: alertsSheet, clear: () => { found = null; query = ''; draw(); },
    refresh: async (_, b) => { b.classList.add('spin'); await refreshAll(); b.classList.remove('spin'); $('app').querySelector('.icon')?.classList.remove('spin'); if (!casesErr) toast('Обновлено'); }, back: closeSheet,
    memo: () => memoSheet(), rights: rightsSheet, mods: modsSheet, matches: matchesSheet, settings: settingsSheet, install: async () => { const e = installEvent; if (!e) return; e.prompt(); await e.userChoice; installEvent = null; draw(); },
    logout: () => ask({ title: 'Выйти из панели?', text: 'Чтобы вернуться, понадобятся почта и пароль.', ok: 'Выйти', go: async () => { await sendJob(); await pushOff().catch(() => {}); await client.auth.signOut({ scope: 'local' }); loggedOut(); } }),
  };
  addEventListener('look', () => tab === 'more' && draw());
  document.addEventListener('click', async e => {
    if (e.target === stack.at(-1)?.el && e.target.classList.contains('low')) { closeSheet(); return; }   // a tap beside a low sheet
    const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
    const top = stack.at(-1), f = (top && top.el.contains(b) && top.on[b.dataset.do]) || ON[b.dataset.do]; if (!f) return;
    let r; try { r = f(b.dataset.v, b); if (r && r.then) { b.disabled = true; await r; } } catch (err) { toast(errText(err), true); } finally { if (r && r.then) b.disabled = false; }
  });
  document.addEventListener('input', e => { if (e.target.id === 'logq') { logQ = e.target.value; $('loglist').innerHTML = logList(); return; } const s = stack.at(-1); if (s?.input && s.el.contains(e.target) && e.target.name) s.input(e.target.name, e.target.value); });
  document.addEventListener('submit', async e => { if (e.target.id !== 'find') return; e.preventDefault(); try { await search(e.target.q.value); } catch (err) { toast(errText(err), true); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) { e.preventDefault(); closeSheet(); } });

  // ---------- sign-in ----------
  function loginNote(t, bad) { const n = $('loginNote'); n.textContent = t; n.className = 'card ' + (bad ? 'err' : 'info'); n.hidden = !t; }
  function loggedOut() { clearInterval(timer); closeAll(); side.clear(); bootedFor = me = null; admin = false; myNick = drawn = ''; marks = {}; hand = true; asks = asksDone = asksKnown = null; demo = demoSup = null; atype = 'all'; asksErr = ''; asksAt = 0; if (tab === 'asks') tab = 'cases'; cases = done = known = players = found = log = null; dropJob(); recent = []; recentAt = 0; recOff = false; recSeen.clear(); logQ = logKind = ''; logOpen = {}; logAll = false; ctype = 'all'; tab = 'cases'; view = 'new'; $('app').hidden = $('nav').hidden = true; $('app').innerHTML = ''; $('login').hidden = false; try { navigator.clearAppBadge?.(); } catch (_) {} }
  async function boot(session) {
    if (!session?.user) { loggedOut(); return; }
    if (bootedFor === session.user.id) return;   // a refreshed token or a return to the tab is not a new sign-in: keep the open screen and the typed text
    bootedFor = session.user.id; loginNote('Проверяем доступ…');
    try {
      const r = await rpc('kapli_mod_my_role'); if (r !== 'admin' && r !== 'moderator') throw new Error('staff_only');
      if (bootedFor !== session.user.id) return;
      me = session.user; admin = r === 'admin'; loginNote(''); $('login').hidden = true; $('app').hidden = $('nav').hidden = false; drawNav(); draw();
      rpc('kapli_mod_admin_find_players', { p_query: me.id }).then(x => { myNick = (x || [])[0]?.nickname || ''; if (tab === 'more') draw(); }, () => {});
      await loadCases(); loadAsks(); clearInterval(timer); timer = setInterval(() => { if (document.visibilityState === 'visible') { loadCases(true); loadAsks(true); } }, 10000);
      const m = new URLSearchParams(location.search).get('match_id'); let seen = true; try { seen = localStorage[BASE.memo]; localStorage[BASE.memo] = 1; } catch (_) {}
      let lost = ''; try { lost = localStorage.getItem(BASE.job) || ''; } catch (_) {} if (lost && !job) { keepJob(''); toast(`Проверь, дошло ли наказание. ${lost}`, true); }
      pushSync(); idleSync();
      if (m && admin) matchSheet(m); else if (!seen) memoSheet(true);
    } catch (e) { bootedFor = me = null; if (netErr(e) && $('login').hidden) { noLink(); return; } $('login').hidden = false; $('app').hidden = $('nav').hidden = true; loginNote(errText(e), true); }
  }
  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; loginNote('Входим…');
    try { const { data, error } = await client.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value }); if (error) throw error; $('password').value = ''; await boot(data.session); } catch (err) { loginNote(errText(err), true); } finally { b.disabled = false; }
  });
  // the sign-in is kept on the phone: without a network it is not a reason to ask for the password again
  function noLink() { $('waitText').innerHTML = `<b>${navigator.onLine === false ? 'Нет интернета' : 'Сервер не отвечает'}</b><br>Дела и игроки загружаются с сервера. Панель откроется, когда связь вернётся.`; $('waitAgain').hidden = false; }
  client.auth.getSession().then(({ data, error }) => !data.session && netErr(error) ? noLink() : boot(data.session)).catch(loggedOut);
  client.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_OUT') loggedOut(); else if (session) setTimeout(() => boot(session), 0); });
  // leaving the panel means «send it now»: a hidden page may never get its ten seconds
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sendJob(); });
  addEventListener('pagehide', () => { sendJob(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && me) loadCases(true); });

  // the panel is an app of its own: it opens without a network and can be put on the phone
  // a new version is loaded beside the open one. Right after the start, with nothing open or typed, the page reloads itself; later it only offers: a case may be under the hands
  if ('serviceWorker' in navigator) {
    const sw = navigator.serviceWorker, had = !!sw.controller, sending = () => { try { return !!localStorage.getItem(BASE.job); } catch (_) { return false; } };
    const idle = () => !stack.length && !job && !sending() && ![...document.querySelectorAll('input, textarea')].some(i => i.value);
    sw.addEventListener('controllerchange', () => { if (!had) return; if (performance.now() < 15000 && idle()) location.reload(); else $('newver').hidden = false; });
    // a sanction on its way goes first
    $('newver').querySelector('button').onclick = async e => { e.target.disabled = true; await sendJob(); for (let i = 0; i < 40 && sending(); i++) await new Promise(k => setTimeout(k, 250)); location.reload(); };
    sw.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); })).catch(() => {});
  }
  if (navigator.onLine === false) noLink(); else setTimeout(noLink, 8000); $('waitAgain').onclick = () => location.reload();
  addEventListener('online', () => { if (me) refreshAll(); else if ($('login').hidden) location.reload(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; if (tab === 'more') draw(); });
  addEventListener('appinstalled', () => { installEvent = null; if (tab === 'more') draw(); });
})();
