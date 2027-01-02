// Everything a machine can check before a release, in one go. GitHub runs it after every upload to main (.github/workflows/kapli-checks.yml)
// and keeps the result in the branch kapli-checks, HUGIN ID shows it. By hand: NODE_PATH=$(npm root -g) node gates.mjs [result.json]
// Before that once: npm i in tools/i18n and tools/theme. A new check: one more line in LIST. t and why are read by the owner: plain Russian, short.
// In a release branch (kapli-3d-test/tools/release/release.json is there) kapli-3d is the release put together from the chosen sections: then RELEASE is run instead of LIST
// and the result goes to release.json of the branch kapli-checks. LIST is about the test game as a whole and the main game as the players have it now, not about a release.
// A line of LIST with a third value 1 is about the records of HUGIN ID, not about a game: warn, shown to the owner, never holds a release.
// ok true | false | null: null means the check itself could not run, so nobody takes it for a passed one.
import { check as panelMain } from './panel-main.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { journal, plans, twins } from './plans.mjs';
import { ADDR, seen, unknown } from './addr.mjs'; import { facts } from './sql-facts.mjs'; import { check as sqlCards } from './sql-cards.mjs'; import { print, record } from './before.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..'), TEST = 'kapli-3d-test', MAIN = 'kapli-3d', HUB = 'kapli-admin';
const read = f => readFileSync(path.join(ROOT, f), 'utf8'), git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const walk = (d, re) => readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.name === 'node_modules' ? [] : e.isDirectory() ? walk(`${d}/${e.name}`, re) : re.test(e.name) ? [`${d}/${e.name}`] : []);
const build = (read(`${TEST}/sw.js`).match(/kapli3dtest-v(\d+)/) || [])[1];
const some = (a, n = 3) => a.slice(0, n).join('; ') + (a.length > n ? ` и ещё ${a.length - n}` : '');
class Skip extends Error {}
// what the numbers of the builds are compared with, always a commit from the history of this one (a trial branch does not count): BEFORE is the commit which was on main before this upload
let base = ''; for (const f of [() => JSON.parse(git('show', 'origin/kapli-checks:checks.json')).base, () => process.env.BEFORE, () => git('rev-parse', 'origin/main')]) try { if (!base) { const c = f(); const h = c && git('rev-parse', '--verify', '-q', c + '^{commit}'); if (h) { git('merge-base', '--is-ancestor', h, 'HEAD'); base = h; } } } catch (e) {}
// a program from the repository: {code, out}
const run = (cmd, args, cwd = '.', sec = 300, env = {}) => new Promise((ok, no) => { let out = ''; const p = spawn(cmd, args, { cwd: path.join(ROOT, cwd), env: { ...process.env, ...env } }), t = setTimeout(() => { p.kill('SIGKILL'); no(new Skip('слишком долго')); }, sec * 1000); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('error', e => { clearTimeout(t); no(new Skip(e.message)); }); p.on('close', code => { clearTimeout(t); if (/Cannot find module|Cannot find package|Executable doesn't exist/.test(out)) no(new Skip('не хватает программы для проверки')); else ok({ code, out }); }); });
const line = (out, re) => (out.split('\n').find(l => re.test(l)) || '').trim();

const files = d => JSON.parse(read(`${d}/js/loader.js`).match(/const FILES = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
// a browser without a screen can stumble by itself: the second failure in a row is a real one, and a pass at the second try says so
const twice = f => async () => { let a; try { a = await f(); if (!a || a.s) return a; } catch (e) { if (!(e instanceof Skip)) throw e; } const b = await f(); return b || { s: 'Прошла со второго раза.' }; };
const game = dir => twice(async () => { const { code, out } = await run('node', [path.join(HERE, 'start.js'), dir], '.', 120); return code ? line(out, /ОШИБКИ/).replace('ОШИБКИ: ', '') || 'игра не открылась' : ''; });
const windows = dir => twice(async () => { const { code, out } = await run('node', [path.join(HERE, 'windows.js'), dir], '.', 300); return code ? line(out, /ОШИБКИ/).replace('ОШИБКИ: ', '') || 'окна не открылись' : { s: `Открыто ${line(out, /^OK/).replace('OK: ', '')}.` }; });
const old = async env => { const { code, out } = await run('node', [path.join(HERE, 'saves.js'), env ? MAIN : TEST], '.', 150, env); return code ? line(out, /ПОТЕРИ|ERR|Error/) || 'сохранение не открылось' : { s: 'Сохранение гостя: предметы, монеты, рекорды. Аккаунт с облаком проверяется вручную.' }; };
// the page the players open: waits until GitHub Pages gives this build, then starts a round there. Only on GitHub, after an upload to main
const SITE = 'https://david0011115.github.io/qr-catalog-template/', LIVE = process.env.GITHUB_REF === 'refs/heads/main';
const live = d => async () => {
  const num = t => (t.match(/CACHE\s*=\s*"([a-z0-9]+-v\d+)"/) || [])[1], want = num(read(`${d}/sw.js`)); let got = '';
  for (let i = 0; i < 28 && got !== want; i++) { if (i) await new Promise(k => setTimeout(k, 15000)); try { got = num(await (await fetch(`${SITE}${d}/sw.js?${Date.now()}`, { signal: AbortSignal.timeout(15000) })).text()); } catch (e) {} }
  return got !== want ? `на сайте сборка ${(got || '').replace(/.*-v/, '') || 'неизвестна'}, а нужна ${want.replace(/.*-v/, '')}` : game(`${SITE}${d}/`)();
};

// is a section in the game: its mark (mk in updates-data.js) is looked for in the code
const has = (d, mk) => [`${d}/index.html`, ...walk(`${d}/js`, /\.js$/).filter(f => !f.includes('/i18n/')), ...walk(`${d}/css`, /\.css$/)].some(f => new RegExp(mk).test(read(f)));

// → '' passed, a text: what is wrong
const LIST = [
  ['Код обеих игр цел', () => {
    const bad = []; for (const d of [TEST, MAIN]) { try { new vm.Script('(function () {\n' + files(d).map(f => read(`${d}/js/game/${f}`)).join('') + '})();\n'); } catch (e) { bad.push(`${d}: ${e.message}`); } }
    for (const f of [...walk(`${TEST}/js`, /\.js$/).filter(f => !f.includes('/js/game/')), ...walk(HUB, /\.js$/)]) try { new vm.Script(read(f)); } catch (e) { bad.push(`${f}: ${e.message}`); } return some(bad);
  }],
  ['В нашей игре нет названий чужих площадок', () => { const bad = []; for (const d of [TEST, MAIN]) for (const f of [`${d}/index.html`, ...walk(`${d}/js`, /\.js$/), ...walk(`${d}/css`, /\.css$/)]) { // the policy may name them, its translation too
    // the news may tell that the game is out there: the owner allowed it on 27.12.2026. A translation is let through only for a line of the news
    const news = read(`${d}/js/game/08b-news.js`), inNews = l => { const k = /^\s*"((?:[^"\\]|\\.)*)"\s*:/.exec(l); return !!k && news.includes(JSON.parse(`"${k[1]}"`)); };
    if (f.endsWith('08b-news.js')) continue; const s = read(f).split('\n').filter(l => !/i18n\//.test(f) || !(/GitHub Pages/.test(l) || (/PlayDev/.test(l) && inNews(l)))).join('\n'); if (/__playdev|playdev\b|crazygames|itch\.io/i.test(s)) bad.push(f); } return some(bad.map(f => `${f}: названа чужая площадка`)); }],
  ['Все адреса, к которым обращается игра, записаны', () => { const bad = [TEST, MAIN].flatMap(d => unknown(path.join(ROOT, d)).map(h => `${d}: новый адрес ${h}`)); if (seen(path.join(ROOT, MAIN)).some(h => ADDR[h] && ADDR[h][0] === 'test')) bad.push('в основной игре адрес тестовой базы'); return some(bad); }],
  ['Тестовый режим в основной выключен', async () => { const { code } = await run('node', ['--test', 'tests/release-guard.test.js'], MAIN); return code ? 'в основной игре включён тестовый режим или тестовая панель' : ''; }],
  ['Тесты режимов и правил боя', async () => { const { code, out } = await run('node', ['--test', ...walk(`${MAIN}/tests`, /\.test\.js$/).map(f => path.relative(MAIN, f))], MAIN); return code ? `не прошло: ${(out.match(/# fail (\d+)/) || [])[1] || '?'} из ${(out.match(/# tests (\d+)/) || [])[1] || '?'}. ${line(out, /^not ok/).replace(/^not ok \d+ - /, '')}` : ''; }],
  ['Тестовая игра открывается, бой начинается', game(TEST)],
  ['Основная игра открывается, бой начинается', game(MAIN)],
  ['Окна и режимы тестовой игры работают', windows(TEST)],
  ['Старые сохранения открываются без потерь', twice(() => old())],
  ...(LIVE ? [['Игры открываются по адресу сайта', async () => { const a = await live(MAIN)(), b = await live(TEST)(); return [a, b].filter(q => q && !q.s).map((q, i) => q).join('; '); }]] : []),
  ['Тексты и карточки предметов переведены', async () => { const a = await run('node', ['check.js'], `${TEST}/tools/i18n`), b = await run('node', ['check-cards.js'], `${TEST}/tools/i18n`, 540); return a.code ? line(a.out, /without a translation/).replace(/(\w+): (\d+) without a translation/, 'без перевода строк: $2 ($1)') || 'есть строки без перевода' : b.code || !/every item card translated/.test(b.out) ? 'есть карточки предметов без перевода' : ''; }],
  ['Магазин на английском без русских строк', twice(async () => { const { code, out } = await run('node', [path.join(HERE, 'shop-en.js')], '.', 150); return code ? line(out, /ОШИБКИ/).replace('ОШИБКИ: ', '') || 'магазин не открылся' : { s: `Просмотрено в самой игре: ${line(out, /^OK/).replace('OK: ', '')}.` }; })],
  ['Спокойная тема собрана', async () => { const { code } = await run('node', ['build.js', '--check'], `${TEST}/tools/theme`); return code ? 'после правки оформления тему не пересобрали' : ''; }],
  // every request of the test game to the base: the main game already has it, or there is an SQL file for it
  ['Для запросов к базе есть файлы SQL', () => {
    const names = d => new Set(walk(`${d}/js`, /\.js$/).flatMap(f => [...read(f).matchAll(/'(kapli_[a-z0-9_]+)'/g)].map(m => m[1]))), old = names(MAIN), sql = [...walk(`${MAIN}/sql`, /\.sql$/), ...walk(`${TEST}/sql`, /\.sql$/)].map(read).join('\n');
    const bad = [...names(TEST)].filter(n => !old.has(n) && !new RegExp(`\\b${n}\\b`).test(sql)); return bad.length ? 'нет файла для ' + some(bad) : '';
  }],
  // the main base itself: only asked whether the names are there, nothing is run or written (base.mjs)
  ['Всё, что просит основная игра, есть в основной базе', async () => {
    const { code, out } = await run('node', [path.join(HERE, 'base.mjs')], '.', 90), g = k => line(out, new RegExp('^' + k)).replace(k, '').trim(); if (code === 2) throw new Skip(g('НЕ ВЫШЛО')); if (code) return 'нет в базе: ' + (g('НЕТ') || 'проверка не ответила');
    const later = parseInt(g('ПОЗЖЕ')), due = parseInt(g('ЖДУТ')); return { s: `Найдено всё: ${g('ВСЕГО') - (due || 0)}.${due ? ` Ещё ${due} появятся после SQL за ПК, их список в «Обновления», «Сервер».` : ''}${later ? ` Ещё ${later} нужны только новинкам теста, их SQL в основной базе не запускали. Сверяются имена, не версии.` : ''}` };
  }],
  // since the last passed check of this kind (or the upload before): a folder has changed, its number has not
  ['Версия и номера сборок подняты', () => {
    if (!base) throw new Skip('не с чем сравнить'); const bad = [];
    for (const [d, n] of [[TEST, 'тестовая игра'], [MAIN, 'основная игра'], [HUB, 'HUGIN ID'], ['kapli-admin-test', 'панель модерации'], ['kapli-admin-main', 'панель основной игры']]) {
      const num = t => (t.match(/CACHE\s*=\s*["'][a-z0-9]+-v(\d+)/) || [])[1], late = !git('ls-tree', base, `${d}/sw.js`).trim() ? [] : git('diff', '--name-only', base, '--', d).split('\n').filter(f => f && !/\/(tools|sql|tests|server|docs)\/|\.md$/.test(f));
      if (late.length && num(git('show', `${base}:${d}/sw.js`)) === num(read(`${d}/sw.js`))) bad.push(n + ' изменена, номер прежний');
      // every upload to the main game, a small mend too, has its own version
      if (d === MAIN) { const ver = t => (t.match(/APP_LABEL = '([\d.]+)'/) || [])[1], v = ver(read(`${MAIN}/js/app.js`)), w = {}; w.window = w; vm.createContext(w); vm.runInContext(read(`${HUB}/updates-data.js`), w); const ok = w.UPDATES.archive[0].same || []; // the owner kept the number for one build: it is named with the reason in the archive (same: [cache, why])
        if (late.length && ver(git('show', `${base}:${MAIN}/js/app.js`)) === v && !(String(ok[0]) === num(read(`${MAIN}/sw.js`)) && ok[1])) bad.push(`основная игра изменена, версия прежняя (${v})`); if (w.UPDATES.archive[0].ver !== v) bad.push(`в основной игре версия ${v}, а в «Архиве» ${w.UPDATES.archive[0].ver}`); }
      // what changed in the test game is written down, and the owner's marks of that section go off
      const same = t => t.replace(/тест \d+/g, '').trim(); // the build number in the settings is not a change of the game
      if (d === TEST && late.length) { const w = {}; w.window = w; vm.createContext(w); for (const f of ['updates-data.js', 'log.js']) vm.runInContext(read(`${HUB}/${f}`), w); const from = +num(git('show', `${base}:${d}/sw.js`)), code = late.filter(f => /\/(js|css)\/|index\.html$/.test(f) && !/owner-check|\/i18n\//.test(f) && !(f.endsWith('/js/app.js') && same(git('show', `${base}:${f}`)) === same(read(f)))), rec = w.LOG.filter(e => e.b > from);
        if (code.length && !rec.some(e => !e.own)) bad.push('игра изменена, а в журнале не сказано, какой раздел');
        for (const e of rec.filter(e => !e.own)) { const x = w.UPDATES.items.find(q => q.id === e.in); if (!e.in) bad.push(`журнал, сборка ${e.b}: не указан раздел`); else if (x && w.LOG.some(o => o.in === e.in && o.b < e.b) && !(x.ch || []).some(c => c.b === e.b)) bad.push(`«${x.t}» изменён, а галочки не сняты`); } }
    } if (!bad.length) base = git('rev-parse', 'HEAD'); return some(bad);
  }],
  // the records of the hub, not the games: a warning, it never holds a release. What the bases say is taken from the bases themselves
  ['Записи в планах согласованы', async () => {
    const w = {}; w.window = w; vm.createContext(w); for (const f of ['updates-data.js', 'plans.js', 'about.js', 'log.js', 'steps.js', 'audit.js']) vm.runInContext(read(`${HUB}/${f}`), w); const U = w.UPDATES, sq = [...U.items, ...U.archive, U].flatMap(x => x.sqls || []), base = {}; await Promise.all(['t', 'm'].map(async k => { try { base[k] = await facts(sq, k); } catch (e) { base[k] = null; } }));
    const mk = id => (U.items.find(x => x.id === id) || {}).mk, { bad, n } = plans(w, { exists: f => existsSync(path.join(ROOT, f)), mark: (id, k) => mk(id) ? has(k === 't' ? TEST : MAIN, mk(id)) : null, base }), mute = [['t', 'тестовая'], ['m', 'основная']].filter(([k]) => !base[k]).map(q => q[1]);
    const jr = journal(w); bad.push(...jr.bad, ...twins(w)); if (Date.now() - Date.parse(w.AUDITS.rules) > 30 * 864e5) bad.push(`правила не сверяли на устаревшее с ${w.AUDITS.rules}`);
    // before an upload: steps were added or taken away, and the owner is not told (upd stays the same). On main itself there is nothing to compare
    try { const o = {}; o.window = o; vm.createContext(o); vm.runInContext(git('show', `origin/main:${HUB}/plans.js`), o); const flat = q => q.PLANS.groups.flatMap(g => g[3]), t = x => (x.parts || []).map(v => v[0]).join('|'); for (const x of flat(w)) { const y = flat(o).find(q => q.id === x.id); if (y && t(y) !== t(x) && String(y.upd) === String(x.upd)) bad.push(`план «${x.t}»: шаги изменились, а в «Новом» об этом не сказано`); } } catch (e) {}
    const s = `Шагов ${n.all}: по факту сверено ${n.fact}, только с другими записями ${n.rec}, не сверяется ${n.none}. Журнал назвал сделанных шагов ${jr.n}, статусы сверены.${mute.length ? ` Не ответила база: ${mute.join(' и ')}, её SQL сверен только с отметками.` : ''}`; return bad.length ? some(bad) + '. ' + s : { s };
  }, 1],
  ['Списки HUGIN ID без ошибок', () => {
    const w = {}; w.window = w; vm.createContext(w); for (const f of ['updates-data.js', 'plans.js', 'about.js', 'log.js']) vm.runInContext(read(`${HUB}/${f}`), w); const U = w.UPDATES, ids = U.items.map(x => x.id), bad = [], no = (c, t) => { if (c) bad.push(t); };
    { const l = (read(`${TEST}/js/app.js`).match(/APP_LABEL = '([^']+)'/) || [])[1] || '', m = (read(`${MAIN}/js/app.js`).match(/APP_LABEL = '([^']+)'/) || [])[1]; no(l !== `${m} · тест ${build}`, `в настройках теста «${l}», а должно быть «${m} · тест ${build}»`); }
    no(String(U.build) !== build, `список для сборки ${U.build}, а в тесте ${build}`); no(new Set(ids).size !== ids.length, 'два раздела с одним id'); no(String(U.hub) !== (read(`${HUB}/sw.js`).match(/kapliadmin-v(\d+)/) || [])[1], 'номер HUGIN ID в списке не совпал с настоящим');
    const nx = existsSync(path.join(ROOT, 'kapli-3d-next/index.html')) ? read('kapli-3d-next/index.html') : '', live = /кандидат ([0-9a-f]{7,})/.exec(nx); no(U.cand && (!live || live[1] !== U.cand.sha || !(U.cand.look || []).length || U.archive.some(a => a.rel === U.cand.rel)), 'кандидат: в папке другая сборка, нечего смотреть или выпуск уже вышел'); no(!U.cand && live, 'кандидат лежит на сайте, а в HUGIN ID его нет');
    const P = U.post; if (P) { no(!P.rel || !P.ver || !P.text || P.text.length > 1024, 'пост для Telegram: нет выпуска, версии или текст длиннее 1024 знаков'); no((P.text || '').trim().split('\n').length > 16, 'пост для Telegram длиннее 16 строк'); no(P.pic && (!/\.jpe?g$/.test(P.pic) || !existsSync(path.join(ROOT, HUB, P.pic))), 'пост для Telegram: нет картинки jpg'); const r = U.archive.find(a => a.rel === P.rel); no(r && r.ver !== P.ver, `пост для Telegram о ${P.ver}, а вышла ${r && r.ver}`); }
    no(!w.LOG.some(e => e.b === U.build), `в журнале нет записи о сборке ${U.build}`); for (const e of w.LOG.filter(e => !e.own && !e.v && w.LOG.place(e).k === 'out')) for (const t of [...(e.f || []), ...(e.n || [])].map(q => [].concat(q)[0])) for (const [q, i] of w.LOG.only) no(new RegExp(q).test(t) && !U.archive.some(a => (a.items || []).includes(i)), `журнал, сборка ${e.b}: «${t}» записано как вышедшее, а в основной игре этого нет`); for (const e of w.LOG) no(!e.d || !e.t || !(e.n || e.f || e.a) || (e.a && !(e.own && e.a.s && e.a.w && e.a.ok && ['phone', 'shot', 'clean'].includes(e.a.by))) || (e.in && !ids.includes(e.in) && !U.archive.some(a => (a.items || []).includes(e.in))), `журнал: неверная запись «${e.t || e.b}»`);
    for (const x of U.items) { const n = (x.look || []).length; no(x.st === 'test' && !n, `«${x.t}»: нечего смотреть`); no([...(x.need || []), ...(x.pair || []).map(p => p.id)].some(i => !ids.includes(i) && !U.archive.some(r => (r.out || []).includes(i))), `«${x.t}»: связан с разделом, которого нет`); no(x.rel && !U.queue.some(q => q.id === x.rel), `«${x.t}»: нет такого выпуска`); no(!w.ABOUT[x.id], `«${x.t}»: нет описания`); if (x.st === 'test') no(!x.mk || !has(TEST, x.mk), `«${x.t}»: метка раздела не найдена в тесте`); for (const c of x.ch || []) no(c.b > U.build || !c.t || (c.i || []).some(i => i >= n), `«${x.t}»: неверная запись об изменении`); for (const q of x.sqls || []) no(q.p && !existsSync(path.join(ROOT, q.p)), `«${x.t}»: нет файла ${q.f}`); }
    for (const f of [`${HUB}/sw.js`, `${TEST}/sw.js`]) for (const u of JSON.parse(read(f).match(/const CORE = (\[[^\]]*\])/)[1])) no(u !== './' && !existsSync(path.join(ROOT, path.dirname(f), u.split('?')[0])), `${path.dirname(f)}: нет файла ${u}`);
    { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(read(`${HUB}/guide.js`), w); const G = w.GUIDE, on = G.list.filter(x => x.on).map(x => x.on.join(' ')).join('\n'), html = read(`${HUB}/index.html`), known = new Set(G.list.map(x => x.id)); no(G.news[0][0] !== U.hub, `гид: в «Что нового» нет версии ${U.hub}`); no(known.size !== G.list.length || G.list.some(x => !x.t || !x.d), 'гид: пункт повторяется или без пояснения'); G.news.forEach(v => v[2].forEach(q => no(q[2] && !known.has(q[2]), `гид: в новостях неизвестный пункт ${q[2]}`)));
      for (const m of html.matchAll(/<(?:a|button) class="app[^>]*>.*?<b>([^<]+)<\/b>/g)) no(!G.list.some(x => x.t === m[1]), `гид: нет пояснения к плитке «${m[1]}»`); for (const m of read(`${HUB}/updates.js`).match(/const PAGES = \{[\s\S]*?\n  \};/)[0].matchAll(/(\w+): \['([^']+)', '\w+', /g)) no(!on.includes(m[1] + ' '), `гид: нет пояснения к вкладке «${m[2]}»`); }
    { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(read(`${HUB}/seasons.js`), w); for (const s of w.SEASONS) { no(!s.id || !s.t || ![s.from, s.to].every(d => /^\d\d-\d\d$/.test(d)), `праздник «${s.t || s.id}»: неверные даты`); no(![s.before, s.after, s.say].some(a => a?.length), `праздник «${s.t}»: нет фраз`); } }
    no(w.LOG.some(e => e.sos && !(/^\d{4}-\d\d-\d\d$/.test(e.sos) && Date.parse(e.sos) <= Date.now() + 864e5)), 'журнал: неверная дата срочного исправления');
    { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(read(`${HUB}/rules.js`), w); const Q = w.RULES, gs = new Set(Q.groups.map(g => g[0])), c = Q.list.find(x => x.cols)?.cols || []; // the rules: whole records, and the colours of the news as in the code
      no(new Set(Q.list.map(x => x.id)).size !== Q.list.length, 'правила: номер повторяется'); for (const x of Q.list) no(!x.t || !x.d || !gs.has(x.g) || !['own', 'ask', 'you'].includes(x.st) || (x.st === 'own') !== !!x.on, `правило ${x.id}: неполная запись`);
      for (const d of [TEST, MAIN]) { const m = read(`${d}/js/game/08b-news.js`).match(/COL = \{([^}]*)\}/), now = m ? [...m[1].matchAll(/'([^']+)': '(#\w+)'/g)].map(q => q[1] + q[2]).sort().join() : ''; no(now !== c.map(q => q.join('')).sort().join(), `правила: цвета новостей разошлись с кодом (${d === TEST ? 'тест' : 'основная'}), обновить таблицу в правиле 21`); } }
    bad.push(...panelMain().map(t => 'панель основной игры: ' + t)); // the copy for the live players is whole and speaks to its own base
    { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(read(`${HUB}/team.js`), w); const l = w.TEAM.all(); no(new Set(l.map(x => x.no)).size !== l.length || l.some(x => !x.t || !x.d), 'команда: номер повторяется или пункт пустой'); }
    bad.push(...sqlCards()); // every SQL file has its card, and the list in the app is gathered from them
    no(walk(HUB, /\.(js|html)$/).some(f => /eyJ[\w-]{20,}\.|sb_secret_|[\w.]+@(gmail|mail|yandex)\./.test(read(f))), 'в открытом списке ключ или почта'); return some(bad);
  }, 1],
];

// ---------- a release branch: kapli-3d is what the players will get ----------
const REL = `${TEST}/tools/release/release.json`, R = existsSync(path.join(ROOT, REL)) ? JSON.parse(read(REL)) : null, was = R && mkdtempSync(path.join(tmpdir(), 'kapli-now-'));
if (R) execFileSync('sh', ['-c', `git archive origin/main ${MAIN} | tar x -C "${was}"`], { cwd: ROOT });
const RELEASE = [
  ['Код выпуска цел', LIST[0][1]], LIST[1], LIST[2],
  ['Нет обращений к тому, чего в выпуске нет', async () => { const { code, out } = await run('node', [path.join(HERE, 'names.mjs'), MAIN, path.join(was, MAIN)]); return code ? line(out, /^НЕТ/).replace('НЕТ ', 'не хватает: ') || 'проверка не ответила' : ''; }],
  // the chosen sections are inside, every other one is not
  ['Внутри только выбранные разделы', () => { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(read(`${HUB}/updates-data.js`), w); const bad = []; for (const x of w.UPDATES.items.filter(x => x.mk)) { const on = R.items.includes(x.id); if (has(MAIN, x.mk) !== on) bad.push(on ? `нет раздела «${x.t}»` : `попал лишний раздел «${x.t}»`); } return bad.length ? some(bad) : { s: w.UPDATES.items.filter(x => R.items.includes(x.id)).map(x => x.t).join(', ') + '.' }; }],
  // the last version of the main game is not lost: every line it added is in the release, no line it took away is back. A line changed on purpose is named in kept of release.json (a part of it is enough)
  ['Исправления нынешней версии остались', () => {
    const w = {}; w.window = w; vm.createContext(w); vm.runInContext(git('show', `origin/main:${HUB}/updates-data.js`), w); const now = (readFileSync(path.join(was, MAIN, 'js/app.js'), 'utf8').match(/APP_LABEL = '([\d.]+)'/) || [])[1], a = w.UPDATES.archive.find(x => x.ver === now), tag = a && a.tag && `origin/${a.tag}`;
    if (!tag) throw new Skip('в архиве нет метки прошлой версии'); try { git('rev-parse', '--verify', '-q', tag); } catch (e) { throw new Skip('нет ветки ' + a.tag); }
    const kept = ['APP_LABEL = ', 'const CACHE = ', 'const CORE = ', ...(R.kept || [])], bad = []; let n = 0;
    for (const f of git('diff', '--name-only', tag, 'origin/main', '--', MAIN).split('\n').filter(f => /\.(js|css|html|json|svg)$/.test(f))) {
      const old = v => { try { return git('show', `${v}:${f}`).split('\n'); } catch (e) { return []; } }, A = new Set(old(tag)), B = new Set(old('origin/main')), S = new Set(existsSync(path.join(ROOT, f)) ? read(f).trim().split('\n') : []), free = l => kept.some(k => l.includes(k));
      for (const l of B) if (l.trim() && !A.has(l)) { n++; if (!S.has(l) && !free(l)) bad.push(`пропала строка из ${path.basename(f)}`); } for (const l of A) if (l.trim() && !B.has(l) && S.has(l)) bad.push(`вернулась старая строка в ${path.basename(f)}`); }
    return bad.length ? some([...new Set(bad)]) : { s: `Версия ${now}: проверено строк ${n}, все на месте.` };
  }],
  ['Выпуск открывается, бой начинается', game(MAIN)], ['Окна и режимы выпуска работают', windows(MAIN)],
  ['Нынешние сохранения открываются без потерь', twice(() => old({ OLD: was }))],
  ['Всё, что просит выпуск, есть в основной базе', async () => { const { code, out } = await run('node', [path.join(HERE, 'base.mjs')], '.', 90, { KAPLI_ONLY_MAIN: '1' }), g = k => line(out, new RegExp('^' + k)).replace(k, '').trim(); if (code === 2) throw new Skip(g('НЕ ВЫШЛО')); return code ? 'нет в базе: ' + (g('НЕТ') || 'проверка не ответила') : { s: `Найдено всё: ${g('ВСЕГО') - (parseInt(g('ЖДУТ')) || 0)}.${parseInt(g('ЖДУТ')) ? ` Ещё ${parseInt(g('ЖДУТ'))} появятся после SQL за ПК.` : ''} Сверяются имена, не версии.` }; }],
  ['Возврат к нынешней версии работает', async () => { const { code, out } = await run('bash', [path.join(HERE, 'rollback-try.sh')], '.', 90); return code ? line(out, /^НЕ /) || 'откат не прошёл' : { s: 'Проверено на копии. База не откатывается.' }; }],
  ['Номера подняты, основная не ушла вперёд', () => { const g = (t, re) => (t.match(re) || [])[1], a = f => readFileSync(path.join(was, MAIN, f), 'utf8'), bad = [], V = /APP_LABEL = '([\d.]+)'/, C = /kapli3d-v(\d+)/; if (g(read(`${MAIN}/js/app.js`), V) !== R.ver || g(a('js/app.js'), V) === R.ver) bad.push('версия не поднята'); if (+g(read(`${MAIN}/sw.js`), C) <= +g(a('sw.js'), C)) bad.push('номер сборки не поднят');
    if (git('diff', '--name-only', git('merge-base', 'HEAD', 'origin/main'), 'origin/main', '--', MAIN)) bad.push('основная игра изменилась после сборки выпуска'); for (const u of JSON.parse(read(`${MAIN}/sw.js`).match(/const CORE = (\[[^\]]*\])/)[1])) if (u !== './' && !existsSync(path.join(ROOT, MAIN, u))) bad.push('нет файла ' + u); return some(bad); }],
];
const TODO = (R ? RELEASE : LIST).filter(q => !process.env.ONLY || new RegExp(process.env.ONLY).test(q[0])); // ONLY=<part of a name>: one check by hand

// by hand the result also goes to the line «До заливки» of the side panel (before.mjs); files as they were when the checks began
const OWN = !R && !process.env.GITHUB_ACTIONS, FILES = OWN && print();
// three at a time: the heavy ones open a browser
const out = new Array(TODO.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < TODO.length) { const i = next++, [t, f] = TODO[i], from = Date.now(); try { const why = await f(); out[i] = why && why.s ? { t, ok: true, s: why.s } : why ? { t, ok: false, why: why.slice(0, 240) } : { t, ok: true }; } catch (e) { out[i] = { t, ok: null, why: e instanceof Skip ? e.message : 'проверка сломалась: ' + String(e.message).split('\n')[0].slice(0, 120) }; } console.log(out[i].ok === true ? 'ok  ' : out[i].ok === false ? 'BAD ' : 'skip', t, `${((Date.now() - from) / 1000).toFixed(0)}s`, out[i].why || out[i].s || ''); } }));
TODO.forEach((q, i) => { if (q[2]) out[i].warn = true; });
const res = { at: new Date().toISOString(), run: process.env.GITHUB_RUN_ID, build, sha: git('rev-parse', '--short', 'HEAD'), hub: (read(`${HUB}/sw.js`).match(/kapliadmin-v(\d+)/) || [])[1], ...(R ? { id: R.id, ver: R.ver, items: R.items, from: R.from } : { base }), list: out };
if (OWN && out.length) await record({ print: FILES, names: LIST.map(q => q[0]), build, list: out, at: Date.now() }).catch(e => console.log('«До заливки» не записалось: ' + e.message));
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(res, null, 1) + '\n');
process.exitCode = out.some(q => q.ok === false && !q.warn) ? 1 : 0;
