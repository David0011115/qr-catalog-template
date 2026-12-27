// Полные тексты новостей игры для HUGIN ID («Обновления», «История», «Выпуски»). Запуск: node news-old.mjs → kapli-admin/news-old.js, руками его не править. Запускать после каждого выпуска, пока новость ещё в игре.
// Берёт новости основной игры и добавляет к уже сохранённым: то, что из игры убрали, здесь остаётся. Промокоды не переносятся: файл открытый.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), OUT = path.join(ROOT, 'kapli-admin/news-old.js');
export const newsOf = f => { const s = readFileSync(f, 'utf8'), a = s.indexOf('const NEWS = ['), z = s.indexOf('\n  ];', a); if (a < 0 || z < 0) throw new Error('не нашёл список новостей: ' + f); return new Function('return ' + s.slice(a + 13, z + 4))(); };
export const clean = t => { const s = String(t || '').replace(/(промокод\s+<b>)[^<]+/gi, '$1(код здесь не пишем)').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/(промокод\s+)[A-ZА-ЯЁ][A-ZА-ЯЁ0-9]{3,}/g, '$1(код здесь не пишем)').trim(), bad = s.match(/(^|[^A-Za-zА-Яа-яЁё0-9])(?!HUGIN)[A-ZА-ЯЁ]{4,}[A-ZА-ЯЁ0-9]*(?![a-zа-яё])/); if (bad) throw new Error('похоже на промокод, посмотри сам: новость «' + s.slice(0, 40) + '…»'); return s; };
const points = h => [...String(h || '').matchAll(/<(li|p)>([\s\S]*?)<\/\1>/g)].map(m => clean(m[2]));
export const pack = n => ({ id: n.id, v: n.ver, d: n.date, t: clean(n.title), k: n.kind || 'update', ...(n.lead ? { l: clean(n.lead) } : {}), i: (n.items || []).map(clean), ...(n.cards ? { c: n.cards.map(c => [clean(c.t), clean(c.l), points(c.b)]) } : {}) });
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const had = existsSync(OUT) ? new Function('window', readFileSync(OUT, 'utf8') + ';return window.NEWSOLD')({}) : [], now = newsOf(path.join(ROOT, 'kapli-3d/js/game/08b-news.js')).map(pack), ids = new Set(now.map(n => n.id));
  const all = [...now, ...had.filter(n => !ids.has(n.id))].sort((a, b) => b.id - a.id);
  writeFileSync(OUT, '// Полные тексты новостей игры, без промокодов. Собирает kapli-3d-test/tools/release/news-old.mjs, руками не править.\nwindow.NEWSOLD = [\n' + all.map(n => '  ' + JSON.stringify(n)).join(',\n') + '\n];\n'); console.log('новостей', all.length, '· от', all.at(-1).v, 'до', all[0].v);
}
