'use strict';
{
  // The list comes from updates-data.js (Claude keeps it). The owner's choice, notes and ticks stay on this device.
  // A launch is a text: it is copied here and pasted into the chat by the owner, so the page holds no keys.
  const U = window.UPDATES, X = window.STATE, KD = window.KINDS, KEY = 'kapliadmin:updates', { $, el, I, btn, pill, tile, block, link, sheet, ask, memo, press, copy, toChat, toast, choose } = KIT;
  let lost = false, S = { on: {}, at: {}, rel: {}, my: {}, p: {}, tick: {}, bad: {}, look: {}, lb: {}, tb: {}, wd: {}, sql: {}, news: {}, cand: {}, aud: {}, view: { v: 'on', s: 's' }, wish: '', last: null };
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object') for (const k in S) if (v[k] && typeof v[k] === typeof (S[k] ?? {})) S[k] = v[k]; } catch (e) {} };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { lost = true; } };
  load();
  const ST = { plan: 'Запланировано', work: 'В работе', test: 'В тесте, идёт проверка', ready: '✓ Готово к публикации' }, PR = { 3: 'Высокая', 2: 'Обычная', 1: 'Низкая' }, SO = { ready: 0, test: 1, work: 2, plan: 3 }, QS = { no: 'не запускали', ok: 'готово', ask: 'проверь запросом' };
  const REPO = 'https://github.com/David0011115/qr-catalog-template/blob/main/', BASE = { t: 'https://supabase.com/dashboard/project/kccwtpveezsrgwfnflhf/sql/new', m: 'https://supabase.com/dashboard/project/kprkslsptcnxajdllwje/sql/new' };
  const items = U.items, by = id => items.find(x => x.id === id);
  if (U.word(S) + items.filter(x => U.settle(S, x)).length) save();   // all its points were ticked before: checked
  // releases: the first one is the nearest, «chosen» everywhere below means «goes with it». pos: the place in the queue, 99 for a section without a release
  const rels = () => U.rels(S), relOf = x => U.relOf(S, x), pos = x => { const i = rels().findIndex(r => r.id === relOf(x)); return i < 0 ? 99 : i; }, on = x => pos(x) === 0, inRel = r => items.filter(x => relOf(x) === r.id), relName = i => i === 0 ? 'Ближайший выпуск' : i === 99 ? 'На потом' : rels()[i].t || (i === 1 ? 'Следующий' : `Выпуск ${i + 1}`), LATE = 'В тесте, выйдет позже', placeOf = x => pos(x) === 99 && inTest(x) ? LATE : relName(pos(x));
  const prio = x => S.p[x.id] || x.p || 2, note = x => (S.my[x.id] || '').trim();
  const isOk = (x, s) => s.u ? U.ok(S, x) : !!s.ok;
  const done = x => x.steps.filter(s => isOk(x, s)).length, stat = x => done(x) === x.steps.length ? 'ready' : x.st || 'plan';
  const pct = (d, n) => n ? (d === n ? 100 : Math.min(99, Math.round(d / n * 100))) : 0, ip = x => pct(got(x), pts(x));
  const chosen = () => items.filter(on), rest = () => items.filter(x => !on(x)), early = () => chosen().filter(x => ['plan', 'work'].includes(stat(x)));
  // Progress is counted in points: what to look at on the phone and whatever else is left. Work that every section in the test has behind it (made, translated, in the test) is not counted: it made all sections look alike.
  const BASE_STEPS = ['Сделано', 'Переведено на английский', 'В тестовой версии'], phoneOk = x => x.steps.some(s => s.u && isOk(x, s)), lookN = x => U.points(x).length, lookOk = x => U.marks(S, x).length, inTest = x => x.st === 'test' && x.steps.some(s => s.u);
  const rest1 = x => x.steps.filter(s => !s.u && !(s.ok && BASE_STEPS.includes(s.t))), pts = x => inTest(x) ? lookN(x) + rest1(x).length : x.steps.length, got = x => inTest(x) ? lookOk(x) + rest1(x).filter(s => s.ok).length : done(x);
  // three counts, the same everywhere: here, in the summary and in the command
  const add = (a, f) => a.reduce((n, x) => n + f(x), 0), tally = () => {
    const y = chosen(), t = y.filter(inTest), w = y.filter(x => !inTest(x)), m = U.steps, r = x => inTest(x) ? rest1(x) : x.steps.filter(q => !q.u), all = [...y.flatMap(r), ...m];
    const part = (name, a, say) => [name, a.filter(q => q.ok).length, a.length, say], me = all.filter(q => q.me);
    return [['Написано и в тесте', t.length, y.length], ['Проверено тобой в тесте', add(t, lookOk) + w.filter(phoneOk).length, add(t, lookN) + w.length, 'Проверено на телефоне'], ...(me.length ? [part('Твои решения и запуски SQL', me, 'Решения владельца и SQL')] : []), part('Подготовлено Claude к выходу', all.filter(q => !q.me), 'Подготовка к выходу (Claude)')]; // the last word is for the command
  };
  const bars = () => el('div', 'bars', ...tally().map(([t, n, m]) => { const b = el('i'); b.style.width = pct(n, m) + '%'; return el('div', n === m ? 'full' : '', el('span', '', t), el('b', '', `${n} из ${m}`), el('span', 'pbar', b)); }));
  const phone = () => chosen().filter(x => x.steps.some(s => s.u && !isOk(x, s))), seen = () => chosen().filter(x => x.steps.some(s => s.u && isOk(x, s)));
  const ptied = x => [...U.musts(x), ...(x.pair || []).filter(p => !p.must)];
  const pairs = () => chosen().flatMap(x => ptied(x).filter(p => by(p.id) && !on(by(p.id))).map(p => ({ x, to: by(p.id), m: p.m, s: p.s, must: p.must, why: p.why })));
  const sqlOf = a => a.flatMap(x => (x.sqls || []).map(q => ({ ...q, x }))).sort((a, b) => a.n - b.n);
  const count = n => { const a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? ' раздел' : a > 1 && a < 5 && (b < 12 || b > 14) ? ' раздела' : ' разделов'); };
  const low = t => /^.[а-яё]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
  const names = a => a.map(x => x.t).join(', ');
  const FS = [['s', 'Что осталось'], ['p', 'Сначала важные'], ['up', 'Сначала готовые'], ['dn', 'Сначала неготовые'], ['k', 'По видам']], own = (L, k, d) => { if (!L.some(x => x[0] === S.view[k])) S.view[k] = d; };
  own(FS, 's', 's');
  // what holds a section back, in the order the owner meets it
  const mine = x => x.steps.find(s => s.u), bad = x => S.bad[x.id], testable = x => x.st === 'test' && !!mine(x), held = x => broken().some(p => p.x === x), toCheck = () => chosen().filter(x => testable(x) && !isOk(x, mine(x)) && !bad(x)).sort((a, b) => held(a) - held(b)), // what may still stay out of the update is looked at last
    bads = () => items.filter(bad);
  const LEFT = [['bad', 'Есть проблема'], ['check', 'Осталось проверить'], ['work', 'Дорабатывается'], ['plan', 'Запланировано'], ['ready', 'Готово']], hold = x => bad(x) ? 'bad' : stat(x) === 'ready' ? 'ready' : testable(x) && !isOk(x, mine(x)) ? 'check' : stat(x) === 'plan' ? 'plan' : 'work';
  const linked = x => pos(x) === 99 ? [] : ptied(x).filter(p => by(p.id) && pos(by(p.id)) > pos(x)).map(p => ({ x, to: by(p.id), m: p.m, s: p.s, must: p.must })), others = x => x.steps.some(s => !s.u && !isOk(x, s));
  const says = x => bad(x) ? (U.fixed(S, x) ? 'Исправлено, проверь: ' : bad(x).sent ? 'Ждёт исправления: ' : 'Проблема: ') + bad(x).t : hold(x) === 'ready' ? 'Всё готово' : others(x) && x.left ? x.left : U.again(S, x).length ? `Изменилось, проверь снова: ${U.again(S, x).length}` : lookOk(x) === lookN(x) ? 'Всё посмотрено, осталось нажать «Всё хорошо»' : `Проверено ${lookOk(x)} из ${lookN(x)}`;
  let ver = { main: '', test: '' };
  const read = (url, re) => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(re) || [])[1] || '').catch(() => '');
  const versions = () => Promise.all([read('../kapli-3d/js/app.js', /APP_LABEL\s*=\s*'([^']+)'/), read('../kapli-3d-test/sw.js', /CACHE\s*=\s*"kapli3dtest-v(\d+)"/)]).then(([main, test]) => { ver = { main: main || ver.main, test: test || ver.test }; });
  versions();

  // ---------- the choice: which release a section goes with ----------
  const broken = () => pairs().filter(p => p.must), q1 = x => `«${x.t}»`, list1 = a => a.map(q1).join(', ');
  // what a section cannot go without, and what cannot go without it
  const wants = U.wants, fans = U.fans;
  // moving x to the place k drags along whatever would be left behind or go too early
  function along(x, k) { const s = new Set(), go = y => { wants(y).forEach(z => { if (!s.has(z) && z !== x && pos(z) > k) { s.add(z); go(z); } }); fans(y).forEach(z => { if (!s.has(z) && z !== x && !z.lock && pos(z) < k) { s.add(z); go(z); } }); }; go(x); return [...s]; }
  // it leaves the place where it was, so it says where it went and offers a way back
  function seat(a, id, then) {
    const old = S.at, k = rels().findIndex(r => r.id === id); S.at = { ...S.at }; a.forEach(x => { if (!x.lock) S.at[x.id] = id; }); if (k > 0) S.view.o = { ...(S.view.o || {}), [id]: true }; save(); (then || draw)();
    toast(`${q1(a[0])}${a.length > 1 ? ` и ещё ${a.length - 1}` : ''}: ${low(relName(k < 0 ? 99 : k))}`, 'Вернуть', () => { S.at = old; save(); (then && KIT.busy() ? then : draw)(); });
  }
  function moveTo(x, id, then) {
    const k = rels().findIndex(r => r.id === id), a = along(x, k < 0 ? 99 : k); if (!a.length) return seat([x], id, then);
    const w = wants(x).filter(y => a.includes(y)); choose('Перенести вместе?', w.length ? `${q1(x)} не выйдет без: ${list1(w)}.${a.length > w.length ? ` С ними пойдёт и ${list1(a.filter(y => !w.includes(y)))}.` : ''}` : `Без него не выйдет: ${list1(a)}.`, [[`Перенести: ${count(a.length + 1)}`, 'main', () => seat([x, ...a], id, then)]]);
  }
  const newRel = t => { const id = 'm' + Date.now().toString(36); S.rel = { ...S.rel, l: [...rels().map(r => ({ id: r.id, t: r.t })), { id, t }] }; return id; }, FULL = 9;
  function move(x, then) {
    const k = pos(x), l = rels().map((r, i) => [i ? `${i + 1}. ${relName(i)}` : 'Ближайший выпуск', '', () => moveTo(x, r.id, then), i]).filter(v => v[3] !== k); if (rels().length < FULL) l.push(['Новый выпуск', '', () => moveTo(x, newRel(), then)]); if (k !== 99) l.push(['На потом, без выпуска', '', () => moveTo(x, '', then)]);
    choose(`Куда перенести ${q1(x)}?`, `Сейчас: ${low(relName(k))}.`, l);
  }
  const mv = (x, then) => { const b = btn('b mv', () => move(x, then), I('sort')); b.dataset.id = x.id; b.setAttribute('aria-label', 'Перенести в другой выпуск: ' + x.t); return b; };
  // what to do when a pair is already broken
  const mend = (p, then) => { const k = pos(p.to), id = k === 99 ? '' : rels()[k].id; return choose('Так выпускать нельзя', `${p.m} ${p.why || ''}`, [['Включить оба', 'main', () => seat([p.to, ...along(p.to, 0)], rels()[0].id, then)], [k === 99 ? `${q1(p.x)} на потом` : `${q1(p.x)} перенести к нему`, '', () => seat([p.x, ...along(p.x, k)], id, then)]]); };
  // ---------- «Подробнее»: what the section is, in plain words (about.js) ----------
  const about = x => KIT.about(x, x.c, () => low(relName(pos(x))).replace(/^./, c => c.toUpperCase()), s => testable(x) && btn('b main wide', () => s.leave(() => setTimeout(() => game().click(), 30)), 'Посмотреть в тестовой игре'));
  // the ring around the icon: one part for each point, a done part is filled
  const ring = (x, lg) => KIT.med(x, lg, pts(x), got(x));
  // the state of a section as a mark. One rule of colours for the whole app: yellow: he has to look or to act, red: a problem, green: done, plain: Claude's work or for information
  const TODO = ['Проверить', 'warn'], DONE = ['Проверено', 'good'];
  const stateOf = x => bad(x) ? U.fixed(S, x) ? ['Проверь исправленное', 'warn', bad(x).t] : bad(x).sent ? ['Исправляет Claude', '', bad(x).t] : ['Проблема', 'bad', bad(x).t]
    : U.again(S, x).length && !isOk(x, mine(x) || {}) ? [`Проверь снова: ${U.again(S, x).length}`, 'warn'] : !inTest(x) || (others(x) && x.left) ? null : isOk(x, mine(x)) ? DONE : lookOk(x) === lookN(x) ? ['Нажми «Всё хорошо»', 'warn'] : [`Проверено ${lookOk(x)} из ${lookN(x)}`, 'warn'];
  const under = x => { const v = stateOf(x); return !v ? [el('small', '', `${KD.of(x).t}. ${says(x)}`)] : [el('span', 'mk1 in', pill(v[0], v[1]), el('small', '', v[1] === 'warn' ? 'Смотреть ' + U.spots(x).map(k => U.AT[k][3]).join(' и ') : KD.of(x).t)), v[2] ? el('small', v[1] === 'bad' ? 'no' : '', v[2]) : '']; };
  function row(x, plain) {
    const o = btn('open', () => openItem(x), ring(x), el('span', 'g', el('b', '', x.t), ...under(x), ...linked(x).map(p => el('small', 'lk', I('link'), p.s || `Отложен «${p.to.t}»`)), note(x) ? el('small', 'has', 'Есть заметка') : '')); o.dataset.open = x.id;
    return el('div', 'rw c-' + x.c, o, plain ? I('next') : x.lock ? pill('Всегда') : mv(x));
  }
  const setOk = (x, v) => { U.accept(S, x, v); save(); };
  // where to look: always said in words and opened from here. A point in another place carries its own mark
  const spot = k => { const [t, url, pic,, d] = U.AT[k], a = el('a', 'b s', 'Открыть'), i = el('img'); i.src = pic; i.alt = ''; a.href = url; a.setAttribute('aria-label', 'Открыть: ' + t); a.onclick = () => { if (k === 'test') try { localStorage.removeItem('kapliadmin:ingame'); } catch (e) {} }; return el('div', 'whr', el('span', 'im', i, k === 'test' ? el('i', '', 'ТЕСТ') : ''), el('span', 'g', el('b', '', t), el('small', '', d)), a); };
  const spots = l => block('Где проверять', el('div', 'whrs', ...l.map(spot)));
  const stepT = (x, q) => q.u && /на телефоне$/.test(q.t) ? 'Проверено тобой ' + U.spots(x).map(k => U.AT[k][3]).join(' и ') : q.t;
  const boxes = (h, list, done, flip, again = [], at = {}, how = []) => { const u = el('ul', 'rows chk'); list.map((t, i) => [t, i]).sort((a, b) => again.includes(b[1]) - again.includes(a[1])).forEach(([t, i]) => { let m = pill(...(done.includes(i) ? DONE : again.includes(i) ? ['Снова', 'warn'] : TODO)); const b = btn('', () => { const v = flip(i), n = pill(...(v ? DONE : TODO)); b.setAttribute('aria-checked', v); m.replaceWith(n); m = n; }, el('i', '', I('yes')), el('span', 'g', t, how[i] ? el('small', 'else', how[i]) : '', at[i] ? el('small', 'else', 'Смотреть ' + U.AT[at[i]][3]) : ''), m); b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', done.includes(i)); u.append(el('li', '', b)); }); return block(h, u); };
  const looks = (x, seen) => boxes('Что посмотреть', U.points(x), U.marks(S, x), i => { const v = U.mark(S, x, i); if (U.settle(S, x, 1)) toast('Раздел проверен'); save(); if (seen) seen(); return v; }, U.again(S, x), x.at, x.how);
  // the section changed after he had looked at it: what exactly, and that the other marks are kept
  const news1 = x => { const n = U.again(S, x).length, c = (x.ch || []).at(-1); return n ? el('p', 'note rep', I('info'), el('span', '', el('b', '', 'Проверь ещё раз. '), `После твоей проверки изменилось: ${c.t}.${n < lookN(x) ? ' Остальные отметки остались.' : ''}`)) : ''; };
  const game = () => { const a = el('a', 'b wide', I('web'), 'Открыть тестовую игру'); a.href = '../kapli-3d-test/?hugin=1'; a.onclick = () => { try { localStorage.removeItem('kapliadmin:ingame'); } catch (e) {} }; return a; };
  // «Всё хорошо» or «Есть проблема»: the same buttons in a section and in the check one by one
  function verdict(x, s, next, skip) {
    const no = btn('b', () => {
      const t = el('textarea'), y = btn('b main wide', () => { U.report(S, x, t.value.trim()); save(); next(); }, 'Записать проблему'), f = el('label', 'f', 'Что не так?', t); t.maxLength = 500; t.placeholder = 'Например: текст вылезает за кнопку в магазине'; t.value = bad(x) ? bad(x).t : ''; y.disabled = !t.value.trim(); t.oninput = () => { y.disabled = !t.value.trim(); };
      s.foot.replaceChildren(f, y, btn('b wide', () => s.draw(), 'Отмена')); t.focus();
    }, bad(x) ? 'Изменить проблему' : 'Есть проблема');
    s.foot.append(btn('b good wide', () => { setOk(x, true); KIT.cheer(); next(); }, 'Всё хорошо'), skip ? el('div', 'two', no, btn('b', skip, 'Пропустить')) : no); if (!skip) no.classList.add('wide');
  }
  const refocus = x => document.querySelector(`[data-open="${x.id}"]`)?.focus({ preventScroll: true });
  // the tree of ties, folded into one line: above is what the lower ones cannot go without. A branch opens its section
  let tiesOpen = false;
  function ties(x, go, again) {
    const fam = new Set([x]), grow = y => [...wants(y), ...fans(y)].forEach(z => { if (!fam.has(z)) { fam.add(z); grow(z); } }); grow(x); const deals = X.all.filter(p => p.sec && [...fam].some(y => y.id === p.sec) || x.br && x.br.split(':')[0] === p.id), au = window.AUDITS.tied(x.id).map(p => ({ ...p, with: p.go && pos(by(p.go)) === pos(x) && pos(x) !== 99 })); if (fam.size < 2 && !deals.length && !au.length) return '';
    const near = [...linked(x), ...[...fam].flatMap(linked).filter(p => p.to === x)], late = wants(x).filter(y => pos(x) !== 99 && pos(y) > pos(x)), stop = near.some(p => p.must) || late.length, seen = new Set();
    const node = y => { if (seen.has(y)) return ''; seen.add(y); const kids = fans(y).map(node).filter(Boolean); return KIT.nd(y, y.c, y === x ? 'Ты здесь' : pos(y) === pos(x) && pos(x) !== 99 ? 'В этом же выпуске' : relName(pos(y)), y === x ? null : () => go(y), kids); };
    const roots = [...fam].filter(y => !wants(y).length), d = el('details', 'card ties' + (stop ? ' stop' : ''), el('summary', '', I('link'), el('span', 'g', `Связи: ${fam.size - 1 + deals.length + au.length}`), stop ? pill('Реши', 'bad') : near.length || pos(x) !== 99 && au.some(p => !p.ok || !p.with) ? pill('Посмотри', 'warn') : ''), el('div', '', fam.size > 1 ? el('ul', 'fam', ...roots.map(node)) : '', ...near.map(p => el('p', 'small', p.m)), late.length ? el('div', 'tags', btn('b s', () => seat([...late, ...late.flatMap(y => along(y, pos(x)))].filter((y, i, a) => a.indexOf(y) === i), relOf(x), again), late.length > 1 ? 'Перенести их сюда' : `Перенести сюда «${late[0].t}»`)) : '', fam.size > 1 ? el('p', 'small', 'Нижние не выйдут без верхних.') : '', au.length ? block('Из аудита, желательно вместе', ...au.map(p => el('div', 'card', el('b', '', `${p.no}. ${p.t}`), el('p', 'small', p.why + '.'), el('div', 'tags', pill(p.ok && p.with ? 'В этом же выпуске' : p.ok ? 'Готово в тесте, но не здесь' : 'Ещё не сделано', p.ok && p.with ? 'good' : pos(x) !== 99 ? 'warn' : ''), p.go && by(p.go) && !p.with ? btn('b s', () => go(by(p.go)), `Открыть «${by(p.go).t}»`) : '')))) : '', deals.length ? block('Дела в «Планах»', el('ul', 'fam', ...deals.map(p => KIT.nd(p, p.g[2], p.s, 'plans.html#p-' + p.id)))) : ''));
    d.open = tiesOpen; d.addEventListener('toggle', () => { tiesOpen = d.open; }); return d;
  }
  // a problem in words: told or not yet, and whether the section has changed since. Copied is not received, so the text can be copied again
  const trouble = (x, then) => { const b = bad(x), fix = U.fixed(S, x), d = el('div', 'note bad col', el('p', '', I('flag'), el('span', '', el('b', '', fix ? 'Исправлено, проверь снова. ' : b.sent ? 'Ждёт исправления. ' : 'Проблема. '), b.t))); if (fix) d.append(el('small', '', `Что сделано: ${x.ch.at(-1).t}.`)); if (b.sent && !fix) d.append(el('div', 'row', el('small', 'g', typeof b.sent === 'string' ? `Скопировано, № ${b.sent.replace(/-/g, '\u2011')}` : 'Скопировано'), btn('b s', async () => { delete b.sent; save(); if (await X.send({ bad: [x], i: [], p: [], n: [] })) load(); then(); }, 'Ещё раз'))); return d; };
  const toPlan = x => { location.href = 'plans.html#p-' + x.id; };
  const openItem = (x, keep) => sheet(x.t, s => {
    mem({ item: x.id }); X.saw('u:', x);
    const m = mine(x), u = m && isOk(x, m), again = () => { save(); draw(); s.draw(); }, big = x.lock ? pill('Всегда') : mv(x, () => { again(); s.body.querySelector('.mv').focus(); });
    const cnt = el('span', 'mk1'), pic = el('span', 'pic'), tell = () => { pic.replaceChildren(ring(x, 1)); const v = stateOf(x); cnt.replaceChildren(v ? pill(v[0], v[1]) : inTest(x) && !u ? pill(`Проверено ${lookOk(x)} из ${lookN(x)}`, lookOk(x) === lookN(x) ? 'good' : 'warn') : el('small', '', `Сделано ${got(x)} из ${pts(x)}`)); }; tell();
    s.body.append(el('div', 'who c-' + x.c, pic, el('div', 'g', el('b', '', placeOf(x)), cnt), big), el('p', '', x.d));
    // first what to look at, everything else is folded: what it is, ties, steps, importance and the note
    const rest = el('details', 'hero q', el('summary', 'h', el('span', 'g', el('b', '', 'Подробнее'), el('small', '', 'Зачем это, связи, шаги, важность и заметка')))), box = el('div', 'in1'); rest.id = 'moreI'; rest.open = !!S.view.mi; rest.querySelector('summary').addEventListener('click', () => { S.view.mi = !rest.open; save(); });
    rest.append(box); box.append(el('div', 'tags', pill(KD.of(x).t), ...KD.where(x).map(w => pill(w.t, 'rep'))), about(x));
    if (bad(x)) s.body.append(trouble(x, again));
    if (x.upd) box.append(el('p', 'note', I('bulb'), el('span', '', el('b', '', `Новое, ${x.upd[0]}. `), x.upd[1])));
    if (x.w) s.body.append(el('p', 'note', I('info'), el('span', '', x.w))); 
    // what it is tied to, by name, both ways: from here the other section opens or joins the update
    const go = y => { x = y; s.side = y.id; mem({ item: y.id }); s.h.textContent = y.t; s.h.closest('.sheet').setAttribute('aria-label', y.t); s.draw(); s.body.scrollTop = 0; s.h.focus(); };
    box.append(ties(x, go, again));
    if (testable(x)) { s.body.append(spots(U.spots(x))); if (!u) s.body.append(news1(x), looks(x, tell)); } else s.body.append(block('Где проверять', el('p', 'note', I('info'), el('span', '', 'Пока нигде: в тестовой игре этого ещё нет.'))));
    const sl = KIT.steps(x.steps.map(q => ({ t: stepT(x, q), ok: isOk(x, q), who: q.u || q.me ? 'you' : '', off: !!q.u, sql: window.PLANS.SQL[q.q], ...window.PLANS.links(x.steps.map(v => v.t), q.n, i => isOk(x, x.steps[i])) })), { go: toPlan, key: 'u:' + x.id, what: `Раздел «${x.t}» из «Обновлений»`, then: again }); (testable(x) ? box : s.body).append(block('Шаги', KIT.hint(sl), sl)); if (sl.bar) s.foot.append(sl.bar); // the check on the phone (u) has its own buttons
    if (x.sqls) { const l = el('ul', 'rows'); x.sqls.forEach(q => l.append(el('li', '', el('span', '', q.r || q.f), pill(!q.p && q.t !== 'ok' ? 'Нет файла' : sqlAt(q) === 'done' ? 'Запущен' : 'Ждёт', sqlAt(q) === 'done' ? 'good' : 'warn')))); box.append(block('SQL', l)); }
    const c = el('div', 'chips third'); [[1, 'Низкая'], [2, 'Обычная'], [3, 'Высокая']].forEach(([k, t]) => c.append(press(btn('', () => { S.p[x.id] = k; again(); s.body.querySelector('.third [aria-pressed=true]').focus(); }, t), prio(x) === k))); box.append(block('Важность', c));
    if (line(x).l) box.append(block('В новости', el('p', 'quote c-' + x.c, el('b', '', line(x).h), el('br'), line(x).l))); const t = el('textarea'); t.maxLength = 500; t.placeholder = 'Уйдёт в чат вместе с командой'; t.value = S.my[x.id] || ''; t.oninput = () => { S.my[x.id] = t.value; save(); }; box.append(el('label', 'f', 'Твоя заметка', t)); s.body.append(rest);
    if (testable(x)) { if (u) s.foot.append(btn('b wide', () => { setOk(x, false); again(); }, 'Проверить заново')); else verdict(x, s, () => { again(); s.h.focus(); }); }
  }, () => { mem(null); draw(); refocus(x); }, keep, x.id);

  // ---------- the check one by one. The place is kept: the game opens in this very window, «back» returns here ----------
  const HERE = 'kapliadmin:check', mem = v => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(HERE)); if (v) sessionStorage.setItem(HERE, JSON.stringify(v)); else sessionStorage.removeItem(HERE); } catch (e) {} return null; };
  function check(st, keep) {
    sheet('Проверка', s => {
      mem(st); const x = by(st.ids[st.i]), step = () => { st.i++; draw(); s.draw(); s.body.scrollTop = 0; s.h.focus(); };
      if (!x) {
        const good = st.ids.map(by).filter(v => v && isOk(v, mine(v))).length, fresh = bads().filter(v => !bad(v).sent), b = bads().length, left = toCheck().length;
        const r = el('ul', 'rows'); r.append(el('li', '', 'Всё хорошо', pill(good, 'good')), el('li', '', 'С проблемой', pill(b, b ? 'bad' : '')), el('li', '', 'Осталось проверить', pill(left, left ? 'warn' : '')));
        s.body.append(el('div', 'end c-k', tile('yes', 1), el('h2', '', left ? 'Пока всё' : 'Проверка закончена'), el('p', 'small', fresh.length ? 'Отправь проблемы Claude, он исправит их в тестовой версии.' : left ? 'К пропущенным можно вернуться в любой момент.' : 'Можно открывать «Итог и запуск».')), r);
        if (fresh.length) s.foot.append(btn('b main wide', () => sendBad().then(ok => ok && s.draw()), 'Отправить проблемы Claude')); s.foot.append(btn('b wide', () => history.back(), 'К обновлению')); return;
      }
      const n = st.ids.length, bar = el('i'), p = el('span', 'pbar', bar); bar.style.width = st.i / n * 100 + '%';
      s.body.append(el('div', 'pr', el('small', '', `${st.i + 1} из ${n}`), p), el('div', 'end c-' + x.c, KIT.med(x, 1), el('h2', '', x.t), el('p', 'small', x.d)), about(x)); if (bad(x)) s.body.append(trouble(x, () => s.draw()));
      if (held(x)) s.body.append(el('p', 'note rep', I('link'), el('span', '', 'Ещё не решено, войдёт ли этот раздел. Можно пропустить.'))); s.body.append(spots(U.spots(x)), news1(x), looks(x), el('p', 'small', 'В тестовой игре сбоку есть круглая кнопка: там этот же список, отмечать можно прямо на месте. Она появляется, только если открыть игру отсюда.')); verdict(x, s, step, step);
    }, () => { mem(null); draw(); if (X.copied().due) toast('Отметок уже много. Сохрани копию, чтобы не потерять.', 'Сохранить', () => { location.href = './#copy'; }); }, keep);
  }
  const start = a => check({ ids: a.map(x => x.id), i: 0 });
  // everything Claude does not know yet goes at once: the problems from here, the ideas and notes from «Планы»
  const sendBad = async () => { save(); if (!await X.send()) return false; load(); draw(); return true; };

  // the nearest release and the one thing to do next
  function step() {
    const c = toCheck(), fresh = bads().filter(x => !bad(x).sent), sent = bads().filter(x => U.fixed(S, x)), wait = bads().length - fresh.length - sent.length, br = broken()[0], go = chosen().some(x => testable(x) && (isOk(x, mine(x)) || lookOk(x))) || fresh.length;
    const [t, name, f] = br ? [`Решить: «${br.x.t}»`, 'Решить, что вместе', () => mend(br)] : fresh.length && !c.length ? [`Отправить проблемы: ${fresh.length}`, 'Отправить проблемы Claude', sendBad] : c.length ? [`${go ? 'Дальше' : 'Начать с'} «${c[0].t}»`, go ? 'Продолжить проверку' : 'Начать проверку', () => start(c)] : sent.length ? [`Проверить исправленное: ${sent.length}`, 'Проверить исправленное', () => start(sent)] : wait ? [`Claude исправляет: ${wait}`, 'Посмотреть, что исправляет', () => openItem(bads().find(x => bad(x).sent && !U.fixed(S, x)))] : early().length ? [`Сначала Claude доделает: ${names(early())}`, 'Итог и запуск', launch] : ['Всё проверено, можно запускать', 'Итог и запуск', launch];
    const b = btn('b main wide', f, name), y = tally()[1]; b.id = 'next'; return el('div', 'step1', el('p', 'small', br ? br.m : c.length ? `Проверено ${y[1]} из ${y[2]}. ${t}` : t), b);
  }
  const sorted = xs => { const k = S.view.s, cmp = { p: (a, b) => prio(b) - prio(a), up: (a, b) => ip(b) - ip(a), dn: (a, b) => ip(a) - ip(b), k: (a, b) => KD.place(a) - KD.place(b) }[k] || ((a, b) => LEFT.findIndex(l => l[0] === hold(a)) - LEFT.findIndex(l => l[0] === hold(b))); return [...xs].sort(cmp); };
  // the number is only a guess until the release: a patch moves the last part, anything bigger the middle one
  const guess = i => rels().slice(0, i + 1).reduce((v, r) => { const [a, b, c] = v, xs = inRel(r); return !xs.length ? v : kindOf(xs) === 'patch' ? [a, b, c + 1] : [a, b + 1, 0]; }, U.archive[0].ver.split('.').map(Number)).join('.');
  const kindOf = xs => xs.reduce((m, x) => rank(size(x)) > rank(m) ? size(x) : m, 'patch'), head = (n, t, s, p) => [el('span', 'num', n), el('span', 'g', el('b', 'big', t), el('small', '', ...s)), p || ''];
  // what the audit has for the sections of a release: a line in its card, the list opens in a sheet
  const nearOf = i => { const r = rels()[i]; return r ? window.AUDITS.near(inRel(r).map(x => x.id), r.id, S.aud).filter(p => !(p.ok && by(p.go) && pos(by(p.go)) < i)) : []; }; // a fix that comes out earlier is not missing
  const nearRow = i => { const l = nearOf(i); if (!l.length) return ''; const b = btn('card audn', () => nearSheet(i), I('link'), el('span', 'g', el('b', '', 'Из аудита желательно'), el('small', '', 'Чтобы вышло полноценно, не обязательно')), pill(String(l.length), l.some(p => p.soon) ? 'warn' : ''), I('next')); b.dataset.near = i; return b; };
  function nearSheet(i) {
    const r = rels()[i]; sheet('Из аудита желательно', s => { const l = nearOf(i); s.body.append(el('p', 'small', l.length ? `Эти пункты связаны с разделами выпуска «${relName(i)}». Выпуск они не держат.` : 'Всё решено.'));
      l.forEach(p => { const w = by(p.go); s.body.append(el('div', 'card', el('small', '', `${p.no}, к разделу «${by(p.x).t}»`), el('b', '', p.t), el('p', 'small', p.why + '.'), el('div', 'tags', pill(p.soon ? 'Желательно до выхода' : 'Можно после', p.soon ? 'warn' : ''), pill(p.ok ? 'Сделано, но не добавлено в выпуск' : 'Ещё не сделано')), p.ok && w ? el('p', 'small', `Исправление в разделе «${w.t}». Он добавится целиком.`) : '', el('div', 'tags',
        ...p.ok && w ? [btn('b s main', () => moveTo(w, r.id, () => s.draw()), 'Добавить в выпуск'), btn('b s', () => { history.back(); setTimeout(() => openItem(w), 250); }, 'Открыть раздел')] : [ btn('b s', () => toChat(`Сделай до выпуска «${relName(i)}» [${r.id}] пункт аудита ${p.no}: ${p.t}. Он связан с разделом «${by(p.x).t}» [${p.x}]. Сначала в тестовой игре, не заливай без моего «заливай».`), 'Сделать до выпуска')],
        btn('b s', () => { S.aud = { ...S.aud, [`${p.key}:${r.id}`]: 1 }; save(); s.draw(); toast('В этом выпуске больше не напомню', 'Вернуть', () => { const a = { ...S.aud }; delete a[`${p.key}:${r.id}`]; S.aud = a; save(); if (KIT.busy()) s.draw(); else draw(); }); }, 'Не в этом выпуске')))); }); }, draw);
  }
  // how ready a waiting release is: checked, or what has to be made first
  function ready(xs) { const raw = xs.filter(x => !inTest(x)), t = xs.filter(inTest), a = add(t, lookOk), b = add(t, lookN); return raw.length ? pill('Не готов', 'warn') : pill(`${a} из ${b}`, a === b ? 'good' : ''); }
  function relCard(r, i) {
    const xs = i === 99 ? items.filter(x => pos(x) === 99) : inRel(r), k = kindOf(xs), raw = xs.filter(x => !inTest(x)); if (i === 99 && !xs.length) return '';
    const say = !xs.length ? ['Пока пусто'] : i === 99 ? [count(xs.length) + ' без выпуска'] : [dot(k), raw.length ? `Сначала сделать: ${names(raw)}` : `${KINDS[rank(k)][2]}, ${count(xs.length)}, примерно ${guess(i)}`];
    if (!i) return el('div', 'hero q now', el('div', 'h', ...head('1', relName(0), [dot(k), `${r.t ? r.t + '. ' : ''}${KINDS[rank(k)][2]}, ${count(xs.length)}, примерно ${guess(0)}`])), el('div', 'group', ...sorted(xs).map(x => row(x))), nearRow(0));
    const id = i === 99 ? 'off' : r.id, d = el('details', 'hero q', el('summary', 'h', ...head(i === 99 ? I('box') : i + 1, relName(i), say, i === 99 || !xs.length ? '' : ready(xs))), xs.length ? el('div', 'group', ...sorted(xs).map(x => row(x))) : '', i === 99 ? '' : nearRow(i), i === 99 ? '' : el('div', 'ed', btn('b s', () => editRel(r.id), I('edit'), 'Изменить выпуск'))); d.dataset.rel = id;
    d.open = (S.view.o || {})[id] ?? i === 1; d.querySelector('summary').onclick = () => { S.view.o = { ...(S.view.o || {}), [id]: !d.open }; save(); }; return d;
  }
  // the name, the place in the queue, and removal: its sections stay, without a release
  function editRel(id) {
    const list = () => rels().map(r => ({ id: r.id, t: r.t })), at = () => rels().findIndex(r => r.id === id); if (at() < 1) return;
    sheet('Выпуск', s => {
      const i = at(), xs = items.filter(x => relOf(x) === id), t = el('input'), put = l => { S.rel = { ...S.rel, l }; save(); }, go = (d, n) => { const b = btn('b', () => { const l = list(); l.splice(i + d, 0, ...l.splice(i, 1)); put(l); if (at() < 1) { history.back(); toast(`«${relName(1)}» теперь второй, а этот выпуск ближайший`); } else { s.draw(); s.body.querySelector('.two .b:not(:disabled)').focus(); } }, n); b.disabled = d < 0 ? i < 1 : i === rels().length - 1; return b; };
      t.maxLength = 30; t.placeholder = relName(i); t.value = rels()[i].t || ''; t.oninput = () => { const l = list(); l[at()].t = t.value.trim() || undefined; put(l); };
      s.body.append(el('label', 'f', 'Название', t), block(`Место в очереди: ${i + 1} из ${rels().length}`, el('div', 'two', go(-1, '↑ Раньше'), go(1, '↓ Позже')), i === 1 ? el('p', 'small', '«Раньше» сделает этот выпуск ближайшим.') : ''), block('Что внутри', el('p', '', names(xs) || 'Пока пусто. Перенеси сюда разделы кнопкой со стрелками.')));
      s.foot.append(btn('b main wide', () => history.back(), 'Готово'), btn('b wide', () => choose('Удалить выпуск?', xs.length ? `${count(xs.length)} уйдут на потом: ${names(xs)}.` : 'Он пустой.', [['Удалить', 'main', () => { const old = S.rel; S.rel = { l: list().filter(r => r.id !== id), gone: [...(old.gone || []), id] }; save(); history.back(); toast('Выпуск удалён', 'Вернуть', () => { S.rel = old; save(); draw(); }); }]]), 'Удалить выпуск'));
    }, () => { draw(); document.querySelector(`[data-rel="${id}"] summary`)?.focus({ preventScroll: true }); });
  }
  // «Выпуск»: the nearest release, its way of four steps, the sections and one button for what comes next. Everything about the queue is on its own page
  let allRows = false;
  const said1 = () => S.last ? el('p', 'small said-at', `Команда скопирована ${when(S.last.at)}, ${count(S.last.n)}. Как идёт работа, видно в чате.`) : '', line1 = (id, i, t, d, f, p) => { const b = btn('li', f, I(i), el('span', 'g', el('b', '', t), d ? el('small', '', d) : ''), p || '', I('next')); b.id = id; return b; };
  function relPage(A) {
    const r = rels()[0], xs = inRel(r), l = sorted(xs), cut = l.length > 7 && !allRows ? 5 : l.length, more = cut < l.length ? btn('more3', () => { allRows = true; draw(); }, `Показать ещё ${l.length - cut}`, I('next')) : '';
    A.append(el('div', 'hero q now', el('div', 'h', el('span', 'g', el('b', 'big', `${r.t || KINDS[rank(kindOf(xs))][2]}, примерно ${guess(0)}`), el('small', '', dot(kindOf(xs)), `Ближайший выпуск, ${count(xs.length)}`))), way(1)));
    A.append(xs.length ? el('div', 'group', ...l.slice(0, cut).map(x => row(x, 1)), more) : el('p', 'note', I('info'), el('span', '', 'Пока пусто. Добавь разделы в «Изменить состав».')), step(), said1());
    const q0 = sqlOf(chosen()).filter(v => !has(v, 'm')), q = q0.filter(v => v.p), D = U.dues(), near = nearOf(0).filter(p => p.soon).length;
    A.append(el('div', 'lines', line1('queue', 'sort', 'Изменить состав', 'Что входит и порядок выпусков', () => goTo('queue')), near ? line1('nearB', 'link', 'Из аудита желательно', 'Чтобы вышло полноценно', () => nearSheet(0), pill(String(near), 'warn')) : '', line1('sqlB', 'db', 'SQL за ПК', D ? 'Осталось с прошлого выпуска' : q.length ? `Для выпуска: ${files(q.length)}` : q0.length ? 'Файл для выпуска ещё пишется' : 'Запускать сейчас нечего', () => goTo('sql'), D ? pill(String(D.left.length), D.out ? 'warn' : '') : ''), jobsNow().length ? line1('cloudB', 'cloud', 'Cloudflare', 'Сервер игры вдвоём', () => goTo('cloud')) : ''));
    if (lost) A.append(el('p', 'small foot-note', 'Очередь не сохраняется: браузер запретил хранение на этом устройстве.'));
  }
  function queuePage(A) {
    const L = rels(); L.forEach((r, i) => A.append(relCard(r, i)));
    A.append(el('p', 'small said-at', 'Номера версий примерные. Они идут по порядку выпусков, а не по размеру.'));
    if (L.length < FULL) { const b = btn('b wide', () => { const id = newRel(); save(); draw(); editRel(id); }, I('plus'), 'Добавить выпуск'); b.id = 'add'; A.append(b); } A.append(relCard(null, 99));
    A.append(el('p', 'small foot-note', lost ? 'Очередь не сохраняется: браузер запретил хранение на этом устройстве.' : `Стрелки справа переносят раздел в другой выпуск. Очередь и заметки хранятся на этом устройстве. Список обновлён ${U.date}.`));
  }
  const when = t => new Date(t).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

  // ---------- news, SQL, archive ----------
  // ---------- news: the lines come from the chosen sections, the owner's wording is kept apart ----------
  const MAIN = 4, N = () => S.news, nt = () => (N().t = N().t || {}), line = x => ({ h: x.h || x.t, l: x.n || '', ...(nt()[x.id] || {}) }), // the rules are the game's own (08b-news.js, «Метки масштаба обновлений»): the whole update is as big as its biggest change
    KINDS = [['patch', '🟢 Патч', 'Патч', 'Мелкие исправления: ошибки, баланс отдельных предметов, вид кнопок и графика.'], ['update', '🔵 Обновление', 'Обновление', 'Новый контент и удобство: скины, питомцы, задания, баланс, меню и настройки.'], ['season', '⭐ Большое обновление', 'Большое', 'Большие перемены: новые системы, сезоны, крупная переделка интерфейса.']], rank = k => KINDS.findIndex(q => q[0] === k), size = x => (N().sz || {})[x.id] || x.k || 'update',
    biggest = () => chosen().filter(shown).reduce((m, x) => !m || rank(size(x)) > rank(size(m)) ? x : m, null), rule = () => { const b = biggest(); return KINDS.find(k => k[0] === (b ? size(b) : 'patch')); }, kind = () => KINDS.find(k => k[0] === N().kind) || rule(), dot = k => { const i = el('i', 'nk k-' + k); i.title = KINDS[rank(k)][2]; return i; }, flat = () => kind()[0] === 'patch';
  const shown = x => !(N().hide || {})[x.id] && !!line(x).l.trim(), place = x => { const i = (N().order || []).indexOf(x.id); return i < 0 ? 1000 - rank(size(x)) * 100 + items.indexOf(x) : i; }; // bigger changes first, unless moved by hand
  const lines = () => { const a = chosen().filter(shown).sort((p, q) => place(p) - place(q)), pick = x => (N().main || {})[x.id], own = a.filter(x => pick(x) ?? !!x.star).slice(0, MAIN), // free places go to the next biggest changes, so a small update has its tiles too
      auto = a.filter(x => !own.includes(x) && pick(x) === undefined && size(x) !== 'patch').slice(0, MAIN - own.length), m = flat() ? [] : a.filter(x => own.includes(x) || auto.includes(x)); return { a, main: m, auto: flat() ? [] : auto, more: a.filter(x => !m.includes(x)), off: chosen().filter(x => !shown(x)) }; };
  const missing = () => { return [(N().title || '').trim() ? '' : 'название', (N().lead || '').trim() ? '' : 'вступление'].filter(Boolean); };
  const draft = () => { const L = lines(), t = (N().title || '').trim(), v = (N().ver || '').trim(), l = (N().lead || '').trim(), f = x => `${KINDS[rank(size(x))][1].split(' ')[0]} ${line(x).h.trim()}: ${line(x).l.trim()}`; return [[kind()[1] + (v ? ' ' + v : ''), t, l].filter(Boolean).join('\n'), L.main.length ? 'Главное\n' + L.main.map((x, i) => `${i + 1}. ${f(x)}`).join('\n') : '', L.more.length ? (flat() ? 'Что изменилось\n' : 'Ещё в обновлении\n') + L.more.map(x => '• ' + f(x)).join('\n') : ''].filter(Boolean).join('\n\n'); };
  // how the news looks in the game: said in the launch itself, or a list may come out instead of tiles
  const newsForm = () => flat() ? 'Вид в игре: короткий список, без плиток.' : 'Вид в игре: плитки с картинками. У каждой строки своя плитка, в её окне снимок самой игры, фраза и до пяти пунктов. Покажи мне картинкой до выхода.';
  const newsAsk = () => `Проверь новость обновления «Капли 3D»: ошибки, понятно ли игрокам, правда ли всё это есть в тесте. Переведи на английский и покажи результат.\n\n${draft()}${missing().length ? `\n\nНе заполнено: ${missing().join(', ')}. Предложи варианты.` : ''}\n\nВ игру ничего не заливай без моего «заливай».`;
  const field = (name, k, max, hint, big, v, set) => { const t = el(big ? 'textarea' : 'input'), c = el('small'), n = () => { c.textContent = `${t.value.length} из ${max} знаков`; }; t.maxLength = max; t.placeholder = hint; t.value = v; t.dataset.k = k; n(); t.oninput = () => { set(t.value); save(); n(); }; return el('label', 'f', name, t, c); };
  const nextVer = () => { const v = (ver.main || '2.7.15').split('.').map(Number); return flat() ? `${v[0]}.${v[1]}.${(v[2] || 0) + 1}` : `${v[0]}.${v[1] + 1}.0`; };
  // which kind of update it is: seen at once, with the rule and the reason
  function kinds() {
    const k = kind(), r = rule(), b = biggest(), c = el('div', 'chips third'); c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Вид обновления');
    KINDS.forEach(q => c.append(press(btn('', () => { if (q[0] === r[0]) delete N().kind; else N().kind = q[0]; save(); draw(); document.querySelector('.kinds [aria-pressed=true]').focus({ preventScroll: true }); }, dot(q[0]), q[2]), q === k)));
    return el('div', 'card kinds', el('b', '', 'Вид обновления'), c, el('p', 'small', k[3] + (k === r && b ? ` Самое крупное здесь: «${line(b).h}».` : '')), k === r ? '' : el('p', 'note rep', I('info'), el('span', '', `По правилам игры это «${r[2]}»${b ? `: самое крупное здесь «${line(b).h}»` : ''}.`)));
  }
  // ---------- the post for Telegram: Claude writes it for the release (U.post), before that it is put together from the news. The owner's own words are kept per release ----------
  const PLAY = '▶️ Играть в Telegram: https://t.me/Kapli3D_Bot\n▶️ Играть на PlayDev: https://playdev.ru/ru/game/kapli-3d', GAME = 'https://david0011115.github.io/qr-catalog-template/kapli-3d/', TGMAX = 1024, TGROWS = 16, // Telegram: a caption of a picture is up to 1024 signs. There is no limit of lines, 16 with the empty ones is what fits a phone together with the picture
    rowsOf = t => t.split('\n').length, P = U.post || {}, waits = () => !!P.rel && !P.out && (U.archive[0] || {}).rel === P.rel;
  function postOf(id) {
    if (P.rel === id) return { ...P, id };
    const L = lines(), ver = (N().ver || '').trim() || nextVer(), all = [...L.main, ...L.more], t = (N().title || '').trim(), l = (N().lead || '').trim(), rows = all.slice(0, 6).map(x => `🔹 ${line(x).h.trim()}: ${line(x).l.trim()}`);
    const make = () => [`💧 Капли 3D ${ver}${t ? ': ' + t : ''}`, l, rows.join('\n'), PLAY].filter(Boolean).join('\n\n'); while (rows.length > 1 && (make().length > TGMAX || rowsOf(make()) > TGROWS)) rows.pop();
    return { id, ver, auto: 1, text: make().slice(0, TGMAX) };
  }
  const myPost = id => (N().tg || {})[id], setPost = (id, v) => { const g = { ...(N().tg || {}) }; if (v === undefined) delete g[id]; else g[id] = v; N().tg = g; save(); };
  const postEdited = () => { const p = postOf(rels()[0].id), t = myPost(p.id); return t !== undefined && t !== p.text ? t : ''; };
  function post(id) {
    const p = postOf(id); let file = null; // the picture is loaded beforehand: the phone opens «Поделиться» only right after a tap
    if (p.pic) fetch(p.pic).then(r => r.ok ? r.blob() : null).then(b => { if (b) file = new File([b], `kapli-3d-${p.ver}.jpg`, { type: 'image/jpeg' }); }).catch(() => {});
    sheet('Пост для Telegram', s => {
      const t = el('textarea'), c = el('small'), val = () => t.value.trim(), n = () => { const r = rowsOf(t.value.trim()), long = r > TGROWS; c.textContent = `${t.value.length} из ${TGMAX} знаков, строк: ${r}` + (long ? `. Длинно: лучше до ${TGROWS}, чтобы пост был виден целиком` : ''); c.classList.toggle('long', long); }; c.id = 'tgCount'; t.id = 'tg'; t.className = 'post'; t.maxLength = TGMAX; t.value = myPost(id) ?? p.text; n();
      const keep = btn('b wide', () => { const old = myPost(id); setPost(id); s.draw(); toast('Исходный текст вернулся', 'Отменить', () => { setPost(id, old); if (s.body.isConnected) s.draw(); }); }, 'Вернуть исходный текст'), upd = () => { keep.hidden = myPost(id) === undefined; }; t.oninput = () => { setPost(id, t.value === p.text ? undefined : t.value); n(); upd(); }; upd();
      if (p.pic) { const i = el('img', 'post-pic'); i.src = p.pic; i.alt = 'Картинка к посту'; s.body.append(i); }
      s.body.append(el('label', 'f', 'Текст поста', t, c), keep, el('p', 'small', p.auto ? 'Собран из новости. Окончательный текст и картинку Claude подготовит вместе с выпуском.' : waits() && id === P.rel ? 'Обновление уже у игроков, пост можно выкладывать.' : 'Выкладывай после выхода обновления: до него игроки ничего нового не увидят.'));
      const share = btn('b main wide', async () => {
        const text = val(); if (!text) return toast('Сначала напиши текст.'); const d = file && navigator.canShare && navigator.canShare({ files: [file] }) ? { files: [file], text } : { text }; copy(text); // some phones pass the picture without the words: they are in the clipboard then
        if (navigator.share) { try { await navigator.share(d); toast('Если текст не вставился, вставь его сам: он скопирован.'); } catch (e) { if (e.name !== 'AbortError') toast('Не открылось. Скопируй текст и вставь в Telegram.'); } return; }
        const link = (text.match(/https?:\/\/\S+/) || [GAME])[0]; window.open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text.replace(link, '').trim())}`, '_blank', 'noopener');
      }, 'Поделиться в Telegram'), cp = btn('b', async () => { toast(await copy(val()) ? 'Текст скопирован' : 'Не скопировалось. Попробуй ещё раз.'); }, 'Скопировать текст'), row = el('div', 'two', cp); if (p.pic) { const a = el('a', 'b', 'Скачать картинку'); a.href = p.pic; a.download = `kapli-3d-${p.ver}.jpg`; row.append(a); }
      s.foot.append(share, row);
    }, draw);
  }
  const publish = () => toChat(`Публикуй пост о версии ${P.ver} в официальном Telegram.${myPost(P.rel) !== undefined && myPost(P.rel) !== P.text ? `\n\nТЕКСТ ПОСТА, я поправил:\n${myPost(P.rel)}` : ''}`);
  const headline = () => sheet('Название и вступление', s => {
    s.body.append(field('Название', 'title', 60, 'Например: Спокойная тема и новое меню', 0, N().title || '', v => { N().title = v; }), field('Вступление', 'lead', 160, 'Одна-две фразы о главном', 1, N().lead || '', v => { N().lead = v; }), field('Номер версии', 'ver', 12, 'Например: ' + nextVer(), 0, N().ver || '', v => { N().ver = v; }));
    s.foot.append(btn('b main wide', () => history.back(), 'Готово'));
  }, draw);
  const lineEdit = x => sheet(x.t, s => {
    const L = lines(), is = L.main.includes(x), vis = shown(x), G2 = is ? L.main : L.more, at = G2.indexOf(x), full = !is && L.main.length - L.auto.length >= MAIN, own = nt()[x.id], set = k => v => { nt()[x.id] = { ...(nt()[x.id] || {}), [k]: v }; };
    const tg = (t, d, v, f, no) => { const b = btn('switch', () => { f(!v); save(); s.draw(); [...s.body.querySelectorAll('.switch')].find(q => q.getAttribute('aria-label') === t)?.focus(); }); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', v); b.setAttribute('aria-label', t); b.disabled = !!no; return el('li', '', el('span', 'g', el('b', '', t), el('small', '', d)), b); };
    const move = d => btn('b', () => { const g = [...G2]; g.splice(at, 1); g.splice(at + d, 0, x); N().order = [...(is ? [...g, ...L.more] : [...L.main, ...g])].map(y => y.id); save(); s.draw(); }, d < 0 ? '↑ Выше' : '↓ Ниже'), up = move(-1), dn = move(1); up.disabled = at < 1; dn.disabled = at < 0 || at === G2.length - 1;
    s.body.append(field('Заголовок для игроков', 'h', 40, 'Коротко, 2-4 слова', 0, line(x).h, set('h')), field('Что изменилось', 'l', 120, 'Одна понятная фраза', 1, line(x).l, set('l')));
    const sc = el('div', 'chips third'); KINDS.forEach(q => sc.append(press(btn('', () => { N().sz = { ...(N().sz || {}), [x.id]: q[0] }; save(); s.draw(); s.body.querySelector('.third [aria-pressed=true]').focus(); }, dot(q[0]), q[2]), size(x) === q[0]))); s.body.append(block('Вид изменения', sc, el('p', 'small', KINDS[rank(size(x))][3])));
    s.body.append(el('ul', 'rows', flat() ? '' : tg('Главное', full ? `Уже выбрано ${MAIN}. Сначала убери одно` : L.auto.includes(x) ? 'Выбрано само: место было свободно' : 'Отдельная плитка на постере', is, v => { N().main = { ...(N().main || {}), [x.id]: v }; }, full || !vis), tg('Показывать в новости', 'Выключи, если игрокам это не нужно', !(N().hide || {})[x.id], v => { N().hide = { ...(N().hide || {}), [x.id]: !v }; })));
    if (vis) s.body.append(block(`Место в списке: ${at + 1} из ${G2.length}`, el('div', 'two', up, dn))); s.foot.append(btn('b main wide', () => history.back(), 'Готово'));
    if (own && x.n) s.foot.append(btn('b wide', () => { delete nt()[x.id]; save(); s.draw(); toast('Исходный текст вернулся', 'Отменить', () => { nt()[x.id] = own; save(); if (s.body.isConnected) s.draw(); else draw(); }); }, 'Вернуть исходный текст'));
  }, () => { draw(); document.querySelector(`[data-line="${x.id}"]`)?.focus({ preventScroll: true }); });
  const tgRow = () => { const id = rels()[0].id, b = btn('open', () => post(id), tile('send'), el('span', 'g', el('b', '', 'Для Telegram'), el('small', '', postEdited() ? 'Пост с твоими правками' : P.rel === id ? 'Пост готов, с картинкой' : 'Короткий пост из этой новости')), I('next')); b.id = 'tgRow'; return el('div', 'group tgr', el('div', 'rw c-b', b)); };
  // after the release the post is the last step: first the main game is looked at, then «публикуй»
  function postCard() {
    if (!waits()) return P.out && (U.archive[0] || {}).rel === P.rel ? el('p', 'note', I('yes'), el('span', '', `Пост о ${P.ver} вышел в Telegram: ${P.out}.`)) : '';
    const a = X.after(), ok = !a || a.done || (!a.bad && (a.now ? a.ok.filter(i => i < a.now).length === a.now : a.ok.length > 0)), see = btn('b s', () => post(P.rel), 'Посмотреть'); see.id = 'tgSee'; const pub = btn('b main s', publish, 'Публикуй'); pub.id = 'tgPub';
    return el('div', 'card tgp', el('b', '', 'Пост в Telegram'), el('p', 'small', ok ? `Последний шаг выпуска ${P.ver}. «Публикуй» скопирует текст для чата, пост выложит бот.` : 'Сначала проверь основную игру, потом выкладывай пост.'), el('div', 'tags', see, ok ? pub : ''));
  }
  function newsPage(A) {
    const L = lines(), v = N().v === 'game' ? 'game' : 'text', seg = el('div', 'seg'); [['text', 'Текст'], ['game', 'Как в игре']].forEach(([k, t]) => seg.append(press(btn('', () => { N().v = k; save(); draw(); document.querySelector('.seg [aria-pressed=true]').focus({ preventScroll: true }); }, t), v === k)));
    if (v === 'game') {
      const t = (N().title || '').trim(), l = (N().lead || '').trim(), g = el('div', 'game', el('small', 'kd', kind()[1] + ((N().ver || '').trim() ? ' · ' + N().ver.trim() : '')), el('h2', t ? '' : 'nil', t || 'Название ещё не написано'), el('p', l ? '' : 'nil', l || 'Вступление ещё не написано'));
      const feed = el('div', 'feed', el('div', 'lg', ...KINDS.map(q => el('span', '', dot(q[0]), q[0] === 'season' ? 'большое обновление' : q[2].toLowerCase()))), el('div', 'it', dot(kind()[0]), el('b', '', (N().ver || '').trim() || nextVer()), el('span', 'g', t || 'Название')));
      if (flat()) { const all = L.more, u = el('ul', '', ...all.slice(0, 6).map(x => el('li', '', el('b', '', line(x).h + ': '), line(x).l))); g.append(u); if (all.length > 6) g.append(el('p', '', `ещё ${all.length - 6}`)); g.append(el('b', 'hh', 'В списке обновлений'), feed); A.append(seg, g, el('p', 'small foot-note', 'Патч в игре показан коротким списком, без плиток. Примерный вид.')); return; }
      if (L.main.length) g.append(el('div', 'ps', ...L.main.map((x, i) => el('div', 'pt n-' + x.c, el('i', '', i + 1), I(x.i), el('b', '', line(x).h), el('small', '', line(x).l))))); if (L.more.length) g.append(el('b', 'hh', 'Ещё в обновлении'), el('ul', '', ...L.more.map(x => el('li', '', el('b', '', line(x).h + ': '), line(x).l)))); g.append(el('b', 'hh', 'В списке обновлений'), feed);
      A.append(seg, g, el('p', 'small foot-note', 'Примерный вид. Точный Claude покажет в тестовой игре перед выходом.')); return;
    }
    const m = missing(), t = (N().title || '').trim(), hd = btn('open', headline, tile('news', 1), el('span', 'g', el('b', 'big', t || 'Название новости'), el('small', '', (N().lead || '').trim() || 'Нажми, чтобы написать название и вступление')), I('edit')); hd.id = 'headline';
    A.append(el('div', 'hero nh c-v', hd, el('div', 'nx' + (m.length ? '' : ' fine'), el('span', 'g', el('small', '', m.length ? 'Осталось' : 'Готово'), el('b', '', m.length ? m.join(', ').replace(/^./, c => c.toUpperCase()) : 'Новость заполнена')))), tgRow(), kinds(), seg);
    const r = x => { const b = btn('open', () => lineEdit(x), KIT.med(x), el('span', 'g', el('b', '', dot(size(x)), line(x).h), el('small', '', !line(x).l.trim() ? 'Текста пока нет' : (N().hide || {})[x.id] ? 'Скрыто: выйдет, но без строки в новости' : line(x).l)), I('edit')); b.dataset.line = x.id; return el('div', 'rw c-' + x.c, b); }, sec = (h, a) => { if (a.length) A.append(el('h3', 'day', h), el('div', 'group', ...a.map(r))); };
    sec(`Главное, ${L.main.length} из ${MAIN}`, L.main); if (L.auto.length) A.append(el('p', 'small', `Выбрано само: ${L.auto.map(x => `«${line(x).h}»`).join(', ')}. Чтобы поменять, нажми на строку.`)); sec(`${flat() ? 'Что изменилось' : 'Ещё в обновлении'}, ${L.more.length}`, L.more); sec(`Не попадёт в новость, ${L.off.length}`, L.off);
    A.append(el('p', 'small foot-note', 'Строки берутся из разделов, которые стоят в ближайшем выпуске. Твои правки сохраняются, даже если раздел перенести и вернуть.'));
  }
  function links(q, test) {
    const L = el('div', 'tags'); if (q.p) L.append(link('Файл', REPO + q.p, 'main')); if (test && q.p) L.append(link('Тестовая база', BASE.t)); if (q.go) L.append(link('Основная база', BASE.m));
    if (q.c) { const b = btn('b s', async () => { b.textContent = await copy(q.c) ? 'Скопировано' : 'Не скопировалось'; setTimeout(() => { b.textContent = 'Скопировать проверку'; }, 2000); }, 'Скопировать проверку'); L.append(b); } return L;
  }
  // where a file stands: the test base first, then the main one. The owner's own mark waits for Claude to enter it into the list
  const files = n => n + (n % 10 === 1 && n % 100 !== 11 ? ' файл' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? ' файла' : ' файлов'), has = (q, b) => q[b] === 'ok' || !!S.sql[q.f + ':' + b], sqlAt = q => !has(q, 't') ? 't' : !has(q, 'm') ? 'm' : 'done', word = (q, b) => q[b] !== 'ok' && has(q, b) ? 'готово, отметил владелец' : QS[q[b]] || QS.no;
  function sqlStep(q, i, main) {
    const B = main ? ['основной', 'Основная база', BASE.m, 'm'] : ['тестовой', 'Тестовая база', BASE.t, 't'], chk = btn('b main s', async () => { toast(await copy(q.c) ? 'Проверка скопирована. Открой базу и вставь.' : 'Не скопировалось. Попробуй ещё раз.'); }, 'Скопировать проверку'), stp = (n, t, ...b) => el('div', 'step', el('i', '', n), el('div', 'tight', el('p', '', t), b.length ? el('div', 'tags', ...b) : ''));
    const y = btn('b good s', () => { S.sql[q.f + ':' + B[3]] = 1; save(); draw(); toast('Отмечено. Сообщи Claude, он обновит список.', 'Сообщить', () => toChat(`SQL ${q.f} есть в ${B[0]} базе: проверка ответила ok = true. Обнови список.`)); }, 'Да, ok = true');
    return el('div', 'stepbox', el('b', '', `Шаг ${i + 1}. ${q.r || q.f}`), el('small', '', `${q.f}, ${B[1].toLowerCase()}`), main ? el('p', 'note bad', I('shield'), el('span', '', 'Здесь настоящие игроки. Запускай, только если мы договорились об этом в чате.')) : '', q.hard ? el('p', 'note bad', I('flag'), el('span', '', el('b', '', 'Необратимый. '), q.d)) : q.d ? el('p', 'note rep', I('info'), el('span', '', q.d)) : '', stp(1, `Скопируй проверку, вставь в ${B[0]} базе и нажми Run.`, chk, link(B[1], B[2])), stp(2, 'Ответ false: открой файл, скопируй его целиком, вставь в базу и нажми Run.', link('Открыть файл', REPO + q.p)), stp(3, 'Запусти проверку ещё раз. Ответ true?', y));
  }
  function sqlCard(x, open) {
    const a = [...x.sqls].sort((p, q) => p.n - q.n), test = a.filter(q => has(q, 't')).length, main = test === a.length, b = main ? 'm' : 't', n = a.filter(q => has(q, b)).length, cur = a.find(q => !has(q, b)), ol = el('ol', 'stp2'), w = new Set(a.map(q => q.w));
    a.forEach((q, i) => { const o = has(q, b), li = el('li', o ? 'ok' : q === cur ? 'now' : '', el('i', '', o ? '✓' : i + 1), el('span', 'g', q.r || q.f), q.hard && !o ? pill('Необратимый', 'bad') : ''); if (q === cur) li.setAttribute('aria-current', 'step'); ol.append(li); });
    const d = el('details', 'card sq c-' + x.c, el('summary', '', KIT.med(x), el('span', 'g', el('b', '', x.t), el('small', '', `${files(a.length)}, ${w.size > 1 ? 'до и после заливки' : w.has('after') ? 'после заливки' : 'до заливки'}`)), pill(n === a.length ? 'Готово' : `${n} из ${a.length}`, n === a.length ? 'good' : 'warn')),
      el('div', '', el('p', 'small', !main ? 'Сначала тестовая база.' : on(x) ? 'Тестовая база готова. Теперь основная.' : 'Тестовая база готова.'), ol, !cur ? '' : main && !on(x) ? el('p', 'note', I('info'), el('span', '', 'Больше ничего не нужно. Основная база понадобится, когда раздел попадёт в ближайший выпуск.')) : main && !cur.go ? el('p', 'note rep', I('shield'), el('span', '', 'Основную базу запускаем вместе, когда готовим выход. Напиши об этом в чат.')) : sqlStep(cur, a.indexOf(cur), main))); d.dataset.sql = x.id; d.open = open; return d;
  }
  // files that do not wait for a release: the state is written down by hand, a file about protection stays in the chat
  let apartOpen = false;
  function apartList() {
    const a = U.apart || [], B = { t: ['Тестовая база', 'тестовая'], m: ['Основная база', 'основная'] }, key = (q, b) => `apart:${q.id}:${b}`, n = a.reduce((v, q) => v + ['t', 'm'].filter(b => q[b][0] === 'no').length, 0); if (!a.length) return '';
    const state = (q, b) => { const [s, w] = q[b]; return s === 'ok' ? ['Выполнен', 'good', w] : s === 'off' ? ['Не нужен', '', w] : s === 'later' ? ['Позже', '', w] : S.sql[key(q, b)] ? ['Сообщи Claude', 'warn', 'Ты отметил запуск'] : ['Не запущен', 'warn', 'Запускаешь ты, за ПК']; };
    const one = q => { const now = ['t', 'm'].filter(b => q[b][0] === 'no'), done = !now.length && !['t', 'm'].some(b => q[b][0] === 'later');
      return el('div', 'stepbox', el('b', '', q.r), el('small', '', q.f + (q.p ? '' : ', файл в чате')), done ? el('div', 'tags', pill('Всё выполнено', 'good')) : '',
        el('p', 'small', q.d), el('p', 'small', q.a ? el('b', '', 'Что делает. ') : '', q.a || 'Что он делает, появится здесь после запуска.'),
        el('ul', 'rows bases', ...['t', 'm'].map(b => { const [t, c, w] = state(q, b); return el('li', '', el('span', 'g', el('b', '', B[b][0]), w ? el('small', '', w) : ''), pill(t, c)); })),
        q.p || now.length ? el('div', 'tags', q.p ? link('Открыть файл', REPO + q.p) : '', ...now.map(b => btn('b good s', () => { S.sql[key(q, b)] = 1; save(); draw(); toChat(`Запустил SQL ${q.f} (${B[b][1]} база), проверка в конце ответила ok = true. Поставь «Выполнен» в HUGIN ID и опиши, что он делает.`); }, 'Запустил, ok = true'))) : ''); };
    const d = el('details', 'card sq c-r', el('summary', '', tile('db'), el('span', 'g', el('b', '', 'Отдельно от выпусков'), el('small', '', 'Из аудита, за ПК')), pill(n ? `Не запущено: ${n}` : 'Готово', n ? 'warn' : 'good')), el('div', '', ...a.map(one)));
    d.dataset.sql = 'apart'; d.open = apartOpen; d.addEventListener('toggle', () => { if (d.isConnected) apartOpen = d.open; }); return d;
  }
  // the reminder: what waits for the computer right after the release, one by one in this order
  function dueCard() {
    const D = U.dues(); if (!D) return ''; const cur = D.left[0], ol = el('ol', 'stp2');
    D.l.forEach((s, i) => { const li = el('li', s.ok ? 'ok' : D.out && s === cur ? 'now' : '', el('i', '', s.ok ? '✓' : i + 1), el('span', 'g', s.r)); if (D.out && s === cur) li.setAttribute('aria-current', 'step'); ol.append(li); });
    if (!D.out) return el('div', 'card tgp due c-r', el('b', '', `Сразу после выпуска ${D.ver}, за ПК`), el('div', 'tags', pill('Пока не запускать', 'warn')), el('p', 'small', D.why + ' Строго по одному: запустил, прислал ответ, получил следующий.'), ol);
    const go = btn('b main wide', () => toChat(`${D.ver} вышла, я за ПК. Давай следующий шаг для основной базы: «${cur.r}». Дай текст и скажи, какой ответ верный.`), 'Начать с Claude'); go.id = 'due';
    return el('div', 'due', el('div', 'hero q now dnow', el('small', '', `Основная база, сейчас ${D.l.indexOf(cur) + 1} из ${D.l.length}`), el('b', 'big', cur.r), el('p', 'small', 'По одному: запустил, прислал ответ, получил следующий. ' + D.why), go), D.l.length > 1 ? el('div', 'card', ol) : '');
  }
  // one line: how many files wait for the computer and which is the first. The main base after a release has its own card (dueCard)
  const waitLine = D => {
    if (D && D.out) return '';
    const a = [...(U.apart || []).filter(q => q.t[0] === 'no' && !S.sql[`apart:${q.id}:t`]).map(q => [q.f, q.r]), ...items.flatMap(x => x.sqls || []).filter(q => q.p && !has(q, 't')).sort((p, q) => p.n - q.n).map(q => [q.f, q.r])];
    const e = el('div', 'hero q now' + (a.length ? '' : ' none'), el('small', '', 'Тестовая база, за ПК'), el('b', 'big', a.length ? `Ждёт запуска: ${files(a.length)}` : 'Запускать нечего'), a.length ? el('p', 'small', 'Первый: ', el('b', '', a[0][0].replace(/\.sql$/, '')), `, «${a[0][1]}».`) : ''); e.id = 'sqlWait'; return e;
  };
  // what is run now stands on top, everything else about the bases is folded under it
  function sqlPage(A) {
    const D = U.dues(), n = (U.apart || []).reduce((v, q) => v + ['t', 'm'].filter(b => q[b][0] === 'no').length, 0) + sqlOf(chosen()).filter(q => q.p && !has(q, 'm')).length, box = el('div'); A.append(dueCard(), waitLine(D)); sqlRest(box);
    if (D) { const d = el('details', 'hero q', el('summary', 'h', el('span', 'g', el('b', 'big', 'Остальное про базы'), el('small', '', 'Файлы по разделам и отдельные')), n ? pill(`Не запущено: ${n}`, 'warn') : pill('Готово', 'good')), box); box.className = 'in1'; d.id = 'sqlRest'; d.open = !!S.view.sr; d.querySelector('summary').addEventListener('click', () => { S.view.sr = !d.open; save(); }); A.append(d); } else A.append(box);
    const all = el('a', 'li', I('doc'), el('span', 'g', el('b', '', 'Все файлы SQL'), el('small', '', 'Справочник: что делает каждый')), I('next')); all.href = 'sql.html'; A.append(el('div', 'lines', all, line1('cloudB', 'cloud', 'Cloudflare', 'Сервер игры вдвоём', () => goTo('cloud'))));
  }
  function sqlRest(A) {
    const more = broken().find(p => (p.to.sqls || []).some(v => !has(v, 'm'))), need = chosen(), qa = sqlOf(need).filter(v => !has(v, 'm')), q = qa.filter(v => v.p), all = items.filter(x => x.sqls && x.sqls.some(v => !has(v, 'm'))), run = x => x.sqls.every(v => v.p), was = [...document.querySelectorAll('.sq')].map(d => [d.dataset.sql, d.open]), by1 = (a, b) => Math.min(...a.sqls.map(v => v.n)) - Math.min(...b.sqls.map(v => v.n));
    // everything that is left waits for the release itself: nothing to run now
    const late = !!qa.length && !more && qa.every(v => v.w === 'after' && has(v, 't')); if (late) A.append(el('p', 'note', I('yes'), el('span', '', el('b', '', 'До выпуска запускать нечего. '), `Файлов на потом: ${qa.length}, они ниже по разделам.`)));
    else A.append(el('p', 'note' + (q.length || qa.length || more ? ' rep' : ''), I(q.length ? 'db' : qa.length || more ? 'info' : 'yes'), el('span', '', el('b', '', q.length ? `Для ближайшего выпуска: ${files(q.length)}. ` : qa.length ? 'Для ближайшего выпуска файла ещё нет. ' : 'Ближайшему выпуску база не нужна. '), q.length ? 'Начни с тестовой базы.' : '', qa.length > q.length ? ` Его пишет Claude: ${names([...new Set(qa.filter(v => !v.p).map(v => v.x))])}.` : '', !qa.length && !more ? `В нём ${count(need.length)}, база не меняется.` : '', more ? ` С разделом «${more.to.t}» понадобится файл для базы.` : '')));
    A.append(apartList());
    const L = [[late ? 'После выпуска' : 'Нужно сейчас', all.filter(x => run(x) && on(x))], ['Понадобится позже', all.filter(x => run(x) && !on(x))]]; let first = true;
    L.forEach(([h, a]) => { if (!a.length) return; A.append(el('h3', 'day', h)); a.sort(by1).forEach(x => { const o = was.find(v => v[0] === x.id); A.append(sqlCard(x, o ? o[1] : first)); first = false; }); });
    const w = all.filter(x => !run(x)); if (w.length) A.append(el('h3', 'day', 'Файлы готовит Claude'), el('div', 'group', ...w.map(x => { const o = btn('open', () => openItem(x), KIT.med(x), el('span', 'g', el('b', '', x.t), el('span', 'mk1', pill(x.sqls[0].t === 'ok' ? 'Для основной не собран' : 'Файла ещё нет')))); o.dataset.open = x.id; return el('div', 'rw c-' + x.c, o); })));
  }
  // ---------- Cloudflare: the server of the two-player games. Claude does this work, the owner allows it and enters the keys ----------
  const live = {}, C = U.cloud, wait = () => C.jobs.reduce((n, j) => n + j.steps.filter(q => !q.ok).length, 0);
  function ping(v, p) { p.className = 'pill'; p.textContent = 'Проверяю…'; const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); fetch(v.url + '/health', { cache: 'no-store', signal: c.signal }).then(r => r.ok ? r.json() : {}).then(r => !!r.ok).catch(() => false).then(ok => { clearTimeout(t); live[v.id] = ok; p.className = 'pill ' + (ok ? 'good' : 'bad'); p.textContent = ok ? 'Отвечает' : navigator.onLine ? 'Не отвечает' : 'Нет сети'; }); }
  function cloudPage(A) {
    A.append(el('p', 'note' + (C.warn ? ' rep' : ''), I(C.warn ? 'info' : 'yes'), el('span', '', C.warn || 'Всё работает, делать ничего не нужно.')), el('h3', 'day', 'Серверы'));
    C.servers.forEach(v => { const p = el('span', 'pill warn', 'Ещё нет'), c = el('div', 'card', el('div', 'row c-' + v.c, tile('cloud'), el('span', 'g', el('b', '', v.t), el('small', '', v.name)), p), el('p', 'small', v.d)); if (v.url) { p.setAttribute('role', 'status'); if (v.id in live) { p.className = 'pill ' + (live[v.id] ? 'good' : 'bad'); p.textContent = live[v.id] ? 'Отвечает' : 'Не отвечает'; } else ping(v, p); c.append(el('div', 'tags', btn('b s', () => ping(v, p), 'Проверить ещё раз'))); } A.append(c); });
    A.append(el('h3', 'day', 'Что сделать')); C.jobs.forEach((j, k) => {
      const n = j.steps.filter(q => q.ok).length, cur = j.steps.find(q => !q.ok), ol = KIT.steps(j.steps.map(q => ({ ...q, who: q.me ? 'you' : '', ...window.PLANS.links(j.steps.map(v => v.t), q.n, i => j.steps[i].ok) })), { go: toPlan, key: 'c:' + j.t, what: `Cloudflare, «${j.t}»`, then: draw });
      const d = el('details', 'card sq c-' + j.c, el('summary', '', tile(j.i), el('span', 'g', el('b', '', j.t), el('small', '', j.s)), pill(cur ? `${n} из ${j.steps.length}` : 'Готово', cur ? 'warn' : 'good')), el('div', '', el('p', 'small', j.d), KIT.hint(ol), ol, ol.bar || '', j.note ? el('p', 'note rep', I('shield'), el('span', '', j.note)) : '', cur ? btn('b main', () => toChat(j.say), j.go || 'Поручить Claude') : '')); d.open = !k; A.append(d);
    });
    A.append(el('div', 'gap', link('Открыть Cloudflare', 'https://dash.cloudflare.com/?to=/:account/workers-and-pages', 'wide')));
  }

  // ---------- the main game ----------
  // what is wrong in it, and two requests: to mend at once, past the queue, or to return the former version
  function plea(r, was, send, typed) {
    const t = el('textarea'), T = () => t.value.trim(), go = (f, c, n) => btn('b wide ' + c, () => send(T(), f()), n), v = () => r.ver ? ` ${r.ver}` : '';
    const fix = go(() => `СРОЧНО. Проблема в основной игре «Капли 3D»${v()}: ${T()}\n\nНайди причину и исправь только её, прямо в основной, без новинок из теста, и то же исправление внеси в тест. Очередь выпусков не меняй. Проверь и покажи результат. Если быстро не исправить, предложи вернуть прежнюю версию. В основную игру ничего не заливай без моего «заливай».`, 'main', 'Попросить исправить');
    const back = go(() => `Нужен откат основной игры «Капли 3D» с версии${v()}${r.tag ? ` к метке ${r.tag}` : ''}. Причина: ${T()}\n\nСначала напиши, что вернётся, а что останется (база не откатывается), и подожди моего «заливай откат».`, '', 'Вернуть прошлую версию');
    const set = () => { fix.disabled = back.disabled = !T(); }; t.maxLength = 500; t.placeholder = 'Например: после обновления не открывается магазин'; t.value = was || ''; t.oninput = () => { set(); if (typed) typed(t.value); }; set(); return [el('label', 'f', 'Что не так в основной игре?', t), fix, back];
  }
  let sosT = ''; // what he has begun to write stays while he looks at another place
  function sosPage(A) {
    const last = L.find(e => e.sos || (e.v !== undefined && e.f)); A.append(el('div', 'sos1', ...plea({ get ver() { return ver.main; }, tag: (U.archive[0] || {}).tag }, sosT, async (T, txt) => { if (await toChat(txt)) { sosT = ''; draw(); } }, v => { sosT = v; }), el('p', 'small', 'Claude исправит только это. Очередь выпусков не изменится, новое из теста к игрокам не попадёт. Без «заливай» ничего не уйдёт.')), errCard(),
      el('div', 'lines', last ? line1('lastfix', 'tool', 'Последнее исправление', last.v && !last.t.includes(last.v) ? `${last.v}, ${last.t}` : last.t.replace(/^Исправление /, ''), () => goTo('fix')) : '', line1('lv', 'clock', 'Возврат прошлой версии', window.BACKS.list.length ? 'Что возвращали и чем закончилось' : 'Как проходит и какие бывают степени', () => goTo('back'))));
  }
  // the errors the game writes down by itself. Their texts are only in the main base, so the owner runs the query
  const ERRS = `select msg as "что случилось", place as "где", count(distinct device) as "у скольких", sum(n) as "сколько раз", max(ver) as "версия", max(at) as "последний раз"\nfrom public.kapli_errors where at > now() - interval '3 days'\ngroup by msg, place order by 3 desc, 4 desc limit 30;`;
  let errOpen = null;
  function errCard() {
    const c = btn('b main s', async () => { toast(await copy(ERRS) ? 'Запрос скопирован. Открой базу, вставь и нажми Run.' : 'Не скопировалось. Попробуй ещё раз.', 'Открыть базу', () => window.open(BASE.m, '_blank', 'noopener')); }, 'Скопировать запрос');
    const d = el('details', 'card sq c-r', el('summary', '', tile('tool'), el('span', 'g', el('b', '', 'Какие ошибки у игроков'), el('small', '', 'Игра записывает их сама'))), el('div', '',
      el('div', 'step', el('i', '', '1'), el('div', 'tight', el('p', '', 'Посмотри, какие ошибки игра записала за три дня. Запрос только читает.'), el('div', 'tags', c))), el('div', 'step', el('i', '', '2'), el('div', 'tight', el('p', '', 'Пришли снимок таблицы в чат. Пусто: ошибок не было.')))));
    d.dataset.sq = 'err'; d.open = !!errOpen; d.querySelector('summary').addEventListener('click', () => { errOpen = !d.open; }); return d;
  }
  function afterCheck(keep) {
    const a = X.after(); if (!a) return; sheet('Проверка ' + a.r.ver, s => {
      s.body.classList.add('slim'); mem({ after: 1 }); const tick = i => { const c = X.after(), l = new Set(c.ok); l.has(i) ? l.delete(i) : l.add(i); c.save({ ok: [...l] }); return l.has(i); }, a = X.after(), r = a.r;
      const auto = el('div', 'group'); window.CHECKS.state().then(v => { if (!v.d) return; const n = v.d.list.filter(q => !q.warn), y = n.filter(q => q.ok === true).length; auto.append(el('div', 'rw c-k', el('div', 'open', tile('pick'), el('span', 'g', el('b', '', 'Проверено автоматически'), el('small', '', 'Версия, открывается ли игра, начинается ли бой'))), pill(v.k === 'old' ? 'Ещё идёт' : `${y} из ${n.length}`, v.k === 'old' ? '' : y === n.length ? 'good' : 'warn'))); });
      if (a.done) s.body.append(el('p', 'note', I('yes'), el('span', '', a.said ? `Проверено с твоих слов: ${a.said}.` : 'Ты отметил, что всё хорошо.'))); s.body.append(spots(['main']), ...(a.now ? [boxes('Сразу: пост уже в канале', a.list.slice(0, a.now), a.ok, tick), boxes('Когда удобно', a.list.slice(a.now), a.ok.map(i => i - a.now), i => tick(i + a.now))] : [boxes(a.small ? 'Что изменилось и вход' : 'Что посмотреть', a.list, a.ok, tick)]), a.done ? '' : el('p', 'small', 'Галочки по желанию. Можно написать в чат «проверил, всё хорошо», и Claude отметит всё. Вернуться сюда из игры: «назад».'), auto);
      if (a.bad) s.body.append(el('p', 'note bad', I('flag'), el('span', '', el('b', '', 'Проблема: '), a.bad)));
      const no = btn('b wide', () => {
        const l = plea(r, a.bad, async (T, txt) => { X.after().save({ bad: T, done: false }); if (await toChat(txt)) { s.draw(); s.h.focus(); } }); s.foot.replaceChildren(...l, btn('b wide', () => s.draw(), 'Отмена')); l[0].querySelector('textarea').focus();
      }, 'Есть проблема'); const fine = () => { const c = X.after(); c.save({ ok: c.list.map((_, i) => i), done: true, bad: '' }); history.back(); toast('Отмечено: основная игра в порядке.'); };
      s.foot.append(btn('b good wide', () => {
        const c = X.after(), n = c.list.length - c.ok.length; if (!n) return fine(); // points left: he says whether he has seen them, they never vanish by themselves
        s.foot.replaceChildren(el('p', 'small', `Не отмечено: ${n}. Их ты тоже посмотрел?`), btn('b good wide', fine, 'Да, отметить все'), btn('b wide', () => { X.after().save({ bad: '' }); history.back(); toast(`Осталось посмотреть: ${n}. Они останутся в «Ждёт тебя».`); }, 'Досмотрю позже')); s.foot.querySelector('button').focus();
      }, 'Всё хорошо'), no);
    }, () => { mem(null); draw(); }, keep);
  }
  // ---------- «История»: one ribbon of versions, what was mended lies inside its version ----------
  const mended = v => L.filter(e => e.f && (w => w.k === 'out' && w.ver === v)(L.place(e)));
  // what the tester may check: the owner gives a task or takes it back, the steps are written by Claude (tester-data.js)
  const TS = window.TESTER, giveB = (v, s) => { const b = btn(s ? 'b s' : 'b wide', () => { const on = !TS.given().includes(v); if (!TS.give(v, on)) return toast('Браузер не дал сохранить.'); show(); toast(on ? `Тестировщик увидит задание «${TS.tasks[v].t}».` : 'Задание у тестировщика убрано.'); }), show = () => { const on = TS.given().includes(v); b.replaceChildren(I(on ? 'yes' : 'plus'), s ? on ? 'Дано' : 'Дать' : on ? 'Дано тестировщику. Убрать' : 'Дать тестировщику'); b.setAttribute('aria-pressed', String(on)); if (s) b.setAttribute('aria-label', 'Дать тестировщику: ' + TS.tasks[v].t); b.classList.toggle('good', on); }; b.dataset.give = v; show(); return b; };
  const gives = () => sheet('Задания тестировщику', s => { s.body.append(el('p', 'small', 'Тестировщик видит только то, что ты дал. Нажми на задание, чтобы увидеть шаги, и на «Дано», чтобы забрать. Список уйдёт тестировщику из «Тестировщиков», кнопка «Отправить».'), el('div', 'group', ...U.archive.filter(r => TS.tasks[r.ver]).map(r => { const j = TS.tasks[r.ver]; return el('div', 'rw c-' + j.c, btn('open', () => KIT.over(j.t, o => o.body.append(...j.s.map((q, i) => el('div', 'card', el('small', '', 'Шаг ' + (i + 1)), el('b', '', q[0]), el('p', 'small', `${q[1]}. ${q[2]}.`))))), tile(j.i), el('span', 'g', el('b', '', j.t), el('small', '', `${r.ver}, ${X.n3(j.s.length, 'шаг', 'шага', 'шагов')}`))), giveB(r.ver, 1)); }))); s.foot.append(el('div', 'two', btn('b main', () => { location.href = 'testers.html'; }, I('user'), 'Тестировщики'), btn('b', () => { location.href = 'tester.html?look'; }, I('eye'), 'Посмотреть'))); }, draw);
  function inside(r) {
    const b = el('div', '', r.title ? el('p', '', r.title) : ''), ul = a => { const u = el('ul'); a.forEach(t => u.append(el('li', '', t))); return u; }, f = mended(r.ver), n = f.reduce((q, e) => q + e.f.length, 0), t = (window.NEWSOLD || []).find(q => q.v === r.ver);
    [['Вышло', r.out], ['Отложено', r.later]].forEach(([h, a]) => { if (a && a.length) b.append(el('h3', '', h), ul(a)); });
    if (n) b.append(el('details', 'ntx', el('summary', '', `Исправлено: ${n}`), el('div', '', ...f.map(e => el('div', '', el('p', '', el('b', '', e.t)), list(e.f))))));
    if (t) b.append(newsText(t, 'Полный текст новости')); if (TS.tasks[r.ver]) b.append(giveB(r.ver)); if (r.tag) b.append(el('p', 'small', 'Метка для отката: ' + r.tag)); return b;
  }
  const kinded = r => [r.date, r.k ? KINDS[rank(r.k)][2].toLowerCase() : ''].filter(Boolean).join(', '), past = r => el('details', 'card past', el('summary', '', r.k ? dot(r.k) : '', el('span', 'g', el('b', '', r.ver), ' ', el('small', '', kinded(r)), el('small', 'vids', KD.mix([...String(r.title || '').split(','), ...(r.out || [])]).slice(0, 3).map(v => v.t).join(', ')))), inside(r));
  let newest = false;
  function histPage(A) {
    const r = U.archive[0], a = X.after(), old = window.NEWSOLD ? window.NEWSOLD.filter(n => !U.archive.some(q => q.ver === n.v)) : [], open = a && !a.done;
    const b = a ? btn('b wide' + (open ? ' main' : ''), () => afterCheck(), a.done ? 'Что проверяли' : a.ok.length ? 'Продолжить проверку' : 'Проверить') : '', what = el('details', 'ntx', el('summary', '', 'Что вошло'), inside(r)); if (b) b.id = 'after'; what.open = newest; what.addEventListener('toggle', () => { newest = what.open; });
    A.append(el('div', 'hero q now', el('div', 'h', el('span', 'g', el('b', 'big', r.ver), el('small', '', kinded(r))), a ? a.bad ? pill('Есть проблема', 'bad') : a.done ? pill('Проверена', 'good') : pill(`Проверить: ${a.ok.length} из ${a.list.length}`, 'warn') : ''), el('div', 'in1', r.title ? el('p', 'small', r.title) : '', b, what, line1('undo', 'clock', 'Вернуть прошлую версию', '', () => goTo('urgent')))), postCard(), el('div', 'chips third jump', btn('', () => goTo('fix'), 'Все исправления'), btn('', () => goTo('audit'), 'Аудит'), ((b) => { b.id = 'giveJ'; return b; })(btn('', gives, 'Тестировщику'))));
    U.archive.slice(1, 4).forEach(q => A.append(past(q)));
    const more = U.archive.slice(4); if (more.length + old.length) { const d = el('details', 'older', el('summary', '', `Раньше: ещё ${more.length + old.length}, с версии ${(more[0] || {}).ver || old[0].v}`), ...more.map(past), old.length ? el('p', 'small', 'Дальше полные тексты новостей, как их видели игроки. Промокоды сюда не переносятся.') : '', ...old.map(n => newsText(n))); A.append(d); }
    A.append(el('div', 'lines', window.BACKS.list.length ? line1('backB', 'clock', 'Откаты', X.n3(window.BACKS.list.length, 'возврат', 'возврата', 'возвратов'), () => goTo('back')) : ''), el('p', 'small keys', ...KINDS.map(k => el('span', '', dot(k[0]), k[2]))));
  }
  // ---------- the journal: what was mended in both games, and what each build of the test brought ----------
  const L = window.LOG, WH = { out: ['В основной игре', 'good'], alarm: ['Ложная тревога', 'false'] };
  // not out yet: the label names the release the section stands in now, by the owner's own queue
  const whLabel = (e, w) => { if (w.k === 'own') return [e.pl || 'HUGIN ID', '']; if (WH[w.k]) return WH[w.k]; const x = by(e.in), i = x ? pos(x) : 99; return i === 99 ? [x && inTest(x) ? LATE : 'На потом', ''] : [`Выйдет в ${guess(i)}`, 'warn']; };
  const said = t => Array.isArray(t) ? el('li', '', t[0] + ' ', pill('Твоя', 'warn')) : el('li', '', t), list = a => el('ul', '', ...a.map(said)), logRow = (t, sub, p, ...body) => el('details', 'card log', el('summary', '', el('span', 'g', el('b', '', t), el('small', '', sub)), p), el('div', '', ...body));
  // it looked like a fault on the test bench, and the game turned out to be fine
  const BY = { phone: 'Твой телефон', shot: 'Твой снимок', clean: 'Чистый профиль' };
  const alarm = e => { const r = logRow(e.t, `${e.d}, стенд`, pill('Ложная тревога', 'false'), el('dl', 'why3', ...[['Что увидели', e.a.s], ['Почему так вышло', e.a.w], ['Чем подтверждено', e.a.ok]].flatMap(([h, t]) => [el('dt', '', h), el('dd', '', ...(t === e.a.ok ? [pill(BY[e.a.by], 'good'), ' '] : []), t)]))); r.classList.add('alarm'); return r; };
  // the release at its own address, to look at on the phone before it goes out. The marks belong to one build of it
  const cand = () => { const c = U.cand; return c && c.rel === rels()[0].id ? c : null; }, candOk = c => (S.cand && S.cand.sha === c.sha && Array.isArray(S.cand.ok) ? S.cand.ok : []).filter(i => i < c.look.length);
  function candCard(tr) {
    const c = cand(); if (!c) return ''; const box = el('div', 'card cand c-v'), draw1 = () => {
      const ok = candOk(c), other = tr && tr.d && tr.d.sha !== c.sha, n = tr && tr.d && !other ? tr.d.list : null, late = other || (tr && tr.k === 'old'), ul = el('ul', 'rows');
      c.look.forEach((t, i) => { const y = ok.includes(i), b = press(btn('ck', () => { const l = candOk(c); S.cand = { sha: c.sha, ok: y ? l.filter(k => k !== i) : [...l, i] }; save(); draw1(); box.querySelectorAll('.ck')[i].focus(); box.dispatchEvent(new Event('mark', { bubbles: true })); }, el('span', 'g', t), pill(...(y ? DONE : TODO))), y); ul.append(el('li', '', b)); });
      box.replaceChildren(el('div', 'row', tile(ok.length === c.look.length ? 'yes' : 'eye'), el('span', 'g', el('b', '', 'Кандидат ' + c.ver), el('small', '', `Сборка ${c.sha}` + (n ? `, автопроверки ${n.filter(q => q.ok === true).length} из ${n.length}` : ''))), pill(`${ok.length} из ${c.look.length}`, ok.length === c.look.length ? 'good' : 'warn')),
        late ? el('p', 'note rep', I('info'), el('span', '', 'Выпуск с тех пор изменился. Claude соберёт кандидата заново.')) : '', ul, KIT.link('Открыть кандидата', c.url, 'main wide'), el('p', 'small', 'Это будущая версия с настоящей базой и твоим аккаунтом. Сообщения уходят настоящим людям, «Выйти» выйдет и из основной игры. Ссылка нигде не указана, но открыта любому, кто знает адрес.'));
    }; draw1(); return box;
  }
  // returns of the main game to an earlier version: the summary stands here before the owner decides, the outcome after
  function backs(A) {
    const B = window.BACKS, ST = { ask: ['Ждёт твоего решения', 'warn'], done: ['Откат сделан', 'good'], off: ['Отменён', ''] };
    A.append(...(B.list.length ? B.list.map((r, k) => { const [n, c, t] = B.LV[r.lv - 1], d = el('details', 'card', el('summary', '', el('span', 'g', el('b', '', `${r.ver} → ${r.to}`), el('small', '', r.d)), pill(n, c)), el('div', 'bk', el('div', 'tags', pill(...ST[r.st])), ...[['Причина', r.why], ['Что откачено', r.back], ['Как пострадали игроки', r.hurt], ['Степень', t], ['Что сказано игрокам', r.say || 'Ещё не написано'], ['Компенсация', r.comp || 'Ещё не назначена, размер называешь ты']].flatMap(([h, v]) => [el('h3', '', h), Array.isArray(v) ? el('ul', '', ...v.map(x => el('li', '', x))) : el('p', '', v)]))); d.open = !k; return d; })
      : [el('div', 'hero auc', el('b', 'big', 'Откатов не было'), el('p', 'small', 'Перед откатом здесь появится сводка: причина, что вернётся назад и пострадают ли игроки. Решаешь ты.'))]),
      el('h2', '', 'Степени'), el('div', 'group', ...B.LV.map(([n, c, t]) => el('div', 'rw hist', el('span', 'g', el('small', '', t)), pill(n, c)))));
  }
  // by days, as the journal of the moderation panel: the latest day is open, a long one shows six and the rest by a tap. What the owner has opened stays so until he leaves the page
  const PLACES = ['HUGIN ID', 'Панель', 'Тест', 'Канал', 'Сборка и выпуск'], fxOpen = {}, FEW = 6;
  function fixes(A) {
    const f = S.view.fx || '', tools = f.startsWith('own'), pl = f.slice(4), place = e => L.place(e).k, is = e => !f || (tools ? place(e) === 'own' && (!pl || (e.pl || PLACES[0]) === pl) : place(e) === f), all = L.filter(e => e.f || e.a), l = all.filter(is), days = new Map();
    const chips = (name, a, on) => { const c = el('div', 'chips wrap'); c.setAttribute('role', 'group'); c.setAttribute('aria-label', name); a.forEach(([k, t]) => { const b = press(btn('', () => { S.view.fx = k; save(); draw(); $('app').querySelector(`[data-fx="${k}"]`)?.focus({ preventScroll: true }); }, t), k === on); b.dataset.fx = k; c.append(b); }); return c; };
    A.append(chips('Какие исправления', [['', 'Все'], ['test', 'Не вышло'], ['out', 'Вышло'], ['own', 'Инструменты'], ['alarm', 'Ложные']], tools ? 'own' : f)); if (tools) { const c = chips('Где исправлено', [['own', 'Везде'], ...PLACES.map(p => ['own:' + p, p])], f); c.classList.add('sub1'); A.append(c); }
    l.forEach(e => days.has(e.d) ? days.get(e.d).push(e) : days.set(e.d, [e]));
    const row = e => { const w = L.place(e); return e.a ? alarm(e) : logRow(e.t + (e.f.length > 1 ? ': ' + e.f.length : ''), [w.k === 'out' ? w.ver && 'версия ' + w.ver : '', w.k === 'out' ? e.mb && 'сборка ' + e.mb : e.b && 'сборка ' + e.b].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()), pill(...whLabel(e, w)), list(e.f)); };
    const one = ([d, a], i) => {
      const n = a.reduce((q, e) => q + (e.f ? e.f.length : 0), 0), mine = a.reduce((q, e) => q + (e.f || []).filter(Array.isArray).length, 0), al = a.filter(e => e.a).length, key = f + '|' + d, box = el('div', 'fxl'), fill = () => { const cut = a.length > FEW + 1 && !fxOpen[key + '+'] ? FEW : a.length; box.replaceChildren(...a.slice(0, cut).map(row)); if (cut < a.length) { const b = btn('more2', () => { fxOpen[key + '+'] = 1; fill(); box.children[cut].querySelector('summary').focus({ preventScroll: true }); }, `Показать ещё ${a.length - cut}`); box.append(b); } };
      const t = [n && X.n3(n, 'исправление', 'исправления', 'исправлений'), mine && `заметил ты: ${mine}`, al && X.n3(al, 'ложная тревога', 'ложные тревоги', 'ложных тревог')].filter(Boolean).join(', '), q = el('details', 'card fxd', el('summary', '', el('span', 'g', el('b', '', d), el('small', '', t))), box);
      q.open = fxOpen[key] ?? !i; if (q.open) fill(); q.addEventListener('toggle', () => { fxOpen[key] = q.open; if (q.open && !box.children.length) fill(); }); return q;
    };
    const D = [...days], old = f + '|old', show = D.length > 5 && !fxOpen[old] ? 4 : D.length; A.append(...D.slice(0, show).map(one)); if (!D.length) A.append(el('p', 'note', I('info'), el('span', '', 'Таких записей нет.')));
    if (show < D.length) { const b = btn('b wide old1', () => { fxOpen[old] = 1; b.replaceWith(...D.slice(show).map((q, i) => one(q, show + i))); }, `Раньше: ещё ${X.n3(D.length - show, 'день', 'дня', 'дней')}`); A.append(b); }
  }
  const builds = () => sheet('Сборки теста', s => {
    s.body.append(el('p', 'small', 'Сборка: одна заливка в тестовую игру. Новые сверху.')); L.filter(e => e.b && !e.a).forEach(e => { const now = e.b === U.build, d = logRow(e.t, `Сборка ${e.b}, ${e.d}`, now ? pill('Сейчас', 'good') : e.f ? pill(`Исправлено: ${e.f.length}`) : '', ...(e.n ? [el('h3', '', 'Новое'), list(e.n)] : []), ...(e.f ? [el('h3', '', 'Исправлено'), list(e.f)] : [])); d.open = now; s.body.append(d); });
  });
  // what stays: one line for a release, the names open by a tap
  const restRows = () => { const g = el('div', 'group rest'); [...rels().slice(1).map((r, i) => [guess(i + 1), r.t || relName(i + 1), inRel(r)]), ['На потом', 'Выпуск ещё не выбран', items.filter(x => pos(x) === 99)]].filter(v => v[2].length).forEach(([v, t, xs]) => g.append(el('details', '', el('summary', '', el('span', 'g', el('b', '', `${v}: ${count(xs.length)}`), el('small', '', t))), el('p', '', names(xs))))); return g.children.length ? g : el('p', '', 'Ничего'); };
  const buildRow = () => { const e = L.find(e => e.b === U.build && !e.a) || {}, b = btn('li', () => builds(), el('span', 'g', el('b', '', 'Сборка ' + U.build), el('small', '', [e.n && `Новое: ${e.n.length}`, e.f && `исправлено: ${e.f.length}`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) || 'Что в ней')), pill('Сейчас', 'good')); b.id = 'builds'; return b; };
  // a server job belongs to the release only when a section which needs it goes out
  const jobsNow = () => C.jobs.filter(j => (j.for || []).some(id => chosen().some(x => x.id === id)));
  // full texts of the news as players saw them (news-old.js, made by news-old.mjs); releases of the archive carry their own, the earlier ones are folded together below
  const newsText = (n, head) => { const list = a => { const u = el('ul'); a.forEach(t => u.append(el('li', '', t))); return u; }, b = el('div', '', head ? el('p', '', el('b', '', n.t)) : '', n.l ? el('p', '', n.l) : '');
    if (n.c) n.c.forEach(([t, l, i]) => b.append(el('p', '', el('b', '', t + '. '), l), ...(i.length ? [list(i)] : []))); else b.append(list(n.i));
    return el('details', head ? 'ntx' : 'card past', el('summary', '', head ? head : dot(n.k === 'season' ? 'season' : n.k), head ? '' : el('span', 'g', el('b', '', n.v), ' ', el('small', '', n.d), el('small', 'vids', n.t))), b); };
  // the tabs below are two, the other pages open from their own place and «back» returns there
  const PAGES = {
    now: ['Выпуск', 'pick', relPage],
    queue: ['Состав', 'sort', queuePage],
    draft: ['Новость', 'news', newsPage],
    sql: ['SQL за ПК', 'db', sqlPage],
    cloud: ['Cloudflare', 'cloud', cloudPage],
    archive: ['История', 'box', histPage],
    fix: ['Исправления', 'tool', fixes],
    audit: ['Аудит', 'pick', A => window.AUDITVIEW(A, draw)],
    back: ['Откаты', 'clock', backs],
    urgent: ['Срочно', 'flag', sosPage],
  };
  const TABS = ['now', 'archive'], UP = { queue: 'now', draft: 'now', fix: 'archive', audit: 'archive', back: 'archive' };
  const goTo = k => KIT.undock(() => { history.pushState({ sub: 1 }, '', '#' + k); draw(); scrollTo(0, 0); $('app').querySelector('.top .icon').focus({ preventScroll: true }); });

  // ---------- the launch ----------
  let id = '';
  // a mark says nothing without the build it was made on: the test game is not the candidate
  const onBuild = xs => { const l = [...new Set(xs.filter(inTest).flatMap(x => U.builds(S, x)))].sort((a, b) => a - b), n = l.filter(Boolean); return !l.length ? '' : ` на ${n.length ? (n.length > 1 ? 'сборках' : 'сборке') + ' теста ' + n.join(', ') : 'тесте'}${l[0] ? '' : n.length ? ' и раньше' : ', номер сборки не записан'}`; };
  const candSay = () => { const c = cand(), n = c ? candOk(c).length : 0, m = c ? c.look.length : 0; return !c ? '🟡 Кандидат: ещё не собран, на нём ничего не проверено.' : `${n === m ? '🟢' : '🟡'} Кандидат ${c.ver}, сборка ${c.sha}: ${n === m ? `пройден, ${n} из ${m}` : n ? `ещё не пройден, проверено ${n} из ${m}` : `ещё не пройден, 0 из ${m}`}.`; };
  const candPill = () => { const c = cand(), n = c ? candOk(c).length : 0, m = c ? c.look.length : 0, p = pill(!c ? 'Ещё не собран' : n === m ? 'Пройден' : `Проверено ${n} из ${m}`, c && n === m ? 'good' : 'warn'); p.id = 'candP'; return p; };
  // the text for the chat as he sees it here: the states are the same marks as everywhere. The words stay whole, so the text can be copied by hand too
  const MARKS = [[/^(?:🟡|🟢) Кандидат[^:]*: (ещё не собран|ещё не пройден, (?:проверено )?\d+ из \d+|пройден, \d+ из \d+)/u, t => /^пройден/.test(t) ? 'good' : 'warn'], [/^• .*?\]: ((?:проверено|сделано) (\d+) из (\d+))/, (t, a, b) => a === b ? 'good' : 'warn'], [/Проверено на телефоне: ((\d+) из (\d+))/, (t, a, b) => a === b ? 'good' : 'warn']];
  const marked = text => text.split('\n').flatMap((l, k) => { const nl = k ? ['\n'] : []; for (const [re, c] of MARKS) { const m = re.exec(l); if (!m) continue; const at = m.index + m[0].lastIndexOf(m[1]); return [...nl, l.slice(0, at), pill(m[1], c(...m.slice(1))), l.slice(at + m[1].length)]; } return /^[А-ЯЁ][А-ЯЁ ,]{4,}.*:$/.test(l) ? [...nl, el('b', '', l)] : [...nl, l]; });
  const readySay = () => { const c = cand(); return !c ? 'готово к сборке кандидата' : candOk(c).length < c.look.length ? 'ждёт проверки на кандидате' : 'готово к публикации'; };
  function command() {
    const y = chosen(), n = rest(), q = sqlOf(y), w = (S.wish || '').trim(), row = x => `• ${x.t} [${x.id}]: ${inTest(x) ? 'проверено' : 'сделано'} ${inTest(x) ? lookOk(x) : got(x)} из ${inTest(x) ? lookN(x) : pts(x)}${onBuild([x])}, ${stat(x) === 'ready' ? readySay() : ST[stat(x)].toLowerCase()}` + (S.p[x.id] && S.p[x.id] !== x.p ? `, важность: ${PR[prio(x)].toLowerCase()}` : '') + (note(x) ? `\n  Заметка: ${note(x)}` : '');
    const part = (h, a) => a.length ? `\n\n${h}\n${a.join('\n')}` : '';
    return `Готовь обновление «Капли 3D». Запуск ${id}. Выпуск [${rels()[0].id}]${rels()[0].t ? ` «${rels()[0].t}»` : ''}.\nСейчас в основной: ${ver.main || 'не прочиталось'}, новая примерно ${guess(0)}. Беру из теста: сборка ${ver.test || 'не прочиталась'}. Список от ${U.date}.\n${tally().map(([t, n, m, say], i) => `${say || t}: ${n} из ${m}${i === 1 ? onBuild(y) : ''}`).join('. ')}.`
      + `\n${candSay()}` + part(`ВХОДИТ (${y.length}):`, y.map(row)) + part(`НА ПОТОМ, выключить (${n.length}):`, n.map(x => `• ${x.t} [${x.id}]` + (note(x) ? `\n  Заметка: ${note(x)}` : '')))
      + part('ОЧЕРЕДЬ ПОСЛЕ НЕГО, записать в список, работу не начинать:', rels().slice(1).map((r, i) => `${i + 2}. ${relName(i + 1)} [${r.id}]: ${inRel(r).map(x => `${x.t} [${x.id}]`).join(', ') || 'пусто'}`))
      + part('СНАЧАЛА ДОДЕЛАТЬ:', early().map(x => `• ${x.t}: ${x.steps.filter(s => !isOk(x, s)).map(s => low(s.t)).join('; ')}`)) + part('ПРОБЛЕМЫ, исправить сначала:', bads().map(x => `• ${x.t} [${x.id}]: ${bad(x).t}${U.fixed(S, x) ? ' (исправлено, ещё не проверено)' : bad(x).sent ? ' (уже отправлено)' : ''}`)) + part('СВЯЗКИ, обрати внимание:', pairs().map(p => '• ' + p.m))
      + part('SQL В ОСНОВНОЙ БАЗЕ, по порядку:', q.length ? q.map((s, i) => `${i + 1}. ${s.f}, ${s.w === 'after' ? 'после' : 'до'} заливки.${s.hard ? ' НЕОБРАТИМЫЙ.' : ''} Тестовая: ${word(s, 't')}, основная: ${word(s, 'm')}`) : ['не нужен'])
      + part('АУДИТ:', window.AUDITREL(y, U, nearOf(0))) + (trialTell ? `\n\nПРОБНАЯ СБОРКА: ${trialTell}.` : '') + part('CLOUDFLARE:', jobsNow().map(j => { const l = j.steps.filter(v => !v.ok); return `• ${j.t}: ${l.length ? 'осталось: ' + l.map(v => low(v.t)).join('; ') : 'готово'}`; }))
      + part('ПРОВЕРКА НА ТЕЛЕФОНЕ:', [`Проверено мной${onBuild(seen())}: ${names(seen()) || 'пока ничего'}`, `Ещё не проверено: ${names(phone()) || 'ничего'}`]) + part('ОСТАЛОСЬ ПЕРЕД ВЫХОДОМ:', U.steps.filter(s => !s.ok).map(s => '• ' + s.t)) + `\n\nНОВОСТЬ ДЛЯ ИГРОКОВ${missing().length ? ` (не заполнено: ${missing().join(', ')})` : ''}:\n${newsForm()}\n${draft()}` + (postEdited() ? `\n\nПОСТ ДЛЯ TELEGRAM, я поправил:\n${postEdited()}` : '') + (w ? `\n\nПОЖЕЛАНИЕ: ${w}` : '')
      + '\n\nГотовь в отдельной ветке, проверь и покажи результат. В основную игру и базу ничего не заливай без моего «заливай».';
  }
  let trialTell = '', extra = null; // what else goes with the command: once copied it stays the same for «Скопировать ещё раз»
  const full = () => { const c = command(); return c + (extra === null ? X.tail(c).t : extra); };
  addEventListener('did', () => load());
  // the last audit in the result of the launch: what stays, what comes out, what waits, and whether it holds the release
  const auditRows = y => {
    const r = window.AUDITREL.of(y, U), ul = el('ul', 'rows'), li = (t, n, k = '') => n ? ul.append(el('li', '', t, pill(String(n), k))) : 0; ul.id = 'audR'; if (!r) return block('Аудит', el('p', 'small', 'Принятых аудитов ещё нет.'));
    ul.append(el('li', '', 'Влияет на заливку', pill(r.hold.length ? 'Да, сначала решить' : 'Нет', r.hold.length ? 'bad' : 'good')), el('li', '', 'Последний аудит', pill(r.days ? X.n3(r.days, 'день', 'дня', 'дней') + ' назад' : 'Сегодня', r.old ? 'warn' : '')));
    li('Уже в основной, должны остаться', r.keep.length, 'good'); li('Выйдут сейчас', r.go.length, 'good'); li('Готовы в тесте, не в этом выпуске', r.wait.length); li('Ещё не сделаны', r.left.length); if (r.off) ul.append(el('li', '', 'Отложенные', pill('Не считаю')));
    return block(`Аудит ${r.name}`, ul, nearRow(0));
  };
  async function launch() {
    if (broken().length) return mend(broken()[0], () => { draw(); if (!broken().length) launch(); }); // a pair that may go only together stops the launch
    const d = new Date(), z = n => String(n).padStart(2, '0'); extra = null; id = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; let ack = false, red = 0, sure = false, ackC = false, seen1 = false; const gate = () => { go.disabled = !!red || (w.length > 0 && !ack) || (!sure && !ackC); go.textContent = !seen1 ? 'Смотрю автопроверки…' : red ? `Сначала исправить: ${red}` : 'Скопировать и открыть чат'; }, auto = el('div', 'auto-at'), trial = el('div', 'auto-at'), candAt = el('div', 'auto-at', candCard()); candAt.addEventListener('mark', () => preview());
    const y = chosen(), w = early(), q = sqlOf(y), ph = phone().length, go = btn('b main wide', null, 'Скопировать и открыть чат'), pre = el('pre'), more = el('details', 'card', el('summary', '', 'Что уйдёт в чат'), el('div', '', pre)), say = el('span'), preview = () => { pre.replaceChildren(...marked(full())); const c = $('candP'); if (c) c.replaceWith(candPill()); };
    const s = sheet('Итог перед запуском', s => {
s.body.append(way(), el('div', 'hero flat', el('b', 'big', 'Войдёт ' + count(y.length)), y.length ? el('small', 'ver', `Примерно ${guess(0)}, точную назначим при выходе`) : '', bars()), auto, trial, candAt, buildRow());
      if (w.length) s.body.append(el('p', 'note rep', I('info'), el('span', '', 'Ещё не готово, сначала доделать: ' + names(w) + '.'))); if (bads().length) s.body.append(el('p', 'note bad', I('flag'), el('span', '', 'С проблемой: ' + names(bads()) + '. Уйдёт вместе с командой.'))); pairs().forEach(p => s.body.append(el('p', 'note rep', I('link'), el('span', '', p.m))));
      [['before', 'SQL до заливки'], ['after', 'SQL после заливки']].forEach(([k, h]) => { const a = q.filter(v => v.w === k); if (a.length) s.body.append(block(h, ...a.map(v => el('div', 'card', el('b', '', `${q.indexOf(v) + 1}. ${v.r || v.f}`), v.hard ? el('div', 'tags', pill('Необратимый', 'bad')) : '', v.d ? el('p', 'small', v.d) : '', links(v))))); });
      const ul = el('ul', 'rows'); if (!q.length) ul.append(el('li', '', 'SQL в основной базе', Object.assign(pill('Не нужен', 'good'), { id: 'noSql' }))); jobsNow().forEach(j => { const k = j.steps.every(v => v.ok); ul.append(el('li', '', 'Cloudflare: ' + j.t, pill(k ? 'Готово' : 'Не готов', k ? 'good' : 'warn'))); }); ul.append(el('li', '', 'Разделы, проверенные полностью', pill(`${y.length - ph} из ${y.length}`, ph ? 'warn' : 'good')), el('li', '', 'Кандидат', candPill()), el('li', '', 'Новость', pill(missing().length ? 'Не до конца' : 'Заполнена', missing().length ? 'warn' : 'good')), el('li', '', 'Пост для Telegram', pill(P.rel === rels()[0].id ? 'Готов' : 'Готовит Claude', P.rel === rels()[0].id ? 'good' : ''))); s.body.append(block('Что ещё проверить', ul), auditRows(y), block('Войдёт', el('p', '', names(y))), block('Останется в очереди', restRows()));
      const t = el('textarea'); t.id = 'wish'; t.maxLength = 600; t.placeholder = 'Например: версия 2.8.0, выйти в пятницу'; t.value = S.wish; t.oninput = () => { S.wish = t.value; save(); preview(); }; s.body.append(el('label', 'f', 'Пожелание ко всему обновлению', t), more);
      go.onclick = async () => {
        preview(); chat.hidden = false; const c = command(), t = extra === null ? X.tail(c) : null, good = await copy(c + (t ? t.t : extra)); s.body.scrollTop = 1e6;
        if (!good) { more.open = true; say.textContent = 'Само не скопировалось. Выдели текст в «Что уйдёт в чат», скопируй его и открой чат.'; return; }
        if (t) { extra = t.t; t.done(id); }
        S.last = { at: Date.now(), n: y.length, id }; bads().forEach(x => { bad(x).sent ||= id; }); save(); go.textContent = 'Скопировать ещё раз'; say.textContent = 'Скопировано. В чате нажми и подержи поле ввода, выбери «Вставить» и отправь. Если чат не открылся, нажми «Открыть чат».'; KIT.chat();
      }; const chat = link('Открыть чат', U.chat, 'wide'); go.id = 'go'; chat.hidden = true; chat.classList.remove('s');
      if (w.length) { const b = btn('switch', () => { ack = !ack; b.setAttribute('aria-checked', ack); gate(); }); b.id = 'ack'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', false); b.setAttribute('aria-label', 'Понимаю, что готово не всё'); s.body.append(el('div', 'row card', el('span', 'g', `Понимаю: не готово ${w.length} из ${y.length}, выход будет позже`), b)); s.body.lastChild.style.display = 'flex'; }
      say.setAttribute('role', 'status'); say.textContent = 'Команда скопируется, и откроется чат. Вставь её и отправь. В игру обновление попадёт только после твоего «заливай».'; s.body.append(el('p', 'note', I('info'), say)); s.foot.append(go, chat); gate(); window.CHECKS.state().then(v => { if (!auto.isConnected) return; red = v.k === 'bad' ? v.bad.length : 0; sure = v.k === 'ok' || v.k === 'note'; seen1 = true; auto.replaceChildren(window.CHECKS.card(v)); if (!sure && !red) { const t = v.k === 'old' ? 'Понимаю: проверки ещё не закончились' : v.k === 'part' ? 'Понимаю: часть проверок не запустилась' : 'Понимаю: результата проверок нет', c = btn('switch', () => { ackC = !ackC; c.setAttribute('aria-checked', ackC); gate(); }); c.id = 'ackc'; c.setAttribute('role', 'switch'); c.setAttribute('aria-checked', false); c.setAttribute('aria-label', t); auto.append(el('div', 'row card', el('span', 'g', t), c)); } gate(); });
    window.CHECKS.trial(rels()[0].id, y).then(v => { if (!trial.isConnected) return; trialTell = v.k === 'none' ? 'ещё не собрана' : v.k === 'old' ? `устарела: ${v.why}` : v.k === 'ok' ? `собрана, прошли все проверки (${v.d.list.length})` : `собрана, не прошли: ${[...v.bad, ...v.skip].map(c => c.t).join('; ')}`; preview(); trial.replaceChildren(window.CHECKS.trialCard(v)); candAt.replaceChildren(candCard(v)); const n = $('noSql'), b = v.d && v.d.list.find(c => /базе/.test(c.t)); if (n && b && v.k !== 'old') n.replaceWith(b.ok === true ? pill('Не нужен, сверено', 'good') : b.ok === false ? pill('Нужен', 'bad') : pill('Не сверено', 'warn')); });
    }, draw);
    preview(); if (!ver.main || !ver.test) { await versions(); if (s.body.isConnected) preview(); }
  }

  // the way of the nearest release, on top of the result: done is green, now is the first one that is not done
  // tap: the numbers are buttons, each opens the place of its step
  const stages = () => { const y = chosen(), a = y.filter(x => inTest(x)), ok = a.length === y.length && !!y.length && a.every(x => isOk(x, mine(x) || {})), k = cand(), c = k && candOk(k).length === k.look.length, n = !missing().length && !!U.post && U.post.rel === rels()[0].id;
    return [['Проверка', ok, () => { const l = toCheck(); if (l.length) start(l); else toast(early().length ? `Проверять пока нечего. Claude доделает: ${names(early())}.` : 'Всё проверено.'); }], ['Новость', n, () => goTo('draft')], ['Сборка', !!c, launch], ['Выход', false, () => choose('Выход к игрокам', 'Ты пишешь в чате «заливай», остальное Claude делает подряд: выпуск, проверка живого адреса, пост в канал, новость в тест и отчёт.', [['Итог и запуск', 'main', launch], ['SQL за ПК', '', () => goTo('sql')]])]]; };
  const way = tap => { const l = stages(), now = l.findIndex(q => !q[1]), o = el('ol', 'way' + (tap ? ' tap' : ''), ...l.map(([t, d, f], i) => { const in1 = [el('i', '', d ? I('yes') : i + 1), el('span', '', t)], b = tap && btn('', f, ...in1), li = el('li', d ? 'yes' : i === now ? 'cur' : '', ...(b ? [b] : in1)); if (b) b.id = 'w' + (i + 1); if (i === now) (b || li).setAttribute('aria-current', 'step'); return li; })); o.setAttribute('aria-label', 'Путь выпуска'); return o; };
  const page = () => { const h = location.hash.slice(1); return PAGES[h] ? h : 'now'; };
  function draw() {
    const p = page(), A = $('app'), tab = TABS.includes(p) ? p : UP[p]; document.body.classList.toggle('split', p === 'now' || p === 'queue'); document.body.classList.toggle('has-nav', !!tab); document.body.classList.toggle('sub', !TABS.includes(p));
    const back = el('a', 'icon', I('back')), T = el('div', 'top', back, el('h1', '', TABS.includes(p) ? 'Обновления' : PAGES[p][0])); back.href = UP[p] ? '#' + UP[p] : './'; back.setAttribute('aria-label', 'Назад'); back.onclick = e => { const sub = (history.state || {}).sub; if (!sub && !UP[p]) return; e.preventDefault(); if (sub) KIT.undock(() => history.back()); else KIT.undock(() => { history.replaceState(null, '', '#' + UP[p]); draw(); scrollTo(0, 0); }); };
    if (p === 'queue') { const q = btn('icon', () => KIT.choose('Порядок в выпусках', '', FS.map(f => [f[1], f[0] === S.view.s ? 'opt on' : 'opt', () => { S.view.s = f[0]; save(); draw(); }])), I('order')); q.id = 'order'; q.setAttribute('aria-label', 'Порядок'); T.append(q); }
    T.append(ask({ fix: 'archive', back: 'archive' }[p] || p)); A.replaceChildren(T); PAGES[p][2](A); const N1 = $('nav'); N1.hidden = !tab;
    N1.replaceChildren(...TABS.map(k => { const [t, i] = PAGES[k], a = el('a', '', I(i), el('span', '', t)); a.href = '#' + k; if (k === tab) a.setAttribute('aria-current', 'page'); if (k === 'archive' && X.after() && !X.after().done) { const d = el('span', 'dot0'); d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'Проверка после выхода'); a.append(d); } a.onclick = e => { e.preventDefault(); if (k === p) return scrollTo(0, 0); KIT.undock(() => { if ((history.state || {}).sub && k === tab) return history.back(); history.replaceState(null, '', '#' + k); draw(); scrollTo(0, 0); N1.querySelector('[aria-current]').focus(); }); }; return a; }));
    const L = $('launch'); L.hidden = p !== 'draft'; L.replaceChildren(); if (p === 'draft') { const g = N().v === 'game', a = lines(), m = missing().length; L.append(el('span', '', el('b', '', g ? (m ? 'Заполнено не всё' : 'Всё заполнено') : 'Строк: ' + a.a.length), el('small', '', g ? 'Уйдёт и вместе с запуском' : a.off.length ? `Без новости: ${a.off.length}` : 'Для игроков')), g ? btn('b main', () => toChat(newsAsk()), 'Отправить') : btn('b main', async () => { toast(await copy(draft()) ? 'Новость скопирована' : 'Не скопировалось. Попробуй ещё раз.'); }, 'Скопировать')); } KIT.refresh();
  }
  addEventListener('hashchange', draw); // the marks could change in the test game: read them again, but never under the owner's hands
  addEventListener('storage', e => { if (e.key !== KEY) return; if (!e.isTrusted && KIT.busy()) load(); /* from another device (sync.js): what is open stays */ else if (!KIT.busy()) { load(); draw(); } else if (document.activeElement?.tagName === 'TEXTAREA') load(); else location.reload(); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  const from = by((location.hash.match(/^#s-(\w+)$/) || [])[1]); if (from) history.replaceState(null, '', '#now'); // opened from «Планы»
  const go = location.hash; if (/^#(check|fixed|solve|after|sum|near)$/.test(go)) history.replaceState(null, '', go === '#after' ? '#archive' : '#now'); draw();
  if (from) { openItem(from); NEWS.point(from.id); } else if (go === '#check' && toCheck().length) start(toCheck()); else if (go === '#fixed' && bads().some(x => U.fixed(S, x))) start(bads().filter(x => U.fixed(S, x))); else if (go === '#near' && nearOf(0).length) nearSheet(0); else if (go === '#sum') launch(); else if (go === '#solve' && broken().length) mend(broken()[0]); else if (go === '#after') afterCheck(); else { const st = mem(); if (KIT.resumed && st && st.after) afterCheck(true); else if (KIT.resumed && st && Array.isArray(st.ids)) check(st, true); else if (KIT.resumed && st && by(st.item)) openItem(by(st.item), true); else mem(null); }
}
