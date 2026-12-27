// The game for playdev.ru: a ZIP with index.html at the root. Made from the main game as it is in the current commit. Run: node playdev.mjs <empty folder> → <folder>/kapli-3d-playdev and .zip
// Sends nothing anywhere: the owner uploads the file himself. The code of the game is the same, different only: js/place.js (texts of the place, progress in its SDK, the sign-in is not kept),  no service worker (their page serves the files), fonts inside the build,
// the letter for a new password leads to the main address, no «install the app» hint. The base is the main one: after signing in it is the same account.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { ADDR, seen, unknown } from './addr.mjs'; import { newsOf } from './news-old.mjs'; import vm from 'node:vm';
const NEWS_FROM = '2.9.0';
if (!process.argv[2]) throw new Error('куда положить сборку?');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), SRC = path.join(ROOT, 'kapli-3d'), TO = path.resolve(process.argv[2]), OUT = path.join(TO, 'kapli-3d-playdev'), HOME = 'https://david0011115.github.io/qr-catalog-template/kapli-3d/';
if (execFileSync('git', ['status', '--porcelain', '--', 'kapli-3d'], { cwd: ROOT, encoding: 'utf8' })) throw new Error('сначала коммит: сборка делается из коммита');
mkdirSync(TO, { recursive: true }); rmSync(OUT, { recursive: true, force: true });
cpSync(SRC, OUT, { recursive: true, filter: f => !/^(sql|server|tests|tools|docs|sw\.js|tg\.html|manifest\.json|icon-512\.png|icon-maskable-512\.png)(\/|$)|\.md$/.test(path.relative(SRC, f)) });
const edit = (f, ...pairs) => { const p = path.join(OUT, f); let s = readFileSync(p, 'utf8'); for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(`${f}: «${a}» должно быть ровно один раз`); s = s.replace(a, () => b); } writeFileSync(p, s); };
// news before 2.9.0 stay out of this build (the owner, 25.12.2026); the main game keeps them until its players are warned
if (newsOf(path.join(OUT, 'js/game/08b-news.js')).at(-1).ver !== NEWS_FROM) console.log('Новости:', execFileSync('node', [path.join(path.dirname(fileURLToPath(import.meta.url)), 'news-cut.mjs'), OUT, NEWS_FROM], { encoding: 'utf8' }).trim());
// fonts: Google's style sheet asked as a modern browser, only Cyrillic and Latin; both fonts are free (SIL Open Font License)
const FONT = 'https://fonts.googleapis.com/css2?family=Russo+One&family=Golos+Text:wght@400;600&display=swap', get = (u, enc) => execFileSync('curl', ['-sSf', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', u], { encoding: enc, maxBuffer: 1e8 });
mkdirSync(path.join(OUT, 'fonts')); let css = '', n = 0;
for (const m of get(FONT, 'utf8').matchAll(/\/\* ([a-z-]+) \*\/\s*(@font-face \{[^}]+\})/g)) { if (!/^(cyrillic|latin)(-ext)?$/.test(m[1])) continue; const f = `f${++n}.woff2`; css += m[2].replace(/url\((https:[^)]+)\)/, (_, u) => { writeFileSync(path.join(OUT, 'fonts', f), get(u)); return `url(${f})`; }) + '\n'; }
if (n < 6) throw new Error('шрифты не скачались'); writeFileSync(path.join(OUT, 'fonts/fonts.css'), css); // full license texts must travel with the files: from the main game, or from the test one while the main game has none
{ const own = path.join(OUT, 'THIRD-PARTY.txt'), t = readFileSync(existsSync(own) ? own : path.join(ROOT, 'kapli-3d-test/THIRD-PARTY.txt'), 'utf8'), f = t.slice(t.indexOf('Шрифты / Fonts')); if (!/SIL OPEN FONT LICENSE Version 1\.1/.test(f) || t.split('Permission is hereby granted').length < 3) throw new Error('тексты лицензий неполные');
  writeFileSync(own, t); writeFileSync(path.join(OUT, 'fonts/LICENSE.txt'), f); const l = path.join(OUT, 'LICENSE.txt'), s = readFileSync(l, 'utf8'); if (!s.includes('THIRD-PARTY.txt')) writeFileSync(l, s.trimEnd() + '\nПолные тексты этих лицензий / Full texts of these licenses: THIRD-PARTY.txt\n'); }
