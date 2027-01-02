  // ================= profile =================
  // ===== 1.7.0: profile showcase — background, avatar frame, title and badge, freely combined =====
  // backgrounds are drawn in code (canvas), animated; the rarest ones come from the top tiers of both leagues
  const PBG = [
    { id: 'bg_base',     name: 'Ночная сетка',        rar: 'common',    src: 'есть у всех',                                   test: () => true },
    { id: 'bg_nebula',   name: 'Далёкая туманность',          rar: 'rare',      src: '10-й уровень',                                  test: () => playerLevel() >= 10 },
    { id: 'bg_synth',    name: 'Ретро-закат',            rar: 'rare',      src: '25-й уровень',                                  test: () => playerLevel() >= 25 },
    { id: 'bg_crystal',  name: 'Кристальный грот',    rar: 'epic',      src: '50-й уровень',                                  test: () => playerLevel() >= 50 },
    { id: 'bg_hunter',   name: 'Охотничий радар',     rar: 'epic',      src: 'линейка «Охотник», III ступень',                old: true, test: () => false },   // 2.8: retired — owners keep it
    { id: 'bg_storm',    name: 'Электрошторм',        rar: 'epic',      src: 'линейка «Комбо», III ступень',                  old: true, test: () => false },   // 2.8: retired — owners keep it
    { id: 'bg_abyss',    name: 'Бездна гиганта',      rar: 'epic',      src: 'линейка «Исполин», III ступень',                test: () => save.ach.includes('ln_giant') },
    { id: 'bg_starfall', name: 'Звездопад',           rar: 'legendary', src: 'легендарное «Гроза звёзд I»',                   old: true, test: () => false },   // 2.8: retired — owners keep it
    { id: 'bg_sakura',   name: 'Неоновая сакура',     rar: 'epic',      src: 'коллекция «Первое полугодие»',                  test: () => save.colDone.includes('col_q1') },
    { id: 'bg_city',     name: 'Неоновый город',      rar: 'epic',      src: 'коллекция «Второе полугодие»',                  test: () => save.colDone.includes('col_q2') },
    { id: 'bg_blueprint', name: 'Чертёж',             rar: 'epic',      src: 'коллекция «Арсенал»',                           test: () => save.colDone.includes('col_arsenal') },
    { id: 'bg_aurora',   name: 'Северное сияние',     rar: 'epic',      src: 'праздничная коллекция «Новый год»',             old: true, test: () => false },   // 2.8: retired — owners keep it
    { id: 'bg_wisteria', name: 'Глициния',            rar: 'epic',      src: 'праздничная коллекция «День влюблённых»',       test: () => save.colDone.includes('col_hol_valentine') },
    { id: 'bg_maple',    name: 'Неоновый клён',       rar: 'epic',      src: 'праздничная коллекция «Хэллоуин»',              old: true, test: () => false },   // 2.8: retired — owners keep it
    { id: 'bg_lotus',    name: 'Ночной лотос',        rar: 'epic',      src: 'линейка «Выживший», III ступень',               test: () => save.ach.includes('ln_surv') },
    { id: 'bg_fireflies', name: 'Светлячковый лес',   rar: 'epic',      src: 'линейка «Сезоны», III ступень (26 значков)',     test: () => save.ach.includes('ln_season') },
    { id: 'bg_bamboo',   name: 'Бамбуковая роща',     rar: 'legendary', src: 'мастерство «Легенда» во всех режимах',          test: () => SOLO_MODE_IDS.every(id => masteryLv((save.mastery || {})[id] || 0) >= MASTERY_LV.length) },
    { id: 'bg_colossus', name: 'Логово колосса',      rar: 'epic',      src: 'победа над боссом рейда',                       test: () => (save.raidWins || 0) >= 1 },
    { id: 'bg_neon',     name: 'Неоновый трон',       rar: 'legendary', top: 'league', src: 'лига: дойди до «Неона»',          test: () => (save.totals.maxLeague || 0) >= 5 },
    { id: 'bg_champion', name: 'Зал чемпионов',       rar: 'legendary', top: 'league', src: 'особый значок «Чемпион Неона» (6 сезонов в «Неоне»)', test: () => !!(save.badges || {}).neonchamp },
    { id: 'bg_sing',     name: 'Воронка сингулярности',       rar: 'legendary', top: 'chaos',  src: 'Хаос-лига: дойди до «Сингулярности»', test: () => (save.totals.chaosMax || 0) >= 5 },
    { id: 'bg_rift',     name: 'Разлом времени',      rar: 'legendary', top: 'chaos',  src: 'Хаос-лига: 10 сезонов в «Сингулярности»', test: () => (save.chaosTop || 0) >= 10 },
    { id: 'bg_creator',  name: 'Мастерская создателя', rar: 'legendary', promo: true, src: 'промокод «Создатель»',            test: () => !!(save.badges || {}).creator },
    { id: 'bg_cr_plan',  name: 'Чертёж мира',         rar: 'legendary', promo: true, src: 'промокод «Создатель»',            test: () => !!(save.badges || {}).creator },
    { id: 'bg_beta',     name: 'Голограмма',          rar: 'legendary', promo: true, src: 'промокод «Бета-тестер»',           test: () => !!(save.badges || {}).beta },
    { id: 'bg_tester',   name: 'Фонарик',             rar: 'legendary', promo: true, src: 'роль «Тестировщик»',               test: () => !!(save.badges || {}).tester },
    { id: 'bg_ps_const', name: 'Карта созвездий',           rar: 'legendary', src: 'престиж ★18',  test: () => psReached(prestigeOf(save.xp), 1, 18) },
    { id: 'bg_ps_nova',  name: 'Вспышка сверхновой',  rar: 'legendary', src: 'престиж ✦20',  test: () => psReached(prestigeOf(save.xp), 2, 20) },
    { id: 'bg_ps_gal',   name: 'Галактика',           rar: 'legendary', src: 'престиж ✦25',  old: true, test: () => false },   // 2.8: retired — owners keep it
    { id: 'bg_vet',      name: 'Пульс жизни',         rar: 'legendary', promo: true, src: 'промокод «Ветврач»',               test: () => !!(save.badges || {}).vet },
    { id: 'bg_goat27',   name: 'Год Огненной Козы',   rar: 'legendary', promo: true, src: 'праздничная коробка «Новый год 2027»', test: () => (save.gifts || []).includes('ny2027') },
    // 2.5 modes for two: 30 games in a mode
    { id: 'bg_duo_terr', name: 'Карта захвата',   rar: 'epic',      src: '30 матчей в «Захвате территории»', test: () => (((save.duo || {}).territory || {}).games || 0) >= 30 },
    { id: 'bg_duo_50',   name: 'Пятидесятая волна', rar: 'legendary', src: 'пройти все 50 волн в «Спине к спине» на любой сложности', test: () => duoBestWave() >= 50 },
    { id: 'bg_hc_arena', name: 'Арена Берсерка', rar: 'legendary', src: '«Хардкор»: 120 000 массы за раунд (живой фон: формы за 120 000 / 170 000 / 220 000)', test: () => (save.hcPeak || 0) >= 120000 },
    { id: 'bg_rb_levi', name: 'Призрачный левиафан', rar: 'legendary', src: '«Босс-рейд»: вся лестница недели босса «Призрачный левиафан»', test: () => !!(save.raidBI || {})[7] },
    { id: 'bg_raid_throne', name: 'Трон колоссов', rar: 'legendary', src: '«Босс-рейд»: все 5 ступеней за неделю (живой фон: формы за 1 / 3 / 6 таких недель)', test: () => (save.raidFull || 0) >= 1 },
    { id: 'bg_hc_singularity', name: 'Трон затмения', rar: 'legendary', src: 'победа в «Хардкоре»: обе половины по 125 000 массы', test: () => !!save.hc100k },
    { id: 'bg_duo_back', name: 'Двойная спираль', rar: 'epic',      src: '30 забегов в «Спине к спине»', test: () => (((save.duo || {}).duoback || {}).games || 0) >= 30 },
    { id: 'bg_horse26',  name: 'Год Огненной Лошади', rar: 'legendary', promo: true, src: 'особый праздничный подарок', old: true, test: () => false },   // 2.8: retired — owners keep it
    // 2.8: premium backgrounds — a placeholder (no payment yet): shown in the shop's «Премиум» tab as «Скоро», hidden from the editor until owned
    { id: 'pr_bg_sakura',  name: 'Сакура они',   rar: 'legendary', premium: true, setting: 'Они', src: 'раздел «Премиум» в магазине', test: () => false },
    { id: 'pr_bg_citadel', name: 'Ледяная цитадель',  rar: 'legendary', premium: true, setting: 'Ледяной север', src: 'раздел «Премиум» в магазине', test: () => false },
    // 2.3 workshop «Хронос» (craft only: never unlocked by a test)
    { id: 'bg_cr_gears',  name: 'Латунные шестерни', rar: 'common',    craft: true, src: 'Мастерская, серия «Хронос»', test: () => false },
    { id: 'bg_cr_sand',   name: 'Песочные часы',     rar: 'rare',      craft: true, src: 'Мастерская, серия «Хронос»', test: () => false },
    { id: 'bg_cr_behind', name: 'За циферблатом',    rar: 'epic',      craft: true, src: 'Мастерская, серия «Хронос»', test: () => false },
    { id: 'bg_cr_void',   name: 'Вне времени',       rar: 'legendary', craft: true, src: 'Мастерская, серия «Хронос»', test: () => false },
    { id: 'bg_cr_astro',  name: 'Астролябия',        rar: 'legendary', src: 'награда за всю серию «Хронос» в мастерской', test: () => false },
  ];
  const pbgById = id => PBG.find(b => b.id === id) || PBG.find(b => b.id === String(id || '').replace(/_f[123]$/, '')) || PBG[0];
  // 2.7: backgrounds that evolve with an evolving skin — forms I–III; the form travels in the id on the card («bg_hc_arena_f3»)
  const PBG_EVO = {
    bg_raid_throne: { open: () => evoSteps(save.raidFull || 0, [1, 3, 6]), need: ['1 неделя', '3 недели', '6 недель'], unit: 'со всеми 5 ступенями «Босс-рейда»', names: ['Подножие', 'Рогатые стражи', 'Золотой трон'] },
    bg_hc_arena: { open: () => evoSteps(save.hcPeak || 0, [120000, 170000, 220000]), need: ['120 000', '170 000', '220 000'], unit: 'массы за раунд «Хардкора»', names: ['Пробуждение', 'Кровавая луна', 'Затмение ярости'] },
    bg_duo_back: { open: () => Math.max(1, evoOpen('duo_twin')), need: ['30 забегов', '40-я волна', '50-я волна'], unit: '«Спины к спине» на «Обычном» — как у скина «Близнецы»', names: ['Первый виток', 'Двойная спираль', 'Сияние пары'] },
    bg_duo_50: { open: () => TEST_MODE && save.evoAll ? 3 : evoDuoBest('mad') >= 50 ? 3 : evoDuoBest('hard') >= 50 ? 2 : 1, need: ['50 волн', '50 волн на «Сложном»', '50 волн на «Безумии»'], unit: '— формы II и III вместе со «Щитом союза» III и «Созвездием» III', names: ['Арка', 'Золотая арка', 'Корона Безумия'] },
  };
  const pbgOpen = id => PBG_EVO[id] && (save.pbg || []).includes(id) ? Math.min(3, PBG_EVO[id].open()) : 0;
  const pbgForm = id => { const n = pbgOpen(id); if (!n) return PBG_EVO[id] ? 1 : 0; const p = (save.pbgF || {})[id]; return p && p <= n ? p : n; };
  const pbgKey = (id, f) => PBG_EVO[id] ? `${id}_f${f || pbgForm(id) || 1}` : id;
  // ---- drawing: every background is a function of (ctx, w, h, t seconds); random layouts are seeded, so a scene is the same every frame ----
  const pbgSeeds = {};
  const pbgPts = (key, n, seed) => pbgSeeds[key + ':' + n] || (pbgSeeds[key + ':' + n] = (() => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: n }, () => ({ x: r(), y: r(), s: r(), p: r() * 6.28, q: r() })); })());
  const pbgHorse = {};
  function crBg(x, w, h, id, t, U, lin, glow, stars) {
    const gear = (cx, cy, r, n, rot, fill, hole = '#1a1006') => { x.save(); x.translate(cx, cy); x.rotate(rot); x.beginPath(); for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, rr = (i % 4 < 2) ? r : r * .82; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fillStyle = fill; x.fill();
      x.strokeStyle = hole; x.lineWidth = r * .1; x.beginPath(); x.arc(0, 0, r * .55, 0, 6.29); x.stroke(); x.fillStyle = hole; x.beginPath(); x.arc(0, 0, r * .18, 0, 6.29); x.fill(); x.restore(); };
    const brass = (y0, y1) => lin([[0, '#fff0c0'], [.45, '#e8b05a'], [1, '#7a4a12']], 0, y0, 0, y1);
    const dial = (cx, cy, r, sp, al = 1, mirror = false) => { x.save(); x.globalAlpha = al; x.translate(cx, cy); x.strokeStyle = '#ffd27a'; x.lineWidth = Math.max(1, r * .08); x.beginPath(); x.arc(0, 0, r, 0, 6.29); x.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = Math.max(.8, r * (i % 3 ? .03 : .06)); x.beginPath(); x.moveTo(Math.cos(a) * r * .78, Math.sin(a) * r * .78); x.lineTo(Math.cos(a) * r * .92, Math.sin(a) * r * .92); x.stroke(); }
      const k = mirror ? -1 : 1; x.lineCap = 'round'; x.lineWidth = Math.max(1, r * .08); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(k * t * sp * .1 - 1.57) * r * .5, Math.sin(k * t * sp * .1 - 1.57) * r * .5); x.stroke();
      x.strokeStyle = '#ff4fd8'; x.lineWidth = Math.max(.7, r * .035); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(k * t * sp - 1.57) * r * .8, Math.sin(k * t * sp - 1.57) * r * .8); x.stroke(); x.restore(); };
    switch (id) {
      case 'bg_cr_gears': {   // brass gears of different sizes mesh and turn
        x.fillStyle = lin([[0, '#1e1206'], [1, '#0e0804']]); x.fillRect(0, 0, w, h); glow(w * .5, h * .5, U * .9, 'rgba(232,176,90,.18)');
        const G = [[.2, .62, .36, 12, 1], [.42, .3, .22, 9, -1], [.78, .7, .42, 14, -1], [.6, .14, .15, 8, 1], [.95, .2, .2, 9, 1]];
        G.forEach(([gx, gy, r, n, dir]) => gear(gx * w, gy * h, r * U, n, t * dir * 2.4 / n, brass(gy * h - r * U, gy * h + r * U)));
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, w, h); stars(16, 61, 1.2, '#ffd27a'); break;
      }
      case 'bg_cr_sand': {   // night desert; the hourglass pours, then flips itself
        x.fillStyle = lin([[0, '#0c0620'], [.7, '#2a1430'], [1, '#3a2010']]); x.fillRect(0, 0, w, h); stars(50, 63, 1, '#fff6d8');
        x.fillStyle = '#3a2410'; x.beginPath(); x.moveTo(0, h * .8); for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * w, h * (.8 - .07 * Math.sin(i * .7 + 1))); x.lineTo(w, h); x.lineTo(0, h); x.fill();
        x.fillStyle = '#5a3814'; x.beginPath(); x.moveTo(0, h * .9); for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * w, h * (.9 - .05 * Math.sin(i * .9 + 3))); x.lineTo(w, h); x.lineTo(0, h); x.fill();
        for (const p of pbgPts('sw', 26, 67)) { const xx = ((p.x * w + t * (30 + p.s * 40)) % (w + 20)) - 10, yy = h * (.78 + p.y * .18); x.globalAlpha = .5 + .5 * Math.sin(t * 3 + p.p); x.fillStyle = '#ffd27a'; x.fillRect(xx, yy, 1.6, 1.6); } x.globalAlpha = 1;
        const cyc = 7, ph = (t % cyc) / cyc, flow = Math.min(1, ph / .84), fl = ph > .84 ? (ph - .84) / .16 : 0, ease = fl * fl * (3 - 2 * fl), cx = w * .7, cy = h * .46, Hh = U * .32, Ww = U * .2;
        x.save(); x.translate(cx, cy); x.rotate(ease * Math.PI);
        x.fillStyle = '#7a4a12'; x.fillRect(-Ww * 1.25, -Hh - 6, Ww * 2.5, 6); x.fillRect(-Ww * 1.25, Hh, Ww * 2.5, 6); x.fillRect(-Ww * 1.15, -Hh, 3, Hh * 2); x.fillRect(Ww * 1.15 - 3, -Hh, 3, Hh * 2);
        const bulb = () => { x.beginPath(); x.moveTo(-Ww, -Hh); x.lineTo(Ww, -Hh); x.quadraticCurveTo(Ww, -Hh * .3, 3, -2); x.lineTo(3, 2); x.quadraticCurveTo(Ww, Hh * .3, Ww, Hh); x.lineTo(-Ww, Hh); x.quadraticCurveTo(-Ww, Hh * .3, -3, 2); x.lineTo(-3, -2); x.quadraticCurveTo(-Ww, -Hh * .3, -Ww, -Hh); x.closePath(); };
        bulb(); x.fillStyle = 'rgba(191,248,255,.08)'; x.fill(); x.save(); bulb(); x.clip();
        const top = (1 - flow) * Hh * .85; x.fillStyle = '#ffd27a'; x.fillRect(-Ww, -top - 2, Ww * 2, top);
        const pile = flow * Hh * .8; x.beginPath(); x.moveTo(-Ww, Hh); x.quadraticCurveTo(0, Hh - pile * 2, Ww, Hh); x.fill();
        if (flow < 1) { x.fillRect(-1, 0, 2, Hh); for (let i = 0; i < 6; i++) { x.fillStyle = '#fff6d8'; x.fillRect(-1, ((t * 90 + i * 17) % Hh), 2, 2); } }
        x.restore(); bulb(); x.strokeStyle = 'rgba(255,246,216,.6)'; x.lineWidth = 1.4; x.stroke(); x.restore(); glow(cx, cy, U * .5, 'rgba(255,210,122,.16)'); break;
      }
      case 'bg_cr_behind': {   // inside the clock tower: a back-lit dial, rays, dust, a swinging bell
        x.fillStyle = '#120a10'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e1418';
        for (let r = 0; r < 12; r++) for (let c = 0; c < 14; c++) x.fillRect(c * w / 12 - (r % 2) * w / 24, r * h / 10, w / 12 - 3, h / 10 - 3);
        const cx = w * .42, cy = h * .45, R = U * .38;
        x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { x.globalAlpha = .08 + .06 * Math.sin(t * .7 + i * 2); x.fillStyle = '#fff6d8'; x.beginPath(); x.moveTo(cx - R * .2 + i * R * .2, cy); x.lineTo(cx - R * 1.6 + i * R * .9, h); x.lineTo(cx - R * .9 + i * R * .9, h); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        glow(cx, cy, R * 1.5, 'rgba(255,240,200,.45)'); x.fillStyle = 'rgba(255,246,216,.85)'; x.beginPath(); x.arc(cx, cy, R, 0, 6.29); x.fill(); x.strokeStyle = '#7a4a12'; x.lineWidth = R * .12; x.stroke();
        x.save(); x.translate(cx, cy); x.scale(-1, 1); x.fillStyle = 'rgba(42,26,8,.55)'; x.font = `700 ${Math.round(R * .17)}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
        ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((tx, i) => { const a = i / 12 * Math.PI * 2 - Math.PI / 2; x.fillText(tx, Math.cos(a) * R * .75, Math.sin(a) * R * .75); }); x.restore();
        x.strokeStyle = '#2a1a08'; x.lineCap = 'round'; [[t * -.05, .5, R * .11], [t * -.6, .8, R * .05]].forEach(([a, l, lw]) => { x.lineWidth = lw; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a - 1.57) * R * l, cy + Math.sin(a - 1.57) * R * l); x.stroke(); });
        for (const p of pbgPts('bd', 24, 71)) { const yy = h - ((t * (6 + p.s * 10) + p.y * h) % h); x.globalAlpha = .3 + .5 * Math.abs(Math.sin(t + p.p)); x.fillStyle = '#fff6d8'; x.fillRect(p.x * w * .8, yy, 1.4, 1.4); } x.globalAlpha = 1;
        const bx = w * .86, by = h * .12, sw = Math.sin(t * 1.6) * .38, BR = U * .16; x.save(); x.translate(bx, by); x.rotate(sw); x.fillStyle = brass(0, BR * 2.2); x.beginPath(); x.moveTo(-BR, BR * 1.9); x.quadraticCurveTo(-BR, 0, 0, 0); x.quadraticCurveTo(BR, 0, BR, BR * 1.9); x.lineTo(BR * 1.2, BR * 2.1); x.lineTo(-BR * 1.2, BR * 2.1); x.closePath(); x.fill(); x.restore();
        for (let i = 0; i < 2; i++) { const k = ((t / 1.96) + i * .5) % 1; x.strokeStyle = `rgba(255,210,122,${(1 - k) * .6})`; x.lineWidth = 2; x.beginPath(); x.arc(bx, by + BR * 1.4, BR * (1 + k * 3), 0, 6.29); x.stroke(); } break;
      }
      case 'bg_cr_astro': {   // an orrery: four tilted brass rings, a light travelling along each, a slow pointer
        x.fillStyle = '#070418'; x.fillRect(0, 0, w, h); glow(w * .5, h * .5, U * .9, 'rgba(90,70,200,.28)'); stars(46, 91, 1.3); glow(w * .5, h * .5, U * .34, 'rgba(255,210,122,.4)');
        [[.95, .27, -.32, 60, '#ffd27a', '#22e6ff'], [.76, .2, .42, 44, '#e8b05a', '#ff4fd8'], [.55, .16, -.7, 32, '#fff0c0', '#3dffa2'], [.35, .1, .2, 20, '#ffd27a', '#ffd23f']].forEach(([rx, ry, rot, per, col, dot], i) => {
          x.save(); x.translate(w * .5, h * .5); x.rotate(rot); x.strokeStyle = col; x.globalAlpha = .85; x.lineWidth = i ? 1.4 : 2.2; x.beginPath(); x.ellipse(0, 0, U * rx, U * ry, 0, 0, 6.29); x.stroke();
          const a = t * 6.283 / per + i * 1.7; x.globalAlpha = 1; x.fillStyle = dot; x.beginPath(); x.arc(Math.cos(a) * U * rx, Math.sin(a) * U * ry, U * (.045 - i * .006), 0, 6.29); x.fill(); x.restore(); });
        { const a = t * 6.283 / 30; x.strokeStyle = 'rgba(255,243,196,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(w * .5, h * .5); x.lineTo(w * .5 + Math.sin(a) * U * 1.1, h * .5 - Math.cos(a) * U * 1.1); x.stroke(); }
        x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(w * .5, h * .5, U * .07, 0, 6.29); x.fill(); x.strokeStyle = '#ffd27a'; x.lineWidth = 1.4; x.beginPath(); x.arc(w * .5, h * .5, U * .12, 0, 6.29); x.stroke(); break;
      }
      case 'bg_cr_void': {   // dozens of dials drift in the void, each with its own pace, slowly spiralling to the centre
        x.fillStyle = '#06040f'; x.fillRect(0, 0, w, h); glow(w * .5, h * .5, U * .7, 'rgba(255,210,122,.12)'); stars(40, 73, 1.4);
        for (const p of pbgPts('vd', 22, 79)) { const life = ((t * .04 + p.q) % 1), a = p.p + life * 4, d = (1 - life) * U * .95 + U * .05, xx = w * .5 + Math.cos(a) * d * 1.3, yy = h * .5 + Math.sin(a) * d * .8;
          dial(xx, yy, (6 + p.s * 18) * (.4 + .6 * (1 - life)), (.6 + p.s * 3) * (p.x > .5 ? 1 : -1), Math.min(1, (1 - life) * 3) * .85); }
        dial(w * .5, h * .5, U * .12, 1.2, 1); break;
      }
    }
  }
  // «Год Огненной Козы» (丁未, 6 Feb 2027 – 25 Jan 2028): New Year 2027 gift box background; stateless, drawn by pbgDraw
  const drawGoatBg = (() => {
  const seeded = (n, seed) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: n }, () => ({ x: r(), y: r(), s: r(), p: r() * 6.28, q: r() })); };
  const STARS = seeded(70, 211), PETALS = seeded(34, 307), EMB = seeded(24, 401);
  let BODY, HEAD, HORN, BEARD;
  const paths = () => {
    if (BODY) return;
    // the goat: 400×260 box, facing right, standing on a rock; the head is drawn apart so it can nod
    BODY = new Path2D('M122 118 C134 98 178 92 216 95 C238 97 254 99 266 94 C272 92 278 94 282 100 C286 112 284 128 278 142 C272 158 262 166 248 168 C214 172 170 172 140 166 C120 162 108 150 110 136 C111 128 115 122 122 118 Z');
    HEAD = new Path2D('M266 96 C268 80 274 66 286 58 C298 52 312 56 318 68 C324 80 322 92 314 98 C306 104 296 104 288 108 C280 110 270 106 266 96 Z');
    HORN = new Path2D('M286 60 C280 36 258 26 244 38 C232 48 238 66 252 66 C262 66 266 56 260 50');
    BEARD = new Path2D('M308 98 C312 108 314 118 310 128 C304 118 300 108 300 100 Z');
  };
  const glowDot = (x, cx, cy, r, col, a = 1) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.globalAlpha = 1; };
  return function draw(x, w, h, t) {
    paths();
    const W = w, H = h, U = Math.min(w, h);
    // night sky warming to crimson at the horizon
    const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0b0418'); sky.addColorStop(.55, '#2a0a24'); sky.addColorStop(.78, '#4a1020'); sky.addColorStop(1, '#12040c');
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    for (const s of STARS) { x.globalAlpha = .25 + .65 * Math.abs(Math.sin(t * (.5 + s.s) + s.p)); x.fillStyle = '#fff1e0'; const r = s.s > .9 ? 1.8 : 1; x.fillRect(s.x * W, s.y * H * .5, r, r); } x.globalAlpha = 1;
    // a big warm moon behind the goat
    glowDot(x, W * .66, H * .3, U * .42, 'rgba(255,170,90,.18)');
    const mg = x.createRadialGradient(W * .66 - U * .04, H * .27, U * .02, W * .66, H * .3, U * .17); mg.addColorStop(0, '#fff3d6'); mg.addColorStop(.7, '#ffcf8a'); mg.addColorStop(1, '#ff9a4a');
    x.fillStyle = mg; x.beginPath(); x.arc(W * .66, H * .3, U * .17, 0, 6.3); x.fill();
    // fireworks: one burst every 3.2 s, place and colour fixed by the burst number
    { const n = Math.floor(t / 3.2), tau = t - n * 3.2; if (tau < 1.4) { const hs = k => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      const cx = W * (.3 + hs(1) * .65), cy = H * (.08 + hs(2) * .22), col = ['#ffd23f', '#ff4f6a', '#ff9a3d', '#ffe6a8'][Math.floor(hs(3) * 4)], r = H * .26 * (1 - Math.exp(-1.8 * tau)) / 1.8, dy = H * .05 * tau * tau;
      x.globalAlpha = 1 - tau / 1.4; x.fillStyle = col; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; x.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r + dy, 2.2, 2.2); } x.globalAlpha = 1; } }
    // lanterns on a string
    x.strokeStyle = 'rgba(255,210,63,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, H * .05); x.quadraticCurveTo(W * .5, H * .16, W, H * .04); x.stroke();
    for (let i = 0; i < 6; i++) { const u = (i + .5) / 6, ax = u * W, ay = H * .05 + Math.sin(u * Math.PI) * H * .1 * (1 - Math.abs(u - .5) * .2), sw = Math.sin(t * 1.3 + i) * .12, L = H * .06, lx = ax + Math.sin(sw) * L, ly = ay + Math.cos(sw) * L, R = H * .045;
      x.strokeStyle = 'rgba(255,210,63,.5)'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(lx, ly - R); x.stroke(); glowDot(x, lx, ly, R * 2.6, 'rgba(255,60,40,.45)');
      x.fillStyle = '#d4182c'; x.beginPath(); x.ellipse(lx, ly, R * .85, R, 0, 0, 6.3); x.fill(); x.fillStyle = '#ffd23f'; x.fillRect(lx - R * .45, ly - R * 1.05, R * .9, R * .18); x.fillRect(lx - R * .45, ly + R * .88, R * .9, R * .18);
      x.strokeStyle = 'rgba(255,190,90,.6)'; x.beginPath(); x.moveTo(lx, ly - R); x.lineTo(lx, ly + R); x.stroke(); x.beginPath(); x.moveTo(lx, ly + R * 1.1); x.lineTo(lx, ly + R * 1.6); x.stroke(); }
    // mountains: two layers with neon snow rims
    const ridge = (base, amp, seed, col, rim) => { x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 24; i++) { const u = i / 24, v = Math.sin(u * 9.1 + seed) * .5 + Math.sin(u * 23.7 + seed * 2) * .25; x.lineTo(u * W, H * (base - amp * (.5 + v))); } x.lineTo(W, H); x.closePath(); x.fillStyle = col; x.fill();
      x.save(); x.clip(); x.strokeStyle = rim; x.lineWidth = 1.5; x.shadowColor = rim; x.shadowBlur = 8; x.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, v = Math.sin(u * 9.1 + seed) * .5 + Math.sin(u * 23.7 + seed * 2) * .25; const yy = H * (base - amp * (.5 + v)); i ? x.lineTo(u * W, yy) : x.moveTo(u * W, yy); } x.stroke(); x.restore(); };
    ridge(.74, .16, 1.3, '#2a0b2c', 'rgba(255,160,200,.55)');
    ridge(.86, .1, 4.1, '#16061a', 'rgba(255,120,80,.5)');
    // year glyphs on the left
    x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${H * .42}px "Noto Serif SC", "SimSun", serif`; x.fillStyle = 'rgba(255,210,63,.13)'; x.shadowColor = '#ffd23f'; x.shadowBlur = 30; x.fillText('未', W * .17, H * .4);
    x.font = `700 ${H * .07}px "Noto Serif SC", "SimSun", serif`; x.fillStyle = 'rgba(255,210,63,.78)'; x.shadowBlur = 12; x.fillText('丁 未', W * .17, H * .72); x.restore();
    // the rock the goat stands on
    const S = Math.min(W * .48, H * .9), gx = W * .62, gy = H * .74, k = S / 400;
    x.save(); x.translate(gx, gy); x.scale(k, k); x.translate(-200, -230);
    const rock = new Path2D('M78 236 C96 220 122 210 148 212 C176 214 196 222 226 220 C256 218 292 208 322 216 C340 222 352 232 358 246 L372 262 L366 286 L390 320 L402 360 L30 360 L48 318 L40 292 L62 268 Z');
    const rg = x.createLinearGradient(0, 205, 0, 360); rg.addColorStop(0, '#3a1430'); rg.addColorStop(1, '#0c0310'); x.fillStyle = rg; x.fill(rock);
    x.strokeStyle = '#ff7a3d'; x.lineWidth = 3; x.shadowColor = '#ff7a3d'; x.shadowBlur = 14; x.stroke(rock); x.shadowBlur = 0;
    x.strokeStyle = 'rgba(255,122,61,.35)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(120, 240); x.lineTo(132, 270); x.lineTo(124, 300); x.moveTo(262, 236); x.lineTo(250, 266); x.lineTo(268, 296); x.lineTo(258, 330); x.moveTo(330, 250); x.lineTo(338, 280); x.stroke();
    // legs (behind) — slight weight shift
    const shift = Math.sin(t * 1.4) * 1.5;
    const leg = (lx, top, near) => { x.save(); x.lineCap = 'round'; x.strokeStyle = near ? '#3a0c18' : '#24060e'; x.lineWidth = 13; x.beginPath(); x.moveTo(lx, top); x.lineTo(lx + shift * .3, 214); x.stroke();
      x.strokeStyle = near ? '#ffb347' : 'rgba(255,179,71,.5)'; x.lineWidth = 2.5; x.shadowColor = '#ffb347'; x.shadowBlur = near ? 10 : 4; x.beginPath(); x.moveTo(lx - 5, top); x.lineTo(lx - 4 + shift * .3, 212); x.moveTo(lx + 5, top); x.lineTo(lx + 4 + shift * .3, 212); x.stroke();
      x.fillStyle = near ? '#ffd23f' : 'rgba(255,210,63,.5)'; x.shadowColor = '#ffd23f'; x.beginPath(); x.ellipse(lx + shift * .3, 216, 7, 4, 0, 0, 6.3); x.fill(); x.restore(); };
    leg(140, 158, false); leg(238, 160, false);
    // body with a soft breath
    const br = 1 + Math.sin(t * 1.8) * .012;
    x.save(); x.translate(190, 150); x.scale(1, br); x.translate(-190, -150);
    const bg = x.createLinearGradient(110, 90, 290, 170); bg.addColorStop(0, '#4a0c1c'); bg.addColorStop(.6, '#250610'); bg.addColorStop(1, '#3a0a18');
    x.fillStyle = bg; x.fill(BODY);
    x.save(); x.clip(BODY); const ig = x.createRadialGradient(210, 120, 10, 210, 120, 140); ig.addColorStop(0, 'rgba(255,120,50,.3)'); ig.addColorStop(1, 'rgba(255,120,50,0)'); x.fillStyle = ig; x.fillRect(100, 80, 200, 100); x.restore();
    // woolly curls on the body
    x.strokeStyle = 'rgba(255,170,130,.35)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { const cx = 135 + i * 16, cy = 118 + (i % 2) * 14; x.beginPath(); x.arc(cx, cy, 6, Math.PI * .2, Math.PI * 1.6); x.stroke(); }
    x.strokeStyle = '#ff8a3d'; x.lineWidth = 4.5; x.lineJoin = 'round'; x.shadowColor = '#ff6a2a'; x.shadowBlur = 20; x.stroke(BODY); x.strokeStyle = '#ffe2c8'; x.lineWidth = 1.5; x.shadowBlur = 5; x.stroke(BODY); x.shadowBlur = 0;
    x.restore();
    // tail: a small flame that flicks
    x.save(); x.globalCompositeOperation = 'lighter'; const fl = Math.sin(t * 7) * 6;
    const tg = x.createLinearGradient(118, 120, 92, 100); tg.addColorStop(0, 'rgba(255,230,120,.95)'); tg.addColorStop(1, 'rgba(255,60,40,0)');
    x.fillStyle = tg; for (let j = 0; j < 3; j++) { const f2 = Math.sin(t * 8 + j * 2) * 5; x.beginPath(); x.moveTo(124, 124 + j * 3); x.quadraticCurveTo(100 - j * 4, 110 + fl + f2, 86 - j * 6, 92 + fl + j * 6); x.quadraticCurveTo(106, 108 + j * 2, 120, 118 + j * 3); x.fill(); } x.restore();
    leg(170, 162, true); leg(268, 156, true);
    // head: grazes calmly — every 7 s it lowers and lifts again
    const cyc = (t % 7) / 7, nod = cyc < .55 ? 0 : Math.sin((cyc - .55) / .45 * Math.PI) * .32, ear = Math.sin(t * 3.1) > .96 ? .3 : 0;
    x.save(); x.translate(270, 100); x.rotate(nod); x.translate(-270, -100);
    const hg = x.createLinearGradient(266, 56, 322, 108); hg.addColorStop(0, '#4a0c1c'); hg.addColorStop(1, '#250610'); x.fillStyle = hg; x.fill(HEAD);
    x.strokeStyle = '#ff8a3d'; x.lineWidth = 4; x.shadowColor = '#ff6a2a'; x.shadowBlur = 18; x.stroke(HEAD); x.shadowBlur = 0;
    x.fillStyle = 'rgba(255,200,170,.25)'; x.fill(BEARD); x.strokeStyle = '#ffd6a8'; x.lineWidth = 2; x.stroke(BEARD);
    // ear
    x.save(); x.translate(282, 66); x.rotate(-.5 - ear); x.fillStyle = '#3a0a18'; x.strokeStyle = '#ff8a3d'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(-10, 0, 13, 5, 0, 0, 6.3); x.fill(); x.stroke(); x.restore();
    // golden horns, glowing
    x.lineCap = 'round'; x.strokeStyle = '#7a4a12'; x.lineWidth = 10; x.stroke(HORN);
    x.strokeStyle = '#ffd23f'; x.lineWidth = 4; x.shadowColor = '#ffd23f'; x.shadowBlur = 16; x.stroke(HORN); x.shadowBlur = 0;
    x.strokeStyle = 'rgba(255,246,200,.8)'; x.lineWidth = 1.2; x.setLineDash([3, 5]); x.stroke(HORN); x.setLineDash([]);
    // eye and nostril
    x.fillStyle = '#ffd23f'; x.shadowColor = '#ffd23f'; x.shadowBlur = 10; x.beginPath(); x.ellipse(300, 72, 4.5, 3, .3, 0, 6.3); x.fill();
    x.fillStyle = '#ff4f6a'; x.shadowBlur = 5; x.beginPath(); x.ellipse(318, 86, 2.4, 1.6, .5, 0, 6.3); x.fill(); x.shadowBlur = 0;
    x.restore();
    x.restore();
    // plum blossom petals drifting down
    for (const p of PETALS) { const per = 7 + p.s * 6, ph = ((t + p.p * 2) % per) / per, px = (p.x * 1.2 - .1) * W + Math.sin(t * 1.1 + p.p) * 16 + ph * 50, py = ph * (H + 20) - 10, rot = t * (1 + p.q) + p.p;
      x.save(); x.translate(px, py); x.rotate(rot); x.globalAlpha = .55 + p.q * .4; x.fillStyle = p.q > .5 ? '#ffb3cf' : '#ff7aa8'; x.beginPath(); x.ellipse(0, 0, 3.5, 2, 0, 0, 6.3); x.fill(); x.restore(); }
    x.globalAlpha = 1;
    // embers rising from the ground
    for (const e of EMB) { const yy = H - ((t * (20 + e.s * 30) + e.p * 60) % (H * .7)), xx = e.x * W + Math.sin(t + e.p) * 6; glowDot(x, xx, yy, 2.5 + e.q * 2, 'rgba(255,140,50,.9)', .6); }
  };
})();
  function pbgDraw(x, w, h, id, t) {
    let f = 1; { const m = /_f([123])$/.exec(id || ''); if (m) { f = +m[1]; id = id.slice(0, -3); } }
    const lin = (stops, x0 = 0, y0 = 0, x1 = 0, y1 = h) => { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
    const glow = (cx, cy, r, col, a = 1) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.globalAlpha = 1; };
    const stars = (n, seed, tw = 1, col = '#ffffff') => { for (const p of pbgPts('st' + seed, n, seed)) { x.globalAlpha = .25 + .75 * Math.abs(Math.sin(t * tw * (.5 + p.q) + p.p)); x.fillStyle = col; const r = p.s < .9 ? .8 : 1.7; x.fillRect(p.x * w, p.y * h, r, r); } x.globalAlpha = 1; };
    const U = Math.min(w, h);
    x.save(); x.globalCompositeOperation = 'source-over';
    switch (id) {
      case 'pr_bg_sakura': {   // premium (2.8): a night shrine — moon, a neon-lit torii over still water, swaying lanterns, falling blossom
        x.fillStyle = lin([[0, '#070218'], [.5, '#2a0838'], [.66, '#5a1050'], [.67, '#12041c'], [1, '#05010c']]); x.fillRect(0, 0, w, h); stars(36, 41, .8);
        const hz = h * .66, mx = w * .28, my = h * .26, mr = U * .17;
        glow(mx, my, mr * 3.2, 'rgba(255,150,200,.25)'); x.fillStyle = '#ffe6f0'; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill(); x.fillStyle = 'rgba(255,180,210,.35)'; x.beginPath(); x.arc(mx + mr * .25, my - mr * .1, mr * .28, 0, 7); x.arc(mx - mr * .35, my + mr * .3, mr * .18, 0, 7); x.fill();
        x.fillStyle = '#1a0628'; x.beginPath(); x.moveTo(0, hz); for (let i = 0; i <= 12; i++) { const px = i / 12 * w; x.lineTo(px, hz - (Math.sin(i * 1.7) * .5 + .7) * U * .12 * (i % 2 ? 1 : .6)); } x.lineTo(w, hz); x.fill();
        const tx = w * .64, tw = U * .62, th = U * .5, tb = hz;   // the torii: two posts, two beams, neon edges
        const torii = (sgn, a) => { const y0 = tb, yT = tb - sgn * th; x.globalAlpha = a;
          x.fillStyle = '#0d0310'; x.fillRect(tx - tw * .36, Math.min(y0, yT), tw * .07, th); x.fillRect(tx + tw * .29, Math.min(y0, yT), tw * .07, th);
          const bY = tb - sgn * th * .98, b2 = tb - sgn * th * .78; x.beginPath(); x.moveTo(tx - tw * .55, bY - sgn * U * .03); x.quadraticCurveTo(tx, bY + sgn * U * .03, tx + tw * .55, bY - sgn * U * .03); x.lineTo(tx + tw * .5, bY + sgn * U * .03); x.quadraticCurveTo(tx, bY + sgn * U * .07, tx - tw * .5, bY + sgn * U * .03); x.fill();
          x.fillRect(tx - tw * .45, b2 - U * .015, tw * .9, U * .035);
          x.shadowColor = '#ff2d75'; x.shadowBlur = 12; x.strokeStyle = '#ff4f9a'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(tx - tw * .55, bY - sgn * U * .03); x.quadraticCurveTo(tx, bY + sgn * U * .03, tx + tw * .55, bY - sgn * U * .03); x.stroke();
          x.beginPath(); x.moveTo(tx - tw * .36, tb); x.lineTo(tx - tw * .36, bY); x.moveTo(tx + tw * .36, tb); x.lineTo(tx + tw * .36, bY); x.moveTo(tx - tw * .45, b2 - U * .015); x.lineTo(tx + tw * .45, b2 - U * .015); x.stroke(); x.shadowBlur = 0; x.globalAlpha = 1; };
        torii(1, 1);
        x.save(); x.beginPath(); x.rect(0, hz, w, h - hz); x.clip(); torii(-1, .35);   // its reflection, broken by ripples
        x.strokeStyle = 'rgba(255,120,190,.25)'; x.lineWidth = 1; for (let i = 0; i < 10; i++) { const yy = hz + (i + .5) / 10 * (h - hz), ph = t * .8 + i; x.beginPath(); x.moveTo(w * (.1 + .3 * ((Math.sin(ph) + 1) / 2)), yy); x.lineTo(w * (.5 + .4 * ((Math.cos(ph * .7) + 1) / 2)), yy); x.stroke(); } x.restore();
        glow(mx, hz + (hz - my) * .3, mr * 1.4, 'rgba(255,200,230,.18)');
        x.strokeStyle = '#140410'; x.lineWidth = U * .025; x.lineCap = 'round';   // a blossoming branch from the top-left corner
        const br = [[0, h * .05, w * .2, h * .1, w * .42, h * .04], [w * .14, h * .085, w * .2, h * .2, w * .3, h * .24], [w * .3, h * .07, w * .38, h * .14, w * .5, h * .13]];
        br.forEach(([a, b, c, d, e, f2], i) => { x.lineWidth = U * (.028 - i * .006); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, d, e, f2); x.stroke(); });
        for (const p of pbgPts('sk_bl', 46, 47)) { const k = p.q, bi = Math.floor(p.p) % 3, [a, b, c, d, e, f2] = br[bi], u = 1 - k; const px = u * u * a + 2 * u * k * c + k * k * e, py = u * u * b + 2 * u * k * d + k * k * f2;
          x.fillStyle = p.s < .5 ? '#ff9ccc' : '#ffd0e6'; x.globalAlpha = .9; x.beginPath(); x.arc(px + (p.x - .5) * U * .06, py + (p.y - .5) * U * .05, U * (.012 + p.s * .012), 0, 7); x.fill(); }
        x.globalAlpha = 1; glow(w * .22, h * .1, U * .3, 'rgba(255,120,190,.18)');
        for (let i = 0; i < 3; i++) { const lx = w * (.5 + i * .19), ly = h * (.13 + (i % 2) * .05), sw = Math.sin(t * 1.4 + i * 2) * .12;   // paper lanterns on cords
          x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx + Math.sin(sw) * U * .12, ly); x.stroke();
          const cx = lx + Math.sin(sw) * U * .12, cy = ly + U * .045; glow(cx, cy, U * .16, i === 1 ? 'rgba(61,220,255,.45)' : 'rgba(255,79,150,.5)');
          x.fillStyle = i === 1 ? '#7feaff' : '#ff6aa8'; x.beginPath(); x.ellipse(cx, cy, U * .03, U * .045, sw, 0, 7); x.fill(); x.fillStyle = '#2a0618'; x.fillRect(cx - U * .018, cy - U * .05, U * .036, U * .012); x.fillRect(cx - U * .018, cy + U * .04, U * .036, U * .012); }
        for (const p of pbgPts('sk_pt', 26, 53)) { const k = (p.p / 7 + t * (.05 + p.q * .05)) % 1, px = (p.x * w + k * w * .35 + Math.sin(t + p.p) * U * .05) % w, py = k * h, r = U * (.008 + p.s * .008);   // falling petals
          x.save(); x.translate(px, py); x.rotate(t * (1 + p.q) + p.p); x.scale(1, Math.abs(Math.sin(t * 2 + p.p)) * .7 + .3); x.fillStyle = '#ffb3d6'; x.globalAlpha = .85; x.beginPath(); x.ellipse(0, 0, r * 1.6, r, 0, 0, 7); x.fill(); x.restore(); }
        x.globalAlpha = 1; break; }
      case 'pr_bg_citadel': {   // premium (2.8): an aurora over ice peaks, a crystal citadel with lit windows, an ice dragon flying past, snow
        x.fillStyle = lin([[0, '#010614'], [.6, '#062038'], [1, '#0a3050']]); x.fillRect(0, 0, w, h); stars(50, 61, .7);
        x.globalCompositeOperation = 'lighter';   // aurora curtains: soft vertical rays along drifting bands
        [['80,255,170', .0, .32], ['60,200,255', 1.9, .22], ['190,110,255', 3.7, .17]].forEach(([c, ph, yb]) => { for (let i = 0; i <= 70; i++) { const u = i / 70, px = u * w, base = h * (yb + .07 * Math.sin(u * 5 + t * .4 + ph) + .03 * Math.sin(u * 13 - t * .7)), ln = h * (.14 + .08 * Math.sin(u * 7 + t * .9 + ph)), a = .16 * (.5 + .5 * Math.sin(u * 9 + t * 1.3 + ph));
          const g = x.createLinearGradient(0, base - ln, 0, base + ln * .2); g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(.8, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px, base - ln, w / 70 + 1, ln * 1.2); } });
        x.globalCompositeOperation = 'source-over';
        const dt2 = (t * .09) % 1.3 - .15, dx = w * dt2, dy = h * (.42 - .1 * Math.sin(dt2 * 3)), ds = U * .1, fl = Math.sin(t * 5);   // the dragon: a dark silhouette with flapping wings, behind the peaks
        if (dt2 > -.1 && dt2 < 1.1) { x.save(); x.translate(dx, dy); x.fillStyle = 'rgba(2,10,24,.92)'; x.strokeStyle = 'rgba(127,232,255,.5)'; x.lineWidth = 1;
          x.beginPath(); x.moveTo(ds * 1.1, -ds * .05); x.quadraticCurveTo(ds * .4, -ds * .15, 0, 0); x.quadraticCurveTo(-ds * .8, ds * .12, -ds * 1.6, -ds * .1 + Math.sin(t * 3) * ds * .1); x.quadraticCurveTo(-ds * .8, ds * .22, 0, ds * .1); x.quadraticCurveTo(ds * .5, ds * .05, ds * 1.1, -ds * .05); x.fill(); x.stroke();
          [[1, -1], [.7, 1]].forEach(([sc, sg]) => { x.beginPath(); x.moveTo(ds * .3, 0); x.lineTo(-ds * .1 * sc, -ds * fl * .9 * sc * sg); x.lineTo(-ds * .45 * sc, -ds * fl * .7 * sc * sg); x.lineTo(-ds * .35, -ds * fl * .2 * sg); x.lineTo(-ds * .2, 0); x.fill(); x.stroke(); });
          x.fillStyle = '#9fe8ff'; x.beginPath(); x.arc(ds * .95, -ds * .07, ds * .03, 0, 7); x.fill(); x.restore(); }
        const peaks = (seed, yb, hh, cBack, cLit, n) => { const P = pbgPts('ci' + seed, n, seed).map((p, i) => [(i + .5) / n * w + (p.x - .5) * w / n * .6, yb - hh * (.4 + p.y * .6)]);
          x.fillStyle = cBack; x.beginPath(); x.moveTo(0, h); x.lineTo(0, yb); P.forEach(([px, py], i) => { x.lineTo(px - w / n * .45, yb - (i ? hh * .15 : 0)); x.lineTo(px, py); }); x.lineTo(w, yb); x.lineTo(w, h); x.fill();
          x.fillStyle = cLit; P.forEach(([px, py]) => { x.beginPath(); x.moveTo(px, py); x.lineTo(px + w / n * .4, yb - hh * .12); x.lineTo(px + w / n * .12, yb - hh * .1); x.fill(); x.fillStyle = cLit; }); };
        peaks(71, h * .68, h * .3, '#0b2a48', 'rgba(150,220,255,.28)', 7);
        const cx = w * .55, cb = h * .66;   // the citadel: crystal spires on the middle ridge, glowing windows
        glow(cx, cb - U * .25, U * .5, 'rgba(127,232,255,.22)');
        [[-.18, .22, .045], [-.09, .36, .055], [0, .5, .07], [.1, .4, .055], [.19, .26, .045]].forEach(([o, hh, ww]) => { const sx = cx + o * U * 1.2, top = cb - hh * U, bw = ww * U;
          x.fillStyle = lin([[0, '#dff8ff'], [1, '#3a7cb0']], 0, top, 0, cb); x.beginPath(); x.moveTo(sx - bw, cb); x.lineTo(sx - bw, top + bw * 1.6); x.lineTo(sx, top); x.lineTo(sx + bw, top + bw * 1.6); x.lineTo(sx + bw, cb); x.fill();
          x.fillStyle = 'rgba(10,40,70,.45)'; x.beginPath(); x.moveTo(sx, top); x.lineTo(sx + bw, top + bw * 1.6); x.lineTo(sx + bw, cb); x.lineTo(sx, cb); x.fill();
          for (let k = 0; k < 3; k++) { const wy = top + bw * 2.2 + k * (cb - top - bw * 2.2) / 3.2; if (wy > cb - bw * .4) break; const on = .55 + .45 * Math.sin(t * 2 + o * 30 + k * 2); x.fillStyle = `rgba(255,220,140,${on})`; x.fillRect(sx - bw * .3, wy, bw * .3, bw * .5); glow(sx - bw * .15, wy + bw * .25, bw * .9, `rgba(255,210,120,${.25 * on})`); } });
        peaks(83, h * .86, h * .26, '#123a5e', 'rgba(200,240,255,.35)', 5);
        x.fillStyle = lin([[0, 'rgba(200,240,255,.0)'], [1, 'rgba(200,240,255,.18)']], 0, h * .8, 0, h); x.fillRect(0, h * .8, w, h * .2);
        for (const p of pbgPts('ci_sn', 60, 89)) { const k = (p.p / 7 + t * (.04 + p.q * .05)) % 1; x.globalAlpha = .4 + p.s * .5; x.fillStyle = '#ffffff'; x.beginPath(); x.arc((p.x * w + Math.sin(t * .8 + p.p) * U * .04 - k * w * .1 + w) % w, k * h, .6 + p.s * 1.4, 0, 7); x.fill(); }
        x.globalAlpha = 1; break; }
      case 'bg_synth': {
        x.fillStyle = lin([[0, '#0b0224'], [.55, '#3a0a5e'], [.56, '#12001f'], [1, '#07000f']]); x.fillRect(0, 0, w, h);
        stars(40, 12); const hz = h * .56, sr = U * .42, sx = w * .62;
        const sg = x.createLinearGradient(0, hz - sr, 0, hz); sg.addColorStop(0, '#ffd23f'); sg.addColorStop(.6, '#ff6a3d'); sg.addColorStop(1, '#ff2d95');
        x.save(); x.beginPath(); x.arc(sx, hz, sr, Math.PI, 0); x.clip(); x.fillStyle = sg; x.fillRect(sx - sr, hz - sr, sr * 2, sr);
        x.fillStyle = '#3a0a5e'; for (let i = 0; i < 6; i++) { const yy = hz - sr * .45 + i * sr * .09 + ((t * 6) % (sr * .09)); x.fillRect(sx - sr, yy, sr * 2, 1.5 + i * .9); } x.restore();
        glow(sx, hz, sr * 1.8, 'rgba(255,79,216,.35)');
        x.strokeStyle = 'rgba(255,79,216,.75)'; x.lineWidth = 1.2;
        for (let i = -12; i <= 12; i++) { x.beginPath(); x.moveTo(w / 2 + i * w * .04, hz); x.lineTo(w / 2 + i * w * .3, h); x.stroke(); }
        for (let i = 0; i < 9; i++) { const k = ((i + (t * .6) % 1) / 9) ** 2, yy = hz + k * (h - hz); x.globalAlpha = .3 + k; x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); } x.globalAlpha = 1; break; }
      case 'bg_hunter': {
        x.fillStyle = lin([[0, '#14020c'], [1, '#2a0420']]); x.fillRect(0, 0, w, h);
        const cx = w * .74, cy = h * .5, R = U * .62; x.strokeStyle = 'rgba(255,61,110,.35)'; x.lineWidth = 1;
        for (let i = 1; i <= 4; i++) { x.beginPath(); x.arc(cx, cy, R * i / 4, 0, 6.29); x.stroke(); }
        x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke();
        const a = t * 1.4; x.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 24; k++) { x.globalAlpha = .4 * (1 - k / 24); x.fillStyle = '#ff3d6e'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, a - k * .03 - .03, a - k * .03); x.closePath(); x.fill(); }
        x.globalAlpha = 1;
        for (const p of pbgPts('hb', 4, 19)) { const ang = p.p, dd = (.3 + p.q * .6) * R, bx = cx + Math.cos(ang) * dd, by = cy + Math.sin(ang) * dd, hit = ((a - ang) % 6.283 + 6.283) % 6.283; if (hit < 1.2) glow(bx, by, 10 + (1.2 - hit) * 6, `rgba(255,120,150,${(1.2 - hit) / 1.2})`); }
        for (const p of pbgPts('he', 40, 21)) { const yy = h - ((t * (14 + p.s * 20) + p.y * h) % (h + 20)); glow(p.x * w * .7, yy, 3 + p.s * 3, 'rgba(255,106,0,.9)', .7); } break; }
      case 'bg_storm': {
        x.fillStyle = lin([[0, '#020818'], [1, '#081a3a']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter';
        for (const p of pbgPts('sc', 7, 23)) glow((p.x + Math.sin(t * .1 + p.p) * .05) * w, p.y * h * .5, U * (.35 + p.s * .3), 'rgba(77,124,255,.22)');
        const k = Math.floor(t / 1.7), ph = t / 1.7 - k, a = Math.max(0, 1 - ph * 4);
        if (a > 0) { let s = k * 7919 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
          x.fillStyle = `rgba(160,200,255,${a * .15})`; x.fillRect(0, 0, w, h);
          const bolt = (bx, by, len, ang, width) => { x.beginPath(); x.moveTo(bx, by); let cx = bx, cy = by; for (let i = 0; i < 9; i++) { cx += Math.cos(ang) * len / 9 + (r() - .5) * 18; cy += Math.sin(ang) * len / 9; x.lineTo(cx, cy); if (r() < .25 && width > 1) { x.stroke(); bolt(cx, cy, len * .4, ang + (r() - .5) * 1.2, width * .5); x.beginPath(); x.moveTo(cx, cy); } } x.lineWidth = width; x.stroke(); };
          x.strokeStyle = `rgba(200,230,255,${a})`; x.shadowColor = '#22e6ff'; x.shadowBlur = 14; bolt(w * (.3 + r() * .5), 0, h * 1.05, Math.PI / 2 + (r() - .5) * .4, 2.4); x.shadowBlur = 0; }
        for (const p of pbgPts('sr', 50, 29)) { const yy = (p.y * h + t * 220 * (.7 + p.s * .5)) % h; x.strokeStyle = 'rgba(140,180,255,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x * w, yy); x.lineTo(p.x * w - 4, yy + 12); x.stroke(); } break; }
      case 'bg_abyss': {
        x.fillStyle = lin([[0, '#021a33'], [1, '#00050f']]); x.fillRect(0, 0, w, h);
        const cx = w * .78, cy = h * .9, R = U * .95; x.fillStyle = lin([[0, '#0a3a6e'], [1, '#010812']], 0, cy - R, 0, cy + R); x.beginPath(); x.arc(cx, cy, R, 0, 6.29); x.fill();
        x.strokeStyle = 'rgba(34,230,255,.6)'; x.lineWidth = 2; x.shadowColor = '#22e6ff'; x.shadowBlur = 16; x.beginPath(); x.arc(cx, cy, R, Math.PI * 1.05, Math.PI * 1.7); x.stroke(); x.shadowBlur = 0;
        x.globalCompositeOperation = 'lighter'; x.lineWidth = 1.2;
        for (let i = 0; i < 7; i++) { x.strokeStyle = `rgba(120,230,255,${.12 + .05 * (i % 3)})`; x.beginPath(); for (let xx = 0; xx <= w; xx += 8) x.lineTo(xx, h * (.1 + i * .12) + Math.sin(xx / 40 + t * (.8 + i * .1) + i) * 6); x.stroke(); }
        for (const p of pbgPts('ab', 26, 31)) { const yy = h - ((t * (10 + p.s * 18) + p.y * h) % (h + 10)); x.strokeStyle = 'rgba(160,240,255,.6)'; x.beginPath(); x.arc(p.x * w + Math.sin(t + p.p) * 4, yy, 1.5 + p.s * 2.5, 0, 6.29); x.stroke(); } break; }
      case 'bg_starfall': {
        x.fillStyle = lin([[0, '#04011a'], [1, '#160636']]); x.fillRect(0, 0, w, h); stars(90, 37, 1.5);
        x.globalCompositeOperation = 'lighter';
        for (const p of pbgPts('mf', 9, 41)) { const per = 2.2 + p.s * 2, ph = ((t + p.p) % per) / per, sx = (p.x * 1.4 - .2) * w + ph * w * .6, sy = (p.y * .4 - .2) * h + ph * h * .9, L = 70 + p.q * 60;
          const g = x.createLinearGradient(sx, sy, sx - L, sy - L * .8); g.addColorStop(0, `rgba(255,246,200,${1 - ph})`); g.addColorStop(1, 'rgba(255,79,216,0)'); x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - L, sy - L * .8); x.stroke(); glow(sx, sy, 6, `rgba(255,255,255,${1 - ph})`); }
        glow(w * .15, h * .2, U * .7, 'rgba(178,107,255,.25)'); break; }
      case 'bg_sakura': {
        x.fillStyle = lin([[0, '#1f0a17'], [1, '#0d0310']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter'; glow(w * .8, h * .3, U * .9, 'rgba(255,158,196,.25)'); x.globalCompositeOperation = 'source-over';
        x.strokeStyle = '#2a0f1e'; x.lineCap = 'round'; const br = (bx, by, len, ang, wd, d) => { if (d > 5) return; const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len; x.lineWidth = wd; x.beginPath(); x.moveTo(bx, by); x.lineTo(ex, ey); x.stroke();
          if (d >= 3) { x.globalCompositeOperation = 'lighter'; glow(ex, ey, 9 + d * 2, 'rgba(255,140,190,.55)'); x.globalCompositeOperation = 'source-over'; }
          br(ex, ey, len * .72, ang - .45, wd * .7, d + 1); br(ex, ey, len * .65, ang + .4, wd * .65, d + 1); };
        br(-10, -10, U * .35, .55, 7, 0);
        for (const p of pbgPts('sk', 34, 43)) { const per = 6 + p.s * 5, ph = ((t + p.p * 2) % per) / per, px = (p.x * 1.2 - .1) * w + Math.sin(t * 1.3 + p.p) * 14 + ph * 40, py = ph * (h + 20) - 10;
          x.save(); x.translate(px, py); x.rotate(t * (1 + p.q) + p.p); x.fillStyle = p.q > .5 ? 'rgba(255,170,210,.9)' : 'rgba(255,209,232,.8)'; x.beginPath(); x.ellipse(0, 0, 4.5, 2.4, 0, 0, 6.29); x.fill(); x.restore(); } break; }
      case 'bg_city': {
        x.fillStyle = lin([[0, '#0a0018'], [.7, '#2a0a4e'], [1, '#12001f']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter'; glow(w * .5, h, U, 'rgba(255,79,216,.3)'); x.globalCompositeOperation = 'source-over';
        for (const [layer, col, hk] of [[0, '#140630', .65], [1, '#08001a', .45]]) for (const p of pbgPts('cb' + layer, 18, 47 + layer)) {
          const bw = w * (.05 + p.s * .06), bh = h * (.2 + p.q * hk), bx = p.x * w, by = h - bh; x.fillStyle = col; x.fillRect(bx, by, bw, bh);
          if (layer) { for (let yy = by + 6; yy < h - 4; yy += 7) for (let xx = bx + 3; xx < bx + bw - 3; xx += 6) { const on = Math.sin(xx * 13.1 + yy * 7.7 + Math.floor(t * .5 + p.p) * 3.3) > .35; if (on) { x.fillStyle = (xx + yy) % 3 < 1.5 ? 'rgba(34,230,255,.8)' : 'rgba(255,79,216,.75)'; x.fillRect(xx, yy, 2.5, 3); } } } }
        for (const p of pbgPts('cr', 60, 53)) { const yy = (p.y * h + t * 180 * (.7 + p.s * .6)) % h; x.strokeStyle = 'rgba(160,140,255,.25)'; x.beginPath(); x.moveTo(p.x * w, yy); x.lineTo(p.x * w - 2, yy + 9); x.stroke(); } break; }
      case 'bg_blueprint': {
        x.fillStyle = '#04163a'; x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(120,180,255,.12)'; x.lineWidth = 1; for (let xx = 0; xx < w; xx += 12) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.stroke(); } for (let yy = 0; yy < h; yy += 12) { x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); }
        x.strokeStyle = 'rgba(120,180,255,.25)'; for (let xx = 0; xx < w; xx += 60) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.stroke(); }
        const cx = w * .75, cy = h * .5, R = U * .4; x.strokeStyle = 'rgba(180,220,255,.8)'; x.lineWidth = 1.2;
        [[1, 1, 0], [.78, -1.5, 1], [.55, 2, 0], [.32, -3, 1]].forEach(([k, sp, dash]) => { x.setLineDash(dash ? [6, 6] : []); x.save(); x.translate(cx, cy); x.rotate(t * sp * .15); x.beginPath(); x.arc(0, 0, R * k, 0, 6.29); x.stroke();
          for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; x.beginPath(); x.moveTo(Math.cos(a) * R * k, Math.sin(a) * R * k); x.lineTo(Math.cos(a) * R * k * (i % 6 ? .96 : .9), Math.sin(a) * R * k * (i % 6 ? .96 : .9)); x.stroke(); } x.restore(); });
        x.setLineDash([]); x.strokeStyle = 'rgba(34,230,255,.9)'; x.shadowColor = '#22e6ff'; x.shadowBlur = 8; x.beginPath(); x.moveTo(cx, cy - R * .26); x.bezierCurveTo(cx + R * .22, cy, cx + R * .2, cy + R * .22, cx, cy + R * .22); x.bezierCurveTo(cx - R * .2, cy + R * .22, cx - R * .22, cy, cx, cy - R * .26); x.stroke(); x.shadowBlur = 0;
        const sy = (t * 40) % h; x.fillStyle = lin([[0, 'rgba(34,230,255,0)'], [1, 'rgba(34,230,255,.18)']], 0, sy - 30, 0, sy); x.fillRect(0, sy - 30, w, 30); break; }
      case 'bg_aurora': {
        x.fillStyle = lin([[0, '#010812'], [1, '#04121c']]); x.fillRect(0, 0, w, h); stars(70, 59, .8);
        x.globalCompositeOperation = 'lighter';
        for (let b = 0; b < 4; b++) { for (let xx = 0; xx <= w; xx += 3) { const yy = h * (.25 + b * .08) + Math.sin(xx / (60 + b * 20) + t * (.4 + b * .1) + b) * h * .08 + Math.sin(xx / 23 + t * .9) * 4, len = h * (.25 + .1 * Math.sin(xx / 50 + t + b));
          const g = x.createLinearGradient(0, yy, 0, yy + len); g.addColorStop(0, b % 2 ? 'rgba(178,107,255,.0)' : 'rgba(61,255,162,0)'); g.addColorStop(.2, b % 2 ? 'rgba(178,107,255,.13)' : 'rgba(61,255,162,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(xx, yy, 3, len); } }
        x.globalCompositeOperation = 'source-over'; x.fillStyle = '#020a10'; x.beginPath(); x.moveTo(0, h); for (let xx = 0; xx <= w; xx += 20) x.lineTo(xx, h - 12 - Math.abs(Math.sin(xx * .05)) * 22); x.lineTo(w, h); x.fill(); break; }
      case 'bg_rb_levi': {   // 2.8: «Призрачный левиафан» redrawn — a long spectral leviathan with glowing ribs swims through the deep, souls rise around it
        x.fillStyle = lin([[0, '#0b2e40'], [.5, '#061722'], [1, '#02060a']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 5; i++) { const bx = w * (.08 + i * .22) + Math.sin(t * .3 + i) * w * .03, g = x.createLinearGradient(bx, 0, bx + w * .1, h); g.addColorStop(0, 'rgba(160,230,255,.16)'); g.addColorStop(1, 'rgba(160,230,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(bx - w * .02, 0); x.lineTo(bx + w * .04, 0); x.lineTo(bx + w * .16, h); x.lineTo(bx + w * .02, h); x.closePath(); x.fill(); }
        const L = Math.min(w * .78, U * 1.75), hx = w * .5 + L * .36 + Math.sin(t * .15) * w * .06, hy = h * .46 + Math.sin(t * .5) * h * .05, NS = 34, S = [];
        for (let i = 0; i < NS; i++) { const u = i / (NS - 1); S.push([hx - u * L, hy + Math.sin(u * 4.2 - t * 1.4) * U * .09 * u, u]); }
        const rad = u => U * .21 * (u < .2 ? .72 + u / .2 * .28 : Math.max(.06, 1 - (u - .2) / .8) ** 1.25);
        for (let i = NS - 1; i >= 0; i--) { const [sx, sy, u] = S[i], r = rad(u), g = x.createRadialGradient(sx, sy - r * .3, 0, sx, sy, r); g.addColorStop(0, `rgba(190,215,255,${.11 + .07 * (1 - u)})`); g.addColorStop(.75, 'rgba(122,255,208,.09)'); g.addColorStop(1, 'rgba(122,255,208,0)'); x.fillStyle = g; x.beginPath(); x.arc(sx, sy, r, 0, 6.29); x.fill(); }
        { const [tx, ty] = S[NS - 1], [ux, uy] = S[NS - 3], a = Math.atan2(ty - uy, tx - ux), fl = Math.sin(t * 1.4) * .4; x.save(); x.translate(tx, ty); x.rotate(a + fl); x.fillStyle = 'rgba(184,210,255,.35)';
          [-1, 1].forEach(sd => { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(U * .1, sd * U * .05, U * .2, sd * U * .2); x.quadraticCurveTo(U * .12, sd * U * .04, 0, 0); x.fill(); }); x.restore(); }
        x.strokeStyle = 'rgba(200,240,255,.55)'; x.lineWidth = 1.4; x.beginPath(); S.forEach(([sx, sy], i) => i ? x.lineTo(sx, sy) : x.moveTo(sx, sy)); x.stroke();
        for (let i = 5; i < 24; i += 2) { const [sx, sy, u] = S[i], [px, py] = S[i - 1], a = Math.atan2(sy - py, sx - px) + Math.PI / 2, r = rad(u) * .78, q = .45 + .3 * Math.sin(t * 3 - i * .4);
          x.strokeStyle = `rgba(122,255,208,${q})`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); x.quadraticCurveTo(sx + U * .02, sy, sx - Math.cos(a) * r, sy - Math.sin(a) * r); x.stroke(); }
        { const [fx, fy] = S[8], fa = .6 + Math.sin(t * 1.5) * .3; x.save(); x.translate(fx, fy + rad(.25) * .5); x.rotate(fa); x.fillStyle = 'rgba(184,210,255,.3)'; x.beginPath(); x.ellipse(-U * .07, U * .06, U * .04, U * .15, .5, 0, 6.29); x.fill(); x.restore(); }
        { const [h0x, h0y] = S[0], jr = rad(0); x.strokeStyle = 'rgba(230,245,255,.6)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(h0x + jr * .9, h0y + jr * .15); x.quadraticCurveTo(h0x - jr * .4, h0y + jr * .55, h0x - jr * 1.3, h0y + jr * .2); x.stroke();
          for (let k = 0; k < 6; k++) { const tx = h0x + jr * (.7 - k * .3), ty = h0y + jr * (.22 + Math.sin(k) * .04); x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx - 2, ty + 4); x.stroke(); }
          const ex = h0x - jr * .1, ey = h0y - jr * .3, bl = (t % 5) < .15 ? .2 : 1; glow(ex, ey, U * .07, 'rgba(122,255,208,.9)'); x.fillStyle = '#e8fff8'; x.beginPath(); x.ellipse(ex, ey, U * .012, U * .012 * bl, 0, 0, 6.29); x.fill(); }
        x.fillStyle = '#7affd0'; for (const p of pbgPts('lv', 40, 91)) { const yy = h - ((t * (10 + p.q * 18) + p.p * h) % h), xx = p.x * w + Math.sin(t + p.p * 6) * 10; x.globalAlpha = .6 * (yy / h) * (.5 + .5 * Math.sin(t * 3 + p.p)); x.beginPath(); x.arc(xx, yy, 1 + p.s * 2.4, 0, 6.29); x.fill(); }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#01060a'; x.beginPath(); x.moveTo(0, h); for (let xx = 0; xx <= w; xx += 16) x.lineTo(xx, h - 8 - Math.abs(Math.sin(xx * .04 + 1)) * 16); x.lineTo(w, h); x.fill(); break; }
      case 'bg_raid_throne': {   // 2.7.12 «Трон колоссов»: a ladder of 5 steps up to an empty throne between the twin colossi; forms I–III: 1 / 3 / 6 weeks with all five steps
        const gold = f >= 3, cx = w * .5, base = h * .97, pul = .5 + .5 * Math.sin(t * 1.8), AC = gold ? '255,210,63' : '255,45,117';
        x.fillStyle = lin(f === 1 ? [[0, '#16000c'], [1, '#040003']] : f === 2 ? [[0, '#3a0016'], [.6, '#12000a'], [1, '#050003']] : [[0, '#2e1400'], [.55, '#1a0010'], [1, '#050003']]); x.fillRect(0, 0, w, h);
        stars(f * 14, 31, .6, gold ? '#ffe6a0' : '#ffb0c8');
        x.globalCompositeOperation = 'lighter';
        if (gold) { x.save(); x.translate(cx, h * .3); x.rotate(t * .12); for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); const g = x.createLinearGradient(0, 0, 0, -U * 1.2); g.addColorStop(0, 'rgba(255,210,63,.3)'); g.addColorStop(1, 'rgba(255,210,63,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(-U * .08, -U * 1.2); x.lineTo(U * .08, -U * 1.2); x.closePath(); x.fill(); } x.restore(); }
        glow(cx, h * .32, U * (.5 + .06 * pul), `rgba(${AC},.42)`);
        x.globalCompositeOperation = 'source-over';
        for (const s of [-1, 1]) {   // the twins: hulking shadows with glowing eyes (horns from form II)
          const bx = cx + s * w * .36, r = U * .36, by = h * .66 + Math.sin(t * 1.1 + s) * U * .015;
          x.fillStyle = lin([[0, f >= 2 ? '#3a0414' : '#26020d'], [1, '#080002']], 0, by - r, 0, by + r); x.beginPath(); x.ellipse(bx, by, r * .8, r, 0, 0, 6.29); x.fill();
          x.strokeStyle = `rgba(${AC},.45)`; x.lineWidth = 2; x.stroke();
          if (f >= 2) { x.fillStyle = '#14000a'; for (const e of [-1, 1]) { x.beginPath(); x.moveTo(bx + e * r * .3, by - r * .9); x.quadraticCurveTo(bx + e * r * .75, by - r * 1.2, bx + e * r * .62, by - r * 1.42); x.quadraticCurveTo(bx + e * r * .5, by - r * 1.12, bx + e * r * .1, by - r * .97); x.closePath(); x.fill(); } }
          const ey = by - r * .38, bl = (t * .7 + (s > 0 ? 1.7 : 0)) % 4 < .14 ? .15 : 1, ec = s < 0 ? ['255,79,138', '#ff8ab0'] : ['255,210,63', '#ffe9a0'];
          x.globalCompositeOperation = 'lighter'; for (const e of [-1, 1]) glow(bx + e * r * .22, ey, r * .22, `rgba(${ec[0]},.85)`, bl); x.globalCompositeOperation = 'source-over';
          x.fillStyle = ec[1]; for (const e of [-1, 1]) { x.beginPath(); x.ellipse(bx + e * r * .22, ey, r * .075, Math.max(.5, r * .05 * bl), 0, 0, 6.29); x.fill(); }
        }
        const lit = f === 1 ? 3 : f === 2 ? 4 : 5, sw = Math.min(w * .5, U * 1.1), sh = h * .075;   // the ladder: lit steps glow
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.max(8, Math.round(sh * .55))}px system-ui,sans-serif`;
        for (let i = 0; i < 5; i++) { const ww = sw * (1 - i * .15), yy = base - (i + 1) * sh, on = i < lit;
          x.fillStyle = on ? lin([[0, gold ? '#ffd23f' : '#ff2d75'], [1, gold ? '#7a4a00' : '#4a0018']], 0, yy, 0, yy + sh) : '#1c0a12'; x.fillRect(cx - ww / 2, yy, ww, sh * .86);
          if (on) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = .35 + .3 * Math.abs(Math.sin(t * 2 - i * .6)); x.fillStyle = gold ? '#ffe08a' : '#ff8ab0'; x.fillRect(cx - ww / 2, yy, ww, 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
          x.fillStyle = on ? 'rgba(20,0,8,.75)' : 'rgba(255,255,255,.16)'; x.fillText(['I', 'II', 'III', 'IV', 'V'][i], cx, yy + sh * .45); }
        const ty = base - 5 * sh, tw = U * .2;   // the empty throne on top
        x.fillStyle = '#0a0004'; x.beginPath(); x.moveTo(cx - tw * .6, ty); x.lineTo(cx - tw * .6, ty - tw * 1.3); x.quadraticCurveTo(cx, ty - tw * 1.8, cx + tw * .6, ty - tw * 1.3); x.lineTo(cx + tw * .6, ty); x.closePath(); x.fill();
        x.strokeStyle = gold ? '#ffd23f' : '#ff2d75'; x.lineWidth = 2; x.stroke();
        if (f >= 2) { const cy2 = ty - tw * 2 + Math.sin(t * 1.6) * 4, cw = tw * .75; x.fillStyle = gold ? '#ffd23f' : '#ff5a8a'; x.beginPath(); x.moveTo(cx - cw / 2, cy2 + cw * .3); x.lineTo(cx - cw / 2, cy2 - cw * .1); x.lineTo(cx - cw / 4, cy2 + cw * .08); x.lineTo(cx, cy2 - cw * .32); x.lineTo(cx + cw / 4, cy2 + cw * .08); x.lineTo(cx + cw / 2, cy2 - cw * .1); x.lineTo(cx + cw / 2, cy2 + cw * .3); x.closePath(); x.fill(); }
        if (f === 2) { const ph = (t * .5) % 3; if (ph < .12) { x.globalAlpha = .45 * (1 - ph / .12); x.fillStyle = '#ffd0e0'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; } }   // lightning
        if (f >= 2) { x.globalCompositeOperation = 'lighter'; x.fillStyle = gold ? '#ffd23f' : '#ff4f8a'; for (const p of pbgPts('rt' + f, 26, 77)) { const yy = h - ((t * (14 + p.q * 22) + p.p * h) % h); x.globalAlpha = .65 * (yy / h); x.fillRect(p.x * w, yy, 2, 2); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }   // embers
        x.textAlign = 'start'; x.textBaseline = 'alphabetic'; break; }
      case 'bg_colossus': {
        x.fillStyle = lin([[0, '#1a0006'], [1, '#050002']]); x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(255,45,85,.16)'; x.lineWidth = 1; const s = 16; for (let yy = 0, r = 0; yy < h + s; yy += s * .86, r++) for (let xx = (r % 2) * s * .75; xx < w + s; xx += s * 1.5) { x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(xx + Math.cos(k * 1.047) * s * .5, yy + Math.sin(k * 1.047) * s * .5); x.closePath(); x.stroke(); }
        const cx = w * .72, cy = h * .5, pul = .5 + .5 * Math.sin(t * 2.2); x.globalCompositeOperation = 'lighter'; glow(cx, cy, U * (.6 + .1 * pul), 'rgba(255,45,85,.35)');
        x.globalCompositeOperation = 'source-over'; x.fillStyle = '#2a0008'; x.beginPath(); x.ellipse(cx, cy, U * .32, U * .16, 0, 0, 6.29); x.fill();
        const ix = cx + Math.sin(t * .7) * U * .1; x.fillStyle = lin([[0, '#ffd23f'], [1, '#ff2d55']], 0, cy - U * .12, 0, cy + U * .12); x.beginPath(); x.ellipse(ix, cy, U * .1, U * .13, 0, 0, 6.29); x.fill();
        x.fillStyle = '#0a0002'; x.beginPath(); x.ellipse(ix, cy, U * .025 * (1 + pul * .4), U * .11, 0, 0, 6.29); x.fill(); break; }
      case 'bg_neon': {   // league top: spotlights, a crown emblem, hex floor
        x.fillStyle = lin([[0, '#07001a'], [1, '#1a0530']]); x.fillRect(0, 0, w, h);
        x.save(); x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) { const bx = w * (.15 + i * .23), a = -Math.PI / 2 + Math.sin(t * .6 + i * 1.7) * .45, L = h * 1.5, col = i % 2 ? '34,230,255' : '255,79,216';
          const g = x.createLinearGradient(bx, h, bx + Math.cos(a) * L, h + Math.sin(a) * L); g.addColorStop(0, `rgba(${col},.45)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g;
          x.beginPath(); x.moveTo(bx, h); x.lineTo(bx + Math.cos(a - .13) * L, h + Math.sin(a - .13) * L); x.lineTo(bx + Math.cos(a + .13) * L, h + Math.sin(a + .13) * L); x.closePath(); x.fill(); }
        x.restore();
        x.strokeStyle = 'rgba(255,79,216,.25)'; for (let i = 0; i < 6; i++) { const k = ((i + (t * .3) % 1) / 6) ** 1.6, yy = h * .72 + k * h * .3; x.globalAlpha = k; x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); } x.globalAlpha = 1;
        const cx = w * .8, cy = h * .42, cs = U * .26, pul = .6 + .4 * Math.sin(t * 2);
        x.globalCompositeOperation = 'lighter'; glow(cx, cy, cs * 2.4, `rgba(255,79,216,${.35 * pul})`); x.globalCompositeOperation = 'source-over';
        x.save(); x.translate(cx, cy); x.strokeStyle = '#ff9bf0'; x.lineWidth = 2.2; x.shadowColor = '#ff4fd8'; x.shadowBlur = 16 * pul;
        x.beginPath(); x.moveTo(-cs, cs * .45); x.lineTo(-cs, -cs * .35); x.lineTo(-cs * .5, cs * .05); x.lineTo(0, -cs * .6); x.lineTo(cs * .5, cs * .05); x.lineTo(cs, -cs * .35); x.lineTo(cs, cs * .45); x.closePath(); x.stroke();
        x.strokeStyle = '#7cf3ff'; x.beginPath(); x.moveTo(-cs, cs * .62); x.lineTo(cs, cs * .62); x.stroke(); x.restore();
        for (const p of pbgPts('nn', 30, 61)) { const a = Math.max(0, Math.sin(t * 1.6 + p.p * 3)); x.globalAlpha = a; x.fillStyle = p.q > .5 ? '#ff9bf0' : '#9ff4ff'; x.fillRect(p.x * w, p.y * h * .8, 1.6, 1.6); } x.globalAlpha = 1; break; }
      case 'bg_champion': {
        x.fillStyle = lin([[0, '#1a0a00'], [1, '#2a0420']]); x.fillRect(0, 0, w, h);
        const cx = w * .72, cy = h * .45; x.save(); x.translate(cx, cy); x.rotate(t * .08); x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 14; i++) { x.rotate(6.283 / 14); const g = x.createLinearGradient(0, 0, U * 1.2, 0); g.addColorStop(0, 'rgba(255,210,63,.3)'); g.addColorStop(1, 'rgba(255,210,63,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(U * 1.2, -U * .09); x.lineTo(U * 1.2, U * .09); x.closePath(); x.fill(); }
        x.restore(); x.globalCompositeOperation = 'lighter'; glow(cx, cy, U * .45, 'rgba(255,230,140,.5)');
        for (const p of pbgPts('ch', 5, 67)) { const px = p.x * w, a = .25 + .2 * Math.sin(t * 1.5 + p.p); x.fillStyle = lin([[0, `rgba(255,79,216,${a})`], [1, 'rgba(255,79,216,0)']], px - 14, 0, px + 14, 0); x.fillRect(px - 14, 0, 28, h); }
        x.globalCompositeOperation = 'source-over';
        for (const p of pbgPts('cf', 40, 71)) { const yy = (p.y * h + t * (30 + p.s * 40)) % (h + 10) - 5, xx = p.x * w + Math.sin(t * 2 + p.p) * 8; x.save(); x.translate(xx, yy); x.rotate(t * 3 + p.p); x.fillStyle = ['#ffd23f', '#ff4fd8', '#fff6c8', '#22e6ff'][(p.q * 4) | 0]; x.fillRect(-3, -1.5, 6, 3); x.restore(); } break; }
      case 'bg_sing': {   // chaos top: a black hole with a spinning accretion disk
        x.fillStyle = '#020008'; x.fillRect(0, 0, w, h);
        const cx = w * .74, cy = h * .5, R = U * .22;
        x.globalCompositeOperation = 'lighter'; glow(cx, cy, U * .9, 'rgba(178,107,255,.28)'); x.globalCompositeOperation = 'source-over';
        for (const p of pbgPts('ss', 90, 73)) { const dx = p.x * w - cx, dy = p.y * h - cy, d = hyp(dx, dy) || 1, k = 1 + (R * R * 2.2) / (d * d); x.globalAlpha = .3 + .6 * Math.abs(Math.sin(t + p.p)); x.fillStyle = '#d8d0ff'; x.fillRect(cx + dx * k, cy + dy * k, 1.2, 1.2); } x.globalAlpha = 1;
        x.save(); x.translate(cx, cy); x.scale(1, .32); x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 + t * .9, r1 = R * 1.3, r2 = R * 3.1, hue = (290 + 50 * Math.sin(a * 2 + t)) % 360;
          x.strokeStyle = `hsla(${hue},100%,${58 + 15 * Math.sin(a * 3 - t * 2)}%,${.55 + .3 * Math.sin(a + t)})`; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, r1 + (r2 - r1) * ((i * 7) % 13) / 13, a, a + .12); x.stroke(); }
        x.restore(); x.globalCompositeOperation = 'source-over';
        x.fillStyle = '#000'; x.beginPath(); x.arc(cx, cy, R, 0, 6.29); x.fill();
        x.strokeStyle = `rgba(255,190,255,${.7 + .3 * Math.sin(t * 3)})`; x.lineWidth = 2; x.shadowColor = '#ff4fd8'; x.shadowBlur = 18; x.beginPath(); x.arc(cx, cy, R * 1.08, 0, 6.29); x.stroke(); x.shadowBlur = 0;
        x.save(); x.beginPath(); x.rect(0, 0, w, cy); x.clip(); x.translate(cx, cy); x.scale(1, .32); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,170,240,.5)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, R * 1.5, Math.PI, 0); x.stroke(); x.restore();
        for (const p of pbgPts('sp', 24, 79)) { const ph = ((t * (.15 + p.s * .15) + p.q) % 1), a = p.p + ph * 9, d = R * (4 - ph * 2.9); x.globalAlpha = ph; x.fillStyle = '#22e6ff'; x.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .45, 1.8, 1.8); } x.globalAlpha = 1; break; }
      // ---- 2.3 workshop «Хронос» ----
      case 'bg_cr_gears': case 'bg_cr_sand': case 'bg_cr_behind': case 'bg_cr_void': case 'bg_cr_astro': { crBg(x, w, h, id, t, U, lin, glow, stars); break; }
      case 'bg_rift': {   // 2.8: a real tear in space — another era shows through it, mirror shards fall out of it
        x.fillStyle = lin([[0, '#0a0020'], [1, '#14002a']]); x.fillRect(0, 0, w, h); stars(60, 83, .8, '#d8c8ff');
        const N = 14, op = .85 + .12 * Math.sin(t * 1.7), C = [], Lp = [], Rp = [];
        for (let i = 0; i <= N; i++) { const u = i / N, p = pbgPts('rk2', N + 1, 87)[i], cx = w * (.62 - u * .2) + (p.x - .5) * U * .16, cy = -8 + u * (h + 16), hw = U * .085 * Math.sin(Math.PI * (.08 + u * .84)) * op * (.7 + .5 * p.q); C.push([cx, cy]); Lp.push([cx - hw, cy + (p.s - .5) * 6]); Rp.push([cx + hw * (.8 + p.p * .4), cy - (p.s - .5) * 6]); }
        const tear = () => { x.beginPath(); Lp.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); for (let i = Rp.length - 1; i >= 0; i--) x.lineTo(Rp[i][0], Rp[i][1]); x.closePath(); };
        x.globalCompositeOperation = 'lighter'; glow(w * .52, h * .5, U * .95, 'rgba(178,107,255,.32)'); x.globalCompositeOperation = 'source-over';
        x.save(); tear(); x.clip();   // the other side: a drifting dawn of another epoch with a clock spinning too fast
        x.fillStyle = lin([[0, `hsl(${(t * 20) % 360},70%,38%)`], [.5, '#c9a8ff'], [1, `hsl(${(t * 20 + 160) % 360},70%,34%)`]]); x.fillRect(0, 0, w, h);
        const kx = w * .52, ky = h * .5, KR = U * .32; x.strokeStyle = 'rgba(255,246,216,.85)'; x.lineWidth = 2; x.beginPath(); x.arc(kx, ky, KR, 0, 6.29); x.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.moveTo(kx + Math.cos(a) * KR * .86, ky + Math.sin(a) * KR * .86); x.lineTo(kx + Math.cos(a) * KR, ky + Math.sin(a) * KR); x.stroke(); }
        [[t * 3.1, .8, 2.5], [t * .4, .55, 4]].forEach(([a, l, lw]) => { x.lineWidth = lw; x.beginPath(); x.moveTo(kx, ky); x.lineTo(kx + Math.cos(a) * KR * l, ky + Math.sin(a) * KR * l); x.stroke(); });
        for (const p of pbgPts('rs', 26, 93)) { const yy = (p.y * h + t * 90 * (.5 + p.q)) % h; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(p.x * w, yy, 1.4, 10 + p.s * 18); }
        x.restore();
        const pul = .65 + .35 * Math.sin(t * 3); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round';
        [[-2, `rgba(255,0,110,${.75 * pul})`, 5], [2, `rgba(0,220,255,${.75 * pul})`, 5], [0, '#ffffff', 1.6]].forEach(([dx, col, lw]) => { x.save(); x.translate(dx, 0); x.strokeStyle = col; x.lineWidth = lw; tear(); x.stroke(); x.restore(); });
        for (let i = 2; i < N - 1; i += 3) { const [a, b] = Lp[i], [c, d] = Rp[i]; x.strokeStyle = `rgba(216,180,255,${.5 * pul})`; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(a - U * .09, b + U * .03); x.moveTo(c, d); x.lineTo(c + U * .1, d - U * .04); x.stroke(); }
        x.globalCompositeOperation = 'source-over';
        for (const p of pbgPts('rf2', 22, 89)) { const ph = (t * (.12 + p.q * .12) + p.p) % 1, i = Math.floor(p.y * N), [ox, oy] = C[i], dir = p.s > .5 ? 1 : -1, xx = ox + dir * ph * U * (.4 + p.x * .5), yy = oy + ph * ph * U * .55, sz = 3 + p.s * 7;
          x.save(); x.translate(xx, yy); x.rotate(ph * 8 * dir + p.p * 6); x.globalAlpha = Math.min(1, (1 - ph) * 1.6);
          x.fillStyle = lin([[0, '#f4f0ff'], [1, p.q > .5 ? '#ff8ae6' : '#7cf3ff']], -sz, -sz, sz, sz); x.beginPath(); x.moveTo(0, -sz); x.lineTo(sz * .8, sz * .5); x.lineTo(-sz * .6, sz * .7); x.closePath(); x.fill(); x.restore(); }
        x.globalAlpha = 1;
        const k = Math.floor(t * 7); let sd = k * 31 + 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        if (r() < .3) for (let i = 0; i < 3; i++) { const yy = r() * h, hh = 3 + r() * 8, off = (r() - .5) * 24; x.drawImage(x.canvas, 0, yy * (x.canvas.height / h), x.canvas.width, hh * (x.canvas.height / h), off, yy, w, hh); }
        break; }
      case 'bg_creator': {
        x.fillStyle = lin([[0, '#120800'], [1, '#2a1400']]); x.fillRect(0, 0, w, h);
        x.font = '10px monospace'; const cols = Math.ceil(w / 11);
        for (let c = 0; c < cols; c++) { const p = pbgPts('cc', 400, 97)[c % 400],   // 2.5: a fixed set — the list cached for a narrow preview used to end the drawing early on a wide card
          sp = 30 + p.s * 50, head = (t * sp + p.y * h * 3) % (h + 120);
          for (let i = 0; i < 12; i++) { const yy = head - i * 11; if (yy < 0 || yy > h) continue; x.fillStyle = i ? `rgba(255,210,63,${.45 - i * .035})` : '#fff6c8'; x.fillText('01ΣΔ◆✦λ{}<>'[(c * 7 + i * 3 + Math.floor(t * 4)) % 11], c * 11, yy); } }
        const cx = w * .76, cy = h * .5, R = U * .3; x.globalCompositeOperation = 'lighter'; glow(cx, cy, R * 1.6, 'rgba(255,210,63,.4)');
        x.save(); x.translate(cx, cy); x.rotate(t * .4); x.strokeStyle = '#ffd23f'; x.lineWidth = 2; x.setLineDash([R * .3, R * .12]); x.beginPath(); x.arc(0, 0, R, 0, 6.29); x.stroke(); x.rotate(-t * .9); x.setLineDash([4, 6]); x.beginPath(); x.arc(0, 0, R * .75, 0, 6.29); x.stroke(); x.restore(); x.setLineDash([]); break; }
      case 'bg_cr_plan': {   // the creator, to go with «Архитектор»: a full drafting sheet — a compass draws the main drop, two more drops already drawn, rulers, notes; the drop lights up and opens its eyes
        x.fillStyle = lin([[0, '#0a1d4a'], [1, '#050c26']]); x.fillRect(0, 0, w, h);
        const gs = 12; x.lineWidth = 1;
        for (let gx = 0, i = 0; gx < w; gx += gs, i++) { x.strokeStyle = i % 5 ? 'rgba(106,184,255,.09)' : 'rgba(106,184,255,.24)'; x.beginPath(); x.moveTo(gx + .5, 0); x.lineTo(gx + .5, h); x.stroke(); }
        for (let gy = 0, i = 0; gy < h; gy += gs, i++) { x.strokeStyle = i % 5 ? 'rgba(106,184,255,.09)' : 'rgba(106,184,255,.24)'; x.beginPath(); x.moveTo(0, gy + .5); x.lineTo(w, gy + .5); x.stroke(); }
        const fs = Math.max(8, Math.round(U * .05)); x.font = `${fs}px monospace`;
        // sheet border, title block, rulers along the bottom and the left
        x.strokeStyle = 'rgba(159,216,255,.55)'; x.strokeRect(6.5, 6.5, w - 13, h - 13); x.strokeRect(w * .03 + .5, h * .78 + .5, Math.min(w * .3, 190), h * .17);
        x.fillStyle = 'rgba(255,210,63,.85)'; x.fillText('КАПЛИ 3D', w * .03 + 6, h * .78 + fs + 3); x.fillStyle = 'rgba(159,216,255,.7)'; x.fillText('лист 1 · создатель', w * .03 + 6, h * .78 + fs * 2 + 6);
        for (let i = 0; i * 8 < w - 20; i++) { x.strokeStyle = 'rgba(159,216,255,.5)'; x.beginPath(); x.moveTo(10 + i * 8, h - 7); x.lineTo(10 + i * 8, h - 7 - (i % 5 ? 3 : 7)); x.stroke(); }
        for (let i = 0; i * 8 < h - 20; i++) { x.beginPath(); x.moveTo(7, 10 + i * 8); x.lineTo(7 + (i % 5 ? 3 : 7), 10 + i * 8); x.stroke(); }
        // two drops already drawn: outlines, axis, a dimension line with arrows
        const drop = (cx, cy, r, lab) => { x.strokeStyle = 'rgba(159,216,255,.75)'; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.stroke(); x.setLineDash([3, 4]); x.beginPath(); x.moveTo(cx - r * 1.3, cy); x.lineTo(cx + r * 1.3, cy); x.stroke(); x.setLineDash([]);
          x.beginPath(); x.moveTo(cx - r, cy + r + 8); x.lineTo(cx + r, cy + r + 8); x.moveTo(cx - r, cy + r + 4); x.lineTo(cx - r, cy + r + 12); x.moveTo(cx + r, cy + r + 4); x.lineTo(cx + r, cy + r + 12); x.stroke();
          x.fillStyle = 'rgba(159,216,255,.8)'; x.fillText(lab, cx - r * .5, cy + r + 8 + fs); [-1, 1].forEach(sd => { x.beginPath(); x.arc(cx + sd * r * .32, cy - r * .15, r * .12, 0, 6.2832); x.stroke(); }); };
        drop(w * .44, h * .32, U * .1, '⌀ 20'); drop(w * .3, h * .6, U * .065, '⌀ 13');
        const cx = w * .74, cy = h * .5, R = U * .3, ph = (t * .16) % 1, k = Math.min(1, ph * 1.7), lit = Math.max(0, (ph - .66) / .34);
        x.strokeStyle = 'rgba(159,216,255,.5)'; x.setLineDash([3, 5]); x.beginPath(); x.moveTo(cx - R * 1.6, cy); x.lineTo(cx + R * 1.6, cy); x.moveTo(cx, cy - R * 1.5); x.lineTo(cx, cy + R * 1.5); x.stroke(); x.setLineDash([]);
        x.globalCompositeOperation = 'lighter';
        x.lineWidth = 2.2; x.strokeStyle = '#ffd23f'; x.beginPath(); x.arc(cx, cy, R, -1.5708, -1.5708 + k * 6.2832); x.stroke();
        x.lineWidth = 1; x.strokeStyle = 'rgba(255,210,63,.5)'; x.beginPath(); x.arc(cx, cy, R * .62, 0, k * 6.2832); x.stroke();
        if (k >= 1) { const fk = Math.min(1, (ph * 1.7 - 1) * 2.5); x.globalAlpha = fk * .75; x.strokeStyle = '#ffd23f'; x.lineWidth = 1.2; const H = R * 1.28, V = n => [cx + Math.cos(n * 1.0472 - 1.5708) * H, cy + Math.sin(n * 1.0472 - 1.5708) * H];
          x.beginPath(); for (let i = 0; i <= 6; i++) { const [vx, vy] = V(i % 6); i ? x.lineTo(vx, vy) : x.moveTo(vx, vy); } for (let i = 0; i < 6; i += 2) { const [ax, ay] = V(i), [bx, by] = V(i + 2); x.moveTo(ax, ay); x.lineTo(bx, by); } x.stroke();
          for (let i = 0; i < 6; i++) { const [vx, vy] = V(i); glow(vx, vy, 6, 'rgba(255,242,176,.9)'); } x.globalAlpha = 1; }
        if (lit > 0) glow(cx, cy, R * 1.4, `rgba(255,210,63,${.4 * Math.sin(Math.min(1, lit * 1.4) * 1.5708)})`);
        if (lit < .1) { x.fillStyle = 'rgba(159,216,255,.85)'; x.fillText(`R ${Math.round(k * 30)}`, cx + R * .15, cy - R * .08); }
        if (lit > .1) { const e = Math.min(1, (lit - .1) * 4), ey = cy - R * .12; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff';
          [-1, 1].forEach(sd => { x.beginPath(); x.ellipse(cx + sd * R * .3, ey, R * .14, R * .17 * e, 0, 0, 6.2832); x.fill(); }); x.fillStyle = '#0a1030';
          [-1, 1].forEach(sd => { x.beginPath(); x.arc(cx + sd * R * .3 + R * .04, ey + R * .03, R * .07 * e, 0, 6.2832); x.fill(); }); x.globalCompositeOperation = 'lighter'; }
        // a real compass: the needle leg stands in the centre, the pencil leg on the line it draws, the hinge and the handle above them
        { const a = -1.5708 + k * 6.2832, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R, mx = (cx + px) / 2, my = (cy + py) / 2, L = R * 1.05, half = R / 2, hgt = Math.sqrt(Math.max(0, L * L - half * half));
          const nx = -(py - cy) / R, ny = (px - cx) / R, up = ny <= 0 ? 1 : -1, hx = mx + nx * hgt * up * .9, hy = my + ny * hgt * up * .9 - R * .15;
          x.globalCompositeOperation = 'source-over'; x.lineCap = 'round'; x.globalAlpha = Math.max(0, 1 - lit * 3);   // the compass is lifted away once the drop comes alive
          x.strokeStyle = '#c9d6ea'; x.lineWidth = 3.2; x.beginPath(); x.moveTo(hx, hy); x.lineTo(cx, cy); x.stroke();
          x.strokeStyle = '#e8eef8'; x.beginPath(); x.moveTo(hx, hy); x.lineTo(px, py); x.stroke();
          x.strokeStyle = '#ffd23f'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (px - hx) * .08, py + (py - hy) * .08); x.stroke();
          x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(hx, hy, 5, 0, 6.2832); x.fill(); x.fillStyle = '#7a5a10'; x.beginPath(); x.arc(hx, hy, 2, 0, 6.2832); x.fill();
          x.strokeStyle = '#ffd23f'; x.lineWidth = 3; x.beginPath(); x.moveTo(hx, hy - 5); x.lineTo(hx, hy - 15); x.stroke(); x.lineCap = 'butt';
          x.globalCompositeOperation = 'lighter'; glow(px, py, 10, 'rgba(255,240,180,.9)'); x.globalAlpha = 1; }
        stars(22, 41, .6, '#9fd8ff'); x.globalCompositeOperation = 'source-over'; break; }
      case 'bg_tester': {   // a torch in the dark: its beam finds wet tracks and a hiding drop
        x.fillStyle = lin([[0, '#170b06'], [1, '#0a0610']]); x.fillRect(0, 0, w, h);
        const sx = w * .42, sy = h * 1.12, an = -.82 + Math.sin(t * .55) * .2, L = w * .8, sp = .24, tip = (a, r) => [sx + Math.cos(a) * r, sy + Math.sin(a) * r];
        const drop = (dx, dy, r, c) => { x.beginPath(); x.moveTo(dx, dy - r * 1.5); x.bezierCurveTo(dx + r * .7, dy - r * .5, dx + r, dy - r * .1, dx + r, dy + r * .3); x.arc(dx, dy + r * .3, r, 0, Math.PI); x.bezierCurveTo(dx - r, dy - r * .1, dx - r * .7, dy - r * .5, dx, dy - r * 1.5); x.fillStyle = c; x.fill(); };
        const scene = lit => { for (let i = 0; i < 11; i++) { const q = i / 10, px = w * (.44 + q * .32), py = h * (.92 - q * .46 + Math.sin(q * 7) * .07) + (i % 2 ? 7 : -7); x.save(); x.translate(px, py); x.rotate(-.5); drop(0, 0, U * .028, lit ? '#ffcf7a' : 'rgba(255,190,110,.13)'); x.restore(); }
          const hx = w * .72, hy = h * .34, r = U * .15; if (lit) glow(hx, hy, r * 3, 'rgba(34,230,255,.45)'); drop(hx, hy, r, lit ? '#22e6ff' : 'rgba(255,190,110,.12)'); if (lit) { const bl = Math.sin(t * 1.3) > .96 ? .15 : 1; x.fillStyle = '#04202a'; [-.34, .34].forEach(k => { x.beginPath(); x.ellipse(hx + r * k, hy + r * .2, r * .15, r * .2 * bl, 0, 0, 7); x.fill(); }); } };
        scene(0); x.save(); x.beginPath(); x.moveTo(sx, sy); x.lineTo(...tip(an - sp, L)); x.lineTo(...tip(an + sp, L)); x.closePath(); x.clip();
        const gr = x.createRadialGradient(sx, sy, 0, sx, sy, L); gr.addColorStop(0, 'rgba(255,214,140,.75)'); gr.addColorStop(.55, 'rgba(255,179,71,.34)'); gr.addColorStop(1, 'rgba(255,179,71,.06)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); scene(1);
        for (const p of pbgPts('td', 34, 77)) { x.globalAlpha = .25 + .5 * p.q; x.fillStyle = '#fff1d0'; x.beginPath(); x.arc((p.x + t * .012 * (p.s + .3)) % 1 * w, (p.y + Math.sin(t * .4 + p.p * 6) * .03) * h, .6 + p.s, 0, 7); x.fill(); } x.globalAlpha = 1; x.restore(); break; }
      case 'bg_beta': {
        x.fillStyle = lin([[0, '#001a24'], [1, '#04061e']]); x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(34,230,255,.14)'; const s = 18; for (let yy = 0, r = 0; yy < h + s; yy += s * .86, r++) for (let xx = (r % 2) * s * .75; xx < w + s; xx += s * 1.5) { x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(xx + Math.cos(k * 1.047) * s * .5, yy + Math.sin(k * 1.047) * s * .5); x.closePath(); x.stroke(); }
        x.globalCompositeOperation = 'lighter'; const fl = Math.sin(t * 23) > .92 ? .4 : 1;
        x.font = `${Math.round(U * .7)}px "Russo One", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = `rgba(34,230,255,${.18 * fl})`; x.fillText('β', w * .78 + 2, h * .52); x.fillStyle = `rgba(255,79,216,${.14 * fl})`; x.fillText('β', w * .78 - 2, h * .52);
        for (let yy = (t * 30) % 4; yy < h; yy += 4) { x.fillStyle = 'rgba(124,243,255,.05)'; x.fillRect(0, yy, w, 1); }
        const sy = (t * 60) % (h + 40) - 20; x.fillStyle = lin([[0, 'rgba(124,243,255,0)'], [.5, 'rgba(124,243,255,.25)'], [1, 'rgba(124,243,255,0)']], 0, sy - 20, 0, sy + 20); x.fillRect(0, sy - 20, w, 40); break; }
      case 'bg_ps_const': {   // prestige ★18 (2.8): a milky band, four constellations draw themselves line by line, a meteor now and then
        x.fillStyle = lin([[0, '#0a0f33'], [1, '#04051a']]); x.fillRect(0, 0, w, h);
        x.save(); x.translate(w * .5, h * .5); x.rotate(-.42); x.scale(1, .22); x.globalCompositeOperation = 'lighter'; glow(0, 0, w * .62, 'rgba(90,110,220,.28)'); glow(0, 0, w * .3, 'rgba(200,170,255,.18)'); x.restore();
        stars(130, 61, .8); stars(40, 62, 1.4, '#ffe6b0');
        const C = [[[.06, .72], [.15, .52], [.27, .6], [.36, .38], [.46, .47], [.36, .38], [.3, .2]], [[.58, .82], [.66, .64], [.78, .7], [.86, .52], [.78, .7], [.9, .86]], [[.62, .18], [.72, .3], [.84, .22], [.95, .12]], [[.1, .14], [.2, .26], [.12, .36], [.22, .42]]];
        x.globalCompositeOperation = 'lighter';
        C.forEach((pts, k) => { const ph = (t * .09 + k * .25) % 1, drawn = Math.min(1, ph * 2.6) * (pts.length - 1), fade = ph > .8 ? 1 - (ph - .8) / .2 : 1;
          x.globalAlpha = .85 * fade; x.strokeStyle = '#a8c4ff'; x.lineWidth = 1.3; x.shadowColor = '#7ea0ff'; x.shadowBlur = 6; x.beginPath(); x.moveTo(pts[0][0] * w, pts[0][1] * h);
          for (let i = 1; i <= Math.ceil(drawn); i++) { const f = Math.min(1, drawn - (i - 1)), [ax, ay] = pts[i - 1], [bx, by] = pts[i]; x.lineTo((ax + (bx - ax) * f) * w, (ay + (by - ay) * f) * h); } x.stroke(); x.shadowBlur = 0;
          pts.forEach(([px, py], i) => { const on = i <= drawn + .01; x.globalAlpha = 1; glow(px * w, py * h, on ? 9 + 3 * Math.sin(t * 4 + i) : 5, `rgba(220,235,255,${on ? .55 + .45 * fade : .35})`); }); });
        const mp = (t * .23) % 1; if (mp < .25) { const u = mp / .25, sx = w * (.9 - u * .55), sy = h * (.05 + u * .3); x.globalAlpha = Math.sin(u * Math.PI); x.strokeStyle = lin([[0, 'rgba(255,255,255,0)'], [1, '#ffffff']], sx + w * .09, sy - h * .05, sx, sy, 0); x.lineWidth = 2; x.beginPath(); x.moveTo(sx + w * .09, sy - h * .05); x.lineTo(sx, sy); x.stroke(); glow(sx, sy, 6, '#ffffff'); }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; break; }
      case 'bg_ps_nova': {   // prestige ✦20 (2.8): a star swells, collapses and blows up — a shell of filaments, a shock ring, a glowing remnant (an 8 s cycle)
        x.fillStyle = '#04020c'; x.fillRect(0, 0, w, h); stars(90, 67, .9); const cx = w * .55, cy = h * .5, ph = (t / 8) % 1;
        x.globalCompositeOperation = 'lighter';
        const rem = ph < .3 ? .35 : Math.min(1, .35 + (ph - .3) * 2); glow(cx - U * .2, cy - U * .1, U * .9 * rem, 'rgba(255,79,216,.22)'); glow(cx + U * .25, cy + U * .1, U * .8 * rem, 'rgba(34,200,255,.2)');
        if (ph < .3) { const k = ph / .3, R = U * (.16 - k * .1), q = .7 + .3 * Math.sin(t * (6 + k * 30)); glow(cx, cy, R * 4 * q, 'rgba(255,170,90,.45)'); glow(cx, cy, R * 1.6, '#fff1c0'); glow(cx, cy, R * .7, '#ffffff'); }
        else { const k = (ph - .3) / .7, e = 1 - (1 - k) ** 3, R = U * (.08 + e * 1.05);
          if (k < .08) { x.globalAlpha = 1 - k / .08; x.fillStyle = '#fff8ec'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
          for (const p of pbgPts('nf', 70, 101)) { const a = p.p * 6.283, len = R * (.55 + p.q * .55), wob = Math.sin(t * 2 + p.s * 9) * .04; x.strokeStyle = `hsla(${p.s > .55 ? 320 + p.x * 40 : 185 + p.x * 30},100%,${62 + p.y * 18}%,${.55 * (1 - k * .6)})`; x.lineWidth = 1 + p.s * 2;
            x.beginPath(); x.moveTo(cx + Math.cos(a) * len * .25, cy + Math.sin(a) * len * .25); x.quadraticCurveTo(cx + Math.cos(a + wob) * len * .7, cy + Math.sin(a + wob) * len * .7, cx + Math.cos(a + wob * 2) * len, cy + Math.sin(a + wob * 2) * len); x.stroke(); }
          x.globalAlpha = 1 - k; x.strokeStyle = '#e8f6ff'; x.lineWidth = 3; x.shadowColor = '#7cf3ff'; x.shadowBlur = 14; x.beginPath(); x.ellipse(cx, cy, R * 1.12, R * 1.0, .3, 0, 6.29); x.stroke(); x.shadowBlur = 0;
          for (const p of pbgPts('ne', 40, 103)) { const a = p.p * 6.283, d = R * (.9 + p.q * .4); x.globalAlpha = (1 - k) * .9; x.fillStyle = p.s > .5 ? '#ffd23f' : '#ff8ae6'; x.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 2); }
          x.globalAlpha = 1; glow(cx, cy, U * (.22 - k * .12), 'rgba(255,255,255,.9)'); glow(cx, cy, U * .05, '#9ff0ff'); }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; break; }
      case 'bg_ps_gal': {   // prestige ✦25: a galaxy band slowly turns among the stars
        x.fillStyle = lin([[0, '#0b0420'], [1, '#03020a']]); x.fillRect(0, 0, w, h); stars(110, 71, .7);
        x.save(); x.translate(w * .55, h * .5); x.rotate(-.35 + Math.sin(t * .08) * .05); x.scale(1, .32); x.globalCompositeOperation = 'lighter';
        glow(0, 0, U * 1.05, 'rgba(178,107,255,.45)'); glow(0, 0, U * .55, 'rgba(255,170,235,.55)'); glow(0, 0, U * .18, 'rgba(255,255,255,.9)');
        for (const q of pbgPts('gx', 160, 73)) { const a = q.p * 6.283 + t * .06 * (1.2 - q.s), rr = (q.x * .9 + .08) * U; x.globalAlpha = .35 + .5 * q.q; x.fillStyle = q.s > .6 ? '#9ff0ff' : '#ffd1f4'; x.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 1.6, 1.6); }
        x.restore(); x.globalAlpha = 1; break; }
      case 'bg_goat27': drawGoatBg(x, w, h, t); break;
      case 'bg_horse26': {   // New Year 2027 gift box: the Year of the Fire Horse (丙午, 17 Feb 2026 – 5 Feb 2027) — a neon horse at full gallop
        const W = w, H = h;
        x.fillStyle = lin([[0, '#0c0210'], [.62, '#2a0616'], [.63, '#16030b'], [1, '#0a0206']]); x.fillRect(0, 0, W, H);
        stars(70, 97, 1, '#fff3e6');
        glow(W * .64, H * .64, W * .45, 'rgba(255,45,85,.22)');
        x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${H * .42}px "Noto Serif SC", "SimSun", serif`; x.fillStyle = 'rgba(255,210,63,.13)'; x.shadowColor = '#ffd23f'; x.shadowBlur = 30; x.fillText('午', W * .17, H * .4);
        x.font = `700 ${H * .07}px "Noto Serif SC", "SimSun", serif`; x.fillStyle = 'rgba(255,210,63,.75)'; x.shadowBlur = 12; x.fillText('丙 午', W * .17, H * .72); x.restore();
        // fireworks: one burst every 3 s, place and colour fixed by the burst number
        { const n = Math.floor(t / 3), tau = t - n * 3; if (tau < 1.3) { const hs = k => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
          const cx = W * (.35 + hs(1) * .55), cy = H * (.12 + hs(2) * .25), col = ['#ffd23f', '#ff2d55', '#ff7a1a'][Math.floor(hs(3) * 3)], r = H * .28 * (1 - Math.exp(-1.8 * tau)) / 1.8, dy = H * .05 * tau * tau;
          x.globalAlpha = 1 - tau / 1.3; x.fillStyle = col; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; x.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r + dy, 2.2, 2.2); } x.globalAlpha = 1; } }
        // lanterns on a string
        x.strokeStyle = 'rgba(255,210,63,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, H * .05); x.quadraticCurveTo(W * .5, H * .16, W, H * .04); x.stroke();
        for (let i = 0; i < 6; i++) { const u = (i + .5) / 6, ax = u * W, ay = H * .05 + Math.sin(u * Math.PI) * H * .1 * (1 - Math.abs(u - .5) * .2), sw = Math.sin(t * 1.4 + i) * .12, L = H * .06, lx = ax + Math.sin(sw) * L, ly = ay + Math.cos(sw) * L, R = H * .045;
          x.strokeStyle = 'rgba(255,210,63,.5)'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(lx, ly - R); x.stroke(); glow(lx, ly, R * 2.6, 'rgba(255,60,40,.45)');
          x.fillStyle = '#d4182c'; x.beginPath(); x.ellipse(lx, ly, R * .85, R, 0, 0, 6.3); x.fill(); x.fillStyle = '#ffd23f'; x.fillRect(lx - R * .45, ly - R * 1.05, R * .9, R * .18); x.fillRect(lx - R * .45, ly + R * .88, R * .9, R * .18);
          x.strokeStyle = 'rgba(255,190,90,.6)'; x.beginPath(); x.moveTo(lx, ly - R); x.lineTo(lx, ly + R); x.stroke(); x.beginPath(); x.moveTo(lx, ly + R * 1.1); x.lineTo(lx, ly + R * 1.6); x.stroke(); }
        // ground: perspective lines and speed streaks running back
        const gy = H * .63; x.strokeStyle = 'rgba(255,45,85,.45)'; x.lineWidth = 1;
        for (let i = 0; i < 8; i++) { const k = ((i + (t * 1.6) % 1) / 8) ** 2, yy = gy + k * (H - gy); x.globalAlpha = .25 + k * .6; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); } x.globalAlpha = 1;
        for (let i = 0; i < 14; i++) { const yy = gy + 6 + (i * 37 % 100) / 100 * (H - gy - 10), len = W * (.06 + (i % 4) * .03), xx = W - ((t * W * (.9 + (i % 3) * .3) + i * 173) % (W + len)); x.strokeStyle = i % 2 ? 'rgba(255,122,26,.55)' : 'rgba(255,210,63,.4)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + len, yy); x.stroke(); }
        // the horse: silhouette 400×260 facing right, jointed legs in a rotary gallop, flame mane and tail
        const S = Math.min(W * .5, H * .95), hcx = W * .6, hcy = gy - S * .14, k = S / 400, ph = t * 7.5, bob = Math.sin(ph * 2) * 4, pitch = Math.sin(ph * 2 + 1) * .025;
        const BODY = pbgHorse.body || (pbgHorse.body = new Path2D('M110 95 C150 90 190 98 222 90 C246 84 260 60 274 40 L279 20 L289 37 C302 40 326 58 346 77 C353 84 353 94 345 99 C337 102 326 99 317 97 C305 95 297 91 291 87 C282 101 272 118 264 134 C259 148 252 158 240 163 C210 168 172 167 141 161 C120 157 104 148 96 133 C89 119 95 103 110 95 Z'));
        const MUSCLE = pbgHorse.mus || (pbgHorse.mus = new Path2D('M222 92 C232 112 236 132 230 150 M130 100 C150 112 156 134 146 156 M262 64 C252 80 246 92 238 104 M300 52 C296 62 294 74 291 86'));
        x.save(); x.translate(hcx, hcy + bob * k); x.rotate(pitch); x.scale(k, k); x.translate(-200, -130);
        const leg = (hx, hy, a1, a2, l1, l2, front, near) => {
          const kx = hx + Math.sin(a1) * l1, ky = hy + Math.cos(a1) * l1, fx = kx + Math.sin(a2) * l2, fy = ky + Math.cos(a2) * l2;
          x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
          x.strokeStyle = near ? '#4a0a1c' : '#2a0610'; x.lineWidth = front ? 24 : 30; x.beginPath(); x.moveTo(hx, hy - 6); x.lineTo(kx, ky); x.stroke();
          x.lineWidth = 13; x.beginPath(); x.moveTo(kx, ky); x.lineTo(fx, fy); x.stroke();
          x.strokeStyle = near ? '#ff2d55' : 'rgba(255,45,85,.5)'; x.shadowColor = '#ff2d55'; x.shadowBlur = near ? 14 : 6; x.lineWidth = 3;
          const w1 = front ? 11 : 14; x.beginPath(); x.moveTo(hx - w1, hy - 4); x.lineTo(kx - 6, ky); x.lineTo(fx - 4, fy); x.moveTo(hx + w1, hy - 4); x.lineTo(kx + 6, ky); x.lineTo(fx + 4, fy); x.stroke();
          x.fillStyle = near ? '#ffd23f' : 'rgba(255,210,63,.5)'; x.shadowColor = '#ffd23f'; x.beginPath(); x.ellipse(fx + Math.sin(a2) * 3, fy + 3, 8, 5.5, a2, 0, 6.3); x.fill(); x.restore(); };
        const LG = [[118, 140, 0, 0, false], [128, 142, .35, 1, false], [236, 150, .55, 0, true], [246, 152, .85, 1, true]].map(([hx, hy, o, near, front]) => {
          const c = ph - o * 6.283, sw = Math.sin(c), lift = Math.max(0, Math.cos(c));
          return front ? [hx, hy, .15 + .6 * sw, .15 + .6 * sw - 1.5 * lift, 46, 52, true, near] : [hx, hy, -.25 + .55 * sw, -.25 + .55 * sw + 1.1 * lift - .2, 48, 56, false, near]; });
        LG.filter(l => !l[7]).forEach(l => leg(...l));
        x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
        for (let i = 0; i < 7; i++) { const wv = Math.sin(t * 6 + i * .9), len = 95 + i * 9, g = x.createLinearGradient(100, 100, 100 - len, 120); g.addColorStop(0, 'rgba(255,230,120,.95)'); g.addColorStop(.5, 'rgba(255,110,30,.7)'); g.addColorStop(1, 'rgba(255,45,85,0)');
          x.strokeStyle = g; x.lineWidth = 11 - i; x.beginPath(); x.moveTo(104, 100); x.bezierCurveTo(70, 92 + wv * 10, 40, 112 + wv * 18 + i * 3, 104 - len, 104 + wv * 22 + i * 4); x.stroke(); }
        x.restore();
        x.fillStyle = lin([[0, '#4a0818'], [.6, '#22040e'], [1, '#3a0614']], 100, 40, 330, 170); x.fill(BODY);
        x.save(); x.clip(BODY); const ig = x.createRadialGradient(230, 110, 10, 230, 110, 150); ig.addColorStop(0, 'rgba(255,90,40,.28)'); ig.addColorStop(1, 'rgba(255,90,40,0)'); x.fillStyle = ig; x.fillRect(80, 10, 280, 170); x.restore();
        x.save(); x.strokeStyle = 'rgba(255,140,120,.35)'; x.lineWidth = 2; x.stroke(MUSCLE); x.restore();
        x.save(); x.strokeStyle = '#ff2d55'; x.lineWidth = 4.5; x.lineJoin = 'round'; x.shadowColor = '#ff2d55'; x.shadowBlur = 22; x.stroke(BODY); x.strokeStyle = '#ffe0e6'; x.lineWidth = 1.5; x.shadowBlur = 5; x.stroke(BODY); x.restore();
        LG.filter(l => l[7]).forEach(l => leg(...l));
        x.save(); x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 9; i++) { const u = i / 8, bx = 222 + u * 56, by = 90 - u * 62, hh = 30 + Math.sin(t * 9 + i * 1.3) * 8 + (1 - Math.abs(u - .5) * 2) * 12;
          const g = x.createLinearGradient(bx, by, bx - hh, by - hh * .8); g.addColorStop(0, 'rgba(255,230,120,.95)'); g.addColorStop(.6, 'rgba(255,100,30,.6)'); g.addColorStop(1, 'rgba(255,45,85,0)');
          x.fillStyle = g; x.beginPath(); x.moveTo(bx + 8, by + 4); x.quadraticCurveTo(bx - hh * .3, by - hh * .2, bx - hh, by - hh * .75 + Math.sin(t * 7 + i) * 6); x.quadraticCurveTo(bx - hh * .2, by - hh * .05, bx - 8, by + 8); x.fill(); }
        x.restore();
        x.save(); x.fillStyle = '#ffd23f'; x.shadowColor = '#ffd23f'; x.shadowBlur = 12; x.beginPath(); x.ellipse(306, 58, 5, 3.5, .5, 0, 6.3); x.fill();
        x.fillStyle = '#ff2d55'; x.shadowBlur = 6; x.beginPath(); x.ellipse(340, 86, 3, 2, .6, 0, 6.3); x.fill(); x.restore();
        x.restore();
        // sparks blown back from the mane and the tail (each spark loops on its own period)
        const toS = (px, py) => { const dx = (px - 200) * k, dy = (py - 130) * k; return [hcx + dx * Math.cos(pitch) - dy * Math.sin(pitch), hcy + bob * k + dx * Math.sin(pitch) + dy * Math.cos(pitch)]; };
        x.save(); x.globalCompositeOperation = 'lighter';
        for (const p of pbgPts('hs', 46, 131)) { const tail = p.q < .35, life = .4 + p.s * .4, ph2 = ((t + p.p) % life) / life, f = 1 - ph2;
          const [sx, sy] = tail ? toS(20 - p.x * 20, 110 + p.y * 20) : toS(222 + p.x * 56 - 20, 90 - p.x * 62 - 20);
          const vx = -(tail ? 60 + p.y * 60 : 30 + p.y * 40) * S / 400, vy = (tail ? (p.s - .3) * 20 : -(10 + p.s * 30)) * S / 400, el = ph2 * life * 2.4;
          glow(sx + vx * el, sy + vy * el, S * (.006 + p.q * .008) * (1 + f), f > .5 ? 'rgba(255,210,63,.9)' : 'rgba(255,90,30,.8)', f); }
        x.restore();
        for (let i = 0; i < 26; i++) { const yy = H - ((t * (25 + i % 5 * 9) + i * 47) % (H * .7)), xx = (i * 97 % 100) / 100 * W + Math.sin(t + i) * 6; glow(xx, yy, 3 + (i % 3), 'rgba(255,122,26,.9)', .7); }
        break; }
      case 'bg_vet': {
        x.fillStyle = lin([[0, '#001a0e'], [1, '#00100a']]); x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(61,255,162,.1)'; for (let xx = 0; xx < w; xx += 16) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.stroke(); } for (let yy = 0; yy < h; yy += 16) { x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); }
        const cy = h * .55, head = (t * w * .35) % (w + 80);
        x.lineWidth = 2.2; x.strokeStyle = '#3dffa2'; x.shadowColor = '#3dffa2'; x.shadowBlur = 10; x.beginPath();
        for (let xx = 0; xx <= w; xx += 2) { const ph = (xx % 140) / 140; let yy = cy; if (ph > .4 && ph < .45) yy = cy - (ph - .4) * 20 * h * .1; else if (ph >= .45 && ph < .5) yy = cy - h * .1 + (ph - .45) * 20 * h * .28; else if (ph >= .5 && ph < .55) yy = cy + h * .18 - (ph - .5) * 20 * h * .18; else if (ph > .65 && ph < .75) yy = cy - Math.sin((ph - .65) * 31.4) * h * .05;
          const age = (head - xx + w + 80) % (w + 80); x.globalAlpha = Math.max(.08, 1 - age / w); x.lineTo(xx, yy); x.stroke(); x.beginPath(); x.moveTo(xx, yy); }
        x.globalAlpha = 1; x.shadowBlur = 0; x.globalCompositeOperation = 'lighter'; glow(head, cy, 24, 'rgba(61,255,162,.6)');
        const cx = w * .82, cs = U * .14; x.fillStyle = 'rgba(61,255,162,.12)'; x.fillRect(cx - cs * .3, h * .3 - cs, cs * .6, cs * 2); x.fillRect(cx - cs, h * .3 - cs * .3, cs * 2, cs * .6); break; }
      case 'bg_duo_terr': {   // «Захват территории», 30 matches: a map of hexagons that change sides along a living border; two flags
        x.fillStyle = lin([[0, '#050816'], [1, '#0a0418']]); x.fillRect(0, 0, w, h);
        const hs = U * .075, hw = hs * Math.sqrt(3), border = yy => w * (.5 + .16 * Math.sin(t * .4 + yy / h * 3) + .05 * Math.sin(t * 1.1 + yy / h * 7));
        for (let row = -1, yy = -hs * 1.5; yy < h + hs * 2; row++, yy = row * hs * 1.5) {
          for (let col = -1; col * hw < w + hw; col++) {
            const cx = col * hw + (row & 1 ? hw / 2 : 0), cy = yy, d = cx - border(cy), mine = d < 0, near = Math.max(0, 1 - Math.abs(d) / (hw * 1.6));
            const fl = near > 0 ? .5 + .5 * Math.sin(t * 6 + col * 1.7 + row) : 0;
            x.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(an) * hs * .92, cy + Math.sin(an) * hs * .92); } x.closePath();
            x.globalAlpha = .1 + near * .35 * fl + (mine ? .06 : .04) * (1 + Math.sin(t * .8 + col * .5 + row * .3));
            x.fillStyle = mine ? '#22e6ff' : '#ff3d6e'; x.fill();
            x.globalAlpha = .28 + near * .5; x.strokeStyle = mine ? '#22e6ff' : '#ff4fd8'; x.lineWidth = 1; x.stroke();
          }
        }
        x.globalAlpha = 1;
        // the border as a bright seam through the map
        x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.shadowColor = '#fff'; x.shadowBlur = 10;
        x.beginPath(); for (let yy = 0; yy <= h; yy += 4) x.lineTo(border(yy), yy); x.stroke(); x.restore();
        // a flag on each side, waving
        const flag = (px, py, col) => {
          const ph = U * .32, fw = U * .2, fh = U * .12;
          x.strokeStyle = '#d8d2ff'; x.lineWidth = Math.max(2, U * .012); x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - ph); x.stroke();
          x.save(); x.shadowColor = col; x.shadowBlur = 14; x.fillStyle = col; x.beginPath(); x.moveTo(px, py - ph);
          for (let k = 0; k <= 10; k++) { const fx = px + fw * k / 10; x.lineTo(fx, py - ph + Math.sin(t * 4 - k * .7) * fh * .12 * k / 10); }
          for (let k = 10; k >= 0; k--) { const fx = px + fw * k / 10; x.lineTo(fx, py - ph + fh + Math.sin(t * 4 - k * .7) * fh * .12 * k / 10); }
          x.closePath(); x.fill(); x.restore();
          glow(px, py, U * .06, col.replace(')', ',.5)').replace('rgb', 'rgba'));
        };
        flag(w * .14, h * .86, 'rgb(34,230,255)'); flag(w * .74, h * .5, 'rgb(255,79,216)');
        break; }
      case 'bg_duo_50': {   // «Спина к спине», all 50 waves: an arch of 50 marks, one per wave; each drop lights its own half (every 5th mark is a special boss's gem), the halves meet under a golden crown
        const crownPath = (x, kx, ky, kr) => { x.beginPath(); x.moveTo(kx - kr, ky + kr * .5); x.lineTo(kx - kr, ky - kr * .4); x.lineTo(kx - kr * .5, ky); x.lineTo(kx, ky - kr * .65); x.lineTo(kx + kr * .5, ky); x.lineTo(kx + kr, ky - kr * .4); x.lineTo(kx + kr, ky + kr * .5); x.closePath(); };
        x.fillStyle = f === 3 ? lin([[0, '#0a0418'], [.55, '#120a24'], [1, '#1a0f1c']]) : lin([[0, '#04060f'], [.55, '#07121f'], [1, '#0a1f24']]); x.fillRect(0, 0, w, h); stars(f === 3 ? 90 : 50, 201, .8);
        if (f === 3) {   // III «Корона Безумия»: a violet storm halo, fireworks of the three difficulties
          x.save(); x.globalCompositeOperation = 'lighter'; glow(w * .55, h * .1, U * .9, 'rgba(178,107,255,.28)');
          for (let k = 0; k < 3; k++) { const per = 3.2, ph = ((t + k * 1.07) % per) / per, fx = w * [.14, .5, .9][k], fy = h * [.32, .14, .3][k], col = ['#22e6ff', '#ff9a3d', '#b26bff'][k];
            if (ph < .7) { const rr = U * .16 * Math.sqrt(ph / .7); x.globalAlpha = 1 - ph / .7; x.fillStyle = col; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; x.beginPath(); x.arc(fx + Math.cos(a) * rr, fy + Math.sin(a) * rr + ph * U * .05, 1.6, 0, 6.29); x.fill(); } } }
          x.restore(); x.globalAlpha = 1; }
        const R = Math.min(h * 1.15, w * .46), cx = w * .55, cy = h + R * .3, PH = 1.2, BC = ['#22e6ff', '#ff3d6e', '#ff9a3d', '#c2416b'];
        const cyc = 18, tt = t % cyc, lit = Math.min(1, tt / 11) * 25, done = tt > 11 ? Math.min(1, (tt - 11) / 1.2) : 0, fade = tt > cyc - 1.2 ? (cyc - tt) / 1.2 : 1;
        const ang = (s, i) => -Math.PI / 2 + s * PH * (1 - i / 25), pt = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        const r = U * .1, dy = h * .62, dx = [cx - r * .95, cx + r * .95], SC = ['#22e6ff', '#3dffa2'];
        if (f === 3) {   // a second, outer arch of violet storm-light for «Безумие»
          x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#b26bff'; x.shadowColor = '#b26bff'; x.shadowBlur = 14; x.lineWidth = 2.5;
          for (let i = 0; i < 40; i++) { const a0 = -Math.PI / 2 - PH + i / 40 * PH * 2, a1 = a0 + PH * 2 / 40 * .6, on = .35 + .65 * Math.max(0, Math.sin(t * 3 - i * .4)); x.globalAlpha = on; x.beginPath(); x.arc(cx, cy, R * 1.12, a0, a1); x.stroke(); }
          x.restore(); x.globalAlpha = 1; }
        // ghosts of the four special bosses in the sky: each flares when its mark is lit (from form II)
        if (f >= 2) [[.1, .3], [.3, .2], [.82, .2], [.96, .34]].forEach(([gx, gy], k) => {
          const hit = Math.max(0, 1 - Math.abs((lit % 5) - 4.6) * 1.6) * (((lit / 5) | 0) % 4 === k ? 1 : 0), gr = U * .16, px = gx * w, py = gy * h + Math.sin(t * .6 + k * 2) * h * .03;
          x.save(); x.globalAlpha = (.1 + hit * .45) * fade; x.strokeStyle = BC[k]; x.lineWidth = 1.5; x.shadowColor = BC[k]; x.shadowBlur = 10;
          x.beginPath(); x.arc(px, py, gr, 0, 6.29); x.stroke(); crownPath(x, px, py - gr * 1.15, gr * .5); x.stroke();
          x.fillStyle = BC[k]; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(px + sd * gr * .5, py - gr * .15); x.lineTo(px + sd * gr * .12, py + gr * .02); x.lineTo(px + sd * gr * .5, py + gr * .12); x.fill(); } x.restore();
        });
        // floor light and the shock rings the pair sends out
        x.save(); x.globalCompositeOperation = 'lighter'; glow(cx, dy + r, R * .9, 'rgba(61,255,162,.16)');
        for (let k = 0; k < 3; k++) { const q = (t * .22 + k / 3) % 1; x.globalAlpha = (1 - q) * .4; x.strokeStyle = '#3dffa2'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, dy + r * .9, q * R * .95, q * R * .28, 0, 0, 6.29); x.stroke(); }
        x.restore(); x.globalAlpha = 1;
        // the arch: base line, then 25 marks on each side
        x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2 - PH, -Math.PI / 2 + PH); x.stroke();
        for (const s of [-1, 1]) for (let i = 0; i < 25; i++) {
          const a = ang(s, i + .5), on = Math.max(0, Math.min(1, lit - i)) * fade, gem = i % 5 === 4, col = gem ? BC[((i / 5) | 0) % 4] : SC[s < 0 ? 0 : 1], [px, py] = pt(a, R);
          x.save(); x.translate(px, py); x.rotate(a + Math.PI / 2);
          if (gem) { const g = U * (.03 + on * .012); x.beginPath(); x.moveTo(0, -g); x.lineTo(g * .7, 0); x.lineTo(0, g); x.lineTo(-g * .7, 0); x.closePath(); x.fillStyle = on ? col : 'rgba(255,255,255,.12)'; x.globalAlpha = on ? .35 + on * .65 : 1; x.shadowColor = col; x.shadowBlur = on * 14; x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.stroke(); }
          else { x.strokeStyle = on ? col : 'rgba(255,255,255,.2)'; x.globalAlpha = on ? .4 + on * .6 : 1; x.lineWidth = Math.max(1.5, U * .012); x.lineCap = 'round'; x.shadowColor = col; x.shadowBlur = on * 8; x.beginPath(); x.moveTo(0, -U * .028); x.lineTo(0, U * .028); x.stroke(); }
          x.restore();
        }
        // a beam from each drop to the mark it is lighting now
        if (tt < 11) for (const s of [-1, 1]) { const k = s < 0 ? 0 : 1, [px, py] = pt(ang(s, lit), R); x.save(); x.globalCompositeOperation = 'lighter';
          const g = x.createLinearGradient(dx[k], dy, px, py); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, SC[k]); x.strokeStyle = g; x.globalAlpha = .7; x.lineWidth = 1.5; x.beginPath(); x.moveTo(dx[k], dy - r * .5); x.lineTo(px, py); x.stroke();
          glow(px, py, U * .09, k ? 'rgba(61,255,162,.8)' : 'rgba(34,230,255,.8)'); x.restore(); }
        // the crown over the keystone: an outline until both halves meet, then gold with turning rays
        { const kx = cx, ky = cy - R - U * .13 + Math.sin(t * 2) * U * .01, kr = U * (.07 + done * .025), d = done * fade;
          x.save(); x.globalCompositeOperation = 'lighter';
          if (d > 0) { glow(kx, ky, U * .5, 'rgba(255,210,63,.45)', d); x.fillStyle = 'rgba(255,220,120,.06)'; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 + t * .25; x.globalAlpha = d; x.beginPath(); x.moveTo(kx, ky); x.lineTo(kx + Math.cos(a - .07) * U * .9, ky + Math.sin(a - .07) * U * .9); x.lineTo(kx + Math.cos(a + .07) * U * .9, ky + Math.sin(a + .07) * U * .9); x.fill(); }
            x.globalAlpha = d * .8; x.strokeStyle = '#ffd23f'; x.lineWidth = 2; x.shadowColor = '#ffd23f'; x.shadowBlur = 14; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2 - PH, -Math.PI / 2 + PH); x.stroke(); }
          x.restore(); x.save();
          if (f === 3) { x.globalCompositeOperation = 'lighter'; for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { x.globalAlpha = .55 - i * .08; x.strokeStyle = i % 2 ? '#b26bff' : '#ffd23f'; x.lineWidth = 2; x.beginPath(); x.moveTo(kx + sd * kr * 1.1, ky); x.quadraticCurveTo(kx + sd * kr * (2 + i * .5), ky - kr * (1.2 + i * .25) + Math.sin(t * 2) * kr * .1, kx + sd * kr * (2.6 + i * .6), ky - kr * (.2 + i * .45)); x.stroke(); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
          crownPath(x, kx, ky, kr);   // I silver, II–III gold (a trophy for all 50 waves); it flares when both halves meet
          { const g = x.createLinearGradient(kx, ky - kr * .7, kx, ky + kr * .5); if (f === 1) { g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#c8d4e8'); g.addColorStop(1, '#7c8aa6'); } else { g.addColorStop(0, '#fff3b0'); g.addColorStop(.45, '#ffd23f'); g.addColorStop(1, '#d98a1a'); }
            x.globalAlpha = .7 + d * .3; x.fillStyle = g; x.shadowColor = '#ffb02e'; x.shadowBlur = 6 + d * 14; x.fill(); }
          x.shadowBlur = 0; x.globalAlpha = .85; x.strokeStyle = '#fff1a8'; x.lineWidth = 1.2; x.stroke();
          x.globalAlpha = .9; x.fillStyle = '#ff3d6e'; x.beginPath(); x.arc(kx, ky - kr * .05, kr * .1, 0, 6.29); x.fill(); x.fillStyle = '#22e6ff'; x.beginPath(); x.arc(kx - kr * .55, ky + kr * .12, kr * .07, 0, 6.29); x.fill(); x.fillStyle = '#3dffa2'; x.beginPath(); x.arc(kx + kr * .55, ky + kr * .12, kr * .07, 0, 6.29); x.fill();
          x.restore(); }
        // the pair, back to back, each looking outwards
        x.save(); x.globalAlpha = .35 + .15 * Math.sin(t * 2.4); x.strokeStyle = '#9fffd0'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, dy, r * 2.5, Math.PI, 0); x.stroke(); x.restore();
        [['#22e6ff', '#0b4a66', -1], ['#3dffa2', '#0a5a3a', 1]].forEach(([col, deep, s], k) => {
          const px = dx[k], py = dy + Math.sin(t * 2 + k) * r * .05;
          x.save(); x.shadowColor = col; x.shadowBlur = r; const g = x.createRadialGradient(px + s * r * .3, py - r * .4, r * .1, px, py, r); g.addColorStop(0, '#fff'); g.addColorStop(.35, col); g.addColorStop(1, deep); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 6.29); x.fill(); x.restore();
          for (const e of [.18, .58]) { const ex = px + s * r * e, ey = py - r * .1; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, r * .14, r * .18, 0, 0, 6.29); x.fill(); x.fillStyle = '#140c2c'; x.beginPath(); x.arc(ex + s * r * .05, ey, r * .075, 0, 6.29); x.fill(); }
        });
        break; }
      case 'bg_hc_singularity': {   // 2.7 «Трон затмения» — победа в «Хардкоре» (2 × 50 000): чёрное солнце с двойной короной, рогатый великан на троне, две половины горят в его глазах
        const beat = Math.pow(Math.max(0, Math.sin(t * 2.6)), 8), cx = w * .68, cy = h * .3, R = U * .17;
        x.fillStyle = lin([[0, '#120004'], [.55, '#3a0306'], [1, '#0a0002']]); x.fillRect(0, 0, w, h);
        for (const p of pbgPts('hct-st', 60, 241)) { x.globalAlpha = .15 + .5 * Math.abs(Math.sin(t * .7 + p.p)); x.fillStyle = '#ffd0c0'; x.fillRect(p.x * w, p.y * h * .55, 1.1, 1.1); } x.globalAlpha = 1;
        glow(cx, cy, R * 4, 'rgba(255,70,30,.55)');
        x.save(); x.globalCompositeOperation = 'lighter'; x.translate(cx, cy);
        for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283 + t * (ring ? -.12 : .18), L = R * (ring ? 2.4 : 1.7) * (1 + .15 * Math.sin(t * 3 + k) + beat * .25);
          x.globalAlpha = ring ? .35 : .55; x.strokeStyle = ring ? '#ffd27a' : '#ff2d1a'; x.lineWidth = ring ? 1.3 : 2.2; x.beginPath(); x.moveTo(Math.cos(a) * R * (ring ? 1.6 : 1.05), Math.sin(a) * R * (ring ? 1.6 : 1.05)); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.stroke(); }
        x.restore(); x.globalAlpha = 1;
        x.fillStyle = '#030001'; x.beginPath(); x.arc(cx, cy, R, 0, 6.29); x.fill(); x.strokeStyle = '#ffb040'; x.lineWidth = 2; x.shadowColor = '#ff2d1a'; x.shadowBlur = 18; x.beginPath(); x.arc(cx, cy, R, 0, 6.29); x.stroke(); x.shadowBlur = 0;
        // the giant on the throne
        const gx = cx, gy = h * .66, gr = U * .2; x.fillStyle = '#060001';
        x.beginPath(); x.moveTo(gx - gr * 1.9, h * .86); x.lineTo(gx - gr * 1.5, gy - gr * .1); x.lineTo(gx - gr * 1.2, gy - gr * .9); x.lineTo(gx - gr * .9, gy - gr * .1); x.lineTo(gx + gr * .9, gy - gr * .1); x.lineTo(gx + gr * 1.2, gy - gr * .9); x.lineTo(gx + gr * 1.5, gy - gr * .1); x.lineTo(gx + gr * 1.9, h * .86); x.fill();
        x.beginPath(); x.moveTo(gx - gr * .8, gy + gr * .4); x.quadraticCurveTo(gx - gr, gy - gr * .7, gx, gy - gr * .85); x.quadraticCurveTo(gx + gr, gy - gr * .7, gx + gr * .8, gy + gr * .4); x.fill();
        for (const s of [-1, 1]) { x.beginPath(); x.moveTo(gx + s * gr * .45, gy - gr * .6); x.quadraticCurveTo(gx + s * gr * 1.4, gy - gr * .8, gx + s * gr * 1.2, gy - gr * 1.5); x.quadraticCurveTo(gx + s * gr * 1.05, gy - gr * .95, gx + s * gr * .25, gy - gr * .35); x.fill(); }
        x.save(); x.globalCompositeOperation = 'lighter'; [['rgba(255,45,45,.95)', -1], ['rgba(255,154,61,.95)', 1]].forEach(([c, s]) => { glow(gx + s * gr * .3, gy - gr * .3, gr * (.22 + .12 * beat), c); glow(gx + s * gr * .3, gy - gr * .3, gr * .06, '#fff2c0'); }); x.restore();
        // the arena wall, lava cracks and embers
        const y0 = h * .86; x.fillStyle = '#090002'; x.fillRect(0, y0, w, h - y0);
        for (let k = 0; k < 11; k++) { const ax = w * (k / 10), aw = w * .07, br = k % 3 === 1; x.fillStyle = '#090002'; x.beginPath(); x.moveTo(ax - aw / 2, y0); x.lineTo(ax - aw / 2, y0 - h * (br ? .08 : .14)); x.arc(ax, y0 - h * (br ? .08 : .14), aw / 2, Math.PI, br ? Math.PI * 1.5 : 0); x.lineTo(ax + aw / 2, y0); x.fill();
          x.fillStyle = `rgba(255,40,30,${.1 + .2 * beat})`; x.fillRect(ax - aw * .3, y0 - h * .1, aw * .6, h * .1); }
        x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
        for (const p of pbgPts('hct-cr', 8, 243)) { const sx = p.x * w, sy = h * (.88 + p.y * .1); x.strokeStyle = `rgba(255,${90 + 80 * beat | 0},30,${.5 + .4 * beat})`; x.lineWidth = 1.2 + p.s * 1.6; x.shadowColor = '#ff4010'; x.shadowBlur = 8; x.beginPath(); x.moveTo(sx, sy); let qx = sx, qy = sy; for (let i = 0; i < 5; i++) { qx += Math.sin(p.p * 7 + i * 1.9) * w * .035 + w * .01; qy += Math.cos(p.p * 3 + i * 1.3) * h * .012; x.lineTo(qx, qy); } x.stroke(); }
        x.shadowBlur = 0; for (const p of pbgPts('hct-em', 70, 247)) { const yy = h - ((t * (20 + p.s * 40) + p.y * h) % h), xx = p.x * w + Math.sin(t + p.p) * 10; glow(xx, yy, 1.5 + p.q * 2.5, 'rgba(255,120,40,.9)', .4 + .5 * (yy / h)); }
        x.restore(); x.globalAlpha = 1;
        const vg = x.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(100,0,0,${.3 + .3 * beat})`); x.fillStyle = vg; x.fillRect(0, 0, w, h);
        break;
      }
      case 'bg_hc_arena': {   // «Хардкор» 75 000: a colosseum under a blood moon, chains, the red mist and the edges beating like a heart
        const beat = Math.pow(Math.max(0, Math.sin(t * 2.6)), 8);
        x.fillStyle = lin([[0, '#120104'], [.55, '#3a0408'], [1, '#120103']]); x.fillRect(0, 0, w, h);
        // I «Пробуждение»: a pale dusk moon; II «Кровавая луна»; III «Затмение ярости»: the moon goes black inside a burning corona
        if (f === 1) { glow(w * .7, h * .3, h * .42, 'rgba(255,150,90,.55)'); x.globalAlpha = 1; x.fillStyle = '#ffb08a'; x.beginPath(); x.arc(w * .7, h * .3, h * .11, 0, 6.29); x.fill(); }
        else { glow(w * .7, h * .3, h * (f === 3 ? .7 : .5), `rgba(255,${60 + 40 * beat | 0},40,.9)`); x.globalAlpha = 1;
          x.fillStyle = '#ff5a40'; x.beginPath(); x.arc(w * .7, h * .3, h * .13, 0, 6.29); x.fill(); }
        if (f === 3) { const mx = w * .7, my = h * .3, mr = h * .13;
          // the giant: a horned helm rising behind the arena, eyes burning with the heartbeat
          x.save(); x.fillStyle = '#060001'; x.beginPath(); const hx = w * .3, hy = h * .44, hr = h * .3;
          x.moveTo(hx - hr * .9, h * .7); x.quadraticCurveTo(hx - hr, hy - hr * .2, hx - hr * .35, hy - hr * .75); x.quadraticCurveTo(hx, hy - hr * .95, hx + hr * .35, hy - hr * .75); x.quadraticCurveTo(hx + hr, hy - hr * .2, hx + hr * .9, h * .7); x.fill();
          for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(hx + sd * hr * .45, hy - hr * .6); x.quadraticCurveTo(hx + sd * hr * 1.35, hy - hr * .8, hx + sd * hr * 1.2, hy - hr * 1.45); x.quadraticCurveTo(hx + sd * hr * 1.05, hy - hr * .95, hx + sd * hr * .3, hy - hr * .35); x.fill(); }
          x.globalCompositeOperation = 'lighter'; for (const sd of [-1, 1]) { glow(hx + sd * hr * .3, hy - hr * .25, hr * (.16 + .1 * beat), 'rgba(255,40,20,.95)'); glow(hx + sd * hr * .3, hy - hr * .25, hr * .05, '#fff2c0'); }
          x.restore();
          // the eclipse and its corona
          x.save(); x.globalCompositeOperation = 'lighter'; x.translate(mx, my);
          for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283 + t * .15, L = mr * (1.6 + .5 * Math.sin(t * 3 + k * 1.7) + beat * .6); x.globalAlpha = .45; x.strokeStyle = k % 2 ? '#ff3a1a' : '#ffb040'; x.lineWidth = 2; x.beginPath(); x.moveTo(Math.cos(a) * mr * 1.05, Math.sin(a) * mr * 1.05); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.stroke(); }
          x.restore(); x.globalAlpha = 1; x.fillStyle = '#050001'; x.beginPath(); x.arc(mx, my, mr * .96, 0, 6.29); x.fill();
          x.strokeStyle = `rgba(255,${120 + 100 * beat | 0},60,1)`; x.lineWidth = 2; x.shadowColor = '#ff3a1a'; x.shadowBlur = 16; x.beginPath(); x.arc(mx, my, mr, 0, 6.29); x.stroke(); x.shadowBlur = 0;
          // lightning from the eclipse into the arena, on the beat
          if (beat > .25) { x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#ffd0b0'; x.lineWidth = 1.6; x.shadowColor = '#ff3a1a'; x.shadowBlur = 12; x.globalAlpha = beat;
            const seed = Math.floor(t * 2.6 / 6.283); for (let b = 0; b < 2; b++) { let px = mx + (b ? mr : -mr) * .6, py = my + mr; x.beginPath(); x.moveTo(px, py);
              for (let i = 1; i < 7; i++) { const r = Math.sin(seed * 12.9 + i * 7.3 + b * 3.1) * 43758.5; px += (r - Math.floor(r) - .5) * w * .09 + (b ? 1 : -1) * w * .015; py += (h * .7 - my - mr) / 6; x.lineTo(px, py); } x.stroke(); } x.restore(); }
        }
        const gy = h * .7; x.fillStyle = '#0a0002'; x.fillRect(0, gy, w, h - gy);
        for (let k = 0; k < 9; k++) { const ax = w * (k / 8), aw = w * .09; x.fillStyle = '#0a0002'; x.beginPath(); x.moveTo(ax - aw / 2, gy); x.lineTo(ax - aw / 2, gy - h * .16); x.arc(ax, gy - h * .16, aw / 2, Math.PI, 0); x.lineTo(ax + aw / 2, gy); x.fill();
          x.fillStyle = `rgba(255,40,30,${.12 + .2 * beat})`; x.fillRect(ax - aw * .32, gy - h * .13, aw * .64, h * .13); }
        x.fillStyle = '#0a0002'; x.fillRect(0, gy - h * .26, w, h * .04);
        for (let m = 0; m < 3; m++) { x.globalAlpha = .25; x.fillStyle = '#ff2a2a'; const off = (t * 20 * (m + 1)) % w; x.beginPath(); for (let xx = -w; xx < w * 2; xx += 40) x.lineTo(xx + off - w, h * (.62 + m * .08) + Math.sin(xx / 90 + t + m) * 8); x.lineTo(w * 2, h); x.lineTo(-w, h); x.fill(); } x.globalAlpha = 1;
        if (f >= 2) for (let c = 0; c < 4; c++) { const cx = w * (.12 + c * .26), sw = Math.sin(t * 1.2 + c) * 12; x.strokeStyle = '#2a2a30'; x.lineWidth = 2.5; for (let k = 0; k < 9; k++) { x.beginPath(); x.ellipse(cx + sw * k / 9, k * h * .035, 3.5, 6, k % 2 ? 0 : 1.57, 0, 6.29); x.stroke(); } }
        const vg = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(120,0,0,${.35 + .35 * beat})`); x.fillStyle = vg; x.fillRect(0, 0, w, h);
        for (const p of pbgPts('hcm', f === 1 ? 20 : 40, 181)) { const yy = ((p.y - t * (.03 + p.s * .05)) % 1 + 1) % 1; x.globalAlpha = yy; x.fillStyle = '#ff3a2a'; x.fillRect(p.x * w, yy * h, 2, 2); } x.globalAlpha = 1;
        if (f === 3) {   // lava cracks in the arena floor and an ember storm
          x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
          for (const p of pbgPts('hcc', 7, 187)) { const sx = p.x * w, sy = h * (.74 + p.y * .22); x.strokeStyle = `rgba(255,${90 + 80 * beat | 0},30,${.55 + .4 * beat})`; x.lineWidth = 1.5 + p.s * 1.5; x.shadowColor = '#ff4010'; x.shadowBlur = 8;
            x.beginPath(); x.moveTo(sx, sy); let cx = sx, cy = sy; for (let i = 0; i < 4; i++) { cx += (Math.sin(p.p * 9 + i * 2.1)) * w * .05; cy += Math.cos(p.p * 5 + i) * h * .025; x.lineTo(cx, cy); } x.stroke(); }
          x.shadowBlur = 0; for (const p of pbgPts('hce', 60, 189)) { const yy = h - ((t * (25 + p.s * 45) + p.y * h) % h), xx = p.x * w + Math.sin(t * 1.3 + p.p * 6) * 14; glow(xx, yy, 2 + p.q * 3, 'rgba(255,120,40,.9)', .5 + .5 * (yy / h)); }
          x.restore(); x.globalAlpha = 1; }
        break;
      }
      case 'bg_duo_back': {   // «Спина к спине», 30 runs: two comets climb in a double spiral through falling crowns of beaten bosses
        x.fillStyle = lin([[0, '#03070f'], [.6, '#071c22'], [1, '#0b2a26']]); x.fillRect(0, 0, w, h); stars(f === 1 ? 40 : 70, 171, .8);
        const cx = w * .5, A = U * .32, turns = f === 1 ? 1.4 : 2.2;
        if (f === 3) {   // III «Сияние пары»: twin auroras over the sky, cyan and green, and a constellation of the pair
          x.save(); x.globalCompositeOperation = 'lighter';
          for (let k = 0; k < 2; k++) for (let i = 0; i < 46; i++) { const sv = i / 45, ax = sv * w, ay = h * (.2 + k * .1) + Math.sin(sv * 5 + t * .7 + k * 2) * h * .07, hh = h * (.18 + .08 * Math.sin(sv * 9 + t * 1.3 + k));
            const g = x.createLinearGradient(ax, ay - hh, ax, ay + hh * .3); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.7, k ? 'rgba(61,255,162,.16)' : 'rgba(34,230,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(ax, ay - hh, w / 45 + 1, hh * 1.3); }
          const C = [[.1, .14], [.18, .3], [.27, .2], [.73, .2], [.82, .3], [.9, .14]]; x.strokeStyle = 'rgba(200,255,240,.35)'; x.lineWidth = 1; x.beginPath(); C.forEach(([a, b], i) => { if (i === 3) x.moveTo(a * w, b * h); else i ? x.lineTo(a * w, b * h) : x.moveTo(a * w, b * h); }); x.stroke();
          C.forEach(([a, b], i) => glow(a * w, b * h, U * (.03 + .015 * Math.sin(t * 2 + i)), i < 3 ? 'rgba(34,230,255,.9)' : 'rgba(61,255,162,.9)'));
          x.restore(); }
        // the gate they come out of
        x.save(); x.globalCompositeOperation = 'lighter'; glow(cx, h * 1.02, U * .55, 'rgba(61,255,162,.35)');
        x.strokeStyle = 'rgba(61,255,162,.5)'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, h * .97, A * 1.2, U * .06, 0, 0, 6.29); x.stroke();
        if (f === 3) for (let k = 1; k <= 3; k++) { const q = (t * .35 + k / 3) % 1; x.globalAlpha = 1 - q; x.strokeStyle = k % 2 ? '#22e6ff' : '#3dffa2'; x.beginPath(); x.ellipse(cx, h * .97 - q * h * .2, A * (1.2 + q * .5), U * (.06 + q * .03), 0, 0, 6.29); x.stroke(); }
        x.restore(); x.globalAlpha = 1;
        // falling crowns
        for (const p of pbgPts('cr', f === 1 ? 4 : f === 3 ? 14 : 9, 173)) {
          const yy = ((t * (10 + p.s * 14) + p.y * h) % (h + 40)) - 20, xx = p.x * w + Math.sin(t * .8 + p.p * 6) * 10, sz = U * (.025 + p.q * .02), rot = Math.sin(t + p.p * 6) * .5;
          x.save(); x.translate(xx, yy); x.rotate(rot); x.globalAlpha = .35 + .4 * (1 - yy / h); x.fillStyle = '#ffd23f'; x.shadowColor = '#ffb02e'; x.shadowBlur = 8;
          x.beginPath(); x.moveTo(-sz, sz * .5); x.lineTo(-sz, -sz * .4); x.lineTo(-sz * .5, 0); x.lineTo(0, -sz * .6); x.lineTo(sz * .5, 0); x.lineTo(sz, -sz * .4); x.lineTo(sz, sz * .5); x.closePath(); x.fill(); x.restore();
        }
        x.globalAlpha = 1;
        // the double spiral: back parts first, then front parts, so the comets wind around each other
        const pts = [];
        for (let k = 0; k < 2; k++) for (let i = 0; i < 90; i++) {
          const sv = i / 89, ang = sv * turns * 6.283 - t * 1.4 + k * Math.PI, yy = h * (1.02 - sv * .86);
          pts.push({ k, i, sv, x: cx + Math.sin(ang) * A * (.55 + .45 * sv), y: yy, z: Math.cos(ang) });
        }
        pts.sort((a, b) => a.z - b.z);
        x.save(); x.globalCompositeOperation = 'lighter';
        for (const q of pts) {
          const pulse = Math.max(0, Math.sin((q.sv - t * .5) * 12)) ** 8, lit = Math.pow(q.sv, 3) * .7 + pulse * .5, r = U * (.006 + .01 * (q.z + 1) / 2) * (1 + lit * 2.2);
          glow(q.x, q.y, r * 3, q.k ? 'rgba(61,255,162,.75)' : 'rgba(34,230,255,.75)', .25 + .45 * (q.z + 1) / 2 + lit * .3);
        }
        x.restore();
        // the comet heads: where each trail is brightest
        for (let k = 0; k < 2; k++) {
          const sv = 1, ang = sv * turns * 6.283 - t * 1.4 + k * Math.PI;
          const hx = cx + Math.sin(ang) * A * (.55 + .45 * sv), hy = h * (1.02 - sv * .86), r = U * (.035 + .012 * Math.cos(ang));
          x.save(); x.globalCompositeOperation = 'lighter'; glow(hx, hy, r * 3.2, k ? 'rgba(61,255,162,.6)' : 'rgba(34,230,255,.6)'); glow(hx, hy, r, '#ffffff');
          if (f === 3) { x.globalAlpha = .7; x.strokeStyle = k ? 'rgba(61,255,162,.8)' : 'rgba(34,230,255,.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(hx - r * 4, hy); x.lineTo(hx + r * 4, hy); x.moveTo(hx, hy - r * 4); x.lineTo(hx, hy + r * 4); x.stroke(); }
          x.restore();
        }
        if (f >= 2) {   // where the two meet at the top: a ring bursts on every turn (II faint, III bright with a crown)
          const ty = h * .16, q = (t * .7) % 1; x.save(); x.globalCompositeOperation = 'lighter';
          for (let k = 0; k < (f === 3 ? 3 : 1); k++) { const qq = (q + k / 3) % 1; x.globalAlpha = (1 - qq) * (f === 3 ? .7 : .35); x.strokeStyle = k % 2 ? '#3dffa2' : '#22e6ff'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, ty, qq * U * .4, 0, 6.29); x.stroke(); }
          if (f === 3) { glow(cx, ty, U * .22, 'rgba(255,230,140,.5)'); const kr = U * .055; x.globalAlpha = 1; x.fillStyle = '#ffd23f'; x.shadowColor = '#ffb02e'; x.shadowBlur = 12; x.beginPath(); x.moveTo(cx - kr, ty + kr * .5); x.lineTo(cx - kr, ty - kr * .4); x.lineTo(cx - kr * .5, ty); x.lineTo(cx, ty - kr * .65); x.lineTo(cx + kr * .5, ty); x.lineTo(cx + kr, ty - kr * .4); x.lineTo(cx + kr, ty + kr * .5); x.closePath(); x.fill(); }
          x.restore(); x.globalAlpha = 1; }
        break; }
      case 'bg_nebula': {   // volumetric clouds, a ringed planet drifting past, dust
        x.fillStyle = lin([[0, '#06021a'], [1, '#12052c']]); x.fillRect(0, 0, w, h); stars(80, 11, 1.1);
        x.globalCompositeOperation = 'lighter';
        for (const p of pbgPts('nc', 26, 113)) { const cx = (p.x + Math.sin(t * .05 + p.p) * .04) * w, cy = (.15 + p.y * .8) * h + Math.cos(t * .07 + p.p) * 6;
          glow(cx, cy, U * (.18 + p.s * .3), ['rgba(255,79,216,.16)', 'rgba(34,230,255,.12)', 'rgba(123,61,255,.18)'][(p.q * 3) | 0]); }
        x.globalCompositeOperation = 'source-over';
        const px = w * (.78 - ((t * .006) % .2)), py = h * .42, pr = U * .2;
        x.fillStyle = lin([[0, '#3a1a7e'], [1, '#0a0420']], px - pr, py - pr, px + pr, py + pr); x.beginPath(); x.arc(px, py, pr, 0, 6.29); x.fill();
        x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,170,240,.55)'; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, pr, Math.PI * 1.1, Math.PI * 1.6); x.stroke();
        x.save(); x.translate(px, py); x.rotate(-.35); x.scale(1, .26); x.strokeStyle = 'rgba(160,220,255,.5)'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, pr * 1.75, 0, 6.29); x.stroke(); x.strokeStyle = 'rgba(255,79,216,.35)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, pr * 2.05, 0, 6.29); x.stroke(); x.restore();
        for (const p of pbgPts('nd', 30, 117)) { const xx = ((p.x * w + t * (6 + p.s * 10)) % (w + 10)) - 5, yy = p.y * h + Math.sin(t * .8 + p.p) * 5; glow(xx, yy, 2 + p.s * 2.5, 'rgba(200,220,255,.8)', .5 + .5 * Math.sin(t * 2 + p.p)); }
        break; }
      case 'bg_crystal': {   // a cave: stalactites above, glowing crystal clusters below, light shafts and dust
        x.fillStyle = lin([[0, '#03010d'], [.6, '#0c0428'], [1, '#160636']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) { const sx = w * (.3 + i * .22) + Math.sin(t * .2 + i) * 10; x.fillStyle = lin([[0, 'rgba(160,220,255,.13)'], [1, 'rgba(160,220,255,0)']], sx, 0, sx + 40, h);
          x.beginPath(); x.moveTo(sx - 8, 0); x.lineTo(sx + 14, 0); x.lineTo(sx + 70, h); x.lineTo(sx + 20, h); x.closePath(); x.fill(); }
        x.globalCompositeOperation = 'source-over'; x.fillStyle = '#05020f';
        x.beginPath(); x.moveTo(0, 0); for (const p of pbgPts('ct', 16, 121)) { const xx = p.x * w; x.lineTo(xx - 8 - p.s * 8, 0); x.lineTo(xx, h * (.08 + p.q * .22)); x.lineTo(xx + 8 + p.s * 8, 0); } x.lineTo(w, 0); x.fill();
        const cluster = (bx, by, sc, c1, c2, ph) => { const pul = .65 + .35 * Math.sin(t * 1.4 + ph);
          x.globalCompositeOperation = 'lighter'; glow(bx, by - sc * .4, sc * 1.6, c2.replace('A', (.35 * pul).toFixed(2))); x.globalCompositeOperation = 'source-over';
          [[-.5, .55, -.35], [-.2, .9, -.12], [.05, 1.2, .02], [.3, .75, .25], [.55, .5, .4]].forEach(([dx, hk, lean]) => { const cx = bx + dx * sc, ch = sc * hk, cw = sc * .18;
            x.save(); x.translate(cx, by); x.rotate(lean); x.beginPath(); x.moveTo(-cw, 0); x.lineTo(-cw * .8, -ch * .78); x.lineTo(0, -ch); x.lineTo(cw * .8, -ch * .78); x.lineTo(cw, 0); x.closePath();
            x.fillStyle = lin([[0, c1], [1, 'rgba(20,6,50,.85)']], 0, -ch, 0, 0); x.fill(); x.strokeStyle = `rgba(230,245,255,${.5 + .4 * pul})`; x.lineWidth = 1; x.stroke();
            x.beginPath(); x.moveTo(0, -ch); x.lineTo(0, 0); x.strokeStyle = 'rgba(255,255,255,.25)'; x.stroke(); x.restore(); }); };
        cluster(w * .12, h + 2, U * .34, 'rgba(34,230,255,.95)', 'rgba(34,230,255,A)', 0); cluster(w * .86, h + 2, U * .42, 'rgba(178,107,255,.95)', 'rgba(178,107,255,A)', 2); cluster(w * .6, h + 2, U * .22, 'rgba(255,79,216,.9)', 'rgba(255,79,216,A)', 4);
        x.globalCompositeOperation = 'lighter';
        for (const p of pbgPts('cd', 34, 127)) { const yy = h - ((t * (5 + p.s * 8) + p.y * h) % h), xx = p.x * w + Math.sin(t * .6 + p.p) * 8; glow(xx, yy, 1.5 + p.s * 2.5, p.q > .5 ? 'rgba(160,240,255,.9)' : 'rgba(220,180,255,.9)', .4 + .6 * Math.abs(Math.sin(t + p.p))); }
        break; }
      case 'bg_wisteria': {   // hanging violet clusters, petals
        x.fillStyle = lin([[0, '#12041f'], [1, '#07020f']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter'; glow(w * .7, h * .6, U, 'rgba(178,107,255,.2)'); x.globalCompositeOperation = 'source-over';
        x.strokeStyle = '#1e0a2a'; x.lineWidth = 5; x.beginPath(); x.moveTo(-10, h * .06); x.bezierCurveTo(w * .3, h * .16, w * .6, -h * .02, w + 10, h * .1); x.stroke();
        for (const p of pbgPts('ws', 16, 131)) { const bx = (.05 + p.x * .9) * w, by = h * (.06 + .05 * Math.sin(p.x * 6)), len = h * (.3 + p.q * .45), sway = Math.sin(t * .9 + p.p) * 6;
          x.globalCompositeOperation = 'lighter'; glow(bx + sway * .5, by + len * .45, len * .55, 'rgba(178,107,255,.16)'); x.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 70; i++) { const k = i / 69, spread = (1 - k * .8) * U * .07, yy = by + k * len + Math.sin(i * 12.9) * 2, xx = bx + sway * k + Math.sin(i * 7.3 + p.p) * spread;
            const c = k < .45 ? [150, 110, 255] : k < .8 ? [200, 130, 255] : [255, 170, 235];
            x.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${.55 + .4 * Math.sin(i * 3.1 + t * 1.2) ** 2})`; x.beginPath(); x.ellipse(xx, yy, 3.4 * (1 - k * .4), 2.2 * (1 - k * .4), Math.sin(i) * .8, 0, 6.29); x.fill(); } }
        for (const p of pbgPts('wp', 28, 137)) { const per = 7 + p.s * 5, ph = ((t + p.p * 2) % per) / per, px = p.x * w + Math.sin(t * 1.1 + p.p) * 16, py = ph * (h + 20) - 10;
          x.save(); x.translate(px, py); x.rotate(t * (1 + p.q) + p.p); x.fillStyle = p.q > .5 ? 'rgba(220,170,255,.85)' : 'rgba(255,190,240,.75)'; x.beginPath(); x.ellipse(0, 0, 3.6, 2, 0, 0, 6.29); x.fill(); x.restore(); }
        break; }
      case 'bg_maple': {   // glowing maple leaves falling over a dusk sky
        x.fillStyle = lin([[0, '#1a0620'], [.7, '#3a0c1a'], [1, '#120208']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter'; glow(w * .75, h * .95, U * 1.1, 'rgba(255,106,0,.28)'); glow(w * .2, h * .2, U * .7, 'rgba(255,79,216,.15)'); x.globalCompositeOperation = 'source-over';
        x.fillStyle = '#0d0206'; x.beginPath(); x.moveTo(0, h); for (let xx = 0; xx <= w; xx += 14) x.lineTo(xx, h - 10 - Math.abs(Math.sin(xx * .021)) * 26 - Math.abs(Math.sin(xx * .07)) * 8); x.lineTo(w, h); x.fill();
        const LOBES = [[0, 1], [.35, .42], [.62, .92], [.95, .38], [1.25, .75], [1.6, .3]];   // angle from the top, radius
        const leaf = (s) => { x.beginPath(); x.moveTo(0, s * .25);
          for (const sg of [-1, 1]) for (const [a, r] of (sg < 0 ? LOBES : [...LOBES].reverse())) { const ang = -Math.PI / 2 + sg * a; x.lineTo(Math.cos(ang) * s * r, Math.sin(ang) * s * r + s * .1); }
          x.closePath(); };
        for (const p of pbgPts('ml', 30, 139)) { const per = 7 + p.s * 6, ph = ((t + p.p * 3) % per) / per, px = (p.x * 1.2 - .1) * w + Math.sin(t * .9 + p.p) * 22 - ph * 30, py = ph * (h + 30) - 15, sz = 7 + p.q * 7;
          const col = ['#ff6a00', '#ff3d6e', '#ffd23f', '#ff4fd8'][(p.s * 4) | 0];
          x.save(); x.translate(px, py); x.rotate(Math.sin(t * 1.5 + p.p) * .9 + p.p); x.shadowColor = col; x.shadowBlur = 12; x.fillStyle = col; x.globalAlpha = .92; leaf(sz); x.fill();
          x.shadowBlur = 0; x.strokeStyle = 'rgba(40,0,10,.55)'; x.lineWidth = .8; x.beginPath(); x.moveTo(0, sz * .5); x.lineTo(0, -sz * .8); x.moveTo(0, 0); x.lineTo(sz * .6, -sz * .45); x.moveTo(0, 0); x.lineTo(-sz * .6, -sz * .45); x.stroke(); x.restore(); }
        x.globalAlpha = 1; break; }
      case 'bg_lotus': {   // still water, lotuses, rings spreading
        x.fillStyle = lin([[0, '#020a18'], [.5, '#06152a'], [1, '#020611']]); x.fillRect(0, 0, w, h); stars(40, 141, .6);
        x.globalCompositeOperation = 'lighter'; glow(w * .8, h * .18, U * .25, 'rgba(220,240,255,.6)'); glow(w * .8, h * .18, U * .7, 'rgba(120,180,255,.15)');
        for (let i = 0; i < 6; i++) { const yy = h * (.55 + i * .08); x.fillStyle = `rgba(200,230,255,${.06 + .04 * Math.sin(t * 1.3 + i)})`; x.fillRect(w * .8 - 20 - i * 6 + Math.sin(t + i) * 4, yy, 40 + i * 12, 1.5); }
        for (const p of pbgPts('lr', 6, 149)) { const per = 3.5 + p.s * 2, ph = ((t + p.p) % per) / per, cx = (.35 + p.x * .6) * w, cy = (.6 + p.y * .35) * h;
          x.strokeStyle = `rgba(120,230,255,${.5 * (1 - ph)})`; x.lineWidth = 1.2; x.beginPath(); x.ellipse(cx, cy, 6 + ph * 40, (6 + ph * 40) * .28, 0, 0, 6.29); x.stroke(); }
        x.globalCompositeOperation = 'source-over';
        const lotus = (cx, cy, s, c, ph) => { const pul = .7 + .3 * Math.sin(t * 1.2 + ph);
          x.fillStyle = '#062a22'; x.beginPath(); x.ellipse(cx, cy + s * .25, s * 1.5, s * .38, 0, 0, 6.29); x.fill();
          x.globalCompositeOperation = 'lighter'; glow(cx, cy - s * .2, s * 2.2, c.replace('A', (.35 * pul).toFixed(2))); x.globalCompositeOperation = 'source-over';
          for (let i = -3; i <= 3; i++) { x.save(); x.translate(cx, cy); x.rotate(i * .32); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * .38, -s * .55, 0, -s * (1.05 - Math.abs(i) * .1)); x.quadraticCurveTo(-s * .38, -s * .55, 0, 0);
            x.fillStyle = lin([[0, 'rgba(255,230,250,.95)'], [1, c.replace('A', '.9')]], 0, -s, 0, 0); x.fill(); x.restore(); } };
        lotus(w * .62, h * .84, U * .26, 'rgba(255,79,216,A)', 0); lotus(w * .88, h * .74, U * .18, 'rgba(178,107,255,A)', 2); lotus(w * .4, h * .93, U * .14, 'rgba(255,140,200,A)', 4);
        x.globalCompositeOperation = 'lighter'; for (const p of pbgPts('lf', 14, 151)) { const xx = p.x * w + Math.sin(t * .7 + p.p) * 10, yy = h * (.35 + p.y * .4) + Math.cos(t * .9 + p.p) * 6; glow(xx, yy, 3, 'rgba(190,255,120,.9)', .3 + .7 * Math.abs(Math.sin(t * 1.5 + p.p))); }
        break; }
      case 'bg_fireflies': {   // a forest of silhouettes, fireflies, fog
        x.fillStyle = lin([[0, '#020d10'], [1, '#04140e']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter'; glow(w * .5, h * .9, U * 1.1, 'rgba(61,255,162,.12)'); x.globalCompositeOperation = 'source-over';
        for (const [layer, col] of [[0, '#0d3a2a'], [1, '#05190f']]) for (const p of pbgPts('ft' + layer, 11, 157 + layer)) {
          const tx = p.x * w, th = h * (.75 + p.q * .4) * (layer ? 1 : .85), tw = 4 + p.s * 5 + layer * 3; x.fillStyle = col; x.fillRect(tx - tw / 2, h - th * .5, tw, th * .5); x.shadowColor = layer ? 'rgba(61,255,162,.35)' : 'rgba(0,0,0,0)'; x.shadowBlur = layer ? 6 : 0;
          for (let k = 0; k < 6; k++) { const yy = h - th + k * th * .1, ww = (th * .07) * (1 + k * .55); x.beginPath(); x.moveTo(tx, yy - th * .08); x.lineTo(tx + ww, yy + th * .1); x.lineTo(tx - ww, yy + th * .1); x.closePath(); x.fill(); } x.shadowBlur = 0; }
        x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) { x.fillStyle = lin([[0, 'rgba(140,255,200,0)'], [.5, 'rgba(140,255,200,.06)'], [1, 'rgba(140,255,200,0)']], 0, h * (.6 + i * .12) - 16, 0, h * (.6 + i * .12) + 16); x.fillRect(0, h * (.6 + i * .12) - 16, w, 32); }
        for (const p of pbgPts('ff', 46, 163)) { const xx = p.x * w + Math.sin(t * (.4 + p.s * .5) + p.p) * 24, yy = p.y * h + Math.cos(t * (.3 + p.q * .4) + p.p * 2) * 16, a = Math.max(0, Math.sin(t * (1 + p.s) + p.p * 3));
          glow(xx, yy, 5 + p.s * 4, 'rgba(198,255,61,.9)', a); x.fillStyle = `rgba(240,255,200,${a})`; x.fillRect(xx - .8, yy - .8, 1.6, 1.6); }
        break; }
      case 'bg_bamboo': {   // swaying bamboo stalks, leaves and a misty moon
        x.fillStyle = lin([[0, '#03140f'], [1, '#010806']]); x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'lighter'; glow(w * .72, h * .3, U * .3, 'rgba(220,255,230,.45)'); glow(w * .72, h * .3, U * .9, 'rgba(61,255,162,.12)'); x.globalCompositeOperation = 'source-over';
        for (const [layer, col, joint] of [[0, '#0b3326', '#1a5a40'], [1, '#05190f', '#0e3a24']]) for (const p of pbgPts('bb' + layer, 8, 167 + layer)) {
          const bx = p.x * w, sw = Math.sin(t * .7 + p.p) * (6 + layer * 4), bw = 5 + p.s * 4 + layer * 3;
          x.strokeStyle = col; x.lineWidth = bw; x.lineCap = 'butt'; x.beginPath(); x.moveTo(bx, h + 5); x.quadraticCurveTo(bx + sw * .4, h * .5, bx + sw, -5); x.stroke();
          x.strokeStyle = joint; x.lineWidth = 2.2; for (let k = 1; k < 7; k++) { const u = k / 7, jx = 2 * (1 - u) * u * (bx + sw * .4) + u * u * (bx + sw) + (1 - u) * (1 - u) * bx, jy = (1 - u) * (1 - u) * (h + 5) + 2 * (1 - u) * u * h * .5 + u * u * -5; x.beginPath(); x.moveTo(jx - bw / 2 - 1, jy); x.lineTo(jx + bw / 2 + 1, jy); x.stroke(); }
          if (layer) for (let k = 0; k < 3; k++) { const jy = h * (.2 + k * .25 + p.q * .1), jx = bx + sw * (1 - jy / h); x.save(); x.translate(jx, jy); x.rotate((k % 2 ? .6 : -.6) + Math.sin(t + p.p + k) * .1); x.fillStyle = '#0e3a24'; x.beginPath(); x.ellipse(k % 2 ? 14 : -14, 0, 16, 3.2, 0, 0, 6.29); x.fill(); x.restore(); } }
        x.globalCompositeOperation = 'lighter';
        for (const p of pbgPts('bl', 20, 173)) { const per = 8 + p.s * 5, ph = ((t + p.p * 2) % per) / per, px = p.x * w + Math.sin(t + p.p) * 18 + ph * 30, py = ph * (h + 20) - 10;
          x.save(); x.translate(px, py); x.rotate(t * (.8 + p.q) + p.p); x.fillStyle = 'rgba(120,255,180,.7)'; x.beginPath(); x.ellipse(0, 0, 6, 1.6, 0, 0, 6.29); x.fill(); x.restore(); }
        break; }
      default: {   // bg_base «Ночная сетка»: neon mountains on the horizon, a grid floor, falling sparks
        x.fillStyle = lin([[0, '#07041a'], [.45, '#1a0838'], [.46, '#0b0824'], [1, '#05040f']]); x.fillRect(0, 0, w, h); stars(50, 5, .7, '#c9d8ff');
        const hz = h * .46; x.globalCompositeOperation = 'lighter'; glow(w * .55, hz, U * 1.1, 'rgba(255,79,216,.22)'); glow(w * .3, h * .2, U * .4, 'rgba(34,230,255,.12)'); x.globalCompositeOperation = 'source-over';
        for (const [k, col, line] of [[0, '#140a33', 'rgba(178,107,255,.7)'], [1, '#0c0626', 'rgba(255,79,216,.85)']]) {
          x.beginPath(); x.moveTo(0, hz); let i = 0; for (let xx = 0; xx <= w + 30; xx += 30 + k * 12, i++) x.lineTo(xx, hz - (k ? 10 : 22) - Math.abs(Math.sin(xx * (.013 + k * .01) + k * 2)) * (k ? 26 : 44)); x.lineTo(w, hz); x.closePath();
          x.fillStyle = col; x.fill(); x.strokeStyle = line; x.lineWidth = 1.2; x.shadowColor = line; x.shadowBlur = 8; x.stroke(); x.shadowBlur = 0; }
        x.strokeStyle = 'rgba(140,100,255,.35)'; x.lineWidth = 1;
        for (let i = -16; i <= 16; i++) { x.beginPath(); x.moveTo(w / 2 + i * w * .025, hz); x.lineTo(w / 2 + i * w * .2, h); x.stroke(); }
        for (let i = 0; i < 9; i++) { const k = ((i + (t * .22) % 1) / 9) ** 2, yy = hz + k * (h - hz); x.globalAlpha = k * .9; x.strokeStyle = 'rgba(34,230,255,.8)'; x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); } x.globalAlpha = 1;
        x.globalCompositeOperation = 'lighter';
        for (const p of pbgPts('bs', 24, 179)) { const per = 6 + p.s * 6, ph = ((t + p.p * 2) % per) / per, px = p.x * w + Math.sin(t * .8 + p.p) * 12, py = ph * (h + 10) - 5; glow(px, py, 2.5 + p.q * 2, p.q > .5 ? 'rgba(255,140,230,.9)' : 'rgba(120,230,255,.9)', 1 - ph * .6); }
      }
    }
    x.restore();
    // vignette keeps the text readable on any background
    const v = x.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(5,4,15,.55)'); v.addColorStop(.55, 'rgba(5,4,15,.15)'); v.addColorStop(1, 'rgba(5,4,15,0)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  }
  // static thumbnails (lists, mini cards): rendered once per size and cached
  const pbgThumbCache = {};
  function pbgThumb(id, w = 160, h = 90) {
    const k = id + w + 'x' + h; if (pbgThumbCache[k]) return pbgThumbCache[k];
    const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const x = cv.getContext('2d'); x.scale(2, 2);
    pbgDraw(x, w, h, id, 3.3); return (pbgThumbCache[k] = cv.toDataURL('image/jpeg', .82));
  }
  // live canvases: one loop for all visible cards, ~30 fps, stops by itself when none is visible
  const pbgLive = new Set(); let pbgRaf = 0, pbgLast = 0;
  function pbgLoop(now) {
    pbgRaf = 0;
    for (const cv of [...pbgLive]) if (!cv.isConnected) pbgLive.delete(cv);
    const vis = [...pbgLive].filter(cv => cv.offsetParent !== null);
    if (!pbgLive.size) return;
    pbgRaf = requestAnimationFrame(pbgLoop);
    if (now - pbgLast < 33 || !vis.length) return; pbgLast = now;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const cv of vis) {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) continue;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }   // 2.7: the height too — the profile strip opens into the full card
      const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); pbgDraw(x, w, h, cv.dataset.pbg, (save.settings.quality === 'low' && cv.dataset.pbg !== 'bg_hc_singularity' ? 3.3 : now / 1000));
    }
  }
  // 2.8 premium skins: the product card's own backdrop (shop card + item window only, not a profile background).
  // Calm and dark in the middle where the skin stands, the setting's details at the edges; light animation.
  function premCardBg(x, w, h, id, t) {
    const U = Math.min(w, h), cx = w / 2;
    const lin = (stops, y0 = 0, y1 = h) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
    const glow = (gx, gy, r, col, a = 1) => { const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(gx - r, gy - r, r * 2, r * 2); x.globalAlpha = 1; };
    const stars = (n, seed, col = '#ffffff') => { for (const p of pbgPts('pc' + seed, n, seed)) { x.globalAlpha = .2 + .7 * Math.abs(Math.sin(t * (.5 + p.q) + p.p)); x.fillStyle = col; const r = U * (p.s < .9 ? .005 : .01); x.fillRect(p.x * w, p.y * h * .7, r, r); } x.globalAlpha = 1; };
    const petals = (n, seed, cols) => { for (const p of pbgPts('pp' + seed, n, seed)) { const k = (p.p / 6.28 + t * (.05 + p.q * .05)) % 1, px = ((p.x + k * .35) % 1) * w + Math.sin(t + p.p) * U * .04, py = k * h, r = U * (.011 + p.s * .01);
      x.save(); x.translate(px, py); x.rotate(t * (1 + p.q) + p.p); x.scale(1, Math.abs(Math.sin(t * 2 + p.p)) * .7 + .3); x.globalAlpha = .9; petal(0, 0, r * 1.7, 0, cols[(p.s * cols.length) | 0]); x.restore(); } x.globalAlpha = 1; };
    // a sakura petal: rounded, with a notch at the tip, darker toward the base
    function petal(px, py, r, rot, col) { x.save(); x.translate(px, py); x.rotate(rot); const g = x.createLinearGradient(0, 0, r, 0); g.addColorStop(0, '#d9507e'); g.addColorStop(.35, col); g.addColorStop(1, '#fff4f8'); x.fillStyle = g;
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * .3, -r * .5, r * .95, -r * .55, r, -r * .12); x.lineTo(r * .86, 0); x.lineTo(r, r * .12); x.bezierCurveTo(r * .95, r * .55, r * .3, r * .5, 0, 0); x.fill(); x.restore(); }
    // a blossom: five petals around a dark-pink heart with stamens
    function blossom(px, py, r, rot, col, a) { x.globalAlpha = a; for (let i = 0; i < 5; i++) petal(px, py, r, rot + i * 1.2566, col); x.fillStyle = '#b8285a'; x.beginPath(); x.arc(px, py, r * .22, 0, 7); x.fill();
      x.strokeStyle = '#ffe08a'; x.lineWidth = Math.max(1, r * .05); for (let i = 0; i < 6; i++) { const a2 = rot + i * 1.05; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * r * .42, py + Math.sin(a2) * r * .42); x.stroke(); } x.globalAlpha = 1; }
    // a branch: a tapering, slightly crooked limb with twigs; blossoms in clusters along it (far = small, pale, soft)
    function branch(x0, y0, x1, y1, bend, wd, seed, far) { const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12, j = Math.sin(k * 9 + seed) * wd * .4; pts.push([x0 + (x1 - x0) * k + bend[0] * Math.sin(k * Math.PI) + j, y0 + (y1 - y0) * k + bend[1] * Math.sin(k * Math.PI) + j * .5, wd * (1 - k * .8)]); }
      x.strokeStyle = far ? '#3a1828' : '#1c0a10'; x.lineCap = 'round'; for (let i = 0; i < 12; i++) { x.lineWidth = pts[i][2]; x.beginPath(); x.moveTo(pts[i][0], pts[i][1]); x.lineTo(pts[i + 1][0], pts[i + 1][1]); x.stroke(); }
      const tw = []; for (const p of pbgPts('pctw' + seed, 6, seed)) { const a = pts[2 + ((p.x * 9) | 0)], l = U * (.06 + p.s * .08), an = (p.q - .5) * 2.4 + Math.atan2(y1 - y0, x1 - x0); x.lineWidth = a[2] * .45; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[0] + Math.cos(an) * l, a[1] + Math.sin(an) * l); x.stroke(); tw.push([a[0] + Math.cos(an) * l, a[1] + Math.sin(an) * l]); }
      [...pts.slice(3).filter((_, i) => i % 2 === 0), ...tw].forEach(([bx, by], ci) => { for (const p of pbgPts('pcfl' + seed + '_' + ci, 5, seed + ci * 7)) { const r = U * (far ? .016 : .028) * (.7 + p.s * .5); blossom(bx + (p.x - .5) * U * .08, by + (p.y - .5) * U * .07, r, p.p, p.q > .5 ? '#ffc2da' : '#ff9cc4', far ? .5 : .95); } }); }
    const torii = (tx, base, tw, th, fill, edge) => { x.fillStyle = fill; x.fillRect(tx - tw * .38, base - th, tw * .08, th); x.fillRect(tx + tw * .3, base - th, tw * .08, th);
      x.beginPath(); x.moveTo(tx - tw * .58, base - th - U * .02); x.quadraticCurveTo(tx, base - th + U * .03, tx + tw * .58, base - th - U * .02); x.lineTo(tx + tw * .52, base - th + U * .035); x.quadraticCurveTo(tx, base - th + U * .07, tx - tw * .52, base - th + U * .035); x.fill();
      x.fillRect(tx - tw * .46, base - th * .78, tw * .92, U * .03); if (edge) { x.shadowColor = edge; x.shadowBlur = U * .05; x.strokeStyle = edge; x.lineWidth = U * .008; x.beginPath(); x.moveTo(tx - tw * .58, base - th - U * .02); x.quadraticCurveTo(tx, base - th + U * .03, tx + tw * .58, base - th - U * .02); x.stroke(); x.shadowBlur = 0; } };
    const pagoda = (px, base, s, fill) => { x.fillStyle = fill; for (let i = 0; i < 4; i++) { const yy = base - i * s * .34, ww = s * (.62 - i * .1); x.fillRect(px - ww * .32, yy - s * .26, ww * .64, s * .26); x.beginPath(); x.moveTo(px - ww * .62, yy - s * .22); x.quadraticCurveTo(px, yy - s * .38, px + ww * .62, yy - s * .22); x.lineTo(px + ww * .5, yy - s * .3); x.lineTo(px - ww * .5, yy - s * .3); x.fill(); }
      x.fillRect(px - s * .015, base - s * 1.62, s * .03, s * .3); };
    x.save();
    switch (id) {
      case 'pr_dragon': {   // northern lights over snowy peaks, snow falling
        x.fillStyle = lin([[0, '#020818'], [.6, '#0a1c3a'], [1, '#122a4a']]); x.fillRect(0, 0, w, h); stars(40, 3);
        for (let b = 0; b < 3; b++) { x.save(); x.globalCompositeOperation = 'lighter'; const col = ['rgba(61,255,180,', 'rgba(77,155,255,', 'rgba(180,120,255,'][b];
          for (let i = 0; i < 40; i++) { const u = i / 39, xx = u * w, yy = h * (.18 + b * .07) + Math.sin(u * 5 + t * .6 + b * 2) * h * .06, hh = h * (.16 + .08 * Math.sin(u * 9 + t + b));
            const g = x.createLinearGradient(0, yy - hh, 0, yy + hh * .2); g.addColorStop(0, col + '0)'); g.addColorStop(.7, col + (.16 + .1 * Math.sin(t * 1.3 + u * 7)) + ')'); g.addColorStop(1, col + '0)'); x.fillStyle = g; x.fillRect(xx, yy - hh, w / 39 + 1, hh * 1.2); } x.restore(); }
        x.fillStyle = '#1a3358'; x.beginPath(); x.moveTo(0, h); [[0, .72], [.14, .56], [.26, .7], [.4, .6], [.52, .74], [.68, .52], [.82, .66], [1, .58]].forEach(([a, b]) => x.lineTo(a * w, b * h)); x.lineTo(w, h); x.fill();
        x.fillStyle = '#d8ecff'; [[.14, .56], [.4, .6], [.68, .52], [1, .58]].forEach(([a, b]) => { x.beginPath(); x.moveTo(a * w, b * h); x.lineTo(a * w - U * .06, b * h + U * .06); x.lineTo(a * w + U * .06, b * h + U * .06); x.fill(); });
        x.fillStyle = '#0c1c34'; x.beginPath(); x.moveTo(0, h); [[0, .82], [.2, .76], [.38, .84], [.6, .78], [.8, .86], [1, .8]].forEach(([a, b]) => x.lineTo(a * w, b * h)); x.lineTo(w, h); x.fill();
        for (const p of pbgPts('pcsn', 40, 9)) { const yy = ((p.y + t * (.04 + p.q * .05)) % 1) * h, xx = (p.x * w + Math.sin(t + p.p) * U * .03); x.globalAlpha = .5 + p.s * .5; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(xx, yy, U * (.004 + p.s * .006), 0, 7); x.fill(); } x.globalAlpha = 1;
        break; }
      case 'pr_samurai': {   // a red moon (off-centre: the red mask must not sit on it), a pagoda silhouette, neon rain
        x.fillStyle = lin([[0, '#0a0208'], [.7, '#240610'], [1, '#0a0206']]); x.fillRect(0, 0, w, h);
        const mx = w * .25, my = h * .25, mr = U * .2; glow(mx, my, mr * 1.7, 'rgba(255,40,70,.35)'); x.fillStyle = lin([[0, '#ff5a5a'], [1, '#a80c24']], my - mr, my + mr); x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill();
        x.fillStyle = 'rgba(80,0,10,.35)'; [[-.3, -.2, .16], [.25, .15, .1], [.05, -.35, .07]].forEach(([a, b, r]) => { x.beginPath(); x.arc(mx + a * mr, my + b * mr, r * mr, 0, 7); x.fill(); });
        x.fillStyle = 'rgba(10,2,8,.85)'; x.fillRect(0, h * .55, w, U * .02);
        pagoda(w * .86, h * .88, U * .46, '#08020a');
        x.fillStyle = '#060106'; x.fillRect(0, h * .86, w, h);
        x.strokeStyle = 'rgba(255,45,85,.55)'; x.lineWidth = U * .004; for (const p of pbgPts('pcrn', 34, 13)) { const yy = ((p.y + t * (.6 + p.q * .4)) % 1) * h, xx = p.x * w; x.globalAlpha = .3 + p.s * .5; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx - U * .02, yy + U * (.06 + p.s * .05)); x.stroke(); } x.globalAlpha = 1;
        glow(cx, h * .55, U * .36, 'rgba(10,2,8,.75)');
        break; }
      case 'pr_akaoni': {   // a crimson blaze and smoke, flames licking up from below, sparks flying
        x.fillStyle = lin([[0, '#120202'], [.55, '#3a0806'], [1, '#7a1a06']]); x.fillRect(0, 0, w, h);
        for (const p of pbgPts('pcsm', 9, 17)) { const sx = ((p.x + t * .015 * (p.q + .5)) % 1.2 - .1) * w, sy = h * (.1 + p.y * .45); glow(sx, sy, U * (.18 + p.s * .14), 'rgba(40,8,8,.8)'); }
        x.save(); x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 16; i++) { const fx = (i + .5) / 16 * w, fh = h * (.22 + .12 * Math.sin(t * 3 + i * 1.7) + .06 * Math.sin(t * 7 + i)), fw = w / 16 * 1.6;
          const g = x.createLinearGradient(0, h, 0, h - fh); g.addColorStop(0, 'rgba(255,200,60,.75)'); g.addColorStop(.4, 'rgba(255,90,20,.5)'); g.addColorStop(1, 'rgba(255,40,10,0)'); x.fillStyle = g;
          x.beginPath(); x.moveTo(fx - fw / 2, h); x.quadraticCurveTo(fx - fw * .3 + Math.sin(t * 4 + i) * fw * .3, h - fh * .6, fx + Math.sin(t * 5 + i) * fw * .25, h - fh); x.quadraticCurveTo(fx + fw * .3, h - fh * .5, fx + fw / 2, h); x.fill(); }
        for (const p of pbgPts('pcsp', 30, 19)) { const k = (p.p / 6.28 + t * (.12 + p.q * .15)) % 1, xx = p.x * w + Math.sin(t * 2 + p.p) * U * .05, yy = h * (1 - k); x.globalAlpha = (1 - k) * .9; x.fillStyle = p.s > .5 ? '#ffd23f' : '#ff7a2a'; x.fillRect(xx, yy, U * .008, U * .008); } x.globalAlpha = 1; x.restore();
        glow(cx, h * .5, U * .34, 'rgba(18,2,2,.55)');
        break; }
      case 'pr_aooni': {   // blue mist over a night graveyard with stone lanterns; onibi wisps drift
        x.fillStyle = lin([[0, '#02040e'], [.6, '#071a36'], [1, '#03081a']]); x.fillRect(0, 0, w, h); stars(30, 23, '#bfe0ff');
        glow(w * .78, h * .16, U * .12, 'rgba(200,230,255,.5)'); x.fillStyle = '#dfefff'; x.beginPath(); x.arc(w * .78, h * .16, U * .06, 0, 7); x.fill();
        const lant = (lx, base, s, lit) => { x.fillStyle = '#0a1426'; x.fillRect(lx - s * .08, base - s * .5, s * .16, s * .5); x.fillRect(lx - s * .2, base - s * .05, s * .4, s * .05); x.fillRect(lx - s * .16, base - s * .72, s * .32, s * .22);
          x.beginPath(); x.moveTo(lx - s * .28, base - s * .72); x.lineTo(lx, base - s * .92); x.lineTo(lx + s * .28, base - s * .72); x.fill(); if (lit) { glow(lx, base - s * .61, s * .45, 'rgba(95,232,255,.55)', .6 + .4 * Math.sin(t * 6 + lx)); x.fillStyle = '#9ff4ff'; x.fillRect(lx - s * .08, base - s * .67, s * .16, s * .11); } };
        x.fillStyle = '#060e1e'; x.beginPath(); x.moveTo(0, h * .78); x.quadraticCurveTo(w * .5, h * .72, w, h * .8); x.lineTo(w, h); x.lineTo(0, h); x.fill();
        for (let i = 0; i < 5; i++) { const gx = w * (.06 + i * .22), gy = h * (.78 + (i % 2) * .03); x.fillStyle = '#0c182e'; x.fillRect(gx - U * .025, gy - U * .1, U * .05, U * .1); x.beginPath(); x.arc(gx, gy - U * .1, U * .025, Math.PI, 0); x.fill(); }   // grave stones
        lant(w * .12, h * .86, U * .32, true); lant(w * .88, h * .88, U * .28, true);
        for (let i = 0; i < 4; i++) { const yy = h * (.62 + i * .08), off = (t * (.03 + i * .01) + i * .3) % 1; for (let k = -1; k < 2; k++) glow((off + k) * w * 1.1, yy, U * .3, 'rgba(90,150,255,.12)'); }   // drifting mist
        for (let i = 0; i < 4; i++) { const a = t * .4 + i * 1.57, px = w * (.5 + Math.cos(a) * .4), py = h * (.35 + Math.sin(a * 1.3) * .2) - Math.abs(Math.sin(t * 2 + i)) * U * .03; glow(px, py, U * .1, 'rgba(61,139,255,.8)'); glow(px, py, U * .035, 'rgba(220,250,255,.95)'); }
        glow(cx, h * .5, U * .3, 'rgba(2,6,16,.5)');
        break; }
      case 'pr_hannya': {   // a night shrine: torii gate, stone path, sakura branches, falling petals
        x.fillStyle = lin([[0, '#06020c'], [.6, '#1e0820'], [1, '#0c0410']]); x.fillRect(0, 0, w, h); stars(26, 29, '#ffe0f0');
        glow(cx, h * .3, U * .45, 'rgba(255,90,140,.16)');
        torii(cx, h * .84, U * .9, U * .62, '#c8182e', '#ff6a8a');
        x.fillStyle = '#0a0408'; x.beginPath(); x.moveTo(0, h * .84); x.lineTo(w, h * .84); x.lineTo(w, h); x.lineTo(0, h); x.fill();
        x.fillStyle = '#1a0c14'; x.beginPath(); x.moveTo(cx - U * .1, h * .84); x.lineTo(cx + U * .1, h * .84); x.lineTo(cx + U * .3, h); x.lineTo(cx - U * .3, h); x.fill();   // the stone path
        const PC = premCardBg.cache || (premCardBg.cache = {}), key = 'sakura' + w + 'x' + h;   // the branches don't move: drawn once per size, then copied
        if (!PC[key]) { const oc = document.createElement('canvas'); oc.width = w; oc.height = h; const keep = x; x = oc.getContext('2d');
          branch(w * .55, -U * .02, w * .95, h * .2, [0, U * .05], U * .02, 41, 1); branch(w * .1, -U * .03, w * .42, h * .14, [0, U * .06], U * .018, 43, 1);   // far branches, pale and small
          branch(-U * .05, h * .1, w * .42, h * .2, [U * .02, -U * .08], U * .05, 31, 0); branch(w + U * .05, h * .06, w * .62, h * .3, [-U * .02, -U * .06], U * .045, 33, 0);   // near branches in full bloom
          x = keep; PC[key] = oc; }
        x.drawImage(PC[key], 0, 0);
        petals(26, 37, ['#ffb3d6', '#ffd0e6', '#ff8ab8']);
        glow(cx, h * .52, U * .3, 'rgba(10,3,10,.55)');
        break; }
    }
    x.restore();
  }
  function pbgMount(root) { root.querySelectorAll('canvas[data-pbg]').forEach(cv => pbgLive.add(cv)); if (!pbgRaf) pbgRaf = requestAnimationFrame(pbgLoop); }
  // ---- what a player shows to others ----
  const PB_BADGES = () => [{ id: 'legend', name: 'Легенда Капель', got: !!save.legendBadge }, { id: 'millionaire', name: 'Миллионер', got: !!(save.badges || {}).millionaire },
    ...PROMO_BADGES.map(b => ({ id: b.id, name: b.name, got: !!(save.badges || {})[b.id], promo: true })), ...SPECIAL.map(b => ({ id: b.id, name: b.name, got: !!(save.badges || {})[b.id], src: b.src })), ...EVO_BADGES.map(b => ({ id: b.id, name: b.name, got: (TEST_MODE && save.evoAll) || b.got(), src: b.src }))];
  function pbBadgeSVG(id) {
    if (!id) return '';
    if (id === 'legend') return legendBadgeSVG(true); if (id === 'millionaire') return millionBadgeSVG(true);
    if (id === 'hc100k') return hcBadgeSVG('c');
    if (EVO_BADGES.some(b => b.id === id)) return evoBadgeSVG(id);
    const pb = PROMO_BADGES.find(b => b.id === id); if (pb) return promoBadgeSVG(pb);
    const sb = SPECIAL.find(b => b.id === id); return sb ? specialBadgeSVG(sb, true) : '';
  }
  function myShowcase() {
    const pc = save.pc || {};
    return { bg: pc.bg || 'bg_base', bgf: PBG_EVO[pc.bg] ? pbgForm(pc.bg) : undefined, frame: save.frame || '', title: save.title || '', badge: pc.badge || '', skin: save.skin, lvl: playerLevel(),
      ps: (p => p && (p.s || p.n) ? { s: p.s, n: p.n } : undefined)(prestigeOf(save.xp)),
      shelf: ((save.pc || {}).shelf || []).map(id => [id, achTier(achById(id))]).filter(([, t]) => t > 0).slice(0, 3),
      act: (() => { try { return actPublic(); } catch (e) { return undefined; } })(),
      rc: (save.recaps || []).slice(-1)[0] || undefined,
      league: save.totals.maxLeague || 0, chaos: save.totals.chaosMax || 0, wins: (save.legend && save.legend.wins) || 0, best: save.bests.classic || 0, ach: save.ach.length };
  }
  const LG_NAMES = ['Бронза', 'Серебро', 'Золото', 'Платина', 'Алмаз', 'Неон'], LG_COLS = ['#cd7f32', '#c0c8e0', '#ffd23f', '#7fe8ff', '#b26bff', '#ff4fd8'];
  // the avatar: the player's drop (skin) inside the avatar frame, the showcased badge at the corner
  function pcAvatar(d, size = 84) {
    const k = SKINS.find(s => s.id === d.skin) || SKINS[0], fr = decorById(d.frame);
    return `<span class="pc-av" style="--sz:${size}px"><span class="pc-ring ${fr ? 'pc-ring1' : 'pc-ring0'}"${fr ? ` style="--a:${fr.a};--b:${fr.b}"` : ''}><span class="${swClass(k)} pc-skin" style="${swatch(k)}"></span><span class="pc-eyes"><i></i><i></i></span></span>` +
      `${fr ? frameOrnSVG(fr) : ''}${d.badge ? `<span class="pc-badge">${pbBadgeSVG(d.badge)}</span>` : ''}</span>`;
  }
  // a full card: animated background + avatar, nickname, title, league, level and three numbers
  // ===== 1.7.0: avatar frames — every frame has its own ornament (SVG, drawn around the avatar; 50 units = the avatar's radius) =====
  const FRAME_STYLE = { fr_cyan: 'line', fr_glow: 'glowrun', fr_shoulder: 'halves', fr_tempered: 'forge', fr_lv20: 'tech', fr_calendar: 'segments', fr_fire: 'flame', fr_lg3: 'shield', fr_sh1: 'petal', fr_sh2: 'petal',
    fr_cq1: 'glitch', fr_cq2: 'shards', fr_cq3: 'shards', fr_cq4: 'shards', fr_q1: 'stars', fr_q2: 'stars', fr_arsenal: 'gear', fr_finish: 'checker', fr_dark: 'thorns',
    fr_ps_orbit: 'psorbit', fr_rainbow: 'prism', fr_lg4: 'crystal', fr_lg5: 'crown', fr_cvet: 'void', fr_sing: 'orbit', fr_lv40: 'star', fr_legend: 'laurel', fr_star: 'starburst',
    fr_platinum: 'ornate', fr_modes: 'medal', fr_master: 'wings', fr_xarsenal: 'horizon', fr_beta: 'holo', fr_tester: 'lens', fr_creator: 'creatorA', fr_vet: 'pulse', fr_bday2026: 'bday',
    fr_cr_dial: 'crdial', fr_cr_roman: 'crroman', fr_cr_pend: 'crpend', fr_cr_gyro: 'crgyro', fr_cr_tourb: 'crtourb' };
  const FRAME_GLYPH = { glitch: '◈', halves: '⚭', forge: '♨', flame: '♨', shield: '◆', petal: '✿', shards: '◈', stars: '✦', gear: '⚙', checker: '⚑', thorns: '✶', prism: '✧', crystal: '◆', crown: '♛', void: '◉', orbit: '◌',
    star: '✦', laurel: '❦', starburst: '✺', ornate: '❖', medal: '✪', wings: '❮❯', horizon: '◎', holo: 'β', lens: '⌕', creator: '♛', creatorA: '♛', pulse: '✚', bday: '✦', crdial: '◷', crroman: 'Ⅻ', crpend: '⧖', crgyro: '⊛', crtourb: '⚙' };
  let foUid = 0;
  function frameOrnSVG(d) {
    if (!d) return '';
    const st = FRAME_STYLE[d.id] || 'line', a = d.a || '#22e6ff', b = d.b || '#ffffff', id = 'fo' + (++foUid), G = `url(#${id}g)`, R = Math.PI / 180;
    const P = (r, deg) => [(r * Math.cos((deg - 90) * R)).toFixed(2), (r * Math.sin((deg - 90) * R)).toFixed(2)];
    const ring = (r, w, s = G, o = 1, x = '') => `<circle r="${r}" fill="none" stroke="${s}" stroke-width="${w}" opacity="${o}" ${x}/>`;
    const arc = (r, d0, d1, w, s = G, o = 1) => { const [x0, y0] = P(r, d0), [x1, y1] = P(r, d1); return `<path d="M${x0},${y0} A${r},${r} 0 ${d1 - d0 > 180 ? 1 : 0},1 ${x1},${y1}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`; };
    const spin = (dur, inner, rev) => `<g>${inner}<animateTransform attributeName="transform" type="rotate" from="${rev ? 360 : 0}" to="${rev ? 0 : 360}" dur="${dur}s" repeatCount="indefinite"/></g>`;
    const blink = (dur, begin = 0, vals = '.25;1;.25') => `<animate attributeName="opacity" values="${vals}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>`;
    const at = (deg, r, inner, rot = true) => { const [x, y] = P(r, deg); return `<g transform="translate(${x},${y})${rot ? ` rotate(${deg})` : ''}">${inner}</g>`; };
    const star4 = (s, fill) => `<path d="M0,${-s} L${s * .22},${-s * .22} L${s},0 L${s * .22},${s * .22} L0,${s} L${-s * .22},${s * .22} L${-s},0 L${-s * .22},${-s * .22} Z" fill="${fill}"/>`;
    const gem = (w, h, fill = G) => `<path d="M0,${-h} L${w},0 L0,${h * .55} L${-w},0 Z" fill="${fill}" stroke="#fff" stroke-width=".8" stroke-opacity=".8"/><path d="M0,${-h} L0,${h * .55}" stroke="#fff" stroke-width=".6" opacity=".45"/>`;
    const n = (k, f) => Array.from({ length: k }, (_, i) => f(i, i * 360 / k)).join('');
    let o = '';
    switch (st) {
      // 2.8 (the cosmetics review)
      case 'glowrun': o = ring(52, 2.4) + n(24, (i, g) => { const [x, y] = P(57, g); return `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.3 : 2}" fill="${i % 2 ? a : b}">${blink(2.4, (i * .1).toFixed(1))}</circle>`; })
        + spin(2.6, arc(52, 0, 46, 8, '#fff', .28) + arc(52, 12, 46, 3.4, '#fff', .95) + at(46, 52, star4(4, '#fff'), false)); break;   // a highlight runs round the ring
      case 'glitch': { const jit = (vals, dur, inner) => `<g>${inner}<animateTransform attributeName="transform" type="translate" values="${vals}" dur="${dur}s" calcMode="discrete" repeatCount="indefinite"/></g>`;
        o = ring(51, 1.2, a, .6) + jit('0,0;0,0;0,0;3,-2;0,0;0,0;-2.5,1.5;0,0', 1.9, spin(16, n(7, (i, g) => arc(56 + (i % 2) * 2.5, g, g + 28 + (i % 3) * 7, 3, i % 2 ? a : b))))
          + jit('0,0;0,0;-3,0;0,0;0,0;2,2;0,0', 2.3, spin(11, n(5, (i, g) => arc(61, g + 20, g + 34, 1.6, b, .7)), true))
          + `<g opacity="0">${ring(56, 2.6, '#ff2d55', .8)}<animate attributeName="opacity" values="0;0;.9;0;0;0;.7;0" dur="1.9s" calcMode="discrete" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0,0;0,0;-4,1;0,0;0,0;0,0;4,-1;0,0" dur="1.9s" calcMode="discrete" repeatCount="indefinite"/></g>`
          + `<g opacity="0">${ring(56, 2.6, '#22e6ff', .8)}<animate attributeName="opacity" values="0;0;.9;0;0;0;.7;0" dur="1.9s" calcMode="discrete" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0,0;0,0;4,-1;0,0;0,0;0,0;-4,1;0,0" dur="1.9s" calcMode="discrete" repeatCount="indefinite"/></g>`; break; }   // pieces jerk and split into red / cyan
      case 'halves': { const sw = (dir, inner) => `<g>${inner}<animateTransform attributeName="transform" type="rotate" values="${-6 * dir};${6 * dir};${-6 * dir}" dur="3.4s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/></g>`;
        const half = (c, d0, r) => arc(r, d0, d0 + 200, 5.4, c) + at(d0, r, `<circle r="4" fill="${c}" stroke="#fff" stroke-width="1"/>`, false) + at(d0 + 200, r, `<circle r="4" fill="${c}" stroke="#fff" stroke-width="1"/>`, false);
        o = sw(1, half(a, -100, 52.5)) + sw(-1, half(b, 80, 56.5)) + sw(1, arc(52.5, -30, 20, 5.4, a)) + ring(49, .8, '#fff', .4); break; }   // two linked halves in the two colours, rocking against each other
      case 'forge': o = `<linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3d00"><animate attributeName="stop-color" values="#ff3d00;#ffb020;#ff3d00" dur="2.2s" repeatCount="indefinite"/></stop><stop offset=".5" stop-color="#fff2b0"><animate attributeName="stop-color" values="#fff2b0;#ff8a1a;#fff2b0" dur="2.2s" repeatCount="indefinite"/></stop><stop offset="1" stop-color="#ff5a00"/></linearGradient>`
        + `<circle r="54" fill="none" stroke="#ff6a00" stroke-width="12" opacity=".22">${blink(1.6, 0, '.12;.34;.12')}</circle>` + ring(54, 6, `url(#${id}t)`)
        + n(13, (i, g) => arc(54 + ((i * 7) % 3 - 1) * 1.6, g + (i * 11) % 17, g + (i * 11) % 17 + 5 + (i % 3) * 3, 1.6, '#3a1206', .65))
        + n(9, (i, g) => { const [x0, y0] = P(57, g + 13), [x1, y1] = P(72, g + 13 + (i % 2 ? 9 : -9)); return `<circle r="${i % 3 ? 1.1 : 1.6}" fill="${i % 2 ? '#ffd23f' : '#fff3c0'}" opacity="0"><animate attributeName="cx" values="${x0};${x1}" dur="1.3s" begin="${(i * .37).toFixed(2)}s" repeatCount="indefinite"/><animate attributeName="cy" values="${y0};${y1}" dur="1.3s" begin="${(i * .37).toFixed(2)}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1.3s" begin="${(i * .37).toFixed(2)}s" repeatCount="indefinite"/></circle>`; }); break;   // red-hot metal: scale on the ring, sparks fly off
      case 'line': o = ring(52, 2.6) + ring(57, 1, a, .35) + n(4, (i, g) => at(g, 55, `<path d="M0,-3 L0,3" stroke="${b}" stroke-width="1.6" stroke-linecap="round"/>`)); break;
      case 'dots': o = ring(52, 2.4) + n(24, (i, g) => { const [x, y] = P(57, g); return `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.3 : 2}" fill="${i % 2 ? a : b}">${blink(2.4, (i * .1).toFixed(1))}</circle>`; }); break;
      case 'tech': o = ring(51, 1.2, a, .7) + spin(24, n(6, (i, g) => arc(56, g + 4, g + 46, 3.2))) + n(36, (i, g) => at(g, 52.5, `<path d="M0,0 L0,${i % 3 ? -1.6 : -3.4}" stroke="${b}" stroke-width=".9"/>`)); break;
      case 'segments': o = ring(51, 1.2, a, .6) + n(12, (i, g) => arc(56, g + 3, g + 27, 4.2, i % 2 ? a : b, i % 3 ? .85 : 1)); break;
      case 'flame': o = spin(30, n(14, (i, g) => at(g, 50, `<path d="M-5,0 C-5,-7 -1,-9 0,${-(13 + (i % 3) * 4)} C1,-9 5,-7 5,0 Z" fill="url(#${id}f)">${blink(.8 + (i % 4) * .15, (i * .07).toFixed(2), '.55;1;.7;1;.55')}</path>`))) + ring(52, 3); break;
      case 'shield': o = ring(53, 4.4) + ring(49.5, .8, '#fff', .45) + ring(57.5, .8, a, .5) + n(4, (i, g) => at(g, 55, gem(4.2, 7, `url(#${id}w)`))); break;
      case 'petal': o = ring(52, 2.4) + spin(40, n(8, (i, g) => at(g, 58, `<ellipse rx="3.6" ry="7" fill="${i % 2 ? a : b}" opacity=".9"/><circle r="1.1" cy="-1" fill="#fff" opacity=".8"/>`))) + n(16, (i, g) => { const [x, y] = P(55, g + 11); return `<circle cx="${x}" cy="${y}" r=".9" fill="#fff" opacity=".6"/>`; }); break;
      case 'shards': o = ring(51, 1.2, a, .6) + spin(16, n(7, (i, g) => arc(56 + (i % 2) * 2.5, g, g + 28 + (i % 3) * 7, 3, i % 2 ? a : b))) + spin(11, n(5, (i, g) => arc(61, g + 20, g + 34, 1.6, b, .7)), true); break;
      case 'stars': o = ring(52.5, 2.6) + ring(57, .8, a, .4) + n(5, (i, g) => at(g, 57, `<g>${star4(4.5 + (i % 2) * 1.5, i % 2 ? a : '#fff')}${blink(1.8, (i * .35).toFixed(2), '.4;1;.4')}</g>`, false)); break;
      case 'gear': o = spin(20, `<path d="${n(16, (i, g) => { const pts = [[g - 6, 52], [g - 4, 59], [g + 4, 59], [g + 6, 52]].map(([dg, r]) => P(r, dg).join(',')); return (i ? 'L' : 'M') + pts.join(' L'); })} Z" fill="none" stroke="${G}" stroke-width="2.2" stroke-linejoin="round"/>`) + ring(49.5, 1, b, .6); break;
      case 'checker': o = spin(18, ring(54.3, 3, '#ffffff', 1, 'stroke-dasharray="5.69 5.69"') + ring(54.3, 3, '#14102a', 1, 'stroke-dasharray="5.69 5.69" stroke-dashoffset="5.69"') + ring(57.7, 3, '#14102a', 1, 'stroke-dasharray="6.04 6.04"') + ring(57.7, 3, '#ffffff', 1, 'stroke-dasharray="6.04 6.04" stroke-dashoffset="6.04"')) + ring(52, 1.4, b) + ring(60, 1.4, b) + at(0, 63, `<path d="M0,-2 L0,-12 L9,-9 L0,-6" fill="${b}" stroke="#fff" stroke-width=".6"/>`, false); break;
      case 'thorns': o = n(18, (i, g) => at(g, 51, `<path d="M-3.4,0 L0,${-(9 + (i % 2) * 5)} L3.4,0 Z" fill="#14002a" stroke="${a}" stroke-width="1"/>`)) + ring(52, 3, '#14002a') + ring(52, 1.2, a); break;
      case 'prism': o = spin(6, n(12, (i, g) => arc(54, g, g + 30, 5, `hsl(${i * 30},100%,62%)`))) + n(4, (i, g) => at(g + 45, 61, `<g>${star4(3.4, '#fff')}${blink(1.4, (i * .35).toFixed(2), '0;1;0')}</g>`, false)); break;
      case 'crystal': o = ring(53, 3.4) + ring(49.5, .8, '#fff', .4) + at(0, 55, gem(5, 17) + `<g transform="translate(-8,3) rotate(-18)">${gem(3.6, 11)}</g><g transform="translate(8,3) rotate(18)">${gem(3.6, 11)}</g>`, false)
        + n(2, (i, g) => at(90 + i * 180, 55, gem(3.8, 11), true)) + at(180, 55, gem(3, 7), true) + `<g>${at(0, 60, star4(3, '#fff'), false)}${blink(2.2, 0, '0;1;0')}</g>`; break;
      case 'crown': o = ring(53, 3.6) + ring(49, .9, '#fff', .45)
        + at(0, 57, `<path d="M-14,4 L-14,-8 L-7,-2 L0,-14 L7,-2 L14,-8 L14,4 Z" fill="${G}" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/><circle cy="-15.5" r="2.2" fill="#fff"/><circle cx="-14" cy="-9.5" r="1.6" fill="${b}"/><circle cx="14" cy="-9.5" r="1.6" fill="${b}"/>`, false)
        + [270, 90].map(c => [-14, 0, 14].map(k => at(c + k, 54, gem(k ? 2.6 : 3.6, k ? 9 : 14), true)).join('')).join('')
        + `<g>${at(30, 60, star4(2.6, '#fff'), false)}${at(-40, 61, star4(2, b), false)}${blink(1.6, 0, '.2;1;.2')}</g>`; break;
      case 'void': o = ring(53, 3) + [0, 1].map(k => `<circle r="53" fill="none" stroke="${b}" stroke-width="1.6"><animate attributeName="r" values="53;68" dur="2.4s" begin="${k * 1.2}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="2.4s" begin="${k * 1.2}s" repeatCount="indefinite"/></circle>`).join(''); break;
      case 'psorbit': o = ring(52, 2.4) + ring(57, .8, a, .45) + spin(14, n(8, (i, g) => at(g, 57, `<g>${star4(i % 2 ? 3 : 4.6, i % 2 ? b : '#fff')}${blink(1.6, (i * .2).toFixed(1), '.45;1;.45')}</g>`, false))) + spin(26, n(4, (i, g) => at(g + 22, 62, `<circle r="1.4" fill="${b}"/>`)), true); break;
      case 'orbit': o = ring(52, 2.6) + `<g transform="rotate(-22)"><ellipse rx="66" ry="17" fill="none" stroke="${G}" stroke-width="1.6" opacity=".85"/>` +
        [0, 1].map(k => `<circle r="${k ? 2 : 3}" fill="${k ? a : '#fff'}"><animateMotion dur="${k ? 5 : 3.4}s" begin="-${k * 1.7}s" repeatCount="indefinite" path="M66,0 A66,17 0 1,1 -66,0 A66,17 0 1,1 66,0"/></circle>`).join('') + '</g>'; break;
      case 'star': o = ring(52.5, 3) + spin(26, n(4, (i, g) => at(g + 45, 58, star4(i % 2 ? 6 : 8, i % 2 ? a : '#fff'), false))) + n(12, (i, g) => { const [x, y] = P(57.5, g); return `<circle cx="${x}" cy="${y}" r=".8" fill="${b}"/>`; }); break;
      case 'laurel': o = ring(52, 2.4) + n(2, (i) => { const sg = i ? 1 : -1; return Array.from({ length: 9 }, (_, k) => { const g = 180 + sg * (20 + k * 17); return at(g, 57, `<ellipse rx="2.6" ry="6" transform="rotate(${sg * 35})" fill="${G}" stroke="#fff" stroke-width=".4" stroke-opacity=".6"/>`); }).join(''); })
        + at(0, 57, `<path d="M-9,3 L-9,-5 L-4.5,-1 L0,-9 L4.5,-1 L9,-5 L9,3 Z" fill="${G}" stroke="#fff" stroke-width=".8"/>`, false); break;
      case 'starburst': o = spin(30, n(16, (i, g) => at(g, 52, `<path d="M-2.2,0 L0,${-(i % 2 ? 8 : 13)} L2.2,0 Z" fill="${i % 2 ? b : a}"/>`))) + ring(52, 2.8); break;
      case 'ornate': o = ring(51.5, 2.2) + ring(58, 1.6) + n(8, (i, g) => at(g, 54.8, `<path d="M0,-3.6 L2.4,0 L0,3.6 L-2.4,0 Z" fill="#fff"/>`)) + n(8, (i, g) => at(g + 22.5, 54.8, `<circle r="1" fill="${b}"/>`)) + `<g>${at(0, 62, star4(3, '#fff'), false)}${blink(2, 0, '.2;1;.2')}</g>`; break;
      case 'medal': o = `<path d="M-14,44 L-22,68 L-14,63 L-9,70 L-4,48 Z M14,44 L22,68 L14,63 L9,70 L4,48 Z" fill="${G}" stroke="#fff" stroke-width=".6" stroke-opacity=".6"/>` + ring(53.5, 4.5) + n(10, (i, g) => at(g, 53.5, `<circle r="1.5" fill="#fff"/>`)); break;
      case 'wings': o = ring(52.5, 2.8) + n(2, (i) => { const sg = i ? 1 : -1; return `<g transform="scale(${sg * 1.25},1.35) translate(-10,0)">` + [0, 1, 2, 3].map(k => `<path d="M52,${-6 + k * 5} C${62 + k * 2},${-18 + k * 7} ${70 - k * 3},${-10 + k * 6} ${68 - k * 4},${-2 + k * 6} C${62},${-1 + k * 5} 58,${1 + k * 4} 52,${2 + k * 5} Z" fill="${G}" opacity="${1 - k * .15}" stroke="#fff" stroke-width=".4" stroke-opacity=".5"/>`).join('') + '</g>'; }); break;
      case 'horizon': o = ring(53, 5, `url(#${id}h)`) + spin(9, arc(58, 200, 330, 1.6, b, .9)) + spin(14, arc(62, 20, 120, 1.2, a, .7), true) + spin(6, arc(56, 90, 150, 2, '#fff', .8)); break;
      case 'lens': o = ring(51, 3.6) + ring(55, 1, b, .6) + n(36, (i, g) => at(g, 58.5, `<path d="M0,${i % 3 ? -1 : -2.6} V1.4" stroke="${i % 3 ? a : b}" stroke-width="1.1"/>`)) + arc(51, 285, 335, 2, '#fff', .9) + at(135, 64, `<path d="M0,10 V-9" stroke="#7a3c05" stroke-width="9" stroke-linecap="round"/><path d="M0,10 V-9" stroke="${G}" stroke-width="5.4" stroke-linecap="round"/>`) + spin(5, arc(51, 0, 30, 3.6, '#fff', .55)); break;
      case 'holo': o = ring(51, 1, a, .7) + n(18, (i, g) => at(g, 57, `<path d="M0,-3.4 L2.9,-1.7 L2.9,1.7 L0,3.4 L-2.9,1.7 L-2.9,-1.7 Z" fill="none" stroke="${i % 3 ? a : b}" stroke-width=".9">${blink(1.2 + (i % 4) * .3, (i * .09).toFixed(2), '.3;1;.3')}</path>`)); break;
      case 'bday': o = ring(52.5, 3) + spin(30, n(14, (i, g) => { const [x, y] = P(58, g); const c = ['#22e6ff', '#ffd23f', '#3dffa2', '#ff4fd8', '#b26bff'][i % 5];
          return i % 2 ? `<rect x="${(+x - 1.8).toFixed(2)}" y="${(+y - .9).toFixed(2)}" width="3.6" height="1.8" rx=".8" fill="${c}" transform="rotate(${g + 30} ${x} ${y})"/>` : `<circle cx="${x}" cy="${y}" r="1.5" fill="${c}">${blink(1.8, (i * .12).toFixed(2))}</circle>`; }))
          + at(0, 59, `<g transform="translate(0,-3)"><rect x="-8.5" y="-3" width="17" height="7" rx="1.6" fill="#ff9ad5" stroke="#fff" stroke-width=".8"/><path d="M-8.5,-1 Q-6,1.5 -4,-1 Q-2,1.5 0,-1 Q2,1.5 4,-1 Q6,1.5 8.5,-1 V-2 Q8.5,-3 7,-3 H-7 Q-8.5,-3 -8.5,-2 Z" fill="#fff"/><rect x="-5.5" y="-10" width="2" height="7" rx=".6" fill="#22e6ff"/><rect x="-1" y="-11.5" width="2" height="8.5" rx=".6" fill="#ffd23f"/><rect x="3.5" y="-10" width="2" height="7" rx=".6" fill="#3dffa2"/><g fill="#ffb020">${blink(1, 0, '1;.55;1')}<ellipse cx="-4.5" cy="-12" rx="1.3" ry="2"/><ellipse cx="0" cy="-13.6" rx="1.3" ry="2"/><ellipse cx="4.5" cy="-12" rx="1.3" ry="2"/></g></g>`, false); break;
      case 'creator': o = spin(14, ring(57, 1.6, b, .9, 'stroke-dasharray="7 4"')) + ring(52.5, 3.6) + at(0, 58, `<path d="M-15,4 L-15,-9 L-7.5,-2 L0,-15 L7.5,-2 L15,-9 L15,4 Z" fill="${G}" stroke="#fff6c8" stroke-width="1.1" stroke-linejoin="round"/><circle cy="-16.5" r="2.4" fill="#fff"/>`, false)
        + `<g>${at(110, 60, star4(3, '#fff'), false)}${at(250, 60, star4(2.4, '#fff6c8'), false)}${blink(1.4, 0, '.1;1;.1')}</g>`; break;
      // 2.7 the creator's frame (chosen in the showcase, variant А)
      case 'creatorA': {   // «Чертёж»: a measuring scale, a turning dashed gold ring, a compass over the top, gold nodes like the skin's frame
        const comp = `<g><path d="M0,-12 L-9,6 M0,-12 L9,6" stroke="#e8f2ff" stroke-width="2.2" stroke-linecap="round"/><circle cy="-12" r="3" fill="${G}" stroke="#fff6c8" stroke-width=".8"/><path d="M0,-15 L0,-19" stroke="#fff6c8" stroke-width="1.6" stroke-linecap="round"/><circle cx="9" cy="6" r="1.6" fill="#ffd23f"/></g>`;
        o = n(72, (i, g) => at(g, 51.5, `<path d="M0,0 L0,${i % 6 ? -2 : -4.4}" stroke="${i % 6 ? '#6ab8ff' : '#ffd23f'}" stroke-width="${i % 6 ? .7 : 1.2}"/>`)) + ring(49.6, 1, '#6ab8ff', .8)
          + spin(16, ring(56.5, 2, '#ffd23f', .95, 'stroke-dasharray="10 5 2 5"')) + spin(26, ring(60.5, .8, '#6ab8ff', .6, 'stroke-dasharray="2 4"'), true)
          + n(4, (i, g) => at(g + 45, 56.5, `<g><path d="M0,-3.4 L3.4,0 L0,3.4 L-3.4,0 Z" fill="#fff2b0"/>${blink(1.6, (i * .4).toFixed(1), '.4;1;.4')}</g>`, false)) + at(0, 64, comp, false); break; }
      // 2.3 workshop «Хронос»
      case 'crdial': o = ring(52, 2.6) + n(12, (i, g) => at(g, 56, `<path d="M0,${i % 3 ? -2.5 : -4.5} L0,${i % 3 ? 2.5 : 4.5}" stroke="${G}" stroke-width="${i % 3 ? 1.4 : 2.6}" stroke-linecap="round"/>`))
        + spin(6, at(0, 62, '<path d="M0,-6 L0,5" stroke="#ff4fd8" stroke-width="2.4" stroke-linecap="round"/><circle cy="5" r="1.8" fill="#ff4fd8"/>')); break;
      case 'crroman': o = ring(58, 11, G, .95) + ring(52.3, .9, '#fff', .5) + ring(63.6, .9, b, .8)
        + spin(60, n(12, (i, g) => at(g, 58, `<text y="2.6" text-anchor="middle" font-size="${i % 3 ? 7.4 : 9}" font-weight="700" font-family="Georgia,serif" fill="${i % 3 ? b : '#fff6d8'}">${['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i]}</text>`)))
        + at(0, 47, '<path d="M0,-5 L0,3" stroke="#fff6d8" stroke-width="1.6" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="-14;-14;14;14" keyTimes="0;.5;.5;1" dur="2s" repeatCount="indefinite"/></path>'); break;   // 2.7: XII / III / VI / IX stand out, a little hand ticks
      case 'crpend': o = ring(53, 5, b, .9) + ring(53, 2.6) + n(12, (i, g) => at(g, 53, `<path d="M0,-2 L0,2" stroke="#fff6d8" stroke-width="${i % 3 ? 1.6 : 2.6}" stroke-linecap="round" opacity=".2"><animate attributeName="opacity" values="1;.2;.2" keyTimes="0;.2;1" dur="3.2s" begin="${(i * 3.2 / 12).toFixed(2)}s" repeatCount="indefinite"/></path>`))
        + `<g transform="translate(0,-60)"><g><animateTransform attributeName="transform" type="rotate" values="-16;16;-16" dur="1.6s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/><path d="M-15,3 Q0,-7 15,3 L12,6 Q0,-1 -12,6 Z" fill="${G}"/><path d="M-15,3 l-2.5,5.5 M15,3 l2.5,5.5" stroke="${a}" stroke-width="2.4" stroke-linecap="round"/><circle r="2.6" fill="#ff4fd8"/></g></g>`
        + `<g transform="translate(0,55)"><path d="M-9,13 A15,15 0 0 0 9,13" fill="none" stroke="${a}" stroke-width="2" opacity=".3"/><g><animateTransform attributeName="transform" type="rotate" values="-28;28;-28" dur="3.2s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/><path d="M0,0 L0,9" stroke="${a}" stroke-width="1.6"/><circle cy="11" r="4" fill="${G}" stroke="#fff6d8" stroke-width=".8"/></g></g>`
        + [[-6, 66], [6, 66]].map(([sx, sy], i) => `<circle cx="${sx}" cy="${sy}" r="1.5" fill="#fff6d8" opacity="0"><animate attributeName="opacity" values="0;1;0;0" keyTimes="0;.05;.2;1" dur="3.2s" begin="${i * 1.6}s" repeatCount="indefinite"/></circle>`).join(''); break;
      case 'crtourb': o = ring(52, 3) + spin(60, n(60, (i, g) => at(g, 59, `<path d="M0,${i % 5 ? -1.6 : -3.4} L0,${i % 5 ? 1.6 : 3.4}" stroke="${i % 5 ? a : '#fff3c4'}" stroke-width="${i % 5 ? 1 : 2}" stroke-linecap="round"/>`))) + ring(64.5, 1.4, G, .9)
        + spin(12, at(0, 59, `<circle r="3.4" fill="#22e6ff" stroke="#fff" stroke-width=".8"/>`, false))
        + `<g transform="translate(0,58)"><circle r="10" fill="#140c26" stroke="${G}" stroke-width="2.4"/>${spin(3, `<path d="M0,-7 L0,7 M-6.1,-3.5 L6.1,3.5 M-6.1,3.5 L6.1,-3.5" stroke="${G}" stroke-width="1.6" stroke-linecap="round"/><circle r="7.4" fill="none" stroke="${a}" stroke-width="1"/>`)}<circle r="2.4" fill="#ff3d6e"/></g>`; break;
      case 'crgyro': o = ring(51.5, 2) + [[57, 9, 1, 1, a], [62, 6, -1, .55, 'rb'], [66, 4, 1, .32, 'rb']].map(([r, d, dir, k, st], i) => `<g transform="rotate(${i * 60})"><g transform="scale(1,${k})">${spin(d, `<circle r="${r}" fill="none" stroke="${st === 'rb' ? `url(#${id}r)` : G}" stroke-width="${2.6 - i * .5}"/><circle cy="${-r}" r="${3 - i * .5}" fill="#fff"/>`, dir < 0)}</g></g>`).join('')
        + `<linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22e6ff"><animate attributeName="stop-color" values="#22e6ff;#ff4fd8;#ffd23f;#22e6ff" dur="4s" repeatCount="indefinite"/></stop><stop offset="1" stop-color="#ff4fd8"><animate attributeName="stop-color" values="#ff4fd8;#ffd23f;#22e6ff;#ff4fd8" dur="4s" repeatCount="indefinite"/></stop></linearGradient>`; break;
      case 'pulse': { let d2 = ''; for (let g = 0; g <= 360; g += 3) { const k = g % 60, r = k > 20 && k < 24 ? 52 + 8 : k >= 24 && k < 27 ? 52 - 5 : k >= 27 && k < 30 ? 52 + 3 : 52; const [x, y] = P(r, g); d2 += (g ? 'L' : 'M') + x + ',' + y; }
        o = `<path d="${d2}Z" fill="none" stroke="${G}" stroke-width="1.8" stroke-linejoin="round"><animate attributeName="opacity" values=".55;1;.55" dur="1.3s" repeatCount="indefinite"/></path>` + at(0, 62, `<path d="M-2,-6 h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 v-4 h4 Z" fill="#fff"/>`, false); break; }
    }
    return `<svg class="pc-orn" viewBox="-72 -72 144 144" aria-hidden="true"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>` +
      `<linearGradient id="${id}f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${a}"/></linearGradient>` +
      `<radialGradient id="${id}h"><stop offset=".85" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></radialGradient></defs>` +
      `<g style="filter:drop-shadow(0 0 2.5px ${a})">${o}</g></svg>`;
  }
  let pcUid = 0;
  // 2.2: the shelf — up to 3 achievement emblems the player chose to show
  function shelfHTML(sh) {
    const list = (Array.isArray(sh) ? sh : []).map(([id, t]) => [achById(id), Math.max(0, Math.min(6, +t || 0))]).filter(([a, t]) => a && t).slice(0, 3);
    if (!list.length) return '';
    return `<div class="pc-shelf">${list.map(([a, t]) => `<span class="pc-tr" style="--ac:${achArtOf(a)[0]}">${achEmblem(a, Math.min(t, a.steps.length), 34)}<span style="min-width:0"><b>${a.name}</b><small>${a.steps.length <= 3 ? `${ROM3[Math.min(t, 3)]} · ${METAL_NAME[achMetal(a, t)]}` : `${t} из ${a.steps.length}`}</small></span></span>`).join('')}</div>`;
  }
  function paintProfileRole(nick, role) {
    const el = [...document.querySelectorAll('.pc-role-badge[data-role-nick]')].find(x => x.dataset.roleNick === nick);
    if (!el) return;
    el.textContent = role === 'admin' ? '👑 Администратор' : role === 'moderator' ? '🛡️ Модератор' : role === 'tester' && !(el.parentNode.querySelector('.tt-lens')) ? '🔍 Тестировщик' : '';   // the title says the same: one of them is enough
    role = el.textContent ? role : ''; el.hidden = !role;
    el.style.cssText = role ? 'display:inline-flex;align-items:center;gap:4px;margin-top:4px;padding:2px 7px;border:1px solid rgba(255,210,63,.45);border-radius:20px;font-size:11px;line-height:1.4;color:#ffe59a;width:max-content' : 'display:none';
  }
  function pcardHTML(d, nick, opt = {}) {
    const lv = Math.max(1, Math.min(50, d.lvl || 1)), li = Math.max(0, Math.min(5, d.league || 0)), ci = Math.max(0, Math.min(5, d.chaos || 0)), bg = pbgById(d.bg), bgk = d.bgf && PBG_EVO[bg.id] ? `${bg.id}_f${d.bgf}` : String(d.bg || '').replace(/_f[123]$/, '') === bg.id ? d.bg : bg.id;
    const lvInfo = opt.me ? levelInfo(save.xp) : null, pct = lvInfo ? (lvInfo.max ? 100 : lvInfo.into / lvInfo.need * 100) : 100;
    const html = `<div class="pcard r-${bg.rar}${bg.top ? ' top' : ''}" data-bgid="${bg.id}"><canvas class="pc-bg" data-pbg="${bgk}"></canvas><div class="pc-edge"></div>` +
      `<div class="pc-main">${pcAvatar(d, opt.mini ? 64 : 88)}<div class="pc-info"><b class="pc-nick">${escHtml(keepN(nick) || 'Ты')}</b><span class="pc-role-badge" data-role-nick="${escHtml(keepN(nick) || '')}"></span>${d.title && decorById(d.title) ? `<span class="pc-title">${titleTag(d.title)}</span>` : ''}` +
      (ONLINE_SOON ? '</div>' : `<small class="pc-lg">${rankEmblem(li, 22)}<span style="color:${LG_COLS[li]}">${LG_NAMES[li]}</span>${ci ? ` · ${chaosEmblem(ci, 22)}${ctTag(ci)}` : ''}</small></div>`) +
      `<div class="pc-lvl"><svg viewBox="0 0 60 66" aria-hidden="true"><path d="M30 2 L57 17 V49 L30 64 L3 49 V17 Z" fill="rgba(20,10,50,.75)" stroke="url(#pcLvG${++pcUid})" stroke-width="${d.ps ? 3.2 : 2.5}"/><defs><linearGradient id="pcLvG${pcUid}" x1="0" y1="0" x2="1" y2="1">${(st => st.map((c, i) => `<stop offset="${(i / (st.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join(''))(psStops(d.ps))}</linearGradient></defs></svg><small>Уровень</small><b>${lv}</b>${d.ps ? `<span class="ps-mark${d.ps.n ? ' nova' : ''}">${psLabel(d.ps)}</span>` : ''}${lvInfo ? `<i style="--p:${pct.toFixed(0)}%"></i>` : ''}</div></div>` +
      `<div class="pc-stats"><span><b>${(d.wins || 0).toLocaleString(KAPLI_LOC)}</b><small>побед</small></span><span><b>${(d.best || 0).toLocaleString(KAPLI_LOC)}</b><small>рекорд «Классики»</small></span><span><b>${d.ach || 0}</b><small>достижений</small></span></div>` + shelfHTML(d.shelf) + '</div>';
    if (nick && Net.getRole) Net.getRole(nick).then(role => paintProfileRole(nick, role));
    return html;
  }
  // unlocks: backgrounds and the Singularity avatar frame are checked against progress; new ones are announced once
  // prestige rewards: granted the moment a step is reached (and at once for players who already have the experience)
  function prestigeCheck() {
    const p = prestigeOf(save.xp); if (!p) return;
    const first = save.psSeen === undefined, got = [];
    for (const [t, n, kind, id] of PS_REWARDS) {
      if (!psReached(p, t, n)) continue;
      if (kind === 'deco' && !save.decor.includes(id)) { save.decor.push(id); got.push(`${decorById(id).kind === 'frame' ? 'рамка' : 'титул'} «${decorById(id).name}»`); }
      if (kind === 'fx' && !save.fxOwned.includes(id)) { save.fxOwned.push(id); got.push(`эффект «${FX.find(f => f.id === id).name}»`); }
    }
    const lbl = p.label;
    if (save.psSeen !== lbl) {
      if (!first && (p.s > 0 || p.n > 0)) toastBig(`Престиж ${lbl}!${got.length ? ' Новая награда: ' + got.join(', ') : ''}`);
      save.psSeen = lbl; persist();
    } else if (got.length) persist();
    pbgCheck(first);
  }
  function pbgCheck(quiet) {
    save.pbg = save.pbg || []; const got = []; let badgeAdded = false;
    if (save.hc100k) { save.badges = save.badges || {}; if (!save.badges.hc100k) { save.badges.hc100k = save.hc100kAt || Date.now(); badgeAdded = true; } }
    for (const b of PBG) if (!save.pbg.includes(b.id) && b.test()) { save.pbg.push(b.id); got.push(b); }
    if ((save.totals.chaosMax || 0) >= 5 && !save.decor.includes('fr_sing')) { save.decor.push('fr_sing'); if (!quiet) toast('Новая рамка: «Горизонт сингулярности»'); }
    if (!quiet) setTimeout(() => got.forEach(b => toast(`Новый фон профиля: «${b.name}»`)), $('toast').classList.contains('big') && $('toast').classList.contains('show') ? 4700 : 0);   // after the big line of the battle, not over it
    if (badgeAdded) persist();
    return got;
  }

  // ---- profile appearance editor: tap anything (even locked) to preview it on the live card ----
  let pdTab = 'bg', pdDraft = null, pdFlt = 'all';
  const pdDrawersSeen = new Set();
  const PD_CAT_ORDER = ['Обычные', 'Уровни', 'Лига', 'Хаос-лига', 'Режимы', 'Достижения', 'Коллекции', 'Сундуки', 'Праздники', 'Престиж', 'Мастерская', 'Особые', 'Архивные'];
  // where an item comes from: by its fields, else by the words of its source
  function pdCat(k, id) {
    if (k === 'badge') { if (id === 'legend' || id === 'millionaire') return 'Достижения'; if (EVO_BADGES.some(b => b.id === id) || id === 'hc100k') return 'Режимы'; if (PROMO_BADGES.some(b => b.id === id)) return 'Особые'; return 'Достижения'; }
    const d = k === 'bg' ? pbgById(id) : decorById(id); if (!d) return 'Обычные';
    if (d.old) return 'Архивные';
    if (d.promo) return 'Особые';
    if (d.craft || d.series) return 'Мастерская';
    if (d.chaos) return 'Хаос-лига';
    if (d.league !== undefined) return 'Лига';
    if (d.prestige) return 'Престиж';
    if (d.legend || d.line || d.skill) return 'Достижения';
    if (d.col) return 'Коллекции';
    if (d.chest) return 'Сундуки';
    if (d.holiday) return 'Праздники';
    const src = String(d.src || (k === 'bg' ? '' : decoSource(d)) || '').toLowerCase();
    if (/промокод/.test(src)) return 'Особые';
    if (/мастерск/.test(src)) return 'Мастерская';
    if (/хаос/.test(src)) return 'Хаос-лига';
    if (/лиг|неон|сезон/.test(src)) return 'Лига';
    if (/праздни|коробк|новый год|хэллоуин|влюбл/.test(src)) return 'Праздники';
    if (/престиж/.test(src)) return 'Престиж';
    if (/коллекци/.test(src)) return 'Коллекции';
    if (/хардкор|спин|захват|волн|забег|матч|рейд|классик|режим/.test(src)) return 'Режимы';
    if (/линейк|мастерств|достижени|испытани|победа/.test(src)) return 'Достижения';
    if (/уровн/.test(src) || d.lvl) return 'Уровни';
    return 'Обычные';
  }
  const PD_TABS = [['bg', 'Фон'], ['frame', 'Рамка'], ['title', 'Титул'], ['badge', 'Значок'], ['shelf', 'Витрина']];
  const pdOwned = (k, id) => !id ? true : k === 'bg' ? (save.pbg || []).includes(id) : k === 'badge' ? PB_BADGES().some(b => b.id === id && b.got) : save.decor.includes(id);
  const pdSrc = (k, id) => k === 'bg' ? pbgById(id).src : k === 'badge' ? ((PB_BADGES().find(b => b.id === id) || {}).src || 'особая цель') : decoSource(decorById(id));
  const pdName = (k, id) => !id ? 'нет' : k === 'bg' ? pbgById(id).name : k === 'badge' ? (PB_BADGES().find(b => b.id === id) || {}).name : decorById(id).name;
  const pdBgForm = id => pdDraft && pdDraft.bg === id && pdDraft.bgf ? pdDraft.bgf : pbgForm(id);
  const pdBgKey = id => pbgKey(id, pdBgForm(id));
  const pdEvoMarks = id => { const n = pbgOpen(id), cur = pdBgForm(id); return [1, 2, 3].map(f => `<i class="${f <= n ? 'on' : ''}${f === cur && n ? ' cur' : ''}">${['', 'I', 'II', 'III'][f]}</i>`).join(''); };
  function openDecorEditor() { pdDraft = myShowcase(); pdTab = 'bg'; renderDecorEditor(); }
  // 2.6: the card on top is the live preview of what is picked; the list below stays still (no animated frames, titles
  // and badges all at once — that made scrolling stutter), and picking an item updates only the card, not the whole list
  function renderDecorTop() {
    $('pdPreview').innerHTML = pcardHTML(pdDraft, Net.nick || '', { me: true }); pbgMount($('pdPreview'));
    const locked = ['bg', 'frame', 'title', 'badge'].filter(k => !pdOwned(k, pdDraft[k]));
    $('pdNote').innerHTML = locked.length ? locked.map(k => `🔒 ${PD_TABS.find(t => t[0] === k)[1]} «${escHtml(pdName(k, pdDraft[k]))}» — ${escHtml(pdSrc(k, pdDraft[k]))}`).join('<br>') : 'Всё выбранное у тебя есть — можно применить.';
    $('pdApply').disabled = !!locked.length;
  }
  function decorStill(grid) {
    grid.querySelectorAll('svg').forEach(s => { try { if (s.pauseAnimations) { s.pauseAnimations(); s.setCurrentTime(.8); } } catch (e) {} });
    // profile backgrounds: thumbnails already drawn appear at once, the rest are drawn one per frame instead of all together
    const todo = [...grid.querySelectorAll('img[data-pbgt]')].filter(im => !im.getAttribute('src'));
    const next = () => { const im = todo.shift(); if (!im) return; if (im.isConnected) im.src = pbgThumb(im.dataset.pbgt); requestAnimationFrame(next); };
    requestAnimationFrame(next);
  }
  // 👁: a big live look at one item on your card, like the chat themes; the list itself stays still
  function decorEye(k, id) {
    let m = document.getElementById('pdEyeM');
    if (!m) {
      m = document.createElement('div'); m.id = 'pdEyeM'; m.className = 'modal'; m.hidden = true;
      m.innerHTML = '<div class="modal-card pd-eye-card" role="dialog" aria-modal="true" aria-labelledby="pdEyeT"><h2 id="pdEyeT"></h2><div id="pdEyeBody"></div><div class="pd-eye-acts"><button class="btn" id="pdEyePick" type="button">Выбрать</button><button class="btn ghost" id="pdEyeClose" type="button">Закрыть</button></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m || e.target.id === 'pdEyeClose') { m.hidden = true; $('pdEyeBody').innerHTML = ''; m.dataset.f = 0; return; }
        const fb = e.target.closest('[data-pbf]'); if (fb) { m.dataset.f = fb.dataset.pbf; m.dataset.keep = 1; decorEye(m.dataset.k, m.dataset.id); const nb = $('pdEyeBody').querySelector(`[data-pbf="${fb.dataset.pbf}"]`); if (nb) nb.focus(); } });
      $('pdEyePick').addEventListener('click', () => { const { k, id } = m.dataset, f = +m.dataset.f; m.hidden = true; $('pdEyeBody').innerHTML = ''; m.dataset.f = 0;
        if (k === 'bg' && PBG_EVO[id] && f && f <= pbgOpen(id)) { pdDraft.bg = id; pdDraft.bgf = f; renderDecorEditor(); return; }
        const b = document.querySelector(`#pdGrid [data-pk="${k}"][data-pid="${id}"]`); if (b) b.click(); });
    }
    m.dataset.k = k; m.dataset.id = id;
    const E = k === 'bg' && PBG_EVO[id], n = E ? pbgOpen(id) : 0, f = E ? (+m.dataset.f && m.dataset.fid === id ? +m.dataset.f : pdBgForm(id)) : 0; m.dataset.f = f; m.dataset.fid = id;
    $('pdEyeT').textContent = pdName(k, id) + (E ? ` · ${['', 'I', 'II', 'III'][f]} «${E.names[f - 1]}»` : '');
    $('pdEyeBody').innerHTML = pcardHTML({ ...pdDraft, [k]: id, ...(E ? { bgf: f } : {}) }, Net.nick || '', { me: true }) +
      (E ? `<p class="pd-eye-src">Эволюция фона: форма растёт вместе со скином</p><span class="evo-forms pd-evo-forms">${[1, 2, 3].map(q => `<button type="button" class="evo-f${q === f ? ' on' : ''}${q > n ? ' lock' : ''}" data-pbf="${q}">${q > n ? '🔒 ' : ''}${['', 'I', 'II', 'III'][q]}<small>${q > n ? `${E.need[q - 1]}` : E.names[q - 1]}</small></button>`).join('')}</span>${f > n ? `<p class="pd-eye-src">🔒 форма ${['', 'I', 'II', 'III'][f]}: ${E.need[f - 1]} ${E.unit}</p>` : ''}` : '') +
      (pdOwned(k, id) ? '' : `<p class="pd-eye-src">🔒 ${escHtml(pdSrc(k, id))}</p>`);
    pbgMount($('pdEyeBody')); m.hidden = false; $('pdEyePick').disabled = !!(E && f > n && pdOwned(k, id)); if (!m.dataset.keep) $('pdEyePick').focus(); delete m.dataset.keep;
  }
  function renderDecorEditor() {
    if (!pdDraft) pdDraft = myShowcase();
    renderDecorTop();
    // 2.7: tabs with logos and «есть / всего»; a filter «Все / Есть / Нет»
    const pdCount = k => { if (k === 'shelf') return [(pdDraft.shelf || []).length, 3];
      const all = k === 'bg' ? PBG.filter(b => (!b.promo && !b.old && !b.premium && !CR_RETIRED.has(b.id) && !waitsOnline('bg', b)) || (save.pbg || []).includes(b.id)).map(b => b.id) : k === 'badge' ? PB_BADGES().filter(b => b.got || (!b.promo && !waitsOnline('badge', b))).map(b => b.id)
        : DECOR.filter(d => d.kind === k && ((!d.promo && !d.old && !waitsOnline('deco', d)) || save.decor.includes(d.id))).map(d => d.id);
      return [all.filter(id => pdOwned(k, id)).length, all.length]; };
    $('pdTabs').innerHTML = PD_TABS.map(([k, n]) => { const [h, a] = pdCount(k); return `<button class="tab gtab" role="tab" data-pd="${k}" aria-selected="${pdTab === k}" style="--hc:${HUB_ICON['p_' + k][0]}">${hubLogoSVG('p_' + k, 26).replace('class="hub-logo"', 'class="tab-ico"')}<span><b>${n}</b><small>${h}/${a}</small></span></button>`; }).join('');
    $('pdFlt').innerHTML = pdTab === 'shelf' ? '' : [['all', 'Все'], ['own', 'Есть'], ['lock', 'Нет']].map(([k, n]) => `<button type="button" data-pdf="${k}" aria-pressed="${pdFlt === k}">${n}</button>`).join('');
    const cur = myShowcase(), tag = (k, id) => (cur[k] || '') === (id || '') ? '<span class="pd-cur">сейчас</span>' : '';
    const cells = [];
    const item = (k, id, body, name, rar) => { const own = pdOwned(k, id); cells.push([k, id || '']);
      return `<div class="pd-cell"><button class="pd-it${own ? '' : ' lock'}" data-pk="${k}" data-pid="${id || ''}" aria-pressed="${(pdDraft[k] || '') === (id || '')}">${body}<b>${escHtml(name)}</b>${rar ? `<span class="rr" style="color:${RARITY[rar].color}">${RARITY[rar].name}</span>` : ''}${own ? tag(k, id) : `<small>${escHtml(pdSrc(k, id))}</small>`}</button>${id ? `<button type="button" class="pd-eye" data-peye="${k}" data-pid="${id}" aria-label="Посмотреть: ${escHtml(name)}" title="Посмотреть">👁</button>` : ''}</div>`; };
    const order = arr => arr.filter(x => pdFlt === 'all' || (pdFlt === 'own') === pdOwned(pdTab, x.id)).sort((a, b) => (pdOwned(pdTab, b.id) - pdOwned(pdTab, a.id)) || (RAR_ORDER[a.rar] - RAR_ORDER[b.rar]));
    let html = '', cats = '';
    if (pdTab === 'bg') html = order(PBG.filter(b => (!b.promo && !b.old && !b.premium && !CR_RETIRED.has(b.id) && !waitsOnline('bg', b)) || (save.pbg || []).includes(b.id)).map(b => ({ ...b }))).map(b => (k => item('bg', b.id, `<img data-pbgt="${k}" ${pbgThumbCache[k + 160 + 'x' + 90] ? `src="${pbgThumbCache[k + 160 + 'x' + 90]}"` : ''} alt="">${PBG_EVO[b.id] ? `<span class="pd-evo">${pdEvoMarks(b.id)}</span>` : ''}`, b.name, b.rar))(pdBgKey(b.id))).join('');
    else if (pdTab === 'frame') html = item('frame', '', pcAvatar({ ...pdDraft, frame: '', badge: '' }, 58), 'Без рамки') +
      order(DECOR.filter(d => d.kind === 'frame' && ((!d.promo && !CR_RETIRED.has(d.id) && !waitsOnline('deco', d)) || save.decor.includes(d.id))).map(d => ({ ...d, rar: decoRarity(d) }))).map(d => item('frame', d.id, pcAvatar({ ...pdDraft, frame: d.id, badge: '' }, 46), d.name, d.rar)).join('');
    else if (pdTab === 'title') html = item('title', '', '<span class="pd-tt">—</span>', 'Без титула') +
      order(DECOR.filter(d => d.kind === 'title' && ((!d.promo && !d.old && !waitsOnline('deco', d)) || save.decor.includes(d.id))).map(d => ({ ...d, rar: decoRarity(d) }))).map(d => item('title', d.id, `<span class="pd-tt">${titleTag(d.id)}</span>`, d.name, d.rar)).join('');
    else if (pdTab === 'shelf') {
      const on = (pdDraft.shelf || []).map(x => x[0]);
      cats = `<p class="pd-shelf-note">Выбери до трёх достижений для карточки. Выбрано: ${on.length} из 3.</p>`;
      html = ACH.filter(a => a.steps && ((!a.hol && !waitsOnline('ach', a)) || achTier(a))).map(a => ({ a, t: achTier(a) })).sort((x, y) => (y.t > 0) - (x.t > 0) || achMetal(y.a, y.t) - achMetal(x.a, x.t)).map(({ a, t }) =>
          `<button class="pd-it pd-sh${t ? '' : ' lock'}" data-shelf="${a.id}" aria-pressed="${on.includes(a.id)}" ${t ? '' : 'disabled'}>${achEmblem(a, t, 52)}<b>${a.name}</b>${t ? `<span class="rr">${a.steps.length <= 3 ? `${ROM3[t]} · ${METAL_NAME[achMetal(a, t)]}` : `${t} из ${a.steps.length}`}</span>` : '<small>ещё не начато</small>'}${on.includes(a.id) ? `<span class="pd-cur">${on.indexOf(a.id) + 1}</span>` : ''}</button>`).join('');
    }
    else html = item('badge', '', '<span class="badge-mini pd-none">—</span>', 'Без значка') +
      PB_BADGES().filter(b => (b.got || (!b.promo && !waitsOnline('badge', b))) && (pdFlt === 'all' || (pdFlt === 'own') === !!b.got)).sort((a, b) => b.got - a.got).map(b => item('badge', b.id, `<span class="badge-mini">${pbBadgeSVG(b.id)}</span>`, b.name)).join('');
    // 2.7: backgrounds, frames, titles and badges are grouped by where they come from (drawers with icons); the showcase stays a list
    if (pdTab !== 'shelf') {
      const tmp = document.createElement('div'); tmp.innerHTML = html; const nodes = [...tmp.children];
      const top = [], groups = new Map();
      nodes.forEach((n, i) => { const [k, id] = cells[i] || []; if (!id) { top.push(n.outerHTML); return; } const c = pdCat(k, id); if (!groups.has(c)) groups.set(c, []); groups.get(c).push([n.outerHTML, pdOwned(k, id), (pdDraft[k] || '') === id]); });
      const order = PD_CAT_ORDER.filter(c => groups.has(c)), key = 'pd_' + pdTab;
      // 2.7: one row of group chips, only the chosen group below (starts on the group of what is picked now)
      if (!order.includes(catSel[key])) catSel[key] = order.find(c => groups.get(c).some(x => x[2])) || order[0];
      const cur = catSel[key];
      cats = (order.length ? catChips(key, order.map(c => { const L = groups.get(c); return [c, L.filter(x => x[1]).length, L.length]; }), cur) : '');
      html = `<div class="pd-grid-in">${top.join('')}${cur ? groups.get(cur).map(x => x[0]).join('') : ''}</div>`;
    }
    $('pdCats').innerHTML = cats; decorateDrawers($('pdCats'));
    { const c = $('pdCats').querySelector('[aria-selected="true"]'); if (c) { const r = c.parentElement; r.scrollLeft = Math.max(0, c.offsetLeft - r.offsetLeft - 40); } }   // the picked group is always in sight
    $('pdGrid').innerHTML = html; decorStill($('pdGrid')); decorateDrawers($('pdGrid'));
    $('pdGrid').classList.toggle('grouped', pdTab !== 'shelf');
    $('pdGrid').dataset.tab = pdTab;   // titles need wider tiles than backgrounds and frames
  }
  $('pdCardBtn').addEventListener('click', () => { const on = $('pdTop').classList.toggle('full'); $('pdCardBtn').setAttribute('aria-expanded', on); $('pdCardBtn').textContent = on ? '✕ Свернуть' : '👁 Карточка'; });
  $('pdCats').addEventListener('click', e => { const b = e.target.closest('[data-gcat]'); if (!b) return; e.stopPropagation(); const [p, name] = b.dataset.gcat.split('|'); catSel[p] = name; renderDecorEditor();
    const again = document.querySelector(`#pdCats [data-gcat="${CSS.escape(b.dataset.gcat)}"]`); if (again) again.focus({ preventScroll: true }); $('pdGrid').scrollTop = 0; });
  $('pdFlt').addEventListener('click', e => { const b = e.target.closest('[data-pdf]'); if (!b) return; pdFlt = b.dataset.pdf; renderDecorEditor(); const f = $('pdFlt').querySelector(`[data-pdf="${pdFlt}"]`); if (f) f.focus(); });
  $('pdReset').addEventListener('click', () => { pdDraft = myShowcase(); renderDecorEditor(); toast('Вернул то, что сейчас на профиле'); });
  function applyDecor() {
    if (!pdDraft || ['bg', 'frame', 'title', 'badge'].some(k => !pdOwned(k, pdDraft[k]))) return;
    if (PBG_EVO[pdDraft.bg] && pdDraft.bgf) save.pbgF = { ...(save.pbgF || {}), [pdDraft.bg]: pdDraft.bgf };
    save.pc = { ...(save.pc || {}), bg: pdDraft.bg, badge: pdDraft.badge || '', shelf: (pdDraft.shelf || []).map(x => x[0]).slice(0, 3) }; save.frame = pdDraft.frame || null; save.title = pdDraft.title || null;
    persist(); Net.pushShowcase(); toast('Оформление профиля сохранено'); renderProfile(); renderDecorEditor();
  }
  // someone else's card (from the ranking or the chat)
  let pcReturn = null;
  async function openPlayerCard(nick) {
    pcReturn = document.activeElement; $('pcModal').hidden = false; $('pcClose').focus();
    const me = Net.nick && nick === Net.nick;
    $('pcBody').innerHTML = '<p class="empty-note">Загрузка…</p>';
    let d = me ? myShowcase() : null;
    if (!me) { const m = await Net.getShowcases([nick]); d = m.get(nick); }
    if ($('pcModal').hidden) return;
    const role = Net.getRole ? await Net.getRole(nick) : null;
    $('pcBody').innerHTML = pcardHTML(d || { bg: 'bg_base', skin: 'coral', lvl: 1 }, nick, { me }) + (d ? '' : '<p class="info-note">Игрок ещё не оформил профиль.</p>') + (d && !me ? (actOtherHTML(d.act) || '<p class="info-note pc-act-none">🔥 Календарь активности этого игрока появится, когда он зайдёт в игру обновлённой версии.</p>') + rcOtherHTML(d.rc) : '') + (me ? '' : '<div class="pc-social" id="pcSocial"></div>');
    pbgMount($('pcBody'));
    paintProfileRole(nick, role);
    if (!me) Net.pcSocial(nick, $('pcSocial'));
  }
  pbgCheck(true);   // what the player already has gets unlocked silently
  const closePlayerCard = () => { $('pcModal').hidden = true; if (pcReturn && pcReturn.isConnected) pcReturn.focus(); };
  function renderProfile() {
    const T = save.totals, li = leagueOf(save.season.pts), L = lgView(li, seasonStarted ? holidayOf(save.season.id) : null), lvl = levelInfo(save.xp);
    const mr = T.modeRounds || {}, fav = Object.keys(mr).sort((a, b) => mr[b] - mr[a])[0];
    const hours = Math.floor(T.time / 3600), mins = Math.floor(T.time % 3600 / 60);
    { const k = skin();
      pbgCheck(); void k;
      $('profId').innerHTML = pcardHTML({ ...myShowcase(), league: li, chaos: chaosOpen() ? chaosOf(save.chaos.pts) : 0 }, Net.nick || '', { me: true }) +
        `<div class="prof-acct2"><span>${Net.uid ? `ID игрока: <code>${Net.shortId}</code>` : 'Гость'}</span>` +
        `<span>Уровень ${lvl.level}${lvl.max ? ' · максимум' : ` · ${fmtN(lvl.into)} / ${fmtN(lvl.need)} опыта`}</span></div>`;
      pbgMount($('profId')); Net.pushShowcase();
      $('profAcct').innerHTML = Net.uid ? '<ui-i n="cloud"></ui-i> Аккаунт' : '<ui-i n="user"></ui-i> Войти или создать аккаунт'; $('profAcct').className = 'btn' + (Net.uid ? ' ghost' : ''); }
    { const p = prestigeOf(save.xp), box = $('profPs'); box.hidden = !p; if (!p) box.innerHTML = '';
      if (p) {
        const rwName = ([t, n, kind, id]) => kind === 'deco' ? `${decorById(id).kind === 'frame' ? 'рамка' : 'титул'} «${decorById(id).name}»` : kind === 'fx' ? `${FX.find(f => f.id === id).slot === 'trail' ? 'след' : 'эффект'} «${FX.find(f => f.id === id).name}»` : kind === 'pbg' ? `фон «${pbgById(id).name}»` : id;
;
        const step = r => { const got = psReached(p, r[0], r[1]), nm = rwName(r); return `<li class="${got ? 'got' : ''}" title="${escHtml(nm)}"><b>${r[0] === 1 ? '★' : '✦'}${r[1]}</b><span>${nm}</span></li>`; };
        const nextRw = PS_REWARDS.find(r => !psReached(p, r[0], r[1])), gotN = PS_REWARDS.filter(r => psReached(p, r[0], r[1])).length;
        const tier = t => PS_REWARDS.filter(r => r[0] === t);
        const bar = `<div class="ps-bar${p.tier === 2 ? ' nova' : ''}"><i style="width:${(p.top ? 100 : p.into / p.need * 100).toFixed(1)}%"></i></div>`, big = `<span class="ps-big${p.tier === 2 ? ' nova' : ''}">${p.label}</span>`;
        const left = p.top ? 'Вершина престижа — все награды получены' : `${p.into.toLocaleString(KAPLI_LOC)} / ${p.need.toLocaleString(KAPLI_LOC)} опыта до ${p.next}`;
        // the profile itself fits without scrolling: here only the line, the rewards open as a section
        box.innerHTML = `${big}<span class="ps-mid"><b>Престиж</b><small>${p.top ? 'Вершина престижа' : left}</small>${bar}</span><span class="ps-cnt"><b>${gotN} / ${PS_REWARDS.length}</b><small>наград</small></span>`;
        $('profPsAll').innerHTML = `<div class="ps-head">${big}<div><small>Опыт после 50-го уровня: ★ за каждые 10&nbsp;000, после ★25 — ✦ за каждые 20&nbsp;000. Награды — только внешний вид.</small></div></div>` +
          `${bar}<small class="ps-note">${left}</small>` +
          (nextRw ? `<div class="ps-next"><span>Следующая награда</span><b>${nextRw[0] === 1 ? '★' : '✦'}${nextRw[1]}</b><em>${rwName(nextRw)}</em></div>` : '') +
          `<div class="ps-tiers"><div><small>Ступень I · ★ Звёзды</small><ul>${tier(1).map(step).join('')}</ul></div><div class="t2"><small>Ступень II · ✦ Сверхновая</small><ul>${tier(2).map(step).join('')}</ul></div></div>`;
      } }
    $('profHead').innerHTML = [
      ['Скины', `${save.skins.length} / ${nowN('skin', SKINS.filter(k => !(k.old || k.premium) || save.skins.includes(k.id)), save.skins)}`], ['Эффекты', `${save.fxOwned.length} / ${nowN('fx', FX, save.fxOwned)}`], ['Питомцы', `${save.pets.length} / ${nowN('pet', PETS, save.pets)}`],
      ['Способности', `${save.abil.owned.length} / ${nowN('abil', ABILITIES, save.abil.owned)}`], ['Коллекции', `${save.colDone.length} / ${colsNow().length}`], ['Достижения', `${save.ach.length + save.chDone.length} / ${achNowN() + chNow().length}`],
    ].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    $('profStats').innerHTML = [
      ['В игре', `${hours} ч ${mins} мин`], ['Раундов', T.rounds], ['Любимый режим', fav ? MODES[fav].name : '–'],
      ['Съедено капель', T.kills], ['Боссов', T.bosses], ['Прислужников', T.minions],
      ['Крошек', T.crumbs], ['Делений', T.splits], ['Выбросов', T.ejects],
      ['Лучшая волна', T.bestWave], ['Капель за раунд', T.bestKills], ['Не открыто сундуков', chestTotal()],
    ].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    renderProfChests();
    $('psStats').textContent = `· раундов: ${T.rounds}`;
    $('psChests').textContent = `· открыто ${save.chestStats.total}`;
    $('psMastery').textContent = `· с уровнем ${soloNow().filter(id => masteryLv(save.mastery[id] || 0)).length} из ${soloNow().length}`;
    const spNow = SPECIAL.filter(b => (save.badges || {})[b.id] || !waitsOnline('badge', b));
    $('psSpecial').textContent = `· ${(save.legendBadge ? 1 : 0) + (save.badges && save.badges.millionaire ? 1 : 0) + SPECIAL.filter(b => save.badges && save.badges[b.id]).length + PROMO_BADGES.filter(b => save.badges && save.badges[b.id]).length} из ${2 + spNow.length + PROMO_BADGES.filter(b => save.badges && save.badges[b.id]).length}`;
    $('psSeasonsT').textContent = ONLINE_SOON ? 'Прошлые сезоны' : 'Сезоны'; $('psSeasons').textContent = `· ${save.seasonLog.length + (seasonStarted && !ONLINE_SOON ? 1 : 0)}`;
    $('profMastery').innerHTML = (ONLINE_SOON ? '<p class="info-note" style="margin:0">Очки за каждый раунд: больше за победу и рекорд. Бронза +600 ◆, Золото +1 500 ◆, Легенда +2 500 ◆.</p>' : '<p class="info-note" style="margin:0">Очки за каждый раунд: больше за победу и рекорд. Бронза +600 ◆, Золото +1 500 ◆, Легенда +2 500 ◆; «Легенда» во всех режимах — рамка «Мастер режимов».</p>') +
      soloNow().map(id => [id, MODES[id]]).map(([id, m]) => {
        const pts = save.mastery[id] || 0, lv = masteryLv(pts), prev = lv ? MASTERY_LV[lv - 1].pts : 0, nx = MASTERY_LV[lv];
        const pct = nx ? (pts - prev) / (nx.pts - prev) * 100 : 100;
        return `<div class="m-row"><div class="m-top"><b>${m.name}</b><span class="m-lv l${lv}">${lv ? MASTERY_LV[lv - 1].name : 'нет'}</span></div>` +
          `<div class="track"><div class="fill" style="width:${pct.toFixed(0)}%"></div></div><small>${nx ? `${pts} / ${nx.pts} до «${nx.name}» · ${nx.coins ? `+${nx.coins} ◆` : nx.frame ? 'рамка' : 'титул'}` : `${pts} очков · максимум`}</small></div>`;
      }).join('');
    $('profBests').innerHTML = soloNow().map(id => [id, MODES[id]]).map(([id, m]) => `<dt>${m.name}</dt><dd>${fmtBest(id, save.bests[id] || 0)}</dd>`).join('');
    { // one wall: legendary-achievement badges (a mark of the achievement) + status badges; locked ones only say where they come from
      const tile = (svg, name, got, src) => `<div class="badge-tile ${got ? '' : 'off'}" title="${name}">${svg}<b>${name}</b><small>${got ? 'получен ' + new Date(got).toLocaleDateString(KAPLI_LOC) : src}</small></div>`;
      const B = save.badges || {};
      $('profSpecial').innerHTML = tile(legendBadgeSVG(!!save.legendBadge), 'Легенда Капель', save.legendBadge, 'за все легендарные достижения') +
        tile(millionBadgeSVG(!!B.millionaire), 'Миллионер', B.millionaire, 'награда «Золотого магната II»') +
        PROMO_BADGES.filter(b => B[b.id]).map(b => tile(specialBadgeSVG(b, true), b.name, B[b.id], b.src)).join('') +
        spNow.map(b => tile(specialBadgeSVG(b, !!B[b.id]), b.name, B[b.id], b.src)).join(''); }
    $('badgeTitle').textContent = `Значки сезонов · ${save.seasonLog.length} из ${SEASON_YEAR}`;
    { const live = chaosStarted && !ONLINE_SOON ? [{ id: save.chaos.id, tier: chaosOf(save.chaos.pts), live: true }] : [], all = [...live, ...save.chaosLog.slice().reverse()];
      $('chaosBadgeTitle').textContent = `Значки Хаос-лиги · ${save.chaosLog.length}`;
      $('profChaosBadges').innerHTML = all.length ? all.map(x => `<div class="badge-tile ${x.live ? 'live' : ''}" style="--bc:${CHAOS_TIERS[x.tier].color}" title="Хаос-сезон ${x.id}: ${CHAOS_TIERS[x.tier].name}">${chaosBadgeSVG(x)}<b>Хаос-сезон ${x.id}</b><small>${x.live ? 'идёт' : CHAOS_TIERS[x.tier].name}</small></div>`).join('')
        : '<p class="empty-note" style="grid-column:1/-1">Значок выдаётся в конце каждого Хаос-сезона, в котором ты набрал хотя бы одно очко. Форма, цвет и знак — по ступени: Искра, Помеха, Сбой, Шторм, Разлом, Сингулярность.</p>'; }
    const liveSd = seasonData(save.season.id);
    const live = seasonStarted && !ONLINE_SOON ? { id: save.season.id, league: leagueOf(save.season.pts), pts: save.season.pts, name: liveSd.name, holiday: liveSd.holiday, live: true } : null;
    const all = [...save.seasonLog.slice().reverse(), ...(live ? [live] : [])].sort((p, q) => q.id - p.id);
    badgeList = all;
    $('profBadges').innerHTML = all.length ? all.map((x, i) => { const L = lgView(x.league, x.holiday);
      return `<button class="badge-tile ${x.live ? 'live' : ''}" data-b="${i}" aria-pressed="false" style="--bc:${L.color}">${badgeSVG(x)}<b>${x.name || 'Сезон ' + x.id}</b><small>${x.live ? 'идёт' : L.name}</small></button>`; }).join('')
      : '<p class="empty-note" style="grid-column:1/-1">Значок выдаётся в конце каждого сезона, в котором ты набрал хотя бы одно очко. Форма значка зависит от лиги: медаль, щит, шестиугольник, восьмиугольник, ромб или звезда.</p>';
    $('badgeInfo').hidden = true;
    $('profSeasons').innerHTML = [ONLINE_SOON ? '' : `<li><span>Сезон ${save.season.id} (идёт)</span><span class="rw" style="color:${L.color}">${L.name} · ${save.season.pts}</span></li>`,
      ...save.seasonLog.slice().reverse().map(x => `<li><span>Сезон ${x.id}${x.name ? ` «${x.name}»` : ''}</span><span class="rw" style="color:${lgView(x.league, x.holiday).color}">${lgView(x.league, x.holiday).name} · ${x.pts}</span></li>`)].join('');
    requestAnimationFrame(drawProfChart);
    $('ptStats').textContent = `${hours} ч в игре · раундов ${T.rounds}`;
    $('ptMastery').textContent = $('psMastery').textContent.replace(/^· /, '');
    $('ptBadges').textContent = `${$('psSpecial').textContent.replace(/^· /, '')} · сезонов ${save.seasonLog.length + save.chaosLog.length}`;
    $('ptSeasons').textContent = `лига: ${save.seasonLog.length} · Хаос: ${save.chaosLog.length}`;
    { const st = actStreak(), md = actMonthDays(); $('ptActivity').textContent = st ? `серия ${st} ${plural(st, 'день', 'дня', 'дней')} подряд` : `за месяц: ${md} ${plural(md, 'день', 'дня', 'дней')}`; }
    // the leagues are closed: what was earned stays, empty places about them are not shown
    if (ONLINE_SOON) { $('ptBadges').textContent = $('psSpecial').textContent.replace(/^· /, ''); const none = !save.seasonLog.length && !save.recaps.length;
      for (const [el, off] of [[document.querySelector('[data-grp="pSeasons"]'), none], [$('badgeTitle').closest('details'), !save.seasonLog.length], [$('chaosBadgeTitle').closest('details'), !save.chaosLog.length], [$('psSeasons').closest('details'), !save.seasonLog.length]]) el.classList.toggle('lg-off', off);
      if (save.seasonLog.length) $('badgeTitle').textContent = `Значки сезонов · ${save.seasonLog.length}`; }
    renderActivity(); renderRecaps();
  }
  function renderProfChests() {
    const S = save.chestStats, sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
    const wk = k => save.chestDays.reduce((a, d) => a.map((v, i) => v + d[k][i]), [0, 0, 0]);
    const n = wk('n'), r = wk('r');
    const perH = a => a[0] >= 60 ? fmtD(a[2] / (a[0] / 3600)) : '–';
    const hrs = a => a[0] < 3600 ? `${Math.round(a[0] / 60)} мин` : `${fmtD(a[0] / 3600)} ч`;
    $('profChests').innerHTML = [
      ['Открыто всего', S.total], ['Не открыто', chestTotal()],
      ['В час · обычные бои', perH(n)], ...(ONLINE_SOON ? [] : [['В час · рейтинг', perH(r)]]),
    ].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('') +
      (ONLINE_SOON ? `<p class="info-note" style="grid-column:1/-1;margin:0">Сундуки за раунды за последние 7 дней: ${n[2]} за ${hrs(n)} (раундов: ${n[1]}). Ожидается около 2 в час.</p>` : `<p class="info-note" style="grid-column:1/-1;margin:0">Сундуки за раунды за последние 7 дней: обычные бои — ${n[2]} за ${hrs(n)} (раундов: ${n[1]}), рейтинг — ${r[2]} за ${hrs(r)} (боёв: ${r[1]}). Ожидается около 2 в час в обычных боях и около 3 в рейтинге.</p>`);
    $('chestDrawerCnt').textContent = `· с ${new Date(S.since).toLocaleDateString(KAPLI_LOC)}`;
    const rarCell = (o, k) => `<span style="color:${RARITY[k].color}">${o[k] || 0}</span>`;
    const tot = {}; Object.values(S.src).forEach(o => Object.entries(o).forEach(([k, v]) => tot[k] = (tot[k] || 0) + v));
    $('chestDrawerBody').innerHTML = !S.total ? '<p class="empty-note">Пока не открыто ни одного сундука. Счёт идёт с обновления 33.</p>' :
      '<table class="lg-odds ch-tab"><tr><th>Откуда</th><th>Всего</th>' + RAR_KEYS.map(k => `<th style="color:${RARITY[k].color}" title="${RARITY[k].name}">${{ common: 'Об.', rare: 'Ред.', epic: 'Эп.', legendary: 'Лег.' }[k]}</th>`).join('') + '</tr>' +
      Object.keys(CHEST_SRC).filter(k => sum(S.src[k])).map(k => `<tr><td>${CHEST_SRC[k]}</td><td>${sum(S.src[k])}</td>${RAR_KEYS.map(rk => `<td>${rarCell(S.src[k], rk)}</td>`).join('')}</tr>`).join('') +
      `<tr><td><b>Итого</b></td><td><b>${S.total}</b></td>${RAR_KEYS.map(rk => `<td><b>${rarCell(tot, rk)}</b></td>`).join('')}</tr></table>` +
      `<p class="info-note" style="margin:0">Гарантия легендарного: подряд без легендарного ${save.legPity || 0} из ${LEG_PITY}.</p>`;
  }
  $('chartDrawer').addEventListener('toggle', () => { if ($('chartDrawer').open) requestAnimationFrame(drawProfChart); });
  let badgeList = [];
  $('profBadges').addEventListener('click', e => {
    const b = e.target.closest('.badge-tile'); if (!b) return;
    const x = badgeList[+b.dataset.b], L = lgView(x.league, x.holiday);
    document.querySelectorAll('#profBadges .badge-tile').forEach(t => t.setAttribute('aria-pressed', t === b));
    const info = $('badgeInfo'); info.style.setProperty('--bc', L.color); info.innerHTML = badgeDesc(x, x.live); info.hidden = false;
  });
  function drawProfChart() {
    const cv = $('profChart'), w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (!w) return;
    cv.width = w * dpr; cv.height = h * dpr;
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    const data = save.history, padB = 16, padT = 16;
    x.fillStyle = tok('--muted'); x.font = `600 11px ${tok('--body')}`;
    if (!data.length) { x.textAlign = 'center'; x.fillText('Сыграй раунд, и здесь появится график', w / 2, h / 2); return; }
    const max = Math.max(...data.map(d => d.m), 10), bw = (w - 4) / 30;
    x.strokeStyle = tok('--line'); x.lineWidth = 1;
    [0, .5, 1].forEach(f => { const y = padT + f * (h - padT - padB); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); });
    data.forEach((d, i) => {
      const bh = d.m / max * (h - padT - padB), bx = 2 + i * bw;
      x.fillStyle = d.m === max ? tok('--gold') : tok('--food');
      x.globalAlpha = .85; x.fillRect(bx + 1, h - padB - bh, Math.max(2, bw - 3), bh); x.globalAlpha = 1;
    });
    x.fillStyle = tok('--muted'); x.textAlign = 'left'; x.fillText(`макс. ${max}`, 2, 11);
    x.textAlign = 'right'; x.fillText(`${data.length} раунд(ов)`, w - 2, h - 3);
  }
  // grouped cards (Profile, Information): tiles open a group; «←» returns to the tiles
  function resetGroups(card) { card.querySelectorAll('.g-tiles, .g-hide').forEach(x => x.hidden = false); card.querySelectorAll('[data-grpid]').forEach(g => g.hidden = true); }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-grp]');
    if (t) { const card = t.closest('.card'); card.querySelectorAll('.g-tiles, .g-hide').forEach(x => x.hidden = true);
      card.querySelectorAll('[data-grpid]').forEach(g => g.hidden = g.dataset.grpid !== t.dataset.grp);
      $('overlay').scrollTop = 0; if (t.dataset.grp === 'pStats') requestAnimationFrame(drawProfChart);
      const f = card.querySelector(`[data-grpid="${t.dataset.grp}"] summary`); if (f) f.focus(); return; }
    const bk = e.target.closest('[data-grpback]');
    if (bk) { const card = bk.closest('.card'), from = bk.closest('[data-grpid]').dataset.grpid; resetGroups(card); $('overlay').scrollTop = 0; const tl = card.querySelector(`[data-grp="${from}"]`); if (tl) tl.focus(); }
  });
  // the account chip at the top of the menu opens the profile; the account window is one tap further (button in the profile)
  function openProfile() { resetGroups($('profileCard')); showCard('profileCard'); renderProfile(); $('profBack').focus(); }
  $('acctChip').addEventListener('click', openProfile);
  $('profBack').addEventListener('click', () => { showCard('menuCard'); $('acctChip').focus(); });
  $('profAcct').addEventListener('click', () => Net.openAccount(undefined, 'profileCard'));
  document.querySelector('[data-grp="pDecor"]').addEventListener('click', () => setTimeout(openDecorEditor, 0));
  $('pdTabs').addEventListener('click', e => { const b = e.target.closest('[data-pd]'); if (b) { pdTab = b.dataset.pd; renderDecorEditor(); } });
  $('pdGrid').addEventListener('click', e => {
    const sb = e.target.closest('[data-shelf]');
    if (sb) { const id = sb.dataset.shelf, cur = (pdDraft.shelf || []).filter(x => x[0] !== id), had = cur.length !== (pdDraft.shelf || []).length;
      pdDraft = { ...pdDraft, shelf: had ? cur : [...cur, [id, achTier(achById(id))]].slice(-3) }; renderDecorEditor();
      const again = document.querySelector(`[data-shelf="${id}"]`); if (again) again.focus({ preventScroll: true }); return; }
    const eye = e.target.closest('[data-peye]'); if (eye) { decorEye(eye.dataset.peye, eye.dataset.pid); return; }
    const b = e.target.closest('[data-pk]'); if (!b) return; pdDraft = { ...pdDraft, [b.dataset.pk]: b.dataset.pid }; if (b.dataset.pk === 'bg') pdDraft.bgf = PBG_EVO[b.dataset.pid] ? pbgForm(b.dataset.pid) : undefined;
    renderDecorTop(); $('pdGrid').querySelectorAll(`[data-pk="${b.dataset.pk}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('pdApply').addEventListener('click', applyDecor);
  $('pcClose').addEventListener('click', closePlayerCard);
  $('pcBody').addEventListener('click', e => { const box = $('pcSocial'); if (box && box.contains(e.target)) Net.pcSocialClick(e, box); });
  $('pcModal').addEventListener('click', e => { if (e.target === $('pcModal')) closePlayerCard(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('pcModal').hidden) { e.stopPropagation(); closePlayerCard(); } }, true);

  // menus scroll by script on touch screens: some app viewers swallow native vertical swipes.
  // A swipe first scrolls the nearest inner scrollable list (e.g. the profile decor grid),
  // and hands the rest to the overlay once that list reaches its edge.
  (function menuScroll() {
    const ov = $('overlay');
    // chain: inner scrollable lists under the finger, then the overlay; pos is tracked as
    // absolute offsets from the touch start, so browsers that round scrollTop lose nothing
    let y0 = null, lastY = 0, lastT = 0, vel = 0, raf = 0, chain = [], base = [], total = 0;
    const scrollable = el => { if (el.scrollHeight <= el.clientHeight + 1) return false; const o = getComputedStyle(el).overflowY; return o === 'auto' || o === 'scroll'; };
    const apply = () => {
      let rest = total;
      chain.forEach((el, i) => {
        const max = Math.max(0, el.scrollHeight - el.clientHeight);
        const to = Math.min(max, Math.max(0, base[i] + rest));
        if (Math.round(el.scrollTop) !== Math.round(to)) el.scrollTop = to;
        rest -= to - base[i];
      });
      return rest;
    };
    ov.addEventListener('touchstart', e => {
      if (e.touches.length !== 1 || e.target.closest('input[type="range"]')) { y0 = null; return; }
      cancelAnimationFrame(raf);
      chain = [];
      for (let el = e.target; el && el !== ov; el = el.parentElement) if (scrollable(el)) chain.push(el);
      chain.push(ov);
      base = chain.map(el => el.scrollTop); total = 0;
      y0 = lastY = e.touches[0].clientY; lastT = performance.now(); vel = 0;
    }, { passive: true });
    ov.addEventListener('touchmove', e => {
      if (y0 === null) return;
      const y = e.touches[0].clientY, t = performance.now();
      total = y0 - y; apply();
      vel = (lastY - y) / Math.max(1, t - lastT); lastY = y; lastT = t;
      e.preventDefault();
    }, { passive: false });
    const end = () => {
      if (y0 === null) return;
      y0 = null;
      let v = vel * 16, rest = apply();
      const step = () => {
        if (Math.abs(v) < 0.5) return;
        total += v;
        const r = apply();
        if (Math.abs(r - rest - v) < 0.01) return;   // nothing moved: every list hit its edge
        rest = r; v *= 0.94; raf = requestAnimationFrame(step);
      };
      step();
    };
    ov.addEventListener('touchend', end);
    ov.addEventListener('touchcancel', end);
  })();

