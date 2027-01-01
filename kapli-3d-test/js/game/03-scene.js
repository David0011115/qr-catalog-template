  // ================= scene =================
  const stage = $('stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  // 2.7: previews drawn on a transparent canvas (item window, evolution window, menu backdrop). Additive glow added colour but no
  // opacity there, and many phone GPUs show such pixels as dark smudges. Same colour, but the glow now adds opacity too.
  function alphaSafe(sc) {
    sc.traverse(o => { const ms = !o.material ? [] : Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) if (m.blending === THREE.AdditiveBlending && !m.userData.alphaSafe) {
        m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor;
        m.blendEquationAlpha = THREE.AddEquation; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; m.userData.alphaSafe = 1; m.needsUpdate = true; } });
  }
  let QUALITY = 'high', HB_READY = false;   // HB_READY: the head batches exist (the glow sync runs before they are declared during start-up)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = false;   // neon look relies on emissive light, not shadows
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = C('--bg');
  scene.fog = new THREE.Fog(scene.background, 50, 160);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2400);
  scene.add(new THREE.HemisphereLight(0xb4a8ff, 0x0e0624, 0.75));   // closer to the light of the item windows: a bought skin looked much dimmer in battle
  const sun = new THREE.DirectionalLight(0xe8e2ff, 0.7);
  scene.add(sun, sun.target);

  // soft round sprite used for glows and particles
  function radialTex(stops) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  }
  const glowTex = radialTex([[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,255,255,.75)'], [.55, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']]);
  const dotTex = radialTex([[0, 'rgba(255,255,255,1)'], [.4, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]);
  const glowSprite = (color, size, opacity) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.setScalar(size);
    glowList.push(sp);
    return sp;
  };
  // 2.7 FPS: all glows of the arena are drawn in ONE draw call (there were 70+ separate ones when zoomed out). The look is the same:
  // the same texture, colour, opacity, additive blending and fog as a THREE.Sprite; the sprites stay as the data, hidden from the camera on layer 31.
  // A sprite that is in another scene (previews), turned, re-textured or given its own render order is drawn the usual way.
  const glowList = [], GLOW_LAYER = 31;
  const glowBatch = (() => {
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]),
      vertexShader: 'attribute vec3 iPos; attribute vec2 iSc; attribute vec4 iCol; varying vec2 vUv; varying vec4 vCol;\n#include <fog_pars_vertex>\nvoid main() { vUv = uv; vCol = iCol; vec4 mvPosition = modelViewMatrix * vec4(iPos, 1.0); mvPosition.xy += position.xy * iSc; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;\n#include <fog_pars_fragment>\nvoid main() { gl_FragColor = vCol * texture2D(map, vUv);\n#include <fog_fragment>\n}',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    mat.uniforms.map.value = glowTex;
    const quad = new THREE.PlaneGeometry(1, 1);
    let cap = 0, geo = null, aPos, aSc, aCol;
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.visible = false; mesh.name = 'ореолы';   // after the drops, as each sprite came right after its own drop
    function grow(n) {
      cap = Math.ceil(n * 1.5) + 16;
      if (geo) geo.dispose();
      geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
      aPos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); aSc = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); aCol = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      for (const a of [aPos, aSc, aCol]) a.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('iPos', aPos); geo.setAttribute('iSc', aSc); geo.setAttribute('iCol', aCol);
      mesh.geometry = geo;
    }
    function sync(off) {   // once per frame, right before the render; off = everything drawn the old way (test comparison)
      scene.updateMatrixWorld();
      let n = 0, w = 0;
      for (let i = 0; i < glowList.length; i++) {
        const sp = glowList[i], m = sp.material;
        if (off) { sp.layers.set(0); glowList[w++] = sp; continue; }
        let o = sp, shown = true; while (o.parent) { if (!o.visible) shown = false; o = o.parent; }
        if (o !== scene) { sp.layers.set(0); continue; }   // left the arena (removed effect) or lives in a preview scene: drawn as a normal sprite, dropped from the list
        glowList[w++] = sp;
        if (m.map !== glowTex || m.rotation !== 0 || sp.renderOrder !== 0 || sp.center.x !== .5 || sp.center.y !== .5) { sp.layers.set(0); continue; }
        sp.layers.set(GLOW_LAYER);
        if (!shown || !m.visible || m.opacity <= 0) continue;
        if (n >= cap) grow(glowList.length);
        const e = sp.matrixWorld.elements;
        aPos.array[n * 3] = e[12]; aPos.array[n * 3 + 1] = e[13]; aPos.array[n * 3 + 2] = e[14];
        aSc.array[n * 2] = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]); aSc.array[n * 2 + 1] = Math.sqrt(e[4] * e[4] + e[5] * e[5] + e[6] * e[6]);
        aCol.array[n * 4] = m.color.r; aCol.array[n * 4 + 1] = m.color.g; aCol.array[n * 4 + 2] = m.color.b; aCol.array[n * 4 + 3] = m.opacity;
        n++;
      }
      glowList.length = w;
      mesh.visible = n > 0;
      if (geo) { geo.instanceCount = n; aPos.needsUpdate = aSc.needsUpdate = aCol.needsUpdate = true; }
      partsSync(off);
    }
    // 2.7 FPS: the eyes (opaque, one shared material) and the ground rings (additive, so their order does not matter) of every drop are two instanced draws, not two per drop
    let pCap = 0, eyesI = null, ringI = null, virI = null, vCap = 0;
    let ringMat = null;   // made on first use: decal() is defined further down
    function partsGrow(n) {
      pCap = Math.ceil(n * 1.5) + 16;
      if (!ringMat) ringMat = decal(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }));
      if (eyesI) { scene.remove(eyesI, ...ringI); eyesI.dispose(); ringI.forEach(m => m.dispose()); }
      eyesI = new THREE.InstancedMesh(eyesGeo, eyesMat, pCap); ringI = RING_GEO.map(q => new THREE.InstancedMesh(q, ringMat, pCap));   // one draw per shape of the ring
      ringI.forEach(m => { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(pCap * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.name = 'кольца (все)'; });
      for (const m of [eyesI, ...ringI]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; }
      eyesI.name = 'глаза (все)';
      scene.add(eyesI, ...ringI);
    }
    function partsSync(off) {
      if (allVis.length > pCap) partsGrow(allVis.length);
      let ne = 0; const nr = [0, 0, 0];
      for (let i = 0; i < allVis.length; i++) {
        const v = allVis[i], e = v.eyes, rg = v.ring;
        if (e) { if (off) e.layers.set(0); else { e.layers.set(GLOW_LAYER); if (e.visible && v.mesh.visible && v.mesh.parent === scene) eyesI.setMatrixAt(ne++, e.matrixWorld); } }
        if (rg) {
          if (off || rg.material.opacity !== .9) { rg.layers.set(0); continue; }
          rg.layers.set(GLOW_LAYER);
          if (rg.visible && rg.material.visible && rg.parent === scene) { const k = Math.max(0, RING_GEO.indexOf(rg.geometry)); ringI[k].setMatrixAt(nr[k], rg.matrixWorld); ringI[k].setColorAt(nr[k], rg.material.color); nr[k]++; }
        }
      }
      if (typeof viruses !== 'undefined') {
        if (!virI || viruses.length > vCap) { vCap = Math.ceil(viruses.length * 1.5) + 8; if (virI) { scene.remove(virI); virI.dispose(); }
          virI = new THREE.InstancedMesh(virusSpikesGeo, virusSpikeMat, vCap); virI.frustumCulled = false; virI.instanceMatrix.setUsage(THREE.DynamicDrawUsage); virI.name = 'шипы вирусов (все)'; scene.add(virI); }
        let nv = 0;
        for (let i = 0; i < viruses.length; i++) { const sp = viruses[i].mesh && viruses[i].mesh.children[1]; if (!sp || sp.material !== virusSpikeMat) continue;
          if (off) { sp.layers.set(0); continue; } sp.layers.set(GLOW_LAYER); if (sp.visible && viruses[i].mesh.visible && viruses[i].mesh.parent === scene) virI.setMatrixAt(nv++, sp.matrixWorld); }
        virI.count = off ? 0 : nv; virI.visible = virI.count > 0; virI.instanceMatrix.needsUpdate = true;
      }
      eyesI.count = off ? 0 : ne; eyesI.visible = eyesI.count > 0; eyesI.instanceMatrix.needsUpdate = true;
      ringI.forEach((m, k) => { m.count = off ? 0 : nr[k]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
      try { hbSync(off); } catch (e) { if (TEST_MODE && HB_READY) console.warn(e); }
      if (off) mesh.visible = false;
    }
    return { mesh, sync };
  })();
  scene.add(glowBatch.mesh);
  scene.autoUpdate = false;   // matrices are updated once in glowBatch.sync() right before each render

  const nebulae = [];
  // starfield all around: the arena floats in space
  {
    const n = 2200, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const tints = [new THREE.Color('#ffffff'), new THREE.Color('#9fd8ff'), new THREE.Color('#ffb3f0'), new THREE.Color('#c9b8ff')];
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, rr = 380 + Math.random() * 120, q = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * q * rr, u * rr, Math.sin(a) * q * rr], i * 3);
      const t = tints[i % 4], k = .5 + Math.random() * .5;
      col.set([t.r * k, t.g * k, t.b * k], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var stars = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, map: dotTex, transparent: true, depthWrite: false, fog: false }));
    scene.add(stars);
    // nebula clouds under and around the arena
    [['#ff4fd8', -260, -90, 120], ['#22e6ff', 240, -110, -160], ['#7b3dff', 40, -140, 260], ['#ff3d6e', -180, -120, -260]].forEach(([c, x, y, z]) => {
      const neb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      neb.position.set(x, y, z); neb.scale.setScalar(520); scene.add(neb); nebulae.push(neb);
    });
  }

  // flat things lying on the floor are drawn slightly in front of it, so they never flicker against it from far away
  const decal = m => Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // glass floor with a neon grid
  const gc = document.createElement('canvas'); gc.width = gc.height = 128;
  const g = gc.getContext('2d');
  g.fillStyle = '#0b0824'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(140, 100, 255, .55)'; g.lineWidth = 2; g.strokeRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(34, 230, 255, .8)'; g.fillRect(0, 0, 4, 4);
  const gridTex = new THREE.CanvasTexture(gc);
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.repeat.set(R / 3, R / 3);
  gridTex.anisotropy = 4;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 120), new THREE.MeshBasicMaterial({ map: gridTex }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const edgeGlow = new THREE.Mesh(new THREE.RingGeometry(R - 10, R, 160), decal(new THREE.MeshBasicMaterial({ color: '#ff4fd8', transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false })));
  edgeGlow.rotation.x = -Math.PI / 2; edgeGlow.position.y = 0.02; scene.add(edgeGlow);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.55, 10, 220), new THREE.MeshBasicMaterial({ color: '#ff4fd8' }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.3; scene.add(rim);
  const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(R, 2.4, 10, 220), new THREE.MeshBasicMaterial({ color: '#ff4fd8', transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false }));
  rimGlow.rotation.x = Math.PI / 2; rimGlow.position.y = 0.3; scene.add(rimGlow);
  const rimInner = new THREE.Mesh(new THREE.TorusGeometry(R - 2.2, 0.18, 8, 220), new THREE.MeshBasicMaterial({ color: '#22e6ff' }));
  rimInner.rotation.x = Math.PI / 2; rimInner.position.y = 0.15; scene.add(rimInner);
  // synthwave sun for «Ретро-волна»: a striped gradient disc far behind the arena
  const retroSun = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffd23f'); gr.addColorStop(.55, '#ff6a3d'); gr.addColorStop(1, '#ff2d95');
    x.fillStyle = gr; x.beginPath(); x.arc(128, 128, 120, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) x.fillRect(0, 150 + i * 15, 256, 3 + i * 1.3);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, fog: false }));
    sp.position.set(0, 45, -R - 140); sp.scale.setScalar(170); sp.visible = false; scene.add(sp);
    const halo = glowSprite('#ff4fd8', 420, .35); halo.material.fog = false; halo.position.copy(sp.position); halo.visible = false; scene.add(halo);
    return { sp, halo };
  })();
  // the 128×128 floor tile (3×3 units, repeated): every arena draws its own
  function drawFloorTile(A) {
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.globalAlpha = 1; g.lineCap = 'round'; g.fillStyle = A.floor; g.fillRect(0, 0, 128, 128);
    const crack = (col, w, n) => { g.strokeStyle = col; g.lineWidth = w; for (let k = 0; k < n; k++) { g.beginPath(); let x = rnd() * 128, y = 0; g.moveTo(x, y); while (y < 128) { x += (rnd() - .5) * 40; y += 12 + rnd() * 18; g.lineTo(x, y); } g.stroke(); } };
    switch (A.id) {
      case 'lava': g.shadowColor = '#ff6a00'; g.shadowBlur = 6; crack('rgba(255,106,0,.5)', 2.5, 1); crack('rgba(255,210,63,.45)', 1, 1); g.shadowBlur = 0; break;
      case 'inferno': g.fillStyle = 'rgba(255,45,0,.12)'; g.fillRect(0, 0, 128, 128); g.shadowColor = '#ff2d00'; g.shadowBlur = 10; crack('rgba(255,45,0,.55)', 2, 1); g.shadowBlur = 0; break;
      case 'ice': { const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(.5, 'rgba(160,230,255,.02)'); gr.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { const x = rnd() * 128, y = rnd() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18 + rnd() * 20, y + 8 + rnd() * 10); g.stroke(); } break; }
      case 'ocean': g.strokeStyle = 'rgba(120,230,255,.28)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); const cx = rnd() * 128, cy = rnd() * 128, r = 14 + rnd() * 18;
        for (let a = 0; a <= 6.3; a += .5) { const rr = r * (1 + .3 * Math.sin(a * 3 + k)); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); } break;
      case 'cyber': g.strokeStyle = 'rgba(34,230,255,.55)'; g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { let x = Math.round(rnd() * 8) * 16, y = Math.round(rnd() * 8) * 16; g.beginPath(); g.moveTo(x, y);
        for (let j = 0; j < 3; j++) { if (j % 2) y += (rnd() < .5 ? -1 : 1) * 32; else x += (rnd() < .5 ? -1 : 1) * 32; g.lineTo(x, y); } g.stroke(); g.fillStyle = '#ff4fd8'; g.fillRect(x - 3, y - 3, 6, 6); } break;
      case 'galaxy': {
        for (let k = 0; k < 22; k++) { g.fillStyle = ['#ffffff', '#9fd8ff', '#ffb3f0'][k % 3]; g.globalAlpha = .4 + rnd() * .6; const r = rnd() < .15 ? 1.6 : .8; g.beginPath(); g.arc(rnd() * 128, rnd() * 128, r, 0, 7); g.fill(); } g.globalAlpha = 1; break; }
      case 'olympus': g.fillStyle = 'rgba(255,246,220,.07)'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,210,63,.35)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); let x = 0, y = rnd() * 128; g.moveTo(x, y); while (x < 128) { x += 10 + rnd() * 14; y += (rnd() - .5) * 26; g.lineTo(x, y); } g.stroke(); } break;
      case 'sakura': for (let k = 0; k < 5; k++) { g.save(); g.translate(rnd() * 128, rnd() * 128); g.rotate(rnd() * 6); g.fillStyle = k % 2 ? 'rgba(255,158,196,.55)' : 'rgba(255,209,232,.45)'; g.beginPath(); g.ellipse(0, 0, 5, 2.6, 0, 0, 7); g.fill(); g.restore(); } break;
    }
    g.strokeStyle = A.grid; g.lineWidth = A.id === 'retro' ? 3 : 2; g.globalAlpha = A.id === 'galaxy' || A.id === 'olympus' ? .45 : 1; g.strokeRect(0, 0, 128, 128); g.globalAlpha = 1;
    g.fillStyle = A.dot; g.fillRect(0, 0, 4, 4);
    gridTex.needsUpdate = true;
  }
  // ================= arena look =================
  // Every arena has its own sky and haze, a picture across the whole floor (mapCv), mid-scale detail (detCv),
  // and a layer seen through the glass floor that shifts with the camera (deepCv, sampled at two depths by the floor shader).
  // All three are added on top of the dark floor tile, so food and drops stay the brightest things on the field.
  const lookCv = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
  const mapCv = lookCv(1024), detCv = lookCv(512), deepCv = lookCv(512);
  const lookTex = (cv, rep) => { const t = new THREE.CanvasTexture(cv); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; } return t; };
  const mapTex = lookTex(mapCv), detTex = lookTex(detCv, 1), deepTex = lookTex(deepCv, 1);
  const TAU = Math.PI * 2;
  // a small drawing kit over one canvas: black ground, everything drawn adds light
  function lookPainter(cv, seed) {
    const g = cv.getContext('2d'), S = cv.width; let sd = seed;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.shadowBlur = 0; g.setLineDash([]); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    const T = {
      g, S, rnd, h: S / 2,
      wrap(fn) { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { g.save(); g.translate(dx * S, dy * S); fn(); g.restore(); } },
      near(x, y, r, fn) { const xs = [0], ys = [0]; if (x < r) xs.push(S); if (x > S - r) xs.push(-S); if (y < r) ys.push(S); if (y > S - r) ys.push(-S); xs.forEach(dx => ys.forEach(dy => fn(x + dx, y + dy))); },
      blob(x, y, r, c, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; },
      line(pts, w, c, a, glow) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.shadowColor = c; g.shadowBlur = glow || 0; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.shadowBlur = 0; g.globalAlpha = 1; },
      ring(r, w, c, a, glow, dash, x = S / 2, y = S / 2) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.shadowColor = c; g.shadowBlur = glow || 0; g.setLineDash(dash || []); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.setLineDash([]); g.shadowBlur = 0; g.globalAlpha = 1; },
      wander(x0, y0, x1, y1, n, amp) { const pts = [], nx = -(y1 - y0), ny = x1 - x0, l = hyp(nx, ny) || 1; let o = 0; for (let i = 0; i <= n; i++) { const t = i / n; o = (o + (rnd() - .5) * amp) * .8; const k = Math.sin(Math.PI * t); pts.push([x0 + (x1 - x0) * t + nx / l * o * k, y0 + (y1 - y0) * t + ny / l * o * k]); } return pts; },
      // seamless network of cracked plates: the edges of a jittered grid
      cells(n, w, c, a, glow, jit = .8, core) { const st = S / n, P = [], segs = [];
        for (let i = 0; i < n; i++) { P.push([]); for (let j = 0; j < n; j++) P[i].push([(i + .5 + (rnd() - .5) * jit) * st, (j + .5 + (rnd() - .5) * jit) * st]); }
        const at = (i, j) => { const p = P[i % n][j % n]; return [p[0] + (i >= n ? S : 0), p[1] + (j >= n ? S : 0)]; }, mid = (u, v) => [(u[0] + v[0]) / 2 + (rnd() - .5) * st * .3, (u[1] + v[1]) / 2 + (rnd() - .5) * st * .3];
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = at(i, j), q = at(i + 1, j), r = at(i, j + 1); segs.push([p, mid(p, q), q], [p, mid(p, r), r]); }
        T.wrap(() => segs.forEach(s => { T.line(s, w, c, a, glow); if (core) T.line(s, w * .3, core, a, 0); })); },
      blobs(n, cols, r0, r1, a) { for (let i = 0; i < n; i++) { const x = rnd() * S, y = rnd() * S, r = r0 + rnd() * (r1 - r0), c = cols[i % cols.length]; T.near(x, y, r, (px, py) => T.blob(px, py, r, c, a)); } },
      stars(n, cols, r0, r1) { for (let i = 0; i < n; i++) { g.globalAlpha = .35 + rnd() * .65; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(rnd() * S, rnd() * S, r0 + rnd() * (r1 - r0), 0, 7); g.fill(); } g.globalAlpha = 1; },
      veins(n, w, c, a, glow, amp, len = .6) { for (let i = 0; i < n; i++) { const x0 = rnd() * S, y0 = rnd() * S, an = rnd() * TAU, L = S * len * (.6 + rnd() * .6), pts = T.wander(x0, y0, x0 + Math.cos(an) * L, y0 + Math.sin(an) * L, 9, amp); T.wrap(() => T.line(pts, w, c, a, glow)); } },
      // whole-arena helpers (the map canvas: the field is the circle inscribed in the canvas)
      rings(list) { list.forEach(([f, w, c, a, glow, dash]) => T.ring(T.h * f, w, c, a, glow, dash)); },
      rays(n, f0, f1, w, c, a, glow, turn = 0) { for (let i = 0; i < n; i++) { const an = i / n * TAU + turn; T.line([[T.h + Math.cos(an) * T.h * f0, T.h + Math.sin(an) * T.h * f0], [T.h + Math.cos(an) * T.h * f1, T.h + Math.sin(an) * T.h * f1]], w, c, a, glow); } },
      zones(n, cols, r0, r1, a, spread = .92) { for (let i = 0; i < n; i++) { const an = rnd() * TAU, d = Math.sqrt(rnd()) * T.h * spread; T.blob(T.h + Math.cos(an) * d, T.h + Math.sin(an) * d, r0 + rnd() * (r1 - r0), cols[i % cols.length], a); } },
      rivers(n, w, c, a, glow, amp, core) { for (let i = 0; i < n; i++) { const a0 = rnd() * TAU, a1 = a0 + Math.PI * (.55 + rnd() * .9), pts = T.wander(T.h + Math.cos(a0) * T.h, T.h + Math.sin(a0) * T.h, T.h + Math.cos(a1) * T.h, T.h + Math.sin(a1) * T.h, 16, amp); T.line(pts, w, c, a, glow); if (core) T.line(pts, w * .3, core, a, glow * .4); } },
    };
    return T;
  }
  const LOOK = {
    default: { sky: ['#04021a', '#130a44', '#34187a'], fog: '#140b3a', map: 0.54, det: 0.26, deep: 0.46, depth: 10, drift: [.004, .002], paint: {
      map(T) { T.zones(9, ['#ff4fd8', '#22e6ff', '#7b3dff'], 120, 260, .06); T.rings([[.22, 5, '#22e6ff', .5, 18], [.48, 4, '#b26bff', .45, 16], [.74, 5, '#ff4fd8', .45, 18], [.95, 9, '#ff4fd8', .4, 26]]); T.rays(12, .22, .95, 2.5, '#8c64ff', .3, 10); T.blob(T.h, T.h, 70, '#b9a0ff', .25); T.ring(34, 4, '#fff', .5, 12); T.ring(52, 2, '#22e6ff', .5, 8); },
      det(T) { T.stars(70, ['#fff', '#9fd8ff', '#ffb3f0'], .8, 2); for (let i = 0; i < 9; i++) { let x = T.rnd() * T.S, y = T.rnd() * T.S; const pts = [[x, y]]; for (let k = 0; k < 3; k++) { x += (T.rnd() - .5) * 150; y += (T.rnd() - .5) * 150; pts.push([x, y]); } T.wrap(() => { T.line(pts, 1.4, '#9fd8ff', .4, 4); pts.forEach(p => T.blob(p[0], p[1], 9, '#fff', .8)); }); } },
      deep(T) { T.blobs(9, ['#ff4fd8', '#22e6ff', '#7b3dff'], 90, 190, .13); T.stars(190, ['#fff', '#9fd8ff', '#ffb3f0', '#c9b8ff'], .7, 2.1); } } },
    lava: { sky: ['#090200', '#3a0b00', '#8a2a00'], fog: '#2a0a02', map: 0.58, det: 0.29, deep: 0.46, depth: 8, drift: [.006, .003], paint: {
      map(T) { T.zones(6, ['#ff3d00', '#ff7a00'], 90, 200, .06); T.rivers(6, 16, '#ff5a00', .6, 22, 150, '#ffd23f'); T.zones(8, ['#ffb03a'], 22, 52, .4, .8); T.rings([[.96, 12, '#ff3d00', .5, 30]]); },
      det(T) { T.cells(7, 2.2, '#ff7a1a', .5, 6); T.stars(40, ['#ffd23f', '#ff9a3d'], 1, 2.4); },
      deep(T) { T.blobs(8, ['#ff3d00', '#b01800'], 70, 150, .1); T.cells(3, 7, '#ff5a00', .6, 14, .9, '#ffe08a'); } } },
    ice: { sky: ['#020a1e', '#0b2c58', '#3a82b4'], fog: '#0c2646', map: 0.54, det: 0.29, deep: 0.4, depth: 12, drift: [.002, .001], paint: {
      map(T) { T.zones(10, ['#9fe8ff', '#ffffff', '#4d7cff'], 110, 240, .055); for (let i = 0; i < 7; i++) { const a0 = T.rnd() * TAU, a1 = a0 + Math.PI * (.7 + T.rnd() * .6), pts = T.wander(T.h + Math.cos(a0) * T.h, T.h + Math.sin(a0) * T.h, T.h + Math.cos(a1) * T.h, T.h + Math.sin(a1) * T.h, 22, 70); T.line(pts, 5, '#e8fbff', .55, 14); } T.rings([[.3, 3, '#ffffff', .3, 10], [.95, 10, '#9fe8ff', .45, 26]]); },
      det(T) { T.veins(9, 1.3, '#ffffff', .5, 3, 26, .5); T.veins(8, .8, '#bfeeff', .5, 0, 40, .25); T.blobs(6, ['#ffffff'], 40, 90, .1); },
      deep(T) { T.blobs(8, ['#2a6aff', '#22c8ff', '#0a2a8a'], 90, 180, .12); for (let i = 0; i < 46; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, r = 3 + T.rnd() * 13; T.near(x, y, r + 4, (px, py) => { T.ring(r, 1.4, '#dff8ff', .55, 3, null, px, py); T.blob(px - r * .35, py - r * .35, r * .5, '#fff', .5); }); } } } },
    ocean: { sky: ['#00101e', '#03324f', '#0c6a86'], fog: '#04283e', map: 0.51, det: 0.23, deep: 0.42, depth: 9, drift: [.012, .007], paint: {
      map(T) { T.zones(11, ['#22e6ff', '#3dffa2', '#22a6ff'], 120, 250, .06); for (let k = 0; k < 9; k++) { const an = T.rnd() * TAU, d = (.25 + T.rnd() * .6) * T.h, cx = T.h + Math.cos(an) * d, cy = T.h + Math.sin(an) * d; for (let i = 0; i < 9; i++) T.blob(cx + (T.rnd() - .5) * 90, cy + (T.rnd() - .5) * 90, 12 + T.rnd() * 16, ['#ff4fd8', '#ff9a3d', '#ffd23f', '#3dffa2'][i % 4], .5); } T.rings([[.55, 3, '#7fe8ff', .3, 12], [.95, 10, '#22a6ff', .45, 26]]); },
      det(T) { for (let i = 0; i < 16; i++) { const y = (i + .5) / 16 * T.S, pts = []; for (let x = -20; x <= T.S + 20; x += 16) pts.push([x, y + Math.sin(x / T.S * TAU * 3 + i * 1.3) * 7]); T.line(pts, 1.5, '#7fe8ff', .32, 3); } T.stars(26, ['#eafcff'], 1, 2.2); },
      deep(T) { T.blobs(6, ['#0a6aa8', '#0a8a7a'], 90, 170, .12); T.cells(4, 4.5, '#3fe0ff', .5, 10, 1); T.cells(7, 1.8, '#bfffee', .45, 4, 1); } } },
    cyber: { sky: ['#04000e', '#1a0438', '#560c7a'], fog: '#16042e', map: 0.58, det: 0.29, deep: 0.46, depth: 13, drift: [0, 0], paint: {
      map(T) { T.zones(8, ['#ff4fd8', '#22e6ff', '#7b3dff'], 110, 230, .05); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU, c = i % 2 ? '#22e6ff' : '#ff4fd8', r1 = T.h * .2, r2 = T.h * (.45 + (i % 3) * .08), r3 = T.h * .96, b = an + (i % 2 ? .16 : -.16); T.line([[T.h + Math.cos(an) * r1, T.h + Math.sin(an) * r1], [T.h + Math.cos(an) * r2, T.h + Math.sin(an) * r2], [T.h + Math.cos(b) * (r2 + 40), T.h + Math.sin(b) * (r2 + 40)], [T.h + Math.cos(b) * r3, T.h + Math.sin(b) * r3]], 5, c, .55, 16); T.blob(T.h + Math.cos(an) * r2, T.h + Math.sin(an) * r2, 22, '#fff', .6); }
        const g = T.g; g.strokeStyle = '#22e6ff'; g.shadowColor = '#22e6ff'; [[70, 5, .6], [46, 3, .5], [100, 2, .35]].forEach(([s, w, a]) => { g.globalAlpha = a; g.lineWidth = w; g.shadowBlur = 16; g.strokeRect(T.h - s, T.h - s, s * 2, s * 2); }); g.shadowBlur = 0; g.globalAlpha = 1; T.rings([[.96, 10, '#22e6ff', .5, 26]]); },
      det(T) { for (let i = 0; i < 26; i++) { let x = Math.round(T.rnd() * 16) * 32, y = Math.round(T.rnd() * 16) * 32; const pts = [[x, y]], c = i % 3 ? '#22e6ff' : '#ff4fd8'; for (let k = 0; k < 4; k++) { const d = (1 + Math.floor(T.rnd() * 3)) * 32; if (k % 2) y += T.rnd() < .5 ? -d : d; else x += T.rnd() < .5 ? -d : d; pts.push([x, y]); } T.wrap(() => { T.line(pts, 1.6, c, .5, 4); T.blob(x, y, 7, '#fff', .9); }); } },
      deep(T) { const g = T.g, n = 6, st = T.S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const bx = i * st + 9, by = j * st + 9, bw = st - 18, c = ['#22e6ff', '#ff4fd8', '#ffd23f', '#7b3dff'][Math.floor(T.rnd() * 4)]; g.globalAlpha = .1; g.fillStyle = c; g.fillRect(bx, by, bw, bw); g.globalAlpha = .55; for (let wx = bx + 5; wx < bx + bw - 4; wx += 9) for (let wy = by + 5; wy < by + bw - 4; wy += 9) if (T.rnd() < .5) g.fillRect(wx, wy, 4, 4); } g.globalAlpha = 1;
        for (let i = 0; i <= n; i++) { T.line([[i * st, 0], [i * st, T.S]], 2, '#ff4fd8', .35, 6); T.line([[0, i * st], [T.S, i * st]], 2, '#22e6ff', .35, 6); } } } },
    galaxy: { sky: ['#020010', '#0d0530', '#2c105e'], fog: '#0e0630', map: 0.61, det: 0.26, deep: 0.49, depth: 14, drift: [.003, .002], paint: {
      map(T) { T.zones(7, ['#7b3dff', '#ff4fd8', '#22e6ff'], 120, 240, .045); const R0 = T.h * .06, b = Math.log(T.h * .82 / R0) / (TAU * 1.6); for (let k = 0; k < 2; k++) for (let i = 0; i < 150; i++) { const t = i / 150, a = t * TAU * 1.6, r = R0 * Math.exp(b * a), an = a + k * Math.PI, x = T.h + Math.cos(an) * r + (T.rnd() - .5) * (12 + 60 * t), y = T.h + Math.sin(an) * r + (T.rnd() - .5) * (12 + 60 * t); T.blob(x, y, 16 + 34 * t + T.rnd() * 16, ['#c4a8ff', '#ff8ae0', '#8fd8ff'][i % 3], .1 + .08 * (1 - t)); }
        T.blob(T.h, T.h, 90, '#fff3d0', .3); T.blob(T.h, T.h, 30, '#ffffff', .5); T.rings([[.96, 9, '#b26bff', .45, 24]]); },
      det(T) { T.stars(110, ['#fff', '#9fd8ff', '#ffb3f0'], .7, 1.9); for (let i = 0; i < 12; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, s = 7 + T.rnd() * 9; T.near(x, y, s + 6, (px, py) => { T.line([[px - s, py], [px + s, py]], 1.3, '#fff', .8, 4); T.line([[px, py - s], [px, py + s]], 1.3, '#fff', .8, 4); T.blob(px, py, s * .9, '#fff', .7); }); } },
      deep(T) { T.blobs(11, ['#7b3dff', '#ff4fd8', '#22e6ff', '#3a0a8e'], 80, 190, .15); T.stars(260, ['#fff', '#9fd8ff', '#ffb3f0', '#c9b8ff'], .6, 2.2); } } },
    olympus: { sky: ['#0a0a2c', '#4a3350', '#c8964a'], fog: '#1e1810', map: 0.34, det: 0.24, deep: 0.3, depth: 16, drift: [.008, .002], paint: {
      map(T) { T.zones(8, ['#ffd23f', '#fff6a0', '#ff9a3d'], 120, 240, .045); T.rings([[.2, 4, '#ffd23f', .6, 12], [.25, 2, '#fff6a0', .5, 6], [.5, 12, '#ffd23f', .5, 10, [26, 16]], [.46, 2, '#fff6a0', .5, 6], [.54, 2, '#fff6a0', .5, 6], [.78, 12, '#ffd23f', .45, 10, [34, 20]], [.74, 2, '#fff6a0', .45, 6], [.82, 2, '#fff6a0', .45, 6], [.96, 10, '#ffd23f', .5, 26]]); T.rays(24, .56, .72, 3, '#ffd23f', .4, 10); T.rays(12, .27, .44, 4, '#fff6a0', .4, 10, .26);
        const g = T.g; for (let i = 0; i < 16; i++) { const an = i / 16 * TAU; g.save(); g.translate(T.h + Math.cos(an) * T.h * .13, T.h + Math.sin(an) * T.h * .13); g.rotate(an + .5); g.globalAlpha = .5; g.strokeStyle = '#ffe27a'; g.lineWidth = 2.5; g.shadowColor = '#ffd23f'; g.shadowBlur = 6; g.beginPath(); g.ellipse(0, 0, 20, 7, 0, 0, 7); g.stroke(); g.restore(); } g.globalAlpha = 1; g.shadowBlur = 0; T.blob(T.h, T.h, 30, '#fff6a0', .4); },
      det(T) { T.veins(8, 1.5, '#ffd23f', .42, 4, 60, .7); T.veins(10, .9, '#fff6dc', .4, 0, 34, .35); T.blobs(6, ['#fff6dc'], 50, 110, .08); },
      deep(T) { for (let i = 0; i < 9; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S; for (let k = 0; k < 7; k++) { const px = x + (T.rnd() - .5) * 150, py = y + (T.rnd() - .5) * 60, r = 34 + T.rnd() * 46; T.near(px, py, r, (ax, ay) => T.blob(ax, ay, r, k % 3 ? '#fff4d8' : '#ffd9a0', .13)); } } } } },
    sakura: { sky: ['#0a0420', '#3a1452', '#96407e'], fog: '#2c1136', map: 0.54, det: 0.29, deep: 0.46, depth: 9, drift: [.01, .004], paint: {
      map(T) { T.zones(10, ['#ff9ec4', '#ff4fd8', '#b26bff'], 110, 240, .05); [.4, .72].forEach((f, k) => { const n = k ? 46 : 26; for (let i = 0; i < n; i++) { const an = i / n * TAU + k * .07; T.blob(T.h + Math.cos(an) * T.h * f, T.h + Math.sin(an) * T.h * f, 15 + (i % 3) * 3, '#ffe6f2', .34); } });
        for (let i = 0; i < 4; i++) { const an = i / 4 * TAU + .4; for (let k = 0; k < 9; k++) { const f = .42 + k * .034, a2 = an + k * .035; T.blob(T.h + Math.cos(a2) * T.h * f, T.h + Math.sin(a2) * T.h * f, 13, '#ffe6f2', .34); } }
        const g = T.g; for (let i = 0; i < 5; i++) { g.save(); g.translate(T.h, T.h); g.rotate(i / 5 * TAU); g.globalAlpha = .55; g.strokeStyle = '#ff9ec4'; g.lineWidth = 4; g.shadowColor = '#ff4fd8'; g.shadowBlur = 12; g.beginPath(); g.ellipse(0, -52, 28, 50, 0, 0, 7); g.stroke(); g.restore(); } g.globalAlpha = 1; g.shadowBlur = 0; T.blob(T.h, T.h, 18, '#ffe27a', .6); T.rings([[.96, 10, '#ff9ec4', .5, 26]]); },
      det(T) { const g = T.g; for (let i = 0; i < 90; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, a = T.rnd() * TAU, s = 4 + T.rnd() * 5, c = ['#ff9ec4', '#ffd1e8', '#ff6fb8'][i % 3]; T.near(x, y, 12, (px, py) => { g.save(); g.translate(px, py); g.rotate(a); g.globalAlpha = .55; g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s, s * .5, 0, 0, 7); g.fill(); g.restore(); }); } g.globalAlpha = 1; },
      deep(T) { const g = T.g; T.blobs(7, ['#3a1a7a', '#7a2a8a', '#1a4a7a'], 90, 170, .12);
        for (let i = 0; i < 9; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, a = T.rnd() * TAU, s = 20 + T.rnd() * 14, c = i % 3 ? '#ff8a3d' : '#fff0e0'; T.near(x, y, s * 2.4, (px, py) => { g.save(); g.translate(px, py); g.rotate(a); g.globalAlpha = .75; g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s, s * .38, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-s * .8, 0); g.lineTo(-s * 1.7, -s * .5); g.lineTo(-s * 1.45, 0); g.lineTo(-s * 1.7, s * .5); g.closePath(); g.fill(); g.fillStyle = '#ff3d2a'; g.globalAlpha = .6; g.beginPath(); g.ellipse(s * .2, 0, s * .3, s * .22, 0, 0, 7); g.fill(); g.restore(); }); }
        for (let i = 0; i < 12; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, r = 14 + T.rnd() * 12; T.near(x, y, r + 6, (px, py) => { g.globalAlpha = .4; g.fillStyle = '#3dd88a'; g.beginPath(); g.moveTo(px, py); g.arc(px, py, r, .4, TAU - .2); g.closePath(); g.fill(); g.globalAlpha = 1; T.ring(r + 7, 1.2, '#ffd1e8', .3, 0, null, px, py); }); } } } },
    inferno: { sky: ['#050000', '#2c0000', '#7a0c00'], fog: '#1a0302', map: 0.42, det: 0.26, deep: 0.36, depth: 8, drift: [.01, .006], paint: {
      map(T) { T.zones(9, ['#ff2d00', '#7b0000'], 110, 240, .06); for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + T.rnd() * .3, pts = T.wander(T.h + Math.cos(an) * T.h * .1, T.h + Math.sin(an) * T.h * .1, T.h + Math.cos(an + .25) * T.h * .97, T.h + Math.sin(an + .25) * T.h * .97, 18, 90); T.line(pts, 13, '#ff2d00', .55, 20); T.line(pts, 4, '#ffb03a', .6, 6); }
        T.blob(T.h, T.h, 80, '#ff5a00', .3); T.ring(54, 5, '#ffd23f', .6, 14); T.rings([[.58, 4, '#ff2d00', .4, 16, [60, 40]], [.96, 14, '#ff2d00', .6, 34]]); },
      det(T) { const g = T.g; for (let i = 0; i < 30; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, pts = []; for (let k = 0; k < 3; k++) { const a = T.rnd() * TAU, r = 16 + T.rnd() * 30; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } pts.push(pts[0]); T.wrap(() => T.line(pts, 1.6, '#ff3d1a', .45, 4)); } T.stars(50, ['#ffd23f', '#ff6a00'], 1, 2.6); g.globalAlpha = 1; },
      deep(T) { T.blobs(9, ['#ff2d00', '#a00000'], 70, 160, .12); T.cells(3, 8, '#ff2d00', .6, 16, .9, '#ffb03a'); } } },
    chronos: { sky: ['#080520', '#2a1630', '#9a5a26'], fog: '#150e08', map: 0.5, det: 0.16, deep: 0.36, depth: 13, drift: [.003, .0015], paint: {
      map(T) { const g = T.g, h = T.h; T.zones(8, ['#ffd27a', '#ff9a3d'], 120, 240, .045);
        T.rings([[.96, 10, '#ffd27a', .55, 24], [.9, 3, '#fff0c0', .5, 8], [.8, 3, '#fff0c0', .5, 8], [.56, 2.5, '#ffd27a', .4, 8], [.14, 5, '#ffd27a', .6, 12], [.08, 3, '#fff0c0', .5, 6]]);
        T.rays(60, .9, .935, 2.2, '#fff0c0', .5, 4); T.rays(12, .8, .935, 7, '#ffd27a', .6, 10); T.rays(12, .14, .2, 5, '#ffd27a', .5, 8, .26);
        g.font = "700 76px Georgia, 'Times New Roman', serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ffb45e'; g.shadowBlur = 12; g.fillStyle = '#ffe2a0'; g.globalAlpha = .6;
        ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { g.save(); g.translate(h, h); g.rotate(i * TAU / 12); g.fillText(n, 0, -h * .68); g.restore(); }); g.shadowBlur = 0; g.globalAlpha = 1;
        // three small dials, like a chronograph
        [[0, .36], [TAU / 3, .36], [TAU * 2 / 3, .36]].forEach(([a, f]) => { const x = h + Math.sin(a) * h * f, y = h - Math.cos(a) * h * f; T.ring(58, 3, '#ffd27a', .5, 10, null, x, y); T.ring(46, 1.5, '#fff0c0', .5, 4, [3, 9], x, y); T.line([[x, y], [x + 26, y - 26]], 3, '#fff0c0', .5, 6); T.blob(x, y, 14, '#fff0c0', .6); }); },
      det(T) { for (let i = 0; i < 11; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, r = 20 + T.rnd() * 34; T.near(x, y, r + 14, (px, py) => { T.ring(r, 7, '#ffd27a', .34, 0, [6, 6], px, py); T.ring(r - 7, 1.6, '#fff0c0', .5, 3, null, px, py); T.ring(r * .3, 1.6, '#fff0c0', .5, 3, null, px, py); for (let k = 0; k < 3; k++) { const a = k * TAU / 6; T.line([[px + Math.cos(a) * (r - 8), py + Math.sin(a) * (r - 8)], [px - Math.cos(a) * (r - 8), py - Math.sin(a) * (r - 8)]], 1.6, '#fff0c0', .4, 0); } }); } T.stars(30, ['#fff0c0'], .8, 1.8); },
      deep(T) { T.blobs(6, ['#c8662a', '#7a3a10'], 90, 170, .12); for (let i = 0; i < 7; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, r = 60 + T.rnd() * 70; T.near(x, y, r + 22, (px, py) => { T.ring(r, 18, '#d99a3e', .4, 0, [15, 15], px, py); T.ring(r - 16, 6, '#ffb45e', .45, 8, null, px, py); T.ring(r * .28, 5, '#ffb45e', .45, 6, null, px, py); for (let k = 0; k < 3; k++) { const a = k * TAU / 6 + i; T.line([[px + Math.cos(a) * (r - 18), py + Math.sin(a) * (r - 18)], [px - Math.cos(a) * (r - 18), py - Math.sin(a) * (r - 18)]], 7, '#d99a3e', .4, 0); } }); } } } },
    retro: { sky: ['#0a0020', '#3c0a5c', '#ff4f9a'], fog: '#2a0a44', map: 0.5, det: 0.26, deep: 0.2, depth: 10, drift: [0, .02], paint: {
      map(T) { const g = T.g; T.zones(7, ['#ff4fd8', '#7b3dff', '#22e6ff'], 120, 240, .05); T.rays(32, .3, .96, 3, '#ff4fd8', .4, 10); T.rings([[.3, 5, '#22e6ff', .6, 16], [.62, 3, '#22e6ff', .4, 12], [.96, 10, '#ff4fd8', .5, 26]]);
        const r = T.h * .24, gr = g.createLinearGradient(0, T.h - r, 0, T.h + r); gr.addColorStop(0, '#ffd23f'); gr.addColorStop(.55, '#ff6a3d'); gr.addColorStop(1, '#ff2d95'); g.save(); g.beginPath(); g.arc(T.h, T.h, r, 0, 7); g.clip(); g.globalAlpha = .4; g.fillStyle = gr; for (let i = 0; i < 12; i++) { const y = T.h - r + i * (2 * r / 12); g.fillRect(T.h - r, y, 2 * r, (2 * r / 12) * (.9 - i * .05)); } g.restore(); g.globalAlpha = 1; T.ring(r, 4, '#ffd23f', .5, 18); },
      det(T) { const g = T.g; for (let i = 0; i < 34; i++) { const x = T.rnd() * T.S, y = T.rnd() * T.S, a = T.rnd() * TAU, s = 9 + T.rnd() * 13, c = ['#22e6ff', '#ff4fd8', '#ffd23f'][i % 3], pts = [0, 1, 2, 3].map(k => [x + Math.cos(a + k * TAU / 3) * s, y + Math.sin(a + k * TAU / 3) * s]); T.wrap(() => T.line(pts, 1.6, c, .5, 4)); } g.globalAlpha = 1; },
      deep(T) { const g = T.g; for (let i = 0; i < 8; i++) { const y = i * 64, gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, i % 2 ? '#ff4fd8' : '#ff9a3d'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .34; g.fillStyle = gr; g.fillRect(0, y + 14, T.S, 36); } g.globalAlpha = 1; T.stars(90, ['#fff', '#ffd23f', '#22e6ff'], .7, 1.8); } } },
  };
  // the floor: one opaque pass that adds the three pictures to the grid tile; the deep one is looked up where the eye's ray meets a plane below the glass
  const floorFx = new THREE.ShaderMaterial({
    fog: true,
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), {
      tTile: { value: gridTex }, tMap: { value: mapTex }, tDet: { value: detTex }, tDeep: { value: deepTex },
      uTileRep: { value: R / 3 }, uR: { value: R }, uMap: { value: 1 }, uDet: { value: 1 }, uDeep: { value: 1 }, uDepth: { value: 10 },
      uDetSize: { value: 84 }, uDeepSize: { value: 120 }, uOffA: { value: new THREE.Vector2() }, uOffB: { value: new THREE.Vector2() } }),
    vertexShader: `varying vec2 vUv; varying vec3 vW;
#include <fog_pars_vertex>
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D tTile, tMap, tDet, tDeep; uniform float uTileRep, uR, uMap, uDet, uDeep, uDepth, uDetSize, uDeepSize; uniform vec2 uOffA, uOffB;
varying vec2 vUv; varying vec3 vW;
#include <fog_pars_fragment>
void main() { vec2 p = vW.xz; vec3 V = cameraPosition - vW; vec2 par = V.xz / max(V.y, 1.0);
  vec3 add = (texture2D(tDeep, (p - par * uDepth) / uDeepSize + uOffA).rgb + texture2D(tDeep, (p - par * uDepth * 2.6) / (uDeepSize * 1.7) + uOffB).rgb * .55) * uDeep;
  add += texture2D(tDet, p / uDetSize).rgb * uDet + texture2D(tMap, vec2(p.x, -p.y) / (2.0 * uR) + .5).rgb * uMap;   // flipped so writing on the floor reads the right way from above
  add /= 1.0 + 1.7 * max(add.r, max(add.g, add.b));   // the added light levels off near 0.6, so the floor never outshines food and drops
  gl_FragColor = vec4(texture2D(tTile, vUv * uTileRep).rgb + add, 1.0);
#include <fog_fragment>
}`,
  });
  const floorBasic = floor.material;
  const skyCv = document.createElement('canvas'); skyCv.width = 4; skyCv.height = 256; const skyTex = new THREE.CanvasTexture(skyCv);
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1100, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  skyDome.renderOrder = -10; scene.add(skyDome);
  let lookDrift = [0, 0], lookPainted = '';
  function applyArenaLook(A) {
    const L = LOOK[A.id] || LOOK.default, sg = skyCv.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, L.sky[0]); gr.addColorStop(.3, L.sky[1]); gr.addColorStop(.5, L.sky[2]); gr.addColorStop(.8, L.fog); gr.addColorStop(1, L.fog);   // below the horizon the glow sinks slowly into the haze
    sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true;
    scene.background.set(L.fog); scene.fog.color.set(L.fog);
    if (QUALITY === 'low') { floor.material = floorBasic; lookPainted = ''; return; }   // weak devices keep the plain tile
    if (lookPainted !== A.id) { L.paint.map(lookPainter(mapCv, 101)); L.paint.det(lookPainter(detCv, 202)); L.paint.deep(lookPainter(deepCv, 303)); mapTex.needsUpdate = detTex.needsUpdate = deepTex.needsUpdate = true; lookPainted = A.id; }
    const u = floorFx.uniforms; u.uMap.value = L.map; u.uDet.value = L.det; u.uDeep.value = L.deep; u.uDepth.value = L.depth; lookDrift = L.drift;
    floor.material = floorFx;
  }
  function lookTick(now) { const t = now / 1000, u = floorFx.uniforms; u.uOffA.value.set((t * lookDrift[0]) % 1, (t * lookDrift[1]) % 1); u.uOffB.value.set((.37 - t * lookDrift[0] * .6) % 1, (.61 - t * lookDrift[1] * .6) % 1); }
  // scenery around the field: 3D objects beyond the rim, on a ground ring; rebuilt when the arena changes
  const sceneryGround = new THREE.Mesh(new THREE.RingGeometry(R + .6, R + 120, 120, 1), new THREE.MeshBasicMaterial({ color: '#000' }));
  sceneryGround.rotation.x = -Math.PI / 2; sceneryGround.position.y = -.05; scene.add(sceneryGround);
  let scenery = null, sceneryAnim = null;
  function arenaScenery(A) {
    if (scenery) { scene.remove(scenery); scenery.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== glowTex) o.material.dispose(); }); }
    scenery = new THREE.Group(); sceneryAnim = null; scene.add(scenery);
    sceneryGround.visible = !!A.ground; if (A.ground) sceneryGround.material.color.set(A.ground);
    if (QUALITY === 'low') return;   // weak devices: no scenery
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const ringPos = (n, r0, r1, i) => { const a = (i + rnd() * .6) / n * Math.PI * 2, r = r0 + rnd() * (r1 - r0); return [Math.cos(a) * r, Math.sin(a) * r, a]; };
    const inst = (geo, mat, n, place) => { const m = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(); for (let i = 0; i < n; i++) { place(d, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } scenery.add(m); return m; };
    const far = o => { o.traverse(x => { if (x.material) x.material.fog = false; }); return o; };
    const std = (c, e, ei = .6, x = {}) => new THREE.MeshStandardMaterial({ color: c, emissive: e || c, emissiveIntensity: ei, roughness: .5, metalness: .2, ...x });
    const glow = (c, sz, op, x, y, z) => { const s = glowSprite(c, sz, op); s.position.set(x, y, z); scenery.add(s); return s; };
    const planet = (c, e, r, x, y, z, ring) => { const p = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), std(c, e, .5)); p.position.set(x, y, z);
      if (ring) { const rg = new THREE.Mesh(new THREE.RingGeometry(r * 1.4, r * 2.1, 64), new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: .55, side: THREE.DoubleSide })); rg.rotation.x = 1.2; p.add(rg); }
      scenery.add(far(p)); far(glow(e, r * 4.5, .35, x, y, z)); return p; };
    switch (A.id) {
      case 'default': {
        planet('#7b3dff', '#3a0a8e', 26, -260, 70, -330, '#ff4fd8'); planet('#22e6ff', '#0a4a6e', 12, 300, 40, -260); planet('#ff4fd8', '#5a0a4e', 8, 120, 90, 380);
        const belt = new THREE.Group(); scenery.add(belt);
        const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std('#6a5ab0', '#2a1a60', .5, { flatShading: true }), 90), d = new THREE.Object3D();
        for (let i = 0; i < 90; i++) { const [x, z] = ringPos(90, R + 14, R + 40, i); d.position.set(x, -2 + rnd() * 10, z); d.rotation.set(rnd() * 3, rnd() * 3, 0); d.scale.setScalar(1 + rnd() * 3.5); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
        belt.add(m); sceneryAnim = t => { belt.rotation.y = t * .00002; }; break; }
      case 'lava': {
        const vol = std('#5a1a08', '#7a1800', .55, { flatShading: true }), glows = [];
        for (let i = 0; i < 22; i++) { const [x, z] = ringPos(22, R + 16, R + 55, i), h = 14 + rnd() * 22;
          const c = new THREE.Mesh(new THREE.ConeGeometry(h * .7, h, 9, 1, true), vol); c.position.set(x, h / 2 - .5, z); scenery.add(c);
          const cap = new THREE.Mesh(new THREE.CircleGeometry(h * .12, 12), new THREE.MeshBasicMaterial({ color: '#ff6a00' })); cap.rotation.x = -Math.PI / 2; cap.position.set(x, h * .86, z); scenery.add(cap);
          glows.push(glow('#ff6a00', h * 1.2, .55, x, h * .95, z)); }
        sceneryAnim = t => glows.forEach((s, i) => { s.material.opacity = .4 + .25 * Math.sin(t / 400 + i * 1.7); }); break; }
      case 'ice': {
        const mat = new THREE.MeshStandardMaterial({ color: '#dff8ff', emissive: '#6fc8ff', emissiveIntensity: .8, roughness: .1, metalness: .3, transparent: true, opacity: .8, flatShading: true });
        const m = inst(new THREE.OctahedronGeometry(1, 0), mat, 120, (d, i) => { const [x, z] = ringPos(120, R + 5, R + 40, i), h = 4 + rnd() * 13; d.position.set(x, h * .6, z); d.scale.set(1.2 + rnd() * 2, h, 1.2 + rnd() * 2); d.rotation.set((rnd() - .5) * .5, rnd() * 3, (rnd() - .5) * .5); });
        sceneryAnim = t => { mat.emissiveIntensity = .7 + .2 * Math.sin(t / 900); }; break; }
      case 'ocean': {
        const weedMat = std('#1fd88a', '#12a86a', .8), weeds = [];
        for (let i = 0; i < 80; i++) { const [x, z] = ringPos(80, R + 4, R + 34, i), h = 6 + rnd() * 12; const w = new THREE.Mesh(new THREE.CylinderGeometry(.35, .9, h, 5, 4), weedMat); w.geometry.translate(0, h / 2, 0); w.position.set(x, 0, z); scenery.add(w); weeds.push(w); }
        const corals = ['#ff4fd8', '#ff9a3d', '#ffd23f', '#3dffa2'];
        for (let i = 0; i < 44; i++) { const [x, z] = ringPos(44, R + 4, R + 26, i); const c = new THREE.Mesh(new THREE.DodecahedronGeometry(2 + rnd() * 3, 0), std(corals[i % 4], corals[i % 4], .8, { flatShading: true })); c.position.set(x, .8, z); c.scale.y = .7; scenery.add(c); }
        const jelly = []; for (let i = 0; i < 18; i++) { const [x, z] = ringPos(18, R + 10, R + 50, i); jelly.push(glow(['#ff9ec4', '#b26bff', '#22e6ff'][i % 3], 10, .75, x, 10 + rnd() * 12, z)); }
        sceneryAnim = t => { weeds.forEach((w, i) => { w.rotation.z = Math.sin(t / 900 + i) * .18; w.rotation.x = Math.cos(t / 1100 + i * .7) * .12; }); jelly.forEach((s, i) => { s.position.y = 12 + Math.sin(t / 1300 + i * 2) * 5; }); }; break; }
      case 'cyber': {
        const cv = document.createElement('canvas'); cv.width = 32; cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = '#0a0018'; x.fillRect(0, 0, 32, 64);
        for (let yy = 2; yy < 64; yy += 6) for (let xx = 2; xx < 32; xx += 6) if (Math.random() < .55) { x.fillStyle = Math.random() < .5 ? '#22e6ff' : '#ff4fd8'; x.fillRect(xx, yy, 3, 3); }
        const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 4); tex.magFilter = THREE.NearestFilter;
        const mat = new THREE.MeshBasicMaterial({ map: tex });
        inst(new THREE.BoxGeometry(1, 1, 1), mat, 80, (d, i) => { const [px, pz, a] = ringPos(80, R + 10, R + 70, i), h = 18 + rnd() * 60; d.position.set(px, h / 2, pz); d.scale.set(6 + rnd() * 8, h, 6 + rnd() * 8); d.rotation.y = -a; });
        const tips = []; for (let i = 0; i < 12; i++) { const [px, pz] = ringPos(12, R + 20, R + 60, i); tips.push(glow(i % 2 ? '#22e6ff' : '#ff4fd8', 8, .7, px, 70 + rnd() * 10, pz)); }
        sceneryAnim = t => tips.forEach((s, i) => { s.material.opacity = (Math.sin(t / 300 + i * 2.3) > .6) ? .9 : .25; }); break; }
      case 'galaxy': {
        const p = planet('#b26bff', '#3a0a8e', 40, 220, 80, -340, '#ffd1e8'); planet('#3dffa2', '#0a4a3a', 14, -320, 60, 120); planet('#ffd23f', '#6a3a00', 18, 160, 70, 360, '#ff9a3d'); planet('#22e6ff', '#0a3a6e', 9, -200, 110, -300);
        for (let i = 0; i < 5; i++) far(glow(['#7b3dff', '#ff4fd8', '#22e6ff'][i % 3], 260, .22, Math.cos(i * 1.3) * 420, 30 + i * 20, Math.sin(i * 1.3) * 420));
        const tw = []; for (let i = 0; i < 60; i++) { const [x, z] = ringPos(60, R + 8, R + 60, i); tw.push(glow(['#ffffff', '#9fd8ff', '#ffb3f0', '#ffd23f'][i % 4], 3 + rnd() * 5, .9, x, 2 + rnd() * 26, z)); }
        const ring = new THREE.Mesh(new THREE.RingGeometry(R + 6, R + 22, 160), new THREE.MeshBasicMaterial({ color: '#7b3dff', transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = .1; scenery.add(ring);
        sceneryAnim = t => { p.rotation.y = t * .0001; tw.forEach((s, i) => { s.material.opacity = .45 + .45 * Math.sin(t / 500 + i * 2.1); }); }; break; }
      case 'olympus': {
        const marble = new THREE.MeshStandardMaterial({ color: '#fffaf0', emissive: '#b8a888', emissiveIntensity: .7, roughness: .6 });
        const n = 40;
        inst(new THREE.CylinderGeometry(1.1, 1.3, 16, 12), marble, n, (d, i) => { const a = i / n * Math.PI * 2; d.position.set(Math.cos(a) * (R + 9), 8, Math.sin(a) * (R + 9)); });
        inst(new THREE.BoxGeometry(3.4, 1, 3.4), marble, n, (d, i) => { const a = i / n * Math.PI * 2; d.position.set(Math.cos(a) * (R + 9), 16.4, Math.sin(a) * (R + 9)); });
        const wreath = new THREE.Mesh(new THREE.TorusGeometry(R + 9, .7, 8, 200), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); wreath.rotation.x = Math.PI / 2; wreath.position.y = 17.4; scenery.add(wreath);
        const leaf = new THREE.MeshBasicMaterial({ color: '#ffd23f' });
        const lv = inst(new THREE.SphereGeometry(1, 6, 4), leaf, 160, (d, i) => { const a = i / 160 * Math.PI * 2; d.position.set(Math.cos(a) * (R + 9), 17.4 + (i % 2 ? .6 : -.6), Math.sin(a) * (R + 9)); d.scale.set(1.3, .35, .6); d.rotation.y = -a + (i % 2 ? .6 : -.6); });
        sceneryAnim = t => { leaf.color.setHSL(.13, 1, .55 + .1 * Math.sin(t / 700)); }; break; }
      case 'sakura': {
        const trunk = std('#6a3a20', '#3a1a10', .5), bloom = new THREE.MeshStandardMaterial({ color: '#ffc8e0', emissive: '#ff7fb4', emissiveIntensity: .75, roughness: .8, flatShading: true });
        for (let i = 0; i < 44; i++) { const [x, z] = ringPos(44, R + 7, R + 40, i), h = 7 + rnd() * 6;
          const t = new THREE.Mesh(new THREE.CylinderGeometry(.5, .9, h, 6), trunk); t.position.set(x, h / 2, z); scenery.add(t);
          for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + rnd() * 2.5, 0), bloom); b.position.set(x + (rnd() - .5) * 5, h + rnd() * 3, z + (rnd() - .5) * 5); scenery.add(b); } }
        sceneryAnim = t => { bloom.emissiveIntensity = .7 + .12 * Math.sin(t / 1500); }; break; }
      case 'inferno': {
        const pillars = [];
        for (let i = 0; i < 28; i++) { const [x, z] = ringPos(28, R + 8, R + 45, i), h = 20 + rnd() * 25;
          const c = new THREE.Mesh(new THREE.ConeGeometry(3.2, h, 10, 1, true), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ff2d00' : '#ff9a3d', transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }));
          c.geometry.translate(0, h / 2, 0); c.position.set(x, 0, z); scenery.add(c); pillars.push(c); glow('#ff2d00', 18, .5, x, 2, z); }
        inst(new THREE.DodecahedronGeometry(1, 0), std('#3a0800', '#7a1000', .6, { flatShading: true }), 80, (d, i) => { const [x, z] = ringPos(80, R + 4, R + 50, i); d.position.set(x, 0, z); d.scale.setScalar(1 + rnd() * 3); d.rotation.set(rnd() * 3, rnd() * 3, 0); });
        sceneryAnim = t => pillars.forEach((c, i) => { const k = .8 + .3 * Math.abs(Math.sin(t / 160 + i * 1.3)); c.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); }); break; }
      case 'chronos': {
        const brass = std('#c8963c', '#7a4a12', .55, { metalness: .6, roughness: .35 }), gold = std('#ffd27a', '#c0822a', .7, { metalness: .6, roughness: .3 });
        // a brass wheel lying flat: rim, hub, three spokes and box teeth
        const mkGear = (r, teeth, mat) => { const g = new THREE.Group(), th = r * .16;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .82, r * .11, 6, 40), mat); ring.rotation.x = Math.PI / 2; g.add(ring);
          g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * .2, r * .2, th, 16), mat));
          for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, th * .6, r * .12), mat); sp.rotation.y = k * Math.PI / 3; g.add(sp); }
          const tm = new THREE.InstancedMesh(new THREE.BoxGeometry(r * .2, th, r * .17), mat, teeth), d = new THREE.Object3D();
          for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; d.position.set(Math.cos(a) * r * .98, 0, Math.sin(a) * r * .98); d.rotation.y = -a; d.updateMatrix(); tm.setMatrixAt(i, d.matrix); }
          g.add(tm); return g; };
        const gears = [];
        for (let i = 0; i < 14; i++) { const [x, z] = ringPos(14, R + 26, R + 54, i), r = 13 + rnd() * 14, g = mkGear(r, Math.round(r * .9), i % 3 ? brass : gold); g.position.set(x, 1.4 + rnd() * 2.5, z); scenery.add(g); gears.push([g, (i % 2 ? 1 : -1) * 9 / r]); }
        // three great wheels standing on edge, half sunk into the ground
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + .7, rr = R + 118, g = mkGear(66, 44, brass), tilt = new THREE.Group(), hold = new THREE.Group(); tilt.rotation.x = Math.PI / 2; tilt.add(g); hold.add(tilt); hold.position.set(Math.cos(a) * rr, 8, Math.sin(a) * rr); hold.rotation.y = -a + Math.PI / 2; scenery.add(far(hold)); gears.push([g, (i % 2 ? 1 : -1) * .12]); }
        // clock towers with a lit dial facing the field
        const dials = [];
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3, r = R + 84, h = 46 + rnd() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r;
          const tw = new THREE.Mesh(new THREE.BoxGeometry(13, h, 13), std('#4a2e18', '#22140a', .45)); tw.position.set(x, h / 2, z); tw.rotation.y = -a; scenery.add(tw);
          const rf = new THREE.Mesh(new THREE.ConeGeometry(12, 18, 4), brass); rf.position.set(x, h + 9, z); rf.rotation.y = -a + Math.PI / 4; scenery.add(rf);
          dials.push(glow('#ffe7a0', 24, .95, Math.cos(a) * (r - 8), h - 10, Math.sin(a) * (r - 8))); }
        // the two hands of the floor dial: they go round under the drops, purely for looks
        const hand = (len, w, c) => { const sh = new THREE.Shape(), r0 = R * .16; sh.moveTo(-w, r0); sh.lineTo(w, r0); sh.lineTo(w * .6, len * .86); sh.lineTo(0, len); sh.lineTo(-w * .6, len * .86); sh.closePath();
          const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), decal(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false }))); m.rotation.x = -Math.PI / 2;
          const piv = new THREE.Group(); piv.add(m); piv.position.y = .04; scenery.add(piv); return piv; };
        const hMin = hand(R * .86, .9, '#ffd27a'), hHr = hand(R * .56, 1.5, '#ffb45e');
        sceneryAnim = t => { const s = t * .001; gears.forEach(([g, k]) => { g.rotation.y = s * k; }); hMin.rotation.y = -s * Math.PI * 2 / 60; hHr.rotation.y = -s * Math.PI * 2 / 720 - 1; dials.forEach((d, i) => { d.material.opacity = .8 + .15 * Math.sin(s * 1.3 + i * 2); }); };
        break; }
      case 'retro': {
        sceneryGround.material.color.set('#12001f');
        const mtn = new THREE.MeshBasicMaterial({ color: '#ff4fd8', wireframe: true, transparent: true, opacity: .8 });
        for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = R + 70 + rnd() * 50, h = 25 + rnd() * 45;
          const m = new THREE.Mesh(new THREE.ConeGeometry(h * .9, h, 4 + (i % 3), 3), i % 3 ? mtn : new THREE.MeshBasicMaterial({ color: '#22e6ff', wireframe: true })); m.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); scenery.add(far(m)); }
        const lines = new THREE.GridHelper(2 * (R + 120), 60, '#ff4fd8', '#ff4fd8'); lines.position.y = .02; lines.material.transparent = true; lines.material.opacity = .35; scenery.add(lines);
        break; }
    }
  }
  function applyArena() {
    const A = arenaDef();
    retroSun.sp.visible = retroSun.halo.visible = A.fx === 'retro';
    drawFloorTile(A); applyArenaLook(A); arenaScenery(A);
    rim.material.color.set(A.rim); rimGlow.material.color.set(A.rim); edgeGlow.material.color.set(A.rim); rimInner.material.color.set(A.inner);
    nebulae.forEach((n, i) => n.material.color.set(A.neb[i]));
  }
  applyArena();
  // ---- field size: 1 for the usual modes, 2 for the modes for two. Everything sized by R follows, crumbs are laid out again ----
  let arenaK = 1;
  function setArenaSize(k) {
    if (k === arenaK) return;
    const was = arenaK; arenaK = k; R = R_BASE * k; FOOD = Math.min(FOOD_MAX, Math.round(FOOD_BASE * k * k));   // crumbs follow the area of the field
    [floor, edgeGlow, rim, rimGlow, rimInner, sceneryGround].forEach(m => m.scale.setScalar(k));
    gridTex.repeat.set(R / 3, R / 3); floorFx.uniforms.uTileRep.value = R / 3; floorFx.uniforms.uR.value = R;
    stars.scale.setScalar(k); nebulae.forEach(n => n.position.multiplyScalar(k / was));
    retroSun.sp.position.z = retroSun.halo.position.z = -R - 140;
    fgrid.forEach(b => { b.length = 0; }); foodKey.fill(-1); foodMesh.count = FOOD; for (let i = 0; i < FOOD; i++) placeFood(i);
    applyArena();   // the scenery stands around the new rim
  }

  // food
  const foodPalette = ['#22e6ff', '#ffd23f', '#b26bff', '#3dffa2', '#ff4fd8'].map(c => new THREE.Color(c));
  const foodMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial(), FOOD_MAX);
  foodMesh.name = 'еда';
  foodMesh.count = FOOD;   // only the crumbs of the current field are drawn
  scene.add(foodMesh);
  const foods = [];
  const dummy = new THREE.Object3D();
  function randInArena(margin) {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (R - margin);
    return [Math.cos(a) * d, Math.sin(a) * d];
  }
  // 1.7.0: crumbs are kept in an 8×8 grid, so a blob only checks the crumbs around it (not all 5 250)
  const FG = 8, FGN = Math.ceil(2 * R_MAX / FG) + 1, fgrid = Array.from({ length: FGN * FGN }, () => []), foodKey = new Int32Array(FOOD_MAX).fill(-1);   // sized for the widest field
  const fgCell = v => Math.max(0, Math.min(FGN - 1, Math.floor((v + R) / FG)));
  function fgSet(i) {
    const f = foods[i], k = fgCell(f.x) * FGN + fgCell(f.z), old = foodKey[i];
    if (old === k) return;
    if (old >= 0) { const b = fgrid[old], j = b.indexOf(i); if (j >= 0) { b[j] = b[b.length - 1]; b.pop(); } }
    fgrid[k].push(i); foodKey[i] = k;
  }
  function placeFood(i) {
    const [x, z] = randInArena(1.5);
    foods[i] = { x, z }; fgSet(i);
    dummy.position.set(x, 0.35, z); dummy.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    dummy.updateMatrix(); foodMesh.setMatrixAt(i, dummy.matrix);
    foodMesh.instanceMatrix.needsUpdate = true;
  }
  for (let i = 0; i < FOOD_MAX; i++) { if (i < FOOD) placeFood(i); foodMesh.setColorAt(i, foodPalette[i % foodPalette.length]); }
  foodMesh.instanceColor.needsUpdate = true;

  // ================= blob visuals =================
  const sphereGeo = new THREE.SphereGeometry(1, 32, 24);
  // 2.7 FPS: several small parts in ONE geometry (one draw call instead of many); parts: [geometry, matrix, colour]
  function mergeGeo(parts) {
    let nv = 0, ni = 0; parts.forEach(([g]) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
    let vo = 0, io = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3(), cc = new THREE.Color();
    for (const [g, m, c] of parts) {
      const P = g.attributes.position, N = g.attributes.normal; nm.getNormalMatrix(m); cc.set(c || '#ffffff');
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.set([v.x, v.y, v.z], (vo + i) * 3);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3); col.set([cc.r, cc.g, cc.b], (vo + i) * 3); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo; else for (let i = 0; i < P.count; i++) idx[io++] = i + vo;
      vo += P.count;
    }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere(); return out;
  }
  // 2.7 FPS: many copies of one shape with one material become one instanced draw. The copies are replaced by invisible stand-ins
  // (same position, rotation, scale, userData) that the animation keeps moving; instSync copies them into the instances each frame.
  const INST_ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function instancify(list) {
    if (!list || list.length < 2) return list;
    const m0 = list[0], parent = m0.parent; if (!parent || list.some(m => m.parent !== parent || m.geometry !== m0.geometry || m.material !== m0.material)) return list;
    const im = new THREE.InstancedMesh(m0.geometry, m0.material, list.length); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const px = list.map(m => { const p = new THREE.Object3D(); p.position.copy(m.position); p.quaternion.copy(m.quaternion); p.scale.copy(m.scale); p.userData = m.userData; p.visible = m.visible; parent.remove(m); parent.add(p); return p; });
    parent.add(im); (parent.userData.inst = parent.userData.inst || []).push({ im, px }); instSyncOne(im, px);
    return px;
  }
  function instSyncOne(im, px) {
    for (let i = 0; i < px.length; i++) { const p = px[i]; if (!p.visible) { im.setMatrixAt(i, INST_ZERO); continue; } p.updateMatrix(); im.setMatrixAt(i, p.matrix); }
    im.instanceMatrix.needsUpdate = true;
  }
  function instSync(root) { if (root) root.traverse(o => { const L = o.userData.inst; if (L) for (let i = 0; i < L.length; i++) instSyncOne(L[i].im, L[i].px); }); }
  const eyeGeo = new THREE.SphereGeometry(0.13, 10, 10);
  const pupilGeo = new THREE.SphereGeometry(0.07, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x14102a });
  // both eyes with their pupils as one mesh (was 4 meshes per drop)
  const eyesGeo = mergeGeo([-0.35, 0.35].flatMap(x => [[eyeGeo, new THREE.Matrix4().makeTranslation(x, .35, .86), '#ffffff'], [pupilGeo, new THREE.Matrix4().makeTranslation(x, .35, .95), '#14102a']]));
  const eyesMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const ringGeo = new THREE.RingGeometry(1.08, 1.22, 48);
  // the ring tells by its shape too, not only by its colour: 0 smooth (food, ally, you), 1 teeth (it can eat you), 2 dashes (nobody can eat now)
  const ringShape = (bands, fill, teeth) => {
    const a = [], P = (t, r) => a.push(Math.cos(t) * r, Math.sin(t) * r, 0), T = Math.PI * 2, n = Math.max(2, Math.round(48 / bands));
    for (let i = 0; i < bands; i++) for (let j = 0; j < n; j++) { const s = (i + fill * j / n) / bands * T, e = (i + fill * (j + 1) / n) / bands * T; P(s, 1.08); P(s, 1.22); P(e, 1.22); P(s, 1.08); P(e, 1.22); P(e, 1.08); }
    for (let i = 0; i < teeth; i++) { P(i / teeth * T, 1.22); P((i + .5) / teeth * T, 1.44); P((i + 1) / teeth * T, 1.22); }
    for (let i = 0; i < a.length; i += 9) { const x = (a[i + 3] - a[i]) * (a[i + 7] - a[i + 1]) - (a[i + 4] - a[i + 1]) * (a[i + 6] - a[i]); if (x < 0) for (let k = 0; k < 3; k++) { const q = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = q; } }   // every triangle looks up
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g;
  };
  const RING_GEO = [ringGeo, ringShape(1, 1, 18), ringShape(14, .56, 0)];
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: .3, roughness: .35, emissive: 0xc08a10, emissiveIntensity: .8, side: THREE.DoubleSide });
  const radius = m => 0.38 * Math.sqrt(m);
  const cellR = c => 0.38 * Math.sqrt(c.mass > PLAYER_VISUAL_MASS_CAP ? PLAYER_VISUAL_MASS_CAP * Math.pow(c.mass / PLAYER_VISUAL_MASS_CAP, PLAYER_VISUAL_GROW) : c.mass) * (c.owner && c.owner.rs || 1);   // physical radius: collision and gameplay
  const visualCellR = cellR;   // 2.7: the drop is drawn exactly as big as it collides (it grows slowly after 10 000, eating is still decided by mass)
  const PREY = C('--prey'), THREAT = C('--threat'), NEUTRAL = new THREE.Color(0x8088c0);

  let crownGeo = null;
  function makeCrown() {
    const grp = new THREE.Group();
    // 2.7 FPS: the band and its 5 spikes are one shape (were 6 draws per crowned drop, and 6 new geometries per drop)
    if (!crownGeo) crownGeo = mergeGeo([[new THREE.CylinderGeometry(.42, .48, .18, 16, 1, true), new THREE.Matrix4()],
      ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2; return [new THREE.ConeGeometry(.1, .3, 8), new THREE.Matrix4().makeTranslation(Math.cos(a) * .42, .22, Math.sin(a) * .42)]; })]);
    grp.add(new THREE.Mesh(crownGeo, crownMat));
    grp.position.y = .92;
    return grp;
  }
  const allVis = [];
  const shieldGeo = new THREE.SphereGeometry(1.25, 24, 16);   // 2.7: one shared shape instead of a new one per drop
  function makeVis(color) {
    const mesh = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .45, roughness: .22, metalness: .1, transparent: true, opacity: .9 }));
    mesh.name = 'капля';
    const glow = glowSprite(color, 3.2, .85); mesh.add(glow);
    const eyes = new THREE.Mesh(eyesGeo, eyesMat); eyes.name = 'глаза'; mesh.add(eyes);
    const crown = makeCrown(); crown.visible = false; mesh.add(crown);
    const shield = new THREE.Mesh(shieldGeo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(BONUS.shield.color), transparent: true, opacity: .2, depthWrite: false }));   // a faint bubble must not hide the glow drawn after it
    shield.visible = false; shield.name = 'щит'; crown.name = 'корона'; mesh.add(shield);
    const ring = new THREE.Mesh(ringGeo, decal(new THREE.MeshBasicMaterial({ color: NEUTRAL, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })));
    ring.rotation.x = -Math.PI / 2; ring.name = 'кольцо';
    mesh.visible = ring.visible = false;
    scene.add(mesh, ring);
    const vis = { mesh, ring, crown, shield, glow, eyes, jig: 0 };
    allVis.push(vis);
    return vis;
  }

  // ---- skin textures: every pattern is drawn once per skin into a 256×128 canvas (wrapped around the sphere) ----
  // 1.7.0: new living patterns; `flow: [u, v]` scrolls the texture every frame, `emi` draws a separate glow map
  const texCache = {}, emiCache = {};
  const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  function drawPattern(x, s, emi) {
    const W = 256, H = 128, A = s.accent || '#ffffff', C = s.color, r = rnd(([...s.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 2147483646) + 1);
    const line = (pts, w, col, a = 1) => { x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke(); x.globalAlpha = 1; };
    const dot = (px, py, rad, col, a = 1) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1; };
    const grad = (c1, c2, c3) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); if (c3) { g.addColorStop(.55, c2); g.addColorStop(1, c3); } else g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, W, H); };
    x.fillStyle = emi ? '#000000' : C; x.fillRect(0, 0, W, H); x.fillStyle = A;
    switch (s.pattern) {
      // ---- 2.7.10: the bosses' own looks (nobody else wears them) ----
      case 'b_brood': {   // the spawn of «Матка роя»: wasp bands of royal gold over violet, with a fine honeycomb
        if (!emi) { x.fillStyle = C; x.fillRect(0, 0, W, H); }
        for (let j = 6; j < H; j += 26) { x.fillStyle = A; x.globalAlpha = emi ? .9 : 1; x.fillRect(0, j, W, 11); }
        x.globalAlpha = 1; if (!emi) for (let i = 0; i < 70; i++) dot(r() * W, r() * H, 1.2, '#c49bff', .6);
        break; }
      case 'b_giant': {   // «Громила»: riveted iron plates over a crimson hide, glowing scars
        if (!emi) { grad(C, '#2a0410'); for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) { const px = col * 32 + (row % 2) * 16, py = row * 32 + 2;
          x.fillStyle = '#3a2a30'; x.globalAlpha = .85; x.fillRect(px + 2, py + 2, 28, 28); x.globalAlpha = 1; x.strokeStyle = '#120408'; x.lineWidth = 2; x.strokeRect(px + 2, py + 2, 28, 28);
          [[5, 5], [27, 5], [5, 27], [27, 27]].forEach(([a, b]) => dot(px + a, py + b, 2, '#c9a0a8')); } }
        for (let k = 0; k < 7; k++) { let px = r() * W, py = r() * H; const pts = [[px, py]]; for (let i = 0; i < 5; i++) { px += (r() - .5) * 26; py += (r() - .3) * 14; pts.push([px, py]); } line(pts, emi ? 3 : 2.5, A, .95); }
        break; }
      case 'b_hunter': {   // «Шустрик»: hot chevrons racing back along the body
        if (!emi) grad('#3a0c00', C, '#ff9a3d');
        for (let i = -40; i < W + 40; i += 34) { x.globalAlpha = emi ? .9 : 1; x.fillStyle = A; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 14, 0); x.lineTo(i + 34, H / 2); x.lineTo(i + 14, H); x.lineTo(i, H); x.lineTo(i + 20, H / 2); x.closePath(); x.fill(); }
        x.globalAlpha = 1; for (let j = 8; j < H; j += 20) line([[0, j], [W, j]], 1, '#fff3c0', emi ? .5 : .25);
        break; }
      case 'b_queen': {   // «Матка роя»: a honeycomb, some cells lit with royal jelly
        if (!emi) { x.fillStyle = C; x.fillRect(0, 0, W, H); }
        const hs = 10; for (let row = 0; row < 8; row++) for (let col = 0; col < 16; col++) { const cx = col * hs * 1.75 + (row % 2) * hs * .87, cy = row * hs * 1.5 + 6, lit = r() < .28;
          x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * hs, cy + Math.sin(a) * hs); } x.closePath();
          if (lit) { x.fillStyle = A; x.globalAlpha = emi ? .95 : .9; x.fill(); } if (!emi) { x.globalAlpha = 1; x.strokeStyle = '#2a0f4a'; x.lineWidth = 2; x.stroke(); } }
        x.globalAlpha = 1; break; }
      case 'b_frost': {   // «Морозец»: frost ferns spreading over pale ice
        if (!emi) grad('#5fbfe6', C, '#0a2f4c');
        const fern = (px, py, a, len, d) => { if (d > 3 || len < 3) return; const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; line([[px, py], [nx, ny]], emi ? 2.2 : 2.4, '#ffffff', emi ? .9 : 1);
          for (let k = 1; k <= 3; k++) { const bx = px + Math.cos(a) * len * k / 4, by = py + Math.sin(a) * len * k / 4; fern(bx, by, a - .9, len * .38, d + 1); fern(bx, by, a + .9, len * .38, d + 1); } };
        for (let k = 0; k < 9; k++) fern(r() * W, r() * H, r() * Math.PI * 2, 22 + r() * 16, 0);
        if (!emi) for (let i = 0; i < 60; i++) dot(r() * W, r() * H, r() < .1 ? 1.8 : .8, '#ffffff', .8);
        break; }
      case 'b_mimic': {   // «Мимик»: iridescent scales and eyes that are not where they seem
        if (!emi) { x.fillStyle = C; x.fillRect(0, 0, W, H); for (let row = 0; row < 9; row++) for (let col = 0; col < 17; col++) { const cx = col * 16 + (row % 2) * 8, cy = row * 15;
          x.fillStyle = ['#1fd8a0', '#2a9fff', '#ff4fd8', '#9fff5a'][(row + col * 3) % 4]; x.globalAlpha = .55; x.beginPath(); x.ellipse(cx, cy, 8, 7, 0, 0, Math.PI); x.fill(); } x.globalAlpha = 1; }
        for (let i = 0; i < 7; i++) { const px = 20 + i * 36 + r() * 8, py = 25 + r() * 78; if (!emi) { dot(px, py, 9, '#fff6d8'); dot(px, py, 6, '#0a1a12'); } dot(px + 1, py - 1, emi ? 3.5 : 2.6, A); }
        break; }
      case 'b_split': {   // «Делитель»: cells in the middle of dividing
        if (!emi) grad(C, '#08322e');
        for (let i = 0; i < 14; i++) { const px = r() * W, py = r() * H, rr = 9 + r() * 9, a = r() * Math.PI;
          x.strokeStyle = A; x.globalAlpha = emi ? .9 : .85; x.lineWidth = 2; x.beginPath(); x.ellipse(px, py, rr * 1.5, rr, a, 0, Math.PI * 2); x.stroke();
          line([[px - Math.cos(a + 1.57) * rr, py - Math.sin(a + 1.57) * rr], [px + Math.cos(a + 1.57) * rr, py + Math.sin(a + 1.57) * rr]], 2, '#ffffff', emi ? .7 : .6);
          [-1, 1].forEach(sd => dot(px + Math.cos(a) * rr * .7 * sd, py + Math.sin(a) * rr * .7 * sd, 2.6, emi ? A : '#c8fff6', .9)); }
        x.globalAlpha = 1; break; }
      case 'b_colossus': {   // «Колосс»: obsidian split by lava, ancient runes
        if (!emi) grad('#2a0d04', '#120402');
        for (let k = 0; k < 16; k++) { let px = r() * W, py = r() * H; const pts = [[px, py]]; for (let i = 0; i < 6; i++) { px += (r() - .5) * 34; py += (r() - .5) * 18; pts.push([px, py]); } line(pts, emi ? 4 : 3, A, 1); line(pts, 1.2, '#fff0b0', emi ? .9 : .7); }
        for (let i = 0; i < 10; i++) { const px = 12 + i * 25, py = 64 + Math.sin(i) * 30; x.strokeStyle = '#ffb347'; x.globalAlpha = emi ? .85 : .7; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py - 7); x.lineTo(px, py + 7); x.moveTo(px - 5, py - 3); x.lineTo(px + 5, py + 3); x.stroke(); }
        x.globalAlpha = 1; break; }
      case 'b_colossus2': {   // «Колосс-близнец»: a void with stars and violet rune circles
        if (!emi) { grad('#0a0220', '#1d0848'); for (let i = 0; i < 110; i++) dot(r() * W, r() * H, r() < .1 ? 1.8 : .8, '#ffffff', .4 + r() * .6); }
        for (let i = 0; i < 6; i++) { const px = 22 + i * 43, py = 36 + (i % 2) * 56; x.strokeStyle = A; x.globalAlpha = emi ? .95 : .85; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 14, 0, Math.PI * 2); x.stroke();
          x.beginPath(); for (let k = 0; k < 3; k++) { const a = k * 2.094 - 1.57; x[k ? 'lineTo' : 'moveTo'](px + Math.cos(a) * 10, py + Math.sin(a) * 10); } x.closePath(); x.stroke(); }
        x.globalAlpha = 1; break; }
      // ---- classic patterns ----
      case 'stripes': for (let i = 0; i < W; i += 42) x.fillRect(i, 0, 14, H); break;
      case 'dots': for (let q = 0; q < 4; q++) for (let c = 0; c < 8; c++) dot(c * 32 + (q % 2) * 16 + 8, q * 32 + 18, 7, A); break;
      case 'gradient': grad(C, A); break;
      case 'grid': for (let i = 0; i < W; i += 16) x.fillRect(i, 0, 2, H); for (let j = 0; j < H; j += 16) x.fillRect(0, j, W, 2); break;
      case 'zigzag': for (let i = -128; i < W; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 10, 0); x.lineTo(i + 138, H); x.lineTo(i + 128, H); x.fill(); } break;
      case 'rings': for (let j = 4; j < H; j += 18) x.fillRect(0, j, W, 6); break;
      case 'stars': for (let i = 0; i < 140; i++) dot(r() * W, r() * H, r() < .1 ? 2 : .9, A, .4 + r() * .6); break;
      // ---- 1.7.0 patterns ----
      case 'waves': for (let j = 10; j < H; j += 22) { const pts = []; for (let i = 0; i <= W; i += 4) pts.push([i, j + Math.sin(i / W * Math.PI * 4 + j) * 5]); line(pts, 6, A, .85); line(pts.map(([a, b]) => [a, b - 4]), 2, '#ffffff', .55); } break;
      case 'spiral': for (let i = -H; i < W + H; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 14, 0); x.lineTo(i + 14 + H * .8, H); x.lineTo(i + H * .8, H); x.fill(); } x.fillStyle = '#ffffff'; x.globalAlpha = .35; for (let i = -H; i < W + H; i += 32) { x.beginPath(); x.moveTo(i + 16, 0); x.lineTo(i + 19, 0); x.lineTo(i + 19 + H * .8, H); x.lineTo(i + 16 + H * .8, H); x.fill(); } x.globalAlpha = 1; break;
      case 'marble': for (let k = 0; k < 26; k++) { let px = r() * W, py = r() * H; const pts = [[px, py]]; for (let i = 0; i < 14; i++) { px += (r() - .3) * 22; py += (r() - .5) * 14; pts.push([px, py]); } line(pts, .6 + r() * 2.2, k % 5 ? A : '#ffffff', .25 + r() * .5); } break;
      case 'hex': { const s3 = 9; x.strokeStyle = A; x.lineWidth = 2; for (let row = 0; row < 12; row++) for (let col = 0; col < 18; col++) { const cx = col * s3 * 1.75 + (row % 2) * s3 * .87, cy = row * s3 * 1.5; x.beginPath(); for (let k = 0; k < 7; k++) { const a = Math.PI / 3 * k + Math.PI / 6; x.lineTo(cx + Math.cos(a) * s3, cy + Math.sin(a) * s3); } x.stroke(); } break; }
      case 'scales': for (let row = 0; row < 10; row++) for (let col = 0; col < 18; col++) { const cx = col * 16 + (row % 2) * 8, cy = row * 14; x.globalAlpha = .9; x.fillStyle = row % 2 ? A : '#ffffff'; x.beginPath(); x.arc(cx, cy, 9, 0, Math.PI); x.fill(); x.fillStyle = C; x.beginPath(); x.arc(cx, cy - 2, 7, 0, Math.PI); x.fill(); } x.globalAlpha = 1; break;
      case 'circuit': for (let k = 0; k < 40; k++) { let px = Math.round(r() * 32) * 8, py = Math.round(r() * 16) * 8; const pts = [[px, py]]; for (let i = 0; i < 4; i++) { if (r() < .5) px += (r() < .5 ? -1 : 1) * 8 * (1 + Math.floor(r() * 4)); else py += (r() < .5 ? -1 : 1) * 8 * (1 + Math.floor(r() * 3)); pts.push([px, py]); } line(pts, 2, A, emi ? 1 : .9); dot(px, py, 3, A); } if (!emi) { x.fillStyle = '#1a1a2a'; x.fillRect(110, 46, 36, 36); x.strokeStyle = A; x.lineWidth = 2; x.strokeRect(110, 46, 36, 36); } break;
      case 'cracks': { if (!emi) grad(C, '#1a0500'); for (let k = 0; k < 18; k++) { let px = r() * W, py = r() * H; const pts = [[px, py]]; for (let i = 0; i < 7; i++) { px += (r() - .5) * 30; py += (r() - .5) * 22; pts.push([px, py]); } line(pts, 3.5, emi ? '#ffffff' : A, 1); line(pts, 1.2, '#fff6a0', emi ? 1 : .8); } break; }
      case 'bubbles': for (let i = 0; i < 46; i++) { const px = r() * W, py = r() * H, rr = 2 + r() * 7; x.globalAlpha = .7; x.strokeStyle = A; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, rr, 0, Math.PI * 2); x.stroke(); dot(px - rr * .35, py - rr * .35, rr * .25, '#ffffff', .8); } break;
      case 'sunset': grad(s.c2 || '#2a0a4a', C, A); dot(W / 2, H * .62, 30, '#fff3a0', .95); x.fillStyle = s.c2 || '#2a0a4a'; for (let j = 0; j < 6; j++) x.fillRect(0, H * .62 + j * 5 + j * j * .6, W, 1.6 + j * .5); break;
      case 'synth': grad('#1a0040', C, '#ff9a3d'); dot(W / 2, H * .45, 26, '#ffd23f'); x.fillStyle = '#1a0040'; for (let j = 0; j < 6; j++) x.fillRect(0, H * .45 + j * 5, W, 1 + j * .7); x.strokeStyle = A; x.lineWidth = 1.4; for (let i = 0; i <= W; i += 16) { x.beginPath(); x.moveTo(i, H * .7); x.lineTo((i - W / 2) * 2.4 + W / 2, H); x.stroke(); } for (let j = 0; j < 5; j++) x.fillRect(0, H * .7 + j * j * 3, W, 1.2); break;
      case 'aurora': grad('#020814', C); for (let b = 0; b < 4; b++) { const pts = []; for (let i = 0; i <= W; i += 4) pts.push([i, 30 + b * 18 + Math.sin(i / 40 + b * 2) * 10]); line(pts, 10, [A, '#3dffa2', '#b26bff', '#22e6ff'][b], .45); } for (let i = 0; i < 50; i++) dot(r() * W, r() * H, .8, '#ffffff', .7); break;
      case 'swirl': grad('#05021a', C); for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 70; i++) { const t = i / 70, a = arm * 2.1 + t * 5; dot(W / 2 + Math.cos(a) * t * 120, H / 2 + Math.sin(a) * t * 52, 1 + (1 - t) * 2.5, r() < .3 ? '#ffffff' : A, .9 - t * .5); } dot(W / 2, H / 2, 10, '#fff6c8', .9); break;
      case 'glitch': for (let k = 0; k < 26; k++) { x.fillStyle = [A, '#ffffff', '#ff2d55', '#22e6ff'][k % 4]; x.globalAlpha = .4 + r() * .6; x.fillRect(r() * W, r() * H, 10 + r() * 70, 2 + r() * 7); } x.globalAlpha = 1; break;
      case 'code': for (let col = 0; col < 32; col++) { const len = 4 + Math.floor(r() * 10), y0 = r() * H; for (let i = 0; i < len; i++) { x.globalAlpha = (i + 1) / len; x.fillStyle = i === len - 1 ? '#ffffff' : A; x.fillRect(col * 8 + 1, (y0 + i * 7) % H, 5, 5); } } x.globalAlpha = 1; break;
      case 'plates': for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) { const px = col * 32 + (row % 2) * 16, py = row * 32; x.fillStyle = (row + col) % 2 ? A : '#ffffff'; x.globalAlpha = .25; x.fillRect(px + 2, py + 2, 28, 28); x.globalAlpha = 1; x.strokeStyle = A; x.lineWidth = 2; x.strokeRect(px + 2, py + 2, 28, 28); [[5, 5], [27, 5], [5, 27], [27, 27]].forEach(([a, b]) => dot(px + a, py + b, 1.6, '#ffffff')); } break;
      case 'hearts': for (let q = 0; q < 4; q++) for (let c = 0; c < 9; c++) { const px = c * 29 + (q % 2) * 14, py = q * 32 + 14; x.fillStyle = A; x.beginPath(); x.moveTo(px, py + 8); x.bezierCurveTo(px - 12, py - 2, px - 6, py - 12, px, py - 4); x.bezierCurveTo(px + 6, py - 12, px + 12, py - 2, px, py + 8); x.fill(); } break;
      case 'ribs': for (let i = 0; i < W; i += 32) { const g = x.createLinearGradient(i, 0, i + 32, 0); g.addColorStop(0, A); g.addColorStop(.5, C); g.addColorStop(1, A); x.fillStyle = g; x.fillRect(i, 0, 32, H); } break;
      case 'snow': grad(C, A); for (let i = 0; i < 120; i++) dot(r() * W, r() * H, r() < .15 ? 2 : 1, '#ffffff', .5 + r() * .5); break;
      case 'melon': for (let i = 0; i < W; i += 21) { const pts = []; for (let j = 0; j <= H; j += 6) pts.push([i + Math.sin(j / 9 + i) * 4, j]); line(pts, 7, A, 1); } break;
      case 'amanita': grad(C, '#a3001a'); for (let i = 0; i < 18; i++) dot(r() * W, r() * H * .8, 4 + r() * 6, '#ffffff', .95); break;
      case 'branches': for (let k = 0; k < 10; k++) { const grow = (px, py, a, len, d) => { if (d > 4 || len < 4) return; const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; line([[px, py], [nx, ny]], 3 - d * .5, emi ? '#ffffff' : A, 1); grow(nx, ny, a - .5 + r() * .3, len * .7, d + 1); grow(nx, ny, a + .5 - r() * .3, len * .7, d + 1); }; grow(r() * W, H, -Math.PI / 2 + (r() - .5) * .6, 26, 0); }
        if (s.id === 's_17') {   // 2.9: the lightning also strikes down from the crown — seen from above
          for (let k = 0; k < 8; k++) { const grow = (px, py, a, len, d) => { if (d > 3 || len < 4) return; const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; line([[px, py], [nx, ny]], 2.6 - d * .5, emi ? '#ffffff' : A, 1); grow(nx, ny, a - .5 + r() * .3, len * .7, d + 1); grow(nx, ny, a + .5 - r() * .3, len * .7, d + 1); }; grow(r() * W, 30, Math.PI / 2 + (r() - .5) * .6, 20, 0); }
          capX.clearRect(0, 0, 128, 128); capX.lineCap = 'round';
          const bolt = (px, py, a, len, d) => { if (d > 4 || len < 3) return; let cx = px, cy = py; capX.beginPath(); capX.moveTo(cx, cy); for (let i = 0; i < 3; i++) { cx += Math.cos(a + (r() - .5) * .9) * len / 3; cy += Math.sin(a + (r() - .5) * .9) * len / 3; capX.lineTo(cx, cy); }
            capX.strokeStyle = emi ? '#ffffff' : A; capX.lineWidth = 3 - d * .55; capX.shadowColor = A; capX.shadowBlur = 5; capX.stroke(); bolt(cx, cy, a - .55, len * .62, d + 1); bolt(cx, cy, a + .55, len * .62, d + 1); };
          for (let k = 0; k < 6; k++) bolt(64, 64, k / 6 * 6.283 + r() * .4, 26, 0);
          capX.shadowBlur = 0; { const cg = capX.createRadialGradient(64, 64, 0, 64, 64, 12); cg.addColorStop(0, '#ffffff'); cg.addColorStop(1, 'rgba(61,255,162,0)'); capX.fillStyle = cg; capX.fillRect(52, 52, 24, 24); } capX.lineCap = 'butt'; capWarp(x); }
        break;
      case 'scan': grad(C, A); for (let j = 0; j < H; j += 4) { x.fillStyle = '#ffffff'; x.globalAlpha = j % 16 ? .12 : .4; x.fillRect(0, j, W, 1.4); } x.globalAlpha = 1; break;
      case 'facets': for (let i = 0; i < 60; i++) { x.fillStyle = [C, A, '#ffffff'][i % 3]; x.globalAlpha = .25 + r() * .5; x.beginPath(); x.moveTo(r() * W, r() * H); x.lineTo(r() * W, r() * H); x.lineTo(r() * W, r() * H); x.fill(); } x.globalAlpha = 1; break;
      case 'fractal': for (let k = 6; k >= 1; k--) for (let i = 0; i < 4; i++) { const sz = k * 10, cx = 32 + i * 64, cy = 64; x.strokeStyle = k % 2 ? A : '#ffffff'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy - sz); x.lineTo(cx + sz, cy); x.lineTo(cx, cy + sz); x.lineTo(cx - sz, cy); x.closePath(); x.stroke(); } break;
      case 'vortex': for (let j = 0; j < H; j += 3) { x.fillStyle = A; x.globalAlpha = Math.pow(1 - j / H, 2); x.fillRect(0, j, W, 1.6); } x.globalAlpha = 1; for (let i = 0; i < 40; i++) dot(r() * W, r() * H * .5, 1, '#ffffff', .8); break;
      case 'meteors': for (let i = 0; i < 18; i++) { const px = r() * W, py = r() * H; const g = x.createLinearGradient(px, py, px - 40, py - 14); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 40, py - 14); x.stroke(); } for (let i = 0; i < 70; i++) dot(r() * W, r() * H, .8, A, .7); break;
      case 'tiger': for (let i = 0; i < 16; i++) { const px = r() * W; const pts = []; for (let j = 0; j <= H; j += 8) pts.push([px + Math.sin(j / 12 + i) * 8 + j * .15, j]); line(pts, 4 + r() * 4, A, 1); } break;
      case 'coins': for (let row = 0; row < 6; row++) for (let col = 0; col < 12; col++) { const cx = col * 22 + (row % 2) * 11, cy = row * 22 + 8; x.fillStyle = '#7a4a00'; x.beginPath(); x.ellipse(cx, cy + 3, 9, 5, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = A; x.beginPath(); x.ellipse(cx, cy, 9, 5, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#fff6c8'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, 6, 3, 0, 0, Math.PI * 2); x.stroke(); } break;
      case 'heraldry': { x.fillStyle = A; x.fillRect(0, 0, 64, 64); x.fillRect(128, 0, 64, 64); x.fillRect(64, 64, 64, 64); x.fillRect(192, 64, 64, 64); x.fillStyle = '#ffd23f'; x.fillRect(0, 60, W, 8); for (let i = 28; i < W; i += 64) x.fillRect(i, 0, 8, H);
        for (let i = 0; i < 4; i++) { const cx = 32 + i * 64, cy = 32 + (i % 2) * 64; x.fillStyle = i % 2 ? C : A === '#ffffff' ? '#4d7cff' : '#ffffff'; x.globalAlpha = .7; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 5 : 12; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); x.globalAlpha = 1; } break; }
      case 'veins': for (let k = 0; k < 14; k++) { let px = r() * W, py = r() * H; const pts = [[px, py]]; for (let i = 0; i < 12; i++) { px += (r() - .3) * 24; py += (r() - .5) * 16; pts.push([px, py]); } line(pts, k % 3 ? 1.4 : 3, A, .9); line(pts, .6, '#ffffff', .6); } break;
      case 'shatter': for (let k = 0; k < 46; k++) { const cx = r() * W, cy = r() * H, rr = 4 + r() * 12; x.beginPath(); for (let i = 0; i < 4 + (k % 3); i++) { const a = i / (4 + (k % 3)) * 6.283 + r(); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath();
        if (emi) { x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.stroke(); } else { x.fillStyle = k % 2 ? A : '#ffffff'; x.globalAlpha = .25 + r() * .5; x.fill(); x.globalAlpha = 1; x.strokeStyle = A; x.lineWidth = 1.2; x.stroke(); } } break;
      case 'split': for (let j = 0; j < H; j += 6) { x.fillStyle = '#ff2dd8'; x.globalAlpha = .55; x.fillRect((j * 7) % 23 - 4, j, W, 2.5); x.fillStyle = '#22e6ff'; x.fillRect((j * 11) % 19 + 4, j + 3, W, 2); } x.globalAlpha = 1; for (let k = 0; k < 9; k++) { x.fillStyle = k % 2 ? '#ff2dd8' : '#22e6ff'; x.fillRect(r() * W, r() * H, 20 + r() * 50, 3); } break;
      case 'brass': grad('#fff0c0', C, A); for (let i = 0; i < W; i += 32) { x.fillStyle = '#7a4a12'; x.globalAlpha = .35; x.fillRect(i, 0, 2, H); x.globalAlpha = 1; for (let j = 18; j < H; j += 30) dot(i + 8, j, 2.2, '#fff6d8', .8); } line([[0, H * .48], [W, H * .48]], 3, A, .8); break;
      // ---- 2.8: reworked looks (the cosmetics review) ----
      case 'ocean2': { grad('#5fd8ff', C, '#020c2e');   // light water at the top, deep dark blue below, foam on the crests
        for (let j = 14; j < H * .8; j += 15) { const ph = r() * 6, amp = 3 + j / H * 3, pts = []; for (let i = 0; i <= W; i += 4) pts.push([i, j + Math.sin(i / W * Math.PI * 6 + ph) * amp]);
          line(pts, 5, A, .45); line(pts.map(([a, b]) => [a, b - 2.5]), 1.6, '#ffffff', .75);
          pts.forEach(([px, py]) => { if (Math.sin(px / W * Math.PI * 6 + ph) < -.55 && r() < .7) dot(px + (r() - .5) * 3, py - 3 - r() * 2, .9 + r() * 1.8, '#ffffff', .95); }); }
        for (let i = 0; i < 30; i++) dot(r() * W, H * .82 + r() * H * .18, .7, '#5fd8ff', .3);
        break; }
      case 'marble2': { grad('#fdfcf9', C, '#d6d0c6');   // polished marble: soft grey clouds, dark veins and gold seams
        const vein = (n, w, col, al) => { for (let k = 0; k < n; k++) { let px = r() * W, py = r() * H; const pts = [[px, py]]; for (let i = 0; i < 18; i++) { px += (r() - .25) * 15; py += (r() - .5) * 11; pts.push([px, py]); } line(pts, w * (.6 + r() * .8), col, al); } };
        vein(7, 10, '#b9b2c2', .3); vein(10, 3, A, .9); vein(12, 1.2, A, .7); vein(7, 2.6, '#b07a1a', 1); vein(7, 1.1, '#ffd76a', 1);
        break; }
      // ---- 2.9: the skins review by settings (each look reworked with the owner) ----
      case 'icefacet': {   // «Ледяная комета»: blue glacier ice, sharp facets and white cracks, the head of the comet glows on top
        grad('#bfeaff', C, '#0a2a7a');
        for (let i = 0; i < 52; i++) { const cx = r() * W, cy = r() * H, rr = 9 + r() * 22, a0 = r() * 6.28; x.beginPath(); for (let k = 0; k < 3; k++) { const a = a0 + k * 2.09 + (r() - .5) * .6; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath();
          x.fillStyle = r() < .5 ? 'rgba(6,30,120,.34)' : 'rgba(210,245,255,.3)'; x.fill(); x.strokeStyle = 'rgba(235,252,255,.5)'; x.lineWidth = .8; x.stroke(); }
        for (let k = 0; k < 7; k++) { let px = r() * W, py = r() * H; const pts = [[px, py]]; for (let i = 0; i < 6; i++) { px += (r() - .5) * 28; py += (r() - .5) * 16; pts.push([px, py]); } line(pts, 1.3, '#ffffff', .85); }
        capX.clearRect(0, 0, 128, 128); { const cg = capX.createRadialGradient(64, 64, 2, 64, 64, 62); cg.addColorStop(0, 'rgba(245,253,255,.95)'); cg.addColorStop(.3, 'rgba(150,215,255,.65)'); cg.addColorStop(1, 'rgba(40,120,255,0)'); capX.fillStyle = cg; capX.fillRect(0, 0, 128, 128); }
        capWarp(x); break; }
      case 'snowflakes': {   // «Снежная королева»: snow-white, lacy snowflakes all over, frost creeping up from below, a big flake on top
        grad('#ffffff', C, '#d4e6ff');
        const flake = (ctx, cx, cy, R, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
          for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + .26; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
            for (const f of [.42, .7]) { const bx = cx + Math.cos(a) * R * f, by = cy + Math.sin(a) * R * f, l = R * (f < .5 ? .34 : .24); [-.8, .8].forEach(d => { ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + d) * l, by + Math.sin(a + d) * l); }); } }
          ctx.stroke(); ctx.lineCap = 'butt'; };
        for (let i = 0; i < 26; i++) { const R = 4 + r() * 9; flake(x, r() * W, 6 + r() * (H - 12), R, i % 3 ? A : '#9cc4ff', R > 9 ? 1.5 : 1); }
        for (let i = 0; i < 80; i++) dot(r() * W, r() * H, .7 + r() * .9, A, .3);
        { const fg = x.createLinearGradient(0, H * .68, 0, H); fg.addColorStop(0, 'rgba(150,195,255,0)'); fg.addColorStop(1, 'rgba(110,160,255,.6)'); x.fillStyle = fg; x.fillRect(0, H * .68, W, H * .32); }
        capX.clearRect(0, 0, 128, 128); flake(capX, 64, 64, 44, '#ffffff', 5); flake(capX, 64, 64, 44, A, 2); capWarp(x); break; }
      case 'quantum': {   // «Квантовый скачок»: interference waves of two sources, electron orbits
        grad('#13206a', C, '#03051a'); for (let i = 0; i < 60; i++) dot(r() * W, r() * H, .7, '#9fe8ff', .5);
        for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) { const v = Math.cos(Math.hypot(xx - 64, y - 60) * .36) + Math.cos(Math.hypot(xx - 192, y - 60) * .36); if (v > 1.3) { x.fillStyle = A; x.globalAlpha = Math.min(1, (v - 1.3) * 1.1); x.fillRect(xx, y, 2, 2); } }
        x.globalAlpha = 1;
        [[64, 60], [192, 60]].forEach(([cx, cy], j) => { for (let k = 0; k < 3; k++) { x.save(); x.translate(cx, cy); x.rotate(k * 1.05 + j * .5); x.strokeStyle = k % 2 ? '#ff2d55' : '#ffffff'; x.lineWidth = 1.3; x.globalAlpha = .9; x.beginPath(); x.ellipse(0, 0, 30, 9, 0, 0, 6.29); x.stroke(); x.globalAlpha = 1;
          x.fillStyle = '#ffffff'; x.beginPath(); x.arc(30 * Math.cos(k * 2 + j), 9 * Math.sin(k * 2 + j), 2.6, 0, 6.29); x.fill(); x.restore(); } dot(cx, cy, 5, '#ffd23f'); dot(cx, cy, 2.4, '#ffffff'); });
        break; }
      case 'facets2': {   // «Кристалл»: sapphire facets, dark and light planes, thin rainbow glints of a prism
        grad('#6fc4ff', C, '#041850');
        for (let i = 0; i < 74; i++) { const cx = r() * W, cy = r() * H, rr = 8 + r() * 20, a0 = r() * 6.28; x.beginPath(); for (let k = 0; k < 3; k++) { const a = a0 + k * 2.09 + (r() - .5) * .7; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath();
          const lt = r(); x.fillStyle = lt < .45 ? 'rgba(2,14,70,.42)' : lt < .88 ? 'rgba(70,170,255,.34)' : 'rgba(225,248,255,.55)'; x.fill(); }
        x.globalAlpha = .6; x.strokeStyle = A; x.lineWidth = .8; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(r() * W, r() * H); x.lineTo(r() * W, r() * H); x.stroke(); } x.globalAlpha = 1;
        for (let i = 0; i < 6; i++) { let px = r() * W; const py = 14 + r() * (H - 28), a = (r() - .5) * .8; if (px > 10 && px < 118 && py < 78) px += 118; const rg = x.createLinearGradient(px, py - 3, px, py + 3); ['#ff4f6a', '#ffd23f', '#3dff8a', '#22b8ff', '#b26bff'].forEach((c, k) => rg.addColorStop(k / 4, c));
          x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = rg; x.globalAlpha = .75; x.fillRect(-18, -2.5, 36, 5); x.restore(); } x.globalAlpha = 1;
        break; }
      case 'supernova': {   // «Звёздный взрыв»: dark space; a star bursts on top, its shells run down the body as hot rings
        if (!emi) { grad('#2a0a54', C, '#05010f'); for (let i = 0; i < 120; i++) dot(r() * W, r() * H, r() < .1 ? 1.4 : .7, '#ffffff', .3 + r() * .7); }
        [[22, '#ffffff', 3], [38, A, 5], [58, '#ff9a3d', 4], [82, '#9b5dff', 6]].forEach(([y, col, w], k) => { const pts = []; for (let i = 0; i <= W; i += 4) pts.push([i, y + Math.sin(i / W * Math.PI * (4 + k * 2) + k) * 3]); line(pts, w * 2.2, col, emi ? .35 : .22); line(pts, w * .55, col, emi ? 1 : .9); });
        for (let i = 0; i < 46; i++) { const px = r() * W, py = 16 + r() * H * .7; line([[px, py], [px + (r() - .5) * 6, py + 5 + r() * 14]], 1, i % 2 ? A : '#ffb36a', emi ? .8 : .5); }
        capX.clearRect(0, 0, 128, 128); { const cg = capX.createRadialGradient(64, 64, 0, 64, 64, 62); cg.addColorStop(0, '#ffffff'); cg.addColorStop(.14, '#fff3c0'); cg.addColorStop(.34, 'rgba(255,79,216,.9)'); cg.addColorStop(.7, 'rgba(123,61,255,.35)'); cg.addColorStop(1, 'rgba(40,10,80,0)'); capX.fillStyle = cg; capX.fillRect(0, 0, 128, 128); }
        capX.strokeStyle = '#ffffff'; capX.lineWidth = 1.6; capX.globalAlpha = .85; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, l = k % 2 ? 32 : 58; capX.beginPath(); capX.moveTo(64 + Math.cos(a) * 8, 64 + Math.sin(a) * 8); capX.lineTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l); capX.stroke(); } capX.globalAlpha = 1;
        capWarp(x); break; }
      case 'mint': {   // «Мятная капля»: cool mint, light on top and deep below, fresh swirls and sugar sparkles
        grad('#86f0d2', C, '#04705c');
        for (let k = 0; k < 5; k++) { const pts = [], y0 = 22 + k * 21; for (let i = 0; i <= W; i += 4) pts.push([i, y0 + Math.sin(i / W * Math.PI * 4 + k * 1.7) * 6]); line(pts, 7, '#ffffff', .16); line(pts, 1.4, '#ffffff', .5); }
        for (let i = 0; i < 80; i++) dot(r() * W, r() * H, .6 + r() * 1.2, '#ffffff', .35 + r() * .5);
        break; }
      case 'neontube': {   // «Неон»: dark glass, two bent neon tubes run round the body, a neon ring on top
        if (!emi) { grad('#1c0c44', C, '#05020f'); for (let i = 0; i < W; i += 8) { x.fillStyle = 'rgba(255,255,255,.03)'; x.fillRect(i, 0, 1, H); } }
        const tube = (ctx, pts, col) => { const L = (w, c, a) => { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([a1, b1], i) => i ? ctx.lineTo(a1, b1) : ctx.moveTo(a1, b1)); ctx.stroke(); ctx.globalAlpha = 1; };
          L(9, col, emi ? .4 : .16); L(3.6, col, emi ? 1 : .9); L(1.2, '#ffffff', emi ? 1 : .85); };
        const wave = (y0, amp, n, ph) => { const p = []; for (let i = -4; i <= W + 4; i += 3) p.push([i, y0 + Math.sin(i / W * Math.PI * 2 * n + ph) * amp]); return p; };
        tube(x, wave(72, 6, 3, 0), A); tube(x, wave(88, 6, 3, Math.PI), '#ff4fd8');
        capX.clearRect(0, 0, 128, 128); const ring = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * 6.283; ring.push([64 + Math.cos(a) * 36, 64 + Math.sin(a) * 36]); } tube(capX, ring, A);
        const star = []; for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 8 : 19; star.push([64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr]); } tube(capX, star, '#ff4fd8');
        capWarp(x); break; }
      case 'neongrid': {   // «Легенда неона»: a dark globe drawn in neon — meridians and parallels meet at the crown
        if (!emi) grad('#2a0a5a', C, '#05010f');
        const nl = (pts, col, w) => { line(pts, w * 4, col, emi ? .32 : .14); line(pts, w, col, emi ? 1 : .85); };
        for (let j = 1; j < 8; j++) { const y = j * H / 8; nl([[0, y], [W, y]], j === 4 ? '#22e6ff' : A, j === 4 ? 2.2 : 1.3); }
        for (let i = 0; i < 16; i++) { const xx = i * W / 16 + 8; nl([[xx, 0], [xx, H]], i % 4 ? A : '#22e6ff', 1.3); }
        for (let j = 1; j < 8; j++) for (let i = 0; i < 16; i++) if (r() < .22) dot(i * W / 16 + 8, j * H / 8, 2.3, '#ffffff', emi ? 1 : .9);
        break; }
      case 'titan2': {   // «Титан»: gunmetal armour plates with rivets, the core glows through the seams
        if (!emi) grad('#8a94a8', C, '#151820');
        if (!emi) for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) { const px = col * 32 + (row % 2) * 16, py = row * 32, pg = x.createLinearGradient(px, py, px + 30, py + 30);
          pg.addColorStop(0, '#b8c2d6'); pg.addColorStop(.5, '#5e687c'); pg.addColorStop(1, '#262c38'); x.fillStyle = pg; x.fillRect(px + 3, py + 3, 26, 26);
          x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + 3, py + 29); x.lineTo(px + 3, py + 3); x.lineTo(px + 29, py + 3); x.stroke();
          [[7, 7], [25, 7], [7, 25], [25, 25]].forEach(([a, b]) => { dot(px + a, py + b, 1.9, '#151820'); dot(px + a - .5, py + b - .5, .9, '#e6ecf6'); }); }
        x.strokeStyle = A; x.shadowColor = A; x.shadowBlur = emi ? 6 : 3; x.lineWidth = emi ? 2.6 : 1.8;
        for (let row = 0; row <= 4; row++) { x.beginPath(); x.moveTo(0, row * 32 + 1.5); x.lineTo(W, row * 32 + 1.5); x.stroke(); if (row < 4) for (let col = 0; col <= 8; col++) { const px = col * 32 + (row % 2) * 16 + 1.5; x.beginPath(); x.moveTo(px, row * 32); x.lineTo(px, row * 32 + 32); x.stroke(); } }
        x.shadowBlur = 0;
        capX.clearRect(0, 0, 128, 128); { const cg = capX.createRadialGradient(64, 64, 0, 64, 64, 30); cg.addColorStop(0, '#fff6d0'); cg.addColorStop(.4, A); cg.addColorStop(1, 'rgba(255,120,0,0)'); capX.fillStyle = cg; capX.beginPath(); capX.arc(64, 64, 30, 0, 6.29); capX.fill(); }
        capX.strokeStyle = emi ? A : '#2a303c'; capX.lineWidth = 3; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; capX.beginPath(); capX.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); capX.lineTo(64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30); capX.stroke(); }
        capWarp(x); break; }
      case 'hscales': {   // «Охотник на боссов»: crimson scales edged with gold, three gold claw marks of the hunt on top
        grad('#8a1424', C, '#1a0206');
        for (let row = -1; row < 11; row++) for (let col = 0; col < 17; col++) { const cx = col * 16 + (row % 2 ? 8 : 0), cy = row * 12, sg = x.createRadialGradient(cx - 2, cy + 1, 1, cx, cy + 3, 11);
          sg.addColorStop(0, '#e03a50'); sg.addColorStop(.6, '#7a0a1a'); sg.addColorStop(1, '#2a0208'); x.fillStyle = sg; x.beginPath(); x.arc(cx, cy + 3, 9.5, 0, Math.PI); x.closePath(); x.fill();
          x.strokeStyle = A; x.globalAlpha = .85; x.lineWidth = 1.1; x.beginPath(); x.arc(cx, cy + 3, 9.5, .15, Math.PI - .15); x.stroke(); x.globalAlpha = 1; }
        capX.clearRect(0, 0, 128, 128); capX.lineCap = 'round';
        [-1, 0, 1].forEach(k => { capX.beginPath(); capX.moveTo(36 + k * 22, 14); capX.quadraticCurveTo(66 + k * 16, 64, 40 + k * 24, 114);
          [[11, '#1a0206'], [5, A], [1.4, '#fff6c0']].forEach(([w, c]) => { capX.strokeStyle = c; capX.lineWidth = w; capX.stroke(); }); });
        capX.lineCap = 'butt'; capWarp(x); break; }
      case 'stem': {   // «Мухомор»: the drop is the stem — creamy fibres and a lacy skirt under the cap
        grad('#fffaf0', C, '#d6c4a0');
        for (let i = 0; i < W; i += 3) { x.fillStyle = `rgba(150,120,80,${.04 + r() * .08})`; x.fillRect(i, 0, 1, H); }
        { const sy = H * .53; x.fillStyle = '#fffdf6'; x.beginPath(); x.moveTo(0, sy - 5); for (let i = 0; i <= W; i += 8) { x.lineTo(i + 4, sy + 8); x.lineTo(i + 8, sy + 3); } x.lineTo(W, sy - 5); x.closePath(); x.fill();
          x.strokeStyle = 'rgba(150,120,80,.5)'; x.lineWidth = 1; x.stroke(); for (let i = 0; i < W; i += 8) line([[i + 4, sy - 3], [i + 4, sy + 7]], .7, '#c8b48a', .6); }
        for (let i = 0; i < 16; i++) dot(r() * W, H * .76 + r() * H * .22, 2 + r() * 2, '#bca878', .35);
        break; }
      case 'frost2': {   // «Морозец»: frost ferns over deep ice, a big frost star on top
        grad('#4aa6dc', C, '#04203e');
        const fern = (ctx, px, py, a, len, d, w) => { if (d > 3 || len < 3) return; const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
          for (let k = 1; k <= 3; k++) { const bx = px + Math.cos(a) * len * k / 4, by = py + Math.sin(a) * len * k / 4; fern(ctx, bx, by, a - .9, len * .38, d + 1, w * .7); fern(ctx, bx, by, a + .9, len * .38, d + 1, w * .7); } };
        x.globalAlpha = .8; for (let k = 0; k < 13; k++) fern(x, r() * W, r() * H, r() * Math.PI * 2, 20 + r() * 18, 0, 2.2); x.globalAlpha = 1;
        for (let i = 0; i < 70; i++) dot(r() * W, r() * H, r() < .1 ? 1.8 : .8, '#ffffff', .8);
        { const hz = x.createLinearGradient(0, H * .55, 0, H); hz.addColorStop(0, 'rgba(220,245,255,0)'); hz.addColorStop(1, 'rgba(220,245,255,.35)'); x.fillStyle = hz; x.fillRect(0, H * .55, W, H * .45); }
        capX.clearRect(0, 0, 128, 128); for (let k = 0; k < 6; k++) fern(capX, 64, 64, k * Math.PI / 3, 50, 0, 3.4); capWarp(x); break; }
      case 'sun2': {   // «Сверхновая»: a hot star — boiling granules, dark spots, arcs of flares; the white-hot core on top
        grad('#fff3a0', C, '#b02200');
        for (let i = 0; i < 460; i++) { const px = r() * W, py = r() * H, rr = 2 + r() * 3.5, gg = x.createRadialGradient(px, py, 0, px, py, rr); gg.addColorStop(0, 'rgba(255,250,200,.5)'); gg.addColorStop(1, 'rgba(255,120,0,0)'); x.fillStyle = gg; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
        for (let i = 0; i < 6; i++) { const px = r() * W, py = 50 + r() * 60; dot(px, py, 4.5 + r() * 3, '#8a1a00', .5); dot(px, py, 2 + r() * 1.5, '#3a0800', .85); }
        x.shadowColor = '#fff3a0'; x.shadowBlur = 6; for (let i = 0; i < 8; i++) { const px = r() * W, py = 24 + r() * 96, w = 14 + r() * 22; x.strokeStyle = i % 2 ? '#ffffff' : '#ffe08a'; x.globalAlpha = .85; x.lineWidth = 2.2;
          x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + w * .15, py - 15, px + w * .85, py - 15, px + w, py); x.stroke(); } x.shadowBlur = 0; x.globalAlpha = 1;
        capX.clearRect(0, 0, 128, 128); { const cg = capX.createRadialGradient(64, 64, 0, 64, 64, 60); cg.addColorStop(0, '#ffffff'); cg.addColorStop(.25, 'rgba(255,250,210,.95)'); cg.addColorStop(.6, 'rgba(255,200,80,.5)'); cg.addColorStop(1, 'rgba(255,140,0,0)'); capX.fillStyle = cg; capX.fillRect(0, 0, 128, 128); }
        capWarp(x); break; }
      case 'glitch2': {   // «Глитч»: a broken screen — torn RGB slices, dead pixels in blocks, colour bars on top
        if (!emi) { grad('#16162e', C, '#020208'); for (let j = 0; j < H; j += 3) { x.fillStyle = 'rgba(255,255,255,.045)'; x.fillRect(0, j, W, 1); } }
        for (let k = 0; k < 15; k++) { const y = r() * H, h = 2 + r() * 9, px = r() * W, w = 20 + r() * 80; [['#ff2d55', -3], ['#22e6ff', 3]].forEach(([col, d]) => { x.fillStyle = col; x.globalAlpha = emi ? .85 : .7; x.fillRect(px + d, y, w, h); }); x.fillStyle = '#ffffff'; x.globalAlpha = emi ? .6 : .45; x.fillRect(px, y + h * .4, w, 1); }
        for (let k = 0; k < 13; k++) { const bx = Math.floor(r() * 32) * 8, by = Math.floor(r() * 16) * 8; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (r() < .55) { x.fillStyle = ['#ffffff', A, '#22e6ff', '#3dff6e'][(i + j + k) % 4]; x.globalAlpha = emi ? 1 : .85; x.fillRect(bx + i * 2, by + j * 2, 2, 2); } }
        x.globalAlpha = 1;
        capX.clearRect(0, 0, 128, 128); capX.save(); capX.beginPath(); capX.arc(64, 64, 40, 0, 6.29); capX.clip();
        ['#ffffff', '#ffd23f', '#22e6ff', '#3dff6e', '#ff4fd8', '#ff2d55', '#2a4dff'].forEach((c, k) => { capX.fillStyle = c; capX.globalAlpha = emi ? .9 : .8; capX.fillRect(24 + k * 11.5, 24, 11.6, 80); });
        capX.globalAlpha = 1; capX.drawImage(capCv, 0, 58, 128, 10, 14, 58, 128, 10); capX.fillStyle = '#05050f'; capX.fillRect(0, 84, 128, 6); capX.restore(); capWarp(x); break; }
      case 'notebook': {   // «Ученик»: a page of a squared exercise book — formulas, doodles and a red «5»
        x.fillStyle = '#e9f1fb'; x.fillRect(0, 0, W, H);
        x.strokeStyle = '#86aee8'; x.lineWidth = .9; x.beginPath(); for (let i = 0; i <= W; i += 8) { x.moveTo(i + .5, 0); x.lineTo(i + .5, H); } for (let j = 0; j <= H; j += 8) { x.moveTo(0, j + .5); x.lineTo(W, j + .5); } x.stroke();
        x.strokeStyle = '#ff6a7a'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(228.5, 0); x.lineTo(228.5, H); x.stroke();
        x.fillStyle = A; x.textBaseline = 'middle'; x.font = 'italic bold 13px Georgia, serif';
        [['a²+b²=c²', 20, 78], ['E=mc²', 118, 66], ['π≈3,14', 172, 96], ['x+5=7', 6, 104], ['√9=3', 132, 112], ['2·2=4', 196, 70], ['S=πr²', 66, 118], ['y=kx+b', 90, 92]].forEach(([tx, px, py]) => x.fillText(tx, px, py));
        x.strokeStyle = A; x.lineWidth = 1.4; x.beginPath(); x.moveTo(236, 84); x.lineTo(240, 89); x.lineTo(248, 78); x.stroke();
        x.beginPath(); for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 3 : 7; x.lineTo(104 + Math.cos(a) * rr, 94 + Math.sin(a) * rr); } x.stroke();
        x.strokeStyle = '#e8202e'; x.lineWidth = 2; x.beginPath(); x.ellipse(150, 84, 11, 10, 0, 0, 6.29); x.stroke(); x.fillStyle = '#e8202e'; x.font = 'bold 16px Georgia, serif'; x.fillText('5', 145, 85);
        break; }
      case 'sunset2': { const hz = H * .6, sky = x.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, s.c2 || '#3a0a5a'); sky.addColorStop(.55, A); sky.addColorStop(1, C); x.fillStyle = sky; x.fillRect(0, 0, W, hz);
        const sea = x.createLinearGradient(0, hz, 0, H); sea.addColorStop(0, '#4a86b8'); sea.addColorStop(.35, '#24497e'); sea.addColorStop(1, '#0b1638'); x.fillStyle = sea; x.fillRect(0, hz, W, H - hz);
        [64, 192].forEach(cx => { const sg = x.createRadialGradient(cx, hz, 6, cx, hz, 58); sg.addColorStop(0, 'rgba(255,246,190,.85)'); sg.addColorStop(1, 'rgba(255,150,90,0)'); x.fillStyle = sg; x.fillRect(cx - 58, hz - 58, 116, 58);
          x.save(); x.beginPath(); x.rect(0, 0, W, hz); x.clip(); const dg = x.createLinearGradient(0, hz - 26, 0, hz); dg.addColorStop(0, '#fffde8'); dg.addColorStop(.55, '#ffd84a'); dg.addColorStop(1, '#ff6a1a'); x.fillStyle = dg; x.beginPath(); x.arc(cx, hz + 4, 26, 0, 6.29); x.fill(); x.restore();
          for (let j = 0; j < 6; j++) { x.fillStyle = '#ffe9a0'; x.globalAlpha = .9 - j * .1; x.fillRect(cx - 24 + j * 3.5, hz + 3 + j * 6, 48 - j * 7, 2.4); } x.globalAlpha = 1; });
        for (let j = 0; j < 40; j++) { const yy = hz + 4 + r() * (H - hz - 6); x.fillStyle = '#ffc89a'; x.globalAlpha = .25 + r() * .3; x.fillRect(r() * W, yy, 4 + r() * 10, 1); } x.globalAlpha = 1;
        [[hz - 34, 8, .8], [hz - 19, 6, .9], [hz - 48, 5, .55]].forEach(([cy, hh, al], k) => { for (let i = -30; i < W; i += 64 + k * 18) { const w2 = 46 + r() * 50, ox = i + r() * 26; if (ox > 10 && ox < 118 && cy > hz - 40) continue;   // 2.9: no cloud across the face
          x.globalAlpha = al; x.fillStyle = '#c0587a'; x.beginPath(); x.ellipse(ox, cy, w2 / 2, hh / 2, 0, 0, 6.29); x.fill(); x.fillStyle = '#ffd0b0'; x.globalAlpha = al * .85; x.fillRect(ox - w2 * .38, cy + hh * .32, w2 * .76, 1.4); } }); x.globalAlpha = 1;
        break; }
      case 'pcb': { if (!emi) { grad('#178a44', C); for (let i = 0; i < W; i += 6) { x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(i, 0, 1, H); } }   // a green board: gold traces, chips, blinking LEDs
        for (let k = 0; k < 34; k++) { let px = Math.round(r() * 32) * 8, py = Math.round(r() * 16) * 8; const pts = [[px, py]]; for (let i = 0; i < 4; i++) { if (r() < .5) px += (r() < .5 ? -1 : 1) * 8 * (1 + Math.floor(r() * 4)); else py += (r() < .5 ? -1 : 1) * 8 * (1 + Math.floor(r() * 3)); pts.push([px, py]); }
          line(pts, 2, emi ? '#4a3808' : A, 1); if (!emi) { dot(pts[0][0], pts[0][1], 3, A); dot(px, py, 3.2, A); dot(px, py, 1.3, '#0a3a1a'); } }
        if (!emi) [[34, 26, 32, 22], [116, 62, 40, 30], [198, 20, 26, 26], [64, 96, 24, 16], [214, 88, 30, 20]].forEach(([cx, cy, w2, h2]) => { x.fillStyle = '#d0d0d0'; for (let i = 3; i < w2; i += 5) { x.fillRect(cx + i - 1, cy - 3, 2, 3); x.fillRect(cx + i - 1, cy + h2, 2, 3); }
          x.fillStyle = '#15151b'; x.fillRect(cx, cy, w2, h2); x.fillStyle = '#2c2c36'; x.fillRect(cx + 2, cy + 2, w2 - 4, 3); dot(cx + 4, cy + h2 - 4, 1.4, '#666'); });
        [['#ff2d55', 18, 60], ['#3dff6e', 100, 18], ['#22e6ff', 170, 62], ['#ffd23f', 244, 52], ['#ff2d55', 150, 112], ['#3dff6e', 28, 114], ['#22e6ff', 86, 52]].forEach(([col, lx, ly]) => {
          if (emi) { const lg = x.createRadialGradient(lx, ly, 0, lx, ly, 10); lg.addColorStop(0, col); lg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = lg; x.fillRect(lx - 10, ly - 10, 20, 20); } dot(lx, ly, 3, col); dot(lx - 1, ly - 1, 1, '#ffffff', .9); });
        break; }
      case 'tiger2': { if (!emi) grad('#2a0636', '#3a0a4a', '#12001c');   // a dark body, eight neon tiger stripes from top to bottom with forked branches
        for (let i = 0; i < 8; i++) { const cx = i * 32 + 4 + r() * 10, ph = r() * 6, wMax = 6 + r() * 3, L = [], R = [];
          for (let j = 0; j <= 16; j++) { const y = j / 16 * H, k = Math.sin(j / 16 * Math.PI), xx = cx + Math.sin(j * .55 + ph) * 7; L.push([xx - wMax * k, y]); R.push([xx + wMax * k, y]); }
          x.fillStyle = A; x.beginPath(); L.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); R.reverse().forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fill();
          [.3, .62].forEach((u, k) => { const by = u * H, bx = cx + Math.sin(u * 16 * .55 + ph) * 7, sd = k ? -1 : 1; x.beginPath(); x.moveTo(bx, by - 4); x.quadraticCurveTo(bx + sd * 10, by, bx + sd * 17, by + 9); x.lineTo(bx + sd * 4, by + 5); x.closePath(); x.fill(); }); }
        if (!emi) for (let i = 0; i < 30; i++) dot(r() * W, r() * H, .8, '#ffd1f4', .35);
        break; }
      case 'scales2': for (let row = -1; row < 11; row++) for (let col = 0; col < 17; col++) {   // big overlapping scales in greys, the chameleon colour tints them
          const cx = col * 16 + (row % 2 ? 8 : 0), cy = row * 12, sg = x.createRadialGradient(cx - 3, cy + 2, 1, cx, cy + 4, 11); sg.addColorStop(0, '#d4d4d4'); sg.addColorStop(.45, '#787878'); sg.addColorStop(1, '#121212');
          x.fillStyle = sg; x.beginPath(); x.arc(cx, cy + 3, 9.5, 0, Math.PI); x.closePath(); x.fill(); x.strokeStyle = 'rgba(20,20,20,.7)'; x.lineWidth = 1.3; x.beginPath(); x.arc(cx, cy + 3, 9.5, 0, Math.PI); x.stroke(); } break;
      case 'meteors2': { if (!emi) { grad('#0a0a3a', C, '#050418'); for (let i = 0; i < 90; i++) dot(r() * W, r() * H, r() < .1 ? 1.4 : .7, '#ffffff', .3 + r() * .6); }   // bright meteors with long tails
        x.lineCap = 'round'; for (let i = 0; i < (s.mcount || 11); i++) { const px = r() * W, py = 12 + r() * (H - 24), len = (s.mcount ? 34 : 50) + r() * 40, dy = len * .32, g2 = x.createLinearGradient(px, py, px - len, py - dy); g2.addColorStop(0, '#ffffff'); g2.addColorStop(.25, A); g2.addColorStop(1, 'rgba(0,0,0,0)');
          x.strokeStyle = g2; x.lineWidth = 3.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px - len, py - dy); x.stroke(); x.strokeStyle = '#ffffff'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px - len * .45, py - dy * .45); x.stroke();
          const hg = x.createRadialGradient(px, py, 0, px, py, 8); hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = hg; x.fillRect(px - 8, py - 8, 16, 16); }
        x.lineCap = 'butt';
        if (s.mcount) { capX.clearRect(0, 0, 128, 128); capX.lineCap = 'round'; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283 + r() * .3, r0 = 10 + r() * 26, r1 = r0 + 14 + r() * 18, g3 = capX.createLinearGradient(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1, 64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0);   // 2.9: the shower's radiant on top
          g3.addColorStop(0, '#ffffff'); g3.addColorStop(.3, A); g3.addColorStop(1, 'rgba(0,0,0,0)'); capX.strokeStyle = g3; capX.lineWidth = 3; capX.beginPath(); capX.moveTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); capX.lineTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); capX.stroke(); }
          capX.lineCap = 'butt'; capWarp(x); }
        break; }
      case 'synth2': { const hz = H * .56, sky = x.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#12002e'); sky.addColorStop(.6, '#5a0a6e'); sky.addColorStop(1, C); x.fillStyle = sky; x.fillRect(0, 0, W, hz);   // a retro sun with stripes, a neon grid below
        x.fillStyle = '#0c0020'; x.fillRect(0, hz, W, H - hz);
        const sun = (ctx, cx, cy, rr, clipY) => { ctx.save(); if (clipY) { ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip(); } ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 6.29);
          const sg = ctx.createLinearGradient(0, cy - rr, 0, cy + rr); sg.addColorStop(0, '#fff36a'); sg.addColorStop(.5, '#ff9a3d'); sg.addColorStop(1, '#ff2d8a'); ctx.fillStyle = sg; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0; ctx.clip();
          ctx.fillStyle = '#2a0640'; for (let j = 0; j < 6; j++) ctx.fillRect(cx - rr, cy + rr * (.05 + j * .16), rr * 2, (1.2 + j * .9) * rr / 26); ctx.restore(); };
        [0, 128, 256].forEach(cx => sun(x, cx, hz - 4, 26, hz));
        x.strokeStyle = A; x.lineWidth = 1.5; x.shadowColor = A; x.shadowBlur = 4; for (let i = 0; i <= W; i += 16) { x.beginPath(); x.moveTo(i, hz); x.lineTo(i, H); x.stroke(); }
        for (let j = 0; j < 7; j++) { const yy = hz + 2 + j * j * 1.4 + j * 2; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); } x.shadowBlur = 0;
        capX.clearRect(0, 0, 128, 128); sun(capX, 64, 64, 48); capWarp(x); break; }
      case 'holo2': { grad(C, A); for (let j = 0; j < H; j += 3) { const big = j % 24 < 3; x.fillStyle = '#ffffff'; x.globalAlpha = big ? .95 : j % 6 ? .1 : .35; x.fillRect(0, j, W, big ? 3.4 : 1.2); if (j % 24 === 12) { x.fillStyle = '#000000'; x.globalAlpha = .28; x.fillRect(0, j, W, 6); } }   // scan bands of a hologram
        for (let k = 0; k < 9; k++) { x.globalAlpha = .55; x.fillStyle = k % 2 ? '#ffffff' : A; x.fillRect(r() * W, r() * H, 20 + r() * 60, 1.6); } x.globalAlpha = 1; break; }
      case 'medal': { grad('#f6f8fc', C, '#7a8498'); for (let j = 0; j < H; j += 2) { x.fillStyle = j % 4 ? 'rgba(255,255,255,.14)' : 'rgba(90,100,120,.12)'; x.fillRect(0, j, W, 1); }   // brushed silver, a laurel wreath and a star engraved
        const face = (ctx, cx, cy, R) => { ctx.strokeStyle = '#5a6478'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.29); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, 6.29); ctx.stroke(); ctx.strokeStyle = '#6a7488'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R - 6, 0, 6.29); ctx.stroke();
          [-1, 1].forEach(sd => { for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + sd * (.4 + i * .29), lx = cx + Math.cos(a) * (R - 13), ly = cy + Math.sin(a) * (R - 13); ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + sd * .9);
            ctx.fillStyle = i % 2 ? '#6a7488' : '#545e72'; ctx.beginPath(); ctx.ellipse(0, 0, R * .065, R * .14, 0, 0, 6.29); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.ellipse(-1, -1, R * .02, R * .09, 0, 0, 6.29); ctx.fill(); ctx.restore(); } });
          ctx.fillStyle = A; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * .17 : R * .4; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke(); };
        face(x, 0, 80, 32); face(x, 128, 80, 32); face(x, 256, 80, 32); capX.clearRect(0, 0, 128, 128); face(capX, 64, 64, 58); capWarp(x); break; }
      case 'feathers': { grad('#ffd23f', C, '#6a0a00'); for (let row = 0; row < 10; row++) for (let col = 0; col < 14; col++) { const cx = col * 20 + (row % 2) * 10, cy = row * 14 - 6;   // fire feathers, layered
          const fg = x.createLinearGradient(cx, cy, cx, cy + 24); fg.addColorStop(0, '#fff0a0'); fg.addColorStop(.45, '#ff8a1a'); fg.addColorStop(1, '#b01800'); x.fillStyle = fg;
          x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + 11, cy + 10, cx, cy + 25); x.quadraticCurveTo(cx - 11, cy + 10, cx, cy); x.fill(); line([[cx, cy + 3], [cx, cy + 21]], .8, '#fff3b0', .75); } break; }
      case 'chest': { grad('#9a6a32', C, '#3a1e08'); for (let j = 0; j < H; j += 14) { x.fillStyle = 'rgba(40,20,5,.55)'; x.fillRect(0, j, W, 2); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(255,220,160,.09)'; x.fillRect(r() * W, j + 3 + r() * 9, 10 + r() * 30, 1); } }   // a wooden chest with gold bands
        [[0, 9], [H * .45, 11], [H - 10, 10]].forEach(([y, h2]) => { const bg2 = x.createLinearGradient(0, y, 0, y + h2); bg2.addColorStop(0, '#ffe08a'); bg2.addColorStop(.5, A); bg2.addColorStop(1, '#7a4a00'); x.fillStyle = bg2; x.fillRect(0, y, W, h2); for (let i = 6; i < W; i += 18) dot(i, y + h2 / 2, 1.8, '#fff3c0'); });
        for (let i = 0; i < W; i += 64) { const bg3 = x.createLinearGradient(i + 26, 0, i + 38, 0); bg3.addColorStop(0, '#7a4a00'); bg3.addColorStop(.5, A); bg3.addColorStop(1, '#7a4a00'); x.fillStyle = bg3; x.fillRect(i + 26, 0, 12, H); }
        break; }
      case 'brass2': { grad('#fff0c0', C, A); for (let i = 0; i < W; i += 32) { x.fillStyle = '#7a4a12'; x.globalAlpha = .45; x.fillRect(i, 0, 2, H); x.globalAlpha = 1; }   // brass plates with rivets
        for (let j = 12; j < H; j += 26) { x.fillStyle = '#7a4a12'; x.globalAlpha = .35; x.fillRect(0, j + 10, W, 1.5); x.globalAlpha = 1;
          for (let i = 6; i < W; i += 16) { const rg = x.createRadialGradient(i - 1, j - 1, .5, i, j, 3.6); rg.addColorStop(0, '#fff6d8'); rg.addColorStop(.6, '#c98a3a'); rg.addColorStop(1, '#5a3008'); x.fillStyle = rg; x.beginPath(); x.arc(i, j, 3.4, 0, 6.29); x.fill(); } }
        break; }
      case 'live': liveDraw(x, s, 0); break;
      case 'laurel': grad(C, A); for (let i = 0; i < W; i += 12) { x.fillStyle = '#fff6c8'; x.globalAlpha = .6; x.beginPath(); x.ellipse(i, 64 + Math.sin(i / 20) * 20, 4, 8, .6, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1; break;
    }
    if (s.pattern2 === 'stars') for (let i = 0; i < 60; i++) dot(r() * W, r() * H, r() < .1 ? 1.8 : .8, '#ffffff', .4 + r() * .6);
  }
  // ---- 2.3 «Хронос» live skins: the dial / spring / moon are drawn flat, then wrapped onto the top cap of the sphere
  // (the camera looks from above and the drop turns to its heading, so the cap is the part that is always seen)
  const capCv = document.createElement('canvas'); capCv.width = capCv.height = 128; const capX = capCv.getContext('2d');
  const CAP_RAD = 1.15;   // the cap reaches 66° down from the top
  let capMap = null;
  function capWarp(x) {   // copies capCv onto the top rows of the 256×128 texture (polar → equirectangular)
    const rows = Math.ceil(CAP_RAD / Math.PI * 128), src = capX.getImageData(0, 0, 128, 128).data, img = x.getImageData(0, 0, 256, rows), d = img.data;
    if (!capMap) { capMap = new Int32Array(256 * rows); for (let y = 0; y < rows; y++) { const rr = (y + .5) / 128 * Math.PI / CAP_RAD * 64; for (let u = 0; u < 256; u++) { const a = (u + .5) / 256 * Math.PI * 2, fx = Math.round(64 + Math.cos(a) * rr), fy = Math.round(64 + Math.sin(a) * rr); capMap[y * 256 + u] = fx >= 0 && fx < 128 && fy >= 0 && fy < 128 ? (fy * 128 + fx) * 4 : -1; } } }
    for (let i = 0; i < capMap.length; i++) { const k = capMap[i]; if (k < 0) continue; const al = src[k + 3] / 255; if (!al) continue; const o = i * 4; d[o] = d[o] * (1 - al) + src[k] * al; d[o + 1] = d[o + 1] * (1 - al) + src[k + 1] * al; d[o + 2] = d[o + 2] * (1 - al) + src[k + 2] * al; }
    x.putImageData(img, 0, 0);
  }
  const liveState = {};
  function liveDraw(x, s, t) {
    const W = 256, H = 128, c = capX, A = s.accent, C = s.color;
    const gear = (cx, cy, r, n, rot) => { x.beginPath(); for (let i = 0; i <= n * 4; i++) { const a = rot + i / (n * 4) * Math.PI * 2, rr = (i % 4 < 2) ? r : r * .82; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.stroke(); x.beginPath(); x.arc(cx, cy, r * .45, 0, 6.29); x.stroke(); };
    const cgear = (cx, cy, r, n, rot) => { c.beginPath(); for (let i = 0; i <= n * 4; i++) { const a = rot + i / (n * 4) * Math.PI * 2, rr = (i % 4 < 2) ? r : r * .82; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.stroke(); c.beginPath(); c.arc(cx, cy, r * .45, 0, 6.29); c.stroke(); };
    const g = x.createLinearGradient(0, 0, 0, H);
    c.clearRect(0, 0, 128, 128);
    switch (s.live) {
      case 'aquarium': {   // 2.8 «Аквариум»: fish swim round the glass, seaweed sways at the bottom, light ripples down
        g.addColorStop(0, '#8fe6ff'); g.addColorStop(.5, C); g.addColorStop(1, '#062a6e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) { const lx = (i * 47 + t * 6) % W; x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx + 14, 0); x.lineTo(lx + 40, H); x.lineTo(lx + 22, H); x.fill(); }
        x.fillStyle = '#e8c88a'; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 16) x.lineTo(i, H - 9 - Math.sin(i * .07) * 4); x.lineTo(W, H); x.fill();
        x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const bx = i * 29 + 6; x.strokeStyle = i % 3 ? '#1fbf5a' : '#3dff8a'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(bx, H - 7); for (let k = 1; k <= 6; k++) x.lineTo(bx + Math.sin(t * 1.6 + i + k * .7) * k * 1.3, H - 7 - k * 7); x.stroke(); } x.lineCap = 'butt';
        const fish = (fx, fy, sz, col, dir) => { x.save(); x.translate(fx, fy); x.scale(dir, 1); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, sz, sz * .55, 0, 0, 6.29); x.fill();
          x.beginPath(); x.moveTo(-sz * .8, 0); x.lineTo(-sz * 1.6, -sz * .6 + Math.sin(t * 9) * sz * .15); x.lineTo(-sz * 1.6, sz * .6 + Math.sin(t * 9) * sz * .15); x.closePath(); x.fill();
          x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-sz * .2, -sz * .5, sz * .18, sz); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(sz * .45, -sz * .12, sz * .17, 0, 6.29); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(sz * .5, -sz * .12, sz * .08, 0, 6.29); x.fill(); x.restore(); };
        [[.05, 60, 15, '#ff9a3d', 1], [.035, 86, 12, '#ffd23f', -1], [.06, 40, 11, '#ff4fd8', 1], [.045, 100, 13, '#ff6a3d', -1]].forEach(([sp, fy, sz, col, d], i) => { const fx = ((((d > 0 ? t * sp : -t * sp) + i * .27) % 1) + 1) % 1 * W, fyy = fy + Math.sin(t * 2 + i) * 4;
          fish(fx, fyy, sz, col, d); if (fx > W - 24) fish(fx - W, fyy, sz, col, d); if (fx < 24) fish(fx + W, fyy, sz, col, d); });
        for (let i = 0; i < 10; i++) { const p = (t * .25 + i * .1) % 1; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.beginPath(); x.arc((i * 61) % W + Math.sin(t * 3 + i) * 2, H - 12 - p * (H - 12), 1.5 + p * 2, 0, 6.29); x.stroke(); }
        break;
      }
      case 'engrave': {   // dark bronze, glowing engraved gears turning all over
        g.addColorStop(0, '#5a3010'); g.addColorStop(1, '#1e0c04'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.strokeStyle = A; x.lineWidth = 1.4; x.shadowColor = A; x.shadowBlur = 4;
        [[30, 80, 20, 12, 1], [96, 92, 14, 9, -1.4], [150, 74, 22, 13, .8], [212, 96, 16, 10, -1.1], [250, 70, 12, 8, 1.5], [62, 112, 9, 7, 2]].forEach(([gx, gy, r, n, sp]) => gear(gx, gy, r, n, t * sp * .5));
        x.shadowBlur = 0;
        c.strokeStyle = A; c.lineWidth = 2; c.shadowColor = A; c.shadowBlur = 5; cgear(64, 64, 34, 16, t * .25); cgear(64, 64, 16, 10, -t * .6); cgear(28, 30, 14, 9, -t * .55); cgear(100, 98, 12, 8, t * .7); c.shadowBlur = 0; break;
      }
      case 'watch': {   // gold case, a white dial with hands on top
        g.addColorStop(0, '#fff0c0'); g.addColorStop(.5, C); g.addColorStop(1, A); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(122,74,18,.45)'; x.lineWidth = 1; for (let i = 0; i < W; i += 8) { x.beginPath(); x.moveTo(i, 60); x.lineTo(i + 4, H); x.stroke(); }
        c.fillStyle = '#7a4a12'; c.beginPath(); c.arc(64, 64, 63, 0, 6.29); c.fill(); c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(64, 64, 59, 0, 6.29); c.fill();
        c.fillStyle = '#fff8e6'; c.beginPath(); c.arc(64, 64, 54, 0, 6.29); c.fill();
        c.strokeStyle = '#2a1a08'; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 49 : 44; c.lineWidth = i % 5 ? 1 : 2.6; c.beginPath(); c.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); c.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); c.stroke(); }
        const hand = (a, len, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(64 - Math.cos(a) * 6, 64 - Math.sin(a) * 6); c.lineTo(64 + Math.cos(a) * len, 64 + Math.sin(a) * len); c.stroke(); };
        hand(t / 40 * Math.PI * 2, 28, 4.5, '#2a1a08'); hand(t / 8 * Math.PI * 2, 40, 3, '#2a1a08'); hand(t * Math.PI / 3, 46, 1.4, '#ff3d6e');
        c.fillStyle = '#2a1a08'; c.beginPath(); c.arc(64, 64, 4, 0, 6.29); c.fill();
        // 2.8: the same dial, big, on the front and the back of the body (it was only on the top, so the wardrobe showed a plain cream ball)
        [0, 128, 256].forEach(cx => { const cy = 84, R = 34; x.fillStyle = '#7a4a12'; x.beginPath(); x.ellipse(cx, cy, R + 4, R * .9 + 4, 0, 0, 6.29); x.fill(); x.fillStyle = '#ffd27a'; x.beginPath(); x.ellipse(cx, cy, R + 1.5, R * .9 + 1.5, 0, 0, 6.29); x.fill();
          x.fillStyle = '#fff8e6'; x.beginPath(); x.ellipse(cx, cy, R, R * .9, 0, 0, 6.29); x.fill(); x.strokeStyle = '#2a1a08';
          for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = i % 3 ? 1.2 : 2.6; x.beginPath(); x.moveTo(cx + Math.cos(a) * R * .78, cy + Math.sin(a) * R * .7); x.lineTo(cx + Math.cos(a) * R * .93, cy + Math.sin(a) * R * .84); x.stroke(); }
          const bh = (a, len, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len * .9); x.stroke(); x.lineCap = 'butt'; };
          bh(t / 40 * Math.PI * 2, R * .5, 3.4, '#2a1a08'); bh(t / 8 * Math.PI * 2, R * .75, 2.2, '#2a1a08'); bh(t * Math.PI / 3, R * .85, 1, '#ff3d6e'); x.fillStyle = '#2a1a08'; x.beginPath(); x.arc(cx, cy, 2.6, 0, 6.29); x.fill(); });
        break;
      }
      case 'spring': {   // a glowing clock spring pulses, a hand runs along it
        g.addColorStop(0, '#2a1a50'); g.addColorStop(1, '#06030f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(34,230,255,' + (.2 + .3 * Math.abs(Math.sin(t * 2 + i))) + ')'; x.fillRect((i * 53) % W, 50 + (i * 29) % 78, 1.6, 1.6); }
        const k = .55 + .45 * Math.sin(t * 3); c.strokeStyle = `rgba(34,230,255,${.5 + .5 * k})`; c.lineWidth = 2.6; c.shadowColor = A; c.shadowBlur = 6 + 6 * k;
        c.beginPath(); for (let a = 0; a < 5.5 * Math.PI * 2; a += .12) { const r = 3 + a * 1.75; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.stroke(); c.shadowBlur = 0;
        const p = (Math.floor(t) * .055) % 1, a = p * 5.5 * Math.PI * 2, r = 3 + a * 1.75;   // 2.7: the hand steps once a second, like a real clock
        c.fillStyle = '#ffffff'; c.shadowColor = '#ffffff'; c.shadowBlur = 10; c.beginPath(); c.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 3.4, 0, 6.29); c.fill(); c.shadowBlur = 0;
        c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(64, 64, 4, 0, 6.29); c.fill();
        // 2.7: the same spring on the front and the back of the body — the wardrobe sees the drop from the front, the arena from above
        [64, 192].forEach(cx => { x.strokeStyle = `rgba(34,230,255,${.5 + .5 * k})`; x.lineWidth = 2; x.shadowColor = A; x.shadowBlur = 5 + 5 * k; x.beginPath();
          for (let aa = 0; aa < 4.2 * Math.PI * 2; aa += .14) { const rr = 2 + aa * 1.25; x.lineTo(cx + Math.cos(aa) * rr * 1.25, 74 + Math.sin(aa) * rr * .8); } x.stroke(); x.shadowBlur = 0;
          const q = (Math.floor(t) * .055) % 1, qa = q * 4.2 * Math.PI * 2, qr = 2 + qa * 1.25; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx + Math.cos(qa) * qr * 1.25, 74 + Math.sin(qa) * qr * .8, 2.6, 0, 6.29); x.fill(); });
        break;
      }
      case 'jack': {   // 2.7 «Тыквенный король»: ribbed pumpkin, a carved grin glowing with a candle that flickers, embers rising; the cap — candle light under the crown
        const fl = .72 + .18 * Math.sin(t * 13) * Math.sin(t * 7.3) + .1 * Math.sin(t * 29);
        g.addColorStop(0, '#ffb347'); g.addColorStop(.55, C); g.addColorStop(1, '#5a1e00'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (let i = 0; i < W; i += 21) { const rg = x.createLinearGradient(i, 0, i + 21, 0); rg.addColorStop(0, 'rgba(90,30,0,.55)'); rg.addColorStop(.5, 'rgba(255,200,120,.12)'); rg.addColorStop(1, 'rgba(90,30,0,.55)'); x.fillStyle = rg; x.fillRect(i, 0, 21, H); }
        x.shadowColor = '#ffd23f'; x.shadowBlur = 10 * fl;
        [64, 192].forEach(cx => { x.fillStyle = `rgba(255,${190 + 50 * fl | 0},60,${.75 + .25 * fl})`;
          x.beginPath(); x.moveTo(cx - 34, 84); for (let i = 0; i <= 8; i++) x.lineTo(cx - 34 + i * 8.5, i % 2 ? 98 : 90); for (let i = 8; i >= 0; i--) x.lineTo(cx - 34 + i * 8.5, i % 2 ? 104 : 110); x.closePath(); x.fill();
          [[-18, 1], [18, -1]].forEach(([dx, sg]) => { x.beginPath(); x.moveTo(cx + dx - 9, 74); x.lineTo(cx + dx + 9, 74); x.lineTo(cx + dx + sg * 3, 60); x.closePath(); x.fill(); }); });
        x.shadowBlur = 0;
        for (let i = 0; i < 26; i++) { const p = ((t * .35 + i * .137) % 1), ex = (i * 47) % W + Math.sin(t * 2 + i) * 4; x.globalAlpha = (1 - p) * .9; x.fillStyle = i % 3 ? '#ffb347' : '#fff3b0'; x.fillRect(ex, H - p * 120, 2, 2); } x.globalAlpha = 1;
        const cg = c.createRadialGradient(64, 64, 2, 64, 64, 62); cg.addColorStop(0, `rgba(255,240,170,${.9 * fl})`); cg.addColorStop(.35, `rgba(255,160,40,${.55 * fl})`); cg.addColorStop(1, 'rgba(255,120,0,0)'); c.fillStyle = cg; c.fillRect(0, 0, 128, 128);
        c.strokeStyle = 'rgba(90,30,0,.6)'; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const aa = i / 12 * 6.283; c.beginPath(); c.moveTo(64 + Math.cos(aa) * 18, 64 + Math.sin(aa) * 18); c.lineTo(64 + Math.cos(aa) * 63, 64 + Math.sin(aa) * 63); c.stroke(); }
        break;
      }
      case 'queen': {   // 2.7 «Королева сердец»: crimson velvet with a gold lattice, hearts rising with sparkles; the cap — a big gold-rimmed heart that beats
        const p0 = (t * 1.15) % 1, beat = Math.exp(-p0 * 16) + (p0 > .2 ? .6 * Math.exp(-(p0 - .2) * 16) : 0);
        g.addColorStop(0, '#ff3d6e'); g.addColorStop(.5, C); g.addColorStop(1, '#3a0010'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(255,210,63,.45)'; x.lineWidth = 1; for (let i = -H; i < W; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); x.beginPath(); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); }
        const heart = (ctx, hx, hy, sz) => { ctx.beginPath(); ctx.moveTo(hx, hy + sz * .35); ctx.bezierCurveTo(hx - sz, hy - sz * .4, hx - sz * .45, hy - sz * 1.05, hx, hy - sz * .45); ctx.bezierCurveTo(hx + sz * .45, hy - sz * 1.05, hx + sz, hy - sz * .4, hx, hy + sz * .35); ctx.closePath(); };
        for (let i = 0; i < 14; i++) { const p = (t * .12 + i / 14) % 1, hx = (i * 37) % W + Math.sin(t + i) * 5, hy = H + 8 - p * (H + 20); x.globalAlpha = Math.sin(p * Math.PI); x.fillStyle = i % 3 ? '#ffd1e8' : A; heart(x, hx, hy, 6 + (i % 3) * 2); x.fill(); } x.globalAlpha = 1;
        for (let i = 0; i < 18; i++) { x.globalAlpha = Math.max(0, Math.sin(t * 3 + i * 1.7)); x.fillStyle = '#fff6c8'; x.fillRect((i * 61) % W, 40 + (i * 29) % 80, 1.6, 1.6); } x.globalAlpha = 1;
        c.fillStyle = 'rgba(40,0,10,.35)'; c.fillRect(0, 0, 128, 128);
        const hs = 44 * (1 + .12 * beat); c.shadowColor = '#ff2d55'; c.shadowBlur = 14 + 20 * beat; c.fillStyle = '#ff2d55'; heart(c, 64, 70, hs); c.fill(); c.shadowBlur = 0;
        c.lineWidth = 4; c.strokeStyle = A; heart(c, 64, 70, hs); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(50, 50, 8, 5, -.6, 0, 6.29); c.fill();
        break;
      }
      case 'pulsar': {   // 2.7 «Пульсар» (was «Глубокий космос»): a starfield, two light beams sweep around the body; the cap — a pulsing core with rings running out
        const pul = Math.pow(.5 + .5 * Math.sin(t * 6), 4);
        g.addColorStop(0, '#1a2a6e'); g.addColorStop(1, '#03040f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 60; i++) { x.globalAlpha = .3 + .7 * Math.abs(Math.sin(t * 1.7 + i * 2.3)); x.fillStyle = i % 5 ? '#ffffff' : A; x.fillRect((i * 83) % W, 30 + (i * 47) % 98, 1.4, 1.4); } x.globalAlpha = 1;
        [0, 128].forEach(off => { const bx = ((t * 70 + off) % W), bg = x.createLinearGradient(bx - 26, 0, bx + 26, 0); bg.addColorStop(0, 'rgba(159,232,255,0)'); bg.addColorStop(.5, `rgba(220,248,255,${.55 + .35 * pul})`); bg.addColorStop(1, 'rgba(159,232,255,0)');
          x.fillStyle = bg; x.fillRect(bx - 26, 0, 52, H); if (bx > W - 26) { x.save(); x.translate(-W, 0); x.fillRect(bx - 26, 0, 52, H); x.restore(); } });
        const core = c.createRadialGradient(64, 64, 1, 64, 64, 60); core.addColorStop(0, '#ffffff'); core.addColorStop(.12 + .08 * pul, A); core.addColorStop(.45, 'rgba(60,90,255,.35)'); core.addColorStop(1, 'rgba(10,16,48,0)'); c.fillStyle = core; c.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; c.strokeStyle = `rgba(159,232,255,${(1 - u) * .8})`; c.lineWidth = 2; c.beginPath(); c.arc(64, 64, 8 + u * 54, 0, 6.29); c.stroke(); }
        c.save(); c.translate(64, 64); c.rotate(t * 1.4); c.fillStyle = `rgba(255,255,255,${.4 + .5 * pul})`; c.fillRect(-62, -2, 124, 4); c.restore();
        break;
      }
      case 'volcano': {   // 2.7 «Вулкан» (Магма): black rock, lava rivers run down from the top and glow; the cap — a crater with bubbling lava
        g.addColorStop(0, '#2a0e04'); g.addColorStop(1, '#070200'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(80,40,20,.35)'; for (let i = 0; i < 40; i++) x.fillRect((i * 71) % W, (i * 37) % H, 6 + (i % 5) * 3, 2);
        x.lineCap = 'round';
        for (let i = 0; i < 9; i++) { const bx = i * 28.4 + 10, ph = t * .25 + i * .37, len = 40 + 60 * ((Math.sin(ph) + 1) / 2);
          for (const [w, col, bl] of [[7, 'rgba(255,90,0,.35)', 10], [3.5, '#ff7a1a', 6], [1.4, '#ffe08a', 0]]) { x.strokeStyle = col; x.lineWidth = w; x.shadowColor = '#ff5a00'; x.shadowBlur = bl;
            x.beginPath(); x.moveTo(bx, 18); for (let y = 18; y < 18 + len; y += 6) x.lineTo(bx + Math.sin(y * .09 + i) * 5, y); x.stroke(); } }
        x.shadowBlur = 0;
        const cr = c.createRadialGradient(64, 64, 4, 64, 64, 60); cr.addColorStop(0, '#fff0a0'); cr.addColorStop(.25, '#ff9a1a'); cr.addColorStop(.5, '#c03000'); cr.addColorStop(.72, '#2a0a02'); cr.addColorStop(1, 'rgba(20,6,0,0)'); c.fillStyle = cr; c.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 9; i++) { const u = (t * .6 + i * .31) % 1, aa = i * 2.4 + t * .2, rr = 6 + i * 2.2; c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = i % 2 ? '#ffe08a' : '#ff6a00'; c.beginPath(); c.arc(64 + Math.cos(aa) * rr, 64 + Math.sin(aa) * rr, 2 + u * 5, 0, 6.29); c.fill(); }
        c.globalAlpha = 1; c.strokeStyle = 'rgba(60,20,8,.9)'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 44, 0, 6.29); c.stroke();
        break;
      }
      case 'moon': {   // blue enamel, gold stars, a moon-phase window on top; full moon flashes
        g.addColorStop(0, '#24308a'); g.addColorStop(1, '#0a0e36'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 46; i++) { const tw = .4 + .6 * Math.abs(Math.sin(t * 1.3 + i * 1.7)); x.globalAlpha = tw; x.fillStyle = i % 4 ? '#ffd27a' : '#ffffff'; const sx = (i * 67) % W, sy = 30 + (i * 41) % 96; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? 1 : 3; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.fill(); } x.globalAlpha = 1;
        const ph = ((() => { try { return running && stats ? stats.time / 360 : null; } catch (e) { return null; } })() ?? t / 12) % 1, full = Math.max(0, 1 - Math.abs(ph - .5) * 8); liveState[s.id] = full;   // 2.7: in a round the moon goes through its phases over 6 minutes (full at 3:00); in the menus a quick cycle
        for (const wx of [0, 128, 256]) { const wy = 82, R = 22; x.save(); x.beginPath(); x.arc(wx, wy, R, Math.PI, 0); x.closePath(); x.clip();   // 2.9: moon-phase windows on both sides too
          const wg = x.createLinearGradient(0, wy - R, 0, wy); wg.addColorStop(0, '#0c1858'); wg.addColorStop(1, '#03061e'); x.fillStyle = wg; x.fillRect(wx - R, wy - R, R * 2, R);
          for (let i = 0; i < 7; i++) { x.fillStyle = '#ffffff'; x.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2 + i)); x.fillRect(wx - 20 + (i * 13) % 40, wy - 21 + (i * 7) % 12, 1.4, 1.4); } x.globalAlpha = 1;
          const mx = wx + (ph - .5) * 76; x.fillStyle = '#fff6d8'; x.shadowColor = '#fff6d8'; x.shadowBlur = 6 + 10 * full; x.beginPath(); x.arc(mx, wy - 10, 11, 0, 6.29); x.fill(); x.shadowBlur = 0;
          x.fillStyle = '#d8cfa8'; x.beginPath(); x.arc(mx - 3, wy - 13, 2.2, 0, 6.29); x.arc(mx + 4, wy - 7, 1.6, 0, 6.29); x.fill();
          x.fillStyle = A; [-1, 1].forEach(sd => { x.beginPath(); x.arc(wx + sd * R * .62, wy + 2, R * .44, Math.PI, 0); x.fill(); });   // the two gold humps of a real dial hide the moon as it comes and goes
          x.restore(); x.strokeStyle = A; x.lineWidth = 3; x.beginPath(); x.arc(wx, wy, R + 1.5, Math.PI, 0); x.stroke(); x.beginPath(); x.moveTo(wx - R - 3, wy + 1); x.lineTo(wx + R + 3, wy + 1); x.stroke(); }
        c.save(); c.beginPath(); c.arc(64, 70, 44, Math.PI, 0); c.closePath(); c.clip(); c.fillStyle = '#060a26'; c.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 9; i++) { c.fillStyle = '#fff'; c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2 + i)); c.fillRect(24 + (i * 37) % 80, 34 + (i * 23) % 30, 1.6, 1.6); } c.globalAlpha = 1;
        const mx = 64 + (ph - .5) * 150; c.fillStyle = '#fff6d8'; c.shadowColor = '#fff6d8'; c.shadowBlur = 8 + 12 * full; c.beginPath(); c.arc(mx, 58, 20, 0, 6.29); c.fill(); c.shadowBlur = 0;
        c.fillStyle = '#d8cfa8'; c.beginPath(); c.arc(mx - 6, 52, 4, 0, 6.29); c.arc(mx + 7, 63, 3, 0, 6.29); c.fill(); c.restore();
        c.strokeStyle = A; c.lineWidth = 5; c.beginPath(); c.arc(64, 70, 46, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(16, 70); c.lineTo(112, 70); c.stroke();
        c.fillStyle = A; [[18, 70], [110, 70], [64, 22]].forEach(([px, py]) => { c.beginPath(); c.arc(px, py, 4.5, 0, 6.29); c.fill(); }); break;
      }
    }
    capWarp(x);
  }
  // redraw live textures ~12 times a second (one shared texture per skin, so many parts cost nothing extra)
  function liveTick(s, now) {
    const st = liveState['_t' + s.id] || 0; if (now - st < 80) return;
    liveState['_t' + s.id] = now; const tx = skinTex(s); liveDraw(tx.image.getContext('2d'), s, now / 1000); tx.needsUpdate = true;
  }
  // a gear outline shape, extruded (Скелетон, Шестерни-крылья, Стена шестерён)
  const gearGeoCache = {};
  function gearGeo(r, n, depth = .1) {
    const key = r + '_' + n + '_' + depth; if (gearGeoCache[key]) return gearGeoCache[key];
    const sh = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, rr = (i % 4 < 2) ? r : r * .8; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, r * .3, 0, Math.PI * 2, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); geo.translate(0, 0, -depth / 2); geo.userData.keep = true;
    return (gearGeoCache[key] = geo);
  }
  function skinTex(s) {
    if (!s.pattern) return null;
    if (texCache[s.id]) return texCache[s.id];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    drawPattern(cv.getContext('2d'), s, false);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return (texCache[s.id] = t);
  }
  // glow-only map: dark everywhere except the lines (magma cracks, circuit traces, lightning branches)
  function skinEmi(s) {
    if (!s.emi) return skinTex(s);
    if (emiCache[s.id]) return emiCache[s.id];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    drawPattern(cv.getContext('2d'), s, true);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return (emiCache[s.id] = t);
  }
  const swatchUrlCache = {};
  const swatchUrl = s => swatchUrlCache[s.id] || (swatchUrlCache[s.id] = skinTex(s).image.toDataURL());
  // a glint that sweeps over epic and legendary skins
  const isShiny = k => k.raid || k.legend || ['epic', 'legendary'].includes(k.chest || k.lchest || k.craft);
  const HEAD_SVG = {
    flame: '<path d="M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3-1-3 0-5 0-7z" fill="#ff9a3d"/><path d="M12 11c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1.5-3 .5 1 1 1.5 1.5 1.5-.5-1.5 0-2.5 0-3.5z" fill="#ffd23f"/>',
    antenna: '<path d="M9 23 L6 7 M15 23 L18 7" stroke="#3dffa2" stroke-width="2" fill="none"/><circle cx="6" cy="5" r="3" fill="#b9ff3d"/><circle cx="18" cy="5" r="3" fill="#b9ff3d"/>',
    halo: '<ellipse cx="12" cy="12" rx="10" ry="4.5" fill="none" stroke="#ffd23f" stroke-width="3"/>',
    gem: '<path d="M12 2 L20 10 L12 22 L4 10 Z" fill="#b26bff" stroke="#e8fbff" stroke-width="1.2"/><path d="M4 10 L20 10 M12 2 L9 10 L12 22 L15 10 Z" fill="none" stroke="#e8fbff" stroke-width=".8"/>',
    star: '<path d="M12 2 l3 7 7.4.6-5.6 4.8 1.8 7.4L12 17.8l-6.6 4 1.8-7.4L1.6 9.6 9 9z" fill="#ffd23f"/>',
    horns: '<path d="M4 21 C3 13 5 7 9 3 C8 9 9 15 11 21 Z M20 21 C21 13 19 7 15 3 C16 9 15 15 13 21 Z" fill="#ff3d6e"/>',
    moons: '<circle cx="12" cy="12" r="3" fill="#ff2d55"/><circle cx="4" cy="9" r="2.5" fill="#3a2a5a" stroke="#ff2d55"/><circle cx="20" cy="9" r="2.5" fill="#3a2a5a" stroke="#ff2d55"/><circle cx="12" cy="3.5" r="2.5" fill="#3a2a5a" stroke="#ff2d55"/>',
    coins: '<ellipse cx="12" cy="18" rx="8" ry="3" fill="#b07a00"/><ellipse cx="12" cy="14" rx="8" ry="3" fill="#ffd23f" stroke="#b07a00"/><ellipse cx="12" cy="10" rx="8" ry="3" fill="#ffd23f" stroke="#b07a00"/><ellipse cx="12" cy="6" rx="8" ry="3" fill="#fff6a0" stroke="#b07a00"/>',
    nova: '<path d="M12 1 L13.6 9 L22 6 L15 12 L22 18 L13.6 15 L12 23 L10.4 15 L2 18 L9 12 L2 6 L10.4 9 Z" fill="#ff4fd8"/><circle cx="12" cy="12" r="3" fill="#fff"/>',
    laurel: '<path d="M12 20 C5 18 3 12 4 6 M12 20 C19 18 21 12 20 6" stroke="#ffd23f" stroke-width="1.6" fill="none"/><g fill="#ffd23f"><ellipse cx="4.5" cy="9" rx="1.6" ry="2.6"/><ellipse cx="5.5" cy="14" rx="1.6" ry="2.6"/><ellipse cx="19.5" cy="9" rx="1.6" ry="2.6"/><ellipse cx="18.5" cy="14" rx="1.6" ry="2.6"/></g>',
    prism: '<path d="M12 2 L21 19 L3 19 Z" fill="#22e6ff" opacity=".85"/><path d="M12 2 L12 19 L3 19 Z" fill="#ff4fd8" opacity=".7"/>',
    wings: '<path d="M12 15 C8 6 3 6 1 9 C4 10 6 14 12 17 Z M12 15 C16 6 21 6 23 9 C20 10 18 14 12 17 Z" fill="#ffffff"/>',
  };
  Object.entries(HATS).forEach(([k, h]) => HEAD_SVG[k] = h.svg);
  const starsOf = k => (save.stars && save.stars[k.id]) || 0;
  const swClass = k => { const st = starsOf(k); return `sw ${k.crown ? 'crown' : ''} ${isShiny(k) || st >= 2 ? 'shine' + ((k.chest || k.lchest || k.craft) === 'legendary' ? ' leg' : '') + (k.shine === 'bolt' ? ' bolt' : '') : ''} ${st >= 3 ? 'st3' : ''}`; };
  const headIcon = k => HEAD_SVG[k.head] && !SW_3D.has(k.id) ? `<i class="hi" aria-hidden="true"><svg viewBox="0 0 24 24">${HEAD_SVG[k.head]}</svg></i>` : '';
  const hatIcon = id => `<svg viewBox="0 0 24 24" aria-hidden="true">${HATS[id].svg}</svg>`;
  const starRow = k => (k.chest || k.lchest) && save.skins.includes(k.id) ? `<span class="stars" title="Звёзды за повторы из сундуков">${'★'.repeat(starsOf(k))}${'☆'.repeat(3 - starsOf(k))}</span>` : '';
  const shineT = { value: 0 }, shineMats = {};
  // col: tinted glint for skins upgraded to 2 stars
  const shineMat = (leg, bolt, col) => shineMats[+leg + 2 * bolt + (col || '')] || (shineMats[+leg + 2 * bolt + (col || '')] = new THREE.ShaderMaterial({
    uniforms: { uT: shineT, uMode: { value: bolt ? 1 : 0 },
      uCol: { value: new THREE.Color(col || (bolt ? (leg ? '#fff6c8' : '#bff6ff') : (leg ? '#fff2b0' : '#ffffff'))) },
      uSpeed: { value: bolt ? .24 : leg ? .2 : .16 }, uPow: { value: bolt ? (leg ? 2 : 1.7) : (leg ? 1.2 : .95) } },   // one short pass every 4–6 s: the pattern stays in sight
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; void main(){ vN = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // uMode 0 = soft stripe, 1 = jagged flickering lightning bolt
    fragmentShader: 'uniform float uT; uniform vec3 uCol; uniform float uSpeed; uniform float uPow; uniform float uMode; varying vec3 vN;' +
      'void main(){ float d = dot(vN, normalize(vec3(1., .25, .2))); float q = vN.y + vN.z * .5;' +
      ' float zig = (abs(fract(q * 2.5) - .5) - .25) * .45 * uMode; float p = fract(uT * uSpeed) * 13. - 1.3; float w = mix(.12, .06, uMode);' +
      ' float b = pow(smoothstep(w, 0., abs(d + zig - p)), 1.5) * uPow;' +
      ' b *= mix(1., .4 + .6 * step(.3, fract(sin(floor(uT * 16.) * 12.9898) * 43758.5453)), uMode); gl_FragColor = vec4(uCol * b, b); }',
  }));
  const shineGeo = new THREE.SphereGeometry(1.025, 32, 24);
  // ---- 1.7.0 materials and living looks: mat = chrome | glass | jelly | crystal | rim | magma | matte; anim = breath | heartbeat | flicker | glitch | magma | dissolve | chameleon | twin ----
  const crystalGeo = new THREE.IcosahedronGeometry(1.04, 1), gemGeo = new THREE.IcosahedronGeometry(1.08, 0);   // 2.8: «gem» — fewer, sharper facets
  const bubbleGeo = new THREE.SphereGeometry(.08, 8, 6), bubbleMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, depthWrite: false });
  let envTex = null;
  // a soft silver studio for liquid metal («Хром»): white sky, cool greys, thin highlight strips — reads as polished silver, not a disco ball
  let silverTex = null;
  function silverEnv() {
    if (silverTex) return silverTex;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#ffffff'); g.addColorStop(.28, '#e9eef8'); g.addColorStop(.46, '#9aa3b8'); g.addColorStop(.52, '#3a4052'); g.addColorStop(.7, '#c7cfe0'); g.addColorStop(1, '#5d6478');
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    x.globalAlpha = .85; for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#bfe9ff'; x.fillRect(i * 64 + 20, 18, 10, 46); } x.globalAlpha = 1;
    const t = new THREE.CanvasTexture(cv); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
    return (silverTex = t);
  }
  function neonEnv() {   // a small neon "room" reflected by chrome and crystal skins
    if (envTex) return envTex;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, '#9b7bff'); g.addColorStop(.5, '#140a2e'); g.addColorStop(.62, '#ff4fd8'); g.addColorStop(1, '#05020f');
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#22e6ff' : '#ffd23f'; x.fillRect(i * 32 + 6, 36, 5, 34); }
    // the plain equirect texture: every renderer (arena, menu blob, thumbnails, item window) prepares its own reflections from it.
    // A PMREM made by the arena renderer cannot be used by the others — metal skins rendered black outside the round.
    const t = new THREE.CanvasTexture(cv); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
    envTex = t;
    return envTex;
  }
  const rimMat = col => new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(col) }, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vF; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); vF = pow(1. - abs(dot(n, normalize(-mv.xyz))), 2.2); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uK; varying float vF; void main(){ gl_FragColor = vec4(uCol * vF * 1.7 * uK, vF * uK); }' });
  function applyLook(vis, s) {
    const m = vis.mesh.material;
    if (vis.extra) { vis.mesh.remove(vis.extra); vis.extra = null; }
    vis.mesh.geometry = s.mat === 'crystal' ? crystalGeo : s.mat === 'gem' ? gemGeo : sphereGeo;
    m.metalness = .1; m.roughness = .22; m.opacity = .9; m.envMap = null; m.flatShading = false; m.depthWrite = true;
    if (s.emi) { m.emissiveMap = skinEmi(s); m.emissive.set(s.emiColor || '#ffffff'); }
    const ex = new THREE.Group(); vis.extra = ex; vis.mesh.add(ex);
    vis.bodyOn = !!(s.body && SKIN_BODY[s.body]);   // 2.8: a shader body over the plain sphere (it is hidden in evoApply)
    if (vis.bodyOn) { const b = new THREE.Mesh(sphereGeo, skinBodyMat(s)); b.userData.body = 1; ex.add(b); }
    switch (s.mat) {
      case 'chrome': m.metalness = 1; m.roughness = .13; m.envMap = neonEnv(); m.emissiveIntensity = .1; break;
      case 'glass': m.opacity = .55; m.roughness = .04; m.emissiveIntensity = .62; ex.add(glowSprite(s.accent || s.color, 1.7, s.expo ? .35 : .75)); break;
      case 'jelly': { m.opacity = .72; m.roughness = .08; const sh = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: s.accent || '#ffffff', transparent: true, opacity: .16, depthWrite: false })); sh.scale.setScalar(1.06); sh.userData.wobble = 1; ex.add(sh); break; }
      case 'crystal': m.flatShading = true; m.metalness = .35; m.roughness = .05; m.opacity = .88; m.envMap = neonEnv(); break;
      case 'rim': { m.emissiveIntensity = .12; const sh = new THREE.Mesh(sphereGeo, rimMat(s.accent || s.color)); sh.scale.setScalar(1.035); sh.userData.rim = 1; ex.add(sh); break; }
      case 'magma': m.roughness = .75; break;
      case 'gold': m.metalness = .9; m.roughness = .22; m.envMap = neonEnv(); m.emissiveIntensity = .22; break;
      case 'liquid': { m.metalness = 1; m.roughness = .08; m.envMap = silverEnv(); m.emissiveIntensity = .04; const sh = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: .05, envMap: silverEnv(), transparent: true, opacity: .35 })); sh.scale.setScalar(1.03); sh.userData.wobble = 1; ex.add(sh); break; }
      case 'pearl': { m.metalness = .25; m.roughness = .12; m.envMap = neonEnv(); m.emissiveIntensity = .3; const sh = new THREE.Mesh(sphereGeo, rimMat('#ff9ef2')); sh.scale.setScalar(1.03); sh.userData.pearl = 1; ex.add(sh); break; }
      case 'matte': m.roughness = .65; m.emissiveIntensity = .3; break;
      // ---- 2.8 ----
      case 'polish': m.metalness = .55; m.roughness = .1; m.envMap = silverEnv(); m.emissiveIntensity = .22; break;   // polished stone / silver
      case 'gem': m.flatShading = true; m.metalness = .6; m.roughness = .02; m.opacity = .92; m.envMap = neonEnv(); m.emissiveIntensity = .4; ex.add(glowSprite(s.accent || s.color, 1.5, .6)); break;
      case 'holo': m.opacity = .6; m.depthWrite = false; m.roughness = .1; m.emissiveIntensity = .9; break;
      case 'skeleton': {   // see-through amber case, brass gears turning inside
        m.opacity = .32; m.roughness = .05; m.emissiveIntensity = .18; m.depthWrite = false;
        const gm = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#b06a1a', emissiveIntensity: .7, metalness: .6, roughness: .3 });
        [[-.28, .1, .1, .5, 14, 1], [.34, .3, -.05, .34, 10, -1.6], [.22, -.36, .15, .26, 8, 2], [-.1, .45, -.2, .2, 7, -2.4]].forEach(([gx, gy, gz, r, n, sp]) => { const ge = new THREE.Mesh(gearGeo(r, n, .08), gm); ge.position.set(gx, gy, gz); ge.rotation.x = -.9; ge.userData.gear = sp; ex.add(ge); });
        break; }
      case 'sandglass': {   // clear glass; golden sand rises and piles up under the top
        m.opacity = .4; m.roughness = .03; m.emissiveIntensity = .35; m.depthWrite = false; if (!s.hourglass) ex.add(glowSprite('#bff8ff', 1.8, .5));
        const sm = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
        const hg = s.hourglass, sl = [];   // 2.8: «hourglass» — a glass hourglass inside, the sand streams up through its neck
        for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(bubbleGeo, sm); sl.push(b); b.scale.setScalar(.45); b.userData.sand = i / 16; b.userData.bx = Math.sin(i * 2.4) * (hg ? .05 : .45); b.userData.bz = Math.cos(i * 2.4) * (hg ? .05 : .45); ex.add(b); } instancify(sl);
        if (hg) { const gl = new THREE.MeshStandardMaterial({ color: '#dff8ff', emissive: '#7fd8ff', emissiveIntensity: .25, roughness: .05, metalness: .1, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide }),
            brass = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#a0641a', emissiveIntensity: .45, metalness: .75, roughness: .25 }), sand = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#c08a2a', emissiveIntensity: .55, roughness: .6 });
          [1, -1].forEach(sd => { const bulb = new THREE.Mesh(new THREE.ConeGeometry(.52, .72, 28, 1, true), gl); bulb.position.y = sd * .38; bulb.rotation.x = sd > 0 ? Math.PI : 0; ex.add(bulb);
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .07, 28), brass); cap.position.y = sd * .77; ex.add(cap); });
          [0, 1, 2].forEach(i => { const a = i / 3 * Math.PI * 2, post = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.5, 6), brass); post.position.set(Math.cos(a) * .56, 0, Math.sin(a) * .56); ex.add(post); });
          const low = new THREE.Mesh(new THREE.ConeGeometry(.46, .6, 24), sand); low.position.y = -.44; low.userData.hgLow = 1; ex.add(low);
          const top = new THREE.Mesh(new THREE.ConeGeometry(.46, .55, 24), sand); top.rotation.x = Math.PI; top.position.y = .45; top.userData.hgTop = 1; ex.add(top);
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .7, 6), sand); neck.position.y = .02; ex.add(neck); }
        else { const pile = new THREE.Mesh(new THREE.SphereGeometry(.62, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: .9 })); pile.rotation.x = Math.PI; pile.position.y = .88; pile.userData.pile = 1; ex.add(pile); }
        break; }
    }
    if (s.bubbles) { const bl = []; for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(bubbleGeo, bubbleMat); bl.push(b); b.userData.bub = i / 7; b.userData.bx = Math.sin(i * 2.4) * .55; b.userData.bz = Math.cos(i * 2.4) * .55; ex.add(b); } instancify(bl); }
    if (s.sparkle) for (let i = 0; i < 7; i++) { const sp = glowSprite(s.sparkle, .3, .95); sp.userData.spark = i; sp.position.set(Math.sin(i * 2.4) * .5, Math.cos(i * 1.7) * .45, Math.cos(i * 2.4) * .5); ex.add(sp); }   // 2.8: sparks flash inside the stone
    if (s.rgb) [['#ff2d55', 1], ['#22e6ff', -1]].forEach(([c, sd]) => { const cp = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false })); cp.userData.rgb = sd; ex.add(cp); });   // 2.8: red and cyan copies, always split
    if (s.body === 'soap') { const lo = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: '#a8d4ff', transparent: true, opacity: .38, depthWrite: false })); lo.scale.setScalar(.97); lo.userData.lowOnly = 1; lo.visible = QUALITY === 'low'; ex.add(lo); vis.lowBody = lo; } else vis.lowBody = null;   // «low» quality draws no halo, and the bubble was nearly invisible without it
    if (SKIN_LIFT[s.id] && !isEvo(s) && !s.rimCol) { const sh = new THREE.Mesh(sphereGeo, rimMat(SKIN_LIFT[s.id])); sh.scale.setScalar(1.05); sh.userData.rim = 1; ex.add(sh); }
    if (s.rimCol) { const sh = new THREE.Mesh(sphereGeo, rimMat(s.rimCol)); sh.scale.setScalar(1.035); sh.userData.rim = 1; ex.add(sh); }   // 2.9: a glowing rim over any material
    if (s.expo && !m.depthWrite && vis.glow) vis.glow.material.opacity *= .3;   // 2.9: a see-through body does not hide its halo — it shone through as a white disc
    if (s.expo) m.emissive.multiplyScalar(s.expo);   // 2.9: light skins glowed themselves white — their glow is scaled down
    if (s.anim === 'twin') { const tw = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: s.accent || '#ffffff', transparent: true, opacity: .3, depthWrite: false })); tw.userData.twin = 1; ex.add(tw); }
    m.needsUpdate = true;
  }
  function animateLook(v, now, c) {
    const lk = v.look; if (!lk) return;
    const m = v.mesh.material, t = now / 1000; if (v.lowBody) v.lowBody.visible = QUALITY === 'low';
    if (lk.live) { liveTick(lk, now); if (lk.live === 'moon') { const f = liveState[lk.id] || 0; m.emissiveIntensity = .75 + 1.1 * f; v.glow.material.color.set(f > .05 ? '#e8ecff' : lk.color); } }
    if (lk.flow && lk.pattern) { const tx = skinTex(lk); tx.offset.set((t * lk.flow[0]) % 1, (t * lk.flow[1]) % 1); if (lk.emi) skinEmi(lk).offset.copy(tx.offset); }
    switch (lk.anim) {
      case 'breath': m.emissiveIntensity = .38 + .16 * Math.sin(t * 1.6); break;
      case 'heartbeat': { const p = (t * 1.15) % 1, k = Math.exp(-p * 16) + (p > .2 ? .6 * Math.exp(-(p - .2) * 16) : 0); m.emissiveIntensity = .35 + .9 * k; v.glow.material.opacity = .5 + .5 * k; break; }
      case 'flicker': m.emissiveIntensity = Math.random() < .04 ? .15 : .75; break;
      case 'glitch': if (Math.random() < .07) { skinTex(lk).offset.x = Math.random(); m.emissiveIntensity = 1.3; } else m.emissiveIntensity = .6; break;
      case 'magma': m.emissiveIntensity = .9 + .55 * Math.sin(t * 2.2 + (c ? c.x * .1 : 0)); break;
      case 'flash': m.emissiveIntensity = .55 + 1.5 * Math.exp(-((t + (c ? c.x * .05 : 0)) % 2.6) * 5); break;   // 2.8: the neon stripes flare up now and then
      case 'holoflick': m.opacity = Math.random() < .05 ? .18 : .5 + .14 * Math.sin(t * 3.1) + .06 * Math.sin(t * 17); break;   // 2.8: the hologram's transparency flickers
      case 'dissolve': m.opacity = .68 + .22 * Math.sin(t * 2.6); m.emissiveIntensity = .6 + .3 * Math.sin(t * 5.2); break;
      case 'chameleon': {
        let sp = .5 + .5 * Math.sin(t * .8);
        if (c) { const d = hyp(c.x - (v._px ?? c.x), c.z - (v._pz ?? c.z)); v._px = c.x; v._pz = c.z; v._sp = (v._sp ?? 0) * .92 + Math.min(1, Math.max(0, d * 1.6 - .5)) * .08; sp = v._sp; }
        const h = (1.36 - .58 * sp) % 1; m.color.setHSL(h, 1, .55); m.emissive.setHSL(h, 1, .42); if (lk.expo) m.emissive.multiplyScalar(lk.expo); v.glow.material.color.setHSL(h, 1, .55); break; }
    }
    if (v.extra) v.extra.children.forEach(o => { const u = o.userData;
      if (u.wobble) o.scale.set(1.06 + Math.sin(t * 5) * .035, 1.06 + Math.sin(t * 5 + 1.6) * .045, 1.06 + Math.sin(t * 4 + .7) * .035);
      else if (u.gear) o.rotation.z = t * u.gear;
      else if (u.sand !== undefined) { const p = (u.sand + t * .3) % 1, tf = t - (liveState.sandFlip ?? -99), fl = tf >= 0 && tf < .5 ? Math.cos(Math.PI * tf / .5) : 1;   // 2.7: turns over on a bite
        o.position.set(u.bx * (1 - p * .6), (-.8 + p * 1.55) * fl, u.bz * (1 - p * .6)); o.visible = p < .97; }
      else if (u.pile) { const tf = t - (liveState.sandFlip ?? -99), p = tf >= 0 && tf < 9 ? tf / 9 : (t / 9) % 1; o.scale.set(.4 + p * .6, .1 + p * .5, .4 + p * .6); }
      else if (u.bub !== undefined) { const p = (u.bub + t * .22) % 1; o.position.set(u.bx * (1 - p * .5), -.75 + p * 1.5, u.bz * (1 - p * .5)); o.scale.setScalar(.5 + p * .8); }
      else if (u.spark !== undefined) { const p = (t * .9 + u.spark * .37) % 1; o.scale.setScalar(p < .25 ? Math.sin(p / .25 * Math.PI) * .45 : .001); if (p > .97) o.position.set((Math.random() - .5) * 1.1, (Math.random() - .5) * 1.1, (Math.random() - .5) * 1.1); }
      else if (u.rgb) { const j = Math.random() < .06 ? .12 : 0; o.position.set(u.rgb * (.17 + .05 * Math.sin(t * 6) + j), u.rgb * .03, u.rgb * .05); o.scale.setScalar(1.01); }
      else if (u.hgLow) { const tf = t - (liveState.sandFlip ?? -99), p = tf >= 0 && tf < 9 ? tf / 9 : (t / 9) % 1; o.scale.set(1 - p * .75, 1 - p * .8, 1 - p * .75); o.position.y = -.74 + (1 - p * .8) * .3; }
      else if (u.hgTop) { const tf = t - (liveState.sandFlip ?? -99), p = tf >= 0 && tf < 9 ? tf / 9 : (t / 9) % 1; o.scale.set(.2 + p * .8, .15 + p * .85, .2 + p * .8); o.position.y = .74 - (.15 + p * .85) * .27; }
      else if (u.twin) { o.position.set(Math.sin(t * 13) * .14, Math.sin(t * 7) * .05, Math.cos(t * 9) * .14); o.visible = Math.random() > .35; }
      else if (u.pearl) { o.material.uniforms.uCol.value.setHSL((t * .08) % 1, .9, .7); o.material.uniforms.uK.value = .9; }
      else if (u.rim) o.material.uniforms.uK.value = lk.anim === 'flicker' ? (Math.random() < .05 ? .25 : 1) : .85 + .15 * Math.sin(t * 3); });
    if (v.extra) instSync(v.extra);
  }
  // dark skins merged with the dark floors: a light of their own colour around the drop and a bright rim (the pattern stays as it is)
  const SKIN_LIFT = { cyber: '#22e6ff', c_circuit: '#7dffb0', c_nebula: '#ff9ef2', s_3: '#6ab8ff', cs_q2: '#ff9a3d', matrix: '#3dffa2', abyss: '#22e6ff', pr_samurai: '#ff2d55', hc_berserk: '#ff3a2a', duo_const: '#9ab8ff', cr_architect: '#ffd23f' };
  function applySkin(vis, s = skin(), stars = starsOf(s), hat = save.hat) {
    const m = vis.mesh.material;
    if (isEvo(s) || s.premium) hat = null;   // 2.7: a skin with evolution wears its own things over the head (2.8: a premium skin too)
    vis.stars = stars; vis.hatOn = !!hat;
    m.map = skinTex(s);
    m.emissiveMap = skinTex(s);
    m.color.set(s.pattern ? '#ffffff' : s.color);
    m.emissive.set(s.pattern ? '#ffffff' : s.color);
    m.emissiveIntensity = s.glow ? .75 : .42;
    vis.glow.material.color.set(s.glowCol || SKIN_LIFT[s.id] || s.color);
    vis.glow.material.opacity = s.glow ? 1 : .85;
    m.needsUpdate = true;
    vis.look = s;
    vis.crown.visible = !!s.crown && !hat;
    if (vis.eyes) vis.eyes.visible = !s.eyesOwn;   // 2.8: premium skins draw their own eyes
    if (vis.eyesP) vis.eyesP.forEach(e => e.visible = !s.eyesOwn);
    if (isShiny(s) || stars >= 2) {
      const mat = shineMat((s.chest || s.lchest || s.craft) === 'legendary' || !!s.legend, s.shine === 'bolt', !isShiny(s) ? '#' + new THREE.Color(s.accent || s.color).lerp(new THREE.Color('#ffffff'), .35).getHexString() : null);
      if (!vis.shine) { vis.shine = new THREE.Mesh(shineGeo, mat); vis.mesh.add(vis.shine); }
      vis.shine.material = mat; vis.shine.visible = true;
    } else if (vis.shine) vis.shine.visible = false;
    if (vis.head) { vis.mesh.remove(vis.head); vis.head = null; }
    if (hat || s.head) { vis.head = buildHead(hat || s.head); vis.mesh.add(vis.head); }
    // 3 stars: a soft pulsing halo in the skin colour
    if (stars >= 3) { if (!vis.starGlow) { vis.starGlow = glowSprite('#ffffff', 4.6, .5); vis.mesh.add(vis.starGlow); } vis.starGlow.material.color.set(s.accent || s.color); vis.starGlow.visible = true; }
    else if (vis.starGlow) vis.starGlow.visible = false;
    applyLook(vis, s);
    vis.ring.material.color.set(0xffffff); vis._ringTone = vis._mergeTone = undefined;   // forget the remembered tone, or a dangerous drop keeps a white ring after it is dressed again
    evoApply(vis, s, !!vis.mine);
  }
  // items above the head for epic and legendary skins (the crown stays for the others)
  // 2.7 FPS: bots' heads drawn in batches. Heads of one type look the same on every drop (their colours belong to the type), so a part
  // with a built-in material (basic or standard) is drawn for all bots at once — one instanced draw per part instead of one per bot.
  const headProto = {}, HB = new Map(); HB_READY = true;
  function hbGrow(p, n) { p.cap = n; if (p.im) { scene.remove(p.im); p.im.dispose(); } p.im = new THREE.InstancedMesh(p.geo, p.mat, n); p.im.frustumCulled = false; p.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); p.im.count = 0; p.im.visible = false; p.im.name = 'детали голов (все)'; scene.add(p.im); }
  const hbGeoK = {}, hbMatK = {};
  function hbMark(pr, own) {   // own: the animation changes each part's material on its own — keep them apart
    pr.traverse(o => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || !(o.material.isMeshBasicMaterial || o.material.isMeshStandardMaterial)) return;
      const g = o.geometry, m = o.material;
      if (g.parameters) { const gk = g.type + JSON.stringify(g.parameters); o.geometry = hbGeoK[gk] || (hbGeoK[gk] = g); }
      if (!own && !m.map && !m.emissiveMap && !m.envMap && !m.alphaMap) { const mk = [m.type, m.color.getHex(), m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, m.roughness, m.metalness, m.opacity, m.transparent, m.side, m.blending, m.depthWrite, m.flatShading, m.wireframe, m.vertexColors].join();
        o.material = hbMatK[mk] || (hbMatK[mk] = m); }
      o.userData.hb = 1; hbPool(o.geometry, o.material); });
  }
  function hbPool(geo, mat) { const k = geo.uuid + mat.uuid; let p = HB.get(k); if (!p) { p = { geo, mat, cap: 0, im: null, list: [] }; HB.set(k, p); hbGrow(p, 8); } return p; }   // made with the head type (in the menu warm-up), so its shader is compiled before a round
  function hbSync(off) {
    for (const p of HB.values()) p.list.length = 0;
    for (let i = 0; i < allVis.length; i++) {
      const v = allVis[i];
      for (const h of [v.head, v.aura]) { if (!h) continue;
        h.traverse(o => { if (o.userData.hb) o.layers.set(0); });
        if (off || v.mine || !v.mesh.visible || v.mesh.parent !== scene) continue;
        let shown = true; for (let q = h; q && q !== v.mesh; q = q.parent) if (!q.visible) shown = false; if (!shown) continue;
        h.traverseVisible(o => { if (!o.userData.hb) return; const p = HB.get(o.geometry.uuid + o.material.uuid); if (p) p.list.push(o); }); }
    }
    for (const p of HB.values()) {
      const L = p.list, n = L.length >= 2 ? L.length : 0;
      if (n > p.cap) hbGrow(p, Math.ceil(n * 1.5) + 4);
      for (let k = 0; k < n; k++) { L[k].layers.set(GLOW_LAYER); p.im.setMatrixAt(k, L[k].matrixWorld); }
      p.im.count = n; p.im.visible = n > 0; if (n) p.im.instanceMatrix.needsUpdate = true;
    }
  }
  function buildHead(type) {
    let pr = headProto[type];
    if (!pr) { pr = headProto[type] = buildHeadNew(type); hbMark(pr, type === 'icecrown'); }
    const g = pr.clone(); g.traverse(o => { if (o.isSprite && o.material.map === glowTex) glowList.push(o); });
    return g;
  }
  let rayTexC = null;
  function rayTex() {   // 2.8: a halo of tapered rays (the crown of «Абсолют»)
    if (rayTexC) return rayTexC; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.translate(128, 128);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, L = i % 2 ? 84 : 122, w = i % 2 ? .05 : .075, g = x.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.35, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
      x.beginPath(); x.moveTo(Math.cos(a - w) * 30, Math.sin(a - w) * 30); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.lineTo(Math.cos(a + w) * 30, Math.sin(a + w) * 30); x.closePath(); x.fill(); }
    return (rayTexC = new THREE.CanvasTexture(cv));
  }
  const coronaC = {};
  function coronaTex(v) {   // 2.8 «Солнечная корона»: rays of different lengths, a soft glow and prominences on the rim
    if (coronaC[v]) return coronaC[v]; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.translate(128, 128); let sd = 11 + v * 37; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const gl = x.createRadialGradient(0, 0, 50, 0, 0, 128); gl.addColorStop(0, 'rgba(255,255,255,.9)'); gl.addColorStop(.18, 'rgba(255,255,255,.55)'); gl.addColorStop(.5, 'rgba(255,255,255,.12)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(-128, -128, 256, 256);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + r() * .15, L = 70 + r() * 56, w = .035 + r() * .04, g = x.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); g.addColorStop(.4, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
      x.beginPath(); x.moveTo(Math.cos(a - w) * 56, Math.sin(a - w) * 56); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.lineTo(Math.cos(a + w) * 56, Math.sin(a + w) * 56); x.closePath(); x.fill(); }
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = r() * Math.PI * 2, s0 = .18 + r() * .12; x.lineWidth = 3 + r() * 3; x.beginPath(); x.moveTo(Math.cos(a - s0) * 58, Math.sin(a - s0) * 58);
      x.bezierCurveTo(Math.cos(a - s0) * 92, Math.sin(a - s0) * 92, Math.cos(a + s0) * 92, Math.sin(a + s0) * 92, Math.cos(a + s0) * 58, Math.sin(a + s0) * 58); x.stroke(); }
    return (coronaC[v] = new THREE.CanvasTexture(cv));
  }
  let bannerTexC = null;   // 2.8: the raid banner — crimson cloth, gold border, crossed swords
  function bannerTex() { if (bannerTexC) return bannerTexC; const cv = document.createElement('canvas'); cv.width = 128; cv.height = 80; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 80); g.addColorStop(0, '#ff3d5e'); g.addColorStop(1, '#a8102e'); x.fillStyle = g; x.fillRect(0, 0, 128, 80); x.strokeStyle = '#ffd23f'; x.lineWidth = 5; x.strokeRect(3, 3, 122, 74);
    x.save(); x.translate(64, 40); x.fillStyle = '#ffd23f'; [-1, 1].forEach(s => { x.save(); x.rotate(s * .75); x.fillRect(-3, -28, 6, 44); x.fillRect(-11, 12, 22, 5); x.beginPath(); x.moveTo(-3, -28); x.lineTo(0, -34); x.lineTo(3, -28); x.fill(); x.restore(); });
    x.beginPath(); x.arc(0, 0, 9, 0, 6.29); x.fillStyle = '#fff3c0'; x.fill(); x.restore(); return (bannerTexC = new THREE.CanvasTexture(cv)); }
  // 2.8 premium «они»: PAINTED masks. The face is drawn as an illustration (ink lines, lacquer gradients, painted light and shadow)
  // on a thin decal over the front of the drop: the drop stays perfectly round. Horns, hair and props stay 3D.
  // Canvas = the face seen straight on: mask coords x,y ∈ [-1,1] cover the drop's front disc.
  const ONI_PN = 1024;
  function oniPaint(kind) {
    const N = ONI_PN, S = N / 2, cv = document.createElement('canvas'), gv = document.createElement('canvas'); cv.width = cv.height = gv.width = gv.height = N;
    const x = cv.getContext('2d'), g = gv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    const X = v => S + v * S, Y = v => S - v * S, L = v => v * S;
    const path = (c, pts, close) => { c.beginPath(); pts.forEach((p, i) => { if (i === 0) c.moveTo(X(p[0]), Y(p[1])); else if (p.length === 2) c.lineTo(X(p[0]), Y(p[1])); else if (p.length === 4) c.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3])); else c.bezierCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3]), X(p[4]), Y(p[5])); }); if (close) c.closePath(); };
    const blob = (c, bx, by, rx, ry, col, a, op) => { c.save(); c.globalCompositeOperation = op || 'source-over'; c.globalAlpha = a; c.translate(X(bx), Y(by)); c.scale(1, ry / rx); const gr = c.createRadialGradient(0, 0, 0, 0, 0, L(rx)); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/rgba?\(([^,]+),([^,]+),([^,)]+).*$/, 'rgba($1,$2,$3,0)').replace(/^#.*/, 'rgba(255,255,255,0)')); c.fillStyle = gr; c.fillRect(-L(rx), -L(rx), L(rx) * 2, L(rx) * 2); c.restore(); };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // hair strokes along a curve f(t)→[x,y]: each a tapered ink stroke leaning by `lean` (radians from the curve's normal), length jittered
    const hair = (c, f, n, len, wd, col, lean, a) => { c.save(); c.strokeStyle = col; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const t = rnd(), [px, py] = f(t), [qx, qy] = f(Math.min(1, t + .01)), ang = Math.atan2(qy - py, qx - px) + Math.PI / 2 + (lean || 0) + (rnd() - .5) * .5, l = len * (.6 + rnd() * .6), ox = (rnd() - .5) * .03, oy = (rnd() - .5) * .03;
      c.globalAlpha = (a || 1) * (.55 + rnd() * .45); c.lineWidth = L(wd) * (.5 + rnd()); c.beginPath(); c.moveTo(X(px + ox), Y(py + oy)); c.quadraticCurveTo(X(px + ox + Math.cos(ang) * l * .5 + (rnd() - .5) * .02), Y(py + oy + Math.sin(ang) * l * .5), X(px + ox + Math.cos(ang) * l), Y(py + oy + Math.sin(ang) * l)); c.stroke(); } c.restore(); };
    const bez = (p0, p1, p2) => t => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
    const ink = (c, pts, w, col, close) => { c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = L(w); path(c, pts, close); c.stroke(); c.restore(); };
    const fill = (c, pts, style) => { c.fillStyle = style; path(c, pts, true); c.fill(); };
    const lg = (c, x0, y0, x1, y1, stops) => { const gr = c.createLinearGradient(X(x0), Y(y0), X(x1), Y(y1)); stops.forEach(([o, col]) => gr.addColorStop(o, col)); return gr; };
    const rg = (c, cx, cy, r, stops) => { const gr = c.createRadialGradient(X(cx), Y(cy), 0, X(cx), Y(cy), L(r)); stops.forEach(([o, col]) => gr.addColorStop(o, col)); return gr; };
    // an eye: almond shape (inner corner ix,iy → outer ox,oy; top/bottom bulge), iris colour, pupil kind; lid line; glow into g
    const eye = (sx, cx, cy, w, h, slant, iris, rim, pup, glowCol) => {
      const ix = cx - sx * w, ox = cx + sx * w, iy = cy - slant * w, oy = cy + slant * w * .6, shape = [[ix, iy], [cx - sx * w * .2, cy + h * 1.25, ox, oy], [cx, cy - h * 1.05, ix, iy]];
      x.save(); fill(x, shape, '#fff'); x.clip(); x.fillStyle = rg(x, cx, cy, w * 1.1, [[0, '#fffbe8'], [1, '#d8c8a8']]); x.fillRect(0, 0, N, N);
      x.fillStyle = rg(x, cx, cy - h * .1, h * 1.05, [[0, iris[0]], [.55, iris[1]], [.9, iris[2]], [1, rim]]); x.beginPath(); x.arc(X(cx), Y(cy - h * .1), L(h * 1.05), 0, 7); x.fill();
      x.fillStyle = '#0a0304'; x.beginPath(); if (pup === 'slit') x.ellipse(X(cx), Y(cy - h * .1), L(h * .18), L(h * .8), 0, 0, 7); else x.arc(X(cx), Y(cy - h * .1), L(h * .38), 0, 7); x.fill();
      x.fillStyle = 'rgba(40,10,0,.55)'; x.fillRect(X(cx - w * 2), Y(cy + h * 1.6), L(w * 4), L(h * .75));   // the upper lid's shadow over the eyeball
      x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(X(cx + sx * h * .35), Y(cy + h * .3), L(h * .17), 0, 7); x.fill(); x.restore();
      ink(x, [[ix, iy], [cx - sx * w * .2, cy + h * 1.25, ox, oy]], .028, '#120406'); ink(x, [[ix, iy], [cx, cy - h * 1.05, ox, oy]], .01, 'rgba(18,4,6,.7)');
      ink(x, [[ox, oy], [ox + sx * w * .25, oy + h * .45]], .016, '#120406');   // a flick at the outer corner
      x.save(); path(x, shape, true); x.clip(); fill(x, [[ix - sx * w * .3, iy + h * .05], [ox + sx * w * .3, oy + h * .95], [ox + sx * w * .3, oy + h * 3], [ix - sx * w * .3, iy + h * 3]], 'rgba(60,14,10,.9)'); x.restore();   // the lid comes down hard toward the nose: a glare
      ink(x, [[ix - sx * w * .1, iy + h * .05], [cx, cy + h * .75, ox + sx * w * .15, oy + h * .95]], .03, '#120406');
      if (glowCol) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, cx, cy - h * .1, h * 1.3, [[0, glowCol], [1, 'rgba(0,0,0,0)']]); g.beginPath(); g.arc(X(cx), Y(cy - h * .1), L(h * 1.3), 0, 7); g.fill(); g.restore(); }
    };
    // a tooth / fang hanging from (tx,ty) by `len` (negative: pointing up), base width w, with ivory shading and an ink outline
    const tooth = (tx, ty, w, len, col, sh) => { const pts = [[tx - w / 2, ty], [tx - w * .45, ty - len * .6, tx - w * .05, ty - len], [tx + w * .45, ty - len * .55, tx + w / 2, ty]];
      fill(x, pts, lg(x, tx - w / 2, ty, tx + w / 2, ty, [[0, sh], [.45, col], [1, sh]])); ink(x, pts, .008, 'rgba(20,6,6,.8)', true); };
    const T = {};
    switch (kind) {
      case 'hannya': {
        // the ivory mask with horn bumps, a pointed chin
        const M = [[0, .97], [.22, .99, .34, .88], [.42, .99, .56, .86], [.74, .7, .8, .3], [.86, -.1, .7, -.46], [.52, -.86, 0, -.95], [-.52, -.86, -.7, -.46], [-.86, -.1, -.8, .3], [-.74, .7, -.56, .86], [-.42, .99, -.34, .88], [-.22, .99, 0, .97]];
        fill(g, M, 'rgba(96,90,80,1)');   // the ivory lights itself a little: the arena's violet light must not turn it lilac
        x.save(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = L(.04); fill(x, M, rg(x, 0, .15, 1.05, [[0, '#fffaf0'], [.6, '#f1e8d6'], [.9, '#cfc0a6'], [1, '#a89474']])); x.restore();
        x.save(); path(x, M, true); x.clip();
        [[.35, .8, .13, .11], [-.35, .8, .13, .11]].forEach(([bx, by, rx, ry]) => { blob(x, bx + .03, by - .05, rx * 1.2, ry, 'rgba(120,90,60,.6)', .7); blob(x, bx - .02, by + .02, rx, ry, '#ffffff', .8); });   // horn bumps
        [-1, 1].forEach(s => { blob(x, s * .5, -.32, .2, .18, 'rgba(110,70,50,.55)', .8); blob(x, s * .52, .04, .16, .1, '#ffffff', .7); blob(x, s * .52, -.15, .22, .18, 'rgba(255,120,140,.35)', .9);   // hollow cheeks, cheekbones, a blush
          blob(x, s * .3, .2, .26, .2, 'rgba(130,30,30,.6)', 1); blob(x, s * .3, .2, .19, .14, 'rgba(90,10,15,.55)', 1); });   // dark red sockets
        blob(x, 0, .42, .1, .12, 'rgba(110,70,50,.45)', 1);   // the pinch between the brows
        for (let i = 0; i < 5; i++) ink(x, [[-.14 + i * .01, .55 + i * .055], [0, .48 + i * .06, .14 - i * .01, .55 + i * .055]], .006, 'rgba(110,70,50,.45)');   // anguished lines rising to the middle of the forehead
        x.globalAlpha = .12; for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, r = .2 + rnd() * .7, px = Math.cos(a) * r * .8, py = Math.sin(a) * r; ink(x, [[px, py], [px + (rnd() - .5) * .12, py + (rnd() - .5) * .12], [px + (rnd() - .5) * .2, py + (rnd() - .5) * .2]], .003, '#5a4030'); } x.globalAlpha = 1;   // faint craquelure
        // high painted brows: inner ends lifted (sorrow), smudged ink wisps
        [-1, 1].forEach(s => { hair(x, bez([s * .07, .6], [s * .2, .74], [s * .46, .6]), 130, .09, .008, '#1a0e10', s * .9, .9); blob(x, s * .24, .64, .2, .07, 'rgba(30,15,15,.45)', 1); });
        // the mouth: a wide crescent open to the ears, red lips, gold teeth and fangs
        const up = [[-.66, -.3], [-.4, -.22, 0, -.3], [.4, -.22, .66, -.3]], lo = [[.66, -.3], [.48, -.78, 0, -.78], [-.48, -.78, -.66, -.3]];
        const MO = [...up, ...lo.slice(1)];
        fill(x, MO, rg(x, 0, -.5, .7, [[0, '#120002'], [.55, '#4a0810'], [1, '#8a1420']]));
        x.save(); path(x, MO, true); x.clip(); blob(x, 0, -.62, .3, .12, 'rgba(200,40,60,.7)', 1);   // the tongue
        const upY = t => -.3 + .045 * Math.sin(Math.PI * Math.min(1, Math.abs(t) / .66)), loY = t => -.3 - .48 * (1 - (t / .66) ** 2);
        for (let i = -4; i <= 4; i++) { const tx = i * .085; if (Math.abs(i) === 3) continue; tooth(tx, upY(tx) + .03, .08, .12, '#ffe7a0', '#a8781a'); }
        for (let i = -3; i <= 3; i++) { const tx = i * .085; if (Math.abs(i) === 3) continue; tooth(tx, loY(tx) - .03, .085, -.11, '#ffe7a0', '#a8781a'); }
        [-1, 1].forEach(s => { tooth(s * .27, upY(.27) + .02, .1, .32, '#ffe7a0', '#a8781a'); tooth(s * .4, loY(.4) - .03, .1, -.3, '#ffe7a0', '#a8781a'); });
        x.restore();
        ink(x, up, .03, '#b0142a'); ink(x, lo, .034, '#9a1024'); ink(x, up, .008, '#2a0408'); ink(x, lo, .008, '#2a0408');
        [-1, 1].forEach(s => { ink(x, [[s * .2, -.06], [s * .5, -.1, s * .7, -.34]], .014, 'rgba(90,50,40,.75)'); blob(x, s * .7, -.3, .06, .06, 'rgba(90,40,30,.6)', 1); });   // snarl folds from the nose to the mouth corners
        // the nose: small, flared
        blob(x, 0, .05, .05, .2, '#ffffff', .6); [-1, 1].forEach(s => { ink(x, [[s * .03, -.13], [s * .12, -.12, s * .1, -.05]], .012, 'rgba(70,40,30,.8)'); blob(x, s * .06, -.14, .035, .02, '#2a1010', .9); });
        // gold eyes: furious, deep in the red sockets
        [-1, 1].forEach(s => eye(s, s * .3, .19, .15, .11, .3, ['#fff6c0', '#ffc93a', '#9a6400'], '#4a2a00', 'round', 'rgba(255,190,60,.9)'));
        x.restore();
        ink(x, M, .012, 'rgba(60,40,30,.8)', true);
        T.rough = .35; T.coat = .7; break;
      }
      case 'aka': case 'ao': {
        // a demon's own face drawn on its skin: shading for the brow, cheeks and nose; bushy brows; bulging glaring eyes; a roaring / grinning mouth
        const A = kind === 'aka', dk = A ? 'rgba(70,4,2,' : 'rgba(2,10,50,', lt = A ? 'rgba(255,170,120,' : 'rgba(170,220,255,', inkC = A ? '#1a0402' : '#020818';
        [-1, 1].forEach(s => { blob(x, s * .3, .17, .27, .2, dk + '.75)', 1); blob(x, s * .55, -.18, .22, .16, lt + '.35)', 1); blob(x, s * .45, -.45, .25, .2, dk + '.35)', 1); });   // sockets, cheekbones, jowls
        blob(x, 0, .45, .55, .14, lt + '.3)', 1); blob(x, 0, .3, .5, .09, dk + '.5)', 1);   // the brow bulge and its shadow
        for (let i = 0; i < 4; i++) { const yy = .55 + i * .07, w2 = .34 - i * .03; ink(x, [[-w2, yy - .02], [0, yy + .03, w2, yy - .02]], .012, dk + '.6)'); ink(x, [[-w2, yy - .005], [0, yy + .045, w2, yy - .005]], .008, lt + '.35)'); }   // forehead furrows
        [-1, 1].forEach(s => { ink(x, [[s * .04, .48], [s * .07, .38, s * .03, .28]], .016, dk + '.7)'); });   // the frown folds between the brows
        // the nose: bulbous, wide nostrils
        blob(x, 0, -.08, .17, .14, lt + '.45)', 1); blob(x, 0, -.02, .05, .09, 'rgba(255,255,255,.35)', 1);
        [-1, 1].forEach(s => { ink(x, [[s * .06, -.2], [s * .2, -.2, s * .17, -.07], [s * .14, .0, s * .08, .04]], .016, dk + '.85)'); fill(x, [[s * .04, -.18], [s * .1, -.14, s * .14, -.18], [s * .1, -.21, s * .04, -.18]], inkC); });
        // the mouth
        const mw = A ? .5 : .58, top = A ? -.32 : -.34, bot = A ? -.78 : -.62;
        const up = A ? [[-mw, -.42], [-.3, -.24, 0, -.3], [.3, -.24, mw, -.42]] : [[-mw, -.3], [-.3, -.38, 0, -.36], [.3, -.38, mw, -.3]];
        const lo = A ? [[mw, -.42], [.42, bot, 0, bot], [-.42, bot, -mw, -.42]] : [[mw, -.3], [.4, bot, 0, bot], [-.4, bot, -mw, -.3]];
        const MO = [...up, ...lo.slice(1)], upAt = tx => { const k = (tx + mw) / (2 * mw); return A ? -.42 + .14 * Math.sin(Math.PI * k) : -.3 - .07 * Math.sin(Math.PI * k); }, loAt = tx => { const k = (tx + mw) / (2 * mw); return -.42 + (bot + .42) * Math.sin(Math.PI * k) * (A ? 1 : 1) + (A ? 0 : .12 * Math.sin(Math.PI * k) * 0); };
        fill(x, MO, rg(x, 0, (top + bot) / 2, mw * 1.1, A ? [[0, '#ffb040'], [.25, '#c02a08'], [.65, '#3a0402'], [1, '#1a0000']] : [[0, '#9ff4ff'], [.2, '#2a6ad0'], [.6, '#08143a'], [1, '#02040e']]));
        if (A) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, 0, -.52, .3, [[0, 'rgba(255,140,40,.9)'], [1, 'rgba(0,0,0,0)']]); path(g, MO, true); g.fill(); g.restore(); }
        else { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, 0, -.46, .3, [[0, 'rgba(80,200,255,.8)'], [1, 'rgba(0,0,0,0)']]); path(g, MO, true); g.fill(); g.restore(); }
        x.save(); path(x, MO, true); x.clip();
        if (A) { fill(x, [[-.3, bot + .02], [-.15, -.5, 0, -.52], [.15, -.5, .3, bot + .02]], lg(x, 0, -.5, 0, bot, [[0, '#ff6a6a'], [1, '#8a1018']])); ink(x, [[0, -.53], [0, bot + .05]], .008, 'rgba(90,10,20,.7)'); }   // the tongue
        const ivo = A ? '#fff4d8' : '#f2f8ff', ish = A ? '#b09060' : '#7090b8';
        for (let i = -4; i <= 4; i++) { const tx = i * mw * .2; if (A && Math.abs(i) === 3) continue; tooth(tx, (A ? -.25 - .17 * (Math.abs(tx) / mw) ** 1.5 : -.3 - .07 * Math.cos(tx / mw * 1.57)) + .02, mw * .17, A ? .11 : .14, ivo, ish); }
        if (!A) for (let i = -4; i <= 4; i++) { const tx = i * mw * .2 + mw * .1; if (i === 4) continue; tooth(tx, -.3 - .3 * Math.cos(tx / mw * 1.57) - .01, mw * .17, -.12, ivo, ish); }
        if (A) [-1, 1].forEach(s => { tooth(s * .3, -.32 + .02, .085, .26, ivo, ish); tooth(s * .22, -.42 - .3 * Math.cos(.22 / mw * 1.57) - .04, .12, -.36, ivo, ish); });   // fangs down, tusks up
        else [-1, 1].forEach(s => tooth(s * .36, -.32 + .02, .09, .3, ivo, ish));
        x.restore();
        ink(x, up, .026, inkC); ink(x, lo, .03, inkC);
        [-1, 1].forEach(s => { ink(x, [[s * .2, -.16], [s * .5, -.2, s * (mw + .06), -.46]], .018, dk + '.75)'); });   // snarl folds
        // eyes and brows
        [-1, 1].forEach(s => eye(s, s * .3, .16, .14, .11, .42, A ? ['#fffbe0', '#ffd23f', '#c07000'] : ['#f0fffa', '#7fffd4', '#1a8a7a'], A ? '#5a2a00' : '#0a3a3a', 'round', A ? 'rgba(255,200,60,.9)' : 'rgba(110,255,220,.9)'));
        const bc = A ? '#140404' : '#f4f8ff';
        [-1, 1].forEach(s => { blob(x, s * .3, .33, .25, .08, dk + '.6)', 1); hair(x, bez([s * .06, .25], [s * .26, .36], [s * .56, .44]), 220, .11, .011, bc, s * 1.1, 1); hair(x, bez([s * .06, .26], [s * .3, .34], [s * .52, .42]), 90, .08, .01, A ? '#3a1210' : '#9fb8e0', s * 1.0, .8); });
        if (!A) { hair(x, t => [-.44 + t * .88, -.68 - .1 * Math.sin(Math.PI * t)], 280, .2, .012, '#eef4ff', Math.PI, .95); hair(x, t => [-.3 + t * .6, -.74 - .12 * Math.sin(Math.PI * t)], 90, .15, .012, '#9fb8e0', Math.PI, .7); }   // a shaggy white beard below the grin
        T.rough = .55; T.coat = .2; T.soft = 1; break;
      }
      case 'samurai': {
        // the drop's own face under a helmet (3D): neon eyes glaring out of the visor's shadow; below them a red-lacquer half mask — menpo:
        // a hooked nose, carved cheek folds, a black moustache, a grimacing mouth with white teeth, a chin tuft; a laced throat guard under the chin
        blob(x, 0, .3, .95, .16, 'rgba(8,0,4,.85)', 1); blob(x, 0, .18, .8, .12, 'rgba(8,0,4,.6)', 1);   // the visor's shadow over the eyes
        [-1, 1].forEach(s => { const pts = [[s * .1, .12], [s * .26, .24, s * .48, .22], [s * .34, .08, s * .1, .12]]; fill(x, pts, '#ff2d55'); fill(x, [[s * .14, .135], [s * .27, .2, s * .42, .2], [s * .3, .12, s * .14, .135]], '#ffd6e0');
          fill(x, [[s * .26, .19], [s * .3, .2], [s * .3, .13], [s * .26, .12]], '#2a0008');   // the pupil
          g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#ff2d55'; g.shadowBlur = L(.06); g.fillStyle = '#c01838'; path(g, pts, true); g.fill(); g.restore(); });
        // the menpo
        const M = [[-.86, -.05], [-.5, .02, -.16, .04], [-.07, .2, 0, .22], [.07, .2, .16, .04], [.5, .02, .86, -.05], [.84, -.5, .5, -.8], [.28, -.97, 0, -.97], [-.28, -.97, -.5, -.8], [-.84, -.5, -.86, -.05]];
        x.save(); x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = L(.05); fill(x, M, rg(x, -.1, -.1, 1, [[0, '#ff5a5a'], [.45, '#d0142a'], [.85, '#7a0614'], [1, '#3a0208']])); x.restore();
        x.save(); path(x, M, true); x.clip();
        for (let i = 0; i < 40; i++) { const yy = -rnd(); x.globalAlpha = .05; ink(x, [[-1, yy], [1, yy + (rnd() - .5) * .05]], .01 + rnd() * .02, rnd() > .5 ? '#ffffff' : '#300008'); } x.globalAlpha = 1;   // lacquer brush streaks
        blob(x, -.35, -.15, .3, .16, 'rgba(255,255,255,.3)', 1);   // gloss
        // the nose: a hooked ridge with light on one side
        fill(x, [[-.04, .16], [-.12, -.12, -.11, -.2], [-.04, -.24], [.04, -.24], [.11, -.2], [.12, -.12, .04, .16]], lg(x, -.15, 0, .15, 0, [[0, '#6a0410'], [.35, '#ff7a7a'], [.6, '#c0142a'], [1, '#4a0208']]));
        [-1, 1].forEach(s => { fill(x, [[s * .04, -.22], [s * .08, -.19, s * .11, -.22], [s * .08, -.25, s * .04, -.22]], '#1a0206');
          ink(x, [[s * .14, -.12], [s * .42, -.18, s * .52, -.5]], .02, 'rgba(50,0,8,.8)'); ink(x, [[s * .155, -.1], [s * .44, -.16, s * .54, -.48]], .008, 'rgba(255,140,140,.5)');   // carved folds, lit on the upper edge
          ink(x, [[s * .45, -.02], [s * .62, -.12, s * .7, -.3]], .012, 'rgba(50,0,8,.55)'); blob(x, s * .6, -.2, .16, .12, 'rgba(255,150,160,.25)', 1); });   // cheekbones
        // the mouth slot with teeth
        const MO = [[-.3, -.5], [0, -.43, .3, -.5], [0, -.7, -.3, -.5]];
        fill(x, MO, '#0a0004'); x.save(); path(x, MO, true); x.clip(); for (let i = -3; i <= 3; i++) tooth(i * .08, -.45, .072, .09, '#fffaf0', '#b0a090'); for (let i = -2; i <= 2; i++) tooth(i * .09, -.65 + Math.abs(i) * .02, .075, -.07, '#fffaf0', '#b0a090'); x.restore();
        ink(x, MO, .02, '#1a0206', true);
        g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, 0, -.55, .2, [[0, 'rgba(255,40,80,.45)'], [1, 'rgba(0,0,0,0)']]); path(g, MO, true); g.fill(); g.restore();
        [-1, 1].forEach(s => hair(x, bez([s * .04, -.31], [s * .26, -.3], [s * .46, -.55]), 170, .07, .011, '#0a0204', -s * .6, 1));   // the moustache
        hair(x, t => [-.1 + t * .2, -.76], 60, .11, .012, '#0a0204', Math.PI, 1);   // a chin tuft
        x.restore();
        x.save(); x.lineWidth = L(.03); x.strokeStyle = lg(x, -1, 0, 1, -1, [[0, '#fff0a0'], [.3, '#ffc93a'], [.6, '#a86a00'], [1, '#ffd23f']]); path(x, M, true); x.stroke(); x.restore();   // the gold rim
        [-1, 1].forEach(s => { x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(X(s * .8), Y(-.32), L(.03), 0, 7); x.fill(); });   // the cord hooks
        T.rough = .25; T.coat = 1; break;
      }
    }
    return { map: cv, glow: gv, T };
  }
  // the decal: the front half of a sphere just over the drop, its UVs a straight-on projection, so the canvas reads as the face seen from the front
  const ONI_DR = 1.02, oniTexC = {};
  function oniPt(kind, x, y, off) { const X = x * ONI_DR, Y = y * ONI_DR, Z = Math.sqrt(Math.max(0, ONI_DR * ONI_DR - X * X - Y * Y)); return new THREE.Vector3(X, Y, Z).normalize().multiplyScalar(ONI_DR + (off || 0)); }
  let oniGeo = null;
  function oniShell(fg, kind) {
    if (!oniGeo) { oniGeo = new THREE.SphereGeometry(ONI_DR, 72, 54, 0, Math.PI, 0, Math.PI); const p = oniGeo.attributes.position, uv = oniGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / ONI_DR * .5 + .5, p.getY(i) / ONI_DR * .5 + .5); }
    let T = oniTexC[kind]; if (!T) { const r = oniPaint(kind), sm = document.createElement('canvas'); sm.width = sm.height = 256; sm.getContext('2d').drawImage(r.glow, 0, 0, 256, 256);
      const map = new THREE.CanvasTexture(r.map); map.anisotropy = 4; T = oniTexC[kind] = { map, glow: new THREE.CanvasTexture(sm), P: r.T }; }
    const m = new THREE.MeshPhysicalMaterial({ map: T.map, emissiveMap: T.glow, emissive: '#ffffff', emissiveIntensity: 1, transparent: true, alphaTest: .02, depthWrite: false, roughness: T.P.rough, clearcoat: T.P.coat, clearcoatRoughness: .15, polygonOffset: true, polygonOffsetFactor: -2 });
    const sh = new THREE.Mesh(oniGeo, m); sh.userData.oface = 1; sh.renderOrder = 2; fg.add(sh); return sh;
  }
  // a part on the face: placed at mask coords, its +y along `dir` (a direction in mask coords) or outward
  function oniPlace(kind, o, x, y, off, dir, tilt) { const p = oniPt(kind, x, y, off); o.position.copy(p);
    const up = dir ? oniPt(kind, x + dir[0] * .05, y + dir[1] * .05, off).sub(p).normalize().addScaledVector(p.clone().normalize(), tilt || 0).normalize() : p.clone().normalize(); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); return o; }
  // hair: tapered curved strands growing from the drop along a band (dirs: list of [x,y,z] roots)
  function oniStrands(g, roots, len, r, mat, tag) { roots.forEach(([dx, dy, dz, l2, bend], i) => { const h = oniHorn(len * (l2 || 1), bend || 0, r, mat, 0); onDrop(h, dx, dy, dz, .95); h.userData[tag] = i; g.add(h); }); }
  // the face's life: the painted eyes and throat glow breathe
  function oniFaceAnim(fg, t, glow) {
    fg.children.forEach(o => { const u = o.userData; if (u.oface) o.material.emissiveIntensity = glow * (.8 + .3 * Math.sin(t * 2.4));
      if (u.throat) { o.material.opacity = .4 + .4 * Math.max(0, Math.sin(t * 1.7)); } }); }
  // a curved tapering horn: a tube along a bend, base at the origin pointing +y; `rings` adds growth rings near the base
  function oniHorn(len, bend, r, mat, rings) {
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, len * .55, 0), new THREE.Vector3(bend, len, 0)), TS = 18, RS = 9, tb = new THREE.TubeGeometry(c, TS, 1, RS, false), p = tb.attributes.position, cp = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= TS; i++) { c.getPointAt(i / TS, cp); const u = i / TS, k = r * (1 - u * .94) * (rings ? 1 + .09 * Math.max(0, Math.sin(u * 30)) * (1 - u) : 1); for (let j = 0; j <= RS; j++) { const n = i * (RS + 1) + j; v.fromBufferAttribute(p, n).sub(cp).multiplyScalar(k).add(cp); p.setXYZ(n, v.x, v.y, v.z); } }
    tb.computeVertexNormals(); const h = new THREE.Mesh(tb, mat); const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat); h.add(cap); return h;
  }
  const onDrop = (o, dx, dy, dz, rr) => { const d = new THREE.Vector3(dx, dy, dz).normalize(); o.position.copy(d).multiplyScalar(rr || .98); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); return o; };
  function buildHeadNew(type) {
    const g = new THREE.Group(); g.userData.type = type;
    // the camera looks from above, so shift items back (they read as "above the head" on screen) and enlarge them
    if (!['wings', 'helm', 'ring', 'shards', 'swarm', 'portal', 'cuphandles', 'fragments', 'warhelm', 'windkey', 'icetail', 'beams', 'heartwings', 'starwings', 'firewings', 'mimicmaw', 'frostbreath', 'tentacles', 'qdots', 'innerwhale', 'cap2', 'mintleaf', 'onimask', 'icedragon', 'akaoni', 'aooni', 'hannya'].includes(type)) { g.position.set(0, -.1, -.75); g.scale.setScalar(1.3); }
    if (type === 'helm') { g.position.set(0, .05, -.1); g.scale.setScalar(1.15); }
    const M = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
    const basic = c => new THREE.MeshBasicMaterial({ color: c });
    switch (type) {
      case 'flame': ['#ff3d00', '#ff9a3d', '#ffd23f'].forEach((c, i) => { const sz = 1.15 - i * .25; const sp = glowSprite(c, sz, 1); sp.position.set(0, 1.15 + i * .2, 0); sp.userData.base = sz; g.add(sp); }); break;
      // ---- 2.7.10: the bosses' own things over the head ----
      case 'b_brood': { const wingM = new THREE.MeshBasicMaterial({ color: '#e8dcff', transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
        [-1, 1].forEach(sx => { const w = M(new THREE.SphereGeometry(.45, 12, 8), wingM, sx * .55, 1.0, -.2); w.scale.set(1, .12, .5); w.rotation.z = sx * .35; w.userData.wing = sx; });
        [-1, 1].forEach(sx => { const st = M(new THREE.CylinderGeometry(.02, .02, .4, 5), basic('#2a0f4a'), sx * .16, 1.2, .3); st.rotation.set(.6, 0, -sx * .35);
          const tip = M(new THREE.SphereGeometry(.06, 8, 6), basic('#ffd23f'), sx * .24, 1.38, .45); tip.add(glowSprite('#ffd23f', .45, .9)); }); break; }
      case 'b_giant': { const iron = new THREE.MeshStandardMaterial({ color: '#4a3a40', emissive: '#2a0410', emissiveIntensity: .5, metalness: .8, roughness: .35 });
        const band = M(new THREE.TorusGeometry(.5, .09, 8, 28), iron, 0, .98, 0); band.rotation.x = Math.PI / 2;
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, sp = M(new THREE.ConeGeometry(.08, .34, 8), iron, Math.cos(a) * .5, 1.14, Math.sin(a) * .5); sp.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); }
        [-1, 1].forEach(sx => { const h = M(new THREE.ConeGeometry(.15, .7, 12), new THREE.MeshStandardMaterial({ color: '#e8d8c8', emissive: '#3a1018', emissiveIntensity: .4, roughness: .5 }), sx * .62, 1.05, 0); h.rotation.z = -sx * 1.05; });
        const core = new THREE.Group(); core.position.y = 1.0; core.add(glowSprite('#ff2d55', 1.8, .45)); core.userData.pulse = 1; g.add(core); break; }
      case 'b_hunter': { const fin = new THREE.MeshStandardMaterial({ color: '#ff6b3d', emissive: '#a02a00', emissiveIntensity: .7, metalness: .4, roughness: .3 });
        [-1, 1].forEach(sx => { const f = M(new THREE.BoxGeometry(.08, .55, .7), fin, sx * .32, 1.08, -.15); f.rotation.set(-.6, 0, sx * .45); f.userData.fin = sx; });
        const vis = M(new THREE.BoxGeometry(.7, .09, .12), basic('#ffe14d'), 0, .78, .55); vis.add(glowSprite('#ffe14d', 1.4, .6));
        for (let i = 0; i < 3; i++) { const st = glowSprite('#ff9a3d', .5 - i * .1, .7); st.position.set(0, .95, -.9 - i * .35); st.userData.streak = i; g.add(st); } break; }
      case 'b_queen': { const gold = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#9b5de5', emissiveIntensity: .55, metalness: .6, roughness: .25 });
        for (let i = 0; i < 5; i++) { const a = (i - 2) * .32, sp = M(new THREE.ConeGeometry(.06, .5 + (i === 2 ? .25 : 0), 8), gold, Math.sin(a) * .45, 1.2 + (i === 2 ? .12 : 0), Math.cos(a) * .1 - .1); sp.rotation.z = -a * .8; }
        [-1, 1].forEach(sx => { const st = M(new THREE.CylinderGeometry(.02, .025, .55, 6), basic('#2a0f4a'), sx * .22, 1.35, .25); st.rotation.set(.5, 0, -sx * .4);
          const tip = M(new THREE.SphereGeometry(.07, 10, 8), basic('#ffd23f'), sx * .34, 1.6, .4); tip.add(glowSprite('#ffd23f', .7, .9)); });
        for (let i = 0; i < 4; i++) { const d = M(new THREE.SphereGeometry(.1, 10, 8), new THREE.MeshStandardMaterial({ color: '#c49bff', emissive: '#9b5de5', emissiveIntensity: .8 }), 0, 1.2, 0); d.userData.orb = i / 4 * Math.PI * 2; d.add(glowSprite('#c49bff', .5, .7)); } break; }
      case 'b_frost': { const ice = new THREE.MeshStandardMaterial({ color: '#e8fbff', emissive: '#7fe8ff', emissiveIntensity: .75, roughness: .05, metalness: .2, transparent: true, opacity: .92 });
        const sp = new THREE.Group(); sp.position.y = .9; sp.userData.frostSpin = 1; g.add(sp);
        for (let i = 0; i < 8; i++) { const a = i * .9, c = new THREE.Mesh(new THREE.OctahedronGeometry(.12), ice); c.scale.y = 2.4; c.position.set(Math.cos(a) * .45, i * .09, Math.sin(a) * .45); sp.add(c); }
        const ring = M(new THREE.TorusGeometry(.62, .025, 6, 40), basic('#cfefff'), 0, 1.0, 0); ring.rotation.x = Math.PI / 2; ring.add(glowSprite('#9fe8ff', 2.2, .4)); break; }
      case 'b_mimic': { for (let i = 0; i < 7; i++) { const a = (i - 3) * .3, fr = M(new THREE.SphereGeometry(.32, 12, 8), new THREE.MeshStandardMaterial({ color: ['#1fd8a0', '#2a9fff', '#ff4fd8', '#9fff5a'][i % 4], emissive: '#0b3a2a', emissiveIntensity: .6, roughness: .3, side: THREE.DoubleSide }), Math.sin(a) * .7, .95 + Math.cos(a) * .25, -.55);
          fr.scale.set(.35, 1.1, .08); fr.rotation.z = -a; fr.userData.frill = i; }
        const eye = new THREE.Group(); eye.position.set(0, 1.6, .1); eye.userData.eye = 1; g.add(eye);
        eye.add(new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), basic('#fff6d8'))); const pu = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), basic('#0a1a12')); pu.position.z = .14; pu.userData.pupil = 1; eye.add(pu); eye.add(glowSprite('#3dffa2', 1, .5)); break; }
      case 'b_split': { const cellM = new THREE.MeshStandardMaterial({ color: '#7affe8', emissive: '#2ec4b6', emissiveIntensity: .8, roughness: .2, transparent: true, opacity: .85 });
        for (let i = 0; i < 6; i++) { const c = M(new THREE.SphereGeometry(.13, 12, 10), cellM, 0, 1.3, 0); c.userData.orb = i / 6 * Math.PI * 2; c.userData.r = .55; }
        const mid = new THREE.Group(); mid.position.y = 1.35; mid.userData.mitosis = 1; g.add(mid);
        [-1, 1].forEach(sx => { const h = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), cellM); h.userData.half = sx; mid.add(h); }); mid.add(glowSprite('#2ec4b6', 1.3, .6)); break; }
      case 'b_colossus': { const stone = new THREE.MeshStandardMaterial({ color: '#2a1a14', emissive: '#3a1206', emissiveIntensity: .5, roughness: .8 });
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = M(new THREE.BoxGeometry(.2, .42 + (i % 2) * .2, .14), stone, Math.cos(a) * .55, 1.08 + (i % 2) * .1, Math.sin(a) * .55); b.rotation.y = -a;
          const rune = glowSprite('#ffb347', .4, .9); rune.position.set(Math.cos(a + .39) * .58, 1.1, Math.sin(a + .39) * .58); rune.userData.rune = i; g.add(rune); }
        const lava = M(new THREE.TorusGeometry(.55, .04, 6, 40), basic('#ff6a00'), 0, .9, 0); lava.rotation.x = Math.PI / 2; lava.add(glowSprite('#ff6a00', 2.4, .35)); break; }
      case 'b_colossus2': { const v = new THREE.MeshStandardMaterial({ color: '#1d0848', emissive: '#7b3dff', emissiveIntensity: .7, metalness: .5, roughness: .2 });
        const crown = M(new THREE.TorusGeometry(.5, .07, 8, 36), v, 0, 1.2, 0); crown.rotation.x = Math.PI / 2; crown.add(glowSprite('#c48bff', 2, .4));
        for (let i = 0; i < 4; i++) { const sh = M(new THREE.OctahedronGeometry(.17), v, 0, 1.25, 0); sh.scale.y = 1.8; sh.userData.orb = i / 4 * Math.PI * 2; sh.userData.r = .78; sh.add(glowSprite('#c48bff', .6, .8)); } break; }
      case 'antenna': [-1, 1].forEach(sx => { const st = M(new THREE.CylinderGeometry(.025, .03, .6, 6), basic('#3dffa2'), sx * .28, 1.15, 0); st.rotation.z = -sx * .35;
        const tip = M(new THREE.SphereGeometry(.09, 10, 8), basic('#b9ff3d'), sx * .4, 1.45, 0); tip.userData.tip = sx; tip.add(glowSprite('#3dffa2', .7, 1)); }); break;
      case 'halo': { const t = M(new THREE.TorusGeometry(.5, .05, 8, 40), basic('#ffd23f'), 0, 1.42, 0); t.rotation.x = Math.PI / 2; t.add(glowSprite('#ffd23f', 2, .5)); break; }
      case 'gem': { const gm = M(new THREE.OctahedronGeometry(.27), new THREE.MeshStandardMaterial({ color: '#b26bff', emissive: '#b26bff', emissiveIntensity: .8, metalness: .3, roughness: .15 }), 0, 1.5, 0); gm.add(glowSprite('#e8fbff', 1.2, .6)); break; }
      case 'star': { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.star, color: '#ffd23f', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(.85); sp.position.y = 1.5; g.add(sp); break; }
      case 'horns': [-1, 1].forEach(sx => { const h = M(new THREE.ConeGeometry(.12, .5, 12), new THREE.MeshStandardMaterial({ color: '#ff3d6e', emissive: '#7b0020', emissiveIntensity: .7, roughness: .3 }), sx * .38, 1.0, .1); h.rotation.z = -sx * .45; }); break;
      case 'wings': [-1, 1].forEach(sx => { const w = M(new THREE.SphereGeometry(.6, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' }), sx * 1.05, .5, -.55);
        w.scale.set(1, .42, .14); w.rotation.z = sx * .5; w.userData.wing = sx; w.add(glowSprite('#ffb8f0', 2.2, .8)); }); break;
      case 'cherry': { [-1, 1].forEach(sx => { const b = M(new THREE.SphereGeometry(.17, 14, 10), new THREE.MeshStandardMaterial({ color: '#ff2d55', emissive: '#a0001a', emissiveIntensity: .6, roughness: .25 }), sx * .17, 1.12, 0); b.add(glowSprite('#ff2d55', .8, .4)); const st = M(new THREE.CylinderGeometry(.02, .02, .4, 5), basic('#3dffa2'), sx * .09, 1.38, 0); st.rotation.z = sx * .4; }); break; }
      case 'planet': { const pl = M(new THREE.SphereGeometry(.22, 16, 12), new THREE.MeshStandardMaterial({ color: '#b26bff', emissive: '#5a1fb0', emissiveIntensity: .7 }), 0, 1.45, 0); const ring = new THREE.Mesh(new THREE.TorusGeometry(.38, .03, 6, 40), basic('#ffd23f')); ring.rotation.x = 1.2; pl.add(ring); pl.add(glowSprite('#b26bff', 1.2, .5)); break; }
      case 'snowflake': { const f = new THREE.Group(); f.position.y = 1.42; f.scale.setScalar(.78); f.rotation.order = 'YXZ'; const ice = new THREE.MeshStandardMaterial({ color: '#dff6ff', emissive: '#6fd0ff', emissiveIntensity: .55, roughness: .05, metalness: .2, transparent: true, opacity: .92, flatShading: true });   // 2.8: a solid flake of ice crystals
        const shard = new THREE.OctahedronGeometry(.1, 0); for (let i = 0; i < 6; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 3; f.add(arm);
          const m = new THREE.Mesh(shard, ice); m.scale.set(.55, 3.2, .7); m.position.y = .28; arm.add(m);
          [-1, 1].forEach(sx => { const b = new THREE.Mesh(shard, ice); b.scale.set(.4, 1.5, .5); b.position.set(sx * .08, .32, 0); b.rotation.z = -sx * .9; arm.add(b); });
          const tip = new THREE.Mesh(shard, ice); tip.scale.setScalar(.7); tip.position.y = .6; arm.add(tip); }
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.12, 0), ice); f.add(core); f.add(glowSprite('#9fe8ff', 1.6, .55)); g.add(f); break; }
      case 'windkey': {   // 2.3: a wind-up key sticking out of the back, turns while the drop moves
        const km = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#b06a1a', emissiveIntensity: .55, metalness: .7, roughness: .25 });
        const k = new THREE.Group(); k.position.set(0, .25, -1.02); k.scale.setScalar(1.75); k.userData.key = 1; g.add(k);   // 2.8: the key was too small to notice
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .45, 8), km); sh.rotation.x = Math.PI / 2; sh.position.z = -.12; k.add(sh);
        [-1, 1].forEach(sx => { const loop = new THREE.Mesh(new THREE.TorusGeometry(.16, .05, 8, 18), km); loop.position.set(sx * .2, 0, -.38); loop.rotation.y = Math.PI / 2; k.add(loop); });
        break; }
      case 'propeller': { M(new THREE.SphereGeometry(.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ff4fd8', emissive: '#7b0060', emissiveIntensity: .6 }), 0, .95, 0); M(new THREE.CylinderGeometry(.025, .025, .25, 6), basic('#ffd23f'), 0, 1.3, 0); const bl = M(new THREE.BoxGeometry(.9, .02, .12), basic('#22e6ff'), 0, 1.43, 0); bl.userData.spin = 1; break; }
      case 'tophat': { const mat = new THREE.MeshStandardMaterial({ color: '#1a1033', emissive: '#2a1060', emissiveIntensity: .5, roughness: .4 }); M(new THREE.CylinderGeometry(.48, .48, .05, 24), mat, 0, 1, 0); M(new THREE.CylinderGeometry(.3, .3, .5, 24), mat, 0, 1.26, 0); M(new THREE.CylinderGeometry(.305, .305, .09, 24), basic('#ff4fd8'), 0, 1.08, 0); break; }
      case 'moons': { const core = M(new THREE.SphereGeometry(.12, 12, 8), basic('#ff2d55'), 0, 1.45, 0); core.add(glowSprite('#ff2d55', 1, .7));
        for (let i = 0; i < 3; i++) { const mo = M(new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshStandardMaterial({ color: '#3a2a5a', emissive: '#ff2d55', emissiveIntensity: .35 }), 0, 1.45, 0); mo.userData.orb = i * 2.09; } break; }
      case 'coins': for (let i = 0; i < 4; i++) { const cn = M(new THREE.CylinderGeometry(.24, .24, .06, 20), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#b07a00', emissiveIntensity: .6, metalness: .5, roughness: .25 }), (i % 2) * .04, 1.05 + i * .08, 0); cn.userData.coin = i; } break;
      case 'nova': { const n = new THREE.Group(); n.position.y = 1.5; for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.06, .42, 6), basic(i % 2 ? '#ff4fd8' : '#ffffff')); sp.rotation.z = i / 8 * Math.PI * 2; sp.position.set(-Math.sin(sp.rotation.z) * .22, Math.cos(sp.rotation.z) * .22, 0); n.add(sp); }
        n.add(glowSprite('#ff4fd8', 1.6, .8)); n.userData.nova = 1; g.add(n); break; }
      case 'laurel': [-1, 1].forEach(sx => { for (let i = 0; i < 5; i++) { const a = .3 + i * .28, lf = M(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#b07a00', emissiveIntensity: .7, metalness: .4 }), sx * Math.sin(a) * .45, 1.0 + Math.cos(a) * .3, 0); lf.scale.set(.6, 1.4, .6); lf.rotation.z = -sx * a; } }); break;
      case 'prism': { const pr = M(new THREE.TetrahedronGeometry(.3), new THREE.MeshStandardMaterial({ color: '#22e6ff', emissive: '#ff4fd8', emissiveIntensity: .5, roughness: .1, metalness: .3, transparent: true, opacity: .9 }), 0, 1.5, 0); pr.userData.prism = 1; pr.add(glowSprite('#22e6ff', 1.3, .6)); break; }
      case 'helm': { const mat = new THREE.MeshStandardMaterial({ color: '#3a2a5a', emissive: '#1a0a30', emissiveIntensity: .6, metalness: .5, roughness: .3 });
        M(new THREE.SphereGeometry(.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, .78, 0); M(new THREE.TorusGeometry(.55, .05, 6, 30), basic('#ff2d55'), 0, .8, 0).rotation.x = Math.PI / 2;
        const crest = M(new THREE.BoxGeometry(.08, .32, .6), basic('#ff2d55'), 0, 1.38, 0); crest.add(glowSprite('#ff2d55', 1, .5)); break; }
      case 'golemcrown': { const cm = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .7, roughness: .1, metalness: .2 });
        M(new THREE.TorusGeometry(.42, .06, 6, 24), basic('#5a3a8a'), 0, 1.2, 0).rotation.x = Math.PI / 2;
        for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, cr = M(new THREE.OctahedronGeometry(.13), cm(i % 2 ? '#9ff0ff' : '#b26bff'), Math.cos(a) * .42, 1.36, Math.sin(a) * .42); cr.scale.y = 1.9; cr.userData.gc = i; }
        const top = M(new THREE.OctahedronGeometry(.18), cm('#e8fbff'), 0, 1.58, 0); top.scale.y = 1.8; top.userData.gtop = 1; top.add(glowSprite('#b26bff', 1.1, .55)); break; }
      case 'banner': { M(new THREE.CylinderGeometry(.03, .03, 1.0, 6), basic('#ffd23f'), -.3, 1.4, 0); M(new THREE.ConeGeometry(.06, .14, 8), basic('#ffd23f'), -.3, 1.96, 0);   // 2.8: the flag waves
        const fg = new THREE.PlaneGeometry(.62, .4, 10, 2); fg.translate(.31, 0, 0); const fl = M(fg, new THREE.MeshBasicMaterial({ map: bannerTex(), side: THREE.DoubleSide }), -.29, 1.68, 0); fl.userData.flag = Float32Array.from(fg.attributes.position.array); fl.add(glowSprite('#ff2d55', 1.2, .3)); break; }
      case 'crystals': [['#9fe8ff', 0], ['#b26bff', 2.1], ['#e8fbff', 4.2]].forEach(([c, a]) => { const cr = M(new THREE.OctahedronGeometry(.16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .8, roughness: .1 }), 0, 1.45, 0); cr.scale.y = 1.6; cr.userData.orb = a; cr.add(glowSprite(c, .7, .5)); }); break;
      case 'cup': { const gold = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#b07a00', emissiveIntensity: .7, metalness: .6, roughness: .25 });
        M(new THREE.CylinderGeometry(.3, .12, .38, 20, 1, true), gold, 0, 1.42, 0); M(new THREE.CylinderGeometry(.04, .04, .16, 8), gold, 0, 1.16, 0); M(new THREE.CylinderGeometry(.18, .2, .07, 16), gold, 0, 1.05, 0);
        [-1, 1].forEach(sx => { const h = M(new THREE.TorusGeometry(.1, .025, 6, 16), gold, sx * .32, 1.45, 0); h.rotation.y = Math.PI / 2; });
        const cg = new THREE.Group(); cg.position.y = 1.42; cg.add(glowSprite('#ffd23f', 1.2, .5)); g.add(cg); break; }
      // ---- 1.7.0 details ----
      case 'ring': { const rg = M(new THREE.TorusGeometry(1.55, .07, 8, 64), new THREE.MeshStandardMaterial({ color: '#f4d29a', emissive: '#8a5a2b', emissiveIntensity: .6, roughness: .4 }), 0, 0, 0); rg.rotation.x = Math.PI / 2 - .35; rg.scale.z = .2;
        const rg2 = M(new THREE.TorusGeometry(1.8, .035, 6, 64), basic('#c9a06a'), 0, 0, 0); rg2.rotation.x = Math.PI / 2 - .35; g.userData.spin = 1; break; }
      case 'cap': { const cap = M(new THREE.SphereGeometry(.62, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ff2d4d', emissive: '#7a0012', emissiveIntensity: .6, roughness: .5 }), 0, .95, 0); cap.scale.y = .62;
        for (let i = 0; i < 7; i++) { const a = i * 2.4, rr = i ? .38 : 0; M(new THREE.SphereGeometry(.07, 8, 6), basic('#ffffff'), Math.cos(a) * rr, 1.27 - rr * .35, Math.sin(a) * rr); } break; }
      case 'icecrown': for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, h = i % 2 ? .38 : .6; const ic = M(new THREE.ConeGeometry(.07, h, 6), new THREE.MeshStandardMaterial({ color: '#e8fbff', emissive: '#9fe8ff', emissiveIntensity: .8, roughness: .05, transparent: true, opacity: .9 }), Math.cos(a) * .42, 1.05 + h / 2, Math.sin(a) * .42); ic.userData.ice = i; } g.add(glowSprite('#9fe8ff', 1.6, .45)); break;
      case 'cap2': {   // 2.9 «Мухомор»: a real cap sits on the drop — red with white warts, pale gills under the brim; its brim stays above the eyes as seen from the battle camera
        const capM = new THREE.MeshStandardMaterial({ color: '#ff2d4d', emissive: '#8a0016', emissiveIntensity: .5, roughness: .42 }), wart = new THREE.MeshStandardMaterial({ color: '#fffaf0', emissive: '#8a8270', emissiveIntensity: .5, roughness: .7 });
        const cap = M(new THREE.SphereGeometry(.95, 40, 14, 0, Math.PI * 2, 0, Math.PI * .4), capM, 0, .43, 0); cap.scale.y = .78;
        const gl = M(new THREE.RingGeometry(.45, .905, 40, 1), new THREE.MeshStandardMaterial({ color: '#f4e6cc', emissive: '#6a5a3a', emissiveIntensity: .35, side: THREE.DoubleSide }), 0, .655, 0); gl.rotation.x = Math.PI / 2;
        for (let i = 0; i < 16; i++) { const th = .12 + (i % 4) * .24 + (i * .37 % .1), ph = i * 2.39, y = Math.cos(th) * .95 * .78 + .43, rr = Math.sin(th) * .95, w = M(new THREE.SphereGeometry(.075 + (i % 3) * .03, 10, 6), wart, Math.cos(ph) * rr, y + .01, Math.sin(ph) * rr);
          w.scale.z = .42; w.lookAt(w.position.x * 2, .43 + (y - .43) * 3.3, w.position.z * 2); }
        break; }
      case 'mintleaf': {   // 2.9 «Мятная капля»: a sprig of mint on top
        const lm = new THREE.MeshStandardMaterial({ color: '#22b85a', emissive: '#06401e', emissiveIntensity: .5, roughness: .45 }), vein = basic('#9ff0c0');
        [[-1, .5, .6], [1, -.4, .5], [0, 2.2, .42]].forEach(([sd, ry, sz]) => { const p = new THREE.Group(); p.position.set(sd * .12, .96, sd ? .04 : -.08); p.rotation.set(sd ? 0 : -.5, ry, sd * .55); g.add(p);
          const lf = new THREE.Mesh(new THREE.SphereGeometry(sz * .5, 16, 8), lm); lf.scale.set(1, .16, .52); lf.position.x = sd ? sd * sz * .45 : 0; lf.position.z = sd ? 0 : -sz * .45; if (!sd) lf.rotation.y = Math.PI / 2; p.add(lf);
          const vn = new THREE.Mesh(new THREE.BoxGeometry(sz * .8, .012, .012), vein); vn.position.copy(lf.position); vn.position.y += .035; vn.rotation.y = lf.rotation.y; p.add(vn); });
        M(new THREE.CylinderGeometry(.03, .04, .14, 6), lm, 0, .95, 0); break; }
      case 'gradcap': { const mat = new THREE.MeshStandardMaterial({ color: '#1a1033', emissive: '#2a1060', emissiveIntensity: .5 }); M(new THREE.CylinderGeometry(.3, .32, .2, 16), mat, 0, 1.02, 0); const b = M(new THREE.BoxGeometry(.85, .05, .85), mat, 0, 1.14, 0); b.rotation.y = Math.PI / 4;
        const ts = M(new THREE.CylinderGeometry(.015, .015, .32, 4), basic('#ffd23f'), .32, 1.0, .2); ts.userData.tassel = 1; M(new THREE.SphereGeometry(.05, 8, 6), basic('#ffd23f'), 0, 1.18, 0); break; }
      case 'shards': for (let i = 0; i < 6; i++) { const cr = M(new THREE.OctahedronGeometry(.18), new THREE.MeshStandardMaterial({ color: i % 2 ? '#b26bff' : '#9fe8ff', emissive: i % 2 ? '#7b3dff' : '#22e6ff', emissiveIntensity: .8, roughness: .05, flatShading: true }), 0, 0, 0); cr.scale.y = 1.8; cr.userData.orb = i / 6 * Math.PI * 2; } break;
      case 'swarm': for (let i = 0; i < 8; i++) { const mn = M(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff9a3d', emissiveIntensity: .7 }), 0, 0, 0); mn.userData.orb = i / 8 * Math.PI * 2; mn.userData.r = 1.4 + (i % 3) * .2; } break;
      case 'portal': { const p1 = M(new THREE.TorusGeometry(1.35, .06, 8, 60), basic('#22e6ff'), 0, 0, 0); p1.add(glowSprite('#22e6ff', 3.2, .35)); const p2 = M(new THREE.TorusGeometry(1.5, .03, 6, 60), basic('#ff4fd8'), 0, 0, 0); p1.userData.port = 1; p2.userData.port = -1; break; }
      case 'stem': { const st = M(new THREE.CylinderGeometry(.08, .12, .32, 7), new THREE.MeshStandardMaterial({ color: '#3a7a1a', emissive: '#1a4a0a', emissiveIntensity: .5 }), 0, 1.08, 0); st.rotation.z = .25;
        const lf = M(new THREE.SphereGeometry(.2, 10, 6), new THREE.MeshStandardMaterial({ color: '#3dff6e', emissive: '#0b5e36', emissiveIntensity: .6 }), .22, 1.15, 0); lf.scale.set(1.3, .25, .7); lf.userData.leaf = 1;
        const fire = glowSprite('#ff9a3d', 1.6, .8); fire.position.y = .1; fire.userData.base = 1.6; fire.userData.flick = 1; g.add(fire); break; }
      case 'cuphandles': { const gold = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#b07a00', emissiveIntensity: .6, metalness: .8, roughness: .2 });
        [-1, 1].forEach(sx => { const hd = M(new THREE.TorusGeometry(.42, .07, 8, 24, Math.PI * 1.3), gold, sx * 1.02, .15, 0); hd.rotation.set(0, sx > 0 ? 0 : Math.PI, -Math.PI * .65); });
        const st = M(new THREE.SphereGeometry(.08, 8, 6), basic('#ffffff'), .5, 1.0, .5); st.add(glowSprite('#fff6a0', .9, 1)); st.userData.twinkle = 1; break; }
      case 'crest': { const sh = new THREE.Shape(); sh.moveTo(0, .32); sh.lineTo(.26, .24); sh.lineTo(.24, -.06); sh.quadraticCurveTo(.18, -.26, 0, -.36); sh.quadraticCurveTo(-.18, -.26, -.24, -.06); sh.lineTo(-.26, .24); sh.lineTo(0, .32);
        const geo = new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: true, bevelSize: .025, bevelThickness: .02, bevelSegments: 2 });
        const c = M(geo, new THREE.MeshStandardMaterial({ color: '#4d7cff', emissive: '#1a3a9e', emissiveIntensity: .6, metalness: .5, roughness: .3 }), 0, 1.5, 0);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(.33, .02, 6, 30), basic('#e8ecff')); rim.position.z = .07; c.add(rim); c.add(glowSprite('#9fd8ff', 1.2, .5)); c.userData.crest = 1; break; }
      case 'starcrown': for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.star, color: i % 2 ? '#ffffff' : '#ffd23f', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(.36); sp.userData.orb = i / 7 * Math.PI * 2; g.add(sp); } { const h = M(new THREE.TorusGeometry(.5, .03, 6, 40), basic('#fff6c8'), 0, 1.4, 0); h.rotation.x = Math.PI / 2; h.add(glowSprite('#ffd23f', 1.8, .5)); } break;
      case 'lemon': { const sl = M(new THREE.CylinderGeometry(.32, .32, .07, 20), new THREE.MeshStandardMaterial({ color: '#fff35a', emissive: '#c9b000', emissiveIntensity: .5 }), .2, 1.12, 0); sl.rotation.z = Math.PI / 2 - .3;
        for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.BoxGeometry(.02, .5, .02), basic('#ffffff')); seg.rotation.y = i * Math.PI / 6; seg.rotation.x = Math.PI / 2; sl.add(seg); }
        const straw = M(new THREE.CylinderGeometry(.04, .04, .9, 8), basic('#ff4fd8'), -.18, 1.3, 0); straw.rotation.z = .35; M(new THREE.CylinderGeometry(.04, .04, .25, 8), basic('#ffffff'), -.36, 1.78, 0).rotation.z = 1.4; break; }
      case 'warhelm': { const iron = new THREE.MeshStandardMaterial({ color: '#2a2a32', emissive: '#100808', emissiveIntensity: .4, metalness: .8, roughness: .45 });
        M(new THREE.SphereGeometry(.62, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), iron, 0, .72, 0); M(new THREE.TorusGeometry(.62, .05, 6, 30), basic('#ff2d2d'), 0, .74, 0).rotation.x = Math.PI / 2;
        [-1, 1].forEach(sx => { const h = M(new THREE.ConeGeometry(.13, .7, 10), new THREE.MeshStandardMaterial({ color: '#e8dcc0', emissive: '#3a2a10', emissiveIntensity: .4 }), sx * .62, 1.15, 0); h.rotation.z = -sx * .9; });
        const vis = M(new THREE.BoxGeometry(.5, .05, .1), basic('#ff2d2d'), 0, .88, .58); vis.add(glowSprite('#ff2d2d', .9, .8)); break; }
      case 'coincrown': for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, cn = M(new THREE.CylinderGeometry(.13, .13, .03, 16), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#b07a00', emissiveIntensity: .6, metalness: .7, roughness: .2 }), Math.cos(a) * .45, 1.25, Math.sin(a) * .45); cn.rotation.set(Math.PI / 2, 0, -a); cn.userData.coin = i; } g.add(glowSprite('#ffd23f', 1.6, .4)); break;
      case 'fragments': for (let i = 0; i < 10; i++) { const fr = M(new THREE.TetrahedronGeometry(.13 + (i % 3) * .04), new THREE.MeshStandardMaterial({ color: i % 2 ? '#ff2dd8' : '#ff9a3d', emissive: i % 2 ? '#ff2dd8' : '#ff9a3d', emissiveIntensity: .8, flatShading: true }), 0, 0, 0); fr.userData.orb = i / 10 * Math.PI * 2; fr.userData.r = 1.3 + (i % 3) * .2; } break;
      // ---- 2.8: reworked heads (the cosmetics review) ----
      case 'icetail': {   // «Ледяная комета»: a tail of ice crystals trailing behind the drop
        const ice = new THREE.MeshStandardMaterial({ color: '#eefcff', emissive: '#6fd0ff', emissiveIntensity: .75, roughness: .04, metalness: .25, transparent: true, opacity: .9, flatShading: true });
        for (let i = 0; i < 10; i++) { const k = i / 9, a = ((i % 3) - 1) * .55, c = M(new THREE.OctahedronGeometry(.3 * (1 - k * .65)), ice, Math.sin(a) * (.3 + k * .35), .2 + (i % 2) * .16 - k * .12, -.95 - k * 1.7);
          c.scale.set(.75, .75, 2.4); c.rotation.z = i; c.userData.tail = i; c.userData.by = c.position.y; }
        [[-1.4, 2.6, .55], [-2.3, 1.8, .35]].forEach(([z, sz, op]) => { const gl = glowSprite('#9fe8ff', sz, op); gl.position.set(0, .2, z); g.add(gl); }); break; }
      case 'beams': {   // «Пульсар»: two light beams from the poles sweep round like a lighthouse
        const bm = new THREE.MeshBasicMaterial({ color: '#c8f4ff', transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        const sp = new THREE.Group(); sp.userData.beam = 1; g.add(sp);
        [0, Math.PI].forEach(rz => { const piv = new THREE.Group(); piv.rotation.z = rz + .95; sp.add(piv);
          const c = new THREE.Mesh(new THREE.ConeGeometry(.42, 3.4, 18, 1, true), bm); c.rotation.x = Math.PI; c.position.y = 2.65; piv.add(c);
          const c2 = new THREE.Mesh(new THREE.ConeGeometry(.14, 3.0, 10, 1, true), bm); c2.rotation.x = Math.PI; c2.position.y = 2.45; piv.add(c2);
          const core = glowSprite('#ffffff', 1.1, .9); core.position.y = 1.0; piv.add(core); }); break; }
      case 'snowcrown': {   // «Снежная королева»: a crown of snowflakes, snow falls around
        const ice = new THREE.MeshStandardMaterial({ color: '#f4fcff', emissive: '#8fdcff', emissiveIntensity: .9, roughness: .08, metalness: .2 });
        const band = M(new THREE.TorusGeometry(.44, .035, 6, 36), ice, 0, 1.0, 0); band.rotation.x = Math.PI / 2;
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, big = i % 2 === 0, sz = big ? .26 : .18, fl = new THREE.Group(); fl.position.set(Math.cos(a) * .44, 1.08 + sz, Math.sin(a) * .44); fl.rotation.y = -a + Math.PI / 2; g.add(fl);
          for (let k = 0; k < 3; k++) { const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 3; fl.add(arm); arm.add(new THREE.Mesh(new THREE.BoxGeometry(.028, sz * 2, .028), ice));
            [-1, 1].forEach(e => [-1, 1].forEach(sd => { const tw = new THREE.Mesh(new THREE.BoxGeometry(.02, sz * .42, .02), ice); tw.position.set(sd * sz * .12, e * sz * .62, 0); tw.rotation.z = sd * e * .8; arm.add(tw); })); } }
        const gem = M(new THREE.OctahedronGeometry(.1), new THREE.MeshStandardMaterial({ color: '#9fd8ff', emissive: '#4d7cff', emissiveIntensity: .9, roughness: .05 }), 0, 1.62, 0); gem.scale.y = 1.6; gem.add(glowSprite('#bfefff', 1.1, .6));
        for (let i = 0; i < 12; i++) { const f2 = glowSprite('#ffffff', .2 + (i % 3) * .06, .95); f2.userData.snow = i; g.add(f2); } break; }
      // ---- 2.8 premium heads ----
      case 'innerwhale': {   // «Галактический кит»: a glowing whale swims round inside the see-through drop, a trail of stars behind it
        const wm = new THREE.MeshStandardMaterial({ color: '#2f6dff', emissive: '#1240c8', emissiveIntensity: 1.1, roughness: .3, transparent: true, opacity: .97, depthTest: false }), wh = new THREE.Group(); wh.userData.whale = 1; wh.scale.setScalar(1.6); wh.renderOrder = 5; g.add(wh);   // quality pass: a deep blue whale with a pale belly reads against the light drop from above
        const body = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), wm); body.scale.set(1, .8, 1.9); body.renderOrder = 5; wh.add(body);
        const bm = new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: .95, depthTest: false }), belly = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10, 0, Math.PI * 2, Math.PI * .55, Math.PI * .45), bm); belly.scale.set(1, .8, 1.85); belly.position.y = -.015; belly.renderOrder = 6; wh.add(belly);
        for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffe38a', depthTest: false })); const zz = .22 - i * .09; sp.position.set((i % 2 ? .05 : -.05), .17 - Math.abs(zz) * .1, zz); sp.renderOrder = 7; wh.add(sp); }   // golden spots along the back: visible from the top camera
        const tail = new THREE.Group(); tail.position.z = -.4; tail.userData.wtail = 1; wh.add(tail); [-1, 1].forEach(sx => { const f = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 6), wm); f.scale.set(1.3, .25, .6); f.position.set(sx * .12, 0, -.06); f.rotation.y = sx * .5; tail.add(f); });
        [-1, 1].forEach(sx => { const fin = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), wm); fin.scale.set(1.6, .2, .6); fin.position.set(sx * .2, -.08, .1); fin.rotation.z = sx * .5; wh.add(fin); const e = new THREE.Mesh(new THREE.SphereGeometry(.025, 6, 5), basic('#ffffff')); e.position.set(sx * .13, .05, .32); wh.add(e); });
        wh.add(glowSprite('#7fe8ff', 1.1, .7));
        for (let i = 0; i < 10; i++) { const s = glowSprite(i % 3 ? '#bff4ff' : '#ffd23f', .26, .95); s.userData.wstar = i; g.add(s); }
        const fm = new THREE.MeshBasicMaterial({ color: '#ffe38a' }), fgeo = new THREE.ConeGeometry(.035, .11, 5); fgeo.rotateX(Math.PI / 2);
        for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(fgeo, fm); f.userData.fish = i; g.add(f); }   // a little school of golden fish swims the other way
        [-1, 1].forEach(sx => { const e = new THREE.Group(); e.position.set(sx * .35, .35, .88); g.add(e);   // the drop's own eyes: big, glowing, with a highlight
          e.add(new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 10), new THREE.MeshBasicMaterial({ color: '#e8fdff' })));
          const pu = new THREE.Mesh(new THREE.SphereGeometry(.095, 10, 8), new THREE.MeshBasicMaterial({ color: '#06305a' })); pu.position.z = .08; e.add(pu);
          const hl = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(.04, .05, .16); e.add(hl); e.add(glowSprite('#7fe8ff', .55, .5)); });
        break; }
      case 'icedragon': {   // «Северный дракон» (premium): a long eastern ice dragon coils round the drop and crawls round it; one tapering scaled body, legs with claws, a head with a jaw that opens, horns, whiskers, a frost mane
        const ice = new THREE.MeshStandardMaterial({ color: '#d8f4ff', emissive: '#3d8bff', emissiveIntensity: .35, roughness: .18, metalness: .25 }), ice2 = new THREE.MeshStandardMaterial({ color: '#9fd8ff', emissive: '#2a6cff', emissiveIntensity: .4, roughness: .2, metalness: .3 });
        const crys = new THREE.MeshStandardMaterial({ color: '#f2fdff', emissive: '#7fe8ff', emissiveIntensity: .6, roughness: .05, flatShading: true, transparent: true, opacity: .92 }), sg = new THREE.SphereGeometry(1, 14, 10);
        const dg = new THREE.Group(); dg.userData.drot = 1; g.add(dg);   // everything of the dragon turns together: it crawls round the drop
        const TURN = 1.45, Pd = u => { const a = u * TURN * Math.PI * 2, R = 1.27 + .05 * Math.sin(a * 3); return new THREE.Vector3(Math.cos(a) * R, .1 + .55 * Math.sin(a * 1.4 + .5), Math.sin(a) * R); };   // u: 0 tail … 1 head
        const curve = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => Pd(i / 39))), TS = 160, RS = 10, rad = u => .03 + .19 * Math.pow(u, .6) * (u > .95 ? 1 - (u - .95) * 5 : 1);
        const tube = new THREE.TubeGeometry(curve, TS, 1, RS, false), pos = tube.attributes.position, cp = new THREE.Vector3(), vv = new THREE.Vector3();
        for (let i = 0; i <= TS; i++) { curve.getPointAt(i / TS, cp); const k = rad(i / TS); for (let j = 0; j <= RS; j++) { const n = i * (RS + 1) + j; vv.fromBufferAttribute(pos, n).sub(cp).multiplyScalar(k).add(cp); pos.setXYZ(n, vv.x, vv.y, vv.z); } }
        tube.computeVertexNormals();
        const sc = document.createElement('canvas'); sc.width = 128; sc.height = 64; const x = sc.getContext('2d'); x.fillStyle = '#2f68b8'; x.fillRect(0, 0, 128, 64);   // overlapping scales, a pale belly band
        for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const cx = c * 16 + (r % 2) * 8, cy = r * 14; const gr = x.createRadialGradient(cx, cy, 2, cx, cy, 13); gr.addColorStop(0, '#f4fdff'); gr.addColorStop(.55, '#8cc8ff'); gr.addColorStop(1, '#1d4f9e'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, 11, 0, Math.PI); x.fill(); }
        x.fillStyle = 'rgba(240,252,255,.85)'; x.fillRect(0, 52, 128, 12);
        const st = new THREE.CanvasTexture(sc); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(26, 1);
        dg.add(new THREE.Mesh(tube, new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, color: '#ffffff', emissive: '#4d9bff', emissiveIntensity: .22, roughness: .25, metalness: .2 })));
        const up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), dir = new THREE.Vector3(), out = new THREE.Vector3();
        for (let u = .08; u < .92; u += .045) { const p0 = curve.getPointAt(u), r0 = rad(u); out.copy(p0).setY(0).normalize().multiplyScalar(.3).add(up).normalize();   // a crest of ice spikes
          const sp = new THREE.Mesh(new THREE.ConeGeometry(.4 * r0 + .02, 2.1 * r0 + .06, 5), crys); sp.position.copy(p0).addScaledVector(out, r0 * .9); sp.quaternion.setFromUnitVectors(up, out); dg.add(sp); }
        [.3, .62].forEach(u => [-1, 1].forEach(sx => { const p0 = curve.getPointAt(u), t0 = curve.getTangentAt(u), r0 = rad(u), side = new THREE.Vector3().crossVectors(t0, up).normalize().multiplyScalar(sx);   // legs with three claws
          const leg = new THREE.Group(); leg.position.copy(p0).addScaledVector(side, r0 * .8).add(new THREE.Vector3(0, -r0 * .4, 0)); m4.lookAt(p0.clone().add(t0), p0, up); leg.quaternion.setFromRotationMatrix(m4); dg.add(leg);
          const th = new THREE.Mesh(sg, ice2); th.scale.set(.035, .035, .1); th.position.set(sx * .04, -.05, .03); th.rotation.x = .6; leg.add(th);
          [-1, 0, 1].forEach(c => { const cl = new THREE.Mesh(new THREE.ConeGeometry(.012, .07, 4), crys); cl.position.set(sx * .06 + c * .022, -.11, .09); cl.rotation.x = 1.9; leg.add(cl); }); }));
        const tp = curve.getPointAt(0), tt = curve.getTangentAt(0), fin = new THREE.Group(); fin.position.copy(tp); m4.lookAt(tp.clone().sub(tt), tp, up); fin.quaternion.setFromRotationMatrix(m4); dg.add(fin);   // tail: a fan of ice crystals
        [-1, 0, 1].forEach(a => { const c = new THREE.Mesh(new THREE.OctahedronGeometry(.11, 0), crys); c.scale.set(.45, 1.9, .45); c.position.set(a * .08, .1, .04); c.rotation.z = -a * .55; fin.add(c); });
        const hp = curve.getPointAt(1), ht = curve.getTangentAt(1), hd = new THREE.Group(); hd.position.copy(hp).addScaledVector(ht, .1); m4.lookAt(hp.clone().addScaledVector(ht, 1), hp, up); hd.quaternion.setFromRotationMatrix(m4); hd.scale.setScalar(2.3); hd.userData.dhead = 1; dg.add(hd);   // the head looks along +z
        const hm = new THREE.MeshStandardMaterial({ color: '#3f7fe0', emissive: '#1a46b0', emissiveIntensity: .45, roughness: .25, metalness: .3 });   // quality pass: the head is the body's blue (was a pale blob from above)
        const skull = new THREE.Mesh(sg, hm); skull.scale.set(.19, .16, .22); hd.add(skull);
        const snout = new THREE.Mesh(sg, hm); snout.scale.set(.12, .09, .2); snout.position.set(0, .01, .2); hd.add(snout);
        const lip = new THREE.Mesh(sg, ice); lip.scale.set(.1, .03, .17); lip.position.set(0, -.045, .22); hd.add(lip);
        const ridge = new THREE.Mesh(sg, ice); ridge.scale.set(.035, .03, .2); ridge.position.set(0, .1, .1); hd.add(ridge);
        [-1, 1].forEach(sx => { const no = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 5), basic('#061a3a')); no.position.set(sx * .045, .06, .39); hd.add(no); });
        const jaw = new THREE.Group(); jaw.position.set(0, -.06, .04); jaw.userData.djaw = 1; hd.add(jaw); const jm = new THREE.Mesh(sg, ice2); jm.scale.set(.1, .045, .19); jm.position.z = .16; jaw.add(jm);
        [-1, 1].forEach(sx => { const fang = new THREE.Mesh(new THREE.ConeGeometry(.016, .06, 4), crys); fang.position.set(sx * .055, -.05, .32); fang.rotation.x = Math.PI; hd.add(fang);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe066' })); eye.position.set(sx * .12, .08, .12); hd.add(eye); const pup = new THREE.Mesh(new THREE.BoxGeometry(.012, .07, .01), basic('#1a0a00')); pup.position.set(sx * .125, .08, .17); hd.add(pup); const eg = glowSprite('#ffd23f', .3, .8); eg.position.copy(eye.position); hd.add(eg);
          const horn = new THREE.Mesh(new THREE.ConeGeometry(.038, .42, 6), crys); horn.position.set(sx * .09, .18, -.1); horn.rotation.set(-1.05, 0, -sx * .3); hd.add(horn);
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(.007, .003, .5, 4), new THREE.MeshBasicMaterial({ color: '#bff4ff', transparent: true, opacity: .8 })); wh.position.set(sx * .16, -.02, .2); wh.rotation.set(1.1, 0, sx * 1.1); wh.userData.wsx = sx; hd.add(wh); });
        for (let i = 0; i < 5; i++) { const mn = new THREE.Mesh(new THREE.OctahedronGeometry(.055, 0), crys); mn.scale.set(.6, 1.6, .6); mn.position.set((i - 2) * .055, .11 - Math.abs(i - 2) * .02, -.19); mn.rotation.x = -.9; hd.add(mn); }
        const br = glowSprite('#cff6ff', .5, 0); br.position.set(0, -.02, .48); br.userData.dbr = 1; hd.add(br);
        [-1, 1].forEach(sx => { const e = new THREE.Group(); e.position.set(sx * .35, .35, .88); g.add(e);   // the drop's own eyes: ice-blue, with a slit pupil
          const w = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 10), new THREE.MeshStandardMaterial({ color: '#dff8ff', emissive: '#4dbaff', emissiveIntensity: .6, roughness: .1 })); e.add(w);
          const sl = new THREE.Mesh(new THREE.BoxGeometry(.03, .16, .02), new THREE.MeshBasicMaterial({ color: '#06122a' })); sl.position.z = .13; e.add(sl); e.userData.blink = 1; });
        break; }
      case 'onimask': {   // «Неоновый самурай» (premium): a lacquered kabuto helmet (ridges, rivets, a neon band, visor, laced neck guard) with gold kuwagata; the drop's neon eyes under it; a painted red menpo half mask; tassels; katana across the back
        const fg = new THREE.Group(); fg.rotation.x = -.6; fg.userData.fgm = 1; g.add(fg); oniShell(fg, 'samurai');
        const gold = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#a86a00', emissiveIntensity: .45, metalness: .9, roughness: .22 });
        { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#2a1020'); gr.addColorStop(1, '#0c0408'); c.fillStyle = gr; c.fillRect(0, 0, 512, 128);
          for (let i = 0; i < 32; i++) { const xx = i * 16; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(xx, 0, 2, 128); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(xx + 2, 0, 3, 128); c.fillStyle = '#c89a3a'; for (let r = 0; r < 4; r++) { c.beginPath(); c.arc(xx + 9, 30 + r * 24, 2.2, 0, 7); c.fill(); } }   // ridge plates, gold rivets
          const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping;
          const lac = new THREE.MeshPhysicalMaterial({ map: tex, roughness: .3, metalness: .2, clearcoat: 1, clearcoatRoughness: .12 }), lacD = new THREE.MeshPhysicalMaterial({ color: '#160610', roughness: .35, clearcoat: 1, clearcoatRoughness: .15, side: THREE.DoubleSide });
          const hachi = new THREE.Mesh(new THREE.SphereGeometry(1.06, 48, 20, 0, Math.PI * 2, 0, Math.PI * .34), lac); fg.add(hachi);
          const top = new THREE.Mesh(new THREE.TorusGeometry(.1, .03, 8, 20), gold); top.rotation.x = Math.PI / 2; top.position.y = 1.06; fg.add(top);   // the gold ring at the top (tehen)
          const eY = Math.cos(Math.PI * .34) * 1.06, eR = Math.sin(Math.PI * .34) * 1.06;
          const band = new THREE.Mesh(new THREE.CylinderGeometry(eR + .005, eR + .015, .07, 64, 1, true), new THREE.MeshBasicMaterial({ color: '#ff2d55', side: THREE.DoubleSide })); band.position.y = eY + .03; band.userData.edge = 1; fg.add(band);   // a neon band around the bowl
          const visor = new THREE.Mesh(new THREE.CylinderGeometry(eR, eR + .2, .08, 48, 1, true, -Math.PI * .42, Math.PI * .84), lacD); visor.position.y = eY - .04; fg.add(visor);
          const vEdge = new THREE.Mesh(new THREE.TorusGeometry(eR + .2, .014, 5, 48, Math.PI * .84), gold); vEdge.rotation.x = Math.PI / 2; vEdge.rotation.z = Math.PI / 2 - Math.PI * .42; vEdge.position.y = eY - .08; fg.add(vEdge);
          for (let i = 0; i < 3; i++) { const r0 = eR + .02 + i * .07, r1 = r0 + .13, yy = eY - .07 - i * .14, lame = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, .15, 48, 1, true, Math.PI * .36, Math.PI * 1.28), lacD); lame.position.y = yy; fg.add(lame);   // the shikoro: neck-guard lames, laced in red
            const lace = new THREE.Mesh(new THREE.TorusGeometry(r1, .013, 4, 48, Math.PI * 1.28), new THREE.MeshStandardMaterial({ color: '#d0142a', roughness: .6 })); lace.rotation.x = Math.PI / 2; lace.rotation.z = Math.PI / 2 - Math.PI * .36 - Math.PI * 1.28; lace.position.y = yy - .075; fg.add(lace); }
          [-1, 1].forEach(sx => { const fk = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8, 0, Math.PI), lacD); fk.scale.set(.35, 1, 1); fk.position.set(sx * (eR + .05), eY - .05, .12); fk.rotation.y = sx * Math.PI / 2; fg.add(fk); }); }   // fukigaeshi: turned-back flaps
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.05, .45, .42, .9); sh.quadraticCurveTo(.12, .55, .1, 0); sh.closePath();   // kuwagata: two flat gold blades sweeping up and out
        const bg = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 10 });
        [-1, 1].forEach(sx => { const bl = new THREE.Mesh(bg, gold); const pv = new THREE.Group(); oniPlace('samurai', pv, sx * .16, .64, .06); fg.add(pv); bl.scale.set(sx * 1.25, 1.25, 1); bl.position.x = sx * -.03; bl.rotation.x = -Math.PI / 2 + .45; pv.add(bl); });
        const crest = new THREE.Mesh(new THREE.TorusGeometry(.17, .035, 8, 24, Math.PI), gold); const cp = new THREE.Group(); oniPlace('samurai', cp, 0, .64, .09); cp.add(crest); crest.rotation.x = Math.PI / 2; crest.rotation.z = Math.PI; fg.add(cp);
        const sun = new THREE.Mesh(new THREE.CircleGeometry(.07, 20), new THREE.MeshBasicMaterial({ color: '#ff2d55' })); oniPlace('samurai', sun, 0, .64, .115); sun.rotateX(-Math.PI / 2); fg.add(sun);   // a red sun disc on the crest
        const cord = new THREE.MeshStandardMaterial({ color: '#c8102e', roughness: .7 });
        [-1, 1].forEach(sx => { const ts = new THREE.Group(); ts.position.set(sx * 1.0, .02, -.05); ts.userData.tassel = sx; g.add(ts); const knot = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), gold); ts.add(knot);
          for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.012, .006, .32, 4), cord); f.position.set(Math.cos(i) * .025, -.2, Math.sin(i) * .025); ts.add(f); } });
        const dark = new THREE.MeshStandardMaterial({ color: '#1a0810', metalness: .6, roughness: .25 }), neo = new THREE.MeshBasicMaterial({ color: '#ff2d55' });
        const kat = new THREE.Group(); kat.position.set(0, .8, -1.25); kat.rotation.set(.25, 0, .5); kat.scale.setScalar(1.2); kat.userData.katana = 1; g.add(kat);
        const sheath = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.5, 8), dark); sheath.rotation.z = Math.PI / 2; sheath.position.x = -.2; kat.add(sheath);
        [-.6, -.1, .3].forEach(px => { const band = new THREE.Mesh(new THREE.CylinderGeometry(.056, .056, .04, 8), gold); band.rotation.z = Math.PI / 2; band.position.x = px; kat.add(band); });
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .45, 8), new THREE.MeshStandardMaterial({ color: '#2a2a3a', roughness: .8 })); grip.rotation.z = Math.PI / 2; grip.position.x = .78; kat.add(grip);
        for (let i = 0; i < 6; i++) { const wr = new THREE.Mesh(new THREE.TorusGeometry(.047, .008, 4, 10), cord); wr.rotation.y = Math.PI / 2; wr.rotation.x = .5; wr.position.x = .6 + i * .07; kat.add(wr); }   // the criss-cross grip wrap
        const guard = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .03, 14), gold); guard.rotation.z = Math.PI / 2; guard.position.x = .55; kat.add(guard);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(1.5, .03, .03), neo); edge.position.set(-.2, .06, 0); edge.userData.edge = 1; kat.add(edge);
        break; }
      case 'akaoni': {   // «Ака-они» (premium): a sculpted red demon face — knotted brows, a bulbous nose, a roaring mouth with fangs, tusks and a tongue; ringed horns, a wild black mane and bushy brows; an iron-studded kanabo
        const fg = new THREE.Group(); fg.rotation.x = -.6; fg.userData.fgm = 1; g.add(fg); oniShell(fg, 'aka');
        const bone = new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#5a3a08', emissiveIntensity: .2, roughness: .45 });
        [-1, 1].forEach(sx => { const h = oniHorn(.75, sx * .34, .14, bone, 1); onDrop(h, sx * .55, .8, .25); g.add(h); });
        const hair = new THREE.MeshStandardMaterial({ color: '#160a0c', roughness: .75, metalness: .1 });
        const roots = []; for (let i = 0; i < 34; i++) { const a = -1.5 + (i / 33) * 3, k = i % 3; roots.push([Math.sin(a) * .72, .55 + k * .1, -Math.cos(a) * .72 + .1, .8 + (k * .25) + .2 * Math.sin(i * 7), Math.sin(a) * .25]); }
        oniStrands(g, roots, .62, .055, hair, 'mane');
        const club = new THREE.Group(); club.userData.kanabo = 1; g.add(club);
        const iron = new THREE.MeshStandardMaterial({ color: '#34343e', metalness: .85, roughness: .32, flatShading: true }), steel = new THREE.MeshStandardMaterial({ color: '#c8c8d2', metalness: .95, roughness: .18 });
        club.add(new THREE.Mesh(new THREE.CylinderGeometry(.15, .07, 1.15, 8), iron));
        for (let row = 0; row < 6; row++) for (let i = 0; i < 8; i++) { const yy = -.3 + row * .14, rr = .085 + (yy + .58) * .057, a = i / 8 * Math.PI * 2 + row * .39, st = new THREE.Mesh(new THREE.ConeGeometry(.03, .08, 5), steel); st.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); club.add(st); }
        [.56, -.38].forEach(yy => { const b = new THREE.Mesh(new THREE.CylinderGeometry(yy > 0 ? .16 : .1, yy > 0 ? .16 : .1, .05, 10), steel); b.position.y = yy; club.add(b); });
        const wrap = new THREE.Mesh(new THREE.CylinderGeometry(.066, .066, .26, 8), new THREE.MeshStandardMaterial({ color: '#8a1a10', roughness: .8 })); wrap.position.y = -.52; club.add(wrap);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.06, .015, 6, 14), steel); ring.position.y = -.7; club.add(ring);
        const thr = glowSprite('#ff7a1a', .5, .7); oniPlace('aka', thr, 0, -.55, -.05); fg.add(thr); thr.userData.throat = 1;
        break; }
      case 'aooni': {   // «Ао-они» (premium): a sculpted blue demon — a heavy brow, a wide fanged grin, one spiralled horn, a white shaggy mane, brows and beard; juzu prayer beads; three onibi wisps
        const fg = new THREE.Group(); fg.rotation.x = -.6; fg.userData.fgm = 1; g.add(fg); oniShell(fg, 'ao');
        const bone = new THREE.MeshStandardMaterial({ color: '#eef6ff', emissive: '#3a6aa0', emissiveIntensity: .25, roughness: .35 });
        const h = oniHorn(1.0, -.14, .18, bone, 1); onDrop(h, 0, .9, .3); g.add(h);
        const fur = new THREE.MeshStandardMaterial({ color: '#e8eef8', roughness: .85 });
        const roots = []; for (let i = 0; i < 30; i++) { const a = -1.45 + (i / 29) * 2.9, k = i % 3; roots.push([Math.sin(a) * .74, .5 + k * .1, -Math.cos(a) * .74 + .05, .8 + k * .2 + .15 * Math.sin(i * 5), Math.sin(a) * .3]); }
        oniStrands(g, roots, .55, .05, fur, 'mane');
        const wood = new THREE.MeshStandardMaterial({ color: '#4a2412', roughness: .5 }), jade = new THREE.MeshStandardMaterial({ color: '#3dffa2', emissive: '#0a6a3a', emissiveIntensity: .5, roughness: .2 });
        for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? .075 : .05, 10, 8), i === 0 ? jade : wood); b.position.set(Math.sin(a) * .95, -.42 + Math.cos(a) * .06, Math.cos(a) * .95); g.add(b); }   // the juzu, a jade bead at the front
        for (let i = 0; i < 3; i++) { const w = new THREE.Group(); w.userData.onibi = i; g.add(w); w.add(glowSprite('#3d8bff', 1.0, .85)); w.add(glowSprite('#9ff4ff', .45, 1)); for (let k = 1; k < 4; k++) { const tl = glowSprite('#3d8bff', .5 - k * .1, .55 - k * .12); tl.userData.ftail = k; w.add(tl); } }
        const thr = glowSprite('#5fe8ff', .45, .6); oniPlace('ao', thr, 0, -.55, -.05); fg.add(thr); thr.userData.throat = 1;
        break; }
      case 'hannya': {   // «Хання» (premium): a sculpted ivory noh mask — high painted brows, horn bumps, hollow cheeks, gold metal eyes, a wide grin of teeth, aged craquelure; long ringed gold horns; black hair; a red cord; sakura; a torii appears behind
        const fg = new THREE.Group(); fg.rotation.x = -.6; fg.userData.fgm = 1; g.add(fg); oniShell(fg, 'hannya');
        const gold = new THREE.MeshStandardMaterial({ color: '#ffe08a', emissive: '#8a5a00', emissiveIntensity: .35, metalness: .9, roughness: .2 });
        [-1, 1].forEach(sx => { const h = oniHorn(.9, sx * .42, .12, gold, 1); onDrop(h, sx * .42, .85, .3); g.add(h); });
        const hairM = new THREE.MeshStandardMaterial({ color: '#120c18', roughness: .4, metalness: .3 });
        [-1, 1].forEach(sx => { for (let i = 0; i < 9; i++) { const len = .9 + (i % 3) * .22, st = new THREE.Mesh(new THREE.CylinderGeometry(.04, .006, len, 5), hairM); st.geometry.translate(0, -len / 2, 0); const pv = new THREE.Group(); onDrop(pv, sx * .9, .5 - i * .03, .25 - i * .12, .96); pv.quaternion.identity(); pv.add(st); st.rotation.z = sx * (.12 + i * .03); pv.userData.hair = sx * (i + 1); g.add(pv); } });
        for (let i = 0; i < 26; i++) { const a = -1.2 + i / 25 * 2.4, st = oniHorn(.3, Math.sin(a) * .1, .035, hairM, 0); onDrop(st, Math.sin(a) * .62, .78, -Math.cos(a) * .55 - .1, .93); g.add(st); }   // the hair parting over the top
        const cord = new THREE.MeshStandardMaterial({ color: '#c8102e', roughness: .7 }), cr = new THREE.Mesh(new THREE.TorusGeometry(1.0, .028, 6, 60, Math.PI * 1.04), cord); cr.rotation.x = -Math.PI / 2; cr.position.y = .15; g.add(cr);
        const petal = new THREE.MeshBasicMaterial({ color: '#ffb7d0', side: THREE.DoubleSide, transparent: true, opacity: .95 }), pg = new THREE.CircleGeometry(.07, 5); pg.scale(1, .6, 1);
        for (let i = 0; i < 12; i++) { const p = new THREE.Mesh(pg, petal); p.userData.petal = i; g.add(p); }
        const tor = new THREE.Group(); tor.position.set(0, .2, -1.55); tor.userData.torii = 1; g.add(tor);
        const red = new THREE.MeshBasicMaterial({ color: '#e0283c', transparent: true, opacity: 0, depthWrite: false }), blk = new THREE.MeshBasicMaterial({ color: '#1a0a0a', transparent: true, opacity: 0, depthWrite: false });
        [-1, 1].forEach(sx => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, 1.5, 8), red); p.position.set(sx * .6, 0, 0); tor.add(p); });
        const k1 = new THREE.Mesh(new THREE.BoxGeometry(1.75, .1, .12), blk); k1.position.y = .78; tor.add(k1); const k2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, .08, .1), red); k2.position.y = .55; tor.add(k2);
        break; }
      case 'heartwings': case 'starwings': case 'firewings': {   // wings of separate feathers that fan out and flap (were one white blob)
        const P = { heartwings: [['#ff4f8a', '#ff9ec4', '#ffd1e8', '#ffd23f'], '#ff4f9a', 0], starwings: [['#ff4fd8', '#b26bff', '#22e6ff', '#3dffa2', '#ffd23f'], '#ffffff', 1], firewings: [['#ff3d00', '#ff6a00', '#ff9a3d', '#ffd23f'], '#ff9a3d', 2] }[type];
        const mats = P[0].map(c => P[2] ? new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: P[2] === 1 ? .6 : .85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
          : new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .4, side: THREE.DoubleSide }));
        const fGeo = new THREE.SphereGeometry(.5, 14, 8);
        [-1, 1].forEach(sx => { const w = new THREE.Group(); w.position.set(sx * .55, .4, -.35); w.rotation.y = -sx * .35; w.scale.setScalar(type === 'firewings' ? 1 : 1.3); w.userData.fwing = sx; g.add(w);
          for (let i = 0; i < 7; i++) { const k = i / 6, ang = -.45 + k * 1.45, len = .7 + Math.sin(k * Math.PI) * .55 + (1 - k) * .25, fp = new THREE.Group(); fp.rotation.z = sx * ang; w.add(fp);
            const fe = new THREE.Mesh(fGeo, mats[i % mats.length]); fe.scale.set(len, .15, .045); fe.position.x = sx * len * .5; fp.add(fe);
            if (P[2] && i % 2 === 0) { const tip = glowSprite(P[1], .55 + k * .3, .8); tip.position.x = sx * len * .95; tip.userData.flick = .55 + k * .3; fp.add(tip); } }
          const sh = glowSprite(P[1], 1.3, .5); w.add(sh); });
        break; }
      case 'mimicmaw': {   // «Мимик»: now and then the chest shows its mouth full of teeth
        const maw = new THREE.Group(); maw.position.set(0, -.12, .78); maw.userData.maw = 1; g.add(maw);
        const inside = new THREE.Mesh(new THREE.SphereGeometry(.5, 18, 10), basic('#2a0008')); inside.scale.set(1, .55, .3); maw.add(inside);
        const tongue = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8), new THREE.MeshStandardMaterial({ color: '#ff4f7a', emissive: '#7a0020', emissiveIntensity: .5, roughness: .4 })); tongue.scale.set(1, .35, .6); tongue.position.set(0, -.12, .08); maw.add(tongue);
        const tooth = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#6a5a40', emissiveIntensity: .35, roughness: .3 });
        [1, -1].forEach(up => { for (let i = 0; i < 7; i++) { const a = (i - 3) / 3 * .95, t = new THREE.Mesh(new THREE.ConeGeometry(.055, .2, 6), tooth); t.position.set(Math.sin(a) * .44, up * (.2 - Math.abs(a) * .06), .08 + Math.cos(a) * .1); t.rotation.x = up > 0 ? Math.PI : 0; maw.add(t); } });
        [-1, 1].forEach(sx => { const e = glowSprite('#ffd23f', .5, .9); e.position.set(sx * .3, .42, .85); e.userData.mEye = 1; g.add(e); });
        break; }
      case 'frostbreath': {   // «Морозец»: frosty breath puffs out in front, snowflakes circle round
        for (let i = 0; i < 4; i++) { const p = glowSprite('#e8fbff', .5, .55); p.userData.puff = i; g.add(p); }
        const ice = new THREE.MeshBasicMaterial({ color: '#e8fbff' });
        for (let i = 0; i < 5; i++) { const fl = new THREE.Group(); fl.userData.orb = i / 5 * Math.PI * 2; g.add(fl); for (let k = 0; k < 3; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(.035, .3, .035), ice); bar.rotation.z = k * Math.PI / 3; fl.add(bar); } fl.add(glowSprite('#9fe8ff', .6, .5)); }
        break; }
      case 'tentacles': {   // «Бездна»: shadow tentacles reach out and curl
        const tm = new THREE.MeshStandardMaterial({ color: '#06122a', emissive: '#031830', emissiveIntensity: .8, roughness: .5 });
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, piv = new THREE.Group(); piv.position.set(Math.cos(a) * .7, -.35, Math.sin(a) * .7); piv.rotation.y = -a; piv.userData.tent = i; g.add(piv);
          const pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(new THREE.Vector3(u * 1.5, -.1 + Math.sin(u * 2.4) * .35, Math.sin(u * 4) * .22 * u)); }
          const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .1, 6), tm); piv.add(tube);
          [2, 3, 4].forEach(k => { const s2 = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), basic('#22e6ff')); s2.position.copy(pts[k]).add(new THREE.Vector3(0, .09, 0)); piv.add(s2); });
          const tip = glowSprite('#22e6ff', .45, .8); tip.position.copy(pts[6]); piv.add(tip); }
        break; }
      case 'raycrown': {   // «Абсолют»: a big crown of stars and a halo of rays behind it
        for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.star, color: i % 2 ? '#ffffff' : '#ffd23f', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(i % 2 ? .38 : .52); sp.userData.orb = i / 9 * Math.PI * 2; g.add(sp); }
        { const h = M(new THREE.TorusGeometry(.62, .035, 6, 48), basic('#fff6c8'), 0, 1.4, 0); h.rotation.x = Math.PI / 2; h.add(glowSprite('#ffd23f', 2.2, .55)); }
        const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: rayTex(), color: '#ffe9a0', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); rays.scale.setScalar(3.4); rays.position.set(0, .9, -.3); rays.userData.rays = 1; g.add(rays);
        break; }
      case 'qdots': {   // «Квантовый скачок»: quantum dots jump around the drop
        ['#ff2d55', '#22e6ff', '#ffd23f', '#ffffff', '#ff2d55', '#22e6ff'].forEach((c, i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), basic(c)); d.add(glowSprite(c, .5, .9)); d.userData.qd = i; g.add(d); });
        break; }
      case 'sprout': { M(new THREE.CylinderGeometry(.03, .04, .4, 6), basic('#3dffa2'), 0, 1.15, 0); [-1, 1].forEach(sx => { const lf = M(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshStandardMaterial({ color: '#3dffa2', emissive: '#0b6e3e', emissiveIntensity: .7 }), sx * .2, 1.38 + (sx > 0 ? .05 : 0), 0); lf.scale.set(1, .35, .6); lf.rotation.z = sx * .5; lf.userData.leaf = sx; }); break; }
    }
    return g;
  }
  function animateHead(v, now) {
    if (v.evo) evoTick(v, now);
    const g = v.head; if (!g) return;
    const t = now / 1000;
    switch (g.userData.type) {
      case 'flame': g.children.forEach((o, i) => { o.scale.setScalar(o.userData.base * (.85 + Math.random() * .3)); o.position.y = 1.15 + i * .2 + Math.sin(t * 9 + i) * .03; }); break;
      case 'antenna': g.children.forEach(o => { if (o.userData.tip) o.position.y = 1.45 + Math.sin(t * 5 + o.userData.tip) * .04; }); break;
      case 'halo': g.children[0].position.y = 1.42 + Math.sin(t * 2) * .06; break;
      case 'b_brood': g.children.forEach(o => { if (o.userData.wing) o.rotation.z = o.userData.wing * (.35 + Math.sin(t * 38) * .45); }); break;
      case 'b_giant': g.children.forEach(o => { if (o.userData.pulse) o.children[0].scale.setScalar(1.8 * (.8 + .25 * Math.max(0, Math.sin(t * 3)))); }); break;
      case 'b_hunter': g.children.forEach(o => { if (o.userData.fin) o.rotation.z = o.userData.fin * (.45 + Math.sin(t * 14) * .08); if (o.userData.streak != null) o.position.z = -.9 - ((t * 3 + o.userData.streak * .33) % 1) * 1.1; }); break;
      case 'b_queen': g.children.forEach(o => { if (o.userData.orb != null) { const a = o.userData.orb + t * 2.2; o.position.set(Math.cos(a) * .8, 1.15 + Math.sin(t * 4 + o.userData.orb) * .12, Math.sin(a) * .8); } }); break;
      case 'b_frost': g.children.forEach(o => { if (o.userData.frostSpin) o.rotation.y = t * .6; }); break;
      case 'b_mimic': g.children.forEach(o => { if (o.userData.frill != null) o.rotation.x = Math.sin(t * 2 + o.userData.frill * .5) * .15; if (o.userData.eye) { o.position.y = 1.6 + Math.sin(t * 2.3) * .06; o.rotation.y = Math.sin(t * .9) * .9; o.rotation.x = Math.sin(t * 1.3) * .4; } }); break;
      case 'b_split': g.children.forEach(o => { if (o.userData.orb != null) { const a = o.userData.orb + t * 1.6; o.position.set(Math.cos(a) * o.userData.r, 1.3 + Math.sin(t * 3 + o.userData.orb) * .08, Math.sin(a) * o.userData.r); }
        if (o.userData.mitosis) { const k = (Math.sin(t * 1.8) + 1) / 2; o.children.forEach(h => { if (h.userData.half) h.position.x = h.userData.half * (.04 + k * .16); }); } }); break;
      case 'b_colossus': g.children.forEach(o => { if (o.userData.rune != null) o.material.opacity = .45 + .5 * Math.max(0, Math.sin(t * 2.5 + o.userData.rune)); }); break;
      case 'b_colossus2': g.children.forEach(o => { if (o.userData.orb != null) { const a = o.userData.orb - t * 1.2; o.position.set(Math.cos(a) * o.userData.r, 1.25 + Math.sin(t * 2 + o.userData.orb) * .1, Math.sin(a) * o.userData.r); o.rotation.y = t * 2; } }); break;
      case 'gem': g.children[0].rotation.y = t * 1.6; g.children[0].position.y = 1.5 + Math.sin(t * 2.4) * .08; break;
      case 'star': g.children[0].material.rotation = t * .8; g.children[0].position.y = 1.5 + Math.sin(t * 2) * .07; break;
      case 'wings': g.children.forEach(o => { if (o.userData.wing) o.rotation.z = o.userData.wing * (.5 + Math.sin(t * 7) * .25); }); break;
      case 'planet': g.children[0].rotation.y = t * 1.2; g.children[0].position.y = 1.45 + Math.sin(t * 2) * .06; break;
      case 'snowflake': { const f = g.children[0]; f.rotation.set(-.45, Math.sin(t * .6) * .4, t * .6); f.position.y = 1.42 + Math.sin(t * 1.6) * .05; break; }
      case 'propeller': g.children.forEach(o => { if (o.userData.spin) o.rotation.y = t * 14; }); break;
      case 'windkey': { const k = g.children[0], p = v.mesh.position, u = g.userData, d = u.px === undefined ? 0 : hyp(p.x - u.px, p.z - u.pz); u.px = p.x; u.pz = p.z; u.sp = (u.sp || 0) * .9 + Math.min(1, d * 3) * .1; u.a = (u.a || 0) + .03 + u.sp * .5; k.rotation.z = u.a; break; }
      case 'moons': g.children.forEach(o => { if (o.userData.orb !== undefined) { const a = o.userData.orb + t * 1.8; o.position.set(Math.cos(a) * .45, 1.45 + Math.sin(a * 2) * .06, Math.sin(a) * .45); } }); break;
      case 'coins': g.children.forEach(o => { o.rotation.y = t * (1 + o.userData.coin * .3); }); g.position.y = -.1 + Math.sin(t * 2) * .03; break;
      case 'nova': g.children[0].rotation.z = t * 1.5; g.children[0].scale.setScalar(1 + Math.sin(t * 4) * .08); break;
      case 'laurel': g.rotation.y = Math.sin(t * 1.2) * .25; break;
      case 'prism': g.children[0].rotation.set(t * .9, t * 1.4, 0); g.children[0].position.y = 1.5 + Math.sin(t * 2.2) * .07; break;
      case 'golemcrown': g.rotation.y = t * .5; g.children.forEach(o => { if (o.userData.gtop) o.position.y = 1.58 + Math.sin(t * 2) * .06; else if (o.userData.gc !== undefined) o.scale.y = 1.9 + Math.sin(t * 3 + o.userData.gc) * .25; }); break;
      case 'banner': g.children.forEach(o => { const B = o.userData.flag; if (!B) return; const P = o.geometry.attributes.position, A = P.array; for (let j = 0; j < A.length; j += 3) { const u = B[j]; A[j + 2] = Math.sin(t * 7 - u * 9) * u * .22; A[j + 1] = B[j + 1] - Math.sin(t * 5 - u * 7) * u * .04; } P.needsUpdate = true; o.rotation.y = Math.sin(t * 1.3) * .2; }); break;
      case 'crystals': g.children.forEach(o => { const a = o.userData.orb + t * 1.4; o.position.set(Math.cos(a) * .32, 1.45 + Math.sin(t * 2 + o.userData.orb) * .08, Math.sin(a) * .32); o.rotation.y = t * 2; }); break;
      case 'ring': g.rotation.y = t * .35; break;
      case 'cap': g.children[0].rotation.y = t * .3; g.position.y = -.1 + Math.sin(t * 2.4) * .03; break;
      case 'icecrown': g.children.forEach(o => { if (o.userData.ice !== undefined) o.material.emissiveIntensity = .6 + .4 * Math.sin(t * 4 + o.userData.ice); }); break;
      case 'gradcap': g.children.forEach(o => { if (o.userData.tassel) o.rotation.z = Math.sin(t * 3) * .4; }); break;
      case 'shards': g.children.forEach(o => { const a = o.userData.orb + t * 1.1; o.position.set(Math.cos(a) * 1.45, Math.sin(a * 2) * .3, Math.sin(a) * 1.45); o.rotation.y = t * 2; }); break;
      case 'swarm': g.children.forEach((o, i) => { const a = o.userData.orb + t * (1.4 + (i % 3) * .3); o.position.set(Math.cos(a) * o.userData.r, .3 + Math.sin(t * 3 + i) * .25, Math.sin(a) * o.userData.r); }); break;
      case 'portal': g.children.forEach(o => { if (o.userData.port) { o.rotation.y = t * o.userData.port * .9; o.rotation.x = Math.sin(t * .7) * .4; } }); break;
      case 'stem': g.children.forEach(o => { if (o.userData.flick) o.scale.setScalar(o.userData.base * (.8 + Math.random() * .3)); if (o.userData.leaf) o.rotation.z = Math.sin(t * 2) * .2; }); break;
      case 'cuphandles': g.children.forEach(o => { if (o.userData.twinkle) { o.position.set(Math.sin(t * 1.3) * .7, 1 + Math.sin(t * 2.1) * .2, .55); o.scale.setScalar(.6 + .5 * Math.abs(Math.sin(t * 4))); } }); break;
      case 'crest': g.children[0].rotation.y = Math.sin(t * 1.2) * .5; g.children[0].position.y = 1.5 + Math.sin(t * 2) * .05; break;
      case 'starcrown': g.children.forEach(o => { if (o.userData.orb !== undefined) { const a = o.userData.orb + t * .9; o.position.set(Math.cos(a) * .5, 1.42 + Math.sin(t * 3 + o.userData.orb) * .05, Math.sin(a) * .5); o.material.rotation = t; } }); break;
      case 'coincrown': g.children.forEach(o => { if (o.userData.coin !== undefined) o.position.y = 1.25 + Math.sin(t * 3 + o.userData.coin) * .05; }); g.rotation.y = t * .6; break;
      case 'fragments': g.children.forEach((o, i) => { const a = o.userData.orb + t * (.8 + (i % 3) * .3), k = .5 + .5 * Math.sin(t * 1.5 + i); o.position.set(Math.cos(a) * o.userData.r * (1 + k * .4), Math.sin(t * 2 + i) * .4, Math.sin(a) * o.userData.r * (1 + k * .4)); o.rotation.set(t * 2, t * 3, 0); o.scale.setScalar(.6 + (1 - k) * .6); }); break;
      case 'sprout': g.children.forEach(o => { if (o.userData.leaf) o.rotation.z = o.userData.leaf * (.5 + Math.sin(t * 2.5) * .12); }); break;
      case 'icetail': g.children.forEach(o => { if (o.userData.tail !== undefined) { o.position.y = o.userData.by + Math.sin(t * 3 + o.userData.tail) * .05; o.rotation.z = o.userData.tail + t * .8; } }); break;
      case 'beams': g.children[0].rotation.y = t * 2.6; break;
      case 'snowcrown': g.children.forEach(o => { const i = o.userData.snow; if (i === undefined) return; const p = (t * .35 + i * .083) % 1, a = i * 2.39 + t * .3, rr = .75 + (i % 4) * .18; o.position.set(Math.cos(a) * rr, 2.0 - p * 2.6, Math.sin(a) * rr); o.material.opacity = Math.sin(p * Math.PI) * .95; }); break;
      case 'innerwhale': g.children.forEach(o => { const u = o.userData;
          if (u.whale) { const a = t * .7; o.position.set(Math.cos(a) * .42, .05 + Math.sin(t * 1.3) * .12, Math.sin(a) * .42); o.rotation.y = -a; o.rotation.z = Math.sin(t * 1.3) * .2; o.children.forEach(q => { if (q.userData.wtail) q.rotation.x = Math.sin(t * 4) * .4; }); }
          if (u.fish !== undefined) { const a = -t * .9 + u.fish * .3, rr = .6 + (u.fish % 3) * .06; o.position.set(Math.cos(a) * rr, -.25 + Math.sin(t * 2 + u.fish) * .06 + (u.fish % 2) * .1, Math.sin(a) * rr); o.rotation.y = -a + Math.PI; }
          if (u.wstar !== undefined) { const a = t * .7 - .3 - u.wstar * .14; o.position.set(Math.cos(a) * .42, .05 + Math.sin((t - u.wstar * .2) * 1.3) * .12, Math.sin(a) * .42); o.material.opacity = .9 - u.wstar * .08; } }); break;
      case 'onimask': g.children.forEach(o => { const u = o.userData; if (u.katana) { o.position.y = .8 + Math.sin(t * 1.6) * .04; o.children.forEach(q => { if (q.userData.edge) q.material.color.setHSL(.97, 1, .5 + .2 * Math.sin(t * 6)); }); }
          if (u.tassel) o.rotation.z = Math.sin(t * 2 + u.tassel) * .15;
          if (u.fgm) { oniFaceAnim(o, t, .7); o.children.forEach(q => { if (q.userData.edge) q.material.color.setHSL(.97, 1, .45 + .15 * Math.sin(t * 3)); }); } }); break;
      case 'akaoni': g.children.forEach(o => { const u = o.userData;
          if (u.kanabo) { const a = t * 1.1; o.position.set(Math.cos(a) * 1.6, .45 + Math.sin(t * 2.2) * .12, Math.sin(a) * 1.6); o.rotation.set(Math.sin(t * 1.3) * .5, -a, 1.0 + Math.sin(a * 2) * .3); }
          if (u.mane !== undefined) o.rotation.x = Math.sin(t * 3 + u.mane) * .08;
          if (u.fgm) oniFaceAnim(o, t, 1.3); }); break;
      case 'aooni': g.children.forEach(o => { const u = o.userData;
          if (u.onibi !== undefined) { const a = t * .9 + u.onibi * 2.094; o.position.set(Math.cos(a) * 1.5, .35 + Math.sin(t * 2 + u.onibi * 2) * .22, Math.sin(a) * 1.5); o.scale.setScalar(.85 + .2 * Math.sin(t * 13 + u.onibi * 5)); o.children.forEach(q => { if (q.userData.ftail) q.position.set(-Math.sin(a) * q.userData.ftail * -.12, q.userData.ftail * .1, Math.cos(a) * q.userData.ftail * -.12); }); }
          if (u.mane !== undefined) o.rotation.x = Math.sin(t * 2 + u.mane) * .07;
          if (u.fgm) oniFaceAnim(o, t, 1.6); }); break;
      case 'hannya': g.children.forEach(o => { const u = o.userData;
          if (u.hair) { o.rotation.x = Math.sin(t * 2.2 + Math.abs(u.hair) * .7) * .22; o.rotation.z = Math.sin(t * 1.6 + u.hair) * .08; }
          if (u.petal !== undefined) { const a = t * .8 + u.petal * .52, rr = 1.3 + (u.petal % 3) * .15; o.position.set(Math.cos(a) * rr, .3 + ((t * .25 + u.petal * .083) % 1) * 1.2 - .5, Math.sin(a) * rr); o.rotation.set(t * 2 + u.petal, t * 1.4, 0); }
          if (u.torii) { const c = (t % 9) / 9, op = c < .6 ? 0 : Math.sin((c - .6) / .4 * Math.PI) * .9; o.children.forEach(q => q.material.opacity = op); o.position.y = .2 - (1 - op) * .25; }
          if (u.fgm) oniFaceAnim(o, t, .9); }); break;
      case 'icedragon': { if (!g._drg) { const dg = g.children.find(o => o.userData.drot), hd = dg.children.find(o => o.userData.dhead); g._drg = { dg, hd, jaw: hd.children.find(o => o.userData.djaw), br: hd.children.find(o => o.userData.dbr) }; }
        const G = g._drg; G.dg.rotation.y = -t * .22; G.dg.position.y = Math.sin(t * 1.3) * .04;
        const op = Math.max(0, Math.sin(t * .9)); G.jaw.rotation.x = op * op * .45; G.br.material.opacity = op > .7 ? (op - .7) * 2.5 : 0; G.br.scale.setScalar(.4 + op * .5);
        G.hd.children.forEach(o => { if (o.userData.wsx) o.rotation.z = o.userData.wsx * (1.1 + Math.sin(t * 2.5 + o.userData.wsx) * .25); });
        break; }
      case 'heartwings': case 'starwings': case 'firewings': { const fl = g.userData.type === 'firewings'; g.children.forEach(o => { const sx = o.userData.fwing; if (!sx) return; o.rotation.z = sx * Math.sin(t * (fl ? 7 : 5)) * .2; o.rotation.x = Math.sin(t * (fl ? 7 : 5) + 1) * .08;
        if (fl) o.traverse(q => { if (q.userData.flick) q.scale.setScalar(q.userData.flick * (.75 + Math.random() * .45)); }); }); break; }
      case 'mimicmaw': { const p = (t + 1.3) % 4.2, k = p < 1.1 ? Math.sin(Math.min(1, p / 1.1) * Math.PI) : 0; g.children.forEach(o => { if (o.userData.maw) { o.visible = k > .03; o.scale.set(1, .15 + k * .85, 1); } if (o.userData.mEye) o.material.opacity = .25 + .75 * k; }); break; }
      case 'frostbreath': g.children.forEach(o => { const u = o.userData; if (u.puff !== undefined) { const p = (t * .55 + u.puff * .25) % 1; o.position.set(Math.sin(t * 2 + u.puff) * .08, -.05 + p * .25, .95 + p * 1.1); o.scale.setScalar(.35 + p * 1.1); o.material.opacity = .55 * Math.sin(p * Math.PI); }
        else if (u.orb !== undefined) { const a = u.orb + t * .9; o.position.set(Math.cos(a) * 1.35, .45 + Math.sin(t * 2 + u.orb) * .15, Math.sin(a) * 1.35); o.rotation.set(t, t * 1.3, 0); } }); break;
      case 'tentacles': g.children.forEach(o => { const i = o.userData.tent; if (i === undefined) return; o.rotation.z = Math.sin(t * 1.3 + i) * .28; o.rotation.x = Math.sin(t * .9 + i * 1.7) * .25; }); break;
      case 'raycrown': g.children.forEach(o => { if (o.userData.orb !== undefined) { const a = o.userData.orb + t * .7; o.position.set(Math.cos(a) * .62, 1.45 + Math.sin(t * 3 + o.userData.orb) * .06, Math.sin(a) * .62); o.material.rotation = t; } else if (o.userData.rays) { o.material.rotation = t * .25; o.scale.setScalar(3.4 * (1 + Math.sin(t * 2) * .05)); } }); break;
      case 'qdots': g.children.forEach(o => { const i = o.userData.qd, st = Math.floor(t * 1.6 + i * .37), a = i * 1.05 + st * 2.2 + t * 1.4 * (i % 2 ? 1 : -1), rr = 1.25 + Math.abs(Math.sin(st * 7.3 + i * 2.1)) * .35; o.position.set(Math.cos(a) * rr, .1 + Math.sin(st + i) * .5, Math.sin(a) * rr); o.visible = ((t * 1.6 + i * .37) % 1) > .06; }); break;
    }
  }

  // ================= particles =================
  const PMAX = 1400;
  const pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 3);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pSiz = new Float32Array(PMAX).fill(1); pGeo.setAttribute('aS', new THREE.BufferAttribute(pSiz, 1));
  let pSz = 1;   // each particle has its own size: a trail grows with the drop that leaves it, everything else stays as it was
  const pMat = new THREE.PointsMaterial({ size: 1, map: dotTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  pMat.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aS;\n' + sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * aS;'); };
  const particles = new THREE.Points(pGeo, pMat); particles.frustumCulled = false; scene.add(particles);
  const pData = Array.from({ length: PMAX }, () => ({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, r: 0, g: 0, b: 0 }));
  const pAlive = new Uint8Array(PMAX), pActive = [];
  let pNext = 0;
  // eat effects get their own particles — 2.6× bigger, so a purchased effect reads on screen (also on «low» quality, with fewer of them)
  const EMAX = 900, ePos = new Float32Array(EMAX * 3), eCol = new Float32Array(EMAX * 3), eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3)); eGeo.setAttribute('color', new THREE.BufferAttribute(eCol, 3));
  const eMat = new THREE.PointsMaterial({ size: 2.6, map: dotTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const eParticles = new THREE.Points(eGeo, eMat); eParticles.frustumCulled = false; scene.add(eParticles);
  const eData = Array.from({ length: EMAX }, () => ({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, r: 0, g: 0, b: 0 }));
  const eAlive = new Uint8Array(EMAX), eActive = [];
  let eNext = 0;
  const tmpCol = new THREE.Color();
  function emit(x, y, z, color, n, speed, life, keep) {   // keep: eat effects stay on «low» quality, with a third of the particles
    if (fxTarget) return fxTarget.emit(x, y, z, color, n, speed, life);
    if (QUALITY === 'low') { if (!keep) return; n = Math.ceil(n / 3); }
    if (QUALITY === 'medium') n = Math.ceil(n / 2);
    tmpCol.set(color);
    const P = keep ? ePos : pPos, D = keep ? eData : pData, AL = keep ? eAlive : pAlive, AC = keep ? eActive : pActive, MX = keep ? EMAX : PMAX;
    // 2.7 FPS: at most this many live particles by quality — the owner's drops came with 200–530 of them on screen
    { const cap = QUALITY === 'high' ? 900 : QUALITY === 'medium' ? 350 : 150; if (AC.length >= cap) return; n = Math.min(n, cap - AC.length); }
    for (let i = 0; i < n; i++) {
      const slot = keep ? eNext : pNext, d = D[slot], k = slot * 3;
      if (!AL[slot]) { AL[slot] = 1; AC.push(slot); }
      if (keep) eNext = (eNext + 1) % MX; else pNext = (pNext + 1) % MX;
      const a = Math.random() * Math.PI * 2, sp = speed * (0.35 + Math.random() * 0.8);
      d.vx = Math.cos(a) * sp; d.vz = Math.sin(a) * sp; d.vy = (Math.random() * 0.8 + 0.2) * sp * 0.5;
      P[k] = x; P[k + 1] = y; P[k + 2] = z; if (!keep) { pSiz[slot] = pSz; pGeo.attributes.aS.needsUpdate = true; }
      d.r = tmpCol.r; d.g = tmpCol.g; d.b = tmpCol.b;
      d.life = d.max = life * (0.6 + Math.random() * 0.6);
    }
  }
  function stepParticles(dt, data, pos, col, geo, alive, active, fade) {
    const drag = Math.exp(-3 * dt);
    for (let n = active.length - 1; n >= 0; n--) {
      const i = active[n], d = data[i], k = i * 3;
      d.life -= dt;
      if (d.life <= 0) {
        d.life = 0; col[k] = col[k + 1] = col[k + 2] = 0; alive[i] = 0;
        active[n] = active[active.length - 1]; active.pop();
        continue;
      }
      pos[k] += d.vx * dt; pos[k + 1] += d.vy * dt; pos[k + 2] += d.vz * dt;
      d.vx *= drag; d.vy = d.vy * drag - 6 * dt; d.vz *= drag;
      if (pos[k + 1] < 0.1) { pos[k + 1] = 0.1; d.vy = 0; }
      const f = Math.max(0, d.life / d.max), g = fade ? Math.min(1, f * 1.8) : f;   // eat particles stay bright longer, then fade
      col[k] = d.r * g; col[k + 1] = d.g * g; col[k + 2] = d.b * g;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  function updateParticles(dt) {
    if (eActive.length || eGeo.userData.dirty) { stepParticles(dt, eData, ePos, eCol, eGeo, eAlive, eActive, true); eGeo.userData.dirty = eActive.length > 0; }
    stepParticles(dt, pData, pPos, pCol, pGeo, pAlive, pActive, false);
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;
  }
  const cellColor = c => c.vis.glow.material.color;

  // icon sprites (hearts, stars, bolts) and floor shockwaves for eat effects
  function iconTex(paint) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 6; paint(x);
    return new THREE.CanvasTexture(cv);
  }
  const ICONS = {
    heart: iconTex(x => { x.beginPath(); x.moveTo(32, 54); x.bezierCurveTo(2, 32, 10, 4, 32, 20); x.bezierCurveTo(54, 4, 62, 32, 32, 54); x.fill(); }),
    star: iconTex(x => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); }),
    bolt: iconTex(x => { x.beginPath(); [[36, 4], [14, 36], [30, 36], [24, 60], [50, 26], [34, 26], [42, 4]].forEach(([a, b]) => x.lineTo(a, b)); x.fill(); }),
    petal: iconTex(x => { x.beginPath(); x.moveTo(32, 6); x.bezierCurveTo(54, 20, 50, 46, 32, 58); x.bezierCurveTo(14, 46, 10, 20, 32, 6); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(26, 6); x.lineTo(32, 16); x.lineTo(38, 6); x.fill(); }),
    leaf: iconTex(x => { x.beginPath(); x.moveTo(8, 56); x.bezierCurveTo(8, 20, 30, 6, 58, 6); x.bezierCurveTo(58, 34, 40, 56, 8, 56); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(10, 54); x.lineTo(50, 14); x.stroke(); }),
    square: iconTex(x => { x.fillRect(14, 14, 36, 36); }),
    drop: iconTex(x => { x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(48, 28, 52, 38, 52, 44); x.arc(32, 44, 20, 0, Math.PI); x.bezierCurveTo(12, 38, 16, 28, 32, 4); x.fill(); }),
    moon: iconTex(x => { x.beginPath(); x.arc(32, 32, 24, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(44, 24, 20, 0, Math.PI * 2); x.fill(); }),
    plus1: iconTex(x => { x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('+1', 32, 34); }),
    arrow: iconTex(x => { x.lineWidth = 5; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(8, 56); x.lineTo(50, 14); x.stroke(); x.beginPath(); x.moveTo(56, 8); x.lineTo(38, 14); x.lineTo(50, 26); x.fill(); x.beginPath(); x.moveTo(8, 56); x.lineTo(6, 44); x.lineTo(18, 46); x.fill(); }),
  };
  // 2.3 «Хронос» icons: a gear, a dial, a tick mark, numbers 1…12 and Roman numerals I…XII
  ICONS.gear = iconTex(x => { x.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = (i % 4 < 2) ? 28 : 22; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(32, 32, 8, 0, 6.29); x.fill(); x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 15, 0, 6.29); x.stroke(); });
  ICONS.clock = iconTex(x => { x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 25, 0, 6.29); x.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = i % 3 ? 2 : 4; x.beginPath(); x.moveTo(32 + Math.cos(a) * 17, 32 + Math.sin(a) * 17); x.lineTo(32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22); x.stroke(); } x.lineWidth = 3; x.beginPath(); x.moveTo(32, 32); x.lineTo(32, 14); x.moveTo(32, 32); x.lineTo(44, 36); x.stroke(); });
  ICONS.tick = iconTex(x => { x.fillRect(29, 10, 6, 44); });
  for (let k = 1; k <= 12; k++) { ICONS['n' + k] = iconTex(x => { x.font = 'bold 36px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(k), 32, 34); });
    ICONS['r' + k] = iconTex(x => { x.font = `bold ${k > 8 || k === 8 ? 22 : 30}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][k % 12], 32, 34); }); }
  // floor marks («Часовые отметины»), flashing dials («Тик-так») and frozen frames («Стоп-кадр») live in small pools
  const crMarks = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), decal(new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return { m, life: 0, max: 1 }; });
  let crMarkNext = 0;
  function crMark(x, z, icon, size, rot, color, L = 1) { const d = crMarks[crMarkNext]; crMarkNext = (crMarkNext + 1) % crMarks.length;
    d.m.material.map = ICONS[icon]; d.m.material.color.set(color); d.m.material.needsUpdate = true; d.m.position.set(x, .06, z); d.m.rotation.z = rot; d.m.scale.setScalar(size); d.life = d.max = 2.4 * L; d.m.visible = true; }
  const dialTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.strokeStyle = '#ffd27a'; x.lineWidth = 6; x.shadowColor = '#ffd27a'; x.shadowBlur = 8; x.beginPath(); x.arc(64, 64, 56, 0, 6.29); x.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = i % 3 ? 3 : 6; x.beginPath(); x.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); x.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); x.stroke(); } return new THREE.CanvasTexture(cv); })();
  const makeDials = (sc, n) => Array.from({ length: n }, () => { const g = new THREE.Group(); const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: dialTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); g.add(face);
    const hand = new THREE.Mesh(new THREE.PlaneGeometry(.08, .78), new THREE.MeshBasicMaterial({ color: '#ff4fd8', transparent: true, depthWrite: false, side: THREE.DoubleSide })); hand.geometry.translate(0, .39, 0); g.add(hand);
    g.visible = false; sc.add(g); return { g, face, hand, life: 0 }; });
  const crDials = makeDials(scene, 4);
  let crDialNext = 0;
  function crDial(x, y, z, r) { const d = crDials[crDialNext]; crDialNext = (crDialNext + 1) % crDials.length; d.g.position.set(x, y, z); d.g.scale.setScalar(1.2 + r * .6); d.life = 1.1; d.g.visible = true; }
  const crackTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#8a86a8'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#ffffff'; x.lineWidth = 2;
    let s0 = 7; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 12; k++) { let px = r() * 256, py = r() * 128; x.beginPath(); x.moveTo(px, py); for (let i = 0; i < 6; i++) { px += (r() - .5) * 50; py += (r() - .5) * 34; x.lineTo(px, py); } x.stroke(); } return new THREE.CanvasTexture(cv); })();
  const makeFrozen = (sc, n) => Array.from({ length: n }, () => { const m = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ map: crackTex, color: '#c8c4e8', transparent: true, opacity: .9 })); m.visible = false; sc.add(m); return { m, life: 0, done: true }; });
  const crFrozen = makeFrozen(scene, 4);
  let crFrozenNext = 0;
  let crFreezeTxt = null, crFreezeTxtT = 0;   // 2.7 «Стоп-кадр»: «00:00» over the frozen drop — time stopped
  function crFreeze(x, y, z, r, k = 1) { if (!crFreezeTxt) crFreezeTxt = textSprite('00:00', '#22e6ff'); const sz = (2.6 + r * .35) * Math.max(1, k * .8); crFreezeTxt.scale.set(sz, sz / 4, 1); crFreezeTxt.position.set(x, y + r * 1.5 + 1, z); crFreezeTxt.visible = true; crFreezeTxtT = .7;
    const d = crFrozen[crFrozenNext]; d.k = k; crFrozenNext = (crFrozenNext + 1) % crFrozen.length; d.m.position.set(x, y, z); d.m.scale.setScalar(r); d.r = r; d.life = .55; d.done = false; d.m.visible = true; }
  function crFxTick(dt) {
    if (crFreezeTxt && crFreezeTxt.visible) { crFreezeTxtT -= dt; crFreezeTxt.material.opacity = Math.min(1, crFreezeTxtT / .25); crFreezeTxt.position.y += dt * .8; if (crFreezeTxtT <= 0) crFreezeTxt.visible = false; }
    for (const d of crMarks) { if (!d.m.visible) continue; d.life -= dt; if (d.life <= 0) { d.m.visible = false; continue; } d.m.material.opacity = Math.min(1, d.life / d.max * 1.8); }
    crShowTick(dt, crDials, crFrozen, camera, (...a) => emit(...a, true));
  }
  function crShowTick(dt, dials, frozen, cam, emit) {   // also run by the item window with its own pieces, so the preview shows what the battle shows
    for (const d of dials) { if (!d.g.visible) continue; d.life -= dt; if (d.life <= 0) { d.g.visible = false; continue; } const p = Math.max(0, 1 - d.life); d.g.quaternion.copy(cam.quaternion);
      d.hand.rotation.z = -p * Math.PI * 2.2; d.face.material.opacity = d.hand.material.opacity = p < .15 ? p / .15 : Math.min(1, d.life / .3); }
    for (const d of frozen) { if (!d.m.visible) continue; d.life -= dt; d.m.material.opacity = .9 * Math.min(1, d.life / .15 + .2);
      if (d.life <= .12 && !d.done) { d.done = true; const p = d.m.position; emit(p.x, p.y, p.z, '#e8b05a', 46, (3 + d.r * .6) * d.k, 1.3); emit(p.x, p.y, p.z, '#ffd27a', 20, 2 * d.k, 1.6); emit(p.x, p.y, p.z, '#ffffff', 14, 8 * d.k, .3); }
      if (d.life <= 0) d.m.visible = false; }
  }
  const iconPool = Array.from({ length: 90 }, () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.visible = false; scene.add(sp);
    return { sp, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 1 };
  });
  let iconNext = 0;
  function emitIcons(x, y, z, icon, color, n, size) {
    if (fxTarget) return fxTarget.icons(x, y, z, icon, color, n, size);
    for (let i = 0; i < n; i++) {
      const d = iconPool[iconNext]; iconNext = (iconNext + 1) % iconPool.length;
      const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 6;
      d.sp.material.map = ICONS[icon]; d.sp.material.color.set(color); d.sp.material.needsUpdate = true;
      d.sp.position.set(x, y, z); d.vx = Math.cos(a) * sp; d.vz = Math.sin(a) * sp; d.vy = 6 + Math.random() * 6;
      d.size = size * (0.7 + Math.random() * 0.6); d.life = d.max = 0.9 + Math.random() * 0.4; d.sp.visible = true; d.spin = 0; d.grow = 0; d.g = 9; d.sp.material.rotation = 0;
    }
  }
  function trailIcon(x, y, z, icon, color, size, fall = 1, S = 1, L = 1) {   // S, L: how much bigger the trail is drawn and how much longer it hangs behind a big drop
    if (fxTarget) return fxTarget.icons(x, y, z, icon, color, 1, size, true);
    if (QUALITY === 'low') return;
    const d = iconPool[iconNext]; iconNext = (iconNext + 1) % iconPool.length;
    d.sp.material.map = ICONS[icon]; d.sp.material.color.set(color); d.sp.material.needsUpdate = true; d.sp.material.rotation = Math.random() * 6.28;
    d.sp.position.set(x + (Math.random() - .5) * S, y, z + (Math.random() - .5) * S); d.vx = (Math.random() - .5) * 2 * S / L; d.vz = (Math.random() - .5) * 2 * S / L; d.vy = 3.5 * fall * S / L; d.g = 9 * S / (L * L);
    d.size = size * (.7 + Math.random() * .5); d.life = d.max = (1 + Math.random() * .5) * L; d.sp.visible = true; d.spin = 0; d.grow = 0; return d;
  }
  const waves = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), decal(new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
    m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
    return { m, life: 0, max: 1, r0: 1, r1: 3 };
  });
  let waveNext = 0;
  function wave(x, z, color, r0, r1, life) {
    if (fxTarget) return fxTarget.wave(x, z, color, r0, r1, life);
    const w = waves[waveNext]; waveNext = (waveNext + 1) % waves.length;
    w.m.position.set(x, 0.08, z); w.m.material.color.set(color); w.r0 = r0; w.r1 = r1; w.life = w.max = life; w.m.visible = true;
  }
  function updateFx(dt) {
    crFxTick(dt); trailExtrasTick(dt);
    for (const d of iconPool) {
      if (!d.sp.visible) continue;
      d.life -= dt;
      if (d.life <= 0) { d.sp.visible = false; continue; }
      d.sp.position.x += d.vx * dt; d.sp.position.y += d.vy * dt; d.sp.position.z += d.vz * dt; if (d.spin) d.sp.material.rotation += d.spin * dt;
      d.vy -= (d.g || 9) * dt; d.vx *= 0.97; d.vz *= 0.97;
      const f = d.life / d.max; d.sp.material.opacity = Math.min(1, f * 1.6); d.sp.scale.setScalar(d.size * (d.grow ? 1.7 - .7 * f : 0.6 + 0.4 * f));
    }
    for (const w of waves) {
      if (!w.m.visible) continue;
      w.life -= dt;
      if (w.life <= 0) { w.m.visible = false; continue; }
      const f = w.life / w.max; w.m.scale.setScalar(w.r0 + (w.r1 - w.r0) * (1 - f)); w.m.material.opacity = f;
    }
  }
  // ---- 2.8: new pieces for the reworked effects (the cosmetics review) ----
  Object.assign(ICONS, {
    coin: iconTex(x => { x.beginPath(); x.ellipse(32, 32, 22, 22, 0, 0, 6.29); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3; x.beginPath(); x.ellipse(32, 32, 15, 15, 0, 0, 6.29); x.stroke(); x.globalAlpha = .45; x.font = 'bold 20px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', 32, 33); }),
    twinkle: iconTex(x => { x.beginPath(); x.moveTo(32, 2); x.quadraticCurveTo(35, 29, 62, 32); x.quadraticCurveTo(35, 35, 32, 62); x.quadraticCurveTo(29, 35, 2, 32); x.quadraticCurveTo(29, 29, 32, 2); x.fill(); }),
    cloud: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
      [[32, 34, 22], [20, 36, 14], [44, 36, 14], [30, 26, 14], [40, 28, 12]].forEach(([cx, cy, r]) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
      return new THREE.CanvasTexture(cv); })(),
    confetti: iconTex(x => { x.save(); x.translate(32, 32); x.rotate(.5); x.fillRect(-7, -16, 14, 32); x.restore(); }),
    streamer: iconTex(x => { x.lineWidth = 5; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.beginPath(); x.moveTo(6, 52); for (let i = 0; i <= 24; i++) { const u = i / 24; x.lineTo(6 + u * 52, 52 - u * 40 + Math.sin(u * 12) * 8); } x.stroke(); }),
    quake: iconTex(x => { x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.ellipse(32, 32, 20, 26, 0, 0, 6.29); x.stroke(); x.lineWidth = 2;
      [[0, 30], [1.1, 26], [2.3, 30], [3.3, 24], [4.4, 30], [5.4, 27]].forEach(([a, L]) => { x.beginPath(); x.moveTo(32 + Math.cos(a) * 18, 32 + Math.sin(a) * 22); x.lineTo(32 + Math.cos(a + .15) * L, 32 + Math.sin(a + .15) * (L + 4)); x.lineTo(32 + Math.cos(a - .05) * (L + 6), 32 + Math.sin(a - .05) * (L + 8)); x.stroke(); });
      x.globalAlpha = .35; x.beginPath(); x.ellipse(32, 32, 16, 22, 0, 0, 6.29); x.fill(); }),
    pixgrid: iconTex(x => { x.lineWidth = 3; x.strokeStyle = '#fff'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) x.fillRect(8 + i * 16, 8 + j * 16, 14, 14); else x.strokeRect(9.5 + i * 16, 9.5 + j * 16, 11, 11); }),
    halo: iconTex(x => { x.lineWidth = 7; x.strokeStyle = '#fff'; x.shadowBlur = 10; x.beginPath(); x.ellipse(32, 32, 26, 11, 0, 0, 6.29); x.stroke(); }),
    crescent: iconTex(x => { x.beginPath(); x.arc(32, 32, 26, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(46, 24, 23, 0, Math.PI * 2); x.fill();
      x.globalAlpha = .45; [[18, 38, 5], [26, 50, 3.5], [14, 26, 3]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 6.29); x.fill(); }); }),
  });
  // 2.8 premium skins: a fish, a blade slash, a snowflake
  Object.assign(ICONS, {
    bubble: iconTex(x => { x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.arc(32, 32, 24, 0, 6.29); x.stroke(); x.beginPath(); x.arc(23, 23, 5, 0, 6.29); x.fill(); x.globalAlpha = .15; x.beginPath(); x.arc(32, 32, 22, 0, 6.29); x.fill(); }),
    hexa: iconTex(x => { x.lineWidth = 5; x.strokeStyle = '#fff'; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.lineTo(32 + Math.cos(a) * 25, 32 + Math.sin(a) * 25); } x.closePath(); x.stroke(); x.globalAlpha = .3; x.fill(); }),
    fish: iconTex(x => { x.beginPath(); x.ellipse(28, 32, 18, 10, 0, 0, 6.29); x.fill(); x.beginPath(); x.moveTo(42, 32); x.lineTo(60, 20); x.lineTo(60, 44); x.closePath(); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(18, 29, 2.5, 0, 6.29); x.fill(); }),
    slash: iconTex(x => { x.beginPath(); x.moveTo(2, 50); x.quadraticCurveTo(30, 8, 62, 6); x.quadraticCurveTo(34, 18, 2, 50); x.fill(); x.globalAlpha = .5; x.lineWidth = 2; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(6, 54); x.quadraticCurveTo(34, 14, 62, 10); x.stroke(); }),
    flake: iconTex(x => { x.lineWidth = 4; x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + c * 26, 32 + s * 26); x.moveTo(32 + c * 15, 32 + s * 15); x.lineTo(32 + c * 15 + Math.cos(a + .8) * 8, 32 + s * 15 + Math.sin(a + .8) * 8); x.moveTo(32 + c * 15, 32 + s * 15); x.lineTo(32 + c * 15 + Math.cos(a - .8) * 8, 32 + s * 15 + Math.sin(a - .8) * 8); x.stroke(); } }),
  });
  // ribbons: a strip that follows the drop (lc_ribbon, sf_2, rainbowTrail). One per drop part; the item window keeps its own.
  const RIB_N = 40, RIB_TEX = {};
  function ribTex(style) {
    if (RIB_TEX[style]) return RIB_TEX[style];
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const x = cv.getContext('2d');
    if (style === 'blade') { const g = x.createLinearGradient(0, 0, 64, 0); [[0, '#000000'], [.3, '#ff1a4a'], [.5, '#ffffff'], [.7, '#ff1a4a'], [1, '#000000']].forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, 64, 4); }   // 2.8 «Неоновый самурай»
    else if (style === 'satin') { const g = x.createLinearGradient(0, 0, 64, 0); [[0, '#a86a00'], [.1, '#ffd23f'], [.2, '#fff2c0'], [.5, '#ffffff'], [.8, '#fff2c0'], [.9, '#ffd23f'], [1, '#a86a00']].forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, 64, 4); }
    else { const B = style === 'sunset' ? ['#ffe14d', '#ff9a3d', '#ff4fa8', '#c03dff', '#5a1ab0'] : ['#ff2d55', '#ff9a3d', '#ffe14d', '#3dff6e', '#22e6ff', '#8a4dff'], w = 64 / B.length;
      B.forEach((c, i) => { x.fillStyle = c; x.fillRect(i * w + (style === 'sunset' ? 1.5 : .5), 0, w - (style === 'sunset' ? 3 : 1), 4); }); }
    const t = new THREE.CanvasTexture(cv); return (RIB_TEX[style] = t);
  }
  function makeRibbon(sc, style) {
    const pos = new Float32Array(RIB_N * 6), col = new Float32Array(RIB_N * 6), uv = new Float32Array(RIB_N * 4), idx = [];
    for (let i = 0; i < RIB_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (let i = 0; i < RIB_N; i++) { const v = i / (RIB_N - 1); uv.set([0, v, 1, v], i * 4); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ribTex(style), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.name = 'лента следа'; sc.add(m); return { m, sc, style, pts: [], real: 0 };
  }
  function ribbonBuild(R) {
    const P = R.m.geometry.attributes.position.array, Cc = R.m.geometry.attributes.color.array, L = R.pts, n = L.length; R.m.visible = n > 1; if (n < 2) return;
    const t0 = L[0].t;
    for (let i = 0; i < RIB_N; i++) { const k = Math.min(i, n - 1), p = L[k], a = L[Math.max(0, k - 1)], b = L[Math.min(n - 1, k + 1)];
      let dx = a.x - b.x, dz = a.z - b.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const u = k / Math.max(1, n - 1), age = (t0 - p.t) / 1000 / (R.L || 1), f = i < n ? Math.max(0, 1 - u) * Math.max(0, 1 - age / 1.35) : 0; let w = p.w * .5, y = p.y;
      if (R.style === 'satin') { w *= .85 + .15 * Math.cos(age * 5 + u * 4); y += Math.sin(age * 4 + u * 5) * p.w * .14 * u; }
      if (R.style === 'rainbow') y += Math.sin(u * Math.PI) * p.w * 1.1;
      if (R.style === 'sunset') w *= 1 - u * .35;
      if (R.style === 'blade') w *= .35 * (1 - u * .8);
      const nx = -dz * w, nz = dx * w, o = i * 6;
      P[o] = p.x + nx; P[o + 1] = y; P[o + 2] = p.z + nz; P[o + 3] = p.x - nx; P[o + 4] = y + (R.style === 'satin' ? Math.sin(age * 4 + u * 6) * p.w * .1 * u : 0); P[o + 5] = p.z - nz;
      const g = Math.pow(f, 1.3) * (R.style === 'satin' ? 1.15 : 1.25); Cc.fill(g, o, o + 6); }
    R.m.geometry.attributes.position.needsUpdate = true; R.m.geometry.attributes.color.needsUpdate = true;
  }
  function ribbonAdd(R, x, y, z, w, now) {
    const p0 = R.pts[0]; R.real = performance.now();
    if (p0 && Math.hypot(x - p0.x, z - p0.z) < w * .12 && now - p0.t < 120) { p0.y = y; } else { R.pts.unshift({ x, y, z, w, t: now }); if (R.pts.length > RIB_N) R.pts.length = RIB_N; }
    while (R.pts.length > 2 && now - R.pts[R.pts.length - 1].t > 1350 * (R.L || 1)) R.pts.pop();
    ribbonBuild(R);
  }
  function ribbonDecay(R) {   // not fed for a moment (the drop stopped, the trail was changed): the ribbon shrinks away
    if (performance.now() - R.real < 260) return true;
    R.pts.pop(); if (R.pts.length < 2) { R.m.visible = false; return false; } ribbonBuild(R); return true;
  }
  const ribbons = new Map();
  function trailRibbon(c, style, x, y, z, w, now) {
    if (fxTarget) return fxTarget.ribbon && fxTarget.ribbon(style, x, y, z, w, now);
    let R = ribbons.get(c); if (R && R.style !== style) { scene.remove(R.m); R.m.geometry.dispose(); ribbons.delete(c); R = null; }
    if (!R) { if (ribbons.size >= 10) return false; R = makeRibbon(scene, style); ribbons.set(c, R); }
    R.L = trailPen(c).L; ribbonAdd(R, x, y, z, w, now); return true;
  }
  // a sprite that hangs over the drop while its trail runs (the neon halo of «Неоновый ореол»)
  const halos = new Map();
  function trailHalo(c, x, y, z, size, color) {
    if (fxTarget) return fxTarget.halo && fxTarget.halo(x, y, z, size, color);
    let h = halos.get(c); if (!h) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(sp); h = { sp, real: 0 }; halos.set(c, h); }
    h.real = performance.now(); h.sp.visible = true; h.sp.position.set(x, y, z); h.sp.scale.set(size, size, 1); h.sp.material.color.set(color);
  }
  // light beams that shoot up (the gamma burst)
  const beamTex = (() => { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 64; const x = cv.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.25, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 32, 64);
    const h = x.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 32, 64); return new THREE.CanvasTexture(cv); })();
  function makeBeams(sc, n) {
    const L = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.frustumCulled = false; sc.add(m); return { m, life: 0, max: 1, w: 1 }; });
    let k = 0;
    return { fire(x, y0, z, h, color, life, w) { const b = L[k]; k = (k + 1) % n; b.m.position.set(x, y0 + h / 2, z); b.m.scale.set(w, h, w); b.m.material.color.set(color); b.life = b.max = life; b.w = w; b.m.visible = true; },
      tick(dt) { for (const b of L) { if (!b.m.visible) continue; b.life -= dt; if (b.life <= 0) { b.m.visible = false; continue; } const f = b.life / b.max; b.m.material.opacity = Math.min(1, f * 2); const s = b.w * (f > .8 ? (1 - f) / .2 * .6 + .4 : f * .5 + .5); b.m.scale.x = b.m.scale.z = s; } },
      clear() { L.forEach(b => { b.m.visible = false; b.life = 0; }); }, dispose() { L.forEach(b => sc.remove(b.m)); } };
  }
  const beams = makeBeams(scene, 4);
  function beam(x, y0, z, h, color, life, w) { if (fxTarget) return fxTarget.beam && fxTarget.beam(x, y0, z, h, color, life, w); beams.fire(x, y0, z, h, color, life, w); }
  // particles that swirl in towards a point (the mini black hole)
  function swirlInto(D, P, x, y, z, rad, life) { const a = Math.random() * Math.PI * 2, sp = rad * 3.4 / life * (.85 + Math.random() * .3); P[0] = x + Math.cos(a) * rad; P[1] = y + (Math.random() - .5) * rad * .3; P[2] = z + Math.sin(a) * rad;
    D.vx = -Math.cos(a) * sp + -Math.sin(a) * sp * .55; D.vz = -Math.sin(a) * sp + Math.cos(a) * sp * .55; D.vy = .6 * sp * .1; D.life = D.max = life * (.8 + Math.random() * .3); }
  function emitSwirl(x, y, z, color, n, rad, life) {
    if (fxTarget) return fxTarget.swirl && fxTarget.swirl(x, y, z, color, n, rad, life);
    if (QUALITY === 'low') n = Math.ceil(n / 3); tmpCol.set(color); const tmp = [0, 0, 0];
    for (let i = 0; i < n; i++) { const slot = eNext, d = eData[slot], k = slot * 3; if (!eAlive[slot]) { eAlive[slot] = 1; eActive.push(slot); } eNext = (eNext + 1) % EMAX;
      swirlInto(d, tmp, x, y, z, rad, life); ePos[k] = tmp[0]; ePos[k + 1] = tmp[1]; ePos[k + 2] = tmp[2]; d.r = tmpCol.r; d.g = tmpCol.g; d.b = tmpCol.b; }
  }
  function trailExtrasTick(dt) {
    beams.tick(dt);
    for (const [c, R] of ribbons) if (!ribbonDecay(R)) { scene.remove(R.m); R.m.geometry.dispose(); ribbons.delete(c); }
    const now = performance.now(); for (const [c, h] of halos) if (now - h.real > 150) { scene.remove(h.sp); halos.delete(c); }
  }
  const emitP = (...a) => emit(...a), emitIconsP = (...a) => emitIcons(...a), waveP = (...a) => wave(...a);
  // eat effects are drawn bigger and brighter: more particles, wider spread, longer life, bigger icons and waves
  const EAT_FX_SCALE = { count: 1.8, spread: 1.45, life: 1.6, icons: 1.6, iconSize: 2.2, wave: 1.45 };
  // the camera backs off as the drop grows (up to ~7×), so eat effects grow with it and keep the same size on screen
  let fxViewK = 1;
  const FX_VIEW_BASE = (16 + 0.38 * Math.sqrt(10) * 4) * 2.2;   // camera height at the starting mass
  function eatFx(x, z, r, color, id = save.fx.eat) {
    const K = EAT_FX_SCALE, S = fxTarget ? 1 : Math.max(1, fxViewK * .85);
    const emit = (a, b, c, col, n, sp, life) => emitP(a, b, c, col, Math.round(n * K.count), sp * K.spread * S, life * K.life, true);
    const emitIcons = (a, b, c, ic, col, n, size) => emitIconsP(a, b, c, ic, col, Math.round(n * K.icons), size * K.iconSize * S);
    const wave = (a, b, col, r0, r1, life) => waveP(a, b, col, r0 * S, r1 * K.wave * S, life * K.life);
    r = Math.max(r, 1);
    const big = !fxTarget && player.cells.length ? Math.max(...player.cells.map(c => cellR(c))) : r;
    const y = fxTarget ? fxTarget.eatY : Math.max(r * 0.9, big * 1.15 + 1.2);   // above the eater, so the burst is not hidden inside the big drop
    switch (id) {
      case 'rbMawEat': wave(x, z, '#ff2d55', r * 4 + 4, r * .3, .5); wave(x, z, '#ffd23f', r * 3 + 3, r * .2, .4); emitIcons(x, y, z, 'arrow', '#ffd23f', 6, 1.2 + r * .2); emit(x, y, z, '#ff2d55', 26, 6, .6); emit(x, y, z, '#1a0006', 14, 10, .8); break;
      case 'heartEat': emitIcons(x, y, z, 'heart', '#ff4f9a', 9, 1.4 + r * 0.25); break;
      case 'cr_tick': if (fxTarget) fxTarget.dial(x, y, z); else crDial(x, Math.max(y, big * 1.95 + r * S), z, Math.max(r * S, big * .9)); emit(x, y, z, '#ffd27a', 10, 6, .4); break;
      case 'cr_freeze': if (fxTarget) fxTarget.freeze(x, y, z); else { const fr = Math.max(r, S * 1.15, big * .55); crFreeze(x, Math.max(y, big * 1.95 + fr * .8), z, fr, S); } break;
      case 'psNova': emit(x, y, z, '#ffffff', 26, 16, .45); emit(x, y, z, '#ff8ae6', 20, 11, .8); emitIcons(x, y, z, 'star', '#ffffff', 3, 1.6 + r * .25); wave(x, z, '#ff8ae6', r, r * 4.5 + 4, .65); wave(x, z, '#9ff0ff', r * .5, r * 3 + 3, .5); break;
      case 'shockEat': wave(x, z, color, r, r * 4 + 4, .6); wave(x, z, '#ffffff', r * .5, r * 3 + 3, .45); break;
      case 'sf_6': emit(x, y, z, '#ffd23f', 40, 22, .8); emit(x, y, z, '#ff9a3d', 24, 14, 1); emitIcons(x, y, z, 'star', '#fff6a0', 4, 1.2 + r * .2); wave(x, z, '#ffd23f', r, r * 5 + 5, .7); break;
      case 'sf_12': emit(x, y, z, '#e8ecff', 34, 8, 1.2); emitIcons(x, y, z, 'moon', '#c9d6ff', 6, 1.3 + r * .2); wave(x, z, '#9fb0ff', r, r * 3.5 + 3, .7); break;
      case 'sf_18': for (let k = 0; k < 4; k++) emitIcons(x, y, z, 'square', ['#ff4fd8', '#22e6ff', '#ffd23f', '#3dffa2'][k], 3, .7 + r * .1); emitIcons(x, y + 1, z, 'plus1', '#ffffff', 1, 2 + r * .2); break;
      case 'sf_24': beam(x, 0, z, (r * 4 + 9) * S, '#9ff0ff', .75, (r * .45 + .55) * S); beam(x, 0, z, (r * 4.5 + 10) * S, '#ffffff', .45, (r * .2 + .25) * S); wave(x, z, '#22e6ff', r * .5, r * 4 + 4, .6); wave(x, z, '#ffffff', r * .3, r * 2.8 + 3, .4); emit(x, y, z, '#ffffff', 30, 18, .4); for (let k = 0; k < 8; k++) emit(x, y + k * 1.4 * S, z, k % 3 ? '#22e6ff' : '#ffffff', 2, 1.6, .5); break;   // 2.8: a real beam of light and a shock wave
      case 'hf_valentine': emitIcons(x, y, z, 'arrow', '#ffd23f', 2, 1.8 + r * .2); emitIcons(x, y, z, 'heart', '#ff4f9a', 8, 1.3 + r * .2); wave(x, z, '#ff4f9a', r, r * 4 + 4, .7); break;
      case 'boltEat': emitIcons(x, y, z, 'bolt', '#ffd23f', 7, 1.6 + r * 0.25); emit(x, y, z, '#ffffff', 24, 16, .35); break;
      case 'starfall': emitIcons(x, y, z, 'star', '#ffd23f', 12, 1.5 + r * 0.25); emit(x, y, z, '#ffd23f', 24, 12, .7); break;
      case 'prismEat': for (let k = 0; k < 6; k++) emit(x, y, z, tmpCol.setHSL(k / 6, 1, .6).getHex(), 10, 18, .9); wave(x, z, '#ff4fd8', r, r * 5 + 5, .8); wave(x, z, '#ffd23f', r * .7, r * 4 + 4, .65); wave(x, z, '#22e6ff', r * .4, r * 3 + 3, .5); break;
      case 'goldEat': emitIcons(x, y, z, 'star', '#ffd23f', 14, 1.6 + r * .25); emit(x, y, z, '#ffd23f', 36, 14, .9); emit(x, y, z, '#ffffff', 14, 10, .5); wave(x, z, '#ffd23f', r, r * 5 + 5, .8); break;
      case 'confettiEat': ['#ff4fd8', '#22e6ff', '#ffd23f', '#3dffa2', '#b26bff'].forEach(cc => emit(x, y, z, cc, 12, 15, .9)); break;
      case 'vortexEat': wave(x, z, '#7b3dff', r * 4 + 4, r * .4, .6); wave(x, z, '#ff4fd8', r * 3 + 2, r * .3, .45); emit(x, y, z, '#b26bff', 30, 5, .7); break;
      case 'popEat': wave(x, z, '#ffffff', r * .4, r * 2.2 + 2, .3); emit(x, y, z, '#ffffff', 10, 12, .25); ['#ff4fd8', '#22e6ff', '#ffd23f', '#3dffa2', '#b26bff'].forEach((cc, i) => { emitIcons(x, y, z, 'confetti', cc, 2, .45 + r * .08); if (i % 2 === 0) emitIcons(x, y, z, 'streamer', cc, 1, .85 + r * .12); emit(x, y, z, cc, 4, 9, .5); }); break;   // 2.8: streamers and confetti
      // ---- 2.8: the premium skins' own eat effects ----
      case 'prWhaleEat': { const sw = (col, n, rad, life) => emitSwirl(x, y, z, col, Math.round(n * K.count), rad * S, life); sw('#7fe8ff', 26, r * 2.4 + 2.5, .55); sw('#ffe38a', 10, r * 1.8 + 2, .5);   // the whale gulps: everything is pulled into its mouth, then bubbles rise
        wave(x, z, '#3fb8ff', r * 2.6 + 2.6, r * .3, .5); emit(x, y, z, '#bff4ff', 16, 3, 1.1); emitIcons(x, y + r * .4, z, 'fish', '#ffe38a', 4, .45 + r * .06); break; }
      case 'prSamuraiEat': { const sz = 1.6 + r * .55; [.78, -.78].forEach(a => { const d = trailIcon(x, y + r * .3, z, 'slash', '#ff2d55', sz, 0); if (d && d.sp) { d.sp.material.rotation = a; d.spin = 0; d.vx = d.vz = 0; d.vy = .2; d.life = d.max = .45; } });   // two crossing neon cuts
        wave(x, z, '#ff2d55', r * .5, r * 2.6 + 2.5, .4); emit(x, y, z, '#ffffff', 14, 9, .3); emit(x, y, z, '#ff2d55', 22, 6, .55); emitIcons(x, y, z, 'petal', '#ff9ccc', 5, .45 + r * .05); break; }
      case 'prDragonEat': emit(x, y, z, '#ffffff', 24, 11, .5); emit(x, y, z, '#7fd8ff', 22, 7, .9); wave(x, z, '#bff4ff', r * .4, r * 3.2 + 3, .7); wave(x, z, '#4d9bff', r, r * 2 + 2, .5); emitIcons(x, y + r * .3, z, 'flake', '#e8fbff', 7, .55 + r * .07); break;   // an ice burst and frost rings
      case 'iceEat': emit(x, y, z, '#ffffff', 30, 14, .6); emit(x, y, z, '#9fe8ff', 20, 8, .9); wave(x, z, '#9fe8ff', r, r * 3.5 + 3, .6); break;
      case 'miniholeEat': { const sw = (col, n, rad, life) => emitSwirl(x, y, z, col, Math.round(n * K.count), rad * S, life);   // 2.8: the prey is sucked in in a spiral, then a flash
        wave(x, z, '#7b3dff', r * 4 + 4, r * .3, .7); sw('#b26bff', 46, r * 2.4 + 3, .7); sw('#ff4fd8', 22, r * 1.8 + 2.4, .6); sw('#22e6ff', 14, r * 2.8 + 3.4, .8); wave(x, z, '#b26bff', r * 3 + 3, r * .2, .55); emit(x, y, z, '#1a0640', 10, 1, .7);
        const T = fxTarget; setTimeout(() => { const pv = fxTarget; fxTarget = T; try { emit(x, y, z, '#ffffff', 18, 10, .25); emit(x, y, z, '#ff9ef2', 10, 6, .4); wave(x, z, '#ffffff', r * .2, r * 1.5 + 1.2, .3); } finally { fxTarget = pv; } }, 520); break; }
      case 'rainbowEat': for (let k = 0; k < 6; k++) emit(x, y, z, tmpCol.setHSL(k / 6, 1, .6).getHex(), 12, 16, .9); wave(x, z, '#ff4fd8', r, r * 5 + 5, .8); wave(x, z, '#22e6ff', r * .5, r * 4 + 3, .6); break;
      case 'lg_burstEat': wave(x, z, '#ffd23f', r, r * 6 + 6, .9); wave(x, z, '#ff4fd8', r * .6, r * 4 + 4, .7); emitIcons(x, y, z, 'star', '#ffd23f', 12, 1.7 + r * .25); for (let k = 0; k < 6; k++) emit(x, y, z, tmpCol.setHSL(k / 6, 1, .6).getHex(), 12, 20, .9); break;
      case 'supernova': wave(x, z, '#ff4fd8', r, r * 6 + 6, .8); wave(x, z, '#22e6ff', r * .5, r * 4 + 3, .55); emit(x, y, z, '#ffffff', 70, 24, .9); break;
    }
  }
  let trailT = 0;
  const fxById = id => FX.find(f => f.id === id) || null;
  const nearView = (x, z) => Math.abs(x - focus.x) < 70 && Math.abs(z - focus.z) < 55;
  // dressed bots: about half wear a skin, about a third carry each kind of effect
  function dressBot(o) {
    const base = { id: 'bot_' + o.name, color: o.baseColor };
    const pick = list => list[(Math.random() * list.length) | 0];
    let sk = Math.random() < .5 ? pick(SKINS.filter(k => k.id !== 'default' && !k.legend && !k.skill && !k.tut && !k.craft && !k.old && !k.premium && !EVO[k.id])) : base;   // 2.7: no skins with evolution on bots
    o.fx = {};
    for (const slot of ['trail', 'aura', 'eat']) if (Math.random() < .3) o.fx[slot] = pick(FX.filter(f => f.slot === slot && !f.legend && !f.craft && f.raidB === undefined)).id;
    if (o.star) { sk = SKINS.find(k => k.id === o.star.skin && !EVO[k.id]) || (isEvo(sk) ? base : sk); o.fx = { aura: o.star.aura, trail: o.star.trail, eat: 'supernova' }; }
    o.trailDef = o.fx.trail ? fxById(o.fx.trail) : null;
    const st = o.star ? 3 : sk === base || Math.random() < .5 ? 0 : 1 + ((Math.random() * 3) | 0);
    o.lvl = o.star ? 40 + ((Math.random() * 11) | 0) : 1 + ((Math.random() * Math.min(45, playerLevel() + 10)) | 0);
    o.frame = o.star ? 'fr_rainbow' : Math.random() < .3 ? DECOR.filter(d => d.kind === 'frame')[(Math.random() * 14) | 0].id : null;
    o.lookSkin = sk.id; o.lookSt = st;   // a match for two sends the look to the other phone
    o.free.forEach(v => { applySkin(v, sk, st, null); setAura(v, o.fx.aura, sk.color); });
  }
  function trailFx(dt, now) {
    trailT += dt; if (trailT < 0.035) return; trailT = 0;
    if (QUALITY === 'low') return;
    if (evoOn()) evoTrail(now);
    else if (skin().ptrail) trailOwner(player, skin().ptrail, now);   // 2.8: a premium skin wears its own trail
    else if (save.fx.trail) { if (!player.trailDef || player.trailDef.id !== save.fx.trail) player.trailDef = fxById(save.fx.trail); trailOwner(player, save.fx.trail, now); }
    // bots emit at half rate and only near the camera, to keep particles cheap
    for (const o of bots) if (o.fx && o.fx.trail && o.cells.length && Math.random() < .5) trailOwner(o, o.fx.trail, now);
  }
  // The camera backs off as the drop grows, and a big drop is slower — its trail was drawn at the size of a 10-mass drop and hid under the drop.
  // S: how much bigger the trail is drawn, L: how much longer it lives. Both are 1 for a small drop and in the item window.
  const penOut = { S: 1, L: 1 };
  function trailPen(c) {
    if (fxTarget) { penOut.S = penOut.L = 1; return penOut; }
    const r = cellR(c); penOut.S = Math.max(1, Math.min(1 + (fxViewK - 1) * 1.5, r * .45)); penOut.L = Math.max(1, Math.min(3, penOut.S * .45)); return penOut;
  }
  // the way a drop has really travelled since its last trail step (c.vx / c.vz hold only pushes and dashes, they are 0 in ordinary movement)
  function trailWay(c, now) {
    const d = c._twT && now - c._twT < 400 ? hyp(c.x - c._twX, c.z - c._twZ) : 0, dt = Math.max(1, now - (c._twT || now)); c._twX = c.x; c._twZ = c.z; c._twT = now;
    const way = d < cellR(c) * 3 + 6 ? d : 0; c._twV = way / dt * 1000; return way;   // a jump (respawn, portal) is not a walk
  }
  // the brushes of a trail: the same calls as everywhere, drawn S times bigger and L times longer
  function trailBrush(c) {
    const { S, L } = trailPen(c), r = cellR(c), big = s => S === 1 ? s : Math.max(s, Math.min(s * S, r * .55));
    // a longer life and a slower drop pile the pieces up into a white blot, so fewer of them are born
    const few = 1 / Math.pow(L, .9);
    return { S, L,
      emit(x, y, z, col, n, sp, life) { if (fxTarget) return emitP(x, y, z, col, n, sp, life); if (few < 1) { n = Math.floor(n * few + Math.random()); if (!n) return; } pSz = Math.max(.6, 1.5 * S / pMat.size); emitP(x, y, z, col, n, sp * S / Math.sqrt(L), life * L); pSz = 1; },
      icon(x, y, z, ic, col, size, fall, all) { if (!all && Math.random() > few) return null; return trailIcon(x, y, z, ic, col, big(size), fall, S, L); },
      icons(x, y, z, ic, col, n, size) { if (Math.random() > few) return; emitIconsP(x, y, z, ic, col, n, big(size)); },
      wave(x, z, col, r0, r1, life) { waveP(x, z, col, r0, r1, life * L); } };
  }
  function trailOwner(o, id, now) {
    for (const c of o.cells) {
      const r = cellR(c), x = c.x - c.hx * r * 0.8, z = c.z - c.hz * r * 0.8;
      if (!o.isPlayer && !nearView(x, z)) continue;
      const pen = trailBrush(c), emit = pen.emit, trailIcon = pen.icon, emitIcons = pen.icons, wave = pen.wave, L = pen.L, way = fxTarget ? .5 : trailWay(c, now), mv = fxTarget ? 0 : c._twV;
      switch (id) {
        case 'sparksTrail': emit(x, r * .5, z, '#ffffff', 2, 4.2, .3); emit(x, r * .5, z, cellColor(c), 4, 3.2, .6); emit(x, r * .5, z, '#ffd27a', 1, 5, .35); if (Math.random() < .25) trailIcon(x, r * .6, z, 'twinkle', '#fff6d8', .35 + r * .05, .3); break;   // 2.8: a white core, the skin colour around it
        case 'cr_cogs': {   // 2.7: gears come in meshing pairs turning against each other (pairs at half the rate — no more sprites than before)
          const k = Math.min(1, mv / (BASE_SPEED * .8)); if (Math.random() > (.1 + .18 * k) / Math.sqrt(L)) break;
          const sz = 1 + r * .1, a = trailIcon(x, r * .5, z, 'gear', '#ffd27a', sz, .25, true); if (!a || !a.sp) break;
          const b = trailIcon(x, r * .5, z, 'gear', '#e8b05a', sz * .7, .25, true); if (!b || !b.sp) break;
          const off = (a.size + b.size) * .36; b.sp.position.set(a.sp.position.x - c.hz * off, a.sp.position.y, a.sp.position.z + c.hx * off);
          b.vx = a.vx; b.vy = a.vy; b.vz = a.vz; b.life = b.max = a.max; a.spin = 3 + 4 * k; b.spin = -a.spin * a.size / b.size; break; }
        case 'cr_marks': { c._mkT = (c._mkT || 0) + 1; c._mkD = (c._mkD || 0) + way; if (fxTarget ? c._mkT % 6 : c._mkT < 6 || c._mkD < r * .75 + 1) break; c._mkT = c._mkD = 0; o._mkN = ((o._mkN || 0) + 1) % 36; const n = o._mkN, num = n % 3 === 0, rot = Math.atan2(c.hx, c.hz);
          const icon = num ? 'n' + (12 - (n / 3) % 12) : 'tick', size = (num ? 2.2 : 1.6) + r * .45;
          if (fxTarget) fxTarget.icons(x, .1, z, icon, '#ffd27a', 1, size, true); else crMark(x, z, icon, size, rot, num ? '#fff6d8' : '#ffd27a', L); break; }
        case 'psDust': emit(x, r * .5, z, ['#ffffff', '#ff8ae6', '#b26bff', '#9ff0ff'][(Math.random() * 4) | 0], 3, 1.6, .9); if (Math.random() < .3) { const d = trailIcon(x, r * .8, z, Math.random() < .6 ? 'twinkle' : 'star', ['#ffffff', '#ff8ae6', '#9ff0ff'][(Math.random() * 3) | 0], .55 + Math.random() * .5, .12); if (d && d.sp) d.spin = 2; } break;   // 2.8: bigger twinkling stars
        case 'bubbleTrail': emit(x, r * .3, z, '#7fe8ff', 2, 1.2, 1.2); if (Math.random() < .3) trailIcon(x, r * .5, z, 'bubble', Math.random() < .7 ? '#bff4ff' : '#7fe8ff', .5 + Math.random() * .5, .5); break;
        case 'starTrail': emit(x, r * .5, z, '#ffd23f', 2, 1.5, .8); break;
        case 'fireTrail': emit(x, r * .4, z, ['#ff3d00', '#ff9a3d', '#ffd23f'][(Math.random() * 3) | 0], 3, 3, .45); break;
        case 'rainbowTrail': if (!trailRibbon(c, 'rainbow', x, r * .25, z, r * 1.6 + .25, now)) emit(x, r * .5, z, tmpCol.setHSL((now / 1500) % 1, 1, .6).getHex(), 3, 2, .9); else if (Math.random() < .2) emit(x, r * .5, z, '#ffffff', 1, 1, .5); break;   // 2.8: six bands that rise in an arc
        case 'snowTrail': emit(x, r * .6, z, Math.random() < .5 ? '#ffffff' : '#bfefff', 2, 1, 1.1); break;
        case 'sparkTrail': emit(x, r * .5, z, Math.random() < .5 ? '#ffffff' : '#22e6ff', 3, 6, .25); break;
        case 'heartTrail': if (Math.random() < .3) emitIcons(x, r * .6, z, 'heart', '#ff4f9a', 1, .9); emit(x, r * .5, z, '#ff4f9a', 1, 1.5, .5); break;
        case 'rbInkTrail': if (Math.random() < .5) trailIcon(x, r * .7, z, 'drop', Math.random() < .6 ? '#a05aff' : '#ff4fd8', .8 + Math.random() * .4, .4); emit(x, r * .4, z, '#7b3dff', 3, 1, 1); break;
        case 'leafTrail': if (Math.random() < .4) { const d = trailIcon(x, r * .9, z, 'leaf', ['#3dffa2', '#ffd23f', '#9be15d', '#ff9a3d'][(Math.random() * 4) | 0], 1 + Math.random() * .4, .55); if (d && d.sp) { d.spin = (Math.random() - .5) * 7; d.vx *= 1.6; d.vz *= 1.6; } } else emit(x, r * .5, z, '#9be15d', 1, 1.2, .8); break;   // 2.8: the leaves spin as they fall
        case 'pixelTrail': { const cols = ['#ff4fd8', '#22e6ff', '#ffd23f', '#3dffa2'];   // 2.8: 8-bit shards burst in fours, a pixel grid flickers on the floor
          if (Math.random() < .8 / L) { const col = cols[(Math.random() * 4) | 0], s0 = .42 + r * .04 + Math.random() * .22; for (let q = 0; q < 4; q++) { const d = trailIcon(x, r * .6, z, 'square', col, s0, .75); if (d && d.sp) { d.vx += (q % 2 - .5) * 2.4; d.vy += ((q >> 1) - .5) * 1.6; } } }
          o._pxT = (o._pxT || 0) + 1; c._pxD = (c._pxD || 0) + way; if (o._pxT % 7 === 0 && (fxTarget || c._pxD > r * .5 + .6)) { c._pxD = 0; const col = cols[(o._pxT / 7 | 0) % 4]; if (fxTarget) fxTarget.icons(x, .1, z, 'pixgrid', col, 1, 1.3 + r * .3, true); else crMark(x, z, 'pixgrid', 1.3 + r * .35, Math.atan2(c.hx, c.hz), col, L); } break; }
        case 'sf_2': if (!trailRibbon(c, 'sunset', x, r * .35, z, r * 1.75 + .25, now)) emit(x, r * .5, z, ['#ff4fd8', '#ff9a3d', '#7b3dff', '#ffd23f'][(Math.random() * 4) | 0], 4, .3, 1); else if (Math.random() < .2) emit(x, r * .4, z, '#ffd23f', 1, .6, .6); break;   // 2.8: a striped sunset ribbon
        case 'sf_8': if (Math.random() < .45) { const d = trailIcon(x, r * .6, z, 'cloud', Math.random() < .5 ? '#ff6ad5' : '#9a4dff', 1.5 + r * .35, .05); if (d && d.sp) { d.life = d.max = 1.9 * L; d.vx *= .4; d.vz *= .4; d.grow = 1; } } if (Math.random() < .35) emit(x, r * .6, z, '#ffd1f4', 1, .5, 1.4); break;   // 2.8: puffs of nebula that slowly spread
        case 'sf_14': if (Math.random() < .45) trailIcon(x, r * 1.1, z, 'drop', Math.random() < .7 ? '#b9ff3d' : '#3dff6e', .8, -.2); emit(x, r * .3, z, '#b9ff3d', 2, .8, .6); break;
        case 'sf_20': if (Math.random() < .6) trailIcon(x, r * .5, z, 'square', ['#ffd23f', '#22e6ff', '#ff4fd8', '#ffffff'][(Math.random() * 4) | 0], .5 + Math.random() * .35, .3); emit(x, r * .4, z, Math.random() < .5 ? '#ffd23f' : '#22e6ff', 1, 1, .7); break;
        case 'sf_26': if (Math.random() < .5) trailIcon(x, r * .9, z, 'petal', Math.random() < .7 ? '#ff6ad5' : '#22e6ff', .9); emit(x, r * .5, z, '#ffb8f0', 2, .8, .7); break;
        case 'hf_halloween': emit(x, r * .5, z, Math.random() < .7 ? '#3dff6e' : '#b9ff3d', 1, .35, 2.2); if (Math.random() < .08) wave(x, z, '#3dff6e', r * .3, r * .9, .7); break;
        case 'inkTrail': emit(x, r * .4, z, Math.random() < .7 ? '#7b3dff' : '#ff4fd8', 3, 1, 1.1); break;
        case 'goldTrail': if (Math.random() < .35) { const d = trailIcon(x, r * .55, z, 'coin', Math.random() < .7 ? '#ffd23f' : '#fff3a0', .8 + r * .05, .35); if (d && d.sp) d.spin = (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 4); } if (Math.random() < .3) trailIcon(x, r * .7, z, 'twinkle', '#ffffff', .5, .15); emit(x, r * .5, z, '#ffd23f', 1, 1.6, .7); break;   // 2.8: spinning coin sparkles
        case 'plasmaTrail': emit(x, r * .5, z, Math.random() < .5 ? '#22e6ff' : '#ff4fd8', 4, 6, .3); break;
        case 'auroraTrail': emit(x, r * .6, z, tmpCol.setHSL(.3 + .45 * (.5 + .5 * Math.sin(now / 1200)), 1, .6).getHex(), 3, 1.2, 1.2); break;
        default: {
          const f = o.trailDef; if (!f || !f.colors) break;
          const col = f.colors[(Math.random() * f.colors.length) | 0];
          switch (f.style) {
            case 'bubbles': emit(x, r * .3, z, col, 1, 1, 1.3); break;
            case 'stars': if (Math.random() < .35) emitIcons(x, r * .6, z, 'star', col, 1, .9); else emit(x, r * .5, z, col, 1, 1.5, .6); break;
            case 'ribbon': emit(x, r * .5, z, col, 4, .25, .9); break;
            case 'rings': if (Math.random() < .2) wave(x, z, col, r * .6, r * 1.5, .5); emit(x, r * .4, z, col, 1, .6, .5); break;
            case 'smoke': emit(x, r * .4, z, col, 2, .7, 1.5); break;
            case 'spiral': { const a = performance.now() / 110; emit(x + Math.cos(a) * r * .7, r * .5, z + Math.sin(a) * r * .7, col, 2, .4, .9); break; }
            default: emit(x, r * .5, z, col, 3, 2.2, .75);
          }
          break;
        }
        // ---- 2.8: the premium skins' own trails (worn with the skin, instead of the chosen trail) ----
        case 'prWhaleTrail': emit(x, r * .5, z, '#bff4ff', 2, 1.4, .9); emit(x, r * .4, z, '#3fb8ff', 2, .8, 1.1); if (Math.random() < .14) trailIcon(x, r * (.5 + Math.random() * .6), z, 'fish', Math.random() < .5 ? '#ffe38a' : '#7fe8ff', .45 + r * .06, .15); else if (Math.random() < .2) trailIcon(x, r * .7, z, 'twinkle', '#fff3b0', .3 + r * .04, .25); break;
        case 'prSamuraiTrail': if (!trailRibbon(c, 'blade', x, r * .35, z, r * 1.4 + .3, now)) emit(x, r * .5, z, '#ff2d55', 3, .4, .6); if (Math.random() < .16) trailIcon(x, r * (.6 + Math.random() * .6), z, 'petal', Math.random() < .6 ? '#ff9ccc' : '#ff2d55', .35 + r * .05, -.15); break;
        case 'prDragonTrail': emit(x, r * .25, z, '#e8fbff', 3, .7, 1.2); emit(x, r * .3, z, '#7fd8ff', 2, 1.6, .7); if (Math.random() < .18) trailIcon(x, r * (.4 + Math.random() * .7), z, 'flake', Math.random() < .5 ? '#ffffff' : '#9fe8ff', .35 + r * .06, -.1); break;
        case 'lc_ribbon': if (!trailRibbon(c, 'satin', x, r * .45, z, r * 1.6 + .25, now)) emit(x, r * .5, z, Math.random() < .5 ? '#ffd23f' : '#ffffff', 3, .25, .9); else if (Math.random() < .15) trailIcon(x, r * .6, z, 'twinkle', '#fff3a0', .45, .1); break;   // 2.8: a wide satin ribbon with a gold edge
        case 'lc_halo': { const hue = ['#ff4fd8', '#22e6ff', '#ffd23f'], ci = Math.floor(now / 700) % 3; trailHalo(c, c.x, r * 1.95 + .35, c.z, r * 1.5 + .7, hue[ci]);   // 2.8: a neon halo over the head, rings run over the floor in step
          c._hlD = (c._hlD || 0) + way * (fxTarget ? .9 : .5); if (c._hlD > r * 1.6 + 1.2) { c._hlD = 0; wave(c.x, c.z, hue[(ci + 1) % 3], r * .9, r * 2.6 + 1.6, .7); } break; }
        case 'lg_titanTrail': { c._tiD = (c._tiD || 0) + way; if (c._tiD < r * 1.1 + 2.6) { if (Math.random() < .25) emit(x, r * .2, z, '#b8a088', 1, .8, .8); break; }   // 2.8: heavy footprints with cracks and dust
          c._tiD = 0; c._tiS = -(c._tiS || 1); const sx = c.x - c.hx * r * .3 + c.hz * r * .5 * c._tiS, sz = c.z - c.hz * r * .3 - c.hx * r * .5 * c._tiS, col = c._tiS > 0 ? '#ffd23f' : '#ff2d55';
          if (fxTarget) fxTarget.icons(sx, .1, sz, 'quake', col, 1, 1.5 + r * .3, true); else crMark(sx, sz, 'quake', 1.6 + r * .75, Math.atan2(c.hx, c.hz), col, L);
          emit(sx, r * .15, sz, '#c8b49a', 6, 2.2, .7); emit(sx, r * .2, sz, col, 2, 1.5, .5); if (Math.random() < .4) wave(sx, sz, col, r * .2, r * .9 + .5, .35); break; }
        case 'voidTrail': emit(x, r * .5, z, Math.random() < .5 ? '#7b3dff' : '#3a0a8e', 3, 1.5, 1); break;
      }
    }
  }
  // auras live on every player part
  const auraProto = {};
  function buildAura(type, color = skin().color) {
    if (!type) return null;
    const key = type + '|' + new THREE.Color(color).getHexString(); let pr = auraProto[key];
    if (!pr) { pr = auraProto[key] = buildAuraNew(type, color); if (!pr) return null; hbMark(pr, type === 'pulseAura'); }
    const g = pr.clone(); g.traverse(o => { if (o.isSprite && o.material.map === glowTex) glowList.push(o); });
    return g;
  }
  function buildAuraNew(type, color) {
    if (!type) return null;
    const grp = new THREE.Group(); grp.userData.type = type;
    const add = (o, d) => { o.userData = d || {}; grp.add(o); return o; };
    const sc = new THREE.Color(color);
    if (type === 'orbitAura') for (let i = 0; i < 3; i++) {
      const o = add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: sc })), { a: i * Math.PI * 2 / 3 });
      o.add(glowSprite(sc, 0.9, .9));
    }
    if (type === 'ringAura') {
      const t = add(new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.05, 8, 72), new THREE.MeshBasicMaterial({ color: '#22e6ff', transparent: true, blending: THREE.AdditiveBlending })));
      t.rotation.x = Math.PI / 2 - .45;
    }
    if (type === 'pulseAura') for (let i = 0; i < 2; i++) {
      const m = add(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: sc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), { ph: i * .5 });
      m.rotation.x = -Math.PI / 2; m.position.y = -0.88;
    }
    if (type === 'haloAura') {
      const t = add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffd23f' })));
      t.rotation.x = Math.PI / 2; t.position.y = 1.35; t.add(glowSprite('#ffd23f', 2.2, .6));
    }
    if (type === 'hexAura') add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshBasicMaterial({ color: '#22e6ff', wireframe: true, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false })));
    if (type === 'flameAura') for (let i = 0; i < 12; i++) add(glowSprite(i % 2 ? '#ff6a00' : '#ffd23f', 0.6, 1), { a: i / 12 * Math.PI * 2 });
    if (type === 'cometAura') { const head = add(glowSprite('#ffffff', 0.7, 1)); head.add(glowSprite('#22e6ff', 1.6, .8)); }
    if (type === 'prismAura') ['#ff4fd8', '#ff9a3d', '#ffd23f', '#3dffa2', '#22e6ff', '#7b3dff'].forEach((c, i) => add(glowSprite(c, .75, 1), { a: i / 6 * Math.PI * 2 }));
    if (type === 'starAura') for (let i = 0; i < 12; i++) { const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.star, color: i % 2 ? '#ffffff' : '#ffd23f', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), { a: (i >> 1) / 6 * Math.PI * 2, up: i % 2 }); sp.scale.setScalar(.5); }
    if (type === 'crownAura') for (let i = 0; i < 8; i++) { const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.star, color: '#ffd23f', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), { a: i / 8 * Math.PI * 2 }); sp.scale.setScalar(.45); }
    if (type === 'snowglobeAura') add(new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), new THREE.MeshBasicMaterial({ color: '#cfefff', wireframe: true, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false })));
    if (type === 'lg_crownAura') for (let i = 0; i < 16; i++) { const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.star, color: i % 2 ? '#ff4fd8' : '#ffd23f', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), { a: (i >> 1) / 8 * Math.PI * 2, up: i % 2 }); sp.scale.setScalar(.55); }
    if (type === 'lg_crownAura') add(glowSprite('#ffd23f', 5, .35));
    if (type === 'lg_moneyAura') { for (let i = 0; i < 12; i++) { const cn = add(new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .04, 18), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#b07a00', emissiveIntensity: .8, metalness: .5, roughness: .25 })), { a: i / 12 * Math.PI * 2, h: Math.random() * 3, sp: .8 + Math.random() * .6 }); cn.rotation.x = Math.PI / 2; } add(glowSprite('#ffd23f', 4.2, .3)); }
    if (type === 'rbWormAura') for (let i = 0; i < 10; i++) { const s = add(new THREE.Mesh(new THREE.SphereGeometry(.2 - i * .012, 10, 8), new THREE.MeshBasicMaterial({ color: i ? (i % 2 ? '#7b3dff' : '#ffd23f') : '#ffffff' })), { i }); if (!i || i % 3 === 0) s.add(glowSprite(i ? '#7b3dff' : '#ffd23f', i ? .6 : 1.1, .8)); }
    if (type === 'raidAura') for (let i = 0; i < 9; i++) { const sh = add(new THREE.Mesh(new THREE.OctahedronGeometry(.16), new THREE.MeshBasicMaterial({ color: i % 3 ? '#ff2d55' : '#ffd23f' })), { a: i / 9 * Math.PI * 2 }); sh.scale.set(.7, 1.6, .7); sh.add(glowSprite('#ff2d55', .9, .6)); }
    if (type === 'neonAura') ['#ff4fd8', '#22e6ff', '#b26bff'].forEach((c, i) => { const t = add(new THREE.Mesh(new THREE.TorusGeometry(1.45 + i * .18, .035, 6, 64), new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending })), { i }); t.rotation.x = Math.PI / 2 + (i - 1) * .5; });
    if (type === 'sf_10') { for (let i = 0; i < 2; i++) { const m = add(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: '#3dffa2', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), { ph: i * .5 }); m.rotation.x = -Math.PI / 2; m.position.y = -0.88; }
      for (let i = 0; i < 4; i++) { const cr = add(new THREE.Mesh(new THREE.OctahedronGeometry(.16), new THREE.MeshBasicMaterial({ color: '#3dffa2' })), { a: i / 4 * Math.PI * 2 }); cr.scale.y = 1.7; cr.add(glowSprite('#3dffa2', .8, .6)); } }
    if (type === 'sf_16') for (let i = 0; i < 4; i++) { const arc = add(new THREE.Mesh(new THREE.TorusGeometry(1.6, .03, 6, 40, Math.PI), new THREE.MeshBasicMaterial({ color: i % 2 ? '#22e6ff' : '#ff3d6e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), { a: i / 4 * Math.PI }); arc.rotation.y = i / 4 * Math.PI; }
    if (type === 'sf_22') for (let i = 0; i < 4; i++) { const b = add(new THREE.Mesh(new THREE.BoxGeometry(.05, .05, 5.5), new THREE.MeshBasicMaterial({ color: ['#ff4fd8', '#22e6ff', '#3dffa2', '#ffd23f'][i], transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })), { a: i / 4 * Math.PI }); b.position.y = .6; }
    if (type === 'hf_newyear') for (let i = 0; i < 14; i++) { const b = add(new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: ['#ff2d55', '#3dff6e', '#ffd23f', '#22e6ff'][i % 4] })), { a: i / 14 * Math.PI * 2, i }); b.add(glowSprite(b.material.color, .7, .8)); }
    if (type === 'lc_starAura') for (let i = 0; i < 10; i++) add(new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.star, color: i % 2 ? '#c0c8e0' : '#4d7cff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), { a: i / 10 * Math.PI * 2, up: i % 2 }).scale.setScalar(.45);
    if (type === 'cr_cogwings') { const gm = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#b06a1a', emissiveIntensity: .7, metalness: .6, roughness: .3 });
      [[-1, 1.45, .4, .34, 11, 1], [-1, 1.95, .02, .23, 8, -1.5], [1, 1.45, .4, .34, 11, -1], [1, 1.95, .02, .23, 8, 1.5]].forEach(([sx, d, y, r, n, sp]) => { const ge = add(new THREE.Mesh(gearGeo(r, n, .07), gm), { sp, y }); ge.position.set(sx * d, y, -.1); ge.rotation.x = -.85; }); add(glowSprite('#ffd27a', 4.2, .25)); }
    if (type === 'cr_halo') { const ring = add(new THREE.Mesh(new THREE.TorusGeometry(.78, .05, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffd27a' })), { ring: 1 }); ring.rotation.x = Math.PI / 2; ring.position.y = 1.45; ring.add(glowSprite('#ffd27a', 2.6, .5));
      for (let i = 0; i < 12; i++) { const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS['r' + (i || 12)], color: '#fff6d8', transparent: true, depthWrite: false })), { a: i / 12 * Math.PI * 2 }); sp.scale.setScalar(.36); } }
    if (type === 'cr_foucault') { const arm = add(new THREE.Group(), { arm: 1 }); arm.position.y = 2.6;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.7, 5), new THREE.MeshBasicMaterial({ color: '#ffd27a' })); rod.position.y = -.85; arm.add(rod);
      const bob = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff6d8' })); bob.position.y = -1.7; bob.add(glowSprite('#ffd27a', 1.3, .9)); arm.add(bob);
      for (let i = 0; i < 46; i++) { const dt0 = add(glowSprite('#ffd27a', .3, .9), { trail: i }); dt0.visible = false; } }
    // ---- 2.8: reworked auras (the cosmetics review) ----
    if (type === 'moonAura') { const mo = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: ICONS.crescent, color: '#f6f2de', transparent: true, depthWrite: false })), { moon: 1 }); mo.scale.setScalar(1.75); const gl = glowSprite('#c9d6ff', 1.7, .55); mo.add(gl); }
    if (type === 'binaryAura') { [['#ffd23f', 0], ['#22e6ff', Math.PI]].forEach(([c, a]) => { const st = add(new THREE.Group(), { a, star: 1 }); st.add(glowSprite('#ffffff', .6, 1)); st.add(glowSprite(c, 1.9, .7));
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: rayTex(), color: c, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); fl.scale.setScalar(1.7); fl.userData.flare = 1; st.add(fl); });
      for (let i = 0; i < 12; i++) add(glowSprite('#ffffff', .32, .9), { bridge: i }); }
    if (type === 'raysAura') { add(glowSprite('#ffb347', 4.4, .4)); [[0, 4.8, .95, 1, '#ffd23f'], [1, 4.1, .85, -1, '#ff8a2a']].forEach(([v, s, op, dir, c]) => { const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: coronaTex(v), color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })), { cor: dir }); sp.scale.setScalar(s); }); }
    if (type === 'sf_4') { const head = add(new THREE.Group(), { seg: 0 }); const hm = new THREE.Mesh(new THREE.ConeGeometry(.2, .55, 10), new THREE.MeshBasicMaterial({ color: '#22e6ff' })); hm.rotation.x = Math.PI / 2; head.add(hm);
      [-1, 1].forEach(s => { const e = glowSprite('#ffffff', .28, 1); e.position.set(s * .1, .09, -.06); head.add(e); const horn = new THREE.Mesh(new THREE.ConeGeometry(.045, .3, 6), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); horn.position.set(s * .11, .16, -.18); horn.rotation.x = -1.1; head.add(horn); });
      head.add(glowSprite('#22e6ff', 1.4, .65));
      for (let i = 1; i < 17; i++) { const s = add(new THREE.Mesh(new THREE.SphereGeometry(.18 - i * .007, 10, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ff4fd8' : '#b26bff' })), { seg: i });
        if (i % 3 === 0) { const fin = new THREE.Mesh(new THREE.ConeGeometry(.05, .22, 6), new THREE.MeshBasicMaterial({ color: '#22e6ff' })); fin.position.y = .17; s.add(fin); s.add(glowSprite(i % 2 ? '#ff4fd8' : '#b26bff', .9, .55)); } } }
    if (type === 'electricAura') { const bm = new THREE.MeshBasicMaterial({ color: '#d8fbff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), bm2 = new THREE.MeshBasicMaterial({ color: '#3dc8ff', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false });
      for (let b = 0; b < 5; b++) { const bolt = add(new THREE.Group(), { bolt: b }); for (let k = 0; k < 7; k++) { bolt.add(new THREE.Mesh(boxGeo1, bm)); bolt.add(new THREE.Mesh(boxGeo1, bm2)); } bolt.add(glowSprite('#9ff6ff', .9, .95)); }
      add(glowSprite('#22e6ff', 3.4, .22)); }
    if (type === 'galaxyAura') for (let i = 0; i < 22; i++) add(glowSprite(i % 3 ? '#b26bff' : '#ff4fd8', 0.35, .95), { a: Math.random() * Math.PI * 2, r: 1.35 + Math.random() * 0.8, w: 0.6 + Math.random() * 1.2 });
    return grp;
  }
  function setAura(v, type, color) {
    if (v.aura) v.mesh.remove(v.aura);
    v.aura = buildAura(type, color);
    if (v.aura) v.mesh.add(v.aura);
  }
  function applyAura() { for (const v of playerVis) setAura(v, evoOn() ? null : save.fx.aura); }
  const tmpV3 = new THREE.Vector3(), tmpV3b = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1), boxGeo1 = new THREE.BoxGeometry(1, 1, 1);
  function animateAura(v, now) {
    const g = v.aura; if (!g) return;
    const t = now / 1000, type = g.userData.type;
    if (type === 'orbitAura') g.children.forEach(o => { const a = o.userData.a + t * 2.2; o.position.set(Math.cos(a) * 1.7, 0.25 + Math.sin(a * 2) * .15, Math.sin(a) * 1.7); });
    if (type === 'ringAura') g.rotation.y = t * 0.8;
    if (type === 'pulseAura') g.children.forEach(m => { const f = (t / 1.4 + m.userData.ph) % 1; m.scale.setScalar(1 + f * 1.8); m.material.opacity = 1 - f; });
    if (type === 'haloAura') g.children[0].position.y = 1.35 + Math.sin(t * 2) * .08;
    if (type === 'hexAura') { g.position.y = 0.35; g.rotation.y = t * .6; g.rotation.x = t * .25; }
    if (type === 'flameAura') g.children.forEach(o => { const a = o.userData.a + t * 1.5; o.position.set(Math.cos(a) * 1.15, -0.4 + Math.random() * .25, Math.sin(a) * 1.15); o.scale.setScalar(0.45 + Math.random() * .4); });
    if (type === 'cometAura') {
      const o = g.children[0], a = t * 2.6;
      o.position.set(Math.cos(a) * 2.1, .4 + Math.sin(a * 1.5) * .3, Math.sin(a) * 2.1);
      if (Math.random() < .6) { o.getWorldPosition(tmpV3); emit(tmpV3.x, tmpV3.y, tmpV3.z, '#9fe8ff', 1, .6, .6); }
    }
    if (type === 'prismAura') { g.rotation.x = .55; g.children.forEach(o => { const a = o.userData.a + t * 1.4; o.position.set(Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9); }); }
    if (type === 'starAura') g.children.forEach(o => { const d = o.userData, a = d.a + t * (d.up ? 1.1 : -.8), r = d.up ? 1.35 : 1.95; o.position.set(Math.cos(a) * r, (d.up ? .9 : -.1) + Math.sin(t * 2 + d.a) * .08, Math.sin(a) * r); });
    if (type === 'crownAura') g.children.forEach(o => { const a = o.userData.a + t * 1.2; o.position.set(Math.cos(a) * .75, 1.45 + Math.sin(t * 2 + o.userData.a) * .06, Math.sin(a) * .75); });
    if (type === 'snowglobeAura') { g.position.y = .25; g.rotation.y = t * .3; if (Math.random() < .25) { g.children[0].getWorldPosition(tmpV3); const sc = v.mesh.scale.x; emit(tmpV3.x + (Math.random() - .5) * sc * 1.6, tmpV3.y + sc * .9, tmpV3.z + (Math.random() - .5) * sc * 1.6, '#ffffff', 1, .3, 1.4); } }
    if (type === 'lg_crownAura') g.children.forEach(o => { if (o.userData.a === undefined) return; const d = o.userData, a = d.a + t * (d.up ? 1.3 : -1.3), r = d.up ? 1.5 : 2.1; o.position.set(Math.cos(a) * r, (d.up ? 1 : .2) + Math.sin(t * 3 + d.a) * .1, Math.sin(a) * r); o.material.rotation = t * 2; });
    if (type === 'lg_moneyAura') g.children.forEach(o => { const d = o.userData; if (d.a === undefined) return; const a = d.a + t * .9, h = (d.h + t * d.sp) % 3; o.position.set(Math.cos(a) * 1.55, 2.2 - h * 1.1, Math.sin(a) * 1.55); o.rotation.z = t * 4 + d.a; });
    if (type === 'rbWormAura') g.children.forEach(o => { const i = o.userData.i, a = t * 1.5 - i * .3; o.position.set(Math.cos(a) * 1.8, .35 + Math.sin(a * 3) * .3, Math.sin(a) * 1.8); });
    if (type === 'raidAura') { g.rotation.x = .3; g.children.forEach(o => { const a = o.userData.a + t * 1.6; o.position.set(Math.cos(a) * 1.7, Math.sin(a * 2 + t) * .2, Math.sin(a) * 1.7); o.rotation.y = t * 3; }); }
    if (type === 'neonAura') g.children.forEach(o => { const i = o.userData.i; o.rotation.z = t * (.6 + i * .3) * (i % 2 ? -1 : 1); const k = 1 + Math.sin(t * 3 + i * 2) * .06; o.scale.setScalar(k); o.material.opacity = .55 + .45 * Math.sin(t * 3 + i * 2); });
    if (type === 'sf_10') g.children.forEach(m => { if (m.userData.ph !== undefined) { const f = (t / 1.6 + m.userData.ph) % 1; m.scale.setScalar(1 + f * 1.6); m.material.opacity = 1 - f; } else { const a = m.userData.a + t * 1.2; m.position.set(Math.cos(a) * 1.55, .2 + Math.sin(t * 2 + m.userData.a) * .15, Math.sin(a) * 1.55); m.rotation.y = t * 2; } });
    if (type === 'sf_16') { g.rotation.y = t * .7; g.children.forEach((o, i) => { o.material.opacity = .45 + .55 * Math.abs(Math.sin(t * 3 + i)); }); }
    if (type === 'sf_22') g.children.forEach((o, i) => { o.rotation.y = o.userData.a + t * (i % 2 ? 1.3 : -1); o.rotation.x = Math.sin(t * 1.5 + i) * .35; o.material.opacity = .5 + .5 * Math.abs(Math.sin(t * 4 + i * 1.3)); });
    if (type === 'hf_newyear') g.children.forEach(o => { const a = o.userData.a + t * .5; o.position.set(Math.cos(a) * 1.45, .15 + Math.sin(a * 3) * .12, Math.sin(a) * 1.45); o.visible = Math.sin(t * 5 + o.userData.i * 1.7) > -.4; });
    if (type === 'lc_starAura') g.children.forEach(o => { const d = o.userData, a = d.a + t * (d.up ? 1 : -.7), r = d.up ? 1.4 : 1.9; o.position.set(Math.cos(a) * r, (d.up ? .8 : -.05), Math.sin(a) * r); o.material.rotation = t; });
    if (type === 'cr_cogwings') g.children.forEach(o => { const d = o.userData; if (d.sp) { o.rotation.z = t * d.sp * 1.6; o.position.y = d.y + Math.sin(t * 2.2) * .08; } });
    if (type === 'cr_halo') g.children.forEach(o => { const d = o.userData; if (d.ring) o.position.y = 1.45 + Math.sin(t * 1.8) * .05; else if (d.a !== undefined) { const a = d.a + t * .35; o.position.set(Math.cos(a) * .78, 1.62 + Math.sin(t * 1.8) * .05, Math.sin(a) * .78); } });
    if (type === 'cr_foucault') { const u = g.userData, arm = g.children[0], th = .62 * Math.sin(t * 2.1), ps = t * .23; arm.rotation.set(0, ps, th);
      if (!u.lt || now - u.lt > 45) { u.lt = now; u.ti = ((u.ti || 0) + 1) % 46; const d = g.children.find(o => o.userData.trail === u.ti); if (d) { const L = 1.7 * Math.sin(th); d.position.set(-L * Math.cos(ps), -.92, L * Math.sin(ps)); d.visible = true; d.userData.born = now; } }
      g.children.forEach(o => { const d = o.userData; if (d.trail === undefined || !o.visible) return; const age = (now - d.born) / 2100; if (age > 1) { o.visible = false; return; } o.material.opacity = .9 * (1 - age); o.material.color.setHSL((d.born / 3000 + d.trail * .01) % 1, .9, .62); }); }
    if (type === 'moonAura') { const a = t * 1.1, m = g.children[0]; m.position.set(Math.cos(a) * 2.25, .7 + Math.sin(a * 2) * .14, Math.sin(a) * 2.25); m.material.rotation = Math.sin(t * .7) * .3;
      if (!fxTarget && Math.random() < .3 && v.mesh.parent === scene) { m.getWorldPosition(tmpV3); emit(tmpV3.x, tmpV3.y, tmpV3.z, Math.random() < .5 ? '#ffffff' : '#c9d6ff', 1, .3, 1); } }
    if (type === 'binaryAura') { const S = []; g.children.forEach(o => { const d = o.userData; if (d.star) { const a = d.a + t * 1.8; o.position.set(Math.cos(a) * 1.9, .35 + Math.sin(a) * .2, Math.sin(a) * 1.9); S.push(o.position); o.children.forEach(q => { if (q.userData.flare) { q.material.rotation = t * .8 + d.a; q.scale.setScalar(1.5 + .35 * Math.sin(t * 5 + d.a)); } }); } });
      if (S.length === 2) g.children.forEach(o => { const i = o.userData.bridge; if (i === undefined) return; const u = (i / 12 + t * .7) % 1; o.position.lerpVectors(S[0], S[1], u); o.position.y += Math.sin(u * Math.PI) * .55; o.material.color.setRGB(1 - .86 * u, .82 + .08 * u, .25 + .75 * u); o.scale.setScalar(.22 + .2 * Math.sin(u * Math.PI)); }); }
    if (type === 'raysAura') g.children.forEach(o => { const d = o.userData.cor; if (!d) return; o.material.rotation = t * .16 * d; o.material.opacity = (d > 0 ? .85 : .75) + .15 * Math.sin(t * 2.4 + d); });
    if (type === 'sf_4') g.children.forEach(o => { const i = o.userData.seg; if (i === undefined) return; const a = t * 1.4 - i * .27, y = .5 + Math.sin(a * 2.5 + t) * .38; o.position.set(Math.cos(a) * 1.95, y, Math.sin(a) * 1.95); if (!i) o.rotation.set(-Math.cos(a * 2.5 + t) * .5, -a, 0); });
    if (type === 'electricAura') g.children.forEach(o => { const u = o.userData; if (u.bolt === undefined) return;
      if (!u.on || Math.random() < .16) { u.on = 1; const p = tmpV3.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), dir = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).cross(p).normalize(), pts = [p.clone().multiplyScalar(1.07)];
        for (let k = 0; k < 7; k++) { p.addScaledVector(dir, .26).add(new THREE.Vector3((Math.random() - .5) * .22, (Math.random() - .5) * .22, (Math.random() - .5) * .22)).normalize(); pts.push(p.clone().multiplyScalar(1.07 + Math.sin((k + 1) / 7 * Math.PI) * .55 + Math.random() * .08)); }
        for (let k = 0; k < 7; k++) { const a = pts[k], b = pts[k + 1], L = a.distanceTo(b); [o.children[k * 2], o.children[k * 2 + 1]].forEach((m, j) => { m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(zAxis, tmpV3b.subVectors(b, a).normalize()); m.scale.set(j ? .17 : .06, j ? .17 : .06, L); }); }
        o.children[14].position.copy(pts[7]); }
      o.visible = Math.random() < .8; o.children[14].scale.setScalar(.6 + Math.random() * .7); });
    if (type === 'galaxyAura') { g.rotation.x = .45; g.children.forEach(o => { const d = o.userData, a = d.a + t * d.w; o.position.set(Math.cos(a) * d.r, Math.sin(a * 3) * .05, Math.sin(a) * d.r); }); }
  }

