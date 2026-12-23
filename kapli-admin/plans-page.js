'use strict';
{
  const { $, el, I, btn, pill, tile, block, link, sheet, ask, press, toChat } = KIT, G = window.PLANS.groups, REPO = 'https://github.com/David0011115/qr-catalog-template/blob/main/', n = g => g[3].length; let view = 'all';
  const V = [['all', 'Все', () => true], ['me', 'Ждут тебя', g => g[0] === 'you' || g[0] === 'pc'], ['idea', 'Идеи', g => g[0] === 'idea']], ACT = { you: 'Обсудить в чате', pc: 'Начать в чате', claude: 'Поручить Claude', idea: 'Обсудить в чате' };
  const open = (x, [k, name, c]) => sheet(x.t, s => {
    s.body.append(el('div', 'who c-' + c, tile(x.i, 1), el('div', 'g', el('b', '', x.s), el('small', '', name)), x.tag ? pill(x.tag, x.k) : ''), block('Что это', el('p', '', x.d)));
    if (x.next) s.body.append(block('Что дальше', el('p', 'quote c-' + c, x.next)));
    s.body.append(block('Что уйдёт в чат', x.opt ? el('p', 'small', 'Нажми на вариант, и он скопируется.') : el('p', 'said', x.say), el('p', 'small', 'Текст скопируется и откроется чат. Вставь его и отправь.'))); if (x.f) s.body.append(link('Подробности в файле', REPO + x.f));
    if (x.opt) { const d = el('div', 'three'); x.opt.forEach(([t, say]) => d.append(btn('b', () => toChat(say), t))); s.foot.append(d); } else s.foot.append(btn('b main wide', () => toChat(x.say), ACT[k]));
  });
  const row = (x, g) => { const r = el('div', 'rw c-' + g[2], btn('open', () => open(x, g), tile(x.i), el('span', 'g', el('b', '', x.t), el('small', '', x.s)), x.tag ? pill(x.tag, x.k) : '')); if (g[0] === 'claude') { const b = btn('b s', () => toChat(x.say), 'Поручить'); b.setAttribute('aria-label', 'Поручить Claude: ' + x.t); r.append(b); } return r; };
  function draw() {
    const back = el('a', 'icon', I('back')); back.href = './'; back.setAttribute('aria-label', 'Назад'); const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Показать');
    V.forEach(([k, t, f]) => seg.append(press(btn('', () => { view = k; draw(); $('app').querySelector('.seg [aria-pressed=true]').focus(); }, t, ' ', el('b', '', G.filter(f).reduce((a, g) => a + n(g), 0))), view === k)));
    $('app').replaceChildren(el('div', 'top', back, el('h1', '', 'Планы'), ask('plans')), seg);
    G.filter(V.find(v => v[0] === view)[2]).forEach(g => { if (n(g)) $('app').append(el('h3', 'day', g[1]), el('div', 'group', ...g[3].map(x => row(x, g)))); });
    $('app').append(el('p', 'small foot-note', `Обновлено ${window.PLANS.date}. Чтобы добавить или убрать, напиши Claude в чат.`));
  }
  draw();
}
