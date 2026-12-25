'use strict';
// «Аудит»: the last check of the whole game, the cards of the past ones and the text that starts the next. Data and rules are in audit.js.
{
  const { $, el, I, btn, pill, tile, block, sheet, ask, press } = KIT, A = window.AUDITS, X = window.STATE, P = window.PLANS, KEY = 'kapliadmin:audit', LOOK = +(new URLSearchParams(location.search).get('v')) || 1;
  const last = A.list[0], N = (last ? last.n : 0) + 1, name = q => 'А-' + q.n, day = d => X.day(d + 'T12:00'), n3 = X.n3, ago = q => { const n = A.ago(q); return n ? n3(n, 'день', 'дня', 'дней') + ' назад' : 'сегодня'; };
  let S = X.get(KEY); const begun = () => S.n === N && S.at;
  // the state of a taken point is the state of its plan
  const find = id => X.all.find(x => x.id === id), done = id => P.done.some(d => d[5] === id), prio = x => (P.mine().p || {})[x.id] || x.p || 2;
  const state = ([, id, off]) => { const x = find(id); return off ? ['Снято', ''] : done(id) ? ['Готово', 'good'] : !x ? ['Нет в планах', 'bad'] : x.st === 'work' ? ['Делается', 'good'] : prio(x) === 4 ? ['Сейчас', 'warn'] : ['Отложено', '']; }, open = q => q.took.filter(t => !['Снято', 'Готово'].includes(state(t)[0]));
  const title = id => (find(id) || {}).t || (P.done.find(d => d[5] === id) || [])[2] || id;
  const stand = q => q.st === 'closed' ? pill('Закрыт', 'good') : pill('Принят тобой', 'good');
  const KINDS = [['ok', 'Работает', 'k1'], ['part', 'Частично', 'k2'], ['bad', 'Не работает', 'k3'], ['un', 'Не проверено', 'k4']], total = q => KINDS.reduce((n, [k]) => n + q.sum[k], 0);

  // ---------- the text for the chat ----------
  const text = () => {
    const op = last ? open(last).map(t => `• ${name(last)} / №${t[0]}: ${title(t[1])} [${t[1]}]`) : [], un = last ? [...last.no.map(([t]) => t), ...last.you].map(t => '• ' + t) : [], part = (h, a) => a.length ? `\n${h}\n${a.join('\n')}\n` : '';
    return `Проведи аудит механик игры «Капли 3D». Номер аудита: А-${N}. ${last ? `Прошлый аудит: ${name(last)} от ${day(last.to)}, основная ${last.main}, тест ${last.test}.` : 'Это первый аудит.'}
${part('ОТКРЫТО С ПРОШЛОГО:', op)}${part('НЕ ПРОВЕРЕНО В ПРОШЛЫЙ РАЗ:', un)}
Режим: только чтение и проверка. Ничего не правь в игре, файл «Правила и условия новостей» не меняй, в базу ничего не пиши, настоящие аккаунты и основную базу не трогай, ничего не заливай. Слово «заливай» в этом тексте не означает разрешения. Проверяй main и test по коду, запуски делай только на тестовой сборке.

Порядок: сначала открытые пункты прошлого аудита и список «не проверено»; затем всё, что менялось с даты прошлого аудита (по истории репозитория); затем остальные механики по важности: аккаунты и данные, награды и экономика, режимы игры, магазин и коллекции, меню и визуал, мелочи. Используй помощников параллельно. После каждой области сохраняй результат в черновик отчёта (локальный файл, не в репозиторий), чтобы после остановки по лимиту продолжить с того же места.

Мне вопросов не задавай: неясное решай разумно и записывай допущение в отчёт. Каждую находку помечай: «проверено» (по коду или запуском) или «предположение».

Отчёт только мне в чат. Сверху сводка: сколько механик, сколько срочных, пять главных проблем, соотношение «проверено по коду / проверено запуском / не проверено». Дальше пронумерованный список (1, 2, 3…) по областям, не больше трёх строк на пункт, пригодный для переноса в «Планы». По каждой механике: название, где (основная / тест / обе / расходятся), статус (работает / частично / не работает / не проверено), срочность, необходимость, что не так, как проверил, что нужно от меня. Метки как в «Капли Админ»; если нужной нет, перечисли в конце, какие нужны. Отдельным списком: «не проверено, нужен ты».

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
  const took = q => q.took.map(t => { const a = el('a', 'open', el('span', 'g', el('b', '', title(t[1])), el('small', '', `${name(q)} / №${t[0]}`)), pill(...state(t)), I('next')); a.href = 'plans.html#p-' + t[1]; return el('div', 'rw', a); });
  const facts = q => el('dl', 'auf', ...[['Даты', q.from === q.to ? day(q.to) : `${day(q.from)} – ${day(q.to)}`], ['Основная', q.main], ['Тест', q.test], ['Кто делал', q.by]].flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)]));
  const cells = q => el('div', 'aun', ...KINDS.map(([k, t, c]) => el('div', c, el('b', '', String(q.sum[k])), el('small', '', t))));
  const bar = q => { const b = el('div', 'aub', ...KINDS.map(([k, t, c]) => { const i = el('i', c); i.style.flexGrow = q.sum[k]; return i; })); b.setAttribute('role', 'img'); b.setAttribute('aria-label', KINDS.map(([k, t]) => `${t}: ${q.sum[k]}`).join(', ')); return b; };
  const legend = q => el('ul', 'aul', ...KINDS.map(([k, t, c]) => el('li', '', el('i', c), el('span', 'g', t), el('b', '', String(q.sum[k])))));
  const lists = q => [fold('Взято в работу', `Открыто ${open(q).length}`, open(q).length ? 'warn' : 'good', LOOK !== 3, el('div', 'group in', ...took(q))), fold('Не проверено, нужен ты', q.you.length, q.you.length ? 'warn' : 'good', 0, el('ul', 'rq', ...q.you.map(t => el('li', '', t)))), fold('Что проверено', q.yes.length, '', 0, el('ul', 'rq', ...q.yes.map(t => el('li', '', t)))), fold('Что не проверено и почему', q.no.length, '', 0, el('ul', 'rq', ...q.no.map(([t, w]) => el('li', '', el('b', '', t), el('small', '', w))))), ...(LOOK === 3 ? [] : [fold('Версии и даты', '', '', 0, facts(q))])];
  const hot = q => q.hot ? pill(`Срочных ${q.hot}`, 'bad') : pill('Срочных нет', 'good');
  const card = q => [
    LOOK === 1 ? el('div', 'hero auc', el('div', 'row', el('b', 'big g', name(q)), stand(q)), el('small', '', `${day(q.to)}, ${ago(q)}. Проверено механик: ${total(q)}`), cells(q), el('div', 'row', hot(q)))
      : LOOK === 2 ? el('div', 'hero auc', el('div', 'row', el('b', 'big g', name(q)), stand(q)), el('small', '', `${day(q.to)}, ${ago(q)}`), el('div', 'aut', el('b', '', String(total(q))), el('span', 'g', 'механик проверено'), hot(q)), bar(q), legend(q))
      : el('div', 'hero auc', el('div', 'row', el('b', 'big g', name(q)), stand(q)), facts(q), el('p', 'aus', `Механик ${total(q)}: `, ...KINDS.flatMap(([k, t], i) => [i ? ', ' : '', t.toLowerCase() + ' ', el('b', '', String(q.sum[k]))])), el('div', 'row', hot(q))),
    q.end ? el('p', 'note', I('yes'), el('span', '', el('b', '', 'Итог. '), q.end)) : '', ...lists(q)];
  const show = q => sheet('Аудит ' + name(q), s => s.body.append(...card(q)));

  function draw() {
    const home = el('a', 'icon', I('back')); home.href = './'; home.setAttribute('aria-label', 'На главный экран');
    const go = btn('b main wide', start, begun() ? `Отправить А-${N} ещё раз` : `Запустить аудит А-${N}`); go.id = 'run';
    const wait = begun() ? el('div', 'rw', el('span', 'open', tile('clock'), el('span', 'g', el('b', '', `А-${N}`), el('small', '', `Скопирован ${X.day(S.at)}. Напиши в чате «принят», и карточка появится здесь.`)), pill('Черновик', 'warn'))) : '';
    const old = A.list.slice(1).map(q => el('div', 'rw', btn('open', () => show(q), el('span', 'g', el('b', '', name(q)), el('small', '', `${day(q.to)}, механик ${total(q)}, открыто ${open(q).length}`)), stand(q), I('next'))));
    $('app').replaceChildren(el('div', 'top', home, el('h1', '', 'Аудит'), ask('audit')), ...(last ? card(last) : [el('div', 'hero auc', el('b', 'big', 'Принятых аудитов ещё нет'), el('p', 'small', 'Карточка появится, когда прочитаешь отчёт в чате и напишешь «принят».'))]), wait && el('div', 'group', wait), go, old.length ? block('Прошлые', el('div', 'group', ...old)) : '', el('div', 'group', el('div', 'rw', btn('open', rules, tile('book'), el('span', 'g', el('b', '', 'Правила аудита'), el('small', '', `Версия ${A.rules.v}, подтверждены тобой`)), I('next')))));
  }
  draw(); addEventListener('storage', e => { if (!KIT.busy()) { S = X.get(KEY); draw(); } });
}
