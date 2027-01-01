'use strict';
// What the owner has marked on this device, counted in one place for the main screen, «Обновления» and «Планы».
window.STATE = (() => {
  const U = window.UPDATES, P = window.PLANS, K = { u: 'kapliadmin:updates', p: 'kapliadmin:plans', seen: 'kapliadmin:seen', after: 'kapliadmin:after', copy: 'kapliadmin:copy', old: 'kapliadmin:before', drop: 'kapliadmin:drop', vault: 'kapliadmin:vault', r: 'kapliadmin:rules' };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, get = k => { try { return obj(JSON.parse(localStorage.getItem(k))); } catch (e) { return {}; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const n3 = (n, a, b, c) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); };
  const day = t => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' });

  // ---------- «Обновления» ----------
  function updates() {
    const s = get(K.u), said = U.word(s), bad = obj(s.bad), has = x => U.has(s, x), mine = x => x.steps.find(q => q.u), yes = U.items.filter(has), bads = U.items.filter(x => bad[x.id]);
    const check = yes.filter(x => x.st === 'test' && mine(x) && !U.ok(s, x) && !bad[x.id]), left = check.reduce((n, x) => n + U.points(x).length - U.marks(s, x).length, 0);
    const pair = yes.flatMap(x => U.musts(x).map(p => [x, U.items.find(y => y.id === p.id), p])).find(([, y]) => y && !has(y));
    return { has, check, left, pair, fresh: bads.filter(x => !bad[x.id].sent), sent: bads.filter(x => U.fixed(s, x)), wait: bads.filter(x => bad[x.id].sent && !U.fixed(s, x)), bad };
  }

  // how far the next update is: what the owner has looked at and what Claude has prepared (the numbers of «Обновления»)
  function release() {
    const s = get(K.u), said = U.word(s), u = updates(), yes = U.items.filter(u.has), r = { n: yes.length, a: 0, b: 0, c: 0, d: 0 };
    for (const x of yes) {
      const m = x.steps.find(q => q.u), ok = m && U.ok(s, x), n = x.st === 'test' && m ? U.points(x).length : 0; if (n) { r.b += n; r.a += U.marks(s, x).length; } else if (m) { r.b++; r.a += ok ? 1 : 0; }
      const rest = x.steps.filter(q => !q.u && !q.me && !(n && q.ok && ['Сделано', 'Переведено на английский', 'В тестовой версии'].includes(q.t))); r.d += rest.length; r.c += rest.filter(q => q.ok).length;
    }
    r.d += U.steps.length; r.c += U.steps.filter(q => q.ok).length; r.pct = r.b ? Math.floor(r.a / r.b * 100) : 0; return { ...r, u };
  }

  // ---------- «Планы» ----------
  const all = P.groups.flatMap(g => g[3].map(x => ({ ...x, g }))), KNOWN = new Set([...all.map(x => x.id), ...P.done.map(d => d[5])]), PR = { 1: 'потом', 2: 'обычная', 3: 'важное', 4: 'будем делать сейчас' };
  // two things became one: what he wrote at the old one stays with the new one (x.was)
  { const S = get(K.p); let moved = 0; for (const x of all) for (const o of x.was || []) for (const f of ['my', 'did', 'out', 'p', 'sent']) { const m = S[f]; if (!m || m[o] === undefined) continue; if (f === 'my') m[x.id] = [m[x.id], m[o]].filter(Boolean).join('\n'); else if (f === 'did') m[x.id] = { ...m[o], ...m[x.id] }; delete m[o]; moved = 1; } if (moved) put(K.p, S); }
  const ideas = S => (Array.isArray(S.ideas) ? S.ideas : []).filter(q => q && !KNOWN.has(q.id)), note = (S, x) => String(obj(S.my)[x.id] || '').trim();
  // what Claude does not know yet
  function unsent(S = get(K.p)) {
    const p = obj(S.p), out = obj(S.out), o = x => out[x.id] || {};
    return { bad: updates().fresh, i: ideas(S).filter(q => !q.sent), p: all.filter(x => p[x.id] && p[x.id] !== (o(x).p || x.p || 2)), n: all.filter(x => note(S, x) !== (o(x).n || '')) };
  }
  const size = v => v.bad.length + v.i.length + new Set([...v.p, ...v.n].map(x => x.id)).size;
  const what = v => [v.bad.length && n3(v.bad.length, 'проблема', 'проблемы', 'проблем'), v.i.length && n3(v.i.length, 'идея', 'идеи', 'идей'), v.n.length && n3(v.n.length, 'заметка', 'заметки', 'заметок'), v.p.length && 'важность'].filter(Boolean).join(', ');

  // ---------- one text for the chat ----------
  let build = ''; const ready = fetch('../kapli-3d-test/sw.js', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => { build = (t.match(/CACHE\s*=\s*"kapli3dtest-v(\d+)"/) || [])[1] || ''; }).catch(() => {});
  const lines = (v, S) => { const bad = updates().bad; return { bad: v.bad.map(x => `• ${x.t} [${x.id}]: ${bad[x.id].t}`), i: v.i.map(q => `• ${q.t} [${q.id}], ${q.k}${q.d ? ': ' + q.d : ''}`), p: v.p.map(x => `• ${x.t} [${x.id}]: ${PR[S.p[x.id]]}`), n: v.n.map(x => `• ${x.t} [${x.id}]: ${note(S, x) || 'заметка убрана'}`) }; };
  function text(v, S = get(K.p)) {
    const part = (h, a) => a.length ? `\n${h}\n${a.join('\n')}\n` : '', l = lines(v, S), plans = v.i.length + v.p.length + v.n.length, b = `Сборка теста: ${build || 'не прочиталась'}.`;
    const pr = l.bad, pl = part('НОВЫЕ ИДЕИ:', l.i) + part('ВАЖНОСТЬ:', l.p) + part('ЗАМЕТКИ:', l.n);
    if (!plans) return `Исправь в тестовой версии «Капли 3D». ${b}\n${part('ПРОБЛЕМЫ:', pr)}\nПроверь и покажи результат. Заливай только после моего «заливай».`;
    if (!pr.length) return `Обнови планы «Капли 3D». Список от ${P.date}.\n${pl}\nЗапиши это в общий список и покажи, что получилось. Работу не начинай, пока не поручу.`;
    return `Новое из HUGIN ID для «Капли 3D». ${b} Планы от ${P.date}.\n${part('ПРОБЛЕМЫ, исправь в тестовой версии:', pr)}${pl}\nПроблемы исправь, проверь и покажи результат. Заливай только после моего «заливай». Идеи, важность и заметки запиши в общий список, работу по ним не начинай, пока не поручу.`;
  }
  const send = async (v = unsent()) => !!await KIT.toChat(text(v)); // the text takes everything new with it, KIT.toChat marks it as sent
  function told(v, no) {
    if (v.bad.length) { const s = get(K.u); v.bad.forEach(x => { s.bad[x.id].sent = no;  }); put(K.u, s); }
    if (v.i.length + v.p.length + v.n.length) { const s = get(K.p), out = s.out = obj(s.out), ids = v.i.map(q => q.id); ideas(s).forEach(q => { if (ids.includes(q.id)) q.sent = Date.now(); }); v.p.forEach(x => { (out[x.id] ||= {}).p = s.p[x.id]; }); v.n.forEach(x => { (out[x.id] ||= {}).n = note(s, x); }); put(K.p, s); }
  }

  // ---------- «Я сделал» ----------
  // the owner's marks of his own steps never ask to be sent: they leave with the next text for the chat, whatever it is about (KIT.toChat)
  // and so does everything else Claude does not know yet: problems, ideas, importance, notes. What the text already says is not repeated
  function tail(own = '') {
    const S = get(K.p), d = P.yours().map(q => ({ ...q, v: obj(obj(S.did)[q.k])[q.t] })).filter(q => q.v && (q.v.off ? q.v.sent : !q.v.sent)), line = q => `• ${q.x.t}${q.b ? `, ветка «${q.b.t}»` : ''} [${q.k}], шаг ${q.n}: ${q.t}`, on = d.filter(q => !q.v.off), off = d.filter(q => q.v.off);
    const v = unsent(S), l = lines(v, S), part = (h, a) => (a = a.filter(q => !own.includes(q))).length ? `\n${h}\n${a.join('\n')}` : '', n = l.n.filter((q, i) => { const m = note(S, v.n[i]); return !m || !own.includes('Моя заметка: ' + m); });
    const bad = part('ПРОБЛЕМЫ, исправь в тестовой версии:', l.bad), more = part('НОВЫЕ ИДЕИ:', l.i) + part('ВАЖНОСТЬ:', l.p) + part('ЗАМЕТКИ:', n);
    return { what: bad || more ? what(v) : '', t: (d.length ? `\n\nЗАОДНО, МОИ ОТМЕТКИ ШАГОВ. Просто запиши в планы вместе с этой работой, отдельно ничего не запускай.${on.length ? `\nСделал:\n${on.map(line).join('\n')}` : ''}${P.touchText(S, on.filter(q => !q.b).map(q => ({ id: q.x.id, t: q.t, n: q.n }))).replace(/^\n/, '')}${off.length ? `\nВернул, не сделано:\n${off.map(line).join('\n')}` : ''}` : '') + (bad || more ? `\n\nЗАОДНО, НОВОЕ ИЗ HUGIN ID.${more ? ' Идеи, важность и заметки запиши в общий список, работу по ним не начинай, пока не поручу.' : ''}${bad}${more}` : ''),
      done: no => { if (d.length) { const s = get(K.p); d.forEach(q => { const m = obj(s.did)[q.k]; if (!m || !m[q.t]) return; if (m[q.t].off) delete m[q.t]; else m[q.t].sent = Date.now(); if (!Object.keys(m).length) delete s.did[q.k]; }); put(K.p, s); } told(v, no); if (d.length || size(v)) dispatchEvent(new Event('did')); } };
  }

  // ---------- «Новое»: upd [дата, что изменилось] in the lists, until the owner opens it ----------
  // the mark goes out by itself three days after this device has first shown it
  const SHOWN = 'kapliadmin:fresh', LIVE = 3 * 864e5, young = (k, v) => { const m = get(SHOWN), q = m[k]; if (q && q.v === v) return Date.now() - q.at < LIVE; m[k] = { v, at: Date.now() }; put(SHOWN, m); return true; };
  const key = x => x.upd.join('|'), fresh = (w, x) => !!x.upd && get(K.seen)[w + x.id] !== key(x) && young(w + x.id, key(x)), saw = (w, x) => { if (fresh(w, x)) { const s = get(K.seen); s[w + x.id] = key(x); put(K.seen, s); } };

  // ---------- the check after a release: archive[0].chk ----------
  // after a small repair (k 'patch') only what has changed and the entrance, after anything bigger the whole list. r.w: he said in the chat that all is well
  function after() {
    const r = U.archive[0]; if (!r || !r.chk) return null; const s = get(K.after), own = s.ver === r.ver ? s : { ver: r.ver }, small = r.k === 'patch' && !r.after && (r.look || []).length, look = r.look || [], list = small ? [...look, U.after[U.door]] : [...(r.after || U.after), ...look], now = small || r.after ? 0 : U.now, all = list.map((_, i) => i);
    let ok = Array.isArray(own.ok) ? own.ok : []; if (small && ok.length && own.n === undefined) ok = [...ok.filter(i => i >= U.after.length).map(i => i - U.after.length), ...(ok.includes(U.door) ? [look.length] : [])]; // marks from the time of the long list
    if (r.w && !own.bad) ok = all; else if (small && r.wi && !own.bad) ok = [...new Set([...ok, ...r.wi])]; // wi: the points of look he has named checked in the chat, the rest still waits
    ok = ok.filter(i => i < list.length); return { r, list, now, small: !!small, said: r.w || '', ok, done: (!!own.done || !!r.w) && !own.bad && ok.length === list.length, bad: own.bad || '', save: v => put(K.after, { ver: r.ver, n: list.length, ok, done: own.done, bad: own.bad, ...v }) };
  }

  // ---------- a copy of the marks ----------
  const KEEP = [K.u, K.p, K.seen, K.after, K.drop, K.r, 'kapliadmin:audit', 'kapliadmin:give', 'kapliadmin:theme', 'kapliadmin:logo'], raw = () => Object.fromEntries(KEEP.map(k => { try { return [k, localStorage.getItem(k)]; } catch (e) { return [k, null]; } }).filter(e => e[1] !== null));
  const count = d => { const j = k => { try { return obj(JSON.parse(d[k])); } catch (e) { return {}; } }, u = j(K.u), p = j(K.p), n = o => Object.keys(obj(o)).length, filled = o => Object.values(obj(o)).filter(t => String(t).trim()).length; return { marks: Object.values(obj(u.look)).reduce((a, l) => a + (Array.isArray(l) ? l.length : 0), 0) + Object.values(obj(u.tick)).filter(Boolean).length + n(u.on) + n(u.at) + n(u.sql) + Object.values(obj(p.did)).reduce((a, m) => a + Object.values(obj(m)).filter(q => q && !q.off).length, 0), bad: n(u.bad), notes: filled(u.my) + filled(p.my), ideas: Array.isArray(p.ideas) ? p.ideas.length : 0 }; };
  const tell = c => [c.marks && n3(c.marks, 'отметка', 'отметки', 'отметок'), c.notes && n3(c.notes, 'заметка', 'заметки', 'заметок'), c.ideas && n3(c.ideas, 'идея', 'идеи', 'идей'), c.bad && n3(c.bad, 'проблема', 'проблемы', 'проблем')].filter(Boolean).join(', ') || 'отметок нет';
  const print = d => { let h = 7; for (const c of JSON.stringify([d[K.u], d[K.p]])) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
  const pack = q => JSON.stringify({ app: 'kapli-admin', v: 1, at: new Date(q ? q.at : Date.now()).toISOString(), data: q ? q.data : raw() }, null, 1);
  const sum = n => n.marks + n.notes + n.ideas + n.bad, kept = () => put(K.copy, { at: Date.now(), h: print(raw()), n: sum(count(raw())) }), copied = () => { const c = get(K.copy), d = raw(), n = sum(count(d)), same = c.h === print(d), fresh = Math.max(0, n - (c.n || 0)); return { at: c.at || 0, same, some: n, due: !same && (c.at && c.n === undefined ? false : fresh >= 10) || !!c.at && !same && Date.now() - c.at > 7 * 864e5, tell: tell(count(d)) }; }; // due: ten new marks, or a week with any change
  // the store of copies on this device, newest first: 3 of the owner's own and 3 made by itself. The games keep their saves in the same storage of the browser, so it never grows over 300 KB
  const vault = () => { const l = get(K.vault).l; return Array.isArray(l) ? l.filter(q => q && q.at && obj(q.data) === q.data).map(q => ({ ...q, tell: tell(count(q.data)) })) : []; };
  const shelve = l => { const n = { own: 0, auto: 0 }; l = l.filter(q => ++n[q.own ? 'own' : 'auto'] <= 3).map(({ at, own, why, data }) => ({ at, own, why, data })); while (l.length > 1 && JSON.stringify(l).length > 3e5) l.pop(); return put(K.vault, { l }); };
  // own: the owner asked; otherwise once a day and only when something changed. → 'new', 'same' or '' when the browser refused
  function stash(own, why) { const l = vault(), d = raw(), top = l[0], same = top && JSON.stringify(top.data) === JSON.stringify(d); if (same) { if (why && !own && !top.own) { top.why = why; return shelve(l) ? 'new' : ''; } if (!own || top.own) return 'same'; top.own = 1; top.at = Date.now(); delete top.why; return shelve(l) ? 'new' : ''; }
    if (!own && !why && (!sum(count(d)) || top && (print(top.data) === print(d) || new Date(top.at).toDateString() === new Date().toDateString()))) return 'same'; return shelve([{ at: Date.now(), ...(own ? { own: 1 } : {}), ...(why ? { why } : {}), data: d }, ...l]) ? 'new' : ''; }
  const unstash = at => shelve(vault().filter(q => q.at !== at));
  // → {at, tell, data} or null when it is not our copy
  function open(t) { try { if (t.length > 2e6) return null; const f = JSON.parse(t.trim()), d = {}; if (f.app !== 'kapli-admin' || f.v !== 1 || !f.data) return null; for (const k of KEEP) if (typeof f.data[k] === 'string') { if (![...KEEP.slice(6)].includes(k)) { const v = JSON.parse(f.data[k]); if (!v || typeof v !== 'object' || Array.isArray(v)) return null; } d[k] = f.data[k]; } return Object.keys(d).length ? { at: f.at, tell: tell(count(d)), data: d } : null; } catch (e) { return null; } }
  function apply(d) { const was = raw(); if (!put(K.old, was)) return false; for (const k of [K.drop, K.r]) if (d[k] === undefined && was[k]) d = { ...d, [k]: was[k] }; /* a copy from before the drop or the rules had anything of their own: they do not lose it */ try { KEEP.forEach(k => localStorage.removeItem(k)); Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)); return true; } catch (e) { Object.entries(was).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch (_) {} }); return false; } }
  const undo = () => { const o = get(K.old); if (Object.keys(o).length) { apply(o); return true; } return false; };
  return { K, get, put, n3, day, updates, release, all, KNOWN, ideas, unsent, size, what, text, tail, send, ready, build: () => build, fresh, saw, after, pack, vault, stash, unstash, kept, copied, open, apply, undo };
})();
