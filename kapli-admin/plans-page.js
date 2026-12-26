'use strict';
{
  // The list comes from plans.js (Claude keeps it). Ideas, notes, importance and «sent» marks stay on this device until the owner pastes them into the chat.
  const { $, el, I, btn, pill, tile, block, link, sheet, ask, press, toast, toChat, choose, over, nd } = KIT, P = window.PLANS, X = window.STATE, N = window.KINDS, KEY = 'kapliadmin:plans', REPO = 'https://github.com/David0011115/qr-catalog-template/blob/main/';
  const NEW = () => ({ p: {}, my: {}, ideas: [], sent: {}, out: {}, did: {}, at: '', o: 'w', f: {}, draft: null }); let S = NEW(), lost = false, view = 'plan';
  const load = () => { S = NEW(); const v = P.mine(); for (const k in S) if (v[k] && (S[k] === null || typeof v[k] === typeof S[k]) && Array.isArray(v[k]) === Array.isArray(S[k])) S[k] = v[k]; if (!S.at) S.at = matchMedia('(pointer: fine)').matches ? 'pc' : 'phone'; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { lost = true; } }; load();
  const U = window.UPDATES, picked = () => { let s = {}; try { s = JSON.parse(localStorage.getItem('kapliadmin:updates')) || {}; } catch (e) {} return x => U.has(s, x); };
  // «Я сделал»: a mark Claude has not seen is simply taken back, a seen one is taken back in the next text
  const didOf = (k, t) => { const v = P.did(S, k, t); return v ? { mine: true } : {}; };
  addEventListener('did', () => { S.did = P.mine().did || {}; }); // the marks have left with a text
  const own = (k, more) => (q, on) => { const m = S.did[k] || (S.did[k] = {}), v = m[q.t]; if (on) m[q.t] = v && v.off && v.sent ? { at: Date.now(), sent: v.sent } : { at: Date.now() }; else if (v && v.sent) m[q.t] = { at: Date.now(), sent: v.sent, off: 1 }; else delete m[q.t]; if (!Object.keys(m).length) delete S.did[k]; save(); draw(); more(); if (on) toast('Отмечено. Уйдёт в чат со следующим текстом.', 'Вернуть', () => { own(k, more)(q, 0); }); };
  const G = P.groups, all = X.all, KNOWN = X.KNOWN, by = id => all.find(x => x.id === id);
  const ACT = { you: 'Обсудить в чате', pc: 'Начать в чате', claude: 'Поручить Claude', idea: 'Обсудить в чате' }, STAND = { you: 'Нужно твоё решение', pc: 'Вместе за компьютером', claude: 'Можно поручить', idea: 'Идея' }, SIZE = { 1: 'Быстрое', 2: 'Среднее', 3: 'Большое' }, PR = { 1: 'Потом', 2: 'Обычная', 3: 'Важное' }, CAP = s => s.charAt(0).toUpperCase() + s.slice(1);
  const prio = x => S.p[x.id] || x.p || 2, note = x => (S.my[x.id] || '').trim(), busy = x => P.busy(S, x), ideas = () => S.ideas.filter(q => !KNOWN.has(q.id)), sec = x => x.sec && U.items.find(y => y.id === x.sec), holds = x => { const y = sec(x); return !!y && picked()(y); };
  const day = X.day;

  // ---------- what Claude does not know yet: all of it at once, or one idea ----------
  async function tell(v) { save(); if (!await X.send(v)) return false; load(); draw(); return true; }
  // handing a thing over: it moves to «В работе»; its note goes with it
  const mark = (x, n) => { S.sent[x.id] = Date.now(); if (n) (S.out[x.id] || (S.out[x.id] = {})).n = n; save(); draw(); return true; };
  async function give(x, say) { const n = note(x); return !!await toChat(say + (n ? `\n\nМоя заметка: ${n}` : '')) && mark(x, n); }

  // ---------- one plan ----------
  // a big thing is split into branches; every branch goes the same way and comes out on its own
  const STEPS = P.STEPS, back = (what, w) => choose('Отложить?', 'Сделанное не пропадёт. Claude запишет, на чём остановились, и вернёт дело в планы.', [['Отложить', 'main', () => toChat(`Отложи ${what}. Запиши, какие шаги сделаны, выключи недоделанное в тестовой игре и верни в планы. Готовое, что уже в «Обновлениях», не трогай.`)]]);
  const stateOf = (x, b) => { const s = P.branch(x, b), n = (b.ok || []).length; return { ...s, n, say: s.k === 'out' ? `Вышла в ${s.ver}` : s.k === 'upd' ? 'Готова, в «Обновлениях»' : s.k === 'work' ? `Делается, шаги: ${n} из ${STEPS.length}` : s.k === 'pause' ? `Отложена, шаги: ${n} из ${STEPS.length}` : s.k === 'wait' ? `Ждёт: ${s.wait.join(', ')}` : 'Можно начинать' }; };
  const treeSay = x => { const a = x.tree.map(b => [b, P.branch(x, b).k]), out = a.filter(v => v[1] === 'out').length, up = a.filter(v => v[1] === 'upd').length, c = ['work', 'pause', 'next'].map(k => a.find(v => v[1] === k)).find(Boolean); return `Вышло ${out} из ${a.length}${up ? `, готово ${up}` : ''}${c ? `, ${{ work: 'делается', pause: 'отложена', next: 'дальше' }[c[1]]} «${c[0].t}»` : ''}`; };
  const opened = new Set();
  function branches(x, again) {
    const one = b => {
      const s = stateOf(x, b), key = x.id + ':' + b.id, what = `«${x.t}», ветка «${b.t}»`, kids = x.tree.filter(q => q.need[0] === b.id).map(one), done = s.k === 'out' || s.k === 'upd', a = el('a', 'b s', 'Открыть раздел'), body = el('div', '', el('ul', '', ...b.a.map(q => el('li', '', q))));
      const l = KIT.steps(STEPS.map(([t, who], j) => { const ok = s.k === 'out' || (b.ok || []).includes(j + 1), m = !ok && who === 'you' ? didOf(key, t) : {}; return { t, who, ok: ok || !!m.mine, ...m, need: j ? [j - 1] : [] }; }), done || s.k === 'wait' ? null : { key: 'p:' + key, what, own: own(key, again) }); if (b.w) body.append(el('p', 'note', I('clock'), el('span', '', b.w))); if (s.k === 'upd') { a.href = 'updates.html#s-' + s.x.id; body.append(a); } body.append(KIT.hint(l), l, l.bar || '');
      if (!done) body.append(el('div', 'tags', s.k === 'work' ? btn('b s', () => back(what), 'Отложить') : s.k === 'wait' ? '' : btn('b s main', () => toChat(`${s.k === 'pause' ? 'Продолжай' : 'Начинай'} ${what}. ${s.k === 'pause' ? 'Продолжай с того шага, на котором остановились.' : 'Сначала предложи правила и покажи картинку, делать после моего ответа.'}`), s.k === 'pause' ? 'Продолжить' : 'Начать'), btn('b s', () => toChat(`Давай обсудим ${what}. Предложи варианты, работу пока не начинай.`), 'Обсудить')));
      const d = el('details', 'card br ' + s.k, el('summary', '', el('i', 'num', s.k === 'out' ? '✓' : x.tree.indexOf(b) + 1), el('span', 'g', el('b', '', b.t), el('small', '', s.say))), body); d.open = opened.has(key); d.addEventListener('toggle', () => opened[d.open ? 'add' : 'delete'](key)); return el('li', '', d, kids.length ? el('ul', 'kid', ...kids) : '');
    };
    return el('div', 'tree ties', el('div', '', el('ul', 'fam', ...x.tree.filter(b => !b.need.length).map(one)), el('p', 'small', 'Готовая ветка уходит в «Обновления» и выходит сама. Остальные ждут здесь, остановиться можно на любой.')));
  }
  // what the plan holds: its section in «Обновления» and everything that waits for that section
  let tiesOpen = false;
  function ties(x) {
    const y = sec(x); if (!y) return ''; const seen = new Set(), node = z => { if (seen.has(z)) return ''; seen.add(z); return nd(z, z.c, picked()(z) ? 'Ближайший выпуск' : z === y ? 'Ждёт это дело' : `Ждёт «${y.t}»`, 'updates.html#s-' + z.id, U.fans(z).map(node).filter(Boolean)); }, root = nd({ ...x, id: '' }, x.g[2], 'Ты здесь', null, [node(y)]), more = U.wants(y), rest = all.filter(p => p !== x && p.sec === y.id);
    const d = el('details', 'card ties', el('summary', '', I('link'), el('span', 'g', `Связи: ${seen.size + rest.length}`), holds(x) ? pill('Держит выпуск', 'warn') : ''), el('div', '', el('ul', 'fam', root), rest.length ? el('p', 'small', `Ещё нужно: ${rest.map(p => p.t).join(', ')}.`) : '', more.length ? el('p', 'small', `«${y.t}» выходит только вместе с: ${more.map(z => z.t).join(', ')}.`) : '')); d.open = tiesOpen; d.addEventListener('toggle', () => { tiesOpen = d.open; }); return d;
  }
  // what the store asks for: four blinds, the trouble is open at once. Checked by Claude on the official page
  const REQ = [['no', 'Мешает', 'bad', 'сейчас не пропустят'], ['ask', 'Уточнить', 'warn', 'пока неизвестно'], ['do', 'Придётся сделать', '', 'ещё не готово'], ['ok', 'Уже подходит', 'good', 'делать ничего не нужно']];
  // what Claude thinks of the store: the verdict, why, and when to come back to it
  const VIEW = { go: ['Стоит', 'good'], later: ['Позже', ''], no: ['Не сейчас', 'warn'] };
  const view1 = x => block('Моё мнение', el('div', 'card view', el('div', 'row', el('b', 'g', x.op.t), pill(...VIEW[x.op.v])), el('ul', '', ...x.op.y.map(t => el('li', '', t))), x.op.w ? el('p', '', el('b', '', 'Вернуться, когда '), x.op.w + '.') : '', el('p', 'small', `Claude, ${x.op.at}.`)));
  const needs = x => { const kinds = REQ.map(k => [k, x.req.filter(r => r[0] === k[0])]).filter(k => k[1].length); return el('div', 'reqs', ...kinds.map(([[k, t, c, h], l], i) => { const d = el('details', 'card', el('summary', '', el('span', 'g', el('b', '', t), el('small', '', h)), pill(String(l.length), c)), el('ul', 'rq ' + k, ...l.map(r => el('li', '', el('b', '', r[1]), r[2] ? el('small', '', r[2]) : '')))); d.open = !i && k !== 'ok'; return d; }), el('p', 'small', `Сверено ${P.REQ} с основной игрой. Правила меняются, перед началом Claude проверит их снова.`), link('Правила на сайте', x.src)); };
  // decisions taken for now: what was asked, what we do, why so and when to come back to it with a specialist
  const later1 = x => el('div', 'reqs', ...x.qa.map(([q, now, why, when, at, ask]) => el('details', 'card', el('summary', '', el('span', 'g', el('b', '', q), el('small', '', `Записано ${at}`)), ask ? pill('Решить', 'warn') : pill('Позже')), el('ul', 'rq', ...[['Как делаем сейчас', now], ['Почему так', why], ['Когда вернуться', when]].map(([t, v]) => el('li', '', el('b', '', t), el('small', '', v)))))));
  const HERE = 'kapliadmin:plan', mem = v => { try { if (v === undefined) return sessionStorage.getItem(HERE); if (v) sessionStorage.setItem(HERE, v); else sessionStorage.removeItem(HERE); } catch (e) {} return null; };
  const refocus = id => document.querySelector(`[data-open="${id}"]`)?.focus({ preventScroll: true });
  const doneOf = (x, q) => q[1] || q[2] === 'you' && !!P.did(S, x.id, q[0]);
  // steps that came since the last look at this plan: the first look only remembers them
  const SEEN = 'kapliadmin:plansteps', added = x => { let m = {}; try { m = JSON.parse(localStorage.getItem(SEEN)) || {}; } catch (e) {} const now = (x.parts || []).map(q => q[0]), was = m[x.id], r = new Set(Array.isArray(was) ? now.filter(t => !was.includes(t)) : []); m[x.id] = now; try { localStorage.setItem(SEEN, JSON.stringify(m)); } catch (e) {} return r; };
  const jump = x => { location.href = `plans.html?from=${mem() || ''}&${Date.now().toString(36)}#p-${x.id}`; };
  const cameFrom = by((location.search.match(/from=(\w+)/) || [])[1]); // to another plan: «back» returns
  const open = (x, keep, nu = added(x)) => { sheet(x.t, s => {
    mem(x.id); X.saw('p:', x); const k = x.g[0], stop = x.st === 'pause' && !busy(x), sent = !stop && S.sent[x.id], again = () => { s.draw(); s.h.focus(); };
    s.body.append(el('div', 'who c-' + x.g[2], KIT.med(x, 1, ...ringOf(x)), el('div', 'g', el('b', '', x.st === 'work' ? 'В работе' : sent ? 'Скопировано' : stop ? 'Отложено' : STAND[k]), el('small', '', `${SIZE[x.z || 2]}, ${x.at === 'pc' ? 'за ПК' : 'начать можно с телефона'}`)), prio(x) === 4 ? pill('Сейчас', 'warn') : prio(x) === 3 ? pill('Важное', 'warn') : ''), el('div', 'tags', pill(N.of(x).t), ...N.where(x).map(w => pill(w.t, 'rep'))), el('p', '', x.d), KIT.about(x, x.g[2], () => N.where(x)[0].t));
    if (cameFrom && cameFrom !== x) { const b = btn('b s', () => jump(cameFrom), `Вернуться: «${cameFrom.t}»`); b.id = 'from'; s.body.prepend(el('div', 'tags', b)); }
    if (x.upd) s.body.append(el('p', 'note', I('bulb'), el('span', '', el('b', '', `Новое, ${x.upd[0]}. `), x.upd[1])));
    if ((x.st === 'work' || stop) && x.w) s.body.append(el('p', 'note', I('clock'), el('span', '', x.w))); if (sent && !(stop && x.w)) s.body.append(el('p', 'note', I('chat'), el('span', '', `Текст скопирован ${day(sent)}. Как идёт работа, видно в чате.`)));
    const au = window.AUDITS.list.flatMap(q => q.took.filter(t => t[1] === x.id).map(t => `А-${q.n} / №${t[0]}`)); if (au.length) s.body.append(el('p', 'note', I('pick'), el('span', '', 'Из аудита: ' + au.join(', '))));
    s.body.append(ties(x));
    if (x.op) s.body.append(view1(x));
    if (x.req) s.body.append(block('Требования', needs(x)));
    if (x.qa) s.body.append(block('Вопросы и решения', later1(x)));
    if (x.parts) { const l = KIT.steps(x.parts.map(([t, ok, who, , half, n, sq, fl]) => ({ t, ...(m => ({ ok: ok || !!m.mine, ...m }))(!ok && who === 'you' ? didOf(x.id, t) : {}), who, half, fl, tx: (((window.STEPTX || {})[x.id] || []).find(v => t.startsWith(v[0])) || [])[1], sql: P.SQL[sq], nu: nu.has(t), ...P.links(x.parts.map(q => q[0]), n, i => doneOf(x, x.parts[i])) })), { key: 'p:' + x.id, go: jump, own: own(x.id, again), what: `«${x.t}» из «Планов»`, more: () => note(x) ? `\n\nМоя заметка: ${note(x)}` : '', then: o => { mark(x, note(x)); o.forEach(k => { const y = by(k.split(':')[1]); if (y && y !== x) mark(y, ''); }); again(); } }); s.body.append(block(`Шаги: сделано ${x.parts.filter(q => doneOf(x, q)).length} из ${x.parts.length}`, KIT.hint(l), l)); if (l.bar) s.foot.append(l.bar); }
    if (x.tree) s.body.append(block('Ветки', branches(x, again)));
    if (x.next) s.body.append(block('Важно знать', el('p', 'quote c-' + x.g[2], x.next)));
    const c = el('div', 'chips third'); [1, 2, 3].forEach(v => c.append(press(btn('', () => { S.p[x.id] = v; save(); draw(); s.draw(); s.body.querySelector('.third [aria-pressed=true]').focus(); }, PR[v]), prio(x) === v))); // 4: the owner has chosen to do it now. It goes to the top of the list and to the chat with the rest, the work itself starts when he hands it over
    const on = prio(x) === 4, now = press(btn('b wide nowb', () => { if (on) S.p[x.id] = x.p === 4 ? 3 : x.p || 2; else S.p[x.id] = 4; save(); draw(); s.draw(); s.body.querySelector('.nowb').focus(); }, I('flag'), 'Будем делать сейчас'), on); now.id = 'nowb';
    s.body.append(block('Важность', c, now, on ? el('p', 'small', 'Дело стоит первым в «Планах». Claude начнёт, когда поручишь.') : ''));
    const t = el('textarea'); t.maxLength = 500; t.placeholder = 'Уйдёт в чат вместе с делом'; t.value = S.my[x.id] || ''; const wipe = btn('b s', () => { const old = t.value, put = v => { if (v) S.my[x.id] = v; else delete S.my[x.id]; t.value = v; wipe.hidden = !v; save(); draw(); }; put(''); t.focus({ preventScroll: true }); toast('Заметка убрана.', 'Вернуть', () => put(old)); }, 'Убрать заметку'); wipe.id = 'wipe'; wipe.hidden = !t.value.trim(); t.oninput = () => { S.my[x.id] = t.value; wipe.hidden = !t.value.trim(); save(); }; s.body.append(el('label', 'f', 'Твоя заметка', t), wipe);
    s.body.append(block('Что уйдёт в чат', x.opt ? el('p', 'small', 'Нажми на вариант внизу, и он скопируется.') : el('p', 'said', x.say), el('p', 'small', 'Откроется чат. Вставь текст и отправь.'))); if (x.f) s.body.append(link('Подробности в файле', REPO + x.f));
    if (x.st === 'work') { const b = btn('b', () => back(`«${x.t}»`), 'Отложить'), g = x.say && btn('b main', () => give(x, x.say).then(v => v && again()), sent ? 'Отправить ещё раз' : 'Поручить Claude'); if (g) { g.id = 'give'; s.foot.append(el('div', 'two', b, g)); } else { b.classList.add('wide'); s.foot.append(b); } return; }
    if (sent) s.foot.append(btn('b wide', () => { delete S.sent[x.id]; save(); draw(); again(); }, 'Вернуть в планы'));
    if (x.opt) { const d = el('div', x.opt.length === 2 ? 'two' : 'three'); x.opt.forEach(([o, say]) => d.append(btn('b', () => give(x, say).then(v => v && again()), o))); s.foot.append(d); } else s.foot.append(btn('b wide' + (sent ? '' : ' main'), () => give(x, x.say).then(v => v && again()), sent ? 'Отправить ещё раз' : ACT[k]));
  }, () => { mem(null); draw(); refocus(x.id); }, keep); history.replaceState({ ...history.state, id: x.id }, ''); };
  const pickedOf = x => { const n = KIT.picks().filter(v => v.key.split(':')[1] === x.id).reduce((k, v) => k + v.l.length, 0); return n ? el('small', 'has', `Выбрано шагов: ${n}`) : ''; };

  // ---------- an idea of one's own ----------
  function idea(q) {
    const v = q ? { ...q } : S.draft || { t: '', d: '', k: '' }, hold = () => { if (!q) { S.draft = v.t.trim() || v.d.trim() ? v : null; save(); } };
    const field = (name, k, max, hint, big) => { const t = el(big ? 'textarea' : 'input'); t.maxLength = max; t.placeholder = hint; t.value = v[k]; t.dataset.k = k; t.oninput = () => { v[k] = t.value; hold(); guess(); ready(); }; return el('label', 'f', name, t); };
    let ready = () => {}, guess = () => {}; const known = k => N.places.some(p => p.t === k), auto = () => v.t.trim() || v.d.trim() ? N.where({ t: v.t, d: v.d })[0].t : N.places[0].t; let own = !!q && known(v.k) && v.k !== auto(); if (!q && known(v.k) && v.own) own = true;
    const keep = () => { const o = q || { id: 'my' + Date.now().toString(36), at: Date.now() }, was = q && q.t + q.d + q.k; Object.assign(o, { t: v.t.trim(), d: v.d.trim(), k: own ? v.k : auto() }); if (q ? was !== o.t + o.d + o.k : true) delete o.sent; if (!q) { S.ideas.unshift(o); S.draft = null; } save(); return o; };
    sheet(q ? 'Моя идея' : 'Новая идея', s => {
      const c = el('div', 'chips wrap'), vid = el('p', 'small'); N.places.forEach(p => { const b = btn('', () => { own = v.own = true; v.k = p.t; guess(); hold(); }, p.t); b.dataset.k = p.t; c.append(b); });
      guess = () => { if (!own) v.k = auto(); c.querySelectorAll('button').forEach(b => press(b, b.dataset.k === v.k)); vid.textContent = v.t.trim() ? `${own ? 'Место выбрано тобой' : 'Место определилось само'}. Вид: ${N.of({ t: v.t, d: v.d }).t.toLowerCase()}.` : 'Место и вид определятся сами, когда напишешь.'; }; guess();
      s.body.append(field('Название', 't', 60, 'Например: Ночная арена'), field('Что хочешь', 'd', 600, 'Как это должно работать или выглядеть', 1), block('Где это', c, vid), el('p', 'note', I('info'), el('span', '', q && q.sent ? `Скопировано ${day(q.sent)}. Когда Claude добавит идею в общий список, она перейдёт в «Идеи на потом».` : 'Идея сохранится на этом устройстве. Claude увидит её, когда отправишь в чат, и добавит в общий список. Список открытый: без паролей и чужих данных.')));
      const a = btn('b main wide', async () => { const o = keep(); if (await tell({ bad: [], i: [o], p: [], n: [] })) view = 'plan'; draw(); history.back(); }, 'Сохранить и отправить'), b = btn('b wide', () => { keep(); view = 'plan'; draw(); history.back(); toast('Идея сохранена'); }, 'Только сохранить');
      s.foot.append(a, b); if (q) s.body.append(btn('b wide', () => choose('Удалить идею?', `«${q.t}» исчезнет с этого устройства.`, [['Удалить', 'main', () => { S.ideas = S.ideas.filter(e => e !== q); save(); history.back(); }]]), 'Удалить идею')); ready = () => { a.disabled = b.disabled = !v.t.trim(); }; ready();
    }, () => { draw(); if (q) refocus(q.id); else $('add').focus({ preventScroll: true }); });
  }

  // ---------- the tab ----------
  // work that goes: how much is done and whose move it is. x.now says whose; without it, whoever makes the first step left
  const MOVE = { you: ['Ждёт тебя', 'warn'], pc: ['За ПК', 'warn'], claude: ['Делает Claude', ''], end: ['Claude запишет', ''] }, steps = x => [x.parts.length, x.parts.filter(q => doneOf(x, q)).length], ringOf = x => x.parts ? steps(x) : x.tree ? [x.tree.length, x.tree.filter(b => P.branch(x, b).k === 'out').length] : [], move = x => { const l = (x.parts || []).filter(q => !doneOf(x, q)), m = (x.parts || []).some(q => !q[1] && doneOf(x, q)); return m && !l.length ? 'end' : m ? l[0][2] || 'claude' : x.now || l[0]?.[2] || 'claude'; };
  const going = x => { const [n, k] = steps(x), r = btn('open', () => open(x), KIT.med(x, 0, n, k), el('span', 'g', el('b', '', x.t + ' ', X.fresh('p:', x) ? el('i', 'new', 'Новое') : ''), el('span', 'mk1 in', pill(...MOVE[move(x)]), el('small', '', `Сделано ${k} из ${n}`)), el('small', '', x.w), note(x) ? el('small', 'has', 'Есть заметка') : '', pickedOf(x))); r.dataset.open = x.id; return el('div', 'rw c-' + x.g[2], r); };
  const row = x => { if (x.st === 'work' && x.parts) return going(x); const r = btn('open', () => open(x), KIT.med(x, 0, ...ringOf(x)), el('span', 'g', el('b', '', x.t + ' ', X.fresh('p:', x) ? el('i', 'new', 'Новое') : ''), el('small', '', x.st && x.w || (x.tree ? treeSay(x) : x.s)), !busy(x) && holds(x) ? el('small', 'lk', I('link'), 'Держит раздел обновления') : '', note(x) ? el('small', 'has', 'Есть заметка') : '', pickedOf(x))); r.dataset.open = x.id; return el('div', 'rw c-' + x.g[2], r, x.st === 'work' ? pill('Делается', 'good') : x.st === 'pause' && !busy(x) ? pill('Отложено') : busy(x) ? pill('Скопировано') : x.g[0] === 'you' ? pill('Реши', 'warn') : prio(x) === 4 ? pill('Сейчас', 'warn') : x.op ? pill(...VIEW[x.op.v]) : prio(x) === 3 ? pill('Важное', 'warn') : prio(x) === 1 && x.g[0] !== 'idea' ? pill('Потом') : x.z === 3 ? pill('Большое') : ''); };
  const mine = q => { const r = btn('open', () => idea(q), tile('bulb'), el('span', 'g', el('b', '', q.t), el('small', '', q.sent ? `Скопировано ${day(q.sent)}` : 'Ещё не отправлено'))); r.dataset.open = q.id; const b = q.sent ? pill(N.places.some(p => p.t === q.k) ? q.k : 'Скопировано') : btn('b s', () => tell({ bad: [], i: [q], p: [], n: [] }), 'Отправить'); if (!q.sent) b.setAttribute('aria-label', 'Отправить идею: ' + q.t); return el('div', 'rw c-v', r, b); };
  const list = (A, h, a) => { if (a.length) A.append(el('h3', 'day', h), el('div', 'group', ...a)); }, empty = t => el('p', 'note', I('info'), el('span', '', t));
  // what holds the update goes first, then the important, then what Claude can do alone, then the short
  const best = () => { const o = { claude: 0, you: 1, pc: 1, idea: 9 }, rank = x => [prio(x) === 4 ? 0 : 1, holds(x) ? 0 : 1, -prio(x), o[x.g[0]], x.z || 2]; return all.filter(x => !busy(x) && (x.g[0] !== 'idea' || prio(x) === 4) && x.at === S.at && prio(x) > 1).sort((a, b) => { const p = rank(a), q = rank(b), i = p.findIndex((v, j) => v !== q[j]); return i < 0 ? 0 : p[i] - q[i]; })[0]; };
  function hero() {
    const w = el('div', 'chips where'), x = best(); w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Где ты сейчас');
    [['phone', 'С телефона'], ['pc', 'За ПК']].forEach(([k, t]) => w.append(press(btn('', () => { S.at = k; save(); draw(); document.querySelector('.where [aria-pressed=true]').focus({ preventScroll: true }); }, t), S.at === k)));
    const go = x && btn('b main s', () => x.g[0] === 'claude' ? give(x, x.say) : open(x), x.g[0] === 'claude' ? 'Поручить' : 'Открыть'); if (go) go.id = 'next';
    return el('div', 'hero', el('b', 'big', 'С чего начать'), w, x ? el('div', 'nx', el('span', 'g', el('small', '', 'Советую сейчас'), el('b', '', x.t), el('small', '', holds(x) && x.why || x.s)), go) : el('div', 'nx fine', el('span', 'g', el('b', '', 'Здесь всё поручено'), el('small', '', S.at === 'pc' ? 'Посмотри дела для телефона.' : 'Посмотри дела за ПК или запиши идею.'))));
  }
  const PLACE = { game: 'play', base: 'db', server: 'cloud', mod: 'shield', admin: 'grid', social: 'news', store: 'cart' }, ORDER = [['w', 'Где это'], ['k', 'По видам'], ['g', 'Кто делает первый шаг'], ['p', 'Сначала важные']];
  const TABS = {
    plan: ['В планах', () => P.left(S), A => {
      const xs = all.filter(x => !busy(x)).sort((a, b) => holds(b) - holds(a) || prio(b) - prio(a)), n3 = n => X.n3(n, 'дело', 'дела', 'дел'), tip = best(), first = xs.filter(x => prio(x) === 4), rest = xs.filter(x => prio(x) !== 4);
      if (first.length) A.append(el('div', 'hero q', el('div', 'h', el('span', 'num', I('flag')), el('span', 'g', el('b', 'big', 'Будем делать сейчас'), el('small', '', n3(first.length)))), el('div', 'group', ...first.map(row))));
      const by = { w: N.places.map(p => [p.t, PLACE[p.id], x => N.where(x)[0] === p]), k: N.list.map(p => [p.t, null, x => N.of(x) === p]), g: G.map(g => [g[1], null, x => x.g === g]) }[S.o];
      if (!by) list(A, 'Сначала важные', [...rest].sort((a, b) => prio(b) - prio(a)).map(row)); else by.forEach(([t, i, f], k) => { const a = rest.filter(f), key = S.o + k; if (!a.length) return; const you = a.filter(x => x.g[0] === 'you').length, nu = a.filter(x => X.fresh('p:', x)).length, d = el('details', 'hero q', el('summary', 'h' + (i === 'cart' ? ' shop' : ''), i ? el('span', 'num', I(i)) : '', el('span', 'g', el('b', 'big', t + ' ', nu ? el('i', 'new', `Новое: ${nu}`) : ''), el('small', '', n3(a.length)), you && S.o !== 'g' ? el('span', 'mk1', pill(`Ждёт твоего решения: ${you}`, 'warn')) : '')), el('div', 'group', ...a.map(row))); d.open = S.f[key] ?? (tip ? a.includes(tip) : !k); d.querySelector('summary').onclick = () => { S.f[key] = !d.open; save(); }; A.append(d); });
      list(A, 'Мои идеи', ideas().map(mine));
    }],
    work: ['В работе', () => all.filter(busy).length, A => { const w = all.filter(x => x.st === 'work'), s = all.filter(x => x.st !== 'work' && busy(x)); [['you', 'Ждёт тебя'], ['pc', 'Вместе за ПК'], ['claude', 'Делает Claude']].forEach(([k, t]) => list(A, t, w.filter(x => (move(x) === 'end' ? 'claude' : move(x)) === k).map(row))); list(A, 'Скопировано, ждёт Claude', s.map(row)); if (!w.length && !s.length) A.append(empty('Сейчас ничего не в работе. Поручи дело, и оно появится здесь.')); }],
    done: ['Сделано', () => P.done.length + tested().length, A => {
      const line = (i, c, t, s, p) => el('div', 'rw c-' + c, el('span', 'open', tile(i), el('span', 'g', el('b', '', t), el('small', '', s))), p), M = new Map(); P.done.forEach(d => { const m = new Date(d[4] + 'T12:00').toLocaleDateString('ru', { month: 'long', year: 'numeric' }).replace(' г.', ''), k = m[0].toUpperCase() + m.slice(1); M.set(k, [...(M.get(k) || []), d]); });
      M.forEach((a, m) => list(A, m, a.map(d => line(d[0], d[1], d[2], `${d[3]}, ${day(d[4] + 'T12:00')}`, pill('Готово', 'good'))))); const f = picked(); list(A, 'Уже в тестовой игре', tested().map(x => line(x.i, x.c, x.t, f(x) ? 'Ждёт выхода в обновлении' : 'На потом', pill('В тесте'))));
    }],
  }, tested = () => U.items.filter(x => x.st === 'test');
  // the thing may lie on the other tab: the tab itself says so
  const tabNew = k => { const n = k === 'done' ? 0 : all.filter(x => X.fresh('p:', x) && busy(x) === (k === 'work')).length; return n && view !== k ? el('i', 'new', n) : ''; }, tabOf = x => { const v = busy(x) ? 'work' : 'plan'; if (view !== v) { view = v; draw(); } };
  function draw() {
    const A = $('app'), back = el('a', 'icon', I('back')), add = btn('icon', () => idea(), I('plus')), seg = el('div', 'seg'), box = el('div'); back.href = './'; back.setAttribute('aria-label', 'Назад'); add.id = 'add'; const ord = btn('icon', () => choose('Как разложить планы', '', ORDER.map(o => [o[1], o[0] === S.o ? 'opt on' : 'opt', () => { S.o = o[0]; view = 'plan'; save(); draw(); }])), I('order')); ord.id = 'order'; ord.setAttribute('aria-label', 'Как разложить'); add.setAttribute('aria-label', 'Новая идея'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Показать');
    Object.entries(TABS).forEach(([k, [t, n]]) => seg.append(press(btn('', () => { view = k; draw(); $('app').querySelector('.seg [aria-pressed=true]').focus({ preventScroll: true }); }, t, ' ', el('b', '', n()), tabNew(k)), view === k)));
    A.replaceChildren(el('div', 'top', back, el('h1', '', 'Планы'), ord, add, ask('plans')), seg, box); seg.before(NEWS.bar({ 'p:': x => { tabOf(x); open(x); } }, draw)); if (view === 'plan') seg.before(hero()); TABS[view][2](box);
    A.append(el('p', 'small foot-note', lost ? 'Ничего не сохраняется: браузер запретил хранение на этом устройстве.' : `Идеи, заметки, важность и твои отметки шагов хранятся на этом устройстве. Claude видит их, когда они уходят в чат. Общий список обновлён ${P.date}.`));
    const v = X.unsent(S), c = X.size(v), L = $('launch');
    L.hidden = !c; document.body.classList.toggle('has-bar', !!c); L.replaceChildren(); if (c) { const b = btn('b main', () => tell(), 'Отправить всё новое'); b.id = 'all'; L.append(el('span', '', el('b', '', 'Новое: ' + c), el('small', '', X.what(v))), b); }
  }
  addEventListener('storage', e => { if ((e.key === KEY || e.key === 'kapliadmin:updates') && !KIT.busy()) { load(); draw(); } }); addEventListener('pageshow', e => { if (e.persisted && !KIT.busy()) { load(); draw(); } });
  const from = by((location.hash.match(/^#p-(\w+)$/) || [])[1]); if (from) history.replaceState(null, '', location.pathname); // opened from the main screen
  draw(); if (from) { tabOf(from); open(from); NEWS.point(from.id); } else { const x = KIT.resumed && by(KIT.resumed.id) || by(mem()); if (KIT.resumed && x) open(x, true); else mem(null); }
}
