'use strict';
// «Общие отметки»: the marks of the owner are the same on every device. The test base only carries them (kapli-3d-test/sql/059-test-hub-marks.sql); every device keeps all of them,
// so an empty base, a sleeping one or no network takes nothing away: what is missing there goes back from here.
// A mark is a path in the storage: ["kapliadmin:updates","look","chat","#",2]. shared.m keeps for each path [when it changed, its value]; a mark taken off stays as [when], so it is never taken for a lost one.
// Two devices are put together path by path: the later change wins. The keys below are open ones (the same as in the panel): without his own sign-in they show nothing.
window.SYNC = (() => {
  const X = window.STATE, URL0 = 'https://kccwtpveezsrgwfnflhf.supabase.co', KEY = 'sb_publishable_oyO2ubBpXo3h1IBB-DPdsQ_gnYaO0Mf', AUTH = 'kapliadmin:shared-auth', PANEL = 'kapli-admin-test-auth', MEM = 'kapliadmin:shared';
  const U = X.K.u, P = X.K.p, KEYS = [U, P, X.K.seen, X.K.after, X.K.drop, X.K.r, 'kapliadmin:audit', 'kapliadmin:give', 'kapliadmin:pick', 'kapliadmin:picked'], IDEAS = '@';
  // belongs to this device only: how the lists are opened and sorted, an unfinished idea, sound and vibration
  const HERE = { [U]: ['view'], [P]: ['at', 'o', 'f', 'draft'], [X.K.drop]: ['snd', 'vib'] };
  // goes as a whole, its parts mean nothing apart
  const WHOLE = p => p[0] === X.K.after || p[0] === 'kapliadmin:pick' && p.length === 2 || p[0] === U && (p.length === 2 && ['rel', 'cand', 'last', 'wish'].includes(p[1]) || p.length === 3 && p[1] === 'bad') || p[0] === P && p.length === 4 && p[1] === 'did' || p[0] === X.K.r && p.length === 3 && p[1] === 'a';
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), str = v => JSON.stringify(v), same = (a, b) => str(a) === str(b), plain = l => l.every(v => v === null || typeof v !== 'object');
  const read = k => { try { const t = localStorage.getItem(k); return t === null ? null : JSON.parse(t); } catch (e) { return undefined; } }, write = (k, v) => { try { localStorage.setItem(k, str(v)); return true; } catch (e) { return false; } };

  // ---------- the storage as a list of marks, and back ----------
  function flat() {
    const out = {}, ok = [];
    const go = (p, v) => {
      if (v === undefined || v === null) return;
      if (WHOLE(p)) out[str(p)] = v;
      else if (Array.isArray(v)) { if (p[0] === P && p[1] === 'ideas') v.forEach(q => { if (q && q.id) out[str([...p, IDEAS, q.id])] = q; }); else if (plain(v)) v.forEach(q => { out[str([...p, '#', q])] = 1; }); else out[str(p)] = v; }
      else if (isObj(v)) for (const k of Object.keys(v)) { if (p.length > 1 || !(HERE[p[0]] || []).includes(k)) go([...p, k], v[k]); }
      else out[str(p)] = v;
    };
    for (const k of KEYS) { const v = read(k); if (isObj(v)) { ok.push(k); go([k], v); } }
    return { out, ok };
  }
  // one mark into the object of its key; v undefined: taken off. Only what differs is touched, the rest stays as it was written
  function patch(o, p, v) {
    if (p.length === 1) { for (const k of Object.keys(o)) delete o[k]; if (v !== undefined) Object.assign(o, v); return; }
    const way = [o], set = p[p.length - 2] === '#', idea = p[p.length - 2] === IDEAS, end = set || idea ? p.length - 3 : p.length - 1;
    for (let i = 1; i < end; i++) { let n = way[i - 1][p[i]]; if (!isObj(n)) { if (v === undefined) return; n = way[i - 1][p[i]] = {}; } way.push(n); }
    const last = way[way.length - 1], k = p[end];
    if (set || idea) {
      let l = Array.isArray(last[k]) ? last[k].slice() : []; const x = p[p.length - 1]; l = l.filter(q => idea ? q && q.id !== x : q !== x);
      if (v !== undefined) l.push(idea ? v : x); if (idea) l.sort((a, b) => a.id < b.id ? 1 : -1); else if (l.every(Number.isInteger)) l.sort((a, b) => a - b); last[k] = l; if (l.length || idea) return; delete last[k];
    } else if (v !== undefined) { last[k] = v; return; } else delete last[k];
    for (let i = way.length - 1; i > 1 && !Object.keys(way[i]).length; i--) delete way[i - 1][p[i]]; // nothing left inside
  }

  // ---------- what this device knows ----------
  const mem = () => { const s = read(MEM); return isObj(s) && isObj(s.m) ? s : { id: 'd' + Math.random().toString(36).slice(2, 12).padEnd(8, '0'), m: {}, on: false, at: 0, dev: {} }; };
  // what the owner has changed since the last look. A key that is not there at all says nothing: a cleaned storage is not «taken off»
  function notice(s, now = Date.now()) {
    const { out, ok } = flat(), m = s.m; let n = 0;
    for (const k in out) if (!m[k] || m[k].length < 2 || !same(m[k][1], out[k])) { m[k] = [Math.max(now, (m[k] ? m[k][0] : 0) + 1), out[k]]; n++; }
    for (const k in m) if (m[k].length > 1 && !(k in out) && ok.includes(JSON.parse(k)[0])) { m[k] = [Math.max(now, m[k][0] + 1)]; n++; }
    return n;
  }
  const later = (a, b) => { if (!a || !b) return a || b; if (a[0] !== b[0]) return a[0] > b[0] ? a : b; return str(a) >= str(b) ? a : b; }, OLD = 400 * 864e5;
  // r: the marks of the base. first: this device joins, nobody's mark may disappear, so nothing is taken off here
  function join(s, r, first) {
    const m = {};
    for (const k of new Set([...Object.keys(s.m), ...Object.keys(r)])) {
      const a = s.m[k], b = r[k]; let v = first && a && a.length > 1 ? !b ? a : b.length < 2 ? [Math.max(Date.now(), b[0] + 1), a[1]] : b : later(a, b);
      if (k.startsWith(str([X.K.drop, 'rec']).slice(0, -1)) && a && b && a[1] > 0 && b[1] > 0) v = a[1] >= b[1] ? a : b; // a record is the best one
      if (v.length > 1 || Date.now() - v[0] < OLD) m[k] = v;
    }
    return m;
  }
  // the storage becomes what m says. Returns the keys that were changed
  function put(m) {
    const { out } = flat(), box = {}, got = k => k in box ? box[k] : (box[k] = read(k) === undefined ? null : read(k) || {}), touched = new Set();
    for (const k of new Set([...Object.keys(out), ...Object.keys(m)])) { const v = m[k] && m[k].length > 1 ? m[k][1] : undefined; if (same(out[k], v)) continue; const p = JSON.parse(k), o = KEYS.includes(p[0]) && got(p[0]); if (o) { patch(o, p, v); touched.add(p[0]); } }
    for (const k of touched) if (!write(k, box[k])) throw { k: 'full' };
    return [...touched];
  }

  // ---------- the base ----------
  // k: net no internet, sleep the base does not answer, sql the file 059 is not there, login he must sign in, admin another account, full the browser refused
  const ask = async (path, body, token) => {
    let r; try { r = await fetch(URL0 + path, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: str(body), signal: AbortSignal.timeout(20000) }); } catch (e) { throw { k: navigator.onLine === false ? 'net' : 'sleep' }; }
    const j = await r.json().catch(() => null); if (r.ok) return j; const c = j && (j.code || j.error_code) || '', t = str(j) || '';
    throw { k: r.status >= 500 ? 'sleep' : r.status === 429 ? 'many' : path.startsWith('/auth') ? 'login' : c === 'PGRST202' || r.status === 404 ? 'sql' : /admin_only|42501/.test(t) ? 'admin' : r.status === 401 ? 'login' : 'odd' };
  };
  const keep = j => { if (!j || !j.access_token || !j.user) throw { k: 'login' }; const a = { a: j.access_token, r: j.refresh_token, till: Date.now() + (j.expires_in || 3600) * 1000, u: j.user.id }; if (!write(AUTH, a)) throw { k: 'full' }; return a; };
  const token = async () => { const a = read(AUTH); if (!a) throw { k: 'login' }; return a.till - Date.now() > 60000 ? a.a : keep(await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: a.r })).a; };
  // a refusal may only mean that the clock of the device is wrong: the token is taken anew once
  const rpc = async (n, b = {}) => { const p = '/rest/v1/rpc/' + n; try { return await ask(p, b, await token()); } catch (e) { const a = read(AUTH); if (e.k !== 'login' || !a) throw e; return ask(p, b, keep(await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: a.r })).a); } };

  // ---------- one exchange ----------
  let st = '', busy = null, print = ''; const say = k => { if (st === k) return; st = k; dispatchEvent(new Event('shared')); };
  const NAME = () => (/iPad|Tablet/i.test(navigator.userAgent) ? 'Планшет' : /Android|iPhone|Mobile/i.test(navigator.userAgent) ? 'Телефон' : 'Компьютер'), alone = f => navigator.locks ? navigator.locks.request('kapliadmin-shared', f) : f();
  const mark = () => KEYS.map(k => { try { return localStorage.getItem(k); } catch (e) { return ''; } }).join('\n');
  async function once(first) {
    for (let i = 0; i < 5; i++) {
      const r = await rpc('kapli_hub_marks_read'); if (!r || !isObj(r.data)) throw { k: 'odd' };
      if (!read(AUTH)) throw { k: 'login' }; // signed out meanwhile
      // from here to the write nothing waits, so a tap of the owner cannot come in between
      const s = mem(); if (!s.on && !first) return; notice(s); s.m = join(s, r.data, first); const keys = put(s.m); s.on = true; s.dev = r.devices || {}; if (!write(MEM, s)) throw { k: 'full' };
      print = mark(); keys.forEach(k => dispatchEvent(new StorageEvent('storage', { key: k }))); first = false; const sent = Date.now(), own = s.dev[s.id];
      if (!same(sorted(s.m), sorted(r.data)) || !own || sent - own.at > 36e5) { const w = await rpc('kapli_hub_marks_save', { p_rev: r.rev, p_data: s.m, p_device: s.id, p_name: NAME() }); if (!w.ok) continue; s.dev = { ...s.dev, [s.id]: { n: NAME(), at: sent } }; }
      const t = mem(); t.at = sent; t.dev = s.dev; write(MEM, t); dispatchEvent(new Event('shared')); return;
    }
    throw { k: 'odd' };
  }
  const sorted = m => Object.keys(m).sort().map(k => [k, m[k]]);
  // '' all is well, else what is wrong
  function now(first) { if (!read(AUTH)) return Promise.resolve('off'); return busy ||= alone(() => once(first)).then(() => { say('ok'); return ''; }, e => { const k = e && e.k || 'odd'; say(k); return k; }).finally(() => { busy = null; }); }
  // what is waiting to be sent
  const waiting = () => { const s = mem(); if (!s.on) return 0; notice(s); return Object.values(s.m).filter(v => v[0] > s.at).length; };

  // ---------- signing in and joining ----------
  // The test panel is the same account: one sign-in opens it too. It gets a session of its own, written the way its supabase.js keeps it: a shared one would be spent by whoever renews it first.
  // Nothing is touched when somebody is signed in there already, and a refusal does not spoil the sign-in here
  async function panel(mail, pass) {
    if (read(PANEL)) return; try { const j = await ask('/auth/v1/token?grant_type=password', { email: mail, password: pass }); if (j && j.access_token && j.refresh_token && !read(PANEL)) write(PANEL, { ...j, expires_at: j.expires_at || Math.round(Date.now() / 1000) + (j.expires_in || 3600) }); } catch (e) {}
  }
  async function enter(mail, pass) {
    try {
      const a = keep(await ask('/auth/v1/token?grant_type=password', { email: mail, password: pass })), old = mem(); if (old.u !== a.u) { try { localStorage.removeItem(MEM); } catch (e) {} }
      const r = await rpc('kapli_hub_marks_read'), s = mem(); s.u = a.u; write(MEM, s); await panel(mail, pass); const n = Object.values(r.data).filter(v => v.length > 1).length; return { there: n, dev: Object.values(r.devices || {}) };
    } catch (e) { try { localStorage.removeItem(AUTH); } catch (_) {} return { bad: e && e.k || 'odd' }; }
  }
  // a copy goes to the store on the device before anything is put together
  const start = () => { X.stash(0, 'Перед сложением'); return now(true); };
  // the marks stay here
  const leave = () => { try { localStorage.removeItem(AUTH); localStorage.removeItem(MEM); } catch (e) {} st = ''; dispatchEvent(new Event('shared')); };
  const state = () => { const s = mem(), a = !!read(AUTH); return { k: !a && !s.on ? 'off' : !a ? 'login' : !s.on ? 'join' : st || 'ok', at: s.at, id: s.id, dev: s.dev || {}, wait: a && s.on ? waiting() : 0 }; };

  // on: a page is opened or brought back, something was marked, the network has returned
  const go = () => { if (read(AUTH) && mem().on) now(); }; let last = 0;
  setTimeout(go, 400); addEventListener('online', go); document.addEventListener('visibilitychange', go); addEventListener('pageshow', e => { if (e.persisted) go(); });
  print = mark(); setInterval(() => { if (document.visibilityState !== 'visible') return; const p = mark(), t = Date.now(); if (p !== print && !['sleep', 'net', 'many'].includes(st) || t - last > 60000) { print = p; last = t; go(); } }, 3000);
  return { state, inPanel: () => !!read(PANEL), enter, start, leave, now, _: { flat, notice, join, put, mem, KEYS } };
})();
