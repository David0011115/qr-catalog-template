'use strict';
// «Моя капля»: стикеры выпусков, скины, дни без срочных исправлений, совет дня. Рисует и считает, вводить вручную ничего не нужно.
// Награды только за настоящие события: выпуски из archive (updates-data.js, без мелких, с 2.8.0) и дни между срочными исправлениями (sos: 'год-месяц-день' в log.js). За галочки проверки ничего не даётся.
// Рисунок стикера: stick/<версия>.webp, 256×256, прозрачный фон. Нет рисунка — на стикере номер версии. Скинов четыре, больше не добавлять (слово владельца).
window.DROP = (() => {
  const wave = y => `M0 ${y}q8-7 16 0t16 0 16 0 16 0 16 0 16 0`, leaf = '<path d="M20 56q-12-6-9-18 11 4 9 18zM24 44q-9-9-3-19 9 7 3 19zM33 32q-5-11 4-18 5 10-4 18zM80 56q12-6 9-18-11 4-9 18zM76 44q9-9 3-19-9 7-3 19zM67 32q5-11-4-18-5 10 4 18z"/>';
  // c body, a edge, f face, p pattern inside, o over the edge; n releases or d days that open it. The four are skins of the main game (js/game/01-config.js)
  const SKINS = [
    { id: 'ocean', t: 'Океан', n: 1, c: '#1a5fd1', a: '#7fe8ff', f: '#fff', p: `<path d="${wave(44)}${wave(62)}${wave(80)}" fill="none" stroke="#7fe8ff" stroke-width="3.4" opacity=".75"/>` },
    { id: 'neon', t: 'Неон', n: 5, c: '#14082e', a: '#22e6ff', f: '#fff', w: 4.5, p: '' },
    { id: 'saturn', t: 'Сатурн', n: 10, c: '#f4c27a', a: '#8a5a2b', f: '#33261a', p: '<path d="M10 50h80M10 58h80M10 88h80" stroke="#c98f4d" stroke-width="5" opacity=".55"/>', o: '<path d="M17 62C-6 74 2 84 50 79s60-20 33-19" fill="none" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>' },
    { id: 'champion', t: 'Чемпион', d: 30, c: '#f4f0e6', a: '#d9a400', f: '#33261a', p: '<path d="M22 60q14 4 18-12M60 96q4-18 24-20M56 22q-4 12 6 18M30 90q6-6 2-14" fill="none" stroke="#d9a400" stroke-width="2.4"/>', o: `<g fill="#3f9d5a" stroke="#d9a400" stroke-width="1">${leaf}</g>` },
  ];
  const skin = id => SKINS.find(s => s.id === id), day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()), plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); }, days = n => plural(n, 'день', 'дня', 'дней');
  // releases with a sticker, the first one first
  const stickers = () => { const a = window.UPDATES.archive, k = a.findIndex(r => r.ver === '2.8.0'); return a.slice(0, k + 1).filter(r => r.k !== 'patch').reverse(); };
  // days since the last urgent mend of the main game; best: the longest quiet time, it never gets smaller
  function quiet(now = new Date()) {
    const l = (window.LOG || []).map(e => e.sos).filter(Boolean).map(s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }).sort((a, b) => a - b); if (!l.length) return { n: 0, best: 0 };
    const gap = (a, b) => Math.max(0, Math.round((b - a) / 864e5)), n = gap(l[l.length - 1], day0(now)); return { n, best: Math.max(n, ...l.slice(1).map((d, i) => gap(l[i], d))) };
  }
  const word = n => n === 0 ? 'Сегодня чинили. Счёт заново!' : n < 3 ? 'Держимся!' : n < 7 ? 'Подозрительно тихо' : n < 14 ? 'Больше недели! Не сглазь' : n < 30 ? 'Капля почти в отпуске' : 'Чемпионская тишина';
  const has = s => s.n ? stickers().length >= s.n : quiet().best >= s.d, step = s => s.n ? `${Math.min(stickers().length, s.n)} из ${s.n}` : `${Math.min(quiet().best, s.d)} из ${s.d}`, need = s => s.n ? s.n === 1 ? 'за первый выпуск' : `за ${s.n} выпусков` : `за ${s.d} дней без срочных исправлений`;
  // one small thing from «Планы» that can be done with a phone. The day chooses, «Другое» goes on. Nothing the owner's list puts off (op later, no)
  const tips = () => { const S = window.PLANS.mine(); if (S.at === 'pc' || !S.at && matchMedia('(pointer: fine)').matches) return []; const l = window.PLANS.groups.flatMap(g => g[3]).filter(x => x.at === 'phone' && (x.z || 2) < 3 && !x.st && !/^(no|later)$/.test((x.op || {}).v || '') && !window.PLANS.busy(S, x)), k = l.length ? Math.floor((day0(new Date()) - new Date(2026, 0, 1)) / 864e5 + .5) % l.length : 0; return [...l.slice(k), ...l.slice(0, k)]; };
  return { SKINS, skin, stickers, quiet, word, has, step, need, tips, days, plural };
})();
