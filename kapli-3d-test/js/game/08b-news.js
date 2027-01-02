  // ================= menus, part: updates feed: the news list, the update cards and their live scenes (was in 08-menus.js; the files are joined in order by js/loader.js) =================
  // ---- updates feed: short, player-facing notes (newest first) ----
  const NEWS = [
    { id: 207, ver: '2.12.0', date: '2 января', title: 'Бой стал понятнее',
      lead: 'Сразу видно, кого можно съесть, кто под щитом и почему не получается.',
      tall: true,
      hero: { pic: '212_menu', body: '<p>Новые кольца, видимый щит и короткие подсказки прямо в бою. Правила и баланс прежние.</p><p>Спасибо <b>abesmon</b> с PlayDev за отзыв: с него всё и началось.</p><p>Ещё в рейтинге монет есть список «За неделю».</p>' },
      cards: [
        { g: 'Игра', t: 'Кольца', s: 'Три понятных вида', l: 'Кольцо под каплей сразу говорит, что с ней делать.', i: '◎', pic: '212_rings',
          b: '<ul><li>Ровное зелёное: можно съесть.</li><li>Красное с зубцами: она может съесть тебя.</li><li>Пунктирное: пока нельзя.</li><li>Кольца отличаются формой, поэтому видны и без цвета.</li></ul>' },
        { g: 'Игра', t: 'Щит и подсказки', s: 'Почему не съесть', l: 'Не получается съесть каплю? Игра скажет почему.', i: '⛨', pic: '212_shield',
          b: '<ul><li>Исправлено: щит соперника теперь виден.</li><li>Причина под каплей: «Под щитом 3 с» или «Почти равны».</li><li>Стал медленнее? Надпись покажет, на сколько секунд.</li><li>Каждая подсказка появляется несколько раз и больше не мешает.</li></ul>' },
        { g: 'Игра', t: 'Обучение', s: 'Новый шаг', l: 'Учебный бой показывает, кого пока не съесть.', i: '✓', pic: '212_tut',
          b: '<ul><li>Новый шаг «Пока нельзя»: капля под щитом и капля почти твоего размера.</li><li>Пройти обучение ещё раз можно в любой момент.</li></ul>' },
        { g: 'Меню', t: 'Окна выбора', s: 'Легко попасть пальцем', l: 'Сортировка и другие списки открываются окном игры.', i: '☰', pic: '212_pick',
          b: '<ul><li>Сортировка, виды предметов, облик способности и причина жалобы.</li><li>Крупные кнопки вместо списка телефона.</li><li>Исправлено: готовые фразы больше не появляются в «Личных» и «Системных».</li></ul>' } ],
      items: [
      'Кольца: ровное зелёное можно съесть, красное с зубцами опасно, пунктирное пока нельзя.',
      'Исправлено: щит соперника теперь виден.',
      'Если съесть каплю не получается, игра коротко скажет почему. Замедление тоже подписано.',
      'Обучение: новый шаг «Пока нельзя».',
      'Сортировка, виды предметов и причина жалобы открываются крупным окном игры.',
      'Рейтинг монет: список «За неделю».',
      'Исправлено: готовые фразы больше не появляются в «Личных» и «Системных».',
      'Спасибо abesmon с PlayDev за отзыв: с него всё и началось.' ] },
    { id: 206, ver: '2.10.7', date: '27 декабря', title: 'Мы вышли на PlayDev', kind: 'patch',
      lead: 'В «Капли» теперь можно играть и на площадке PlayDev. В честь выхода дарим два промокода.',
      items: [
      'Промокод <b>NewPlayDev</b>: 6 000 ◆, до 3 января включительно.',
      'Промокод <b>ChatPlayDev</b>: 2 000 ◆, до 3 января включительно.',
      'Куда вводить: «Настройки» в главном меню, строка «Промокод», впиши код и нажми «Активировать». Нужен аккаунт, каждый код срабатывает один раз.',
      'Исправлено: случайная клавиша больше не отвечает на вопрос про 14 лет.',
      'Общение закрылось по ошибке? Открой «Чат» и нажми «Ошибка в ответе?».',
      'Календарь другого игрока показывает месяц до сегодняшнего дня.',
      'Магазин, сундуки и коллекция помещаются на экран без прокрутки.',
      'Чат: сообщения видно над клавиатурой и на любом фоне. Вне чата игра всегда горизонтально.',
      'Ответ на заявку «Забыли пароль?» приходит в «Системные», даже если ты уже вошёл.' ] },
    { id: 205, ver: '2.10.0', date: '27 декабря', title: 'Обновлённая коллекция, личный чат переехал', kind: 'season',
      lead: 'Новый вид у скинов, эффектов и питомцев, а личные сообщения переехали в «Чат».',
      tall: true,
      hero: { pic: '210_menu', body: '<p>Обновлены 72 предмета, у чата новые вкладки, профиль помещается на один экран.</p><p>Твои вещи, монеты и рекорды на месте. Лиги на паузе, награды за очки начислены.</p><p>Нажимай на плитки или листай стрелками.</p>' },
      cards: [
        { g: 'Коллекция', t: 'Коллекция', s: 'Новый вид 72 предметов', l: 'Скины, эффекты и питомцы выглядят лучше.', i: '◆', pic: '210_skins',
          b: '<ul><li>Новый вид у 35 скинов, 19 эффектов и 18 питомцев.</li><li>Ещё 24 скина доработаны.</li><li>Все твои вещи остаются у тебя.</li><li>8 старых фонов профиля больше не выпадают. У кого они есть, у тех останутся.</li></ul>' },
        { g: 'Коллекция', t: 'Сундуки', s: 'Осколки за повтор', l: 'Повтор теперь даёт осколки для «Мастерской».', i: '❖', pic: '210_chest',
          b: '<ul><li>Если повтор больше ничего не даёт: 6, 8, 10 или 15 осколков. Чем реже вещь, тем больше.</li><li>Монет за такой повтор вдвое меньше, чем раньше.</li><li>Выпал эпический или легендарный повтор: сундук один раз пробует выдать другую вещь.</li></ul>' },
        { g: 'Меню', t: 'Чат', s: 'Личный чат переехал', l: 'Личные переехали сюда, «Системные» новые.', i: '✉', pic: '210_chat',
          b: '<ul><li>Личные сообщения переехали сюда из «Друзей».</li><li>«Системные»: ответы на жалобы и заявки. Их видишь только ты.</li><li>Запретили писать? Видно причину и сколько осталось.</li><li>Общение открыто с 14 лет, игра спросит об этом один раз.</li></ul>' },
        { g: 'Режимы', t: 'Онлайн', s: 'Лиги на паузе', l: 'Лиги закрыты, пока мы готовим бои с живыми соперниками.', i: '⇄', pic: '210_online',
          b: '<ul><li>Закрыты лиги, Хаос-лига и «Королевская битва».</li><li>Награда за сезон начислена один раз, по твоим очкам.</li><li>Очки, значки и вещи лиг остаются у тебя.</li><li>Что откроется вместе с онлайном, написано в окне «Онлайн».</li></ul>' },
        { g: 'Меню', t: 'Профиль', s: 'Всё на одном экране', l: 'Карточка, счётчики и разделы видно сразу.', i: '☺', pic: '210_profile',
          b: '<ul><li>Награды престижа открываются отдельно.</li><li>В «Оформлении» карточка всегда перед глазами.</li><li>Гость видит, что доступно без аккаунта и что даёт вход.</li></ul>' },
        { g: 'Техника', t: 'Аккаунт', s: 'Пароль и секретное слово', l: 'Аккаунт легче защитить и вернуть.', i: '⚿', pic: '210_pass',
          b: '<ul><li>Пароль можно сменить прямо в игре.</li><li>Секретное слово поможет доказать, что аккаунт твой.</li><li>«Забыли пароль?» открывает заявку, ответ придёт в игру.</li><li>Включаем постепенно: если пока недоступно, загляни позже.</li></ul>' },
        { g: 'Техника', t: 'Поддержка', s: 'Ответ прямо в игре', l: 'Напиши нам из настроек и там же прочитай ответ.', i: '?', pic: '210_sup',
          b: '<ul><li>Писать можно и без аккаунта, до 3 обращений в день.</li><li>Видно, что обращение взяли в работу и чем всё закончилось.</li><li>Включаем постепенно: если пока недоступно, игра подскажет, куда написать.</li></ul>' },
        { g: 'Игра', t: 'Исправления', s: 'Бой больше не пропадает', l: 'Мелочи, которые мешали играть.', i: '✓', pic: '210_cut',
          b: '<ul><li>Игра закрылась в бою? Награду получишь при следующем запуске.</li><li>«Назад» на телефоне закрывает окно, а не игру.</li><li>На компьютере Esc ставит бой на паузу.</li><li>Шипастые шары видно на мини-карте.</li><li>Сообщения держатся 4,5 секунды вместо 1,5.</li></ul>' } ],
      items: [
      'Коллекция: новый вид у 35 скинов, 19 эффектов и 18 питомцев, ещё 24 скина доработаны. Твои вещи остаются у тебя.',
      'Сундуки: за повтор дают осколки, монет за него вдвое меньше, чем раньше.',
      'Чат: личные сообщения переехали сюда из «Друзей», рядом новая вкладка «Системные», её видишь только ты. Общение открыто с 14 лет.',
      'Лиги, Хаос-лига и «Королевская битва» на паузе. Награда за сезон начислена, очки и вещи остаются.',
      'Профиль помещается на один экран.',
      'Аккаунт и поддержка: смена пароля, секретное слово, заявка «Забыли пароль?», обращения прямо в игре. Включаем постепенно.',
      'Исправления: прерванный бой засчитывается, «Назад» закрывает окно, Esc ставит паузу, шипы видно на мини-карте, окно нового пароля больше не пропадает.' ] },
    { id: 204, ver: '2.9.0', gift: 500, giftBefore: 162,   // the gift of 1.6.5: only to those who never got it
      date: '25 декабря', title: 'Спокойная тема и помощь новичкам',
      lead: 'Меню бывает светлым, а новичку игра сама покажет, что делать. Весь твой прогресс на месте.',
      tall: true,   // a narrow picture (_s) for small phones, so that nothing is cut off
      hero: { pic: '29_menu', body: '<p>Светлое меню на выбор, обучение и тур стали понятнее, появились подсказки к режимам.</p><p>У каждого скина свой стиль, следы исправлены.</p><p>Нажимай на плитки или листай стрелками.</p>' },
      cards: [
        { g: 'Меню', t: 'Спокойная тема', s: 'Светлое меню на выбор', l: 'Меню бывает светлым, без ярких цветов.', i: '◐', pic: '29_calm',
          b: '<ul><li>Включается в настройках: «Оформление», «Тема меню».</li><li>Меняются только меню и окна, бой остаётся тёмным.</li><li>Прежний вид никуда не делся, вернуть его можно там же.</li></ul>' },
        { g: 'Игра', t: 'Обучение', s: 'Стало понятнее', l: 'Учебный бой стал понятнее.', i: '✓', pic: '29_tutor',
          b: '<ul><li>Новый шаг «Бонусы».</li><li>Нужная кнопка мигает, когда приходит её черёд.</li><li>Исправлено: охотник съедал новичка раньше, чем тот дочитает подсказку.</li></ul>' },
        { g: 'Меню', t: 'Тур по меню', s: 'Стал короче', l: 'Тур по меню стал короче.', i: '➤', pic: '29_tour',
          b: '<ul><li>Семь главных кнопок вместо тринадцати, остальные по желанию.</li><li>Можно вернуться на шаг назад.</li><li>Исправлено: подсказка закрывала кнопку, о которой рассказывает.</li></ul>' },
        { g: 'Режимы', t: 'Подсказки режимов', s: 'Как победить', l: 'Перед первым боем игра объясняет правила.', i: '?', pic: '29_hint',
          b: '<ul><li>До трёх коротких строк: чем режим отличается и как победить.</li><li>«Подробнее» открывает полное описание.</li><li>Показать подсказки снова можно в «Информации».</li></ul>' },
        { g: 'Коллекция', t: 'Стиль скина', s: '13 стилей', l: 'У каждого скина теперь есть свой стиль.', i: '◆', pic: '29_style',
          b: '<ul><li>Он написан в карточке скина, строка «Сеттинг».</li><li>«Космос», «Море», «Ретро-неон» и другие, всего 13.</li></ul>' },
        { g: 'Коллекция', t: 'Следы и эволюции', s: 'Исправления', l: 'Следы и формы скинов лучше видно в бою.', i: '☄', pic: '29_trail',
          b: '<ul><li>След больше не теряется у крупной капли.</li><li>Следы скинов с эволюцией переделаны: раньше они отличались в основном цветом.</li><li>Формы «Скелетона», «Магната» и «Созвездия» теперь видно в бою.</li><li>«Тропа титанов», «Неоновый ореол» и «Шестерёнки» работают всегда, а не только при рывке.</li></ul>' } ],
      items: [
      'Спокойная тема. Светлое меню на выбор: Настройки → «Оформление». Бой остаётся тёмным.',
      'Обучение стало понятнее: новый шаг «Бонусы», нужная кнопка мигает.',
      'Тур по меню стал короче: семь главных кнопок, остальные по желанию.',
      'Подсказки режимов. Перед первым боем в режимах с особыми правилами игра коротко объясняет, как победить.',
      'Свой стиль у каждого скина. Его видно в карточке скина: «Космос», «Море», «Ретро-неон» и другие, всего 13.',
      'Следы и эволюции исправлены: след больше не теряется у крупной капли.' ] },
  ];
  // every entry is marked by scale: patch (small fixes), update (content and balance), season (big systems)
  const NEWS_KIND = { patch: ['k-patch', '🟢 Патч'], update: ['k-update', '🔵 Обновление'], season: ['k-season', '⭐ Сезон'] };
  const newsKind = n => { const k = NEWS_KIND[n.kind || 'update']; return `<i class="news-kind ${k[0]}">${k[1]}</i>`; };
  // 2.7: compact — one line per entry (type mark · version · title · date), the first 6 changes shown, the rest under «ещё N»
  const NEWS_SHOW = 6;
  // ---- 2.7: the current update as cards (a hero and a grid), each opens big; the older ones folded in «Архив обновлений» as text ----
  const NW_VIS = {
    icons: () => `<div class="nw-v nw-icons">${['chat', 'friends', 'rating', 'trophy', 'gift', 'shop', 'workshop', 'palette', 'swords', 'compass'].map(n => `<ui-i n="${n}"></ui-i>`).join('')}</div>`,
    names: () => `<div class="nw-v nw-names">${[['1', 'Вспышка', '★3 · Гроза колоссов', '48 200'], ['2', 'Спутник', '★1 · Мастер оружия', '41 750'], ['3', 'Зефир', '★1 · Хищник', '39 900']].map(([n, a, b, m]) => `<span><i>${n}</i><b>${a}<small>${b}</small></b><em>${m}</em></span>`).join('')}</div>`,
    fixes: () => `<div class="nw-v nw-names nw-fixes">${['Ещё раунд', 'Пауза в «Хардкоре»', 'Красное кольцо', 'Кнопка «Назад»'].map(t => `<span><i>✓</i><b>${t}</b></span>`).join('')}</div>`,
    chars: () => `<div class="nw-v nw-chars">${CHARS.map(c => `<span style="--c:${c.color}"><i>${c.icon}</i>${c.name}</span>`).join('')}</div>`,
    events: () => `<div class="nw-v nw-ev">${EVENTS.map(e => `<span style="--c:${e.color}">${e.name}</span>`).join('')}</div>`,
    rb: () => `<div class="nw-v nw-rb"><span class="r1"><b>Рывок</b><small>обычное</small></span><span class="r3"><b>Пульс</b><small>эпическое</small></span><span class="r4"><b>Дыра</b><small>легендарное</small></span></div>`,
    raid: () => `<div class="nw-v nw-raid">${[['I', 30], ['II', 45], ['III', 62], ['IV', 80], ['V', 100]].map(([r, h]) => `<span style="--h:${h}"><b>${r}</b></span>`).join('')}</div>`,
    abil: () => `<div class="nw-v nw-swap"><span class="old">Скачок</span><b>→</b><span class="new">Метка</span><span class="old">Маскировка</span><b>→</b><span class="new">Засада</span></div>`,
    online: () => DUO_SOON ? `<div class="nw-v nw-link"><span class="code">СКОРО</span><span class="lnk">⏳ переезжаем в онлайн</span></div>` : `<div class="nw-v nw-link"><span class="code">K7M-4QX</span><span class="lnk">🔗 Поделиться ссылкой</span></div>`,
    pause: () => `<div class="nw-v nw-pause"><span class="hd">⏸ Твои бафы</span><span>Скорость +6%</span><span>Магнит +10%</span><span class="ep">Хищник +18%</span><span class="bad">Вязкость −5%</span></div>`,
    skins: () => `<div class="nw-v nw-skins">${['h_valentine', 's_7', 'h_halloween'].map(f => `<img src="news/27_${f}.webp" alt="" loading="lazy">`).join('')}</div>`,
    deco: () => `<div class="nw-v nw-deco"><span class="fr fn fr-l" style="--a:#22e6ff;--b:#b26bff">Капля</span>${titleTag('tt_sk13')}</div>`,
    grow: () => `<div class="nw-v nw-grow"><span style="--s:14"></span><span style="--s:22"></span><span style="--s:30"></span><em>×1,35 скорость</em></div>`,
    classic: () => `<div class="nw-v nw-classic"><span>25 000</span><b>+</b><span>25 000</span><em>цель: обе по 50 000</em></div>`,
    hc: () => `<div class="nw-v nw-hc"><span>175K</span><span>220K</span><span class="win">250K</span><em>☠ двойной укус</em></div>`,
    evo: () => `<div class="nw-v nw-evo"><span style="--s:18">I</span><b>→</b><span style="--s:26">II</span><b>→</b><span style="--s:34">III</span></div>`,
    gear: () => `<div class="nw-v nw-gear"><span>⚙</span><span class="sm">⚙</span><em>23 предмета</em></div>`,
    modes: () => `<div class="nw-v nw-modes"><span>Классика</span><span>Хардкор</span><span>Случ. билд</span><span>Босс-рейд</span></div>`,
    tabs: () => `<div class="nw-v nw-tabs"><span class="on">Скины</span><span>Питомцы</span><span>Рамки</span><span>Титулы</span><span>Фоны</span></div>`,
    fps: () => `<div class="nw-v nw-fps"><span style="--h:92"><small>было</small></span><span style="--h:38" class="now"><small>стало</small></span><em>рывков меньше</em></div>`,
  };

  // ---- 2.7.2: the update cards show a short live scene from the game (owner picked them from the showcase); runs only while its card is open ----
  const NewsScene = (() => {
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const W = 320, H = 200, TAU = Math.PI * 2;
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
    const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, outB = k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
    const seg = (p, a, b) => clamp((p - a) / (b - a));
    const fmt = n => Math.round(n).toLocaleString(KAPLI_LOC);
    function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
      if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
      return `rgb(${r | 0},${g | 0},${b | 0})`; }
    function bg(x, hue = '#b26bff') {
      const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#140a33'); gr.addColorStop(1, '#07031a'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.save(); x.strokeStyle = hue; x.globalAlpha = .16; x.lineWidth = 1;
      for (let i = 0; i <= 8; i++) { const y = 120 + Math.pow(i / 8, 1.8) * 80; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
      for (let i = -8; i <= 8; i++) { x.beginPath(); x.moveTo(W / 2 + i * 14, 120); x.lineTo(W / 2 + i * 70, H); x.stroke(); }
      x.restore();
    }
    function drop(x, px, py, r, col, o = {}) {
      x.save(); x.globalAlpha = o.a ?? 1;
      if (o.glow) { x.shadowColor = o.glow; x.shadowBlur = r * .9; }
      const g = x.createRadialGradient(px - r * .35, py - r * .4, r * .1, px, py, r);
      g.addColorStop(0, shade(col, .55)); g.addColorStop(.55, col); g.addColorStop(1, shade(col, -.55));
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); x.shadowBlur = 0;
      if (o.pattern) { x.save(); x.beginPath(); x.arc(px, py, r, 0, TAU); x.clip(); o.pattern(x, px, py, r); x.restore(); }
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(px - r * .38, py - r * .45, r * .28, r * .16, -.6, 0, TAU); x.fill();
      if (o.eyes !== false && r > 5) { const [lx, ly] = o.look || [0, 0];
        for (const s of [-1, 1]) { const ex = px + s * r * .3 + lx * r * .08, ey = py - r * .12 + ly * r * .08;
          x.fillStyle = '#fff'; x.beginPath(); x.arc(ex, ey, r * .2, 0, TAU); x.fill();
          x.fillStyle = '#111'; x.beginPath(); x.arc(ex + lx * r * .07, ey + ly * r * .07, r * .1, 0, TAU); x.fill(); } }
      x.restore();
    }
    function txt(x, s, px, py, size, col, al = 'center', font = 'body') {
      x.font = `${font === 'd' ? 400 : 700} ${size}px ${font === 'd' ? '"Russo One", "Arial Black", sans-serif' : '"Golos Text", system-ui, sans-serif'}`;
      x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, px, py);
    }
    function rr(x, px, py, w, h, r) { x.beginPath(); if (x.roundRect) { x.roundRect(px, py, w, h, r); return; } r = Math.min(r, w / 2, h / 2); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
    function ring(x, px, py, r, col, a, lw = 2) { x.save(); x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); x.restore(); }
    function crown(x, px, py, s, col = '#ffd23f') { x.save(); x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 8; x.beginPath();
      x.moveTo(px - s, py + s * .5); x.lineTo(px - s, py - s * .3); x.lineTo(px - s * .5, py + s * .1); x.lineTo(px, py - s * .6); x.lineTo(px + s * .5, py + s * .1); x.lineTo(px + s, py - s * .3); x.lineTo(px + s, py + s * .5); x.closePath(); x.fill(); x.restore(); }
    function gearPath(x, cx, cy, r, n, rot) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a0 = rot + i * Math.PI / n, a1 = a0 + Math.PI / n, rr2 = i % 2 ? r * .82 : r;
      x.lineTo(cx + Math.cos(a0 + .08) * rr2, cy + Math.sin(a0 + .08) * rr2); x.lineTo(cx + Math.cos(a1 - .08) * rr2, cy + Math.sin(a1 - .08) * rr2); } x.closePath(); }
    const crumbs = Array.from({ length: 40 }, (_, i) => [((i * 97) % 300) + 10, 125 + ((i * 53) % 70), ['#3dff9a', '#22e6ff', '#ff4fd8', '#ffd23f'][i % 4]]);

    const D = {
      chars(x, t) { bg(x); const C = [['#ff3d5a', 'Хищник', '+15% за ботов', '−10% таяние'], ['#3dff9a', 'Собиратель', '+30% крошки', '−15% боты'], ['#7fe8ff', 'Танк', 'трудно съесть', '−8% скорость'], ['#c9b8ff', 'Призрак', 'боты не видят', '−10% рост'], ['#ffd23f', 'Берсерк', '−15% перезарядка', 'щит короче']];
        const k = Math.floor(t / 1.4) % 5, ph = (t % 1.4) / 1.4;
        C.forEach(([c, n], i) => { const sel = i === k, px = 40 + i * 60, s = sel ? 1 + .25 * outB(clamp(ph * 3)) : 1, py = 118 - (sel ? Math.sin(ph * Math.PI) * 6 : 0);
          if (sel) ring(x, px, py, 26 + ph * 8, c, 1 - ph);
          drop(x, px, py, 19 * s, c, { glow: sel ? c : null, a: sel ? 1 : .55, look: [Math.sin(t * 2 + i), 0] }); txt(x, n, px, 158, 10, sel ? '#fff' : '#8a80b8'); });
        const [c, , p, m] = C[k], a = clamp(ph * 4);
        x.globalAlpha = a; rr(x, 70, 22, 180, 44, 10); x.fillStyle = 'rgba(14,8,36,.9)'; x.fill(); x.strokeStyle = c; x.lineWidth = 1.5; x.stroke();
        txt(x, '+ ' + p, 160, 37, 12, '#3dff9a'); txt(x, '− ' + m.replace(/^−/, ''), 160, 54, 12, '#ff6b81'); x.globalAlpha = 1; },
      events(x, t) {   // all 8 events, 2.6 s each
        const EV = ['⚠ Звездопад', '🌀 Разлом', '💨 Ветер', '🌑 Затмение', '✨ Золотая капля', '🪙 Монетный дождь', '🔥 Землетрясение', '🎯 Награда за голову'];
        const L = 2.6, k = Math.floor(t / L) % 8, q = (t % L) / L, tt = t % L;
        let sx = 0, sy = 0; if (k === 6) { sx = Math.sin(t * 40) * 2; sy = Math.cos(t * 37) * 2; } x.save(); x.translate(sx, sy);
        bg(x, ['#ff9a3d', '#b26bff', '#7fe8ff', '#4d4d80', '#ffd23f', '#ffd23f', '#ff3d00', '#ff3d6e'][k]);
        const P = [[70, 150, 16, '#22e6ff'], [250, 135, 11, '#ff4fd8'], [190, 172, 8, '#3dff9a'], [120, 118, 7, '#ffb36b']];
        if (k === 0) { const zx = 210, zy = 140; x.save(); x.setLineDash([5, 4]); x.strokeStyle = '#ffd23f'; x.globalAlpha = .7; x.beginPath(); x.ellipse(zx, zy, 50, 20, 0, 0, TAU); x.stroke(); x.restore();
          for (let i = 0; i < 6; i++) { const m = (q * 2.2 + i / 6) % 1, tx = zx - 38 + (i * 37) % 76, ty = zy - 8 + (i * 13) % 16;
            if (m < .7) { const e = m / .7, mx = lerp(tx + 90, tx, e), my = lerp(ty - 150, ty, e); x.strokeStyle = '#ffb36b'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(mx + 24, my - 40); x.lineTo(mx, my); x.stroke(); drop(x, mx, my, 3.5, '#ffd27a', { eyes: false, glow: '#ff9a3d' }); }
            else ring(x, tx, ty, (m - .7) / .3 * 14, '#ffb36b', 1 - (m - .7) / .3); } }
        if (k === 1) { for (let i = 0; i < 4; i++) { x.save(); x.strokeStyle = '#b26bff'; x.globalAlpha = .6 - i * .12; x.lineWidth = 2; x.beginPath(); x.ellipse(160, 140, 16 + i * 16 + (1 - (tt * 1.2 % 1)) * 16, 6 + i * 6, 0, 0, TAU); x.stroke(); x.restore(); }
          drop(x, 160, 140, 6, '#ff3d6e', { eyes: false, glow: '#ff3d6e' }); }
        if (k === 2) { for (let i = 0; i < 10; i++) { const wx = ((tt * 160 + i * 41) % 360) - 20, wy = 30 + (i * 29) % 150; x.strokeStyle = 'rgba(127,232,255,.45)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + 26, wy); x.stroke(); } }
        const pos = P.map(([px, py, r, c], i) => { let X = px, Y = py;
          if (k === 1) { const e = ease(q); X = lerp(px, 160 + (px - 160) * .45, e); Y = lerp(py, 140 + (py - 140) * .45, e); }
          if (k === 2) X = px + q * 30; return [X, Y, r, c, i]; });
        if (k === 4) { const gx = 160 + Math.sin(t * 2.2) * 110, gy = 160 + Math.sin(t * 4.4) * 10; for (let i = 1; i < 6; i++) { x.globalAlpha = .5 - i * .08; drop(x, 160 + Math.sin((t - i * .06) * 2.2) * 110, 160 + Math.sin((t - i * .06) * 4.4) * 10, 2, '#ffd23f', { eyes: false }); } x.globalAlpha = 1; drop(x, gx, gy, 9, '#ffd23f', { glow: '#ffd23f', look: [Math.cos(t * 2.2), 0] }); pos[0][0] = lerp(70, gx - 40, .5 + .5 * Math.sin(t * 2.2 - .6)); }
        if (k === 6) { x.save(); x.strokeStyle = '#ff5a1f'; x.lineWidth = 6; x.shadowColor = '#ff3d00'; x.shadowBlur = 14; x.globalAlpha = .7 + .3 * Math.sin(t * 10); x.beginPath(); x.ellipse(160, 145, 150, 52, 0, 0, TAU); x.stroke(); x.restore(); }
        for (const [X, Y, r, c, i] of pos) drop(x, X, Y, r, c, { look: [k === 1 ? Math.sign(160 - X) : 1, 0] });
        if (k === 5) for (let i = 0; i < 4; i++) { const m = (q * 2 + i / 4) % 1; x.globalAlpha = 1 - m; txt(x, '+◆', 90 + i * 40, 140 - m * 40, 12, '#ffd23f'); drop(x, 92 + i * 40, 152 - m * 40, 4, '#ffd23f', { eyes: false, glow: '#ffd23f' }); } x.globalAlpha = 1;
        if (k === 7) { const [X, Y] = pos[0]; x.save(); x.strokeStyle = '#ff3d6e'; x.lineWidth = 2; const R = 26 + Math.sin(t * 6) * 3; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.moveTo(X - R - 6, Y); x.lineTo(X - R + 6, Y); x.moveTo(X + R - 6, Y); x.lineTo(X + R + 6, Y); x.moveTo(X, Y - R - 6); x.lineTo(X, Y - R + 6); x.stroke(); x.restore(); txt(x, '+200 ◆ за неё', X + 70, Y - 26, 11, '#ff9ab0'); }
        if (k === 3) { const g = x.createRadialGradient(pos[0][0], pos[0][1], 20, pos[0][0], pos[0][1], 70); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,1,8,.93)'); x.fillStyle = g; x.fillRect(-4, -4, W + 8, H + 8); }
        x.restore();
        rr(x, 262, 12, 48, 48, 24); x.fillStyle = 'rgba(0,0,0,.55)'; x.fill(); x.strokeStyle = k === 3 ? 'rgba(80,80,110,.5)' : 'rgba(34,230,255,.6)'; x.stroke();
        if (k !== 3) { drop(x, 280 + Math.sin(t) * 6, 40, 3, '#22e6ff', { eyes: false }); ring(x, k === 0 ? 292 : k === 1 ? 286 : 296, k === 0 ? 40 : 36, 5 + Math.sin(t * 5), '#ffd23f', .8, 1); } else txt(x, '✕', 286, 36, 12, '#55507a');
        const ba = clamp(Math.min(q / .1, (1 - q) / .1)); x.globalAlpha = ba; rr(x, 70, 14, 180, 26, 13); x.fillStyle = 'rgba(14,8,36,.92)'; x.fill(); x.strokeStyle = '#ff9a3d'; x.stroke(); txt(x, EV[k], 160, 27, 12, '#ffe0b0', 'center', 'd'); x.globalAlpha = 1;
        for (let i = 0; i < 8; i++) { x.fillStyle = i === k ? '#ffd23f' : 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(132 + i * 8, 190, 2.4, 0, TAU); x.fill(); } },
      abil(x, t) {   // four abilities in turn: Метка, Засада, Насыщение, Сжатие — 3 s each
        bg(x); const L = 3, k = Math.floor(t / L) % 4, p = (t % L) / L;
        const NM = [['Метка', 'метка → перенос к ней', '#22e6ff'], ['Засада', 'невидимка → съедает с налёта', '#b26bff'], ['Насыщение', 'крошки вдвое сытнее, не таешь', '#3dff9a'], ['Сжатие', 'меньше и быстрее, шипы не режут', '#ffd23f']][k];
        if (k === 0) { const mx = 230, my = 120; let px = lerp(100, 70, seg(p, .2, .5)), py = lerp(110, 150, seg(p, .2, .5)), a = 1;
          if (p > .1 && p < .7) { x.strokeStyle = '#22e6ff'; x.lineWidth = 2; x.beginPath(); x.moveTo(mx, my + 14); x.lineTo(mx, my - 6); x.stroke(); x.fillStyle = '#22e6ff'; x.beginPath(); x.moveTo(mx, my - 6); x.lineTo(mx + 14, my - 1); x.lineTo(mx, my + 4); x.fill(); ring(x, mx, my + 14, 10 + Math.sin(t * 6) * 2, '#22e6ff', .7); }
          if (p > .55 && p < .6) a = 1 - seg(p, .55, .6); if (p >= .6) { px = mx; py = my; a = seg(p, .6, .66); }
          if (p > .55 && p < .8) { ring(x, 70, 150, seg(p, .55, .7) * 30, '#22e6ff', 1 - seg(p, .55, .7)); ring(x, mx, my, seg(p, .6, .78) * 34, '#22e6ff', 1 - seg(p, .6, .78), 3); }
          drop(x, px, py, 17, '#4d7cff', { a, look: [1, -.3] }); }
        if (k === 1) { const inv = p > .15 && p < .62, px = lerp(70, 205, ease(seg(p, .15, .62))), ate = p > .62;
          if (!ate) drop(x, 230, 125, 11, '#ff9a3d', { look: [-1, 0] }); else ring(x, 228, 125, seg(p, .62, .8) * 30, '#b26bff', 1 - seg(p, .62, .8));
          drop(x, ate ? 222 : px, 125, ate ? 20 : 17, '#7a3cff', { a: inv ? .22 + .08 * Math.sin(t * 12) : 1, look: [1, 0] }); if (ate) txt(x, '+20%', 222, 92, 13, '#d8b8ff', 'center', 'd'); }
        if (k === 2) { x.save(); x.globalAlpha = .3 + .15 * Math.sin(t * 6); x.fillStyle = '#3dff9a'; x.beginPath(); x.arc(110, 125, 30, 0, TAU); x.fill(); x.restore();
          for (let i = 0; i < 10; i++) { const m = (p * 2 + i / 10) % 1, a0 = i * .63; drop(x, 110 + Math.cos(a0) * lerp(110, 18, m), 125 + Math.sin(a0) * lerp(60, 10, m), 3, crumbs[i][2], { eyes: false, a: 1 - m * .6 });
            if (m > .85) { x.globalAlpha = 1 - (m - .85) / .15; txt(x, '×2', 110 + Math.cos(a0) * 40, 125 + Math.sin(a0) * 24 - 14, 10, '#3dff9a'); x.globalAlpha = 1; } }
          drop(x, 110, 125, 20 + p * 4, '#1fd47a', { look: [0, 0] }); }
        if (k === 3) { const sx = 200; x.save(); x.fillStyle = '#3dff9a'; x.translate(sx, 125); for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); x.beginPath(); x.moveTo(0, -12); x.lineTo(4, -24); x.lineTo(-4, -24); x.fill(); } x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill(); x.restore();
          const sh = seg(p, .05, .2), r = lerp(20, 13, sh), px = lerp(60, 280, ease(seg(p, .2, .9)));
          if (sh > 0) for (let i = 0; i < 3; i++) { x.strokeStyle = 'rgba(255,210,63,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px - r - 6 - i * 5, 118 + i * 7); x.lineTo(px - r - 22 - i * 7, 118 + i * 7); x.stroke(); }
          drop(x, px, 125, r, '#ffd23f', { look: [1, 0], glow: sh > .5 ? '#ffd23f' : null }); if (Math.abs(px - sx) < 30) txt(x, 'шипы не режут', sx, 86, 11, '#fff3b0'); }
        rr(x, 80, 14, 160, 26, 13); x.fillStyle = 'rgba(14,8,36,.92)'; x.fill(); x.strokeStyle = NM[2]; x.stroke(); txt(x, NM[0], 160, 27, 13, NM[2], 'center', 'd');
        txt(x, NM[1], 160, 180, 11, '#d8d2f5'); for (let i = 0; i < 4; i++) { x.fillStyle = i === k ? NM[2] : 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(148 + i * 8, 194, 2.4, 0, TAU); x.fill(); } },
      grow(x, t) { bg(x, '#3dff9a'); const p = (t % 6) / 6, m = p < .5 ? p / .5 * 10000 : 10000 + (p - .5) / .5 * 6000, r = 8 + Math.sqrt(m) * .16;
        for (let i = 0; i < 14; i++) { const q = (t * .6 + i / 14) % 1; drop(x, lerp(150, 80, q) + Math.sin(i * 7) * 10, lerp(80 + (i * 17) % 90, 120, q), 2.5, crumbs[i][2], { eyes: false, a: 1 - q * .5 }); }
        x.save(); x.strokeStyle = 'rgba(61,255,154,.4)'; x.lineWidth = 2; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(80 - r - 6 - i * 4, 112 + i * 8); x.lineTo(80 - r - 22 - i * 6, 112 + i * 8); x.stroke(); } x.restore();
        drop(x, 80, 120, r, '#3dff9a', { look: [1, 0] }); txt(x, fmt(m), 80, 120 + r + 12, 11, '#bfffe0');
        const gx = 168, gy = 40, gw = 136, gh = 100; rr(x, gx - 6, gy - 10, gw + 12, gh + 24, 10); x.fillStyle = 'rgba(10,6,30,.75)'; x.fill();
        x.strokeStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.moveTo(gx, gy + gh); x.lineTo(gx + gw, gy + gh); x.moveTo(gx, gy); x.lineTo(gx, gy + gh); x.stroke();
        const ky = gy + gh - 60, kx = gx + gw * .5; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(gx, ky); x.lineTo(gx + gw, ky); x.stroke(); x.setLineDash([]); txt(x, '10 000', gx + 4, ky - 7, 9, '#8a80b8', 'left');
        x.strokeStyle = '#3dff9a'; x.lineWidth = 2.5; x.beginPath(); const n = Math.floor(p * 60);
        for (let i = 0; i <= n; i++) { const q = i / 60, yy = q < .5 ? gy + gh - q / .5 * 60 : ky - (q - .5) / .5 * 22; i ? x.lineTo(gx + q * gw, yy) : x.moveTo(gx, gy + gh); } x.stroke();
        txt(x, 'масса', gx + gw / 2, gy + gh + 8, 9, '#8a80b8'); txt(x, '+35% скорость', 80, 26, 12, '#bfffe0'); },
      classic(x, t) { bg(x, '#3dff9a'); const p = (t % 6) / 6, m = Math.min(50000, p / .5 * 50000);
        if (p < .5) { drop(x, 160, 112, 14 + p * 60, '#ff6a3d', { look: [0, 0] }); txt(x, fmt(m), 160, 30, 20, '#fff', 'center', 'd'); }
        else { const k = ease(seg(p, .5, .62)), dx = k * 46, r = 44 * Math.SQRT1_2 + (1 - k) * 13;
          if (p < .66) ring(x, 160, 112, 30 + seg(p, .5, .66) * 50, '#ffd23f', 1 - seg(p, .5, .66), 3);
          drop(x, 160 - dx, 112, r, '#ff6a3d', { look: [-1, 0] }); drop(x, 160 + dx, 112, r, '#ff6a3d', { look: [1, 0] });
          txt(x, '25 000 + 25 000', 160, 30, 18, '#ffd23f', 'center', 'd'); x.globalAlpha = seg(p, .62, .7); txt(x, 'вырасти обе половины', 160, 180, 12, '#ffe7b0'); x.globalAlpha = 1; } },
      hc(x, t) { bg(x, '#ff2d55'); const p = (t % 7) / 7, f = clamp(p / .45), cd = seg(p, .45, .8), win = p > .8;
        [[95, '#c8102e'], [225, '#c8102e']].forEach(([px, c], i) => { const r = 22 + f * 12; drop(x, px, 108, r, c, { glow: win ? '#ffd23f' : '#ff2d55', look: [i ? -1 : 1, 0] });
          rr(x, px - 40, 152, 80, 9, 5); x.fillStyle = '#2a0a12'; x.fill(); rr(x, px - 40, 152, 80 * clamp(f * (i ? .94 + .06 * seg(p, .4, .45) : 1)), 9, 5); x.fillStyle = f >= 1 ? '#ffd23f' : '#ff2d55'; x.fill();
          txt(x, fmt(125000 * f * (i ? .94 + .06 * seg(p, .4, .45) : 1)), px, 172, 11, '#ffb0c0'); if (win) crown(x, px, 108 - 36 - Math.sin(t * 4) * 2, 11); });
        x.strokeStyle = 'rgba(255,45,85,.6)'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(130, 108); x.lineTo(190, 108); x.stroke(); x.setLineDash([]);
        if (p > .45 && !win) { x.save(); x.strokeStyle = '#ffd23f'; x.lineWidth = 4; x.beginPath(); x.arc(160, 50, 18, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - cd)); x.stroke(); x.restore(); txt(x, String(Math.ceil(15 * (1 - cd))), 160, 50, 15, '#ffd23f', 'center', 'd'); }
        if (win) txt(x, 'Корона Берсерка', 160, 40, 16, '#ffd23f', 'center', 'd');
        if (p < .45) { x.globalAlpha = .5 + .5 * Math.sin(t * 3); txt(x, '☠ Голод', 160, 40, 12, '#ff6b81'); x.globalAlpha = 1; } },
      rb(x, t) { bg(x, '#b26bff'); const p = (t % 6) / 6, slots = [['✦', '#22e6ff'], ['◎', '#7fe8ff'], ['⇄', '#ff9a3d']];
        const up = outB(seg(p, .1, .3)), pick = seg(p, .5, .75);
        slots.forEach(([ic, c], i) => { const sx = 100 + i * 60, swap = i === 1 && p > .75; rr(x, sx - 22, 150, 44, 36, 9); x.fillStyle = 'rgba(14,8,36,.9)'; x.fill(); x.strokeStyle = swap ? '#ffd23f' : 'rgba(150,120,255,.4)'; x.lineWidth = swap ? 2 : 1; x.stroke();
          txt(x, swap ? '✺' : ic, sx, 168, 18, swap ? '#ffd23f' : c); if (swap) ring(x, sx, 168, 22 + seg(p, .75, .9) * 20, '#ffd23f', 1 - seg(p, .75, .9)); });
        [['Пульс', 'эпическая', '#b26bff', 100], ['Вспышка', 'легендарная', '#ffd23f', 220]].forEach(([n, rar, c, cx], i) => { if (p < .1) return;
          let px = cx, py = lerp(180, 70, up), sc = 1, a = 1; if (i === 1) { px = lerp(cx, 160, ease(pick)); py = lerp(py, 168, ease(pick)); sc = 1 - pick * .55; a = p > .75 ? 0 : 1; } else a = 1 - pick;
          x.save(); x.globalAlpha = a; x.translate(px, py); x.scale(sc, sc); rr(x, -36, -46, 72, 92, 10); const g = x.createLinearGradient(0, -46, 0, 46); g.addColorStop(0, c); g.addColorStop(1, '#140a33'); x.fillStyle = g; x.fill(); x.strokeStyle = c; x.lineWidth = 2; x.stroke();
          if (i === 1) { x.shadowColor = c; x.shadowBlur = 16; x.stroke(); } txt(x, i ? '✺' : '◉', 0, -12, 24, '#fff'); txt(x, n, 0, 20, 11, '#fff'); txt(x, rar, 0, 34, 8, '#e8dcff'); x.restore(); });
        txt(x, p < .5 ? 'Веха 20 000 — замена' : 'Слот 2 заменён', 160, 20, 12, '#e8dcff'); },
      raid(x, t) { bg(x, '#ff3d6e'); const p = (t % 6) / 6, sep = ease(seg(p, .2, .55)), ax = 90 - sep * 34, bx = 190 + sep * 34;
        const linked = p < .55; if (linked) { x.save(); x.strokeStyle = '#ff7ad9'; x.lineWidth = 2.5; x.shadowColor = '#ff4fd8'; x.shadowBlur = 10; x.beginPath(); x.moveTo(ax + 30, 110);
          for (let i = 1; i < 8; i++) x.lineTo(lerp(ax + 30, bx - 30, i / 8), 110 + Math.sin(t * 30 + i * 2) * 6); x.lineTo(bx - 30, 110); x.stroke(); x.restore(); }
        else ring(x, (ax + bx) / 2, 110, seg(p, .55, .7) * 40, '#ff7ad9', 1 - seg(p, .55, .7));
        drop(x, ax, 112, 30, '#7a1030', { look: [1, 0], glow: '#ff3d6e' }); drop(x, bx, 112, 30, '#7a1030', { look: [-1, 0], glow: '#ff3d6e' });
        const px = 140 + Math.sin(t * 4) * (linked ? 14 : 40), py = 160 - Math.abs(Math.cos(t * 4)) * 10; drop(x, px, py, 10, '#22e6ff', { look: [Math.cos(t * 4), -1] });
        txt(x, linked ? 'связь гасит урон' : 'урон проходит!', 140, 26, 13, linked ? '#ff9ad6' : '#3dff9a');
        ['V', 'IV', 'III', 'II', 'I'].forEach((s, i) => { const on = 4 - i <= Math.floor(p * 3); rr(x, 278, 30 + i * 28, 30, 22, 6); x.fillStyle = on ? 'rgba(255,61,110,.35)' : 'rgba(14,8,36,.85)'; x.fill(); x.strokeStyle = on ? '#ff3d6e' : 'rgba(150,120,255,.35)'; x.stroke(); txt(x, s, 293, 41 + i * 28, 10, on ? '#fff' : '#8a80b8', 'center', 'd'); }); },
      online(x, t) { bg(x, '#ffd23f'); const ph = [[70, '#22e6ff'], [250, '#ff4fd8']];
        ph.forEach(([px, c], i) => { rr(x, px - 28, 66, 56, 100, 10); x.fillStyle = '#0c0726'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.stroke(); drop(x, px, 116, 14, c, { look: [i ? -1 : 1, 0] }); });
        rr(x, 134, 26, 52, 30, 15); x.fillStyle = 'rgba(255,210,63,.15)'; x.fill(); x.strokeStyle = '#ffd23f'; x.stroke(); txt(x, 'сервер', 160, 41, 10, '#ffe9a0');
        x.save(); x.setLineDash([4, 5]); x.strokeStyle = 'rgba(255,210,63,.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(98, 90); x.quadraticCurveTo(120, 44, 134, 42); x.moveTo(222, 90); x.quadraticCurveTo(200, 44, 186, 42); x.stroke(); x.restore();
        for (let i = 0; i < 2; i++) { const q = (t * .7 + i * .5) % 1; drop(x, lerp(98, 134, q), lerp(90, 42, q) - Math.sin(q * Math.PI) * 14, 3, '#ffd23f', { eyes: false, glow: '#ffd23f' }); drop(x, lerp(186, 222, q), lerp(42, 90, q) - Math.sin(q * Math.PI) * 14, 3, '#ffd23f', { eyes: false, glow: '#ffd23f' }); }
        x.save(); x.translate(160, 132); x.rotate(-.18); const s = 1 + .04 * Math.sin(t * 3); x.scale(s, s); rr(x, -56, -18, 112, 36, 8); x.strokeStyle = '#ffd23f'; x.lineWidth = 3; x.stroke(); x.fillStyle = 'rgba(30,20,0,.75)'; x.fill(); txt(x, 'СКОРО', 0, 1, 22, '#ffd23f', 'center', 'd'); x.restore(); },
      evo(x, t) { bg(x, '#ff2d55'); const p = (t % 6) / 6, f = p < .33 ? 1 : p < .66 ? 2 : 3, k = (p % .333) / .333;
        const vein = (x2, px, py, r) => { x2.strokeStyle = 'rgba(255,60,60,.8)'; x2.lineWidth = 1.5; for (let i = 0; i < 5; i++) { x2.beginPath(); x2.moveTo(px, py); const a = i * 1.3 + t * .3; x2.quadraticCurveTo(px + Math.cos(a) * r * .6, py + Math.sin(a + 1) * r * .5, px + Math.cos(a + .4) * r, py + Math.sin(a + .4) * r); x2.stroke(); } };
        const r = 22 + f * 7; if (f === 3) { x.save(); x.globalAlpha = .35 + .15 * Math.sin(t * 4); x.fillStyle = '#ff2d55'; x.beginPath(); x.arc(160, 108, r + 16, 0, TAU); x.fill(); x.restore(); }
        drop(x, 160, 108, r, f === 1 ? '#c8102e' : '#8a0018', { glow: f > 1 ? '#ff2d55' : null, pattern: f > 1 ? vein : null, look: [Math.sin(t), 0] }); if (f === 3) crown(x, 160, 108 - r - 8, 12);
        if (k < .25 && p > .05) { ring(x, 160, 108, r + k * 120, '#ffd23f', 1 - k * 4, 3); ring(x, 160, 108, r + k * 70, '#fff', 1 - k * 4, 2); x.globalAlpha = 1 - k * 4; txt(x, 'Эволюция!', 160, 34, 18, '#ffd23f', 'center', 'd'); x.globalAlpha = 1; }
        ['I', 'II', 'III'].forEach((s, i) => { const on = i < f; drop(x, 120 + i * 40, 176, 7 + i * 1.5, on ? '#ff2d55' : '#3a1a28', { eyes: false }); txt(x, s, 120 + i * 40, 176, 8, '#fff', 'center', 'd'); }); },
      skins(x, t) { bg(x, '#ff4fd8'); const hearts = (x2, px, py, r) => { x2.strokeStyle = 'rgba(255,220,220,.5)'; x2.lineWidth = 1; for (let i = -3; i <= 3; i++) { x2.beginPath(); x2.moveTo(px - r, py + i * r * .3 - r); x2.lineTo(px + r, py + i * r * .3 + r); x2.moveTo(px + r, py + i * r * .3 - r); x2.lineTo(px - r, py + i * r * .3 + r); x2.stroke(); } };
        const pump = (x2, px, py, r) => { x2.strokeStyle = 'rgba(160,70,0,.55)'; x2.lineWidth = 2; for (let i = -2; i <= 2; i++) { x2.beginPath(); x2.ellipse(px + i * r * .32, py, r * .22, r, 0, 0, TAU); x2.stroke(); } };
        const stars = (x2, px, py, r) => { x2.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { x2.globalAlpha = .5 + .5 * Math.sin(t * 3 + i); x2.fillRect(px - r + ((i * 37) % (r * 2)), py - r + ((i * 23) % (r * 2)), 1.5, 1.5); } x2.globalAlpha = 1; };
        const circ = (x2, px, py, r) => { x2.strokeStyle = 'rgba(34,230,255,.8)'; x2.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x2.beginPath(); x2.moveTo(px - r, py - r * .5 + i * r * .35); x2.lineTo(px - r * .2, py - r * .5 + i * r * .35); x2.lineTo(px, py - r * .3 + i * r * .35); x2.lineTo(px + r, py - r * .3 + i * r * .35); x2.stroke(); } };
        const K = [['#d81e3c', hearts, 'Королева сердец', 'crown'], ['#ffb02e', pump, 'Тыквенный король', 'crown'], ['#2a4cc8', stars, 'Сатурн', 'ring'], ['#0b1a3a', circ, 'Неон', null]];
        const items = K.map((k, i) => { const a = t * .7 + i * TAU / 4; return { k, a, z: Math.sin(a), px: 160 + Math.cos(a) * 92, py: 110 + Math.sin(a) * 22 }; }).sort((a, b) => a.z - b.z);
        x.save(); x.strokeStyle = 'rgba(255,79,216,.35)'; x.beginPath(); x.ellipse(160, 132, 110, 26, 0, 0, TAU); x.stroke(); x.restore();
        items.forEach(({ k: [c, pat, , acc], z, px, py }) => { const r = 16 + (z + 1) * 7; x.globalAlpha = .55 + (z + 1) * .22;
          if (acc === 'ring') { x.save(); x.strokeStyle = '#e8c48a'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(px, py, r * 1.6, r * .45, -.2, Math.PI, TAU); x.stroke(); x.restore(); }
          drop(x, px, py, r, c, { pattern: pat, look: [0, .2], glow: c === '#0b1a3a' ? '#22e6ff' : null });
          if (acc === 'ring') { x.save(); x.strokeStyle = '#e8c48a'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(px, py, r * 1.6, r * .45, -.2, 0, Math.PI); x.stroke(); x.restore(); }
          if (acc === 'crown') crown(x, px, py - r - 3, r * .42); x.globalAlpha = 1; });
        txt(x, items[3].k[2], 160, 182, 13, '#ffd0f2', 'center', 'd'); },
      deco(x, t) { bg(x, '#ffd23f'); rr(x, 50, 48, 220, 54, 12); x.fillStyle = '#1d1242'; x.fill(); x.strokeStyle = '#ffd23f'; x.lineWidth = 3; x.stroke();
        x.save(); rr(x, 50, 48, 220, 54, 12); x.clip(); const sx = ((t * 90) % 420) - 80; const g = x.createLinearGradient(sx, 0, sx + 60, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(sx, 40, 60, 70); x.restore();
        x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(78, 75, 18, 0, TAU); x.fill(); txt(x, '☠', 78, 76, 18, '#3a2400'); txt(x, 'Гроза колоссов', 178, 70, 15, '#fff', 'center', 'd'); txt(x, 'легендарный титул', 178, 88, 9, '#ffe9a0');
        [['#9aa4b8', 'обычный'], ['#4d7cff', 'редкий'], ['#b26bff', 'эпический'], ['#ffd23f', 'легенд.']].forEach(([c, n], i) => { const px = 30 + i * 68, on = Math.floor(t / 1.2) % 4 === i, py = 140 - (on ? 4 : 0);
          rr(x, px, py, 60, 26, 8); x.fillStyle = 'rgba(14,8,36,.9)'; x.fill(); x.strokeStyle = c; x.lineWidth = on ? 2.5 : 1.5; x.stroke(); x.fillStyle = c; x.beginPath(); x.arc(px + 12, py + 13, 6, 0, TAU); x.fill(); txt(x, n, px + 37, py + 13, 8.5, '#e8e2ff'); }); },
      gear(x, t) { bg(x, '#ffd27a'); x.save(); x.fillStyle = '#c99a4a'; x.strokeStyle = '#ffd27a'; x.lineWidth = 1.5; x.shadowColor = 'rgba(255,210,122,.5)'; x.shadowBlur = 10;
        gearPath(x, 110, 100, 44, 12, t * .6); x.fill(); x.stroke(); gearPath(x, 172, 70, 26, 8, -t * .6 * 12 / 8 + .2); x.fill(); x.stroke(); gearPath(x, 168, 140, 22, 7, -t * .6 * 12 / 7); x.fill(); x.stroke(); x.restore();
        for (const [cx, cy, r] of [[110, 100, 14], [172, 70, 8], [168, 140, 7]]) { x.fillStyle = '#3a2810'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
        const p = (t % 4) / 4, rot = p > .85 ? (p - .85) / .15 * Math.PI : 0, sand = clamp(p / .85);
        x.save(); x.translate(250, 100); x.rotate(rot); x.strokeStyle = '#ffd27a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-18, -36); x.lineTo(18, -36); x.lineTo(2, 0); x.lineTo(18, 36); x.lineTo(-18, 36); x.lineTo(-2, 0); x.closePath(); x.stroke();
        x.fillStyle = '#ffd23f'; x.beginPath(); const tt = (1 - sand) * 30; x.moveTo(-tt * .5, -6 - tt * .5); x.lineTo(tt * .5, -6 - tt * .5); x.lineTo(0, -2); x.fill(); const bb = sand * 26; x.beginPath(); x.moveTo(-bb * .6, 34); x.lineTo(bb * .6, 34); x.lineTo(0, 34 - bb * .6); x.fill();
        if (p < .85) x.fillRect(-.7, -2, 1.4, 34 - bb * .6); x.restore(); txt(x, '23 предмета', 160, 184, 13, '#ffd27a', 'center', 'd'); },
      tabs(x, t) { bg(x, '#ff9a3d'); rr(x, 40, 22, 240, 160, 12); x.fillStyle = 'rgba(14,8,36,.92)'; x.fill(); x.strokeStyle = 'rgba(255,154,61,.5)'; x.stroke();
        const T = ['Скины', 'Питомцы', 'Рамки', 'Фоны'], k = Math.floor(t / 1.5) % 4, ph = (t % 1.5) / 1.5;
        T.forEach((s, i) => { const px = 52 + i * 56; rr(x, px, 34, 52, 20, 10); x.fillStyle = i === k ? 'rgba(34,230,255,.2)' : 'rgba(29,18,66,.9)'; x.fill(); if (i === k) { x.strokeStyle = '#22e6ff'; x.stroke(); } txt(x, s, px + 26, 44, 9, i === k ? '#22e6ff' : '#a59ccc'); });
        const cols = [['#ff6a3d', '#22e6ff', '#3dff9a', '#ffd23f'], ['#b26bff', '#ff4fd8', '#7fe8ff', '#3dff9a'], ['#ffd23f', '#4d7cff', '#b26bff', '#9aa4b8'], ['#22e6ff', '#ff9a3d', '#ff4fd8', '#3dff9a']][k];
        for (let i = 0; i < 8; i++) { const a = clamp(ph * 4 - i * .25), px = 56 + (i % 4) * 54, py = 66 + Math.floor(i / 4) * 54; x.globalAlpha = a; rr(x, px, py + (1 - a) * 10, 46, 46, 9); x.fillStyle = 'rgba(29,18,66,.95)'; x.fill(); x.strokeStyle = 'rgba(150,120,255,.3)'; x.stroke();
          if (k === 2) { ring(x, px + 23, py + 23 + (1 - a) * 10, 13, cols[i % 4], a, 3); } else drop(x, px + 23, py + 23 + (1 - a) * 10, 13, cols[i % 4], { eyes: k !== 3, a }); x.globalAlpha = 1; } },
      pause(x, t) { bg(x); const p = (t % 6) / 6; drop(x, 120, 120, 22, '#22e6ff', { look: [1, 0] }); drop(x, 210, 100, 12, '#ff4fd8', { look: [-1, 0] }); drop(x, 240, 150, 9, '#3dff9a', { look: [-1, 0] });
        const dim = seg(p, .05, .2); x.fillStyle = `rgba(5,3,15,${.7 * dim})`; x.fillRect(0, 0, W, H);
        x.globalAlpha = dim; x.fillStyle = '#fff'; x.fillRect(146, 26, 9, 26); x.fillRect(165, 26, 9, 26); txt(x, 'Твои бафы', 160, 72, 13, '#e8e2ff', 'center', 'd'); x.globalAlpha = 1;
        [['⚡ Скорость +6%', '#3dff9a'], ['🍽 Пищеварение +12%', '#3dff9a'], ['💥 Стекл. пушка', '#ffd23f'], ['− съесть легче 5%', '#ff6b81']].forEach(([s, c], i) => { const a = seg(p, .25 + i * .1, .32 + i * .1); x.globalAlpha = a;
          const px = i % 2 ? 166 : 32, py = 92 + Math.floor(i / 2) * 34 + (1 - a) * 8; rr(x, px, py, 122, 26, 13); x.fillStyle = 'rgba(14,8,36,.95)'; x.fill(); x.strokeStyle = c; x.stroke(); txt(x, s, px + 61, py + 13, 9.5, c); x.globalAlpha = 1; }); },
      fps(x, t) { bg(x, '#9fd8ff'); const p = (t % 6) / 6, k = ease(seg(p, .35, .65));
        x.strokeStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(24, 150); x.lineTo(296, 150); x.stroke();
        for (let i = 0; i < 34; i++) { const raw = 18 + ((i * 53) % 7) * 6 + (i % 9 === 0 ? 50 : 0) + (i % 13 === 5 ? 34 : 0), h = lerp(raw, 22 + Math.sin(i + t * 4) * 1.5, k);
          x.fillStyle = h > 45 ? '#ff3d5a' : lerp(0, 1, k) > .5 ? '#3dff9a' : '#ffb36b'; rr(x, 28 + i * 8, 150 - h, 5, h, 2); x.fill(); }
        const fps = Math.round(lerp(38, 60, k)); txt(x, fps + ' FPS', 160, 36, 24, k > .5 ? '#3dff9a' : '#ffb36b', 'center', 'd'); txt(x, k > .5 ? 'стало' : 'было', 160, 62, 12, '#bfe8ff'); txt(x, 'время кадра', 160, 170, 10, '#8a80b8'); },
    };

    let cur = null;
    function start(c, id) {
      if (!D[id]) return false; stop();
      const dpr = Math.min(2, devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr);
      const me = { c, alive: true }, t0 = performance.now(); cur = me;
      const step = now => { if (!me.alive || !c.isConnected || c.closest('[hidden]')) { me.alive = false; return; }
        x.save(); try { D[id](x, RM ? 2.6 : (now - t0) / 1000); } catch (e) { me.alive = false; } x.restore(); if (!RM) requestAnimationFrame(step); };
      requestAnimationFrame(step); return true;
    }
    function stop() { if (cur) cur.alive = false; cur = null; }
    return { start, stop, has: id => !!D[id] };
  })();
  let nwCur = null, nwI = 0, nwBack = null, nwPatch = null;
  function newsCards(n) {
    nwCur = n;
    // 2.7 release (owner): the whole update fits on one screen — every change is a tile of the same size (icon, name, one short line);
    // the pictures and the three points are in the card a tap opens
    const IC = { abil: '✦', grow: '⤢', classic: '◎', rb: '🎲', raid: '☠', skins: '◐', deco: '❖', gear: '⚙', tabs: '▦', pause: 'Ⅱ', modes: '◈', evo: '⟳', online: '⇄', chars: '☺', events: '✺', fps: '⚡', hc: '☠' },
      COL = { 'Игра': '#22e6ff', 'Режимы': '#3dff9a', 'Вдвоём': '#ffd23f', 'Коллекция': '#b26bff', 'Меню': '#ff9a3d', 'Техника': '#9fd8ff' },
      TT = { rb: 'Случайный билд', raid: 'Босс-рейд', skins: 'Новые скины', fps: 'Плавнее', events: 'Живая арена', online: 'Вдвоём — скоро' },
      SH = { chars: 'Плюс и минус в раунде', events: '8 событий меняют раунд', abil: 'Метка, Засада, баланс', grow: 'Все капли быстрее',
        classic: 'Две половины на 50 000', hc: 'Половины и проклятия', rb: 'Карточки замены на вехах', raid: 'Лестница из 5 ступеней',
        online: 'Переезд в полный онлайн', evo: 'Скины растут: формы I–III', skins: 'Новый облик и анимации', deco: 'Титулы стали жетонами',
        gear: '23 предмета и «Скелетон»', tabs: 'Новые экраны и иконки', pause: 'Видно выбранные бафы', fps: 'Меньше рывков' };
    const tiles = n.cards.map((c, i) => `<button type="button" class="nw-mini" style="--c:${COL[c.g] || '#22e6ff'}" data-nw="${i}" aria-haspopup="dialog" aria-label="${c.t}: ${c.l}"><i aria-hidden="true">${c.i || IC[c.v] || '•'}</i><b>${c.s ? c.t : TT[c.v] || c.t}</b><span>${c.s || SH[c.v] || c.l}</span></button>`).join('');
    return `<section class="nw-poster nw-compact${n.cards.length <= 8 ? ' nw-few' : ''}" aria-label="Обновление ${n.ver}"><div class="nw-ph"><b class="nw-logo">Капли <i>3D</i></b><span class="nw-pill">Обновление ${n.ver}</span>` +
      `<span class="nw-hint">Нажми на плитку</span>${nwPatch ? `<button type="button" class="nw-ov-btn nw-patch" data-nw="-2">Патч ${nwPatch.ver} ›</button>` : ''}<button type="button" class="nw-ov-btn" data-nw="-1">Обзор ›</button></div><div class="nw-minis">${tiles}</div></section>` +
      (newsGift(n) ? `<p class="news-gift">🎁 Подарок: ${newsGift(n)} ◆</p>` : '');
  }
  function newsBig(i) {
    const n = nwCur; if (!n) return;
    let ov = $('nwOv'); if (!ov) { ov = document.createElement('div'); ov.id = 'nwOv'; ov.className = 'nw-ov'; ov.hidden = true; ov.innerHTML = '<div class="nw-big" id="nwBig" role="dialog" aria-modal="true" aria-labelledby="nwBt"></div>'; document.body.appendChild(ov); }
    const patch = i === -2 && nwPatch; if (i === -2 && !patch) i = -1;
    nwI = i; const hero = i === -1, c = patch ? nwPatch.card : hero ? { t: `${n.ver} — ${n.title}`, l: n.lead, b: n.hero.body } : n.cards[i], N = n.cards.length;
    const pic = f => `<div class="nw-v nw-pic"><picture>${n.tall ? `<source media="(orientation: landscape) and (max-width: 760px)" srcset="news/${f}_s.webp">` : ''}<img src="news/${f}.webp" alt=""></picture></div>`;   // 2.8: a card may show a real screen of the game
    const vis = hero && n.hero.pic ? pic(n.hero.pic) : !hero && c.pic ? pic(c.pic) : hero ? `<div class="nw-v nw-skins nw-wide">${n.hero.imgs.map(f => `<img src="news/27_${f}.webp" alt="">`).join('')}</div>` : NewsScene.has(c.v) ? `<div class="nw-v nw-scene"><canvas width="320" height="200" role="img" aria-label="${c.t}"></canvas></div>` : NW_VIS[c.v]();
    $('nwBig').innerHTML = vis + `<div class="nw-txt"><h2 id="nwBt">${c.t}</h2><p class="nw-bl">${c.l}</p><div class="nw-bb">${c.b}</div></div>` +
      `<div class="nw-nav"><button type="button" data-nwgo="-1" aria-label="Предыдущая карточка">‹</button><span>${patch ? 'патч ' + nwPatch.ver : hero ? 'обзор' : (i + 1) + ' из ' + N}</span><button type="button" data-nwgo="1" aria-label="Следующая карточка">›</button><button type="button" class="nw-x" data-nwx>Закрыть</button></div>`;
    ov.hidden = false; $('nwBig').scrollTop = 0; $('nwBig').querySelector('[data-nwx]').focus();
    { const cvs = $('nwBig').querySelector('.nw-scene canvas'); if (cvs) NewsScene.start(cvs, c.v); else NewsScene.stop(); }
  }
  // the pictures of the newest update are saved quietly once, so the news opens without a connection too (sw.js keeps whatever was fetched)
  setTimeout(async () => {
    try {
      if (!navigator.serviceWorker || !navigator.serviceWorker.controller || (navigator.connection || {}).saveData) return;
      const n = NEWS[0], s = n.tall && matchMedia('(orientation: landscape) and (max-width: 760px)').matches ? '_s' : '';
      for (const f of [n.hero.pic, ...n.cards.map(c => c.pic)].filter(Boolean)) { const u = `news/${f}${s}.webp`; if (!await caches.match(u)) await fetch(u); }
    } catch (e) {}   // no network: next time
  }, 15000);
  const newsBigClose = () => { NewsScene.stop(); const ov = $('nwOv'); if (ov) ov.hidden = true; if (nwBack) nwBack.focus(); };
  const newsStep = d => { const N = nwCur.cards.length; newsBig(nwI < 0 ? (d > 0 ? 0 : N - 1) : (nwI + d + N) % N); };
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-nw]'); if (c) { nwBack = c; newsBig(+c.dataset.nw); return; }
    const g = e.target.closest('[data-nwgo]'); if (g) { newsStep(+g.dataset.nwgo); return; }
    if (e.target.closest('[data-nwx]') || (e.target.id === 'nwOv')) newsBigClose();
  });
  document.addEventListener('keydown', e => { const ov = $('nwOv'); if (!ov || ov.hidden) return; if (e.key === 'Escape') { e.stopPropagation(); newsBigClose(); } if (e.key === 'ArrowRight') newsStep(1); if (e.key === 'ArrowLeft') newsStep(-1); }, true);
  { let sx = null; document.addEventListener('touchstart', e => { sx = e.target.closest && e.target.closest('#nwBig') ? e.touches[0].clientX : null; }, { passive: true });
    document.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) newsStep(dx < 0 ? 1 : -1); }); }
  function newsHtml(list) {
    // 2.7.5: patches after the big update do not push its cards away — the newest one is a «Патч X ›» button in the poster header
    const ci = list.findIndex(n => n.cards), cur = ci >= 0 && list.slice(0, ci).every(n => n.card) ? list[ci] : null, rest = cur ? list.filter(n => n !== cur) : list;
    nwPatch = cur && ci > 0 ? list[0] : null;
    return (cur ? newsCards(cur) : '') + (rest.length ? (cur ? `<details class="nw-arch"><summary>Архив обновлений · ${rest.length}</summary>${newsTextHtml(rest)}</details>` : newsTextHtml(rest)) : '');
  }
  function newsTextHtml(list) {
    const legend = '<p class="news-legend"><span><i class="nk k-patch"></i>патч</span><span><i class="nk k-update"></i>обновление</span><span><i class="nk k-season"></i>большое обновление</span></p>';
    const ul = (items, kinds) => `<ul${kinds ? ' class="news-kinds"' : ''}>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
    return legend + list.map((n, k) => {
      const kc = NEWS_KIND[n.kind || 'update'][0], head = n.items.slice(0, NEWS_SHOW), rest = n.items.slice(NEWS_SHOW);
      return `<details class="news-item"${k === 0 ? ' open' : ''}><summary><i class="nk ${kc}" title="${NEWS_KIND[n.kind || 'update'][1]}"></i><b class="nv">${n.ver}</b><span class="nt">${n.title}</span><small>${n.date}</small></summary>` +
        (n.lead ? `<p>${n.lead}</p>` : '') + ul(head, n.kinds) +
        (rest.length ? `<details class="news-more"><summary>ещё ${rest.length} ${(m => m > 10 && m < 20 ? 'изменений' : m % 10 === 1 ? 'изменение' : m % 10 >= 2 && m % 10 <= 4 ? 'изменения' : 'изменений')(rest.length % 100)}</summary>${ul(rest, n.kinds)}</details>` : '') +
        (newsGift(n) ? `<p class="news-gift">🎁 Подарок: ${newsGift(n)} ◆</p>` : '') + '</details>';
    }).join('');
  }

  // gift: given once; giftBefore — only to players who had not seen that older announcement yet
  const newsGift = n => ((save.newsGot || {})[n.id]) || (n.gift && n.id > (save.newsSeen || 0) && (!n.giftBefore || (save.newsSeen || 0) < n.giftBefore) ? n.gift : 0);
  // 1.6.2–1.6.4 were merged into one entry: whoever already read them does not get it again
  if (save.newsSeen >= 162 && save.newsSeen < 165) { save.newsSeen = 165; persist(); }
  function newsUnseen() { return NEWS.filter(n => n.id > (save.newsSeen || 0)); }
  function newsRefresh() { $('newsDot').hidden = !newsUnseen().length; }
  function newsMarkSeen() {
    NEWS.forEach(n => { const g = newsGift(n); if (g && !(save.newsGot || {})[n.id]) { coinsAdd(g, 'news'); save.newsGot = { ...(save.newsGot || {}), [n.id]: g }; } });
    save.newsSeen = NEWS[0].id; persist(); newsRefresh(); if (typeof renderAll === 'function') renderAll();
  }
  function openNews(onlyNew) {
    const list = onlyNew ? newsUnseen() : NEWS;
    tutModal(onlyNew ? 'Что нового' : 'Обновления', newsHtml(list), onlyNew ? [['newsOk', 'Понятно', 'btn'], ['newsAll', 'Все обновления', 'btn ghost']] : [['newsOk', 'Закрыть', 'btn']]);
    $('tutModal').classList.add('nw-wide'); $('tutMBody').scrollTop = 0; $('tutModal').querySelector('.modal-card').scrollTop = 0;   // the button's focus scrolled the window to its end
  }
  $('newsBtn').addEventListener('click', () => { const fresh = newsUnseen().length; openNews(false); if (fresh) newsMarkSeen(); });
  $('tutModal').addEventListener('click', e => {
    if (e.target.id === 'newsOk') { $('tutModal').hidden = true; $('newsBtn').focus(); }
    else if (e.target.id === 'newsAll') openNews(false);
  });
  newsRefresh();
  // a returning player sees what changed once; brand-new players start with the tutorial instead
  // first launch after 1.7.0 for players who already played: a one-time choice to keep the progress or start over, then «Что нового»
  const showNewsNow = () => { if (newsUnseen().length) { openNews(true); newsMarkSeen(); } };
  function offerReset() {
    tutModal('Большое обновление 2.0.0', '<p>В игре многое изменилось: новые предметы, сезоны, баланс и прокачка. Свой прогресс можно сохранить или начать игру заново — с чистого листа, наравне со всеми.</p><p>Этот выбор предлагается <b>один раз</b>: потом сбросить прогресс будет нельзя.</p>',
      [['rsKeep', 'Оставить прогресс', 'btn'], ['rsReset', 'Начать заново', 'btn ghost']]);
  }
  $('tutModal').addEventListener('click', e => {
    const id = e.target.id; if (!/^rs/.test(id)) return;
    if (id === 'rsReset') return tutModal('Точно начать заново?', '<p>Удалится всё: монеты, уровень, улучшения, способности, предметы, достижения и сезоны. Отменить это нельзя.</p>',
      [['rsNo', 'Нет, оставить прогресс', 'btn'], ['rsYes', 'Да, начать заново', 'btn ghost danger']]);
    if (id === 'rsYes') return resetProgress();
    save.resetOffer170 = true; persist(); $('tutModal').hidden = true; showNewsNow();
  });
  if (save.totals && save.totals.rounds && !save.resetOffer170 && !TEST_MODE) whenFree(offerReset, 2);
  else { if (!save.resetOffer170) { save.resetOffer170 = true; persist(); } if (save.totals && save.totals.rounds && newsUnseen().length) whenFree(showNewsNow, 2); }
  if (!(save.totals && save.totals.rounds) && !save.newsSeen) { save.newsSeen = NEWS[0].id; persist(); newsRefresh(); }
  $('againBtn').addEventListener('click', playAgain);
  $('resDrawer').addEventListener('toggle', () => { if ($('resDrawer').open) requestAnimationFrame(drawGraph); });
  $('rewards').addEventListener('click', e => { const b = e.target.closest('#coinBtn'); if (!b) return; const open = $('coinBreak').hidden; $('coinBreak').hidden = !open; b.setAttribute('aria-expanded', open); });
  $('menuBtn').addEventListener('click', () => { renderAll(); showCard('menuCard'); $('startBtn').focus(); });
