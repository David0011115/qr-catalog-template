'use strict';
// «Ждёт тебя»: the one list of what waits for the owner. The main screen shows its first line, plans.html#me the whole. Nothing else counts his things.
// rows() → [{k, t, d, to, c: 'r' when something is broken, pc: at the computer, step: the step of «Планы» with its own answers, f: what to do at once, g: 'look' | 'pick' | 'pc', m: about how many minutes}]
window.WAITS = (() => {
  const X = window.STATE, U = window.UPDATES, P = window.PLANS, sec = n => X.n3(n, 'раздел', 'раздела', 'разделов'), fine = () => matchMedia('(pointer: fine)').matches;
  let red = 0, soft = 0;
  // testers.js counts what waits there; nobody is in the role: the base is not asked
  const TW = 'kapliadmin:testers', crew = () => { try { return JSON.parse(localStorage.getItem(TW)) || {}; } catch (e) { return {}; } };
  // the automatic checks are here only when something is wrong
  const load = then => { const C = window.CHECKS; C.state().then(v => { const on = ['bad', 'part', 'note'].includes(v.k); red = on ? v.bad.length : 0; soft = on ? v.soft.filter(q => q.ok === false).length : 0; if (red || soft) then(); }).catch(() => {}); crewLook(then); };
  const crewLook = then => { const G = window.TAPI, c = crew(); if (!G || !(c.p || c.w) || Date.now() - c.at < 6e5) return; const a = G.make('own', 'm'); if (!a.signed()) return; a.rpc('admin_list').then(d => { const P = d.people.filter(p => p.state !== 'ended'), w = P.reduce((n, p) => n + p.devices.filter(q => q.status === 'wait').length, 0) + d.reports.filter(r => r.status === 'new').length + d.people.filter(p => p.state === 'ended' && p.appeal && !p.reply).length; G.write(TW, { p: P.length, w, at: Date.now() }); if (w !== c.w) then(); }).catch(() => {}); };
  // a file that the reminder about the main base already names is not said twice
  const inDue = (D, q) => !!D && D.out && q[6] === 'runm' && D.l.some(s => s.f && String(q[3]).startsWith('sql:' + s.f.slice(0, 3)));
  // the steps that can be done now, one line for a thing: the next step comes when this one is done
  function steps(now) {
    const D = U.dues(), by = new Map(); P.todo(P.mine()).filter(t => t.who !== 'claude' && !!t.now === now && !inDue(D, t.q)).forEach(t => by.has(t.x.id) ? by.get(t.x.id).more++ : by.set(t.x.id, { ...t, x: X.all.find(y => y.id === t.x.id), more: 0 })); return [...by.values()];
  }
  function rows() {
    const u = X.updates(), a = X.after(), D = U.dues(), v = X.unsent(), n = X.size(v), A = X.get(X.K.r).a, l = [], add = (k, t, d, to, o) => l.push({ k, t, d, to, ...o });
    if (a && !a.done) add('after', a.bad ? `Проблема в ${a.r.ver}` : `Проверить ${a.r.ver} в основной игре`, a.bad || `С телефона, ${a.ok.length ? `готово ${a.ok.length} из ${a.list.length}` : X.n3(a.list.length, 'пункт', 'пункта', 'пунктов')}`, 'updates.html#after', a.bad ? { c: 'r' } : {});
    if (red) add('red', `Не прошли проверки: ${red}`, 'Claude исправит, посмотри что', 'updates.html#sum', { c: 'r' });
    if (u.pair) add('pair', `Решить: «${u.pair[0].t}»`, 'Эти разделы выходят только вместе', 'updates.html#solve');
    { const r = X.release(), last = X.get(X.K.u).last; if (r.b && r.a === r.b && r.c === r.d && !u.pair && !u.sent.length && !u.wait.length && !u.fresh.length && !(last && Date.now() - last.at < 1728e5)) add('go', 'Выпуск готов', 'Открой итог и запусти его', 'updates.html#sum'); }
    if (u.sent.length) add('fixed', 'Проверить исправленное', u.sent.map(x => x.t).slice(0, 2).join(', '), 'updates.html#fixed');
    if (crew().w) add('crew', 'Тестировщики', `Телефон, поломка или обжалование: ${crew().w}`, 'testers.html');
    if (D && D.out) add('due', 'SQL за ПК', `Основная база, по одному, осталось ${D.left.length}`, 'updates.html#sql', { pc: 1 });
    if (n) add('send', 'Отправить Claude', X.what(v).replace(/^./, c => c.toUpperCase()), './#send', { f: () => X.send() });
    if (u.check.length) add('check', 'Проверить в тестовой игре', `${sec(u.check.length)} ближайшего выпуска`, 'updates.html#check');
    { const t = window.TEAM ? window.TEAM.wait(A).length : 0, r = window.RULES.wait(A).length; if (t) add('team', 'Правила команды', `Отметить, осталось ${t}`, 'team.html'); if (r) add('rules', 'Правила проекта', `Нужен твой ответ: ${r}`, 'rules.html'); }
    steps(true).forEach(s => add('step', KIT.brief(s.q[0]), `«${s.x.t}»${s.more ? `, и ещё ${s.more}` : ''}`, `plans.html#do-${s.x.id}-${s.i + 1}`, { step: s, pc: s.who === 'pc' ? 1 : 0 }));
    if (soft) add('soft', 'Записи разошлись', 'Claude поправит, запуску не мешает', 'updates.html#sum');
    l.forEach(r => { const s = r.step; r.g = r.pc ? 'pc' : LOOK.includes(r.k) || s && /^(Провер|Посмотр|Глян|Пройти)/.test(s.q[0]) ? 'look' : 'pick'; r.m = Math.min(60, r.k === 'after' ? a.bad ? 1 : a.list.length - a.ok.length : r.k === 'fixed' ? 2 * u.sent.length : r.k === 'check' ? 4 * u.check.length : r.k === 'due' ? 5 * D.left.length : r.pc ? 10 : ['red', 'soft', 'send'].includes(r.k) ? 1 : 3) || 1; });
    const at = r => r.c === 'r' ? 0 : fine() ? r.pc ? 1 : 2 : r.k === 'step' && r.pc ? 2 : 1; return l.map((r, i) => [r, i]).sort((p, q) => at(p[0]) - at(q[0]) || p[1] - q[1]).map(p => p[0]);
  }
  const LOOK = ['after', 'red', 'fixed', 'check', 'soft'], GR = [['look', 'Проверить', 'eye', 'b'], ['pick', 'Решить', 'pick', 'v'], ['pc', 'За компьютером', 'screen', 'o']];
  return { GR, rows, load, later: () => steps(false) };
})();
