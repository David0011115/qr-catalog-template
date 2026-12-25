'use strict';
// «Обновления» → «История» → «Аудит»: the last check of the whole game, the cards of the past ones and the text that starts the next. Data and rules are in audit.js.
{
  const { el, I, btn, pill, tile, block, sheet } = KIT, A = window.AUDITS, X = window.STATE, P = window.PLANS, KEY = 'kapliadmin:audit';
  const last = A.list[0], N = (last ? last.n : 0) + 1, name = q => 'А-' + q.n, day = d => X.day(d + 'T12:00'), n3 = X.n3, ago = q => { const n = A.ago(q); return n ? n3(n, 'день', 'дня', 'дней') + ' назад' : 'сегодня'; };
  let S = X.get(KEY); const begun = () => S.n === N && S.at;
  // the state of a taken point is the state of its own step «№ N. …» in the plan
  const find = id => X.all.find(x => x.id === id), done = id => P.done.some(d => d[5] === id), step = t => ((find(t[1]) || {}).parts || []).find(q => q[0].startsWith(`№ ${t[0]}. `));
  const state = t => { const x = find(t[1]), q = step(t); return t[2] === 'off' ? ['Не делаем', ''] : done(t[1]) || (q && q[1]) ? ['Готово', 'good'] : !x || !q ? ['Нет в планах', 'bad'] : t[2] === 'now' ? ['Сейчас', ''] : ['Отложено', '']; }, open = q => q.took.filter(t => !['Не делаем', 'Готово'].includes(state(t)[0]));
  // what the fix will touch: yellow where players or their data are concerned
  const TOUCH = { main: ['Основная игра', 'warn'], base: ['База', 'warn'], test: ['Тест', ''], mod: ['Панель', ''], hub: ['Капли Админ', ''] };
  // the marks of a point: where, does it work, how soon, how much it is needed, how it was checked. A point about protection has only the first
  const LAB = { both: ['Обе'], main: ['Основная'], test: ['Тест'], diff: ['Расходятся'], part: ['Частично'], off0: ['Не работает', 'bad'], un: ['Не проверено', 'warn'], hot: ['Срочно', 'bad'], soon: ['Скоро'], pub: ['До публикации'], want: ['Желательно'], may: ['По желанию'], run: ['Запуск'], code: ['По коду'] };
  const labs = t => t[4] ? el('small', 'aux', ...t[4].split(' ').map(k => pill(...LAB[k]))) : '';
  const KEYS = [['Где', 'Обе игры, основная, тест. «Расходятся»: в основной и в тесте по-разному.'], ['Статус', 'Частично, не работает или не проверено. Что работает, сюда не попадает.'], ['Срочность', 'Срочно или скоро. Нет метки: можно позже.'], ['Необходимость', 'До публикации, желательно или по желанию.'], ['Проверка', '«Запуск»: увидел в игре. «По коду»: прочитал код.'], ['Задевает', 'Что изменит исправление. Жёлтое касается игроков.']];
  const touch = t => t[3] ? el('small', 'aux', 'Задевает: ', ...t[3].split(' ').map(k => pill(...TOUCH[k]))) : '';
  const title = id => (find(id) || {}).t || (P.done.find(d => d[5] === id) || [])[2] || id, name1 = t => t[5] || (step(t) || ['', ''])[0].replace(/^№ \d+\. /, '') || title(t[1]);
  const stand = q => q.st === 'closed' ? pill('Закрыт', 'good') : pill('Принят тобой', 'good');
  const KINDS = [['ok', 'Работает', 'k1'], ['part', 'Частично', 'k2'], ['bad', 'Не работает', 'k3'], ['un', 'Не проверено', 'k4']], total = q => KINDS.reduce((n, [k]) => n + q.sum[k], 0);

  // ---------- the text for the chat ----------
  const text = () => {
    const op = last ? open(last).map(t => `• ${name(last)} / №${t[0]}: ${name1(t)} [${t[1]}]`) : [], un = last ? [...last.no.map(([t]) => t), ...last.you].map(t => '• ' + t) : [], part = (h, a) => a.length ? `\n${h}\n${a.join('\n')}\n` : '';
    return `Проведи аудит механик игры «Капли 3D». Номер аудита: А-${N}. ${last ? `Прошлый аудит: ${name(last)} от ${day(last.to)}, основная ${last.main}, тест ${last.test}.` : 'Это первый аудит.'}
${part('ОТКРЫТО С ПРОШЛОГО:', op)}${part('НЕ ПРОВЕРЕНО В ПРОШЛЫЙ РАЗ:', un)}
Режим: только чтение и проверка. Ничего не правь в игре, файл «Правила и условия новостей» не меняй, в базу ничего не пиши, настоящие аккаунты и основную базу не трогай, ничего не заливай. Слово «заливай» в этом тексте не означает разрешения. Проверяй main и test по коду, запуски делай только на тестовой сборке.

Порядок: сначала открытые пункты прошлого аудита и список «не проверено»; затем всё, что менялось с даты прошлого аудита (по истории репозитория); затем остальные механики по важности: аккаунты и данные, награды и экономика, режимы игры, магазин и коллекции, меню и визуал, мелочи. Используй помощников параллельно. После каждой области сохраняй результат в черновик отчёта (локальный файл, не в репозиторий), чтобы после остановки по лимиту продолжить с того же места.

Мне вопросов не задавай: неясное решай разумно и записывай допущение в отчёт. Каждую находку помечай: «проверено» (по коду или запуском) или «предположение».

Отчёт только мне в чат. Сверху сводка: сколько механик, сколько срочных, пять главных проблем, соотношение «проверено по коду / проверено запуском / не проверено». Дальше пронумерованный список (1, 2, 3…) по областям, не больше трёх строк на пункт, пригодный для переноса в «Планы». По каждой механике: название, где (основная / тест / обе / расходятся), статус (работает / частично / не работает / не проверено), что заденет исправление (основная игра / тест / база / панель / «Капли Админ»), срочность, необходимость, что не так, как проверил, что нужно от меня. Метки как в «Капли Админ»; если нужной нет, перечисли в конце, какие нужны. Отдельным списком: «не проверено, нужен ты».

Безопасность: подробности об уязвимостях и способах обхода только в чат, не в файлы репозитория и не в «Капли Админ» (репозиторий публичный). В отчёте нет ключей, паролей, почты, промокодов, личных данных.

Карточку А-${N} в приложение добавь только после моего «принят».`;
  };
  const start = () => sheet(`Запустить А-${N}`, s => {
    s.body.append(el('div', 'who c-t', tile('pick', 1), el('div', 'g', el('b', '', 'Проверка всей игры'), el('small', '', 'Claude только смотрит, ничего не меняет'))), last ? el('p', '', `Начнёт с того, что осталось от ${name(last)}: открытых пунктов ${open(last).length}, не проверено ${last.no.length + last.you.length}.`) : '', el('p', 'note', I('clock'), el('span', '', A.rules.list[0][1])), el('details', 'card', el('summary', '', el('span', 'g', 'Что уйдёт в чат')), el('p', 'said', text())));
    s.foot.append(btn('b main wide', async () => { if (!await KIT.toChat(text())) return; S = { n: N, at: Date.now() }; X.put(KEY, S); draw(); history.back(); }, 'Скопировать и открыть чат'));
  });
  const rules = () => sheet('Правила аудита', s => s.body.append(el('div', 'row', el('small', 'g', `Версия ${A.rules.v}, ${A.rules.on}`), pill('✓ Твоё', 'good')), el('ol', 'aur', ...A.rules.list.map(([t, d]) => el('li', '', el('b', '', t), el('p', '', d))))));

  // ---------- a card ----------
  const fold = (t, n, k, on, ...x) => { const d = el('details', 'card', el('summary', '', el('span', 'g', el('b', '', t)), n === '' ? '' : pill(String(n), k)), ...x); d.open = !!on; return d; };
  const point = t => el('div', 'rw apt', el('span', 'open', el('span', 'g', el('b', '', `№ ${t[0]}. ${name1(t)}`), labs(t), touch(t)), pill(...state(t))));
  const took = l => [...new Set(l.map(t => t[1]))].map(id => { const a = l.filter(t => t[1] === id), n = a.filter(t => state(t)[0] === 'Готово').length, go = el('a', 'b s', 'Открыть в «Планах»'); go.href = 'plans.html#p-' + id; return el('details', 'apl', el('summary', '', el('span', 'g', el('b', '', title(id)), el('small', '', `Готово ${n} из ${a.length}`)), n === a.length ? pill('Готово', 'good') : ''), ...a.map(point), find(id) ? el('p', 'apg', go) : ''); });
  const facts = q => el('dl', 'auf', ...[['Даты', q.from === q.to ? day(q.to) : `${day(q.from)} – ${day(q.to)}`], ['Основная', q.main], ['Тест', q.test], ['Кто делал', q.by]].flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)]));
  const bar = q => { const b = el('div', 'aub', ...KINDS.map(([k, t, c]) => { const i = el('i', c); i.style.flexGrow = q.sum[k]; return i; })); b.setAttribute('role', 'img'); b.setAttribute('aria-label', KINDS.map(([k, t]) => `${t}: ${q.sum[k]}`).join(', ')); return b; };
  const legend = q => el('ul', 'aul', ...KINDS.map(([k, t, c]) => el('li', '', el('i', c), el('span', 'g', t), el('b', '', String(q.sum[k])))));
  const lists = q => [...(() => { const off = q.took.filter(t => state(t)[0] === 'Не делаем'), now = q.took.filter(t => !off.includes(t) && t[2] === 'now'), later = q.took.filter(t => !off.includes(t) && !now.includes(t)), left = now.filter(t => state(t)[0] !== 'Готово').length; return [fold('Делаем сейчас', left ? `Осталось ${left}` : 'Готово', left ? '' : 'good', 1, el('div', 'in', ...took(now))), later.length ? fold('Отложено в «Планы»', later.length, '', 0, el('div', 'in', ...took(later))) : '', off.length ? fold('Не делаем', off.length, '', 0, el('div', 'in', ...off.map(point))) : '', fold('Что значат метки', '', '', 0, el('dl', 'why3 auk', ...KEYS.flatMap(([h, t]) => [el('dt', '', h), el('dd', '', t)])))]; })(), fold('Не проверено, нужен ты', q.you.length, q.you.length ? 'warn' : 'good', 0, el('ul', 'rq', ...q.you.map(t => el('li', '', t)))), fold('Что проверено', q.yes.length, '', 0, el('ul', 'rq', ...q.yes.map(t => el('li', '', t)))), fold('Что не проверено и почему', q.no.length, '', 0, el('ul', 'rq', ...q.no.map(([t, w]) => el('li', '', el('b', '', t), el('small', '', w))))), fold('Версии и даты', '', '', 0, facts(q))];
  const hot = q => q.hot ? pill(`Срочных ${q.hot}`, 'bad') : pill('Срочных нет', 'good');
  const card = q => [
    el('div', 'hero auc', el('div', 'row', el('b', 'big g', name(q)), stand(q)), el('small', '', `${day(q.to)}, ${ago(q)}`), el('div', 'aut', el('b', '', String(total(q))), el('span', 'g', 'механик в аудите'), hot(q)), bar(q), legend(q)),
    q.end ? el('p', 'note', I('yes'), el('span', '', el('b', '', 'Итог. '), q.end)) : '', ...lists(q)];
  const show = q => sheet('Аудит ' + name(q), s => s.body.append(...card(q)));

  let again = () => {};
  const draw = () => again();
  // what the last audit means for a release: only the points in work, the put off ones are not counted. y: the chosen sections, U: updates-data.js
  // keep: already with the players, must stay; go: comes out now; wait: ready in the test game, its section is not chosen; left: not done yet; hold: urgent, for the main game and not done, so it is decided before the release
  const forRelease = (y, U) => {
    if (!last) return null; const r = { q: last, name: name(last), days: A.ago(last), keep: [], go: [], wait: [], left: [], off: last.took.filter(t => t[2] === '' && state(t)[0] === 'Отложено').length };
    for (const t of last.took.filter(t => t[2] === 'now')) { const on = t[3].split(' '), q = step(t), ev = /^test:(\w+)/.exec((q && q[3]) || ''), sec = ev ? ev[1] : (find(t[1]) || {}).sec;
      if (done(t[1])) { if (on.includes('main')) r.keep.push(t); } else if (!q || !q[1]) r.left.push(t); else if ((on.includes('main') || on.includes('test')) && U.items.some(x => x.id === sec)) r[y.some(x => x.id === sec) ? 'go' : 'wait'].push([...Array.from({ length: 6 }, (_, i) => t[i]), sec]); }
    const hot = t => /\bhot\b/.test(t[4]) && /\bmain\b/.test(t[3]); r.hold = [...r.left, ...r.wait].filter(hot); r.old = r.days > 30; return r;
  };
  // the points tied to a section, the put off ones too: [point, section id, why, is it ready in the test game]. go: the section the point itself comes out with
  const tied = (id, U) => (A.ties || []).filter(t => t[2] === id).map(([n, k, , why]) => { const q = A.list.find(q => q.n === n), t = q && q.took.find(t => t[0] === k); if (!t || done(t[1]) || t[2] === 'off') return null;
    const s = step(t), ev = /^test:(\w+)/.exec((s && s[3]) || ''), go = ev ? ev[1] : (find(t[1]) || {}).sec; return { t, id, why, name: `${name(q)} / № ${k}. ${name1(t)}`, ok: !!(s && s[1]), go: U.items.some(x => x.id === go) ? go : '' }; }).filter(Boolean);
  const near = (y, U) => y.flatMap(x => tied(x.id, U).filter(p => !p.ok || !y.some(z => z.id === p.go)).map(p => ({ ...p, x })));
  forReleaseText.tied = tied; forReleaseText.near = near;
  const nums = l => l.map(t => '№ ' + t[0]).join(', ');
  forReleaseText.of = forRelease; window.AUDITREL = forReleaseText;
  function forReleaseText(y, U) {
    const r = forRelease(y, U); if (!r) return ['Принятых аудитов ещё нет.']; const by = (l, f) => [...new Set(l.map(f))].map(k => [k, l.filter(t => f(t) === k)]), sec = id => (U.items.find(x => x.id === id) || {}).t || id;
    return [`Последний аудит: ${r.name}, ${day(r.q.to)}, ${ago(r.q)}.${r.old ? ' Давно: перед крупным выпуском лучше повторить.' : ''} Беру только пункты в работе, отложенные (${r.off}) не считаю.`,
      r.keep.length && `• Уже в основной, должны остаться: ${nums(r.keep)}. Сверь выпуск с нынешней основной.`, ...by(r.go, t => t[6]).map(([k, l]) => `• Выйдут с этим выпуском: ${nums(l)} (${sec(k)} [${k}])`),
      ...by(r.wait, t => t[6]).map(([k, l]) => `• Готовы в тесте, в этот выпуск не входят: ${nums(l)} (${sec(k)} [${k}])`), ...by(r.left, t => t[1]).map(([k, l]) => `• Ещё не сделаны: ${nums(l)} (${title(k)}${l.every(t => /base/.test(t[3])) ? ', нужна база' : ''})`),
      ...near(y, U).map(p => `• Желательно вместе с «${p.x.t}»: ${p.name}. ${p.why}. ${p.ok ? 'Готово в тесте, но не выбрано' : 'Ещё не сделано'}.`),
      r.hold.length ? `• На заливку влияет: да. Срочное для основной не сделано: ${nums(r.hold)}. Сначала решить.` : '• На заливку не влияет: срочных несделанных пунктов для основной игры нет.'].filter(Boolean);
  }
  window.AUDITVIEW = (box, redraw) => {
    again = redraw;
    const go = btn('b main wide', start, begun() ? `Отправить А-${N} ещё раз` : `Запустить аудит А-${N}`); go.id = 'run';
    const wait = begun() ? el('div', 'rw', el('span', 'open', tile('clock'), el('span', 'g', el('b', '', `А-${N}`), el('small', '', `Скопирован ${X.day(S.at)}. Напиши в чате «принят», и карточка появится здесь.`)), pill('Черновик', 'warn'))) : '';
    const old = A.list.slice(1).map(q => el('div', 'rw', btn('open', () => show(q), el('span', 'g', el('b', '', name(q)), el('small', '', `${day(q.to)}, механик ${total(q)}, открыто ${open(q).length}`)), stand(q), I('next'))));
    box.append(...[...(last ? card(last) : [el('div', 'hero auc', el('b', 'big', 'Принятых аудитов ещё нет'), el('p', 'small', 'Карточка появится, когда прочитаешь отчёт в чате и напишешь «принят».'))]), wait && el('div', 'group', wait), go, old.length ? block('Прошлые', el('div', 'group', ...old)) : '', el('div', 'group', el('div', 'rw', btn('open', rules, tile('book'), el('span', 'g', el('b', '', 'Правила аудита'), el('small', '', `Версия ${A.rules.v}, подтверждены тобой`)), I('next'))))].filter(Boolean));
  };
  addEventListener('storage', e => { if (e.key === KEY && !KIT.busy()) S = X.get(KEY); });
}
