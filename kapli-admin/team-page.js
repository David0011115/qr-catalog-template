'use strict';
// «Команда»: the owner reads the roles and duties and marks each: approve, rework, decline, with a comment. The words are in team.js.
// The answers lie beside those of «Правила» (ids 't' + number), so the copy of the marks and the common marks take them as well. They leave as one short text.
{
  const { $, el, I, btn, pill, tile, block, sheet, ask, toast } = KIT, T = window.TEAM, X = window.STATE, L = T.all();
  const M = { y: ['Одобрено', 'good'], f: ['Доработать', 'warn'], n: ['Отклонено', 'bad'] };
  let S = X.get(X.K.r), pick = 'a'; const A = () => (S.a && typeof S.a === 'object' ? S.a : (S.a = {})), save = () => { if (!X.put(X.K.r, S)) toast('Браузер не дал сохранить ответ.'); draw(); };
  const said = x => T.said(A(), x), old = x => A()['t' + x.no], fresh = () => L.filter(x => { const q = said(x); return q && !q.sent; });
  const put = (x, k, c) => { if (k) A()['t' + x.no] = { k, ...(c && { c }), v: T.sig(x) }; else delete A()['t' + x.no]; };
  const state = x => { const q = said(x); if (q && q.sent && q.k === 'y') return ''; const w = el('span', 'mk1 in'); w.append(q ? pill(M[q.k][0], M[q.k][1]) : old(x) ? pill('Изменилось, посмотри', 'warn') : pill('Ждёт тебя', 'warn')); if (x.q && !q) w.append(el('small', '', 'предложил Claude')); return w; };

  // one card after another: an answer opens the next unanswered one of the same list
  function show(x, list) {
    const s = sheet(`Пункт ${x.no}`, s => {
      const q = said(x), was = old(x), t = el('textarea'), next = () => { const i = list.indexOf(x); return [...list.slice(i + 1), ...list.slice(0, i)].find(y => !said(y)); };
      s.h.textContent = `Пункт ${x.no}`; t.id = 'say'; t.maxLength = 600; t.rows = 4; t.placeholder = 'Что изменить, добавить или спросить'; t.value = (q || was || {}).c || '';
      const set = k => { const c = t.value.trim(); if (k === 'f' && !c) { toast('Напиши, что доработать.'); t.focus(); return; } put(x, k, c); save(); const n = next(); if (!n) { toast('В этом списке отвечено всё.'); history.back(); return; } x = n; s.draw(); s.body.scrollTop = 0; s.h.focus(); };
      s.body.append(el('div', 'row', el('small', 'g', x.g), state(x)), el('h3', 'tm', x.t), el('p', 'rule', x.d)); if (x.w) s.body.append(el('p', 'small', x.w));
      if (!q && was) s.body.append(el('p', 'note rep', I('info'), el('span', '', 'Текст изменился после твоего ответа. Прочитай ещё раз.')));
      s.body.append(el('label', 'f', 'Комментарий', t));
      const b = (k, c, n) => { const e = btn('b ' + c, () => set(k), n); e.setAttribute('aria-pressed', String(!!q && q.k === k)); return e; };
      s.foot.append(b('y', 'main wide', q && q.k === 'y' ? 'Дальше' : 'Одобряю'), el('div', 'two', b('f', '', 'Доработать'), b('n', 'no', 'Отклоняю')));
      if (q) s.foot.append(btn('link', () => { put(x); save(); s.draw(); }, 'Убрать ответ'));
    });
    return s;
  }
  // 1.1, 1.2, 1.3 → 1.1–1.3: whole runs in the order of the list
  const runs = l => { const out = []; for (const x of l) { const i = L.indexOf(x), r = out[out.length - 1]; if (r && r.i === i - 1 && r.g === x.g) { r.i = i; r.b = x.no; } else out.push({ i, g: x.g, a: x.no, b: x.no }); } return out.map(r => r.a === r.b ? r.a : `${r.a}–${r.b}`).join(', '); };
  function text(l) {
    const of = k => l.filter(x => said(x).k === k), c = x => said(x).c, line = x => `• ${x.no} ${x.t}${c(x) ? ': ' + c(x) : ''}`, part = (h, a) => a.length ? `\n${h} (${a.length})\n${a.map(line).join('\n')}\n` : '', yes = of('y'), left = T.wait(A());
    return `Команда «Капли 3D»: мои ответы по ролям и обязанностям.\n${yes.length ? `\nОДОБРЯЮ (${yes.length}): ${runs(yes)}\n` : ''}${part('ОДОБРЯЮ, НО УЧТИ', yes.filter(c))}${part('ДОРАБОТАТЬ', of('f'))}${part('ОТКЛОНЯЮ', of('n'))}${left.length ? `\nЕЩЁ НЕ ОТВЕТИЛ (${left.length}): ${runs(left)}\n` : '\nОтвечено всё.\n'}\nПо «доработать» и «отклоняю» покажи, было и стало. Ничего не заливай без моего «заливай».`;
  }
  async function send() { const l = fresh(), no = await KIT.toChat(text(l)); if (!no) return; l.forEach(x => { A()['t' + x.no].sent = no; }); save(); }

  const home = el('a', 'icon', I('back')); home.href = './'; home.setAttribute('aria-label', 'На главный экран');
  const seg = el('nav', 'seg two2'); [['rules.html', 'Проект и новости'], ['team.html', 'Команда']].forEach(([h, t]) => { const a = el('a', '', t); a.href = h; if (h === 'team.html') a.setAttribute('aria-current', 'page'); seg.append(a); });
  const q = el('input'), chips = el('div', 'chips wrap'), out = el('div', 'sqout'), bar = el('div', 'launch'); q.type = 'search'; q.id = 'q'; q.placeholder = 'Найти: экзамен, данные, 7.1'; q.setAttribute('aria-label', 'Найти пункт'); q.enterKeyHint = 'search'; chips.id = 'picks'; out.setAttribute('aria-live', 'polite'); bar.setAttribute('data-under', '');
  const row = (x, list) => { const b = btn('open sq1', () => show(x, list), el('span', 'no', x.no), el('span', 'g', el('b', '', x.t), el('small', '', x.d), state(x)), I('next')); b.dataset.t = x.no; return el('div', 'rw c-' + x.c, b); };
  const opened = new Set();
  function draw() {
    const wait = T.wait(A()), v = q.value.trim().toLowerCase(), F = { a: () => true, w: x => !said(x), f: x => said(x) && said(x).k !== 'y' };
    chips.replaceChildren(...[['a', `Все ${L.length}`], ['w', `Ждут тебя ${wait.length}`], ['f', `С правкой ${L.filter(F.f).length}`]].map(([k, t]) => { const b = btn('', () => { pick = k; q.value = ''; draw(); }, t); b.setAttribute('aria-pressed', String(pick === k && !v)); return b; }));
    const l = v ? /^[\dрк.]+$/i.test(v) && /\d/.test(v) ? L.filter(x => x.no.toLowerCase().startsWith(v)) : window.GUIDE.match(v, L.map(x => ({ x, t: x.t, w: x.g, d: x.d }))).map(y => y.x) : L.filter(F[pick]), gs = [...new Set(l.map(x => x.g))];
    chips.hidden = !wait.length && !L.some(F.f); if (chips.hidden) pick = 'a';
    out.replaceChildren(...(!v && pick === 'a' && T.date && !wait.length ? [el('p', 'note', I('yes'), el('span', '', `Действует с ${T.date}. Одобрены все ${L.length}.`))] : []), ...(l.length ? gs.map(g => {
      const a = l.filter(x => x.g === g), rest = L.filter(x => x.g === g && !said(x)), box = el('div', 'group', ...a.map(x => row(x, l))); let b; if (v || pick !== 'a') b = block(g, box); else { box.classList.add('in'); b = el('details', 'card fold c-' + a[0].c, el('summary', '', tile(a[0].i), el('span', 'g', el('b', '', g.replace(/^\d+\. /, '')), el('small', '', X.n3(a.length, 'пункт', 'пункта', 'пунктов'))), rest.length ? pill('Ждёт тебя: ' + rest.length, 'warn') : ''), box); b.dataset.g = g; b.open = opened.has(g); b.addEventListener('toggle', () => b.open ? opened.add(g) : opened.delete(g)); }
      if (!v && pick !== 'f' && rest.length) b.append(btn('b wide', () => { rest.forEach(x => put(x, 'y')); save(); toast(`Одобрено: ${rest.length}`, 'Вернуть', () => { rest.forEach(x => put(x)); save(); }); }, rest.length === L.filter(x => x.g === g).length ? 'Одобрить весь раздел' : `Одобрить остальные: ${rest.length}`));
      return b;
    }) : [el('p', 'note', I(v || pick === 'f' ? 'info' : 'yes'), el('span', '', v ? 'Такого пункта нет. Попробуй другое слово.' : pick === 'f' ? 'Правок пока нет.' : 'Ты ответил на всё.'))]));
    const n = fresh().length; bar.hidden = !n; document.body.classList.toggle('has-bar', !!n); bar.replaceChildren(el('span', '', el('b', '', `Ответов: ${n}`), el('small', '', 'Уйдут в чат одним текстом')), btn('b main', send, 'Отправить Claude'));
  }
  q.oninput = draw; $('app').append(el('div', 'top', home, el('h1', '', 'Правила'), ask('team')), seg, chips, q, out); document.body.append(bar); draw();
  addEventListener('storage', e => { if (e.key === X.K.r) { S = X.get(X.K.r); draw(); } });
}
