'use strict';
// Shared by «Обновления» and «Планы»: icons, small helpers, opened screens.
window.KIT = (() => {
  const P = {
    moon: '<path d="M19 14.5A7.5 7.5 0 019.5 5 7.5 7.5 0 1019 14.5z"/>', lang: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>', star: '<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5L12 16.3 7 19l1.1-5.5L4 9.7 9.6 9z"/>', play: '<path d="M8 5l11 7-11 7z"/>',
    book: '<path d="M5 5h5a2 2 0 012 2v12a2 2 0 00-2-2H5zM19 5h-5a2 2 0 00-2 2v12a2 2 0 012-2h5z"/>', pin: '<path d="M12 21c4-5 6-8 6-11a6 6 0 00-12 0c0 3 2 6 6 11z"/><circle cx="12" cy="10" r="2"/>', bulb: '<path d="M9 17h6M10 20h4M8.5 14a5.5 5.5 0 117 0c-.8.7-1 1.5-1 3h-5c0-1.5-.2-2.3-1-3z"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8zM8 8v.1"/>',
    drop: '<path d="M12 4c4 5 6 8 6 10.5a6 6 0 01-12 0C6 12 8 9 12 4z"/>', wind: '<path d="M4 9h10a2.5 2.5 0 10-2.5-2.5M4 13h14a2.5 2.5 0 11-2.5 2.5M4 17h6"/>', chest: '<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M4 12h16M12 10v4"/>', shield: '<path d="M12 4l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V7z"/>', mail: '<path d="M4 6h16v12H4zM4 7l8 6 8-6"/>',
    cart: '<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="9" cy="19" r="1"/><circle cx="16" cy="19" r="1"/>', grid: '<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>', tool: '<path d="M14.5 6.5a4 4 0 00-5 5L4 17l3 3 5.5-5.5a4 4 0 005-5L15 12l-3-3z"/>', chat: '<path d="M5 5h14v10H10l-5 4z"/>', filter: '<path d="M4 6h16l-6 7v5l-4 2v-7z"/>', user: '<circle cx="12" cy="9" r="4"/><path d="M5 20c1-4 4-5 7-5s6 1 7 5"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21.5h4"/>', trash: '<path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/>', doc: '<path d="M7 4h7l4 4v12H7zM14 4v4h4M10 13h5M10 16h5"/>', web: '<path d="M4 5h16v14H4zM4 9h16M7 7v.1"/>', chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
    send: '<path d="M4 12l16-8-5 16-3.5-6.5zM11.5 13.5L20 4"/>', next: '<path d="M9 5l7 7-7 7"/>', pick: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8"/>', news: '<path d="M5 5h14v14H5zM8 9h8M8 12h8M8 15h5"/>', db: '<path d="M5 7c0-4 14-4 14 0s-14 4-14 0v10c0 4 14 4 14 0V7M5 12c0 4 14 4 14 0"/>', box: '<path d="M4 5h16v4H4zM6 9v10h12V9M10 13h4"/>', back: '<path d="M15 5l-7 7 7 7"/>', flag: '<path d="M6 21V4M6 5h11l-2.5 4 2.5 4H6"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', eye: '<path d="M3 12c5-8 13-8 18 0-5 8-13 8-18 0z"/><circle cx="12" cy="12" r="2.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', cloud: '<path d="M7 18a4 4 0 01-.5-8A5.5 5.5 0 0117 9a4.5 4.5 0 010 9z"/>', save: '<path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/>', yes: '<path d="M6 12.5l4 4 8-9"/>', order: '<path d="M5 7h14M5 12h9M5 17h5"/>', sort: '<path d="M7 5v14M4 16l3 3 3-3M17 19V5M14 8l3-3 3 3"/>', link: '<path d="M10 14l4-4M8 11l-2 2a3.5 3.5 0 005 5l2-2M16 13l2-2a3.5 3.5 0 00-5-5l-2 2"/>', ask: '<path d="M8.5 9a3.5 3.5 0 117 0c0 2.4-3.5 2.6-3.5 5M12 18v.1"/>', info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8v.1"/>'
  };
  const $ = i => document.getElementById(i);
  const el = (t, c, ...x) => { const e = document.createElement(t); if (c) e.className = c; e.append(...x.filter(v => v != null && v !== '')); return e; };
  const I = k => { const t = el('template'); t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k] || P.info}</svg>`; return t.content.firstChild; };
  const btn = (c, f, ...x) => { const b = el('button', c, ...x); b.type = 'button'; b.onclick = f; return b; };
  const pill = (t, k) => el('span', 'pill ' + (k || ''), t), tile = (k, lg) => el('span', 'tile' + (lg ? ' lg' : ''), I(k)), block = (h, ...x) => el('div', 'block', el('h3', '', h), ...x);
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
  async function toChat(text) { const no = number(), ok = await copy(`${text}\n\nСообщение № ${no}. Сначала ответь: «Принял № ${no}» и сколько пунктов.`); if (ok) { was = no; toast(`№ ${no.replace(/-/g, '\u2011')} скопирован. Вставь в чат и отправь.`, 'Открыть чат', chat); chat(); } else toast('Не скопировалось. Выдели текст и скопируй сам.', 'Открыть чат', chat); return ok && no; }
  // one opened screen at a time; the phone's «back» closes it
  let cur = null;
  function sheet(title, fill, closed, keep) {
    $('toast')?.replaceChildren();
    const back = btn('icon', () => history.back(), I('back')); back.setAttribute('aria-label', 'Назад'); const h = el('h2', '', title); h.tabIndex = -1; const body = el('div', 'in'), foot = el('footer'), s = el('section', 'sheet', el('header', '', back, h), body, foot);
    s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', title); const from = document.activeElement; document.body.append(s); document.querySelectorAll('[data-under]').forEach(e => { e.inert = true; }); document.body.style.overflow = 'hidden';
    cur = { body, foot, h, draw: () => { body.replaceChildren(); foot.replaceChildren(); fill(cur); }, end: () => { s.remove(); document.querySelectorAll('[data-under]').forEach(e => { e.inert = false; }); document.body.style.overflow = ''; cur = null; if (closed) closed(); if (from && from.isConnected) from.focus({ preventScroll: true }); } };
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
    dlg = () => { dlg = null; w.remove(); under.forEach(e => { e.inert = false; }); if (from && from.isConnected) from.focus({ preventScroll: true }); if (act) act(); }; history.pushState({ dlg: 1 }, ''); h.focus();
  }
  // «Подробнее» (about.js): x is a section or a plan. foot fills the footer, else there is one button «Понятно»
  function about(x, c, sub, foot) {
    const a = (window.ABOUT || {})[x.ab || x.id]; if (!a) return '';
    return btn('b wide', () => over(x.t, s => {
      const ul = l => el('ul', '', ...l.map(t => el('li', '', t))), add = (h, v) => { if (v) s.body.append(block(h, v)); }; s.body.classList.add('about');
      s.body.append(el('div', 'who c-' + c, tile(x.i, 1), el('div', 'g', el('b', '', 'Простыми словами'), el('small', '', sub()))), el('p', '', a.a)); if (a.img) { const i = el('img', 'pic'); i.src = `about/${x.ab || x.id}.webp`; i.alt = a.alt || ''; i.width = 915; i.height = 412; s.body.append(i); }
      add('Что изменится для ' + (a.f || 'игрока'), ul(a.p)); add('Пример', a.e && el('p', 'quote c-' + c, a.e)); add('Зачем это нужно', el('p', '', a.y)); if (!Array.isArray(x.parts) && !x.tree) add('Почему ещё не выходит', a.w && ul(a.w)); // a plan shows its steps right on the card
      const b = foot && foot(s); s.foot.append(b || btn('b main wide', () => history.back(), 'Понятно'));
    }), I('book'), 'Подробнее');
  }
  // steps [{t, ok, who: 'you' | 'pc' | nothing for Claude, half: what is done of an unfinished step, nu: appeared since the owner last looked}]: who does it is a label, never words in the text
  const steps = a => { const cur = a.find(q => !q.ok), ol = el('ol', 'stp2 who2'); a.forEach((q, i) => { const li = el('li', q.ok ? 'ok' : q === cur ? 'now' : '', el('i', '', q.ok ? '✓' : i + 1), el('span', 'g', q.t, q.nu ? pill('Новый шаг', 'warn') : '', !q.ok && q.half ? pill('Частично', 'warn') : '', !q.ok && q.half ? el('small', '', q.half) : ''), q.ok ? '' : pill({ you: 'Ты', pc: 'Вместе' }[q.who] || 'Claude', q.who === 'you' ? 'warn' : q.who === 'pc' ? 'rep' : '')); if (q === cur) li.setAttribute('aria-current', 'step'); ol.append(li); }); return ol; };
  // one branch of a tree of ties: a button or a link with the state under the name
  const nd = (x, c, state, go, kids = []) => { const body = [tile(x.i), el('span', 'g', el('b', '', x.t), el('small', '', state)), go ? I('back') : ''], n = !go ? el('div', 'nd me c-' + c, ...body) : typeof go === 'string' ? el('a', 'nd c-' + c, ...body) : btn('nd c-' + c, go, ...body); if (!go) n.setAttribute('aria-current', 'true'); else if (typeof go === 'string') n.href = go; n.dataset.tie = x.id; return el('li', '', n, kids.length ? el('ul', 'kid', ...kids) : ''); };
  addEventListener('popstate', () => { if (dlg) dlg(); else if (cur) cur.end(); });
  const resumed = !!(history.state && history.state.sheet); if (resumed) history.replaceState(null, '');
  addEventListener('keydown', e => { if (e.key === 'Escape' && (cur || dlg)) history.back(); });
  addEventListener('storage', e => { if (e.key === 'kapliadmin:theme') kitTheme(); });
  // the «?» of a tab: the same memo as in the moderation panel
  const step = ([a, b], i) => el('div', 'step', el('i', '', String(i + 1)), el('div', '', el('b', '', a), el('p', 'small', b)));
  const memo = k => { const h = window.HELP[k]; sheet(h.t, s => {
    s.body.append(el('p', '', h.lead), h.flow ? block('Путь каждого дела', el('ol', 'flow', ...h.flow.map(([i, c, t, d]) => el('li', 'c-' + c, tile(i), el('span', 'g', el('b', '', t), el('small', '', d)))))) : '', el('div', 'block steps', ...h.steps.map(step)));
    if (h.warn) s.body.append(el('p', 'note rep', I('shield'), el('span', '', h.warn)));
    if (h.tags) { const u = el('ul', 'rows tagrows'); h.tags.forEach(([t, c, d]) => u.append(el('li', '', pill(t, c), el('span', 'small', d)))); s.body.append(block('Что значат метки', u)); }
    if (h.more) s.body.append(block('Коротко о другом', ...h.more.map(([q, a]) => el('div', '', el('b', '', q), el('p', 'small', a)))));
    if (window.GUIDE) s.foot.append(btn('b wide', () => window.GUIDE.tour(), 'Показать на экране')); s.foot.append(btn('b main wide', () => history.back(), 'Понятно'));
  }); };
  try { localStorage['kapliadmin:here'] = '1'; } catch (e) {} // the test game shows its check button only on such a device
  // a few drops fly up from the middle: a thing is finished
  function cheer(n = 14) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const w = el('div', 'cheer'); w.setAttribute('aria-hidden', 'true'); for (let i = 0; i < n; i++) { const d = el('i'), a = Math.PI * (i + .5) / n; d.style.cssText = `--x:${(Math.cos(a) * (90 + i % 3 * 45)).toFixed()}px;--y:${(-Math.sin(a) * (120 + i % 4 * 40)).toFixed()}px;--c:var(--${'otgvrkb'[i % 7]});animation-delay:${i % 4 * 40}ms`; w.append(d); } document.body.append(w); setTimeout(() => w.remove(), 1300); }
  // the ring around an icon: a part for each step, a done one is filled; many steps make one arc
  function ring(i, n, k, lg) {
    const r = el('span', 'ring' + (lg ? ' lg' : '')), t = el('template'), c = (cl, a, off = 0) => `<circle class="${cl}" cx="32" cy="32" r="29" pathLength="${n * 10}" stroke-dasharray="${a} ${n * 10 - a}" stroke-dashoffset="${-off}"/>`, gap = n > 1 ? 2.2 : 0;
    t.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${n > 12 ? c('', n * 10) + (k ? c('on', k * 10) : '') : Array.from({ length: n }, (_, j) => c(j < k ? 'on' : '', 10 - gap, j * 10 + gap / 2)).join('')}</svg>`;
    r.append(t.content, tile(i)); r.setAttribute('role', 'img'); r.setAttribute('aria-label', `сделано ${k} из ${n}`); return r;
  }
  const ask = k => { const b = btn('icon', () => memo(k), I('ask')); b.setAttribute('aria-label', window.HELP[k].t); return b; };
  return { ring, cheer, memo, ask, press, copy, chat, toChat, toast, resumed, $, el, I, btn, pill, tile, block, link, sheet, over, about, nd, steps, choose, busy: () => !!(cur || dlg) };
})();
