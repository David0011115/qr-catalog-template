'use strict';
// What GitHub checked by itself after the last upload. A machine writes the result (tools/release/gates.mjs in the test game, branch kapli-checks), this page only reads it.
// The repository is open, so no key is needed. A result for another build is «old»: it never counts as passed.
window.CHECKS = (() => {
  const { el, I, btn, pill, toChat } = KIT, REPO = 'David0011115/qr-catalog-template', KEEP = 'kapliadmin:checks', X = window.STATE;
  const get = (u, h) => fetch(u, { headers: h, cache: 'no-store' }).then(r => { if (!r.ok) throw r.status; return r.json(); });
  const good = d => d && Array.isArray(d.list) && d.list.length && d.list.every(q => q && typeof q.t === 'string') ? d : null;
  let wait = null;
  // {at, build, list: [{t, ok: true | false | null, why}]}; ok null: the check itself could not run
  const load = () => wait ||= (async () => {
    try { const c = JSON.parse(sessionStorage.getItem(KEEP)); if (c && Date.now() - c.got < 60000) return good(c.d); } catch (e) {}
    let d = null; try { d = await get(`https://api.github.com/repos/${REPO}/contents/checks.json?ref=kapli-checks`, { Accept: 'application/vnd.github.raw+json' }); } catch (e) { try { d = await get(`https://raw.githubusercontent.com/${REPO}/kapli-checks/checks.json`); } catch (_) {} }
    if (good(d)) try { sessionStorage.setItem(KEEP, JSON.stringify({ got: Date.now(), d })); } catch (e) {} return good(d);
  })().finally(() => { setTimeout(() => { wait = null; }, 60000); });
  // the state for the build which is in the test game now
  async function state() { const d = await load(); await X.ready; const now = X.build(), bad = d ? d.list.filter(q => q.ok === false) : [], skip = d ? d.list.filter(q => q.ok == null) : []; return { d, now, bad, skip, k: !d ? 'none' : now && String(d.build) !== now ? 'old' : bad.length ? 'bad' : skip.length ? 'part' : 'ok' }; }
  const when = t => { const d = new Date(t), n = new Date(), h = d.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }); return (d.toDateString() === n.toDateString() ? 'Сегодня' : d.toLocaleDateString('ru', { day: 'numeric', month: 'long' })) + ' в ' + h; };
  const tell = r => `Не прошли автоматические проверки «Капли 3D». Сборка теста: ${r.d.build}.\n\nНЕ ПРОШЛИ:\n${r.bad.map(q => `• ${q.t}${q.why ? ': ' + q.why : ''}`).join('\n')}\n\nИсправь в тестовой версии, проверь и покажи результат. Заливай только после моего «заливай».`;
  function card(r) {
    const n = r.d ? r.d.list.length : 0, [c, i, t, s] = { ok: ['k', 'yes', `Автопроверки: прошли все ${n}`], bad: ['r', 'flag', `Автопроверки: не прошли ${r.bad.length} из ${n}`], part: ['g', 'info', `Автопроверки: прошли ${n - r.skip.length} из ${n}`], old: ['g', 'clock', 'Автопроверки ещё идут', `Есть только для сборки ${r.d && r.d.build}, сейчас ${r.now}`], none: ['g', 'info', navigator.onLine ? 'Автопроверки: результата нет' : 'Нет сети', 'Запуску это не мешает'] }[r.k];
    const row = q => el('li', '', el('span', 'g', q.t, q.ok !== true && q.why ? el('small', '', q.why) : q.ok === true && q.s ? el('small', '', q.s) : ''), q.ok === true ? pill('Да', 'good') : q.ok === false ? pill('Нет', 'bad') : pill('Не вышло', 'warn'));
    const head = [el('span', 'tile', I(i)), el('span', 'g', el('b', '', t), el('small', '', s || `${/^\d+$/.test(r.d.run) ? 'GitHub' : 'Компьютер Claude'}, ${when(r.d.at).replace('Сегодня', 'сегодня')}, сборка ${r.d.build}`))];
    if (r.k === 'none') return el('div', 'card row auto c-' + c, ...head);
    const rest = r.d.list.filter(q => q.ok === true), d = el('details', 'card sq auto c-' + c + (r.k === 'bad' ? ' stop' : ''), el('summary', '', ...head), el('div', '',
      r.k === 'old' ? el('p', 'small', 'После каждой заливки проверка идёт сама, обычно несколько минут. Открой позже. Ниже прошлый результат.') : '', el('ul', 'rows', ...(r.k === 'bad' ? [...r.bad, ...r.skip] : r.d.list).map(row)),
      r.k === 'bad' && rest.length ? el('details', 'more', el('summary', '', `Прошли остальные: ${rest.length}`), el('div', '', el('ul', 'rows', ...rest.map(row)))) : '', r.k === 'part' ? el('p', 'small', '«Не вышло» значит, что проверка не смогла запуститься. Это не ошибка игры.') : '', r.k === 'bad' ? btn('b main wide', () => toChat(tell(r)), 'Отправить Claude') : el('div', 'tight', el('p', 'small', /^\d+$/.test(r.d.run) ? 'Их запустил GitHub после заливки, результат записал он же. Красоту и удобство программа не видит: это смотришь ты.' : 'Их запустил Claude у себя.'), /^\d+$/.test(r.d.run) ? KIT.link('Открыть на GitHub', `https://github.com/${REPO}/actions/runs/${r.d.run}`) : '')));
    d.open = r.k === 'bad'; return d;
  }
  return { state, card };
})();
