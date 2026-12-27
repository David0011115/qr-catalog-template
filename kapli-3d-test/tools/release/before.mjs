// «До заливки» in the side panel: the last result of gates.mjs run by hand on this machine. gates.mjs writes it itself, the panel reads it with --show, no history is kept.
// node before.mjs --show | --hand "what else was looked at" | --not "what was not checked"   (the two lines belong to the files as they are now, a change of files takes them away)
// The result lives in .git/kapli-before.json, so it never gets into a commit. The print of the files says whether anything changed after the check: a commit alone does not change it.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), DIRS = ['kapli-3d', 'kapli-3d-test', 'kapli-admin', 'kapli-admin-test', 'kapli-admin-main'];
const git = (a, o = {}) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 2e7, ...o }).trim();
const file = () => process.env.KAPLI_BEFORE || path.join(path.resolve(ROOT, git(['rev-parse', '--git-common-dir'])), 'kapli-before.json');
const load = () => { try { return JSON.parse(readFileSync(file(), 'utf8')); } catch (e) { return null; } };
const save = s => { const f = file(); writeFileSync(f + '.new', JSON.stringify(s)); renameSync(f + '.new', f); };

export function print() {
  const l = git(['-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard', '--', ...DIRS]).split('\n').filter(f => f && existsSync(path.join(ROOT, f))).sort();
  return createHash('sha1').update(l.join('\n') + git(['hash-object', '--stdin-paths'], { input: l.join('\n') + '\n' })).digest('hex');
}

// The checks are often started in parts at the same time: one writes at a time
async function locked(f) {
  const d = file() + '.lock';
  for (let i = 0; ; i++) { try { mkdirSync(d); break; } catch (e) { try { if (Date.now() - statSync(d).mtimeMs > 10000) rmSync(d, { recursive: true, force: true }); } catch (q) {} if (i > 300) throw e; await new Promise(k => setTimeout(k, 50)); } }
  try { return f(); } finally { rmSync(d, { recursive: true, force: true }); }
}

// The same files: the parts add up. Other files: a new round, the old one goes away, only its red ones stay to say later that they were mended.
export const add = (was, { print: p, names, build, list, at }) => {
  const same = was && was.print === p, s = same ? { ...was, res: { ...was.res } } : { print: p, res: {}, red: was ? [...Object.values(was.res).filter(q => q.ok === false), ...was.red.filter(q => !was.res[q.t])] : [] };
  for (const q of list) { const old = s.res[q.t]; if (old && old.ok === false && q.ok === true) s.red = [...s.red.filter(x => x.t !== q.t), old]; s.res[q.t] = { t: q.t, ok: q.ok, why: q.why || '', warn: !!q.warn }; }
  return { ...s, names, build, at };
};
export const record = o => locked(() => save(add(load(), o)));

// The main base is closed for this machine, GitHub asks it after the upload: not counted here, but said aloud every time
export const LATER = 'Всё, что просит основная игра, есть в основной базе';
export const show = (s, now) => {
  if (!s) return null;
  const all = s.names.filter(t => t !== LATER).map(t => s.res[t]), tell = q => ({ t: q.t, isSoft: q.warn, why: q.why.slice(0, 300) }), bad = all.filter(q => q && q.ok === false);
  return { at: s.at, build: s.build, all: all.length, ok: all.filter(q => q && q.ok === true).length, bad: bad.length, fails: bad.slice(0, 6).map(tell), fixed: s.red.filter(q => s.res[q.t] && s.res[q.t].ok === true).slice(0, 6).map(tell), hand: s.hand || '', not: [s.not, s.names.includes(LATER) ? 'запущены ли SQL в основной базе, это увидит GitHub' : ''].filter(Boolean).join(', '), isOld: s.print !== now };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), arg = k => a.includes(k) ? String(a[a.indexOf(k) + 1] || '').trim().slice(0, 160) : null, hand = arg('--hand'), not = arg('--not');
  if (hand !== null || not !== null) await locked(() => { const s = load(); if (!s || s.print !== print()) { console.error('Сначала проверки: для этих файлов их ещё не было'); process.exitCode = 1; return; } save({ ...s, ...(hand !== null ? { hand } : {}), ...(not !== null ? { not } : {}) }); });
  else { const s = load(); console.log(JSON.stringify(show(s, s && print()))); }
}
