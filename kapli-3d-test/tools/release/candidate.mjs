// The release at its own address, for the owner to try on a phone before the upload. Run in the branch of the release: node candidate.mjs <where the folder kapli-3d-next goes>
// The code of the game is the same file for file. Different only: the progress and the sign-in are kept apart from the main game on the same phone, its own cache, the name, closed to search engines.
// The base is the main one: after signing in it is the real account. The folder is put on main only for the time of the check and removed when the release is out.
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), SRC = path.join(ROOT, 'kapli-3d'), OUT = path.join(process.argv[2], 'kapli-3d-next'), P = 'kapli3dnext:';
const sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); if (execFileSync('git', ['status', '--porcelain', '--', 'kapli-3d'], { cwd: ROOT, encoding: 'utf8' })) throw new Error('сначала коммит: кандидат делается из коммита');
rmSync(OUT, { recursive: true, force: true }); cpSync(SRC, OUT, { recursive: true, filter: f => !/^(sql|server|tests|tools|docs)(\/|$)|\.md$/.test(path.relative(SRC, f)) });
const edit = (f, ...pairs) => { const p = path.join(OUT, f); let s = readFileSync(p, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(`${f}: нет «${a}»`); s = s.replaceAll(a, b); } writeFileSync(p, s); };
const KEEP = `<meta name="robots" content="noindex">\n<script>(function () { var P = '${P}', S = Storage.prototype, g = S.getItem, s = S.setItem, r = S.removeItem, k = S.key;
  S.getItem = function (x) { return g.call(this, P + x); }; S.setItem = function (x, v) { return s.call(this, P + x, v); }; S.removeItem = function (x) { return r.call(this, P + x); };
  S.clear = function () { var ks = []; for (var i = 0; i < this.length; i++) { var kk = k.call(this, i); if (kk && kk.indexOf(P) === 0) ks.push(kk); } for (var j = 0; j < ks.length; j++) r.call(this, ks[j]); };
  addEventListener('load', function () { var n = 0, t = setInterval(function () { var v = document.getElementById('appVer'); if (v) v.textContent += ' · кандидат ${sha}'; if (v || ++n > 60) clearInterval(t); }, 500); });
})();</script>\n`;
edit('index.html', ['<title>Капли 3D</title>', KEEP + '<title>Капли 3D · Кандидат</title>']);
edit('sw.js', ['kapli3d-', 'kapli3dnext-']); edit('manifest.json', ['"name": "Капли 3D"', '"name": "Капли 3D · Кандидат"'], ['"short_name": "Капли 3D"', '"short_name": "Кандидат"']);
const V = readFileSync(path.join(SRC, 'js/app.js'), 'utf8').match(/APP_LABEL = '([^']+)'/)[1];
console.log('Кандидат', sha, readFileSync(path.join(OUT, 'sw.js'), 'utf8').match(/kapli3dnext-v\d+/)[0], OUT);
console.log(`В kapli-admin/updates-data.js: cand: { rel: '…', ver: '${V}', sha: '${sha}', url: 'https://david0011115.github.io/qr-catalog-template/kapli-3d-next/', look: [что посмотреть, 4-6 пунктов] },`);
