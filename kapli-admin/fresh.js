'use strict';
// The app keeps itself up to date: looks for a new build when it is opened or brought back, and reloads once when nothing is open.
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, had = !!sw.controller; let again = false;
  const reload = () => { if (window.KIT && KIT.busy()) { again = true; return; } location.reload(); };
  sw.addEventListener('controllerchange', () => { if (had) reload(); });
  sw.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; r.update().catch(() => {}); if (again) { again = false; reload(); } }); addEventListener('popstate', () => { if (again) { again = false; setTimeout(reload, 50); } }); }).catch(() => {});
}
