'use strict';
// What GitHub checked by itself after the last upload. A machine writes the result (tools/release/gates.mjs in the test game, branch kapli-checks), this page only reads it.
// The repository is open, so no key is needed. A result for another build of the test game or of this app is «old»: it never counts as passed (every upload to the main game changes this app too).
// Two results: checks.json (the whole test game and the main game as it is now) and release.json (the nearest release put together from its own sections, a branch claude/release-<id>).
window.CHECKS = (() => {
  const { el, I, btn, pill, toChat } = KIT, REPO = 'David0011115/qr-catalog-template', KEPT = 'kapliadmin:checks', X = window.STATE;
  const get = (u, h) => fetch(u, { headers: h, cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(r => { if (!r.ok) throw r.status; return r.json(); });
  const good = d => d && Array.isArray(d.list) && d.list.length && d.list.every(q => q && typeof q.t === 'string') ? d : null;
  const wait = {};
  // {at, build, list: [{t, ok: true | false | null, why}]}; ok null: the check itself could not run
  const load = (f = 'checks') => wait[f] ||= (async () => { const KEEP = KEPT + (f === 'checks' ? '' : ':' + f);
    try { const c = JSON.parse(sessionStorage.getItem(KEEP)); if (c && Date.now() - c.got < 60000) return good(c.d); } catch (e) {}
    let d = null; try { d = await get(`https://api.github.com/repos/${REPO}/contents/${f}.json?ref=kapli-checks`, { Accept: 'application/vnd.github.raw+json' }); } catch (e) { try { d = await get(`https://raw.githubusercontent.com/${REPO}/kapli-checks/${f}.json`); } catch (_) {} }
    if (good(d)) try { sessionStorage.setItem(KEEP, JSON.stringify({ got: Date.now(), d })); } catch (e) {} return good(d);
  })().finally(() => { setTimeout(() => { delete wait[f]; }, 60000); });
  // the state for the build which is in the test game now
  async function state() { const d = await load(); await X.ready; const now = X.build(), L = d ? d.list : [], bad = L.filter(q => q.ok === false && !q.warn), skip = L.filter(q => q.ok == null && !q.warn), soft = L.filter(q => q.ok !== true && q.warn); /* warn: records, not a game: they never hold a release */ return { d, now, bad, skip, soft, k: !d ? 'none' : (now && String(d.build) !== now) || (d.hub && +d.hub < window.UPDATES.hub) ? 'old' : bad.length ? 'bad' : skip.length ? 'part' : soft.some(q => q.ok === false) ? 'note' : 'ok' }; }
  // the release put together on trial. sections: what the owner has chosen for it now. why: what makes the trial out of date
  async function trial(rel, sections) {
    const d = await load('release'); if (!d || d.id !== rel || !Array.isArray(d.items)) return { k: 'none' };
    const t = id => (window.UPDATES.items.find(x => x.id === id) || { t: id }).t, ids = sections.map(x => x.id), more = ids.filter(i => !d.items.includes(i)), less = d.items.filter(i => !ids.includes(i)), late = (window.LOG || []).filter(e => e.b > d.from && d.items.includes(e.in)), bad = d.list.filter(q => q.ok === false), skip = d.list.filter(q => q.ok == null);
    const why = [more.length && `добавлено: ${more.map(t).join(', ')}`, less.length && `убрано: ${less.map(t).join(', ')}`, late.length && `изменилось в тесте: ${[...new Set(late.map(e => t(e.in)))].join(', ')}`].filter(Boolean).join('; ');
    return { d, bad, skip, why, k: why ? 'old' : bad.length ? 'bad' : skip.length ? 'part' : 'ok' };
  }
  const row = q => el('li', '', el('span', 'g', q.t, q.ok !== true && q.why ? el('small', '', q.why) : q.ok === true && q.s ? el('small', '', q.s) : ''), q.ok === true ? pill('Да', 'good') : q.ok === false ? q.warn ? pill('Поправить', 'warn') : pill('Нет', 'bad') : pill('Не вышло', 'warn'));
  function trialCard(r) {
    const n = r.d ? r.d.list.length : 0, [c, i, t, s] = { ok: ['k', 'yes', `Пробная сборка ${r.d && r.d.ver}: прошли все ${n}`, 'Только разделы этого выпуска'], bad: ['r', 'flag', `Пробная сборка: не прошли ${r.bad && r.bad.length} из ${n}`, 'Исправит Claude, когда получит команду'], part: ['g', 'info', `Пробная сборка: прошли ${r.d && n - r.skip.length} из ${n}`, 'Часть проверок не запустилась'], old: ['g', 'info', 'Пробная сборка устарела', `После неё ${r.why}`], none: ['g', 'info', 'Пробной сборки ещё нет', 'Claude соберёт её по твоей команде'] }[r.k], head = [el('span', 'tile', I(i)), el('span', 'g', el('b', '', t), el('small', '', s))];
    if (r.k === 'none') return el('div', 'card row auto trial c-' + c, ...head);
    return el('details', 'card sq auto trial c-' + c, el('summary', '', ...head), el('div', '', r.k === 'old' ? el('p', 'small', 'Claude соберёт её заново по твоей команде. Ниже прошлый результат.') : el('p', 'small', 'Это основная игра плюс выбранные разделы, без остальных новинок. Игрокам она не видна.'), el('ul', 'rows', ...[...r.bad, ...r.skip, ...r.d.list.filter(q => q.ok === true)].map(row)), el('p', 'small', 'Не проверено программой: твой аккаунт с облаком. Сразу после выхода посмотри, на месте ли монеты и скины.'), /^\d+$/.test(r.d.run) ? KIT.link('Открыть на GitHub', `https://github.com/${REPO}/actions/runs/${r.d.run}`) : ''));
  }
  const when = t => { const d = new Date(t), n = new Date(), h = d.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }); return (d.toDateString() === n.toDateString() ? 'Сегодня' : d.toLocaleDateString('ru', { day: 'numeric', month: 'long' })) + ' в ' + h; };
  const tell = r => `Не прошли автоматические проверки «Капли 3D». Сборка теста: ${r.d.build}.\n\nНЕ ПРОШЛИ:\n${[...r.bad, ...r.soft].map(q => `• ${q.t}${q.why ? ': ' + q.why : ''}`).join('\n')}\n\nИсправь в тестовой версии, проверь и покажи результат. Заливай только после моего «заливай».`;
  function card(r) {
    const n = r.d ? r.d.list.length : 0, [c, i, t, s] = { ok: ['k', 'yes', `Автопроверки: прошли все ${n}`], bad: ['r', 'flag', `Автопроверки: не прошли ${r.bad.length} из ${n}`], part: ['g', 'info', `Автопроверки: прошли ${n - r.skip.length - r.soft.length} из ${n}`], note: ['g', 'info', 'Игра проверена, есть предупреждение', 'Записи расходятся. Запуску не мешает'], old: ['g', 'clock', 'Автопроверки ещё идут', r.d && String(r.d.build) === r.now ? 'Виден результат до последней заливки' : `Есть только для сборки ${r.d && r.d.build}, сейчас ${r.now}`], none: ['g', 'info', navigator.onLine ? 'Автопроверки: результата нет' : 'Нет сети', 'Проверить сейчас нельзя'] }[r.k];
    const head = [el('span', 'tile', I(i)), el('span', 'g', el('b', '', t), el('small', '', s || `${/^\d+$/.test(r.d.run) ? 'GitHub' : 'Компьютер Claude'}, ${when(r.d.at).replace('Сегодня', 'сегодня')}, сборка ${r.d.build}`))];
    if (r.k === 'none') return el('div', 'card row auto c-' + c, ...head);
    const rest = r.d.list.filter(q => q.ok === true), d = el('details', 'card sq auto c-' + c + (r.k === 'bad' ? ' stop' : ''), el('summary', '', ...head), el('div', '',
      r.k !== 'old' ? el('p', 'small', 'Проверены тест целиком и основная игра, как она сейчас у игроков. Сам выпуск проверяет пробная сборка.') : '',
      r.k === 'old' ? el('p', 'small', 'После каждой заливки проверка идёт сама, обычно несколько минут. Открой позже. Ниже прошлый результат.') : '', el('ul', 'rows', ...(r.k === 'bad' ? [...r.bad, ...r.skip, ...r.soft] : r.k === 'note' ? [...r.soft, ...rest] : r.d.list).map(row)),
      r.k === 'bad' && rest.length ? el('details', 'more', el('summary', '', `Прошли остальные: ${rest.length}`), el('div', '', el('ul', 'rows', ...rest.map(row)))) : '', r.k === 'part' ? el('p', 'small', '«Не вышло» значит, что проверка не смогла запуститься. Это не ошибка игры.') : '', r.k === 'bad' || r.k === 'note' ? btn('b main wide', () => toChat(tell(r)), 'Отправить Claude') : el('div', 'tight', el('p', 'small', /^\d+$/.test(r.d.run) ? 'Их запустил GitHub после заливки, результат записал он же. Красоту и удобство программа не видит: это смотришь ты.' : 'Их запустил Claude у себя.'), /^\d+$/.test(r.d.run) ? KIT.link('Открыть на GitHub', `https://github.com/${REPO}/actions/runs/${r.d.run}`) : '')));
    d.open = r.k === 'bad'; return d;
  }
  return { load, state, card, trial, trialCard };
})();
