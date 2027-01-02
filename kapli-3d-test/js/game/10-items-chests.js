  // ================= item details (wardrobe and pets) =================
  let imFx = null, imFxSlot = null, imFxT = 0, imFxEat = 0, imPremFx = false, imPremTrail = null, imPremEat = null, imPremEatT = 0, imBgId = null;   // 2.8: a premium skin's window can show its own trail and eat effect
  let imR = null, imScene, imCam, imObj = null, imVis = null, imKind = '', imId = '', imAnim = 0, imReturn = null;
  function imInit() {
    imR = new THREE.WebGLRenderer({ canvas: $('imCanvas'), antialias: true, alpha: true });
    imR.setPixelRatio(1); imR.setSize(480, 480, false); imR.setClearColor(0x000000, 0);
    imScene = new THREE.Scene();
    imScene.add(new THREE.HemisphereLight(0xb4a8ff, 0x0e0624, .9));
    const d = new THREE.DirectionalLight(0xf4f0ff, .75); d.position.set(2, 3, 4); imScene.add(d);
    imCam = new THREE.PerspectiveCamera(35, 1, .1, 80);
  }
  // a blob like the in-game one, built for the preview only
  function previewBlob(s, stars, hat) {
    const col = new THREE.Color(s.color);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .45, roughness: .22, metalness: .1, transparent: true, opacity: .9 }));   // 2.9: transparent like the arena drop — glass skins rendered solid white in previews
    const glow = glowSprite(s.color, 3.2, .85); mesh.add(glow);
    const eyesP = [-0.35, 0.35].map(x => { const e = new THREE.Mesh(eyeGeo, eyeMat); e.position.set(x, 0.35, 0.86); const pu = new THREE.Mesh(pupilGeo, pupilMat); pu.position.set(0, 0, .09); e.add(pu); mesh.add(e); return e; });
    const crown = makeCrown(); crown.visible = false; mesh.add(crown);
    const v = { mesh, glow, crown, eyesP, ring: { material: new THREE.MeshBasicMaterial() }, jig: 0, mine: true };
    applySkin(v, s, stars, hat);
    return v;
  }
  const SLOT_NAME = { trail: 'След за каплей', aura: 'Аура вокруг капли', eat: 'Эффект при поедании' };
  const HEAD_NAME = { windkey: 'заводной ключ', ring: 'кольцо планеты', cap: 'шляпка гриба', icecrown: 'ледяная корона', gradcap: 'шапочка выпускника', shards: 'кристаллы на орбите', swarm: 'рой', portal: 'портальные кольца', stem: 'хвостик тыквы с огоньком', flame: 'пламя', antenna: 'антенны', halo: 'нимб', gem: 'парящий кристалл', star: 'звезда', horns: 'рожки', wings: 'крылья', moons: 'три луны', coins: 'стопка монет', nova: 'звёздный взрыв', laurel: 'лавровый венок', prism: 'вращающаяся призма',
    lemon: 'долька лимона и трубочка', fragments: 'осколки на орбите', warhelm: 'рогатый шлем', crest: 'герб лиги', cuphandles: 'ручки кубка', starcrown: 'корона из звёзд', coincrown: 'корона из монет',   // 2.8: these showed the raw id («fragments»)
    starwings: 'звёздные крылья', icetail: 'ледяной хвост', beams: 'лучи', qdots: 'квантовые точки', snowcrown: 'снежная корона', heartwings: 'крылья-сердца', mimicmaw: 'пасть мимика', frostbreath: 'морозное дыхание', raycrown: 'корона из лучей', firewings: 'огненные крылья', tentacles: 'щупальца', mintleaf: 'листик мяты', cap2: 'шляпка гриба' };
  const PATTERN_NAME = { icefacet: 'ледяные грани', snowflakes: 'снежинки', quantum: 'квантовые волны', facets2: 'сапфировые грани', supernova: 'взрыв звезды', mint: 'мятные завитки', neontube: 'неоновые трубки', neongrid: 'неоновая сетка', titan2: 'титановая броня', hscales: 'багровая чешуя', stem: 'ножка гриба', frost2: 'морозные узоры', sun2: 'раскалённая звезда', glitch2: 'битый экран', notebook: 'тетрадь в клетку',
    stripes: 'полоски', dots: 'горошек', gradient: 'градиент', grid: 'сетка', zigzag: 'зигзаг', rings: 'кольца', stars: 'звёзды',
    waves: 'волны', spiral: 'спираль', marble: 'мрамор', hex: 'соты', scales: 'чешуя', circuit: 'микросхема', cracks: 'трещины', bubbles: 'пузыри', sunset: 'закат', synth: 'синтвейв',
    aurora: 'северное сияние', swirl: 'галактика', glitch: 'цифровой сбой', code: 'бегущий код', plates: 'бронеплиты', hearts: 'сердечки', ribs: 'тыквенные дольки', snow: 'снегопад',
    melon: 'арбузная корка', amanita: 'пятна мухомора', branches: 'ветви-молнии', scan: 'развёртка голограммы', facets: 'грани', fractal: 'фрактал', vortex: 'воронка', meteors: 'метеоры',
    tiger: 'тигровые полосы', laurel: 'лавры', ocean2: 'океан', pcb: 'печатная плата', tiger2: 'неоновый тигр', scales2: 'крупная чешуя', meteors2: 'метеорный поток', synth2: 'ретро-закат',
    holo2: 'голограмма', shatter: 'осколки', chest: 'сундук', medal: 'медаль', feathers: 'перья' };
  // the 'live' pattern draws a different moving picture for each skin
  const LIVE_NAME = { aquarium: 'аквариум', pulsar: 'пульсар', jack: 'светильник Джека', queen: 'бархат с сердцами', engrave: 'гравировка', watch: 'циферблат', spring: 'часовая спираль', moon: 'лунная поверхность', volcano: 'вулкан' };
  const MAT_NAME = { chrome: 'зеркальный металл', glass: 'стекло', jelly: 'желе', crystal: 'кристалл', rim: 'неоновый контур', magma: 'раскалённый камень', matte: 'матовый камень' };
  const ANIM_NAME = { breath: 'дышит', heartbeat: 'бьётся как сердце', flicker: 'мерцает как неон', glitch: 'сбоит', magma: 'трещины пульсируют', dissolve: 'рассыпается и собирается', chameleon: 'меняет цвет от скорости', twin: 'двоится' };
  function sourceText(x) {
    if (x.evoSrc) return x.evoSrc;
    if (x.premium) return 'раздел «Премиум» в магазине';
    if (save.archived && save.archived.includes(x.id)) return 'куплен в архиве сезонов';
    if (x.legend) return `легендарное достижение «${LEGEND.find(l => l.id === x.legend).name}»`;
    if (x.skill) return 'все мастерские достижения';
    if (x.craft && CR_RETIRED.has(x.id)) return 'был в Мастерской, серия «Хронос» — больше не создаётся, остаётся у тех, кто успел';
    if (x.craft) return `Мастерская, серия «${(PACKS.find(pk => pk.id === packOf(x.id)) || PACKS[0]).name}» · ${RARITY[x.craft].name.toLowerCase()}: создаётся только из осколков`;
    if (x.prestige) return `престиж после 50-го уровня, ${x.prestige}`;
    if (x.tut) return 'награда за обучение';
    if (x.chaos === 'vet') return '25 сезонов Хаос-лиги в «Сингулярности»';
    if (x.chaosQ) return `Хаос-лига, ${['I', 'II', 'III', 'IV'][x.chaosQ - 1]} квартал: первый сезон в «Разломе» или выше`;
    if (x.raidB !== undefined) return `«Босс-рейд»: вся лестница недели босса «${RAID_NAMES[x.raidB]}» — есть только у него`;
    if (x.old && x.raid) return 'архивный трофей рейда: больше не выдаётся, остаётся у тех, кто его получил';
    if (x.raidQ) return `Босс-рейд: победа в ${['I', 'II', 'III', 'IV'][x.raidQ - 1]} квартале года`;
    if (x.chaos) return `Хаос-лига, сезон ${x.chaos}: «Разлом» или «Сингулярность»`;
    if (x.raid) return 'трофей босс-рейда';
    if (x.special === 'raid') return 'первая победа в босс-рейде';
    if (x.special === 'league') return 'лига «Неон» в конце сезона';
    if (x.lchest) return `сундук лиги · ${RARITY[x.lchest].name.toLowerCase()}`;
    if (x.chest) return `сундук · ${RARITY[x.chest].name.toLowerCase()}`;
    if (x.ex || CHALLENGES.some(c => c.reward && c.reward[1] === x.id)) { const ch = CHALLENGES.find(c => c.reward && c.reward[1] === x.id); return ch ? `испытание «${ch.name}»` : 'испытание'; }
    if (x.holiday) return `праздник «${HOLIDAYS[x.holiday].name}»`;
    if (x.season) return 'награда сезона лиги';
    return x.price ? `магазин · ${fmtN(x.price)} ◆${x.lvl > 1 ? `, с ${x.lvl} уровня` : ''}` : 'есть с самого начала';
  }
  const colsWith = id => COLLECTIONS.filter(c => colItems(c).includes(id)).map(c => `«${c.name}» ${colOwned(c)}/${colItems(c).length}${save.colDone.includes(c.id) ? ' ✓' : ''}`).join(', ');
  function openItem(ref) {
    if (String(ref).startsWith('chatbg:')) { if (Net.previewChatTheme) Net.previewChatTheme(ref.slice(7)); return; }   // chat scenes: the same full-screen preview as in the chat
    const [kind, ...rest] = ref.split(':'), id = rest.join(':');
    imKind = kind; imId = id; imReturn = document.activeElement; imFxT = 0; imFxEat = 0; if (imFx) { imFx.owner = null; imFx.fired = false; }
    if (!imR) imInit();
    if (imObj) { imScene.remove(imObj); imObj = null; } imVis = null; imFxSlot = null; imPremTrail = imPremEat = null; if (imFx) imFx.clear();
    let name = '', tag = '', rows = [], flat = '', act = '';
    const rarTag = r => r ? `<span class="badge-r" style="color:${RARITY[r].color}">${RARITY[r].name}</span>` : '';
    if (kind === 'skin') {
      const k = SKINS.find(x => x.id === id), st = starsOf(k);
      name = k.name; tag = rarTag(k.chest || k.lchest || k.craft) + sourceBadge(k).replace(/<span class="badge-r[^>]*>[^<]*<\/span>/, '');
      imVis = previewBlob(k, st, null); imObj = imVis.mesh; imVis.look = k;
      if (EVO[id] && evoPv[id]) { imVis.evoF = evoPv[id]; evoApply(imVis, k, true); }
      if (k.premium && imPremFx) { imFxSlot = 'trail'; imPremTrail = k.ptrail; imPremEat = k.peat; imPremEatT = 0; }
      const look = k.craft || k.premium ? k.sig : [k.pattern ? `узор «${(k.pattern === 'live' && LIVE_NAME[k.live]) || PATTERN_NAME[k.pattern] || k.pattern}»` : 'однотонный', k.mat && MAT_NAME[k.mat], k.anim && ANIM_NAME[k.anim], k.flow && 'живой узор', k.glow && 'свечение', k.pulse && 'пульсация', k.holo && 'голограмма (переливается)', k.rainbow && 'радужный перелив', k.crown && 'корона'].filter(Boolean).join(', ');
      if (k.setting || SKIN_SETTING[id]) rows.push(['Сеттинг', `«${k.setting || SKIN_SETTING[id]}»`]);   // 2.8: the world a skin belongs to (premium first; the rest later)
      rows.push(['Откуда', EVO[id] ? `${sourceText(k)} — это форма I` : sourceText(k)], ['Вид', EVO[id] ? k.sig : look]);
      if (EVO[id]) { const E = EVO[id], n = evoOpen(id), cur = evoForm(id), freshF = (save.evoNew || {})[id] || 0; if (freshF) { delete save.evoNew[id]; persist(); }
        if (E.rar) tag = '<span class="badge-r" style="color:#ff3d2d">Хардкор</span>' + tag;
        tag += `<span class="badge-ex evo-tag"><svg viewBox="0 0 24 24" aria-hidden="true">${DI.dna}</svg>эволюция</span>`;
        const shown = evoPv[id] || Math.max(1, cur);
        const R = ['', 'I', 'II', 'III'], own = save.skins.includes(id);
        // 2.7: a tap on a form only shows it; the button below puts it on (it used to be put on silently)
        rows.push(['Эволюция', `<span class="evo-forms">${[1, 2, 3].map(f => f <= n && own ? `<button type="button" class="evo-f${f === shown ? ' on' : ''}${f === cur ? ' worn' : ''}${f === freshF && f !== cur ? ' fresh' : ''}" data-evof="${f}">${R[f]}<small>${f === cur ? 'надета' : f === freshF ? 'новая!' : E.need[f - 1]}</small></button>` : `<button type="button" class="evo-f lock${f === shown ? ' on' : ''}" data-evopv="${f}" title="Посмотреть форму · ${E.need[f - 1]} ${E.unit}">🔒 ${R[f]}<small>${E.need[f - 1]}</small></button>`).join('')}</span>` +
          `<small class="evo-u">${[1, 2, 3].map(f => `${R[f]} — ${E.need[f - 1]}`).join(' · ')}${E.unit ? ' ' + E.unit : ''}</small>` +
          (evoPv[id] && !(evoPv[id] <= n && own) ? `<small class="evo-u" style="color:#ffd23f">Это предпросмотр формы ${R[evoPv[id]]} — она ещё закрыта</small>` : `<small class="evo-u evo-hint">нажми на форму, чтобы посмотреть${own && n > 1 ? '; надеть — кнопкой ниже' : ''}</small>`)],
          ['Свои эффекты', 'след, аура, предмет над головой и эффект поедания — свои и растут с формой; дополнительные не надеваются']); }
      if (k.head && !k.premium) rows.push(['Над головой', HEAD_NAME[k.head] || k.head]);   // premium: the head is part of the skin, described in «Вид»
      if (isShiny(k)) rows.push(['Блик', k.shine === 'bolt' ? 'молния' : 'полоса']);
      if (k.chest || k.lchest) rows.push(['Звёзды', `${'★'.repeat(st)}${'☆'.repeat(3 - st)} — ${st ? STAR_TEXT[st] + `; бонус, пока скин надет: ${starBonusOf(k).text(st)}` : `пока нет; звёзды этого скина дадут: ${STAR_BONUS[k.chest || k.lchest].text(1)} за каждую`}${st < 3 ? `. Следующая за повтор из сундука: ${STAR_TEXT[st + 1]}` : ''}`]);
      const cw = colsWith(id); if (cw) rows.push(['Коллекция', cw]);
      if (save.hat) rows.push(['Сейчас надето', `${HATS[save.hat].name} вместо предмета скина`]);
      act = !save.skins.includes(id) ? `<button class="btn ghost" disabled>${k.craft ? 'Создаётся в мастерской' : buyable(k) ? 'Купить можно в магазине' : 'Ещё не получен'}</button>` : save.skin === id ? '<button class="btn ghost" disabled>Выбран</button>' : `<button class="btn" data-act="skin-${id}">Выбрать</button>`;
      if (k.premium) act = (TEST_MODE ? (save.skin === id ? '<button class="btn ghost" disabled>Надет · примерка</button>' : '<button class="btn" data-premtry="1">Примерить (тест)</button>') : '') + (k.ptrail ? `<button class="btn" data-premfx="1">${imPremFx ? 'Показать скин' : 'След и поедание'}</button>` : '') + `<button class="btn ghost" disabled>Премиум · скоро</button>`;
      if (EVO[id] && save.skins.includes(id)) {   // the button names the form it puts on
        const R = ['', 'I', 'II', 'III'], n = evoOpen(id), cur = Math.max(1, evoForm(id)), pv = evoPv[id] && evoPv[id] <= n ? evoPv[id] : cur;
        act = save.skin === id ? (pv === cur ? `<button class="btn ghost" disabled>Выбран · форма ${R[cur]}</button>` : `<button class="btn" data-evoset="${pv}">Применить форму ${R[pv]}</button>`)
          : `<button class="btn" data-act="skin-${id}" data-evoset="${pv}">Выбрать · форма ${R[pv]}</button>`;
      }
    } else if (kind === 'fx') {
      const f = FX.find(x => x.id === id), on = save.fx[f.slot] === id;
      name = f.name; tag = rarTag(f.chest || f.lchest || f.craft) + `<span class="badge-ex">${SLOT_NAME[f.slot]}</span>`;
      rows.push(['Что делает', f.desc], ['Откуда', sourceText(f)]);
      const cw = colsWith(id); if (cw) rows.push(['Коллекция', cw]);
      if (f.slot === 'aura') { const sc = skin().color; imVis = previewBlob(skin(), 0, save.hat); imObj = imVis.mesh; imVis.look = skin(); setAura(imVis, id, sc); }
      else { imVis = previewBlob(skin(), 0, save.hat); imObj = imVis.mesh; imVis.look = skin(); imFxSlot = f.slot; }
      act = !save.fxOwned.includes(id) ? `<button class="btn ghost" disabled>${f.craft ? 'Создаётся в мастерской' : buyable(f) ? 'Купить можно в магазине' : 'Ещё не получен'}</button>` : `<button class="btn ${on ? 'ghost' : ''}" data-act="fx-${id}">${on ? 'Снять' : 'Надеть'}</button>`;
    } else if (kind === 'pet') {
      const pt = petById(id), own = save.pets.includes(id), on = save.pet === id, B = PET_BONUS[pt.bonus];
      const prr = pt.chest || pt.lchest || pt.craft;   // 2.7: the tier is not repeated when it says the same as the rarity («РЕДКИЙ РЕДКИЙ»)
      name = pt.name; tag = rarTag(prr) + (pt.tier && !(prr && RARITY[prr].name.toLowerCase() === String(pt.tier).toLowerCase()) ? `<span class="badge-ex">${pt.tier}</span>` : '');
      const g = buildPet(pt); scene.remove(g); g.visible = true; g.position.set(0, 0, 0); imObj = g;
      rows.push(['Вид', PET_SPECIES[pt.species]], ['Бонус', `${B.name}: ${B.text(pt.lv)}`], ...(pt.craft ? [] : [['Сила', `уровень ${pt.lv} из 3`]]),
        ['Откуда', pt.craft ? sourceText(pt) : save.archived && save.archived.includes(pt.id) ? 'куплен в архиве сезонов' : pt.legend ? `легендарное достижение «${LEGEND.find(l => l.id === pt.legend).name}»` : pt.lchest ? 'сундук лиги' : pt.chest ? 'сундук' : pt.holiday ? 'праздничная лига' : `лига «${pt.tier}» в конце сезона`], ['В лиге', 'бонус не действует в рейтинговом бою']);
      act = own ? `<button class="btn ${on ? 'ghost' : ''}" data-act="pet-${id}">${on ? 'Убрать' : 'Взять'}</button>` : '<button class="btn ghost" disabled>Ещё не получен</button>';
    } else if (kind === 'hat') {
      const own = save.hats.includes(id), on = save.hat === id, col = COLLECTIONS.find(c => c.hat === id);
      name = HATS[id].name; tag = '<span class="badge-ex">предмет над головой</span>';
      imVis = previewBlob(skin(), 0, id); imObj = imVis.mesh; imVis.look = skin();
      rows.push(['Откуда', col ? `коллекция «${col.name}» (${colOwned(col)}/${colItems(col).length})` : HATS[id].src], ['Как носить', 'на любом скине, вместо его короны или предмета']);
      act = own ? `<button class="btn ${on ? 'ghost' : ''}" data-act="hat-${id}">${on ? 'Снять' : 'Надеть'}</button>` : `<button class="btn ghost" disabled>${col ? 'Собери коллекцию' : 'Ещё не получен'}</button>`;
    } else if (kind === 'pbg') {
      const b = pbgById(id), own = (save.pbg || []).includes(id), on = (save.pc || {}).bg === id;
      name = b.name; tag = rarTag(b.rar) + '<span class="badge-ex">фон профиля</span>';
      flat = `<span class="im-pbg"><canvas data-pbg="${pbgKey(id)}"></canvas><span class="im-pbg-av">${pcAvatar({ skin: save.skin, frame: save.frame }, 64)}</span></span>`;
      if (b.setting) rows.push(['Сеттинг', `«${b.setting}»`]);
      rows.push(['Где видно', 'фон твоей карточки игрока: в профиле, в рейтинге и у друзей'], ['Откуда', b.craft ? `Мастерская, серия «${(PACKS.find(pk => pk.id === packOf(id)) || PACKS[0]).name}»: создаётся только из осколков` : b.old ? `${b.src} · больше не выдаётся (архив)` : b.src]);
      act = own ? (on ? '<button class="btn ghost" disabled>Стоит в профиле</button>' : `<button class="btn" data-act="pbg-${id}">Поставить в профиль</button>`) : `<button class="btn ghost" disabled>${b.craft ? 'Создаётся в мастерской' : 'Ещё не получен'}</button>`;
    } else if (kind === 'abil') {
      const a = abilById(id), own = save.abil.owned.includes(id);
      name = a.name; tag = (a.cr ? rarTag('legendary') : '') + '<span class="badge-ex">способность</span>';
      flat = `<span class="im-abil" style="--ac:${a.color}"><b>${a.icon}</b></span>`;
      rows.push(['Что делает', a.desc + '.'], ['Перезарядка', `${a.cd} с`], ['Где работает', a.cr ? 'только обычные режимы, без улучшений; в рейтинге и Хаос-лиге её нет' : a.xa ? 'эксклюзив Хаос-лиги' : 'обычные режимы и Хаос-лига'],
        ['Откуда', a.cr ? `Мастерская, серия «${(PACKS.find(pk => pk.id === packOf(id)) || PACKS[0]).name}»: создаётся только из осколков` : a.xa ? 'Хаос-лига, «Сингулярность»' : 'магазин']);
      act = `<button class="btn ghost" disabled>${own ? 'Есть · ставится в билд в «Коллекции»' : a.cr ? 'Создаётся в мастерской' : 'Ещё нет'}</button>`;
    } else if (kind === 'deco') {
      const d = decorById(id), on = (d.kind === 'frame' ? save.frame : save.title) === id, own = save.decor.includes(id);
      name = d.name; tag = rarTag(decoRarity(d)) + `<span class="badge-ex">${d.kind === 'frame' ? 'рамка имени' : 'титул'}</span>`;
      flat = d.kind === 'frame' ? `<span class="im-frame">${pcAvatar({ skin: save.skin, frame: id }, 110)}${decoPreview(d)}</span>` : decoPreview(d);
      rows.push(['Где видно', d.kind === 'frame' ? 'рамка вокруг твоего имени в таблице лидеров и в профиле' : 'подпись после твоего имени в таблице лидеров и в профиле'],
        ['Откуда', d.old || d.src ? decoSource(d).replace(/\.$/, '') : d.craft ? decoSource(d).replace(/\.$/, '') : d.chaos ? decoSource(d).replace(/\.$/, '') : d.level ? `${d.level}-й уровень игрока` : d.skill ? (d.skill === 'all' ? 'все мастерские достижения' : `мастерское достижение «${SKILL.find(k => k.id === d.skill).name}»`) : d.legend ? `легендарное достижение «${LEGEND.find(l => l.id === d.legend).name}»` : d.league !== undefined ? 'награда лиги в конце сезона' : d.col ? 'награда за коллекцию эффектов' : d.mastery === 'all' ? 'мастерство «Легенда» во всех режимах' : d.mastery ? `мастерство режима «${MODES[d.mastery].name}» (${d.kind === 'frame' ? 'уровень «Золото»' : 'уровень «Легенда»'})` : d.chest ? `сундук · ${RARITY[d.chest].name.toLowerCase()}` : decoSource(d).replace(/\.$/, '')]);
      act = save.decor.includes(id) ? `<button class="btn ${on ? 'ghost' : ''}" data-act="deco-${id}">${on ? 'Снять' : 'Выбрать'}</button>` : `<button class="btn ghost" disabled>${d.craft ? 'Создаётся в мастерской' : 'Ещё не получена'}</button>`;
    } else if (kind === 'arena') {
      const a = ARENAS.find(x => x.id === id), on = save.arena === id;
      name = a.name; tag = '<span class="badge-ex">тема арены</span>' + (a.exclusive ? '<span class="badge-ex badge-legend">эксклюзив</span>' : '');
      flat = `<span class="arena-pv" style="--fl:${a.floor};--gr:${a.grid};--rm:${a.rim}"></span>`;
      rows.push(['Что меняет', a.desc], ['Особенность', `${ARENA_FX[a.id] || '—'} (только в обычных режимах)`], ['Частицы', ({ embers: 'искры', snow: 'снег', bubbles: 'пузыри', fireflies: 'светлячки', sand: 'песок', rain: 'цифровой дождь', cosmos: 'мерцающие звёзды', gold: 'золотые искры', petals: 'лепестки сакуры', ash: 'пепел и искры', aurora: 'переливы сияния в небе', retro: 'неоновые искры и солнце на горизонте' })[a.fx] || 'нет'],
        ['Откуда', a.src ? a.src : a.legend ? `легендарное достижение «${LEGEND.find(l => l.id === a.legend).name}»` : a.price ? `магазин · ${fmtN(a.price)} ◆` : 'есть с самого начала']);
      act = `<button class="btn ghost" data-apv="${id}">👁 Посмотреть арену</button>` + (on ? '<button class="btn ghost" disabled>Выбрана</button>' : `<button class="btn" data-act="arena-${id}">Выбрать</button>`);
    }
    {   // the way to get it is closed until the online: the card says so
      const at = { skin: [SKINS, save.skins], fx: [FX, save.fxOwned], pet: [PETS, save.pets], deco: [DECOR, save.decor], pbg: [PBG, save.pbg || []], abil: [ABILITIES, save.abil.owned], arena: [ARENAS, save.arenas], hat: [[{ id }], save.hats] }[kind];
      if (at && !at[1].includes(id) && waitsOnline(kind === 'pbg' ? 'bg' : kind, at[0].find(x => x.id === id))) rows.splice(rows.findIndex(r => r[0] === 'Откуда') + 1, 0, ['Когда', `<span class="soon-when">${SOON_TXT}</span>`]);
    }
    $('imName').textContent = name; $('imTag').innerHTML = tag;
    $('imInfo').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('imActions').innerHTML = act + '<button class="btn ghost" id="imOk">Закрыть</button>';
    $('imFlat').innerHTML = flat; $('imFlat').hidden = !flat; $('imCanvas').hidden = !!flat; if (flat) pbgMount($('imFlat'));
    if (imObj) imScene.add(imObj);
    const big = kind === 'pet' ? 3.6 : imFxSlot === 'trail' ? 12.5 : imFxSlot ? 10 : imVis && imVis.aura ? auraDist(imVis.aura.userData.type, imVis.aura, 7.4) : imVis && imVis.evo ? 8.4 : 6.4, y = kind === 'pet' ? 0 : imFxSlot ? .4 : .6;
    if (imFxSlot && !imFx) imFx = makePreviewFx(imScene, 1, imCam);
    imR.setClearColor(imFxSlot ? '#160c36' : 0x000000, imFxSlot ? 1 : 0);   // glowing particles need a dark backdrop
    { const bgId = kind === 'skin' && SKINS.find(k => k.id === id)?.premium ? id : null; let bc = $('imBg');   // 2.8: a premium skin's own card backdrop behind the 3D view
      if (bgId && !bc) { bc = document.createElement('canvas'); bc.id = 'imBg'; bc.width = bc.height = 480; $('imCanvas').before(bc); }
      if (bc) bc.hidden = !bgId; imBgId = bgId; if (bgId) imR.setClearColor(0x000000, 0); }
    imCam.position.set(0, y + big * .28, big); imCam.lookAt(0, y, 0);
    $('itemModal').hidden = false; $('imClose').focus();
    cancelAnimationFrame(imAnim);
    const t0 = performance.now();
    const loop = now => {
      if ($('itemModal').hidden) return;
      if (imObj) {
        imObj.rotation.y = .5 + Math.sin((now - t0) / 1600) * .6;
        if (imKind === 'pet') animatePetLook(imObj, now);
        if (imFxSlot) {   // trail: the blob circles and leaves its trail; eat: a burst every 1.3 s
          const dt = Math.min(.05, (now - (imFxT || now)) / 1000); imFxT = now; imObj.rotation.y = 0;
          if (imFxSlot === 'trail') { const a = now / 900, x = Math.cos(a) * 2.4, z = Math.sin(a) * 2.4, hx = -Math.sin(a), hz = Math.cos(a);
            imObj.position.set(x, 0, z); imObj.rotation.y = Math.atan2(hx, hz);
            imFxEat += dt; const o = imFx.owner || (imFx.owner = pvOwner(imId, imVis));
            while (imFxEat > .03) { imFxEat -= .03; const b = (now - imFxEat * 1000) / 900; pvTrailStep(imFx, imPremTrail || imId, o, Math.cos(b) * 2.4, Math.sin(b) * 2.4, -Math.sin(b), Math.cos(b), now); }
            if (imPremEat && (imPremEatT += dt) > 1.8) { imPremEatT = 0; pvEat(imFx, imPremEat, x + hx * 1.6, z + hz * 1.6, imVis.look.color); } }
          else { imObj.position.set(0, 0, 0); if ((imFxEat += dt) > 1.3 || !imFx.fired) { imFxEat = 0; imFx.fired = true; pvEat(imFx, imId, 0, 1.4, skin().color); } }
          imFx.update(dt);
        }
        if (imVis) {
          const lk = imVis.look, v = imVis, m = v.mesh.material;
          animateHead(v, now); if (v.aura) animateAura(v, now);
          if (lk.pulse) { const k = .5 + .5 * Math.sin(now / 280); m.emissiveIntensity = .25 + .8 * k; v.glow.material.opacity = .5 + .5 * k; }
          if (lk.holo) { const h = ((lk.holoBase ?? .5) + (lk.holoSpan ?? .17) * (1 + Math.sin(now / 900))) % 1; m.color.setHSL(h, 1, .62); m.emissive.setHSL(h, 1, .5); v.glow.material.color.setHSL(h, 1, .6); }
          if (lk.rainbow) { const h = (now / 4000) % 1; m.color.setHSL(h, 1, .6); m.emissive.setHSL(h, 1, .5); v.glow.material.color.setHSL(h, 1, .6); }
          animateLook(v, now, null);
          if (v.starGlow && v.starGlow.visible) v.starGlow.material.opacity = .3 + .25 * Math.sin(now / 320);
        } else if (imKind === 'pet') imObj.position.y = Math.sin(now / 400) * .08;
        shineT.value = now / 1000;
        if (imBgId) { const bc = $('imBg'); try { premCardBg(bc.getContext('2d'), 480, 480, imBgId, now / 1000); } catch (e) {} }
        alphaSafe(imScene); imR.render(imScene, imCam);
      }
      imAnim = requestAnimationFrame(loop);
    };
    imAnim = requestAnimationFrame(loop);
  }
  function closeItem() {
    $('itemModal').hidden = true; cancelAnimationFrame(imAnim); evoPv = {};
    if (imReturn && imReturn.isConnected) imReturn.focus();
  }
  $('imClose').addEventListener('click', () => { imPremFx = false; closeItem(); });
  $('itemModal').addEventListener('click', e => {
    if (e.target === $('itemModal') || e.target.id === 'imOk') { closeItem(); return; }
    const pv = e.target.closest('button[data-apv]'); if (pv) { const ret = imReturn; closeItem(); openArenaPreview(pv.dataset.apv, ret && ret.id); return; }
    const ef = e.target.closest('button[data-evof]'); if (ef) { evoPv[imId] = +ef.dataset.evof; openItem(imKind + ':' + imId); return; }
    const es = e.target.closest('button[data-evoset]'); if (es) { const f = +es.dataset.evoset; save.evo = { ...(save.evo || {}), [imId]: f }; persist(); refreshSkin(); toast(`Форма ${['', 'I', 'II', 'III'][f]} надета`);
      if (!es.dataset.act) { openItem(imKind + ':' + imId); return; } }
    if (e.target.closest('button[data-premfx]')) { imPremFx = !imPremFx; openItem(imKind + ':' + imId); return; }
    if (TEST_MODE && e.target.closest('button[data-premtry]')) { save.skin = imId; persist(); refreshSkin(); toast('Премиум-скин надет для примерки (только в тестовой версии)'); openItem(imKind + ':' + imId); return; }   // test copy only: try a premium skin on for free (it is not added to the owned skins)
    const ep = e.target.closest('button[data-evopv]'); if (ep) { evoPv[imId] = +ep.dataset.evopv; openItem(imKind + ':' + imId); return; }
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const orig = $(b.dataset.act);
    if (orig && !orig.disabled) orig.click();
    else if (b.dataset.act.startsWith('pbg-')) { save.pc = { ...(save.pc || {}), bg: imId }; persist(); try { Net.pushShowcase(); } catch (er) {} toast('Фон профиля поставлен'); }
    else if (b.dataset.act.startsWith('pet-')) { save.pet = save.pet === imId ? null : imId; applyPet(); persist(); renderShop(); }
    openItem(imKind + ':' + imId);   // refresh the window after the change
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('itemModal').hidden) { e.stopPropagation(); closeItem(); } }, true);
  $('shop').addEventListener('click', e => {
    const t = e.target.closest('[data-info]');
    if (t && !e.target.closest('button, select, label')) openItem(t.dataset.info);
  });
  $('shop').addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-info]')) { e.preventDefault(); openItem(e.target.dataset.info); }
  });

  // ================= chests =================
  const LEAGUE_CHEST_W = { 1: [55, 38, 6, 1], 2: [35, 45, 17, 3], 3: [20, 42, 30, 8], 4: [5, 35, 45, 15], 5: [0, 20, 50, 30] };
  // round chest: chance grows with round length; mass and a win add a bit; capped; a guarantee after a dry streak
  const CHEST_RULE = { normal: { rate: .02, cap: .25, pity: 15 }, ranked: { rate: .03, cap: .35, pity: 10 } };   // 1.7.0: rarer, the catalog is smaller; 2.7 (owner): rarer still — about 2 an hour in normal rounds, 3 in rated
  function roundChestChance(minutes, mass, win, ranked) {
    const R = CHEST_RULE[ranked ? 'ranked' : 'normal'];
    return Math.min(R.cap, minutes * R.rate * (1 + Math.min(.25, mass / 80000) + (win ? .1 : 0)));
  }
  const LEG_PITY = 80;
  const DUP_SHARD = { common: 6, rare: 8, epic: 10, legendary: 15 };   // 2.8: shards for an empty duplicate
  const CHEST_SRC = { normal: 'За раунды', daily: 'Ежедневные', league: 'Сундуки лиги', level: 'За уровни', week: 'Задания недели', raid: 'Рейд', challenge: 'Испытания', archive: 'Сундук архива' };
  function logChest(src, rar) {
    if (save.ss) save.ss.ch[rar] = (save.ss.ch[rar] || 0) + 1;
    const S = save.chestStats; S.total++;
    const o = S.src[src] = S.src[src] || {}; o[rar] = (o[rar] || 0) + 1;
  }
  function logRoundChest(ranked, sec, got) {
    let d = save.chestDays.find(x => x.d === today);
    if (!d) { d = { d: today, n: [0, 0, 0], r: [0, 0, 0] }; save.chestDays.push(d); }   // [seconds, rounds, chests]
    const a = ranked ? d.r : d.n; a[0] += Math.round(sec); a[1]++; a[2] += got ? 1 : 0;
    const cut = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    save.chestDays = save.chestDays.filter(x => x.d > cut);
  }   // round + daily chests: after 80 in a row without a legendary, the next one is legendary
  const leagueExcl = () => [...SKINS.filter(k => k.lchest).map(k => ['skin', k]), ...FX.filter(f => f.lchest).map(f => ['fx', f]), ...PETS.filter(pt => pt.lchest).map(pt => ['pet', pt])];
  const ownsTI = ([type, item]) => (type === 'skin' ? save.skins : type === 'pet' ? save.pets : type === 'deco' ? save.decor : save.fxOwned).includes(item.id);
  const RAR_KEYS = Object.keys(RARITY);
  const chestTotal = () => save.chests + save.special.length + (save.giftBoxes || []).length + (save.shardChests || 0);
  // ===== holiday gift boxes: a new edition every year; only players with an account get one (the box lives in their cloud save) =====
  const GIFT_EVENTS = [
    { id: 'bday2026', from: '2026-11-15', to: '2026-11-20', box: 'Праздничная коробка «День рождения»', cake: '🎂', look: ['#ff4fd8', '#5a0a48', '#ffd23f', '#ff7ad9', 'rgba(255,79,216,.6)'],
      title: 'У разработчика день рождения!', text: 'В честь праздника каждого игрока с аккаунтом ждёт праздничная коробка с подарками.',
      give: [{ coins: 5000 }, { emote: ':cake:' }, { badge: 'bday2026' }, { frame: 'fr_bday2026' }, { ach: 'ev_bday2026' }] },
    { id: 'ny2027', from: '2027-01-01', to: '2027-01-07', box: 'Праздничная коробка «Новый год 2027»', cake: '🎆', look: ['#ff2d55', '#5a0010', '#ffd23f', '#ff7a1a', 'rgba(255,45,85,.6)'],
      title: 'С Новым годом!', text: 'Под ёлкой у каждого игрока с аккаунтом — праздничная коробка с живым фоном профиля «Год Огненной Козы».',
      give: [{ pbg: 'bg_goat27' }] },
  ];
  const astanaDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Almaty', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const giftActive = ev => TEST_MODE || (astanaDay() >= ev.from && astanaDay() <= ev.to);
  function giftCheck(signed) {
    if (!signed && !TEST_MODE) return;
    save.gifts = save.gifts || []; save.giftBoxes = save.giftBoxes || []; let n = 0;
    for (const ev of GIFT_EVENTS) if (giftActive(ev) && !save.gifts.includes(ev.id) && !save.giftBoxes.includes(ev.id)) { save.giftBoxes.push(ev.id); n++; }
    if (n) { persist(); renderAll(); if (!TEST_MODE) toast('🎁 В «Сундуках» тебя ждёт праздничная коробка!'); }
  }
  function giftItems(ev) {
    return ev.give.map(g => {
      if (g.coins) return { ico: promoCoinSVG(g.coins), name: `${g.coins.toLocaleString(KAPLI_LOC)} ◆`, kind: 'Монеты' };
      if (g.emote) return { ico: `<span class="gift-emo emo-play" data-emote="${g.emote}">${KapliEmo.svg(g.emote)}</span>`, name: `Смайлик «${KapliEmo.E[g.emote].n}»`, kind: 'Стикер в чате' };
      if (g.badge) { const b = PROMO_BADGES.find(x => x.id === g.badge); return { ico: specialBadgeSVG(b, true), name: `Значок «${b.name}»`, kind: 'Значок в профиле' }; }
      if (g.frame) return { ico: pcAvatar({ skin: save.skin, frame: g.frame }, 50), name: `Рамка «${decorById(g.frame).name}»`, kind: 'Рамка аватара' };
      if (g.ach) { const a = ACH.find(x => x.id === g.ach); return { ico: '<span class="gift-ach">🏅</span>', name: a.name, kind: 'Достижение' }; }
      if (g.pbg) return { ico: `<img class="gift-bg" alt="" src="${pbgThumb(g.pbg)}">`, name: `Фон «${pbgById(g.pbg).name}»`, kind: 'Живой фон профиля' };
      return null; }).filter(Boolean);
  }
  function giftGive(ev) {
    save.gifts = save.gifts || []; save.badges = save.badges || {}; save.emo = save.emo || [];
    for (const g of ev.give) {
      if (g.coins) coinsAdd(g.coins, 'chest');
      if (g.emote && !save.emo.includes(g.emote)) save.emo.push(g.emote);
      if (g.badge && !save.badges[g.badge]) save.badges[g.badge] = today;
      if (g.frame && !save.decor.includes(g.frame)) save.decor.push(g.frame);
    }
    save.gifts.push(ev.id); save.giftBoxes = (save.giftBoxes || []).filter(x => x !== ev.id);
    for (const g of ev.give) if (g.ach && !save.ach.includes(g.ach)) save.ach.push(g.ach);
    pbgCheck(true);
  }
  const pickRarity = w => { const tot = w.reduce((a, b) => a + b, 0); let x = Math.random() * tot; for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return RAR_KEYS[i]; return RAR_KEYS[0]; };
  const CHEST_LOOK = {
    normal:    ['#7b3dff', '#3a1580', '#ff4fd8', '#9b3dff', 'rgba(178,107,255,.55)'],
    daily:     ['#22b8ff', '#0a3a6e', '#22e6ff', '#4d7cff', 'rgba(34,230,255,.55)'],
    league:    ['#ffb020', '#7a4a00', '#ffd23f', '#ff9a3d', 'rgba(255,210,63,.6)'],
    shard:     ['#e8b05a', '#5a3008', '#ffd27a', '#22e6ff', 'rgba(255,210,122,.6)'],
  };
  function chestLook(kind, rar, ev) {
    const L = ev ? ev.look : kind === 'challenge' ? [RARITY[rar].color, '#1a0a3a', RARITY[rar].color, '#3a1580', RARITY[rar].color] : CHEST_LOOK[kind] || CHEST_LOOK.normal;
    return `--cb1:${L[0]};--cb2:${L[1]};--cl1:${L[2]};--cl2:${L[3]};--cg:${L[4]}`;
  }
  // opts: { rar } fixed rarity, or { league } for the exclusive league pool, else normal weights
  function rollChest(opts) {
    let rar, pool;
    if (opts.league) {
      const lpool = r => [...SKINS.filter(k => k.lchest === r).map(k => ['skin', k]), ...FX.filter(f => f.lchest === r).map(f => ['fx', f]), ...PETS.filter(pt => pt.lchest === r).map(pt => ['pet', pt]), ...DECOR.filter(d => d.chest === r && !d.old).map(d => ['deco', d])];   // 2.8: archived frames/titles never come back
      const w = LEAGUE_CHEST_W[opts.league];
      if (leagueExcl().some(x => !ownsTI(x))) {
        // until all 10 league exclusives are collected: no repeats, only missing items; the rarity odds keep the table among rarities that still have something missing
        const miss = r => leagueExcl().filter(x => x[1].lchest === r && !ownsTI(x));
        const ww = RAR_KEYS.map((r, i) => miss(r).length ? w[i] : 0);
        if (ww.some(x => x > 0)) { rar = pickRarity(ww); pool = miss(rar); }
        else { const all = RAR_KEYS.flatMap(r => miss(r).map(x => [r, x])); const [r0, x0] = all[Math.floor(Math.random() * all.length)]; rar = r0; pool = [x0]; }
      } else { rar = pickRarity(w); pool = lpool(rar); }
    } else {
      if (opts.rar) rar = opts.rar;
      else {
        rar = save.legPity >= LEG_PITY ? 'legendary' : pickRarity(Object.values(RARITY).map(r => r.w));
        save.legPity = rar === 'legendary' ? 0 : (save.legPity || 0) + 1;
      }
      pool = [...SKINS.filter(k => k.chest === rar).map(k => ['skin', k]), ...FX.filter(f => f.chest === rar).map(f => ['fx', f]), ...PETS.filter(pt => pt.chest === rar).map(pt => ['pet', pt]), ...DECOR.filter(d => d.chest === rar && !d.old).map(d => ['deco', d])];
    }
    let [type, item] = pool[Math.floor(Math.random() * pool.length)];
    // 2.8: an epic or legendary that is already owned is re-rolled once inside the same rarity, among the missing ones
    if ((rar === 'epic' || rar === 'legendary') && ownsTI([type, item])) { const miss = pool.filter(x => !ownsTI(x)); if (miss.length) [type, item] = miss[Math.floor(Math.random() * miss.length)]; }
    const list = type === 'skin' ? save.skins : type === 'pet' ? save.pets : type === 'deco' ? save.decor : save.fxOwned;
    const owned = list.includes(item.id);
    if (!owned) list.push(item.id);
    // a duplicate skin adds a star (up to 3); after that duplicates pay coins again
    let star = 0;
    if (owned && type === 'skin' && (save.stars[item.id] || 0) < 3) { star = save.stars[item.id] = (save.stars[item.id] || 0) + 1; if (save.skin === item.id) refreshSkin(); }
    // 2.8: a duplicate that gives nothing else pays half the coins and shards of its rarity
    const shards = owned && !star ? DUP_SHARD[rar] : 0; if (shards) save.shards[rar] = (save.shards[rar] || 0) + shards;
    const coins = (opts.league ? 100 + opts.league * 60 : 40) + Math.floor(Math.random() * 80) + (shards ? Math.round(RARITY[rar].dup / 2) : 0);
    coinsAdd(coins, 'chest'); save.legend.coins = (save.legend.coins || 0) + coins;
    for (const ch of checkChallenges()) toast(`Испытание «${ch.name}»: ${rewardName(ch.reward)}`);
    persist();
    return { type, item, rar, dup: owned, star, coins, shards };
  }
  const STAR_TEXT = { 1: 'вокруг капли летят искры', 2: 'по капле бежит цветной блик', 3: 'капля сияет ореолом' };
  // П8: stars also give a small bonus while the skin is worn — its kind depends on the skin's rarity (normal modes only)
  const STAR_BONUS = { common: { k: 'coins', per: 1, text: n => `+${n}% монет за раунд` }, rare: { k: 'xp', per: 2, text: n => `+${2 * n}% опыта за раунд` },
    epic: { k: 'magnet', per: .2, text: n => `крошки собираются дальше на ${(.2 * n).toFixed(1).replace('.', ',')}` }, legendary: { k: 'bonus', per: 5, text: n => `бонусы действуют на ${5 * n}% дольше` } };
  const starBonusOf = k => { const r = k && (k.chest || k.lchest), n = k ? starsOf(k) : 0; return r && n ? { ...STAR_BONUS[r], n } : null; };
  const starBonus = kind => { if (!stats || stats.ranked || stats.duo) return 0; const b = starBonusOf(skin()); return b && b.k === kind ? b.per * b.n : 0; };
  // rarity of a frame or title, by where it comes from
  function decoRarity(d) {
    if (d.rar) return d.rar;
    if (d.promo) return 'legendary';
    if (d.chest) return d.chest;
    if (d.level) return d.level >= 50 ? 'legendary' : d.level >= 30 ? 'epic' : 'rare';
    if (d.league !== undefined) return d.league >= 4 ? 'legendary' : d.league === 3 ? 'epic' : d.league === 2 ? 'rare' : 'common';
    if (/^tt_lg/.test(d.id)) return d.id === 'tt_lg3' ? 'epic' : 'legendary';
    if (d.legend || d.chaos === 'vet' || d.skill === 'all') return 'legendary';
    if (d.mastery) return d.kind === 'title' ? 'legendary' : 'epic';
    if (typeof d.chaos === 'number') return d.kind === 'title' ? 'legendary' : 'epic';
    if (d.skill || d.col || d.chaos) return 'epic';
    return 'rare';
  }
  const RAR_ORDER = { legendary: 0, epic: 1, rare: 2, common: 3 };
  function decoSource(d) {
    if (d.old) return 'Архивный титул: больше не выдаётся, но остаётся у тех, кто его получил.';
    if (d.src) return d.src;
    if (d.craft && CR_RETIRED.has(d.id)) return 'Был в Мастерской, серия «Хронос»: больше не создаётся, остаётся у тех, кто успел.';
    if (d.series) return 'Награда за всю серию «Хронос» в мастерской: создай все её предметы.';
    if (d.craft) return `Мастерская, серия «${(PACKS.find(pk => pk.id === packOf(d.id)) || PACKS[0]).name}»: создаётся только из осколков.`;
    if (d.prestige) return `Престиж после 50-го уровня: ${d.prestige}.`;
    if (d.staff) return 'Оформление роли: остаётся, пока действует роль.';
    if (d.promo) return 'Эксклюзив: награда за промокод.';
    if (d.half) return `Сезоны лиги ${d.half === 1 ? '1–13' : '14–26'}: ${d.kind === 'frame' ? '«Платина»' : '«Неон»'} в любом из них.`;
    if (d.cq) return `Хаос-лига, ${['', 'первый', 'второй', 'третий', 'четвёртый'][d.cq]} квартал года: ${d.kind === 'frame' ? '«Разлом»' : '«Сингулярность»'} в любом сезоне.`;
    if (d.skillN) return `Мастерские достижения: выполни ${d.skillN}.`;
    if (d.mastery === 'all') return 'Мастерство «Легенда» во всех режимах.';
    if (d.line) return 'Линейка достижений, III ступень.';
    if (d.chal) return `Испытание «${CHALLENGES.find(c => c.id === d.chal).name}».`;
    if (d.level) return `Награда за ${d.level}-й уровень.`;
    if (d.skill) return d.skill === 'all' ? 'Все мастерские достижения.' : 'Мастерское достижение.';
    if (d.legend) return 'Легендарное достижение.';
    if (d.league !== undefined || /^tt_lg/.test(d.id)) return 'Награда лиги в конце сезона.';
    if (d.chaos === 'top') return 'Хаос-лига: дойди до «Сингулярности».';
    if (d.chaos === 'vet') return 'Веха Хаос-лиги: сезоны в «Сингулярности».';
    if (typeof d.chaos === 'number') return `Хаос-лига, сезон ${d.chaos}.`;
    if (d.chaos) return 'Хаос-лига.';
    if (d.col) return 'Награда за коллекцию.';
    if (d.mastery) return `Мастерство режима «${MODES[d.mastery].name}».`;
    if (d.chest) return `Из сундука · ${RARITY[d.chest].name.toLowerCase()}.`;
    return 'Особая награда.';
  }
  const frameAttr = id => { const d = decorById(id); if (!d) return 'class="fr0"'; const g = FRAME_GLYPH[FRAME_STYLE[d.id]];
    return `class="fr fn ${d.cls || ''}" style="${d.css}"${g ? ` data-g="${g}"` : ''}`; };
  const titleTag = id => { const d = decorById(id); return d ? `<em class="ttl ${d.cls || ''} tt-r-${decoRarity(d)}" style="color:${d.color};--a:${d.a || d.color};--b:${d.b || '#fff'}">${d.ico ? `<i class="tt-i">${d.ico}</i>` : ''}${d.name}</em>` : ''; };
  const decoPreview = d => d.kind === 'frame' ? `<span class="deco-pv"><span ${frameAttr(d.id)}>Ты</span></span>` : `<span class="deco-pv">${titleTag(d.id)}</span>`;
  const spSig = c => c.kind === 'league' ? [c.kind, c.title, c.league ?? ''].join('|') : 'challenge';   // 2.11: every chest but the league ones lies in one row, each keeps its own rarity
  const spOpts = c => { const o = c.kind === 'league' ? { league: c.league } : { rar: c.rar };
    o.src = c.kind === 'league' ? 'league' : /^Уровень /.test(c.title) ? 'level' : c.title === 'Неделя' ? 'week' : c.title === 'Рейд' ? 'raid' : 'challenge'; return o; };
  function chestRows() {
    const rows = [];
    const daily = save.dailyChestDay !== today;
    const left = (() => { const t = new Date(); t.setHours(24, 0, 0, 0); const m = Math.ceil((t - Date.now()) / 60000); return `${Math.floor(m / 60)} ч ${m % 60} мин`; })();
    rows.push({ key: 'daily', look: chestLook('daily'), title: 'Ежедневный сундук', sub: daily ? 'Случайная редкость, раз в сутки' : `Следующий через ${left}`, btn: daily ? 'Забрать' : 'Завтра', dis: !daily });
    if (save.shardChests) rows.push({ key: 'shard', look: chestLook('shard'), title: `Сундук осколков ×${save.shardChests}`, sub: '20–30 осколков', btn: 'Открыть', multi: Math.min(CHEST_MULTI, save.shardChests) });
    if (save.chests) rows.push({ key: 'normal', look: chestLook('normal'), title: `Сундук за раунды ×${save.chests}`, sub: 'Обычные шансы редкости', btn: 'Открыть', multi: Math.min(CHEST_MULTI, save.chests) });
    (save.giftBoxes || []).forEach(id => { const ev = GIFT_EVENTS.find(e => e.id === id); if (ev) rows.unshift({ key: 'gift' + id, look: chestLook('gift', null, ev), title: `${ev.cake} ${ev.box}`, sub: 'Подарок от разработчика — открой!', btn: 'Открыть', gift: true }); });
    // league chests: one row a league; the rest (challenges, levels, week, raid, summits): one row «×N», the rarest opens first
    const groups = new Map();
    save.special.forEach((c, i) => { const k = spSig(c); const g = groups.get(k);
      if (!g) groups.set(k, { c, i, n: 1, by: { [c.rar]: 1 } });
      else { g.n++; g.by[c.rar] = (g.by[c.rar] || 0) + 1; if (RAR_KEYS.indexOf(c.rar) > RAR_KEYS.indexOf(g.c.rar)) { g.c = c; g.i = i; } } });
    for (const { c, i, n, by } of [...groups.values()].sort((a, b) => (a.c.kind === 'league') - (b.c.kind === 'league'))) { const x = n > 1 ? ` ×${n}` : '', multi = Math.min(CHEST_MULTI, n);
      rows.push(c.kind === 'league'
        ? { key: 'sp' + i, look: chestLook('league'), title: `Сундук лиги «${c.title}»${x}`, sub: 'Эксклюзивные предметы лиги', btn: 'Открыть', multi }
        : { key: 'sp' + i, look: chestLook('challenge', c.rar), title: `Сундуки испытаний ×${n}`, sub: RAR_KEYS.filter(k => by[k]).reverse().map(k => `<span style="color:${RARITY[k].color}">${RARITY[k].name}</span> ×${by[k]}`).join(' · '), btn: 'Открыть', multi }); }
    return rows;
  }
  function renderChest() {
    $('chestCount').textContent = chestTotal();
    const rows = chestRows();
    $('chestList').innerHTML = rows.map(r => `<li style="${r.look}"${r.gift ? ' class="gift-row"' : ''}><span class="ci"></span><b>${r.title}</b><small>${r.sub}</small>` +
      `<span class="ch-btns">${r.multi > 1 ? `<button class="buy ch-multi" id="chn-${r.key}" data-openn="${r.key}" aria-label="Открыть сразу ${r.multi}">×${r.multi}</button>` : ''}<button class="buy" id="ch-${r.key}" data-open="${r.key}" ${r.dis ? 'disabled' : ''}>${r.btn}</button></span></li>`).join('');
    const tot = Object.values(RARITY).reduce((a, r) => a + r.w, 0);
    $('odds').innerHTML = Object.values(RARITY).map(r => `<li><b style="color:${r.color}">${r.name}</b><span>${Math.round(r.w / tot * 100)}%</span></li>`).join('');
    $('legPityNote').textContent = `Гарантия легендарного: если ${LEG_PITY} сундуков за раунды и ежедневных подряд без легендарного, следующий — легендарный. Без легендарного уже: ${save.legPity || 0} из ${LEG_PITY}.`;
    $('lgOdds').innerHTML = '<tr><th>Лига</th>' + Object.values(RARITY).map(r => `<th style="color:${r.color}" title="${r.name}">${r.name}</th>`).join('') + '</tr>' +
      [1, 2, 3, 4, 5].map(k => { const v = lgView(k, holidayOf(save.season.id)); return `<tr><td style="color:${v.color}">${v.name}</td>` + LEAGUE_CHEST_W[k].map(x => `<td>${x ? x + '%' : '—'}</td>`).join('') + '</tr>'; }).join('');
    $('chestBox').classList.toggle('empty', !chestTotal() && save.dailyChestDay === today); pgDraw('chestCard');
    { const gb = (save.giftBoxes || [])[0], ev = gb && GIFT_EVENTS.find(e => e.id === gb), box = $('chestBox'); if (ev && !chestBusy && $('reveal').hidden) { box.classList.add('gift'); box.setAttribute('style', chestLook('gift', null, ev)); } }
  }
  let chestBusy = false;
  // the holiday window: once per edition; with an account it leads straight to the box, a guest is offered to sign in
  function giftModal() {
    const ev = GIFT_EVENTS.find(e => giftActive(e) && !(save.giftSeen || []).includes(e.id) && !(save.gifts || []).includes(e.id)); if (!ev) return;
    const signed = !!Net.uid || TEST_MODE, modal = $('birthdayModal');
    modal.querySelector('.bday-cake').textContent = ev.cake; $('birthdayTitle').textContent = ev.title;
    $('birthdayText').textContent = ev.text + (signed ? ' Она уже лежит в «Сундуках».' : ' Войди в аккаунт, и коробка появится в «Сундуках».');
    modal.style.setProperty('--gc1', ev.look[0]); modal.style.setProperty('--gc2', ev.look[2]);
    $('birthdayClose').textContent = signed ? '🎁 Открыть коробку' : 'Войти в аккаунт';
    const done = () => { modal.hidden = true; save.giftSeen = [...(save.giftSeen || []), ev.id]; persist(); };
    $('birthdayClose').onclick = () => { done(); if (signed) { giftCheck(true); $('chestBtn').click(); } else Net.openAccount(); };
    $('birthdayLater').onclick = done;
    modal.onclick = e => { if (e.target === modal) done(); };
    modal.hidden = false; $('birthdayClose').focus();
  }
  setTimeout(() => { if (TEST_MODE) giftCheck(true); whenFree(giftModal, 9); }, 1800);   // the last in the queue: never under the tour or over another window
  function openGiftBox(id) {
    const ev = GIFT_EVENTS.find(e => e.id === id); if (!ev || chestBusy || !(save.giftBoxes || []).includes(id)) return;
    chestBusy = true;
    const box = $('chestBox'); $('reveal').hidden = true; box.setAttribute('style', chestLook('gift', null, ev)); box.classList.add('gift');
    box.classList.remove('open', 'empty'); void box.offsetWidth; box.classList.add('shake');
    buzz([40, 60, 40]); Sound.play('chest'); $('overlay').scrollTop = 0;
    setTimeout(() => {
      const items = giftItems(ev); giftGive(ev); persist();
      box.classList.remove('shake'); box.classList.add('open');
      const el = $('reveal'); el.style.setProperty('--rc', ev.look[0]);
      el.innerHTML = `<span class="rar">${ev.box}</span><div class="gift-confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(0)}%;--d:${(Math.random() * .6).toFixed(2)}s;--c:${['#ff4fd8', '#ffd23f', '#22e6ff', '#3dffa2', '#b26bff'][i % 5]}"></i>`).join('')}</div>` +
        `<ul class="gift-items">${items.map((it, i) => `<li style="--i:${i}"><span class="gi">${it.ico}</span><b>${it.name}</b><small>${it.kind}</small></li>`).join('')}</ul>` +
        `<small>Всё уже у тебя: значки и фоны — в профиле, рамки — в гардеробе, стикер — в чате.</small>`;
      el.hidden = false; Sound.play('promo');
      renderChest(); renderAll(); chestBusy = false;
      setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 250);
    }, 900);
  }
  function openChest(key) {
    if (chestBusy) return;
    if (key.startsWith('gift')) return openGiftBox(key.slice(4));
    $('chestBox').classList.remove('gift');
    let opts, look;
    if (key === 'daily') { if (save.dailyChestDay === today) return; save.dailyChestDay = today; opts = {}; look = chestLook('daily'); }
    else if (key === 'normal') { if (!save.chests) return; save.chests--; opts = {}; look = chestLook('normal'); }
    else if (key === 'shard') { if (!save.shardChests) return; save.shardChests--; opts = { shards: true }; look = chestLook('shard'); }
    else {
      const i = +key.slice(2), c = save.special[i]; if (!c) return;
      save.special.splice(i, 1);
      opts = c.kind === 'league' ? { league: c.league } : { rar: c.rar };
      opts.src = c.kind === 'league' ? 'league' : /^Уровень /.test(c.title) ? 'level' : c.title === 'Неделя' ? 'week' : c.title === 'Рейд' ? 'raid' : 'challenge';
      look = c.kind === 'league' ? chestLook('league') : chestLook('challenge', c.rar);
    }
    chestBusy = true;
    const box = $('chestBox'); $('reveal').hidden = true; box.setAttribute('style', look);
    box.dataset.kind = key === 'daily' || key === 'normal' || key === 'shard' ? key : opts.league ? 'league' : 'challenge';
    box.classList.remove('open', 'empty'); void box.offsetWidth; box.classList.add('shake');
    buzz(40); Sound.play('chest');
    $('overlay').scrollTop = 0;
    setTimeout(() => {
      if (opts.shards) {   // shard chest: 20–30 shards, each 60% common · 27% rare · 10% epic · 3% legendary
        const got = { common: 0, rare: 0, epic: 0, legendary: 0 }, n = 20 + Math.floor(Math.random() * 11);
        for (let i = 0; i < n; i++) got[pickRarity(SHARD_W)]++;
        RAR_KEYS.forEach(k => { save.shards[k] += got[k]; }); logChest('shard', got.legendary ? 'legendary' : got.epic ? 'epic' : 'rare'); persist();
        box.style.setProperty('--rc', got.legendary ? RARITY.legendary.color : '#22e6ff'); box.classList.remove('shake'); box.classList.add('open');
        const el = $('reveal'); el.style.setProperty('--rc', '#22e6ff');
        el.innerHTML = `<span class="rar">Сундук осколков · ${n} шт.</span><div class="ws-bal" style="width:100%">${RAR_KEYS.map(k => `<span style="--rc:${RARITY[k].color}">${shardIco(k, 30)}<b>+${got[k]}</b>${RARITY[k].name}</span>`).join('')}</div><small>Создавать предметы — в «Мастерской» в главном меню.</small>`;
        el.hidden = false; renderChest(); renderAll(); chestBusy = false; return;
      }
      const r = rollChest(opts), R2 = RARITY[r.rar];
      logChest(opts.src || key, r.rar); persist();
      box.style.setProperty('--rc', R2.color); box.classList.remove('shake'); box.classList.add('open');
      const pic = r.type === 'skin' ? `<div class="${swClass(r.item)}" style="${swatch(r.item)}">${headIcon(r.item)}</div>` : r.type === 'deco' ? decoPreview(r.item) : `<img class="sw" style="border-radius:14px" alt="" src="${r.type === 'pet' ? petThumb(r.item) : fxThumb(r.item)}">`;
      const kind = r.type === 'deco' ? (r.item.kind === 'frame' ? 'Рамка для имени' : 'Титул') : r.type === 'skin' ? 'Скин' : r.type === 'pet' ? `Питомец · ${PET_BONUS[r.item.bonus].name}: ${PET_BONUS[r.item.bonus].text(r.item.lv)}` : 'Эффект · ' + FX_SLOTS.find(sl => sl[0] === r.item.slot)[1].toLowerCase();
      const el = $('reveal'); el.style.setProperty('--rc', R2.color); el.dataset.look = `${r.type}:${r.item.id}`;
      el.innerHTML = `<span class="rar">${R2.name}${opts.league ? ' · сундук лиги' : ''}</span>${pic}<b>${r.item.name}</b><small>${kind}${r.star ? ` · повтор: звезда ${'★'.repeat(r.star)}${'☆'.repeat(3 - r.star)} — ${STAR_TEXT[r.star]}` : r.dup ? ` · повтор: +${r.shards} осколков (${RARITY[r.rar].name.toLowerCase()}) и монеты` : r.type === 'pet' ? ' · теперь в «Питомцах»' : r.type === 'deco' ? ' · гардероб → «Украшения»' : ' · теперь в гардеробе'}</small><span class="coin">+${r.coins} ◆</span>`;
      { const pv = el.children[1]; if (pv) { pv.dataset.info = `${r.type}:${r.item.id}`; pv.classList.add('rv-pic'); pv.setAttribute('role', 'button'); pv.setAttribute('tabindex', '0'); pv.setAttribute('aria-label', 'Посмотреть: ' + r.item.name); pv.title = 'Нажми, чтобы посмотреть'; } }
      el.insertAdjacentHTML('beforeend', `<button class="btn ghost rv-look" type="button" data-info="${r.type}:${r.item.id}">👁 Посмотреть</button>`);
      el.hidden = false;
      renderChest(); renderAll(); chestBusy = false;
    }, 750);
  }
  // ================= 2.3 workshop «Хронос»: crafting from shards =================
  const SHARD_W = [60, 27, 10, 3], CHEST_MULTI = 5;
  // shard icons: common — a rough chip, rare — a prism, epic — a three-crystal cluster, legendary — a cut gem with sparks
  const SHARD_ART = {
    common: [['#f4f2ff', '#7d7aa0'], '<path d="M22 70 L40 22 L66 30 L78 60 L54 82 Z" fill="url(#G)" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><path d="M40 22 L50 56 L22 70 M50 56 L78 60 M50 56 L54 82" stroke="#fff" stroke-opacity=".25" stroke-width="1.5" fill="none"/>'],
    rare: [['#bcd0ff', '#4d7cff', '#1a2a8a'], '<path d="M50 8 L70 30 L62 88 L38 88 L30 30 Z" fill="url(#G)" stroke="#bcd0ff" stroke-width="2"/><path d="M50 8 L50 88 M30 30 L50 42 L70 30" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" fill="none"/><path d="M56 20 L64 32 L60 60" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8" fill="none"/>'],
    epic: [['#f0dcff', '#b26bff', '#4a1a8a'], '<path d="M50 6 L64 26 L60 84 L40 84 L36 26 Z" fill="url(#G)" stroke="#e2c9ff" stroke-width="2"/><path d="M26 34 L38 48 L38 86 L20 86 L16 50 Z" fill="url(#G)" stroke="#e2c9ff" stroke-width="1.6" opacity=".9"/><path d="M76 30 L86 48 L82 86 L64 86 L64 46 Z" fill="url(#G)" stroke="#e2c9ff" stroke-width="1.6" opacity=".9"/><circle cx="50" cy="50" r="10" fill="#fff" opacity=".35"/><path d="M50 6 L50 84" stroke="#fff" stroke-opacity=".4" stroke-width="1.4"/>'],
    legendary: [['#fffbe0', '#ffd23f', '#b06a1a'], '<path d="M50 10 L72 32 L62 86 L38 86 L28 32 Z" fill="url(#G)" stroke="#fff6c8" stroke-width="2.2"/><path d="M28 32 L72 32 M50 10 L42 32 L50 86 L58 32 Z" stroke="#fff" stroke-opacity=".55" stroke-width="1.5" fill="none"/><g fill="#fff"><path d="M18 18 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z"/><path d="M84 58 l2 4.5 4.5 2 -4.5 2 -2 4.5 -2 -4.5 -4.5 -2 4.5 -2z"/><path d="M80 12 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5z"/></g>'] };
  let shUid = 0;
  const shardIco = (r, size = 20) => { const [st, body] = SHARD_ART[r], id = 'shg' + (++shUid);
    return `<svg class="sh-ico" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true" style="filter:drop-shadow(0 0 3px ${RARITY[r].color})"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${st.map((c, i) => `<stop offset="${i / (st.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>${body.replace(/url\(#G\)/g, `url(#${id})`)}</svg>`; };
  // the main price is in the item's rarity; every recipe also takes lower shards, so commons and rares never pile up uselessly:
  // rare n → +4n common · epic n → +3n rare +5n common · legendary n → +1n epic +3n rare +7n common (abilities: +90 epic on top)
  const CR_ADD = { rare: { common: 4 }, epic: { rare: 3, common: 5 }, legendary: { epic: 1, rare: 3, common: 7 } };
  // chat scenes of the series: the id is also the file name (chat-<id>.svg) and the chat theme
  const CHAT_BG = [{ id: 'chronos-workshop', name: 'Мастерская часовщика', rar: 'rare' }, { id: 'chronos-city', name: 'Город башенных часов', rar: 'epic' }, { id: 'chronos-heart', name: 'Сердце механизма', rar: 'legendary' }];
  // 2.5: chat scenes for the modes for two — 20 games in the mode (not in the workshop)
  const CHAT_BG_MODE = [{ id: 'duo-border', name: 'Граница', rar: 'epic', mode: 'territory', need: 20, unit: 'матчей' }, { id: 'duo-backtoback', name: 'Плечом к плечу', rar: 'epic', mode: 'duoback', need: 20, unit: 'забегов' }];
  const CHAT_BG_ALL = [...CHAT_BG, ...CHAT_BG_MODE];
  const chatBgOwned = id => (save.chatBg || []).includes(id);
  const CR_BASE = { emo_tick: [['common', 20]], emo_wait: [['common', 20]], emo_late: [['rare', 15]], emo_windup: [['rare', 15]], chronos: [['legendary', 40]], 'chronos-workshop': [['rare', 30]], 'chronos-city': [['epic', 30]], 'chronos-heart': [['legendary', 20]], bg_cr_gears: [['common', 30]], bg_cr_sand: [['rare', 30]], bg_cr_behind: [['epic', 30]], bg_cr_void: [['legendary', 20]],
    fr_cr_dial: [['common', 30]], fr_cr_roman: [['rare', 30]], fr_cr_pend: [['epic', 30]], fr_cr_gyro: [['legendary', 20]],
    cr_engrave: [['epic', 45]], cr_watch: [['rare', 45]], cr_windup: [['rare', 40]], cr_skeleton: [['legendary', 30]], cr_sandup: [['epic', 40]], cr_spiral: [['legendary', 30]], cr_moon: [['legendary', 30]],
    cr_cogs: [['rare', 45]], cr_tick: [['rare', 45]], cr_marks: [['epic', 45]], cr_cogwings: [['epic', 45]], cr_freeze: [['legendary', 30]], cr_halo: [['legendary', 30]], cr_foucault: [['legendary', 30]],
    cr_p_cuckoo: [['rare', 60]], cr_p_mouse: [['epic', 60]], cr_p_owl: [['legendary', 40]],
    cr_gearwall: [['epic', 90], ['legendary', 15]], cr_rewind: [['epic', 90], ['legendary', 15]], cr_swap: [['epic', 90], ['legendary', 15]] };
  const CR_PRICE = Object.fromEntries(Object.entries(CR_BASE).map(([id, base]) => {
    const [top, n] = base[base.length - 1], sum = {}; base.forEach(([r, k]) => { sum[r] = (sum[r] || 0) + k; });
    Object.entries(CR_ADD[top] || {}).forEach(([r, m]) => { sum[r] = (sum[r] || 0) + m * n; });
    return [id, RAR_KEYS.slice().reverse().filter(r => sum[r]).map(r => [r, sum[r]])]; }));
  // packs: each is a folder with its own theme; the next pack adds a folder (items name their pack in CR_PACK, «Хронос» by default)
  const PACKS = [{ id: 'chronos', name: 'Хронос', desc: 'часовой механизм: латунь, шестерни, циферблаты, время', color: '#ffd27a',
    // the series emblem: a pocket-watch dial inside a gear
    ico: '<path d="M12 1.6l1.3 2.2 2.5-.6.6 2.5 2.4.9-.6 2.5 1.9 1.8-1.9 1.8.6 2.5-2.4.9-.6 2.5-2.5-.6L12 22.4l-1.3-2.2-2.5.6-.6-2.5-2.4-.9.6-2.5L3.9 13l1.9-1.8-.6-2.5 2.4-.9.6-2.5 2.5.6z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="5.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M12 8.6V12l2.4 1.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' }];
  const packIco = pk => `<svg class="ws-ico" viewBox="0 0 24 24" aria-hidden="true" style="color:${pk.color}">${pk.ico}</svg>`;
  const CR_PACK = {};
  const packOf = id => CR_PACK[id] || 'chronos';
  const WS_CATS = [['bg', 'Фоны профиля'], ['chatbg', 'Фоны чата'], ['frame', 'Рамки'], ['skin', 'Скины'], ['fx', 'Эффекты'], ['pet', 'Питомцы'], ['abil', 'Способности'], ['arena', 'Арены'], ['emo', 'Эмоции']];
  const CR_EMO = [[':tick:', 'common'], [':wait:', 'common'], [':late:', 'rare'], [':windup:', 'rare']], emoId = k => 'emo_' + k.replace(/:/g, '');
  // the series pays for progress: an emote at 10 and at 20 crafted items, the frame, the title and a profile background for all of them
  const SERIES_EMO = [[8, ':freeze:'], [15, ':cuckoo:']],   // 2.7: the series has 23 items now (was 36: 10 and 20)
   SERIES_ALL = { decor: ['fr_cr_tourb', 'tt_cr_master'], pbg: ['bg_cr_astro'] };
  function wsSeries() {
    const all = WS_CATS.flatMap(([cat]) => wsItems(cat)), n = all.filter(x => x.own).length, got = [];
    save.emo = save.emo || []; save.pbg = save.pbg || [];
    for (const [need, k] of SERIES_EMO) if (n >= need && !save.emo.includes(k)) { save.emo.push(k); got.push(`эмоция «${KapliEmo.E[k].n}» — за ${need} предметов серии`); }
    if (n >= all.length) {
      for (const id of SERIES_ALL.decor) if (!save.decor.includes(id)) { const d = decorById(id); save.decor.push(id); got.push(`${d.kind === 'frame' ? 'рамка' : 'титул'} «${d.name}» — за всю серию`); }
      for (const id of SERIES_ALL.pbg) if (!save.pbg.includes(id)) { save.pbg.push(id); got.push(`фон профиля «${pbgById(id).name}» — за всю серию`); }
    }
    return { n, total: all.length, got };
  }
  // 2.7: what the workshop offers — the retired items are gone from it (their owners keep them)
  function wsItems(cat) { return wsItemsAll(cat).filter(x => !CR_RETIRED.has(x.id)); }
  // how many items of the series you own (cached for a second: the evolution of «Скелетон» asks every frame)
  let wsNCache = [0, 0];
  function wsSeriesN() { const now = Date.now(); if (now - wsNCache[0] > 1000) wsNCache = [now, WS_CATS.flatMap(([cat]) => wsItems(cat)).filter(x => x.own).length]; return wsNCache[1]; }
  function wsItemsAll(cat) {
    if (cat === 'emo') return CR_EMO.map(([k, rar]) => ({ id: emoId(k), name: KapliEmo.E[k].n, rar, sub: 'эмоция для чата', pv: `<span class="emo-play" data-emote="${k}" style="display:block;width:62px;height:62px">${KapliEmo.svg(k)}</span>`, own: (save.emo || []).includes(k), give: () => { save.emo = save.emo || []; save.emo.push(k); } }));
    if (cat === 'arena') return ARENAS.filter(a => a.craft).map(a => ({ id: a.id, name: a.name, rar: a.craft, sub: 'Особенность: ' + ARENA_FX[a.id], pv: `<span class="arena-pv" style="--fl:${a.floor};--gr:${a.grid};--rm:${a.rim}"></span>`, own: save.arenas.includes(a.id), give: () => save.arenas.push(a.id), info: 'arena:' + a.id }));
    if (cat === 'chatbg') return CHAT_BG.map(b => ({ id: b.id, name: b.name, rar: b.rar, sub: 'живой фон для общего чата и личных сообщений', info: 'chatbg:' + b.id, pv: `<img src="chat-${b.id}.svg" alt="">`, own: chatBgOwned(b.id), give: () => { save.chatBg = save.chatBg || []; save.chatBg.push(b.id); } }));
    if (cat === 'bg') return PBG.filter(b => b.craft).map(b => ({ id: b.id, name: b.name, rar: b.rar, pv: `<img src="${pbgThumb(b.id)}" alt="">`, own: (save.pbg || []).includes(b.id), give: () => save.pbg.push(b.id), info: 'pbg:' + b.id }));
    if (cat === 'frame') return DECOR.filter(d => d.craft).map(d => ({ id: d.id, name: d.name, rar: d.craft, pv: pcAvatar({ skin: save.skin, frame: d.id }, 56), own: save.decor.includes(d.id), give: () => save.decor.push(d.id), info: 'deco:' + d.id }));
    if (cat === 'skin') return SKINS.filter(k => k.craft).map(k => ({ id: k.id, name: k.name, rar: k.craft, pv: `<div class="${swClass(k)}" style="${swatch(k)}">${headIcon(k)}</div>`, own: save.skins.includes(k.id), give: () => save.skins.push(k.id), info: 'skin:' + k.id }));
    if (cat === 'fx') return FX.filter(f => f.craft).map(f => ({ id: f.id, name: f.name, rar: f.craft, sub: SLOT_NAME[f.slot], pv: `<img alt="" src="${fxThumb(f)}">`, own: save.fxOwned.includes(f.id), give: () => save.fxOwned.push(f.id), info: 'fx:' + f.id }));
    if (cat === 'pet') return PETS.filter(pt => pt.craft).map(pt => ({ id: pt.id, name: pt.name, rar: pt.craft, sub: PET_BONUS[pt.bonus].text(), pv: `<img alt="" src="${petThumb(pt)}">`, own: save.pets.includes(pt.id), give: () => save.pets.push(pt.id), info: 'pet:' + pt.id }));
    return CR_ABIL.map(a => ({ id: a.id, name: a.name, rar: 'legendary', sub: `${a.desc}. Перезарядка ${a.cd} с`, pv: `<span class="ab-big" style="--ac:${a.color}">${a.icon}</span>`, own: save.abil.owned.includes(a.id), give: () => save.abil.owned.push(a.id), info: 'abil:' + a.id }));
  }
  const priceText = id => CR_PRICE[id].map(([r, n]) => `<span class="sh-pr" style="color:${RARITY[r].color}" title="${n} ${{ common: 'обычных', rare: 'редких', epic: 'эпических', legendary: 'легендарных' }[r]}">${shardIco(r, 16)}${n}</span>`).join(' ');
  const WS_LUCK = .1; // «Удачная ковка» chance
  const canPay = (id, risky) => crPrice(id, risky).every(([r, n]) => save.shards[r] >= n);
  // 2.7 «Рискованная ковка»: 30% cheaper, 75% success; a break burns half of what was paid (the other half comes back),
  // and after a break the next risky forge of the same item cannot fail
  const RISK = { k: .7, ok: .75 };
  const crPrice = (id, risky) => CR_PRICE[id].map(([r, n]) => [r, risky ? Math.ceil(n * RISK.k) : n]);
  const SH_GEN = { common: 'обычных', rare: 'редких', epic: 'эпических', legendary: 'легендарных' };
  const shList = list => list.map(([r, n]) => `<span class="sh-pr" style="color:${RARITY[r].color}">${shardIco(r, 16)}${n}</span>`).join(' ');
  const wsOwned = id => save.skins.includes(id) || save.fxOwned.includes(id) || save.pets.includes(id) || save.decor.includes(id) || (save.pbg || []).includes(id) || (save.chatBg || []).includes(id) || save.arenas.includes(id) || CR_EMO.some(([k]) => emoId(k) === id && (save.emo || []).includes(k)) || save.abil.owned.includes(id);
  // what is still missing for a recipe, how far along it is (0…1), and an item by its id
  const wsMiss = id => CR_PRICE[id].map(([r, n]) => [r, n - save.shards[r]]).filter(([, n]) => n > 0);
  const wsProg = id => { let have = 0, need = 0; CR_PRICE[id].forEach(([r, n]) => { need += n; have += Math.min(n, save.shards[r]); }); return need ? have / need : 1; };
  const wsFind = id => { for (const [cat] of WS_CATS) { const it = wsItems(cat).find(x => x.id === id); if (it) return { ...it, cat }; } return null; };
  // crafting asks first, then plays the forge: three hammer blows, sparks, the item pops out
  let wsAsk = null;
  const wsModalClose = () => { $('wsModal').hidden = true; wsAsk = null; };
  function wsConfirm(cat, id) {
    const it = wsItems(cat).find(x => x.id === id); if (!it || it.own || !canPay(id, true)) return;
    wsAsk = { cat, id }; const c = $('wsMCard'); c.style.setProperty('--rc', RARITY[it.rar].color);
    if (!canPay(id)) { wsRiskAsk(cat, id); return; }   // only the risky price fits
    c.innerHTML = `<h2 id="wsMTitle">Создать «${it.name}»?</h2><div class="pv">${it.pv}</div><div class="rows"><span>Цена</span><span>${priceText(id)}</span>` +
      `<span>Останется</span><span>${RAR_KEYS.map(r => { const need = (CR_PRICE[id].find(([k]) => k === r) || [0, 0])[1]; return need ? `<span class="sh-pr" style="color:${RARITY[r].color}">${shardIco(r, 16)}${save.shards[r] - need}</span>` : ''; }).join(' ')}</span></div>` +
      `<small style="color:var(--muted)">Осколки спишутся сразу, отменить нельзя.</small><div class="acts"><button class="btn ghost" type="button" id="wsNo">Отмена</button><button class="btn ghost ws-risk-btn" type="button" id="wsRisk">🎲 Рискнуть −30%</button><button class="btn" type="button" id="wsYes">Создать</button></div>`;
    $('wsModal').hidden = false; $('wsYes').focus();
  }
  // the second, separate confirmation of a risky forge — a misclick on «Рискнуть» costs nothing
  function wsRiskAsk(cat, id) {
    const it = wsItems(cat).find(x => x.id === id); if (!it) return;
    wsAsk = { cat, id, risky: true }; const c = $('wsMCard'), pr = crPrice(id, true), guard = !!(save.wsPity || {})[id];
    const burn = pr.map(([r, n]) => [r, n - Math.floor(n / 2)]);
    c.innerHTML = `<h2 id="wsMTitle">🎲 Рискованная ковка</h2><div class="pv">${it.pv}</div><b>«${it.name}»</b>` +
      `<div class="rows"><span>Цена</span><span>${shList(pr)} <s style="color:var(--muted);font-size:.72rem">${shList(CR_PRICE[id])}</s></span>` +
      `<span>Шанс успеха</span><span><b style="color:${guard ? '#3dffa2' : '#ffd23f'}">${guard ? '100% — гарантия после поломки' : '75%'}</b></span>` +
      (guard ? '' : `<span>Если сломается</span><span>сгорит ${shList(burn)}, остальное вернётся</span>`) + '</div>' +
      (guard ? '' : '<small class="ws-risk-note">В 1 случае из 4 предмет ломается. Зато после поломки следующая рискованная ковка этого предмета получится точно.</small>') +
      `<div class="acts"><button class="btn ghost" type="button" id="wsRiskNo">Назад</button><button class="btn ws-risk-yes" type="button" id="wsRiskYes" ${canPay(id, true) ? '' : 'disabled'}>Да, рискнуть</button></div>`;
    $('wsModal').hidden = false; $('wsRiskNo').focus();   // the safe button gets the focus
  }
  // the forge: shards fly into the anvil, the ingot heats, three blows — then the item, or cracks and pieces
  const forgeHtml = (it, spent, broke) => `<div class="ws-forge2${broke ? ' broke' : ''}"><div class="wf-stage">` +
    spent.map(([r], k) => `<span class="wf-fly f${k % 4}">${shardIco(r, 22)}</span>`).join('') +
    `<span class="wf-anvil"></span><span class="wf-ingot"></span><span class="wf-crack"></span><span class="wf-half l"></span><span class="wf-half r"></span>` +
    `<span class="wf-hammer"></span><span class="wf-sparks s1"></span><span class="wf-sparks s2"></span><span class="wf-sparks s3"></span><span class="wf-burst"></span></div></div>`;
  function wsCraft(cat, id, risky) {
    const it = wsItems(cat).find(x => x.id === id); if (!it || it.own || !canPay(id, risky)) { wsModalClose(); return; }
    const price = crPrice(id, risky); save.wsPity = save.wsPity || {};
    const broke = !!risky && !save.wsPity[id] && Math.random() >= RISK.ok;
    price.forEach(([r, n]) => { save.shards[r] -= n; });
    if (broke) {
      const back = price.map(([r, n]) => [r, Math.floor(n / 2)]).filter(([, n]) => n > 0);
      back.forEach(([r, n]) => { save.shards[r] += n; }); save.wsPity[id] = true; save.wsBroke = (save.wsBroke || 0) + 1;
      persist(); Sound.play('eaten'); buzz([60, 40, 120]);
      const c = $('wsMCard');
      c.innerHTML = forgeHtml(it, price, true) + `<div class="made fail"><h2 id="wsMTitle">Сломалось!</h2><b>Предмет «${it.name}» раскололся на наковальне</b>` +
        `<p class="lucky">Вернулось: ${shList(back)}</p><p class="lucky ok">🛡 Следующая рискованная ковка этого предмета получится точно</p>` +
        `<div class="acts"><button class="btn" type="button" id="wsDone">Понятно</button></div></div>`;
      wsAsk = null; renderWorkshop(); renderAll(); setTimeout(() => { const d = $('wsDone'); if (d) d.focus(); }, 50); return;
    }
    if (risky) delete save.wsPity[id];
    it.give(); if (save.wsPin === id) delete save.wsPin;
    // «Удачная ковка»: with WS_LUCK chance a quarter of every spent shard kind comes back (never a loss, only a bonus)
    const back = Math.random() < WS_LUCK ? price.map(([r, n]) => [r, Math.floor(n / 4)]).filter(([, n]) => n > 0) : [];
    back.forEach(([r, n]) => { save.shards[r] += n; }); save.wsLucky = (save.wsLucky || 0) + (back.length ? 1 : 0);
    const prize = wsSeries().got;   // progress rewards earned by this very item
    persist(); Sound.play('chest'); buzz(back.length ? [30, 60, 30] : 30);
    const c = $('wsMCard');
    c.innerHTML = forgeHtml(it, price, false) +
      `<div class="made"><h2 id="wsMTitle">Создано!</h2><div class="pv">${it.pv}</div><span class="rar">${RARITY[it.rar].name}</span><b>${it.name}</b>` +
      (cat === 'abil' ? '<small style="color:var(--muted)">Поставь в билд: Коллекция → Способности</small>' : cat === 'chatbg' ? '<small style="color:var(--muted)">Включи его в чате: шестерёнка ⚙ вверху справа</small>' : '') +
      prize.map(t => `<p class="lucky">🎁 Награда: ${t}</p>`).join('') +
      (back.length ? `<p class="lucky">✨ Удачная ковка! Вернулось: ${back.map(([r, n]) => `${n} ${{ common: 'обычных', rare: 'редких', epic: 'эпических', legendary: 'легендарных' }[r]}`).join(', ')}</p>` : '') +
      `<div class="acts"><button class="btn" type="button" id="wsDone">Отлично</button></div></div>`;
    wsAsk = null; renderWorkshop(); renderAll(); $('wsDone').focus();
  }
  $('wsModal').addEventListener('click', e => {
    const t = e.target.id;
    if (e.target === $('wsModal') || t === 'wsNo' || t === 'wsDone') wsModalClose();
    else if (t === 'wsYes' && wsAsk) wsCraft(wsAsk.cat, wsAsk.id, false);
    else if (t === 'wsRisk' && wsAsk) wsRiskAsk(wsAsk.cat, wsAsk.id);
    else if (t === 'wsRiskNo' && wsAsk) { if (canPay(wsAsk.id)) wsConfirm(wsAsk.cat, wsAsk.id); else wsModalClose(); }
    else if (t === 'wsRiskYes' && wsAsk && wsAsk.risky) wsCraft(wsAsk.cat, wsAsk.id, true);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('wsModal').hidden) wsModalClose(); });
  function renderWorkshop() {
    const sp = wsSeries(); if (sp.got.length) { persist(); sp.got.forEach((t, i) => setTimeout(() => toast('🎁 ' + t), i * 1800)); }
    $('wsBal').innerHTML = RAR_KEYS.map(k => `<span style="--rc:${RARITY[k].color}">${shardIco(k, 34)}<b>${save.shards[k]}</b>${RARITY[k].name}</span>`).join('');
    $('wsEx').innerHTML = RAR_KEYS.slice(0, 3).map((k, i) => `<span class="ws-exp"><button class="btn ghost" type="button" data-wsex="${k}" ${save.shards[k] >= 10 ? '' : 'disabled'} aria-label="10 ${RARITY[k].name.toLowerCase().replace(/ый$/, 'ых').replace(/ий$/, 'их')} в 1 ${RARITY[RAR_KEYS[i + 1]].name.toLowerCase()}"><span class="sh-ex">10 ${shardIco(k, 18)} → 1 ${shardIco(RAR_KEYS[i + 1], 18)}</span></button>` +
      (save.shards[k] >= 20 ? `<button class="btn ghost all" type="button" data-wsexall="${k}" title="Обменять все десятки сразу" aria-label="Обменять все: ${Math.floor(save.shards[k] / 10) * 10} в ${Math.floor(save.shards[k] / 10)}">все сразу · ×${Math.floor(save.shards[k] / 10)}</button>` : '') + `</span>`).join('');
    { const g = save.wsPin && !wsOwned(save.wsPin) ? wsFind(save.wsPin) : null, el = $('wsGoal'); el.hidden = !g;
      if (g) { const pr = wsProg(g.id); el.style.setProperty('--rc', RARITY[g.rar].color);
        el.innerHTML = `<span><small>Цель</small><br><b>${g.name}</b> <small>${canPay(g.id) ? 'осколков хватает — можно создать' : 'не хватает: ' + wsMiss(g.id).map(([r, n]) => `<span class="sh-pr" style="color:${RARITY[r].color}">${shardIco(r, 14)}${n}</span>`).join(' ')}</small></span><button class="ws-pin" type="button" data-wspin="${g.id}" aria-pressed="true">снять</button><span class="bar"><i style="width:${(pr * 100).toFixed(0)}%"></i></span>`; } }
    const card = x => `<div class="ws-it" style="--rc:${RARITY[x.rar].color}"${x.info ? ` data-info="${x.info}" tabindex="0" role="button" aria-label="Подробнее: ${x.name}"` : ''}><div class="pv">${x.pv}</div><span class="rar">${RARITY[x.rar].name}</span><b>${x.name}</b>${x.sub ? `<small>${x.sub}</small>` : ''}` +
        (x.info ? '<span class="ws-look">👁 нажми, чтобы посмотреть</span>' : '') + (x.own ? '<span class="own">✓ Создано</span>' : `<small>${priceText(x.id)}</small>` +
          (canPay(x.id) ? '' : `<small class="ws-miss">не хватает: ${wsMiss(x.id).map(([r, n]) => `<span class="sh-pr" style="color:${RARITY[r].color}">${shardIco(r, 14)}${n}</span>`).join(' ')}</small>`) +
          `<button class="buy" type="button" data-wscraft="${x.cat}:${x.id}" ${canPay(x.id, true) ? '' : 'disabled'}>${canPay(x.id) ? 'Создать' : '🎲 Рискнуть'}</button>` +
          `<button class="ws-pin" type="button" data-wspin="${x.id}" aria-pressed="${save.wsPin === x.id}" aria-label="${save.wsPin === x.id ? 'Снять цель' : 'Сделать целью'}: ${x.name}">${save.wsPin === x.id ? '★ цель' : '☆ в цель'}</button>`) + '</div>';
    $('wsList').innerHTML = '<h2 class="section-title">Серии</h2>' + PACKS.map(pk => {
      const all = WS_CATS.flatMap(([cat]) => wsItems(cat).filter(x => packOf(x.id) === pk.id).map(x => ({ ...x, cat }))), own = all.filter(x => x.own).length, can = all.filter(x => !x.own && canPay(x.id)).length;
      const body = `<p class="hint" style="margin:0 0 6px">Тема серии: ${pk.desc}.</p>` +
        `<p class="hint ws-prog" style="margin:0 0 8px">Создано ${sp.n} из ${sp.total}. Награды: ${SERIES_EMO.map(([need, k]) => `${sp.n >= need ? '✓ ' : ''}${need} — эмоция «${KapliEmo.E[k].n}»`).join(' · ')} · ${sp.n >= sp.total ? '✓ ' : ''}вся серия — рамка «Турбийон», титул «Часовых дел мастер» и фон профиля «Астролябия».</p>` + WS_CATS.map(([cat, title]) => { const list = all.filter(x => x.cat === cat); if (!list.length) return '';
        return drawer(`wsc_${pk.id}_${cat}`, `${title} <small class="cnt">${list.filter(x => x.own).length}/${list.length}${list.some(x => !x.own && canPay(x.id)) ? ' · можно создать' : ''}</small>`, `<div class="ws-grid">${list.map(card).join('')}</div>`); }).join('');
      return drawer('wsp_' + pk.id, `<span class="ws-pk" style="color:${pk.color}">${packIco(pk)}Серия «${pk.name}»</span> <small class="cnt">${own}/${all.length}${can ? ` · можно создать: ${can}` : ''}</small>`, body); }).join('');
  }
  function openWorkshop() { if (!save.wsSeen) { save.wsSeen = 1; openDrawers.add('wsp_' + PACKS[0].id); persist(); } showCard('wsCard'); renderWorkshop(); $('wsBack').focus(); }
  $('wsBtn').addEventListener('click', openWorkshop);
  $('wsBack').addEventListener('click', () => { showCard('menuCard'); renderAll(); $('wsBtn').focus(); });
  $('wsList').addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details[data-dk]')) { if (d.open) openDrawers.add(d.dataset.dk); else openDrawers.delete(d.dataset.dk); } }, true);
  $('wsCard').addEventListener('click', e => {
    const ex = e.target.closest('[data-wsex]');
    if (ex) { const k = ex.dataset.wsex, nx = RAR_KEYS[RAR_KEYS.indexOf(k) + 1]; if (save.shards[k] < 10) return; save.shards[k] -= 10; save.shards[nx]++; persist(); renderWorkshop(); const b = document.querySelector(`[data-wsex="${k}"]`); if (b && !b.disabled) b.focus(); return; }
    const xa = e.target.closest('[data-wsexall]');
    if (xa) { const k = xa.dataset.wsexall, nx = RAR_KEYS[RAR_KEYS.indexOf(k) + 1], n = Math.floor(save.shards[k] / 10); if (n < 1) return; save.shards[k] -= n * 10; save.shards[nx] += n; persist(); renderWorkshop(); toast(`Обменяно: ${n * 10} → ${n}`); return; }
    const pin = e.target.closest('[data-wspin]');
    if (pin) { e.stopPropagation(); const id = pin.dataset.wspin; if (save.wsPin === id) delete save.wsPin; else save.wsPin = id; persist(); renderWorkshop(); return; }
    const cb = e.target.closest('[data-wscraft]');
    if (cb) { e.stopPropagation(); const [cat, id] = cb.dataset.wscraft.split(':'); wsConfirm(cat, id); return; }
    const t = e.target.closest('[data-info]'); if (t && !e.target.closest('button')) openItem(t.dataset.info);
  }, true);
  $('wsCard').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-info]')) { e.preventDefault(); openItem(e.target.dataset.info); } });
  $('reveal').addEventListener('click', e => { const t = e.target.closest('[data-info]'); if (t) openItem(t.dataset.info); });
  $('reveal').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-info]')) { e.preventDefault(); openItem(e.target.dataset.info); } });
  $('chestList').addEventListener('click', e => { const m = e.target.closest('button[data-openn]'); if (m) { openChestMany(m.dataset.openn); return; } const b = e.target.closest('button[data-open]'); if (b && !b.disabled) openChest(b.dataset.open); });
  // 2.3: open up to CHEST_MULTI round chests or shard chests in one go; the reveal shows everything at once
  function openChestMany(key) {
    if (chestBusy) return;
    let specs = null, look = null;
    if (key.startsWith('sp')) {   // 2.7: several special chests of one kind at once
      const c0 = save.special[+key.slice(2)]; if (!c0) return;
      const idx = save.special.map((c, i) => spSig(c) === spSig(c0) ? i : -1).filter(i => i >= 0).sort((a, b) => RAR_KEYS.indexOf(save.special[b].rar) - RAR_KEYS.indexOf(save.special[a].rar) || a - b).slice(0, CHEST_MULTI);   // the rarest first, as in the row
      if (idx.length < 2) return openChest(key);
      specs = idx.map(i => spOpts(save.special[i])); [...idx].sort((a, b) => b - a).forEach(i => save.special.splice(i, 1));
      look = c0.kind === 'league' ? chestLook('league') : chestLook('challenge', c0.rar);
    }
    const left = key === 'shard' ? save.shardChests : save.chests, n = specs ? specs.length : Math.min(CHEST_MULTI, left || 0); if (n < 2) return openChest(key);
    if (specs) {} else if (key === 'shard') save.shardChests -= n; else save.chests -= n;
    chestBusy = true;
    const box = $('chestBox'); $('reveal').hidden = true; box.classList.remove('gift'); box.setAttribute('style', look || chestLook(key === 'shard' ? 'shard' : 'normal')); box.dataset.kind = specs ? (specs[0].league ? 'league' : 'challenge') : key;
    box.classList.remove('open', 'empty'); void box.offsetWidth; box.classList.add('shake');
    buzz(60); Sound.play('chest'); $('overlay').scrollTop = 0;
    setTimeout(() => {
      const el = $('reveal');
      if (key === 'shard') {
        const got = { common: 0, rare: 0, epic: 0, legendary: 0 }; let tot = 0;
        for (let c = 0; c < n; c++) { const k = 20 + Math.floor(Math.random() * 11); tot += k; const one = { common: 0, rare: 0, epic: 0, legendary: 0 };
          for (let i = 0; i < k; i++) one[pickRarity(SHARD_W)]++; RAR_KEYS.forEach(r => { got[r] += one[r]; save.shards[r] += one[r]; }); logChest('shard', one.legendary ? 'legendary' : one.epic ? 'epic' : 'rare'); }
        el.style.setProperty('--rc', '#22e6ff'); box.style.setProperty('--rc', got.legendary ? RARITY.legendary.color : '#22e6ff');
        el.innerHTML = `<span class="rar">Сундуков осколков: ${n} · ${tot} шт.</span><div class="ws-bal" style="width:100%">${RAR_KEYS.map(k => `<span style="--rc:${RARITY[k].color}">${shardIco(k, 30)}<b>+${got[k]}</b>${RARITY[k].name}</span>`).join('')}</div><small>Создавать предметы — в «Мастерской» в главном меню.</small>`;
      } else {
        const res = []; for (let c = 0; c < n; c++) { const o = specs ? specs[c] : {}; const r = rollChest(o); logChest(specs ? o.src : 'normal', r.rar); res.push(r); }
        const best = res.reduce((a, r) => RAR_KEYS.indexOf(r.rar) > RAR_KEYS.indexOf(a.rar) ? r : a, res[0]), coins = res.reduce((a, r) => a + (r.coins || 0), 0);
        el.style.setProperty('--rc', RARITY[best.rar].color); box.style.setProperty('--rc', RARITY[best.rar].color);
        el.innerHTML = `<span class="rar">Открыто сундуков: ${n}</span><div class="rv-multi">${res.map(r => { const R2 = RARITY[r.rar];
          const pic = r.type === 'skin' ? `<div class="${swClass(r.item)}" style="${swatch(r.item)}">${headIcon(r.item)}</div>` : r.type === 'deco' ? decoPreview(r.item) : `<img class="sw" style="border-radius:12px" alt="" src="${r.type === 'pet' ? petThumb(r.item) : fxThumb(r.item)}">`;
          return `<span class="rv-it" style="--rc:${R2.color}" data-info="${r.type}:${r.item.id}" tabindex="0" role="button" aria-label="Посмотреть: ${r.item.name}">${pic}<b>${r.item.name}</b><small>${R2.name}${r.star ? ` · ${'★'.repeat(r.star)}` : r.dup ? ' · повтор' : ' · новое'}</small></span>`; }).join('')}</div><small>Монеты за сундуки и повторы: +${coins.toLocaleString(KAPLI_LOC)} ◆ · нажми на предмет, чтобы посмотреть</small>`;
      }
      persist(); box.classList.remove('shake'); box.classList.add('open'); el.hidden = false; renderChest(); renderAll(); chestBusy = false;
    }, 900);
  }
  $('chestBtn').addEventListener('click', () => { showCard('chestCard'); $('reveal').hidden = true; $('chestBox').classList.remove('open'); $('chestBox').setAttribute('style', chestLook('normal')); renderChest(); const f = document.querySelector('#chestList button:not([disabled])'); (f || $('chestBack')).focus(); });
  $('chestBack').addEventListener('click', () => { renderAll(); showCard('menuCard'); $('chestBtn').focus(); });

  // ================= settings =================
  function buzz(ms) { if (save.settings.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
  // 2.7: dynamic resolution — on FPS drops the render scale goes down a step (not below 0.7 of a pixel), and back up once the game is smooth
  let dynPx = 1;
  const basePx = () => QUALITY === 'high' ? Math.min(devicePixelRatio, 2) : QUALITY === 'medium' ? Math.min(devicePixelRatio, 1.25) : 1;
  const pxRatio = () => Math.max(Math.min(.7, basePx()), basePx() * dynPx);
  function setDynPx(k) { const was = pxRatio(); dynPx = k; const now = pxRatio(); if (Math.abs(now - was) < .01) return false; renderer.setPixelRatio(now); resize(); return true; }
  function applySettings() {
    const st = save.settings;
    const qWas = QUALITY; QUALITY = st.quality; if (qWas !== QUALITY && typeof applyArena === 'function') { applyArena(); try { prewarmAgain(); } catch (e) {} }
    renderer.setPixelRatio(pxRatio());
    resize();
    allVis.forEach(v => v.glow.visible = QUALITY !== 'low');
    stars.visible = QUALITY !== 'low'; nebulae.forEach(n => n.visible = QUALITY !== 'low');
    const js = { s: 96, m: 128, l: 168 }[st.joySize] || 128;
    document.documentElement.style.setProperty('--joy', js + 'px');
    document.documentElement.style.setProperty('--joy-a', st.joyAlpha);
    JOY_R = js * .47;
    $('miniWrap').classList.toggle('off', !st.minimap);
    $('fps').hidden = !st.showFps;
    const mz = { s: [110, 84], m: [140, 100], l: [190, 140], xl: [240, 180] }[st.miniSize] || [140, 100];
    document.documentElement.style.setProperty('--mini-d', mz[0] + 'px'); document.documentElement.style.setProperty('--mini-p', mz[1] + 'px');
  }
  function renderSettings() {
    const st = save.settings;
    if (!$('setLang').children.length) $('setLang').innerHTML = Object.entries(window.KAPLI_LANGS || { ru: { name: 'Русский' } }).map(([v, l]) => `<button data-v="${v}">${l.name}</button>`).join('');   // 2.9: every language the game ships
    [['setQuality', st.quality], ['setJoy', st.joySize], ['setMiniSize', st.miniSize], ['setLang', window.KAPLI_LANG || 'ru'], ['setTheme', st.menuTheme === 'light' ? 'light' : 'dark']].forEach(([id, v]) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === v)));
    $('setAlpha').value = st.joyAlpha; $('setVib').checked = st.vibrate; $('setMini').checked = st.minimap; $('setSfx').value = st.sfxVol; $('setMus').value = st.musVol; $('setAutoQ').checked = st.autoQ; $('setFps').checked = st.showFps;
  }
  const saveSettings = () => { persist(); applySettings(); renderSettings(); };
  $('setLang').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !window.kapliSetLang) return; window.kapliSetLang(b.dataset.v); });   // 2.9: the game reloads in the chosen language
  $('setQuality').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.settings.quality = b.dataset.v; saveSettings(); b.focus(); });
  $('setMiniSize').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.settings.miniSize = b.dataset.v; saveSettings(); b.focus(); });
  $('setJoy').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.settings.joySize = b.dataset.v; saveSettings(); b.focus(); });
  $('setAlpha').addEventListener('input', e => { save.settings.joyAlpha = +e.target.value; persist(); applySettings(); });
  $('setVib').addEventListener('change', e => { save.settings.vibrate = e.target.checked; saveSettings(); });
  $('setSfx').addEventListener('input', e => { save.settings.sfxVol = +e.target.value; persist(); Sound.ensure(); Sound.apply(); Sound.play('bonus'); });
  $('setMus').addEventListener('input', e => { save.settings.musVol = +e.target.value; persist(); Sound.ensure(); Sound.apply(); });
  $('setMini').addEventListener('change', e => { save.settings.minimap = e.target.checked; saveSettings(); });
  $('setAutoQ').addEventListener('change', e => { save.settings.autoQ = e.target.checked; saveSettings(); });
  $('setFps').addEventListener('change', e => { save.settings.showFps = e.target.checked; saveSettings(); });
  // error report for support: version, device, the last errors
  function errReport() {
    const list = KapliErr.read(), ver = typeof APP_LABEL !== 'undefined' ? APP_LABEL : '?', ua = navigator.userAgent.replace(/\s*\([^)]*KHTML[^)]*\)/, '').slice(0, 140);
    const head = `Капли 3D ${ver}${TEST_MODE ? ' (тест)' : ''} · ${matchMedia('(display-mode: standalone)').matches ? 'приложение' : 'браузер'} · ${innerWidth}×${innerHeight}\n${ua}`;
    const rows = list.slice(-10).reverse().map(x => `• ${new Date(x.t).toLocaleString(KAPLI_LOC, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} [${x.w}]${x.n > 1 ? ` ×${x.n}` : ''} ${x.m}${x.s ? `\n   ${x.s}` : ''}`);
    return `${head}\n\nОшибки (${list.length}):\n${rows.join('\n') || 'нет'}`;
  }
  function renderErrSum() { const n = KapliErr.read().length; $('errSum').textContent = n ? `Игра записала ошибок: ${n}. Отправь отчёт — так их проще найти и исправить.` : 'Ошибок не записано. Если что-то не так — напиши в поддержку.'; $('errClear').disabled = !n; }
  $('errCopy').addEventListener('click', () => copyTxt(errReport(), 'Отчёт скопирован'));
  $('errClear').addEventListener('click', () => { KapliErr.clear(); renderErrSum(); toast('Журнал ошибок очищен'); });
  // the settings open as a list, nothing is unfolded by itself; an open section takes the whole window, ← closes it first
  const setDrawers = () => [...$('settingsCard').querySelectorAll('.set-drawer')], setOne = () => { const d = setDrawers(), on = d.find(x => x.open); $('settingsCard').classList.toggle('set-one', !!on); d.forEach(x => x.classList.toggle('set-on', x === on)); };
  setDrawers().forEach(d => d.addEventListener('toggle', () => { if (d.open) setDrawers().forEach(x => { if (x !== d) x.open = false; }); setOne(); $('overlay').scrollTop = 0; }));
  $('setBtn').addEventListener('click', () => { setDrawers().forEach(d => { d.open = false; }); setOne(); renderErrSum(); renderSettings(); showCard('settingsCard'); $('setBack').focus(); });
  $('setBack').addEventListener('click', () => { const on = setDrawers().find(d => d.open); if (on) { on.open = false; on.querySelector('summary').focus(); return; } showCard('menuCard'); $('setBtn').focus(); });
  // 1.7.0: there is no reset button any more; existing players get a one-time offer after the update
  function resetProgress() {
    // a clean save that keeps only the settings; league seasons restart from season 1 today
    // season 1 = the season running now on the shared calendar, so holidays and season dates stay the same for everyone
    const base = SEASON_BASE, k = Math.max(0, Math.floor((Date.now() - base) / SEASON_LEN));
    const kc = Math.max(0, Math.floor((Date.now() - CHAOS_BASE) / CHAOS_LEN));   // Chaos League: season 1 = the chaos week running now
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ settings: save.settings, seasonEpoch: base + k * SEASON_LEN, chaosEpoch: CHAOS_BASE + kc * CHAOS_LEN, resetOffer170: true, newsSeen: NEWS[0].id })); } catch (e) {}
    kapliReload();
  }

