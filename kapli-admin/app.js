'use strict';
{
  const { $, el, I, btn, tile, block, sheet, ask, toast, choose } = KIT, X = window.STATE, P = window.PLANS;
  // the versions are read from the games' own files, so the tiles are never out of date
  const read = (url, re) => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(re) || [])[1] || '').catch(() => '');
  const vers = [], WAIT = { n: 0, rows: [] };
  // ---------- «Шторки»: many applications are put away by drawers, one is open; few of them stand large and need no drawers ----------
  // a tile that the role has no right to is taken out before this (hidden), so the look follows the number of what is left
  const BOX = 'kapliadmin:drawer', dws = [...document.querySelectorAll('.dw')], live = d => [...d.querySelectorAll('.dg > .app')].filter(a => !a.hidden);
  function unfold(d) { dws.forEach(x => { const on = x === d; x.classList.toggle('on', on); x.querySelector('.dh').setAttribute('aria-expanded', String(on)); }); }
  function shelves() {
    const n = dws.reduce((a, d) => a + live(d).length, 0), a = $('app'); a.classList.toggle('few', n < 7); a.classList.toggle('c2', n < 5); a.classList.toggle('c3', n > 4 && n < 7);
    dws.forEach(d => { const l = live(d), h = d.querySelector('.dh'); d.hidden = !l.length; d.querySelector('.mini').replaceChildren(...l.map(x => x.querySelector('.ic').cloneNode(true)));
      h.onclick = () => { const on = d.classList.contains('on'); unfold(on ? null : d); try { localStorage.setItem(BOX, on ? '' : d.dataset.d); } catch (e) {} }; });
    let o = null; try { o = localStorage.getItem(BOX); } catch (e) {} unfold(dws.find(d => !d.hidden && d.dataset.d === (o ?? 'job')) || null);
  }
  // the guide shows a tile inside a closed drawer: the drawer opens by itself
  window.GUIDE.unfold = e => { const d = e.closest('.dw'); if (d && !d.classList.contains('on') && !e.closest('.dh')) unfold(d); };
  // the word at the right of a drawer: what is inside waits for something
  const note = (id, t, c) => { const e = $('n-' + id); e.className = c ? 'pill ' + c : 'nt'; e.textContent = t; };
  const notes = () => {
    note('game', vers.filter(Boolean).join(' · ')); const w = WAIT.n; note('job', w ? `Ждёт тебя: ${w}` : 'Всё сделано', w ? 'warn' : 'good');
    const a = X.get(X.K.r).a, t = window.TEAM.wait(a).length, n = window.RULES.wait(a).length; note('team', t ? 'Прочитать' : 'Скоро', t ? 'warn' : ''); note('hand', n ? 'Решить: ' + n : ready() ? 'Пост готов' : '', n || ready() ? 'warn' : '');
    $('vWork').replaceChildren(WORK.now() ? KIT.pill('Идёт: ' + WORK.now(), '') : 'Лимиты, базы'); $('vDuty').replaceChildren(t ? KIT.pill('Прочитать', 'warn') : KIT.pill('Приняты', 'good')); for (const k of ['vExam', 'vJoin', 'vCrew']) $(k).textContent = 'Скоро';
  };
  const versions = () => {
    read('../kapli-3d/js/app.js', /APP_LABEL\s*=\s*'([^']+)'/).then(v => { if (v) $('vMain').textContent = 'Версия ' + v; vers[0] = v.split(' ')[0]; notes(); });
    read('../kapli-3d-test/sw.js', /CACHE\s*=\s*"kapli3dtest-v(\d+)"/).then(v => { if (v) $('vTest').textContent = 'Сборка ' + v; vers[1] = v; notes(); });
  };
  $('top').append(ask('home'));

  // ---------- «Ждёт тебя»: what waits for the owner, from every page ----------
  function today() {
    const u = X.updates(), a = X.after(), S = P.mine(), sent = S.sent || {}, q = X.unsent(), n = X.size(q), rows = [], sec = k => X.n3(k, 'раздел', 'раздела', 'разделов'), names = l => l.slice(0, 2).map(x => x.t).join(', ') + (l.length > 2 ? ` и ещё ${l.length - 2}` : '');
    // the first thing is a row, the rest are cells with a number: short enough to see the tiles without scrolling
    const add = (i, c, t, to, n, name, why) => rows.push({ i, c, t, to, n, name, why }); // why: a line over the name, when the number may be taken for the next release
    if (a && !a.done) add('flag', 'r', a.bad ? 'Проблема после выхода' : `Проверить ${a.r.ver}: ${a.ok.length} из ${a.list.length}`, 'updates.html#after', '!', 'Выход', 'Уже вышла, проверка в основной игре');
    const due = window.UPDATES.dues(); if (due && due.out) add('db', 'r', `За ПК: запустить в основной базе, осталось ${due.left.length}`, 'updates.html#sql', due.left.length, 'SQL за ПК');
    if (red) add('flag', 'r', `Не прошли проверки: ${red}`, 'updates.html#sum', red, 'Ошибки');
    if (soft) add('flag', 'r', 'Поправить записи, запуску не мешает', 'updates.html#sum', soft, 'Записи');
    if (u.pair) add('link', 'r', `Решить: «${u.pair[0].t}»`, 'updates.html#solve', '!', 'Связка');
    if (u.check.length) add('pick', 't', `Проверить в тестовой игре: ${sec(u.check.length)}`, 'updates.html#check', u.check.length, 'Проверить');
    if (u.sent.length) add('tool', 'b', `Проверить исправленное: ${names(u.sent)}`, 'updates.html#fixed', u.sent.length, 'Исправлено');
    if (u.wait.length) add('chat', 'v', `Claude исправляет: ${names(u.wait)}`, `updates.html#s-${u.wait[0].id}`, u.wait.length, 'У Claude');
    const you = P.todo(S).filter(t => t.now && t.who === 'you'); if (you.length) add('star', 'g', `${KIT.brief(you[0].q[0])}: «${you[0].x.t}»`, 'plans.html', you.length, 'Тебе');
    const nu = window.UPDATES.items.filter(x => X.fresh('u:', x)), np = X.all.filter(x => X.fresh('p:', x)), all = NEWS.count();
    // what the tiles below already show is not repeated here: the main thing and only what has no tile
    WAIT.rows = rows.filter(r => !['v', 'k'].includes(r.c)); WAIT.n = WAIT.rows.length + WORK.you();
    const [f, ...rest] = rows, more = rest.filter(r => !['Проверить', 'Тебе'].includes(r.name)), quiet = !f || f.c === 'v' || f.c === 'k';
    const act = f && el('a', 'b main s', { 'Проверить': 'Начать', 'Связка': 'Решить' }[f.name] || 'Открыть'); if (act) { act.href = f.to; act.setAttribute('aria-label', f.t); }
    first = [f ? el('div', 'todo' + (f.c === 'r' && f.n !== '!' ? ' red' : quiet ? ' quiet' : ''), f.why ? el('small', 'why', f.why) : '', el('span', 'g', el('small', '', 'Начни с этого'), el('b', '', f.t)), act) : el('div', 'todo done', el('span', 'g', el('b', '', 'Всё сделано'), el('small', '', 'Новых дел нет')), I('yes')),
      ];
    chips = more.map(r => { const o = el('a', 'chip' + (r.c === 'r' ? ' bad' : r.c === 'v' ? '' : ' warn'), r.name, r.n === '!' ? '' : el('b', '', String(r.n))); o.href = r.to; o.setAttribute('aria-label', r.t); return o; });
    if (all) { const b = btn('chip new', () => NEWS.open({}, draw), 'Новое', el('b', '', String(all))); b.id = 'news1'; b.setAttribute('aria-label', `Новое: ${all}. Показать, что и где`); chips.push(b); }
    if (n) { const b = btn('chip warn', async () => { if (await X.send()) draw(); }, 'Отправить Claude', el('b', '', String(n))); b.id = 'all'; b.setAttribute('aria-label', `Отправить Claude: ${X.what(q)}`); chips.push(b); }
    const fill = (id, l, none) => $(id).replaceChildren(...(l.length ? l : [none])), fresh = k => { const b = el('i', 'new cnt', String(k)); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Новое: ' + k); return b; };
    fill('vUpd', [u.check.length ? KIT.pill('Проверить: ' + u.check.length, 'warn') : '', nu.length ? fresh(nu.length) : ''].filter(Boolean), KIT.pill('Проверено', 'good'));
    fill('vPlans', [np.length ? fresh(np.length) : '', you.length ? KIT.pill('Тебе: ' + you.length, 'warn') : ''].filter(Boolean), 'В планах: ' + P.left());
  }

  // the automatic checks are shown here only when something is wrong
  let red = 0, soft = 0; window.CHECKS.state().then(v => { const on = ['bad', 'part', 'note'].includes(v.k); red = on ? v.bad.length : 0; soft = on ? v.soft.filter(q => q.ok === false).length : 0; if (red || soft) draw(); });

  // ---------- the next update: the drop fills with what was checked, its face tells how things are ----------
  let was = null, first = [], chips = [];
  function next() {
    const r = X.release(), u = r.u, all = r.a === r.b && !u.pair && !u.sent.length && !u.wait.length && !u.fresh.length, mood = all ? 'joy' : u.fresh.length || u.sent.length || u.wait.length ? 'worry' : r.a ? 'smile' : 'calm', G = window.GUIDE, look = G.night() && mood !== 'joy' && mood !== 'worry' ? 'sleep' : mood;
    const say = u.pair && mood !== 'worry' ? `Сначала реши: «${u.pair[0].t}». Потом проверим остальное.` : { joy: 'Всё проверено. Можно открывать итог!', worry: u.fresh.length ? 'Есть проблемы. Отправь их, и Claude займётся.' : u.sent.length ? 'Исправленное ждёт твоей проверки.' : 'Жду исправлений от Claude.', smile: `Проверено уже ${r.pct}%. Продолжим?`, calm: 'Жду первую проверку. А пока спроси, где что лежит.' }[mood];
    let drop = G.figure(look, r.pct, b => { G.hop(b); setTimeout(() => G.open({ mood, pct: r.pct, say }), 180); }); drop.setAttribute('aria-label', `Капля, открыть гид. Проверено ${r.pct}%`);
    const fig = drop, pin = G.pinned(); if (pin) { drop = el('span', 'withpin', fig, G.sticker(pin, 'pin')); }
    const gift = G.gifts(); if (gift.length) { const b = btn('chip new', () => G.open({ mood, pct: r.pct, say }, 'my'), 'Капле подарок'); b.setAttribute('aria-label', 'Капле подарок: ' + gift.join(', ')); chips.push(b); }
    // it notices what was done since the last look: a check, or a release that came out
    const old = G.store(), ver = window.UPDATES.archive[0].ver; if (old.ver && old.ver !== ver) { KIT.cheer(22); toast(`Вышла версия ${ver}. Ура!`); } else if (old.a !== undefined && r.a > old.a) setTimeout(() => G.hop(fig), 350); G.store({ a: r.a, ver });
    { const U = window.UPDATES, s = X.get('kapliadmin:updates'), rl = U.rels(s)[0], l = rl ? window.AUDITS.near(U.items.filter(x => U.has(s, x)).map(x => x.id), rl.id, s.aud) : [], n = l.length; if (n) { const a = el('a', 'chip' + (l.some(p => p.soon) ? ' warn' : ''), 'Из аудита', el('b', '', String(n))); a.href = 'updates.html#near'; a.setAttribute('aria-label', `Из аудита желательно сделать до выпуска: ${n}`); chips.push(a); } }
    { const t = stuck(); if (t) { const b = btn('chip warn', sync, t[0]); b.id = 'one1'; b.setAttribute('aria-label', 'Общие отметки: ' + t[1]); chips.push(b); } else if (awake && awake.late && Y.state().k !== 'off') chips.push(btn('chip warn', sync, 'Расписание встало')); }
    if (X.copied().due) chips.push(btn('chip warn', copies, 'Обновить копию'));
    const go = el('a', 'b main s', u.pair ? 'Решить' : all ? 'Итог' : u.check.length ? r.a ? 'Дальше' : 'Начать' : 'Открыть'); go.href = 'updates.html' + (u.pair ? '#solve' : !all && u.check.length ? '#check' : '');
    const row = (t, a, b) => el('small', '', t + ' ', el('b', '', `${a} из ${b}`));
    $('next').className = 'hero top1'; $('next').replaceChildren(el('div', 'next', drop, el('div', 'g', G.season() ? el('small', 'fest', G.season().line) : '', el('b', 'big', 'Ближайший выпуск'), row('Проверено', r.a, r.b), row('Готовит Claude', r.c, r.d)), all ? go : ''), ...first, chips.length ? el('div', 'chipbar', ...chips) : '');
    if (all && was === false) KIT.cheer(22); was = all;
  }

  // ---------- copies of the marks: one sheet, the store on this device and a file outside it ----------
  const when = at => { const w = new Date(at); return isNaN(w) ? '' : w.toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); };
  // q: a copy from the store; without it the marks as they are now
  function saveFile(q, then) {
    const d = new Date(q ? q.at : Date.now()), z = n => String(n).padStart(2, '0'), name = `kapli-admin-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.txt`, f = new File([X.pack(q)], name, { type: 'text/plain' }), can = !!(navigator.canShare && navigator.canShare({ files: [f] })), ok = () => { if (!q) X.kept(); draw(); then?.(); };
    const down = () => { const a = el('a'), u = URL.createObjectURL(f); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); ok(); toast('Файл сохранён в загрузки.'); }, share = () => navigator.share({ files: [f], title: 'Копия HUGIN ID' }).then(() => { ok(); toast('Копия отправлена.'); }, e => { if (e.name !== 'AbortError') toast('Не отправилось. Сохрани в загрузки.'); });
    choose('Копия файлом', 'Внутри твои заметки и идеи: не выкладывай файл в открытый доступ. Удобное место: «Избранное» в Telegram.', [...(can ? [['Отправить себе', 'main', share]] : []), ['Сохранить в загрузки', can ? '' : 'main', down]]);
  }
  // c: {at, tell, data}. The marks of now go to the store first, so nothing is lost by a wrong tap
  const swap = c => choose('Заменить отметки?', `Копия${when(c.at) ? ' от ' + when(c.at) : ''}: ${c.tell}. Сейчас на устройстве: ${X.copied().tell}. Нынешние отметки сначала лягут в хранилище.`, [['Заменить', 'main', () => { X.stash(0, 'Перед заменой'); const good = X.apply(c.data); history.back(); if (!good) return toast('Не получилось: браузер не дал сохранить.'); look(); toast('Отметки восстановлены.', 'Вернуть', () => { X.undo(); look(); toast('Вернул как было.'); }); }]]);
  function copies() {
    sheet('Копия отметок', s => {
      const file = el('input'), say = el('p', 'note bad', I('info'), el('span')); file.type = 'file'; file.accept = '.txt,.json,text/plain,application/json'; file.hidden = true; file.id = 'file'; say.hidden = true; say.setAttribute('role', 'alert');
      file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; let x = ''; try { x = f.size > 2e6 ? '' : await f.text(); } catch (e) {} const c = X.open(x); say.hidden = !!c; if (c) swap(c); else say.lastChild.textContent = 'Это не копия HUGIN ID или файл повреждён. Отметки не изменились.'; };
      const fill = () => {
        const c = X.copied(), l = X.vault(), out = !c.at ? KIT.pill('Файла ещё нет', 'warn') : c.due ? KIT.pill('Пора обновить', 'warn') : KIT.pill(c.same ? 'Файл свежий' : 'Файл есть', 'ok');
        const row = q => el('div', 'rw', btn('open', () => choose('Копия от ' + when(q.at), q.tell + '.', [['Восстановить', 'main', () => swap(q)], ['Отправить файлом', '', () => saveFile(q)], ['Удалить', '', () => { X.unstash(q.at); fill(); toast('Копия удалена.'); }]]), el('span', 'g', el('b', '', when(q.at)), el('small', '', q.tell)), KIT.pill(q.why || (q.own ? 'Твоя' : 'Авто'), ''), I('next')));
        s.body.replaceChildren(el('div', 'who c-v', tile('save', 1), el('div', 'g', el('b', '', 'Сейчас отмечено'), el('small', '', c.tell))), say,
          KIT.block('Хранилище на телефоне', l.length ? el('div', 'group', ...l.map(row)) : el('p', 'note', I('info'), el('span', '', 'Пока пусто. Нажми «Сохранить копию», а раз в день приложение сохранит её само.')), el('p', 'small', 'Новые сверху. Хранятся три твоих и три автоматических, самые старые уходят сами.')),
          KIT.block('Файл на случай потери телефона', el('div', 'card outer', el('div', 'row', el('span', 'g', c.at ? 'Последний ' + X.day(c.at) : 'Хранилище пропадёт вместе с данными браузера, файл останется'), out), el('div', 'tags', btn('b s', () => saveFile(null, fill), 'Сохранить файлом'), btn('b s', () => file.click(), 'Восстановить из файла')))), file);
      };
      fill(); s.foot.append(btn('b main wide', () => { try { navigator.storage?.persist?.(); } catch (e) {} const r = X.stash(1); fill(); toast(r === 'new' ? 'Копия в хранилище.' : r ? 'С прошлой копии ничего не изменилось.' : 'Браузер не дал сохранить. Сделай копию файлом.'); }, 'Сохранить копию'));
    });
  }
  const copyPill = () => { const c = X.copied(); return c.due ? KIT.pill('Обновить файл', 'warn') : c.at ? 'Файл от ' + new Date(c.at).toLocaleDateString('ru', { day: 'numeric', month: 'short' }) : KIT.pill('Нет файла', 'warn'); };
  // ---------- «Общие отметки»: one set of marks for every device (sync.js) ----------
  const Y = window.SYNC, SUPA = 'https://supabase.com/dashboard/project/kccwtpveezsrgwfnflhf', RUNS = 'https://github.com/David0011115/qr-catalog-template/actions/workflows/kapli-sql.yml';
  // what is wrong: the label, the heading, what to do, a button
  const TROUBLE = { net: ['Нет интернета', 'Нет интернета', 'Отмечай как обычно. Отметки уйдут сами, когда появится связь.'], sleep: ['База спит', 'База не отвечает', 'Отметки целы. Открой Supabase: если проект на паузе (Paused), нажми «Resume project», успеть нужно в течение года. Паузы нет: подожди, это сбой.', 'Открыть Supabase', SUPA],
    sql: ['Нужен SQL', 'В базе нет места для отметок', 'Запусти в тестовой базе файл 059. Отметки целы, после запуска они уйдут туда сами.', 'Открыть Supabase', SUPA + '/sql/new'], login: ['Нужен вход', 'Войди ещё раз', 'Отметки целы и лежат на этом устройстве. Если почта и пароль не подходят, тестовую базу могли очистить: напиши Claude.'],
    admin: ['Другой аккаунт', 'Это не аккаунт владельца', 'Выйди и войди с почтой, с которой открываешь тестовую панель.'], many: ['Подожди', 'Слишком много попыток', 'Подожди пару минут и попробуй снова.'], full: ['Нет места', 'Браузер не дал сохранить', 'Освободи место в браузере. Отметки пока только на этом устройстве.'], odd: ['Не вышло', 'База ответила непонятно', 'Отметки целы. Попробую ещё раз сам, а если повторится, напиши Claude.'] };
  const stuck = () => { const s = Y.state(); return TROUBLE[s.k] && s.k !== 'net' && (!['sleep', 'odd', 'many'].includes(s.k) || Date.now() - s.at > 36e5) ? TROUBLE[s.k] : null; };
  // ---------- «Вход»: two accounts at once, one for each base; nothing passes from one to the other ----------
  const modMain = window.UPDATES.modMain || ''; // the address of the main panel, '' while the main base has no moderation
  const NEED = ['Запустить набор SQL модерации в основной базе', 'Сделать твой игровой аккаунт там владельцем', 'Поставить панель основной игры'];
  const mainMod = () => sheet('Модерация', s => {
    s.body.append(el('div', 'who c-v', tile('shield', 1), el('div', 'g', el('b', '', 'Основная игра'), el('small', '', 'Жалобы и наказания живых игроков'))), el('p', 'note', I('info'), el('span', '', 'В основной базе ещё нет модерации, поэтому открывать пока нечего. Тестовая панель работает: плитка с меткой «ТЕСТ».')),
      block('Что осталось', el('div', 'group', ...NEED.map((t, i) => el('div', 'rw c-v', el('div', 'open', tile(['db', 'shield', 'web'][i]), el('span', 'g', el('b', '', t))))))));
    s.foot.append(KIT.link('Открыть в «Планах»', 'plans.html#p-modmain', 'main wide'));
  });
  { const m = $('modmain'); m.onclick = () => { if (modMain) location.href = modMain; else mainMod(); }; $('vModMain').replaceChildren(modMain ? 'Живые игроки' : KIT.pill('Ждёт базу', 'warn')); }
  function enter() {
    return sheet('Вход', s => {
      const y = Y.state().k, on = !['off', 'login'].includes(y), one = (c, i, t, d, p, f) => el('div', 'rw c-' + c, btn('open', f, tile(i), el('span', 'g', el('b', '', t), el('small', '', d)), p, I('next')));
      s.body.append(block('Тест', el('div', 'group', one('t', 'cloud', 'Общие отметки', 'Тестовый аккаунт', syncPill(), () => later(sync)), one('t', 'shield', 'Тестовая модерация', 'Тот же тестовый аккаунт', Y.inPanel() ? KIT.pill('Вход есть', 'good') : KIT.pill('Нужен вход', 'warn'), () => { if (Y.inPanel() || on) location.href = '../kapli-admin-test/'; else later(sync); }))),
        block('Основная', el('div', 'group', one('v', 'shield', 'Модерация живых игроков', 'Твой настоящий аккаунт из игры', modMain ? KIT.pill('Свой вход', '') : KIT.pill('Ждёт базу', 'warn'), () => { if (modMain) location.href = modMain; else later(mainMod); }))),
        el('p', 'note', I('shield'), el('span', '', 'Это два разных аккаунта, и работают они одновременно. Роли, баны и сохранения из теста в основную игру не попадают.')));
    });
  }
  const syncPill = () => { const s = Y.state(); return s.k === 'off' || s.k === 'join' ? KIT.pill('Нужен вход', 'warn') : TROUBLE[s.k] ? KIT.pill(TROUBLE[s.k][0], s.k === 'net' ? '' : 'warn') : KIT.pill('Включены', 'good'); };
  let shared = null, awake = null; const today1 = at => at ? (new Date(at).toDateString() === new Date().toDateString() ? 'Сегодня в ' + new Date(at).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }) : when(at)) : 'Ещё ни разу';
  // GitHub asks the base every day so that it does not sleep, and stops doing it when nothing changes in the project for two months
  const wake = () => window.CHECKS.load('sql').then(d => { awake = d ? { at: Date.parse(d.at), on: d.awake === true, late: Date.now() - Date.parse(d.at) > 3 * 864e5 } : null; shared?.(); if (awake && awake.late && !KIT.busy()) draw(); }).catch(() => {});
  function sync() {
    let ready = null, bad = ''; const row = (i, c, t, d, p) => el('div', 'rw c-' + c, el('div', 'open', tile(i), el('span', 'g', el('b', '', t), el('small', '', d)), p || '')), head = (c, i, t, d) => el('div', 'who c-' + c, tile(i, 1), el('div', 'g', el('b', '', t), el('small', '', d)));
    const s = sheet('Общие отметки', s => {
      const v = Y.state(), t = TROUBLE[v.k], form = v.k === 'off' || v.k === 'login' || v.k === 'admin' || v.k === 'join' && !ready; shared = () => { if (!(form && s.body.contains(document.activeElement))) s.draw(); };
      if (ready) {
        const c = X.copied(), n = ready.there; s.body.append(head('b', 'cloud', n ? 'Нашлись отметки' : 'Вход выполнен', n ? 'Здесь и на другом устройстве' : 'Общих отметок ещё нет'), KIT.block(n ? 'Что сложим' : 'Что сохраним', el('div', 'group', row(/Mobi|Android/.test(navigator.userAgent) ? 'phonedown' : 'web', 'b', 'Это устройство', c.tell), n ? row('cloud', 'v', ready.dev.map(d => d.n).join(', ') || 'Общие', 'Отметки уже в базе') : '')),
          el('p', 'note', I('info'), el('span', '', n ? 'Отметки с обоих устройств останутся. Если одно и то же записано по-разному, возьму вариант из базы, а твой останется в копии «Перед сложением».' : 'Отметки останутся и на этом устройстве. Дальше они сохраняются сами.')));
        const b = btn('b main wide', async () => { b.disabled = true; b.textContent = 'Складываю…'; const e = await Y.start(); ready = null; bad = e; s.draw(); if (!e) toast('Готово. Отметки теперь общие.'); }, n ? 'Сложить отметки' : 'Включить'); s.foot.append(b); return;
      }
      if (form) {
        const mail = el('input'), pass = el('input'), f = el('form'), go = el('button', 'b main wide', 'Войти'), l = (t, x) => el('label', 'block', el('h3', '', t), x), no = bad || (t && v.k); f.id = 'enter'; mail.type = 'email'; mail.autocomplete = 'username'; mail.required = pass.required = true; pass.type = 'password'; pass.autocomplete = 'current-password'; go.type = 'submit'; go.setAttribute('form', 'enter');
        f.append(l('Почта', mail), l('Пароль', pass)); f.onsubmit = async e => { e.preventDefault(); go.disabled = true; go.textContent = 'Вхожу…'; const r = await Y.enter(mail.value.trim(), pass.value); pass.value = ''; if (r.bad) { go.disabled = false; go.textContent = 'Войти'; say.hidden = false; say.lastChild.textContent = r.bad === 'login' ? 'Почта или пароль не подошли.' : TROUBLE[r.bad][1] + '. ' + TROUBLE[r.bad][2]; return; } bad = ''; ready = r; s.draw(); };
        const say = el('p', 'note bad', I('info'), el('span', '', no ? TROUBLE[no][1] + '. ' + TROUBLE[no][2] : '')); say.setAttribute('role', 'alert'); say.hidden = !no; s.body.append(head('b', 'cloud', 'Вход владельца', 'Тот же, что в тестовой панели модерации'), say, f, el('p', 'note', I('shield'), el('span', '', 'Отметки увидит только твой аккаунт. Пароль приложение не хранит, на этом устройстве ты останешься в аккаунте.'))); s.foot.append(go); return;
      }
      const dev = Object.entries(v.dev).sort((a, b) => (b[0] === v.id) - (a[0] === v.id) || b[1].at - a[1].at);
      s.body.append(head(t ? 'o' : 't', 'cloud', t ? t[1] : 'Всё сохранено', v.at ? 'Последний обмен: ' + today1(v.at).replace(/^С/, 'с') : 'Обмена ещё не было')); if (t) s.body.append(el('p', 'note', I('info'), el('span', '', t[2])));
      if (t && t[3]) s.body.append(KIT.link(t[3], t[4], 'main wide')); if (v.wait) s.body.append(el('div', 'group', row('clock', 'o', `${X.n3(v.wait, 'изменение ждёт', 'изменения ждут', 'изменений ждут')} отправки`, 'Уйдут сами, ничего нажимать не нужно', KIT.pill('Ждут', 'warn'))));
      if (dev.length) s.body.append(KIT.block('Твои устройства', el('div', 'group', ...dev.map(([id, d]) => row(d.n === 'Компьютер' ? 'web' : 'phonedown', d.n === 'Компьютер' ? 'b' : 'v', d.n, id === v.id ? 'Это устройство' : 'Отметки отсюда: ' + today1(d.at).replace(/^С/, 'с'), id === v.id ? KIT.pill('Сейчас', 'good') : '')))));
      if (awake) s.body.append(KIT.block('Чтобы база не уснула', el('div', 'group', row('clock', awake.on && !awake.late ? 't' : 'o', 'Ежедневный запрос к базе', today1(awake.at), awake.late ? KIT.pill('Остановился', 'warn') : awake.on ? KIT.pill('Работает', 'good') : KIT.pill('Ждёт', 'warn'))), awake.late ? el('p', 'small', 'GitHub выключает расписание, если проект два месяца не меняли. Открой и нажми «Enable workflow».') : '', awake.late ? KIT.link('Открыть GitHub', RUNS, 'wide') : ''));
      s.foot.append(btn('b wide', () => choose('Выйти на этом устройстве?', 'Отметки останутся здесь, но перестанут приходить с других устройств и уходить на них.', [['Выйти', 'main', () => { Y.leave(); s.draw(); draw(); }]]), 'Выйти на этом устройстве'));
    }, () => { shared = null; draw(); });
    return s;
  }
  addEventListener('shared', () => { shared?.(); if (!KIT.busy()) draw(); }); wake();
  // settings: what is touched once a month lives here, not on the main screen
  const pane = $('look'), later = f => { addEventListener('popstate', () => setTimeout(f, 30), { once: true }); history.back(); };
  $('cog').onclick = () => sheet('Настройки', s => { pane.hidden = false; mark(); const copy = btn('open', () => later(copies), tile('save'), el('span', 'g', el('b', '', 'Копия отметок'), el('small', '', 'Хранилище и файл')), copyPill(), I('next')); copy.id = 'marks'; const one = btn('open', () => later(sync), tile('cloud'), el('span', 'g', el('b', '', 'Общие отметки'), el('small', '', 'Для телефона и ПК')), syncPill(), I('next')); one.id = 'one'; const door = btn('open', () => later(enter), tile('shield'), el('span', 'g', el('b', '', 'Вход'), el('small', '', 'Тест и основная')), I('next')); door.id = 'door'; s.body.append(el('div', 'group', el('div', 'rw c-t', door), el('div', 'rw c-b', one), el('div', 'rw c-v', copy), el('div', 'rw c-o', btn('open', () => later(() => window.GUIDE.open({}, 'my')), tile('drop'), el('span', 'g', el('b', '', 'Капля'), el('small', '', 'Вибрация, звук, праздник, скины')), I('next')))), block('Оформление и логотип', pane)); });
  X.stash();
  // ---------- the channel and the services: only links and states, no keys here ----------
  const POST = window.UPDATES.post, CH = 'https://t.me/Kapli_3D';
  const ready = () => POST && !POST.out;
  $('tg').onclick = () => sheet('Канал', s => {
    s.body.append(el('div', 'who c-b', tile('send', 1), el('div', 'g', el('b', '', 'Капли 3D в Telegram'), el('small', '', 'Официальный канал для игроков'))));
    if (POST) { const im = POST.pic ? el('img', 'poster') : ''; if (im) im.src = POST.pic; if (im) im.alt = `Постер выпуска ${POST.ver}`; const d = el('details', 'card', el('summary', '', el('span', 'g', 'Текст поста')), el('p', 'said', POST.text)); s.body.append(block(POST.out ? 'Последний пост' : 'Готовый пост', el('div', 'card', el('div', 'row', el('b', 'g', `Выпуск ${POST.ver}`), POST.out ? KIT.pill(`Вышел ${POST.out}`, 'good') : KIT.pill('Ждёт выхода', 'warn')), im), d)); }
    if (!POST || POST.out) s.body.append(block('Следующий пост', el('p', 'note', I('clock'), el('span', '', 'Напишу вместе с новостью ближайшего выпуска и сначала покажу тебе.'))));
    s.foot.append(KIT.link('Открыть канал', CH, 'main wide'));
  });
  const SRV = [['База данных', 'db', [['Файлы SQL', 'Что делает каждый и где стоит', 'sql.html', 'in', 'doc'], ['Тестовая база', 'Здесь ты запускаешь SQL сначала', 'https://supabase.com/dashboard/project/kccwtpveezsrgwfnflhf'], ['Основная база', 'Настоящие игроки', 'https://supabase.com/dashboard/project/kprkslsptcnxajdllwje', 'bad', 'shield']]], ['Сервер игры', 'cloud', [['Cloudflare', 'Сервер режимов вдвоём', 'https://dash.cloudflare.com/?to=/:account/workers-and-pages']]], ['Код и заливки', 'doc', [['Заливки и проверки', 'Прошла ли последняя заливка', 'https://github.com/David0011115/qr-catalog-template/actions', '', 'pick'], ['Файлы проекта', 'Весь код на GitHub', 'https://github.com/David0011115/qr-catalog-template', '', 'code']]]];
  $('srv').onclick = () => sheet('Сервисы', s => { s.body.append(...SRV.map(([h, i, l]) => block(h, el('div', 'group', ...l.map(([t, d, to, c, ic]) => { const a = el('a', 'open', tile(ic || i), el('span', 'g', el('b', '', t), el('small', '', d)), c === 'bad' ? KIT.pill('Осторожно', c) : '', I('next')); a.href = to; if (c !== 'in') { a.target = '_blank'; a.rel = 'noopener'; } return el('div', 'rw c-' + (c === 'bad' ? 'r' : c ? 't' : 'b'), a); })))), el('p', 'note', I('shield'), el('span', '', 'Войти нужно на самих сайтах, пароли и ключи тут не хранятся.'))); });
  // ---------- «Задачи» and what the team will get later ----------
  WORK.rows = () => WAIT.rows.map(r => { const [t, ...d] = r.t.split(': '); return { t: r.name === 'SQL за ПК' ? r.name : t, d: r.name === 'SQL за ПК' ? 'Основная база, осталось ' + r.n : d.join(': ').replace(/^./, c => c.toUpperCase()), to: r.to, n: r.name === 'Тебе' ? 'в планах' : r.name }; }); $('work').onclick = () => WORK.open(() => KIT.chat()); WORK.load().then(() => { if (!KIT.busy()) draw(); });
  const SOON = { exam: ['Экзамен', 'study', 'Перед каждой ролью, кроме тестера', ['Вопросы по обязанностям этой роли', 'Три попытки, следующая через день', 'Сдал: дальше решают люди']], join: ['Заявки в команду', 'mail', 'Кто хочет помогать', ['Telegram обязателен, Discord по желанию', 'Нужны два согласия: старшего и твоё', 'Принял человека сам: хватит твоего']], crew: ['Состав', 'user', 'Кто в команде и на какой должности', ['Кто назначен, когда и кем', 'Кто ещё не принял обязанности', 'Снять с роли можно только с подтверждением']] };
  for (const [k, [t, i, d, l]] of Object.entries(SOON)) $(k).onclick = () => sheet(t, s => { s.body.append(el('div', 'who c-v', tile(i, 1), el('div', 'g', el('b', '', t), el('small', '', d)), KIT.pill('Скоро', '')), block('Как будет', el('ul', 'rq', ...l.map(x => el('li', '', x)))), el('p', 'note', I('clock'), el('span', '', 'Появится вместе с порталом сотрудников. Начну по твоему слову.'))); s.foot.append(KIT.link('Открыть в «Планах»', 'plans.html#p-staff', 'main wide')); });
  window.GUIDE.drawn = () => draw();
  const draw = () => { today(); next(); $('vTg').replaceChildren(ready() ? KIT.pill('Пост готов', 'warn') : POST ? 'Пост вышел' : 'Telegram'); $('vSrv').textContent = 'Базы и код'; { const n = window.RULES.wait(X.get(X.K.r).a).length; $('vRules').replaceChildren(n ? KIT.pill('Решить: ' + n, 'warn') : 'Всё решено'); } notes(); window.GUIDE.snow(); };
  const themes = document.querySelectorAll('.theme button'), mark = () => themes.forEach(b => b.setAttribute('aria-pressed', (b.dataset.t === 'calm') === document.documentElement.classList.contains('calm')));
  themes.forEach(b => b.onclick = () => { try { localStorage.setItem('kapliadmin:theme', b.dataset.t); } catch (e) {} kitTheme(); mark(); });
  if (location.hash === '#sync') { history.replaceState(null, '', location.pathname); setTimeout(sync); }
  if (location.hash === '#copy') { history.replaceState(null, '', location.pathname); setTimeout(copies); }
  // from the test game: a problem was written there, and only a tap may copy it
  if (location.hash === '#send') { history.replaceState(null, '', location.pathname); const q = X.unsent(); if (X.size(q)) setTimeout(() => choose('Отправить Claude?', `Ещё не отправлено: ${X.what(q)}. Текст скопируется, вставь его в чат.`, [['Отправить', 'main', async () => { if (await X.send()) draw(); }]])); }
  if (location.hash === '#plans') location.replace('plans.html');
  // back from a page or after a copy was restored: everything is read again
  const look = () => { kitTheme(); mark(); draw(); };
  // a phone may count the height together with its status bar: what does not fit is taken from the rows of tiles
  const fit = () => { const a = $('app'), d = document.documentElement; if (innerWidth > innerHeight || innerWidth > 599) { a.style.minHeight = ''; a.classList.remove('nocap'); a.style.removeProperty('--ic'); return; }
    for (const ic of ['', '42px', '40px', '34px', '28px']) { a.style.minHeight = ''; a.classList.toggle('nocap', !!ic && ic !== '42px'); ic ? a.style.setProperty('--ic', ic) : a.style.removeProperty('--ic'); const over = d.scrollHeight - d.clientHeight; if (over <= 0) return; a.style.minHeight = a.offsetHeight - over + 'px'; if (d.scrollHeight <= d.clientHeight) return; } };
  new ResizeObserver(fit).observe($('next')); new MutationObserver(fit).observe($('app'), { childList: true, characterData: true, subtree: true }); // a label or a reminder that came later addEventListener('resize', fit); if (window.visualViewport) visualViewport.addEventListener('resize', fit); addEventListener('load', fit);
  shelves(); draw(); versions(); addEventListener('pageshow', e => { if (e.persisted) { versions(); if (!KIT.busy()) look(); } }); addEventListener('storage', () => { if (!KIT.busy()) look(); });
}
