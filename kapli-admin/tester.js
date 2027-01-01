'use strict';
// HUGIN ID as a tester sees it: six applications and one check at a time. For now it is a look for the owner («Настройки» → «Смотреть как тестер»): nothing is sent, the answers stay on this device.
// The sign-in, the role and the answers on the server come next; then put() and send() change, the screens stay.
{
  const { $, el, I, btn, pill, tile, sheet, ask, toast, choose } = KIT, U = window.UPDATES, D = window.TESTER, T = window.TEAM, A = $('app'), MY = 'kapliadmin:trial';
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, get = () => { try { return obj(JSON.parse(localStorage.getItem(MY))); } catch (e) { return {}; } }, put = f => { const s = get(); f(s); try { localStorage.setItem(MY, JSON.stringify(s)); } catch (e) { toast('Браузер не дал сохранить ответ.'); } };
  const n3 = (n, a, b, c) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); }, day = t => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
  const W = { y: ['Работает', 'good'], n: ['Не работает', 'bad'], s: ['Не смог', 'warn'] };
  // duties first: without them the role does not work
  const left = () => T.left('tester', obj(get().acc)), ready = () => !left().length;
  const ans = k => obj(obj(get().ans)[k]), vers = () => U.archive.map(r => r.ver), jobs = () => vers().filter(k => D.given().includes(k)).map(k => ({ k, ...D.tasks[k] })), done = j => j.s.filter((_, i) => ans(j.k)[i]).length, todo = () => jobs().filter(j => done(j) < j.s.length);
  const state = j => { const a = ans(j.k), n = done(j); return n < j.s.length ? n ? pill(`Продолжи: ${n} из ${j.s.length}`, 'warn') : pill('Проверь', 'warn') : Object.values(a).some(q => q.k === 'n') ? pill('Нашёл ошибку', 'bad') : Object.values(a).some(q => q.k === 's') ? pill('Не всё смог', 'warn') : pill('Проверено', 'good'); };
  const go = h => { location.hash = h; }, empty = (i, t, d, ...x) => el('div', 'card empty', tile(i, 1), el('b', '', t), el('small', '', d), ...x), cap = t => el('h2', 'cap2', t), row = (c, i, t, d, f, ...x) => el('div', 'rw c-' + c, btn('open', f, tile(i), el('span', 'g', el('b', '', t), d ? el('small', '', d) : '', ...x), I('next')));
  const need = j => [j.acc && 'нужен аккаунт', j.tel && 'нужен телефон'].filter(Boolean).join(', ');

  // ---------- the drop: the same figure as the owner's, without its guide ----------
  const face = mood => {
    const t = el('template'), P = 'M50 5C62 27 83 44 83 66a33 33 0 01-66 0C17 44 38 27 50 5z', s = window.SEASONS && SEASONS.now(), eye = x => mood === 'joy' ? `<path class="f" d="M${x - 6} 67q6-9 12 0"/>` : `<g><ellipse class="e" cx="${x}" cy="65" rx="4.6" ry="6.4"/><circle class="s" cx="${x + 1.6}" cy="62.6" r="1.7"/></g>`;
    t.innerHTML = `<svg viewBox="0 0 100 104"><path class="bg" d="${P}"/><path class="edge" d="${P}"/><g class="face">${eye(38)}${eye(62)}<path class="f" d="${mood === 'joy' ? 'M40 76q10 12 20 0z' : 'M42 77q8 7 16 0'}"/></g>${s && s.hat === 'santa' ? '<g class="hat" transform="translate(50 26) rotate(-9)"><path d="M-25 7Q-10-34 26-26q-8 6-5 33z" fill="#d6293e"/><rect x="-29" y="2" width="57" height="12" rx="6" fill="#fff" stroke="#0002"/><circle cx="28" cy="-24" r="7" fill="#fff" stroke="#0002"/></g>' : ''}</svg>`;
    const b = el('span', 'drop ' + mood, t.content); b.setAttribute('aria-hidden', 'true'); return b;
  };

  // ---------- the main screen ----------
  function home() {
    A.className = 'home'; A.replaceChildren($('home').content.cloneNode(true)); A.querySelector('.top').append(ask('tester'));
    const ok = ready(), l = todo(), j = l[0], v = (k, x) => $('v-' + k).replaceChildren(x); let t, d, b, h;
    if (!ok) [t, d, b, h] = ['Прочитай обязанности', 'Прими их, и откроются проверки', 'Открыть', 'duty'];
    else if (j) [t, d, b, h] = [j.t, `Вышло в ${j.k}. ${n3(j.s.length, 'шаг', 'шага', 'шагов')}, около ${n3(j.min, 'минуты', 'минут', 'минут')}`, done(j) ? 'Продолжить' : 'Проверить', 't-' + j.k];
    else [t, d] = ['Всё проверено', 'Новое задание появится здесь'];
    const more = ok && l.length > 1 ? el('a', 'more1', el('b', 'g', 'Ещё на проверку'), pill(String(l.length - 1), 'warn'), I('next')) : ''; if (more) more.href = '#upd';
    $('next').append(el('div', 'next', face(t === 'Всё проверено' ? 'joy' : 'smile'), el('div', 'g', b ? el('small', '', 'Начни с этого') : '', el('b', 'big', t), el('small', 'why', d))), b ? el('div', 'act1', btn('b main wide', () => go(h), b)) : '', more);
    v('upd', ok && l.length ? pill('Проверь ' + l.length, 'warn') : 'Что вышло'); v('sos', 'Нашёл ошибку'); v('duty', ok ? 'Приняты' : pill('Прочитай', 'warn')); v('mine', 'Мои ответы'); v('news', 'Новых нет'); v('me', 'Роль, итоги');
    A.querySelectorAll('.six .app').forEach(a => { if (ok || a.hash === '#duty') return; a.setAttribute('aria-disabled', 'true'); a.onclick = e => { e.preventDefault(); toast('Сначала прими обязанности.', 'Открыть', () => go('duty')); }; });
  }

  // ---------- «Обновления»: what to check and what came out ----------
  const card = j => row(j.c, j.i, j.t, [`Версия ${j.k}`, n3(j.s.length, 'шаг', 'шага', 'шагов'), need(j)].filter(Boolean).join(', '), () => go('t-' + j.k), state(j));
  function upd() {
    const l = jobs(), w = todo(), rel = r => el('div', 'rw', btn('open', () => KIT.over('Версия ' + r.ver, s => s.body.append(el('h3', 'tm', r.title), el('p', 'small', r.date), el('ul', '', ...r.out.map(t => el('li', '', t))))), el('span', 'g', el('b', '', r.title), el('small', '', `${r.ver}, ${r.date.replace(/ \d{4}$/, '')}`)), I('next'))), out = el('div', 'group', ...U.archive.slice(0, 4).map(rel), el('div', 'rw', btn('open all', () => sheet('Что вышло', s => s.body.append(el('div', 'group', ...U.archive.map(rel)))), el('b', 'g', 'Все выпуски'), I('next'))));
    A.append(w.length ? cap('Желательно проверить') : '', w.length ? el('div', 'group', ...w.slice(0, 2).map(card)) : '', !w.length ? empty('yes', l.length ? 'Всё проверено' : 'Проверять пока нечего', l.length ? 'Спасибо. Новое задание появится здесь.' : 'Когда владелец даст задание, оно появится здесь.') : '',
      w.length > 2 ? btn('b wide', () => sheet('Желательно проверить', s => s.body.append(el('div', 'group', ...w.map(j => { const c = card(j); c.querySelector('.open').onclick = () => back(() => go('t-' + j.k)); return c; })))), `Показать все: ${w.length}`) : '',
      cap('Что вышло'), out);
    // as many releases as the screen holds without scrolling, the rest is behind «Все выпуски»
    while (out.children.length > 2 && document.documentElement.scrollHeight > innerHeight) out.children[out.children.length - 2].remove();
  }

  // ---------- one check: where to press, what should come, three answers ----------
  let at = null;
  function check(k) {
    const j = jobs().find(q => q.k === k); if (!j) return go('upd'); const a = ans(k), n = j.s.length; if (!at || at.k !== k) at = { k, i: j.s.findIndex((_, i) => !a[i]) };
    const i = at.i, line = el('div', 'bars', ...j.s.map((_, q) => el('i', q === i ? 'at' : a[q] ? a[q].k : ''))); line.setAttribute('role', 'img'); line.setAttribute('aria-label', `отвечено ${done(j)} из ${n}`);
    if (i < 0) return A.append(el('div', 'card', el('small', '', `${j.t}, ${k}`), line, el('h2', '', 'Готово, спасибо!'), el('small', '', 'Нажми на шаг, чтобы изменить ответ.')), el('div', 'group', ...j.s.map((s, q) => row(j.c, a[q].k === 'y' ? 'yes' : 'flag', s[0], a[q].t || '', () => { at.i = q; draw(); }, pill(...W[a[q].k])))), el('div', 'ans', btn('b main wide', () => go(todo().length ? 't-' + todo()[0].k : ''), todo().length ? 'Следующая проверка' : 'На главный экран')));
    const [t, where, must] = j.s[i], say = (v, x) => { put(s => { s.ans = obj(s.ans); s.ans[k] = { ...obj(s.ans[k]), [i]: { k: v, at: Date.now(), ...(x && { t: x }) } }; }); at.i = j.s.findIndex((_, q) => !ans(k)[q]); draw(); scrollTo(0, 0); };
    const play = el('a', 'b wide', I('play'), 'Открыть игру'); play.href = '../kapli-3d/'; play.target = '_blank'; play.rel = 'noopener';
    A.append(el('div', 'card stepq', el('small', '', [`${j.t}, ${k}`, need(j)].filter(Boolean).join(', ')), line, el('h2', '', `Шаг ${i + 1} из ${n}. ${t}`), el('dl', '', el('div', '', el('dt', '', 'Куда нажать'), el('dd', '', where)), el('div', '', el('dt', '', 'Что должно получиться'), el('dd', '', must))), play),
      el('p', 'asks', 'Что вышло у тебя?'), el('div', 'ans', btn('b good', () => say('y'), I('yes'), 'Работает'), btn('b nope', () => report('Не работает', `${j.t}: ${t}`, x => say('n', x)), 'Не работает'), btn('b', () => sheet('Не смог проверить', s => { const e = area('why', 'Что помешало', 'Например: нет второго телефона'); s.body.classList.add('form'); s.body.append(el('p', 'small', 'Это нормально. Проверку увидит владелец.'), e.l, e.t); s.foot.append(btn('b main wide', () => { const x = e.t.value.trim(); back(() => say('s', x)); }, 'Готово')); }), 'Не смог')),
      a[i] ? el('p', 'note', I('info'), el('span', '', `Твой ответ: «${W[a[i].k][0]}»${a[i].t ? '. ' + a[i].t : ''}. Можно выбрать другой.`)) : '');
  }
  // a screen closes first, then the page changes: the history stays clean
  const back = f => { addEventListener('popstate', () => setTimeout(f), { once: true }); history.back(); };
  const area = (id, t, p) => { const a = el('textarea'), l = el('label', '', t); a.id = id; a.maxLength = 500; a.rows = 2; a.placeholder = p; l.htmlFor = id; return { l, t: a }; };

  // ---------- a report: what, how to repeat and up to three pictures. Used by «Не работает» and «Срочно» ----------
  const MAX = 3; let pics = [];
  function photos() {
    const w = el('div', 'pics'), f = el('input'); f.type = 'file'; f.accept = 'image/*'; f.multiple = true; f.hidden = true; f.id = 'pic';
    const show = () => w.replaceChildren(...pics.map((p, i) => { const m = el('img'), x = btn('del', () => { URL.revokeObjectURL(p); pics.splice(i, 1); show(); }, el('i', '', '×')); m.src = p; m.alt = `Снимок ${i + 1}`; x.setAttribute('aria-label', `Убрать снимок ${i + 1}`); return el('div', '', m, x); }), pics.length < MAX ? btn('add', () => f.click(), I('plus'), 'Снимок') : '', f);
    f.onchange = () => { const l = [...f.files].filter(q => q.type.startsWith('image/')); if (pics.length + l.length > MAX) toast('Можно до трёх снимков.'); pics.push(...l.slice(0, MAX - pics.length).map(q => URL.createObjectURL(q))); f.value = ''; show(); }; show(); return w;
  }
  function form(body, foot, what, name, sent) {
    const a = area('what', 'Что случилось', 'Нажал «Ещё раунд», открылся чёрный экран'), b = area('how', 'Как это повторить', 'После боя в «Хардкоре» два раза подряд'), lab = el('label', '', 'Снимки, до трёх'); pics.forEach(URL.revokeObjectURL); pics = []; body.classList.add('form'); lab.htmlFor = 'pic';
    body.append(what ? el('p', 'small', what) : '', a.l, a.t, b.l, b.t, lab, photos(), el('p', 'small', 'Версию игры и телефон приложение добавит само.'));
    foot.append(btn('b main wide', () => { const x = a.t.value.trim(); if (!x) { toast('Напиши, что случилось.'); a.t.focus(); return; } sent([x, b.t.value.trim()].filter(Boolean).join('. Повторить: ')); }, name));
  }
  const report = (t, what, f) => sheet(t, s => form(s.body, s.foot, what, 'Отправить', x => back(() => { f(x); toast('Это просмотр: сообщение осталось на этом устройстве.'); })));
  function sos() {
    const w = el('div'), f = el('div'); A.append(el('p', 'note bad', I('flag'), el('span', '', 'Для поломок, которые мешают играть. Сообщение сразу получит владелец.')), w, f);
    form(w, f, '', 'Отправить владельцу', x => { put(s => { s.sos = [{ t: x, at: Date.now() }, ...(Array.isArray(s.sos) ? s.sos : [])].slice(0, 20); }); go('mine'); toast('Это просмотр: сообщение осталось на этом устройстве.'); });
  }

  // ---------- duties ----------
  function duty() {
    const l = T.of('tester'), n = left(), at0 = get().on;
    A.append(el('p', 'note', I('info'), el('span', '', n.length ? 'Участие добровольное, оплаты нет. Прочитай и прими, тогда откроются проверки.' : `Ты принял обязанности${at0 ? ' ' + day(at0) : ''}. Перечитать можно в любой день.`)),
      el('div', 'group', ...l.map(p => row('v', p.i === 'pad' ? 'phoneplay' : p.i, p.t, `${n3(p.l.length, 'пункт', 'пункта', 'пунктов')}. ${p.s}`, () => sheet(p.t, s => s.body.append(...p.l.map(c => el('div', 'card', el('small', '', 'Пункт ' + c[0]), el('b', '', c[1]), el('p', 'small', c[2])))))))),
      n.length ? el('div', 'ans', btn('b good', () => { put(s => { s.acc = Object.fromEntries(l.map(p => [p.id, p.v])); s.on = Date.now(); }); go(''); }, 'Прочитано, принимаю')) : '');
  }

  // ---------- «Тестирование», «Объявления», «Мой профиль» ----------
  function mine() {
    const l = jobs().filter(done), s = get().sos || [];
    if (!l.length && !s.length) return A.append(empty('pick', 'Ответов пока нет', 'Здесь будут твои ответы и что с ними стало.', btn('b s', () => go('upd'), 'К проверкам')));
    if (l.length) A.append(cap('Проверки'), el('div', 'group', ...l.map(j => row(j.c, j.i, j.t, `Версия ${j.k}, отвечено ${done(j)} из ${j.s.length}`, () => { at = null; go('t-' + j.k); }, state(j)))));
    if (s.length) A.append(cap('«Срочно»'), el('div', 'group', ...s.slice(0, 5).map(q => row('r', 'flag', q.t.length > 46 ? q.t.slice(0, 44) + '…' : q.t, day(q.at), () => sheet('Сообщение', x => x.body.append(el('p', 'small', day(q.at)), el('p', '', q.t))), pill('Не отправлено')))));
  }
  const news = () => A.append(empty('send', 'Новых объявлений нет', 'Владелец пишет сюда команде: что проверить в первую очередь и что изменилось.'));
  function me() {
    const a = Object.values(obj(get().ans)).flatMap(Object.values), n = k => a.filter(q => q.k === k).length, li = (t, v) => el('li', '', el('span', 'small', t), el('b', '', v));
    A.append(el('div', 'hero', el('div', 'row', tile('phoneplay', 1), el('div', 'g', el('b', 'big', 'Тестер'), el('small', '', 'Проверяет новое после выхода')))), el('ul', 'rows', li('Обязанности', get().on ? 'приняты ' + day(get().on) : 'не приняты'), li('Отвечено шагов', String(a.length)), li('Нашёл ошибок', String(n('n') + (get().sos || []).length)), li('Не смог проверить', String(n('s')))), el('p', 'small', 'Здесь появятся ник, дата назначения и оформление роли в игре.'));
  }

  const PAGES = { upd: ['Обновления', upd], sos: ['Срочно', sos], duty: ['Обязанности', duty], mine: ['Тестирование', mine], news: ['Объявления', news], me: ['Мой профиль', me] };
  function draw() {
    let h = location.hash.slice(1); const t = h.startsWith('t-'), p = PAGES[h]; if (!ready() && h && h !== 'duty') { history.replaceState(null, '', '#duty'); h = 'duty'; } if (!t) at = null;
    if (!t && !PAGES[h]) return home(); const [name, f] = ready() && t ? ['Проверка', () => check(h.slice(2))] : PAGES[h], b = el('a', 'icon', I('back')); b.href = t && ready() ? '#upd' : '#'; b.setAttribute('aria-label', 'Назад'); b.onclick = e => { e.preventDefault(); go(b.hash.slice(1)); };
    A.className = ''; A.replaceChildren(el('div', 'top', b, el('h1', 'g', name), ask('tester'))); f();
  }
  // the owner looks: one strip, always in sight, leads back to his own application
  const out = () => { location.href = './'; };
  $('peek').append(el('span', '', 'Ты смотришь как тестер'), btn('', () => choose('Начать просмотр заново?', 'Пробные ответы и согласие с обязанностями сотрутся. Твои отметки в приложении останутся.', [['Начать заново', 'main', () => { try { localStorage.removeItem(MY); } catch (e) {} at = null; go(''); draw(); }]]), 'Заново'), btn('', out, 'Выйти'));
  addEventListener('hashchange', () => { draw(); scrollTo(0, 0); }); addEventListener('storage', () => { if (!KIT.busy()) draw(); }); addEventListener('pageshow', e => { if (e.persisted) { kitTheme(); draw(); } }); draw();
}
