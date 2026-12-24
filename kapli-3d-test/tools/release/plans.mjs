// Do the plans of «Капли Админ» agree with the facts: the test game, the SQL marks, the releases, the files? Used by gates.mjs. Words are read by the owner.
// A step of a plan may name its proof, the fourth value: [text, done, who, proof]. The step is done exactly when the proof holds:
//   file:<path>             the file is in the repository
//   test:<section>          the section is in the test game (or already out)
//   out:<section>           the section is out
//   step:<section>:<n>      step n (from 0) of the section in updates-data.js is done (or the section is out)
//   sql:<names>:<t|m>       the SQL files whose names begin so (several through a comma) were run in the test (t) or the main (m) base
//   srv:<job>:<n>           step n of a Cloudflare job is done
// A step only the owner can judge has no proof and is not checked.
export function plans({ PLANS: P, UPDATES: U, ABOUT }, exists) {
  const bad = [], no = (c, t) => { if (c) bad.push(t); }, all = P.groups.flatMap(g => g[3]), by = id => U.items.find(x => x.id === id), out = id => U.archive.some(a => (a.items || []).includes(id)), ids = all.map(x => x.id), sqls = [...U.items, ...U.archive].flatMap(x => x.sqls || []); // a section that went out leaves its files in the record of the archive
  // true | false, null: the proof itself is written wrong
  const holds = s => {
    const [k, a, n] = s.split(':');
    if (k === 'file') return exists(a); if (k === 'out') return out(a) || (by(a) ? false : null); if (k === 'test') return out(a) || (by(a) ? by(a).st === 'test' : null);
    if (k === 'step') { const q = by(a) && by(a).steps[+n]; return out(a) || (q ? !!q.ok : null); }
    if (k === 'srv') { const j = U.cloud.jobs.find(j => j.id === a), q = j && j.steps[+n]; return q ? !!q.ok : null; }
    if (k === 'sql' && /^[tm]$/.test(n)) { const l = a.split(',').map(f => sqls.find(q => q.f.startsWith(f))); return l.every(Boolean) ? l.every(q => q[n] === 'ok') : null; } return null;
  };
  for (const x of all) {
    const t = `план «${x.t}»`; no(ids.filter(i => i === x.id).length > 1, `${t} записан дважды`); no(P.done.some(d => d[5] === x.id), `${t} сделан, но не убран из планов`);
    no(!ABOUT[x.ab || x.id], `${t}: нет описания`); no(x.f && !exists(x.f), `${t}: нет файла`); no(x.sec && !by(x.sec) && !out(x.sec), `${t}: связан с разделом, которого нет`); no(x.sec && out(x.sec) && !(x.parts || []).some(q => !q[1]), `${t}: раздел уже вышел, а план остался`);
    no(x.st && !['work', 'pause'].includes(x.st), `${t}: непонятное состояние`); no(x.st && !x.w, `${t}: не сказано, что сейчас`); no(x.st === 'pause' && !Date.parse(x.on), `${t}: отложен, но нет даты`);
    const p = x.parts || []; no(p.length && p.every(q => q[1]), `${t}: все шаги сделаны, а он ещё в планах`);
    for (const [s, ok, , proof] of p) if (proof) { const h = holds(proof); no(h === null, `${t}: шаг «${s}» не с чем сверить`); no(h === true && !ok, `${t}: шаг «${s}» уже сделан, но не отмечен`); no(h === false && ok, `${t}: шаг «${s}» отмечен, а на деле не сделан`); }
    const key = b => x.id + ':' + b.id, live = b => U.items.some(y => y.br === key(b)), gone = b => U.archive.some(a => (a.br || []).includes(key(b)));
    for (const b of x.tree || []) { const n = `${t}, ветка «${b.t}»`; no((b.need || []).some(i => !x.tree.some(q => q.id === i)) || (b.sec || []).some(i => !by(i) && !out(i)), `${n}: ждёт то, чего нет`); no((b.ok || []).some(i => !P.STEPS[i]), `${n}: неверный номер шага`); no((b.ok || []).includes(3) && !live(b) && !gone(b), `${n}: отмечена как сделанная, а в тесте её нет`); no((live(b) || gone(b)) && b.st, `${n}: уже в тесте или вышла, а помечена как начатая`); }
    no(x.tree && x.tree.length && x.tree.every(gone), `${t}: вышли все ветки, а он ещё в планах`);
  }
  for (const r of [...U.items.map(x => x.br).filter(Boolean), ...U.archive.flatMap(a => a.br || [])]) { const [p, b] = r.split(':'), x = all.find(q => q.id === p); no(!(x && (x.tree || []).some(q => q.id === b)) && !P.done.some(d => d[5] === p), `ветки ${r} нет в планах`); }
  // the same facts inside the sections: a step about a base goes with the marks of its SQL files, «В тестовой версии» goes with the state
  for (const x of U.items) {
    const t = `раздел «${x.t}»`, q = x.sqls || []; for (const s of x.steps) { if (s.t === 'В тестовой версии') no(!!s.ok !== (x.st === 'test'), `${t}: шаг «${s.t}» не совпадает с состоянием`);
      const k = /тестовой базе/.test(s.t) ? 't' : /запущен в основной базе/.test(s.t) ? 'm' : ''; if (k && q.length) { no(!s.ok && q.every(f => f[k] === 'ok'), `${t}: «${s.t}» уже сделано, но не отмечено`); no(s.ok && !q.some(f => f[k] === 'ok'), `${t}: «${s.t}» отмечено, а SQL не запускали`); } }
    no(out(x.id), `${t} вышел, но остался в списке`);
  }
  return bad;
}
