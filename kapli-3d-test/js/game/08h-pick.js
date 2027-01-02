  // ---- our own window instead of the system list of a <select>, for every <select> of the game, the later ones too ----
  // The <select> itself stays: its value, «change» and label work as before. With the class «picks» it takes no taps (a phone would open its own list), so a tap is looked up by its place.
  { const can = typeof HTMLDialogElement === 'function' && !!HTMLDialogElement.prototype.showModal; let box = null;
    if (can) document.documentElement.classList.add('picks');
    const nameOf = s => { const a = s.getAttribute('aria-label'); if (a) return a; const l = s.labels && s.labels[0]; if (!l) return ''; const c = l.cloneNode(true); c.querySelectorAll('select, textarea, input').forEach(x => x.remove()); return c.textContent.trim(); };
    function open(sel) {
      if (box || sel.disabled || !sel.options.length) return;
      const d = document.createElement('dialog'), h = document.createElement('h2'), L = document.createElement('div'), x = document.createElement('button'), opts = [...sel.options], n = opts.length;
      d.className = 'pick-box'; h.textContent = nameOf(sel); h.id = 'pickTitle'; d.setAttribute('aria-labelledby', 'pickTitle'); x.type = 'button'; x.className = 'modal-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Закрыть');
      L.className = 'pick-list'; L.setAttribute('role', 'listbox'); L.setAttribute('aria-labelledby', 'pickTitle'); d.classList.toggle('wide', n > 4); d.classList.toggle('many', n > 10);
      const B = opts.map((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pick-opt'; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', i === sel.selectedIndex); b.disabled = o.disabled; b.textContent = o.textContent; b.onclick = () => done(i); L.append(b); return b; });
      const done = i => { const to = i != null && i !== sel.selectedIndex; d.close(); if (to) { sel.selectedIndex = i; for (const t of ['input', 'change']) sel.dispatchEvent(new Event(t, { bubbles: true })); } };
      d.onclose = () => { removeEventListener('keydown', key, true); if (box === d) box = null; d.remove(); }; x.onclick = () => done(); d.onclick = e => { if (e.target === d) done(); e.stopPropagation(); };
      const key = e => {   // on the window: the keys belong to the list even when the focus got lost
        if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') return done();
        const on = B.filter(b => !b.disabled), k = on.indexOf(document.activeElement), to = { ArrowDown: k + 1, ArrowRight: k + 1, ArrowUp: k - 1, ArrowLeft: k - 1, Home: 0, End: on.length - 1 }[e.key];
        if (to !== undefined) on[(to + on.length) % on.length].focus();
      };
      addEventListener('keydown', key, true); d.append(h, x, L); document.body.append(d); box = d; d.showModal(); (B[sel.selectedIndex] || B[0]).focus();
    }
    window.kapliPickShut = () => { if (!box) return false; box.close(); return true; };   // the phone's «Назад»
    if (can) {
      addEventListener('click', e => {
        const t = e.composedPath()[0]; if (box || !t || !t.querySelectorAll) return;
        const s = t.tagName === 'SELECT' ? t : e.detail ? [...t.querySelectorAll('select')].find(q => { const r = q.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }) : null;
        if (s && !s.disabled) { e.preventDefault(); e.stopPropagation(); open(s); }
      }, true);
      addEventListener('keydown', e => { const s = e.composedPath()[0]; if (!box && s && s.tagName === 'SELECT' && ['Enter', ' ', 'ArrowDown', 'ArrowUp', 'F4'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); open(s); } }, true);
    }
  }
