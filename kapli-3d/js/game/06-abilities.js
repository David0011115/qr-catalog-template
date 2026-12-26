  // ================= abilities: runtime =================
  let runBuild = [...ABIL_CFG.oldBuild], decoy = null;
  let rbLvUp = {};   // 2.7 «Случайный билд»: levels added for this round by a milestone swap
  const abLv = id => stats && stats.ranked ? 0 : Math.min(ABIL_CFG.levels, (save.abil.lv[id] || 0) + (rbLvUp[id] || 0));
  const arenaCd = () => arenaIs('chronos') ? .9 : 1;   // arena «Часовой механизм»: every cooldown is 10% shorter
  const abCdOf = id => abilById(id).cd * (1 - ABIL_CFG.cdPerLv * abLv(id)) * arenaCd() * (charIs('berserk') ? .85 : 1);   // «Берсерк»
  const abPow = id => 1 + ABIL_CFG.powPerLv * abLv(id);
  const abOn = (id, o = player) => !!(o && o.abT && o.abT[id] > 0);
  const abUsed = id => { if (stats && stats.abUsed) { stats.abUsed[id] = 1; stats.abilUses = (stats.abilUses || 0) + 1; } if (id !== 'dash' && id !== 'split') recEv('a', 0, id); };
  // 2.5.2: the round's report that goes with a record (only the «Создатель» can read it, to check records)
  function recEv(k, v, x) { if (stats && stats.ev && stats.ev.length < 120) stats.ev.push(x != null ? [Math.round(stats.time), k, Math.round(v || 0), String(x).slice(0, 40)] : [Math.round(stats.time), k, Math.round(v || 0)]); }
  // a slot is unusable in modes that forbid that action
  const slotBlocked = id => (id === 'dash' && splitRules()) || (id === 'split' && dailyIs('dashonly'));
  // the player's look for an ability: only where abilities work (normal modes and the Chaos League), never in the main league
  function lookFor(id) {
    if (stats && stats.ranked && !stats.chaos) return null;
    const lid = save.abil.lookOn[id]; return lid && save.abil.looks.includes(lid) ? lookById(lid) : null;
  }
  function abFlash(id, x, z, color, snd) {
    if (id === 'dash' && skin().id === 'pr_samurai' && player.cells.length) {   // 2.8 premium «Неоновый самурай»: a blade cut along the dash
      const c = mainOf(player), r = cellR(c), d = trailIcon(x + (c.hx || 0) * r, r * .6, z + (c.hz || 0) * r, 'slash', '#ff2d55', 2.4 + r * .8, 0);
      if (d && d.sp) { d.sp.material.rotation = -Math.atan2(c.hz || 0, c.hx || 1) + .3; d.vx = d.vz = 0; d.vy = 0; d.life = d.max = .4; } emit(x, r * .6, z, '#ffffff', 10, 9, .25); }
    const lk = lookFor(id);
    if (!lk) { if (color) emit(x, 2, z, color, 24, 6, .5); Sound.play(snd); return; }
    if (lk.burst === 'ring') emit(x, 2, z, lk.c, 40, 11, .6);
    else if (lk.burst === 'spark') { emit(x, 2, z, lk.c, 55, 6, .45); emit(x, 3, z, '#ffffff', 12, 4, .3); }
    else { emit(x, 2, z, lk.c, 30, 4, .5); emit(x, 2, z, lk.c, 30, 13, .8); }
    Sound.play(lk.sfx);
  }
  // an effect made for one cast leaves the scene together with its shape and material (shared shapes are kept)
  function fxDrop(m) { scene.remove(m); m.traverse(o => { if (o.geometry && !o.isSprite && !o.geometry.userData.keep) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  function abReset() {
    owners.forEach(o => { if (o.blinkMark) { fxDrop(o.blinkMark.mesh); o.blinkMark = null; } o.freezeT = 0; o.slowT = 0; o.ccImm = 0; o.auraT = 0; o.auraImm = 0; o.auraOn = false; o.abCd = o.isPlayer || o.kind === 'bot' || o.kind === 'rival' ? {} : null; o.abT = {}; o.rs = 1; o.phase2 = 0; });
    xfx.forEach(f => { if (f.mesh) fxDrop(f.mesh); }); xfx = [];
    crfx.forEach(f => fxDrop(f.mesh)); crfx = []; crHist = [];
    botDecoys.forEach(d => fxDrop(d.mesh)); botDecoys = [];
    if (decoy) { fxDrop(decoy.mesh); decoy = null; }
  }
  function renderSlots() {
    runBuild.forEach((id, i) => {
      const b = $(ABIL_CFG.slotBtn[i]), a = id && abilById(id), hide = id && slotBlocked(id);
      b.hidden = !!hide;
      b.classList.toggle('empty', !a);
      b.style.setProperty('--ring', a ? a.color : 'var(--line)');
      b.setAttribute('aria-label', a ? a.name : 'Пустой слот');
      b.querySelector('.in').innerHTML = a ? `<i class="ab-ico" style="color:${a.color}">${a.icon}</i><b>${a.sh}</b><small id="slotSub${i}"></small>` : '<b>Пусто</b><small>—</small>';
    });
  }
  function useSlot(i) {
    if (DuoM.server) { if (running && !dying) DuoM.act('slot', i); return; }
    if (DuoM.guest) { if (running && !dying) DuoM.act('slot', i); return; }
    const id = runBuild[i];
    if (!id || !running || paused || dying || slotBlocked(id)) return;
    if (tutLocked(id)) { toast('Эта кнопка понадобится чуть позже'); return; }
    if (id === 'dash') dash(); else if (id === 'split') split(); else if (id === 'eject') eject(); else castAbility(id);
  }
  function pCenterXZ() { const m = total(player) || 1; return player.cells.reduce((a, c) => [a[0] + c.x * c.mass / m, a[1] + c.z * c.mass / m], [0, 0]); }
  // ===== abilities engine: the same code for the player and for bots (o = caster) =====
  const mainOf = o => o.cells.reduce((x, y) => x.mass >= y.mass ? x : y);
  const centerOf = o => { const m = total(o) || 1; return o.cells.reduce((a, c) => [a[0] + c.x * c.mass / m, a[1] + c.z * c.mass / m], [0, 0]); };
  const foesOf = o => owners.filter(x => x !== o && x.cells.length && !(o.team && x.team === o.team));
  const nearOf = (o, x, rad) => x.cells.some(c => o.cells.some(pc => hyp(pc.x - c.x, pc.z - c.z) < rad + cellR(pc) + cellR(c)));
  let botDecoys = [];
  // a clone grabbed by a bigger foe crumbles into food and slows the one who grabbed it (the blink shadow just vanishes)
  function decoyCaught(d) {
    for (const x of foesOf(d.src)) for (const c of x.cells) if (cellR(c) > d.r * .9 && hyp(c.x - d.x, c.z - d.z) < cellR(c)) {
      fxDrop(d.mesh); d.gone = true; emit(d.x, d.r, d.z, '#ffffff', 26, 9, .5);
      if (!d.still) { burstFood(d.x, d.z, d.r + 4, 18); if (x.kind !== 'boss') ccSlow(x, 2); }
      owners.forEach(o => { if (o.target === d) o.target = null; }); return true; }
    return false;
  }
  function makeDecoy(o, a, ttl) {
    const main = mainOf(o), r = cellR(main), col = o === player ? skin().color : (o.cells[0].vis.mesh.material.color ? '#' + o.cells[0].vis.mesh.material.color.getHexString() : a.color);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .5, transparent: true, opacity: .55 }));
    mesh.scale.setScalar(r); mesh.add(glowSprite(col, 3, .5)); scene.add(mesh); mesh.position.set(main.x, r, main.z);
    return { src: o, x: main.x, z: main.z, hx: main.hx, hz: main.hz, r, ttl, gone: false, mesh, owner: { decoy: true } };
  }
  function castAbility(id, o = player) {
    if (!o.cells.length || !o.abCd || (o.abCd[id] || 0) > 0) return false;
    const me = o === player, a = abilById(id), pw = me ? abPow(id) : 1, [px, pz] = centerOf(o);
    if (id === 'shield') { if (me) effects.shield = Math.max(effects.shield, a.dur * pw * (charIs('berserk') ? .75 : 1)); else o.abT.shield = a.dur; o.abT.shieldB = a.dur * pw; o.shHit = new Set(); }
    else if (id === 'pulse') { o.abT.pulse = a.dur * pw; }
    else if (id === 'blink' && me) {   // 2.7 «Метка»: the first press marks the spot, the second (within 10 s) jumps there
      const m = mainOf(o);
      if (!o.blinkMark) { o.blinkMark = { x: m.x, z: m.z, t: a.dur, mesh: markMesh(m.x, m.z, cellR(m), a.color) }; o.abCd[id] = .4; abFlash(id, m.x, m.z, a.color, 'bonus'); buzz(15); toast('⌖ Метка поставлена — нажми ещё раз, чтобы вернуться к ней'); return true; }
      const mk = o.blinkMark; o.blinkMark = null; fxDrop(mk.mesh);
      const sh = makeDecoy(o, a, 1); sh.still = true; sh.mesh.material.opacity = .35; if (decoy) fxDrop(decoy.mesh); decoy = sh;
      owners.forEach(x => { if (x.target && x.target.owner === o) x.target = sh; });
      const dx = mk.x - m.x, dz = mk.z - m.z; for (const c of o.cells) { emit(c.x, cellR(c), c.z, a.color, 18, 10, .5); c.x += dx; c.z += dz; c.vx = c.vz = 0; clampArena(c); emit(c.x, cellR(c), c.z, a.color, 18, 10, .5); }
      wave(mk.x, mk.z, a.color, 2, cellR(m) + 10, .6);
    }
    else if (id === 'blink') { const sh = makeDecoy(o, a, 1); sh.still = true; sh.mesh.material.opacity = .35;
      if (me) { if (decoy) fxDrop(decoy.mesh); decoy = sh; } else botDecoys.push(sh);
      owners.forEach(x => { if (x.target && x.target.owner === o) x.target = sh; }); blinkBy(o, a.dist * pw, a.color); }
    else if (id === 'slow') {
      const rad = a.radius * pw;
      for (const x of foesOf(o)) {
        if (!nearOf(o, x, rad)) continue;
        // The wave suppresses movement and dash acceleration; it does not push targets physically.
        ccSlow(x, ccPl(x) ? a.dur : Math.min(IMPULSE_BOT_MAX, a.dur));   // 2.7 audit: levels grow the radius only; bots are held 6 s at most (15–20 s made them a farm)
      }
      // Clearly visible expanding ground rings; particle bursts alone were too subtle.
      [1, .78, .56].forEach((k, i) => {
        const life = 1.05 + i * .12;
        const mesh = new THREE.Mesh(
          new THREE.RingGeometry(.94, 1, 72),
          new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(px, .16 + i * .025, pz);
        mesh.scale.setScalar(rad * k * .08);
        scene.add(mesh);
        xfx.push({ id: 'slowwave', x: px, z: pz, t: life, life, rad: rad * k, mesh, o });
      });
      emit(px, 2, pz, a.color, 70, rad * .45, .65);
    }
    else if (id === 'push') {
      const rad = a.radius * pw;
      for (const x of foesOf(o)) for (const c of x.cells) {
        const dx = c.x - px, dz = c.z - pz, d = hyp(dx, dz) || 1, edge = d - cellR(c);
        if (edge < rad + Math.sqrt(total(o)) * .4) { const massBoost = Math.min(1.6, Math.pow(Math.max(1, c.mass / 25), .12)); const f = a.force * pw * massBoost * Math.max(.35, 1 - edge / (rad * 1.5)); c.vx += dx / d * f; c.vz += dz / d * f; if (x.kind !== 'boss') ccFreeze(x, a.stun); }
      }
      emit(px, 2, pz, a.color, 70, rad, .7);
    } else if (id === 'shrink' || id === 'cloak') { o.abT[id] = a.dur * pw; if (id === 'cloak') { o.cloakBonus = true; owners.forEach(x => { if (x.target && x.target.owner === o) x.target = null; }); } }
    else if (id === 'decoy') {
      if (me) { if (decoy) fxDrop(decoy.mesh); decoy = makeDecoy(o, a, a.dur * pw); }
      else { botDecoys.filter(d => d.src === o).forEach(d => { fxDrop(d.mesh); d.gone = true; }); botDecoys = botDecoys.filter(d => !d.gone); botDecoys.push(makeDecoy(o, a, a.dur)); }
    } else if (a.cr) { if (!castCr(id, a, px, pz, o)) return false; }
    else if (a.xa) { if (!castXa(id, a, px, pz, o)) return false; if (id === 'x_phase') { if (me) abUsed(id); return true; } }
    else if (id === 'trap') {
      if (o.kind === 'bot') return false;   // 2.7.7: bots never plant spikes (a build from an older save included)
      const mine = viruses.filter(v => v.trap && v.trap.owner === o);
      if (mine.length >= ABIL_CFG.maxTraps) removeVirus(mine[0]);
      const v = { x: px, z: pz, vx: 0, vz: 0, mass: VIRUS_MASS, feed: 0, mesh: makeVirusMesh(), trap: { ttl: a.dur, owner: o } };
      v.mesh.add(glowSprite(a.color, 4, .7)); viruses.push(v);
    } else return false;
    o.abCd[id] = me ? abCdOf(id) : a.cd * arenaCd();
    if (me) { abUsed(id); abFlash(id, px, pz, a.color, 'bonus'); buzz(15); }
    else if (nearView(px, pz)) emit(px, 2, pz, a.color, 20, 6, .5);
    return true;
  }
  // ---- Chaos League exclusives ----
  // ---- 2.3 workshop «Хронос» abilities ----
  let crfx = [], crHist = [], crClock = 0, crHistT = 0;
  function castCr(id, a, px, pz, o) {
    const me = o === player, main = mainOf(o);
    if (id === 'cr_gearwall') {
      const rr = cellR(main), gr = Math.max(2.4, rr * .5), dist = rr + gr + 2, cx = px + main.hx * dist, cz = pz + main.hz * dist, nx = -main.hz, nz = main.hx;
      const gm = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#b06a1a', emissiveIntensity: .8, metalness: .6, roughness: .3 }), grp = new THREE.Group(), segs = [];
      [-1.9, 0, 1.9].forEach((k, i) => { const x = cx + nx * gr * k, z = cz + nz * gr * k; segs.push({ x, z }); const ge = new THREE.Mesh(gearGeo(1, 12, .25), gm); ge.scale.set(gr, gr, 2.4); ge.position.set(x, gr * .8, z); ge.rotation.order = 'YXZ'; ge.rotation.y = Math.atan2(main.hx, main.hz); ge.rotation.x = -1.05; ge.userData.dir = i % 2 ? -1 : 1; ge.add(glowSprite(a.color, 2.4, .35)); grp.add(ge); emit(x, gr, z, a.color, 16, 6, .5); });
      scene.add(grp); crfx.push({ id, t: a.dur, segs, gr, o, mesh: grp, hit: new Set() }); return true;
    }
    // the cells an ability moves: after the split into two halves only the half of `c` (the bigger one), else every part
    const halfCells = (o, c) => (c && (c.hcHalf === 0 || c.hcHalf === 1) && o.cells.some(k => k.hcHalf === 1 - c.hcHalf)) ? o.cells.filter(k => k.hcHalf === c.hcHalf) : o.cells;
    if (id === 'cr_rewind') {
      if (!me) return false;
      const want = crClock - a.back; let h = null; for (const e of crHist) if (e.t <= want) h = e;
      if (!h) { toast('Перемотка: прошло меньше 4 секунд — пока некуда вернуться'); return false; }
      const L = halfCells(o, main), half = L !== o.cells ? main.hcHalf : -1, hh = half >= 0 && h.h ? h.h[half] : null;
      if (half >= 0 && !hh) { toast('Перемотка: после деления путь половины ещё не записан — попробуй через 4 секунды'); return false; }
      const sx = half >= 0 ? L.reduce((s, c) => s + c.x * c.mass, 0) / L.reduce((s, c) => s + c.mass, 0) : px, sz = half >= 0 ? L.reduce((s, c) => s + c.z * c.mass, 0) / L.reduce((s, c) => s + c.mass, 0) : pz;
      const tx = hh ? hh[0] : h.x, tz = hh ? hh[1] : h.z, hm = hh ? hh[2] : h.m, dx = tx - sx, dz = tz - sz, m0 = L.reduce((s, c) => s + c.mass, 0);
      emitIcons(sx, 3, sz, 'clock', a.color, 4, 1.6); emit(sx, 2, sz, a.color, 30, 8, .6);
      for (const c of L) { c.x += dx; c.z += dz; c.vx = c.vz = 0; clampArena(c); if (hm > m0) c.mass *= Math.min(1.1, hm / m0); }   // 2.7 audit: the mass comes back +10% at most (it undid any bite); after the split — the bigger half only
      wave(tx, tz, a.color, 2, 14, .7); emit(tx, 2, tz, '#ffffff', 30, 10, .5); Sound.play('dash'); return true;
    }
    if (id === 'cr_swap') {
      let best = null, bd = a.radius + cellR(main);
      for (const x of foesOf(o)) { if (x.kind === 'boss' || x.kind === 'minion') continue; for (const c of x.cells) { const dx = c.x - main.x, dz = c.z - main.z, d = hyp(dx, dz); if (d < bd && d > .1 && (dx * main.hx + dz * main.hz) / d > .2) { bd = d; best = c; } } }
      if (!best) { if (me) toast('Рокировка: впереди в радиусе 25 нет капли'); return false; }
      const mx = main.x, mz = main.z, dx = best.x - mx, dz = best.z - mz;
      emit(mx, 2, mz, a.color, 24, 7, .5); emit(best.x, 2, best.z, a.color, 24, 7, .5);
      for (const c of halfCells(o, main)) { c.x += dx; c.z += dz; clampArena(c); } best.x = mx; best.z = mz; best.vx = best.vz = 0;   // after the split: only the bigger half swaps
      wave(mx, mz, a.color, 1, 8, .5); wave(mx + dx, mz + dz, a.color, 1, 8, .5); if (me) Sound.play('dash'); return true;
    }
    return false;
  }
  function crTick(dt) {
    crClock += dt; crHistT -= dt;
    if (crHistT <= 0 && player.cells.length) { crHistT = .1; const [x, z] = centerOf(player); const hs = [0, 1].map(k => { const L = player.cells.filter(c => c.hcHalf === k), m = L.reduce((s, c) => s + c.mass, 0); return m > 0 && player.cells.some(c => c.hcHalf === 1 - k) ? [L.reduce((s, c) => s + c.x * c.mass, 0) / m, L.reduce((s, c) => s + c.z * c.mass, 0) / m, m] : null; }); crHist.push({ t: crClock, x, z, m: total(player), h: hs[0] || hs[1] ? hs : null }); while (crHist.length && crHist[0].t < crClock - 6) crHist.shift(); }
    for (const f of crfx) {
      f.t -= dt; f.mesh.children.forEach(g => { g.rotation.z += dt * 3 * g.userData.dir; });
      for (const x of foesOf(f.o)) for (const c of x.cells) for (const sg of f.segs) {
        const dx = c.x - sg.x, dz = c.z - sg.z, d = hyp(dx, dz) || .01, lim = f.gr + cellR(c);
        if (d >= lim) continue;
        c.x = sg.x + dx / d * lim; c.z = sg.z + dz / d * lim; c.vx += dx / d * 38; c.vz += dz / d * 38;
        if (!f.hit.has(c)) { f.hit.add(c); c.mass *= 1 - abilById('cr_gearwall').dmg; if (nearView(c.x, c.z)) emit(c.x, cellR(c), c.z, '#ffd27a', 18, 7, .4); }
      }
      if (f.t < .4) f.mesh.scale.setScalar(Math.max(.01, f.t / .4));
    }
    if (crfx.length) crfx = crfx.filter(f => { if (f.t > 0) return true; fxDrop(f.mesh); return false; });
  }
  let xfx = [];   // timed world effects: hole, meteor, anchor, twin (each remembers its caster)
  // the mark on the floor for «Метка»
  function markMesh(x, z, r, color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), decal(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide })));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .12, z); m.scale.setScalar(Math.max(4, r)); scene.add(m); return m;
  }
  function markTick(o, dt) {
    const mk = o.blinkMark; if (!mk) return;
    mk.t -= dt; mk.mesh.material.opacity = .45 + .4 * Math.abs(Math.sin(mk.t * 4));
    if (mk.t <= 0 || !o.cells.length) { fxDrop(mk.mesh); o.blinkMark = null; if (o.abCd) o.abCd.blink = Math.max(o.abCd.blink || 0, 8); }
  }
  function blinkBy(o, d, color) {
    const main = mainOf(o);
    for (const c of o.cells) { emit(c.x, cellR(c), c.z, color, 18, 10, .5); c.x += main.hx * d; c.z += main.hz * d; clampArena(c); emit(c.x, cellR(c), c.z, color, 18, 10, .5); }
  }
  const OVER_KEEP = new Set(['x_over', 'shield', 'x_ghost']);
  function castXa(id, a, px, pz, o) {
    const me = o === player, main = mainOf(o);
    const ahead = d => { let x = px + main.hx * d, z = pz + main.hz * d; const dc = hyp(x, z), rr = R - 4; if (dc > rr) { x *= rr / dc; z *= rr / dc; } return [x, z]; };
    if (['x_refl', 'x_ghost', 'x_vamp', 'x_typhoon'].includes(id)) { o.abT[id] = a.dur; if (id === 'x_refl') o.spHit = new Set(); return true; }
    // 2.7 audit: «Перегрузка» does not reset «Щит» / «Фантом» (no second one in a row)
    if (id === 'x_over') { for (const k in o.abCd) if (!OVER_KEEP.has(k)) o.abCd[k] = 0; if (me) { player.dashCd = 0; player.splitCd = 0; effects.speed = Math.max(effects.speed, a.dur); } else o.dashT = Math.max(o.dashT || 0, .6); return true; }
    if (id === 'x_ice') { o.abT.x_ice = a.dur; o.iceDrop = 0; return true; }
    if (id === 'x_meteor') {   // three meteors in a fan ahead
      const ang = Math.atan2(main.hz, main.hx);
      [[-.35, .8, 1], [0, 1.15, 1.3], [.35, .8, 1.6]].forEach(([da, dk, t]) => { let x = px + Math.cos(ang + da) * a.dist * dk, z = pz + Math.sin(ang + da) * a.dist * dk; const dc = hyp(x, z), rr = R - 4; if (dc > rr) { x *= rr / dc; z *= rr / dc; }
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), new THREE.MeshBasicMaterial({ color: a.color })); mesh.add(glowSprite(a.color, 4, .8)); mesh.position.set(x, 1 + t * 12, z); scene.add(mesh);
        xfx.push({ id, x, z, t, a, mesh, o }); });
      return true;
    }
    if (id === 'x_hole' || id === 'x_anchor') {
      const [x, z] = id === 'x_anchor' ? [px, pz] : ahead(a.dist);
      const mesh = id === 'x_anchor' ? new THREE.Mesh(new THREE.TorusGeometry(a.radius, .25, 8, 48), new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: .7 }))
        : new THREE.Mesh(new THREE.SphereGeometry(id === 'x_hole' ? 1.6 : 1.1, 16, 12), new THREE.MeshBasicMaterial({ color: id === 'x_hole' ? '#05010f' : a.color }));
      if (id === 'x_anchor') mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, id === 'x_anchor' ? .4 : 1.6, z); mesh.add(glowSprite(a.color, id === 'x_hole' ? 6 : 3, .7)); scene.add(mesh);
      xfx.push({ id, x, z, t: id === 'x_meteor' ? 1 : a.dur, a, mesh, o }); return true;
    }
    if (id === 'x_twin') {
      const maxP = me ? playerMaxParts() : BOT_PARTS;
      if (o.cells.length >= maxP || main.mass < 20) { if (me) toast('Двойник: нужна масса 20 и место для ещё одной части'); return false; }
      if (!splitOwner(o, o.cells.length + 1, a.dur)) return false;
      const nb = o.cells[o.cells.length - 1]; rebuildCells();
      xfx.push({ id, t: a.dur, ca: main, cb: nb, a, o }); return true;
    }
    if (id === 'x_hunt') {
      let best = null, bd = a.radius;
      for (const x of foesOf(o)) for (const c of x.cells) { const d = hyp(c.x - main.x, c.z - main.z); if (d < bd && canEat(main, c)) { bd = d; best = c; } }
      if (!best) { if (me) toast('Охотничий рывок: рядом нет добычи меньше тебя'); return false; }
      for (const c of o.cells) { const dx = best.x - c.x, dz = best.z - c.z, d = hyp(dx, dz) || 1; c.vx += dx / d * a.force; c.vz += dz / d * a.force; c.hx = dx / d; c.hz = dz / d; }
      o.dashT = Math.max(o.dashT || 0, .3); o.huntT = 1.5; return true;
    }
    if (id === 'x_phase') {
      blinkBy(o, a.dist, a.color);
      if (o.phase2 > 0) { o.phase2 = 0; o.abCd[id] = me ? abCdOf(id) : a.cd * arenaCd(); }   // second jump: now the cooldown starts
      else o.phase2 = CHAOS_CFG.phase2Sec;
      if (me) Sound.play('dash'); return true;
    }
    return false;
  }
  const pullIdxBuf = [];   // 2.7 FPS: reused by pullFood
  function xaTick(dt) {
    let foodMoved = false;
    const pullIdx = pullIdxBuf;
    // 2.7 FPS: only the crumbs in the grid cells under the pull (it went through all 5 000+ crumbs for every puller, every frame)
    const pullFood = (x, z, rad, sp) => { pullIdx.length = 0; const gx0 = fgCell(x - rad), gx1 = fgCell(x + rad), gz0 = fgCell(z - rad), gz1 = fgCell(z + rad);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) { const b = fgrid[gx * FGN + gz]; for (let j = 0; j < b.length; j++) pullIdx.push(b[j]); }
      const r2 = rad * rad;
      for (let q = 0; q < pullIdx.length; q++) { const i = pullIdx[q]; if (i >= FOOD) continue; const fd = foods[i], dx = x - fd.x, dz = z - fd.z, d2 = dx * dx + dz * dz; if (d2 >= r2 || d2 <= .09) continue; const d = Math.sqrt(d2);
      { const st = Math.min(d, sp * dt); fd.x += dx / d * st; fd.z += dz / d * st; fgSet(i); dummy.position.set(fd.x, .35, fd.z); dummy.updateMatrix(); foodMesh.setMatrixAt(i, dummy.matrix); foodMoved = true; } } };
    for (const o of owners) {
      if (o.freezeT) { const was = o.freezeT; o.freezeT = Math.max(0, o.freezeT - dt); if (!o.freezeT) ccWore(o, was); }
      if (!o.abT || !o.cells.length) continue;
      if (o.huntT > 0) o.huntT -= dt;
      // «Фантом»: a shock wave when it ends
      if (o.ghostOn && !abOn('x_ghost', o)) { const a = abilById('x_ghost'), [gx, gz] = centerOf(o);
        for (const x of foesOf(o)) for (const c of x.cells) { const dx = c.x - gx, dz = c.z - gz, d = hyp(dx, dz) || 1; if (d < a.radius + cellR(c)) { c.vx += dx / d * a.force; c.vz += dz / d * a.force; } }
        if (nearView(gx, gz)) { emit(gx, 2, gz, a.color, 60, a.radius, .7); if (o === player) Sound.play('spike'); } }
      o.ghostOn = abOn('x_ghost', o);
      // «Ледяной след»: drops ice patches behind
      if (abOn('x_ice', o) && (o.iceDrop = (o.iceDrop || 0) - dt) <= 0) { o.iceDrop = .15; const m = mainOf(o), a = abilById('x_ice');
        const mesh = new THREE.Mesh(new THREE.CircleGeometry(a.radius + cellR(m) * .6, 18), decal(new THREE.MeshBasicMaterial({ color: '#cff6ff', transparent: true, opacity: .45, depthWrite: false })));
        mesh.rotation.x = -Math.PI / 2; mesh.position.set(m.x, .06, m.z); scene.add(mesh); xfx.push({ id: 'icepatch', x: m.x, z: m.z, r: a.radius + cellR(m) * .6, t: 4, a, mesh, o }); }
      if (o.phase2 > 0) { o.phase2 -= dt; if (o.phase2 <= 0) { o.phase2 = 0; o.abCd.x_phase = o === player ? abCdOf('x_phase') : abilById('x_phase').cd; } }
      const refl = abOn('x_refl', o), typh = abOn('x_typhoon', o), pul = abOn('pulse', o), shb = abOn('shieldB', o), vamp = abOn('x_vamp', o);
      if (!refl && !typh && !pul && !shb && !vamp) continue;
      const [px, pz] = centerOf(o), main = mainOf(o), foes = foesOf(o);
      if (pul) { if (o !== player) pullFood(main.x, main.z, 8 + cellR(main), 18);
        const rad = 14 + cellR(main); for (const e of ejects) { const dx = main.x - e.x, dz = main.z - e.z, d = hyp(dx, dz) || 1; if (d < rad) { e.vx += (dx / d * 70 - dz / d * 25) * dt; e.vz += (dz / d * 70 + dx / d * 25) * dt; } } }
      // «Щит» and «Шипастая броня»: a bigger foe that touches you bounces off and loses mass (once per foe)
      if (refl || shb) for (const x of foes) for (const c of x.cells) for (const pc of o.cells) {
        const dx = c.x - pc.x, dz = c.z - pc.z, d = hyp(dx, dz) || 1;
        if (d < cellR(c) + cellR(pc) + .5 && c.mass > pc.mass && x.kind !== 'minion') { const set = refl ? o.spHit : o.shHit, f = refl ? abilById('x_refl').force : 40;
          if (set && !set.has(x)) { set.add(x); c.mass *= refl ? .85 : .95; if (nearView(c.x, c.z)) { emit(pc.x, cellR(pc), pc.z, refl ? '#c0c8e0' : '#9fe8ff', 26, 8, .5); if (o === player || x === player) Sound.play('spike'); } }
          c.vx = dx / d * f; c.vz = dz / d * f; c.x = pc.x + dx / d * (cellR(c) + cellR(pc) + .6); c.z = pc.z + dz / d * (cellR(c) + cellR(pc) + .6); clampArena(c); }
      }
      // «Кровопийца»: smaller neighbours slowly lose mass to you
      if (vamp) { const rad = abilById('x_vamp').radius + cellR(main);
        for (const x of foes) if (x.kind !== 'boss') for (const c of x.cells) { if (c.mass >= main.mass || c.mass < 12) continue; const d = hyp(c.x - main.x, c.z - main.z);
          if (d < rad + cellR(c)) { const k = c.mass * .07 * dt; c.mass -= k; main.mass += k; if (Math.random() < .25 && nearView(c.x, c.z)) emit(c.x, cellR(c), c.z, '#c2185b', 1, 2, .5); } } }
      if (typh) {
        const a = abilById('x_typhoon'), rad = a.radius + cellR(main);
        for (const e of ejects) { const dx = e.x - px, dz = e.z - pz, d = hyp(dx, dz) || 1; if (d < rad) { e.vx += dx / d * 120 * dt; e.vz += dz / d * 120 * dt; } }
        for (const x of foes) for (const c of x.cells) { const dx = c.x - px, dz = c.z - pz, d = hyp(dx, dz) || 1;
          if (d < rad + cellR(c)) { const k = c.mass < main.mass * .6 ? 90 : 45; c.vx += dx / d * k * dt; c.vz += dz / d * k * dt;   // 2.7 audit: bigger foes too (half force)
            c.hx = dx / d; c.hz = dz / d; if (x.kind === 'bot') { x.target = null; x.tx = c.x + dx / d * 30; x.tz = c.z + dz / d * 30; x.think = .6; } } }
        if (Math.random() < .5 && nearView(px, pz)) { const ang = Math.random() * Math.PI * 2; emit(px + Math.cos(ang) * rad, 1, pz + Math.sin(ang) * rad, a.color, 2, 3, .4); }
      }
    }
    if (xfx.length) for (const f of [...xfx]) {   // 2.7 FPS: no copy when nothing is active
      f.t -= dt;
      const foes = foesOf(f.o), main = f.o.cells.length ? mainOf(f.o) : null;
      if (f.id === 'slowwave') {
        const progress = Math.min(1, Math.max(0, 1 - f.t / f.life));
        f.mesh.scale.setScalar(f.rad * (.08 + .92 * progress));
        f.mesh.material.opacity = .95 * (1 - progress);
      } else if (f.id === 'x_hole') {
        pullFood(f.x, f.z, f.a.radius, 26);
        for (const e of ejects) { const dx = f.x - e.x, dz = f.z - e.z, d = hyp(dx, dz) || 1; if (d < f.a.radius) { e.vx += dx / d * 80 * dt; e.vz += dz / d * 80 * dt; } }
        if (main) { const lim = total(f.o) * .1; for (const x of foes) if (x.kind !== 'boss') for (const c of x.cells) { if (c.mass >= lim) continue; const dx = f.x - c.x, dz = f.z - c.z, d = hyp(dx, dz) || 1; if (d < f.a.radius + cellR(c) && d > 1) { c.vx += dx / d * 60 * dt; c.vz += dz / d * 60 * dt; } } }   // 2.7 audit: small drops too
        f.mesh.rotation.y += dt * 4;
      } else if (f.id === 'x_anchor') { for (const x of foes) for (const c of x.cells) { const dx = f.x - c.x, dz = f.z - c.z, d = hyp(dx, dz) || 1; if (d < f.a.radius + cellR(c) && d > 1) { const k = 38 * dt * (x.kind === 'boss' ? .3 : 1); c.vx += dx / d * k * 6; c.vz += dz / d * k * 6; } } f.mesh.rotation.z += dt * 3; }
      else if (f.id === 'icepatch') { for (const x of foes) if (x.cells.some(c => hyp(c.x - f.x, c.z - f.z) < f.r + cellR(c) * .5)) x.iceT = .35; f.mesh.material.opacity = .45 * Math.min(1, f.t); }
      else if (f.id === 'x_twin' && f.o !== player) { if (!f.ca.gone && !f.cb.gone) { f.cb.hx = -f.ca.hx; f.cb.hz = f.ca.hz; } }
      else if (f.id === 'x_meteor') { f.mesh.position.y = .5 + f.t * 12; }
      if (f.t > 0) continue;
      if (f.id === 'x_meteor') {
        let popped = false;
        for (const x of foes) for (const c of [...x.cells]) { const dx = c.x - f.x, dz = c.z - f.z, d = hyp(dx, dz) || 1; if (d >= f.a.radius + cellR(c)) continue;
          if (c.mass >= 120 && x.kind !== 'minion') { popCell(c, { x: f.x, z: f.z, mass: 0 }); popped = true; } else { c.vx += dx / d * f.a.force; c.vz += dz / d * f.a.force; } }
        if (popped) rebuildCells();
        emit(f.x, 1, f.z, f.a.color, 80, f.a.radius, .9); if (nearView(f.x, f.z)) Sound.play('spike');
      }
      if (f.id === 'x_twin') { if (!f.ca.gone && !f.cb.gone && f.ca.owner === f.o && f.cb.owner === f.o) { f.ca.mass += f.cb.mass; emit(f.cb.x, cellR(f.cb), f.cb.z, f.a.color, 20, 8, .5); removeCell(f.cb); f.ca.mergeT = 0; rebuildCells(); } }
      if (f.mesh) fxDrop(f.mesh);
      xfx.splice(xfx.indexOf(f), 1);
    }
    if (foodMoved) foodMesh.instanceMatrix.needsUpdate = true;
  }
  // ===== bots: builds and when to use them, by character =====
  // normal modes: 3 random classic abilities; main league: dash, split, eject (like the player); Chaos League: 3 random of all (like the player)
  // 2.7.7 (owner): bots never get «Ловушка» — they do not plant spikes
  function botBuild(chaos, mainRanked) {
    if (chaos) { const b = chaosDraw(); if (b.includes('trap')) { const pool = ABILITIES.filter(a => !a.cr && !b.includes(a.id) && a.id !== 'trap').map(a => a.id); b[b.indexOf('trap')] = pool[Math.floor(Math.random() * pool.length)] || 'dash'; } return b; }
    if (mainRanked) return [...ABIL_CFG.rankedBuild];
    const pool = BASE_ABIL.map(a => a.id).filter(id => id !== 'trap'), out = [];
    while (out.length < 3) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  }
  function botEject(o) {
    const c = mainOf(o); if (c.mass < EJECT_MIN || ejects.length >= MAX_EJECTS) return;
    c.mass -= EJECT_COST; const r = cellR(c) + 1.2, mesh = new THREE.Mesh(ejectGeo, ejectMat);
    mesh.scale.setScalar(radius(EJECT_MASS)); scene.add(mesh);
    ejects.push({ x: c.x - c.hx * r, z: c.z - c.hz * r, vx: -c.hx * 60 + c.vx, vz: -c.hz * 60 + c.vz, mass: EJECT_MASS, age: 0, mesh });
  }
  const BOT_DEF = ['shield', 'x_ghost', 'cloak', 'decoy', 'x_refl', 'push', 'x_phase', 'blink', 'shrink', 'x_typhoon', 'x_ice', 'slow', 'dash', 'eject'];
  const BOT_OFF = ['x_hunt', 'x_ice', 'slow', 'x_meteor', 'x_anchor', 'x_vamp', 'dash', 'blink', 'x_twin'];
  const BOT_FARM = ['pulse', 'x_hole', 'x_over'];
  function botAI(o) {
    if (!running || o.kind !== 'bot' || !o.build || !o.cells.length || Math.random() > .35) return;
    const c = mainOf(o), p = PERSONA[o.persona] || PERSONA.normal;
    let threat = null, td = Infinity;
    for (const t of cells) { if (t.owner === o || (o.team && t.owner.team === o.team) || !canEat(t, c)) continue; const d = hyp(t.x - c.x, t.z - c.z) - cellR(t); if (d < td) { td = d; threat = t; } }
    const prey = o.target && o.target.owner && !o.target.owner.decoy && !o.target.gone ? o.target : null, pd = prey ? hyp(prey.x - c.x, prey.z - c.z) : Infinity;
    const def = threat && td < 12 + cellR(c) * 2, off = prey && pd < 30;
    const list = def && (p.flee >= 1 || !off) ? BOT_DEF : off ? BOT_OFF : def ? BOT_DEF : BOT_FARM;
    const inRange = id => { const a = abilById(id); if (list !== BOT_OFF || !a) return true; const reach = (a.radius || a.dist || 20) + cellR(c) * 2; return id === 'dash' || id === 'blink' || pd < reach; };
    const pick = list.find(id => o.build.includes(id) && !((o.abCd[id] || 0) > 0) && inRange(id));
    if (!pick || (pick === 'x_over' && !o.build.some(id => (o.abCd[id] || 0) > 0))) return;
    const aim = def ? { x: c.x * 2 - threat.x, z: c.z * 2 - threat.z } : off ? prey : null;   // run away from danger, face the prey
    if (aim) for (const k of o.cells) { const dx = aim.x - k.x, dz = aim.z - k.z, d = hyp(dx, dz) || 1; k.hx = dx / d; k.hz = dz / d; }
    if (pick === 'dash') { o.dashT = .45; o.abCd.dash = 4; if (nearView(c.x, c.z)) emit(c.x, cellR(c), c.z, abilById('dash').color, 10, 5, .4); }
    else if (pick === 'eject') { botEject(o); o.abCd.eject = 1.5; }
    else castAbility(pick, o);
  }
  // «Случайный билд»: 3 random abilities out of the classic ones you own (no Chaos League exclusives); short of 3 → dash, split, eject
  function rbuildDraw() {
    // 2.1.1: any 3 of the 12 regular abilities, bought or not (exclusive ones never drop)
    const pool = ABILITIES.filter(a => !a.xa && !a.cr).map(a => a.id), out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  }
  function chaosDraw() {
    const first = Math.random() < .5 ? 'dash' : 'split', pool = ABILITIES.filter(a => !a.cr).map(a => a.id).filter(id => id !== first), out = [first];
    while (out.length < 3) { const id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; out.push(id); }
    return out;
  }
  function chaosBanner(label) {
    const el = $('chaosBanner');
    el.innerHTML = `<small>${label || 'Хаос-лига · твои способности на этот бой'}</small><div>` + runBuild.map((id, i) => { const a = abilById(id); return `<span style="--ac:${a.color}"><i>${a.icon}</i><b>${a.name}</b><small>${ABIL_CFG.slotKeyName[i]}</small></span>`; }).join('') + '</div>';
    el.hidden = false; clearTimeout(chaosBanner.t); chaosBanner.t = setTimeout(() => { el.hidden = true; }, CHAOS_CFG.showSec * 1000);
  }
  // 2.7: control on a player (you or the other player of a match for two): slows last 35% of their time (at most 4 s),
  // stuns 60%; when one wears off there are 2.5 s in which a new slow or stun does not land — no more chains of slowdowns
  const CC = { slowK: .35, slowMax: 4, stunK: .6, immune: 2.5 };
  const ccPl = x => !!x && (x.isPlayer || x.kind === 'rival');
  const IMPULSE_BOT_MAX = 6;
  function ccSlow(x, d) { if (abOn('shrink', x)) return; if (ccPl(x)) { if ((x.ccImm || 0) > 0) return; d = Math.min(CC.slowMax, d * CC.slowK); } x.slowT = Math.max(x.slowT || 0, d); }
  function ccFreeze(x, d) { if (abOn('shrink', x)) return; if (ccPl(x)) { if ((x.ccImm || 0) > 0) return; d *= CC.stunK; } x.freezeT = Math.max(x.freezeT || 0, d); }
  // 2.7: a slowing cloud (the frost boss, ice fields of the raid) — on a player it may hold 3 s in a row at most, then 5 s of immunity; then 10 s without clouds
  //  (it was renewed every frame, so the immunity never came: a 46 s slowdown in the owner's report)
  function ccAura(x, dt) {
    if (abOn('shrink', x)) return;   // 2.7 audit: «Сжатие» ignores slows and stuns
    if (!ccPl(x)) { x.slowT = Math.max(x.slowT || 0, .35); return; }
    if ((x.ccImm || 0) > 0 || (x.auraImm || 0) > 0) return;
    x.auraOn = true; x.auraTouch = performance.now();
    x.auraT = (x.auraT || 0) + dt * 1.5;   // decays at 0.5 per second outside (abTick): 3 s inside fills it
    if (x.auraT >= 3) { x.auraT = 0; x.slowT = 0; x.ccImm = 5; x.auraImm = 10; x.auraOn = false; return; }   // 2.7: 5 s of immunity after a cloud (2.5 left the player slowed over half the time)
    x.slowT = Math.max(x.slowT || 0, .35);
  }
  function ccWore(o, was) { if (was > 0 && ccPl(o) && !(o.slowT > 0) && !(o.freezeT > 0)) o.ccImm = CC.immune; }
  function abTick(dt) {
    xaTick(dt); crTick(dt); if (TEST_MODE && testEatShow) testEatTick(dt);
    for (const o of owners) {
      if (o.slowT) { const was = o.slowT; o.slowT = Math.max(0, o.slowT - dt); if (!o.slowT) ccWore(o, was); }
      // 2.7 (owner: the frost cloud every 7–8 s at a big mass broke a win): after a cloud — sat out or left — 10 s without clouds
      if (o.auraImm) o.auraImm = Math.max(0, o.auraImm - dt);
      if (o.auraOn && performance.now() - (o.auraTouch || 0) > 300) { o.auraOn = false; if (ccPl(o)) o.auraImm = 10; }
      if (o.ccImm) o.ccImm = Math.max(0, o.ccImm - dt);
      if (o.blinkMark) markTick(o, dt);
      if (o.auraT) o.auraT = Math.max(0, o.auraT - dt * .5);
      if (o.iceT) o.iceT = Math.max(0, o.iceT - dt);
      if (!o.abCd) continue;
      for (const k in o.abCd) o.abCd[k] = Math.max(0, o.abCd[k] - dt);
      for (const k in o.abT) o.abT[k] = Math.max(0, o.abT[k] - dt);
      // «Сжатие»: the size eases back smoothly
      const want = abOn('shrink', o) ? 1 - abilById('shrink').size : 1;
      if ((o.rs || 1) !== want) { o.rs = (o.rs || 1) + (want - (o.rs || 1)) * Math.min(1, dt * 6); if (Math.abs(o.rs - want) < .005) o.rs = want; }
    }
    for (const d of botDecoys) {
      d.ttl -= dt;
      if (d.ttl <= 0 || !d.src.cells.length) { fxDrop(d.mesh); d.gone = true; continue; }
      if (decoyCaught(d)) continue;
      const sp = d.still ? 0 : BASE_SPEED * ABIL_CFG.decoySpeed; d.x += d.hx * sp * dt; d.z += d.hz * sp * dt;
      const dc = hyp(d.x, d.z), rr = R - d.r; if (dc > rr) { d.x *= rr / dc; d.z *= rr / dc; d.hx = -d.hx; d.hz = -d.hz; }
      d.mesh.position.set(d.x, d.r, d.z);
    }
    if (botDecoys.some(d => d.gone)) { botDecoys = botDecoys.filter(d => !d.gone); owners.forEach(o => { if (o.target && o.target.owner && o.target.owner.decoy && o.target.gone) o.target = null; }); }
    if (decoy) {
      decoy.ttl -= dt;
      if (decoy.ttl <= 0) { fxDrop(decoy.mesh); emit(decoy.x, decoy.r, decoy.z, '#ffffff', 20, 8, .5); decoy.gone = true; decoy = null; owners.forEach(o => { if (o.target && o.target.owner && o.target.owner.decoy) o.target = null; }); }
      else if (decoyCaught(decoy)) decoy = null;
      else {
        const sp = decoy.still ? 0 : BASE_SPEED * ABIL_CFG.decoySpeed;
        decoy.x += decoy.hx * sp * dt; decoy.z += decoy.hz * sp * dt;
        const dc = hyp(decoy.x, decoy.z), rr = R - decoy.r; if (dc > rr) { decoy.x *= rr / dc; decoy.z *= rr / dc; decoy.hx = -decoy.hx; decoy.hz = -decoy.hz; }
        decoy.mesh.position.set(decoy.x, decoy.r, decoy.z);
      }
    }
  }
  function abilChips() {
    if (!running || !player.abT) return '';
    return ['shrink', 'cloak', 'x_ice', 'x_refl', 'x_ghost', 'x_vamp', 'x_typhoon'].filter(id => abOn(id)).map(id => `<div class="chip"><i style="background:${abilById(id).color}"></i>${abilById(id).name} ${Math.ceil(player.abT[id])} с</div>`).join('') +
      (decoy ? `<div class="chip"><i style="background:${abilById('decoy').color}"></i>Клон ${Math.ceil(decoy.ttl)} с</div>` : '') +
      (viruses.some(v => v.trap && v.trap.owner === player) ? `<div class="chip"><i style="background:${abilById('trap').color}"></i>Ловушки: ${viruses.filter(v => v.trap && v.trap.owner === player).length}</div>` : '');
  }
  function slotView(id) {
    if (tutLocked(id)) return { ready: 0, sub: 'позже', off: true };
    if (id === 'dash') return { ready: 1 - player.dashCd / dashCdBase, sub: player.dashCd > 0 ? `${player.dashCd.toFixed(1)} с` : null, off: false };
    if (id === 'eject') { const can = running && player.cells.some(c => c.mass >= EJECT_MIN); return { ready: can ? 1 : 0, sub: can ? null : `нужно ${EJECT_MIN}`, off: !can }; }
    if (id === 'split') {
      const maxParts = playerMaxParts(), n = player.cells.length, cd = player.splitCd, heavy = player.cells.some(c => c.mass >= 20), can = n > 0 && n < maxParts && heavy && cd <= 0;
      return { ready: cd > 0 ? 1 - cd / playerSplitCd() : can ? 1 : 0, off: !can, sub: cd > 0 ? `${cd.toFixed(1)} с` : n >= maxParts ? `${n}/${maxParts} макс.` : !heavy ? 'с массы 20' : n > 1 ? `${n}/${maxParts}` : null };
    }
    if (id === 'blink' && player.blinkMark) return { ready: 1, off: false, sub: `к метке · ${Math.ceil(player.blinkMark.t)} с` };
    if (id === 'x_phase' && player.phase2 > 0) return { ready: 1, off: false, sub: `ещё раз ${player.phase2.toFixed(1)} с` };
    const cd = player.abCd[id] || 0, act = player.abT[id] || 0;
    return { ready: cd > 0 ? 1 - cd / abCdOf(id) : 1, off: false, sub: act > 0 ? `${act.toFixed(1)} с ✓` : cd > 0 ? `${cd.toFixed(1)} с` : null };
  }

  function recReport(score, coins) {
    try {
      const h = history || [], gs = Math.max(1, Math.ceil(h.length / 240)), g = [];
      for (let i = 0; i < h.length; i += gs) g.push(h[i]);
      if (h.length > 1 && (h.length - 1) % gs) g.push(h[h.length - 1]);
      const st = {}; for (const k in stats) if (typeof stats[k] === 'number' && isFinite(stats[k])) st[k] = Math.round(stats[k] * 10) / 10;
      const ab = {}; for (const id of Object.keys(stats.abUsed || {})) ab[id] = ((save.abil || {}).lv || {})[id] || 0;
      const up = {}; for (const k in save.up) if (save.up[k]) up[k] = save.up[k];
      return { v: typeof APP_LABEL !== 'undefined' ? APP_LABEL : '?', s: Math.round(score), m: mode, r: !!stats.ranked, t: Math.round(stats.time),
        wall: stats.wall0 ? Math.round((performance.now() - stats.wall0) / 1000) : 0, peak: Math.round(stats.maxMass), coins: Math.round(coins || 0), lives,
        g, gs, ev: (stats.ev || []).slice(0, 120), st, ab, up, skin: save.skin || '', ch: stats.charUsed || '', pet: save.pet || '', arena: stats.arena || '',
        fps: stats.time > 0 ? Math.round((stats.fr || 0) / stats.time) : 0, slow: stats.slow || 0,
        dev: { ua: navigator.userAgent.replace(/\s*\([^)]*KHTML[^)]*\)/, '').slice(0, 140), w: innerWidth, h: innerHeight, dpr: Math.round((devicePixelRatio || 1) * 100) / 100, q: QUALITY } };
    } catch (e) { return null; }
  }
  // 2.8.1: a round is counted once, and a failure while it is counted brings the player back to the menu with the coins
  function endRound() {
    if (stats.tutorial) { tutExit(false); return; }
    if (stats.ended) return; stats.ended = true; if (!stats.broken) RoundKeep.stop();
    const c0 = save.coins;
    try { countRound(); }
    catch (e) {
      KapliErr.log(e, 'round-end'); running = false; paused = false;
      let n = Math.max(0, save.coins - c0);
      if (!n) { n = Math.min(ROUND_COIN_CAP, Math.round(Math.sqrt(stats.maxMass || 0) * 2.6 + (stats.kills || 0) * 5 + (stats.time || 0) / 10)); coinsAdd(n, 'round'); }
      try { persist(); } catch (e2) {}
      try { $('overlay').hidden = false; showCard('menuCard'); setGameUi(false); renderAll(); } catch (e2) { KapliErr.log(e2, 'round-end'); }
      try { toast(`Сбой при подсчёте боя. Начислено ${fmtN(n)} ◆`); } catch (e2) {}
    }
  }
  function countRound() {
    const hcCoins = stats.broken ? stats.broken.hc : ModeX.hcK('coins'), dayCoins = stats.broken ? stats.broken.day : ModeX.dayK();   // broken: a cut-off battle counted at the next launch (06b-keep.js)
    if (!stats.broken) ModeX.end();
    // «Три в одном»: a won round (not ranked) with 3 different abilities in the build, each used at least once
    if (stats.win && !stats.ranked && runBuild.filter(Boolean).length === 3 && runBuild.every(id => stats.abUsed[id])) stats.threeInOne = true;
    running = false;
    const rwd = stats.rwd = stats.rwd || Net.rewardDue(mode);   // «a reward is due»: if the round breaks below, the server keeps the proof (sql/053)
    const lvBefore = playerLevel();
    const placeBonus = stats.modeBonus || 0;
    const surviveBonus = mode === 'survival' ? stats.time / 6 : 0;
    // coins for skill: drops eaten and time survived pay more, mass a bit less, Hardcore ×1.6
    const cParts = [['Масса', Math.sqrt(stats.maxMass) * 2.6], ['Съеденные капли', stats.kills * 5], ['Прислужники', stats.minions], ['Боссы и звёзды', stats.bossCoins],
                    ['Комбо', stats.comboCoins || 0], ['Время в игре', stats.time / 10], ['Бонус режима', placeBonus], ['Вехи и арена', stats.modeXCoins || 0], ['Выживание', surviveBonus]].map(([k, v]) => [k, Math.round(v)]).filter(([, v]) => v > 0);
    const cBase = cParts.reduce((t, [, v]) => t + v, 0), cMul = [];
    if (U.greed) cMul.push([`«Жадность» +${2 * U.greed}%`, 1 + .02 * U.greed]);
    if (mode === 'hardcore') cMul.push(['«Хардкор»', 1.6]);
    if (hcCoins > 1) cMul.push([`«Добытчик» +${Math.round((hcCoins - 1) * 100)}%`, hcCoins]);
    if (arenaIs('olympus')) cMul.push(['Арена «Олимп»', 1.05]);
    // П8: every star of the skin you wear gives +1% coins (normal modes only)
    if (starBonus('coins')) cMul.push([`Звёзды скина ${'★'.repeat(starsOf(skin()))}`, 1 + starBonus('coins') / 100]);
    if (stats.ranked) cMul.push(['Рейтинговый бой', 1.5]);
    if (mode === 'raid' && raidPerk().coins) cMul.push(['«Аура рейдера»', 1.03]);
    if (dayCoins > 1) cMul.push(['🔥 Режим дня', dayCoins]);
    if (petLv('coins')) cMul.push([`Питомец +${5 * petLv('coins')}%`, 1 + .05 * petLv('coins')]);
    // 2.0.9: all coin multipliers together give at most ×2
    { const m = cMul.reduce((t, [, x]) => t * x, 1); if (m > COIN_MULT_CAP) cMul.push([`Потолок множителей ×${COIN_MULT_CAP}`, COIN_MULT_CAP / m]); }
    { const raw = cMul.reduce((t, [, m]) => t * m, cBase); if (raw > ROUND_COIN_CAP) cMul.push([`Потолок за раунд: ${ROUND_COIN_CAP.toLocaleString(KAPLI_LOC)} ◆`, ROUND_COIN_CAP / raw]); }   // 2.7 (beta tester): a 37-min round paid 5 million
    let coins = Math.round(cMul.reduce((t, [, m]) => t * m, cBase));
    const cExtra = [];
    let raidLine = '';
    if (mode === 'raid') {
      // 2.7: a ladder — a step's reward once a week; coins for damage only while the step is not cleared yet (no farming of a cleared step)
      const rs = raidState(), dmg = stats.raidDmg || 0, ti = (stats.raidTier || 1) - 1, T = RAID_TIERS[ti], first = !rs.cleared.includes(ti + 1), won = dmg >= T.hp && !stats.broken;
      if (first && dmg) { coins += Math.round(dmg / 25); cExtra.push(['Урон в рейде', Math.round(dmg / 25)]); }
      const got = [];   // 2.7.12: what the step gave — its own window after the round, like the «Хардкор» rewards
      if (won && first) {
        rs.cleared.push(ti + 1); rs.newDay = today; coins += T.coins; cExtra.push([`Ступень ${RAID_ROMAN[ti]}`, T.coins]); got.push(`+${T.coins.toLocaleString(KAPLI_LOC)} ◆ за ступень`);
        raidLine = `<li class="done"><span>Ступень ${RAID_ROMAN[ti]} пройдена!</span><span class="rw">+${T.coins.toLocaleString(KAPLI_LOC)} ◆</span></li>`;
        if (ti === 3) { save.special.push({ kind: 'challenge', rar: 'epic', title: 'Рейд IV' }); got.push('эпический сундук'); raidLine += '<li class="done"><span>Ступень IV</span><span class="rw">эпический сундук</span></li>'; }
        if (ti === 4) { save.special.push({ kind: 'challenge', rar: 'legendary', title: 'Рейд V' }); const tt = !save.decor.includes('tt_raidlord'); if (tt) save.decor.push('tt_raidlord'); got.push('легендарный сундук'); if (tt) got.push('титул «Гроза колоссов»'); raidLine += `<li class="done"><span>Высшая ступень рейда</span><span class="rw">легендарный сундук${tt ? ' · титул «Гроза колоссов»' : ''}</span></li>`; }
      }
      if (won && first && ti === 2 && !rs.done) {
        rs.done = true; const id = ensureRaidSkin(rs.week), had = save.skins.includes(id);
        if (!had) save.skins.push(id); else { coins += RARITY.epic.dup; cExtra.push(['Трофей уже есть', RARITY.epic.dup]); }
        coins += 1500; cExtra.push(['Победа в рейде', 1500]); save.special.push({ kind: 'challenge', rar: 'epic', title: 'Рейд' });
        raidLine += `<li class="done"><span>Трофей недели! Скин «${SKINS.find(k => k.id === id).name}»</span><span class="rw">+1500 ◆ + эпический сундук</span></li>`;
        got.push(had ? `трофей недели уже был: +${RARITY.epic.dup} ◆` : `трофей недели — скин «${SKINS.find(k => k.id === id).name}»`, '+1 500 ◆ за победу', 'эпический сундук');
        save.raidWins = (save.raidWins || 0) + 1;
        const extra = save.raidWins >= 1 && !save.fxOwned.includes('raidAura') ? (save.fxOwned.push('raidAura'), 'аура «Аура рейдера»')
          : save.raidWins >= 3 && !save.hats.includes('helm') ? (save.hats.push('helm'), 'предмет «Шлем рейдера»')
          : save.raidWins >= 5 && !save.hats.includes('banner') ? (save.hats.push('banner'), save.pets.includes('raid_p') || save.pets.push('raid_p'), 'предмет «Знамя рейда» и питомец «Рейдер»') : '';
        if (extra) { raidLine += `<li class="done"><span>Награда за ${save.raidWins}-ю победу в рейде</span><span class="rw">${extra}</span></li>`; got.push(`за ${save.raidWins}-ю победу: ${extra}`); }
      }
      if (won && first) {
        save.raidMax = Math.max(save.raidMax || 0, ti + 1);
        if (rs.cleared.length >= 5 && !rs.full) { rs.full = true; save.raidFull = (save.raidFull || 0) + 1; got.push(`вся лестница недели — ${save.raidFull}-я неделя`); }
        const bb = rs.week % RAID_NAMES.length, boss = { badge: ti === 3 ? bb : undefined, item: rs.full && ti === 4 ? bb : undefined };   // 2.7.13: this week's boss — its badge at step IV, its exclusive thing for the whole ladder
        try { raidRewardCheck({ kind: 'step', id: ti + 1, lines: got }, boss); } catch (e) {}
      }
      stats.raidLeft = Math.max(0, T.hp - dmg); stats.raidHp = T.hp;
    }
    let xp = (arenaIs('galaxy') ? 1.1 : 1) * (mode === 'rbuild' ? 1.2 : 1) * Math.round(Math.sqrt(stats.maxMass) * 4 + stats.kills * 8 + stats.minions * 2 + stats.bossXp + stats.time / 5);
    xp = Math.round(xp * (1 + 0.05 * petLv('xp')) * (1 + starBonus('xp') / 100));
    const questRows = save.quests.map(id => QUESTS.find(q => q.id === id)).map(q => {
      const done = doneQuests.has(q.id);
      if (done) { coins += qCoins(q); xp += qXp(q); cExtra.push([`Задание: ${q.text}`, qCoins(q)]); }
      return `<li class="${done ? 'done' : ''}"><span>${done ? '✓ ' : ''}${q.text}</span><span class="rw">+${qCoins(q)} ◆ · +${qXpGot(q)} оп.</span></li>`;
    }).join('');
    xp = Math.round(xp * XP_RATE);   // 2.7.8 (owner): half the experience of a round (quests included)
    coinsAdd(coins, 'round'); save.xp += xp; Net.rewardPaid(rwd, coins, false);
    if (TEST_MODE) TLog.end({ dur: Math.round(stats.time), peak: Math.round(stats.maxMass), final: Math.round(total(player)),
      place: stats.finalRank || (stats.bestRank < 99 ? stats.bestRank : null), kills: stats.kills, bosses: stats.bosses || 0, minions: stats.minions,
      coins, xp, win: !!stats.win, end: stats.endTitle || '', abUsed: stats.abUsed, splits: stats.splits, duoWave: stats.duoWave ?? null, bites: stats.bites || [] });   // 2.7 test journal; bites: [time, who, its mass, the part it ate]
    if (seasonStarted && !ONLINE_SOON && save.ss) { const S = save.ss; S.r++; S.t += stats.time; S.m = Math.max(S.m, Math.round(stats.maxMass)); S.w += stats.win ? 1 : 0; S.c += coins; S.x += xp; S.md[mode] = (S.md[mode] || 0) + 1; }
    const t = save.totals;
    t.splits += stats.splits; if (mode === 'timed' && stats.win) t.timedWins++;
    t.time += stats.time; t.bestKills = Math.max(t.bestKills, stats.kills); t.bestWave = Math.max(t.bestWave, stats.wave || 0);
    if (stats.win && mode === 'crown') t.crownWins++;
    if (stats.win && mode === 'race') t.raceWins++;
    t.bestBosses = Math.max(t.bestBosses || 0, stats.bosses); t.bestParts = Math.max(t.bestParts || 0, stats.maxParts || 1);
    t.starKills = (t.starKills || 0) + (stats.starKills || 0); t.bestCombo = Math.max(t.bestCombo || 0, stats.bestCombo || 0);
    t.kills += stats.kills; t.bosses += stats.bosses; t.minions += stats.minions; t.crumbs += stats.crumbs; t.ejects += stats.ejects; t.rounds++;
    save.bossTypes = [...new Set([...save.bossTypes, ...stats.bossTypes])];
    const wasRunning = running; running = false;
    const achNow = checkAch(); running = wasRunning;
    const achAll = [...stats.achGot, ...achNow];
    const best = Math.round(stats.maxMass);
    const prev = save.bests[mode] || 0;
    let score = best;
    if (mode === 'survival') score = Math.floor(stats.time);
    if (mode === 'crown') score = Math.floor(player.crownT);
    if (mode === 'raid') score = Math.round(stats.raidDmg || 0);
    if (LOWER_BETTER[mode]) score = stats.win ? Math.max(1, Math.floor(stats.time)) : 0;
    if (mode === 'team') score = prev + (stats.win ? 1 : 0);
    const record = isDuoMode(mode) || stats.broken ? false : mode === 'team' ? stats.win : LOWER_BETTER[mode] ? score > 0 && (!prev || score < prev) : score > prev;
    if (record) { save.bests[mode] = score; (save.bestChar = save.bestChar || {})[mode] = stats.charUsed || null; Net.submitRecord(mode, score, recReport(score, coins)); }   // 2.7: which character set the record (for the rating, after the server migration)
    stats.crownT = player.crownT;
    // weekly tasks
    let weekLine = '';
    { const W = weeklyState();
      if (!W.modes.includes(mode)) W.modes.push(mode);
      for (const t of weeklyTasks(W.week)) {
        if (W.done.includes(t.id)) continue;
        W.prog[t.id] = t.modes ? W.modes.length : (W.prog[t.id] || 0) + t.add(stats);
        if (W.prog[t.id] >= t.n) { W.done.push(t.id);
          weekLine += `<li class="done"><span>📅 Задание недели: ${t.text(t.n)}</span><span class="rw">${W.done.length} / 3</span></li>`; }
      }
      if (W.done.length === 3 && !W.bonus) { W.bonus = true; save.shardChests += 2; coins += WEEK_BONUS; save.special.push({ kind: 'challenge', rar: WEEK_CHEST, title: 'Неделя' }); weekLine += `<li class="done"><span>📅 Все задания недели</span><span class="rw">сундук «${RARITY[WEEK_CHEST].name}» и 2 сундука осколков</span></li>`; cExtra.push(['Все задания недели', WEEK_BONUS]); coinsAdd(WEEK_BONUS, 'week'); const tk = archTokAdd(ARCH_TOK_WEEK); if (tk) weekLine += `<li class="done"><span>🎟 Жетон архива за задания недели</span><span class="rw">+${tk}</span></li>`; weekLine += `<li class="done"><span>📅 Все задания недели выполнены!</span><span class="rw">+${WEEK_BONUS} ◆</span></li>`; } }
    const skillLine = checkSkill(stats).map(k => k.all ? '<li class="done skill"><span>🎯 Все мастерские достижения! Рамка «Мастер» и скин «Призма виртуоза»</span><span class="rw">в гардеробе</span></li>'
      : k.ms ? `<li class="done skill"><span>🎯 ${decorById(k.ms).skillN} мастерских достижений</span><span class="rw">титул «${decorById(k.ms).name}»</span></li>`
      : `<li class="done skill"><span>🎯 Мастерское достижение «${k.name}»</span><span class="rw">+${fmtN(k.coins)} ◆</span></li>`).join('');
    // legendary achievements
    { const G = save.legend; const add = (k, v) => G[k] = (G[k] || 0) + v;
      add('kills', stats.kills); add('coins', coins); add('bosses', stats.bosses); add('stars', stats.starKills || 0); add('wins', stats.win ? 1 : 0);
      add('time', Math.round(stats.time)); add('crumbs', stats.crumbs); add('lwins', stats.ranked && !stats.chaos && stats.win ? 1 : 0); G.combo = Math.max(G.combo || 0, stats.bestCombo || 0); }
    evoCheck();
    const legendLine = checkLegend().map(L => L.badge ? '<li class="done legend"><span>👑 Все легендарные достижения! Значок «Легенда Капель»</span><span class="rw">в профиле</span></li>'
      : `<li class="done legend"><span>👑 Легендарное достижение «${L.name}»</span><span class="rw">${legendNames(L)}</span></li>`).join('');
    // mode mastery
    const mBefore = save.mastery[mode] || 0, mGain = 10 + (stats.win ? 25 : 0) + (record ? 15 : 0) + Math.min(20, Math.floor(stats.time / 30));
    save.mastery[mode] = mBefore + mGain;
    let masteryLine = '';
    for (let k = masteryLv(mBefore); k < masteryLv(save.mastery[mode]); k++) {
      const L = MASTERY_LV[k]; let what = '';
      if (L.coins) { coinsAdd(L.coins, 'legend'); what = `+${fmtN(L.coins)} ◆`; }
      masteryLine += `<li class="done"><span>Мастерство «${MODES[mode].name}»: ${L.name}</span><span class="rw">${what}</span></li>`;
    }
    if (!save.decor.includes('fr_modes') && SOLO_MODE_IDS.every(id => masteryLv(save.mastery[id] || 0) >= MASTERY_LV.length)) {
      save.decor.push('fr_modes'); masteryLine += '<li class="done"><span>Мастерство «Легенда» во всех режимах</span><span class="rw">рамка «Мастер режимов»</span></li>'; }
    { const lv = masteryLv(save.mastery[mode]), nx = MASTERY_LV[lv];
      masteryLine += `<li><span>Мастерство «${MODES[mode].name}» +${mGain}</span><span class="rw">${nx ? `${save.mastery[mode]}/${nx.pts} до «${nx.name}»` : 'максимум'}</span></li>`; }
    const chNow = checkChallenges();
    const chestChance = roundChestChance(stats.time / 60, stats.maxMass, stats.win, stats.ranked);
    const fullRound = stats.time >= ROUND_MIN;   // start → exit must not bring the guaranteed chest closer
    const gotChest = (fullRound && save.pity >= CHEST_RULE[stats.ranked ? 'ranked' : 'normal'].pity - 1) || Math.random() < chestChance;
    // 2.3: every 2nd round chest also brings a shard chest (on top, the round chest itself is never replaced)
    if (gotChest) { save.chests++; save.chestSeq = (save.chestSeq || 0) + 1; if (save.chestSeq % 2 === 0) save.shardChests++; save.pity = 0; } else if (fullRound) save.pity++;
    logRoundChest(stats.ranked, stats.time, gotChest); actLog(stats.time, stats.maxMass);
    let pts = !seasonStarted ? 0 : Math.round(Math.sqrt(stats.maxMass) * .8 + stats.kills * 3 + stats.bosses * 10 + stats.minions + (stats.win ? 40 : 0) + (stats.finalRank && stats.finalRank <= 3 ? (4 - stats.finalRank) * 10 : 0));
    if (mode === 'hardcore') pts = Math.round(pts * 1.5);
    if (mode === 'royale' && stats.finalRank) pts += (13 - stats.finalRank) * 4;
    if (!stats.ranked) pts = 0;
    let chaosR = null;
    if (stats.chaos) { chaosR = chaosApply(Math.round(Math.sqrt(stats.maxMass) * .8 + stats.kills * 3 + stats.bosses * 10 + stats.minions + (stats.win ? 40 : 0) + (stats.finalRank && stats.finalRank <= 3 ? (4 - stats.finalRank) * 10 : 0)) * (mode === 'hardcore' ? 1.5 : 1) + (mode === 'royale' && stats.finalRank ? (13 - stats.finalRank) * 4 : 0)); pts = 0; }
    const mainRanked = stats.ranked && !stats.chaos;
    const lgBefore = leagueOf(save.season.pts), gain = pts, fee = mainRanked ? LEAGUE_FEE[lgBefore] : 0;
    pts = gain - fee;
    if (mainRanked) {
      const before = save.season.pts, after = Math.max(LEAGUES[lgBefore].pts, before + pts);
      save.season.last = { gain, fee, net: after - before, floor: before + pts < LEAGUES[lgBefore].pts };
      save.season.fees = (save.season.fees || 0) + Math.min(fee, before - after + gain);
      save.season.games = (save.season.games || 0) + 1;
      save.season.pts = after;
    }
    const lgAfter = leagueOf(save.season.pts);
    save.totals.maxLeague = Math.max(save.totals.maxLeague || 0, lgAfter);
    for (let k = lgBefore + 1; k <= lgAfter; k++) save.special.push({ kind: 'league', league: k, title: lgView(k, holidayOf(save.season.id)).name });
    { const hi = holidayInfo(save.season.id); if (seasonStarted && hi && pts > 0) { const ky = hi.k + '_' + hi.y; save.totals.holLeagueY = save.totals.holLeagueY || {}; save.totals.holLeagueY[ky] = Math.max(save.totals.holLeagueY[ky] ?? 0, lgAfter); } }
    { const hk = holidayOf(save.season.id); if (seasonStarted && hk && !ONLINE_SOON) { save.totals.holLeague = save.totals.holLeague || {}; save.totals.holLeague[hk] = Math.max(save.totals.holLeague[hk] || 0, lgAfter); } }
    { const wr = running; running = false; achAll.push(...checkAch()); running = wr; }
    save.totals.modeRounds[mode] = (save.totals.modeRounds[mode] || 0) + 1;
    save.history.push({ m: Math.round(stats.maxMass), mode }); if (save.history.length > 30) save.history.shift();
    if (mode === 'classic') save.best = Math.max(save.best, best);
    // 2.3: three daily goals done within one day bring a shard chest, once a day
    let shardGoalLine = '';
    { const qd = save.qDay && save.qDay.d === today ? save.qDay : (save.qDay = { d: today, n: 0, sh: false }); qd.n += doneQuests.size;
      if (qd.n >= 3 && !qd.sh) { qd.sh = true; save.shardChests++; shardGoalLine = '<li class="done"><span>🎯 Три цели за день</span><span class="rw">сундук осколков</span></li>'; } }
    save.quests = save.quests.filter(id => !doneQuests.has(id));
    fillQuests();
    persist(); Net.rewardPaid(rwd, coins, true);
    const lvAfter = playerLevel();

    const head = stats.endTitle ? stats.endTitle + (record && mode !== 'team' ? ' · рекорд!' : '') : ['race', 'team', 'raid'].includes(mode) ? 'Поражение' : record ? 'Новый рекорд!' : 'Раунд окончен';
    $('resTitle').textContent = `${head} · ${MODES[mode].name}`;
    const cellsHtml = [
      ['Время', fmtTime(stats.time)], ['Пик массы', best], ['Лучшее место', stats.bestRank > 50 ? '–' : stats.bestRank],
      ['Съедено капель', stats.kills], ['Крошек', stats.crumbs], ['Бонусов', stats.bonuses],
    ];
    if (stats.bosses) cellsHtml.push(['Боссов', stats.bosses]);
    if (stats.bestCombo) cellsHtml.push(['Лучшее комбо', `×${stats.bestCombo} · +${stats.comboCoins} ◆`]);
    if (stats.starKills) cellsHtml.push(['Звёзд повержено', stats.starKills]);
    if (stats.minions) cellsHtml.push(['Прислужников', stats.minions]);
    if (mode === 'survival') cellsHtml.push(['Волна', stats.wave]);
    if (mode === 'survival' && stats.combos) cellsHtml.push(['Связок боссов', stats.combos]);
    if (mode === 'duoback' && stats.duoHelp !== undefined) cellsHtml.push(['Помощь напарнику', `${stats.duoHelp} · +${Math.round(stats.duoHelp * 15)} ◆`]);
    if (stats.ejects) cellsHtml.push(['Выбросов', stats.ejects]);
    if (placeBonus) cellsHtml.push(['Бонус режима', `+${placeBonus} ◆`]);
    if (mode === 'crown') cellsHtml.push(['С короной', fmtTime(player.crownT)]);
    if (mode === 'raid') cellsHtml.push(['Урон боссу', Math.round(stats.raidDmg || 0)], ['Здоровье близнецов', `${Math.ceil(stats.raidLeft / (stats.raidHp || 1) * 100)}%`], ['Ступени недели', `${raidState().cleared.length} из 5`]);
    if (mode === 'hardcore') cellsHtml.push(['Хардкор', 'монеты ×1,6']);
    $('resGrid').innerHTML = cellsHtml.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    // tap the coins to see what they were made of
    $('coinBreak').innerHTML = cParts.map(([k, v]) => `<li><span>${k}</span><span class="rw">+${v}</span></li>`).join('') +
      `<li class="cb-sum"><span>Итого за игру</span><span class="rw">${cBase}</span></li>` +
      cMul.map(([k, m]) => `<li><span>${k}</span><span class="rw">×${(+m.toFixed(2)).toLocaleString(KAPLI_LOC)}</span></li>`).join('') +
      cExtra.map(([k, v]) => `<li><span>${k}</span><span class="rw">+${v}</span></li>`).join('') +
      `<li class="cb-sum"><span>Всего</span><span class="rw">${fmtN(coins)} ◆</span></li>`;
    $('coinBreak').hidden = true;
    const upMain = stats.ranked && !stats.chaos && lgAfter > lgBefore, upChaos = chaosR && chaosOf(save.chaos.pts) > chaosOf(save.chaos.pts - chaosR.net);
    const upHTML = upMain ? (L2 => `<div class="rk-up" style="--rc:${L2.color}">${rankEmblem(lgAfter, 84)}<div class="rk-up-t"><small>Новая лига</small><b>${L2.name}</b><small>+ сундук лиги</small></div></div>`)(lgView(lgAfter, holidayOf(save.season.id)))
      : upChaos ? (ct => `<div class="rk-up" style="--rc:${CHAOS_TIERS[ct].color}">${chaosEmblem(ct, 84)}<div class="rk-up-t"><small>Хаос-лига · новая ступень</small><b>${CHAOS_TIERS[ct].icon} ${CHAOS_TIERS[ct].name}</b></div></div>`)(chaosOf(save.chaos.pts)) : '';
    // 2.0.7 results: a big number on the left, reward tiles sliding in on the right
    const lgHtml = `${chaosR ? ` <span style="color:${CHAOS_TIERS[chaosR.tier].color}">Хаос: ${chaosR.net >= 0 ? '+' : '−'}${Math.abs(chaosR.net)} очков${chaosR.fee ? ` <small>(+${chaosR.gain} − взнос ${chaosR.fee})</small>` : ''}${chaosR.capped ? ` <small>· «${chaosR.capped}» откроется с ${CHAOS_CFG.tierLevel[CHAOS_TIERS.findIndex(t => t.name === chaosR.capped)]} ур.</small>` : ''}</span>` : stats.ranked ? `<span style="color:${lgView(lgAfter, holidayOf(save.season.id)).color}">${pts >= 0 ? '+' : '−'}${Math.abs(pts)} рейтинга${fee ? ` <small>(+${gain} − взнос ${fee})</small>` : ''}</span>` : `<span class="hint">очки лиги — только в рейтинговом бою</span>`}`.trim();
    const lvI = levelInfo(save.xp), lvPct = lvI.max ? 100 : lvI.into / lvI.need * 100;
    const duoHero = isDuoMode(mode) && stats.duoHero;   // a match for two shows its own main number (share of the field, waves…)
    const heroVal = duoHero ? duoHero.v : mode === 'raid' ? Math.round(stats.raidDmg || 0) : best, heroLbl = duoHero ? duoHero.l : mode === 'raid' ? 'урон боссу' : 'пик массы';
    const place = isDuoMode(mode) || stats.crownShort ? 0 : stats.finalRank || (stats.bestRank > 50 ? 0 : stats.bestRank);
    $('againBtn').textContent = isDuoMode(mode) ? 'Ещё матч' : 'Ещё раунд';
    $('resHero').innerHTML = (record && mode !== 'team' ? '<span class="rh-rec">новый рекорд</span>' : '') + `<small>${heroLbl}</small><b class="rh-num" data-to="${heroVal}">0</b>` +
      `<div class="rh-chips">${place ? `<span>🏆 ${place}-е место</span>` : ''}<span>⏱ ${fmtTime(stats.time)}</span>${stats.kills ? `<span>🍴 ${stats.kills}</span>` : ''}</div>`;
    $('rewards').innerHTML = upHTML +
      `<button class="coin-btn rw-tile" id="coinBtn" aria-expanded="false" title="Из чего сложились монеты"><span class="rw-ico" style="color:var(--gold)">◆</span><span class="rw-txt"><b class="rw-c" data-to="${coins}">+0</b><small>монет · нажми, из чего сложились</small></span><span class="rw-go">▾</span></button>` +
      `<div class="rw-tile"><span class="rw-ico" style="color:var(--food)">✦</span><span class="rw-txt"><b style="color:var(--food)">+${xp} опыта</b><small>${lvAfter > lvBefore ? `новый уровень: ${lvAfter}!` : lvI.max ? 'максимальный уровень' : `уровень ${lvI.level} → ${lvI.level + 1} · осталось ${lvI.need - lvI.into}`}</small><i class="rw-bar"><i style="width:${lvPct.toFixed(0)}%"></i></i></span></div>` +
      (gotChest ? '<div class="rw-tile new"><span class="rw-ico">🎁</span><span class="rw-txt"><b>Выпал сундук</b><small>открой в меню «Награды»</small></span><span class="rw-tag">новое</span></div>' : '') +
      (/class="hint"/.test(lgHtml) ? `<p class="rw-note">${lgHtml.replace(/<\/?span[^>]*>/g, '')}</p>` : `<div class="rw-tile"><span class="rw-ico">🏆</span><span class="rw-txt">${lgHtml}</span></div>`);
    if (stats.crownShort) $('rewards').innerHTML += '<p class="rw-note">Раунд короче минуты: место и победа не засчитаны</p>';
    resCountUp();
    $('resQuests').innerHTML = questRows + achAll.map(a => `<li class="done"><span>🏆 ${a.name}</span><span class="rw">+${fmtN(a.coins)} ◆</span></li>`).join('') +
      chNow.map(ch => `<li class="done"><span>★ Испытание «${ch.name}»</span><span class="rw">${ch.reward ? rewardName(ch.reward) + ' + ' : ''}сундук «${RARITY[CH_TIER[ch.id] || 'rare'].name}»</span></li>`).join('') +
      weekLine + shardGoalLine + skillLine + legendLine + raidLine + masteryLine + (gotChest ? '<li class="done"><span>Выпал сундук</span><span class="rw">открой в меню «Сундуки»</span></li>' : '') +
      (lgAfter > lgBefore ? `<li class="done"><span>Новая лига: ${lgView(lgAfter, holidayOf(save.season.id)).name} + сундук лиги</span><span class="rw">сезон ${save.season.id}</span></li>` : '');
    // 2.7.4: signed-in players see before the coins are sent how much of them today's limit (WAL_DAY ◆ a day) will still take
    if (save.wal && save.wal.uid && coins > 0) { const used = walDayUsed(), f = v => v.toLocaleString(KAPLI_LOC), take = Math.max(0, Math.min(coins, coins - (used - WAL_DAY)));
      if (take < coins) $('resQuests').innerHTML += `<li class="wal-lim"><span>⚠ ${take ? `Дневной лимит ${f(WAL_DAY)} ◆: из ${f(coins)} ◆ за раунд засчитается ${f(take)}` : `Дневной лимит ${f(WAL_DAY)} ◆ исчерпан — монеты за раунд не засчитаются`}</span><span class="rw">обновится в ${walResetAt()}</span></li>`;
      else if (used >= WAL_DAY * .8) $('resQuests').innerHTML += `<li class="wal-lim soft"><span>Сегодня заработано ${f(Math.min(used, WAL_DAY))} из ${f(WAL_DAY)} ◆</span><span class="rw">лимит обновится в ${walResetAt()}</span></li>`; }
    if (lvAfter > lvBefore) {
      $('resQuests').innerHTML += payLevels(lvAfter); persist();
      const opened = [...UPG.filter(u => u.lvl > lvBefore && u.lvl <= lvAfter).map(u => u.name),
                      ...SKINS.filter(s => s.lvl > lvBefore && s.lvl <= lvAfter).map(s => 'скин ' + s.name),
                      ...FX.filter(f => f.lvl > lvBefore && f.lvl <= lvAfter).map(f => 'эффект ' + f.name),
                      ...ARENAS.filter(a => a.lvl > lvBefore && a.lvl <= lvAfter).map(a => 'арена ' + a.name)];
      $('unlock').textContent = `Уровень ${lvAfter}!` + (opened.length ? ` Открыто: ${opened.join(', ')}.` : '');
      $('unlock').hidden = false;
    } else $('unlock').hidden = true;
    { const n = $('resQuests').querySelectorAll('li.done').length;
      $('resDrawerTitle').innerHTML = `Подробности боя <small class="cnt">статистика, график${n ? `, наград: ${n}` : ''}</small>`; }
    $('resDrawer').open = false;
    if (stats.broken) return;   // no result screen: RoundKeep shows its own small window
    renderAll();
    Sound.play(stats.win ? 'win' : 'lose'); if (lvAfter > lvBefore) setTimeout(() => Sound.play('level'), 600);
    if (record && mode !== 'team' && !stats.tutorial) setTimeout(() => Sound.play('record'), 1100);
    if ((stats.ranked && !stats.chaos && lgAfter > lgBefore) || (chaosR && chaosOf(save.chaos.pts) > chaosOf(save.chaos.pts - chaosR.net))) setTimeout(() => Sound.play('rankup'), 1600);
    showCard('resultCard');
    $('overlay').hidden = false;
    setGameUi(false);
    requestAnimationFrame(drawGraph);
  }

  function lostCell(o, lastMass, eater) {
    if (o.cells.length) return;
    try { evOwnerEaten(o, eater, lastMass); if (eater === player) evKillCoins(o); } catch (e) {}   // 2.7 events: «Награда за голову», «Монетный дождь»
    if (DuoM.on && DuoM.lost(o, lastMass, eater)) return;   // a match for two: both players come back instead of ending the round
    if (o.isPlayer) {
      if (lives > 0) {
        recEv('d', lastMass);
        lives--;
        rebuildCells();
        const [x, z] = safeSpot(14);
        addCell(player, x, z, Math.max(START_MASS, lastMass * 0.4), freeVis.pop());
        if (!stats.tutorial) toastBig(`Второй шанс! Тебя съел ${eater.name}`);   // the tutorial says it in its own hint
        return;
      }
      if (mode === 'royale') { stats.finalRank = bots.filter(b => b.cells.length).length + 1; stats.endTitle = `Место ${stats.finalRank} из 13`; }
      if (mode === 'crown') {
        const r = [player, ...bots].sort((a, b) => b.crownT - a.crownT).indexOf(player) + 1;
        if (stats.time < ROUND_MIN) { stats.crownShort = true; finishRound(`Корона: ${fmtTime(player.crownT)}`, 0, false); return; }
        stats.finalRank = r;
        finishRound(`Корона: ${r} место (${fmtTime(player.crownT)})`, PLACE_BONUS[r - 1] || 0, r === 1);
        return;
      }
      dying = true;
      setTimeout(endRound, 800);
    } else if (o.kind === 'boss') {
      if (o.bossType === 'queen') burstFood(eater.cells[0] ? eater.cells[0].x : 0, eater.cells[0] ? eater.cells[0].z : 0, 10, 120);
    } else if (o.kind === 'minion') {
      // minions don't come back on their own
    } else {
      o.respawn = 2 + Math.random() * 3;
      if (mode === 'royale' && running) { o.disabled = true; toast(`${o.name} выбыл · осталось ${bots.filter(b => b.cells.length).length + (player.cells.length ? 1 : 0)}`); }
    }
  }

