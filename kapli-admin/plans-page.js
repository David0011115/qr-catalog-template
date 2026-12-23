'use strict';
{
  const { $, el, I, btn, pill, tile, block, link, sheet, ask } = KIT, G = window.PLANS.groups, REPO = 'https://github.com/David0011115/qr-catalog-template/blob/main/'; let view = 'Все';
  const open = (x, c, group) => sheet(x.t, s => {
    s.body.append(el('div', 'who c-' + c, tile(x.i, 1), el('div', 'g', el('b', '', x.s), el('small', '', group)), x.tag ? pill(x.tag, x.k) : ''), block('Что это', el('p', '', x.d)));
    if (x.next) s.body.append(block('Что дальше', el('p', 'quote c-' + c, x.next))); if (x.f) s.body.append(link('Подробности в файле', REPO + x.f));
  });
  function draw() {
    const back = el('a', 'icon', I('back')); back.href = './'; back.setAttribute('aria-label', 'Назад'); const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Показать');
    ['Все', ...G.map(g => g[0])].forEach(n => { const b = btn('', () => { view = n; draw(); $('app').querySelector('.seg [aria-pressed=true]').focus(); }, n); b.setAttribute('aria-pressed', view === n); seg.append(b); });
    $('app').replaceChildren(el('div', 'top', back, el('h1', '', 'Планы'), ask('plans')), seg);
    G.filter(g => view === 'Все' || view === g[0]).forEach(([, name, c, items]) => { const d = el('div', 'grid'); items.forEach(x => d.append(el('div', 'cell c-' + c, btn('open', () => open(x, c, name), tile(x.i), el('b', '', x.t), el('small', '', x.s), x.tag ? pill(x.tag, x.k) : '')))); $('app').append(el('h3', 'day', `${name}, ${items.length}`), d); });
    $('app').append(el('p', 'small foot-note', `Обновлено ${window.PLANS.date}. Чтобы добавить или убрать, напиши Claude в чат.`));
  }
  draw();
}
