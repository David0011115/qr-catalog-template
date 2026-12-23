'use strict';
{
  // The list comes from plans.js (Claude keeps it). Ideas, notes, importance and «sent» marks stay on this device until the owner pastes them into the chat.
  const { $, el, I, btn, pill, tile, block, link, sheet, ask, press, toast, toChat, choose } = KIT, P = window.PLANS, X = window.STATE, KEY = 'kapliadmin:plans', REPO = 'https://github.com/David0011115/qr-catalog-template/blob/main/';
  const NEW = () => ({ p: {}, my: {}, ideas: [], sent: {}, out: {}, at: '', draft: null }); let S = NEW(), lost = false, view = 'plan';
  const load = () => { S = NEW(); const v = P.mine(); for (const k in S) if (v[k] && (S[k] === null || typeof v[k] === typeof S[k]) && Array.isArray(v[k]) === Array.isArray(S[k])) S[k] = v[k]; if (!S.at) S.at = matchMedia('(pointer: fine)').matches ? 'pc' : 'phone'; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { lost = true; } }; load();
  const U = window.UPDATES, picked = () => { let on = {}; try { on = (JSON.parse(localStorage.getItem('kapliadmin:updates')) || {}).on || {}; } catch (e) {} return x => !!(x.lock || (on[x.id] ?? x.on)); };
  const G = P.groups, all = X.all, KNOWN = X.KNOWN, by = id => all.find(x => x.id === id);
  const ACT = { you: 'Обсудить в чате', pc: 'Начать в чате', claude: 'Поручить Claude', idea: 'Обсудить в чате' }, STAND = { you: 'Нужно твоё решение', pc: 'Вместе за компьютером', claude: 'Можно поручить', idea: 'Идея' }, SIZE = { 1: 'Быстрое', 2: 'Среднее', 3: 'Большое' }, PR = { 1: 'Потом', 2: 'Обычная', 3: 'Важное' }, ABOUT = ['Игра', 'Косметика', 'Чат', 'Панель'];
  const prio = x => S.p[x.id] || x.p || 2, note = x => (S.my[x.id] || '').trim(), busy = x => x.st === 'work' || !!S.sent[x.id], ideas = () => S.ideas.filter(q => !KNOWN.has(q.id)), sec = x => x.sec && U.items.find(y => y.id === x.sec), holds = x => { const y = sec(x); return !!y && picked()(y); };
  const day = X.day;

  // ---------- what Claude does not know yet: all of it at once, or one idea ----------
  async function tell(v) { save(); if (!await X.send(v)) return false; load(); draw(); return true; }
  // handing a thing over: it moves to «В работе»; its note goes with it
  async function give(x, say) { const n = note(x); if (!await toChat(say + (n ? `\n\nМоя заметка: ${n}` : ''))) return false; S.sent[x.id] = Date.now(); if (n) (S.out[x.id] || (S.out[x.id] = {})).n = n; save(); draw(); return true; }

  // ---------- one plan ----------
  // a big thing is split into branches; every branch goes the same way and comes out on its own
  const BRANCH = ['Решить правила', 'Показать на картинке', 'Сервер и база', 'Сделать в тестовой игре', 'Перевести', 'Проверить на телефоне', 'Выпустить'];
  const branches = x => el('div', 'tree', ...x.tree.map(([t, v, a, need, ok = []], i) => { const n = ok.length, done = n === BRANCH.length, u = el('ul'), l = el('ul', 'rows'); a.forEach(q => u.append(el('li', '', q))); BRANCH.forEach((q, j) => l.append(el('li', '', el('span', '', q), pill(ok.includes(j + 1) ? '✓ Да' : 'Ещё нет', ok.includes(j + 1) ? 'good' : ''))));
    return el('details', 'card', el('summary', '', el('i', 'num', done ? '✓' : i + 1), el('span', 'g', el('b', '', t), el('small', '', `${v}, ${done ? 'готово' : `шаги: ${n} из ${BRANCH.length}`}`))), el('div', '', u, need ? el('p', 'small', el('b', '', 'Сначала нужно: '), need) : '', l, btn('b wide', () => toChat(`Давай обсудим кланы, ветка «${t}». Предложи варианты, работу пока не начинай.`.replace('кланы', x.t.toLowerCase())), 'Обсудить эту ветку'))); }));
  const HERE = 'kapliadmin:plan', mem = v => { try { if (v === undefined) return sessionStorage.getItem(HERE); if (v) sessionStorage.setItem(HERE, v); else sessionStorage.removeItem(HERE); } catch (e) {} return null; };
  const refocus = id => document.querySelector(`[data-open="${id}"]`)?.focus({ preventScroll: true });
  const open = (x, keep) => sheet(x.t, s => {
    mem(x.id); X.saw('p:', x); const k = x.g[0], y = sec(x), h = holds(x), sent = S.sent[x.id], again = () => { s.draw(); s.h.focus(); };
    s.body.append(el('div', 'who c-' + x.g[2], tile(x.i, 1), el('div', 'g', el('b', '', x.st === 'work' ? 'В работе' : sent ? 'Отправлено' : STAND[k]), el('small', '', `${SIZE[x.z || 2]}, ${x.at === 'pc' ? 'за ПК' : 'можно с телефона'}`)), prio(x) === 3 ? pill('Важное', 'warn') : ''), el('p', '', x.d));
    if (x.upd) s.body.append(el('p', 'note', I('bulb'), el('span', '', el('b', '', `Новое, ${x.upd[0]}. `), x.upd[1])));
    if (x.st === 'work' && x.w) s.body.append(el('p', 'note', I('clock'), el('span', '', x.w))); else if (sent) s.body.append(el('p', 'note', I('chat'), el('span', '', `Текст скопирован ${day(sent)}. Как идёт работа, видно в чате.`)));
    if (y) { const a = el('a', 'b s', 'Открыть раздел'); a.href = 'updates.html#s-' + y.id; s.body.append(el('div', 'tie' + (h ? ' warn' : ''), el('div', 'row', I('link'), el('span', 'g', el('small', '', h ? 'Держит раздел обновления' : 'Нужно для раздела, он пока на потом'), el('b', '', y.t))), el('div', 'tags', a))); }
    if (x.parts) { const u = el('ul', 'rows'); x.parts.forEach(([t, v]) => u.append(el('li', '', el('span', '', t), pill(v ? '✓ Да' : 'Ещё нет', v ? 'good' : 'warn')))); s.body.append(block('Из чего состоит', u)); }
    if (x.tree) s.body.append(block('Ветки', branches(x)));
    if (x.next) s.body.append(block('Что дальше', el('p', 'quote c-' + x.g[2], x.next)));
    const c = el('div', 'chips third'); [1, 2, 3].forEach(v => c.append(press(btn('', () => { S.p[x.id] = v; save(); draw(); s.draw(); s.body.querySelector('.third [aria-pressed=true]').focus(); }, PR[v]), prio(x) === v))); s.body.append(block('Важность', c));
    const t = el('textarea'); t.maxLength = 500; t.placeholder = 'Уйдёт в чат вместе с делом'; t.value = S.my[x.id] || ''; t.oninput = () => { S.my[x.id] = t.value; save(); }; s.body.append(el('label', 'f', 'Твоя заметка', t));
    s.body.append(block('Что уйдёт в чат', x.opt ? el('p', 'small', 'Нажми на вариант внизу, и он скопируется.') : el('p', 'said', x.say), el('p', 'small', 'Откроется чат. Вставь текст и отправь.'))); if (x.f) s.body.append(link('Подробности в файле', REPO + x.f));
    if (x.st === 'work') return;
    if (sent) s.foot.append(btn('b wide', () => { delete S.sent[x.id]; save(); draw(); again(); }, 'Вернуть в планы'));
    if (x.opt) { const d = el('div', 'three'); x.opt.forEach(([o, say]) => d.append(btn('b', () => give(x, say).then(v => v && again()), o))); s.foot.append(d); } else s.foot.append(btn('b wide' + (sent ? '' : ' main'), () => give(x, x.say).then(v => v && again()), sent ? 'Отправить ещё раз' : ACT[k]));
  }, () => { mem(null); draw(); refocus(x.id); }, keep);

  // ---------- an idea of one's own ----------
  function idea(q) {
    const v = q ? { ...q } : S.draft || { t: '', d: '', k: ABOUT[0] }, hold = () => { if (!q) { S.draft = v.t.trim() || v.d.trim() ? v : null; save(); } };
    const field = (name, k, max, hint, big) => { const t = el(big ? 'textarea' : 'input'); t.maxLength = max; t.placeholder = hint; t.value = v[k]; t.dataset.k = k; t.oninput = () => { v[k] = t.value; hold(); ready(); }; return el('label', 'f', name, t); };
    let ready = () => {};
    const keep = () => { const o = q || { id: 'my' + Date.now().toString(36), at: Date.now() }, was = q && q.t + q.d + q.k; Object.assign(o, { t: v.t.trim(), d: v.d.trim(), k: v.k }); if (q ? was !== o.t + o.d + o.k : true) delete o.sent; if (!q) { S.ideas.unshift(o); S.draft = null; } save(); return o; };
    sheet(q ? 'Моя идея' : 'Новая идея', s => {
      const c = el('div', 'chips'); ABOUT.forEach(a => { const b = press(btn('', () => { v.k = a; c.querySelectorAll('button').forEach(e => press(e, e === b)); hold(); }, a), v.k === a); c.append(b); });
      s.body.append(field('Название', 't', 60, 'Например: Ночная арена'), field('Что хочешь', 'd', 600, 'Как это должно работать или выглядеть', 1), block('О чём это', c), el('p', 'note', I('info'), el('span', '', q && q.sent ? `Отправлено ${day(q.sent)}. Когда Claude добавит идею в общий список, она перейдёт в «Идеи на потом».` : 'Идея сохранится на этом устройстве. Claude увидит её, когда отправишь в чат, и добавит в общий список. Список открытый: без паролей и чужих данных.')));
      const a = btn('b main wide', async () => { const o = keep(); if (await tell({ bad: [], i: [o], p: [], n: [] })) view = 'plan'; draw(); history.back(); }, 'Сохранить и отправить'), b = btn('b wide', () => { keep(); view = 'plan'; draw(); history.back(); toast('Идея сохранена'); }, 'Только сохранить');
      s.foot.append(a, b); if (q) s.body.append(btn('b wide', () => choose('Удалить идею?', `«${q.t}» исчезнет с этого устройства.`, [['Удалить', 'main', () => { S.ideas = S.ideas.filter(e => e !== q); save(); history.back(); }]]), 'Удалить идею')); ready = () => { a.disabled = b.disabled = !v.t.trim(); }; ready();
    }, () => { draw(); if (q) refocus(q.id); else $('add').focus({ preventScroll: true }); });
  }

  // ---------- the tab ----------
  const row = x => { const r = btn('open', () => open(x), tile(x.i), el('span', 'g', el('b', '', x.t, X.fresh('p:', x) ? el('i', 'new', 'Новое') : ''), el('small', '', x.st === 'work' && x.w || x.s), !busy(x) && holds(x) ? el('small', 'lk', I('link'), 'Держит раздел обновления') : '', note(x) ? el('small', 'has', 'Есть заметка') : '')); r.dataset.open = x.id; return el('div', 'rw c-' + x.g[2], r, x.st === 'work' ? pill('Делается', 'good') : busy(x) ? pill('Отправлено') : prio(x) === 3 ? pill('Важное', 'warn') : prio(x) === 1 && x.g[0] !== 'idea' ? pill('Потом') : x.z === 3 ? pill('Большое') : ''); };
  const mine = q => { const r = btn('open', () => idea(q), tile('bulb'), el('span', 'g', el('b', '', q.t), el('small', '', q.sent ? `Отправлено ${day(q.sent)}` : 'Ещё не отправлено'))); r.dataset.open = q.id; const b = q.sent ? pill(q.k) : btn('b s', () => tell({ bad: [], i: [q], p: [], n: [] }), 'Отправить'); if (!q.sent) b.setAttribute('aria-label', 'Отправить идею: ' + q.t); return el('div', 'rw c-v', r, b); };
  const list = (A, h, a) => { if (a.length) A.append(el('h3', 'day', h), el('div', 'group', ...a)); }, empty = t => el('p', 'note', I('info'), el('span', '', t));
  // what holds the update goes first, then the important, then what Claude can do alone, then the short
  const best = () => { const o = { claude: 0, you: 1, pc: 1, idea: 9 }, rank = x => [holds(x) ? 0 : 1, -prio(x), o[x.g[0]], x.z || 2]; return all.filter(x => !busy(x) && x.g[0] !== 'idea' && x.at === S.at && prio(x) > 1).sort((a, b) => { const p = rank(a), q = rank(b), i = p.findIndex((v, j) => v !== q[j]); return i < 0 ? 0 : p[i] - q[i]; })[0]; };
  function hero() {
    const w = el('div', 'chips where'), x = best(); w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Где ты сейчас');
    [['phone', 'С телефона'], ['pc', 'За ПК']].forEach(([k, t]) => w.append(press(btn('', () => { S.at = k; save(); draw(); document.querySelector('.where [aria-pressed=true]').focus({ preventScroll: true }); }, t), S.at === k)));
    const go = x && btn('b main s', () => x.g[0] === 'claude' ? give(x, x.say) : open(x), x.g[0] === 'claude' ? 'Поручить' : 'Открыть'); if (go) go.id = 'next';
    return el('div', 'hero', el('b', 'big', 'С чего начать'), w, x ? el('div', 'nx', el('span', 'g', el('small', '', 'Советую сейчас'), el('b', '', x.t), el('small', '', holds(x) && x.why || x.s)), go) : el('div', 'nx fine', el('span', 'g', el('b', '', 'Здесь всё поручено'), el('small', '', S.at === 'pc' ? 'Посмотри дела для телефона.' : 'Посмотри дела за ПК или запиши идею.'))));
  }
  const TABS = {
    plan: ['В планах', () => P.left(S), A => { G.forEach(g => list(A, g[1], all.filter(x => x.g === g && !busy(x)).sort((a, b) => holds(b) - holds(a) || prio(b) - prio(a)).map(row))); list(A, 'Мои идеи', ideas().map(mine)); }],
    work: ['В работе', () => all.filter(busy).length, A => { const w = all.filter(x => x.st === 'work'), s = all.filter(x => x.st !== 'work' && busy(x)); list(A, 'Claude делает', w.map(row)); list(A, 'Отправлено в чат', s.map(row)); if (!w.length && !s.length) A.append(empty('Сейчас ничего не в работе. Поручи дело, и оно появится здесь.')); }],
    done: ['Сделано', () => P.done.length + tested().length, A => {
      const line = (i, c, t, s, p) => el('div', 'rw c-' + c, el('span', 'open', tile(i), el('span', 'g', el('b', '', t), el('small', '', s))), p), M = new Map(); P.done.forEach(d => { const m = new Date(d[4] + 'T12:00').toLocaleDateString('ru', { month: 'long', year: 'numeric' }).replace(' г.', ''), k = m[0].toUpperCase() + m.slice(1); M.set(k, [...(M.get(k) || []), d]); });
      M.forEach((a, m) => list(A, m, a.map(d => line(d[0], d[1], d[2], `${d[3]}, ${day(d[4] + 'T12:00')}`, pill('Готово', 'good'))))); const f = picked(); list(A, 'Уже в тестовой игре', tested().map(x => line(x.i, x.c, x.t, f(x) ? 'Ждёт выхода в обновлении' : 'На потом', pill('В тесте'))));
    }],
  }, tested = () => U.items.filter(x => x.st === 'test');
  function draw() {
    const A = $('app'), back = el('a', 'icon', I('back')), add = btn('icon', () => idea(), I('plus')), seg = el('div', 'seg'), box = el('div'); back.href = './'; back.setAttribute('aria-label', 'Назад'); add.id = 'add'; add.setAttribute('aria-label', 'Новая идея'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Показать');
    Object.entries(TABS).forEach(([k, [t, n]]) => seg.append(press(btn('', () => { view = k; draw(); $('app').querySelector('.seg [aria-pressed=true]').focus({ preventScroll: true }); }, t, ' ', el('b', '', n())), view === k)));
    A.replaceChildren(el('div', 'top', back, el('h1', '', 'Планы'), add, ask('plans')), seg, box); if (view === 'plan') seg.before(hero()); TABS[view][2](box);
    A.append(el('p', 'small foot-note', lost ? 'Ничего не сохраняется: браузер запретил хранение на этом устройстве.' : `Идеи, заметки и важность хранятся на этом устройстве. Общий список обновлён ${P.date}.`));
    const v = X.unsent(S), c = X.size(v), L = $('launch');
    L.hidden = !c; document.body.classList.toggle('has-bar', !!c); L.replaceChildren(); if (c) { const b = btn('b main', () => tell(), 'Отправить всё новое'); b.id = 'all'; L.append(el('span', '', el('b', '', 'Новое: ' + c), el('small', '', X.what(v))), b); }
  }
  addEventListener('storage', e => { if ((e.key === KEY || e.key === 'kapliadmin:updates') && !KIT.busy()) { load(); draw(); } }); addEventListener('pageshow', e => { if (e.persisted && !KIT.busy()) { load(); draw(); } });
  const from = by((location.hash.match(/^#p-(\w+)$/) || [])[1]); if (from) history.replaceState(null, '', location.pathname); // opened from the main screen
  draw(); if (from) open(from); else { const x = by(mem()); if (KIT.resumed && x) open(x, true); else mem(null); }
}
