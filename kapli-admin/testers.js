'use strict';
// «Тестировщики»: the owner appoints a tester, lets in a phone, reads the answers and the reports, hands a report over to Claude. The tester's side is tester.js, the server 072-testers.sql.
// The sign-in is the one of the panel of the same base. «Проба» is the test base, to try the way with a second account.
{
  const { $, el, I, btn, pill, tile, sheet, ask, toast, choose, copy, chat } = KIT, G = window.TAPI, X = window.STATE, U = window.UPDATES, T = window.TEAM, D = window.TESTER, A = $('app'), WAIT = 'kapliadmin:testers';
  // «Тренировка» (testers-learn.js): the same screens with an invented person, without any base
  // file 072 is not in the base yet: nothing to sign in to, so the training comes first. The record: «По записи» of the SQL cards
  const ran = k => { const q = [...U.items, U].flatMap(x => x.sqls || []).find(x => (x.f || '').startsWith('072')); return !q || q[k] === 'ok'; };
  let base = /[?&]proba\b/.test(location.search) ? 't' : /[?&]learn\b/.test(location.search) || !ran('m') ? 'd' : 'm', R = null, d = null, wrong = ''; const server = () => base === 'd' ? R = window.TLEARN.make(D.tasks) : G.make('own', base); let api = server();
  const given = () => base === 'd' ? R.L.give : D.given(), give = (k, on) => { if (base !== 'd') return D.give(k, on); R.L.give = R.L.give.filter(v => v !== k).concat(on ? [k] : []); return true; };
  // inside an opened screen of the training: what to press here
  const tip = s => { const q = base === 'd' && R.steps[R.at()]; if (q && q[3]) s.body.append(el('p', 'note', I('ask'), el('span', '', q[3]))); };
  const day = t => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' }), cap = t => el('h2', 'cap2', t), n3 = X.n3, cut = t => t.length > 60 ? t.slice(0, 58) + '…' : t;
  const row = (c, i, t, s, f, ...x) => el('div', 'rw c-' + c, btn('open', f, tile(i), el('span', 'g', el('b', '', t), s ? el('small', '', s) : '', ...x), I('next')));
  const ST = { new: ['Не принял обязанности', 'warn'], ok: ['Работает', 'good'], old: ['Обязанности изменились', 'warn'], frozen: ['Заморожен', 'bad'], ended: ['Не в роли', ''] }, RS = { new: ['Новая', 'bad'], work: ['Исправляет Claude', ''], fixed: ['Исправлено', 'good'], no: ['Не подтвердилось', ''] }, KS = { y: ['Работает', 'good'], n: ['Не работает', 'bad'], s: ['Не смог', 'warn'] };
  // the duties go to a tester only after the owner has approved every clause of them
  const parts = T.of('tester'), unread = () => { const a = X.get(X.K.r).a, no = new Set(parts.flatMap(p => p.l.map(c => c[0]))); return T.all().filter(x => no.has(x.no) && (T.said(a, x) || {}).k !== 'y').length; };
  const jobs = () => Object.fromEntries(given().filter(k => D.tasks[k]).map(k => [k, D.tasks[k].s.length])), need = () => Object.fromEntries(parts.map(p => [p.id, p.v]));
  const people = () => d.people.filter(p => p.state !== 'ended'), waits = p => p.devices.filter(q => q.status === 'wait'), appeals = () => d.people.filter(p => p.state === 'ended' && p.appeal && !p.reply), fresh = () => d.reports.filter(r => r.status === 'new');
  const where = r => r.ver && D.tasks[r.ver] ? `${D.tasks[r.ver].t}${D.tasks[r.ver].s[r.step] ? ': ' + D.tasks[r.ver].s[r.step][0] : ''}` : r.ver ? 'Версия ' + r.ver : '«Срочно»';

  async function load() {
    if (!api.signed()) { d = null; return draw(); } const a = api;
    try {
      let r = await a.rpc('admin_list'); if (a !== api) return; const set = {};
      // an old copy of the application must not bring older duties back
      const now = need(), have = r.need || {}; if (!unread() && JSON.stringify(Object.entries(now).sort()) !== JSON.stringify(Object.entries(have).sort()) && Object.keys(now).every(k => !(have[k] > now[k]))) set.p_need = now;
      if (Object.keys(set).length) { await a.rpc('admin_set', set); r = await a.rpc('admin_list'); }
      // what Claude has mended since (tester-data.js, fixed)
      const m = r.reports.filter(q => (D.fixed[base] || {})[q.id] && !['fixed', 'no'].includes(q.status)); for (const q of m) await a.rpc('admin_report', { p_id: q.id, p_status: 'fixed', p_reply: D.fixed[base][q.id] }); if (m.length) r = await a.rpc('admin_list');
      if (a !== api) return; d = r; wrong = ''; if (base === 'm') G.write(WAIT, { p: people().length, w: people().reduce((n, p) => n + waits(p).length, 0) + fresh().length + appeals().length, at: Date.now() });
    } catch (e) { if (a !== api) return; wrong = e.k || 'odd'; if (wrong === 'login') d = null; } if (!KIT.busy()) draw();
  }
  // one press, one request; then everything is read anew
  async function act(b, n, body, word) { if (b) b.disabled = true; try { const r = await api.rpc('admin_' + n, body); if (r === false) throw { k: 'odd' }; if (word) toast(word); await load(); return r; } catch (e) { toast(G.say(e)); if (b) b.disabled = false; return null; } }
  const close = f => { addEventListener('popstate', () => setTimeout(f), { once: true }); history.back(); };

  function appoint() {
    sheet('Назначить тестировщика', s => {
      const n = el('input'), t = el('input'), l = el('label', 'sw', t, el('span', '', 'Испытательный срок 14 дней')); n.maxLength = 30; n.autocomplete = 'off'; t.type = 'checkbox'; t.checked = true;
      if (base === 'd') n.value = 'Капитоша'; tip(s); s.body.append(el('label', 'f', 'Ник в игре', n), l, el('p', 'small', 'Человек входит аккаунтом из игры, ты подтверждаешь его телефон, потом он принимает обязанности. До этого ничего не открыто.'));
      s.foot.append(btn('b main wide', async e => { const b = e.currentTarget, v = n.value.trim(); if (!v) { toast('Напиши ник.'); n.focus(); return; } const r = await act(b, 'grant', { p_nick: v, p_trial: t.checked ? 14 : 0 }); if (r === 'ok') return close(() => { draw(); toast(`${v} теперь тестировщик. Отправь ссылку для входа.`, 'Скопировать', link); }); if (r) { toast({ nobody: 'Такого ника нет в игре.', many: 'Нашлось несколько таких ников.', already: 'Уже тестировщик.' }[r]); b.disabled = false; } }, 'Назначить'));
    }, draw);
  }
  const link = async () => { if (base === 'd') { if (R.link()) { toast('Тренировка: ссылка никуда не ушла.'); return load(); } return toast('Сначала назначь человека.'); } const t = new URL(base === 't' ? 'tester.html?proba' : 'tester.html', location.href).href; toast(await copy(t) ? 'Ссылка для тестировщика скопирована.' : t); };

  function report(id) {
    sheet('Поломка № Т' + id, s => {
      const r = d && d.reports.find(q => q.id === id); if (!r) return s.body.append(el('p', '', 'Этой записи больше нет.')); tip(s); const box = el('div', 'shots'), name = r.nick || 'Тестировщик';
      s.body.append(el('div', 'row', el('small', 'g', `${name}, ${day(r.at)}`), pill(...RS[r.status])), el('div', 'card', el('small', '', where(r)), el('b', '', r.text), r.how ? el('p', 'small', 'Как повторить: ' + r.how) : '', el('p', 'small', r.info)));
      if (r.pics) { s.body.append(box); box.append(el('small', '', 'Загружаю снимки…')); const a = api; a.rpc('admin_pics', { p_id: id }).then(l => box.replaceChildren(...l.filter(p => /^data:image\/(webp|jpeg);base64,/.test(p)).map((p, i) => { const m = el('img'), w = el('a', '', m); m.src = p; m.alt = `Снимок ${i + 1}`; w.href = p; w.download = `T${id}-${i + 1}.${p.startsWith('data:image/webp') ? 'webp' : 'jpg'}`; return w; }))).catch(e => box.replaceChildren(el('small', '', G.say(e)))); s.body.append(el('p', 'small', 'Нажми на снимок, чтобы сохранить и приложить в чат.')); }
      if (r.reply) s.body.append(el('p', 'note', I('info'), el('span', '', 'Ответ тестировщику: ' + r.reply)));
      const set = (k, w) => async e => { if (await act(e.currentTarget, 'report', { p_id: id, p_status: k }, w)) s.draw(); };
      if (['new', 'work'].includes(r.status)) s.foot.append(btn('b main wide', async e => {
        if (base === 'd') { if (await act(e.currentTarget, 'report', { p_id: id, p_status: 'work' }, 'Тренировка: в чат ничего не ушло.')) s.draw(); return; }
        const ok = await copy(`Поломка от тестировщика № Т${id}${base === 't' ? ' (проба, тестовая база)' : ''}. Основная игра.\nГде: ${where(r)}\nЧто случилось: ${r.text}\n${r.how ? `Как повторить: ${r.how}\n` : ''}Устройство: ${r.info}\n${r.pics ? `Снимков: ${r.pics}, приложу.\n` : ''}Разберись и скажи, что нашлось. Исправил: запиши номер в fixed (tester-data.js). Ничего не заливай. Сначала ответь: «Принял № Т${id}».`);
        if (!ok) return toast('Не скопировалось.'); if (r.status === 'new') { await act(null, 'report', { p_id: id, p_status: 'work' }); s.draw(); } toast('Скопировано. Вставь в чат.', 'Открыть чат', chat); }, I('send'), 'Передать Claude'), el('div', 'two', btn('b', set('fixed', 'Снимки удалены, тестировщик увидит «Исправлено».'), 'Исправлено'), btn('b', set('no', 'Тестировщик увидит «Не подтвердилось».'), 'Не поломка')));
    }, draw);
  }

  function person(id) {
    sheet('Тестировщик', s => {
      const p = d && d.people.find(q => q.id === id); if (!p) return s.body.append(el('p', '', 'Этой записи больше нет.')); s.h.textContent = p.nick || 'Тестировщик'; const li = (t, v) => el('li', '', el('span', 'small', t), el('b', '', v)); tip(s); if (base === 'd' && p.answers.length) R.L.read = true;
      s.body.append(el('div', 'row', el('small', 'g', `Назначен ${day(p.granted_at)}${p.by ? ', ' + p.by : ''}`), pill(...ST[p.state])));
      if (p.state === 'ended') {
        s.body.append(el('div', 'card', el('b', '', p.how === 'left' ? 'Ушёл сам' : 'Снят, пункт ' + p.point), el('small', '', day(p.ended_at)), p.why ? el('p', 'small', p.why) : ''));
        if (p.appeal) { const t = el('textarea'); t.maxLength = 500; t.rows = 2; s.body.append(el('div', 'card', el('b', '', 'Обжалует'), el('p', '', p.appeal), p.reply ? el('p', 'small', 'Твой ответ: ' + p.reply) : '')); if (!p.reply) { s.body.append(el('label', 'f', 'Ответ', t)); s.foot.append(btn('b main wide', async e => { const x = t.value.trim(); if (!x) { toast('Напиши ответ.'); return; } if (await act(e.currentTarget, 'act', { p_user: id, p_act: 'reply', p_text: x }, 'Ответ отправлен.')) s.draw(); }, 'Ответить')); } }
        s.body.append(el('p', 'small', 'Вернуть в роль: «Назначить» с тем же ником.')); return;
      }
      if (p.freeze_at) s.body.append(el('p', 'note' + (p.state === 'frozen' ? ' bad' : ''), I('clock'), el('span', '', p.state === 'frozen' ? `Обязанности не приняты, заморожен с ${day(p.freeze_at)}.` : `Ждём согласия до ${day(p.freeze_at)}, потом роль замёрзнет.`), btn('b s', async e => { if (await act(e.currentTarget, 'act', { p_user: id, p_act: 'more' }, 'Ещё 3 дня.')) s.draw(); }, 'Ещё 3 дня')));
      const trial = p.trial_until && Date.parse(p.trial_until) > Date.now();
      s.body.append(el('ul', 'rows', li('Обязанности', p.accepted_at ? 'приняты ' + day(p.accepted_at) : 'не приняты'), li('Отвечено шагов', String(p.answers.length)), li('Испытательный срок', trial ? 'до ' + day(p.trial_until) : p.trial_until ? 'закончился ' + day(p.trial_until) : 'выключен')), btn('b wide', async e => { if (await act(e.currentTarget, 'act', { p_user: id, p_act: 'trial', p_days: trial ? 0 : 14 }, trial ? 'Срок выключен.' : 'Срок 14 дней с сегодня.')) s.draw(); }, trial ? 'Выключить испытательный срок' : 'Включить срок, 14 дней'));
      if (p.devices.length) s.body.append(cap('Телефоны'), el('div', 'group', ...p.devices.map(q => el('div', 'rw', el('span', 'g pad', el('b', '', q.name || 'Телефон'), el('small', '', day(q.at)), q.status === 'wait' ? pill('Ждёт тебя', 'warn') : q.status === 'ok' ? pill('Открыт', 'good') : pill('Закрыт', '')), btn('b s' + (q.status === 'ok' ? '' : ' main'), async e => { if (await act(e.currentTarget, 'device', { p_id: q.id, p_ok: q.status !== 'ok' })) s.draw(); }, q.status === 'ok' ? 'Закрыть' : 'Открыть')))));
      const by = {}; for (const a of p.answers) (by[a.ver] ||= []).push(a); const V = Object.keys(by);
      if (V.length) s.body.append(cap('Ответы'), ...V.map(v => { const j = D.tasks[v], l = by[v].sort((a, b) => a.step - b.step), bad = l.filter(a => a.k === 'n').length, x = el('details', 'card', el('summary', '', el('b', 'g', j ? j.t : 'Версия ' + v), pill(bad ? `Не работает: ${bad}` : `${l.length}${j ? ' из ' + j.s.length : ''}`, bad ? 'bad' : j && l.length < j.s.length ? '' : 'good')), ...l.map(a => el('div', 'row', el('span', 'g', el('b', '', j && j.s[a.step] ? j.s[a.step][0] : 'Шаг ' + (a.step + 1)), a.text ? el('small', '', a.text) : ''), pill(...KS[a.k])))); return x; }));
      const off = btn('link no', () => remove(p, s), 'Снять с роли…'); s.body.append(off);
    }, draw);
  }
  // removal: away from the other buttons, with a clause and a reason, and one more question
  function remove(p, s) {
    KIT.over('Снять с роли', o => {
      const q = KIT.field('Пункт правил', 'Выбери пункт', parts.map(x => [x.t, x.l.map(c => [String(c[0]), c[1], String(c[0])])])), t = el('textarea'); t.maxLength = 500; t.rows = 3;
      o.body.append(el('div', 'card', el('b', 'big', p.nick || ''), el('p', 'small', 'Закроются проверки, «Срочно» и его телефоны. Ответы останутся у тебя 90 дней. Купленное и заработанное в игре не тронем.')), el('label', 'f', 'Пункт правил', q), el('label', 'f', 'Причина, её увидит человек', t));
      o.foot.append(btn('b no wide', async e => { const b = e.currentTarget, w = t.value.trim(); if (!q.value || !w) { toast('Выбери пункт и напиши причину.'); return; } if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = `Точно снять ${p.nick}?`; return; } if (await act(b, 'act', { p_user: p.id, p_act: 'off', p_text: w, p_point: q.value }, 'Роль снята.')) o.leave(() => s.draw()); }, 'Снять с роли'));
    });
  }

  // the tasks: the steps are written by Claude (tester-data.js), the owner gives and takes back
  function gives() {
    sheet('Дать задания', s => {
      tip(s); s.body.append(el('p', 'small', 'Тестировщик увидит только то, что дано. Нажми на название, чтобы прочитать шаги.'), el('div', 'group', ...U.archive.filter(r => D.tasks[r.ver]).map(r => { const j = D.tasks[r.ver], on = given().includes(r.ver);
        return el('div', 'rw c-' + j.c, btn('open', () => KIT.over(j.t, o => o.body.append(...j.s.map((q, i) => el('div', 'card', el('small', '', 'Шаг ' + (i + 1)), el('b', '', q[0]), el('p', 'small', `${q[1]}. ${q[2]}.`))))), tile(j.i), el('span', 'g', el('b', '', j.t), el('small', '', `${r.ver}, ${n3(j.s.length, 'шаг', 'шага', 'шагов')}`))), KIT.press(btn('b s' + (on ? ' main' : ''), () => { if (give(r.ver, !on)) s.draw(); else toast('Браузер не дал сохранить.'); }, on ? 'Дано' : 'Дать'), String(on))); })));
      s.foot.append(btn('b main wide', async e => { const J = jobs(); if (base === 'd' && !Object.keys(J).length) return toast('Сначала нажми «Дать» у любого задания.'); if (await act(e.currentTarget, 'set', { p_jobs: J }, Object.keys(J).length ? 'Тестировщики видят новый список.' : 'Все задания убраны.')) close(draw); }, I('send'), 'Отправить'));
    }, draw);
  }
  // the training: one step at a time, the next opens by itself
  function learn() {
    const n = R.steps.length, i = R.at(), q = R.steps[i], line = el('div', 'bars', ...R.steps.map((_, k) => el('i', k < i ? 'y' : k === i ? 'at' : ''))), again = () => { api = server(); d = null; draw(); load(); }; line.setAttribute('role', 'img'); line.setAttribute('aria-label', `пройдено ${i} из ${n}`);
    if (!q) { if (!R.over) { R.over = 1; KIT.cheer(); } return el('section', 'card learn', line, el('b', 'big', 'Готово, ты всё умеешь'), el('p', 'small', 'С настоящим человеком порядок тот же. Сначала попробуй «Пробу» со вторым аккаунтом: для неё нужен файл 072 в тестовой базе.'), btn('b wide', again, 'Пройти ещё раз')); }
    const c = el('section', 'card learn', el('small', '', `Шаг ${i + 1} из ${n}. Всё здесь выдуманное`), line, el('div', 'row', tile(q[0]), el('div', 'g', el('b', 'big', q[1]), el('p', 'small', q[2])))); c.setAttribute('aria-live', 'polite'); return c;
  }

  function draw() {
    const b = el('a', 'icon', I('back')); b.href = './'; b.setAttribute('aria-label', 'Назад'); A.replaceChildren(el('div', 'top', b, el('h1', 'g', 'Тестировщики'), ask('testers')));
    const seg = el('div', 'seg', ...[['m', 'Основная'], ['t', 'Проба'], ['d', 'Тренировка']].map(([k, t]) => KIT.press(btn('', () => { if (base === k) return; base = k; api = server(); d = null; wrong = ''; history.replaceState(history.state, '', k === 't' ? '?proba' : k === 'd' ? '?learn' : location.pathname); draw(); load(); }, t), String(base === k)))); A.append(seg);
    if (base === 't') A.append(el('p', 'note', I('info'), el('span', '', 'Тестовая база: здесь пробуем весь путь со вторым аккаунтом.')));
    if (base === 'd') A.append(learn());
    if (base !== 'd' && !ran(base)) return A.append(el('div', 'card', el('b', '', 'Заработает после файла 072'), el('p', 'small', base === 'm' ? 'В основную базу он пойдёт после пробы и новой политики. Пока можно пройти «Тренировку».' : 'Запусти его в тестовой базе за компьютером, он первый в «SQL за ПК».')), btn('b main wide tail1', () => seg.lastChild.click(), 'Открыть «Тренировку»'));
    if (!api.signed()) return A.append(el('div', 'card', el('b', '', 'Вход владельца'), G.form(api, `Аккаунт ${base === 't' ? 'тестовой панели' : 'панели модерации'}. Вход общий с ней.`, () => { draw(); load(); })));
    if (!d) { A.append(el('div', 'card', el('b', '', wrong ? 'Не получилось открыть' : 'Открываю…'), wrong ? el('p', 'small', G.say({ k: wrong })) : ''), wrong ? btn('b wide', () => { wrong = ''; draw(); load(); }, 'Ещё раз') : ''); if (wrong === 'admin_only' || wrong === 'login') A.append(btn('link', () => { api.leave(); draw(); }, 'Войти другим аккаунтом')); return; }
    if (wrong) A.append(el('p', 'note bad', I('info'), el('span', '', G.say({ k: wrong }) + ' Показано прежнее.')));
    const u = unread(), w = [], J = jobs(), other = Object.keys(J).sort().join() !== [...d.jobs].sort().join();
    for (const p of people()) for (const q of waits(p)) w.push(row('b', 'shield', `Новый телефон: ${p.nick}`, q.name, () => person(p.id), pill('Подтверди', 'warn')));
    for (const r of fresh()) w.push(row('r', 'flag', cut(r.text), `${r.nick || 'Тестировщик'}, ${where(r)}`, () => report(r.id), pill('Новая поломка', 'bad')));
    for (const p of appeals()) w.push(row('v', 'chat', `${p.nick} обжалует снятие`, cut(p.appeal), () => person(p.id), pill('Ответь', 'warn')));
    if (u) w.push(row('v', 'book', 'Обязанности тестировщика', `Без твоего согласия тестировщик не сможет их принять. Осталось ${n3(u, 'пункт', 'пункта', 'пунктов')}`, () => { location.href = 'team.html'; }, pill('Прочитай', 'warn')));
    if (other) w.push(el('div', 'rw c-o', el('span', 'g pad', el('b', '', 'Задания изменились'), el('small', '', Object.keys(J).length ? `Дать: ${Object.keys(J).join(', ')}` : 'Забрать все задания')), btn('b s main', e => act(e.currentTarget, 'set', { p_jobs: J }, 'Тестировщики видят новый список.'), 'Отправить')));
    if (w.length) A.append(cap('Ждёт тебя'), el('div', 'group', ...w));
    const P = people(); A.append(cap('В роли'), P.length ? el('div', 'group', ...P.map(p => row('v', 'user', p.nick || 'Тестировщик', `Отвечено ${n3(p.answers.length, 'шаг', 'шага', 'шагов')}`, () => person(p.id), pill(...ST[p.state])))) : el('div', 'card', el('b', '', 'Пока никого'), el('small', '', 'Назначь по нику из игры.')));
    A.append(el('div', 'two', btn('b main', appoint, I('plus'), 'Назначить'), btn('b', link, I('send'), 'Ссылка')));
    const R = d.reports.filter(r => r.status !== 'new'), E = d.people.filter(p => p.state === 'ended' && !appeals().includes(p)); if (R.length || E.length) A.append(cap('Раньше'), el('div', 'group', ...R.slice(0, 5).map(r => row('r', 'flag', cut(r.text), `№ Т${r.id}, ${r.nick || ''}`, () => report(r.id), pill(...RS[r.status]))), ...E.map(p => row('v', 'user', p.nick || 'Тестировщик', p.how === 'left' ? 'Ушёл сам' : 'Снят', () => person(p.id)))));
    if (R.length > 5) A.append(btn('b wide', () => sheet('Все поломки', s => s.body.append(el('div', 'group', ...R.map(r => row('r', 'flag', cut(r.text), `№ Т${r.id}, ${day(r.at)}`, () => close(() => report(r.id)), pill(...RS[r.status])))))), `Все поломки: ${R.length}`));
    A.append(btn('b wide tail1', gives, I('pick'), 'Дать задания'));
  }
  draw(); load(); document.addEventListener('visibilitychange', () => { if (!document.hidden && !KIT.busy() && api.signed()) load(); });
}
