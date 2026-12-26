import type { Checks, Run, Task } from '../types'
import { nameOf, stateOf } from './sql'

/** Метка строки: work закрашена, остальные рамкой; you ждёт владельца, dim просто сведения или «нет данных» */
export type Kind = 'work' | 'you' | 'good' | 'bad' | 'warn' | 'dim'
export type Row = { key: string; name: string; note: string; word: string; k: Kind }

// Итог автопроверок пишет GitHub в ветку kapli-checks, ход последнего запуска отдаёт сам GitHub. Только чтение.
export const CHECKS = `
const { execFile } = require('child_process')
const R = 'David0011115/qr-catalog-template'
const get = u => new Promise(ok => execFile('curl', ['-fsS', '-m', '15', u], { maxBuffer: 2e7 }, (e, out) => { try { ok(e ? null : JSON.parse(out)) } catch (_) { ok(null) } }))
Promise.all([get('https://raw.githubusercontent.com/' + R + '/kapli-checks/checks.json'), get('https://api.github.com/repos/' + R + '/actions/workflows/kapli-checks.yml/runs?per_page=1')]).then(([rec, runs]) => {
  if (!rec || !Array.isArray(rec.list) || !rec.list.length || !Date.parse(rec.at)) { console.log('null'); return }
  const last = ((runs || {}).workflow_runs || [])[0] || {}
  console.log(JSON.stringify({ at: Date.parse(rec.at), all: rec.list.length, ok: rec.list.filter(q => q.ok === true).length, bad: rec.list.filter(q => q.ok === false).length,
    live: !!last.status && last.status !== 'completed', runAt: Date.parse(last.created_at || '') || 0, end: String(last.conclusion || '') }))
})
`

export function checksFrom(raw: unknown): Checks | null {
  const c = raw as Checks | null | undefined

  return c && [c.at, c.all, c.ok, c.bad, c.runAt].every(n => typeof n === 'number' && Number.isFinite(n)) && c.at > 0 && c.all > 0 ? c : null
}

/** Сколько прошло. Начало неизвестно: пусто, а не ноль */
export function span(from: number, now: number) {
  const min = Math.floor(Math.max(0, now - from) / 60000)
  if (!from) return ''
  if (min < 1) return 'меньше минуты'

  return min < 60 ? `${min} мин` : min < 1440 ? `${Math.floor(min / 60)} ч${min % 60 ? ` ${min % 60} мин` : ''}` : `${Math.floor(min / 1440)} дн`
}
const back = (at: number, now: number) => (now - at < 60000 ? 'только что' : `${span(at, now)} назад`)

export function checksRow(c: Checks | null, now: number, isAsked = true): Row {
  const row = (note: string, word: string, k: Kind): Row => ({ key: 'checks', name: 'Проверки после заливки', note, word, k })
  if (!c) return isAsked ? row('GitHub не ответил', 'Нет данных', 'dim') : row('Спрашиваю GitHub', 'Читаю', 'dim')
  const was = `${c.ok} из ${c.all}`
  if (c.live) return row(`Идут ${span(c.runAt, now)}, прошлый итог ${was}`, 'Идут', 'warn')
  if (c.end && c.end !== 'success' && c.runAt > c.at) return row(`Последний запуск без итога, прошлый ${was}`, 'Не закончились', 'warn')

  return row(back(c.at, now), c.bad ? `Красных ${c.bad}` : was, c.bad ? 'bad' : c.ok === c.all ? 'good' : 'warn')
}

/** Шаг выпуска: «2.10.0, шаг 2, Проверка, ты: двенадцать разделов → …» */
const STEP = /^(\d+\.\d+(?:\.\d+)?), шаг (\d+), ([^,:]{2,14})(, ты)?: ?(.*)$/
export type Stage = { n: number; name: string; k: 'done' | 'work' | 'you' | 'bad' | 'next' }
export const isStep = (t: string) => STEP.test(t)

