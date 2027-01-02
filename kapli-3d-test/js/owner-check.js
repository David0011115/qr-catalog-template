/* TEST COPY ONLY. The owner's check list over the test game: the points come from HUGIN ID and the marks go back there.
   Shown only when HUGIN ID opened the game (?hugin=1, kept until this window is closed): the installed game never shows it. Not for a release: do not carry this file and its line in index.html to kapli-3d.
   It lives in a shadow root, so the game's styles and translation do not touch it; Russian only, like the whole owner's app.
   The page has patched getItem/setItem (own prefix), so the shared marks are read and written as plain properties. */
(() => {
  if (!/\/kapli-3d-test\//.test(location.pathname)) return;
  const KEY = 'kapliadmin:updates', OFF = 'kapliadmin:ingame', POS = 'kapliadmin:ingame-at', HERE = 'kapliadmin:check', FROM = 'kapliadmin:from';
  const read = (st, k) => { try { const v = JSON.parse(st[k]); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }, write = (st, k, v) => { try { st[k] = JSON.stringify(v); return true; } catch (e) { return false; } };
  try {
    const u = new URL(location.href);
    if (u.searchParams.has('hugin')) { sessionStorage[FROM] = '1'; u.searchParams.delete('hugin'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
    if (!sessionStorage[FROM] || !localStorage['kapliadmin:here'] || localStorage[OFF] === 'off') return;
  } catch (e) { return; }

  const el = (t, c, ...x) => { const e = document.createElement(t); if (c) e.className = c; e.append(...x.filter(v => v != null && v !== '')); return e; }, btn = (c, f, ...x) => { const b = el('button', c, ...x); b.type = 'button'; b.onclick = f; return b; };
  const svg = d => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; return t.content.firstChild; }, YES = 'M5 12.5l4.5 4.5L19 7.5', LIST = 'M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8', L = 'M15 5l-7 7 7 7', R = 'M9 5l7 7-7 7', X = 'M6 6l12 12M18 6L6 18';
  const host = document.createElement('div'); host.id = 'ownerCheck'; host.setAttribute('translate', 'no'); const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
:host { all: initial; } * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; } [hidden] { display: none !important; }
.tab, .pan { font: 15px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #f4f0ff; position: fixed; z-index: 2147483000; } button, textarea, select { font: inherit; color: inherit; } button { cursor: pointer; } svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; display: block; }
.tab { width: 44px; height: 44px; padding: 0; border-radius: 50%; border: 1.5px solid #ffffff59; background: #a5523ae0; display: grid; place-items: center; touch-action: none; opacity: .82; box-shadow: 0 3px 12px #0007; } .tab i { position: absolute; top: -5px; right: -6px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: #ffd23f; color: #3a2a00; font: 700 12px/20px system-ui, sans-serif; text-align: center; }
.pan { top: 0; right: 0; bottom: 0; width: min(350px, 92vw); display: flex; flex-direction: column; background: #150f30; outline: none; border-left: 1px solid #ffffff2e; box-shadow: -8px 0 30px #0008; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) 0; animation: in .2s ease-out; } @keyframes in { from { transform: translateX(30px); opacity: 0; } }
header { display: flex; align-items: center; gap: 4px; padding: 6px 8px; border-bottom: 1px solid #ffffff24; } .pt span { min-width: 0; overflow-wrap: anywhere; } header select { flex: 1; min-width: 0; height: 44px; padding: 0 6px; border: 0; border-radius: 10px; background: transparent; font-weight: 700; text-overflow: ellipsis; pointer-events: none; } option { background: #150f30; color: #f4f0ff; }
.ico { width: 44px; height: 44px; flex: none; display: grid; place-items: center; padding: 0; border: 0; border-radius: 12px; background: none; } .ico:disabled { opacity: .3; }
.okd { padding: 8px 10px; border-radius: 10px; background: #1d5138; color: #dff7ea; } .go1 { opacity: 0; transform: translateX(24px); transition: opacity .2s .16s, transform .2s .16s; } .in { flex: 1; overflow-x: hidden; grid-template-columns: minmax(0, 1fr); overflow-y: auto; overscroll-behavior: contain; padding: 10px 12px; display: grid; grid-auto-rows: max-content; gap: 8px; align-content: start; } p { margin: 0; color: #c6bde6; font-size: 13.5px; } .was { padding: 8px 10px; border-radius: 10px; background: #5b1c30; color: #ffd9e1; overflow-wrap: anywhere; }
.pt { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 46px; padding: 7px 10px; border: 1px solid #ffffff24; border-radius: 12px; background: #ffffff0d; text-align: left; line-height: 1.28; } .pt i { width: 24px; height: 24px; flex: none; display: grid; place-items: center; border: 2px solid #ffffff66; border-radius: 7px; } .pt i svg { width: 16px; opacity: 0; } .pt[aria-checked=true] i { background: #2f8a5c; border-color: #2f8a5c; } .pt[aria-checked=true] svg { opacity: 1; } .pt[aria-checked=true] { color: #c6bde6; }
footer { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 8px 12px; border-top: 1px solid #ffffff24; } .b { min-height: 46px; padding: 6px 10px; border-radius: 12px; border: 1px solid #ffffff40; background: #ffffff14; font-weight: 650; text-decoration: none; color: inherit; display: grid; place-items: center; text-align: center; } .b.ok { background: #2a7a52; border-color: #2a7a52; } .b.go { background: #a5523a; border-color: #a5523a; } .b:disabled { opacity: .45; } .w { grid-column: 1 / -1; } .t { border: 0; background: none; min-height: 40px; color: #c6bde6; font-weight: 500; text-decoration: underline; }
textarea { width: 100%; height: 76px; padding: 9px 10px; border-radius: 12px; border: 1px solid #ffffff59; background: #0b0720; font-size: 16px; resize: none; grid-column: 1 / -1; } label { grid-column: 1 / -1; font-size: 13.5px; color: #c6bde6; } :focus-visible { outline: 2px solid #ffd23f; outline-offset: 2px; }
.pl { display: grid; gap: 8px; } .pt small { display: block; margin-top: 3px; font-size: 12.5px; line-height: 1.32; color: #b9aedd; } .todo { color: #ffd98a !important; } .end { text-align: center; padding: 18px 8px; } .end b { font-size: 18px; display: block; margin-bottom: 4px; } @media (prefers-reduced-motion: reduce) { .pan { animation: none; } } @media (orientation: portrait) and (hover: none) and (pointer: coarse) { .tab { display: none; } }
</style>`;
  // the game listens on the page: nothing typed or pressed here may steer it
  ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mousemove', 'mouseup', 'click', 'wheel'].forEach(n => host.addEventListener(n, e => { if (n === 'keydown' && e.key === 'Escape') shut(); e.stopPropagation(); }, { passive: true }));

  // ---------- the marks: the rules are at the end of kapli-admin/updates-data.js ----------
  let U = null, cur = '', pan = null, typing = false;
  const state = () => { const s = read(localStorage, KEY); for (const k of ['on', 'tick', 'bad', 'look', 'lb', 'tb']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; return s; };
  const mine = x => x.steps.find(q => q.u), has = (s, x) => U.has(s, x);
  const held = (x, s) => U.musts(x).some(p => !has(s, U.items.find(v => v.id === p.id))); // may still stay out of the update: looked at last
  // what goes into the update and was not accepted yet; a sent problem is here too: look at it again
  const list = () => { const s = state(); return U.items.filter(x => has(s, x) && x.st === 'test' && mine(x) && !U.ok(s, x)).sort((a, b) => held(a, s) - held(b, s)); };
  // asked anew at every opening: the points may have changed since the game was started
  const DATA = '../kapli-admin/updates-data.js', load = async () => {
    try { await fetch(DATA, { cache: 'no-cache' }); } catch (e) { if (U) return; }
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = DATA; s.onload = () => { s.remove(); U = window.UPDATES; U ? ok() : no(); }; s.onerror = no; document.head.append(s); });
    const s = state(); if (!stale() && U.word(s) + U.items.filter(x => U.has(s, x) && U.settle(s, x)).length) write(localStorage, KEY, s);
  };
  // the list is already about a newer build than the one that is running: a mark would be about what the owner has not seen
  const stale = () => { const m = typeof APP_LABEL === 'string' && /тест (\d+)/.exec(APP_LABEL); return !!m && +m[1] < U.build; };
  let seen = '';   // the section whose checked points are unfolded
  const say = t => { const p = tab.lastChild; p.textContent = t; p.hidden = !t; };
  const badge = () => { if (U) { const s = state(); say(list().filter(x => !s.bad[x.id]).length || ''); } };

  function draw(focus) {
    typing = false; const xs = list(), s = state(); if (!xs.some(x => x.id === cur)) cur = (xs.find(x => !s.bad[x.id]) || xs[0] || {}).id || ''; const at = xs.findIndex(x => x.id === cur), x = xs[at], head = el('header'), body = el('div', 'in'), foot = el('footer'), close = btn('ico', shut, svg(X)); close.setAttribute('aria-label', 'Закрыть'); pan.replaceChildren(head, body, foot);
    const back = el('a', 'b w', 'Вернуться в HUGIN ID'); back.href = '../kapli-admin/';
    if (!x) { head.append(el('b', 'ttl', ' '), close); head.firstChild.style.flex = 1; body.append(el('div', 'end', el('b', '', 'Всё проверено'), el('p', '', 'Открой HUGIN ID: там итог и отправка.'))); foot.append(back); badge(); close.focus(); return; }
    const sel = el('select'), go = d => { const b = btn('ico', () => { cur = xs[at + d].id; draw(); }, svg(d < 0 ? L : R)); b.disabled = !xs[at + d]; b.setAttribute('aria-label', d < 0 ? 'Предыдущий раздел' : 'Следующий раздел'); return b; };
    if (stale()) { sel.append(new Option(x.t)); sel.disabled = true; head.append(sel, close); body.append(el('div', 'end', el('b', '', `Вышла сборка ${U.build}`), el('p', '', 'Обнови игру, чтобы проверять новое. Отметки сохранятся.')), btn('b go w', async () => { try { window.kapliSave(); sessionStorage[BACK] = x.id; const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch (e) {} location.reload(); }, 'Обновить игру'), back); badge(); return; }
    xs.forEach(y => sel.append(new Option((s.bad[y.id] ? '! ' : '') + y.t, y.id))); sel.value = x.id; sel.setAttribute('aria-label', 'Раздел'); sel.onchange = () => { cur = sel.value; draw(); }; head.append(go(-1), sel, go(1), close);
    const done = U.marks(s, x), old = U.again(s, x), bad = s.bad[x.id]; if (bad) body.append(el('p', 'was', (U.fixed(s, x) ? 'Исправлено, проверь снова: ' : bad.sent ? 'Ждёт исправления: ' : 'Проблема записана: ') + bad.t));
    if (bad && !bad.sent && !U.fixed(s, x)) { const a = el('a', 'b go w', 'Отправить Claude'); a.href = '../kapli-admin/#send'; body.append(el('p', 'todo', xs.some(y => !s.bad[y.id]) ? 'Claude её ещё не видит. Отправь сейчас или проверь остальное и отправь всё вместе.' : 'Claude её ещё не видит. Больше проверять нечего, осталось отправить.'), a); }
    if (old.length) body.append(el('p', 'was', `Проверь ещё раз, изменилось: ${x.ch.at(-1).t}.`));
    if (held(x, s)) body.append(el('p', '', 'Ещё не решено, войдёт ли этот раздел. Реши это в HUGIN ID.'));
    if (x.id === 'online') body.append(leagues());
    // what is checked leaves the list: it waits under «Проверено», a tap there brings it back
    const all = U.points(x), open = all.length - done.length, fold = el('div', 'pl');
    body.append(el('p', '', open ? `Осталось ${open} из ${all.length}` : 'Все пункты проверены'));
    all.map((t, i) => [t, i]).sort((a, b) => old.includes(b[1]) - old.includes(a[1])).forEach(([t, i]) => { const b = btn('pt', () => { if (b.dataset.busy) return; const s = state(), v = U.mark(s, x, i), full = U.settle(s, x, 1); write(localStorage, KEY, s); b.setAttribute('aria-checked', v); b.dataset.busy = 1; b.classList.add('go1');
      setTimeout(() => { if (!pan || typing) return; const top = body.scrollTop; if (full) { step1(x, at); hint(`Проверено: ${x.t}`); } else { draw(); pan.querySelector('.in').scrollTop = top; } pan.focus({ preventScroll: true }); }, 380); }, el('i', '', svg(YES)), el('span', '', t, (x.how || [])[i] ? el('small', '', x.how[i]) : '')); b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', done.includes(i)); (done.includes(i) ? fold : body).append(b); });
    if (done.length) { const f = btn('b t w', () => { seen = seen === x.id ? '' : x.id; fold.hidden = seen !== x.id; f.setAttribute('aria-expanded', !fold.hidden); f.textContent = (fold.hidden ? 'Показать' : 'Скрыть') + ` проверенные: ${done.length}`; }, `${seen === x.id ? 'Скрыть' : 'Показать'} проверенные: ${done.length}`); fold.hidden = seen !== x.id; f.setAttribute('aria-expanded', !fold.hidden); body.append(f, fold); }
    const hide = btn('b t', () => { shut(); host.remove(); try { localStorage[OFF] = 'off'; } catch (e) {} }, 'Убрать кнопку из игры'); body.append(el('p', '', `Осталось разделов: ${xs.length}`), back, hide);
    const next = f => { const s = state(); f(s); write(localStorage, KEY, s); step1(x, at, xs); };
    foot.append(btn('b ok', () => next(s => U.accept(s, x, true)), 'Всё хорошо'), btn('b', () => {
      const t = el('textarea'), y = btn('b go', () => next(s => U.report(s, x, t.value.trim())), 'Записать'); typing = true; t.maxLength = 500; t.placeholder = 'Например: текст вылезает за кнопку'; t.value = bad ? bad.t : ''; y.disabled = !t.value.trim(); t.oninput = () => { y.disabled = !t.value.trim(); };
      foot.replaceChildren(el('label', '', 'Что не так?', t), btn('b', () => draw(true), 'Отмена'), y); t.focus();
    }, bad ? 'Изменить проблему' : 'Есть проблема')); badge(); if (focus) pan.focus({ preventScroll: true });
  }
  function step1(x, at, was) {   // the section is over: the next one opens
    const m = read(sessionStorage, HERE); if (Array.isArray(m.ids) && m.ids[m.i] === x.id) { m.i++; write(sessionStorage, HERE, m); }
    const xs = list().filter(y => y.id !== x.id), y = was ? was[at + 1] || xs[0] : xs[at] || xs[0]; cur = y ? y.id : ''; draw(true);
  }
  const hint = t => { const p = el('p', 'okd', t); p.setAttribute('role', 'status'); pan.querySelector('.in').prepend(p); };
  // «Закрыть лиги» right in the list: the same switch as in the test panel (14-tpanel.js); the game starts again and the list opens on the same section
  const SOON = 'kapli3d-soon', BACK = 'kapliadmin:reopen';
  function leagues() {
    let off = false, busy = false; try { off = localStorage.getItem(SOON) === '1'; busy = ['pauseBtn', 'pauseCard'].some(i => { const e = document.getElementById(i); return e && e.getClientRects().length > 0; }); } catch (e) {}
    const b = btn('b w', () => { try { if (off) localStorage.removeItem(SOON); else localStorage.setItem(SOON, '1'); sessionStorage[BACK] = 'online'; window.kapliSave(); } catch (e) {} location.reload(); }, busy ? 'Чтобы переключить лиги, выйди в меню' : off ? 'Открыть лиги снова' : 'Закрыть лиги'); b.disabled = busy; b.style.width = '100%';
    return el('div', 'pl', el('p', '', off ? 'Сейчас лиги закрыты, как в основной игре.' : 'Сейчас лиги открыты. В основной они закрыты.'), b);
  }
  async function open() {
    if (pan) return; const p = document.getElementById('pauseBtn'); if (p && !p.hidden && p.getClientRects().length) p.click(); // a round waits while the owner reads
    pan = el('section', 'pan'); pan.tabIndex = -1; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', 'Проверка'); root.append(pan); tab.hidden = true;
    try { await load(); const m = read(sessionStorage, HERE); if (!cur) cur = Array.isArray(m.ids) ? m.ids[m.i] : m.item || ''; if (pan) draw(true); } catch (e) { if (pan) pan.append(el('div', 'in', el('p', '', 'Список не загрузился. Проверь интернет.'), btn('b', shut, 'Закрыть'))); }
  }
  function shut() { if (!pan) return; pan.remove(); pan = null; typing = false; tab.hidden = false; tab.focus({ preventScroll: true }); }

  // ---------- the round button: drag it anywhere, it sticks to the nearer side ----------
  const tab = btn('tab', null, svg(LIST), el('i')); tab.setAttribute('aria-label', 'Проверка тестовой версии'); say(''); let pos = read(localStorage, POS), drag = null;
  const place = () => { const y = Math.min(.92, Math.max(.06, Number.isFinite(pos.y) ? pos.y : .07)); tab.style.top = `calc(${y * 100}% - 22px)`; tab.style.left = pos.r ? 'auto' : 'calc(env(safe-area-inset-left) + 6px)'; tab.style.right = pos.r ? 'calc(env(safe-area-inset-right) + 6px)' : 'auto'; };
  tab.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, on: false }; tab.setPointerCapture(e.pointerId); };
  tab.onpointermove = e => { if (!drag) return; if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return; drag.on = true; tab.style.right = 'auto'; tab.style.left = e.clientX - 22 + 'px'; tab.style.top = e.clientY - 22 + 'px'; };
  tab.onpointerup = e => { if (drag && drag.on) { pos = { r: e.clientX > innerWidth / 2 ? 1 : 0, y: e.clientY / innerHeight }; write(localStorage, POS, pos); place(); tab.dataset.moved = 1; setTimeout(() => delete tab.dataset.moved, 50); } drag = null; }; tab.onpointercancel = () => { drag = null; place(); };
  tab.onclick = () => { if (!tab.dataset.moved) open(); };
  place(); root.append(tab); document.documentElement.append(host); load().then(() => { badge(); const id = sessionStorage[BACK]; if (id) { delete sessionStorage[BACK]; cur = id; open(); } }, () => {});
  addEventListener('storage', e => { if (e.key === KEY) { badge(); if (pan && U && !typing) draw(); } });
})();
