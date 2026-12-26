// The addresses in the files of the game, for the forms of the places. Run: node addr.mjs [folder of the game or of a build]
// w: 'call' the game asks it itself; 'font' the same, only where the fonts are not inside the build; 'duo' asked only when the modes for two are open; 'open' the player opens it by hand;
// 'test' the test copy only; 'name' a name inside SVG or a library, nobody goes there. A new address must be sorted here: the checks and playdev.mjs stop on an unknown one.
import { readFileSync, readdirSync, statSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ADDR = {
  'kprkslsptcnxajdllwje.supabase.co': ['call', 'сервер игры: вход в аккаунт, облачное сохранение, рейтинг, чат и друзья'],
  'fonts.googleapis.com': ['font', 'шрифты Google: описание шрифтов'], 'fonts.gstatic.com': ['font', 'шрифты Google: сами файлы, их адрес приходит из описания'],
  'kapli-3d-online-test.mistari501.workers.dev': ['duo', 'сервер матчей для режимов вдвоём'],
  't.me': ['open', 'канал и поддержка в Telegram'], 'david0011115.github.io': ['open', 'наш сайт с игрой'],
  'kccwtpveezsrgwfnflhf.supabase.co': ['test', 'тестовая база'], 'www.w3.org': ['name', ''], 'localhost': ['name', ''], 'developer.mozilla.org': ['name', ''],
};
const files = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return /^(tools|tests|server|sql|docs|node_modules)$/.test(f) ? [] : statSync(p).isDirectory() ? files(p) : [p]; });
export const seen = dir => [...new Set(files(dir).filter(f => /\.(js|html|css)$/.test(f)).flatMap(f => [...readFileSync(f, 'utf8').matchAll(/(?:https?|wss?):\/\/([a-z0-9.-]+)/gi)].map(m => m[1].toLowerCase())))].sort();
export const unknown = dir => seen(dir).filter(h => !ADDR[h]);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../kapli-3d')), l = seen(dir), bad = unknown(dir), of = w => [...(w === 'font' && l.includes('fonts.googleapis.com') ? ['fonts.gstatic.com'] : []), ...l].filter(h => ADDR[h] && ADDR[h][0] === w).map(h => `  ${h}: ${ADDR[h][1]}`).sort();
  for (const [w, t] of [['call', 'Игра обращается сама:'], ['font', 'Шрифты (в сборке PlayDev они внутри, туда не писать):'], ['duo', 'Добавить, когда откроются режимы вдвоём:'], ['open', 'Открывает сам игрок, в список не нужно:'], ['test', 'Только тестовая копия:']]) if (of(w).length) console.log(t + '\n' + of(w).join('\n'));
  if (bad.length) { console.log('НОВЫЙ АДРЕС, реши, что это: ' + bad.join(', ')); process.exit(1); }
}
