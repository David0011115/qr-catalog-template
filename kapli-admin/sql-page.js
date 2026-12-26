'use strict';
// «Файлы SQL»: what every file is, where it is and may it be run again. The words come from the files themselves (sql-data.js is gathered by sql-cards.mjs),
// the marks of the bases from the branch kapli-checks (sql.json). What to run now lives only in «Обновления» → «SQL за ПК», here is just a link.
{
  const { $, el, I, btn, pill, tile, block, sheet, ask } = KIT, S0 = window.SQLS, U = window.UPDATES, X = window.STATE, REPO = 'https://github.com/David0011115/qr-catalog-template/blob/main/', HOW = { base: 'по базе', rec: 'по записи', none: 'не проверить' }, NAME = { t: 'Тестовая', m: 'Основная' };
  let list = S0.list, at = 0, asked = false, ok = { t: false, m: false }, pick = '', open = new Set();
  // the files which wait in the sections of «Обновления»
  const wait = new Map(U.items.flatMap(x => (x.sqls || []).filter(q => q.p && (q.t === 'no' || q.m === 'no')).map(q => [q.p, x]))), num = x => x.f.match(/^\d+/)[0], here = (x, k) => ['y', 'part'].includes(x.b[k].v), queued = x => x.b.t.v === 'n' && x.b.m.v === 'n' && wait.has(x.p);
  // one mark of a base: green only when the base itself has answered
  const mark = (x, k, full) => { const b = x.b[k], n = NAME[k]; if (b.v === 'q') return pill(`${full ? '' : n + ': '}${full ? 'Не проверить' : 'не проверить'}`, ''); if (b.v === 'own') return full ? pill('Там своё', '') : ''; if (b.v === 'n') return full ? pill(`Нет, ${HOW[b.h]}`, '') : ''; return pill(`${full ? (b.v === 'part' ? 'Часть' : 'Есть') + ', ' : n + ': ' + (b.v === 'part' ? 'часть, ' : '')}${HOW[b.h]}`, b.h === 'base' && b.v === 'y' ? 'good' : ''); };
  const again = x => x.k === 'не запускать' ? pill('Не запускать', 'bad') : x.again === 0 ? pill('Повторно не запускать', 'bad') : '';
  const why = x => [x.why, x.later && `${x.why ? '' : 'вернёт старую версию, '}после него ${x.later.length > 1 ? 'вышли файлы' : 'вышел файл'} ${x.later.join(', ')}`].filter(Boolean).join('; ');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1), topic = x => S0.topics.find(t => t[0] === x.g) || S0.topics[0];
  function show(x) {
    sheet(x.r, s => {
      const [, i, c] = topic(x), base = k => { const b = x.b[k]; return el('li', '', el('span', 'g', el('b', '', NAME[k] + ' база'), el('small', '', b.v === 'own' ? 'Есть своё с тем же именем, этот файл там не запускали' : b.h === 'base' ? 'Ответила сама база' : b.h === 'rec' ? 'База такое не показывает, отметил Claude' : 'База не показывает, и записи об этом нет')), mark(x, k, 1)); };
      s.body.append(el('div', 'who c-' + c, tile(i, 1), el('div', 'g', el('b', '', `Файл ${num(x)}${x.fs ? `, частей ${x.fs.length}` : ''}`), el('small', '', x.g))),
        x.k === 'не запускать' || x.again === 0 ? el('p', 'note bad', I('flag'), el('span', '', el('b', '', x.k === 'не запускать' ? 'Не запускать. ' : 'Повторно не запускать. '), cap(why(x)) + '.')) : '',
        block('Что делает', el('p', '', x.d)), block('Где используется', el('p', '', x.u)), block('В базах', el('ul', 'rows bases', base('t'), base('m'))),
        block('Перед запуском', el('ul', 'rows bases', el('li', '', el('span', 'g', el('b', '', 'Повторный запуск')), x.again ? pill('Безопасен', 'good') : pill(x.again === 0 ? 'Нельзя' : 'Неизвестно', 'bad')), el('li', '', el('span', 'g', el('b', '', 'Обратим'), x.left ? el('small', '', cap(x.left)) : ''), pill(cap(x.rev || 'неизвестно'), x.rev === 'да' ? 'good' : x.rev === 'нет' ? 'bad' : 'warn')))), x.x ? el('p', 'note', I('info'), el('span', '', x.x)) : '');
      const w = wait.get(x.p); if (w) { const a = el('a', 'b wide main', 'Открыть «SQL за ПК»'); a.href = 'updates.html#sql'; s.body.append(el('p', 'note', I('clock'), el('span', '', `Нужен разделу «${w.t}». Что и когда запускать, написано во вкладке «Сервер».`))); s.foot.append(a); }
      s.foot.append(KIT.link('Открыть файл на GitHub', REPO + x.p, 'wide'));
    });
  }
  const row = x => el('div', 'rw c-' + topic(x)[2], btn('open sq1', () => show(x), el('span', 'no', num(x)), el('span', 'g', el('b', '', x.r), el('small', '', x.d), el('span', 'mk1 in', again(x), x.k === 'проверка' ? pill('Проверка', '') : '', mark(x, 't'), mark(x, 'm'), queued(x) ? pill('Ещё не запускали', '') : '')), I('next')));
  const PICK = [['', 'Все', () => true], ['m', 'В основной', x => here(x, 'm')], ['t', 'В тестовой', x => here(x, 't')], ['no', 'Повторно нельзя', x => x.again === 0], ['wait', 'Не запускали', queued]];
  const home = el('a', 'icon', I('back')); home.href = './'; home.setAttribute('aria-label', 'На главный экран'); const q = el('input'); q.type = 'search'; q.id = 'q'; q.placeholder = 'Найти: кошелёк, чат, 12'; q.setAttribute('aria-label', 'Найти файл'); q.enterKeyHint = 'search';
  const chips = el('div', 'chips wrap'), out = el('div', 'sqout'), when = el('p', 'note'); chips.id = 'picks'; out.setAttribute('aria-live', 'polite');
  function draw() {
    chips.replaceChildren(...PICK.map(([k, t, f]) => { const b = btn('', () => { pick = k; draw(); }, `${t} ${list.filter(f).length}`); b.setAttribute('aria-pressed', String(pick === k)); return b; }));
    const live = ok.t || ok.m; when.className = 'note' + (live || !asked ? '' : ' rep'); when.replaceChildren(I(live ? 'yes' : 'info'), el('span', '', !asked ? 'Спрашиваю, что ответила база…' : live ? `База ответила ${X.day(at)}.${ok.t && ok.m ? '' : ` Молчит ${ok.t ? 'основная' : 'тестовая'}, её метки по записям.`}` : 'Ответа базы сейчас нет, все метки по записям.'));
    const v = q.value.trim(), f = PICK.find(p => p[0] === pick)[2], base = list.filter(f), found = v ? /^\d+$/.test(v) ? base.filter(x => +num(x) === +v || num(x).startsWith(v)) : window.GUIDE.match(v, base.map(x => ({ x, t: x.r, w: x.g + ' ' + x.f.replace(/-/g, ' '), d: x.d + ' ' + x.u }))).map(y => y.x) : base;
    if (v || pick) return out.replaceChildren(found.length ? el('div', 'group', ...found.map(row)) : el('p', 'note', I('info'), el('span', '', 'Такого файла нет. Попробуй другое слово.')));
    out.replaceChildren(...S0.topics.map(([t, i, c]) => { const l = list.filter(x => x.g === t); if (!l.length) return ''; const no = l.filter(x => x.again === 0).length, d = el('details', 'card sqg c-' + c, el('summary', '', tile(i), el('span', 'g', el('b', '', t), el('small', '', `${X.n3(l.length, 'файл', 'файла', 'файлов')}${no ? `, повторно нельзя: ${no}` : ''}`))), el('div', '', ...l.map(row))); d.open = open.has(t); d.addEventListener('toggle', () => open[d.open ? 'add' : 'delete'](t)); return d; }));
  }
  q.oninput = draw; $('app').append(el('div', 'top', home, el('h1', '', 'Файлы SQL'), ask('sqls')), q, chips, when, out); draw();
  window.CHECKS.load('sql').then(d => { asked = true; if (d && d.ok && d.list.every(x => x.f && x.b && x.b.t && x.b.m)) { list = d.list; at = Date.parse(d.at) || 0; ok = d.ok; } draw(); });
}
