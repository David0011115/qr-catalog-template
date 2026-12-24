// Presses every button of the menu and of the windows behind it, and starts every mode: no script error may appear. Run: NODE_PATH=$(npm root -g) node windows.js [folder] [folder for pictures]
// The server is cut off, a guest's save with coins: nothing is bought for real and nothing leaves the page.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), DIR = process.argv[2] || 'kapli-3d-test', PIC = process.argv[3], TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// the game's own functions are inside one scope: these lines join it only here
const GO = `\n;window.__modes = () => SOLO_MODE_IDS.slice(); window.__go = (m, r) => { save.mode = m; charChosen = true; pendingRaidTier = m === 'raid' ? 1 : null; pendingRanked = !!r; startRound(); return mode; };\n`;
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile(ROOT + u, (e, d) => { if (e) { r.writeHead(404); return r.end(); } if (u.endsWith('/15-boot.js')) d = d + GO; r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, '127.0.0.1', async () => {
  const errs = new Map(), seen = [], modes = []; let at = 'запуск', code = 1;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const c = await b.newContext({ viewport: { width: 915, height: 412 }, locale: 'ru-RU', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1', r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => { const t = e.message.slice(0, 140); if (!errs.has(t)) errs.set(t, at); }); p.on('dialog', d => d.dismiss().catch(() => {})); c.on('page', x => { if (x !== p) x.close().catch(() => {}); });
    await p.addInitScript(() => { const s = JSON.stringify({ tutSeen: true, tutDone: true, tourSeen: true, newsSeen: 99999, giftSeen: ['bday2026', 'ny2027'], xp: 900000, coins: 50000, shards: 500, chests: 3 }); const set = Storage.prototype.setItem; for (const p of ['', 'kapli3dtest:']) { for (const k of ['blobs3d-save-v2', 'blobs3d-save-test']) set.call(localStorage, p + k, s); set.call(localStorage, p + 'kapli3d-lang', 'ru'); set.call(localStorage, p + 'uimode', 'guest'); } });
    const url = `http://127.0.0.1:${srv.address().port}/${DIR}/`, open = async () => { await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('#startBtn', { state: 'attached', timeout: 30000 }); await p.waitForFunction(() => { const s = document.getElementById('splash'); return !s || s.hidden || getComputedStyle(s).display === 'none' || getComputedStyle(s).opacity === '0'; }, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(1200); };
    await open(); if (PIC) { fs.mkdirSync(PIC, { recursive: true }); await p.screenshot({ path: `${PIC}/menu.png` }); }
    // home: every window closed, the menu card on the screen
    const home = () => p.evaluate(() => { for (let i = 0; i < 6; i++) { const v = e => e && e.getClientRects().length > 0; const m = [...document.querySelectorAll('.modal:not([hidden])')].filter(v).pop(); if (m) { const x = m.querySelector('.modal-x, [data-mix], [id$=Close], [id$=No]') || [...m.querySelectorAll('button')].find(b => /Понятно|Закрыть|Позже|Отлично|Нет|Отмена|Назад/.test(b.textContent)); if (x) x.click(); else m.hidden = true; continue; } if (!document.getElementById('menuCard').hidden) return true; const k = [...document.querySelectorAll('.card-back')].filter(v).pop() || [...document.querySelectorAll('.card button')].filter(v).find(b => /В меню|Назад|←/.test(b.textContent)); if (!k) return false; k.click(); } return !document.getElementById('menuCard').hidden; });
    await home(); const main = await p.evaluate(() => [...document.querySelectorAll('#menuCard button[id]')].filter(b => b.getClientRects().length && !b.disabled && b.id !== 'startBtn').map(b => b.id));
    const SKIP = /Выйти|Удалить|Сброс|В бой|Начать|Играть|Повернуть|Установить|Скачать|Войти|Создать/;
    for (const id of main) {
      if (!await home()) await open(); at = await p.evaluate(i => { const b = document.getElementById(i); const t = b.textContent.trim().replace(/\s+/g, ' ').slice(0, 24) || b.getAttribute('aria-label') || i; b.click(); return t; }, id); await p.waitForTimeout(350); seen.push(at); if (PIC) await p.screenshot({ path: `${PIC}/${id}.png` });
      // the tabs and buttons of that window, one level deep
      const n = await p.evaluate(sk => { const v = e => e.getClientRects().length > 0, top = [...document.querySelectorAll('.modal:not([hidden])')].filter(v).pop() || [...document.querySelectorAll('.card:not([hidden])')].filter(v).pop(); if (!top || top.id === 'menuCard') return 0; window.__w = [...top.querySelectorAll('button, summary, [role=tab]')].filter(b => v(b) && !b.disabled && !b.matches('.card-back, .modal-x') && !new RegExp(sk).test(b.textContent)).slice(0, 40); return window.__w.length; }, SKIP.source);
      for (let i = 0; i < n; i++) { await p.evaluate(i => { const b = window.__w && window.__w[i]; if (b && b.isConnected && b.getClientRects().length) b.click(); }, i); if (i % 5 === 4) await p.waitForTimeout(60); }
      await p.waitForTimeout(150);
    }
    // every mode for one player and a rated round: starts and lives for a second and a half
    if (!await home()) await open(); at = 'режимы'; const ids = await p.evaluate(() => __modes());
    for (const [m, r] of [...ids.map(m => [m, m === 'royale']), ['classic', true]]) { at = 'режим ' + m + (r ? ', лига' : ''); const got = await p.evaluate(([m, r]) => { try { return __go(m, r); } catch (e) { return '!' + e.message; } }, [m, r]); if (got[0] === '!') { errs.set(got.slice(1, 140), at); continue; } await p.waitForTimeout(1500); if (got !== m && !r) errs.set('начался ' + got, at); modes.push(got + (r ? '*' : '')); if (PIC) await p.screenshot({ path: `${PIC}/mode-${m}${r ? '-r' : ''}.png` }); }
    code = errs.size || main.length < 6 ? 1 : 0;
    console.log(errs.size ? 'ОШИБКИ: ' + [...errs].slice(0, 4).map(([t, a]) => `«${a}»: ${t}`).join('; ') : main.length < 6 ? 'ОШИБКИ: меню не открылось' : `OK: окон ${seen.length}, режимов ${ids.length}`); if (process.env.V) console.log(seen.join(' | '), '\nрежимы:', modes.join(' '));
  } catch (e) { console.log('ОШИБКИ: ' + [...errs].slice(0, 3).map(([t, a]) => `«${a}»: ${t}; `).join('') + '«' + at + '»: ' + String(e.message).split('\n')[0].slice(0, 200)); } finally { await b.close(); srv.close(); process.exit(code); }
});
