// Everything a machine can check before a release, in one go. GitHub runs it after every upload to main (.github/workflows/kapli-checks.yml)
// and keeps the result in the branch kapli-checks, «Капли Админ» shows it. By hand: NODE_PATH=$(npm root -g) node gates.mjs [result.json]
// Before that once: npm i in tools/i18n and tools/theme. A new check: one more line in LIST. t and why are read by the owner: plain Russian, short.
// ok true | false | null: null means the check itself could not run, so nobody takes it for a passed one.
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..'), TEST = 'kapli-3d-test', MAIN = 'kapli-3d', HUB = 'kapli-admin';
const read = f => readFileSync(path.join(ROOT, f), 'utf8'), git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const walk = (d, re) => readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.name === 'node_modules' ? [] : e.isDirectory() ? walk(`${d}/${e.name}`, re) : re.test(e.name) ? [`${d}/${e.name}`] : []);
const build = (read(`${TEST}/sw.js`).match(/kapli3dtest-v(\d+)/) || [])[1];
const some = (a, n = 3) => a.slice(0, n).join('; ') + (a.length > n ? ` и ещё ${a.length - n}` : '');
class Skip extends Error {}
// what the numbers of the builds are compared with, always a commit from the history of this one (a trial branch does not count): BEFORE is the commit which was on main before this upload
let base = ''; for (const f of [() => JSON.parse(git('show', 'origin/kapli-checks:checks.json')).base, () => process.env.BEFORE, () => git('rev-parse', 'origin/main')]) try { if (!base) { const c = f(); const h = c && git('rev-parse', '--verify', '-q', c + '^{commit}'); if (h) { git('merge-base', '--is-ancestor', h, 'HEAD'); base = h; } } } catch (e) {}
// a program from the repository: {code, out}
const run = (cmd, args, cwd = '.', sec = 300) => new Promise((ok, no) => { let out = ''; const p = spawn(cmd, args, { cwd: path.join(ROOT, cwd), env: process.env }), t = setTimeout(() => { p.kill('SIGKILL'); no(new Skip('слишком долго')); }, sec * 1000); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('error', e => { clearTimeout(t); no(new Skip(e.message)); }); p.on('close', code => { clearTimeout(t); if (/Cannot find module|Cannot find package|Executable doesn't exist/.test(out)) no(new Skip('не хватает программы для проверки')); else ok({ code, out }); }); });
const line = (out, re) => (out.split('\n').find(l => re.test(l)) || '').trim();

const files = d => JSON.parse(read(`${d}/js/loader.js`).match(/const FILES = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const game = (dir) => async () => { const { code, out } = await run('node', [path.join(HERE, 'start.js'), dir], '.', 120); return code ? line(out, /ОШИБКИ/).replace('ОШИБКИ: ', '') || 'игра не открылась' : ''; };

// → '' passed, a text: what is wrong
const LIST = [
  ['Код обеих игр цел', () => {
    const bad = []; for (const d of [TEST, MAIN]) { try { new vm.Script('(function () {\n' + files(d).map(f => read(`${d}/js/game/${f}`)).join('') + '})();\n'); } catch (e) { bad.push(`${d}: ${e.message}`); } }
    for (const f of [...walk(`${TEST}/js`, /\.js$/).filter(f => !f.includes('/js/game/')), ...walk(HUB, /\.js$/)]) try { new vm.Script(read(f)); } catch (e) { bad.push(`${f}: ${e.message}`); } return some(bad);
  }],
  ['Тестовый режим в основной выключен', async () => { const { code } = await run('node', ['--test', 'tests/release-guard.test.js'], MAIN); return code ? 'в основной игре включён тестовый режим или тестовая панель' : ''; }],
  ['Тесты режимов и правил боя', async () => { const { code, out } = await run('node', ['--test', ...walk(`${MAIN}/tests`, /\.test\.js$/).map(f => path.relative(MAIN, f))], MAIN); return code ? `не прошло: ${(out.match(/# fail (\d+)/) || [])[1] || '?'} из ${(out.match(/# tests (\d+)/) || [])[1] || '?'}. ${line(out, /^not ok/).replace(/^not ok \d+ - /, '')}` : ''; }],
  ['Тестовая игра открывается, бой начинается', game(TEST)],
  ['Основная игра открывается, бой начинается', game(MAIN)],
  ['Старые сохранения открываются без потерь', async () => { const { code, out } = await run('node', [path.join(HERE, 'saves.js')], '.', 150); return code ? line(out, /ПОТЕРИ|ERR|Error/) || 'сохранение не открылось' : ''; }],
  ['Тексты и карточки предметов переведены', async () => { const a = await run('node', ['check.js'], `${TEST}/tools/i18n`), b = await run('node', ['check-cards.js'], `${TEST}/tools/i18n`, 420); return a.code ? line(a.out, /without a translation/).replace(/(\w+): (\d+) without a translation/, 'без перевода строк: $2 ($1)') || 'есть строки без перевода' : b.code || !/every item card translated/.test(b.out) ? 'есть карточки предметов без перевода' : ''; }],
  ['Спокойная тема собрана', async () => { const { code } = await run('node', ['build.js', '--check'], `${TEST}/tools/theme`); return code ? 'после правки оформления тему не пересобрали' : ''; }],
  // every request of the test game to the base: the main game already has it, or there is an SQL file for it
  ['Для запросов к базе есть файлы SQL', () => {
    const names = d => new Set(walk(`${d}/js`, /\.js$/).flatMap(f => [...read(f).matchAll(/'(kapli_[a-z0-9_]+)'/g)].map(m => m[1]))), old = names(MAIN), sql = [...walk(`${MAIN}/sql`, /\.sql$/), ...walk(`${TEST}/sql`, /\.sql$/)].map(read).join('\n');
    const bad = [...names(TEST)].filter(n => !old.has(n) && !new RegExp(`\\b${n}\\b`).test(sql)); return bad.length ? 'нет файла для ' + some(bad) : '';
  }],
  // the main base itself: only asked whether the names are there, nothing is run or written (base.mjs)
  ['Всё, что просит основная игра, есть в основной базе', async () => {
    const { code, out } = await run('node', [path.join(HERE, 'base.mjs')], '.', 90), g = k => line(out, new RegExp('^' + k)).replace(k, '').trim(); if (code === 2) throw new Skip(g('НЕ ВЫШЛО')); if (code) return 'нет в базе: ' + (g('НЕТ') || 'проверка не ответила');
    const later = parseInt(g('ПОЗЖЕ')); return { s: `Найдено всё: ${g('ВСЕГО')}.${later ? ` Ещё ${later} понадобятся модерации и покупкам, их SQL в основной базе не запускали.` : ''}` };
  }],
  // since the last passed check of this kind (or the upload before): a folder has changed, its number has not
  ['Версия и номера сборок подняты', () => {
    if (!base) throw new Skip('не с чем сравнить'); const bad = [];
    for (const [d, n] of [[TEST, 'тестовая игра'], [MAIN, 'основная игра'], [HUB, '«Капли Админ»'], ['kapli-admin-test', 'панель модерации']]) {
      const num = t => (t.match(/CACHE\s*=\s*["'][a-z0-9]+-v(\d+)/) || [])[1], late = git('diff', '--name-only', base, 'HEAD', '--', d).split('\n').filter(f => f && !/\/(tools|sql|tests|server|docs)\/|\.md$/.test(f));
      if (late.length && num(git('show', `${base}:${d}/sw.js`)) === num(read(`${d}/sw.js`))) bad.push(n + ' изменена, номер прежний');
      // every upload to the main game, a small mend too, has its own version
      if (d === MAIN) { const ver = t => (t.match(/APP_LABEL = '([\d.]+)'/) || [])[1], v = ver(read(`${MAIN}/js/app.js`)), w = {}; w.window = w; vm.createContext(w); vm.runInContext(read(`${HUB}/updates-data.js`), w); if (late.length && ver(git('show', `${base}:${MAIN}/js/app.js`)) === v) bad.push(`основная игра изменена, версия прежняя (${v})`); if (w.UPDATES.archive[0].ver !== v) bad.push(`в основной игре версия ${v}, а в «Архиве» ${w.UPDATES.archive[0].ver}`); }
    } if (!bad.length) base = git('rev-parse', 'HEAD'); return some(bad);
  }],
  ['Списки «Капли Админ» без ошибок', () => {
    const w = {}; w.window = w; vm.createContext(w); for (const f of ['updates-data.js', 'plans.js', 'about.js', 'log.js']) vm.runInContext(read(`${HUB}/${f}`), w); const U = w.UPDATES, ids = U.items.map(x => x.id), bad = [], no = (c, t) => { if (c) bad.push(t); };
    no(String(U.build) !== build, `список для сборки ${U.build}, а в тесте ${build}`); no(new Set(ids).size !== ids.length, 'два раздела с одним id');
    no(!w.LOG.some(e => e.b === U.build), `в журнале нет записи о сборке ${U.build}`); for (const e of w.LOG) no(!e.d || !e.t || !(e.n || e.f) || (e.in && !ids.includes(e.in) && !U.archive.some(a => (a.items || []).includes(e.in))), `журнал: неверная запись «${e.t || e.b}»`);
    for (const x of U.items) { const n = (x.look || []).length; no(x.st === 'test' && !n, `«${x.t}»: нечего смотреть`); no([...(x.need || []), ...(x.pair || []).map(p => p.id)].some(i => !ids.includes(i) && !U.archive.some(r => (r.out || []).includes(i))), `«${x.t}»: связан с разделом, которого нет`); no(x.rel && !U.queue.some(q => q.id === x.rel), `«${x.t}»: нет такого выпуска`); no(!w.ABOUT[x.id], `«${x.t}»: нет описания`); for (const c of x.ch || []) no(c.b > U.build || !c.t || (c.i || []).some(i => i >= n), `«${x.t}»: неверная запись об изменении`); for (const q of x.sqls || []) no(q.p && !existsSync(path.join(ROOT, q.p)), `«${x.t}»: нет файла ${q.f}`); }
    for (const f of [`${HUB}/sw.js`, `${TEST}/sw.js`]) for (const u of JSON.parse(read(f).match(/const CORE = (\[[^\]]*\])/)[1])) no(u !== './' && !existsSync(path.join(ROOT, path.dirname(f), u.split('?')[0])), `${path.dirname(f)}: нет файла ${u}`);
    no(walk(HUB, /\.(js|html)$/).some(f => /eyJ[\w-]{20,}\.|sb_secret_|[\w.]+@(gmail|mail|yandex)\./.test(read(f))), 'в открытом списке ключ или почта'); return some(bad);
  }],
];

// three at a time: the heavy ones open a browser
const out = new Array(LIST.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < LIST.length) { const i = next++, [t, f] = LIST[i], from = Date.now(); try { const why = await f(); out[i] = why && why.s ? { t, ok: true, s: why.s } : why ? { t, ok: false, why: why.slice(0, 240) } : { t, ok: true }; } catch (e) { out[i] = { t, ok: null, why: e instanceof Skip ? e.message : 'проверка сломалась: ' + String(e.message).split('\n')[0].slice(0, 120) }; } console.log(out[i].ok === true ? 'ok  ' : out[i].ok === false ? 'BAD ' : 'skip', t, `${((Date.now() - from) / 1000).toFixed(0)}s`, out[i].why || out[i].s || ''); } }));
const res = { at: new Date().toISOString(), run: process.env.GITHUB_RUN_ID, build, sha: git('rev-parse', '--short', 'HEAD'), base, list: out };
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(res, null, 1) + '\n');
process.exitCode = out.some(q => q.ok === false) ? 1 : 0;
