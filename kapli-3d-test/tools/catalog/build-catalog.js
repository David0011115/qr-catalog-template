// Капли 3D · the item catalog for the server (economy V2, PLAN-INVENTORY.md).
// The server checks every purchase against this catalog: what an item costs, from which level, whether it can be on
// «Витрина недели» or in the season archive. The numbers are taken from the game code itself (a real browser opens the
// game, no network), so the catalog is never typed by hand.
// Needs Playwright with Chromium (installed globally: NODE_PATH=$(npm root -g) node build-catalog.js).
//   node build-catalog.js          writes ../../sql/040-inventory-catalog.sql
//   node build-catalog.js --check  only says whether that file still matches the game (exit 1 if not)
// After any change of items or prices: run it, then run the new 040 file in the SQL Editor (safe to run again).
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright is not installed: npm i -g playwright && npx playwright install chromium'); process.exit(2); }
const ROOT = path.join(__dirname, '..', '..', '..'), DIR = path.basename(path.join(__dirname, '..', '..'));
const OUT = path.join(__dirname, '..', '..', 'sql', '040-inventory-catalog.sql');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
const MOCK = `(function(){const chain=()=>{const f=function(){return p;};const p=new Proxy(f,{get(t,k){if(k==='then')return (res)=>res({data:null,error:null});return chain();},apply(){return p;}});return p;};
window.supabase={createClient(){return{auth:{getSession:async()=>({data:{session:null}}),getUser:async()=>({data:{user:null}}),onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}};},signOut:async()=>({error:null})},rpc:async()=>({data:null,error:null}),from:()=>chain(),channel:()=>chain(),removeChannel(){}};}};})();`;
// read from inside the game (the files share one scope, so the hook is added to the last one)
const HOOK = `;window.__CAT=()=>{
  const rar = x => x.chest || (typeof x.craft === 'string' ? x.craft : null) || null;
  const row = (kind, x, price) => ({ kind, id: x.id, rar: rar(x), price: price || 0, lvl: x.lvl || 0, wsh: !!x.chest && !(kind === 'deco' && x.old) });
  const out = [];
  SKINS.filter(k => !k.tut || k.id === 'tut_student').forEach(k => out.push(row('skin', k, buyable(k) ? k.price : 0)));
  FX.forEach(f => out.push(row('fx', f, buyable(f) ? f.price : 0)));
  PETS.forEach(p => out.push(row('pet', p, 0)));
  DECOR.forEach(d => out.push(row('deco', d, 0)));
  PBG.forEach(b => out.push(row('pbg', b, 0)));
  Object.entries(HATS).forEach(([id, h]) => out.push(row('hat', { id, ...h }, 0)));
  // an ability's levels are bought one by one (dash and split have upgrades in UPG instead; Chaos and workshop ones have no levels)
  ABILITIES.forEach(a => { const lv = BASE_ABIL.includes(a) && !a.branches && a.price > 0; out.push({ ...row('abil', a, lv ? a.price : 0), costs: lv ? Array.from({ length: ABIL_CFG.levels }, (_, l) => abUpCost(a, l)) : null }); });
  ARENAS.forEach(a => out.push(row('arena', a, a.price || 0)));
  UPG.forEach(u => out.push({ kind: 'up', id: u.id, rar: null, price: 0, lvl: u.lvl || 0, wsh: false, costs: u.cost.slice() }));
  // the season archive: the first season each item is sold for (seasons that are over), with its archive rarity
  const arch = {};
  for (let s = 1; s <= SEASON_YEAR * 3; s++) for (const o of seasonOffers(s)) if (!arch[o.kind + ':' + o.id]) arch[o.kind + ':' + o.id] = { season: s, rar: o.rar };
  for (const r of out) { const a = arch[r.kind + ':' + r.id]; if (a) { r.arch_season = a.season; r.arch_rar = a.rar; } }
  // things granted by the game itself must never be shop items (the server refuses a shop item that was not bought)
  const granted = [];
  for (const c of CHALLENGES) if (c.reward) granted.push(c.reward[0] + ':' + c.reward[1]);
  for (const c of COLLECTIONS) { if (c.arena) granted.push('arena:' + c.arena); if (c.hat) granted.push('hat:' + c.hat); }
  return { items: out, meta: { wsh_price: WSH_PRICE, wsh_refresh: WSH_REFRESH, arch_price: ARCH_PRICE, arch_week_limit: ARCH_WEEK_LIMIT, abil_levels: ABIL_CFG.levels,
    season_base: SEASON_BASE, season_len: SEASON_LEN }, granted };
};`;
const q = v => v === null || v === undefined ? 'null' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = [];
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'kapli.test') return r.abort();
    if (u.pathname.endsWith('/supabase.js')) return r.fulfill({ body: MOCK, contentType: 'text/javascript' });
    if (u.pathname.endsWith('/sw.js')) return r.fulfill({ status: 404, body: '' });
    const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f); if (u.pathname.endsWith('/15-boot.js')) body = body.toString() + HOOK;
    return r.fulfill({ body, contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://kapli.test/${DIR}/index.html`); await p.waitForFunction(() => window.__CAT, null, { timeout: 60000 });
  const C = await p.evaluate(() => window.__CAT()); await b.close();
  const seen = new Set(), dup = C.items.filter(r => { const k = r.kind + ':' + r.id; if (seen.has(k)) return true; seen.add(k); return false; });
  if (dup.length) { console.error('the same item twice:', dup.map(r => r.kind + ':' + r.id).join(', ')); process.exit(1); }
  const shopGranted = C.granted.filter(g => C.items.some(r => r.kind + ':' + r.id === g && r.price > 0));
  if (shopGranted.length) { console.error('a reward of the game is also a shop item (the server would refuse it):', shopGranted.join(', ')); process.exit(1); }
  const items = C.items.sort((a, b) => a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const rows = items.map(r => `  (${[q(r.kind), q(r.id), q(r.rar), r.price, r.lvl, r.wsh, r.costs ? `'{${r.costs.join(',')}}'::int[]` : 'null', q(r.arch_rar), r.arch_season || 'null'].join(', ')})`);
  const count = {}; items.forEach(r => count[r.kind] = (count[r.kind] || 0) + 1);
  const meta = { ...C.meta, season_base: new Date(C.meta.season_base).toISOString() };
  const sql = `-- Карточка SQL
-- Название: Список предметов и цен
-- Тема: Кошелёк и предметы
-- Что делает: Загружает на сервер все предметы игры с ценами.
-- Где используется: По нему сервер проверяет покупку.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Запускать после 039 и каждый раз, когда меняются предметы или цены. Если Supabase спросит про RLS, нажми жёлтую «Run without RLS».
-- По записи: тестовая нет, основная нет

-- Капли 3D · the item catalog for the server (economy V2, stage 1). MADE BY tools/catalog/build-catalog.js — do not edit by hand.
-- Needs 039-inventory-core.sql. Run in SQL Editor after every change of items or prices; running it again is safe.
-- ${Object.entries(count).map(([k, n]) => k + ' ' + n).join(', ')}
begin;
create temporary table kapli_catalog_new (like public.kapli_catalog including defaults) on commit drop;
alter table kapli_catalog_new enable row level security;   -- without this line Supabase offers to add it after the commit, when the table is gone
insert into kapli_catalog_new (kind, id, rar, price, lvl, wsh, costs, arch_rar, arch_season) values
${rows.join(',\n')};
-- items gone from the game stay (a player may own them), only marked gone: nobody can buy them any more
update public.kapli_catalog c set gone = true where not exists (select 1 from kapli_catalog_new n where n.kind = c.kind and n.id = c.id);
insert into public.kapli_catalog (kind, id, rar, price, lvl, wsh, costs, arch_rar, arch_season, gone)
  select kind, id, rar, price, lvl, wsh, costs, arch_rar, arch_season, false from kapli_catalog_new
  on conflict (kind, id) do update set rar = excluded.rar, price = excluded.price, lvl = excluded.lvl, wsh = excluded.wsh, costs = excluded.costs,
    arch_rar = excluded.arch_rar, arch_season = excluded.arch_season, gone = false;
insert into public.kapli_catalog_meta (key, val) values
  ('rules', ${q(JSON.stringify(meta))}::jsonb)
  on conflict (key) do update set val = excluded.val;
commit;
`;
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  if (process.argv.includes('--check')) {
    const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (old === sql) { console.log('catalog up to date'); process.exit(0); }
    console.log('the catalog differs from the game: run  node build-catalog.js  and then the new sql/040-inventory-catalog.sql in the SQL Editor'); process.exit(1);
  }
  fs.writeFileSync(OUT, sql); console.log('written', path.relative(process.cwd(), OUT), JSON.stringify(count));
})();
