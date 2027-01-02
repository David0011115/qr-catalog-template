  // ================= menus =================
  let shopTab = 'up', shopReturn = 'menuCard';
  function showCard(id) {
    ['menuCard', 'resultCard', 'shopCard', 'chestCard', 'profileCard', 'settingsCard', 'leagueCard', 'chaosCard', 'modesCard', 'hubLeague', 'hubCol', 'hubRew', 'infoCard', 'pauseCard', 'accountCard', 'chatCard', 'rankCard', 'friendsCard', 'dmCard', 'clanCard', 'onlineCard', 'wsCard', 'duoCard'].forEach(c => $(c).hidden = c !== id);
    $('overlay').scrollTop = 0; if (id === 'chestCard') pgDraw(id);
  }
  function openShop() { shopReturn = $('resultCard').hidden ? 'menuCard' : 'resultCard'; showCard('shopCard'); renderShop(); $('backBtn').focus(); }
  function closeShop() { showCard(shopReturn); if (shopReturn === 'resultCard') requestAnimationFrame(drawGraph); }
  function openView(view, tab) { shopView = view; shopTab = tab || SHOP_VIEWS[view].tabs[0][0]; if (view === 'shop') { save.shopSeenLvl = playerLevel(); persist(); } openShop(); }
  $('shopBtn').addEventListener('click', () => openView('shop'));
  $('shopBtn2').addEventListener('click', () => openView('shop'));
  $('wardBtn').addEventListener('click', () => openView('wardrobe'));
  $('petBtn').addEventListener('click', () => openView('pets'));
  $('colBtn').addEventListener('click', () => openView('collections'));
  $('myAbilBtn').addEventListener('click', () => openView('abilities'));
  $('backBtn').addEventListener('click', closeShop);
  $('startBtn').addEventListener('click', () => { pendingRanked = false; if (isDuoMode(save.mode)) { const id = save.mode; if (!modeHint(id, false, () => openDuoLobby(id))) openDuoLobby(id); return; } startRound(); });
  // «Ещё раунд» repeats the kind of round that has just ended: the league, Chaos League or the chosen mode; modes for two go back to the room
  function playAgain() {
    if (isDuoMode(mode)) { openDuoLobby(mode); return; }
    pendingRanked = !!(stats && stats.ranked); pendingChaos = pendingRanked && !!stats.chaos;
    startRound();
  }
  // Enter / Space outside a round: the main button of the open card
  function keyStart() {
    if (document.querySelector('.modal:not([hidden]), #raidTiers:not([hidden])')) return;
    if (!$('resultCard').hidden) playAgain(); else if (!$('menuCard').hidden) $('startBtn').click();
  }
  // ================= tutorial for new players =================
  const TUT_COINS = 500;
  const MODE_SHORT = {
    classic: 'Вехи до 50 000, на 50 000 — две половины; цель — обе по 50 000', timed: '5 минут, случайное правило раунда', survival: 'Волна боссов каждые 15 секунд, связки боссов',
    crown: 'Держи корону как можно дольше — на тебя охотятся все', rbuild: '3 случайные способности, замена на 5 вехах, опыт ×1,2', hardcore: 'Без бонусов; на 100 000 — две половины, цель — обе по 125 000; монеты ×1,6',
    raid: 'Колоссы недели: 5 ступеней, фазы и атаки', royale: 'Зона сужается, побеждает последний', territory: 'Двигай границу поля к сопернику, 4 минуты',
    duoback: 'Вдвоём против 50 волн боссов',
  };
  let modesTabPick = null;
  const modesTab = () => modesTabPick || (isDuoMode(save.mode) ? 'duo' : 'solo');
  const pCenter = () => { const m = total(player) || 1; return player.cells.reduce((a, c) => [a[0] + c.x * c.mass / m, a[1] + c.z * c.mass / m], [0, 0]); };
  // a bot of the tutorial at a given distance; the angle is chosen so that it lands inside the arena
  function tutBot(i, mass, dist, ang) {
    const o = bots[i]; if (!o) return null;
    [...o.cells].forEach(removeCell); dressBot(o);
    const [px, pz] = pCenter(), a0 = ang === undefined ? Math.random() * Math.PI * 2 : ang; let a = a0;
    for (let k = 0; k < 24; k++) { a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12; if (hyp(px + Math.cos(a) * dist, pz + Math.sin(a) * dist) < R - 8) break; }
    addCell(o, px + Math.cos(a) * dist, pz + Math.sin(a) * dist, mass, o.free.pop());
    o.tx = o.cells[0].x; o.tz = o.cells[0].z; o.target = null; o.think = 1e9;   // stands still: the steps move it themselves
    rebuildCells(); return o;
  }
  const tutPath = t => { const [x, z] = pCenter(), d = hyp(x - t.px, z - t.pz); t.px = x; t.pz = z; return d < 6 ? d : 0; };
  // the player steers right now: a finger on the joystick, a key, or a mouse moved since the step began
  function tutSteers(t) {
    if (joy.id !== null && joy.mag > .15) return true;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => keys[k])) return true;
    return pointerActive && (t.mouse = t.mouse || hyp(pointer.x - t.mx, pointer.y - t.my) > .15);
  }
  const tutHeavy = m => { const c = mainOf(player); if (c && c.mass < m) c.mass = m; };
  // three drops to eat: 45% of the biggest part, so at least that part can swallow them
  function tutPrey() { const m = Math.max(3, mainOf(player).mass * .45), a = Math.random() * 6.283; [12, 16, 20].forEach((d, i) => tutBot(i, m, d, a + i * 2.1)); }
  // two drops that cannot be eaten: one under a shield, one almost as big as you
  function tutGuard() { const m = mainOf(player).mass, a = Math.random() * 6.283; for (let i = 0; i < 3; i++) { [...bots[i].cells].forEach(removeCell); } tutBot(1, Math.max(3, m * .5), 15, a); tutBot(2, m * .95, 19, a + 2.4); rebuildCells(); tutGuardKeep(); }
  function tutGuardKeep() {
    const m = mainOf(player), s = bots[1], e = bots[2]; if (!m || !s.cells[0] || !e.cells[0]) { tutGuard(); return false; }
    s.abT = s.abT || {}; s.abT.shield = 2; e.cells[0].mass = m.mass * .95;
    if (![s, e].some(o => hyp(o.cells[0].x - m.x, o.cells[0].z - m.z) < 50)) { tutGuard(); return false; }
    return [s, e].some(o => { const c = o.cells[0]; return hyp(c.x - m.x, c.z - m.z) < cellR(c) + cellR(m); });
  }
  function tutBonus() {
    bonuses.forEach(b => scene.remove(b.mesh)); bonuses = [];
    const [px, pz] = pCenter(), a = Math.random() * 6.283;
    ['speed', 'magnet', 'double'].forEach((type, i) => { let x = px + Math.cos(a + i * 2.1) * 18, z = pz + Math.sin(a + i * 2.1) * 18; const d = hyp(x, z), k = d > R - 10 ? (R - 10) / d : 1; spawnBonus(type, [x * k, z * k]); });
  }
  // the hunter of the last step: first it stands and lets you read, then it chases you all the time
  const TUT_READ = 5, TUT_AGAIN = 4, TUT_RUN = 15, TUT_EASY = 8;
  function tutHunter(t, read) {
    t.prep = read; t.surv = 0; t.run = t.deaths >= 3 ? TUT_EASY : TUT_RUN;   // after three tries: a shorter chase; a heavier hunter is also slower
    tutBot(3, Math.max(40, total(player) * (2.5 + .75 * Math.min(6, t.deaths))), 44, Math.PI + Math.random() * .4);   // on the left and a bit up: the hint covers the right side, the minimap the lower left
  }
  const TUT_STEPS = [
    { title: 'Движение', text: () => finePointer ? 'Веди мышью — капля плывёт за курсором. Можно и клавишами WASD или стрелками. Проплыви немного.' : 'Коснись экрана и веди пальцем — появится джойстик. Не отпускай палец и проплыви немного.',
      init: t => { [t.px, t.pz] = pCenter(); t.way = 0; t.mouse = false; t.mx = pointer.x; t.my = pointer.y; },
      tick: t => { const d = tutPath(t); if (tutSteers(t)) t.way += d; }, prog: t => t.way / 30 },
    { title: 'Крошки', text: () => 'Светящиеся точки на полу — крошки. Каждая делает тебя чуть тяжелее. Съешь 15 крошек.',
      init: t => { t.c0 = stats.crumbs; }, prog: t => (stats.crumbs - t.c0) / 15 },
    { title: 'Съешь каплю', text: () => 'Рядом появились маленькие капли. Ровное зелёное кольцо — можно съесть: ты тяжелее хотя бы на 25%. Подплыви и накрой любую.',
      init: t => { t.k0 = stats.kills; tutPrey(); }, prog: t => stats.kills - t.k0,
      tick: t => { if (stats.kills > t.k0) return; const m = mainOf(player); if (!bots.some(o => o.cells.some(c => canEat(m, c) && hyp(c.x - m.x, c.z - m.z) < 50))) tutPrey(); } },   // none left within reach: bring new ones
    { title: 'Пока нельзя', text: () => 'Пунктирное кольцо — съесть пока нельзя. Одна капля под щитом, он виден как пузырь. Другая почти твоего размера. Подплыви к любой вплотную.',
      init: t => { t.touch = 0; tutGuard(); }, prog: t => t.touch / .6,
      tick: (t, dt) => { const near = tutGuardKeep(); if (near) t.touch += dt; } },
    { title: 'Рывок', use: 'dash', text: () => `Рывок даёт короткое ускорение — чтобы догнать или убежать. Нажми ${finePointer ? 'Пробел' : 'кнопку «Рывок»'}.`,
      init: t => { t.d0 = stats.dashes || 0; if (bots[1].abT) bots[1].abT.shield = 0; }, prog: t => (stats.dashes || 0) - t.d0 },
    { title: 'Деление', use: 'split', text: () => `Деление разбивает каплю на две и бросает половину вперёд — так ловят убегающих. Части потом сольются обратно. Нажми ${finePointer ? 'E' : 'кнопку «Деление»'}.`,
      init: t => { t.s0 = stats.splits; tutHeavy(30); }, tick: t => { if (stats.splits === t.s0) tutHeavy(24); }, prog: t => stats.splits - t.s0 },   // a split needs a mass of 20
    { title: 'Бонусы', text: () => 'Яркие кристаллы в кольце — бонусы: ускорение, неуязвимость, магнит, двойная еда. Действуют несколько секунд. Подбери любой.',
      init: t => { t.b0 = stats.bonuses; tutBonus(); }, prog: t => stats.bonuses - t.b0,
      tick: t => { const [x, z] = pCenter(); if (stats.bonuses === t.b0 && !bonuses.some(b => hyp(b.x - x, b.z - z) < 50)) tutBonus(); } },
    { title: 'Опасность!', use: 'dash', text: t => t.prep > 0
        ? (t.deaths ? `Тебя съели, но капля вернулась. Держись дальше от красного кольца с зубцами и жми «Рывок». Ещё раз через ${Math.ceil(t.prep)} с.`
          : `Красное кольцо с зубцами — эта капля больше и может тебя съесть. Она нападёт через ${Math.ceil(t.prep)} с. Приготовься убегать.`)
        : `Она гонится за тобой! Плыви прочь и жми «Рывок». Продержись ${Math.max(0, Math.ceil(t.run - t.surv))} с.`,
      init: t => { t.deaths = 0; t.lives0 = lives; bonuses.forEach(b => scene.remove(b.mesh)); bonuses = []; for (const k in effects) effects[k] = 0; tutHunter(t, TUT_READ); },
      prog: t => t.surv / t.run,
      tick: (t, dt) => {
        if (lives < t.lives0) { t.lives0 = lives; t.deaths++; tutHunter(t, TUT_AGAIN); return; }
        const o = bots[3], h = o.cells[0]; if (!h) { tutHunter(t, TUT_AGAIN); return; }
        if (t.prep > 0) { t.prep -= dt; effects.shield = 0;   // under a shield the ring is not red, and the hint speaks of a red ring
          o.tx = h.x; o.tz = h.z; return; }
        const min = mainOf(player).mass * 1.8; if (h.mass < min) h.mass = min;   // always able to eat you
        const near = player.cells.reduce((a, c) => hyp(a.x - h.x, a.z - h.z) <= hyp(c.x - h.x, c.z - h.z) ? a : c);
        o.target = null; o.tx = near.x; o.tz = near.z; t.surv += dt;   // straight at you: with a target it aims ahead and misses a drop that stands
      } },
  ];
  // an ability is asleep until its own step, so nothing is spent before it is explained
  const tutLocked = id => !!tut && TUT_STEPS.findIndex(s => s.use === id) > tut.i;
  function tutShow() {
    const st = TUT_STEPS[tut.i];
    setText('tutStep', `Обучение · шаг ${tut.i + 1} из ${TUT_STEPS.length}`);
    setText('tutTitle', st.title); setText('tutText', st.text(tut));
    $('tutFill').style.width = Math.min(100, Math.max(0, st.prog(tut)) * 100).toFixed(0) + '%';
    tutFocus(tut.wait > 0 || tut.prep > 0 ? null : st.use);
    $('tutBox').classList.toggle('warn', tut.deaths > 0 && tut.prep > 0);
  }
  // the button of the step pulses
  function tutFocus(id) { runBuild.forEach((a, i) => $(ABIL_CFG.slotBtn[i]).classList.toggle('tut-focus', !!id && a === id)); }
  function tutBegin() {
    tut = { i: 0, wait: 0 }; TUT_STEPS[0].init(tut);
    [...viruses].forEach(removeVirus); virusRespawn = [];   // spikes come in real rounds
    $('tutBox').hidden = false; $('tutBox').classList.remove('done', 'warn'); $('board').hidden = true; tutShow();
  }
  // the reward is given at the «Отлично!» of the last step: closing the game right after it loses nothing
  function tutReward() {
    if (save.tutDone) return false;
    save.tutDone = today; save.tutSeen = true; coinsAdd(TUT_COINS, 'tut'); save.legend.coins = (save.legend.coins || 0) + TUT_COINS;
    if (!save.skins.includes('tut_student')) save.skins.push('tut_student');
    persist(); return true;
  }
  function tutTick(dt) {
    if (!tut) return false;
    if (tut.wait > 0) { tut.wait -= dt; if (tut.wait <= 0) { tut.i++; if (tut.i >= TUT_STEPS.length) { tutExit(true); return true; } $('tutBox').classList.remove('done'); TUT_STEPS[tut.i].init(tut); } else return false; }
    const st = TUT_STEPS[tut.i]; if (st.tick) st.tick(tut, dt);
    tutShow();
    if (st.prog(tut) >= 1) {
      tut.wait = 1.2; tutFocus(null); $('tutBox').classList.add('done'); setText('tutText', 'Отлично! ✓'); Sound.play('level');
      if (tut.i === TUT_STEPS.length - 1) { tut.first = tutReward(); const h = bots[3]; if (h.cells[0]) { h.target = null; h.tx = h.cells[0].x; h.tz = h.cells[0].z; } effects.shield = 3; }
    }
    return false;
  }
  function tutExit(done) {
    const first = !!(tut && tut.first); tutFocus(null);
    running = false; dying = false; tut = null; bonuses.forEach(b => scene.remove(b.mesh)); bonuses = []; $('tutBox').hidden = true;
    [...player.cells].forEach(removeCell); bots.forEach(o => { [...o.cells].forEach(removeCell); o.disabled = false; }); rebuildCells();
    setGameUi(false); $('overlay').hidden = false; showCard('menuCard');
    save.tutSeen = true;
    let body = '', title;
    if (done) {
      title = 'Обучение пройдено!';
      const k = SKINS.find(x => x.id === 'tut_student');
      body = (first ? `<div class="tut-reward"><span class="${swClass(k)}" style="${swatch(k)};width:56px;height:56px">${headIcon(k)}</span><div><b>Награда: +${TUT_COINS} ◆ и скин «Ученик»</b><small>Скин лежит в «Коллекции».</small></div><button type="button" class="btn ghost" id="tutWear">Надеть</button></div>` : '<p>Награда уже была получена раньше.</p>') +
        '<ul><li>В настоящем бою жизнь одна. Начни с крошек и мелких капель.</li><li>Через 20 секунд выходит босс ☠ — держись от него подальше.</li><li>Зелёный шар с шипами разрывает крупную каплю на части.</li>' +
        (save.build[2] ? '' : '<li>Третья кнопка пустая: способность для неё покупается в «Магазине».</li>') + '</ul>';
    } else { title = 'Обучение прервано'; body = '<p>Его можно пройти в любой момент: «Информация» → «Пройти обучение».' + '</p>' + (save.tutDone ? '' : '<p>За прохождение — монеты и скин «Ученик».</p>'); }
    persist(); renderAll();
    tutModal(title, body, done && !save.tourSeen ? [['tourGo', 'Дальше: тур по меню', 'btn'], ['tourNo', 'Пропустить тур', 'btn ghost']] : [['tutOk', 'В меню', 'btn']]);
  }
  // 2.7 release: the modes for two are closed while they move to the full online
  function duoSoon() {
    tutModal('👥 Режимы вдвоём — скоро', '<p>«Захват территории» и «Спина к спине» переезжают в полноценный онлайн: играть с другом можно будет из любого города, матч будет считать сервер игры.</p>' +
      '<p>Пока идёт перенос, режимы закрыты. Рекорды пар сохранены — их видно в «Рейтинге». Как только откроем — напишем в «Обновлениях».</p>', [['tutOk', 'Понятно', 'btn']]);
  }
  if (DUO_SOON) { const n = document.getElementById('modesDuoNote'); if (n) n.innerHTML = '⏳ Режимы для двоих переезжают в полноценный онлайн и скоро вернутся. Рекорды пар сохранены в «Рейтинге».'; }
  function tutModal(title, body, btns) {
    $('tutMName').textContent = title; $('tutMBody').innerHTML = body; $('tutModal').classList.remove('nw-wide');
    $('tutMActs').innerHTML = btns.map(([id, t, cls, go]) => `<button class="${cls}" id="${id}"${go ? ` data-plgo="${go}"` : ''}>${t}</button>`).join('');
    $('tutModal').hidden = false; $(btns[0][0]).focus({ preventScroll: true }); $('tutModal').querySelector('.modal-card').scrollTop = 0;   // the title stays in view (a long text on a landscape phone)
  }
  // the calm line about the account with a round «?»; the words belong to the place the game is opened at (js/place.js)
  const placeLine = (text, help) => `<div class="pl-line"><span>${text}</span><button class="pl-q" type="button" data-plq="${help}" aria-label="Подробнее">?</button></div>`;
  const placeJoin = () => '<div class="pl-join"><button class="btn" type="button" data-plgo="reg">Создать аккаунт</button><button class="btn ghost" type="button" data-plgo="login">Войти</button></div>';
  document.addEventListener('click', e => {
    const q = e.target.closest('[data-plq]'), go = e.target.closest('[data-plgo]'); if (!q && !go) return; e.stopPropagation(); e.preventDefault();
    if (go) { $('tutModal').hidden = true; if (go.dataset.plgo === 'shut') { if (placeFrom && placeFrom.isConnected) placeFrom.focus(); } else if (go.dataset.plgo === 'place') { const f = KAPLI_PLACE.login[1](); if (f) f(); } else Net.openAccount(go.dataset.plgo, placeCard); return; }
    placeFrom = q; const [title, L] = KAPLI_PLACE.help[q.dataset.plq], acct = !$('accountCard').hidden, here = q.dataset.plq === 'save' && KAPLI_PLACE.login && KAPLI_PLACE.login[1]();
    placeCard = ['friendsCard', 'chatCard', 'rankCard'].find(c => $(c) && !$(c).hidden);
    tutModal(title, `<ul class="pl-help">${L.map(([b, t]) => `<li><b>${b}</b> <span>${t}</span></li>`).join('')}</ul>`,
      [...(acct || Net.uid ? [] : [['plReg', 'Создать аккаунт', 'btn', 'reg'], ['plIn', 'Войти', 'btn ghost', 'login']]), ...(here ? [['plHere', KAPLI_PLACE.login[0], 'btn', 'place']] : []), ['plShut', 'Закрыть', 'btn ghost', 'shut']]);
  }, true);
  let placeFrom = null, placeCard;
  // our own small window over everything: confirm() and prompt() of the browser may be blocked when the game runs inside a frame.
  // Resolves true for the main button; closing it in any other way is «no»
  function askBox(title, body, yes, no, three) {   // three: closing the window is no answer, null; no button is chosen beforehand, so a stray Enter answers nothing
    return new Promise(res => {
      const back = document.activeElement, m = document.createElement('div'); m.className = 'modal'; m.id = 'askModal'; m.style.zIndex = 60;
      m.innerHTML = `<div class="modal-card" role="alertdialog" aria-modal="true" aria-labelledby="askT"><h2 id="askT"></h2><div class="ti-body">${body}</div><div class="im-actions">${yes ? '<button class="btn" type="button" data-a="1"></button>' : ''}<button class="btn ghost" type="button" data-a=""></button></div></div>`;
      m.querySelector('h2').textContent = title; if (yes) m.querySelector('[data-a="1"]').textContent = yes; m.querySelector('[data-a=""]').textContent = no;
      const end = v => { removeEventListener('keydown', key, true); m.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); res(v); };
      const key = e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end(three ? null : false); }
        else if (e.key === 'Tab') { const L = [...m.querySelectorAll('button, textarea')], i = L.indexOf(document.activeElement); e.preventDefault(); e.stopImmediatePropagation(); L[(i + (e.shiftKey ? L.length - 1 : 1) + L.length) % L.length].focus(); }
      };
      m.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) end(!!b.dataset.a); else if (e.target === m) end(three ? null : false); });
      addEventListener('keydown', key, true); document.body.appendChild(m); const card = m.firstElementChild; if (three) card.tabIndex = -1; (m.querySelector('textarea') || (three ? card : m.querySelector('[data-a=""]'))).focus({ preventScroll: true });
    });
  }
  // copy: says «done» only when the text really got to the clipboard, otherwise shows it to copy by hand
  async function copyTxt(text, done) {
    if (!text) return false; let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) { const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (er) {} t.remove(); }
    if (ok) { toast(done); return true; }
    const p = askBox('Скопируй текст', '<p>Здесь браузер не даёт игре копировать. Выдели текст и скопируй его.</p><textarea class="ask-copy" readonly rows="2" aria-label="Текст для копирования"></textarea>', '', 'Закрыть'), a = document.querySelector('#askModal textarea'); a.value = text; a.select(); await p; return false;
  }
  // ---- windows that open by themselves (welcome, news, gifts…) come one at a time, only over the free main menu ----
  const menuFree = () => { const sp = $('splash'); return (!sp || sp.hidden || sp.classList.contains('out')) && !document.querySelector('.lang-pick, .modal:not([hidden]), #raidTiers:not([hidden])') &&
    $('tour').hidden && !running && !paused && !$('overlay').hidden && !$('menuCard').hidden; };
  const freeQ = []; let freeT = 0;
  function whenFree(fn, order) {   // a smaller order goes first
    freeQ.push({ fn, order }); freeQ.sort((a, b) => a.order - b.order);
    if (!freeT) freeT = setInterval(() => { if (!freeQ.length) { clearInterval(freeT); freeT = 0; } else if (menuFree()) freeQ.shift().fn(); }, 250);
  }
  // Tab stays inside the window
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || $('tutModal').hidden) return;
    const L = [...$('tutModal').querySelectorAll('button, a[href], input, summary')].filter(x => x.offsetWidth && !x.disabled); if (!L.length) return;
    const k = L.indexOf(document.activeElement), n = e.shiftKey ? (k <= 0 ? L.length - 1 : k - 1) : (k + 1) % L.length;
    e.preventDefault(); L[n].focus();
  });
  // ---- menu tour: the main buttons first, the rest on request; offered after the tutorial or the first battle, repeatable from «Информация» ----
  const TOUR = [
    ['startBtn', 'Играть', 'Начинает бой в выбранном режиме.'],
    ['modeBtn', 'Режим', 'Здесь выбираешь, во что играть. На плитке видно выбранный режим и твой рекорд в нём.'],
    ['goalsBtn', 'Цели', 'Три цели на сегодня и три на неделю. За них дают монеты, опыт и сундуки.'],
    ['hubRewBtn', 'Награды', 'Каждый день здесь ждёт бесплатный сундук. Тут же достижения.'],
    ['shopBtn', 'Магазин', 'За монеты: улучшения и способности для боя, скины, эффекты и арены.'],
    ['hubColBtn', 'Коллекция', 'Всё, что у тебя есть: гардероб, питомцы и способности. За собранные коллекции — награды.'],
    ['acctChip', 'Профиль', 'Статистика и рекорды. Здесь же вход в аккаунт, чтобы не потерять прогресс.'],
    ['hubLeagueBtn', 'Лиги', 'Рейтинговые бои: очки, ступени и награды сезона. С 25-го уровня открывается Хаос-лига.'],
    ['wsBtn', 'Мастерская', 'Создавай из осколков предметы, которых нет ни в магазине, ни в сундуках.'],
    ['chatBtn', 'Чат', 'Общий чат, личные сообщения и ответы игры. Писать можно с аккаунтом.'],
    ['frBtn', 'Друзья', 'Список друзей, заявки и подарки. Нужен аккаунт.'],
    ['rankBtn', 'Рейтинг', 'Лучшие рекорды игроков по каждому режиму. С аккаунтом видно и твоё место.'],
    ['newsBtn', 'Обновления', 'Что изменилось в игре. Красная точка — есть новое.'],
    ['infoBtn', 'Информация', 'Справка по всем темам. Здесь же можно повторить обучение и этот тур.'],
    ['setBtn', 'Настройки', 'Графика, звук, управление, оформление, поддержка и промокоды.'],
  ];
  if (ONLINE_SOON) TOUR.splice(TOUR.findIndex(x => x[0] === 'hubLeagueBtn'), 1, ['clanBtn', 'Онлайн', 'Что откроется вместе с онлайном: лиги, режимы вдвоём, «Королевская битва» и кланы.']);
  const TOUR_MAIN = 7;
  let tourI = -1, tourEnd = TOUR_MAIN;
  function tourPlace(again) {
    if (tourI < 0) return;
    const el = $(TOUR[tourI][0]), r = el.getBoundingClientRect(), pad = 6, hole = $('tourHole'), tip = $('tourTip'); if (!(again > 1)) tip.style.width = '';
    Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const tw = tip.offsetWidth, th = tip.offsetHeight, W = innerWidth, H = innerHeight;
    let x = r.left + r.width / 2 - tw / 2, y = r.bottom + 14;
    if (el.closest('.menu-icons') && r.right + 14 + tw < W - 8) { x = r.right + 14; y = Math.max(8, Math.min(H - th - 8, r.top + r.height / 2 - th / 2)); }   // the icon column: beside it, so its other buttons stay in view
    else {
      if (y + th > H - 8) y = r.top - th - 14;                       // no room below: above
      if (y < 8) { y = Math.max(8, Math.min(H - th - 8, r.top + r.height / 2 - th / 2)); x = r.right + 14 > W - tw - 8 ? r.left - tw - 14 : r.right + 14; }   // no room above either: to the side
    }
    x = Math.max(8, Math.min(W - tw - 8, x));
    if (!(again > 1) && x < r.right && x + tw > r.left && y < r.bottom && y + th > r.top) {   // the tip would lie on the button
      const side = Math.max(r.left, W - r.right) - 22;
      if (side >= 264) { tip.style.width = side + 'px'; return tourPlace(2); }          // a middle button of a low screen: a narrower tip beside it
      if (!again) { el.scrollIntoView({ block: 'start' }); return tourPlace(1); }       // a wide one: move it to the top edge, the tip goes under it
    }
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function tourShow(i) {
    tourI = i; const [id, t, txt] = TOUR[i], last = i === tourEnd - 1, first = tourEnd === TOUR_MAIN ? 0 : TOUR_MAIN;
    $('tourStep').textContent = `${i - first + 1} из ${tourEnd - first}`; $('tourTitle').textContent = t; $('tourText').textContent = txt;
    $('tourNext').textContent = last ? 'Готово' : 'Далее';
    $('tourSkip').hidden = last && first > 0; $('tourSkip').textContent = last ? 'Остальные кнопки' : 'Пропустить';
    $('tourBack').hidden = i === 0;
    $(id).scrollIntoView({ block: 'nearest' }); requestAnimationFrame(() => tourPlace()); $('tourNext').focus();
  }
  const tourNext = () => { if (tourI < tourEnd - 1) tourShow(tourI + 1); else endTour(); };
  const tourBack = () => { if (tourI > 0) { if (tourI === TOUR_MAIN) tourEnd = TOUR_MAIN; tourShow(tourI - 1); } };
  function startTour() {
    $('tutModal').hidden = true; $('overlay').hidden = false; showCard('menuCard'); $('tour').hidden = false; $('overlay').inert = true;   // the menu under the tour takes no keys and is not read aloud
    tourEnd = TOUR_MAIN; tourShow(0);
  }
  function endTour(early) {
    $('tour').hidden = true; $('overlay').inert = false; tourI = -1; save.tourSeen = true; persist(); $('startBtn').focus();
    if (early === true) toast('Тур можно повторить в «Информации»');
  }
  $('tourNext').addEventListener('click', tourNext);
  $('tourBack').addEventListener('click', tourBack);
  $('tourSkip').addEventListener('click', () => { if (tourI === tourEnd - 1) { tourEnd = TOUR.length; tourShow(TOUR_MAIN); } else endTour(true); });
  // a tap on the lit button goes on, a tap on the dark does nothing
  $('tour').addEventListener('click', e => {
    if ($('tourTip').contains(e.target)) return;
    const r = $('tourHole').getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) tourNext(); else $('tourNext').focus();
  });
  addEventListener('resize', () => requestAnimationFrame(() => tourPlace()));
  document.addEventListener('keydown', e => {
    if (tourI < 0) return;
    e.stopPropagation();   // the game under the tour hears nothing
    const k = e.key, on = $('tourTip').contains(document.activeElement);
    if (k === 'Escape') { e.preventDefault(); endTour(true); }
    else if (k === 'ArrowRight' || ((k === 'Enter' || k === ' ') && !on)) { e.preventDefault(); if (!e.repeat) tourNext(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); tourBack(); }
    else if (k === 'Tab') {
      const L = [...$('tourTip').querySelectorAll('button')].filter(b => !b.hidden), n = L.indexOf(document.activeElement);
      e.preventDefault(); L[(n + (e.shiftKey ? L.length - 1 : 1) + (n < 0 && e.shiftKey ? 1 : 0)) % L.length].focus();
    }
  }, true);
  // whoever skipped the tutorial or left the tour in the middle gets one offer: after the first battle or at the next start
  const tourDue = () => !save.tourSeen && !save.tourAsked && save.tutSeen && (save.totals.rounds > 0 || save.tutDone) && save.totals.rounds <= 5;
  function tourOffer() {
    if (!tourDue()) return;
    save.tourAsked = true; persist();
    tutModal('Показать, что где в меню?', `<p>Короткий тур: ${TOUR_MAIN} кнопок, меньше минуты. Повторить его можно в «Информации».</p>`, [['tourGo', 'Показать', 'btn'], ['tourNo', 'Не нужно', 'btn ghost']]);
  }
  if (tourDue()) whenFree(tourOffer, 4);
  $('menuBtn').addEventListener('click', () => { if (tourDue()) whenFree(tourOffer, 4); });
  $('tourStartBtn').addEventListener('click', startTour);
  function startTutorial() { $('tutModal').hidden = true; pendingRanked = false; pendingTut = true; startRound(); }
  $('tutModal').addEventListener('click', e => {
    const id = e.target.id;
    if (id === 'tutGo') startTutorial();
    else if (id === 'tourGo') startTour();
    else if (id === 'tourNo') { save.tourSeen = true; persist(); $('tutModal').hidden = true; $('startBtn').focus(); }
    else if (id === 'tutAcct') { $('tutModal').hidden = true; whenFree(welcome, 1); Net.openAccount(); }
    else if (id === 'tutWear') { save.skin = 'tut_student'; persist(); refreshSkin(); renderAll(); e.target.disabled = true; e.target.textContent = 'Надето ✓'; $('tutMActs').querySelector('button').focus(); }
    else if (id === 'tutOk') { $('tutModal').hidden = true; $('startBtn').focus(); }
    else if (id === 'tutNo') { save.tutSeen = true; persist(); $('tutModal').hidden = true; $('startBtn').focus(); }
  });
  $('tutStartBtn').addEventListener('click', () => { showCard('menuCard'); startTutorial(); });
  $('tutSkip').addEventListener('click', () => { if (running && stats.tutorial) setPause(true); });   // the pause window says what is lost and asks
  // 2.6: a guest's coins and purchases live only on this phone — said once before the first purchase (the next tap buys)
  // 2.8.1: one tap, one purchase. After a purchase the list is drawn again and the second tap of a quick double tap fell on another item;
  // from BUY_ASK coins on the game asks first. Returns true when this tap must not buy
  const BUY_ASK = 10000; let buyYes = null, buyBtn = null, buyOff = 0, buyLast = '';
  function buyGate(b) {
    if (performance.now() < buyOff && !(b.id && b.id === buyLast && ('up' in b.dataset || 'aup' in b.dataset))) return true;
    const m = /(\d[\d\s.,’']*)◆/.exec(b.textContent), n = m && ['abuy', 'arch', 'aup', 'up', 'skin', 'fx', 'arena', 'wsh', 'wshre'].concat('apvDo').some(k => k in b.dataset || b.id === k) ? +m[1].replace(/\D/g, '') : 0;
    if (!n) return false;
    if (n >= BUY_ASK && buyYes !== b) {
      buyBtn = b;
      tutModal('Купить?', `<p>С баланса спишется <b>${fmtN(n)} ◆</b>.</p>`, [['buyGo', 'Купить', 'btn'], ['buyNo', 'Отмена', 'btn ghost']]);
      return true;
    }
    buyYes = null; const c = save.coins;
    Promise.resolve().then(() => { if (save.coins < c) { buyOff = performance.now() + 700; buyLast = b.id; } });
    return false;
  }
  $('tutModal').addEventListener('click', e => {
    if (e.target.id !== 'buyGo' && e.target.id !== 'buyNo') return;
    const b = buyBtn; buyBtn = null; $('tutModal').hidden = true; if (!b) return;
    if (e.target.id === 'buyGo' && b.isConnected) { buyYes = b; b.click(); buyYes = null; } else if (b.isConnected) b.focus();
  });
  function guestBuyWarn(b) {
    if (Net.uid || save.guestBuyWarned || !['abuy', 'arch', 'aup', 'up', 'skin', 'fx', 'arena', 'wsh'].some(k => k in b.dataset) || !b.textContent.includes('◆')) return false;
    save.guestBuyWarned = true; persist();
    tutModal('Покупка без аккаунта', `<p>${KAPLI_PLACE.t.buy}</p><p>Чтобы купить, нажми на кнопку ещё раз.</p>`, [['guestAcct', 'Войти в аккаунт', 'btn'], ['guestOk', 'Понятно', 'btn ghost']]);
    return true;
  }
  $('tutModal').addEventListener('click', e => { if (e.target.id === 'guestAcct') { $('tutModal').hidden = true; Net.openAccount(null, 'shopCard'); } else if (e.target.id === 'guestOk') $('tutModal').hidden = true; });
  // first launch: offer the tutorial to a new player; back from the account window without signing in — offer it again
  function welcome() {
    if (save.tutSeen || save.totals.rounds) return;
    tutModal('Добро пожаловать в «Капли 3D»!',
      `<p>Ты — неоновая капля. Ешь тех, кто меньше, и убегай от тех, кто больше.</p><p>Короткое обучение займёт пару минут. За него дают <b>+${TUT_COINS} ◆ и скин «Ученик»</b>.</p>` +
      (Net.uid ? '' : `<p class="info-note">${KAPLI_PLACE.save()}</p>`),
      [['tutGo', 'Пройти обучение', 'btn'], ['tutNo', 'Пропустить', 'btn ghost'], ...(Net.uid ? [] : [['tutAcct', 'У меня есть аккаунт', 'btn ghost']])]);
  }
  if (!save.tutSeen && !save.totals.rounds) whenFree(welcome, 1);
