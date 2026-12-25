// Вид раздела, дела или идеи (о чём оно) и место (где это: игра, база, панель, соцсети). Определяются сами по словам в названии (весит больше), описании и тексте новости.
// Деление взято из прошлых новостей игры. Ошибся: добавить слово сюда или поставить пункту vid: 'look' (вид) или wh: ['game', 'base'] (места, первое главное), они главнее слов.
// Слово: начало слова без окончания. «!» в начале: слово решает почти само.
window.KINDS = (() => {
  const L = [
    ['fight', 'Бой и режимы', '!ребаланс !баланс !способност прокачк улучшен режим характер вех босс рейд хардкор классик вдвоём бот масс раунд турнир трениров взрывн захват матч бой боя бою уров престиж арен событи ловушк скорост билд войн'],
    ['look', 'Внешний вид', '!скин !коллекци !косметик !тем !заставк !эволюци !следы !сеттинг эффект шлейф аур корон рамк титул фон питомц питомец цвет вид облик оформлен украшен анимаци значк эмблем бежев мастерск хронос смайлик'],
    ['ease', 'Удобство', '!меню !обучен !тур !подсказк !язык !английский !кнопк экран окн вкладк настройк прокрутк плитк перевод показ пауз иконк'],
    ['talk', 'Общение', '!чат !модерац !модератор !модератору !личны !кланы !клан !клановы !оскорблен !друз !друзь !telegram !вк !пост !фильтр сообщен жалоб апелляц профил уведомлен канал ник поддержк наказани рейтинг истори политик'],
    ['prize', 'Награды', '!сундук !промокод !покупк !кошел !магазин !выдач монет наград осколк подар коробк задани лимит цен достижен бонус казн бустер лиг акци'],
    ['tech', 'Техническое', '!исправлен !сервер !оптимизац !плавне !производительност !удален база базы sql рывк ошибк cloudflare нагрузк срок телефонах'],
  ].map(parse);
  // where a thing lives; the first match by weight is the main place, the rest are «also»
  const W = [
    ['game', 'Игра', 'игр игре меню'],
    ['base', 'База данных', '!sql !supabase !баз !база !базы !базе !кошел !удален покупк'],
    ['server', 'Сервер игры', '!сервер !cloudflare'],
    ['mod', 'Панель модерации', '!панел !модерац !модератор !наказани'],
    ['admin', 'HUGIN ID', '!админ !hugin'],
    ['social', 'Соцсети и сайт', '!telegram !соцсет !сайт !вк !пост канал youtube vk tiktok'],
    ['store', 'Магазины и площадки', '!rustore !itch !huawei !appgallery !яндекс !playdev !crazy !релиз'],
  ].map(parse);
  function parse([id, t, w]) { return { id, t, w: w.split(' ').map(q => [q.replace('!', ''), q[0] === '!' ? 3 : 1]) }; }
  const words = s => String(s || '').toLowerCase().split(/[^a-zа-яё0-9]+/).filter(Boolean), short = q => q.length < 6;
  // short stems fit only a word up to two letters longer, or «тем» would catch «температура»
  const hit = (a, [q, k]) => a.some(w => w.startsWith(q) && (!short(q) || w.length <= q.length + 2)) ? k : 0;
  const best = (A, none, head, rest) => { const h = words(head), r = words(rest.join(' ')), s = A.map(k => k.w.reduce((n, w) => n + hit(h, w) * 3 + hit(r, w), 0)), m = Math.max(...s); return m ? A[s.indexOf(m)] : none; };
  const guess = (head, ...rest) => best(L, L[5], head, rest);
  const by = id => L.find(k => k.id === id), memo = new Map();
  const of = x => { const key = [x.vid, x.t, x.d, x.n].join('|'); if (!memo.has(key)) memo.set(key, by(x.vid) || guess(x.t, x.d, x.n)); return memo.get(key); };
  // [the main place, also...]: files for the base and the steps add their own
  const seen = new Map(), where = x => {
    const key = [x.wh, x.t, x.s, x.d, (x.sqls || []).length, (x.parts || []).length].join('|'); if (seen.has(key)) return seen.get(key);
    const main = best(W, W[0], x.t, [x.s, x.d]), more = words([...(x.parts || []).map(p => p[0]), x.s, x.d].join(' ')), r = x.wh ? x.wh.map(id => W.find(w => w.id === id)) : [main, ...W.filter(w => w !== main && (w.id === 'base' && x.sqls || w.w.some(q => q[1] === 3 && hit(more, q))))]; seen.set(key, r); return r;
  };
  // what a release was about, most first: every line is judged apart
  const mix = lines => { const n = new Map(); lines.forEach(t => { const k = best(L, null, t, []); if (k) n.set(k, (n.get(k) || 0) + 1); }); return [...n].sort((a, b) => b[1] - a[1]).map(e => e[0]); };
  return { places: W, where, mix, list: L, by, of, guess, place: x => L.indexOf(of(x)) };
})();
