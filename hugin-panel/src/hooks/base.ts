import type { Base } from '../types'

// Когда базу проверяли и ответила ли она. Источники только два, оба пишет не человек:
// sql.json в ветке kapli-checks (его оставляет сама проверка) и ответ GitHub о расписании и последнем запуске. Только чтение.
export const BASE = `
const fs = require('fs'), path = require('path'), { execFile } = require('child_process')
let d = process.cwd()
while (!fs.existsSync(path.join(d, 'kapli-admin/plans.js')) && path.dirname(d) !== d) d = path.dirname(d)
if (!fs.existsSync(path.join(d, 'kapli-admin/plans.js'))) { console.log('null'); process.exit() }
const R = 'David0011115/qr-catalog-template', API = 'https://api.github.com/repos/' + R + '/actions/workflows/kapli-sql.yml'
const get = u => new Promise(ok => execFile('curl', ['-fsS', '-m', '15', u], { maxBuffer: 2e7 }, (e, out) => { try { ok(e ? null : JSON.parse(out)) } catch (_) { ok(null) } }))
Promise.all([get('https://raw.githubusercontent.com/' + R + '/kapli-checks/sql.json'), get(API), get(API + '/runs?per_page=10')]).then(([rec, flow, runs]) => {
  const last = ((runs || {}).workflow_runs || []).find(r => r.status === 'completed')
  // Запись в незнакомом виде это «нет данных», а не «база не отвечает».
  if (rec && !(rec.ok && 't' in rec.ok && 'm' in rec.ok)) rec = null
  console.log(JSON.stringify({
    at: rec ? Date.parse(rec.at) || 0 : 0, isUp: !!(rec && rec.ok && rec.ok.t), isMainUp: !!(rec && rec.ok && rec.ok.m), isRead: !!(rec && rec.awake === true),
    flow: String((flow || {}).state || ''), runAt: last ? Date.parse(last.created_at) || 0 : 0, run: String((last || {}).conclusion || ''),
  }))
})
`

const SUPABASE = 'https://supabase.com/dashboard/projects'
const RUNS = 'https://github.com/David0011115/qr-catalog-template/actions/workflows/kapli-sql.yml'
const DAY = 864e5

export type Verdict = {
  word: string
  k: 'good' | 'bad' | 'warn' | 'dim'
  why: string
  steps: string[]
  links: [string, string][]
}

const AGAIN = 'Проверь заново: на GitHub нажми «Run workflow». Через пару минут здесь будет новый ответ.'
// Кнопки и порядок действий из справки Supabase «Project Pausing» и GitHub «Disabling and enabling a workflow».
const WAKE = [
  'Открой проект в Supabase. Если написано, что он на паузе (Paused), нажми «Resume project» и подтверди. Данные вернутся как были.',
  'Если паузы нет, база не спит, причина другая: посмотри, нет ли сбоя на status.supabase.com.',
  AGAIN,
]
// Сроки из той же справки Supabase, сверено 26.12.2026.
const TERM = 'Разбудить можно в течение года, до этого данные целы. Потом кнопки уже нет, но копию базы можно скачать. Точный срок показывает сам Supabase.'
const LINKS: [string, string][] = [['Открыть Supabase', SUPABASE], ['Открыть GitHub', RUNS]]

export function verdict(b: Base, now: number, isMain = false): Verdict {
  const isUp = isMain ? !!b.isMainUp : b.isUp
  const days = Math.floor((now - b.at) / DAY)

  if (b.flow.startsWith('disabled')) {
    return {
      word: 'Проверка выключена', k: 'bad', links: LINKS,
      why: b.flow === 'disabled_inactivity' ? 'GitHub сам отключил расписание: проект 60 дней не меняли. Без запросов база может уснуть.' : 'Расписание на GitHub отключено. Без запросов база может уснуть.',
      steps: ['Открой GitHub и нажми «Enable workflow».', AGAIN, 'Если база после этого не ответит, открой Supabase и нажми «Resume project».'],
    }
  }
  if (!b.at) return { word: 'Нет данных', k: 'dim', why: 'GitHub сейчас не отдал запись проверки. О самой базе это ничего не говорит, попробую ещё раз.', steps: [], links: [['Открыть GitHub', RUNS]] }
  if (!isUp) return { word: 'База не отвечает', k: 'bad', why: isMain ? 'Срочно: это база игры. Без неё у игроков могут не работать вход, рейтинг и чат. Почему нет ответа, проверка не знает: сон или сбой.' : 'Проверка спросила тестовую базу и не получила ответа. Почему, она не знает: сон или сбой.', steps: [`Нужный проект: ${isMain ? 'Kapli-3D' : 'kapli-3d-online-test'}.`, ...WAKE, TERM], links: LINKS }
  if (b.run && b.run !== 'success' && b.runAt > b.at) {
    return { word: 'Проверка не удалась', k: days >= 5 ? 'bad' : 'warn', why: 'Последний запуск закончился ошибкой, новой записи о базе нет. Причина в журнале запуска на GitHub.', steps: ['Открой GitHub, там видно, на чём он остановился.', ...WAKE], links: LINKS }
  }
  if (days >= 5) return { word: `Нет проверки ${days} дн`, k: 'bad', why: 'Больше 5 дней нет новой записи. База могла уснуть, а расписание остановиться.', steps: [...WAKE, TERM], links: LINKS }

  return {
    word: 'Отвечает', k: 'good', steps: [], links: [],
    why: isMain ? 'Проверка спросила основную базу и получила ответ. Она только спрашивает, ничего не меняет.' : b.isRead ? 'Проверка прочитала таблицу в тестовой базе и получила ответ.' : 'База ответила, но таблицу проверка пока не читает: это начнётся после запуска SQL 059 и заливки.',
  }
}

export function since(at: number, now: number) {
  const min = Math.max(0, Math.round((now - at) / 60000))

  if (!at) return ''
  if (min < 60) return `проверена ${min} мин назад`
  if (min < 1440) return `проверена ${Math.floor(min / 60)} ч назад`

  return `проверена ${Math.floor(min / 1440)} дн назад`
}
