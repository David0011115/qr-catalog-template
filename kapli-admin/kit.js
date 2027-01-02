'use strict';
// Shared by «Обновления» and «Планы»: icons, small helpers, opened screens.
window.KIT = (() => {
  const P = {
    moon: '<path d="M19 14.5A7.5 7.5 0 019.5 5 7.5 7.5 0 1019 14.5z"/>', lang: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>', star: '<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5L12 16.3 7 19l1.1-5.5L4 9.7 9.6 9z"/>', play: '<path d="M8 5l11 7-11 7z"/>',
    find: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/>', book: '<path d="M5 5h5a2 2 0 012 2v12a2 2 0 00-2-2H5zM19 5h-5a2 2 0 00-2 2v12a2 2 0 012-2h5z"/>', pin: '<path d="M12 21c4-5 6-8 6-11a6 6 0 00-12 0c0 3 2 6 6 11z"/><circle cx="12" cy="10" r="2"/>', bulb: '<path d="M9 17h6M10 20h4M8.5 14a5.5 5.5 0 117 0c-.8.7-1 1.5-1 3h-5c0-1.5-.2-2.3-1-3z"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8zM8 8v.1"/>',
    drop: '<path d="M12 4c4 5 6 8 6 10.5a6 6 0 01-12 0C6 12 8 9 12 4z"/>', wind: '<path d="M4 9h10a2.5 2.5 0 10-2.5-2.5M4 13h14a2.5 2.5 0 11-2.5 2.5M4 17h6"/>', chest: '<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M4 12h16M12 10v4"/>', shield: '<path d="M12 4l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V7z"/>', mail: '<path d="M4 6h16v12H4zM4 7l8 6 8-6"/>',
    cart: '<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="9" cy="19" r="1"/><circle cx="16" cy="19" r="1"/>', grid: '<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>', tool: '<path d="M14.5 6.5a4 4 0 00-5 5L4 17l3 3 5.5-5.5a4 4 0 005-5L15 12l-3-3z"/>', chat: '<path d="M5 5h14v10H10l-5 4z"/>', filter: '<path d="M4 6h16l-6 7v5l-4 2v-7z"/>', user: '<circle cx="12" cy="9" r="4"/><path d="M5 20c1-4 4-5 7-5s6 1 7 5"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    bag: '<path d="M6 8h12l1 12H5zM9 10V7a3 3 0 016 0v3"/>', purse: '<path d="M4 8h15v11H4zM4 8l11-4v4M19 11.500h-4a2 2 0 000 4h4"/>', phoneplay: '<rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M10.500 9l4 3-4 3z"/>', phonedown: '<rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M12 8v6M9.500 11.500L12 14l2.500-2.500M10.500 17.500h3"/>', joy: '<path d="M5 15h14v5H5zM12 15V9"/><circle cx="12" cy="6.500" r="2.500"/>', code: '<path d="M4 5h16v14H4zM9.500 9L7 12l2.500 3M14.500 9l2.500 3-2.500 3"/>', smile: '<circle cx="12" cy="12" r="8"/><path d="M8.500 14c1.800 2.500 5.200 2.500 7 0M9.300 9.500v.1M14.700 9.500v.1"/>', webplay: '<path d="M4 5h16v14H4zM4 8.500h16M10.500 11l4 2.500-4 2.500z"/>', screen: '<path d="M4 5h16v11H4zM12 16v4M8 20h8"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4.500c0 3 1.500 5 3.800 5M16 6h3.500c0 3-1.500 5-3.800 5M12 14v4M8.500 20h7"/>', gem: '<path d="M8 5h8l4 5-8 9-8-9zM4 10h16M12 19l-3-9 3-5 3 5z"/>', feather: '<path d="M5 19C6 11 11 5 19 5c0 7-5 11-11 11M5 19l7-7"/>', appicon: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M12 7.500c2.200 2.700 3.200 4.200 3.200 5.800a3.200 3.200 0 01-6.400 0c0-1.600 1-3.100 3.200-5.800z"/>', gift: '<path d="M5 11h14v9H5zM4 7.500h16V11H4zM12 7.500V20M12 7.500C9 7.500 7.500 6 8.500 4.500S12 5 12 7.500c0-2.500 2.500-4.500 3.500-3s-.5 3-3.500 3z"/>', scales: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.500 6a2.700 2.700 0 005 0zM19 7l-2.500 6a2.700 2.700 0 005 0z"/>', shieldok: '<path d="M12 4l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V7zM9 12l2.200 2.200L15 10"/>', lock: '<rect x="5.500" y="10.500" width="13" height="9.500" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 017 0v2.500M12 14.500v2"/>', key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l8.500 8.500M16 16l2.500-2.500"/>', banner: '<path d="M7 4h10v15l-5-4-5 4zM10 9h4"/>', cal: '<path d="M5 6h14v14H5zM5 10.500h14M9 4v4M15 4v4M9 15l2 2 4-4"/>', brush: '<path d="M19 4l-8 9M11 13c-2.500-.5-4 1-4 3s-1 3-3 3c3 2 8.500 1 9-3 0-1.500-.8-2.600-2-3z"/>', duo: '<circle cx="8.500" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 19c.6-3.600 2.800-5 5.500-5 1.500 0 2.800.4 3.800 1.500M12.300 15.500c1-1.100 2.200-1.500 3.700-1.500 2.700 0 4.500 1.400 5 5"/>', badge: '<path d="M12 4l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V7z"/><circle cx="12" cy="10.500" r="2"/><path d="M8.700 16.500c.5-1.800 1.800-2.500 3.300-2.500s2.800.7 3.300 2.500"/>', crown: '<path d="M5 18h14M5.500 15L4 7.500l4.500 3L12 5.500l3.500 5 4.500-3L18.500 15z"/>', chatno: '<path d="M5 5h14v10H10l-5 4zM10 8l4 4M14 8l-4 4"/>', life: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.200"/><path d="M6.500 6.500l3.200 3.200M17.500 6.500l-3.200 3.200M6.500 17.500l3.200-3.200M17.500 17.500l-3.200-3.200"/>', abc: '<path d="M4 18l4.500-12L13 18M5.700 14h5.600M20 11v7"/><circle cx="17.300" cy="14.500" r="2.700"/>', tap: '<circle cx="12" cy="12" r="8"/><path d="M10 8.500l5.500 3.500-5.500 3.500z"/>', server: '<path d="M5 4.500h14v6H5zM5 13.500h14v6H5zM8.500 7.500v.1M8.500 16.500v.1"/>',
    bell: '<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21.5h4"/>', trash: '<path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/>', doc: '<path d="M7 4h7l4 4v12H7zM14 4v4h4M10 13h5M10 16h5"/>', web: '<path d="M4 5h16v14H4zM4 9h16M7 7v.1"/>', chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
    send: '<path d="M4 12l16-8-5 16-3.5-6.5zM11.5 13.5L20 4"/>', next: '<path d="M9 5l7 7-7 7"/>', pick: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8"/>', news: '<path d="M5 5h14v14H5zM8 9h8M8 12h8M8 15h5"/>', db: '<path d="M5 7c0-4 14-4 14 0s-14 4-14 0v10c0 4 14 4 14 0V7M5 12c0 4 14 4 14 0"/>', box: '<path d="M4 5h16v4H4zM6 9v10h12V9M10 13h4"/>', back: '<path d="M15 5l-7 7 7 7"/>', flag: '<path d="M6 21V4M6 5h11l-2.5 4 2.5 4H6"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', eye: '<path d="M3 12c5-8 13-8 18 0-5 8-13 8-18 0z"/><circle cx="12" cy="12" r="2.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', cloud: '<path d="M7 18a4 4 0 01-.5-8A5.5 5.5 0 0117 9a4.5 4.5 0 010 9z"/>', save: '<path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/>', yes: '<path d="M6 12.5l4 4 8-9"/>', order: '<path d="M5 7h14M5 12h9M5 17h5"/>', sort: '<path d="M7 5v14M4 16l3 3 3-3M17 19V5M14 8l3-3 3 3"/>', link: '<path d="M10 14l4-4M8 11l-2 2a3.5 3.5 0 005 5l2-2M16 13l2-2a3.5 3.5 0 00-5-5l-2 2"/>', ask: '<path d="M8.5 9a3.5 3.5 0 117 0c0 2.4-3.5 2.6-3.5 5M12 18v.1"/>', info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8v.1"/>'
  };
  const $ = i => document.getElementById(i);
  const el = (t, c, ...x) => { const e = document.createElement(t); if (c) e.className = c; e.append(...x.filter(v => v != null && v !== '')); return e; };
  const I = k => { const t = el('template'); t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k] || P.info}</svg>`; return t.content.firstChild; };
  const btn = (c, f, ...x) => { const b = el('button', c, ...x); b.type = 'button'; b.onclick = f; return b; };
  const pill = (t, k) => el('span', 'pill ' + (k || ''), t), block = (h, ...x) => el('div', 'block', el('h3', '', h), ...x);
  // a medallion with the raven's broken ring: the colour says what it is about (m: a kind from kinds.js, else the colour of the row), the ring turns gold as the steps get done, without steps it is quiet
  const at = d => (26 + 21.5 * Math.cos(d * Math.PI / 180)).toFixed(2) + ' ' + (26 + 21.5 * Math.sin(d * Math.PI / 180)).toFixed(2), arc = (a, z) => `M${at(a)}A21.5 21.5 0 0 1 ${at(z)}`, WHOLE = arc(-66, 66) + arc(114, 246);
  function tile(k, lg, n, done, m) {
    const t = el('template'), p = n ? Math.min(1, done / n) * 2 : 0, on = [[-66, Math.min(1, p)], [114, p - 1]].map(([a, v]) => v > .02 ? arc(a, a + 132 * v) : '').join(''); t.innerHTML = `<svg class="rg" viewBox="0 0 52 52" aria-hidden="true"><path class="${n ? 'to' : 'calm1'}" d="${WHOLE}"/>${on ? `<path class="on" d="${on}"/>` : ''}</svg>`;
    const s = el('span', 'tile' + (lg ? ' lg' : '') + (m ? ' m-' + m : ''), t.content, I(k)); if (n) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', `сделано ${done} из ${n}`); } return s;
  }
  // the same for a section or a plan: its kind gives the colour
  const med = (x, lg, n, done) => tile(x.i, lg, n, done, window.KINDS && (x.t || x.vid) ? window.KINDS.of(x).id : '');
  const link = (t, h, c) => { const a = el('a', 'b s ' + (c || ''), t); a.href = h; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const press = (b, v) => { b.setAttribute('aria-pressed', v); return b; };
  const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; (document.querySelector('.sheet .in') || document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} a.remove(); return ok; } };
  // a short message at the bottom, with one button if there is something to press
  let tm = 0;
  function toast(text, name, f) { let t = $('toast'); if (!t) { t = el('div', 'toast'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.replaceChildren(el('span', 'g', text), name ? btn('b s', () => { t.replaceChildren(); f(); }, name) : ''); clearTimeout(tm); tm = setTimeout(() => t.replaceChildren(), 8000); }
  const chat = () => { const o = window.open(window.UPDATES.chat, '_blank'); if (o) try { o.opener = null; } catch (e) {} };
  // the text goes to the chat through the clipboard: the owner pastes and sends it, so the page holds no keys
  // copied is not received: every text has a number, and the answer in the chat repeats it. Returns the number, or false
  let was = ''; const number = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); let n = `${z(d.getDate())}${z(d.getMonth() + 1)}-${z(d.getHours())}${z(d.getMinutes())}`; if (was.startsWith(n)) n += `-${(+was.split('-')[2] || 1) + 1}`; return n; };
  async function toChat(text) { const no = number(), own = window.STATE ? window.STATE.tail(text) : null, ok = await copy(`${text}${own ? own.t : ''}\n\nСообщение № ${no}. Сначала ответь: «Принял № ${no}» и сколько пунктов.`); if (ok) { was = no; if (own) own.done(no); toast(`№ ${no.replace(/-/g, '\u2011')} скопирован${own && own.what && !text.startsWith('Обнови планы') && !text.startsWith('Новое из') && !text.startsWith('Исправь в тест') ? `, внутри и новое: ${own.what}` : ''}. Вставь в чат и отправь.`, 'Открыть чат', chat); chat(); } else toast('Не скопировалось. Выдели текст и скопируй сам.', 'Открыть чат', chat); return ok && no; }
  // one opened screen at a time; the phone's «back» closes it
  // side: the id of a row. On a wide window (body.split) such a screen stands beside the list, and the list stays alive: another row takes its place
  let cur = null, inside = false; const wide = matchMedia('(min-width: 1240px) and (min-height: 481px)');
  const lit = () => document.querySelectorAll('#app [data-open]').forEach(b => { if (cur && cur.docked && b.dataset.open === cur.side) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  addEventListener('click', e => { if (e.target.closest?.('.sheet')) inside = true; else if (e.target.closest?.('[data-under]')) inside = false; }, true);
  // the list was drawn anew: the screen beside it follows, unless the change came from the screen itself or the owner is writing there
  const refresh = () => { if (cur && cur.docked && !inside && !cur.foot.querySelector('textarea')) { const y = cur.body.scrollTop; cur.draw(); cur.body.scrollTop = y; } lit(); };
  // something else instead of the screen beside the list: it is closed first, so the history stays clean
  const undock = f => { if (!cur || !cur.docked) return f(); addEventListener('popstate', () => setTimeout(f), { once: true }); history.back(); };
  function sheet(title, fill, closed, keep, side) {
    $('toast')?.replaceChildren(); if (cur && cur.docked) { cur.end(); keep = true; } const docked = !!side && wide.matches && document.body.classList.contains('split');
    const back = btn('icon', () => history.back(), I('back')); back.setAttribute('aria-label', 'Назад'); const h = el('h2', '', title); h.tabIndex = -1; const body = el('div', 'in'), foot = el('footer'), s = el('section', 'sheet', el('header', '', back, h), body, foot);
    s.setAttribute('role', docked ? 'region' : 'dialog'); if (docked) s.classList.add('side'); else s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', title); const from = document.activeElement; document.body.append(s); if (!docked) { document.querySelectorAll('[data-under]').forEach(e => { e.inert = true; }); document.body.style.overflow = 'hidden'; }
    cur = { body, foot, h, side, docked, draw: () => { body.replaceChildren(); foot.replaceChildren(); fill(cur); lit(); }, end: () => { s.remove(); document.querySelectorAll('[data-under]').forEach(e => { e.inert = false; }); document.body.style.overflow = ''; cur = null; if (closed) closed(); lit(); if (from && from.isConnected) from.focus({ preventScroll: true }); } };
    cur.draw(); if (keep) history.replaceState({ sheet: 1 }, ''); else history.pushState({ sheet: 1 }, ''); h.focus(); return cur;
  }
  // a question over everything; the phone's «back» means «cancel»
  let dlg = null;
  function choose(title, text, list) {
    $('toast')?.replaceChildren(); // an old message must not cover the buttons
    const from = document.activeElement, w = el('div', 'dlg'), h = el('h2', '', title), box = el('div', 'box', h, text ? el('p', '', text) : ''); h.tabIndex = -1; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', title); let act = null;
    [...list, ['Отмена', '']].forEach(([t, c, f]) => { const b = btn('b wide ' + c, () => { act = f; history.back(); }, t); if (/^opt/.test(c)) b.setAttribute('aria-pressed', String(c === 'opt on')); box.append(b); }); w.append(box); w.onclick = e => { if (e.target === w) history.back(); };
    const under = [...document.querySelectorAll('[data-under], .sheet')].filter(e => !e.inert); under.forEach(e => { e.inert = true; }); document.body.append(w);
    dlg = () => { dlg = null; w.remove(); under.forEach(e => { e.inert = false; }); if (from && from.isConnected) from.focus({ preventScroll: true }); if (act) act(); }; history.pushState({ dlg: 1 }, ''); h.focus();
  }
  // something to read over the opened screen: «back» returns to it. leave(f) closes it first, so the history stays clean
  function over(title, fill) {
    const from = document.activeElement, back = btn('icon', () => history.back(), I('back')), h = el('h2', '', title), body = el('div', 'in'), foot = el('footer'), w = el('section', 'sheet over', el('header', '', back, h), body, foot); back.setAttribute('aria-label', 'Назад'); h.tabIndex = -1; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', title); let act = null;
    fill({ body, foot, leave: f => { act = f; history.back(); } }); const under = [...document.querySelectorAll('[data-under], .sheet')].filter(e => !e.inert); under.forEach(e => { e.inert = true; }); document.body.append(w);
    const was = dlg; dlg = () => { dlg = was; w.remove(); under.forEach(e => { e.inert = false; }); if (from && from.isConnected) from.focus({ preventScroll: true }); if (act) act(); }; history.pushState({ dlg: 1 }, ''); h.focus();
  }
  // our own choice instead of the system list of a <select>: a field with .value, groups [[caption, [[value, text, a number before it]]]], opened over anything
  function field(title, hint, groups) {
    const t = el('span', 'g', hint), b = btn('pickf', () => over(title, o => {
      o.body.append(...groups.flatMap(([h, l]) => [el('b', 'pickh', h), el('div', 'group', ...l.map(([v, x, n]) => { const on = b.value === v, r = btn('open', () => o.leave(() => set(v, (n ? n + '. ' : '') + x)), n ? el('span', 'pill', n) : '', el('span', 'g', x), on ? I('yes') : ''); r.setAttribute('aria-pressed', String(on)); return el('div', 'rw', r); }))]));
      setTimeout(() => { const on = o.body.querySelector('[aria-pressed=true]'); if (on) on.scrollIntoView({ block: 'center' }); });
    }), t, I('next')), set = (v, x) => { b.value = v; t.textContent = x; b.classList.add('on'); }; b.value = ''; b.setAttribute('aria-haspopup', 'dialog'); return b;
  }
  // «Подробнее» (about.js): x is a section or a plan. foot fills the footer, else there is one button «Понятно»
  function about(x, c, sub, foot) {
    const a = (window.ABOUT || {})[x.ab || x.id]; if (!a) return '';
    return btn('b wide', () => over(x.t, s => {
      const ul = l => el('ul', '', ...l.map(t => el('li', '', t))), add = (h, v) => { if (v) s.body.append(block(h, v)); }; s.body.classList.add('about');
      s.body.append(el('div', 'who c-' + c, med(x, 1), el('div', 'g', el('b', '', 'Простыми словами'), el('small', '', sub()))), el('p', '', a.a)); if (a.img) { const i = el('img', 'pic'); i.src = `about/${x.ab || x.id}.webp`; i.alt = a.alt || ''; i.width = 915; i.height = 412; s.body.append(i); }
      add('Что изменится для ' + (a.f || 'игрока'), ul(a.p)); add('Пример', a.e && el('p', 'quote c-' + c, a.e)); add('Зачем это нужно', el('p', '', a.y)); if (!Array.isArray(x.parts) && !x.tree) add('Почему ещё не выходит', a.w && ul(a.w)); // a plan shows its steps right on the card
      const b = foot && foot(s); s.foot.append(b || btn('b main wide', () => history.back(), 'Понятно'));
    }), I('book'), 'Подробнее');
  }
  // steps [{t, ok, who: 'you' | 'pc' | nothing for Claude, half: what is done of an unfinished step, nu: appeared since the owner last looked}]: who does it is a label, never words in the text
  // q.tx: what the step is, opened by «?» at its right, apart from picking
  // q.fl: files of the step [[name, address]], buttons under it
  // q.need: numbers (from 0) of the steps of this very list to be done earlier, q.wait: steps of other plans [{x, i, t}]
  // pick {key, what, more: words to add, then: after sending, go: opens another plan}: the owner taps the steps he wants, in any order, and hands over only those. What a step cannot go without is picked with it, and leaves together. ol.bar is the row with the button: the caller says where it stands
  // pick.own(q, on, redraw): the owner marks his own step himself; q.mine: marked so
  const PICK = 'kapliadmin:pick', TOLD = 'kapliadmin:picked', box = (st, k, v) => { try { const m = JSON.parse(st.getItem(k)) || {}; if (v) st.setItem(k, JSON.stringify(v)); return m; } catch (e) { return {}; } };
  // what is picked in all the things of «Планы»; a step that is done meanwhile is not picked any more
  const picks = () => { const S = window.PLANS.mine(); return Object.entries(box(localStorage, PICK)).map(([key, v]) => ({ key, what: v.what, l: (v.l || []).filter(q => window.PLANS.live(S, key, q.t)) })).filter(v => v.l.length); };
  // 'Выбран' or 'Отправлен': how the owner has already dealt with a step of another thing
  const chosen = v => { const k = 'p:' + v.x.id, m = box(localStorage, PICK)[k]; return m && (m.l || []).some(q => q.t === v.t) ? 'Выбран' : (box(localStorage, TOLD)[k] || []).includes(v.t) ? 'Отправлен' : ''; };
  const brief = t => t.replace(/^(№ [\d, ]+\. .*?|.*?)(: |, (?!\d)| \().*$/, '$1'); // the name of a step without its details
  const steps = (a, pick) => {
    const cur = pick ? null : a.find(q => !q.ok), ol = el('ol', 'stp2 who2' + (pick ? ' picks' : '')), left = q => (q.need || []).filter(i => a[i] && !a[i].ok), deep = (q, s = new Set()) => { left(q).forEach(i => { if (!s.has(i)) { s.add(i); deep(a[i], s); } }); return s; }, waits = q => [q, ...[...deep(q)].map(i => a[i])].flatMap(v => v.wait || []).filter(v => !chosen(v));   // a step picked in the other thing goes in the same text, so it does not hold this one
    const can = q => pick && !q.ok && !q.off && !q.made, back = q => pick && pick.own && q.mine, open = q => can(q) && !waits(q).length, own = pick ? new Set(((box(localStorage, PICK)[pick.key] || {}).l || []).map(v => v.t).filter(t => a.some(q => q.t === t && open(q)))) : null, told = pick ? box(localStorage, TOLD)[pick.key] || [] : [], bar = el('div', 'pickbar');
    // the picks are kept with their numbers and names: another thing can hand them over too
    const keep = () => { const m = { ...box(localStorage, PICK) }; if (own.size) m[pick.key] = { what: pick.what, l: a.flatMap((q, i) => own.has(q.t) ? [{ t: q.t, n: i + 1, who: q.who || '', sql: q.sql || '' }] : []) }; else delete m[pick.key]; box(localStorage, PICK, m); }, bs = [], others = () => pick.key.startsWith('p:') ? picks().filter(v => v.key !== pick.key) : [];
    const paint = () => { const n = own.size; bar.hidden = !n; bs.forEach(([b, q]) => { press(b, own.has(q.t)); b.querySelector('i').textContent = own.has(q.t) ? '✓' : a.indexOf(q) + 1; }); if (n) { const o = others(), m = o.reduce((k, v) => k + v.l.length, 0); bar.firstChild.replaceChildren(`Выбрано: ${n + m}`, m ? el('small', '', `в других делах: ${m}`) : ''); } };
    const words = () => { const one = (what, l, key) => { const part = (h, f) => { const v = l.filter(f); return v.length ? `\n\n${h}\n${v.map(q => `• ${q.n}. ${q.t}${q.sql ? ` [${q.sql}]` : ''}`).join('\n')}` : ''; }; return `${what}: делаем только выбранные мной шаги.${part('ДЕЛАЕТ CLAUDE:', q => !q.who)}${part('ПОМОГИ МНЕ С МОИМИ:', q => q.who === 'you')}${part('ВМЕСТЕ ЗА КОМПЬЮТЕРОМ:', q => q.who === 'pc')}${window.PLANS.touchText(window.PLANS.mine(), l.filter(q => q.who && key.split(':').length === 2).map(q => ({ id: key.slice(2), t: q.t, n: q.n })))}`; }; return `${[one(pick.what, a.flatMap((q, i) => own.has(q.t) ? [{ ...q, n: i + 1 }] : []), pick.key), ...others().map(v => one(v.what, v.l, v.key))].join('\n\n')}\n\nСначала проверь по файлам и журналу, не сделаны ли эти шаги уже: сделанное назови, исправь отметку и заново не делай. Нужные для них шаги приложение уже добавило, порядок бери из связей. Остальные не начинай и не торопи с ними: их выберу сам. Нашёл связь, которой в приложении нет, впиши её. Ничего не заливай и не отправляй без моего разрешения.${pick.more ? pick.more() : ''}`; };
    const many = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'шаг' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'шага' : 'шагов'}`;
    const tap = q => {
      if (q.mine) { choose('Вернуть шаг?', `«${q.t}» снова станет несделанным.`, [['Вернуть шаг', 'main', () => pick.own(q, 0)]]); return; }
      if (pick.own && q.who === 'you' && !own.has(q.t)) { const w = waits(q)[0], l = left(q).map(k => k + 1), first = w ? ` Он ждёт «${w.x.t}», шаг ${w.i + 1}.` : l.length ? ` Перед ним ещё ${l.length === 1 ? 'шаг' : 'шаги'} ${l.join(', ')}.` : ''; choose(q.t, `Твой шаг.${first} Если в нём нужно было что-то решить, запиши ответ в заметке к делу.`, [['Я сделал', 'main', () => pick.own(q, 1)], w && pick.go ? [`Открыть «${w.x.t}»`, '', () => pick.go(w.x)] : ['Помоги мне', '', () => take(q)]]); return; }
      take(q);
    };
    const take = q => {
      const w = waits(q); if (w.length) { const x = w[0].x, more = new Set(w.map(v => v.x.id)).size - 1; choose('Сначала другое дело', `Этот шаг ждёт «${x.t}», шаг ${w[0].i + 1}: ${w[0].t}.${more ? ` И ещё дел: ${more}.` : ''}`, pick.go ? [[`Открыть «${x.t}»`, 'main', () => pick.go(x)]] : []); return; }
      if (own.has(q.t)) { const off = a.filter(v => own.has(v.t) && v !== q && deep(v).has(a.indexOf(q))); own.delete(q.t); off.forEach(v => own.delete(v.t)); if (off.length) toast(`Снято и то, что без него не сделать: ${many(off.length)}.`); }
      else { const add = [...deep(q)].map(i => a[i]).filter(v => !v.off && !v.made && !own.has(v.t)); own.add(q.t); add.forEach(v => own.add(v.t)); if (add.length) toast(`Добавлено: ${many(add.length)}, без ${add.length === 1 ? 'него' : 'них'} не сделать.`); }
      keep(); paint();
    };
    a.forEach((q, i) => {
      const tie = q.ok || q.made ? [] : [...left(q).map(k => k + 1).length ? [`После шага ${left(q)[0] + 1}: ${brief(a[left(q)[0]].t)}${left(q).length > 1 ? ` и ещё ${left(q).length - 1}` : ''}`] : [], ...(q.wait || []).map(v => { const c = chosen(v); return c ? el('span', 'tied', `После «${v.x.t}», шаг ${v.i + 1}: ${brief(v.t)}`, pill(c, c === 'Выбран' ? 'sel' : '')) : `После «${v.x.t}», шаг ${v.i + 1}: ${brief(v.t)}`; })], shut = can(q) && !open(q);
      const by = q.ok ? '' : pill({ you: 'Ты', pc: 'Вместе' }[q.who] || 'Claude', q.who === 'you' ? 'warn' : q.who === 'pc' ? 'rep' : '');
      const body = [el('i', q.made && !q.ok ? 'mk2' : '', q.ok || q.made ? '✓' : i + 1), el('span', 'g', q.tx ? el('span', 'nm', q.t) : q.t, q.tx ? by : '', q.nu ? pill('Новый шаг', 'warn') : '', q.mine ? pill('Отметил ты', 'good') : '', !q.ok && told.includes(q.t) ? pill('Отправлен') : '', !q.ok && q.sql ? pill(q.sql, 'sql') : '', !q.ok && q.made ? pill('Готово, ждёт ' + q.made, 'soon') : !q.ok && /Осталось/.test(q.half || '') ? pill('Частично', 'warn') : '', !q.ok && q.half ? el('small', '', q.half) : '', tie.length ? el('small', 'aft', I('link'), el('span', 'ties', ...tie.map(t => typeof t === 'string' ? el('span', '', t) : t))) : ''), q.tx ? '' : by], li = el('li', q.ok ? 'ok' : q === cur ? 'now' : '');
      if (can(q)) { const b = btn('pk' + (shut ? ' shut' : ''), () => tap(q), ...body); if (!shut) bs.push([b, q]); li.append(b); } else if (back(q)) li.append(btn('pk mine', () => tap(q), ...body)); else li.append(...body);
      if (q.tx) { const d = el('p', 'stx', q.tx), h = btn('qm', () => { d.hidden = !d.hidden; h.setAttribute('aria-expanded', !d.hidden); }, el('span', '', '?')); d.hidden = true; h.setAttribute('aria-expanded', 'false'); h.setAttribute('aria-label', 'Что за шаг: ' + q.t); li.classList.add('hasq'); li.append(h, d); }
      if (q.fl) { if (!can(q)) li.classList.add('hasf'); li.append(el('div', 'fls', ...q.fl.map(([t, h]) => link(t, h)))); } if (q === cur) li.setAttribute('aria-current', 'step'); ol.append(li);
    });
    // pick.groups: what can be begun now comes first, what is done is folded. The numbers of the steps stay
    if (pick && pick.groups) {
      const li = [...ol.children], in1 = q => q.ok ? 4 : q.after ? 3 : q.made ? 1 : left(q).length || (q.wait || []).length ? 2 : 0;
      ol.replaceChildren(...pick.groups.flatMap(([t, d], k) => { const l = li.filter((e, i) => in1(a[i]) === k); if (!l.length) return []; const h = [el('span', 'g', el('b', '', t), d ? el('small', '', d) : ''), pill(String(l.length), k === 4 ? 'good' : k === 1 ? 'soon' : k ? '' : 'warn')]; const o = el('details', '', el('summary', '', ...h), el('ol', 'stp2 who2', ...l)); o.open = k === li.reduce((m, e, i) => Math.min(m, in1(a[i])), 9); return [el('li', 'gd', o)]; }));
    }
    if (pick && bs.length) {
      const cnt = el('b', 'g'); cnt.setAttribute('role', 'status'); bar.append(cnt, btn('b s', () => { own.clear(); keep(); paint(); bs[0][0].focus({ preventScroll: true }); }, 'Сбросить'), btn('b s main', async () => { const o = others(), gone = [{ key: pick.key, l: [...own] }, ...o.map(v => ({ key: v.key, l: v.l.map(q => q.t) }))]; if (!await toChat(words())) return; const m = { ...box(localStorage, TOLD) }, p = { ...box(localStorage, PICK) }; gone.forEach(v => { m[v.key] = [...new Set([...(m[v.key] || []), ...v.l])]; delete p[v.key]; }); box(localStorage, TOLD, m); box(localStorage, PICK, p); own.clear(); paint(); if (pick.then) pick.then(o.map(v => v.key)); }, 'Поручить'));
      paint(); ol.bar = bar;
    }
    return ol;
  };
  // the line over such a list
  const hint = ol => ol.bar ? el('p', 'small', 'Нажми на шаги, которые хочешь начать. Нужные для них добавятся сами. Свой шаг с меткой «Ты» можно отметить сделанным.') : '';
  // one branch of a tree of ties: a button or a link with the state under the name
  const nd = (x, c, state, go, kids = []) => { const body = [med(x), el('span', 'g', el('b', '', x.t), el('small', '', state)), go ? I('back') : ''], n = !go ? el('div', 'nd me c-' + c, ...body) : typeof go === 'string' ? el('a', 'nd c-' + c, ...body) : btn('nd c-' + c, go, ...body); if (!go) n.setAttribute('aria-current', 'true'); else if (typeof go === 'string') n.href = go; n.dataset.tie = x.id; return el('li', '', n, kids.length ? el('ul', 'kid', ...kids) : ''); };
  addEventListener('popstate', () => { if (dlg) dlg(); else if (cur) cur.end(); });
  const resumed = history.state && history.state.sheet ? history.state : null; // its id: what was open on this very page of the history
   if (resumed) history.replaceState(null, '');
  addEventListener('keydown', e => { if (e.key === 'Escape' && (cur || dlg)) history.back(); });
  addEventListener('storage', e => { if (e.key === 'kapliadmin:theme') kitTheme(); });
  // the «?» of a tab: the same memo as in the moderation panel
  const step = ([a, b], i) => el('div', 'step', el('i', '', String(i + 1)), el('div', '', el('b', '', a), el('p', 'small', b)));
  const memo = k => { const h = window.HELP[k]; sheet(h.t, s => {
    // three first steps are enough to begin; the rest is under «Подробнее»
    const more = el('details', 'hero q', el('summary', 'h', el('span', 'g', el('b', '', 'Подробнее')))), put = (...a) => more.append(...a.filter(Boolean));
    s.body.append(el('p', '', h.lead), el('div', 'block steps', ...h.steps.slice(0, 3).map(step)));
    put(h.steps.length > 3 ? el('div', 'block steps', ...h.steps.slice(3).map((x, i) => step(x, i + 3))) : '', h.flow ? block('Путь каждого дела', el('ol', 'flow', ...h.flow.map(([i, c, t, d]) => el('li', 'c-' + c, tile(i), el('span', 'g', el('b', '', t), el('small', '', d)))))) : '');
    if (h.warn) put(el('p', 'note rep', I('shield'), el('span', '', h.warn)));
    if (h.tags) { const u = el('ul', 'rows tagrows'); h.tags.forEach(([t, c, d]) => u.append(el('li', '', pill(t, c), el('span', 'small', d)))); put(block('Что значат метки', u)); }
    if (h.more) put(block('Коротко о другом', ...h.more.map(([q, a]) => el('div', '', el('b', '', q), el('p', 'small', a)))));
    if (more.children.length > 1) s.body.append(more);
    if (window.GUIDE) s.foot.append(btn('b wide', () => window.GUIDE.tour(), 'Показать на экране')); s.foot.append(btn('b main wide', () => history.back(), 'Понятно'));
  }); };
  try { localStorage['kapliadmin:here'] = '1'; } catch (e) {} // the test game shows its check button only on such a device
  // a few drops fly up from the middle: a thing is finished
  function cheer(n = 14) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const w = el('div', 'cheer'); w.setAttribute('aria-hidden', 'true'); for (let i = 0; i < n; i++) { const d = el('i'), a = Math.PI * (i + .5) / n; d.style.cssText = `--x:${(Math.cos(a) * (90 + i % 3 * 45)).toFixed()}px;--y:${(-Math.sin(a) * (120 + i % 4 * 40)).toFixed()}px;--c:var(--${'otgvrkb'[i % 7]});animation-delay:${i % 4 * 40}ms`; w.append(d); } document.body.append(w); setTimeout(() => w.remove(), 1300); }
  // one thing of the screen is lit, the drop says what it is. list: [{ on: [page, selector], t, d }], o: { face, unfold }
  let stop = null;
  function tour(list, o) {
    list = list.map(x => [x, [...document.querySelectorAll(x.on[1])].find(e => e.getClientRects().length || (e.closest('.home:not(.few) .dw') && !e.hidden && !e.closest('.dw').hidden))]).filter(p => p[1]); if (!list.length) return toast('Сейчас этого на экране нет: появится, когда понадобится.');
    if (stop) stop(true); let k = 0; const from = document.activeElement, lit = el('div', 'lit'), say = el('div', 'tell'), w = el('div', 'tour', lit, say), under = [...document.querySelectorAll('[data-under]')]; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Показ экрана'); w.tabIndex = -1;
    const put = () => { const r = list[k][1].getBoundingClientRect(), p = 6, H = innerHeight, x = Math.max(4, r.left - p), y = Math.max(4, r.top - p), h = Math.min(r.bottom + p, H - 4) - y; lit.style.cssText = `left:${x}px;top:${y}px;width:${Math.min(r.right + p, innerWidth - 4) - x}px;height:${h}px`; const s = say.offsetHeight, below = y + h + 12; say.style.top = (below + s < H - 8 ? below : y - s - 12 > 8 ? y - s - 12 : H - s - 12) + 'px'; };
    const show = () => { const [x, e] = list[k], one = list.length === 1, end = k === list.length - 1; let q = e; while ((q = q.parentElement)) if (q.tagName === 'DETAILS' && !(e.tagName === 'SUMMARY' && e.parentElement === q)) q.open = true; o.unfold?.(e); e.scrollIntoView({ block: 'center', behavior: 'instant' });
      const next = btn('b main s', () => { if (end) close(); else { k++; show(); } }, end ? 'Понятно' : 'Дальше'), out = btn('x', close, '×'), f = el('span', 'drop smile mini', o.face()); say.replaceChildren(el('div', 'row', f, el('div', 'g', el('b', '', x.t), el('p', '', x.d)), one ? '' : out), el('div', 'row', one ? '' : el('small', 'g', `${k + 1} из ${list.length}`), k ? btn('b s', () => { k--; show(); }, 'Назад') : '', next)); out.setAttribute('aria-label', 'Закрыть показ'); say.setAttribute('aria-live', 'polite'); put(); next.focus({ preventScroll: true }); };
    const done = () => { removeEventListener('popstate', done); removeEventListener('resize', put); w.remove(); under.forEach(e => { e.inert = false; }); document.body.style.overflow = ''; stop = null; if (from && from.isConnected) from.focus({ preventScroll: true }); }, close = () => history.back();
    w.onclick = e => { if (e.target === w || e.target === lit) close(); }; w.onkeydown = e => { if (e.key === 'Escape') close(); }; under.forEach(e => { e.inert = true; }); document.body.append(w); document.body.style.overflow = 'hidden'; history.pushState({ tour: 1 }, ''); addEventListener('popstate', done); addEventListener('resize', put); stop = done; show();
  }
  const ask = k => { const b = btn('icon', () => memo(k), I('ask')); b.setAttribute('aria-label', window.HELP[k].t); return b; };
  return { tour, touring: () => !!stop, brief, med, cheer, memo, ask, press, copy, chat, toChat, toast, resumed, $, el, I, btn, pill, tile, block, link, sheet, over, field, about, nd, steps, picks, hint, choose, refresh, undock, busy: () => !!(cur || dlg) };
})();
