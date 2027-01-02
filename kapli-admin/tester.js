'use strict';
// HUGIN ID as a tester sees it: six applications and one check at a time. tester.html is the real one: sign-in, role and answers on the server (tester-api.js, 072-testers.sql).
// tester.html?look is a look for the owner («Команда» → «Состав» → «Смотреть как тестировщик»): the same screens, nothing is sent, the answers stay on this device. ?proba works with the test base.
{
  const { $, el, I, btn, pill, tile, sheet, ask, toast, choose } = KIT, U = window.UPDATES, D = window.TESTER, T = window.TEAM, A = $('app'), MY = 'kapliadmin:trial';
  const LOOK = /[?&]look\b/.test(location.search), BASE = /[?&]proba\b/.test(location.search) ? 't' : 'm', G = window.TAPI, api = LOOK ? null : G.make('me', BASE), SAVED = 'kapliadmin:tester' + (BASE === 't' ? '-t' : ''), DEV = 'kapliadmin:tester-dev';
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, trial = () => { try { return obj(JSON.parse(localStorage.getItem(MY))); } catch (e) { return {}; } }, put = f => { const s = trial(); f(s); try { localStorage.setItem(MY, JSON.stringify(s)); } catch (e) { toast('Браузер не дал сохранить ответ.'); } };
  // ---------- the server: who I am and what I have answered. The last answer is kept, so the screen opens at once ----------
  let me = LOOK ? null : obj(G.read(SAVED)), wrong = '', busy = false;
  const get = () => { if (LOOK) return trial(); const a = {}; for (const q of me.answers || []) (a[q.ver] ||= {})[q.step] = { k: q.k, at: Date.parse(q.at), ...(q.text && { t: q.text }) }; return { acc: me.accepted, on: me.accepted_at && Date.parse(me.accepted_at), ans: a, sos: (me.reports || []).filter(q => !q.ver).map(q => ({ t: q.text + (q.how ? '. Повторить: ' + q.how : ''), at: Date.parse(q.at), s: q.status, r: q.reply })) }; };
  // the key of this phone: the owner lets in a phone, not only an account
  const key = () => { let k = G.read(DEV); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join(''); if (!G.write(DEV, k)) throw { k: 'full' }; } return k; };
  async function load() { if (LOOK || busy || !api.signed()) return; busy = true; try { const r = await api.rpc('me', { p_key: key(), p_name: G.device() }); if (!api.signed()) return; me = obj(r); wrong = ''; G.write(SAVED, me); } catch (e) { wrong = e.k || 'odd'; if (wrong === 'login') forget(); } finally { busy = false; } if (!typing()) draw(); }
  // coming back from the gallery must not wipe what is being written
  const typing = () => KIT.busy() || KIT.touring() || location.hash === '#sos' || [...A.querySelectorAll('textarea, input')].some(e => e.value);
  const forget = () => { me = {}; G.drop(SAVED); }, quit = () => { api.leave(); forget(); location.hash = ''; draw(); };
  // one request at a press: the button waits, a failure leaves everything that was written
  async function send(b, n, body) { if (b) { b.disabled = true; b.setAttribute('aria-busy', 'true'); } try { const r = await api.rpc(n, { p_key: key(), ...body }); if (r === 'ok' || r === true) return true; toast({ old: 'Обнови приложение: закрой и открой снова.', gone: 'Это задание уже убрано.', limit: 'На сегодня хватит: 20 сообщений за день.' }[r] || G.WORDS.odd); if (r === 'gone') load(); } catch (e) { toast(G.say(e)); if (['not_tester', 'device', 'duties', 'login'].includes(e.k)) load(); } finally { if (b) { b.disabled = false; b.removeAttribute('aria-busy'); } } return false; }
  const info = () => `${G.device()}, игра ${(U.archive[0] || {}).ver || ''}`, given = () => LOOK ? D.given() : me.jobs || [];
  const n3 = (n, a, b, c) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); }, day = t => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
  const W = { y: ['Работает', 'good'], n: ['Не работает', 'bad'], s: ['Не смог', 'warn'] };
  // duties first: without them the role does not work
  const left = () => T.left('tester', obj(get().acc)), ready = () => LOOK ? !left().length : ['ok', 'old'].includes(me.state) && me.device === 'ok', late = () => !LOOK && me.state === 'old';
  const ans = k => obj(obj(get().ans)[k]), vers = () => U.archive.map(r => r.ver), jobs = () => vers().filter(k => given().includes(k) && D.tasks[k]).map(k => ({ k, ...D.tasks[k] })), done = j => j.s.filter((_, i) => ans(j.k)[i]).length, todo = () => jobs().filter(j => done(j) < j.s.length);
  const state = j => { const a = ans(j.k), n = done(j); return n < j.s.length ? n ? pill(`Продолжи: ${n} из ${j.s.length}`, 'warn') : pill('Проверь', 'warn') : Object.values(a).some(q => q.k === 'n') ? pill('Нашёл ошибку', 'bad') : Object.values(a).some(q => q.k === 's') ? pill('Не всё смог', 'warn') : pill('Проверено', 'good'); };
  const go = h => { location.hash = h; }, empty = (i, t, d, ...x) => el('div', 'card empty', tile(i, 1), el('b', '', t), el('small', '', d), ...x), cap = t => el('h2', 'cap2', t), row = (c, i, t, d, f, ...x) => el('div', 'rw c-' + c, btn('open', f, tile(i), el('span', 'g', el('b', '', t), d ? el('small', '', d) : '', ...x), I('next')));
  const need = j => [j.acc && 'нужен аккаунт', j.tel && 'нужен телефон'].filter(Boolean).join(', ');

  // ---------- the drop: the same figure as the owner's, without its guide ----------
  const face = mood => {
    const t = el('template'), P = 'M50 5C62 27 83 44 83 66a33 33 0 01-66 0C17 44 38 27 50 5z', s = window.SEASONS && SEASONS.now(), eye = x => mood === 'joy' ? `<path class="f" d="M${x - 6} 67q6-9 12 0"/>` : `<g><ellipse class="e" cx="${x}" cy="65" rx="4.6" ry="6.4"/><circle class="s" cx="${x + 1.6}" cy="62.6" r="1.7"/></g>`;
    t.innerHTML = `<svg viewBox="0 0 100 104"><path class="bg" d="${P}"/><path class="edge" d="${P}"/><g class="face">${eye(38)}${eye(62)}<path class="f" d="${mood === 'joy' ? 'M40 76q10 12 20 0z' : 'M42 77q8 7 16 0'}"/></g>${s && s.hat === 'santa' ? '<g class="hat" transform="translate(50 26) rotate(-9)"><path d="M-25 7Q-10-34 26-26q-8 6-5 33z" fill="#d6293e"/><rect x="-29" y="2" width="57" height="12" rx="6" fill="#fff" stroke="#0002"/><circle cx="28" cy="-24" r="7" fill="#fff" stroke="#0002"/></g>' : ''}</svg>`;
    const b = el('span', 'drop ' + mood, t.content); b.setAttribute('aria-hidden', 'true'); return b;
  };

  // ---------- the drop teaches: each screen once, by itself; again from «?» ----------
  const SEEN = 'kapliadmin:tester-seen', seen = () => LOOK ? obj(trial().seen) : obj(G.read(SEEN)), LESSON = {
    duty: [['#next', 'Начни с обязанностей', 'Здесь коротко, что ты делаешь и чего не делаешь. Примешь, и откроется остальное.']],
    home: [['#next', 'Начинай отсюда', 'Здесь всегда самое нужное дело. Одна кнопка, и ты уже в нём.'], ['[href="#upd"]', 'Обновления', 'Что вышло в игре и что желательно проверить.'], ['[href="#mine"]', 'Тестирование', 'Твои ответы. Ошибся, открой и ответь заново.'], ['[href="#sos"]', 'Срочно', 'Нашёл поломку не из задания? Пиши сюда, можно приложить до трёх снимков.'], ['.top .icon', 'Забыл, как тут всё', 'Нажми «?», и я покажу ещё раз.']],
    check: [['.stepq dl', 'Один шаг за раз', 'Написано, куда нажать и что должно получиться.'], ['.stepq .b', 'Сделай это в игре', 'Игра откроется рядом. Потом вернись сюда.'], ['.ans', 'Ответь честно', 'Не получилось проверить? «Не смог» тоже нормальный ответ.']],
  };
  const lesson = () => /^#t-/.test(location.hash) ? 'check' : ready() ? 'home' : 'duty', teach = (k, again) => { if (KIT.busy() || KIT.touring() || lesson() !== k || (!again && seen()[k])) return; if (k !== 'check' && location.hash.length > 1) return;
    KIT.tour(LESSON[k].map(([on, t, d]) => ({ on: ['', on], t, d })), { face: () => face('smile').firstChild }); if (LOOK) put(s => { s.seen = { ...obj(s.seen), [k]: 1 }; }); else G.write(SEEN, { ...seen(), [k]: 1 }); };
  const soon = k => setTimeout(() => teach(k), 450);
  // «Показать на экране» in the memo behind «?»
  window.GUIDE = { tour: () => back(() => { const k = lesson(); if (k !== 'check' && location.hash.length > 1) go(''); setTimeout(() => teach(k, 1), 300); }) };

  // ---------- the main screen ----------
  function home() {
    A.className = 'home'; A.replaceChildren($('home').content.cloneNode(true)); A.querySelector('.top').append(ask('tester'));
    const ok = ready(), l = todo(), j = l[0], v = (k, x) => $('v-' + k).replaceChildren(x); let t, d, b, h;
    if (late()) [t, d, b, h] = ['Обязанности изменились', `Прочитай и прими до ${day(me.freeze_at)}, иначе роль замёрзнет`, 'Открыть', 'duty'];
    else if (!ok) [t, d, b, h] = me && me.state === 'frozen' ? ['Роль заморожена', 'Обязанности не приняты за 3 дня. Прими, и всё откроется', 'Открыть', 'duty'] : ['Прочитай обязанности', 'Прими их, и откроются проверки', 'Открыть', 'duty'];
    else if (j) [t, d, b, h] = [j.t, `Вышло в ${j.k}. ${n3(j.s.length, 'шаг', 'шага', 'шагов')}, около ${n3(j.min, 'минуты', 'минут', 'минут')}`, done(j) ? 'Продолжить' : 'Проверить', 't-' + j.k];
    else [t, d] = ['Всё проверено', 'Новое задание появится здесь'];
    const more = ok && l.length > 1 ? el('a', 'more1', el('b', 'g', 'Ещё на проверку'), pill(String(l.length - 1), 'warn'), I('next')) : ''; if (more) more.href = '#upd';
    $('next').append(el('div', 'next', face(t === 'Всё проверено' ? 'joy' : 'smile'), el('div', 'g', b ? el('small', '', 'Начни с этого') : '', el('b', 'big', t), el('small', 'why', d))), b ? el('div', 'act1', btn('b main wide', () => go(h), b)) : '', more);
    v('upd', ok && l.length ? pill('Проверь ' + l.length, 'warn') : 'Что вышло'); v('sos', 'Нашёл ошибку'); v('duty', ok && !late() ? 'Приняты' : pill('Прочитай', 'warn')); v('mine', 'Мои ответы'); v('news', 'Новых нет'); v('me', 'Роль, итоги');
    A.querySelectorAll('.six .app').forEach(a => { if (ok || a.hash === '#duty') return; a.setAttribute('aria-disabled', 'true'); a.onclick = e => { e.preventDefault(); toast('Сначала прими обязанности.', 'Открыть', () => go('duty')); }; }); soon(ok ? 'home' : 'duty');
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
    const [t, where, must] = j.s[i], say = async (v, x, b) => { if (!LOOK) { if (!b || v !== 'n') { if (!await send(b, 'answer', { p_ver: k, p_step: i, p_k: v, p_text: x || '', p_info: info() })) return false; } me.answers = [...(me.answers || []).filter(q => q.ver !== k || q.step !== i), { ver: k, step: i, k: v, text: x || '', at: new Date().toISOString() }]; G.write(SAVED, me); if (location.hash !== '#t-' + k || at?.i !== i) return true; } else put(s => { s.ans = obj(s.ans); s.ans[k] = { ...obj(s.ans[k]), [i]: { k: v, at: Date.now(), ...(x && { t: x }) } }; }); at.i = j.s.findIndex((_, q) => !ans(k)[q]); if (!KIT.busy()) draw(); scrollTo(0, 0); return true; };
    const play = el('a', 'b wide', I('play'), 'Открыть игру'); play.href = '../kapli-3d/'; play.target = '_blank'; play.rel = 'noopener';
    A.append(el('div', 'card stepq', el('small', '', [`${j.t}, ${k}`, need(j)].filter(Boolean).join(', ')), line, el('h2', '', `Шаг ${i + 1} из ${n}. ${t}`), el('dl', '', el('div', '', el('dt', '', 'Куда нажать'), el('dd', '', where)), el('div', '', el('dt', '', 'Что должно получиться'), el('dd', '', must))), play),
      el('p', 'asks', 'Что вышло у тебя?'), el('div', 'ans', btn('b good', e => say('y', '', e.currentTarget), I('yes'), 'Работает'), btn('b nope', () => report('Не работает', `${j.t}: ${t}`, (x, sent) => say('n', x, sent), { p_ver: k, p_step: i }), 'Не работает'), btn('b', () => sheet('Не смог проверить', s => { const e = area('why', 'Что помешало', 'Например: нет второго телефона'); s.body.classList.add('form'); s.body.append(el('p', 'small', 'Это нормально. Проверку увидит владелец.'), e.l, e.t); s.foot.append(btn('b main wide', async q => { const x = e.t.value.trim(); if (LOOK) return back(() => say('s', x)); if (await say('s', x, q.currentTarget)) back(draw); }, 'Готово')); }), 'Не смог')),
      a[i] ? el('p', 'note', I('info'), el('span', '', `Твой ответ: «${W[a[i].k][0]}»${a[i].t ? '. ' + a[i].t : ''}. Можно выбрать другой.`)) : ''); soon('check');
  }
  // a screen closes first, then the page changes: the history stays clean
  const back = f => { addEventListener('popstate', () => setTimeout(f), { once: true }); history.back(); };
  const area = (id, t, p) => { const a = el('textarea'), l = el('label', '', t); a.id = id; a.maxLength = 500; a.rows = 2; a.placeholder = p; l.htmlFor = id; return { l, t: a }; };

  // ---------- a report: what, how to repeat and up to three pictures. Used by «Не работает» and «Срочно» ----------
  const MAX = 3; let pics = [], files = new Map();
  // a picture goes small: the long side 1280, without what the camera writes inside
  async function small(f) {
    const im = await createImageBitmap(f); let side = 1280, q = .82;
    for (let i = 0; i < 7; i++) { const z = Math.min(1, side / Math.max(im.width, im.height)), c = el('canvas'); c.width = Math.max(1, Math.round(im.width * z)); c.height = Math.max(1, Math.round(im.height * z)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); let t = c.toDataURL('image/webp', q); if (!t.startsWith('data:image/webp')) t = c.toDataURL('image/jpeg', q); if (t.length <= 400000) return t; side *= .82; q = Math.max(.6, q - .07); }
    throw { k: 'bad_picture' };
  }
  function photos() {
    const w = el('div', 'pics'), f = el('input'); f.type = 'file'; f.accept = 'image/*'; f.multiple = true; f.hidden = true; f.id = 'pic';
    const show = () => w.replaceChildren(...pics.map((p, i) => { const m = el('img'), x = btn('del', () => { URL.revokeObjectURL(p); files.delete(p); pics.splice(i, 1); show(); }, el('i', '', '×')); m.src = p; m.alt = `Снимок ${i + 1}`; x.setAttribute('aria-label', `Убрать снимок ${i + 1}`); return el('div', '', m, x); }), pics.length < MAX ? btn('add', () => f.click(), I('plus'), 'Снимок') : '', f);
    f.onchange = () => { const l = [...f.files].filter(q => q.type.startsWith('image/')); if (pics.length + l.length > MAX) toast('Можно до трёх снимков.'); pics.push(...l.slice(0, MAX - pics.length).map(q => { const u = URL.createObjectURL(q); files.set(u, q); return u; })); f.value = ''; show(); }; show(); return w;
  }
  function form(body, foot, what, name, sent, step) {
    const mark = crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
    const a = area('what', 'Что случилось', 'Нажал «Ещё раунд», открылся чёрный экран'), b = area('how', 'Как это повторить', 'После боя в «Хардкоре» два раза подряд'), lab = el('label', '', 'Снимки, до трёх'); pics.forEach(URL.revokeObjectURL); pics = []; files.clear(); body.classList.add('form'); lab.htmlFor = 'pic';
    body.append(what ? el('p', 'small', what) : '', a.l, a.t, b.l, b.t, lab, photos(), el('p', 'small', 'Версию игры и телефон приложение добавит само.'));
    foot.append(btn('b main wide', async e => {
      const x = a.t.value.trim(), h = b.t.value.trim(), go = e.currentTarget; if (!x) { toast('Напиши, что случилось.'); a.t.focus(); return; } const all = [x, h].filter(Boolean).join('. Повторить: '); if (LOOK) return sent(all);
      go.disabled = true; go.textContent = 'Отправляю…'; let ok = false; try { const l = []; for (const p of pics) l.push(await small(files.get(p))); ok = await send(go, 'report', { p_mark: mark, p_text: x, p_how: h, p_info: info(), p_pics: l, ...step }); } catch (q) { toast(G.WORDS.bad_picture); } go.disabled = false; go.textContent = name; if (ok) { toast('Отправлено владельцу. Спасибо!'); sent(all); load(); }
    }, name));
  }
  const report = (t, what, f, step) => sheet(t, s => form(s.body, s.foot, what, 'Отправить', x => back(() => { f(x, 1); if (LOOK) toast('Это просмотр: сообщение осталось на этом устройстве.'); }), step));
  function sos() {
    const w = el('div'), f = el('div'); A.append(el('p', 'note bad', I('flag'), el('span', '', 'Для поломок, которые мешают играть. Сообщение сразу получит владелец.')), w, f);
    form(w, f, '', 'Отправить владельцу', x => { if (!LOOK) return go('mine'); put(s => { s.sos = [{ t: x, at: Date.now() }, ...(Array.isArray(s.sos) ? s.sos : [])].slice(0, 20); }); go('mine'); toast('Это просмотр: сообщение осталось на этом устройстве.'); });
  }

  // ---------- duties ----------
  function duty() {
    const l = T.of('tester'), n = left(), at0 = get().on;
    A.append(el('p', 'note', I('info'), el('span', '', late() ? `Обязанности изменились. Прочитай и прими до ${day(me.freeze_at)}.` : n.length ? 'Участие добровольное, оплаты нет. Прочитай и прими, тогда откроются проверки.' : `Ты принял обязанности${at0 ? ' ' + day(at0) : ''}. Перечитать можно в любой день.`)),
      el('h2', 'cap2', 'Главное'), el('div', 'group top5', ...T.top.tester.map(([t, d], i) => el('div', 'rw c-v', el('span', 'num', String(i + 1)), el('span', 'g', el('b', '', t), el('small', '', d))))), el('h2', 'cap2', 'Все обязанности'),
      el('div', 'group', ...l.map(p => row('v', p.i === 'pad' ? 'phoneplay' : p.i, p.t, `${n3(p.l.length, 'пункт', 'пункта', 'пунктов')}. ${p.s}`, () => sheet(p.t, s => s.body.append(...p.l.map(c => el('div', 'card', el('small', '', 'Пункт ' + c[0]), el('b', '', c[1]), el('p', 'small', c[2])))))))),
      n.length || (!LOOK && (!ready() || late())) ? el('div', 'ans', btn('b good', async e => { const v = Object.fromEntries(l.map(p => [p.id, p.v])); if (LOOK) { put(s => { s.acc = v; s.on = Date.now(); }); return go(''); } if (await send(e.currentTarget, 'accept', { p_parts: v })) { await load(); go(''); } }, 'Прочитано, принимаю')) : '');
  }

  // ---------- «Тестирование», «Объявления», «Мой профиль» ----------
  const SOS = { new: ['Отправлено', ''], work: ['Исправляем', 'warn'], fixed: ['Исправлено', 'good'], no: ['Не подтвердилось', ''] };
  function mine() {
    const l = jobs().filter(done), s = get().sos || [];
    if (!l.length && !s.length) return A.append(empty('pick', 'Ответов пока нет', 'Здесь будут твои ответы и что с ними стало.', btn('b s', () => go('upd'), 'К проверкам')));
    if (l.length) A.append(cap('Проверки'), el('div', 'group', ...l.map(j => row(j.c, j.i, j.t, `Версия ${j.k}, отвечено ${done(j)} из ${j.s.length}`, () => { at = null; go('t-' + j.k); }, state(j)))));
    if (s.length) A.append(cap('«Срочно»'), el('div', 'group', ...s.slice(0, 5).map(q => row('r', 'flag', q.t.length > 46 ? q.t.slice(0, 44) + '…' : q.t, day(q.at), () => sheet('Сообщение', x => x.body.append(el('p', 'small', day(q.at)), el('p', '', q.t), q.r ? el('p', 'note', I('info'), el('span', '', 'Ответ: ' + q.r)) : '')), LOOK ? pill('Не отправлено') : pill(...(SOS[q.s] || SOS.new))))));
  }
  const news = () => A.append(empty('send', 'Новых объявлений нет', 'Владелец пишет сюда команде: что проверить в первую очередь и что изменилось.'));
  function mePage() {
    const a = Object.values(obj(get().ans)).flatMap(Object.values), n = k => a.filter(q => q.k === k).length, li = (t, v) => el('li', '', el('span', 'small', t), el('b', '', v));
    A.append(el('div', 'hero', el('div', 'row', tile('phoneplay', 1), el('div', 'g', el('b', 'big', me && me.nick || 'Тестировщик'), el('small', '', me && me.nick ? 'Тестировщик, с ' + day(me.granted_at) : 'Проверяет новое после выхода')))), el('ul', 'rows', li('Обязанности', get().on ? 'приняты ' + day(get().on) : 'не приняты'), li('Отвечено шагов', String(a.length)), li('Нашёл ошибок', String(n('n') + (get().sos || []).length)), li('Не смог проверить', String(n('s')))), LOOK ? el('p', 'small', 'У тестировщика здесь его ник, дата назначения и кнопки «Выйти» и «Уйти с роли».') : el('div', 'tail', me.trial_until && Date.parse(me.trial_until) > Date.now() ? el('p', 'note', I('clock'), el('span', '', 'Испытательный срок до ' + day(me.trial_until))) : '', el('div', 'two', btn('b', () => choose('Выйти на этом телефоне?', 'Ответы останутся. Чтобы вернуться, войди снова.', [['Выйти', 'main', quit]]), 'Выйти'), btn('b', () => choose('Уйти с роли тестировщика?', 'Проверки закроются сразу. Вернуть роль сможет только владелец.', [['Уйти с роли', 'bad', async () => { if (await send(null, 'leave', {})) load(); }]]), 'Уйти с роли'))));
  }

  const PAGES = { upd: ['Обновления', upd], sos: ['Срочно', sos], duty: ['Обязанности', duty], mine: ['Тестирование', mine], news: ['Объявления', news], me: ['Мой профиль', mePage] };
  // ---------- before the applications: sign-in, waiting, removal ----------
  const again = () => btn('b wide', async e => { const b = e.currentTarget; b.disabled = true; await load(); b.disabled = false; if (wrong) toast(G.say({ k: wrong })); }, 'Проверить ещё раз'), bye = () => btn('link', quit, 'Войти другим аккаунтом');
  function gate() {
    const w = (i, t, d, ...x) => { A.className = 'gate'; A.replaceChildren(el('div', 'top', Object.assign(el('img'), { id: 'logo', src: 'icon-192.png', alt: '', width: 42, height: 42 }), el('h1', 'g', 'HUGIN ID')), el('div', 'card', el('div', 'who', typeof i === 'string' ? tile(i, 1) : i, el('b', 'big', t)), el('p', '', d)), ...x); return true; };
    if (!api.signed()) return w(face('smile'), 'Вход для тестировщика', 'Войди аккаунтом из игры. Роль выдаёт владелец.', G.form(api, '', () => { me = {}; draw(); load(); }), el('p', 'small', 'Владелец увидит твой ник, ответы, снимки, которые ты пришлёшь сам, и вид телефона: система, браузер, размер экрана. Хранится 90 дней.'));
    if (!me.state) return wrong ? w('cloud', 'Не получилось открыть', G.say({ k: wrong }), again(), bye()) : w(face('smile'), 'Открываю', 'Смотрю твою роль…');
    if (me.state === 'none') return w('user', 'Роли тестировщика пока нет', 'Напиши владельцу свой ник в игре. Когда он назначит тебя, всё откроется здесь.', again(), bye());
    if (me.state === 'ended') { const off = me.how === 'off', a = area('appeal', 'Почему роль стоит вернуть', 'Коротко и по делу'); return w(off ? 'flag' : 'yes', off ? 'Роль снята' : 'Ты ушёл с роли', off ? `Пункт ${me.point}. ${me.why}` : 'Спасибо за помощь. Всё, что ты купил и заработал в игре, осталось у тебя.', !off ? '' : me.appeal ? el('div', 'card', el('b', '', 'Твоё обжалование'), el('p', 'small', me.appeal), me.reply ? el('p', 'note', I('info'), el('span', '', 'Ответ владельца: ' + me.reply)) : pill('Ждёт ответа', 'warn')) : el('div', 'form', a.l, a.t, btn('b main wide', async e => { const b = e.currentTarget, x = a.t.value.trim(); if (x.length < 3) { toast('Напиши, почему не согласен.'); return; } b.disabled = true; try { await api.rpc('appeal', { p_text: x }); a.t.value = ''; await load(); } catch (q) { toast(G.say(q)); b.disabled = false; } }, 'Обжаловать')), again(), bye()); }
    if (me.device !== 'ok') return me.device === 'wait' ? w('clock', 'Ждём владельца', `Это новый телефон. Владелец подтвердит его, и всё откроется. Ник: ${me.nick || ''}.`, again(), bye()) : w('shield', 'Телефон не подтверждён', me.device === 'many' ? 'Слишком много новых телефонов. Напиши владельцу.' : 'Владелец не подтвердил этот телефон. Если это твой, напиши ему.', again(), bye());
    return false;
  }
  function draw() {
    if (!LOOK && gate()) return;
    let h = location.hash.slice(1); const t = h.startsWith('t-'), p = PAGES[h]; if (!ready() && h && h !== 'duty') { history.replaceState(null, '', '#duty'); h = 'duty'; } if (!t) at = null;
    if (!t && !PAGES[h]) return home(); const [name, f] = ready() && t ? ['Проверка', () => check(h.slice(2))] : PAGES[h], b = el('a', 'icon', I('back')); b.href = t && ready() ? '#upd' : '#'; b.setAttribute('aria-label', 'Назад'); b.onclick = e => { e.preventDefault(); go(b.hash.slice(1)); };
    A.className = ''; A.replaceChildren(el('div', 'top', b, el('h1', 'g', name), ask('tester'))); f();
  }
  // the owner looks: one strip, always in sight, leads back to his own application
  if (!LOOK) { if (BASE === 't') $('peek').append(el('span', '', 'Проба: тестовая база')); else $('peek').remove(); } else {
  const out = () => { location.href = './'; };
  $('peek').append(el('span', '', 'Вид: тестировщик'), btn('', () => choose('Начать просмотр заново?', 'Пробные ответы и согласие с обязанностями сотрутся. Твои отметки в приложении останутся.', [['Начать заново', 'main', () => { try { localStorage.removeItem(MY); } catch (e) {} at = null; go(''); draw(); }]]), 'Заново'), btn('', out, 'Выйти')); }
  addEventListener('hashchange', () => { draw(); scrollTo(0, 0); }); addEventListener('storage', () => { if (!typing()) draw(); }); addEventListener('pageshow', e => { if (e.persisted) { kitTheme(); draw(); } }); draw();
  load(); document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
}
