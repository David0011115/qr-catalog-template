const T = (s, p) => s.replace(/\{(\w+)\}/g, (m, k) => p && k in p ? p[k] : m);   // the languages are left out of this release (tools/release/mend.mjs)
/* installable app: offline cache + install button */
const APP_VER = '246';
// shown to players as 1.5.9 instead of 59 (and 2.0.0 for 200): generation . tens of updates . update within them
const APP_LABEL = '2.10.7'; // Public release version.
// the installed app turns to landscape itself after it has opened (the manifest no longer forces it: a forced turn at launch made Android drop the first taps)
{ const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  const lock = () => { if (document.documentElement.classList.contains('chat-up')) return; try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
  if (standalone) { lock(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lock(); }); addEventListener('pointerdown', lock, { once: true });
    // 2.10.3: closing a full screen window makes Android forget the hold, and then the sensor turned the game on every screen: hold it again
    document.addEventListener('fullscreenchange', () => { lock(); setTimeout(lock, 400); }); const up = matchMedia('(orientation: portrait)'); if (up.addEventListener) up.addEventListener('change', () => { if (up.matches) lock(); }); }
  // inside a frame the site may forbid the full screen: then there is no button, only the words «turn your phone». Android turns the phone for a page only on the full screen: a tap on «turn your phone» goes full screen and turns it (an app opened with the status bar, a plain browser tab)
  const box = document.getElementById('rotateLock'), go = document.documentElement.requestFullscreen;
  if (box && go && document.fullscreenEnabled && screen.orientation && screen.orientation.lock && matchMedia('(pointer: coarse)').matches) { document.getElementById('rotateBtn').hidden = false;
    // any tap while the phone is upright counts, the splash screen too
    document.addEventListener('click', async () => { if (!matchMedia('(orientation: portrait)').matches || document.documentElement.classList.contains('chat-up')) return; 
      // the installed app turns without one more full screen: it is asked for only if the phone refuses
      if (standalone) try { await screen.orientation.lock('landscape'); return; } catch (e) {}
      try { if (!document.fullscreenElement) await go.call(document.documentElement, { navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch (e) {} }); } }
if ('serviceWorker' in navigator) {
  // check for a new version on every launch and whenever the app comes back to the screen; reload once when it takes over
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  // 2.6: a new version never reloads the page in the middle of a round: it waits until the player is back in the menu
  // 2.7: it waits for the main menu (no round, pause, result screen or open window), says so on a small bar, and saves once more before the reload
  const updBar = () => { if (document.getElementById('updBar')) return; const b = document.createElement('div'); b.id = 'updBar'; b.setAttribute('role', 'status');
    b.textContent = T('🔄 Новая версия скачана — обновится, когда вернёшься в главное меню'); document.body.appendChild(b); };
  const reloadWhenFree = () => { if (reloaded) return; let busy = false; try { busy = !!(window.kapliBusy && window.kapliBusy()); } catch (e) {}
    if (busy) { updBar(); setTimeout(reloadWhenFree, 2000); return; }
    reloaded = true; try { if (window.kapliSave) window.kapliSave(); } catch (e) {} location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) reloadWhenFree(); });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    setInterval(() => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); }, 60 * 60 * 1000);   // 2.6: an app left open for hours still finds the new version
  }).catch(() => {}));
}
// version line at the bottom of Settings, so you can see which build is running
{ const card = document.getElementById('settingsCard'); if (card) { const p = document.createElement('p'); p.id = 'appVer'; p.textContent = T('Версия приложения: {v}', { v: T(APP_LABEL) }); card.appendChild(p); const c = document.createElement('p'); c.className = 'set-copy'; c.textContent = T('© 2026 HUGIN Studio. Все права защищены'); card.appendChild(c); } }
(function () {
  const btn = document.getElementById('installBtn'), hint = document.getElementById('iosHint');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; if (!standalone && matchMedia('(pointer: coarse)').matches) btn.hidden = false; });   // «на телефон»: not on a computer
  btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (err) {}
    deferred = null; btn.hidden = true;
  });
  window.addEventListener('appinstalled', () => { btn.hidden = true; });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios && !standalone) hint.hidden = false;
})();
