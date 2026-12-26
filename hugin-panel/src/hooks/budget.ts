import type { Chat, Limit } from '../types'

export const SIZE: Record<number, string> = { 1: 'Быстрое', 2: 'Среднее', 3: 'Большое' }
// Сколько лимита должно остаться, чтобы спокойно начать дело такого размера. Прикидка с запасом: 26.12.2026 один ответ стоил в среднем 1,2%, самый большой 5,5%, а дело это несколько ответов.
export const NEED: Record<number, number> = { 1: 5, 2: 15, 3: 35 }

const HOUR = 3600000

// После сброса прошлый процент уже неверен, а новый придёт только с ответом Claude.
export const isReset = (l: Limit, now: number) => l.at > 0 && l.at <= now
export const pctNow = (l: Limit, now: number) => (isReset(l, now) ? null : l.pct)

// Решает пятичасовой лимит. Недельный вмешивается, только когда в нём самом осталось меньше 10%: тогда свободные 5 часов уже не помогут.
export function rest(limits: readonly Limit[], now: number) {
  const all = limits.filter(l => !isReset(l, now)).map(l => ({ left: Math.max(0, 100 - l.pct), at: l.at, kind: l.kind })).sort((a, b) => a.left - b.left)
  const five = all.find(l => l.kind === 'five_hour')
  const least = all[0]

  // Пять часов сбросились, новой цифры нет: по неделе одной о них не судим.
  if (least && !five && limits.some(l => l.kind === 'five_hour') && least.left >= 10) return null

  return !least ? null : !five || (least.left < 10 && least.left < five.left) ? least : five
}

export const fits = (z: number, left: number) => left >= (NEED[z] ?? 15)

const n3 = (n: number, a: string, b: string, c: string) => (n % 100 > 10 && n % 100 < 15 ? c : n % 10 === 1 ? a : n % 10 > 1 && n % 10 < 5 ? b : c)

// Строка под шкалами. Сначала то, что измерено: остаток и сколько ушло на последние ответы этого чата. Подходящий размер дела это прикидка, так и сказано.
export function advice(limits: readonly Limit[], now: number, costs: readonly number[] = [], chat: Pick<Chat, 'left' | 'max'> | null = null, heard = 0) {
  const r = rest(limits, now)
  if (!r) return limits.some(l => isReset(l, now)) ? 'Лимит сбросился. Новая цифра придёт с ответом Claude.' : ''
  const old = heard ? Math.floor((now - heard) / 60000) : 0
  if (old >= 30) return `Цифра с ответа ${old < 120 ? `${old} мин` : `${Math.floor(old / 60)} ч`} назад. Другие чаты могли потратить ещё.`
  const sum = costs.reduce((a, b) => a + b, 0)
  const facts = `${r.kind === 'five_hour' ? 'На 5 часов' : 'На неделю'} осталось ${r.left}%.${costs.length < 3 ? '' : ` Последние ${costs.length} ${n3(costs.length, 'ответ', 'ответа', 'ответов')} здесь потратили ${sum < 1 ? 'меньше 1' : sum}%.`}`
  const soon = !fits(3, r.left) && r.at > now && r.at - now <= HOUR ? ` Сброс через ${Math.max(1, Math.round((r.at - now) / 60000))} мин, большое лучше начать после него.` : ''
  const what = fits(3, r.left) ? 'лимита должно хватить и на большое дело' : fits(2, r.left) ? 'лимита хватит на быстрое или среднее дело' : fits(1, r.left) ? 'лимита хватит только на быстрое дело' : 'новое дело Claude лучше не поручать'
  // Осталось меньше шестой части чата: большое дело попадёт под сжатие.
  const tight = chat && chat.left >= 0 && chat.left < chat.max * 0.15 ? ' Чат скоро сожмётся: большое дело лучше начать в новом.' : ''

  return `${facts} Прикидка: ${what}.${soon}${tight}`
}
