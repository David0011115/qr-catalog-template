// Does the main game use a name that is declared nowhere? After sections are carried into a release this is the first thing to break: the game opens, and one window dies.
// Run: node names.mjs <folder> [<folder of the present version>]   Names that the present version has the same way are not counted. Needs eslint (npm i -g eslint).
import { readFileSync, existsSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const { Linter } = createRequire(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim() + '/eslint/')('eslint'), [dir, old] = process.argv.slice(2);
const WEB = new Set('KAPLI_PLACE kapliReload removeEventListener KeyboardEvent location window screen devicePixelRatio localStorage sessionStorage getComputedStyle document requestAnimationFrame cancelAnimationFrame innerWidth innerHeight addEventListener matchMedia customElements HTMLElement HTMLDialogElement MutationObserver ResizeObserver IntersectionObserver CSS OfflineAudioContext prompt confirm alert Path2D Image RTCPeerConnection THREE KapliErr KapliEmo APP_LABEL T openDuoLobby'.split(' ')); // the browser's names and what the game's other files put on window
const free = d => {
  const i18n = existsSync(d + '/js/i18n.js');
  const files = JSON.parse(readFileSync(d + '/js/loader.js', 'utf8').match(/const FILES = (\[[^\]]*\])/)[1].replace(/'/g, '"')), at = []; let src = '(function () {\n';
  for (const f of files) { at.push([f, src.split('\n').length]); src += readFileSync(`${d}/js/game/${f}`, 'utf8'); } src += '})();\n'; const out = new Map();
  const scan = (code, place) => { for (const m of new Linter().verify(code, [{ languageOptions: { ecmaVersion: 2024, sourceType: 'script' }, rules: { 'no-undef': 'error' } }])) { const n = (m.message.match(/^'(.+)' is not defined/) || [])[1]; if (!n) out.set('ошибка кода: ' + m.message.slice(0, 60), place(m.line)); else if (!(n in globalThis) && (!WEB.has(n) || (n === 'T' && !i18n)) && !out.has(n)) out.set(n, place(m.line)); } };
  scan(src, l => { const w = at.findLast(q => q[1] <= l); return w ? `${w[0]}:${l - w[1] + 1}` : '?'; }); scan(readFileSync(d + '/js/app.js', 'utf8'), l => 'app.js:' + l); return out;
};
const was = old ? free(old) : new Map(), bad = [...free(dir)].filter(([n]) => !was.has(n)); console.log(bad.length ? 'НЕТ ' + bad.map(([n, p]) => `${n} (${p})`).join(', ') : 'OK'); process.exitCode = bad.length ? 1 : 0;
