'use strict';
// The tester and the base (kapli-3d/sql/072-testers.sql): one place for the sign-in and the requests of the tester's application (tester.js) and of the owner's screen (testers.js).
// Who may do what is decided by the server on every request; here are only open addresses and keys, the same as in the game and in the panel.
// The base: the main one. «Проба» is the test base, for trying the whole way with the owner's second account before the main one.
window.TAPI = (() => {
  const B = { m: ['https://kprkslsptcnxajdllwje.supabase.co', 'sb_publishable_C6dIYs3B1t1tkMYl4AgzzA_hVtZLBaj', 'kapli-admin-main-auth'], t: ['https://kccwtpveezsrgwfnflhf.supabase.co', 'sb_publishable_oyO2ubBpXo3h1IBB-DPdsQ_gnYaO0Mf', 'kapli-admin-test-auth'] };
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, drop = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const WORDS = { net: 'Нет интернета. Попробуй ещё раз.', sleep: 'База не отвечает. Попробуй через минуту.', login: 'Войди ещё раз.', pass: 'Почта или пароль не подошли.', many: 'Слишком много попыток. Подожди немного.', full: 'Браузер не дал сохранить вход.', none: 'В этой базе ещё нет файла 072.', admin_only: 'Этот экран открывает только аккаунт владельца.',
    not_tester: 'Роли тестировщика больше нет.', device: 'Этот телефон ещё не подтверждён.', duties: 'Сначала прими обязанности.', bad_picture: 'Снимок не подошёл. Выбери другой.', odd: 'Не получилось. Попробуй ещё раз.' };
  // who: 'own' the owner (the same sign-in as in his panel), 'me' the tester; base: 'm' or 't'
  return { WORDS, say: e => WORDS[e && e.k] || WORDS.odd, read, write, drop, make(who, base) {
    const [url, key, panel] = B[base], AUTH = who === 'own' ? panel : 'kapliadmin:tester-auth' + (base === 't' ? '-t' : ''), LOCK = who === 'own' ? 'lock:' + panel : AUTH;
    const ask = async (path, body, token) => {
      let r; try { r = await fetch(url + path, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(path.includes('report') ? 60000 : 20000) }); } catch (e) { throw { k: navigator.onLine === false ? 'net' : 'sleep' }; }
      let j = null; try { j = await r.json(); } catch (e) {} if (r.ok) return j;
      if (r.status === 429) throw { k: 'many' }; if (r.status >= 500) throw { k: 'sleep' }; if (path.includes('grant_type=password')) throw { k: 'pass' }; if (path.startsWith('/auth/') || r.status === 401) throw { k: 'login' };
      if (j && j.code === 'PGRST202') throw { k: 'none' }; throw { k: j && WORDS[j.message] ? j.message : j && j.message === 'not_authenticated' ? 'login' : 'odd' };
    };
    const keep = j => { if (!j || !j.access_token || !j.refresh_token) throw { k: 'login' }; const s = { ...j, expires_at: j.expires_at || Math.round(Date.now() / 1000) + (j.expires_in || 3600) }; if (!write(AUTH, s)) throw { k: 'full' }; return s; };
    // one page at a time takes a new token: the panel of the owner holds the same lock
    const fresh = old => { const f = async () => { const a = read(AUTH); if (!a || !a.refresh_token) throw { k: 'login' }; if (a.access_token !== old) return a.access_token; try { return keep(await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: a.refresh_token })).access_token; } catch (e) { if (e.k === 'login') drop(AUTH); throw e; } }; return navigator.locks ? navigator.locks.request(LOCK, f) : f(); };
    const token = async () => { const a = read(AUTH); if (!a || !a.access_token) throw { k: 'login' }; return (a.expires_at || 0) * 1000 - Date.now() > 60000 ? a.access_token : fresh(a.access_token); };
    return {
      signed: () => !!(read(AUTH) || {}).access_token, leave: () => drop(AUTH),
      enter: async (email, password) => { keep(await ask('/auth/v1/token?grant_type=password', { email, password })); },
      rpc: async (n, b = {}) => { const p = '/rest/v1/rpc/kapli_tester_' + n, t = await token(); try { return await ask(p, b, t); } catch (e) { if (e.k !== 'login') throw e; return ask(p, b, await fresh(t)); } },
    };
  },
  // the same form for both: f is called after the sign-in
  form(api, note, f) {
    const { el } = KIT, mail = el('input'), pass = el('input'), w = el('form', 'login'), go = el('button', 'b main wide', 'Войти'), no = el('p', 'note bad'), l = (t, x) => el('label', 'f', t, x); no.hidden = true; no.setAttribute('role', 'alert'); mail.type = 'email'; mail.autocomplete = 'username'; mail.required = pass.required = true; pass.type = 'password'; pass.autocomplete = 'current-password'; go.type = 'submit';
    w.append(note ? el('p', 'small', note) : '', l('Почта', mail), l('Пароль', pass), no, go); w.onsubmit = async e => { e.preventDefault(); go.disabled = true; no.hidden = true; try { await api.enter(mail.value.trim(), pass.value); pass.value = ''; f(); } catch (x) { no.textContent = this.say(x); no.hidden = false; go.disabled = false; } }; return w;
  },
  // the name of this phone for the owner and the line under a report: what the browser says by itself, no numbers of the device
  device() { const u = navigator.userAgent, m = (r, n) => { const q = u.match(r); return q ? n + (q[1] ? ' ' + q[1].split('.')[0] : '') : ''; }; return [m(/Android ?([\d.]*)/, 'Android') || m(/(?:iPhone|iPad).*?OS (\d+)/, 'iOS') || (/Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Компьютер'), m(/(?:SamsungBrowser)\/([\d.]+)/, 'Samsung') || m(/YaBrowser\/([\d.]+)/, 'Яндекс') || m(/Firefox\/([\d.]+)/, 'Firefox') || m(/Chrome\/([\d.]+)/, 'Chrome') || 'Safari', `экран ${screen.width}×${screen.height}`].join(', '); },
  };
})();