edit('index.html', ['<link rel="manifest" href="manifest.json">\n', ''], ['<link rel="preconnect" href="https://fonts.googleapis.com">\n', ''], [`<link rel="stylesheet" href="${FONT}">`, '<link rel="stylesheet" href="fonts/fonts.css">']);
// the place: its own texts and the progress in its SDK instead of the file of our site. The same keys as ours, everything translated, otherwise the build stops
{ const HERE = path.dirname(fileURLToPath(import.meta.url)), own = path.join(OUT, 'js/place.js'), mine = path.join(HERE, 'places/playdev.js'); if (!existsSync(own)) throw new Error('в основной игре ещё нет подсказок площадки (js/place.js): сначала выпуск с ними');
  const place = f => { const w = { localStorage: { getItem: () => null, setItem() {} }, location: { reload() {} }, history: {}, setTimeout, addEventListener() {} }; w.window = w; vm.createContext(w); vm.runInContext(readFileSync(f, 'utf8'), w); return w.KAPLI_PLACE; }, a = place(own), b = place(mine);
  const shape = p => JSON.stringify([Object.keys(p.t).sort(), Object.keys(p.help).sort()]); if (shape(a) !== shape(b)) throw new Error('у площадки не все тексты: ' + shape(a) + ' и ' + shape(b));
  const said = [...readFileSync(mine, 'utf8').split('P.en = {')[0].matchAll(/'([^'\n]*[А-Яа-яЁё][^'\n]*)'/g)].map(m => m[1]).filter(t => !(t in b.en)); if (said.length) throw new Error('у площадки нет перевода: ' + said.join(' | '));
  cpSync(mine, own); edit('index.html', ['<script src="js/place.js"></script>', '<script src="/__playdev/sdk.js"></script>\n<script src="js/place.js"></script>']); }
