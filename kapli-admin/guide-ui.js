'use strict';
// The drop and its guide: the figure, «Найти», «Показать экран», «Что нового». Words are in guide.js.
{
  const { el, I, btn, tile, pill, block, sheet, memo } = KIT, G = window.GUIDE, SEEN = 'kapliadmin:guide', GO = 'kapliadmin:tour', calmly = matchMedia('(prefers-reduced-motion: reduce)');
  const SCR = { home: ['Главный экран', './', 'grid'], now: ['Обновления', 'updates.html#now', 'pick'], draft: ['Новость', 'updates.html#draft', 'news'], sql: ['Сервер', 'updates.html#sql', 'db'], archive: ['Архив', 'updates.html#archive', 'box'], plans: ['Планы', 'plans.html', 'news'], sqls: ['Файлы SQL', 'sql.html', 'db'] };
  const file = location.pathname.split('/').pop(), here = () => file === 'plans.html' ? 'plans' : file === 'sql.html' ? 'sqls' : file === 'updates.html' ? (SCR[location.hash.slice(1)] ? location.hash.slice(1) : 'now') : 'home';
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)) || {}; localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return {}; };
  // ---------- the figure. mood: joy, smile, calm, worry, sleep ----------
  let n = 0; const D = 'M50 5C62 27 83 44 83 66a33 33 0 01-66 0C17 44 38 27 50 5z';
  const night = () => { const h = new Date().getHours(); return h >= 23 || h < 7; };
  function face(mood, pct, sk) {
    const id = 'dropClip' + ++n, y = 99 - pct * .94, arc = x => `<path class="f arc" d="M${x - 6} 67q6-9 12 0"/>`, shut = x => `<path class="f" d="M${x - 6} 65q6 6 12 0"/>`, eye = x => mood === 'joy' ? arc(x).replace(' arc', '') : mood === 'sleep' ? shut(x) : `<g class="open-eye"><ellipse class="e" cx="${x}" cy="65" rx="4.6" ry="6.4"/><circle class="s" cx="${x + 1.6}" cy="62.6" r="1.7"/></g>${arc(x)}`;
    const t = el('template'); t.innerHTML = `<svg viewBox="0 0 100 104" aria-hidden="true"><defs><clipPath id="${id}"><path d="${D}"/></clipPath></defs><path class="bg" d="${D}"/><g clip-path="url(#${id})"><g class="lvl" style="--y:${y.toFixed(1)}px"><path class="wave" d="M-100 0q12.5-6 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0V120H-100z"/></g>${sk ? `<g class="skin"><path d="${D}" fill="${sk.c}"/>${sk.p}<ellipse cx="36" cy="44" rx="6" ry="11" fill="#fff" opacity=".28" transform="rotate(28 36 44)"/></g>` : ''}</g><path class="edge" d="${D}"/>${sk && sk.o ? `<g class="skin">${sk.o}</g>` : ''}<g class="face">${eye(38)}${eye(62)}<path class="f mouth" d="${{ joy: 'M40 76q10 12 20 0z', smile: 'M42 77q8 7 16 0', calm: 'M44 79h12', worry: 'M43 81q7-6 14 0', sleep: 'M46 79q4 4 8 0' }[mood]}"/><path class="f grin" d="M40 76q10 12 20 0z"/></g>${mood === 'sleep' ? '<text class="z" x="74" y="30">z</text><text class="z z2" x="85" y="17">z</text>' : ''}${HATS[(season() || {}).hat] || ''}</svg>`; return t.content;
  }
  // a finger that moves over it: it squints with joy for a moment. A tap is a tap
  // skin: an id, '' for the drop as it was born; without it the chosen one. In trouble it is red in any skin
  function figure(mood, pct, tap, skin = my().skin) {
    const sk = mood !== 'worry' && window.DROP.skin(skin);
    let way = 0, last = null, off = 0, beat = 0; const b = btn('drop ' + mood, () => { if (way > 40) { way = 0; return; } tap(b); }, face(mood, pct, sk)); if (sk) { b.classList.add('sk', 'sk-' + sk.id); b.style.cssText = `--sa:${sk.a};--sf:${sk.f};--sw:${sk.w || 3}`; }
    b.addEventListener('pointerdown', e => { way = 0; last = [e.clientX, e.clientY]; });
    b.addEventListener('pointermove', e => { if (!last) return; way += Math.hypot(e.clientX - last[0], e.clientY - last[1]); last = [e.clientX, e.clientY]; if (way < 40) return; if (!b.classList.contains('pet')) { b.classList.add('pet'); beat = way; buzz([22, 45, 22]); } else if (way - beat > 70) { beat = way; buzz(16); } });
    const end = e => { if (last && way > 40 && e.type === 'pointerup') buzz([14, 40, 30]); last = null; clearTimeout(off); off = setTimeout(() => b.classList.remove('pet'), 900); }; ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => b.addEventListener(k, end)); return b;
  }
  // what the owner chose for the drop. It goes into the copy of the marks (state.js, K.drop)
  const MY = 'kapliadmin:drop', my = v => v ? store(MY, { ...store(MY), ...v }) : store(MY), can = typeof navigator.vibrate === 'function', buzz = p => { if (can && my().vib !== false) try { navigator.vibrate(p); } catch (e) {} };
  // the season by the date of the phone (seasons.js); the owner may switch it off
  const season = () => my().fest === false ? null : window.SEASONS.now(), HATS = { santa: '<g class="hat" transform="translate(50 26) rotate(-9)"><path d="M-25 7Q-10-34 26-26q-8 6-5 33z" fill="#d6293e"/><path d="M-14-6Q-2-26 20-23" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="4"/><rect x="-29" y="2" width="57" height="12" rx="6" fill="#fff" stroke="#0002"/><circle class="pom" cx="28" cy="-24" r="7" fill="#fff" stroke="#0002"/></g>' };
  // light snow over the main screen: only moved by the graphics card, stands still under an opened sheet, takes no taps
  function snow() {
    const on = !!(season() || {}).snow && here() === 'home', w = document.getElementById('snow'); if (!on) { if (w) w.remove(); return; } if (w) return;
    const s = el('div', 'snow'); s.id = 'snow'; s.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 22; i++) { const f = el('i'), d = 3 + i * 7 % 4; f.style.cssText = `left:${(i * 61 + 17) % 100}%;width:${d}px;height:${d}px;opacity:${(.45 + i % 4 * .15).toFixed(2)};--dx:${(i % 2 ? 1 : -1) * (8 + i * 5 % 22)}px;animation-duration:${9 + i * 3 % 8}s;animation-delay:-${(i * 37 % 160) / 10}s`; s.append(f); } document.body.append(s);
  }
  const hop = b => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); };

  // ---------- «Показать»: the rest goes dark, one thing is lit, the drop says what it is ----------
  let stop = null;
  function tour(list) {
    list = list.map(x => [x, [...document.querySelectorAll(x.on[1])].find(e => e.getClientRects().length)]).filter(p => p[1]); if (!list.length) return KIT.toast('Сейчас этого на экране нет: появится, когда понадобится.');
    if (stop) stop(true); let k = 0; const from = document.activeElement, lit = el('div', 'lit'), say = el('div', 'tell'), w = el('div', 'tour', lit, say), under = [...document.querySelectorAll('[data-under]')]; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Показ экрана'); w.tabIndex = -1;
    const put = () => { const r = list[k][1].getBoundingClientRect(), p = 6, H = innerHeight, x = Math.max(4, r.left - p), y = Math.max(4, r.top - p), h = Math.min(r.bottom + p, H - 4) - y; lit.style.cssText = `left:${x}px;top:${y}px;width:${Math.min(r.right + p, innerWidth - 4) - x}px;height:${h}px`; const s = say.offsetHeight, below = y + h + 12; say.style.top = (below + s < H - 8 ? below : y - s - 12 > 8 ? y - s - 12 : H - s - 12) + 'px'; };
    const show = () => { const [x, e] = list[k], one = list.length === 1, end = k === list.length - 1; let q = e; while ((q = q.parentElement)) if (q.tagName === 'DETAILS' && !(e.tagName === 'SUMMARY' && e.parentElement === q)) q.open = true; e.scrollIntoView({ block: 'center', behavior: 'instant' });
      const next = btn('b main s', () => { if (end) close(); else { k++; show(); } }, end ? 'Понятно' : 'Дальше'), out = btn('x', close, '×'), f = el('span', 'drop smile mini', face('smile', 60)); say.replaceChildren(el('div', 'row', f, el('div', 'g', el('b', '', x.t), el('p', '', x.d)), one ? '' : out), el('div', 'row', one ? '' : el('small', 'g', `${k + 1} из ${list.length}`), k ? btn('b s', () => { k--; show(); }, 'Назад') : '', next)); out.setAttribute('aria-label', 'Закрыть показ'); say.setAttribute('aria-live', 'polite'); put(); next.focus({ preventScroll: true }); };
    const done = () => { removeEventListener('popstate', done); removeEventListener('resize', put); w.remove(); under.forEach(e => { e.inert = false; }); document.body.style.overflow = ''; stop = null; if (from && from.isConnected) from.focus({ preventScroll: true }); }, close = () => history.back();
    w.onclick = e => { if (e.target === w || e.target === lit) close(); }; w.onkeydown = e => { if (e.key === 'Escape') close(); }; under.forEach(e => { e.inert = true; }); document.body.append(w); document.body.style.overflow = 'hidden'; history.pushState({ tour: 1 }, ''); addEventListener('popstate', done); addEventListener('resize', put); stop = done; show();
  }
  const run = v => { const [p, id] = v.split(':'); setTimeout(() => tour(G.list.filter(x => x.on && x.on[0] === p && (!id || x.id === id))), 260); };
  // the place may be on another page: it is opened first, then shown there
  const show = (p, id) => { const v = p + (id ? ':' + id : ''); const go = () => { if (here() === p) return run(v); try { sessionStorage.setItem(GO, v); } catch (e) {} const a = SCR[p][1]; if (a.split('#')[0] === file) { location.hash = a.split('#')[1]; begin(); } else location.href = a; }; if (KIT.busy()) { addEventListener('popstate', () => setTimeout(go, 30), { once: true }); history.back(); } else go(); };
  const begin = () => { let v = null; try { v = sessionStorage.getItem(GO); sessionStorage.removeItem(GO); } catch (e) {} if (v) run(v); };

  // ---------- «Найти»: the places, then the notes behind «?» ----------
  const low = s => s.toLowerCase().replace(/ё/g, 'е'), H = Object.entries(window.HELP).flatMap(([k, h]) => [...h.steps, ...(h.more || []), ...(h.tags || []).map(t => [`Метка «${t[0]}»`, t[2]])].map(([t, d]) => ({ t, d, memo: k })));
  const match = (q, all, most = 99) => { const ws = low(q).split(/[^a-zа-я0-9]+/).filter(w => w.length > 1).map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w); if (!ws.length) return []; const score = x => { const t = low(x.t), a = low(x.t + ' ' + (x.w || '') + ' ' + x.d); return ws.every(w => a.includes(w)) ? (ws.every(w => t.includes(w)) ? 4 : ws.every(w => low(x.t + ' ' + (x.w || '')).includes(w)) ? 2 : 1) + (x.id ? 1 : 0) : 0; }; return all.map(x => [x, score(x)]).filter(p => p[1]).sort((a, b) => b[1] - a[1]).slice(0, most).map(p => p[0]); }, find = q => match(q, [...G.list, ...H], 12);
  const card = x => { const go = x.on ? btn('b s', () => show(x.on[0], x.id), 'Показать') : x.sum ? el('a', 'b s', 'Открыть') : x.memo ? btn('b s', () => { addEventListener('popstate', () => setTimeout(() => memo(x.memo), 30), { once: true }); history.back(); }, 'Памятка') : ''; if (x.sum) go.href = 'updates.html#sum'; return el('div', 'card fnd c-' + (x.c || 'b'), tile(x.i || 'ask'), el('span', 'g', el('b', '', x.t), el('small', '', x.d)), go); };
  const fresh = () => { const s = store(SEEN).hub || 0; return G.news.filter(v => v[0] > s && v[2].length); }, read = () => { if (G.news[0]) store(SEEN, { ...store(SEEN), hub: G.news[0][0] }); };
  function news() { const nu = fresh().map(v => v[0]); sheet('Что нового', s => { s.body.append(...G.news.filter(v => v[2].length).map(([v, d, l], i) => { const c = el('details', 'card past', el('summary', '', el('span', 'g', el('b', '', 'Версия ' + v), ' ', el('small', '', d)), nu.includes(v) ? el('i', 'new', 'Новое') : ''), el('ul', 'rq', ...l.map(([t, w, id]) => { const x = G.list.find(q => q.id === id); return el('li', 'row', el('span', 'g', el('b', '', t), el('small', '', w)), x && x.on ? btn('b s', () => show(x.on[0], x.id), 'Показать') : ''); }))); c.open = !i || nu.includes(v); return c; }), el('p', 'small', 'Здесь новое в самой «Капли Админ». Новости игры: «Обновления» → «Архив».')); s.foot.append(btn('b main wide', () => history.back(), 'Понятно')); read(); }, () => window.GUIDE.drawn?.()); }
  const swap = f => { addEventListener('popstate', () => setTimeout(f, 30), { once: true }); history.back(); };
  // switches: kept at once, nothing to save
  const flip = (t, d, k, then) => { const on = () => my()[k] !== false, b = btn('switch', () => { my({ [k]: !on() }); b.setAttribute('aria-checked', on()); then(on()); }); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on()); b.setAttribute('aria-label', t); return el('div', 'rw set', el('span', 'g', el('b', '', t), el('small', '', d)), b); };
  const sets = () => { const s = window.SEASONS.now(); return [can ? flip('Вибрация', 'Когда гладишь каплю', 'vib', v => v && buzz([22, 45, 22])) : el('div', 'rw set', el('span', 'g', el('b', '', 'Вибрация'), el('small', '', 'Этот браузер её не умеет. Работает на Android'))), s ? flip('Праздник: ' + s.t, `Сам закончится после ${+s.to.slice(3)} ${['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'][s.to.slice(0, 2) - 1]}`, 'fest', () => { snow(); window.GUIDE.drawn?.(); }) : '']; };
  // ---------- «Моя капля» ----------
  const DR = window.DROP, sticker = (r, c = '') => { const i = el('img'), s = el('span', 'stk ' + c, i); i.alt = ''; i.onerror = () => s.replaceChildren(el('b', '', r.ver.replace(/\.0$/, ''))); i.src = `stick/${r.ver}.webp`; return s; };
  const pinned = () => DR.stickers().find(r => r.ver === my().pin), gifts = () => { const s = my().seen || []; return [...DR.stickers().filter(r => !s.includes(r.ver)).map(r => 'стикер ' + r.ver), ...DR.SKINS.filter(k => DR.has(k) && !s.includes(k.id)).map(k => `скин «${k.t}»`)]; };
  const redraw = () => window.GUIDE.drawn?.(); let turn = 0;
  function showSticker(r, then) {
    KIT.over('Стикер ' + r.ver, s => { const on = my().pin === r.ver, a = el('a', 'b wide', 'Что вошло в выпуск'); a.href = 'updates.html#archive'; s.body.append(el('div', 'bigstk', sticker(r, 'big'), el('h3', '', r.title), el('p', 'small', 'Вышла ' + r.date))); s.foot.append(btn('b main wide', () => { my({ pin: on ? '' : r.ver }); s.leave(() => { then(); redraw(); }); }, on ? 'Убрать от капли' : 'Поставить рядом с каплей'), a); });
  }
  function mine(body, m) {
    const fill = () => {
      const top = body.scrollTop, l = DR.stickers(), t = DR.tips(), q = DR.quiet(), tip = t[turn % (t.length || 1)], c = figure(m.mood || 'smile', m.pct ?? 60, hop); c.setAttribute('aria-label', 'Капля'); const go = tip && el('a', 'b s', 'Открыть'); if (go) go.href = 'plans.html#p-' + tip.id;
      const next = DR.SKINS.find(k => k.n && !DR.has(k)), blank = (4 - l.length % 4) % 4 || 4;
      const shelf = el('div', 'card shelfs', ...[...l, ...Array(blank).fill(null)].reduce((a, r, i) => { if (i % 4 === 0) a.push([]); a[a.length - 1].push(r); return a; }, []).map(row => el('div', 'shelf', ...row.map(r => { if (!r) return el('span', 'spot', el('span', 'stk no', '?'), el('small', '', '')); const b = btn('spot', () => showSticker(r, fill), sticker(r), el('small', '', r.ver)); b.setAttribute('aria-label', `Стикер ${r.ver}${my().pin === r.ver ? ', рядом с каплей' : ''}`); if (my().pin === r.ver) b.classList.add('on'); return b; }))));
      const pick = [{ id: '', t: 'Своя' }, ...DR.SKINS].map(k => { const open = !k.id || DR.has(k), on = (my().skin || '') === k.id, f = figure('smile', 60, hop, k.id), pic = el('span', f.className); pic.style.cssText = f.style.cssText; pic.append(...f.childNodes); const b = btn('skn' + (open ? '' : ' off'), () => { if (!open) return KIT.toast(`«${k.t}» откроется ${DR.need(k)}. Сейчас ${DR.step(k)}.`); my({ skin: k.id }); fill(); redraw(); hop(body.querySelector('.talk .drop')); }, pic, el('b', '', k.t), el('small', '', open ? on ? 'Надет' : 'Открыт' : DR.step(k) + (k.d ? ' дн.' : ''))); b.setAttribute('aria-pressed', String(on)); return b; });
      body.replaceChildren(...[body.firstChild, el('div', 'talk', c, tip ? el('div', 'bub', el('small', '', 'Совет дня, с телефона'), el('b', '', tip.t), el('small', '', tip.s), el('div', 'tags', go, t.length > 1 ? btn('b s', () => { turn++; fill(); }, 'Другое') : '')) : el('p', 'bub', (season() || {}).line || m.say || 'Погладь меня!')),
        el('div', 'two4', el('div', 'card cnt', el('small', '', 'Без срочных исправлений'), el('b', 'big', DR.days(q.n)), el('small', '', DR.word(q.n)), q.best > q.n ? el('small', '', 'Рекорд: ' + DR.days(q.best)) : ''), el('div', 'card cnt', el('small', '', 'Вышло выпусков'), el('b', 'big', String(l.length)), el('small', '', next ? `Ещё ${next.n - l.length}, и откроется «${next.t}»` : 'Все скины за выпуски открыты'))),
        block('Полка стикеров', shelf), block('Скины', el('div', 'skins', ...pick)), block('Настройки', el('div', 'group', ...sets()))]); body.scrollTop = top;
    }; fill();
  }
  // the drop's own sheet: what matters now, the search, the screens
  function guide(m = {}, tab = 'g') {
    sheet('Капля', s => {
      const news0 = gifts().length, seg = el('div', 'seg', ...[['g', 'Гид'], ['my', 'Моя капля']].map(([k, t]) => { const b = btn('', () => { if (tab !== k) { tab = k; s.draw(); } }, t, k === 'my' && news0 && tab !== 'my' ? el('i', 'new', 'Новое') : ''); b.setAttribute('aria-pressed', String(tab === k)); return b; })); s.body.append(seg);
      if (tab === 'my') { mine(s.body, m); if (news0) { my({ seen: [...DR.stickers().map(r => r.ver), ...DR.SKINS.filter(DR.has).map(k => k.id)] }); redraw(); } return; }
      const nu = fresh(), q = el('input'), out = el('div', 'found'), rest = el('div', 'found'), c = figure(m.mood || 'smile', m.pct ?? 60, hop); c.setAttribute('aria-label', 'Капля'); q.type = 'search'; q.id = 'find'; q.placeholder = 'Например: канал, кандидат, жёлтая'; q.setAttribute('aria-label', 'Найти в приложении'); q.enterKeyHint = 'search'; out.setAttribute('aria-live', 'polite');
      const words = ['Канал', 'Кандидат', 'Цвета меток', 'Копия', 'SQL'].map(w => btn('', () => { q.value = w; q.oninput(); }, w));
      q.oninput = () => { const v = q.value.trim(), l = find(v); rest.hidden = !!v; out.replaceChildren(...(v ? l.length ? l.map(card) : [el('p', 'note', I('info'), el('span', '', 'Такого не нашёл. Попробуй другое слово или спроси в чате: Claude добавит ответ сюда.'))] : [])); };
      const news1 = btn('open', () => swap(news), tile('star'), el('span', 'g', el('b', '', 'Что нового'), el('small', '', `Версия ${G.news[0][0]}, ${G.news[0][1]}`)), nu.length ? el('i', 'new', 'Новое') : '', I('next'));
      rest.append(el('div', 'chips wrap', ...words), el('div', 'group', el('div', 'rw c-g', news1)), block('Показать экран', el('div', 'group', ...Object.entries(SCR).map(([k, [t, , i]]) => { const l = G.list.filter(x => x.on && x.on[0] === k).length; return el('div', 'rw c-b', btn('open', () => show(k), tile(i), el('span', 'g', el('b', '', t), el('small', '', k === here() ? 'Ты сейчас здесь' : `Подсказок: ${l}`)), I('next'))); }))));
      s.body.append(el('div', 'talk', c, el('p', 'bub', (season() || {}).line ? el('b', 'fest', season().line) : '', m.say || 'Спроси, где что лежит, или выбери экран: проведу по нему.')), q, out, rest);
    });
  }
  Object.assign(G, { gifts, pinned, sticker, match, figure, hop, my, buzz, season, snow, night, open: guide, fresh, news: G.news, showNews: news, tour: () => show(here()), start: begin });
  G.store = v => v ? store(SEEN, { ...store(SEEN), ...v }) : store(SEEN); if (calmly.matches) document.documentElement.classList.add('still');
  // midnight may pass while the app is asleep
  let day = new Date().toDateString(); document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || day === new Date().toDateString() || KIT.busy()) return; day = new Date().toDateString(); G.drawn?.(); });
  begin();
}
