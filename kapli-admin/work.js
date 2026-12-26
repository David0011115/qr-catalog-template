'use strict';
// «Задачи»: what Claude is doing, what waits for the owner, the way of a release, the two bases, the limits. One screen without scrolling.
// The list is written by Claude (tools/release/work.mjs in the test game → work.json, branch kapli-checks), this page only reads it. The file is open: no names of people, no keys, only percents of the limits.
// {at, list: [{t, d, s: 'now' | 'you' | 'done', to}], lim: {at, h: {p, r}, w: {p, r}}, path: {t, n, bad}}; p percent used, r when it starts anew; path only while a release is being made: n steps done of four
window.WORK = (() => {
  const { el, I, btn, pill, sheet, over } = KIT, hm = t => new Date(t).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }), same = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const day = t => same(t, Date.now()) ? '' : same(t, Date.now() - 864e5) ? 'вчера ' : same(t, Date.now() + 864e5) ? 'завтра ' : new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'short' }) + ' ', at = t => (day(t) ? day(t) + 'в ' : 'в ') + hm(t);
  let W = null, B = null, C = null, seen = null, rows = () => [];
  const load = () => Promise.all([window.CHECKS.load('work'), window.CHECKS.load('sql'), window.CHECKS.state()]).then(([w, b, c]) => { W = w; B = b; C = c; seen?.(); }).catch(() => {});
  const of = s => W ? W.list.filter(x => x.s === s) : [], card = (h, p, ...x) => el('section', 'card wk', el('div', 'wh', el('h3', '', h), p || ''), ...x);
  // an old number is worse than none: after the moment of the reset the percent is not shown
  const bar = (n, q) => { const ok = q && Number.isFinite(q.p), over = ok && q.r && Date.parse(q.r) < Date.now(), p = ok ? Math.max(0, Math.min(100, Math.round(q.p))) : 0, i = el('i'); i.style.width = (over ? 0 : p) + '%'; if (p >= 80 && !over) i.className = 'hot';
    return el('div', 'lim', el('span', '', n), over ? el('small', '', 'Сбросился') : ok ? el('small', '', q.r ? 'сброс ' + at(q.r) + ' ' : '', el('b', '', p + '%')) : el('small', '', 'Нет данных'), el('span', 'line', i)); };
  const row = (t, d, b) => el('div', 'wr', el('span', 'g', el('b', '', t), d ? el('small', '', d) : ''), b || '');
  const go = (t, f) => { if (typeof f === 'function') return btn('b main s', f, t); const a = el('a', 'b main s', t); a.href = f; return a; };
  function way() {
    if (W && W.path) return W.path; const a = window.UPDATES.archive[0], k = C ? C.k : 'none';
    return { t: a.ver, n: k === 'ok' || k === 'note' || k === 'part' ? 4 : 2, bad: k === 'bad', wait: k === 'none' };
  }
  function open(chat) {
    const s = sheet('Задачи', s => {
      const now = of('now'), done = of('done'), you = [...rows(), ...of('you').map(x => ({ t: x.t, d: x.d, to: x.to }))], L = W && W.lim, p = way(), late = L && W && Math.abs(Date.parse(L.at) - Date.parse(W.at)) > 6e5;
      const to = x => x.f ? go(x.k === 'send' ? 'Отправить' : 'В чат', async () => { await x.f(); s.draw(); }) : x.to ? go('Открыть', x.to) : go('В чат', chat), all = (t, list) => () => over(t, o => { o.body.classList.add('wks'); o.body.append(el('section', 'card wk', ...list)); });   // a long list opens in its own window
      // no scrolling: when the screen is low, fewer rows are shown, then the button of what is done goes
      const put = (most, tight) => { const left = you.slice(most); s.body.className = 'in wks' + (tight ? ' tight' : ''); s.body.replaceChildren(
        el('p', 'wat', W ? pill('Список от ' + at(W.at).replace(/^в /, ''), '') : pill(C ? 'Списка пока нет' : 'Загружаю…', '')),
        card('Лимиты Claude', late ? el('small', '', 'Записаны ' + at(L.at)) : '', bar('5 часов', L && L.h), bar('Неделя', L && L.w)),
        card('Делаю сейчас', pill(String(now.length), ''), ...(now.length ? now.slice(0, most > 1 ? 2 : 1).map(x => row(x.t, x.d)) : [el('small', '', W ? 'Сейчас ничего, жду твоего слова' : 'Появится, когда придёт список')])),
        card('Ждёт тебя', pill(String(you.length), you.length ? 'warn' : 'good'), ...(you.length ? you.slice(0, most).map(x => row(x.t, x.d, to(x))) : [el('small', '', 'Ничего, всё сделано')]), left.length ? btn('more', all('Ждёт тебя', you.map(x => row(x.t, x.d, to(x)))), `И ещё ${left.length}`, I('next')) : ''),
        card('Выпуск ' + p.t, p.bad ? pill('Не прошли проверки', 'bad') : p.wait ? pill('Нет ответа', '') : p.n >= 4 ? pill('Готово', 'good') : p.n === 2 ? pill('Идут проверки', 'warn') : pill('В работе', ''),
          el('div', 'wy', ...['Сборка', 'Заливка', 'Проверки', 'Готово'].map((t, i) => el('span', i < p.n ? 'ok' : i === p.n ? p.bad ? 'no' : 'on' : '', el('i', '', i < p.n ? I('yes') : i === p.n && p.bad ? '!' : String(i + 1)), t)))),
        card('Базы', '', el('div', 'bases', ...[['m', 'Основная'], ['t', 'Тестовая']].map(([k, n]) => { const v = B && B.ok ? B.ok[k] : null, old = B && Date.now() - Date.parse(B.at) > 864e5; return el('div', '', el('span', '', n), v == null ? pill('Нет данных', '') : old ? pill('Давно не проверяли', 'warn') : v ? pill('Отвечает', 'good') : pill('Не отвечает', 'bad'), el('small', '', B ? 'Проверена ' + at(B.at) : '')); }))),
        done.length ? btn('card wk dn', all('Готово сегодня', done.map(x => row(x.t, x.d))), el('h3', '', 'Готово сегодня'), pill(String(done.length), 'good'), I('next')) : ''); return s.body.scrollHeight <= s.body.clientHeight; };
      put(3) || put(2) || put(1) || put(1, 1);
    }, () => { seen = null; });
    seen = () => { if (!s.body.contains(document.activeElement) || document.activeElement === s.body) s.draw(); }; load();
  }
  return { open, load, now: () => of('now').length, you: () => of('you').length, has: () => !!W, set rows(f) { rows = f; } };
})();
