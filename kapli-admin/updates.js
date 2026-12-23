'use strict';
{
  // The list comes from updates-data.js (Claude keeps it). The owner's choice, notes and ticks stay on this device.
  // A launch is a text: it is copied here and pasted into the chat by the owner, so the page holds no keys.
  const U = window.UPDATES, X = window.STATE, KEY = 'kapliadmin:updates', { $, el, I, btn, pill, tile, block, link, sheet, ask, memo, press, copy, toChat, toast, choose } = KIT;
  let lost = false, S = { on: {}, my: {}, p: {}, tick: {}, bad: {}, look: {}, sql: {}, news: {}, view: { v: 'on', s: 's' }, wish: '', last: null };
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object') for (const k in S) if (v[k] && typeof v[k] === typeof (S[k] ?? {})) S[k] = v[k]; } catch (e) {} };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { lost = true; } };
  load(); if (S.view.f || S.view.v === 'all') S.view = { v: S.view.v === 'off' ? 'off' : 'on', s: 's' }; // the look before the rework
  const G = [['Можно включать по отдельности', 'Невыбранное подождёт следующего обновления.'], ['Можно отделить, но это дольше', 'После разделения нужна отдельная проверка.'], ['Нужна основная база', 'Сначала SQL за компьютером, потом включаем.'], ['Идёт в любом случае', 'Общая основа, на ней держится остальное.'], ['Запланировано', 'Включи, и сначала это будет сделано.']];
  const ST = { plan: 'Запланировано', work: 'В работе', test: 'В тесте, идёт проверка', ready: '✓ Готово к публикации' }, PR = { 3: 'Высокая', 2: 'Обычная', 1: 'Низкая' }, SO = { ready: 0, test: 1, work: 2, plan: 3 }, QS = { no: 'не запускали', ok: 'готово', ask: 'проверь запросом' };
  const REPO = 'https://github.com/David0011115/qr-catalog-template/blob/main/', BASE = { t: 'https://supabase.com/dashboard/project/kccwtpveezsrgwfnflhf/sql/new', m: 'https://supabase.com/dashboard/project/kprkslsptcnxajdllwje/sql/new' };
  const items = U.items, by = id => items.find(x => x.id === id);
  const on = x => !!(x.lock || (S.on[x.id] ?? x.on)), prio = x => S.p[x.id] || x.p || 2, note = x => (S.my[x.id] || '').trim();
  const isOk = (x, s) => s.u ? (S.tick[x.id] ?? !!s.ok) : !!s.ok;
  const done = x => x.steps.filter(s => isOk(x, s)).length, stat = x => done(x) === x.steps.length ? 'ready' : x.st || 'plan';
  const pct = (d, n) => n ? (d === n ? 100 : Math.min(99, Math.round(d / n * 100))) : 0, ip = x => pct(got(x), pts(x));
  const chosen = () => items.filter(on), rest = () => items.filter(x => !on(x)), early = () => chosen().filter(x => ['plan', 'work'].includes(stat(x)));
  // Progress is counted in points: what to look at on the phone and whatever else is left. Work that every section in the test has behind it (made, translated, in the test) is not counted: it made all sections look alike.
  const BASE_STEPS = ['Сделано', 'Переведено на английский', 'В тестовой версии'], phoneOk = x => x.steps.some(s => s.u && isOk(x, s)), lookN = x => (x.look || [0, 0]).length, lookOk = x => phoneOk(x) ? lookN(x) : Math.min(lookN(x), (S.look[x.id] || []).length), inTest = x => x.st === 'test' && x.steps.some(s => s.u);
  const rest1 = x => x.steps.filter(s => !s.u && !(s.ok && BASE_STEPS.includes(s.t))), pts = x => inTest(x) ? lookN(x) + rest1(x).length : x.steps.length, got = x => inTest(x) ? lookOk(x) + rest1(x).filter(s => s.ok).length : done(x);
  // three counts, the same everywhere: here, in the summary and in the command
  const add = (a, f) => a.reduce((n, x) => n + f(x), 0), tally = () => {
    const y = chosen(), t = y.filter(inTest), w = y.filter(x => !inTest(x)), m = U.steps, r = x => inTest(x) ? rest1(x) : x.steps.filter(q => !q.u), all = [...y.flatMap(r), ...m];
    const part = (name, a, say) => [name, a.filter(q => q.ok).length, a.length, say], me = all.filter(q => q.me);
    return [['Написано и в тесте', t.length, y.length], ['Проверено тобой на телефоне', add(t, lookOk) + w.filter(phoneOk).length, add(t, lookN) + w.length, 'Проверено на телефоне'], ...(me.length ? [part('Твои решения и запуски SQL', me, 'Решения владельца и SQL')] : []), part('Подготовлено Claude к выходу', all.filter(q => !q.me), 'Подготовка к выходу (Claude)')]; // the last word is for the command
  };
  const bars = () => el('div', 'bars', ...tally().map(([t, n, m]) => { const b = el('i'); b.style.width = pct(n, m) + '%'; return el('div', n === m ? 'full' : '', el('span', '', t), el('b', '', `${n} из ${m}`), el('span', 'pbar', b)); }));
  const phone = () => chosen().filter(x => x.steps.some(s => s.u && !isOk(x, s))), seen = () => chosen().filter(x => x.steps.some(s => s.u && isOk(x, s)));
  const pairs = () => chosen().flatMap(x => (x.pair || []).filter(p => by(p.id) && !on(by(p.id))).map(p => ({ x, to: by(p.id), m: p.m, s: p.s, must: p.must, why: p.why })));
  const sqlOf = a => a.flatMap(x => (x.sqls || []).map(q => ({ ...q, x }))).sort((a, b) => a.n - b.n);
  const count = n => { const a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? ' раздел' : a > 1 && a < 5 && (b < 12 || b > 14) ? ' раздела' : ' разделов'); };
  const low = t => /^.[а-яё]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
  const names = a => a.map(x => x.t).join(', ');
  const VV = [['on', 'Войдёт', on], ['off', 'На потом', x => !on(x)]], FS = [['s', 'Что осталось'], ['p', 'Сначала важные'], ['up', 'Сначала готовые'], ['dn', 'Сначала неготовые'], ['g', 'По группам']], own = (L, k, d) => { if (!L.some(x => x[0] === S.view[k])) S.view[k] = d; };
  own(VV, 'v', 'on'); own(FS, 's', 's');
  // what holds a section back, in the order the owner meets it
  const mine = x => x.steps.find(s => s.u), bad = x => S.bad[x.id], testable = x => x.st === 'test' && !!mine(x), held = x => broken().some(p => p.x === x), toCheck = () => chosen().filter(x => testable(x) && !isOk(x, mine(x)) && !bad(x)).sort((a, b) => held(a) - held(b)), // what may still stay out of the update is looked at last
    bads = () => items.filter(bad);
  const LEFT = [['bad', 'Есть проблема'], ['check', 'Осталось проверить'], ['work', 'Дорабатывается'], ['plan', 'Запланировано'], ['ready', 'Готово']], hold = x => bad(x) ? 'bad' : stat(x) === 'ready' ? 'ready' : testable(x) && !isOk(x, mine(x)) ? 'check' : stat(x) === 'plan' ? 'plan' : 'work';
  const linked = x => pairs().filter(p => p.x === x), others = x => x.steps.some(s => !s.u && !isOk(x, s));
  const says = x => bad(x) ? (bad(x).sent ? 'Отправлено: ' : 'Проблема: ') + bad(x).t : hold(x) === 'ready' ? 'Всё готово' : others(x) && x.left ? x.left : lookOk(x) === lookN(x) ? 'Всё посмотрено, осталось нажать «Всё хорошо»' : `Проверить на телефоне: ${lookOk(x)}\u00a0из\u00a0${lookN(x)}`;
  let ver = { main: '', test: '' };
  const read = (url, re) => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(re) || [])[1] || '').catch(() => '');
  const versions = () => Promise.all([read('../kapli-3d/js/app.js', /APP_LABEL\s*=\s*'([^']+)'/), read('../kapli-3d-test/sw.js', /CACHE\s*=\s*"kapli3dtest-v(\d+)"/)]).then(([main, test]) => { ver = { main: main || ver.main, test: test || ver.test }; });
  versions();

  // ---------- the choice ----------
  const toggle = (x, v) => { S.on[x.id] = v; if (v) (x.need || []).forEach(n => by(n) && !on(by(n)) && toggle(by(n), true)); else items.filter(y => (y.need || []).includes(x.id) && !y.lock && on(y)).forEach(y => toggle(y, false)); };
  const sw = (x, f) => { const b = btn('switch', f); b.dataset.id = x.id; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on(x)); b.setAttribute('aria-label', 'Включить в обновление: ' + x.t); return b; };
  // a switched section leaves the list, so it says where it went and offers a way back
  function put(x, v, also, then) {
    const old = { ...S.on }, was = items.filter(on); toggle(x, v); (also || []).forEach(y => toggle(y, v)); const more = items.filter(y => y !== x && on(y) !== was.includes(y)).length; save(); (then || draw)();
    toast(`«${x.t}»${more ? ` и ещё ${more}` : ''}: ${v ? 'войдёт в обновление' : 'на потом'}`, 'Вернуть', () => { S.on = old; save(); (then && KIT.busy() ? then : draw)(); });
  }
  // sections that may be released only together: no switch breaks the pair silently
  const broken = () => pairs().filter(p => p.must), guards = x => (x.pair || []).filter(p => p.must && by(p.id)), wards = x => items.filter(y => guards(y).some(p => p.id === x.id));
  function flip(x, then) {
    const v = !on(x), g = guards(x), G1 = g.map(p => by(p.id)), W = wards(x).filter(on), q = t => `«${t.t}»`;
    if (v && G1.some(y => !on(y))) return choose(`${q(x)} только вместе`, `${g[0].m} ${g[0].why || ''}`, [['Включить оба', 'main', () => put(x, true, G1, then)], [`Пока только ${q(x)}`, '', () => put(x, true, null, then)]]);
    if (!v && G1.some(on)) return choose(`${q(x)} на потом`, `${G1.map(q).join(', ')} был нужен для него. Его тоже убрать?`, [['Убрать оба', 'main', () => put(x, false, G1, then)], [`Оставить ${G1.map(q).join(', ')}`, '', () => put(x, false, null, then)]]);
    if (!v && W.length) { const p = guards(W[0]).find(k => k.id === x.id); return choose('Так выпускать нельзя', `${p.m} ${p.why || ''} Если убрать этот раздел, ${q(W[0])} тоже уйдёт на потом.`, [['Убрать оба', 'main', () => put(x, false, W, then)]]); }
    put(x, v, null, then);
  }
  // what to do when the pair is already broken
  const mend = (p, then) => choose('Так выпускать нельзя', `${p.m} ${p.why || ''}`, [[`Включить оба`, 'main', () => put(p.to, true, null, then)], [`«${p.x.t}» на потом`, '', () => put(p.x, false, null, then)]]);
  // the ring around the icon: one part for each point, a done part is filled
  function ring(x, lg) {
    const n = pts(x), k = got(x), r = el('span', 'ring' + (lg ? ' lg' : '')), t = el('template'), gap = n > 1 ? 2.2 : 0, part = (i, c) => `<circle class="${c}" cx="32" cy="32" r="29" pathLength="${n * 10}" stroke-dasharray="${10 - gap} ${n * 10 - 10 + gap}" stroke-dashoffset="${-i * 10 - gap / 2}"/>`;
    t.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${Array.from({ length: n }, (_, i) => part(i, i < k ? 'on' : '')).join('')}</svg>`; r.append(t.content, tile(x.i)); r.setAttribute('role', 'img'); r.setAttribute('aria-label', `сделано ${k} из ${n}`); return r;
  }
  function row(x) {
    const o = btn('open', () => openItem(x), ring(x), el('span', 'g', el('b', '', x.t, X.fresh('u:', x) ? el('i', 'new', 'Новое') : ''), el('small', bad(x) ? 'no' : '', says(x)), ...linked(x).map(p => el('small', 'lk', I('link'), p.s || `Отложен «${p.to.t}»`)), note(x) ? el('small', 'has', 'Есть заметка') : '')); o.dataset.open = x.id;
    return el('div', 'rw c-' + x.c, o, x.lock ? pill('Всегда') : sw(x, () => flip(x)));
  }
  const setOk = (x, v) => { S.tick[x.id] = v; delete S.bad[x.id]; if (!v) delete S.look[x.id]; save(); };
  const boxes = (h, list, done, flip) => { const u = el('ul', 'rows chk'); list.forEach((t, i) => { const b = btn('', () => b.setAttribute('aria-checked', flip(i)), el('i', '', I('yes')), el('span', '', t)); b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', done.includes(i)); u.append(el('li', '', b)); }); return block(h, u); };
  const looks = (x, seen) => boxes('Что посмотреть', x.look || ['Открой раздел в тестовой игре', 'Всё работает и выглядит аккуратно'], S.look[x.id] || [], i => { const a = new Set(S.look[x.id] || []); a.has(i) ? a.delete(i) : a.add(i); S.look[x.id] = [...a]; save(); if (seen) seen(); return a.has(i); });
  const game = () => { const a = el('a', 'b wide', I('web'), 'Открыть тестовую игру'); a.href = '../kapli-3d-test/'; a.onclick = () => { try { localStorage.removeItem('kapliadmin:ingame'); } catch (e) {} }; return a; };
  // «Всё хорошо» or «Есть проблема»: the same buttons in a section and in the check one by one
  function verdict(x, s, next, skip) {
    const no = btn('b', () => {
      const t = el('textarea'), y = btn('b main wide', () => { S.bad[x.id] = { t: t.value.trim(), at: Date.now() }; S.tick[x.id] = false; delete S.look[x.id]; save(); next(); }, 'Записать проблему'), f = el('label', 'f', 'Что не так?', t); t.maxLength = 500; t.placeholder = 'Например: текст вылезает за кнопку в магазине'; t.value = bad(x) ? bad(x).t : ''; y.disabled = !t.value.trim(); t.oninput = () => { y.disabled = !t.value.trim(); };
      s.foot.replaceChildren(f, y, btn('b wide', () => s.draw(), 'Отмена')); t.focus();
    }, bad(x) ? 'Изменить проблему' : 'Есть проблема');
    s.foot.append(btn('b good wide', () => { setOk(x, true); KIT.cheer(); next(); }, 'Всё хорошо'), skip ? el('div', 'two', no, btn('b', skip, 'Пропустить')) : no); if (!skip) no.classList.add('wide');
  }
  const refocus = x => document.querySelector(`[data-open="${x.id}"]`)?.focus({ preventScroll: true });
  const openItem = (x, keep) => sheet(x.t, s => {
    mem({ item: x.id }); X.saw('u:', x);
    const m = mine(x), u = m && isOk(x, m), again = () => { save(); draw(); s.draw(); }, big = x.lock ? pill('Всегда') : sw(x, () => flip(x, () => { again(); s.body.querySelector('.switch').focus(); }));
    const cnt = el('small'), pic = el('span', 'pic'), tell = () => { pic.replaceChildren(ring(x, 1)); cnt.textContent = inTest(x) && !u ? `Проверено ${lookOk(x)} из ${lookN(x)}` : `Сделано ${got(x)} из ${pts(x)}`; }; tell();
    s.body.append(el('div', 'who c-' + x.c, pic, el('div', 'g', el('b', '', on(x) ? 'Войдёт' : 'На потом'), cnt), big), el('p', '', x.d));
    if (bad(x)) s.body.append(el('p', 'note bad', I('flag'), el('span', '', el('b', '', bad(x).sent ? 'Проблема отправлена. ' : 'Проблема. '), bad(x).t)));
    if (x.upd) s.body.append(el('p', 'note', I('bulb'), el('span', '', el('b', '', `Новое, ${x.upd[0]}. `), x.upd[1])));
    if (x.w) s.body.append(el('p', 'note', I('info'), el('span', '', x.w))); 
    // what it is tied to, by name, both ways: from here the other section opens or joins the update
    const go = y => { x = y; mem({ item: y.id }); s.h.textContent = y.t; s.h.closest('.sheet').setAttribute('aria-label', y.t); s.draw(); s.body.scrollTop = 0; s.h.focus(); };
    [...(x.pair || []).map(p => [by(p.id), p.m]), ...items.flatMap(y => (y.pair || []).filter(p => p.id === x.id).map(p => [y, p.m]))].filter(p => p[0]).forEach(([y, m]) => {
      const warn = linked(x).some(p => p.to === y) || linked(y).some(p => p.to === x);
      s.body.append(el('div', 'tie' + (warn ? guards(x).some(p => p.id === y.id) || guards(y).some(p => p.id === x.id) ? ' warn stop' : ' warn' : ''), el('div', 'row', I('link'), el('span', 'g', el('small', '', 'Связан с разделом'), el('b', '', y.t))), el('p', '', warn ? m : on(x) && on(y) ? 'Оба войдут в обновление, всё в порядке.' : on(y) ? 'Он войдёт в обновление, а этот раздел на потом.' : 'Сейчас на потом.'), warn && !on(y) && stat(y) !== 'test' && y.left ? el('p', '', `Что с ним: ${low(y.left)}.`) : '', el('div', 'tags', btn('b s', () => go(y), 'Открыть его'), warn && !on(y) ? btn('b s', () => put(y, true, null, again), 'Включить тоже') : '')));
    });
    if (x.need) s.body.append(el('p', 'note', I('link'), el('span', '', 'Включается вместе с: ' + names(x.need.map(by).filter(Boolean)))));
    if (testable(x) && !u) s.body.append(looks(x, tell), game());
    const ul = el('ul', 'rows'); x.steps.forEach(q => ul.append(el('li', '', el('span', '', q.t), isOk(x, q) ? pill('✓ Да', 'good') : pill('Ещё нет', 'warn')))); s.body.append(block('Шаги', ul));
    if (x.sqls) { const l = el('ul', 'rows'); x.sqls.forEach(q => l.append(el('li', '', el('span', '', q.r || q.f), pill(!q.p && q.t !== 'ok' ? 'Нет файла' : sqlAt(q) === 'done' ? 'Запущен' : 'Ждёт', sqlAt(q) === 'done' ? 'good' : 'warn')))); s.body.append(block('SQL', l)); }
    const c = el('div', 'chips third'); [[1, 'Низкая'], [2, 'Обычная'], [3, 'Высокая']].forEach(([k, t]) => c.append(press(btn('', () => { S.p[x.id] = k; again(); s.body.querySelector('.third [aria-pressed=true]').focus(); }, t), prio(x) === k))); s.body.append(block('Важность', c));
    if (line(x).l) s.body.append(block('В новости', el('p', 'quote c-' + x.c, el('b', '', line(x).h), el('br'), line(x).l))); const t = el('textarea'); t.maxLength = 500; t.placeholder = 'Уйдёт в чат вместе с командой'; t.value = S.my[x.id] || ''; t.oninput = () => { S.my[x.id] = t.value; save(); }; s.body.append(el('label', 'f', 'Твоя заметка', t));
    if (testable(x)) { if (u) s.foot.append(btn('b wide', () => { setOk(x, false); again(); }, 'Проверить заново')); else verdict(x, s, () => { again(); s.h.focus(); }); }
  }, () => { mem(null); draw(); refocus(x); }, keep);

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
      s.body.append(el('div', 'pr', el('small', '', `${st.i + 1} из ${n}`), p), el('div', 'end c-' + x.c, tile(x.i, 1), el('h2', '', x.t), el('p', 'small', x.d))); if (bad(x)) s.body.append(el('p', 'note bad', I('flag'), el('span', '', el('b', '', 'Было не так: '), bad(x).t)));
      if (held(x)) s.body.append(el('p', 'note rep', I('link'), el('span', '', 'Ещё не решено, войдёт ли этот раздел. Можно пропустить.'))); s.body.append(looks(x), game(), el('p', 'small', 'В игре сбоку есть круглая кнопка: там этот же список, отмечать можно прямо на месте.')); verdict(x, s, step, step);
    }, () => { mem(null); draw(); if (X.copied().due) toast('Отметок уже много. Сохрани копию, чтобы не потерять.', 'Сохранить', () => { location.href = './#copy'; }); }, keep);
  }
  const start = a => check({ ids: a.map(x => x.id), i: 0 });
  // everything Claude does not know yet goes at once: the problems from here, the ideas and notes from «Планы»
  const sendBad = async () => { save(); if (!await X.send()) return false; load(); draw(); return true; };

  // the one thing to do next
  function hero() {
    const c = toCheck(), fresh = bads().filter(x => !bad(x).sent), sent = bads().filter(x => bad(x).sent), br = broken()[0];
    const [t, name, f] = br ? [`Решить: «${br.x.t}»`, 'Решить', () => mend(br)] : fresh.length && !c.length ? [`Отправить проблемы: ${fresh.length}`, 'Отправить', sendBad] : c.length ? [`Проверить на телефоне: ${count(c.length)}`, chosen().some(x => testable(x) && isOk(x, mine(x))) || fresh.length ? 'Дальше' : 'Начать', () => start(c)] : sent.length ? [`Проверить исправленное: ${sent.length}`, 'Проверить', () => start(sent)] : ['Посмотреть итог и запустить', 'Итог', launch];
    const b = btn('b main s', f, name); b.id = 'next'; return el('div', 'hero', el('b', 'big', 'Следующее обновление'), bars(), el('div', 'nx', el('span', 'g', el('small', '', 'Твой следующий шаг'), el('b', '', t), br ? el('small', '', br.m) : ''), b));
  }
  function now(A) {
    A.append(hero()); if (S.last) A.append(el('p', 'small said-at', `Команда скопирована ${when(S.last.at)}, ${count(S.last.n)}. Как идёт работа, видно в чате.`));
    const xs = items.filter(VV.find(v => v[0] === S.view.v)[2]), seg = el('div', 'seg'); VV.forEach(([k, t, f]) => seg.append(press(btn('', () => { S.view.v = k; save(); draw(); document.querySelector('.seg [aria-pressed=true]').focus({ preventScroll: true }); }, t, ' ', el('b', '', items.filter(f).length)), S.view.v === k))); A.append(seg);
    const sec = (h, a, p) => { if (a.length) A.append(el('h3', 'day', `${h}, ${a.length}`), p ? el('p', 'small', p) : '', el('div', 'group', ...a.map(row))); }, k = S.view.s, cmp = { p: (a, b) => prio(b) - prio(a), up: (a, b) => ip(b) - ip(a), dn: (a, b) => ip(a) - ip(b) }[k];
    if (cmp) sec(FS.find(f => f[0] === k)[1], [...xs].sort(cmp)); else if (k === 'g') G.forEach((g, i) => sec(g[0], xs.filter(x => x.g === i), g[1])); else LEFT.forEach(([h, t]) => sec(t, xs.filter(x => hold(x) === h))); if (!xs.length) A.append(el('p', 'note', I('info'), el('span', '', 'Здесь пусто: в обновление войдёт всё.')));
    A.append(el('p', 'small foot-note', lost ? 'Выбор не сохраняется: браузер запретил хранение на этом устройстве.' : `Нажми на строку, чтобы открыть подробности. Выбор и заметки хранятся на этом устройстве. Список обновлён ${U.date}.`));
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
  const newsAsk = () => `Проверь новость обновления «Капли 3D»: ошибки, понятно ли игрокам, правда ли всё это есть в тесте. Переведи на английский и покажи результат.\n\n${draft()}${missing().length ? `\n\nНе заполнено: ${missing().join(', ')}. Предложи варианты.` : ''}\n\nВ игру ничего не заливай без моего «заливай».`;
  const field = (name, k, max, hint, big, v, set) => { const t = el(big ? 'textarea' : 'input'), c = el('small'), n = () => { c.textContent = `${t.value.length} из ${max} знаков`; }; t.maxLength = max; t.placeholder = hint; t.value = v; t.dataset.k = k; n(); t.oninput = () => { set(t.value); save(); n(); }; return el('label', 'f', name, t, c); };
  const nextVer = () => { const v = (ver.main || '2.7.15').split('.').map(Number); return flat() ? `${v[0]}.${v[1]}.${(v[2] || 0) + 1}` : `${v[0]}.${v[1] + 1}.0`; };
  // which kind of update it is: seen at once, with the rule and the reason
  function kinds() {
    const k = kind(), r = rule(), b = biggest(), c = el('div', 'chips third'); c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Вид обновления');
    KINDS.forEach(q => c.append(press(btn('', () => { if (q[0] === r[0]) delete N().kind; else N().kind = q[0]; save(); draw(); document.querySelector('.kinds [aria-pressed=true]').focus({ preventScroll: true }); }, dot(q[0]), q[2]), q === k)));
    return el('div', 'card kinds', el('b', '', 'Вид обновления'), c, el('p', 'small', k[3] + (k === r && b ? ` Самое крупное здесь: «${line(b).h}».` : '')), k === r ? '' : el('p', 'note rep', I('info'), el('span', '', `По правилам игры это «${r[2]}»${b ? `: самое крупное здесь «${line(b).h}»` : ''}.`)));
  }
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
    A.append(el('div', 'hero nh c-v', hd, el('div', 'nx' + (m.length ? '' : ' fine'), el('span', 'g', el('small', '', m.length ? 'Осталось' : 'Готово'), el('b', '', m.length ? m.join(', ').replace(/^./, c => c.toUpperCase()) : 'Новость заполнена')))), kinds(), seg);
    const r = x => { const b = btn('open', () => lineEdit(x), tile(x.i), el('span', 'g', el('b', '', dot(size(x)), line(x).h), el('small', '', !line(x).l.trim() ? 'Текста пока нет' : (N().hide || {})[x.id] ? 'Скрыто: выйдет, но без строки в новости' : line(x).l)), I('edit')); b.dataset.line = x.id; return el('div', 'rw c-' + x.c, b); }, sec = (h, a) => { if (a.length) A.append(el('h3', 'day', h), el('div', 'group', ...a.map(r))); };
    sec(`Главное, ${L.main.length} из ${MAIN}`, L.main); if (L.auto.length) A.append(el('p', 'small', `Выбрано само: ${L.auto.map(x => `«${line(x).h}»`).join(', ')}. Чтобы поменять, нажми на строку.`)); sec(`${flat() ? 'Что изменилось' : 'Ещё в обновлении'}, ${L.more.length}`, L.more); sec(`Не попадёт в новость, ${L.off.length}`, L.off);
    A.append(el('p', 'small foot-note', 'Строки берутся из разделов, которые включены на вкладке «Выбор». Твои правки сохраняются, даже если раздел выключить и включить обратно.'));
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
    return el('div', 'stepbox', el('b', '', `Шаг ${i + 1}. ${q.r || q.f}`), el('small', '', `${q.f}, ${B[1].toLowerCase()}`), main ? el('p', 'note bad', I('shield'), el('span', '', 'Здесь настоящие игроки. Запускай, только если мы договорились об этом в чате.')) : '', q.d ? el('p', 'note rep', I('info'), el('span', '', q.d)) : '', stp(1, `Скопируй проверку, вставь в ${B[0]} базе и нажми Run.`, chk, link(B[1], B[2])), stp(2, 'Ответ false: открой файл, скопируй его целиком, вставь в базу и нажми Run.', link('Открыть файл', REPO + q.p)), stp(3, 'Запусти проверку ещё раз. Ответ true?', y));
  }
  function sqlCard(x, open) {
    const a = [...x.sqls].sort((p, q) => p.n - q.n), test = a.filter(q => has(q, 't')).length, main = test === a.length, b = main ? 'm' : 't', n = a.filter(q => has(q, b)).length, cur = a.find(q => !has(q, b)), ol = el('ol', 'stp2'), w = new Set(a.map(q => q.w));
    a.forEach((q, i) => { const o = has(q, b), li = el('li', o ? 'ok' : q === cur ? 'now' : '', el('i', '', o ? '✓' : i + 1), el('span', '', q.r || q.f)); if (q === cur) li.setAttribute('aria-current', 'step'); ol.append(li); });
    const d = el('details', 'card sq c-' + x.c, el('summary', '', tile(x.i), el('span', 'g', el('b', '', x.t), el('small', '', `${files(a.length)}, ${w.size > 1 ? 'до и после заливки' : w.has('after') ? 'после заливки' : 'до заливки'}`)), pill(n === a.length ? 'Готово' : `${n} из ${a.length}`, n === a.length ? 'good' : 'warn')),
      el('div', '', el('p', 'small', !main ? 'Сначала тестовая база.' : on(x) ? 'Тестовая база готова. Теперь основная.' : 'Тестовая база готова.'), ol, !cur ? '' : main && !on(x) ? el('p', 'note', I('info'), el('span', '', 'Больше ничего не нужно. Основная база понадобится, когда включишь раздел в обновление.')) : main && !cur.go ? el('p', 'note rep', I('shield'), el('span', '', 'Основную базу запускаем вместе, когда готовим выход. Напиши об этом в чат.')) : sqlStep(cur, a.indexOf(cur), main))); d.dataset.sql = x.id; d.open = open; return d;
  }
  function sqlPage(A) {
    const more = broken().find(p => (p.to.sqls || []).some(v => !has(v, 'm'))), need = chosen(), qa = sqlOf(need).filter(v => !has(v, 'm')), q = qa.filter(v => v.p), all = items.filter(x => x.sqls && x.sqls.some(v => !has(v, 'm'))), run = x => x.sqls.every(v => v.p), was = [...document.querySelectorAll('.sq')].map(d => [d.dataset.sql, d.open]), by1 = (a, b) => Math.min(...a.sqls.map(v => v.n)) - Math.min(...b.sqls.map(v => v.n));
    A.append(el('p', 'note' + (q.length || qa.length || more ? ' rep' : ''), I(q.length ? 'db' : qa.length || more ? 'info' : 'yes'), el('span', '', el('b', '', q.length ? `Для этого обновления: ${files(q.length)}. ` : qa.length ? 'Пока запускать нечего. ' : 'Сейчас ничего запускать не нужно. '), q.length ? 'Начни с тестовой базы.' : '', qa.length > q.length ? ` Файл ещё не написан: ${names([...new Set(qa.filter(v => !v.p).map(v => v.x))])}.` : '', !qa.length && !more ? `Для выбранного (${count(need.length)}) база не меняется.` : '', more ? ` Если включишь «${more.to.t}», понадобится файл для базы.` : '')));
    const L = [['Нужно сейчас', all.filter(x => run(x) && on(x))], ['Понадобится позже', all.filter(x => run(x) && !on(x))]]; let first = true;
    L.forEach(([h, a]) => { if (!a.length) return; A.append(el('h3', 'day', h)); a.sort(by1).forEach(x => { const o = was.find(v => v[0] === x.id); A.append(sqlCard(x, o ? o[1] : first)); first = false; }); });
    const w = all.filter(x => !run(x)); if (w.length) A.append(el('h3', 'day', 'Файлы готовит Claude'), el('div', 'group', ...w.map(x => { const o = btn('open', () => openItem(x), tile(x.i), el('span', 'g', el('b', '', x.t), el('small', '', x.sqls[0].t === 'ok' ? 'В тестовой базе есть, для основной не собран' : 'Файл ещё не написан'))); o.dataset.open = x.id; return el('div', 'rw c-' + x.c, o); })));
  }
  // ---------- Cloudflare: the server of the two-player games. Claude does this work, the owner allows it and enters the keys ----------
  const live = {}, C = U.cloud, wait = () => C.jobs.reduce((n, j) => n + j.steps.filter(q => !q.ok).length, 0);
  function ping(v, p) { p.className = 'pill'; p.textContent = 'Проверяю…'; const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); fetch(v.url + '/health', { cache: 'no-store', signal: c.signal }).then(r => r.ok ? r.json() : {}).then(r => !!r.ok).catch(() => false).then(ok => { clearTimeout(t); live[v.id] = ok; p.className = 'pill ' + (ok ? 'good' : 'bad'); p.textContent = ok ? 'Отвечает' : navigator.onLine ? 'Не отвечает' : 'Нет сети'; }); }
  function cloudPage(A) {
    A.append(el('p', 'note' + (C.warn ? ' rep' : ''), I(C.warn ? 'info' : 'yes'), el('span', '', C.warn || 'Всё работает, делать ничего не нужно.')), el('h3', 'day', 'Серверы'));
    C.servers.forEach(v => { const p = el('span', 'pill warn', 'Ещё нет'), c = el('div', 'card', el('div', 'row c-' + v.c, tile('cloud'), el('span', 'g', el('b', '', v.t), el('small', '', v.name)), p), el('p', 'small', v.d)); if (v.url) { p.setAttribute('role', 'status'); if (v.id in live) { p.className = 'pill ' + (live[v.id] ? 'good' : 'bad'); p.textContent = live[v.id] ? 'Отвечает' : 'Не отвечает'; } else ping(v, p); c.append(el('div', 'tags', btn('b s', () => ping(v, p), 'Проверить ещё раз'))); } A.append(c); });
    A.append(el('h3', 'day', 'Что сделать')); C.jobs.forEach((j, k) => {
      const n = j.steps.filter(q => q.ok).length, cur = j.steps.find(q => !q.ok), ol = el('ol', 'stp2 who2'); j.steps.forEach((q, i) => { const li = el('li', q.ok ? 'ok' : q === cur ? 'now' : '', el('i', '', q.ok ? '✓' : i + 1), el('span', 'g', q.t), q.ok ? '' : pill(q.me ? 'Ты' : 'Claude', q.me ? 'warn' : '')); if (q === cur) li.setAttribute('aria-current', 'step'); ol.append(li); });
      const d = el('details', 'card sq c-' + j.c, el('summary', '', tile(j.i), el('span', 'g', el('b', '', j.t), el('small', '', j.s)), pill(cur ? `${n} из ${j.steps.length}` : 'Готово', cur ? 'warn' : 'good')), el('div', '', el('p', 'small', j.d), ol, j.note ? el('p', 'note rep', I('shield'), el('span', '', j.note)) : '', cur ? btn('b main', () => toChat(j.say), j.go || 'Поручить Claude') : '')); d.open = !k; A.append(d);
    });
    A.append(el('div', 'gap', link('Открыть Cloudflare', 'https://dash.cloudflare.com/?to=/:account/workers-and-pages', 'wide')));
  }
  function serverPage(A) {
    const n = sqlOf(chosen()).filter(q => q.p && !has(q, 'm')).length, seg = el('div', 'seg'), v = S.view.sv === 'cloud' ? 'cloud' : 'sql'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Показать');
    [['sql', 'База, SQL', n], ['cloud', 'Cloudflare', wait()]].forEach(([k, t, c]) => seg.append(press(btn('', () => { S.view.sv = k; save(); draw(); document.querySelector('.seg [aria-pressed=true]').focus({ preventScroll: true }); }, t, c ? el('b', '', c) : ''), v === k))); A.append(seg); (v === 'cloud' ? cloudPage : sqlPage)(A);
  }

  // ---------- the main game right after a release ----------
  function afterCheck(keep) {
    const a = X.after(); if (!a) return; sheet('Проверка после выхода', s => {
      mem({ after: 1 }); const a = X.after(), r = a.r, open = el('a', 'b wide', I('web'), 'Открыть основную игру'); open.href = '../kapli-3d/';
      s.body.append(el('div', 'who c-k', tile('flag', 1), el('div', 'g', el('b', '', r.ver), el('small', '', r.date)), a.done ? pill('✓ Всё хорошо', 'good') : ''), boxes('Что посмотреть', a.list, a.ok, i => { const c = X.after(), l = new Set(c.ok); l.has(i) ? l.delete(i) : l.add(i); c.save({ ok: [...l] }); return l.has(i); }), open, el('p', 'small', 'Вернуться сюда из игры: кнопка или жест «назад». Отметки сохранятся.'));
      if (a.bad) s.body.append(el('p', 'note bad', I('flag'), el('span', '', el('b', '', 'Проблема: '), a.bad)));
      const no = btn('b wide', () => {
        const t = el('textarea'), T = () => t.value.trim(), go = (f, c, n) => btn('b wide ' + c, async () => { X.after().save({ bad: T(), done: false }); if (await toChat(f())) { s.draw(); s.h.focus(); } }, n);
        const fix = go(() => `Проблема в основной игре «Капли 3D» после выхода ${r.ver}: ${T()}

Найди причину и предложи: исправить или вернуть прежнюю версию. В основную игру ничего не заливай без моего «заливай».`, 'main', 'Попросить исправить'), back = go(() => `Нужен откат основной игры «Капли 3D» с версии ${r.ver}${r.tag ? ` к метке ${r.tag}` : ''}. Причина: ${T()}

Сначала напиши, что вернётся, а что останется (база не откатывается), и подожди моего «заливай откат».`, '', 'Попросить откат');
        const set = () => { fix.disabled = back.disabled = !T(); }; t.maxLength = 500; t.placeholder = 'Например: после обновления не открывается магазин'; t.value = a.bad; t.oninput = set; set(); s.foot.replaceChildren(el('label', 'f', 'Что не так в основной игре?', t), fix, back, btn('b wide', () => s.draw(), 'Отмена')); t.focus();
      }, 'Есть проблема'); s.foot.append(btn('b good wide', () => { X.after().save({ done: true, bad: '' }); history.back(); toast('Отмечено: основная игра в порядке.'); }, 'Всё хорошо'), no);
    }, () => { mem(null); draw(); }, keep);
  }
  function afterCard() {
    const a = X.after(); if (!a) { const u = el('ul'); U.after.forEach(t => u.append(el('li', '', t))); return el('details', 'card sq c-k', el('summary', '', tile('flag'), el('span', 'g', el('b', '', 'Проверка после выхода'), el('small', '', 'Включится, когда выйдет обновление'))), el('div', '', el('p', 'small', 'Что посмотреть в основной игре сразу после выхода:'), u)); }
    const b = btn('b main s', () => afterCheck(), a.done ? 'Открыть' : a.ok.length ? 'Дальше' : 'Начать'); b.id = 'after'; return el('div', 'hero', el('b', 'big', `Вышла версия ${a.r.ver}`), el('div', 'nx' + (a.done ? ' fine' : ''), el('span', 'g', el('small', '', 'Основная игра'), el('b', '', a.bad ? 'Есть проблема' : a.done ? 'Проверена, всё хорошо' : `Проверить: ${a.ok.length} из ${a.list.length}`)), b));
  }
  const PAGES = {
    now: ['Выбор', 'pick', now], draft: ['Новость', 'news', newsPage],
    sql: ['Сервер', 'db', serverPage],
    archive: ['Архив', 'box', A => { A.append(afterCard(), el('p', 'small gap', 'Что уже вышло в основной игре.')); U.archive.forEach((r, k) => { const b = el('div', '', r.title ? el('p', '', r.title) : '', r.tag ? el('p', 'small', 'Метка для отката: ' + r.tag) : ''); [['Вышло', r.out], ['Отложено', r.later]].forEach(([h, a]) => { if (!a || !a.length) return; const u = el('ul'); a.forEach(t => u.append(el('li', '', t))); b.append(el('h3', '', h), u); }); const d = el('details', 'card', el('summary', '', r.k ? dot(r.k) : '', el('b', '', r.ver), el('small', '', r.date)), b); d.open = !k; A.append(d); }); }],
  };

  // ---------- the launch ----------
  let id = '';
  function command() {
    const y = chosen(), n = rest(), q = sqlOf(y), w = (S.wish || '').trim(), row = x => `• ${x.t} [${x.id}]: ${inTest(x) ? 'проверено' : 'сделано'} ${inTest(x) ? lookOk(x) : got(x)} из ${inTest(x) ? lookN(x) : pts(x)}, ${ST[stat(x)].replace('✓ ', '').toLowerCase()}` + (S.p[x.id] && S.p[x.id] !== x.p ? `, важность: ${PR[prio(x)].toLowerCase()}` : '') + (note(x) ? `\n  Заметка: ${note(x)}` : '');
    const part = (h, a) => a.length ? `\n\n${h}\n${a.join('\n')}` : '';
    return `Готовь обновление «Капли 3D». Запуск ${id}.\nСейчас в основной: ${ver.main || 'не прочиталось'}. Беру из теста: сборка ${ver.test || 'не прочиталась'}. Список от ${U.date}.\n${tally().map(([t, n, m, say]) => `${say || t}: ${n} из ${m}`).join('. ')}.`
      + part(`ВХОДИТ (${y.length}):`, y.map(row)) + part(`НА ПОТОМ, выключить (${n.length}):`, n.map(x => `• ${x.t} [${x.id}]` + (note(x) ? `\n  Заметка: ${note(x)}` : '')))
      + part('СНАЧАЛА ДОДЕЛАТЬ:', early().map(x => `• ${x.t}: ${x.steps.filter(s => !isOk(x, s)).map(s => low(s.t)).join('; ')}`)) + part('ПРОБЛЕМЫ, исправить сначала:', bads().map(x => `• ${x.t} [${x.id}]: ${bad(x).t}${bad(x).sent ? ' (уже отправлено)' : ''}`)) + part('СВЯЗКИ, обрати внимание:', pairs().map(p => '• ' + p.m))
      + part('SQL В ОСНОВНОЙ БАЗЕ, по порядку:', q.length ? q.map((s, i) => `${i + 1}. ${s.f}, ${s.w === 'after' ? 'после' : 'до'} заливки. Тестовая: ${word(s, 't')}, основная: ${word(s, 'm')}`) : ['не нужен'])
      + part('CLOUDFLARE:', C.jobs.filter(j => j.before).map(j => { const l = j.steps.filter(v => !v.ok); return `• ${j.t}: ${l.length ? 'осталось: ' + l.map(v => low(v.t)).join('; ') : 'готово'}`; }))
      + part('ПРОВЕРКА НА ТЕЛЕФОНЕ:', [`Проверено мной: ${names(seen()) || 'пока ничего'}`, `Ещё не проверено: ${names(phone()) || 'ничего'}`]) + part('ОСТАЛОСЬ ПЕРЕД ВЫХОДОМ:', U.steps.filter(s => !s.ok).map(s => '• ' + s.t)) + `\n\nНОВОСТЬ ДЛЯ ИГРОКОВ${missing().length ? ` (не заполнено: ${missing().join(', ')})` : ''}:\n${draft()}` + (w ? `\n\nПОЖЕЛАНИЕ: ${w}` : '')
      + '\n\nГотовь в отдельной ветке, проверь и покажи результат. В основную игру и базу ничего не заливай без моего «заливай».';
  }
  async function launch() {
    if (broken().length) return mend(broken()[0], () => { draw(); if (!broken().length) launch(); }); // a pair that may go only together stops the launch
    const d = new Date(), z = n => String(n).padStart(2, '0'); id = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; let ack = false;
    const y = chosen(), w = early(), q = sqlOf(y), ph = phone().length, pre = el('pre'), more = el('details', 'card', el('summary', '', 'Что уйдёт в чат'), el('div', '', pre)), say = el('span'), preview = () => { pre.textContent = command(); };
    const s = sheet('Итог перед запуском', s => {
s.body.append(el('div', 'hero flat', el('b', 'big', 'Войдёт ' + count(y.length)), bars()));
      if (w.length) s.body.append(el('p', 'note rep', I('info'), el('span', '', 'Ещё не готово, сначала доделать: ' + names(w) + '.'))); if (bads().length) s.body.append(el('p', 'note bad', I('flag'), el('span', '', 'С проблемой: ' + names(bads()) + '. Уйдёт вместе с командой.'))); pairs().forEach(p => s.body.append(el('p', 'note rep', I('link'), el('span', '', p.m))));
      [['before', 'SQL до заливки'], ['after', 'SQL после заливки']].forEach(([k, h]) => { const a = q.filter(v => v.w === k); if (a.length) s.body.append(block(h, ...a.map(v => el('div', 'card', el('b', '', `${q.indexOf(v) + 1}. ${v.r || v.f}`), v.d ? el('p', 'small', v.d) : '', links(v))))); });
      const ul = el('ul', 'rows'); if (!q.length) ul.append(el('li', '', 'SQL в основной базе', pill('Не нужен', 'good'))); C.jobs.filter(j => j.before).forEach(j => { const k = j.steps.every(v => v.ok); ul.append(el('li', '', 'Cloudflare: ' + j.t, pill(k ? 'Готово' : 'Не готов', k ? 'good' : 'warn'))); }); ul.append(el('li', '', 'Разделы, проверенные полностью', pill(`${y.length - ph} из ${y.length}`, ph ? 'warn' : 'good')), el('li', '', 'Новость', pill(missing().length ? 'Не до конца' : 'Заполнена', missing().length ? 'warn' : 'good'))); s.body.append(block('Что ещё проверить', ul), block('Войдёт', el('p', '', names(y))), block('Останется на потом', el('p', '', names(rest()) || 'Ничего')));
      const t = el('textarea'); t.id = 'wish'; t.maxLength = 600; t.placeholder = 'Например: версия 2.8.0, выйти в пятницу'; t.value = S.wish; t.oninput = () => { S.wish = t.value; save(); preview(); }; s.body.append(el('label', 'f', 'Пожелание ко всему обновлению', t), more);
      const go = btn('b main wide', async () => {
        preview(); chat.hidden = false; const good = await copy(command()); s.body.scrollTop = 1e6;
        if (!good) { more.open = true; say.textContent = 'Само не скопировалось. Выдели текст в «Что уйдёт в чат», скопируй его и открой чат.'; return; }
        S.last = { at: Date.now(), n: y.length, id }; bads().forEach(x => { bad(x).sent = 1; }); save(); go.textContent = 'Скопировать ещё раз'; say.textContent = 'Скопировано. В чате нажми и подержи поле ввода, выбери «Вставить» и отправь. Если чат не открылся, нажми «Открыть чат».'; KIT.chat();
      }, 'Скопировать и открыть чат'), chat = link('Открыть чат', U.chat, 'wide'); go.id = 'go'; chat.hidden = true; chat.classList.remove('s');
      if (w.length) { go.disabled = true; const b = btn('switch', () => { ack = !ack; b.setAttribute('aria-checked', ack); go.disabled = !ack; }); b.id = 'ack'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', false); b.setAttribute('aria-label', 'Понимаю, что готово не всё'); s.body.append(el('div', 'row card', el('span', 'g', `Понимаю: не готово ${w.length} из ${y.length}, выход будет позже`), b)); s.body.lastChild.style.display = 'flex'; }
      say.setAttribute('role', 'status'); say.textContent = 'Команда скопируется, и откроется чат. Вставь её и отправь. В игру обновление попадёт только после твоего «заливай».'; s.body.append(el('p', 'note', I('info'), say)); s.foot.append(go, chat);
    }, draw);
    preview(); if (!ver.main || !ver.test) { await versions(); if (s.body.isConnected) preview(); }
  }

  const page = () => { const h = location.hash.slice(1); return PAGES[h] ? h : 'now'; };
  function draw() {
    const p = page(), A = $('app'), back = el('a', 'icon', I('back')), T = el('div', 'top', back, el('h1', '', p === 'now' ? 'Обновления' : PAGES[p][0])); back.href = './'; back.setAttribute('aria-label', 'Назад');
    if (p === 'now') { const q = el('select'); FS.forEach(f => q.append(new Option(f[1], f[0]))); q.value = S.view.s; q.setAttribute('aria-label', 'Порядок'); q.onchange = () => { S.view.s = q.value; save(); draw(); }; T.append(el('span', 'icon', I('sort'), q)); }
    T.append(ask(p === 'sql' && S.view.sv === 'cloud' ? 'cloud' : p)); A.replaceChildren(T); PAGES[p][2](A);
    const na = sqlOf(chosen()).filter(q => !has(q, 'm')), n = na.filter(q => q.p).length; $('nav').replaceChildren(...Object.entries(PAGES).map(([k, [t, i]]) => { const a = el('a', '', I(i), el('span', '', t)); a.href = '#' + k; if (k === p) a.setAttribute('aria-current', 'page'); if (k === 'sql' && n) { const d = el('span', 'dot', n); d.setAttribute('aria-label', 'ждут запуска: ' + n); a.append(d); } a.onclick = e => { e.preventDefault(); history.replaceState(null, '', '#' + k); draw(); scrollTo(0, 0); $('nav').querySelector('[aria-current]').focus(); }; return a; }));
    const L = $('launch'); L.hidden = p !== 'now' && p !== 'draft'; L.replaceChildren(); if (p === 'now') { const g = btn('b main', launch, 'Итог и запуск'); g.id = 'sum'; L.append(el('span', '', el('b', '', count(chosen().length)), el('small', '', n ? `SQL: ${files(n)}` : na.length ? 'SQL готовит Claude' : 'SQL не нужен')), g); } else if (p === 'draft') { const g = N().v === 'game', a = lines(), m = missing().length; L.append(el('span', '', el('b', '', g ? (m ? 'Заполнено не всё' : 'Всё заполнено') : 'Строк: ' + a.a.length), el('small', '', g ? 'Уйдёт и вместе с запуском' : a.off.length ? `Без новости: ${a.off.length}` : 'Для игроков')), g ? btn('b main', () => toChat(newsAsk()), 'Отправить') : btn('b main', async () => { toast(await copy(draft()) ? 'Новость скопирована' : 'Не скопировалось. Попробуй ещё раз.'); }, 'Скопировать')); }
  }
  addEventListener('hashchange', draw); // the marks could change in the test game: read them again, but never under the owner's hands
  addEventListener('storage', e => { if (e.key !== KEY) return; if (!KIT.busy()) { load(); draw(); } else if (document.activeElement?.tagName === 'TEXTAREA') load(); else location.reload(); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  const from = by((location.hash.match(/^#s-(\w+)$/) || [])[1]); if (from) history.replaceState(null, '', '#now'); // opened from «Планы»
  const go = location.hash; if (/^#(check|fixed|solve|after)$/.test(go)) history.replaceState(null, '', go === '#after' ? '#archive' : '#now'); draw();
  if (from) openItem(from); else if (go === '#check' && toCheck().length) start(toCheck()); else if (go === '#fixed' && bads().length) start(bads().filter(x => bad(x).sent)); else if (go === '#solve' && broken().length) mend(broken()[0]); else if (go === '#after') afterCheck(); else { const st = mem(); if (KIT.resumed && st && st.after) afterCheck(true); else if (KIT.resumed && st && Array.isArray(st.ids)) check(st, true); else if (KIT.resumed && st && by(st.item)) openItem(by(st.item), true); else mem(null); }
}
