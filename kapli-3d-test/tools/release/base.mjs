// Does the main base have what the main game asks it for? The owner allowed this on 24.12.2026: reading only, nothing is ever written.
// Why a function cannot run: the name is asked with a spare letter at the end, such a function does not exist, and the base only answers which real name is the nearest.
// Besides, the request is a GET (the base carries it out in a read-only transaction), nobody is signed in, and it has a parameter which no function has.
// Do not change this into POST, into exact names with real parameters, or into a signed-in request.
import { existsSync, readFileSync, readdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
// KAPLI_ONLY_MAIN=1: a release branch, where kapli-3d is already the release; the test game is not asked about
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []);
const code = g => walk(path.join(ROOT, g, 'js')).map(f => readFileSync(f, 'utf8')).join('\n');
const names = t => { const tables = new Set([...t.matchAll(/(?:\.from\(\s*|\btable: )'([a-z0-9_]+)'/g)].map(m => m[1])), all = new Set([...t.matchAll(/'(kapli_[a-z0-9_]+)'/g)].map(m => m[1])); return { tables, funcs: new Set([...all].filter(n => !tables.has(n))) }; };

// who: m the main base, t the test one. The address and the open key come from the game of that base and are never printed. → has(name, is it a table)
export async function asker(who = 'm') {
  const src = code(who === 't' ? 'kapli-3d-test' : 'kapli-3d'), url = process.env.KAPLI_BASE || (src.match(/SB_URL = '([^']+)'/) || [])[1], key = (src.match(/SB_KEY = '([^']+)'/) || [])[1]; if (!url || !key) throw new Error('не нашёлся адрес базы');
  const ask = async q => { for (let i = 0; ; i++) try { const r = await fetch(url + '/rest/v1/' + q, { method: 'GET', headers: { apikey: key }, signal: AbortSignal.timeout(15000) }); if (r.status >= 500) throw new Error('ответ ' + r.status); return { s: r.status, b: await r.json().catch(() => null) }; } catch (e) { if (i > 1) throw new Error('база не ответила'); await new Promise(k => setTimeout(k, 1500)); } };
  const has = async (n, table) => {
    if (table) { const r = await ask(`${n}?select=*&limit=0`); if (r.s === 404) return false; if (r.s === 200 || r.b?.code === '42501') return true; throw new Error('непонятный ответ базы'); }
    const r = await ask(`rpc/${n}z?zz_check_only=1`); if (r.b?.code !== 'PGRST202') throw new Error('непонятный ответ базы'); return new RegExp(`public\\.${n}(?![a-z0-9_])`).test(r.b.hint || '');
  };
  if (await has('kapli_zz_no_such_thing') || !await has(who === 't' ? 'kapli_mod_is_moderator' : 'kapli_rank_moves')) throw new Error('непонятный ответ базы'); // the answers can be told apart
  return has;
}

// The test base only: it sleeps after a week without real questions, and names with a spare letter may not count. kapli_hub_awake (059) reads a table and shows nothing.
export async function wake() {
  const src = code('kapli-3d-test'), url = process.env.KAPLI_BASE || (src.match(/SB_URL = '([^']+)'/) || [])[1], key = (src.match(/SB_KEY = '([^']+)'/) || [])[1]; let n = 0;
  for (let i = 0; i < 3; i++) { if (i) await new Promise(k => setTimeout(k, 2000)); try { const r = await fetch(url + '/rest/v1/rpc/kapli_hub_awake', { headers: { apikey: key }, signal: AbortSignal.timeout(15000) }); if (r.ok && await r.json() === true) n++; } catch (e) {} }
  return n > 0;
}

// what the files that run after the release bring (HUGIN ID, U.dues): until the owner has run them, their names are expected to be absent
export function awaited() {
  try { const w = {}; new Function('window', readFileSync(path.join(ROOT, 'kapli-admin/updates-data.js'), 'utf8'))(w); const d = w.UPDATES.dues(), out = new Set(); if (!d) return out;
    for (const s of d.left) if (s.f) for (const m of readFileSync(['kapli-3d-test/sql', 'kapli-3d/sql'].map(x => path.join(ROOT, x, s.f + '.sql')).find(existsSync), 'utf8').matchAll(/create\s+(?:or\s+replace\s+)?(?:function|table|view)\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z0-9_]+)/gi)) out.add(m[1]); return out;
  } catch (e) { return new Set(); }
}
export async function lookup() {
  const main = code('kapli-3d'), has = await asker('m');
  const a = names(main), b = names(process.env.KAPLI_ONLY_MAIN ? '' : code('kapli-3d-test')), list = [...new Set([...a.funcs, ...a.tables, ...b.funcs, ...b.tables])], out = {}; let i = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < list.length) { const n = list[i++]; out[n] = await has(n, a.tables.has(n) || b.tables.has(n)); } }));
  const inMain = n => a.funcs.has(n) || a.tables.has(n), due = awaited();
  return { all: list.filter(inMain).length, missing: list.filter(n => inMain(n) && !out[n] && !due.has(n)), due: list.filter(n => inMain(n) && !out[n] && due.has(n)), later: list.filter(n => !inMain(n) && !out[n]), has: list.filter(n => out[n]) };
}
// ЖДУТ: names of the files put off till after the release, not a fault.
// code 0 everything is there, 1 something is missing, 2 the base could not be asked
if (process.argv[1] === fileURLToPath(import.meta.url)) lookup().then(r => { console.log(`ВСЕГО ${r.all}\nНЕТ ${r.missing.join(', ')}\nЖДУТ ${r.due.length || ''}\nПОЗЖЕ ${r.later.length} ${r.later.join(', ')}`); process.exitCode = r.missing.length ? 1 : 0; }, e => { console.log('НЕ ВЫШЛО ' + e.message); process.exitCode = 2; });