/** Путь только из задач чата: шага нет в списке, нет и отрезка. Синий, когда очередь дошла до владельца. */
export function route(list: readonly Task[]): { ver: string; stages: Stage[]; done: number } | null {
  const all = list.flatMap(t => {
    const m = t.t.match(STEP)

    return m ? [{ ver: m[1] ?? '', n: Number(m[2]), name: m[3] ?? '', isMine: !!m[4], s: stateOf(t) }] : []
  })
  const ver = [...all].reverse().find(x => x.s !== 'done')?.ver
  if (!ver) return null
  const own = all.filter(x => x.ver === ver).sort((a, b) => a.n - b.n)
  const first = own.find(x => x.s !== 'done')

  return { ver, done: own.filter(x => x.s === 'done').length, stages: own.map(x => ({ n: x.n, name: x.name, k: x.s === 'next' && x.isMine && x === first ? 'you' : x.s })) }
}

export const titleIn = (t: Task) => {
  const m = t.t.match(STEP)

  const name = m ? [m[3], nameOf(m[5] ?? '', [])].filter(Boolean).join(': ') : nameOf(t.t, [])

  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** Чат сжимается прямо сейчас. Старше четверти часа: след остался от перезапуска */
export const isPacking = (run: Run, now: number) => run.pack > 0 && now - run.pack < 9e5
/** Сколько идёт работа: время сжатия ею не считается */
export const worked = (run: Run, start: number, now: number) => span(start, now - run.packs.reduce((sum, [at, ms]) => sum + (at >= start ? ms : 0), 0))

/** Время работы одними словами в панели и над полем ввода: сколько идёт весь ответ и сколько из него задача с номером */
export function times(run: Run, list: readonly Task[], now: number) {
  const t = list.filter(x => stateOf(x) === 'work').sort((a, b) => (b.at ?? 0) - (a.at ?? 0))[0]
  const all = run.from ? worked(run, run.from, now) : ''
  const one = t && /^\d+$/.test(t.id) ? `№ ${t.id}` : ''
  const own = one && run.from ? worked(run, Math.max(run.from, t?.at ?? 0), now) : ''

  return { t, all, task: own && own !== all ? `${one}: ${own}` : one }
}

/** Что происходит сейчас: состояние даёт приложение, название задача чата, вопрос последний ответ */
export function nowRow(run: Run, list: readonly Task[], q: string, now: number): Row {
  const row = (name: string, note: string, word: string, k: Kind): Row => ({ key: 'now', name, note, word, k })
  const ready = run.end ? `Ответ готов ${back(run.end, now)}` : ''
  if (isPacking(run, now)) return row('Чат сжимается', `идёт ${span(run.pack, now)}, работа на паузе`, 'Сжатие', 'dim')
  if (run.st === 'waiting') return row(q || 'Ответь в окне, которое открыто в чате', 'Claude остановился и ждёт', 'Ждёт тебя', 'you')
  if (run.st === 'busy') {
    // Ответ уже дан, а приложение ещё занято: работает помощник в фоне.
    if (!run.from && run.end) return row('Фоновая работа', ready, 'В работе', 'work')
    const { t, all, task } = times(run, list, now)

    return row(t ? titleIn(t) : 'Claude отвечает', [task && `Задача ${task}`, all ? `всего ${all}` : 'когда начал, не видно'].filter(Boolean).join(', '), 'В работе', 'work')
  }
  if (run.how === 'aborted') return row('Ответ остановлен', run.end ? back(run.end, now) : '', 'Остановлен', 'warn')
  if (run.how === 'error' || run.how === 'refusal') return row('Ответ прервался', run.end ? back(run.end, now) : '', 'Ошибка', 'bad')
  if (q) return row(q, ready || 'Вопрос из последнего ответа', 'Ждёт тебя', 'you')
  if (run.end) return row('Claude закончил', ready, 'Готово', 'good')

  return run.st === 'idle' ? row('Сейчас ничего не делается', '', 'Свободен', 'dim') : row('Чем занят Claude', 'Приложение не сказало', 'Нет данных', 'dim')
}
