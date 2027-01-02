// Do the plans of «Капли Админ» agree with the facts and with the other records? Used by gates.mjs. Words are read by the owner.
// A step of a plan may name its proof, the fourth value: [text, done, who, proof]. The step is done exactly when the proof holds:
//   file:<path>             the file is in the repository                                      a fact
//   test:<section>          the section is in the test game: its mark mk is in the code        a fact; without mk only the record st
//   out:<section>           the section is in the main game: the same mark                     a fact; without mk only the record of the archive
//   sql:<names>:<t|m>       the SQL files whose names begin so (several through a comma) were run in the test (t) or the main (m) base
//                           a fact when the base itself was asked (sql-facts.mjs) and every file creates something of its own; otherwise only the marks in updates-data.js
//   step:<section>:<n>      step n (from 0) of the section in updates-data.js is done          a record
//   srv:<job>:<n>           step n of a Cloudflare job is done                                 a record
// A record is another line written by hand: it can only agree or not, it proves nothing. The result counts facts, records and steps without any proof apart.
// see: exists(path) · mark(section, 't' | 'm') → true | false, null: no mark · base: {t, m} from sql-facts.mjs, null: the base was not asked
// The journal ties the work to the steps (LOG from build 529): st in an entry names the steps it has done, 'план:начало шага', with ~ in front when only a part is done, or says in words why no step is touched.
// Every version of the application has an entry of its own (h), so work cannot go out without an answer to «which step is this».
export function journal({ PLANS: P, UPDATES: U, LOG, STEPTX: S }) {
  const bad = [], all = P.groups.flatMap(g => g[3]); let n = 0;
  // «?» of a step: every step not done yet is explained, every explanation belongs to one step
  for (const x of all) { const l = S[x.id] || []; for (const q of x.parts || []) if (!q[1] && l.filter(v => q[0].startsWith(v[0])).length !== 1) bad.push(`план «${x.t}»: у шага «${q[0]}» нет описания или их два`); for (const v of l) if ((x.parts || []).filter(q => q[0].startsWith(v[0])).length !== 1) bad.push(`план «${x.t}»: описание «${v[0]}» не подходит ни одному шагу или нескольким`); }
  for (const k of Object.keys(S)) if (!all.some(x => x.id === k)) bad.push(`описания шагов: плана ${k} уже нет`);
  if (!LOG.some(e => e.h === U.hub)) bad.push(`журнал: нет записи о HUGIN ID ${U.hub}`);
  for (const e of LOG.filter(e => e.b >= 529)) {
    const t = `журнал, «${e.t}»`; if (typeof e.st === 'string' && e.st.trim().length > 9) continue; if (!Array.isArray(e.st) || !e.st.length) { bad.push(`${t}: не сказано, какие шаги планов сделаны`); continue; }
    for (const r of e.st) {
      const part = r[0] === '~', [id, ...w] = r.replace(/^~/, '').split(':'), b = w.join(':'), x = all.find(x => x.id === id); n++; if (P.done.some(d => d[5] === id)) continue;
      const l = x && b ? (x.parts || []).filter(q => q[0].startsWith(b)) : []; if (l.length !== 1) { bad.push(`${t}: шаг «${r}» ${l.length ? 'подходит нескольким' : 'не найден'}`); continue; }
      const q = l[0]; if (part ? !q[1] && !q[4] : !q[1]) bad.push(`план «${x.t}»: шаг «${q[0]}» ${part ? 'начат' : 'сделан'} (${t}), а статус в плане прежний`);
    }
  }
  return { bad, n };
}
// The same work written down as two steps (the owner met it on 26.12.2026). Only steps not done yet are compared. Twins:
//   one number of the audit or one proof in two steps · names of nearly the same words, inside a plan or across the plans
//   a point of the audit («№ N. …») put into a plan that has steps of its own and tied to none of them: this is how nearly all the twins came in (the plans a1… consist of such points and are left out)
// A tie between the two (the sixth value) or a line in PLANS.apart ['план:начало шага', 'план:начало шага' or '', why] says they were looked at. Different words for one thing are not seen here: read the plan before adding a step.
export function twins({ PLANS: P }) {
  const bad = [], A = [], SKIP = ['после', 'перед', 'через', 'когда', 'игре', 'игры', 'игра', 'основ', 'тесто', 'телеф'], num = t => ((/^№ ([\d, ]+)\. /.exec(t) || [])[1] || '').split(', ').filter(Boolean);
  for (const x of P.groups.flatMap(g => g[3])) for (const q of x.parts || []) if (!q[1]) A.push({ x, t: q[0], proof: q[3], l: q[5] || [], n: num(q[0]), s: new Set((q[0].toLowerCase().replace(/ё/g, 'е').replace(/^№ [\d, ]+\. /, '').match(/[а-яa-z]{4,}/g) || []).map(w => w.slice(0, 5)).filter(w => !SKIP.includes(w))) });
  const at = (r, a) => { const k = r.indexOf(':'); return r.slice(0, k) === a.x.id && a.t.startsWith(r.slice(k + 1)); }, used = new Set(), ap = P.apart || [];
  const tie = (a, b) => a.l.some(l => l[0] === '>' ? at(l.slice(1), b) : a.x === b.x && b.t.startsWith(l));
  const seen = (a, b) => ap.some(r => { const ok = b ? (at(r[0], a) && at(r[1], b)) || (at(r[0], b) && at(r[1], a)) : !r[1] && at(r[0], a); if (ok) used.add(r); return ok; });
  const key = a => [...a.s].sort().join(), many = {}; for (const a of A) (many[key(a)] = many[key(a)] || new Set()).add(a.x.id); // «Подсказки площадки», «Запустить файл…»: a usual step of three plans and more is no twin across them
  const name = a => `«${a.x.t}»: «${a.t}»`;
  A.forEach((a, i) => {
    for (const b of A.slice(i + 1)) {
      const same = a.x === b.x, c = [...a.s].filter(w => b.s.has(w)).length, m = Math.min(a.s.size, b.s.size);
      const why = a.n.some(n => b.n.includes(n)) ? 'один номер аудита' : a.proof && a.proof === b.proof ? 'одно доказательство' : m >= (same ? 2 : 3) && c / m >= .75 && (same || many[key(a)].size < 3 && many[key(b)].size < 3) ? 'почти одни слова' : '';
      if (why && !tie(a, b) && !tie(b, a) && !seen(a, b)) bad.push(`похоже на повтор (${why}): ${name(a)} и ${name(b)}`);
    }
    if (a.n.length && !/^a1/.test(a.x.id) && A.some(b => b.x === a.x && !b.n.length) && !A.some(b => b !== a && (tie(a, b) || tie(b, a))) && !seen(a)) bad.push(`пункт аудита не связан ни с одним шагом и не сверен на повтор: ${name(a)}`);
  });
  ap.forEach(r => { if (!r[2]) bad.push(`список «не повторы»: не сказано почему, «${r[0]}»`); if (!used.has(r)) bad.push(`список «не повторы»: строка больше не нужна, «${r[0]}»`); });
  return bad;
}
export function plans({ PLANS: P, UPDATES: U, ABOUT }, { exists, mark = () => null, base = {} }) {
  const bad = [], no = (c, t) => { if (c) bad.push(t); }, all = P.groups.flatMap(g => g[3]), by = id => U.items.find(x => x.id === id), out = id => U.archive.some(a => (a.items || []).includes(id)), ids = all.map(x => x.id), sqls = [...U.items, ...U.archive, U].flatMap(x => x.sqls || []); // a section that went out leaves its files in the record of the archive
  const ran = (q, n) => (((base[n] || {})[q.f]) || {}).k || '', n = { all: 0, fact: 0, rec: 0, none: 0 }, code = (a, w, rec) => { const m = mark(a, w); return m === null ? { is: rec, how: 'rec' } : { is: m, how: 'fact' }; };
  // {is: true | false, how: 'fact' | 'rec'}, null: the proof itself is written wrong
  const holds = s => {
    const [k, a, w] = s.split(':'), rec = is => ({ is: !!is, how: 'rec' });
    if (k === 'file') return { is: exists(a), how: 'fact' }; if (k === 'out') return by(a) || out(a) ? code(a, 'm', out(a)) : null; if (k === 'test') return out(a) ? rec(true) : by(a) ? code(a, 't', by(a).st === 'test') : null;
    if (k === 'step') { const q = by(a) && by(a).steps[+w]; return out(a) ? rec(true) : q ? rec(q.ok) : null; }
    if (k === 'srv') { const j = U.cloud.jobs.find(j => j.id === a), q = j && j.steps[+w]; return q ? rec(q.ok) : null; }
    if (k === 'sql' && /^[tm]$/.test(w)) { const l = a.split(',').map(f => sqls.find(q => q.f.startsWith(f))); if (!l.every(Boolean)) return null; const r = l.map(q => ran(q, w)); return r.every(Boolean) ? { is: r.every(v => v === 'yes'), how: 'fact' } : rec(l.every((q, i) => r[i] ? r[i] === 'yes' : q[w] === 'ok')); }
    return null;
  };
  for (const x of all) {
    const t = `план «${x.t}»`; no(ids.filter(i => i === x.id).length > 1, `${t} записан дважды`); no(P.done.some(d => d[5] === x.id), `${t} сделан, но не убран из планов`);
    no(!ABOUT[x.ab || x.id], `${t}: нет описания`); no((x.wh || []).includes('store') && !(x.req && /^https:/.test(x.src || '') && P.REQ), `${t}: нет требований площадки`); no((x.wh || []).includes('store') && !(x.parts || []).some(q => q[0].replace(/^№ [\d, ]+\. /, '').startsWith('Подсказки площадки')), `${t}: нет шага «Подсказки площадки» (что игра говорит про вход, прогресс и рейтинг)`); no((x.wh || []).includes('store') && !(x.op && ['go', 'later', 'no'].includes(x.op.v) && x.op.t && x.op.y?.length && x.op.at && (x.op.v === 'go' || x.op.w)), `${t}: нет мнения о площадке`); no((x.req || []).some(r => !['ok', 'no', 'do', 'ask', 'later', 'off'].includes(r[0]) || !r[1]), `${t}: требование записано неверно`); no(x.f && !exists(x.f), `${t}: нет файла`); no((x.wh || []).some(w => !['game', 'base', 'server', 'mod', 'admin', 'social', 'store'].includes(w)), `${t}: неизвестное место в wh, страница «Планы» не откроется`); no(x.sec && !by(x.sec) && !out(x.sec), `${t}: связан с разделом, которого нет`); no(x.sec && out(x.sec) && !(x.parts || []).some(q => !q[1]), `${t}: раздел уже вышел, а план остался`);
    no(x.st && !['work', 'pause'].includes(x.st), `${t}: непонятное состояние`); no(x.st && !x.w, `${t}: не сказано, что сейчас`); no(x.st === 'pause' && !Date.parse(x.on), `${t}: отложен, но нет даты`);
    no((x.made || []).some(m => !Array.isArray(m)) && U.archive.some(a => a.ver.localeCompare(P.NEXT, 'en', { numeric: true }) >= 0), `${t}: ${P.NEXT} уже вышла, а готовые шаги не отмечены сделанными`);
    for (const m of x.made || []) { const l = (x.parts || []).filter(q => q[0].startsWith([].concat(m)[0])); no(l.length !== 1 || l[0][1], `${t}: «готово, ждёт» у шага «${[].concat(m)[0]}», которого нет, их два или он уже сделан`); }
    const p = x.parts || []; no(p.length && p.every(q => q[1]), `${t}: все шаги сделаны, а он ещё в планах`);
    const T = p.map(q => q[0]), L = p.map(q => P.links(T, q[5], i => p[i][1])), ring = (i, way = []) => way.includes(i) || L[i].need.some(k => ring(k, [...way, i]));
    p.forEach((q, i) => { no(!q[1] && !Array.isArray(q[5]), `${t}: у шага «${q[0]}» не указаны связи (ни от чего не зависит: пустой список)`); no(!q[1] && !(q[6] === '' || P.SQL[q[6]]), `${t}: у шага «${q[0]}» не указано, нужен ли SQL`); no(!q[1] && /^sql:/.test(q[3] || '') && !/^run[tmb]$/.test(q[6]), `${t}: шаг «${q[0]}» ждёт запуска SQL, а метки нет`); L[i].bad.forEach(b => no(true, `${t}: шаг «${q[0]}» связан с тем, чего нет: ${b}`)); });
    no(p.some((q, i) => ring(i)), `${t}: шаги ждут друг друга по кругу`);
    for (const [s, ok, , proof] of p) {
      n.all++; if (!proof) { n.none++; continue; } const h = holds(proof); if (!h) { n.none++; no(true, `${t}: шаг «${s}» не с чем сверить`); continue; } n[h.how]++;
      no(h.is && !ok, `${t}: шаг «${s}» ${h.how === 'fact' ? 'уже сделан' : 'в другом списке отмечен сделанным'}, а в плане нет`); no(!h.is && ok, `${t}: шаг «${s}» отмечен, ${h.how === 'fact' ? 'а на деле не сделан' : 'а в другом списке нет'}`);
    }
    const key = b => x.id + ':' + b.id, live = b => U.items.some(y => y.br === key(b)), gone = b => U.archive.some(a => (a.br || []).includes(key(b)));
    for (const b of x.tree || []) { const n = `${t}, ветка «${b.t}»`; no((b.need || []).some(i => !x.tree.some(q => q.id === i)) || (b.sec || []).some(i => !by(i) && !out(i)), `${n}: ждёт то, чего нет`); no((b.ok || []).some(i => !P.STEPS[i]), `${n}: неверный номер шага`); no((b.ok || []).includes(3) && !live(b) && !gone(b), `${n}: отмечена как сделанная, а в тесте её нет`); no((live(b) || gone(b)) && b.st, `${n}: уже в тесте или вышла, а помечена как начатая`); }
    no(x.tree && x.tree.length && x.tree.every(gone), `${t}: вышли все ветки, а он ещё в планах`);
  }
  for (const r of [...U.items.map(x => x.br).filter(Boolean), ...U.archive.flatMap(a => a.br || [])]) { const [p, b] = r.split(':'), x = all.find(q => q.id === p); no(!(x && (x.tree || []).some(q => q.id === b)) && !P.done.some(d => d[5] === p), `ветки ${r} нет в планах`); }
  for (const [n, l] of [...U.items.map(x => [`раздел «${x.t}»`, x.steps]), ...U.cloud.jobs.map(j => [`Cloudflare «${j.t}»`, j.steps])]) for (const q of l) P.links(l.map(v => v.t), q.n).bad.forEach(b => no(true, `${n}: шаг «${q.t}» связан с тем, чего нет: ${b}`));
  // the same facts inside the sections: a step about a base goes with the marks of its SQL files, «В тестовой версии» goes with the state
  for (const x of U.items) {
    const t = `раздел «${x.t}»`, q = x.sqls || []; for (const s of x.steps) { no(!s.ok && /SQL|тестовой базе|основной базе/.test(s.t) && !P.SQL[s.q], `${t}: у шага «${s.t}» нет метки SQL`); if (s.t === 'В тестовой версии') no(!!s.ok !== (x.st === 'test'), `${t}: шаг «${s.t}» не совпадает с состоянием`);
      const k = /тестовой базе/.test(s.t) ? 't' : /запущен в основной базе/.test(s.t) ? 'm' : ''; if (k && q.length) { no(!s.ok && q.every(f => f[k] === 'ok'), `${t}: «${s.t}» не отмечено, а в списке SQL запуск есть`); no(s.ok && !q.some(f => f[k] === 'ok'), `${t}: «${s.t}» отмечено, а в списке SQL запуска нет`); } }
    no(out(x.id), `${t} вышел, но остался в списке`); no(mark(x.id, 'm') && !out(x.id), `${t}: уже в основной игре, а в «Архиве» его нет`); no(mark(x.id, 't') === false && x.st === 'test', `${t}: записан в тесте, а в его коде нет`); no(mark(x.id, 't') && x.st === 'plan', `${t}: уже в коде теста, а записан как план`);
    // the marks of the SQL files against the base itself. Some of the names without a mark is no mistake: the main base has had a few of them (kapli_chat) since before the files
    for (const f of q) for (const [k, w] of [['t', 'тестовой'], ['m', 'основной']]) { if (k === 't' && /-main$/.test(f.f)) continue; /* made for the main base only: the test base has the same thing from other files */ const r = ran(f, k), g = r && base[k][f.f]; no(f[k] === 'ok' && r === 'no', `SQL ${f.f}: отмечен, а в ${w} базе его нет`); no(f[k] !== 'ok' && r === 'yes', `SQL ${f.f}: уже есть в ${w} базе, а не отмечен`); no(f[k] === 'ok' && r === 'part', `SQL ${f.f}: в ${w} базе есть не всё (${r === 'part' ? `${g.y} из ${g.n}` : ''})`); }
  }
  return { bad, n };
}
