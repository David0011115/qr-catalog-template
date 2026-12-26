import type { Chat, Health, Limit, Step, Task } from '../types'

/** Claude Code, на котором панель проверена целиком. Менять только после такой проверки. */
export const TESTED = '2.1.358'
/** Ещё не спрашивали или приложение само ещё не знает: это не поломка */
export const WAIT = 'жду'

export const BLOCKS: Record<string, string> = {
  limits: 'лимиты', chat: 'заполненность чата', tasks: 'задачи', steps: 'HUGIN ID', base: 'базы', checks: 'проверки после заливки', sql: 'файлы SQL', memory: 'сжатие чата', rules: 'правила проекта',
}
const FORMAT = 'приложение отдаёт их в другом виде'

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
type Got<T> = { got: T; why: string }

// Каждая проверка отвечает одинаково: данные или пусто и причина. Подставлять ноль или прошлое значение нельзя.
export function limitsOf(raw: unknown, hasAnswered: boolean): Got<Limit[]> {
  if (!Array.isArray(raw)) return { got: [], why: FORMAT }
  if (!raw.length) return { got: [], why: hasAnswered ? 'приложение их не отдаёт' : WAIT }
  const known = raw.filter((r: unknown) => isObj(r) && (r.kind === 'five_hour' || r.kind === 'seven_day')) as Record<string, unknown>[]
  if (!known.length || known.some(r => !isNum(r.percentUsed) || r.percentUsed < 0)) return { got: [], why: FORMAT }

  return { got: known.map(r => ({ kind: String(r.kind), pct: Math.round(r.percentUsed as number), at: Date.parse(String(r.resetsAt ?? '')) || 0 })), why: '' }
}

export function chatFrom(b: unknown, known: readonly string[]): Got<Chat | null> {
  if (b === undefined || b === null) return { got: null, why: 'приложение её не отдаёт' }
  if (!isObj(b) || !isNum(b.totalTokens) || !isNum(b.rawMaxTokens) || b.rawMaxTokens <= 0 || b.totalTokens < 0 || !Array.isArray(b.categories)) return { got: null, why: FORMAT }
  const sums = new Map<string, number>()
  for (const c of b.categories as Record<string, unknown>[]) {
    if (c.kind !== 'used' || !isNum(c.tokens)) continue
    const id = known.includes(String(c.id)) ? String(c.id) : 'other'
    sums.set(id, (sums.get(id) ?? 0) + c.tokens)
  }

  return {
    got: {
      used: b.totalTokens,
      max: b.rawMaxTokens,
      left: b.isAutoCompactEnabled && isNum(b.autoCompactThreshold) && b.autoCompactThreshold > 0 ? Math.max(0, b.autoCompactThreshold - b.totalTokens) : -1,
      parts: [...sums].map(([id, tokens]) => ({ id, tokens })).sort((x, y) => y.tokens - x.tokens),
    },
    why: '',
  }
}

export function stepsFrom(raw: unknown): Got<{ hub: number; steps: Step[]; rules: number } | null> {
  if (!isObj(raw) || !isNum(raw.hub) || !Array.isArray(raw.steps)) return { got: null, why: 'не удалось прочитать' }
  if (!raw.hub) return { got: null, why: 'в этой папке нет HUGIN ID' }
  if (raw.steps.some((s: unknown) => !isObj(s) || !s.id || s.id === 'undefined' || !s.t || s.t === 'undefined' || !isNum(s.p))) return { got: null, why: 'планы записаны в другом виде' }

  return { got: { hub: raw.hub, steps: raw.steps as Step[], rules: isNum(raw.rules) ? raw.rules : 0 }, why: '' }
}

// Список самого приложения главнее: своё остаётся только там, где приложение не знает (метка ошибки).
export function merge(own: readonly Task[], app: readonly Pick<Task, 'id' | 'st' | 't'>[]): Task[] {
  const by = new Map(app.map(t => [t.id, t]))
  const kept = own.flatMap((t): Task[] => {
    const a = by.get(t.id)

    return a ? [{ ...t, t: a.t, st: a.st }] : t.st === 'completed' || t.id.startsWith('todo-') ? [t] : []
  })
  const has = new Set(kept.map(t => t.id))

  // Сделанные шаги выпуска, который ещё идёт, нужны для его пути.
  const ver = (t: { t: string }) => t.t.match(/^\d+\.\d+(?:\.\d+)?(?=, шаг \d)/)?.[0] ?? ''
  const going = new Set(app.filter(t => t.st !== 'completed').map(ver).filter(Boolean))

  return [...kept, ...app.filter(t => !has.has(t.id) && (t.st !== 'completed' || going.has(ver(t))))]
}

export function tasksFrom(raw: unknown): Got<Pick<Task, 'id' | 'st' | 't'>[] | null> {
  const list = isObj(raw) ? raw.tasks : undefined
  if (!Array.isArray(list) || list.some((t: unknown) => !isObj(t) || !t.id || !t.subject || !['pending', 'in_progress', 'completed'].includes(String(t.status)))) return { got: null, why: 'список приложения не прочитался' }

  return { got: (list as { id: string; subject: string; status: Task['st'] }[]).map(t => ({ id: t.id, t: t.subject, st: t.status })), why: '' }
}

export function isNewer(cc: string, tested = TESTED) {
  const n = (v: string) => v.split(/[.-]/).slice(0, 3).map(Number)
  const [a, b] = [n(cc), n(tested)]
  const i = a.findIndex((x, j) => x !== b[j])

  return i >= 0 && (a[i] ?? 0) > (b[i] ?? 0)
}

export const failed = (h: Health) => Object.keys(BLOCKS).filter(id => h.blocks[id] && h.blocks[id] !== WAIT)

/** Одна строка внизу панели; пусто: всё читается и версия знакомая */
export function tell(h: Health): string {
  const bad = failed(h)
  const isNew = h.cc !== '' && isNewer(h.cc)
  if (bad.length) return `Не читается: ${bad.slice(0, 3).map(id => BLOCKS[id]).join(', ')}${bad.length > 3 ? ` и ещё ${bad.length - 3}` : ''}.${isNew ? ' Claude Code обновился.' : ''}`

  return isNew && h.passed !== h.cc ? `Claude Code обновился до ${h.cc}. Нажми «Проверка».` : ''
}

/** Для Claude: что панель узнала о себе и какие цифры показывает, чтобы их было с чем сравнить */
export function report(h: Health, version: string, facts: string) {
  const bad = failed(h)
  const isIn = (id: string) => h.blocks[id] === ''
  const waits = Object.keys(BLOCKS).filter(id => !isIn(id) && !bad.includes(id))

  return `Сначала о боковой панели, она проверила себя сама. Панель ${version}, Claude Code ${h.cc || 'версия неизвестна'}, проверялась на ${TESTED}. ` +
    `Данные получают: ${Object.keys(BLOCKS).filter(isIn).map(id => BLOCKS[id]).join(', ') || 'ни одна часть'}. ` +
    (bad.length ? `Не получают: ${bad.map(id => `${BLOCKS[id]} (${h.blocks[id]})`).join(', ')}. ` : '') +
    (waits.length ? `Пока нет данных: ${waits.map(id => BLOCKS[id]).join(', ')}. ` : '') +
    `Панель показывает: ${facts}. Сверь задачи со своим списком и первой строкой скажи, можно ли панели верить. `
}