// our own site names no other places until the owner says so; the policy of this build names the one it is made for
if (!readFileSync(path.join(OUT, 'privacy.html'), 'utf8').includes('PlayDev')) edit('privacy.html', [' на других игровых площадках.', ' на других игровых площадках, например PlayDev.']);
edit('js/app.js', ["if ('serviceWorker' in navigator) {", 'if (false) {   // PlayDev: their page serves the files, no copy of our own'], ['if (ios && !standalone) hint.hidden = false;', '']);
// the letter for a new password: gone since «Забыл пароль» became a request in the game
if (/redirectTo:/.test(readFileSync(path.join(OUT, 'js/game/14-net.js'), 'utf8'))) edit('js/game/14-net.js', ["redirectTo: location.href.split('#')[0]", `redirectTo: '${HOME}'`]);
if (/TEST_FLAG = true/.test(readFileSync(path.join(OUT, 'js/game/01-config.js'), 'utf8'))) throw new Error('включён тестовый режим');
// whose build it is and where it was given: the players never see it, but a copy found on another site tells where it was taken from. In the page and in the scripts, so one deleted line does not wipe it off
{ const day = new Date().toISOString().slice(0, 10), sha = execFileSync('git', ['rev-parse', '--short=10', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(), ver = readFileSync(path.join(OUT, 'js/app.js'), 'utf8').match(/APP_LABEL = '([^']+)'/)[1];
  const mark = `© 2026 HUGIN Studio · Капли 3D ${ver} · build for playdev.ru · ${day} · ${sha}`; edit('index.html', ['</head>', `<meta name="author" content="${mark}">\n</head>`]);
  for (const f of ['js/app.js', 'js/place.js', 'js/game/03-scene.js', 'js/game/07-round.js', 'js/game/14-net.js']) { const p = path.join(OUT, f), s = readFileSync(p, 'utf8'); writeFileSync(p, `${s.trimEnd()}\n/* ${mark} */\n`); } console.log('Метка сборки:', mark); }
// the parts of the game as one ready script: our loader fetches them one by one, and a browser refuses that to a page opened from a folder (the owner, 27.12.2026). The same text in the same order, the same line numbers;
// it starts as before, when the place is ready
{ const dir = path.join(OUT, 'js/game'), L = readFileSync(path.join(OUT, 'js/loader.js'), 'utf8'), names = JSON.parse(L.match(/const FILES = (\[[^\]]*\])/)[1].replace(/'/g, '"')), texts = names.map(f => readFileSync(path.join(dir, f), 'utf8'));
  let line = 2; const map = texts.map((t, i) => { const m = { file: names[i], from: line }; line += t.split('\n').length - 1; return m; });
  writeFileSync(path.join(OUT, 'js/kapli-game.js'), 'window.KAPLI_GAME = (function () {\n' + texts.join('') + '});\n'); rmSync(dir, { recursive: true });
  edit('js/loader.js', [L.match(/const FILES = \[[^\]]*\];/)[0], ''], [L.match(/Promise\.all\(\[Promise\.all[\s\S]*?from: line \}\);[^\n]*\n/)[0], `KAPLI_PLACE.ready.then(() => {\n    const map = ${JSON.stringify(map)};\n`],
    [L.match(/    const sc = [\s\S]*?appendChild\(sc\);\n/)[0], '    const go = window.KAPLI_GAME; delete window.KAPLI_GAME; try { go(); } catch (e) { setTimeout(() => { throw e; }); }\n'], [L.match(/\/\*[\s\S]*?\*\//)[0], '/* Капли 3D · starts the game (js/kapli-game.js, all its parts in one script) when the place is ready. KAPLI_MAP turns a line of kapli-game.js back into the part and its line */']);
  edit('index.html', ['<script src="js/loader.js"></script>', '<script src="js/kapli-game.js"></script>\n<script src="js/loader.js"></script>']); new vm.Script(readFileSync(path.join(OUT, 'js/loader.js'), 'utf8')); }
const files = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; }), all = files(OUT), miss = [];
const html = readFileSync(path.join(OUT, 'index.html'), 'utf8'); for (const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) if (m[1] !== '/__playdev/sdk.js' && !existsSync(path.join(OUT, m[1].split('?')[0]))) miss.push(m[1]); if (miss.length) throw new Error('нет файлов: ' + miss);
rmSync(OUT + '.zip', { force: true }); execFileSync('zip', ['-qr9X', OUT + '.zip', '.'], { cwd: OUT });
console.log(readFileSync(path.join(OUT, 'js/app.js'), 'utf8').match(/APP_LABEL = '([^']+)'/)[1], '· файлов', all.length, '· архив', (statSync(OUT + '.zip').size / 1048576).toFixed(1), 'МБ', OUT + '.zip');
// for the form in the Studio: only what the game itself calls. Links the player opens by hand (Telegram, our site), names inside SVG and font licenses are not calls;
// the server of the duo modes is not called while they are closed (raidDuo «Скоро») and is printed apart. A new address must be sorted here, otherwise the build stops
const l = seen(OUT), bad = unknown(OUT), of = w => l.filter(h => ADDR[h] && ADDR[h][0] === w).join(', '); console.log('Все адреса в файлах:', l.join(', '));
if (bad.length) throw new Error('новый адрес, реши в addr.mjs, обращается ли к нему игра: ' + bad.join(', ')); if (of('font')) throw new Error('шрифты должны лежать внутри сборки');
console.log('Адреса для Студии:', of('call')); if (of('duo')) console.log('Добавить, когда откроются режимы вдвоём:', of('duo'));
