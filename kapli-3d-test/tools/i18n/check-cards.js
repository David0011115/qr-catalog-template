// Капли 3D · the item cards in every language, the way a player sees them.
// check.js reads the strings in the code; a card glues its lines together at runtime («узор «…», стекло, свечение»,
// «I — 30-я волна · … «Спины к спине» на сложности «Сложный»»), so this opens every card in a real browser and
// lists the lines that are still in Russian. Needs Playwright with Chromium:  node check-cards.js  [en]
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright is not installed: npm i -g playwright && npx playwright install chromium'); process.exit(2); }
const ROOT = path.join(__dirname, '..', '..', '..'), DIR = path.basename(path.join(__dirname, '..', '..'));
const langs = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(__dirname, '../../js/i18n')).filter(f => /^[a-z]{2,3}\.js$/.test(f)).map(f => f.slice(0, -3));
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
// no network: a guest without an account
const MOCK = `(function(){const chain=()=>{const f=function(){return p;};const p=new Proxy(f,{get(t,k){if(k==='then')return (res)=>res({data:null,error:null});return chain();},apply(){return p;}});return p;};
window.supabase={createClient(){return{auth:{getSession:async()=>({data:{session:null}}),getUser:async()=>({data:{user:null}}),onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}};},signOut:async()=>({error:null})},rpc:async()=>({data:null,error:null}),from:()=>chain(),channel:()=>chain(),removeChannel(){}};}};})();`;
// what the check needs from inside the game: the item lists, opening a card, and a save that owns everything (stars n)
const HOOK = `;renderer.render=()=>{};window.__CC={list:()=>({skin:SKINS.filter(k=>!k.tut&&k.id!=='default').map(k=>k.id),fx:FX.map(f=>f.id),pet:PETS.map(p=>p.id),deco:DECOR.map(d=>d.id),pbg:PBG.map(b=>b.id),hat:Object.keys(HATS),abil:ABILITIES.map(a=>a.id),arena:ARENAS.map(a=>a.id)}),
open:r=>openItem(r),close:()=>closeItem(),ownAll:n=>{save.skins=SKINS.map(k=>k.id);save.evoAll=true;save.stars={};SKINS.forEach(k=>save.stars[k.id]=n);}};`;
const SKIP = /Капли 3D|ДУО26|HELP3D26|ДРУЗЬЯ/;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  for (const lang of langs) {
    const found = {};
    for (const stars of [0, 1, 3]) {   // 0: a fresh player (locked forms, «пока нет»); 1 and 3: owned, every star line
      const p = await b.newPage({ viewport: { width: 915, height: 412 } }), errs = [];
      await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'kapli.test') return r.abort();
        if (u.pathname.endsWith('/supabase.js')) return r.fulfill({ body: MOCK, contentType: 'text/javascript' });
        if (u.pathname.endsWith('/sw.js')) return r.fulfill({ status: 404, body: '' });
        const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
        let body = fs.readFileSync(f); if (u.pathname.endsWith('/15-boot.js')) body = body.toString() + HOOK;
        return r.fulfill({ body, contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); });
      p.on('pageerror', e => errs.push(e.message));
      // the language is chosen the way a player does it: stored, then the page loads again
      await p.goto(`http://kapli.test/${DIR}/index.html`); await p.evaluate(l => localStorage.setItem('kapli3d-lang', l), lang);
      await p.reload(); await p.waitForFunction(() => window.__CC, null, { timeout: 60000 }); await p.waitForTimeout(1000);
      const on = await p.evaluate(() => window.KAPLI_LANG);
      if (on !== lang) { console.log(`${lang}: the game started in «${on}», not «${lang}» — nothing checked`); process.exit(2); }
      await p.addStyleTag({ content: '.modal:not(#itemModal),.lang-pick{display:none!important}' });
      if (stars) await p.evaluate(n => window.__CC.ownAll(n), stars);
      const L = await p.evaluate(() => window.__CC.list());
      for (const k in L) for (const id of L[k]) {
        const r = await p.evaluate(async ref => { window.__CC.open(ref); await new Promise(res => setTimeout(res, 40));   // the language layer translates on the next tick
          const m = document.getElementById('itemModal'), t = m.innerText.split('\n');
          m.querySelectorAll('[title],[aria-label]').forEach(e => t.push(e.getAttribute('title') || '', e.getAttribute('aria-label') || ''));
          window.__CC.close(); return t.filter(x => /[А-Яа-яЁё]/.test(x)); }, k + ':' + id);
        for (const x of r) if (!SKIP.test(x)) (found[x] = found[x] || new Set()).add(k + ':' + id);
      }
      if (errs.length) console.log(`${lang}: page errors`, errs.slice(0, 3));
      await p.close();
    }
    const keys = Object.keys(found); bad += keys.length;
    if (!keys.length) console.log(`${lang}: every item card translated`);
    else { console.log(`${lang}: ${keys.length} lines still in Russian`); keys.forEach(x => console.log(`  ${[...found[x]][0]}${found[x].size > 1 ? ` (+${found[x].size - 1})` : ''} | ${x}`)); }
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
