import type { Card, Task } from '../types'

// Карточки файлов SQL для задач: читаются из файлов проекта в этом чате. Только чтение, в базу мод ничего не отправляет.
const FIND = `
const fs = require('fs'), path = require('path'), vm = require('vm')
let d = process.cwd()
while (!fs.existsSync(path.join(d, 'kapli-admin/plans.js')) && path.dirname(d) !== d) d = path.dirname(d)
const w = { localStorage: { getItem: () => null } }; w.window = w; vm.createContext(w)
for (const f of ['updates-data.js', 'plans.js']) try { vm.runInContext(fs.readFileSync(path.join(d, 'kapli-admin', f), 'utf8'), w, { timeout: 5000 }) } catch {}
const U = w.UPDATES || {}, P = w.PLANS || {}, sqls = [...(U.items || []).flatMap(x => x.sqls || []), ...(U.apart || [])]
const files = ['kapli-3d-test/sql', 'kapli-3d/sql'].flatMap(b => { try { return fs.readdirSync(path.join(d, b)).filter(f => f.endsWith('.sql')).map(f => b + '/' + f) } catch { return [] } })
const of = f => sqls.find(q => q.p === f) || {}
`

/** Печатает карточки по номерам из аргументов и адреса дел по названиям */
export const CARDS = `${FIND}
const [nums, names] = process.argv.slice(1).map(v => JSON.parse(v))
const cards = nums.flatMap(n => files.filter(f => path.basename(f).startsWith(n + '-')).map(f => {
  const t = fs.readFileSync(path.join(d, f), 'utf8'), h = k => (t.match(new RegExp('^-- ' + k + ': (.*)$', 'm')) || [])[1] || '', q = of(f)
  const body = t.split('\\n').filter(l => l.trim() && !l.startsWith('--'))
  return { num: n, path: f, name: h('Название') || q.r || n, does: h('Что делает'), warn: q.d || h('Важно') || (h('Обратим') ? '' : 'В файле нет пометки, обратим ли он. Спроси Claude до запуска.'), isHard: /^нет/.test(h('Обратим')) || !!q.hard, head: body.slice(0, 3) }
}))
const links = {}
for (const t of names) {
  const x = (P.groups || []).flatMap(g => g[3]).find(x => x.t === t)
  if (x) links[t] = 'plans.html#p-' + encodeURIComponent(x.id)
  else if ((U.items || []).some(x => x.t === t)) links[t] = 'updates.html#s-' + encodeURIComponent(U.items.find(x => x.t === t).id)
}
console.log(JSON.stringify({ cards, links }))
`

/** Печатает файл целиком. Нет проверки в конце: добавляет её из «Обновлений» */
export const TEXT = `${FIND}
const f = process.argv[1]
if (!files.includes(f)) process.exit(1)
const t = fs.readFileSync(path.join(d, f), 'utf8').trimEnd(), c = of(f).c
process.stdout.write(/commit;$/.test(t) && c ? t + '\\n\\n-- Проверка: ok должно быть true\\n' + c + '\\n' : t + '\\n')
`

/** Номера файлов стоят в начале задачи: «050 и 051, защита аккаунта, тестовая база → …» */
export function numbers(t: string): string[] {
  const m = t.match(/^\d{2,3}(?:(?:, | и |, и )\d{2,3})*(?=[\s,.:]|$)/)

  return m ? m[0].match(/\d{2,3}/g) ?? [] : []
}

export const baseOf = (t: string): '' | 'test' | 'main' => (/основн\S* баз/i.test(t) ? 'main' : /тестов\S* баз/i.test(t) ? 'test' : '')

/** Дело или раздел HUGIN ID из задачи */
export const placeOf = (t: string) => t.match(/→[^«]*«([^»]+)»/)?.[1] ?? ''

/** Название без адреса в HUGIN ID и без базы: они есть в карточке */
export function nameOf(t: string, cards: Card[]) {
  const own = (t.split('→')[0] ?? t).replace(/,?\s*(тестов|основн)\S* баз\S*/i, '').trim().replace(/[,.:]$/, '')
  const n = numbers(t)
  if (!n.length || own.replace(/[\d,и\s]/g, '')) return own
  const c = cards.find(x => x.num === n[0])

  return c ? `${own}, ${n.length > 1 ? `${c.name.toLowerCase()} и другое` : c.name.toLowerCase()}` : own
}

export type State = 'done' | 'bad' | 'work' | 'next'
export const stateOf = (t: Task): State => (t.st === 'completed' ? 'done' : t.isBad ? 'bad' : t.st === 'in_progress' ? 'work' : 'next')

/** Чем заняты в целом: база нынешней задачи, иначе просто «Задачи» */
export function titleOf(list: Task[]) {
  const now = list.find(t => stateOf(t) === 'bad') ?? list.find(t => stateOf(t) === 'work') ?? list.find(t => t.st === 'pending') ?? list[list.length - 1]
  const b = now && numbers(now.t).length ? baseOf(now.t) : ''

  return b === 'test' ? 'SQL: тестовая база' : b === 'main' ? 'SQL: основная база' : 'Задачи'
}

/** Круглый счётчик: зелёное готово, жёлтое в работе, красное с ошибкой */
export function ring(list: Task[], c: { green: string; yellow: string; red: string; gray: string; text: string }) {
  const all = Math.max(1, list.length), n = (s: State) => list.filter(t => stateOf(t) === s).length, len = 2 * Math.PI * 19
  let from = 0
  const arc = (k: number, color: string) => {
    if (!k) return ''
    const one = `<circle cx="23" cy="23" r="19" fill="none" stroke="${color}" stroke-width="5" stroke-dasharray="${((k / all) * len).toFixed(2)} ${len.toFixed(2)}" transform="rotate(${((from / all) * 360 - 90).toFixed(1)} 23 23)"/>`
    from += k

    return one
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 46" width="46" height="46"><circle cx="23" cy="23" r="19" fill="none" stroke="${c.gray}" stroke-opacity="0.3" stroke-width="5"/>${arc(n('done'), c.green)}${arc(n('bad'), c.red)}${arc(n('work'), c.yellow)}<text x="23" y="27.500" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${all > 9 ? 11 : 13}" font-weight="700" fill="${c.text}">${n('done')}/${list.length}</text></svg>`
}

/** Сколько строк помещается без прокрутки. Высоты в строках панели, сняты со снимка владельца. */
export const LINE = 1.55
export function room(rows: number, fixed: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.floor((rows - fixed) / LINE)))
}
