'use strict';
// The app is full screen so that a game opened from it may turn the phone; back here the turn is released.
{ const free = () => { try { screen.orientation.unlock(); } catch (e) {} }; free(); addEventListener('pageshow', e => { if (e.persisted) free(); }); }
// The app keeps itself up to date: looks for a new build when it is opened or brought back, and reloads once when nothing is open.
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, had = !!sw.controller; let again = false, now = false;
  const reload = () => { if (!now && window.KIT && KIT.busy()) { again = true; return; } location.reload(); };
  sw.addEventListener('controllerchange', () => { if (had) reload(); });
  // still an old page while a newer one is out: say it, he may be looking at yesterday's records
  const here = window.UPDATES && UPDATES.hub, line = document.getElementById('ver'), say = (t, c) => { if (!line) return; const p = KIT.pill(!t || c === 'good' ? 'v' + here : t, c || ''); p.title = 'Версия ' + here + (t ? ': ' + t : ''); line.replaceChildren(p); }, look = () => { if (!here || document.visibilityState !== 'visible') return; fetch('sw.js', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const v = +(t.match(/kapliadmin-v(\d+)/) || [])[1]; if (!v) return say('Нет связи', 'warn'); if (v <= here) return say('Свежая', 'good'); say('Есть новее', 'warn'); if (document.getElementById('newver')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'newver'; b.textContent = 'Вышла новая версия. Обновить'; b.onclick = () => { b.textContent = 'Загружаю…'; now = true; if (again) return location.reload(); sw.getRegistration().then(r => r && r.update().then(() => { if (!r.installing && !r.waiting) location.reload(); })).catch(() => { b.textContent = 'Нет связи. Попробовать ещё раз'; now = false; }); }; document.body.append(b); }).catch(() => say('Нет связи', 'warn')); };
  if (here) say(); addEventListener('pageshow', look); document.addEventListener('visibilitychange', look); setInterval(look, 3e5);
  sw.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; r.update().catch(() => {}); if (again) { again = false; reload(); } }); addEventListener('popstate', () => { if (again) { again = false; setTimeout(reload, 50); } }); }).catch(() => {});
}
