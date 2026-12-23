'use strict';
{
  // The list comes from updates-data.js (Claude keeps it). The owner's choice, notes and ticks stay on this device.
  // A launch is a text: it is copied here and pasted into the chat by the owner, so the page holds no keys.
  const U = window.UPDATES, KEY = 'kapliadmin:updates', $ = i => document.getElementById(i);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let S = { on: {}, my: {}, p: {}, tick: {}, view: { f: 'all', s: 'g' }, wish: '', last: null };
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object') for (const k in S) if (v[k] && typeof v[k] === typeof (S[k] ?? {})) S[k] = v[k]; } catch (e) {} };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { $('st').textContent = 'Не сохранилось на устройстве'; } };
  load();
  const G = [['Можно включать по отдельности', 'Невыбранное подождёт следующего обновления.'], ['Можно отделить, но это дольше', 'После разделения нужна отдельная проверка.'], ['Нужна основная база', 'Сначала SQL за компьютером, потом включаем.'], ['Идёт в любом случае', 'Общая основа, на ней держится остальное.'], ['Запланировано', 'Включи, и сначала это будет сделано.']];
  const ST = { plan: 'Запланировано', work: 'В работе', test: 'В тесте, идёт проверка', ready: '✓ Готово к публикации' }, PR = { 3: 'Высокая', 2: 'Обычная', 1: 'Низкая' }, SO = { ready: 0, test: 1, work: 2, plan: 3 }, QS = { no: 'не запускали', ok: 'готово', ask: 'проверь запросом' };
  const REPO = 'https://github.com/David0011115/qr-catalog-template/blob/main/', BASE = { t: 'https://supabase.com/dashboard/project/kccwtpveezsrgwfnflhf/sql/new', m: 'https://supabase.com/dashboard/project/kprkslsptcnxajdllwje/sql/new' };
  const items = U.items, by = id => items.find(x => x.id === id);
  const on = x => !!(x.lock || (S.on[x.id] ?? x.on)), prio = x => S.p[x.id] || x.p || 2, note = x => (S.my[x.id] || '').trim();
  const isOk = (x, s) => s.u ? (S.tick[x.id] ?? !!s.ok) : !!s.ok;
  const done = x => x.steps.filter(s => isOk(x, s)).length, stat = x => done(x) === x.steps.length ? 'ready' : x.st || 'plan';
  const pct = (d, n) => n ? (d === n ? 100 : Math.min(99, Math.round(d / n * 100))) : 0, ip = x => pct(done(x), x.steps.length);
  const chosen = () => items.filter(on), rest = () => items.filter(x => !on(x)), early = () => chosen().filter(x => ['plan', 'work'].includes(stat(x)));
  const total = () => { const y = chosen(), m = U.steps; return pct(y.reduce((n, x) => n + done(x), 0) + m.filter(s => s.ok).length, y.reduce((n, x) => n + x.steps.length, 0) + m.length); };
  const phone = () => chosen().filter(x => x.steps.some(s => s.u && !isOk(x, s))), seen = () => chosen().filter(x => x.steps.some(s => s.u && isOk(x, s)));
  const pairs = () => chosen().flatMap(x => (x.pair || []).filter(p => by(p.id) && !on(by(p.id))).map(p => ({ x, m: p.m })));
  const sqlOf = a => a.flatMap(x => (x.sqls || []).map(q => ({ ...q, x }))).sort((a, b) => a.n - b.n);
  const count = n => { const a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? ' раздел' : a > 1 && a < 5 && (b < 12 || b > 14) ? ' раздела' : ' разделов'); };
  const low = t => /^.[а-яё]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
  const names = a => a.map(x => x.t).join(', ');
  const FF = [['all', 'Все', () => 1], ['on', 'Выбранные', on], ['off', 'На потом', x => !on(x)], ['plan', 'Запланировано'], ['work', 'В работе'], ['test', 'В тесте'], ['ready', 'Готовые']], hit = (f, x) => f[2] ? f[2](x) : stat(x) === f[0];
  const FS = [['g', 'По группам'], ['p', 'Сначала важные'], ['up', 'Сначала готовые'], ['dn', 'Сначала неготовые'], ['s', 'По статусу']];
  let ver = { main: '', test: '' };
  const read = (url, re) => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(re) || [])[1] || '').catch(() => '');
  const versions = () => Promise.all([read('../kapli-3d/js/app.js', /APP_LABEL\s*=\s*'([^']+)'/), read('../kapli-3d-test/sw.js', /CACHE\s*=\s*"kapli3dtest-v(\d+)"/)]).then(([main, test]) => { ver = { main: main || ver.main, test: test || ver.test }; });
  versions();

  // ---------- the choice ----------
  const toggle = (x, v) => { S.on[x.id] = v; if (v) (x.need || []).forEach(n => by(n) && !on(by(n)) && toggle(by(n), true)); else items.filter(y => (y.need || []).includes(x.id) && !y.lock && on(y)).forEach(y => toggle(y, false)); };
  const cards = {};
  function card(x) {
    const w = el('div', 'it'), l = el('label'), c = el('input'); c.type = 'checkbox'; c.setAttribute('role', 'switch'); c.disabled = !!x.lock; c.dataset.id = x.id;
    c.onchange = () => { toggle(x, c.checked); save(); paint(); };
    l.append(el('b', '', x.t), c, el('p', '', x.d)); if (x.w) l.append(el('p', 'wn', x.w));
    const ln = el('p', 'ln'), st = el('span', 'stt'), bar = el('span', 'bar'), fill = el('i'); bar.append(fill); l.append(ln, st, bar);
    const d = el('details'), sm = el('summary'), box = el('div', 'in'), ul = el('ul'); box.append(ul);
    const mine = x.steps.find(s => s.u); let tick = null; if (mine) { tick = el('button', 'btn tick'); tick.type = 'button'; tick.onclick = () => { S.tick[x.id] = !isOk(x, mine); save(); paint(); }; box.append(tick); }
    const p = el('label', 'pr', 'Важность'), sel = el('select'); [3, 2, 1].forEach(k => sel.append(new Option(PR[k], k))); sel.onchange = () => { S.p[x.id] = +sel.value; save(); }; p.append(sel);
    const n = el('label', 'pr', 'Твоя заметка'), t = el('textarea'); t.rows = 2; t.maxLength = 500; t.oninput = () => { S.my[x.id] = t.value; save(); label(); }; n.append(t); box.append(p, n); d.append(sm, box); w.append(l, d);
    const label = () => { sm.textContent = `Шаги ${done(x)} из ${x.steps.length}` + (note(x) ? ', есть заметка' : ', заметка'); };
    cards[x.id] = () => {
      c.checked = on(x); w.classList.toggle('on', on(x)); st.className = 'stt ' + stat(x); st.replaceChildren(el('span', '', ST[stat(x)]), el('span', '', ip(x) + '%')); fill.style.width = ip(x) + '%';
      ln.textContent = pairs().filter(q => q.x === x).map(q => q.m).join(' '); ln.hidden = !ln.textContent; label(); sel.value = prio(x); if (document.activeElement !== t) t.value = S.my[x.id] || '';
      ul.replaceChildren(...x.steps.map(s => { const li = el('li', isOk(x, s) ? '' : 'no'); li.append(el('i', '', isOk(x, s) ? '✓' : '○'), el('span', '', s.t)); return li; })); if (tick) tick.textContent = isOk(x, mine) ? 'Снять отметку «' + mine.t + '»' : 'Отметить: ' + low(mine.t);
    };
    return w;
  }
  function build() {
    const L = $('list'), f = FF.find(f => f[0] === S.view.f) || FF[0], xs = items.filter(x => hit(f, x)), s = FS.find(s => s[0] === S.view.s) || FS[0]; L.replaceChildren(); for (const k in cards) delete cards[k];
    const cmp = { p: (a, b) => prio(b) - prio(a), up: (a, b) => ip(b) - ip(a), dn: (a, b) => ip(a) - ip(b), s: (a, b) => SO[stat(a)] - SO[stat(b)] }[s[0]];
    const sec = (h, p, a) => { if (!a.length) return; const d = el('div', 'cards'); L.append(el('h2', '', h)); if (p) L.append(el('p', '', p)); a.forEach(x => d.append(card(x))); L.append(d); };
    if (cmp) sec(s[1], '', [...xs].sort(cmp)); else G.forEach((g, k) => sec(g[0], g[1], xs.filter(x => x.g === k)));
    if (!xs.length) L.append(el('p', 'box', 'Здесь пока пусто. Выбери «Все», чтобы увидеть остальное.'));
  }
  const when = t => new Date(t).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  function paint() {
    for (const k in cards) cards[k](); const T = total(), n = chosen().length;
    $('tot').textContent = T + '%'; $('lvl').setAttribute('y', 140 - 1.34 * T); $('cnt').textContent = `Войдёт ${n} из ${items.length}`; if (location.hash !== '#draft') $('st').textContent = 'Войдёт ' + count(n);
    $('ff').replaceChildren(...FF.map(f => new Option(`${f[1]} (${items.filter(x => hit(f, x)).length})`, f[0]))); $('ff').value = S.view.f; $('fs').value = S.view.s;
    $('last').hidden = !S.last; if (S.last) $('last').textContent = `Последняя команда скопирована ${when(S.last.at)}, ${count(S.last.n)}. Как идёт работа, видно в чате.`;
    $('tx').value = chosen().filter(x => x.n).map(x => '• ' + x.n).join('\n');
  }
  $('fs').append(...FS.map(f => new Option(f[1], f[0])));
  ['ff', 'fs'].forEach(i => $(i).onchange = () => { S.view = { f: $('ff').value, s: $('fs').value }; save(); build(); paint(); });

  // ---------- SQL and archive ----------
  const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; ($('dlg').open ? $('dlg') : document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} a.remove(); return ok; } };
  const link = (t, h, c) => { const a = el('a', 'btn ' + (c || ''), t); a.href = h; a.target = '_blank'; a.rel = 'noopener'; return a; };
  function links(q, test) {
    const L = el('div', 'lk'); if (q.p) L.append(link('Файл', REPO + q.p)); if (test && q.p) L.append(link('Тестовая база', BASE.t, 'sec')); if (q.go) L.append(link('Основная база', BASE.m, 'sec'));
    if (q.c) { const b = el('button', 'btn sec', 'Скопировать проверку'); b.type = 'button'; b.onclick = async () => { b.textContent = await copy(q.c) ? 'Скопировано' : 'Не скопировалось'; setTimeout(() => { b.textContent = 'Скопировать проверку'; }, 2000); }; L.append(b); } return L;
  }
  sqlOf(items).forEach((q, i) => { const d = el('div', 'qf'); d.append(el('h3', '', `${i + 1}. ${q.f}`), el('p', '', q.x.t + (q.w === 'after' ? ', после заливки' : ', до заливки'))); if (q.d) d.append(el('p', '', q.d)); d.append(el('p', '', `Тестовая: ${QS[q.t] || QS.no}. Основная: ${q.go ? QS[q.m] || QS.no : 'пока нельзя'}.`), links(q, 1)); $('sq').append(d); });
  U.archive.forEach((r, k) => { const d = el('details', 'ar'), s = el('summary', '', r.ver), b = el('div', 'in'); d.open = !k; s.append(el('span', '', r.date)); d.append(s, b); if (r.title) b.append(el('p', '', r.title)); if (r.tag) b.append(el('p', '', 'Метка для отката: ' + r.tag)); [['Вышло', r.out], ['Отложено', r.later]].forEach(([h, a]) => { if (!a || !a.length) return; const u = el('ul'); a.forEach(t => u.append(el('li', '', t))); b.append(el('h3', '', h), u); }); $('arc').append(d); });
  $('date').textContent = U.date;

  // ---------- the launch ----------
  let id = '';
  function command() {
    const y = chosen(), n = rest(), q = sqlOf(y), w = $('wish').value.trim(), row = x => `• ${x.t} [${x.id}]: ${ip(x)}%, ${ST[stat(x)].replace('✓ ', '').toLowerCase()}` + (S.p[x.id] && S.p[x.id] !== x.p ? `, важность: ${PR[prio(x)].toLowerCase()}` : '') + (note(x) ? `\n  Заметка: ${note(x)}` : '');
    const part = (h, a) => a.length ? `\n\n${h}\n${a.join('\n')}` : '';
    return `Готовь обновление «Капли 3D». Запуск ${id}.\nСейчас в основной: ${ver.main || 'не прочиталось'}. Беру из теста: сборка ${ver.test || 'не прочиталась'}. Список от ${U.date}.\nГотовность: ${total()}%.`
      + part(`ВХОДИТ (${y.length}):`, y.map(row)) + part(`НА ПОТОМ, выключить (${n.length}):`, n.map(x => `• ${x.t} [${x.id}]` + (note(x) ? `\n  Заметка: ${note(x)}` : '')))
      + part('СНАЧАЛА ДОДЕЛАТЬ:', early().map(x => `• ${x.t}: ${x.steps.filter(s => !isOk(x, s)).map(s => low(s.t)).join('; ')}`)) + part('СВЯЗКИ, обрати внимание:', pairs().map(p => '• ' + p.m))
      + part('SQL В ОСНОВНОЙ БАЗЕ, по порядку:', q.length ? q.map((s, i) => `${i + 1}. ${s.f}, ${s.w === 'after' ? 'после' : 'до'} заливки. Тестовая: ${QS[s.t] || QS.no}, основная: ${QS[s.m] || QS.no}`) : ['не нужен'])
      + part('ПРОВЕРКА НА ТЕЛЕФОНЕ:', [`Проверено мной: ${names(seen()) || 'пока ничего'}`, `Ещё не проверено: ${names(phone()) || 'ничего'}`]) + part('ОСТАЛОСЬ ПЕРЕД ВЫХОДОМ:', U.steps.filter(s => !s.ok).map(s => '• ' + s.t)) + (w ? `\n\nПОЖЕЛАНИЕ: ${w}` : '')
      + '\n\nГотовь в отдельной ветке, проверь и покажи результат. В основную игру и базу ничего не заливай без моего «заливай».';
  }
  const lock = () => { $('go').disabled = !$('ack').hidden && !$('ok').checked; }, preview = () => { $('pre').textContent = command(); };
  async function open() {
    const d = new Date(), z = n => String(n).padStart(2, '0'); id = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`;
    const B = $('db'), y = chosen(), w = early(), q = sqlOf(y); B.replaceChildren(); $('dh').textContent = `Войдёт ${count(y.length)}, готово на ${total()}%`;
    const line = (h, t) => { if (t) B.append(el('h3', '', h), el('p', '', t)); };
    line('Ещё не готово, сначала доделать', names(w)); line('Обрати внимание', pairs().map(p => p.m).join(' '));
    [['before', 'SQL до заливки'], ['after', 'SQL после заливки']].forEach(([k, h]) => { const a = q.filter(s => s.w === k); if (!a.length) return; const o = el('ol'); a.forEach(s => { const li = el('li', '', s.f); if (s.d) li.append(el('p', '', s.d)); li.append(links(s)); o.append(li); }); B.append(el('h3', '', h), o); });
    if (!q.length) line('SQL в основной базе', 'Не нужен'); const ph = phone().length; line('Проверить на телефоне', ph ? `${ph} из ${y.length}` : ''); line('Войдёт', names(y)); line('Останется на потом', names(rest()));
    $('wish').value = S.wish; $('ok').checked = false; $('ack').hidden = !w.length; $('okt').textContent = `Понимаю: не готово ${w.length} из ${y.length}. Сначала их нужно доделать, выход будет позже.`; $('chat').hidden = true; $('chat').href = U.chat; $('go').textContent = 'Скопировать и открыть чат';
    $('dn').textContent = 'Команда скопируется, и откроется чат. Вставь её и отправь. В игру обновление попадёт только после твоего «заливай».'; lock(); preview(); $('dlg').showModal(); $('dh').focus(); $('dlg').scrollTop = 0; if (!ver.main || !ver.test) { await versions(); preview(); }
  }
  $('wish').oninput = () => { S.wish = $('wish').value; save(); preview(); }; $('ok').onchange = lock; $('dx').onclick = () => $('dlg').close();
  $('go').onclick = async () => {
    preview(); if (!await copy(command())) { $('dlg').querySelector('.more').open = true; $('dn').textContent = 'Само не скопировалось. Выдели текст в «Что уйдёт в чат», скопируй его и открой чат.'; $('chat').hidden = false; return; }
    S.last = { at: Date.now(), n: chosen().length, id }; save(); paint(); $('chat').hidden = false; $('go').textContent = 'Скопировать ещё раз';
    $('dn').textContent = 'Скопировано. В чате нажми и подержи поле ввода, выбери «Вставить» и отправь. Если чат не открылся, нажми «Открыть чат».';
    const w = window.open(U.chat, '_blank'); if (w) try { w.opener = null; } catch (e) {}
  };
  const TABS = ['now', 'draft', 'sql', 'archive'];
  const route = () => { const h = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'now'; TABS.forEach(v => { $('v-' + v).hidden = v !== h; }); document.querySelectorAll('.tabs a').forEach(a => a.hash === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('ft').hidden = h === 'sql' || h === 'archive'; $('cp').textContent = h === 'draft' ? 'Скопировать новость' : 'Итог и запуск'; $('st').textContent = h === 'draft' ? '' : 'Войдёт ' + count(chosen().length); scrollTo(0, 0); };
  document.querySelectorAll('.tabs a').forEach(a => a.onclick = e => { e.preventDefault(); history.replaceState(null, '', a.hash); route(); });
  $('cp').onclick = async () => { if (location.hash === '#draft') $('st').textContent = await copy($('tx').value) ? 'Скопировано' : 'Не скопировалось'; else open(); };
  addEventListener('hashchange', route); addEventListener('storage', e => { if (e.key === KEY) { load(); build(); paint(); } });
  build(); paint(); route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
