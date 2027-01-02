'use strict';
// «Правила»: the list, a card of a rule and the owner's answers. The words are in rules.js; an answer goes to the chat as one text, the file is changed by Claude.
{
  const { $, el, I, btn, pill, tile, block, sheet, over, ask, toast } = KIT, R = window.RULES, X = window.STATE;
  let S = X.get(X.K.r), pick = 'a', then = null; const A = () => (S.a && typeof S.a === 'object' ? S.a : (S.a = {})), save = () => { if (!X.put(X.K.r, S)) toast('Браузер не дал сохранить ответ.'); draw(); };
  const grp = x => R.groups.find(g => g[0] === x.g), said = x => R.said(A(), x), fresh = () => R.list.filter(x => { const q = said(x); return q && !q.sent; });
  const state = x => { const q = said(x); return q ? pill(q.sent ? 'Отправлено' : q.y ? 'Принято' : q.n ? 'Отказ' : 'Твоя правка', q.sent ? '' : 'good') : x.st === 'you' ? pill('Решить', 'warn') : x.st === 'ask' ? pill('Ждёт слова', 'warn') : x.add ? pill('Есть дополнение', 'warn') : null; };
  const text = d => { const l = d.split('\n'); return l.length > 1 ? el('ol', 'rule', ...l.map(t => el('li', '', t))) : el('p', 'rule', d); }; // several points: a numbered list
  const answer = (x, q) => { if (q) A()[x.id] = { ...q, v: R.sig(x) }; else delete A()[x.id]; save(); };
  function edit(x) {
    over(`Правило ${x.id}`, s => {
      const t = el('textarea'), n = el('small'), q = said(x); t.maxLength = 600; t.rows = 7; t.id = 'say'; t.value = q && q.t || (x.st === 'you' ? '' : [x.d, x.add].filter(Boolean).join(' ')); t.placeholder = 'Напиши, как должно быть'; const ok = btn('b main wide', () => { const v = t.value.trim(); s.leave(() => { answer(x, { t: v }); then?.(); }); }, 'Сохранить ответ'); t.oninput = () => { n.textContent = `${t.value.length} из 600 знаков`; ok.disabled = !t.value.trim(); }; t.oninput();
      s.body.append(el('div', 'who c-' + grp(x)[3], tile(grp(x)[2], 1), el('div', 'g', el('b', '', x.t), el('small', '', grp(x)[1]))), el('label', 'f', x.st === 'you' ? 'Твоё решение' : 'Как должно быть', t, n), el('p', 'note', I('info'), el('span', '', 'Claude запишет твои слова дословно. Если увидит противоречие, сначала спросит.'))); s.foot.append(ok);
    });
  }
  // accepted, and something to add to it: the comment goes to the chat beside «Принимаю»
  function note(x) {
    over(`Правило ${x.id}`, s => {
      const t = el('textarea'); t.maxLength = 600; t.rows = 6; t.id = 'say'; t.value = said(x).c || ''; t.placeholder = 'Напиши, что добавить или спросить';
      s.body.append(el('p', '', 'Правило остаётся принятым, комментарий уйдёт вместе с ним.'), el('label', 'f', 'Комментарий', t)); s.foot.append(btn('b main wide', () => { const c = t.value.trim(); s.leave(() => { answer(x, { y: 1, ...(c && { c }) }); then?.(); }); }, 'Сохранить'));
    });
  }
  function show(x) {
    sheet(`Правило ${x.id}`, s => {
      const [, gt, i, c] = grp(x), q = said(x), wait = R.open(x), redo = () => s.draw(); then = redo;
      s.body.append(el('div', 'who c-' + c, tile(i, 1), el('div', 'g', el('b', '', x.t), el('small', '', gt))), el('div', 'row', el('small', 'g', x.st === 'own' ? `Твоё слово, ${x.on}` : x.st === 'ask' ? 'Предложил Claude. До твоего ответа не действует' : 'Ты обещал ответить отдельно'), state(x) || ''), text(x.d));
      if (x.say) s.body.append(block('Как сказал владелец', el('p', 'quote c-' + c, x.say)));
      if (x.add) s.body.append(block('Предлагаю дополнить', el('p', 'note rep', I('chat'), el('span', '', x.add))));
      if (x.cols) s.body.append(block('Цвет рамки по группе', el('div', 'cols', ...x.cols.map(([t, h]) => { const e = el('span', '', el('i'), t); e.style.setProperty('--h', h); return e; })), el('p', 'small', x.colsOn)));
      if (x.ps) s.body.append(block('Наблюдение', el('p', 'note', I('info'), el('span', '', x.ps))));
      if (q && q.t) s.body.append(block(q.sent ? 'Твоя правка отправлена' : 'Твоя правка', el('p', 'quote c-' + c, q.t)));
      if (q && q.c) s.body.append(block('Твой комментарий', el('p', 'quote c-' + c, q.c)));
      if (x.was) s.body.append(block('Что менялось', el('div', 'group', ...x.was.map(([d, t]) => el('div', 'rw hist', el('span', 'g', el('b', '', d), el('small', '', t)))))));
      if (q && q.y && !q.sent) s.foot.append(btn('b wide', () => note(x), q.c ? 'Изменить комментарий' : 'Добавить комментарий'));
      if (q) s.foot.append(btn('b wide', () => { answer(x); redo(); }, q.sent ? 'Ответить заново' : 'Убрать ответ'));
      else if (wait && x.st !== 'you') s.foot.append(btn('b wide', () => edit(x), 'Изменить'), btn('b main wide', () => { answer(x, { y: 1 }); redo(); }, x.st === 'ask' ? 'Принимаю' : 'Принимаю дополнение'));
      else s.foot.append(btn('b main wide', () => edit(x), x.st === 'you' ? 'Решить' : 'Предложить изменение'));
    });
  }
  async function send() {
    const l = fresh(), yes = l.filter(x => said(x).y), own = l.filter(x => said(x).t), off = l.filter(x => said(x).n), part = (h, a) => a.length ? `\n${h}\n${a.join('\n')}\n` : '';
    const no = await KIT.toChat(`Правила «Капли 3D»: мои ответы. Список от ${R.date}.\n${part('ПРИНИМАЮ:', yes.map(x => `• ${x.id}. ${x.t}${x.add ? ' (дополнение)' : ''}${said(x).c ? '. Комментарий: ' + said(x).c : ''}`))}${part('НЕ НУЖНО:', off.map(x => `• ${x.id}. ${x.t}${x.st === 'own' ? ' (дополнение убрать, правило оставить)' : ''}`))}${part('ДОЛЖНО БЫТЬ ТАК:', own.map(x => `• ${x.id}. ${x.t}: ${said(x).t}`))}\nЗапиши мои слова дословно и покажи, что получилось. Если что-то противоречит другому правилу, сначала спроси. Ничего не заливай без моего «заливай».`);
    if (!no) return; l.forEach(x => { A()[x.id].sent = no; }); save();
  }
  // the proposals one by one: a short text and «Да», «Нет», «Дальше»
  function quick() {
    const list = R.wait(A()); let i = 0, n = 0; if (!list.length) return;
    sheet('Предложения', s => {
      const x = list[i], step = () => { i++; s.draw(); s.body.scrollTop = 0; s.h.focus(); }, put = q => { A()[x.id] = { ...q, v: R.sig(x) }; n++; save(); step(); };
      if (!x) { s.h.textContent = 'Предложения'; const l = R.wait(A()).length; s.body.append(el('div', 'end c-g', tile('yes', 1), el('h2', '', n ? `Ответов: ${n}` : 'Это всё'), el('p', 'small', l ? `Без ответа осталось ${l}. Вернёшься, когда захочешь.` : 'Больше ничего не ждёт твоего слова.'))); s.foot.append(btn('b main wide', () => s.leave(() => { if (fresh().length) send(); }), fresh().length ? 'Отправить Claude' : 'Готово')); return; }
      s.h.textContent = `${i + 1} из ${list.length}`; const c = grp(x)[3];
      s.body.append(el('div', 'who c-' + c, tile(grp(x)[2], 1), el('div', 'g', el('b', '', x.t), el('small', '', `Правило ${x.id}, ${grp(x)[1]}`))));
      if (x.st === 'own') s.body.append(el('p', 'small', 'Правило уже действует. Предлагаю добавить:')); s.body.append(text(x.add || x.d));
      if (x.st === 'you') s.foot.append(btn('b main wide', () => edit(x), 'Написать решение'), btn('b wide', step, 'Дальше'));
      else s.foot.append(el('div', 'two', btn('b main', () => put({ y: 1 }), 'Да'), btn('b', () => put({ n: 1 }), 'Нет')), el('div', 'two', btn('b', () => edit(x), 'Написать'), btn('b', step, 'Дальше')));
      then = () => { if (said(x)) { n++; step(); } else s.draw(); };
    });
  }
  const row = x => { const b = btn('open sq1', () => show(x), el('span', 'no', String(x.id)), el('span', 'g', el('b', '', x.t), el('small', 'cut', x.d), state(x) ? el('span', 'mk1 in', state(x)) : ''), I('next')); b.dataset.r = x.id; return el('div', 'rw c-' + grp(x)[3], b); };
  const home = el('a', 'icon', I('back')); home.href = './'; home.setAttribute('aria-label', 'На главный экран'); const q = el('input'); q.type = 'search'; q.id = 'q'; q.placeholder = 'Найти: заливай, пост, 21'; q.setAttribute('aria-label', 'Найти правило'); q.enterKeyHint = 'search';
  const chips = el('div', 'chips wrap'), out = el('div', 'sqout'), bar = el('div', 'launch'); chips.id = 'picks'; out.setAttribute('aria-live', 'polite'); bar.setAttribute('data-under', '');
  const opened = new Set();
  function draw() {
    const wait = R.wait(A()), v = q.value.trim(), side = k => x => grp(x)[4] === k;
    chips.replaceChildren(...[['a', `Все ${R.list.length}`], ['p', 'Проект'], ['n', 'Новости']].map(([k, t]) => { const b = btn('', () => { pick = k; q.value = ''; draw(); }, t); b.setAttribute('aria-pressed', String(pick === k && !v)); return b; }));
    const l = v ? /^\d+$/.test(v) ? R.list.filter(x => String(x.id).startsWith(v)) : window.GUIDE.match(v, R.list.map(x => ({ x, t: x.t, w: grp(x)[1], d: [x.d, x.say, x.add, x.ps].filter(Boolean).join(' ') }))).map(y => y.x) : pick === 'w' ? wait : pick === 'a' ? R.list : R.list.filter(side(pick));
    const now = !v && (pick === 'p' || pick === 'a') ? [block('Что сейчас', el('div', 'group', ...R.now.map(([t, d]) => el('div', 'rw hist', el('span', 'g', el('b', '', t), el('small', '', d))))), el('p', 'small', 'Это не правила, а то, как дела обстоят сегодня.'))] : [];
    const gs = R.groups.map(g => [g, l.filter(x => x.g === g[0])]).filter(p => p[1].length), fold = !v && pick !== 'w';
    const sec = ([g, a]) => { if (!fold) return block(g[1], el('div', 'group', ...a.map(row))); const w = a.filter(x => wait.includes(x)).length, e = el('details', 'card fold c-' + g[3], el('summary', '', tile(g[2]), el('span', 'g', el('b', '', g[1]), el('small', '', X.n3(a.length, 'правило', 'правила', 'правил'))), w ? pill('Ждёт слова: ' + w, 'warn') : ''), el('div', 'group in', ...a.map(row))); e.dataset.g = g[0]; e.open = opened.has(g[0]); e.addEventListener('toggle', () => e.open ? opened.add(g[0]) : opened.delete(g[0])); return e; };
    const ask1 = !v && wait.length ? el('div', 'hero q now nxt', el('span', 'g', el('b', 'big', `Предложения: ${wait.length}`), el('small', '', 'По одному: «Да», «Нет» или «Дальше»')), btn('b main wide', quick, 'Ответить')) : ''; if (ask1) ask1.id = 'quick';
    out.replaceChildren(ask1, ...(l.length ? gs.map(sec) : [el('p', 'note', I(v ? 'info' : 'yes'), el('span', '', v ? 'Такого правила нет. Попробуй другое слово.' : 'Всё решено, ничего не ждёт твоего слова.'))]), ...now);
    const n = fresh().length; bar.hidden = !n; document.body.classList.toggle('has-bar', !!n); bar.replaceChildren(el('span', '', el('b', '', `Ответов: ${n}`), el('small', '', 'Уйдут в чат одним текстом')), btn('b main', send, 'Отправить Claude'));
  }
  const seg = el('nav', 'seg two2'); [['rules.html', 'Проект и новости'], ['team.html', 'Команда']].forEach(([h, t]) => { const a = el('a', '', t), n = h === 'team.html' && window.TEAM.wait(S.a).length; a.href = h; if (h === 'rules.html') a.setAttribute('aria-current', 'page'); if (n) a.append(pill(String(n), 'warn')); a.id = h === 'team.html' ? 'team' : ''; seg.append(a); });
  q.oninput = draw; $('app').append(el('div', 'top', home, el('h1', '', 'Правила'), ask('rules')), seg, chips, q, out); document.body.append(bar); draw();
  const go = () => { const m = location.hash.match(/^#r-(\d+)$/), x = m && R.list.find(y => y.id === +m[1]); if (location.hash === '#wait') { pick = 'w'; draw(); } if (x) { draw(); history.replaceState(null, '', location.pathname); show(x); } }; go(); addEventListener('hashchange', go);
  addEventListener('storage', e => { if (e.key === X.K.r) { S = X.get(X.K.r); draw(); } });
}
