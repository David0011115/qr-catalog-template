  // ================= menu theme: dark neon / white neon =================
  // White neon is one extra stylesheet (css/light.css, built by tools/theme/build.js). It is loaded only when chosen
  // and switched by its media attribute, so the battle, the pause and the round results always stay dark.
  const THEME_META = document.querySelector('meta[name="theme-color"]');
  let themeLink = null, themeLit = false;
  function themeLoad(done) {
    if (themeLink) { done(true); return; }
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.media = 'not all'; l.href = 'css/light.css';
    l.onload = () => { l.onload = l.onerror = null; themeLink = l; done(true); };
    l.onerror = () => { l.remove(); done(false); };
    document.head.appendChild(l);
  }
  function themeSync() {
    // `dying` is not asked: it stays set after a round until the next one starts
    const on = !!themeLink && save.settings.menuTheme === 'light' && !running && !paused && !$('overlay').hidden && $('resultCard').hidden && $('pauseCard').hidden;
    if (themeLink) { const m = on ? 'all' : 'not all'; if (themeLink.media !== m) themeLink.media = m; }
    if (on === themeLit) return;
    themeLit = on; document.documentElement.classList.toggle('light', on);
    if (THEME_META) THEME_META.content = on ? '#f7f7fd' : '#05040f';
  }
  { const mo = new MutationObserver(themeSync); ['overlay', 'resultCard', 'pauseCard'].forEach(id => mo.observe($(id), { attributes: true, attributeFilter: ['hidden'] })); }
  function themeSet(v) {
    const put = () => { save.settings.menuTheme = v; persist(); renderSettings(); themeSync(); };
    if (v === 'light') themeLoad(ok => ok ? put() : toast('Не удалось загрузить спокойную тему. Проверь интернет и попробуй ещё раз.')); else put();
  }
  if (save.settings.menuTheme === 'light') themeLoad(ok => { if (ok) themeSync(); });
  // changing the theme asks first: only the menu changes, the game map does not
  let themeAsk = 'light';
  const themeClose = () => { $('themeModal').hidden = true; const b = $('setTheme').querySelector('[aria-checked="true"]'); if (b) b.focus({ preventScroll: true }); };
  $('setTheme').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.v === (save.settings.menuTheme === 'light' ? 'light' : 'dark')) return;
    themeAsk = b.dataset.v; const lt = themeAsk === 'light';
    $('thTitle').textContent = lt ? 'Включить спокойную тему?' : 'Вернуть тёмную тему?';
    $('thWhat').textContent = lt ? 'Станет светлым' : 'Станет тёмным'; $('thStay').textContent = lt ? 'Останется тёмным' : 'Останется как есть';
    $('thNo').textContent = lt ? 'Оставить тёмную' : 'Оставить спокойную'; $('thYes').textContent = lt ? 'Включить спокойную' : 'Включить тёмную';
    $('thMenuPic').src = `theme/menu-${themeAsk}.webp`;
    $('themeModal').hidden = false; $('thYes').focus({ preventScroll: true });
  });
  $('thYes').addEventListener('click', () => { const v = themeAsk; $('themeModal').hidden = true; themeSet(v); $('setTheme').querySelector(`[data-v="${v}"]`).focus({ preventScroll: true }); });
  $('thNo').addEventListener('click', themeClose); $('thClose').addEventListener('click', themeClose);
  $('themeModal').addEventListener('click', e => { if (e.target === $('themeModal')) themeClose(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('themeModal').hidden) { e.stopPropagation(); themeClose(); } }, true);
