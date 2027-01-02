// Аудит механик игры: карточки и правила карточки. Файл открытый: без ключей, почты, личных данных, подробностей об уязвимостях и обходах. Про защиту только нейтрально: «проверить защиту X». Полный отчёт остаётся в чате.
// Карточка появляется в list (новая сверху) только после «принят» владельца. Задним числом не правится: при закрытии добавляются st: 'closed' и end.
// n номер; from и to даты [ГГГГ-ММ-ДД]; main и test версии; by кто делал; yes что проверено; no что нет [что, почему]; sum {ok, part, bad, un}: работает, частично, не работает, не проверено; hot сколько срочных; you «не проверено, нужен ты»;
// took взятые пункты [номер из отчёта, id в plans.js, 'off' не делаем, 'now' делаем сейчас по слову владельца или '' отложено, что задевает исправление: 'main test base mod hub' через пробел, ставить всегда, метки через пробел: где both main test diff, статус part off0 un, срочность hot soon, необходимость pub want may, проверка run code; про защиту только где, название пункта, когда дело ушло из планов в done]: название и отметка берутся из шага «№ N. …» этого дела, состояние из «Планов», выбранному «делаем сейчас» поставить там p: 4; end итог по закрытию.
window.AUDITS = {
  // когда Claude последний раз сверял правила (rules.js, team.js) с проектом: нет ли устаревшего. Раз в 30 дней, иначе предупреждает «Записи в планах согласованы»
  rules: '2027-01-02',
  // проверки самого приложения: t название, on дата, d коротко, list [находка, ok сделано | now в работе | ask ждёт слова | no владелец отказался, где]. На выпуск игры не влияют
  hub: [{ t: 'Аудит HUGIN ID', on: '2027-01-02', d: 'Осмотрены все вкладки приложения и панель модерации: что понятно, что лишнее, что перегружено.', list: [
    ['«Игра»: «Основная» и «Тестовая» внутри шторки', 'ok', 'Главный экран'],
    ['Сократить список плиток', 'no', 'Главный экран'],
    ['Точки только там, где нужен ты', 'ok', 'Главный экран'],
    ['Поиск в верхнем ряду', 'ok', 'Главный экран'],
    ['«В тесте, выйдет позже» вместо «На потом»', 'ok', 'Обновления'],
    ['В карточке раздела сначала проверка', 'ok', 'Обновления'],
    ['«SQL за ПК»: одна строка сверху', 'ok', 'Обновления'],
    ['Исправления, аудит и задания рядом', 'ok', 'Обновления'],
    ['Старый аудит: сколько осталось сейчас', 'ok', 'Обновления'],
    ['Памятка «?» из трёх шагов', 'ok', 'Обновления'],
    ['«Портал сотрудников» разделить на три дела', 'ok', 'Планы'],
    ['«Ждёт тебя» по группам и со временем', 'ok', 'Планы'],
    ['Без цели одна строка', 'ok', 'Планы'],
    ['Правила по темам', 'ok', 'Правила и команда'],
    ['«Команда» без черновика', 'ok', 'Правила и команда'],
    ['Предложения одним коротким показом', 'ok', 'Правила и команда'],
    ['Правило № 6 короче', 'ask', 'Правила и команда'],
    ['«Тренировка», пока база не готова', 'ok', 'Тестировщик'],
    ['Пять главных обязанностей сначала', 'ok', 'Тестировщик'],
    ['Убрать пустые подписи', 'no', 'Тестировщик'],
    ['Строка «Аккаунт и отметки»', 'ok', 'Настройки и капля'],
    ['Сначала дело, потом фраза капли', 'ok', 'Настройки и капля'],
    ['Технические данные только владельцу', 'ok', 'Модерация'],
    ['«?» на экранах модерации', 'ok', 'Модерация'],
    ['«Матчи вдвоём» скрыть у живых игроков', 'ok', 'Модерация'],
    ['Модерация на «ты»', 'ok', 'Модерация'],
    ['Кто начал ссору', 'now', 'Модерация'],
  ] }],
  list: [
    { n: 1, from: '2026-12-25', to: '2026-12-25', main: '2.8.0', test: '519', by: 'Claude, с помощниками', sum: { ok: 148, part: 75, bad: 13, un: 10 }, hot: 5,
    yes: ['Аккаунты и данные', 'Награды и экономика', 'Режимы игры', 'Магазин и коллекции', 'Меню и визуал', 'Подготовка к PlayDev', '«Забыл пароль» и поддержка'],
    no: [['Настоящие базы', 'К ним Claude не обращается'], ['Сервер матчей', 'Нужны два телефона'], ['Страница PlayDev', 'Игра туда ещё не загружена'], ['Скорость на телефоне', 'На стенде её не измерить']],
    you: ['Вход и сохранения на телефоне', 'Safari на iPhone', 'Матч с двух телефонов'],
    took: [
      [1, 'fix281', 'now', 'main test', 'both off0 hot pub run', '«В игре» и подарки друзей'], [2, 'a1guard', 'now', 'main base', 'main', 'Защита, подробности в чате'], [3, 'a1guard', 'now', 'main base', 'main', 'Защита, подробности в чате'],
      [4, 'cleanup', '', 'main base', 'main off0 hot pub code'], [5, 'cleanup', '', 'main test base', 'both part soon pub run'], [6, 'a1guard', 'now', 'test base', 'test part soon pub run', 'Порядок сообщений в чате'],
      [7, 'mailback', '', 'test base', 'test'], [8, 'mailback', 'now', 'test base', 'test part soon pub run'], [9, 'mailback', '', 'test base mod', 'test part soon want run'],
      [10, 'mailback', '', 'test', 'test part soon want run'], [11, 'mailback', '', 'test', 'test un soon pub'], [12, 'mymy1tw9f3', '', 'test base mod', 'test'],
      [13, 'mymy1tw9f3', '', 'test base', 'test part soon pub run'], [14, 'mymy1tw9f3', '', 'test base mod', 'test part want code'], [15, 'policy', 'now', 'main test', 'both part soon pub run'],
      [16, 'policy', '', 'test base', 'test part soon pub code'], [17, 'cleanup', '', 'test base', 'test part soon pub code'], [18, 'policy', '', 'main test', 'both off0 soon pub code'],
      [19, 'modmain', '', 'test base mod', 'test'], [20, 'modmain', 'off', 'test', 'test'], [21, 'modmain', '', 'test base', 'test'],
      [22, 'modmain', '', 'main test base', 'both'], [23, 'modmain', '', 'main base', 'main part soon pub code'], [24, 'fix281', 'now', 'main test', 'both part hot pub run code', 'Награда сезона на двух устройствах'],
      [25, 'leaguepause', '', 'main test', 'both off0 soon pub run'], [26, 'a1game', 'now', 'main test', 'both part soon pub run code', 'Опыт за цели показан вдвое больше'], [27, 'a1days', '', 'main test', 'both part soon want run code'],
      [28, 'a1days', '', 'main test', 'both part soon want run'], [29, 'a1days', '', 'main test', 'both part soon want code'], [30, 'a1days', '', 'main test', 'both part soon want code'],
      [31, 'a1days', '', 'test', 'test part soon pub run'], [32, 'leaguepause', '', 'test', 'test off0 soon pub code'], [33, 'leaguepause', '', 'main test', 'both part soon want code'],
      [34, 'a1days', '', 'main test', 'both part pub code'], [35, 'a1game', 'now', 'main test', 'both part may code', 'Прерванный бой пропадает'], [36, 'a1days', '', 'main test', 'both part may code'],
      [37, 'nygifts', '', 'main test', 'both off0 may code'], [38, 'fix281', 'now', 'main test', 'both off0 soon pub run', 'Сбой в момент итогов'], [39, 'fix281', 'now', 'main test', 'both part soon pub run', 'Награда за бой считается один раз'],
      [40, 'a1game', 'now', 'main test', 'both part soon want run', 'Хардкор: числа при делении'], [41, 'a1game', 'now', 'main test', 'both part soon want code', 'Рейд: ядро обещает «урон ×3»'], [42, 'leaguepause', '', 'main test', 'diff part soon pub run'],
      [43, 'a1ui', '', 'main test', 'both part want run'], [44, 'a1ui', '', 'main test', 'both part want run'], [45, 'a1ui', '', 'main', 'main part want run'],
      [46, 'a1game', 'now', 'main test', 'both part may code', 'Хардкор: два разных числа про стаю'], [47, 'duo', '', 'main test', 'diff part may run'], [48, 'a1ui', 'off', 'test', 'test part may run'],
      [49, 'fix281', 'now', 'main test', 'both part soon pub run', 'Двойное нажатие покупает второй предмет'], [50, 'a1game', 'now', 'main test', 'both off0 soon pub run', 'Два титула нельзя получить'], [51, 'a1game', 'now', 'main test', 'both part soon pub code', 'Справка «Коллекции»'],
      [52, 'a1game', 'now', 'main test', 'both part soon want run', 'Кнопки обмена осколков'], [53, 'a1game', 'now', 'test hub', 'test part soon pub run', 'Английский в магазине'], [54, 'leaguepause', '', 'main test', 'both part soon want code'],
      [55, 'leaguepause', '', 'test', 'test part soon pub run'], [56, 'wallet', '', 'main test base', 'both off0 soon want run'], [57, 'a1days', '', 'main test', 'both off0 want run'],
      [58, 'a1game', 'now', 'main test', 'both part want run code', 'Неверные подписи предметов'], [59, 'a1days', '', 'main', 'main part want code'], [60, 'a1game', 'now', 'main test', 'both part want code', 'Справка архива и достижений'],
      [61, 'a1game', 'now', 'main test', 'both part may run code', 'Мелочи в магазине'], [62, 'fix281', 'now', 'main test', 'both part soon pub run', 'Обновление игры после боя'], [63, 'fix281', 'now', 'test', 'test part soon pub run', 'Окна после боя'],
      [64, 'fix281', 'now', 'main test', 'main off0 soon pub run', 'Политика вместо игры без сети'], [65, 'a1game', 'now', 'main test', 'both off0 soon pub run', 'Кнопка «Назад» на телефоне'], [66, 'modmain', 'now', 'main test base', 'diff part soon pub run code'],
      [67, 'modmain', '', 'test', 'test un soon pub code'], [68, 'a1ui', 'now', 'test hub', 'test part soon pub code'], [69, 'a1ui', '', 'main test', 'both part want run'],
      [70, 'a1ui', '', 'main', 'main part want run'], [71, 'a1game', 'now', 'main test', 'both part want run', 'Награды престижа обрезаны'], [72, 'a1ui', '', 'main test', 'both part want run'],
      [73, 'a1ui', '', 'test', 'test part want run'], [74, 'a1game', 'now', 'test', 'test part want code', 'Номер версии в тесте'], [75, 'a1ui', '', 'main test', 'both part may code'],
      [76, 'a1ui', '', 'main test', 'both part may run code'], [77, 'playdev', '', 'main test', 'both'], [78, 'playdev', 'now', 'hub', 'test off0 soon pub run'],
      [79, 'playdev', '', 'main test', 'both part soon pub run'], [80, 'policy', 'now', 'main test', 'both part soon pub code'], [81, 'playdev', '', 'main test', 'both part soon pub code'],
      [82, 'playdev', '', 'main', 'main part soon pub code'], [83, 'playdev', '', 'main test', 'both part soon pub run'], [84, 'playdev', '', 'main test', 'both part soon pub code'],
      [85, 'playdev', '', 'main test', 'both part want code'], [86, 'playdev', '', 'main test', 'both part want run'], [87, 'playdev', '', 'main test', 'both part want code'],
      [88, 'a1ui', '', 'main test', 'both part want run code'], [89, 'a1ui', '', 'main test', 'both part want code'], [90, 'mymy1tw9f3', 'now', 'test base', 'test part may run code']] },
  ],
  rules: {
    v: 3, on: '25 декабря', list: [
      ['Когда запускать', 'Обычно перед крупным обновлением, раз в неделю или раз в месяц. Мелкие ежедневные правки аудита не требуют, кроме тех, что трогают аккаунты, награды, базу или защиту.'],
      ['Номер', 'А-1, А-2, А-3 и дальше по порядку.'],
      ['Что хранится', 'Карточка и взятые пункты. В карточке: даты начала и конца, версии (сборки основной и теста), кто делал, охват (что проверено, что нет и почему), счётчики по статусам, сколько срочных, список «не проверено, нужен ты».'],
      ['Взятые пункты', 'Каждый ссылается на запись в «Планах» и на номер из отчёта, например А-3 / №7. Выбранное «делаем сейчас» получает метку «Будем делать сейчас», остальное остаётся отложенным. У каждого видно, что заденет исправление: основную игру, тест, базу, панель или HUGIN ID.'],
      ['Чего нет в карточке', 'Ключей, почты, личных данных, подробностей об уязвимостях и способов обхода. Про защиту только нейтральная строка вроде «проверить защиту X». Полный отчёт и подробности остаются в чате.'],
      ['Статус', 'Черновик, принят тобой, закрыт (когда все взятые пункты сделаны или сняты). Задним числом карточка не правится, добавляется только «итог по закрытию». Карточка создаётся только после твоего «принят».'],
      ['Цепочка', 'Следующий аудит начинается с открытых пунктов прошлого и списка «не проверено».'],
      ['Где искать', '«Обновления», вкладка «История», «Аудит»: последний аудит, дата и сколько дней назад.'],
      ['Метки', 'Те же, что уже есть в приложении, плюс «Будем делать сейчас». У каждого пункта: где, статус, срочность, необходимость и как проверено.'],
    ],
  },
  // связи: пункт аудита желательно выпускать вместе с разделом. Новому пункту связь ставить сразу, как аудит принят. Нет строки: пункт общий и в выпусках не всплывает.
  // [номер аудита, № пункта, id раздела, почему коротко]. Выпуск не держит, только напоминает. Карточки аудита не меняет
  ties: [
    [1, 51, 'skins', 'Справка «Коллекции» должна совпадать с новой коллекцией'],
    [1, 31, 'chests', 'Справка о повторах должна совпадать с новыми сундуками'],
    [1, 52, 'chests', 'Повторы дают осколки, и обмен должен быть понятным'],
    [1, 53, 'english', 'Иначе в английском магазине останутся русские слова'],
    [1, 73, 'english', 'Иначе в английской версии останутся русские слова'],
    [1, 19, 'moder', 'Права модераторов проверить до выхода модерации'],
    [1, 21, 'moder', 'Фильтр работает вместе с модерацией'],
    [1, 22, 'moder', 'Спам станет заботой модераторов'],
    [1, 66, 'moder', 'Правила и апелляция нужны вместе с модерацией'],
    [1, 67, 'moder', 'Без апелляции нельзя оспорить наказание'],
    [1, 16, 'dm', 'Политика выходит вместе с проверкой сообщений'],
    [1, 18, 'dm', 'От возраста зависит, кому открыто общение'],
    [1, 23, 'dm', 'Это про те же личные сообщения'],
    [1, 6, 'chat4', 'Это про тот же чат'],
    [1, 7, 'account', 'Часть заявки «Забыл пароль»'],
    [1, 9, 'account', 'Часть заявки «Забыл пароль»'],
    [1, 10, 'account', 'Часть заявки «Забыл пароль»'],
    [1, 11, 'account', 'Без неё новый пароль не поставить'],
    [1, 89, 'account', 'Это про ту же смену пароля'],
    [1, 12, 'support', 'Нужно для монет из обращений'],
    [1, 13, 'support', 'Нужно для монет из обращений'],
    [1, 14, 'support', 'Нужно для монет из обращений'],
    [1, 32, 'online', 'Это про ту же паузу лиг'],
    [1, 55, 'online', 'Это про ту же паузу лиг'],
    [1, 56, 'inventory', 'Это тот же переход покупок на сервер'],
  ],
  // the points tied to a section, the put off ones too: what it is, why, is it ready in the test game (ok), the section it comes out with itself (go), its record in the plans (id)
  // a step «№ 33, 54, 55. …» closes several points of the audit at once
  has: (t, n) => { const m = /^№ ([\d, ]+)\. /.exec(t); return !!m && m[1].split(', ').includes(String(n)); },
  tied: id => {
    const A = window.AUDITS, P = window.PLANS, all = P.groups.flatMap(g => g[3]);
    return A.ties.filter(t => t[2] === id).map(([n, k, , why]) => {
      const q = A.list.find(q => q.n === n), t = q && q.took.find(t => t[0] === k), x = t && all.find(x => x.id === t[1]); if (!x || t[2] === 'off') return null;
      const s = (x.parts || []).find(v => A.has(v[0], k)); if (!s) return null; const ev = /^test:(\w+)/.exec(s[3] || ''), go = ev ? ev[1] : x.sec;
      return { key: `${n}-${k}`, id: x.id, why, no: `А-${n} / № ${k}`, t: s[0].replace(/^№ [\d, ]+\. /, ''), ok: !!s[1], soon: /\bpub\b/.test(t[4]), go: window.UPDATES.items.some(i => i.id === go) ? go : '' };
    }).filter(Boolean);
  },
  // what is better done before these sections go out: not made yet, or made and left behind. no: what the owner said he does not need in this release {'1-41:r2': 1}
  near: (ids, rel, no) => ids.flatMap(id => window.AUDITS.tied(id).filter(p => (!p.ok || !ids.includes(p.go)) && !(no || {})[`${p.key}:${rel}`]).map(p => ({ ...p, x: id }))).sort((a, b) => b.soon - a.soon),
  // days since the last one, counted by dates
  ago: q => { const d = new Date(), a = new Date(q.to + 'T00:00'); return Math.max(0, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - a) / 864e5)); },
};
