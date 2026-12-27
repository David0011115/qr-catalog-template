  // ================= the chat and the keyboard of the phone (2.10.2) =================
  // 1. The room above the keyboard is asked from the phone itself (visualViewport), so any keyboard fits: tall, split, with a bar of hints. While it is open the chat takes exactly that room.
  // 2. The chat, and only the chat, may stand upright: by the button near the field and in no other way (2.10.3), or never (Настройки → «Чат»). Everywhere else the game lies: see the hold in app.js. Where a page cannot turn the screen (iPhone) it asks to turn the phone.
  // 3. Ready phrases go without the keyboard.
  { const root = document.documentElement, touch = matchMedia('(hover: none) and (pointer: coarse)'), tall = matchMedia('(orientation: portrait)'), vv = window.visualViewport, SO = screen.orientation;
    const installed = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || !!navigator.standalone;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);   // the words about the iPhone are shown only there
    const PAIRS = [['chatCard', 'chatForm', 'chatIn'], ['dmCard', 'dmForm', 'dmIn']].map(a => a.map($)), full = {};
    const turnMode = () => save.settings.chatTurn === 'off' ? 'off' : 'btn';
    let stand = false, was = false;   // stand: the button asked for the upright chat, until it is pressed again or the chat is closed
    const tip = document.createElement('p'); tip.className = 'chat-tip'; tip.hidden = true; tip.setAttribute('role', 'status'); tip.textContent = ios ? 'Поверни iPhone вертикально. Не поворачивается? Выключи блокировку поворота в «Пункте управления».' : 'Поверни телефон вертикально. Не поворачивается? Включи автоповорот экрана.';
    PAIRS.forEach(([, form]) => {
      form.insertAdjacentHTML('beforebegin', '<div class="chat-say"><button type="button">Привет!</button><button type="button">Иду</button><button type="button">Подожди</button><button type="button">Хорошая игра</button><button type="button">👍</button></div>');
      form.insertAdjacentHTML('afterbegin', '<button class="btn ghost chat-turn" type="button" aria-label="Повернуть чат" title="Повернуть чат"><ui-i n="turn"></ui-i></button>');
      form.previousElementSibling.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; form.dataset.say = b.textContent.trim(); form.requestSubmit(); });
      form.querySelector('.chat-turn').addEventListener('click', () => turn(!tall.matches));
      // the field keeps the focus: otherwise the keyboard jumps on every sent message
      form.addEventListener('mousedown', e => { if (e.target.closest('button') && form.parentElement.classList.contains('kb')) e.preventDefault(); });
    });
    const shown = () => $('overlay').hidden ? null : PAIRS.find(([c]) => !c.hidden) || null;
    const lie = () => { try { if (SO && SO.lock) SO.lock('landscape').catch(() => {}); } catch (e) {} };
    async function turn(up) {
      stand = up; tip.hidden = true; look(); let ok = false;
      try { if (!ios && SO && SO.lock) { if (!document.fullscreenElement && !installed() && document.fullscreenEnabled) await root.requestFullscreen({ navigationUI: 'hide' }); if (up && !stand) return; await SO.lock(up ? 'portrait' : 'landscape'); ok = true; if (up && !stand) lie(); } } catch (e) {}   // the chat may be closed while the phone is turning
      if (!ok && up && stand && !tall.matches) { const p = shown(); if (p) { p[1].before(tip); tip.hidden = false; p[0].querySelector('.chat-list').scrollTop = 1e6; } }
    }
    function look() {
      const p = shown(), on = !!p || (was && tall.matches && !$('overlay').hidden && !$('friendsCard').hidden);   // «Начать переписку» opens the friends: the phone stays as it is
      const left = was && !on, stood = stand; if (left) { stand = false; tip.hidden = true; }
      was = on;
      root.classList.toggle('chat-up', on && (ios || stand) && turnMode() !== 'off');
      if (left && (stood || tall.matches)) lie();
      root.classList.toggle('chat-turns', touch.matches && turnMode() !== 'off'); root.classList.toggle('chat-says', save.settings.chatSay !== false);
      const w = Math.round(innerWidth), h = vv ? vv.height : innerHeight, typing = !!p && touch.matches && document.activeElement === p[2];
      if (!typing) full[w] = Math.max(full[w] || 0, h);
      const side = (tall.matches ? Math.max : Math.min)(screen.width, screen.height), kb = typing && !!vv && (h < Math.max(full[w] || 0, innerHeight) * .8 || h < side * .62);
      PAIRS.forEach(([c, , inp]) => {
        const k = kb && c === p[0], low = k && h < 190 && w >= 520, before = c.className, list = c.querySelector('.chat-list');
        c.classList.toggle('kb', k); c.classList.toggle('kb-low', low); c.classList.toggle('kb-say', k && h >= 280);
        if (k) { const H = Math.round(h) + 'px'; if (c.style.getPropertyValue('--kb-h') !== H) { c.style.setProperty('--kb-h', H); list.scrollTop = 1e6; } c.style.setProperty('--kb-t', Math.round(vv.offsetTop) + 'px'); }
        if (before !== c.className) list.scrollTop = 1e6;
      });
    }
    PAIRS.forEach(([, , inp]) => { inp.addEventListener('focus', look); inp.addEventListener('blur', () => setTimeout(look, 150)); });
    const seen = new MutationObserver(look); [$('overlay'), $('friendsCard'), ...PAIRS.map(a => a[0])].forEach(e => seen.observe(e, { attributes: true, attributeFilter: ['hidden'] }));
    const turned = () => { if (tall.matches) tip.hidden = true; look(); };
    if (tall.addEventListener) tall.addEventListener('change', turned); else if (tall.addListener) tall.addListener(turned);
    if (vv) { vv.addEventListener('resize', look); vv.addEventListener('scroll', look); }
    // settings
    const draw = () => { $('setTurn').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === turnMode())); $('setSay').checked = save.settings.chatSay !== false; $('setTurnRow').hidden = !touch.matches; $('setTurnIos').hidden = !ios; };
    $('setTurn').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.settings.chatTurn = b.dataset.v; saveSettings(); draw(); look(); b.focus(); });
    $('setSay').addEventListener('change', e => { save.settings.chatSay = e.target.checked; saveSettings(); look(); });
    new MutationObserver(draw).observe($('settingsCard'), { attributes: true, attributeFilter: ['hidden'] });
    draw(); look();
  }
