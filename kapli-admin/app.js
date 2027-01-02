'use strict';
{
  const { $, el, I, btn, tile, block, sheet, ask, toast, choose } = KIT, X = window.STATE, P = window.PLANS;
  // the versions are read from the games' own files, so the tiles are never out of date
  const read = (url, re) => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(re) || [])[1] || '').catch(() => '');
  const vers = [];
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
    note('game', vers.filter(Boolean).join(' · ')); note('job', ''); note('team', ''); note('hand', ''); // no dots for what is only new: it is all in «Что нового» of the drop
    $('vUpd').textContent = 'Выпуски'; $('vPlans').textContent = 'Дела, идеи'; $('vDuty').textContent = 'Роли, правила'; $('vRules').textContent = 'Как работаем';
    for (const k of ['vExam', 'vJoin']) $(k).textContent = 'Скоро'; $('vCrew').textContent = 'Тестировщики';
  };
  const versions = () => {
    read('../kapli-3d/js/app.js', /APP_LABEL\s*=\s*'([^']+)'/).then(v => { if (v) $('vMain').textContent = 'Версия ' + v; vers[0] = v.split(' ')[0]; notes(); });
    read('../kapli-3d-test/sw.js', /CACHE\s*=\s*"kapli3dtest-v(\d+)"/).then(v => { if (v) $('vTest').textContent = 'Сборка ' + v; vers[1] = v; notes(); });
  };
  $('top').append(ask('home')); $('seek').onclick = () => window.GUIDE.open({}, 'g', 1);

  // ---------- the first thing to do and one line for the rest; the list itself is in wait.js and opens on plans.html#me ----------
  let was = null;
  function next() {
    const r = X.release(), u = r.u, l = window.WAITS.rows(), [f, ...rest] = l, all = !!r.b && r.a === r.b && !u.pair && !u.sent.length && !u.wait.length && !u.fresh.length, mood = !l.length || all ? 'joy' : u.fresh.length || u.sent.length || u.wait.length ? 'worry' : r.a ? 'smile' : 'calm', G = window.GUIDE, look = G.night() && mood !== 'joy' && mood !== 'worry' ? 'sleep' : mood;
    const say = u.pair && mood !== 'worry' ? `Сначала реши: «${u.pair[0].t}». Потом проверим остальное.` : { joy: all ? 'Всё проверено. Можно открывать итог!' : 'Всё сделано, отдыхай!', worry: u.fresh.length ? 'Есть проблемы. Отправь их, и Claude займётся.' : u.sent.length ? 'Исправленное ждёт твоей проверки.' : 'Жду исправлений от Claude.', smile: `Ближайший выпуск проверен на ${r.pct}%. Продолжим?`, calm: 'Жду первую проверку. А пока спроси, где что лежит.' }[mood];
    const gift = G.gifts(); let drop = G.figure(look, r.pct, b => { G.hop(b); setTimeout(() => G.open({ mood, pct: r.pct, say }, gift.length ? 'my' : undefined), 180); }); drop.setAttribute('aria-label', `Капля, открыть гид. Ближайший выпуск проверен на ${r.pct}%${gift.length ? '. Есть подарок' : ''}`);
    const fig = drop, pin = G.pinned(); if (pin || gift.length) drop = el('span', 'withpin', fig, pin ? G.sticker(pin, 'pin') : '', gift.length ? NEWS.dot() : '');
    // it notices what was done since the last look: a check, or a release that came out
    const old = G.store(), ver = window.UPDATES.archive[0].ver; if (old.ver && old.ver !== ver) { KIT.cheer(22); toast(`Вышла версия ${ver}. Ура!`); } else if (old.a !== undefined && r.a > old.a) setTimeout(() => G.hop(fig), 350); G.store({ a: r.a, ver });
    let act = ''; if (f) { const t = f.k === 'send' ? 'Отправить' : 'Открыть'; act = f.f ? btn('b main wide', async () => { await f.f(); draw(); }, t) : el('a', 'b main wide', t); if (!f.f) act.href = f.to; act.id = 'first'; act.setAttribute('aria-label', `${t}: ${f.t}`); }
    const more = rest.length ? el('a', 'more1', el('b', 'g', 'Ждёт тебя ещё'), KIT.pill(String(rest.length), rest.some(q => q.c === 'r') ? 'bad' : 'warn'), I('next')) : ''; if (more) { more.href = 'plans.html#me'; more.id = 'more1'; }
    const t = stuck() || (awake && awake.late && Y.state().k !== 'off' ? ['', 'Расписание проверок встало'] : null), one = t ? btn('more1 red', sync, I('cloud'), el('b', 'g', t[1]), I('next')) : ''; if (one) { one.id = 'one1'; one.setAttribute('aria-label', 'Общие отметки: ' + t[1]); }
    $('next').className = 'hero top1' + (f && f.c === 'r' ? ' red' : ''); $('next').replaceChildren(el('div', 'next', drop, el('div', 'g', f ? el('small', '', 'Начни с этого') : '', el('b', 'big', f ? f.t : 'Всё сделано'), el('small', 'why', f ? f.d : 'Новых дел нет'), G.season() ? el('small', 'fest', G.season().line) : '')), act ? el('div', 'act1', act) : '', more, one);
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
  // «Аккаунт и отметки»: whether he is in, whether the marks are saved, the copy; one line in the settings
  const kept = () => { const s = Y.state(), c = X.copied(), t = TROUBLE[s.k]; return s.k === 'off' || s.k === 'join' ? ['o', 'Отметки только на этом устройстве', 'Войди, и они будут на телефоне и на ПК'] : t ? ['o', t[1], 'Отметки целы'] : c.due && !s.at ? ['o', 'Пора сохранить копию', c.tell] : ['t', 'Всё сохранено', 'Отметки общие для всех твоих устройств']; };
  function enter() {
    return sheet('Аккаунт и отметки', s => {
      const y = Y.state().k, on = !['off', 'login'].includes(y), one = (c, i, t, d, p, f, id) => { const r = btn('open', f, tile(i), el('span', 'g', el('b', '', t), el('small', '', d)), p, I('next')); if (id) r.id = id; return el('div', 'rw c-' + c, r); }, [c, t, d] = kept();
      s.body.append(el('div', 'who c-' + c, tile('cloud', 1), el('div', 'g', el('b', '', t), el('small', '', d))),
        block('Отметки', el('div', 'group', one('b', 'cloud', 'Общие отметки', 'Для телефона и ПК, вход владельца', syncPill(), () => later(sync), 'one'), one('v', 'save', 'Копия отметок', 'Хранилище и файл', copyPill(), () => later(copies), 'marks'))),
        block('Вход в модерацию', el('div', 'group', one('v', 'shield', 'Основная', 'Твой настоящий аккаунт из игры', modMain ? KIT.pill('Свой вход', '') : KIT.pill('Ждёт базу', 'warn'), () => { if (modMain) location.href = modMain; else later(mainMod); }), one('t', 'shield', 'Тестовая', 'Тот же аккаунт, что у общих отметок', Y.inPanel() ? KIT.pill('Вход есть', 'good') : KIT.pill('Нужен вход', 'warn'), () => { if (Y.inPanel() || on) location.href = '../kapli-admin-test/'; else later(sync); }))),
        el('p', 'note', I('shield'), el('span', '', 'Основной и тестовый аккаунты разные и работают одновременно. Роли, баны и сохранения из теста в основную игру не попадают.')));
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
  $('cog').onclick = () => sheet('Настройки', s => { pane.hidden = false; mark(); const k = kept(), c = copyPill(), row = (id, f, i, t, d, p) => { const r = btn('open', () => later(f), tile(i), el('span', 'g', el('b', '', t), el('small', '', d)), p || '', I('next')); r.id = id; return r; };
    s.body.append(el('div', 'group', el('div', 'rw c-' + k[0], row('door', enter, 'cloud', 'Аккаунт и отметки', k[1], k[0] === 'o' ? KIT.pill('Посмотри', 'warn') : typeof c === 'string' ? KIT.pill('Включены', 'good') : c)), el('div', 'rw c-o', row('mydrop', () => window.GUIDE.open({}, 'my'), 'drop', 'Капля', 'Вибрация, звук, праздник, скины')), el('div', 'rw c-g', row('news1', () => NEWS.open({}, draw), 'star', 'Что нового', 'Что Claude добавил и изменил', NEWS.count() ? KIT.pill(String(NEWS.count()), '') : ''))), block('Оформление и логотип', pane)); });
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
  // ---------- what waits for the owner and what the team will get later ----------
  window.WAITS.load(() => { if (!KIT.busy()) draw(); });
  const SOON = { exam: ['Экзамен', 'study', 'Перед каждой ролью, кроме тестировщика', ['Вопросы по обязанностям этой роли', 'Три попытки, следующая через день', 'Сдал: дальше решают люди']], join: ['Заявки в команду', 'mail', 'Кто хочет помогать', ['Telegram обязателен, Discord по желанию', 'Нужны два согласия: старшего и твоё', 'Принял человека сам: хватит твоего']] };
  for (const [k, [t, i, d, l]] of Object.entries(SOON)) $(k).onclick = () => sheet(t, s => { s.body.append(el('div', 'who c-v', tile(i, 1), el('div', 'g', el('b', '', t), el('small', '', d)), KIT.pill('Скоро', '')), block('Как будет', el('ul', 'rq', ...l.map(x => el('li', '', x)))), el('p', 'note', I('clock'), el('span', '', 'Появится вместе с порталом сотрудников. Начну по твоему слову.'))); s.foot.append(KIT.link('Открыть в «Планах»', 'plans.html#p-staff', 'main wide')); });
  // «Состав»: who is in the team; now the testers, the other roles come with the portal
  $('crew').onclick = () => sheet('Состав', s => { const row = (id, c, i, t, d, to) => { const a = el('a', 'open', tile(i), el('span', 'g', el('b', '', t), el('small', '', d)), I('next')); a.href = to; a.id = id; return el('div', 'rw c-' + c, a); };
    s.body.append(el('div', 'group', row('testers', 'v', 'user', 'Тестировщики', 'Назначить, ответы, поломки', 'testers.html'), row('peek', 'r', 'eye', 'Смотреть как тестировщик', 'Его экраны, твои права прежние', 'tester.html?look')), block('Остальные роли', el('p', 'note', I('clock'), el('span', '', 'Старший модератор, модератор и стажёр появятся здесь вместе с порталом сотрудников.')))); s.foot.append(KIT.link('Открыть в «Планах»', 'plans.html#p-staff', 'wide')); });
  window.GUIDE.drawn = () => draw();
  const draw = () => { next(); $('vTg').textContent = ready() ? 'Пост готов' : POST ? 'Пост вышел' : 'Telegram'; $('vPlat').textContent = 'Где играют'; $('vSrv').textContent = 'Базы и код'; notes(); window.GUIDE.snow(); };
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
  new ResizeObserver(fit).observe($('next')); new MutationObserver(fit).observe($('app'), { childList: true, characterData: true, subtree: true }); // a label or a reminder that came later
  addEventListener('resize', fit); if (window.visualViewport) visualViewport.addEventListener('resize', fit); addEventListener('load', fit);
  shelves(); draw(); versions(); addEventListener('pageshow', e => { if (e.persisted) { versions(); if (!KIT.busy()) look(); } }); addEventListener('storage', () => { if (!KIT.busy()) look(); });
}
