'use strict';
{
  // The list comes from updates-data.js (Claude keeps it). The owner's choice, notes and ticks stay on this device.
  // A launch is a text: it is copied here and pasted into the chat by the owner, so the page holds no keys.
  const U = window.UPDATES, KEY = 'kapliadmin:updates', { $, el, I, btn, pill, tile, block, link, sheet, ask, memo } = KIT;
  let lost = false, S = { on: {}, my: {}, p: {}, tick: {}, view: { v: 'all', f: 'any', s: 'g' }, wish: '', last: null };
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object') for (const k in S) if (v[k] && typeof v[k] === typeof (S[k] ?? {})) S[k] = v[k]; } catch (e) {} };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { lost = true; } };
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
  const VV = [['all', 'Все', () => true], ['on', 'Войдёт', on], ['off', 'На потом', x => !on(x)]], FF = [['any', 'Любые'], ['test', 'В тесте'], ['work', 'В работе'], ['plan', 'План'], ['ready', 'Готовые']];
  const FS = [['g', 'По группам'], ['p', 'Сначала важные'], ['up', 'Сначала готовые'], ['dn', 'Сначала неготовые'], ['s', 'По статусу']], own = (L, k, d) => { if (!L.some(x => x[0] === S.view[k])) S.view[k] = d; };
  own(VV, 'v', 'all'); own(FF, 'f', 'any'); own(FS, 's', 'g');
  let ver = { main: '', test: '' };
  const read = (url, re) => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(re) || [])[1] || '').catch(() => '');
  const versions = () => Promise.all([read('../kapli-3d/js/app.js', /APP_LABEL\s*=\s*'([^']+)'/), read('../kapli-3d-test/sw.js', /CACHE\s*=\s*"kapli3dtest-v(\d+)"/)]).then(([main, test]) => { ver = { main: main || ver.main, test: test || ver.test }; });
  versions();

  // ---------- the choice ----------
  const toggle = (x, v) => { S.on[x.id] = v; if (v) (x.need || []).forEach(n => by(n) && !on(by(n)) && toggle(by(n), true)); else items.filter(y => (y.need || []).includes(x.id) && !y.lock && on(y)).forEach(y => toggle(y, false)); };
  const flip = x => { toggle(x, !on(x)); save(); draw(); }, press = (b, v) => { b.setAttribute('aria-pressed', v); return b; };
  const sw = (x, c, inner) => { const b = btn(c, () => { flip(x); document.querySelector(`.${c}[data-id="${x.id}"]`)?.focus({ preventScroll: true }); }, inner); b.dataset.id = x.id; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on(x)); b.setAttribute('aria-label', 'Включить в обновление: ' + x.t); b.disabled = !!x.lock; return b; };
  const mine = x => x.steps.find(s => s.u), linked = x => pairs().filter(p => p.x === x), waits = x => (x.sqls || []).some(q => q.m !== 'ok');
  // one label on a tile: what holds the section back
  const label = x => stat(x) === 'ready' ? pill('Готово', 'good') : linked(x).length ? pill('Связка', 'rep') : stat(x) === 'plan' ? pill('План') : waits(x) ? pill('SQL', 'bad') : mine(x) && !isOk(x, mine(x)) ? pill('Телефон', 'warn') : pill('В работе');
  function cell(x) {
    const r = el('span', 'ring', el('span', '', tile(x.i))); r.style.setProperty('--n', ip(x) + '%'); const o = btn('open', () => openItem(x), r, el('b', '', x.t), el('small', '', ip(x) + '%' + (note(x) ? ', заметка' : '')), label(x)); o.dataset.open = x.id;
    return el('div', `cell c-${x.c}${on(x) ? ' on' : ''}`, o, sw(x, 'ck', el('i', '', I('yes'))));
  }
  const openItem = x => sheet(x.t, s => {
    const m = mine(x), u = m && isOk(x, m), again = () => { save(); draw(); s.draw(); }, big = sw(x, 'switch'); big.onclick = () => { toggle(x, !on(x)); again(); s.body.querySelector('.switch').focus(); };
    s.body.append(el('div', 'who c-' + x.c, tile(x.i, 1), el('div', 'g', el('b', '', ip(x) + '%'), el('small', '', x.lock ? 'Идёт в любом случае' : ST[stat(x)])), big), el('p', '', x.d));
    if (x.w) s.body.append(el('p', 'note', I('info'), el('span', '', x.w))); linked(x).forEach(p => s.body.append(el('p', 'note rep', I('link'), el('span', '', p.m)))); if (x.need) s.body.append(el('p', 'note', I('link'), el('span', '', 'Включается вместе с: ' + names(x.need.map(by).filter(Boolean)))));
    const ul = el('ul', 'rows'); x.steps.forEach(q => ul.append(el('li', '', el('span', '', q.t), isOk(x, q) ? pill('✓ Да', 'good') : pill('Ещё нет', 'warn')))); s.body.append(block('Шаги', ul));
    if (x.sqls) { const l = el('ul', 'rows'); x.sqls.forEach(q => l.append(el('li', '', el('span', '', q.f), pill(q.m === 'ok' ? 'Запущен' : q.p ? 'Ждёт' : 'Нет файла', q.m === 'ok' ? 'good' : 'warn')))); s.body.append(block('SQL', l)); }
    const c = el('div', 'chips third'); [[1, 'Низкая'], [2, 'Обычная'], [3, 'Высокая']].forEach(([k, t]) => c.append(press(btn('', () => { S.p[x.id] = k; again(); s.body.querySelector('.third [aria-pressed=true]').focus(); }, t), prio(x) === k))); s.body.append(block('Важность', c));
    if (x.n) s.body.append(block('Строка в новости', el('p', 'quote c-' + x.c, x.n))); const t = el('textarea'); t.maxLength = 500; t.placeholder = 'Уйдёт в чат вместе с командой'; t.value = S.my[x.id] || ''; t.oninput = () => { S.my[x.id] = t.value; save(); }; s.body.append(el('label', 'f', 'Твоя заметка', t));
    if (m) s.foot.append(btn('b wide ' + (u ? '' : 'good'), () => { S.tick[x.id] = !u; again(); s.foot.querySelector('button').focus(); }, u ? 'Снять отметку «' + m.t + '»' : m.t));
  }, () => { draw(); document.querySelector(`[data-open="${x.id}"]`)?.focus({ preventScroll: true }); });
  function now(A) {
    const V = VV.find(v => v[0] === S.view.v), base = items.filter(V[2]), xs = base.filter(x => S.view.f === 'any' || stat(x) === S.view.f), seg = el('div', 'seg'), ch = el('div', 'chips filter'), set = (k, v, q) => () => { S.view[k] = v; save(); draw(); document.querySelector(q + ' [aria-pressed=true]').focus({ preventScroll: true }); };
    VV.forEach(([k, t, f]) => seg.append(press(btn('', set('v', k, '.seg'), t, ' ', el('b', '', items.filter(f).length)), S.view.v === k))); FF.forEach(([k, t]) => ch.append(press(btn('', set('f', k, '.filter'), t, ' ', el('span', '', base.filter(x => k === 'any' || stat(x) === k).length)), S.view.f === k))); A.append(seg, ch);
    if (S.last) A.append(el('p', 'small foot-note', `Последняя команда скопирована ${when(S.last.at)}, ${count(S.last.n)}. Как идёт работа, видно в чате.`));
    const cmp = { p: (a, b) => prio(b) - prio(a), up: (a, b) => ip(b) - ip(a), dn: (a, b) => ip(a) - ip(b), s: (a, b) => SO[stat(a)] - SO[stat(b)] }[S.view.s], sec = (h, p, a) => { if (!a.length) return; const d = el('div', 'grid'); a.forEach(x => d.append(cell(x))); A.append(el('h3', 'day', h)); if (p) A.append(el('p', 'small', p)); A.append(d); };
    if (cmp) sec(FS.find(f => f[0] === S.view.s)[1], '', [...xs].sort(cmp)); else G.forEach((g, k) => sec(g[0], g[1], xs.filter(x => x.g === k))); if (!xs.length) A.append(el('p', 'note foot-note', I('info'), el('span', '', 'Здесь пока пусто. Выбери «Все» и «Любые», чтобы увидеть остальное.')));
    A.append(el('p', 'small foot-note', lost ? 'Выбор не сохраняется: браузер запретил хранение на этом устройстве.' : `Кружок включает раздел, плитка открывает подробности. Выбор и заметки хранятся на этом устройстве. Готовность ведёт Claude, обновлено ${U.date}.`));
  }
  const when = t => new Date(t).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

  // ---------- news, SQL, archive ----------
  const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; (document.querySelector('.sheet .in') || document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} a.remove(); return ok; } };
  const draft = () => chosen().filter(x => x.n).map(x => '• ' + x.n).join('\n');
  function links(q, test) {
    const L = el('div', 'tags'); if (q.p) L.append(link('Файл', REPO + q.p, 'main')); if (test && q.p) L.append(link('Тестовая база', BASE.t)); if (q.go) L.append(link('Основная база', BASE.m));
    if (q.c) { const b = btn('b s', async () => { b.textContent = await copy(q.c) ? 'Скопировано' : 'Не скопировалось'; setTimeout(() => { b.textContent = 'Скопировать проверку'; }, 2000); }, 'Скопировать проверку'); L.append(b); } return L;
  }
  const PAGES = {
    now: ['Выбор', 'pick', now], draft: ['Новость', 'news', A => { const t = el('textarea'); t.readOnly = true; t.rows = 14; t.value = draft(); t.setAttribute('aria-label', 'Черновик новости'); A.append(el('p', 'small', 'Черновик из включённых разделов. Перед выходом Claude его допишет.'), el('div', 'foot-note', t)); }],
    sql: ['SQL', 'db', A => { A.append(btn('li', () => memo('sql'), el('span', 'tile c-t', I('book')), el('span', 'g', el('b', '', 'Как запускать SQL'), el('small', '', 'Шесть шагов, метки и чего не делать'))), el('p', 'note foot-note', I('info'), el('span', '', 'Сейчас ничего запускать не обязательно. Файл понадобится, когда включишь его раздел в обновление.'))); sqlOf(items).forEach((q, i) => A.append(el('article', 'card', el('div', 'row c-' + q.x.c, tile(q.x.i), el('div', 'g', el('b', '', `${i + 1}. ${q.f}`), el('small', '', q.x.t))), el('div', 'tags', pill(q.w === 'after' ? 'После заливки' : 'До заливки'), pill('Тестовая: ' + (QS[q.t] || QS.no), q.t === 'ok' ? 'good' : 'warn'), pill('Основная: ' + (q.go ? QS[q.m] || QS.no : 'пока нельзя'), q.m === 'ok' ? 'good' : 'warn')), q.d ? el('p', 'small', q.d) : '', links(q, 1)))); }],
    archive: ['Архив', 'box', A => { A.append(el('p', 'small', 'Что уже вышло в основной игре.')); U.archive.forEach((r, k) => { const b = el('div', '', r.title ? el('p', '', r.title) : '', r.tag ? el('p', 'small', 'Метка для отката: ' + r.tag) : ''); [['Вышло', r.out], ['Отложено', r.later]].forEach(([h, a]) => { if (!a || !a.length) return; const u = el('ul'); a.forEach(t => u.append(el('li', '', t))); b.append(el('h3', '', h), u); }); const d = el('details', 'card', el('summary', '', el('b', '', r.ver), el('small', '', r.date)), b); d.open = !k; A.append(d); }); }],
  };

  // ---------- the launch ----------
  let id = '';
  function command() {
    const y = chosen(), n = rest(), q = sqlOf(y), w = (S.wish || '').trim(), row = x => `• ${x.t} [${x.id}]: ${ip(x)}%, ${ST[stat(x)].replace('✓ ', '').toLowerCase()}` + (S.p[x.id] && S.p[x.id] !== x.p ? `, важность: ${PR[prio(x)].toLowerCase()}` : '') + (note(x) ? `\n  Заметка: ${note(x)}` : '');
    const part = (h, a) => a.length ? `\n\n${h}\n${a.join('\n')}` : '';
    return `Готовь обновление «Капли 3D». Запуск ${id}.\nСейчас в основной: ${ver.main || 'не прочиталось'}. Беру из теста: сборка ${ver.test || 'не прочиталась'}. Список от ${U.date}.\nГотовность: ${total()}%.`
      + part(`ВХОДИТ (${y.length}):`, y.map(row)) + part(`НА ПОТОМ, выключить (${n.length}):`, n.map(x => `• ${x.t} [${x.id}]` + (note(x) ? `\n  Заметка: ${note(x)}` : '')))
      + part('СНАЧАЛА ДОДЕЛАТЬ:', early().map(x => `• ${x.t}: ${x.steps.filter(s => !isOk(x, s)).map(s => low(s.t)).join('; ')}`)) + part('СВЯЗКИ, обрати внимание:', pairs().map(p => '• ' + p.m))
      + part('SQL В ОСНОВНОЙ БАЗЕ, по порядку:', q.length ? q.map((s, i) => `${i + 1}. ${s.f}, ${s.w === 'after' ? 'после' : 'до'} заливки. Тестовая: ${QS[s.t] || QS.no}, основная: ${QS[s.m] || QS.no}`) : ['не нужен'])
      + part('ПРОВЕРКА НА ТЕЛЕФОНЕ:', [`Проверено мной: ${names(seen()) || 'пока ничего'}`, `Ещё не проверено: ${names(phone()) || 'ничего'}`]) + part('ОСТАЛОСЬ ПЕРЕД ВЫХОДОМ:', U.steps.filter(s => !s.ok).map(s => '• ' + s.t)) + (w ? `\n\nПОЖЕЛАНИЕ: ${w}` : '')
      + '\n\nГотовь в отдельной ветке, проверь и покажи результат. В основную игру и базу ничего не заливай без моего «заливай».';
  }
  async function launch() {
    const d = new Date(), z = n => String(n).padStart(2, '0'); id = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; let ack = false;
    const y = chosen(), w = early(), q = sqlOf(y), ph = phone().length, pre = el('pre'), more = el('details', 'card', el('summary', '', 'Что уйдёт в чат'), el('div', '', pre)), say = el('span'), preview = () => { pre.textContent = command(); };
    const s = sheet('Итог перед запуском', s => {
      const T = el('div', 'g', el('b', '', 'Войдёт ' + count(y.length)), el('small', '', `готово на ${total()}%`)), r = el('span', 'ring', el('span', '', tile('pick'))); r.style.setProperty('--n', total() + '%'); s.body.append(el('div', 'who c-t', r, T));
      if (w.length) s.body.append(el('p', 'note rep', I('info'), el('span', '', 'Ещё не готово, сначала доделать: ' + names(w) + '.'))); pairs().forEach(p => s.body.append(el('p', 'note rep', I('link'), el('span', '', p.m))));
      [['before', 'SQL до заливки'], ['after', 'SQL после заливки']].forEach(([k, h]) => { const a = q.filter(v => v.w === k); if (a.length) s.body.append(block(h, ...a.map(v => el('div', 'card', el('b', '', `${q.indexOf(v) + 1}. ${v.f}`), v.d ? el('p', 'small', v.d) : '', links(v))))); });
      const ul = el('ul', 'rows'); if (!q.length) ul.append(el('li', '', 'SQL в основной базе', pill('Не нужен', 'good'))); ul.append(el('li', '', 'Проверено на телефоне', pill(`${y.length - ph} из ${y.length}`, ph ? 'warn' : 'good'))); s.body.append(block('Готовность к выходу', ul), block('Войдёт', el('p', '', names(y))), block('Останется на потом', el('p', '', names(rest()) || 'Ничего')));
      const t = el('textarea'); t.id = 'wish'; t.maxLength = 600; t.placeholder = 'Например: версия 2.8.0, выйти в пятницу'; t.value = S.wish; t.oninput = () => { S.wish = t.value; save(); preview(); }; s.body.append(el('label', 'f', 'Пожелание ко всему обновлению', t), more);
      const go = btn('b main wide', async () => {
        preview(); chat.hidden = false; const good = await copy(command()); s.body.scrollTop = 1e6;
        if (!good) { more.open = true; say.textContent = 'Само не скопировалось. Выдели текст в «Что уйдёт в чат», скопируй его и открой чат.'; return; }
        S.last = { at: Date.now(), n: y.length, id }; save(); go.textContent = 'Скопировать ещё раз'; say.textContent = 'Скопировано. В чате нажми и подержи поле ввода, выбери «Вставить» и отправь. Если чат не открылся, нажми «Открыть чат».'; const o = window.open(U.chat, '_blank'); if (o) try { o.opener = null; } catch (e) {}
      }, 'Скопировать и открыть чат'), chat = link('Открыть чат', U.chat, 'wide'); go.id = 'go'; chat.hidden = true; chat.classList.remove('s');
      if (w.length) { go.disabled = true; const b = btn('switch', () => { ack = !ack; b.setAttribute('aria-checked', ack); go.disabled = !ack; }); b.id = 'ack'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', false); b.setAttribute('aria-label', 'Понимаю, что готово не всё'); s.body.append(el('div', 'row card', el('span', 'g', `Понимаю: не готово ${w.length} из ${y.length}, выход будет позже`), b)); s.body.lastChild.style.display = 'flex'; }
      say.setAttribute('role', 'status'); say.textContent = 'Команда скопируется, и откроется чат. Вставь её и отправь. В игру обновление попадёт только после твоего «заливай».'; s.body.append(el('p', 'note', I('info'), say)); s.foot.append(go, chat);
    }, draw);
    preview(); if (!ver.main || !ver.test) { await versions(); if (s.body.isConnected) preview(); }
  }

  const page = () => { const h = location.hash.slice(1); return PAGES[h] ? h : 'now'; };
  function draw() {
    const p = page(), A = $('app'), back = el('a', 'icon', I('back')), T = el('div', 'top', back, el('h1', '', p === 'now' ? 'Обновления' : PAGES[p][0])), x = document.querySelector('.filter')?.scrollLeft; back.href = './'; back.setAttribute('aria-label', 'Назад');
    if (p === 'now') { const q = el('select'); FS.forEach(f => q.append(new Option(f[1], f[0]))); q.value = S.view.s; q.setAttribute('aria-label', 'Порядок'); q.onchange = () => { S.view.s = q.value; save(); draw(); }; T.append(el('span', 'icon', I('sort'), q)); }
    T.append(ask(p)); A.replaceChildren(T); PAGES[p][2](A); if (x) document.querySelector('.filter')?.scrollTo(x, 0);
    const n = sqlOf(items).filter(q => q.p && q.m !== 'ok').length; $('nav').replaceChildren(...Object.entries(PAGES).map(([k, [t, i]]) => { const a = el('a', '', I(i), el('span', '', t)); a.href = '#' + k; if (k === p) a.setAttribute('aria-current', 'page'); if (k === 'sql' && n) { const d = el('span', 'dot', n); d.setAttribute('aria-label', 'ждут запуска: ' + n); a.append(d); } a.onclick = e => { e.preventDefault(); history.replaceState(null, '', '#' + k); draw(); scrollTo(0, 0); $('nav').querySelector('[aria-current]').focus(); }; return a; }));
    const L = $('launch'); L.hidden = p !== 'now' && p !== 'draft'; L.replaceChildren(); if (p === 'now') { const g = btn('b main', launch, 'Итог и запуск'); g.id = 'sum'; L.append(el('span', '', el('b', '', count(chosen().length)), el('small', '', `готово на ${total()}%`)), g); } else if (p === 'draft') { const m = el('small', '', 'Для новостей игры'); L.append(m, btn('b main', async () => { m.textContent = await copy(draft()) ? 'Скопировано' : 'Не скопировалось'; }, 'Скопировать новость')); }
  }
  addEventListener('hashchange', draw); addEventListener('storage', e => { if (e.key === KEY && !KIT.busy()) { load(); draw(); } });
  draw();
}
