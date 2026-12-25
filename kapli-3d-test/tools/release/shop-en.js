// Opens the running test game in English and walks through every tab of the shop, the wardrobe, the collections, the pets and the abilities, their help and the workshop, at three
// stages of a player: a newcomer, the middle, everything upgraded. Not one Russian line may be left on the screen: lines glued together in code are not seen by tools/i18n/check.js.
// Run: NODE_PATH=$(npm root -g) node shop-en.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), DIR = 'kapli-3d-test', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const GO = `\n;window.__shop = { tabs: () => Object.entries(SHOP_VIEWS).flatMap(([v, o]) => o.tabs.map(t => [v, t[0]])), info: Object.keys(TAB_INFO),
  stage: n => { save.coins = [300, 90000, 3e6][n]; save.xp = [0, 90000, 900000][n]; UPG.forEach(u => { save.up[u.id] = n === 0 ? 0 : n === 1 ? Math.min(2, u.cost.length) : u.cost.length; }); save.abil.owned = n ? BASE_ABIL_IDS() : save.abil.owned; if (n) save.abil.bought = BASE_ABIL_IDS(); save.abil.owned.forEach(i => { save.abil.lv[i] = [0, 2, ABIL_CFG.levels][n]; }); RAR_KEYS.forEach(k => { save.shards[k] = [0, 25, 300][n]; }); },
  open: (v, t) => openView(v, t), help: t => openTabInfo(t), shut: () => { $('tabInfoModal').hidden = true; }, ws: () => openWorkshop() };\n`;
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile(ROOT + u, (e, d) => { if (e) { r.writeHead(404); return r.end(); } if (u.endsWith('/15-boot.js')) d = d + GO; r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, '127.0.0.1', async () => {
  let code = 1, at = 'запуск'; const bad = new Map(); let lines = 0, places = 0;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const c = await b.newContext({ viewport: { width: 915, height: 412 }, locale: 'en-US', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1', r => r.abort()); const p = await c.newPage();
    await p.addInitScript(() => { const s = JSON.stringify({ tutSeen: true, tutDone: true, tourSeen: true, newsSeen: 99999, giftSeen: ['bday2026', 'ny2027'], xp: 900000, coins: 50000 }); const set = Storage.prototype.setItem; for (const p of ['', 'kapli3dtest:']) { for (const k of ['blobs3d-save-v2', 'blobs3d-save-test']) set.call(localStorage, p + k, s); set.call(localStorage, p + 'kapli3d-lang', 'en'); set.call(localStorage, p + 'uimode', 'guest'); } });
    await p.goto(`http://127.0.0.1:${srv.address().port}/${DIR}/`, { waitUntil: 'commit' }); await p.waitForFunction(() => window.__shop && document.getElementById('splash').classList.contains('out'), null, { timeout: 45000 }); await p.waitForTimeout(1500);
    // every text of the open window, closed drawers too: Russian letters, or «25.0 from» (the Russian «с» of seconds taken for «from»)
    const scan = async () => { await p.waitForTimeout(90); places++; const got = await p.evaluate(() => { const out = [], roots = [...document.querySelectorAll('#overlay .card:not([hidden]), #tabInfoModal:not([hidden])')]; let n = 0;
      for (const r of roots) { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) { const s = t.data.replace(/\s+/g, ' ').trim(), e = t.parentElement; if (!s || !e || e.closest('[translate=no], script, style')) continue; n++; if (/[А-Яа-яЁё]/.test(s) || /\d[.,]\d+ from\b/.test(s)) out.push(s.slice(0, 90)); } } return [n, out]; });
      lines += got[0]; for (const s of got[1]) if (!bad.has(s)) bad.set(s, at); };
    const tabs = await p.evaluate(() => __shop.tabs()), info = await p.evaluate(() => __shop.info);
    for (let n = 0; n < 3; n++) { await p.evaluate(n => __shop.stage(n), n); for (const [v, t] of tabs) { at = `${v}/${t}`; await p.evaluate(([v, t]) => __shop.open(v, t), [v, t]); await scan(); } at = 'мастерская'; await p.evaluate(() => __shop.ws()); await scan(); }
    for (const t of info) { at = 'справка ' + t; await p.evaluate(t => __shop.help(t), t); await scan(); await p.evaluate(() => __shop.shut()); }
    code = bad.size || lines < 2000 ? 1 : 0;
    console.log(bad.size ? `ОШИБКИ: строк ${bad.size}: ` + [...bad].slice(0, process.env.V ? 200 : 3).map(([s, a]) => `«${s}» (${a})`).join(process.env.V ? '\n' : '; ') : code ? `ОШИБКИ: увидено только ${lines} строк` : `OK: мест ${places}, строк ${lines}`);
  } catch (e) { console.log(`ОШИБКИ: «${at}»: ` + String(e.message).split('\n')[0].slice(0, 200)); } finally { await b.close(); srv.close(); process.exit(code); }
});
