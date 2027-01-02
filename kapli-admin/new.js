'use strict';
// «Новое»: everything Claude added or changed and the owner has not opened yet, with the place where it lies. One list for the main screen, «Обновления» and «Планы».
// A row opens the thing itself; when it is closed the row in the list of the page lights up for a moment. «Очистить всё» puts the marks out at once and can be taken back.
window.NEWS = (() => {
  const { el, I, btn, tile, sheet, toast, $ } = KIT, X = window.STATE, U = window.UPDATES, P = window.PLANS, G = window.GUIDE;
  const rel = x => { const s = X.get(X.K.u), l = U.rels(s), i = l.findIndex(r => r.id === U.relOf(s, x)); return i < 0 ? 'Выйдет позже' : i ? l[i].t || (i === 1 ? 'Следующий' : `Выпуск ${i + 1}`) : 'Ближайший выпуск'; };
  const at = x => P.busy(P.mine(), x) ? ['В работе'] : ['В планах', window.KINDS.where(x)[0].t];
  const list = () => [...U.items.filter(x => X.fresh('u:', x)).map(x => ({ w: 'u:', x, c: x.c, to: 'updates.html#s-' + x.id, at: ['Обновления', rel(x)] })), ...X.all.filter(x => X.fresh('p:', x)).map(x => ({ w: 'p:', x, c: x.g[2], to: 'plans.html#p-' + x.id, at: ['Планы', ...at(x)] }))];
  const count = () => list().length + (G.fresh().length ? 1 : 0);
  const later = f => { addEventListener('popstate', () => setTimeout(f, 30), { once: true }); history.back(); };
  // the row of the page: its group is opened, it comes to the middle and lights up
  function flash(id) { const r = document.querySelector(`#app [data-open="${id}"]`), b = r && (r.closest('.rw') || r); if (!b) return; for (let d = b.parentElement; d; d = d.parentElement) if (d.tagName === 'DETAILS') d.open = true; b.scrollIntoView({ block: 'center' }); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 2600); }
  // after the opened thing is closed
  const point = id => addEventListener('popstate', function f() { setTimeout(() => { if (KIT.busy()) return; removeEventListener('popstate', f); flash(id); }, 60); });
  // here: {'u:': open, 'p:': open} what this page opens itself, the rest is a link to the other page
  function open(here = {}, done = () => {}) {
    sheet('Новое', s => {
      s.body.classList.add('news1');
      const l = list(), g = G.fresh(), n = count();
      if (!n) { s.body.append(el('div', 'end c-k', tile('yes', 1), el('h2', '', 'Нового нет'), el('p', 'small', 'Когда Claude что-то добавит или изменит, оно появится здесь.'))); s.foot.append(btn('b main wide', () => history.back(), 'Понятно')); return; }
      s.body.append(el('p', 'small', 'Нажми на строку, и откроется это место. Точка погаснет, когда откроешь, или сама через три дня.'));
      if (g.length) s.body.append(el('h3', 'day', 'Само приложение'), el('div', 'group', el('div', 'rw c-v', btn('open', () => later(() => G.showNews()), tile('star'), el('span', 'g', el('b', '', 'Что нового в HUGIN ID'), el('small', '', g[0][2].map(q => q[0]).join(', '))), I('next')))));
      for (const page of ['Обновления', 'Планы']) { const a = l.filter(q => q.at[0] === page); if (a.length) s.body.append(el('h3', 'day', `${page}: ${a.length}`), el('div', 'group', ...a.map(q => {
        const in1 = [KIT.med(q.x), el('span', 'g', el('b', '', q.x.t), el('small', 'where1', I('pin'), q.at.slice(1).join(' → ')), el('small', '', q.x.upd[1])), I('next')], f = here[q.w], r = f ? btn('open', () => later(() => { f(q.x); point(q.x.id); }), ...in1) : el('a', 'open', ...in1); if (!f) r.href = q.to; return el('div', 'rw c-' + q.c, r); }))); }
      const c = btn('b wide', () => { const was = X.get(X.K.seen), old = G.unread(); l.forEach(q => X.saw(q.w, q.x)); G.read(); history.back(); setTimeout(done, 40); toast(`Метки убраны: ${n}`, 'Вернуть', () => { X.put(X.K.seen, was); G.unread(old); done(); }); }, `Очистить всё: ${n}`); c.id = 'clear'; s.foot.append(c);
    }, done);
  }
  // a small dot instead of a word with a number: it says «look here» and goes out by itself
  const dot = () => { const e = el('i', 'dotn'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Новое'); return e; };
  // the line of a page; nothing when there is nothing new
  function bar(here, done) { const n = count(); if (!n) return ''; const b = btn('newbar', () => open(here, done), dot(), el('span', 'g', 'Что нового в списках'), I('next')); return b; }
  return { list, count, open, bar, dot, flash, point };
})();
