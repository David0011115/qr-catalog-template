// The game opens and a round begins without a single script error. Run: NODE_PATH=$(npm root -g) node start.js [folder or https address] [picture.png]
// The server is cut off on purpose: the game must start without it.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), DIR = process.argv[2] || 'kapli-3d-test', LIVE = /^https:/.test(DIR), HOST = LIVE ? new URL(DIR).hostname : '127.0.0.1', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const lost = [], srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile(ROOT + u, (e, d) => { if (e) { if (!u.endsWith('favicon.ico')) lost.push(u); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, '127.0.0.1', async () => {
  const errs = []; let code = 1;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const c = await b.newContext({ viewport: { width: 915, height: 412 }, locale: 'ru-RU', serviceWorkers: 'block' }); await c.route(u => u.hostname !== HOST, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
    await p.addInitScript(() => { const s = JSON.stringify({ tutSeen: true, tutDone: true, tourSeen: true, newsSeen: 99999, giftSeen: ['bday2026', 'ny2027'] }); const set = Storage.prototype.setItem; for (const p of ['', 'kapli3dtest:']) { for (const k of ['blobs3d-save-v2', 'blobs3d-save-test']) set.call(localStorage, p + k, s); set.call(localStorage, p + 'kapli3d-lang', 'ru'); set.call(localStorage, p + 'uimode', 'guest'); } });
    if (LIVE) p.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) lost.push(new URL(r.url()).pathname); }); await p.goto(LIVE ? DIR : `http://127.0.0.1:${srv.address().port}/${DIR}/`, { waitUntil: 'commit' }); await p.waitForSelector('#startBtn', { state: 'attached', timeout: 30000 }); await p.waitForTimeout(5000);
    // a round is on when the pause button is on the screen; windows that greet the player are closed on the way
    const on = () => p.evaluate(() => { const b = document.querySelector('#pauseBtn'); return !!b && !b.hidden && b.getClientRects().length > 0; });
    let round = false; for (let i = 0; i < 12 && !round; i++) { await p.evaluate(() => { const x = [...document.querySelectorAll('.modal:not([hidden]) button')].filter(b => b.getClientRects().length).find(b => /Понятно|Закрыть|Позже|Пропустить|Отлично|В бой|Начать/.test(b.textContent)); (x || document.getElementById('startBtn')).click(); }); await p.waitForTimeout(1500); round = await on(); }
    await p.waitForTimeout(4000); if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
    // the middle of the screen must be the arena, not a window over it
    const top = await p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight * .6); return !e || e.tagName === 'CANVAS' || !!e.closest('#hud') ? '' : (e.id || e.className || e.tagName).toString().slice(0, 40); }); if (round && top) errs.push('бой закрыт окном: ' + top);
    if (!round) errs.push('бой не начался'); if (lost.length) errs.push('нет файла ' + [...new Set(lost)].slice(0, 3).join(', '));
    console.log(errs.length ? 'ОШИБКИ: ' + [...new Set(errs)].slice(0, 3).join('; ') : 'OK: бой начался'); code = errs.length ? 1 : 0;
  } catch (e) { console.log('ОШИБКИ: ' + String(e.message).split('\n')[0].slice(0, 200)); } finally { await b.close(); srv.close(); process.exit(code); }
});
