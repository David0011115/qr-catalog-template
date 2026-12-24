// The repairs a release needs because some section stayed in the test game. carry.py starts it after every carrying, so a release put together again has them again.
// Found on the trial build of 2.8.0 (24.12.2026): the carried windows used names which only the sections left out declare, and the game broke in the personal messages, in the battle and in Settings.
// Run by hand: node mend.mjs <folder of the main game> [<folder of the present version>]. It only adds what is missing: a name already declared (its section came with the release, or it was repaired by hand) is left alone.
// A name without a repair here stays broken on purpose: names.mjs then turns the check «Нет обращений к тому, чего в выпуске нет» red. Write its repair here, not into the release.
import { readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [dir, old] = process.argv.slice(2), HERE = path.dirname(fileURLToPath(import.meta.url)), mark = 'left out of this release (tools/release/mend.mjs)';
const NAMES = {
  // the English language: numbers and dates of the battle and of the windows
  KAPLI_LOC: { file: 'js/game/01-config.js', put: `  const KAPLI_LOC = 'ru-RU';   // the languages are ${mark}\n` },
  // the moderation: official messages of the Arbiter among the personal ones
  system: { file: 'js/game/01-config.js', put: `  const system = false;   // the official messages are ${mark}\n` },
  // the English language: the translator, in the game and in app.js (Settings, the line of a new version)
  T: { file: 'js/app.js', put: `const T = (s, p) => s.replace(/\\{(\\w+)\\}/g, (m, k) => p && k in p ? p[k] : m);   // the languages are ${mark}\n` },
};
let out = ''; try { out = execFileSync('node', [path.join(HERE, 'names.mjs'), dir, ...(old ? [old] : [])], { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || ''); }
const lost = [...out.matchAll(/([\w$]+) \([^)]*\)/g)].map(m => m[1]), done = lost.filter(n => NAMES[n]);
for (const n of done) { const f = path.join(dir, NAMES[n].file), s = readFileSync(f, 'utf8'), at = NAMES[n].file.endsWith('01-config.js') ? s.indexOf('\n') + 1 : 0; writeFileSync(f, s.slice(0, at) + NAMES[n].put + s.slice(at)); }
// words about a thing which another section has moved: [file, the old words, the new ones, only when this is in index.html]
const WORDS = [['js/game/08-menus.js', 'Задания под кнопкой «Играть» и задания недели дают монеты и сундуки.', 'Плитка «Цели» в меню: задания на день и на неделю дают монеты и сундуки.', 'id="goalsBtn"']], page = readFileSync(path.join(dir, 'index.html'), 'utf8');
for (const [f, a, b, on] of WORDS) { const p = path.join(dir, f), s = readFileSync(p, 'utf8'); if (page.includes(on) && s.includes(a)) { writeFileSync(p, s.replaceAll(a, b)); done.push('текст «' + b.slice(0, 24) + '…»'); } }
console.log(done.length ? 'ПОЧИНЕНО ' + done.join(', ') : 'чинить нечего'); const rest = lost.filter(n => !NAMES[n]); if (rest.length) console.log('ОСТАЛОСЬ ' + rest.join(', '));
