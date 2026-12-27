  // ================= menus, part: windows without scrolling. What does not fit the screen is split into pages: ‹ 1 / 3 ›, a swipe, the wheel or the arrow keys (the owner's word, 27 December) =================
  // the pages are made from what is already drawn: nothing is drawn twice, the elements of the other pages are only hidden
  const PG_OPEN = '.skins, .g-grid, .achc-grid, .up-grid, .up-sec, .up-tiles, .pw-grid, .wsh-grid, .drawer-body, details[open], .ab-list, .pg-in', PG_LOW = PG_OPEN + ', .pw-sec, .pw-list, .ab-tiles', PG_STAY = '.shop-tools, .cat-chips, .goal-tabs4, .pgr', PG_HEAD = 'h2, h3, h4, summary, .pg-head';
  const pgAt = {};   // the page of a window: { key, n, all }
  function pgFit(card, root, key) {
    const ov = $('overlay'), st = pgAt[card.id] = pgAt[card.id] || { key: '', n: 0, all: 1 }; if (card.hidden || ov.hidden) return;
    if (st.key !== key) { st.key = key; st.n = 0; }
    root.querySelectorAll('.pg-off').forEach(e => e.classList.remove('pg-off')); root.style.minHeight = '';
    let bar = card.querySelector('.pgr'); if (bar) bar.hidden = true;
    if (!matchMedia('(orientation: landscape) and (min-width: 560px)').matches) return;
    const o = getComputedStyle(ov), room = ov.clientHeight - parseFloat(o.paddingTop) - parseFloat(o.paddingBottom), over = () => card.offsetHeight > room + 1;
    if (!over()) { st.all = 1; return; }
    if (!bar) { bar = document.createElement('div'); bar.className = 'pgr'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Страницы');
      bar.innerHTML = '<button type="button" data-pg="-1" aria-label="Предыдущая страница">‹</button><b aria-live="polite"></b><button type="button" data-pg="1" aria-label="Следующая страница">›</button>';
      bar.addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (b) pgGo(card.id, +b.dataset.pg); }); }
    const head = card.querySelector('.shop-head'), low = innerHeight <= 560; if (low) head.insertBefore(bar, head.querySelector('.coin')); else root.after(bar); bar.classList.toggle('in-head', low); bar.hidden = false;
    // units: what cannot be cut; box: the grids they lie in, hidden together with their last unit
    const units = [], boxes = [], walk = (el, inside) => [...el.children].forEach(c => { if (c.matches(PG_STAY) || c.hidden || (!c.offsetHeight && getComputedStyle(c).display !== 'contents')) return;
      if (c.matches(low ? PG_LOW : PG_OPEN)) { const from = units.length; walk(c); boxes.push([c, from, units.length]); } else units.push(c); });
    walk(root);
    const show = (a, b) => { units.forEach((u, i) => u.classList.toggle('pg-off', i < a || i >= b)); boxes.forEach(([c, f, t]) => c.classList.toggle('pg-off', t <= a || f >= b)); };
    const cuts = [0]; let tall = 0;
    for (let a = 0; a < units.length && cuts.length < 60;) {
      let lo = a + 1, hi = units.length; show(a, hi);
      if (over()) { while (lo < hi) { const m = (lo + hi + 1) >> 1; show(a, m); if (over()) hi = m - 1; else lo = m; } } else lo = hi;
      if (lo < units.length) { show(a, lo + 1); const top = units[lo].offsetTop, box = units[lo].offsetParent; let r = lo; while (r > a && units[r - 1].offsetTop === top && units[r - 1].offsetParent === box) r--; if (r > a) lo = r; }   // a row is not torn in two
      while (lo < units.length && lo - 1 > a && units[lo - 1].matches(PG_HEAD)) lo--;   // a title goes with what it is about
      show(a, lo); tall = Math.max(tall, root.offsetHeight); a = lo; cuts.push(a);
    }
    st.all = cuts.length - 1; st.n = Math.min(st.n, st.all - 1); show(cuts[st.n], cuts[st.n + 1]);
    if (st.all < 2) { bar.hidden = true; return; }
    root.style.minHeight = tall + 'px'; if (over()) root.style.minHeight = '';   // the arrows stay in their place on every page
    bar.querySelector('b').textContent = `${st.n + 1} / ${st.all}`; bar.firstChild.disabled = !st.n; bar.lastChild.disabled = st.n >= st.all - 1;
  }
  const PG_WIN = { shopCard: () => pgFit($('shopCard'), $('shop'), [shopView, shopTab, save.settings.colTab || '', JSON.stringify(catSel)].join('|')), chestCard: () => pgFit($('chestCard'), $('chestList'), 'chest') };
  let pgSoon = 0;
  function pgDraw(id) { PG_WIN[id](); cancelAnimationFrame(pgSoon); pgSoon = requestAnimationFrame(() => { pgSoon = requestAnimationFrame(() => { const c = $(id), o = $('overlay'); if (!c.hidden && o.scrollHeight > o.clientHeight + 1) PG_WIN[id](); }); }); }   // once more when the words are translated and the pictures are in
  function pgGo(id, d) { const s = pgAt[id], n = s ? Math.max(0, Math.min(s.all - 1, s.n + d)) : 0; if (!s || s.all < 2 || n === s.n) return false; s.n = n; PG_WIN[id](); $('overlay').scrollTop = 0; return true; }
  const pgOpen = () => Object.keys(PG_WIN).find(id => !$(id).hidden && $(id).offsetParent && pgAt[id] && pgAt[id].all > 1 && !document.querySelector('.modal:not([hidden])'));
  addEventListener('resize', () => Object.keys(PG_WIN).forEach(id => { if (!$(id).hidden) pgDraw(id); }));
  $('shop').addEventListener('toggle', () => pgDraw('shopCard'), true);
  { let x = 0, y = 0, on = null, last = 0; const ov = $('overlay');
    ov.addEventListener('touchstart', e => { on = e.touches.length === 1 && !e.target.closest('.cat-chips, select, input') ? pgOpen() : null; if (on) { x = e.touches[0].clientX; y = e.touches[0].clientY; } }, { passive: true });
    ov.addEventListener('touchend', e => { if (!on) return; const t = e.changedTouches[0], dx = x - t.clientX, dy = y - t.clientY, d = Math.abs(dx) > Math.abs(dy) ? dx : dy; if (Math.abs(d) > 45) pgGo(on, d > 0 ? 1 : -1); on = null; });
    ov.addEventListener('wheel', e => { const id = pgOpen(); if (!id || e.ctrlKey || Math.abs(e.deltaY) < 8 || performance.now() - last < 320) return; if (pgGo(id, e.deltaY > 0 ? 1 : -1)) last = performance.now(); }, { passive: true });
    document.addEventListener('keydown', e => { const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key], id = d && !e.target.closest('input, select, textarea, [role=tablist]') && pgOpen(); if (id && pgGo(id, d)) e.preventDefault(); }); }
