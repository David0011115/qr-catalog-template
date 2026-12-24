'use strict';
// Игры капли. «Лови искры»: 20 секунд, веди каплю пальцем, лови искры, обходи колючки. Рекорд хранится на устройстве и входит в копию отметок (kapliadmin:drop, rec).
// «Повтори за каплей»: четыре искры загораются по очереди, повтори порядок; с каждым кругом на одну больше, ошибка — конец. Рекорд в кругах (rec.echo).
// За счёт ничего не выдаётся: скины и стикеры только за выпуски и спокойные дни. Новая игра: ещё одна запись в GAMES.
window.GAMES = (() => {
  const { el, I, btn, over, toast } = KIT, G = window.GUIDE, LONG = 20, KINDS = { y: { v: 1, c: '#ffd23f', r: 15, s: 1 }, b: { v: 2, c: '#7fe8ff', r: 13, s: 1.25 }, p: { v: 5, c: '#ff9ef2', r: 12, s: 1.6 }, x: { v: -3, c: '#ff4d6d', r: 17, s: 1.05 } };
  const rec = k => (G.my().rec || {})[k] || 0, words = n => window.DROP.plural(n, 'очко', 'очка', 'очков');
  // ---------- sound: off until the owner turns it on, made on the spot, no files ----------
  let ac = null; const tone = (f, t = .09, type = 'sine', to = f) => { if (G.my().snd !== true) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(.12, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t); } catch (e) {} };
  // every figure is drawn once and then only copied, so a phone has little to do
  function sprite(k) { const c = document.createElement('canvas'), q = c.getContext('2d'), { c: col, r } = KINDS[k]; c.width = c.height = 128; q.translate(64, 64); q.fillStyle = col;
    if (k === 'x') { q.beginPath(); for (let i = 0; i < 20; i++) { const a = Math.PI * i / 10, d = i % 2 ? 36 : 56; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } q.closePath(); q.fill(); q.fillStyle = '#7a1230'; q.beginPath(); q.arc(0, 0, 17, 0, 7); q.fill(); }
    else { const g = q.createRadialGradient(0, 0, 4, 0, 0, 62); g.addColorStop(0, col + '99'); g.addColorStop(1, col + '00'); q.fillStyle = g; q.fillRect(-64, -64, 128, 128); q.fillStyle = col; q.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI * i / 4, d = i % 2 ? 15 : 48; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } q.closePath(); q.fill(); }
    return { img: c, r }; }
  let art = null, live = null;

  function sparks(done) {
    over('Лови искры', s => {
      art ||= Object.fromEntries(Object.keys(KINDS).map(k => [k, sprite(k)]));
      const cv = el('canvas'), q = cv.getContext('2d'), drop = el('span', 'gdrop'), pts = el('b', '', '0'), left = el('b', '', String(LONG)), top = el('b', '', String(rec('spark'))), bar = el('i'), say = el('div', 'gsay'), fly = el('div', 'gfly'), hud = el('div', 'ghud', el('div', '', el('small', '', 'Счёт'), pts), el('div', '', el('small', '', 'Осталось'), left), el('div', '', el('small', '', 'Рекорд'), top), el('div', 'gbar', bar)), box = el('div', 'gm', cv, drop, fly, hud, say);
      fly.setAttribute('aria-hidden', 'true'); say.setAttribute('role', 'status'); s.body.classList.add('gmin'); s.body.append(box);
      const g = live = { on: '', x: 0, to: 0, items: [], score: 0, t: 0, next: 0, W: 0, H: 0, step: 0, got: 0 }; let was = 0, raf = 0, wide = 0;
      const wear = m => { const f = G.figure(m, 60, () => {}), p = el('span', f.className); p.style.cssText = f.style.cssText; p.append(...f.childNodes); drop.replaceChildren(p); };
      const size = () => { const b = box.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!b.width) return; g.W = b.width; g.H = b.height; cv.width = b.width * d; cv.height = b.height * d; q.setTransform(d, 0, 0, d, 0, 0); wide = 40; if (!g.x) g.x = g.to = g.W / 2; g.x = g.to = Math.min(g.W - wide, Math.max(wide, g.x)); paint(); };
      const paint = () => { q.clearRect(0, 0, g.W, g.H); for (const o of g.items) { const a = art[o.k], z = a.r * 2.7; q.save(); q.translate(o.x, o.y); q.rotate(o.a); q.drawImage(a.img, -z / 2, -z / 2, z, z); q.restore(); } drop.style.transform = `translate3d(${(g.x - 40).toFixed(1)}px,0,0)`; };
      const add = (k, x) => { g.items.push({ k, x: x ?? 26 + Math.random() * (g.W - 52), y: -24, a: Math.random() * 3, v: g.H * (.42 + .3 * Math.min(1, g.t / LONG)) * KINDS[k].s, w: (Math.random() - .5) * 3 }); };
      const puff = (o, t) => { const b = el('b', o.k === 'x' ? 'bad' : '', t); b.style.left = Math.min(g.W - 46, Math.max(6, o.x - 14)) + 'px'; fly.append(b); setTimeout(() => b.remove(), 700); };
      let mood = 0; const react = c => { drop.classList.remove('yes', 'no'); void drop.offsetWidth; drop.classList.add(c); clearTimeout(mood); mood = setTimeout(() => drop.classList.remove('yes', 'no'), 380); };
      function hit(o) {
        const v = KINDS[o.k].v; if (o.k === 'x') { g.hurt = 1; if (g.on === 'play') g.score = Math.max(0, g.score + v); react('no'); G.buzz([40, 30, 40]); tone(190, .22, 'square', 90); } else { g.got++; if (g.on === 'play') g.score += v; react('yes'); G.buzz(12); tone(520 + v * 90, .1, 'sine', 780 + v * 90); }
        puff(o, (v > 0 ? '+' : '−') + Math.abs(v)); pts.textContent = g.score;
      }
      function tick(now) {
        if (!box.isConnected || live !== g) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - was) / 1000 || 0); was = now; if (g.on !== 'play' && g.on !== 'learn') return;
        g.x += (g.to - g.x) * Math.min(1, dt * 22); const y0 = g.H - 62;
        for (const o of g.items) { o.y += o.v * dt; o.a += o.w * dt; if (!o.gone && Math.hypot(o.x - g.x, o.y - y0) < 34 + art[o.k].r * .7) { o.gone = 1; hit(o); } else if (o.y > g.H + 30) { o.gone = 1; if (o.k === 'x') g.past = 1; } } g.items = g.items.filter(o => !o.gone);
        if (g.on === 'play') { g.t += dt; g.next -= dt; if (g.next <= 0 && g.t < LONG - .8) { const r = Math.random(); add(r < .24 ? 'x' : r < .72 ? 'y' : r < .93 ? 'b' : 'p'); g.next = .46 - .2 * g.t / LONG; } const l = Math.max(0, LONG - g.t); if (left.textContent !== String(Math.ceil(l))) left.textContent = Math.ceil(l); bar.style.transform = `scaleX(${(l / LONG).toFixed(3)})`; if (g.t >= LONG) end(); } else teach();
        paint();
      }
      // ---------- the lesson: three things, each is tried by hand; nothing is counted ----------
      const STEP = [['Веди каплю пальцем', 'Влево и вправо, до самых краёв'], ['Лови искры', 'Жёлтая +1, голубая +2, розовая +5. Поймай три'], ['Обходи колючки', 'Каждая забирает 3 очка. Пропусти одну мимо']];
      const lesson = i => { g.step = i; g.items = []; g.got = 0; g.hurt = 0; g.past = 0; g.l = g.r = 0; g.next = .5; say.className = 'gsay les'; say.replaceChildren(el('small', '', `Обучение, ${i + 1} из 3`), el('b', '', STEP[i][0]), el('span', '', STEP[i][1]), btn('b s', () => ready(true), 'Пропустить')); };
      function teach() {
        if (g.step === 0) { if (g.x < g.W * .3) g.l = 1; if (g.x > g.W * .7) g.r = 1; if (g.l && g.r) { tone(660, .15); lesson(1); } }
        else if (g.step === 1) { if (g.got >= 3) { tone(760, .15); lesson(2); } else if (!g.items.length) add('ybp'[g.got % 3], g.W * [.25, .75, .5][g.got % 3]); }
        else if (g.past && !g.hurt) { tone(880, .2); ready(true); } else if (!g.items.length) { if (g.hurt) say.children[2].textContent = 'Задело! Уведи каплю в сторону'; g.hurt = g.past = 0; add('x', g.x); }
      }
      const learn = () => { g.on = 'learn'; g.t = 0; g.score = 0; pts.textContent = 0; hud.classList.add('off'); wear('smile'); lesson(0); };
      // ---------- before, during, after ----------
      function ready(taught) { if (taught) G.my({ learned: { ...G.my().learned, spark: 1 } }); g.on = ''; g.items = []; g.x = g.to = g.W / 2; paint(); hud.classList.remove('off'); wear('smile'); say.className = 'gsay'; say.replaceChildren(el('b', '', taught ? 'Готово!' : 'Лови искры'), el('span', '', '20 секунд. Искры дают очки, колючки забирают.'), btn('b main wide', count, 'Играть'), btn('b wide', learn, 'Обучение')); }
      function count() { g.on = 'count'; g.items = []; g.score = 0; g.t = 0; g.next = 0; pts.textContent = 0; left.textContent = LONG; bar.style.transform = 'scaleX(1)'; top.textContent = rec('spark'); wear('smile'); let n = 3; const one = () => { if (!box.isConnected || g.on !== 'count') return; if (!n) { say.className = 'gsay none'; say.replaceChildren(); g.on = 'play'; return; } say.className = 'gsay num'; say.replaceChildren(el('b', '', String(n--))); tone(440, .08); setTimeout(one, 650); }; one(); }
      function end() {
        g.on = 'end'; g.items = []; const old = rec('spark'), best = g.score > old; if (best) { G.my({ rec: { ...G.my().rec, spark: g.score } }); done(); } top.textContent = rec('spark'); wear(best ? 'joy' : 'smile'); tone(best ? 660 : 440, .35, 'triangle', best ? 1320 : 520); if (best) { G.buzz([30, 40, 30, 40, 60]); KIT.cheer(18); }
        say.className = 'gsay'; say.replaceChildren(best ? el('i', 'new', 'Новый рекорд') : '', el('b', '', words(g.score)), el('span', '', best ? old ? `Прошлый рекорд: ${old}` : 'Первый рекорд есть!' : g.score === old && old ? 'Ровно как рекорд!' : `До рекорда: ${old - g.score}`), btn('b main wide', count, 'Ещё раз'), btn('b wide', () => history.back(), 'Хватит'));
      }
      const pause = () => { if (g.on !== 'play' && g.on !== 'learn') return; const back = g.on, keep = [say.className, ...say.childNodes]; g.on = 'pause'; say.className = 'gsay'; say.replaceChildren(el('b', '', 'Пауза'), btn('b main wide', () => { say.className = keep[0]; say.replaceChildren(...keep.slice(1)); g.on = back; }, 'Продолжить')); };
      const move = e => { if (g.on !== 'play' && g.on !== 'learn' || e.target.closest('button')) return; g.to = Math.min(g.W - wide, Math.max(wide, e.clientX - box.getBoundingClientRect().left)); };
      box.addEventListener('pointerdown', move); box.addEventListener('pointermove', move); const key = e => { if (!box.isConnected) return removeEventListener('keydown', key); const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); g.to = Math.min(g.W - wide, Math.max(wide, g.to + d * g.W * .16)); } }; addEventListener('keydown', key);
      const hide = () => { if (!box.isConnected) return document.removeEventListener('visibilitychange', hide); if (document.hidden) pause(); }; document.addEventListener('visibilitychange', hide); new ResizeObserver(size).observe(box);
      requestAnimationFrame(t => { was = t; size(); (G.my().learned || {}).spark ? ready() : learn(); raf = requestAnimationFrame(tick); });
    });
  }

  // ---------- «Повтори за каплей». Every spark has its own colour, sign and sound, so colour alone is never needed ----------
  const PADS = [['Жёлтая', '#ffd23f', 'M50 14l10 26 26 10-26 10-10 26-10-26-26-10 26-10z', 392], ['Голубая', '#5fd9ff', 'M50 12C60 32 76 45 76 62a26 26 0 01-52 0C24 45 40 32 50 12z', 494], ['Розовая', '#ff8fe6', 'M50 82C20 62 16 46 18 36c4-16 24-18 32-3 8-15 28-13 32 3 2 10-2 26-32 46z', 587], ['Зелёная', '#6fe39a', 'M50 16l36 62H14z', 740]];
  const rounds = n => window.DROP.plural(n, 'круг', 'круга', 'кругов');
  function echo(done) {
    over('Повтори за каплей', s => {
      const g = live = { on: '', seq: [], at: 0, n: 0 }, drop = el('span', 'gdrop mid'), num = el('b', '', '0'), top = el('b', '', String(rec('echo'))), hud = el('div', 'ghud two', el('div', '', el('small', '', 'Пройдено'), num), el('div', '', el('small', '', 'Рекорд'), top)), say = el('div', 'gsay'), line = el('p', 'gline'), dots = el('div', 'gdots');
      line.setAttribute('role', 'status'); dots.setAttribute('aria-hidden', 'true');
      const pads = PADS.map(([t, c, d], i) => { const b = btn('gpad p' + i, () => press(i)); b.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/></svg>`; b.style.setProperty('--pc', c); b.setAttribute('aria-label', t + ' искра'); return b; });
      const ring = el('div', 'gring', ...pads, drop), box = el('div', 'gm mem', hud, line, ring, dots, say); s.body.classList.add('gmin'); s.body.append(box);
      // one clock for everything: a new step, a pause or a closed sheet stops the old one
      let run = 0; const wait = ms => { const r = run; return new Promise(ok => setTimeout(() => { if (r === run && box.isConnected) ok(); }, ms)); };
      const wear = m => { const f = G.figure(m, 60, () => {}), p = el('span', f.className); p.style.cssText = f.style.cssText; p.append(...f.childNodes); drop.replaceChildren(p); };
      const off = () => pads.forEach(b => b.classList.remove('glow', 'miss', 'ask')), lamp = [];
      const light = (i, ms, cls = 'glow') => { const b = pads[i]; b.classList.remove('glow'); void b.offsetWidth; b.classList.add(cls); clearTimeout(lamp[i]); lamp[i] = setTimeout(() => b.classList.remove(cls), ms); tone(PADS[i][3], ms / 1000 * .9, 'triangle'); };
      const mark = () => dots.replaceChildren(...g.seq.map((_, i) => el('i', i < g.at ? 'on' : ''))), lock = v => { pads.forEach(b => { b.disabled = v; }); box.classList.toggle('mine', !v); };
      const more = () => { let i; do i = Math.floor(Math.random() * 4); while (g.seq.length > 1 && i === g.seq[g.seq.length - 1] && i === g.seq[g.seq.length - 2]); g.seq.push(i); };
      const hush = () => { say.className = 'gsay none'; say.replaceChildren(); };
      // the drop shows the order, then it is the owner's turn
      async function show(text = 'Смотри и запоминай') {
        run++; off(); g.on = 'show'; g.at = 0; lock(true); dots.replaceChildren(); line.textContent = text; wear('smile'); const ms = Math.max(260, 560 - g.seq.length * 25); await wait(700);
        for (const i of g.seq) { light(i, ms); await wait(ms + 140); }
        g.on = 'turn'; lock(false); mark(); line.textContent = g.learn ? 'Теперь ты: нажми по порядку' : 'Твоя очередь'; if (g.learn) pads[g.seq[0]].classList.add('ask');
      }
      async function press(i) {
        if (g.on !== 'turn') return; pads.forEach(b => b.classList.remove('ask'));
        if (i !== g.seq[g.at]) { g.on = 'miss'; run++; lock(true); light(i, 700, 'miss'); G.buzz([40, 30, 40]); tone(170, .3, 'square', 85); drop.classList.add('no'); setTimeout(() => drop.classList.remove('no'), 400); if (g.learn) { line.textContent = 'Не та. Посмотри ещё раз'; await wait(1100); return show(); } line.textContent = 'Не та искра'; light(g.seq[g.at], 1100, 'ask'); await wait(1300); return end(); }
        light(i, 240); G.buzz(12); g.at++; mark(); if (g.at < g.seq.length) { if (g.learn) pads[g.seq[g.at]].classList.add('ask'); return; }
        run++; g.on = 'won'; lock(true); wear('joy'); drop.classList.add('yes'); setTimeout(() => drop.classList.remove('yes'), 300);
        if (g.learn) { line.textContent = 'Верно!'; await wait(800); return ready(true); }
        g.n = g.seq.length; num.textContent = g.n; line.textContent = ['Верно!', 'Молодец!', 'Помнишь!', 'Отлично!'][g.n % 4]; await wait(750); more(); show();
      }
      const clear = () => { run++; off(); dots.replaceChildren(); line.textContent = ''; lock(true); };
      const learn = () => { clear(); hush(); hud.classList.add('off'); g.learn = 1; const a = Math.floor(Math.random() * 4); g.seq = [a, (a + 1 + Math.floor(Math.random() * 3)) % 4]; dots.replaceChildren(); show('Обучение: запомни две искры'); };
      const play = () => { clear(); hush(); hud.classList.remove('off'); g.learn = 0; g.seq = []; g.n = 0; num.textContent = 0; top.textContent = rec('echo'); more(); show(); };
      function ready(taught) { clear(); g.on = ''; g.learn = 0; if (taught) G.my({ learned: { ...G.my().learned, echo: 1 } }); hud.classList.remove('off'); wear('smile'); say.className = 'gsay'; say.replaceChildren(el('b', '', taught ? 'Готово!' : 'Повтори за каплей'), el('span', '', 'Каждый круг на одну искру длиннее. Ошибся — конец. Спешить некуда.'), btn('b main wide', play, 'Играть'), btn('b wide', learn, 'Обучение')); }
      function end() {
        clear(); g.on = 'end'; const old = rec('echo'), best = g.n > old; if (best) { G.my({ rec: { ...G.my().rec, echo: g.n } }); done(); KIT.cheer(18); G.buzz([30, 40, 30, 40, 60]); tone(660, .35, 'triangle', 1320); } top.textContent = rec('echo'); wear(best ? 'joy' : 'smile');
        say.className = 'gsay'; say.replaceChildren(best ? el('i', 'new', 'Новый рекорд') : '', el('b', '', g.n ? rounds(g.n) : 'Пока ноль'), el('span', '', best ? old ? `Прошлый рекорд: ${old}` : 'Первый рекорд есть!' : g.n === old && old ? 'Ровно как рекорд!' : old ? `До рекорда: ${old - g.n}` : 'Попробуй ещё, начнём с одной искры'), btn('b main wide', play, 'Ещё раз'), btn('b wide', () => history.back(), 'Хватит'));
      }
      // hidden while the order is shown: it is shown again from the start, nothing is lost
      const hide = () => { if (!box.isConnected) return document.removeEventListener('visibilitychange', hide); if (document.hidden ? g.on === 'show' : false) { run++; off(); g.on = 'pause'; line.textContent = ''; say.className = 'gsay'; say.replaceChildren(el('b', '', 'Пауза'), el('span', '', 'Капля покажет порядок ещё раз.'), btn('b main wide', () => { hush(); show(); }, 'Продолжить')); } }; document.addEventListener('visibilitychange', hide);
      wear('smile'); (G.my().learned || {}).echo ? ready() : learn();
    });
  }
  return { list: [{ id: 'spark', t: 'Лови искры', d: '20 секунд на реакцию', open: sparks }, { id: 'echo', t: 'Повтори за каплей', d: 'На память, без спешки', open: echo }], rec, words, live: () => live };
})();
