// «Ждёт тебя» своей копии и своего правила не ведёт: берёт файлы HUGIN ID из основной ветки, откуда их берёт само приложение,
// и зовёт его же функцию PLANS.todo, вместе с важностью и метками. Только чтение. Код 1: прочитать не вышло, панель так и пишет, прошлый список не показывает.
// rules: сколько подтверждённых правил лежит в папке этого чата вместе с CLAUDE.md, то есть их читает и Claude.
export const PLANS = `
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFile } = require('child_process')
let d = process.cwd()
while (!fs.existsSync(path.join(d, 'kapli-admin/plans.js')) && path.dirname(d) !== d) d = path.dirname(d)
if (!fs.existsSync(path.join(d, 'kapli-admin/plans.js'))) { console.log(JSON.stringify({ hub: 0, steps: [] })); process.exit() }
const MAIN = 'https://raw.githubusercontent.com/David0011115/qr-catalog-template/main/kapli-admin/'
const get = f => new Promise((ok, no) => execFile('curl', ['-fsS', '-m', '15', MAIN + f], { maxBuffer: 2e7 }, (e, out) => e ? no(e) : ok(out)))
const FILES = ['updates-data.js', 'plans.js', 'steps.js']
let rules = 0
try { const r = {}; r.window = r; vm.createContext(r); vm.runInContext(fs.readFileSync(path.join(d, 'kapli-admin/rules.js'), 'utf8'), r, { timeout: 5000 }); if (fs.readFileSync(path.join(d, 'CLAUDE.md'), 'utf8').includes('kapli-admin/rules.js')) rules = r.RULES.list.filter(x => x.st === 'own').length } catch {}
Promise.all(FILES.map(get)).then(texts => {
  const w = { localStorage: { getItem: () => null } }; w.window = w; vm.createContext(w)
  for (const t of texts) vm.runInContext(t, w, { timeout: 5000 })
  const steps = w.PLANS.todo({}).filter(t => t.now).map(t => ({
    id: String(t.x.id), n: t.i + 1, plan: String(t.x.t), t: String(t.q[0]), pc: t.who === 'pc', ai: t.who === 'claude', z: Number(t.x.z) || 2, goal: !!t.goal, p: Number(t.p) || 2, sql: String((w.PLANS.SQL || {})[t.q[6]] || ''),
    tx: String((((w.STEPTX || {})[t.x.id] || []).find(v => t.q[0].startsWith(v[0])) || [])[1] || ''),
  }))
  console.log(JSON.stringify({ hub: Number(w.UPDATES.hub) || 0, steps, rules }))
}).catch(e => { console.error(String(e.message || e)); process.exit(1) })
`
