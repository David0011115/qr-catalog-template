// Was an SQL file really run? Asks the base whether the things which only this file creates are there. The way of asking is the one of base.mjs: GET, nobody signed in,
// a function is asked by its name with a spare letter, so nothing is ever run or written.
// k: yes all of them are there, no none, part some, '' cannot be told: the file creates nothing of its own and only changes what was there (21, 040, 049).
import { readFileSync, readdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { asker } from './base.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), DIRS = ['kapli-3d/sql', 'kapli-3d-test/sql'];
// never run as they are: diagnostics, drafts, a copy of 015-part-*, a file replaced by 038 (kapli-3d-test/sql/README.md)
const SKIP = /\/(004|008|010|018|027|035)-|015-temp-bans/, all = DIRS.flatMap(d => readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.sql')).map(f => `${d}/${f}`)).filter(f => !SKIP.test(f));
const text = new Map(all.map(f => [f, readFileSync(path.join(ROOT, f), 'utf8').replace(/--.*$/gm, '')])), gone = new Set([...text.values()].flatMap(s => [...s.matchAll(/drop\s+(?:function|table|view)\s+(?:if\s+exists\s+)?public\.([a-z_0-9]+)/gi)].map(m => m[1])));
// name → is it a table. Functions of triggers are left out: the base never tells about them; what some file drops is left out too
const makes = s => new Map([...s.matchAll(/create\s+(?:or\s+replace\s+)?(function|table|view)\s+(?:if\s+not\s+exists\s+)?public\.([a-z_0-9]+)([\s\S]{0,400})/gi)].filter(m => !/^\s*\([^)]*\)\s*returns\s+trigger/i.test(m[3]) && !gone.has(m[2])).map(m => [m[2], m[1].toLowerCase() !== 'function']));
const made = new Map(all.map(f => [f, makes(text.get(f))]));
// a record in updates-data.js → its files; «Набор модерации 001–047» is the whole set
const filesOf = q => q.p ? [q.p] : /^Набор модерации 001–047/.test(q.f) ? all.filter(f => f.startsWith(DIRS[1]) && +path.basename(f).slice(0, 3) <= 47 && !/\/(039|040)-/.test(f)) : [];
export const own = q => { const fs = filesOf(q), o = new Map(); for (const f of fs) for (const [n, t] of made.get(f) || []) if (![...made].some(([g, m]) => !fs.includes(g) && m.has(n))) o.set(n, t); return o; };
export async function facts(sqls, who) {
  const has = await asker(who), out = {};
  for (const q of sqls) { const l = [...own(q)], r = []; let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (i < l.length) { const [n, t] = l[i++]; r.push(await has(n, t)); } })); const y = r.filter(Boolean).length; out[q.f] = { k: !r.length ? '' : y === r.length ? 'yes' : y ? 'part' : 'no', y, n: r.length }; }
  return out;
}
