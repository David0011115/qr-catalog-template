// «Файлы SQL» of «Капли Админ»: every description lives at the top of the SQL file itself, this only gathers them.
//   node sql-cards.mjs            writes kapli-admin/sql-data.js      --check   is it up to date, does every file have its card
//   node sql-cards.mjs --state f  the same cards with the answers of both bases, for the branch kapli-checks (.github/workflows/kapli-sql.yml)
// The card, comment lines at the very top of a file (the repository is open: what the file does for the game, no details of protection, no keys, no addresses of bases):
//   -- Карточка SQL
//   -- Название: …
//   -- Тема: одна из TOPICS
//   -- Что делает: …
//   -- Где используется: …
//   -- Повтор: безопасен | нельзя, почему
//   -- Обратим: да | частично, что останется | нет, что не вернуть
//   -- Важно: …                          (не обязательно) что нужно знать перед запуском
//   -- Вид: проверка | не запускать      (не обязательно)
//   -- По записи: тестовая да, основная нет      да | нет | своё (там есть своё с тем же именем) | не проверить
//   -- Часть файла: 015-part-01          вместо всего, кроме «По записи», у следующих частей
// The number of a new file is the next free one for BOTH bases (from 055), three digits; the names on the cards are all different. Checked below.
// «Повтор: безопасен» becomes «нельзя» by itself when a later file of the same base replaced or closed the same function: running the old one again would bring the old version back.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), DIRS = ['kapli-3d/sql', 'kapli-3d-test/sql'], OUT = path.join(ROOT, 'kapli-admin/sql-data.js');
export const TOPICS = [['Игроки и общение', 'chat', 'b'], ['Рейтинг и рекорды', 'trophy', 'g'], ['Кошелёк и предметы', 'purse', 'o'], ['Матчи онлайн', 'cloud', 't'], ['Защита и уборка', 'shield', 'k'], ['Модерация: сотрудники', 'badge', 'v'], ['Модерация: чат', 'chatno', 'r'], ['Модерация: жалобы', 'flag', 'o'], ['Проверки и черновики', 'doc', 'k']];
const REC = { 'да': 'y', 'нет': 'n', 'своё': 'own', 'не проверить': 'q' }, NEED = ['Название', 'Тема', 'Что делает', 'Где используется', 'Повтор', 'Обратим'];
const card = s => { const l = s.split('\n'); if (l[0].trim() !== '-- Карточка SQL') return null; const c = {}; for (const x of l.slice(1)) { const m = x.match(/^-- ([А-ЯЁ][а-яё ]+): (.+)$/); if (!m) break; c[m[1]] = m[2].trim(); } return c; };
const makes = s => new Set([...s.replace(/--.*$/gm, '').matchAll(/create\s+(?:or\s+replace\s+)?(?:function|trigger|view)\s+(?:public\.)?([a-z_0-9]+)/gi)].map(m => m[1].toLowerCase()));
// what a later file takes away from an earlier one: closes a function or drops it
const shuts = s => new Set([...s.replace(/--.*$/gm, '').matchAll(/(?:revoke[^;]*?\son\s+function|drop\s+function\s+(?:if\s+exists)?)\s([^;]*)/gi)].flatMap(m => [...m[1].matchAll(/public\.([a-z_0-9]+)\s*\(/gi)].map(q => q[1].toLowerCase())));
export function gather(facts) {
  const bad = [], files = DIRS.flatMap((d, k) => readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.sql')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(f => { const s = readFileSync(path.join(ROOT, d, f), 'utf8'), c = card(s), p = `${d}/${f}`; if (!c) bad.push(`${f}: нет шапки с описанием`); return { p, f: f.slice(0, -4), k, c: c || {}, does: makes(s), shuts: shuts(s) }; }));
  // from 055 one running number for both bases (01…22 of the main base and 001…022 of the test one are different files); a name is never used twice
  { const nu = {}, ti = {}; for (const x of files) { const n = +(x.f.match(/^\d+/) || [0])[0], t = (x.c['Название'] || '').toLowerCase(); if (n >= 55 || (!x.k && n > 22)) { if (nu[n]) bad.push(`${x.f}: номер ${n} уже занят файлом ${nu[n]}`); if (x.f.match(/^\d+/)[0].length < 3) bad.push(`${x.f}: новому файлу нужен общий номер, три цифры`); } if (n) nu[n] = nu[n] || x.f; if (t) { if (ti[t]) bad.push(`${x.f}: такое название уже у ${ti[t]}`); ti[t] = x.f; } } }
  for (const x of files) { const m = (x.c['По записи'] || '').match(/^тестовая (да|нет|своё|не проверить), основная (да|нет|своё|не проверить)$/); if (Object.keys(x.c).length && !m) bad.push(`${x.f}: непонятна строка «По записи»`); x.b = {};
    ['t', 'm'].forEach((k, i) => { const rec = m ? REC[m[i + 1]] : 'q', real = facts && facts[k] && facts[k][x.f] ? facts[k][x.f].k : ''; x.b[k] = rec === 'own' ? { v: 'own', h: real ? 'base' : 'rec' } : real === 'yes' ? { v: 'y', h: 'base' } : real === 'no' ? { v: 'n', h: 'base' } : real === 'part' ? { v: 'part', h: 'base' } : { v: rec, h: rec === 'q' ? 'none' : 'rec' }; if (real && rec !== 'own' && rec !== 'q' && (real === 'yes' ? 'y' : 'n') !== rec) bad.push(`${x.f}: по записи «${rec === 'y' ? 'да' : 'нет'}», а ${k === 't' ? 'тестовая' : 'основная'} база отвечает другое`); }); }
  const in_ = (x, k) => ['y', 'q', 'part'].includes(x.b[k].v), list = [];
  for (const x of files.filter(x => !x.c['Часть файла'])) {
    const c = x.c, all = [x, ...files.filter(y => y.c['Часть файла'] === x.f)]; if (Object.keys(c).length) for (const n of NEED) if (!c[n]) bad.push(`${x.f}: в шапке нет строки «${n}»`); if (c['Тема'] && !TOPICS.some(t => t[0] === c['Тема'])) bad.push(`${x.f}: неизвестная тема`);
    const word = (v, l) => { const m = (v || '').match(new RegExp(`^(${l})(?:, (.+))?$`)); if (v && !m) bad.push(`${x.f}: непонятно «${v}»`); return m ? [m[1], m[2] || ''] : ['', '']; }, rep = word(c['Повтор'], 'безопасен|нельзя'), rev = word(c['Обратим'], 'да|частично|нет');
    const later = files.filter(y => !all.includes(y) && all.some(a => files.indexOf(y) > files.indexOf(a) && ['t', 'm'].some(k => in_(a, k) && in_(y, k)) && [...a.does].some(n => y.does.has(n) || y.shuts.has(n)))), no = rep[0] === 'нельзя' || later.length > 0;
    list.push({ p: x.p, f: x.f, ...(all.length > 1 ? { fs: all.map(a => a.p) } : {}), r: c['Название'] || x.f, g: c['Тема'] || '', d: c['Что делает'] || '', u: c['Где используется'] || '', ...(c['Важно'] ? { x: c['Важно'] } : {}), ...(c['Вид'] ? { k: c['Вид'] } : {}), again: rep[0] ? (no ? 0 : 1) : null, ...(rep[1] ? { why: rep[1] } : {}), ...(later.length ? { later: later.map(y => y.f.match(/^\d+/)[0]).filter((n, i, a) => a.indexOf(n) === i) } : {}), rev: rev[0], ...(rev[1] ? { left: rev[1] } : {}),
      b: Object.fromEntries(['t', 'm'].map(k => { const v = all.map(a => a.b[k]), sure = v.find(q => q.h === 'base'); return [k, v.some(q => q.v !== v[0].v) ? { v: 'part', h: sure ? 'base' : 'rec' } : sure || v[0]]; })) });
  }
  return { list, bad };
}
const text = l => `// Собирает kapli-3d-test/tools/release/sql-cards.mjs из шапок самих файлов SQL. Руками не править: поправь шапку файла и запусти сборку.\nwindow.SQLS = {\n  topics: ${JSON.stringify(TOPICS)},\n  list: [\n${l.map(x => '    ' + JSON.stringify(x)).join(',\n')}\n  ],\n};\n`;
export const check = () => { const { list, bad } = gather(); let now = ''; try { now = readFileSync(OUT, 'utf8'); } catch (e) {} if (now !== text(list)) bad.push('справочник SQL не собран заново: node sql-cards.mjs'); return bad; };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [a, f] = process.argv.slice(2);
  if (a === '--check') { const b = check(); console.log(b.length ? b.join('\n') : 'up to date'); process.exitCode = b.length ? 1 : 0; }
  else if (a === '--state') {
    const { facts } = await import('./sql-facts.mjs'), q = DIRS.flatMap(d => readdirSync(path.join(ROOT, d)).filter(n => n.endsWith('.sql')).map(n => ({ f: n.slice(0, -4), p: `${d}/${n}` }))), got = {}, ok = {};
    await Promise.all(['t', 'm'].map(async k => { try { got[k] = await facts(q, k); ok[k] = true; } catch (e) { ok[k] = false; } })); if (!ok.t && !ok.m) { console.log('базы не ответили, прежний ответ остаётся'); process.exit(3); }
    // the test base is also asked for one real reading of a table, so that a free base does not fall asleep (059). Nothing is written, nobody signs in; the main base is not asked
    let awake = false; try { const { wake } = await import('./base.mjs'); awake = await wake(); } catch (e) {}
    const { list, bad } = gather(got); writeFileSync(f, JSON.stringify({ at: new Date().toISOString(), ok, awake, list: list.map(x => ({ t: x.r, ...x })) })); console.log(`карточек ${list.length}, ответили: тестовая ${ok.t ? 'да' : 'нет'}, основная ${ok.m ? 'да' : 'нет'}${bad.length ? '\n' + bad.join('\n') : ''}`);
  } else { const { list, bad } = gather(); writeFileSync(OUT, text(list)); console.log(`карточек ${list.length}${bad.length ? '\n' + bad.join('\n') : ''}`); }
}
