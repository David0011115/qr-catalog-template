export type Task = { id: string; t: string; st: 'pending' | 'in_progress' | 'completed'; isBad?: boolean; at?: number }
/** Файл SQL: шапка «Карточка SQL» и заметка из «Обновлений», head первые строки */
export type Card = { num: string; path: string; name: string; does: string; warn: string; isHard: boolean; head: string[] }
/** Состояние приложения: busy, waiting, idle или '' если не сказало; from начало ответа (0 не идёт или неизвестно), end конец прошлого, how чем он кончился;
 * pack с какого времени сжимается чат (0 не сжимается), packs прошлые сжатия этого ответа: [начало, сколько шло] */
export type Run = { st: '' | 'busy' | 'waiting' | 'idle'; from: number; end: number; how: string; pack: number; packs: [number, number][] }
/** Автопроверки после заливки: at когда записан итог, live идёт новый запуск, end чем кончился последний */
export type Checks = { at: number; all: number; ok: number; bad: number; live: boolean; runAt: number; end: string }
export type Limit = { kind: string; pct: number; at: number }
/** ai: шаг делает Claude; z: размер всего дела 1 быстрое, 2 среднее, 3 большое;
 * goal, p, sql: метки HUGIN ID: держит цель, важность 1–4, нужен SQL */
export type Step = { id: string; n: number; plan: string; t: string; tx: string; pc: boolean; ai: boolean; z: number; goal: boolean; p: number; sql: string; isLater?: boolean }
/** Сколько занято в чате: used из max, left до сжатия (-1: сжатие выключено) */
export type Chat = { used: number; max: number; left: number; parts: { id: string; tokens: number }[] }
export type Info = { limits: Limit[]; steps: Step[]; now: number; hub: number; isStale: boolean; chat: Chat | null; heard: number; rules: number }
/** Что читается: '' данные есть, иначе причина; cc версия Claude Code, passed версия, на которой «Проверка» прошла */
export type Health = { cc: string; passed: string; blocks: Record<string, string> }
/** База: когда проверка записала ответ, ответила ли, прочитала ли таблицу; flow и run: что GitHub говорит о расписании и последнем запуске */
export type Base = { at: number; isUp: boolean; isMainUp?: boolean; isRead: boolean; flow: string; runAt: number; run: string }
/** Файл, номер или версия, которых после сжатия нет ни в пересказе, ни дословно: n раз было, t где */
export type Lost = { w: string; n: number; t: string }
/** Одно сжатие: пересказ, что осталось дословно, какие сообщения владельца ушли */
export type Squeeze = {
  at: number
  how: string
  before: number
  after: number
  summary: string
  /** Памятка по старому пересказу, где короткой части нет */
  short?: string
  kept: { me: boolean; t: string }[]
  gone: string[]
  goneMine: number
  lost: Lost[]
  goneClaude: number
  goneActs: number
}

declare module 'claude-code' {
  interface PluginState {
    'hugin-panel': {
      tasks: Shaped<Task[]>
      info: Shaped<Info>
      health: Shaped<Health>
      past: Shaped<Squeeze[]>
      ask: string
      run: Shaped<Run>
      checks: Shaped<Checks | null>
      costs: number[]
      /** Что уже копировали: база:номер файла */
      copied: string[]
      base: Shaped<Base | null>
      isBaseOpen: boolean
      isMainOpen: boolean
      area: string
      card: string
      isDoneOpen: boolean
      extra: number
      cards: Shaped<{ cards: Card[]; links: Record<string, string> }>
      sqlText: { path: string; text: string }
      view: string
      isShortening: boolean
      skin: 'night' | 'calm'
      isDocked: boolean
      isShownOnce: boolean
    }
  }
}
