import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderElement } from 'claude-code'

import type { Base, Card, Chat, Health, Info, Squeeze, Step, Task } from '../types'
import { BASE, since, verdict } from './base'
import { SIZE, advice, fits, isReset, pctNow, rest } from './budget'
import { BLOCKS, WAIT, chatFrom, failed, isNewer, limitsOf, merge, report, stepsFrom, tasksFrom, tell } from './health'
import { SKINS } from './look'
import type { Skin, SkinId } from './look'
import { ASK, ago, isSummary, k, shortOf, shorten, squeeze, summaryOf } from './memory'
import { PLANS } from './plans'
import { CARDS, LINE, TEXT, baseOf, nameOf, numbers, placeOf, ring, room, stateOf, titleOf } from './sql'
import type { State } from './sql'

const PANE = 'hugin'
const TITLE = 'HUGIN: лимиты и задачи'
const MEMORY = 'pamyat'
const MEMORY_TITLE = 'Память чата'
const SQL = 'sql'
const HUGIN = 'https://david0011115.github.io/qr-catalog-template/kapli-admin/'
/** Видна внизу панели: так понятно, обновилась ли она. Та же, что в plugin.json */
export const VERSION = '0.12.3'
const tasks = atom({ plugin: 'hugin-panel', key: 'tasks' } as const, [], { shape: 'tasks-1' })
const info = atom(
  { plugin: 'hugin-panel', key: 'info' } as const,
  { limits: [], steps: [], now: 0, hub: 0, isStale: false, chat: null, heard: 0, rules: 0 },
  { shape: 'info-6' },
)
const health = atom({ plugin: 'hugin-panel', key: 'health' } as const, { cc: '', passed: '', blocks: {} }, { shape: 'health-1' })
const past = atom({ plugin: 'hugin-panel', key: 'past' } as const, [], { shape: 'past-2' })
const ask = atom({ plugin: 'hugin-panel', key: 'ask' } as const, '')
const open = atom({ plugin: 'hugin-panel', key: 'open' } as const, '')
const page = atom({ plugin: 'hugin-panel', key: 'page' } as const, 0)
const tabOf = atom({ plugin: 'hugin-panel', key: 'tab' } as const, 'me')
const taken = atom({ plugin: 'hugin-panel', key: 'taken' } as const, [])
const copied = atom({ plugin: 'hugin-panel', key: 'copied' } as const, [])
const base = atom({ plugin: 'hugin-panel', key: 'base' } as const, null, { shape: 'base-1' })
const isBaseOpen = atom({ plugin: 'hugin-panel', key: 'isBaseOpen' } as const, false)
const isMainOpen = atom({ plugin: 'hugin-panel', key: 'isMainOpen' } as const, false)
const costs = atom({ plugin: 'hugin-panel', key: 'costs' } as const, [])
const area = atom({ plugin: 'hugin-panel', key: 'area' } as const, '')
const card = atom({ plugin: 'hugin-panel', key: 'card' } as const, '')
const isDoneOpen = atom({ plugin: 'hugin-panel', key: 'isDoneOpen' } as const, false)
const cards = atom({ plugin: 'hugin-panel', key: 'cards' } as const, { cards: [], links: {} }, { shape: 'cards-1' })
const sqlText = atom({ plugin: 'hugin-panel', key: 'sqlText' } as const, { path: '', text: '' })
const view = atom({ plugin: 'hugin-panel', key: 'view' } as const, '')
const isShortening = atom({ plugin: 'hugin-panel', key: 'isShortening' } as const, false)
const skin = atom({ plugin: 'hugin-panel', key: 'skin' } as const, 'night')
const extra = atom({ plugin: 'hugin-panel', key: 'extra' } as const, 0)
const isDocked = atom({ plugin: 'hugin-panel', key: 'isDocked' } as const, false)
const isShownOnce = atom({ plugin: 'hugin-panel', key: 'isShownOnce' } as const, false)

const SUMMARY =
  'Дай короткую сводку по этому чату и ничего не меняй. Три части: «Сделано», «Осталось», «Ждёт тебя». ' +
  'Сделанным называй только проверенное. В «Ждёт тебя» сначала вопросы из чата без ответа, потом шаги владельца из планов HUGIN ID (kapli-admin/plans.js), которые сейчас ждут его (функция PLANS.todo, файлы из основной ветки).'

const CHECK =
  'Запусти проверку перед заливкой: kapli-3d-test/tools/release/gates.mjs (как запускать, написано в начале файла). ' +
  'Скажи простыми словами, сколько проверок зелёных, какие красные и почему, какие не смогли запуститься. ' +
  'Это только проверка: ничего не исправляй, не коммить, не отправляй и не заливай. Исправления предложи и жди ответа.'

const TASKS =
  'The owner follows the work in the «HUGIN» side panel, which draws your task list (TaskCreate, TaskUpdate). For work of several steps keep it current without being asked: one task in_progress, completed only once the result is confirmed. ' +
  'Write a short Russian subject. For SQL files it starts with their numbers and names the base and the place in HUGIN ID, for example: «050 и 051, защита аккаунта, тестовая база → Обновления: «Защита аккаунта», шаг 5». The panel then offers the text of these files to copy. ' +
  'When a step failed, set metadata {"error": true} on it, and {"error": null} once it is fixed.'

// Правил здесь нет, только где их взять: действуют те, что в проекте, даже когда владелец работает из чата, а не из HUGIN ID.
const RULES =
  'The owner often works from this chat and the side panel instead of the HUGIN ID app. The project rules apply all the same: CLAUDE.md and kapli-admin/rules.js (open rules.js if it is not in your context; only st "own" is in force). ' +
  'The panel cannot see what the app keeps on the phone: the chosen set for a release, marks, notes, answers to rules. Never guess those. Before preparing a release from this chat, read queue and rel in kapli-admin/updates-data.js, show the owner in plain Russian what goes in and what stays off, and wait for the answer; if the set or marks live only on the phone, ask to send them from HUGIN ID. ' +
  'Before asking about a deploy, say what it touches, check step statuses and run the checks, as the rules say. A panel button or a step text is not a permission to deploy.'

const NAMES: Record<string, string> = { five_hour: '5 часов', seven_day: 'Неделя' }
const PARTS: Record<string, [string, keyof Skin]> = {
  messages: ['Переписка и работа', 'violet'],
  system_prompt: ['Инструкции Claude', 'blue'],
  memory_files: ['Правила проекта', 'green'],
  skills: ['Навыки', 'clay'],
}
const OTHER: [string, keyof Skin] = ['Инструменты', 'gray']

// '' данные есть, иначе причина. Пишется только перемена: запись перерисовывает панель.
async function say($: EngineInterface, id: string, why: string) {
  if (why && why !== WAIT) $.ui.log(`${BLOCKS[id]}: ${why}`)
  if ((await read($, health)).blocks[id] !== why) await update($, health, (h): Health => ({ ...h, blocks: { ...h.blocks, [id]: why } }))
}

async function fetch1($: EngineInterface, script: string, ...args: string[]): Promise<unknown> {
  try {
    const ran = await $.process.run(['node', '-e', script, ...args], { cwd: await $.session.root() })

    return ran.exitCode === 0 ? JSON.parse(ran.stdout) : undefined
  } catch {
    return undefined
  }
}

// Открыта ли сейчас панель мода: от этого зависит, где на фоне стоит ворон.
async function dock($: EngineInterface) {
  const is = (await $.ui.panes().catch(() => [])).some(p => p.isPlaced && p.isShown)
  if (is !== (await read($, isDocked))) await update($, isDocked, () => is)
}

// Не прочиталось: в панели пусто и сказано почему. Прошлые значения не остаются.
async function refresh($: EngineInterface, withPlans: boolean, hasAnswered = false, isHeard = false) {
  const now = await $.clock.now()
  const usage = await $.session.usage().catch(() => undefined)
  const full = await $.session.usage({ breakdown: 'summary' }).catch(() => undefined)
  const limits = limitsOf(usage?.rateLimits, hasAnswered || (await read($, costs)).length > 0)
  const chat = chatFrom(full?.context?.breakdown, Object.keys(PARTS))
  // Сеть могла моргнуть: одна повторная попытка.
  const plans = withPlans ? stepsFrom((await fetch1($, PLANS)) ?? (await fetch1($, PLANS))) : undefined

  await update($, info, (old): Info => ({
    limits: limits.got,
    now,
    chat: chat.got,
    heard: isHeard ? now : old.heard,
    ...(plans ? { steps: plans.got?.steps ?? [], hub: plans.got?.hub ?? 0, rules: plans.got?.rules ?? 0, isStale: !plans.got } : { steps: old.steps, hub: old.hub, rules: old.rules, isStale: old.isStale }),
  }))
  await say($, 'limits', limits.why)
  await say($, 'chat', chat.why)
  if (plans) {
    await say($, 'steps', plans.why)
    if (plans.got) await say($, 'rules', plans.got.rules ? '' : 'в папке этого чата их нет')
  }
}

async function checkBase($: EngineInterface) {
  const got = (await fetch1($, BASE)) as Base | null | undefined
  const isGood = !!got && typeof got.at === 'number' && typeof got.isUp === 'boolean'
  await update($, base, () => (isGood ? got : null))
  await say($, 'base', !isGood ? 'не удалось спросить' : got.at ? '' : 'нет записи проверки')
}

// Сверка со списком самого приложения: панель могли включить посреди чата, а вызов задачи пропустить.
async function syncTasks($: EngineInterface) {
  const ran = await $.tool.call({ tool: 'TaskList' }).catch(() => undefined)
  const { got, why } = tasksFrom(ran && ran.deny === undefined && !ran.isError ? ran.result : undefined)
  if (got) {
    const was = await read($, tasks)
    const list = merge(was, got)
    if (JSON.stringify(list) !== JSON.stringify(was)) {
      await update($, tasks, now => merge(now, got))
      void readCards($)
    }
  }
  await say($, 'tasks', why)
}

async function checkVersion($: EngineInterface) {
  const cc = await $.session.version().then(v => String(v.base ?? v.version ?? ''), () => '')
  if (cc !== (await read($, health)).cc) await update($, health, (h): Health => ({ ...h, cc }))
}

// Карточки SQL для задач: имя, что делает, предупреждение. Файлы читаются из проекта в этом чате.
async function readCards($: EngineInterface, isProbe = false) {
  const list = await read($, tasks)
  const nums = [...new Set(list.flatMap(t => numbers(t.t)))]
  const names = [...new Set(list.map(t => placeOf(t.t)).filter(Boolean))]
  if (!nums.length && !names.length && !isProbe) return
  const got = (await fetch1($, CARDS, JSON.stringify(isProbe ? [...nums, '054'] : nums), JSON.stringify(names))) as { cards: Card[]; links: Record<string, string> } | undefined
  const isGood = Array.isArray(got?.cards) && !!got.links && (!isProbe || got.cards.length > 0)
  await update($, cards, () => (isGood ? got : { cards: [], links: {} }))
  await say($, 'sql', isGood ? '' : 'не удалось прочитать')
}

// Кнопка «Проверка»: сначала панель спрашивает каждую свою часть, потом Claude запускает проверку проекта.
async function inspect($: EngineInterface) {
  $.ui.toast('Проверяю, все ли части панели получают данные')
  await Promise.all([refresh($, true), checkBase($), syncTasks($), checkVersion($), readCards($, true)])
  if ((await read($, health)).blocks.memory === undefined) await adopt($)
  const h = await read($, health)
  const bad = failed(h)
  if (!bad.length) await update($, health, (was): Health => ({ ...was, passed: was.cc }))
  const { limits, chat, hub, steps, rules } = await read($, info)
  const list = await read($, tasks)
  const facts = [
    ...limits.map(l => `${(NAMES[l.kind] ?? l.kind).toLowerCase()} ${l.pct}%`), ...(chat ? [`чат ${pctOf(chat)}%`] : []),
    `задач готово ${list.filter(t => t.st === 'completed').length} из ${list.length}`, ...(hub ? [`HUGIN ID ${hub}, дел ${steps.length}, правил ${rules}`] : []),
  ].join(', ')
  $.ui.toast(bad.length ? `Не читается: ${bad.map(id => BLOCKS[id]).join(', ')}` : 'Панель в порядке, каждая часть ответила')

  return report(h, VERSION, facts) + CHECK
}

// Файл читается в момент нажатия: в буфер попадает то, что лежит в проекте сейчас.
async function textOf($: EngineInterface, path: string) {
  try {
    const ran = await $.process.run(['node', '-e', TEXT, path], { cwd: await $.session.root() })
    if (ran.exitCode === 0 && ran.stdout.trim()) return ran.stdout
  } catch (error) {
    $.ui.log(`файл SQL не прочитался: ${String(error)}`)
  }
  $.ui.toast('Файл не прочитался, попроси текст у Claude в чате')

  return ''
}

async function copySql($: EngineInterface, one: Card, base: string, surface: 'terminal' | 'desktop' | 'vscode' | 'mobile') {
  const text = await textOf($, one.path)
  if (!text) return
  const got = await $.ui.copy({ text, surface })
  if (got.isCopied) {
    await update($, copied, was => [...was.filter(k => k !== `${base}:${one.num}`), `${base}:${one.num}`])
    $.ui.toast(`${one.num} скопирован${base ? `. Вставляй в ${base === 'main' ? 'ОСНОВНУЮ' : 'тестовую'} базу` : ''}`)
  } else {
    $.ui.toast('Приложение не дало скопировать. Выдели текст в открывшемся окне')
    await showSql($, one, text)
  }
}

async function showSql($: EngineInterface, one: Card, ready = '') {
  const text = ready || (await textOf($, one.path))
  if (!text) return
  await update($, sqlText, () => ({ path: one.path, text }))
  await $.ui.open({ id: SQL, title: `SQL ${one.num}` })
}

// Мод включили после сжатия: пересказ в чате уже есть, а что ушло, узнать неоткуда.
async function adopt($: EngineInterface) {
  if ((await read($, past)).length) return
  const all = await $.session.messages().catch(() => undefined)
  if (!Array.isArray(all)) return say($, 'memory', 'переписка не прочиталась')
  await say($, 'memory', '')
  const first = all.find(isSummary)
  if (!first) return
  const one: Squeeze = {
    at: 0, how: '', before: 0, after: 0, summary: summaryOf(first), kept: [], gone: [], goneMine: 0, lost: [], goneClaude: 0, goneActs: 0,
  }
  await update($, past, () => [one], { lasts: 'transcript' })
}

// Последняя строка ответа с вопросом — то, чего Claude ждёт.
export function question(answer: string) {
  const last = answer.trim().split('\n').pop()?.replace(/[*_`#>]/g, '').trim() ?? ''

  return last.endsWith('?') ? (last.length > 160 ? last.slice(0, 159) + '…' : last) : ''
}

export function left(at: number, now: number) {
  const min = Math.round((at - now) / 60000)

  if (at === 0) return ''
  if (min <= 0) return 'скоро сброс'
  if (min < 60) return `сброс через ${min} мин`
  if (min < 1440) return `сброс через ${Math.floor(min / 60)} ч ${min % 60} мин`

  return `сброс через ${Math.floor(min / 1440)} дн ${Math.floor((min % 1440) / 60)} ч`
}

// Шаг, поручение по которому владелец отправил в этот чат.
export function takenKey(text: string) {
  const m = text.match(/(?:Поручаю|Беру) шаг из планов HUGIN ID: «[\s\S]*?», ([\w-]+), шаг (\d+)\)/)

  return m ? `${m[1]}-${m[2]}` : ''
}

// Те же метки и тот же смысл, что в HUGIN ID: жёлтое ждёт владельца, красное только для проблем.
export function mark(s: Pick<Step, 'p' | 'goal'>): [string, 2 | 1 | 0] {
  return s.p === 4 ? ['Сейчас', 2] : s.goal ? ['Держит цель', 2] : s.p === 3 ? ['Важное', 1] : ['', 0]
}

// «Готово 1, в работе 1, осталось 5»
export function countOf(list: Task[]) {
  const n = (s: State) => list.filter(t => stateOf(t) === s).length

  return [`Готово ${n('done')}`, n('bad') ? `с ошибкой ${n('bad')}` : '', n('work') ? `в работе ${n('work')}` : '', n('next') ? `осталось ${n('next')}` : ''].filter(Boolean).join(', ')
}

const tone = (c: Skin, pct: number) => (pct >= 90 ? c.red : pct >= 65 ? c.yellow : c.bar)
const short = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t)
const pctOf = (c: Chat) => (c.max ? Math.round((c.used / c.max) * 100) : 0)

// Старый пересказ без короткой части: один небольшой запрос к быстрой модели, только по нажатию.
async function brief($: EngineInterface, one: Squeeze) {
  if (await read($, isShortening)) return
  await update($, isShortening, () => true)
  try {
    const got = await $.model.complete({ model: 'haiku', prompt: shorten(one.summary) })
    if (got.isAnswered && got.text.trim()) {
      const short = got.text.trim().slice(0, 1500)
      await update($, past, list => list.map(s => (s.at === one.at ? { ...s, short } : s)), { lasts: 'transcript' })
    } else $.ui.toast('Не получилось сделать коротко, попробуй ещё раз')
  } catch (error) {
    $.ui.log(`коротко не вышло: ${String(error)}`)
    $.ui.toast('Не получилось сделать коротко, попробуй ещё раз')
  } finally {
    await update($, isShortening, () => false)
  }
}

// Выбор помнит и этот чат, и хранилище мода; в новом облачном чате хранилище пустое, там начинается с тёмной.
// Сначала тема приложения, потом цвета панели: иначе при отказе тёмный текст панели окажется на тёмном фоне.
async function wear($: EngineInterface, id: SkinId) {
  const { style, ...rest } = SKINS[id].look
  try {
    // Шрифт чата знает не каждая версия приложения: без него тема всё равно должна включиться.
    const set = await $.theme.set(SKINS[id].look).catch(error => {
      if (!style) throw error
      $.ui.log(`шрифт чата не принят: ${String(error)}`)

      return $.theme.set(rest)
    })
    await update($, skin, () => id)

    return set.isDrawn ? '' : set.reason
  } catch (error) {
    $.ui.log(`тема не включилась: ${String(error)}`)

    return String(error)
  }
}

async function dress($: EngineInterface) {
  const kept = await $.store.get('skin').catch(() => undefined)
  await wear($, kept === 'calm' ? 'calm' : kept === 'night' ? 'night' : await read($, skin))
}

async function choose($: EngineInterface, id: SkinId) {
  const why = await wear($, id)
  if (why) $.ui.toast(`Тема не включилась: ${short(why, 120)}`)
  // След последнего нажатия: по нему видно, дошло ли оно и что ответило приложение.
  await $.store.set('press', { id, at: await $.clock.now(), why }).catch(() => undefined)
  await $.store.set('skin', id).catch(error => $.ui.log(`выбор темы не сохранился: ${String(error)}`))
}

async function put($: EngineInterface, text: string) {
  const { isFilled } = await $.prompt.fill({ text, mode: 'append' })

  if (!isFilled) $.ui.toast('Не получилось вставить текст: закрой открытое окно и нажми ещё раз')
}

// Кладёт вопрос о шаге в поле ввода и не отправляет: владелец сам решает, что дописать.
const discuss = ($: EngineInterface, s: Step) =>
  put(
    $,
    s.ai
      ? `Расскажи коротко про шаг из планов HUGIN ID: «${s.t}» (дело «${s.plan}», ${s.id}, шаг ${s.n}). Что ты сделаешь и сколько это работы? Пока не начинай. `
      : `Помоги с моим шагом из планов HUGIN ID: «${s.t}» (дело «${s.plan}», ${s.id}, шаг ${s.n}). Объясни просто, что мне сделать по порядку. Сам шаг выполненным не отмечай. `,
  )

// Поручение тоже только в поле ввода: работа начнётся, когда владелец сам отправит.
const entrust = ($: EngineInterface, s: Step) =>
  put(
    $,
    `Поручаю шаг из планов HUGIN ID: «${s.t}» (дело «${s.plan}», ${s.id}, шаг ${s.n}). Сначала проверь по файлам и журналу, не сделан ли он уже. Ничего не заливай без моего «заливай». `,
  )

// Свой шаг: Claude ведёт по одному действию, отметку ставит только по результату.
const take = ($: EngineInterface, s: Step) =>
  put(
    $,
    `Беру шаг из планов HUGIN ID: «${s.t}» (дело «${s.plan}», ${s.id}, шаг ${s.n}). Добавь его в задачи этого чата и веди меня по одному действию. Сначала проверь, не сделан ли он уже. Выполненным отметь, только когда я пришлю результат. `,
  )

async function toggle($: EngineInterface) {
  const isOpen = (await $.ui.panes()).some(p => p.id === PANE && p.isPlaced)

  if (isOpen) {
    await $.ui.close({ id: PANE })

    return 'Панель спрятана. Вернуть: /panel'
  }
  void refresh($, true)
  const opened = await $.ui.open({ id: PANE, title: TITLE })

  return opened.isPlaced ? 'Панель открыта. Спрятать: /panel' : 'Панель готова, но окно слишком узкое: сделай его шире.'
}

// Кнопка только открывает: закрытую крестиком панель она вернёт с первого нажатия. Прячет крестик или /panel.
async function show($: EngineInterface) {
  void refresh($, true)
  const { isPlaced } = await $.ui.open({ id: PANE, title: TITLE })
  if (!isPlaced) $.ui.toast('Окно слишком узкое для панели: сделай его шире')
}

async function five($: EngineInterface) {
  return (await $.session.usage().catch(() => undefined))?.rateLimits?.find(r => r.kind === 'five_hour')?.percentUsed ?? NaN
}

// Приложение дорисовывает глубоко вложенное позже остального, поэтому строки лежат плоским списком: и пустая обёртка здесь лишний уровень.
type Kid = RenderElement | false | null | undefined | readonly Kid[]
const flat = (kids: readonly Kid[]): RenderElement[] => kids.flat(3 as 1).filter((x): x is RenderElement => !!x)

export const register: Register = on => {
  // Сколько пятичасового лимита было в начале ответа; NaN: неизвестно.
  let from = NaN
  let timer: { cancel: () => void } | undefined
  let ticks = 0
  let lastSize = ''

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({ name: 'svodka', description: 'Сводка: что сделано, что осталось, что ждёт тебя' })
    await $.command.register({ name: 'proverka', description: 'Проверка перед заливкой, сама ничего не заливает' })
    await $.command.register({ name: 'panel', description: 'Показать или спрятать панель', immediate: true })
    await $.command.register({ name: 'pamyat', description: 'Память чата: что он помнит и что сжалось', immediate: true })

    await dress($)
    void refresh($, true)
    void checkBase($)
    void checkVersion($)
    void syncTasks($)
    void dock($)
    // Раз в минуту: только числа, которые приложение уже знает, без запросов к Claude. Раз в 10 минут ещё и планы, раз в полчаса запись о базе.
    timer?.cancel()
    timer = $.clock.every(60000, () => {
      void read($, health).then(h => refresh($, ++ticks % 10 === 0 || !!h.blocks.steps)).catch(() => undefined)
      void dock($)
      if (ticks % 30 === 0) void checkBase($)
    })
    void readCards($)
    void adopt($).catch(error => $.ui.log(`прошлое сжатие не прочиталось: ${String(error)}`))

    if (!(await read($, isShownOnce))) {
      await update($, isShownOnce, () => true)
      void $.ui.open({ id: PANE, title: TITLE })
    }

    return started
  })

  on('ui.open', async ($, e, next) => {
    const done = await next(e)
    await dock($)

    return done
  })
  // Приложение само говорит, на сколько строк панель длиннее окна: на столько она и ужимается.
  on('ui.scroll', async ($, e, next) => {
    if (e.component === 'Pane' && e.requestId === PANE && e.contentRows > e.bodyRows) await update($, extra, was => Math.min(4, was + Math.ceil(e.contentRows - e.bodyRows)))

    return next(e)
  })
  on('ui.close', async ($, e, next) => {
    const done = await next(e)
    await dock($)

    return done
  })

  on('command.run', { command: 'panel' }, async $ => ({ text: await toggle($) }))
  on('command.run', { command: 'pamyat' }, async $ => {
    void refresh($, false)
    await $.ui.open({ id: MEMORY, title: MEMORY_TITLE })

    return { text: 'Открываю «Память чата».' }
  })
  on('command.run', { command: 'svodka' }, async $ => {
    void $.prompt.submit({ text: SUMMARY, consent: 'Команда /svodka' })

    return { text: 'Готовлю сводку…' }
  })
  on('command.run', { command: 'proverka' }, async $ => {
    void inspect($).then(text => $.prompt.submit({ text, consent: 'Команда /proverka' }))

    return { text: 'Запускаю проверку, заливки не будет…' }
  })

  // Панель сама чат не читает: просит Claude вести задачи, тогда счётчик и метки меняются без напоминаний.
  on('prompt.compose', async ($, e, next) => {
    const done = await next(e)

    return { ...done, sections: [...done.sections, { id: 'hugin-panel:tasks', text: TASKS, scope: 'session' as const }, { id: 'hugin-panel:rules', text: RULES, scope: 'session' as const }] }
  })

  on('session.measure', async ($, e, next) => {
    await refresh($, false, false, true).catch(() => undefined)

    return next(e)
  })

  // Сжатие идёт своим ходом, мод только просит писать по-русски и запоминает, что было до и что осталось.
  on('session.compact', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    const done = await next({ ...e, instructions: [e.instructions, ASK].filter(Boolean).join('\n\n') })
    if (e.trigger === 'precompute' || done.messages === undefined) return done

    try {
      const one = squeeze(e, done, await $.clock.now())
      await update($, past, list => [...list, one].slice(-3), { lasts: 'transcript' })
      await say($, 'memory', one.summary ? '' : 'пересказ не нашёлся')
      await update($, view, () => '')
      // Отметка в ленте встаёт после того, как приложение заменит переписку.
      $.clock.after(1500, () => void $.ui.place({ id: `squeeze-${one.at}` }).catch(error => $.ui.log(`отметка не встала: ${String(error)}`)))
      $.ui.toast(`Чат сжался${one.before && one.after ? `: было ${k(one.before)}, стало ${k(one.after)}` : ''}. Что он помнит: /pamyat`)
    } catch (error) {
      $.ui.log(`сжатие не записалось: ${String(error)}`)
      await say($, 'memory', 'последнее сжатие не прочиталось')
    }

    return done
  })

  on('prompt.submit', async ($, e, next) => {
    if (['composer', 'bridge', 'sdk', 'plugin', 'unclassified'].includes(e.origin.kind)) {
      await update($, ask, () => '')
      // Сообщение посреди работы продолжает тот же ответ: счёт заново не начинаем.
      if (Number.isNaN(from)) from = await five($)
      const key = takenKey(e.text)
      if (key) await update($, taken, l => (l.includes(key) ? l : [...l, key].slice(-40)))
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      const q = question(e.answer)
      if (q) await update($, ask, () => q)
      const spent = (await five($)) - from
      from = NaN
      if (spent >= 0) await update($, costs, l => [...l, spent].slice(-15))
      void refresh($, true, true)
      void syncTasks($)
    }

    return next(e)
  })

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    await update($, ask, () => e.questions[0]?.question ?? 'Вопрос в чате')
    try {
      return await next(e)
    } finally {
      await update($, ask, () => '')
    }
  })

  on('tool.call', { tool: 'TaskCreate' }, async ($, e, next) => {
    const ran = await next(e)

    if (ran.deny === undefined && !ran.isError && ran.result?.task) {
      const { id, subject } = ran.result.task
      const one: Task = { id, t: subject, st: 'pending' }
      // Прошлый список весь закрыт: новая задача начинает новый.
      await update($, tasks, list => [...(list.every(q => q.st === 'completed') ? [] : list.filter(q => q.id !== id)), one])
      void readCards($)
    }

    return ran
  })

  on('tool.call', { tool: 'TaskUpdate' }, async ($, e, next) => {
    const ran = await next(e)

    if (ran.deny === undefined && !ran.isError && ran.result?.success) {
      const { taskId, status, subject } = e
      const bad = (e.metadata as { error?: unknown } | undefined)?.error
      await update($, tasks, list =>
        status === 'deleted'
          ? list.filter(q => q.id !== taskId)
          : list.map(q => (q.id === taskId ? { ...q, t: subject ?? q.t, st: status ?? q.st, isBad: bad === undefined ? q.isBad : !!bad } : q)),
      )
      if (subject) void readCards($)
    }

    return ran
  })

  on('tool.call', { tool: 'TodoWrite' }, async ($, e, next) => {
    const ran = await next(e)

    if (ran.deny === undefined && !ran.isError && e.agentId === undefined) {
      await update($, tasks, () => e.todos.map((q, i): Task => ({ id: `todo-${i}`, t: q.content, st: q.status })))
    }

    return ran
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const one = e.props.plugin === 'hugin-panel' ? SKINS[e.props.scene as SkinId] : undefined
    if (!one || (e.surface !== 'desktop' && e.surface !== 'mobile')) return next(e)
    const { Svg } = $.ui.resolve(e)

    return <Svg source={(await read($, isDocked)) ? one.docked : one.scene} alt="Ворон HUGIN ID" />
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e)
    const c = SKINS[await read($, skin)]
    const { limits, steps, chat, now } = await read($, info)
    const { blocks } = await read($, health)
    const times = (await read($, past)).length
    const list = await read($, tasks)
    const q = await read($, ask)
    const bars = Object.keys(NAMES).flatMap(kind => limits.filter(l => l.kind === kind).map(l => ({ name: NAMES[kind], pct: pctNow(l, now) })))
    const pc = steps.filter(s => s.pc && !s.isLater).length
    const my = steps.filter(s => !s.pc && !s.ai && !s.isLater).length

    return (
      <Box gap={2} alignItems="center" flexWrap="wrap">
        {bars.map(b => <Text weight={c.weight} color={b.pct !== null && b.pct >= 65 ? tone(c, b.pct) : undefined}>{b.pct === null ? `${b.name}: сбросился` : `${b.name} ${b.pct}%`}</Text>)}
        {bars.length === 0 && <Text weight={c.weight}>Лимит: нет данных</Text>}
        {!chat && blocks.chat && <Text weight={c.weight}>Чат: нет данных</Text>}
        {chat && (
          <Button key="chat" label={`Чат ${pctOf(chat)}%${times ? ', сжимался' : ''}`} plain onPress={() => $.ui.open({ id: MEMORY, title: MEMORY_TITLE })}><Text weight={c.weight}>{`Чат ${pctOf(chat)}%${times ? ', сжимался' : ''}`}</Text></Button>
        )}
        {list.length > 0 && <Text weight={c.weight}>{`Задачи ${list.filter(t => t.st === 'completed').length} из ${list.length}`}</Text>}
        {q ? (
          <Text backgroundColor={c.yellow} color={c.ink} bold>{' Claude ждёт ответа '}</Text>
        ) : my + pc ? (
          <Button
            key="steps"
            label={`Ждёт тебя: ${my}${pc ? `, за ПК: ${pc}` : ''}`}
            plain
            onPress={() => $.ui.open({ id: PANE, title: TITLE })}><Text weight={c.weight}>{`Ждёт тебя: ${my}${pc ? `, за ПК: ${pc}` : ''}`}</Text></Button>
        ) : blocks.steps !== '' ? (
          <Text weight={c.weight} color={blocks.steps ? c.yellow : undefined}>{blocks.steps ? 'Твои дела не прочитались' : 'Читаю твои дела'}</Text>
        ) : (
          <Text weight={c.weight} dimColor={c.isDim}>Тебя ничего не ждёт</Text>
        )}
        <Button key="panel" label="Открыть панель" onPress={() => show($)}><Text weight={c.weight}>Открыть панель</Text></Button>
      </Box>
    )
  })

  // Отметка в ленте: с этого места чат мог потерять нить.
  on('ui.render', { component: 'Placed' }, async ($, e, next) => {
    const id = e.props.id
    const list = await read($, past)
    const i = list.findIndex(s => `squeeze-${s.at}` === id)
    const one = list[i]
    if (e.props.plugin !== 'hugin-panel' || !one) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const c = SKINS[await read($, skin)]
    const show = async (part: string) => {
      await update($, view, () => `${i}:${part}`)
      await $.ui.open({ id: MEMORY, title: MEMORY_TITLE })
    }

    return (
      <Box flexDirection="column" gap="xs" backgroundColor={c.plate} paddingX={2} paddingY="sm">
        <Text bold color={c.yellow}>
          {`Здесь чат сжался${one.before && one.after ? `: было ${k(one.before)}, стало ${k(one.after)}` : ''}`}
        </Text>
        <Text weight={c.weight}>
          {`Всё, что выше, он помнит по пересказу, дословно только последние сообщения.${one.lost.length ? ` Не нашлось в пересказе: ${one.lost.slice(0, 4).map(x => x.w).join(', ')}${one.lost.length > 4 ? ` и ещё ${one.lost.length - 4}` : ''}.` : ''}`}
        </Text>
        <Box gap={1} flexWrap="wrap">
          {one.lost.length > 0 && <Button key="see-lost" label="Что потерялось" onPress={() => show('lost')}><Text weight={c.weight}>Что потерялось</Text></Button>}
          <Button key="see-sum" label="Что помнит" onPress={() => show('sum')}><Text weight={c.weight}>Что помнит</Text></Button>
        </Box>
      </Box>
    )
  })

  // Слои приложение кладёт по порядку, но только если они оба вне потока: иначе ворон ложится поверх кнопок и забирает нажатия себе.
  // Поэтому содержимое тоже вне потока и идёт после ворона. Обрезается только ворон: длинное содержимое должно прокручиваться.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const table = $.ui.resolve(e)
    const { Box, Button, Link, Text } = table
    const isNight = (await read($, skin)) === 'night'
    const c = SKINS[isNight ? 'night' : 'calm']
    const { limits, steps, now, hub, isStale, chat, heard } = await read($, info)
    const state = await read($, health)
    const { blocks } = state
    const news = tell(state)
    const list = await read($, tasks)
    const q = await read($, ask)
    const shown = await read($, open)
    const tabName = await read($, tabOf)
    const inChat = await read($, taken)
    const hasCopied = await read($, copied)
    const b = await read($, base)
    // У обеих баз одна запись проверки и одно расписание, ответ у каждой свой. Старая запись без ответа основной строку не рисует.
    const bases = b && now
      ? [
          { key: 'base', name: 'Тестовая база', v: verdict(b, now), isOpen: await read($, isBaseOpen), flip: () => update($, isBaseOpen, was => !was) },
          ...(b.isMainUp === undefined ? [] : [{ key: 'main', name: 'Основная база', v: verdict(b, now, true), isOpen: await read($, isMainOpen), flip: () => update($, isMainOpen, was => !was) }]),
        ]
      : []
    const spentBy = await read($, costs)
    const spare = rest(limits, now)
    const tip = advice(limits, now, spentBy, chat, heard)
    const canTake = (s: Step) => !s.ai || !spare || fits(s.z, spare.left)
    const mine = steps.filter(s => !s.pc && !s.ai && !s.isLater)
    // Остальные дела из «Планов», которые уже можно начать, но они не срочные.
    const later = steps.filter(s => s.isLater)
    // Сначала то, на что хватает лимита; внутри порядок HUGIN ID.
    const ai = steps.filter(s => s.ai && !s.isLater)
    const sorted = [...ai.filter(canTake), ...ai.filter(s => !canTake(s))]
    const pc = steps.filter(s => s.pc && !s.isLater)
    const tab = tabName === 'pc' ? pc : tabName === 'ai' ? sorted : tabName === 'later' ? later : mine
    // Прокрутки быть не должно: открыта одна часть, задачи или «Что взять», и строк в ней столько, сколько помещается.
    const { cards: sqls, links } = await read($, cards)
    const picked = await read($, card)
    const isAllDone = await read($, isDoneOpen)
    const part = await read($, area)
    const ready = list.filter(t => stateOf(t) === 'done')
    const todo = [...list.filter(t => ['bad', 'work'].includes(stateOf(t))), ...list.filter(t => stateOf(t) === 'next')]
    const isTake = part === 'take' || (part !== 'tasks' && todo.length === 0)
    const openTask = isTake ? undefined : list.find(t => t.id === picked && (isAllDone || stateOf(t) !== 'done'))
    const files = openTask ? numbers(openTask.t).flatMap(n => sqls.filter(q => q.num === n)) : []
    const hasFew = files.length === 1
    const loud = files.filter(q => q.isHard || /не запускай/.test(q.warn))
    const cardRows = openTask ? 3.6 + (hasFew ? 2.2 + ((files[0]?.warn.length ?? 0) > 60 ? 2 : 1) : files.length * LINE + loud.length * 1.8) : 0
    // В узкой панели подписи под лимитами и совет занимают по две строки.
    // Замер владельца 26.12.2026: окно 37 строк по 25 точек, это вся его высота. Содержимое лежит вне потока, поэтому рамка сама под него не растёт:
    // стоит ей оказаться короче содержимого, и появится прокрутка при пустом низе. Рамка почти во всё окно, содержимому на две строки меньше.
    const size = `${e.props.scroll.bodyRows}x${e.props.bodyColumns}`
    const seen = e.surface === 'terminal' ? e.props.scroll.bodyRows : e.props.scroll.bodyRows - 4 - (await read($, extra))
    if (e.surface === 'desktop' && size !== lastSize) {
      lastSize = size
      void $.fs.write('/tmp/hugin-panel-size.json', JSON.stringify({ size, version: VERSION })).catch(() => undefined)
    }
    const isNarrow = e.props.bodyColumns < 75
    // Четыре кнопки «Что взять» в узкой панели занимают две строки.
    const isThin = e.props.bodyColumns < 62
    const full = 14.3 + (isThin ? 1.8 : 0) + bases.filter(x => x.isOpen).length * 6 + (isNarrow ? 2.6 : 0) + (q ? 1.7 : 0) + (news ? 1.6 : 0) + (list.length ? 2.9 : 0) + (isTake ? 0 : ready.length ? LINE : 0) + (isTake ? 1 : 0)
    // Открытой карточке тесно: совет о лимите и строка «Готово» на это время уступают ей место.
    const isTight = seen - full - cardRows < (openTask ? LINE * 2 + 1 : LINE * 3)
    // Совсем тесно, в карточке много файлов: уступают ещё подписи под лимитами и строка баз.
    const slim = isTight ? (tip ? (isNarrow ? 2.3 : 1.5) : 0) + (ready.length ? LINE : 0) : 0
    const isCramped = isTight && seen - full + slim - cardRows < (openTask ? LINE + 0.8 : LINE * 3)
    // Низкое окно и открытая карточка: «Что взять» прячется, пока карточку не закроют.
    const isBare = openTask !== undefined && isCramped && seen - full + slim + 2.6 + (isNarrow ? 1.5 : 0.8) - cardRows < LINE
    const fixed = full - (isBare ? 2.4 + (isThin ? 1.8 : 0) : 0) - (isTight ? (tip ? (isNarrow ? 2.3 : 1.5) : 0) + (ready.length ? LINE : 0) : 0) - (isCramped ? 2.6 + (isNarrow ? 1.5 : 0.8) : 0)
    const rows = room(seen, fixed + cardRows + (isTake && shown ? 5 : 0) + (isTake ? 1 : 0), isTight ? 1 : 3, 12)
    const doneRows = isAllDone && !openTask ? ready.slice(-Math.max(1, Math.floor(rows / 2))) : []
    const fitRows = Math.max(1, rows - doneRows.length)
    // Открытая задача видна всегда, даже если она в конце списка.
    const near = todo.slice(0, fitRows)
    const line = openTask && !near.includes(openTask) && stateOf(openTask) !== 'done' ? [...near.slice(0, -1), openTask] : near
    const shownRows = isTake ? Math.min(tab.length, rows) : line.length + doneRows.length
    const used = fixed + cardRows + (isTake && shown ? 5 : 0) + shownRows * LINE + ((isTake ? tab.length > rows : todo.length > line.length) ? 1.7 : 0)
    const openAt = isTake && shown ? tab.findIndex(s => `${s.id}-${s.n}` === shown) : -1
    const pages = Math.max(1, Math.ceil(tab.length / rows))
    const nowPage = Math.min(await read($, page), pages - 1)
    // Открытый шаг не должен уехать с листа, когда строк стало меньше.
    const start = openAt >= 0 && (openAt < nowPage * rows || openAt >= (nowPage + 1) * rows) ? openAt : nowPage * rows
    const frame = e.surface === 'terminal' ? Math.max(0, seen - 1) : Math.max(e.props.scroll.bodyRows - 2, Math.ceil(used))
    const isRoomy = hasFew && seen - fixed - cardRows - line.length * LINE > 3.5
    const thin = e.surface === 'terminal' ? 1 : 0.3
    const gauges = [
      ...limits.map(l => ({ name: NAMES[l.kind] ?? l.kind, pct: pctNow(l, now), note: isReset(l, now) ? 'сбросился' : left(l.at, now) })),
      ...(!limits.length && blocks.limits ? [{ name: 'Лимиты', pct: null, note: blocks.limits === WAIT ? 'после ответа Claude' : 'не прочитались' }] : []),
      ...(!chat && blocks.chat ? [{ name: 'Чат', pct: null, note: 'не прочитался' }] : []),
      ...(chat ? [{ name: 'Чат', pct: pctOf(chat), note: chat.left < 0 ? 'сжатие выключено' : `до сжатия ${k(chat.left)}` }] : []),
    ]

    // Тонкая рамка: цвет говорит срочность, жирность одна.
    const pill = (word: string, color: string) => (
      <Box borderStyle="round" borderColor={color} paddingX="sm" paddingY={0} height={1.15} alignItems="center" flexShrink={0}>
        <Text size="caption" weight="semibold" color={color}>{word}</Text>
      </Box>
    )

    // Закрашена только метка «В работе»: она одна должна бросаться в глаза.
    const STATES: Record<State, [string, string]> = { done: ['Готово', c.green], bad: ['Ошибка', c.red], work: ['В работе', c.yellow], next: ['Дальше', c.gray] }
    const taskRow = (key: string, name: string, state: State, onPress: () => unknown, isOpen = false, where = '') => (
      <Box alignItems="center" gap={1}>
        <Text weight={c.weight} color={STATES[state][1]}>{state === 'next' ? '○' : '●'}</Text>
        <Box flexGrow={1} flexShrink={1} minWidth={0}>
          <Button key={`task-${key}`} label={name} plain onPress={() => void onPress()}>
            <Text weight={c.weight} wrap="truncate-end" color={state === 'work' ? c.yellow : state === 'bad' ? c.red : undefined}>{`${name}${key === 'done' ? (isOpen ? ' ▾' : ' ▸') : ''}`}</Text>
          </Button>
        </Box>
        {isOpen && key !== 'done' && where !== '' && pill(where === 'main' ? 'Основная база' : 'Тестовая база', where === 'main' ? c.red : c.blue)}
        {key !== 'done' && (state === 'work' ? (
          <Box backgroundColor={c.yellow} borderStyle="round" borderColor={c.yellow} paddingX="sm" paddingY={0} height={1.15} alignItems="center" flexShrink={0}>
            <Text size="caption" weight="semibold" color={c.ink}>В работе</Text>
          </Box>
        ) : pill(...STATES[state]))}
      </Box>
    )
    const sheet = (t: Task) => {
      const at = baseOf(t.t)
      const place = placeOf(t.t)
      const to = links[place]
      const lead = files[0]
      const isMain = at === 'main'
      const isCopied = (q: Card) => hasCopied.includes(`${at}:${q.num}`)

      return (
        <Box flexDirection="column" gap="xs" borderStyle="round" borderColor={c.soft} paddingX={1} paddingY="xs">
          {at !== '' && files.length > 0 && <Text weight={c.weight} size="caption" color={isMain ? c.red : c.blue}>{isMain ? 'Запускать только в основной базе, адрес начинается на kprk. Там живые игроки.' : 'Запускать только в тестовой базе, адрес начинается на kccw. Основную не трогаем.'}</Text>}
          {hasFew && lead && <Text weight={c.weight} wrap="truncate-end">{lead.does}</Text>}
          {hasFew && lead && (lead.isHard || lead.warn) && <Text weight={c.weight} size="caption" color={c.yellow}>{`${lead.isHard ? 'Необратимо. ' : ''}${lead.warn}`}</Text>}
          {isRoomy && lead && <Box mono flexDirection="column" backgroundColor="promptBorder" paddingX={1}>{lead.head.map(l => <Text size="caption" wrap="truncate-end" dimColor={c.isDim}>{l}</Text>)}</Box>}
          {files.length > 1 && files.map((q, i) => (
            <Box alignItems="center" gap={1}>
              <Box flexGrow={1} flexShrink={1} minWidth={0}><Text weight={c.weight} wrap="truncate-end">{`${i + 1}. ${q.num}, ${q.name.toLowerCase()}`}</Text></Box>
              {isCopied(q) && pill('✓ Скопирован', c.green)}
              <Button key={`copy-${q.num}`} label={isCopied(q) ? `Скопировать ${q.num} ещё раз` : `Скопировать ${q.num}`} onPress={() => copySql($, q, at, e.surface)}><Text weight={c.weight}>{isCopied(q) ? 'Ещё раз' : 'Скопировать'}</Text></Button>
            </Box>
          ))}
          {files.length > 1 && loud.map(q => <Text weight={c.weight} size="caption" color={c.yellow}>{`${q.num}: ${q.isHard ? 'необратимо. ' : ''}${q.warn}`}</Text>)}
          {files.length === 0 && <Text weight={c.weight} dimColor={c.isDim}>{blocks.sql && numbers(t.t).length ? 'Файлы SQL не прочитались. Попроси текст у Claude в чате.' : numbers(t.t).length || /\bmain-\d/.test(t.t) ? 'Файла в проекте нет: текст пришлёт Claude в чат.' : 'Эту задачу ведёт Claude в чате.'}</Text>}
          <Box gap={1} flexWrap="wrap" alignItems="center">
            {hasFew && lead && <Button key={`copy-${lead.num}`} label={isCopied(lead) ? 'Скопировать ещё раз' : 'Скопировать SQL'} variant={isCopied(lead) ? 'secondary' : 'primary'} onPress={() => copySql($, lead, at, e.surface)}>{isCopied(lead) ? 'Скопировать ещё раз' : 'Скопировать SQL'}</Button>}
            {hasFew && lead && isCopied(lead) && pill('✓ Скопирован', c.green)}
            {hasFew && lead && <Button key="sql-all" label="Показать весь" onPress={() => showSql($, lead)}><Text weight={c.weight}>Показать весь</Text></Button>}
            {to && <Link href={HUGIN + to} label="Открыть в HUGIN ID" />}
          </Box>
        </Box>
      )
    }
    const countOr = (l: readonly Step[]) => (blocks.steps === '' ? String(l.length) : '—')
    const flip = async (n: number) => {
      await update($, open, () => '')
      await update($, page, () => n)
    }
    const pickTab = async (id: string) => {
      await update($, tabOf, () => id)
      await update($, area, () => 'take')
      await update($, page, () => 0)
      await update($, open, () => '')
    }

    return (
      <Box position="relative" width="100%" flexDirection="column" minHeight={frame}>
        {'Svg' in table && (
          <Box position="absolute" top={0} bottom={0} left={0} right={0} justifyContent="center" alignItems="center" overflow="hidden">
            <table.Svg source={c.portrait} alt="Ворон HUGIN ID" />
          </Box>
        )}
      <Box {...('Svg' in table ? { position: 'absolute', top: 0, left: 0, right: 0 } as const : {})} width="100%" flexDirection="column" gap="xs">
        <Box gap={1} alignItems="center" justifyContent="space-between" flexWrap="wrap">
          <Box gap={1} alignItems="center">
            {'Svg' in table && <table.Svg source={c.logo} alt="Ворон HUGIN ID" width={34} height={38} />}
            <Text bold>HUGIN ID</Text>
          </Box>
          <Box gap={1}>
            <Button key="skin-night" label="Тёмная" variant={isNight ? 'primary' : 'secondary'} onPress={() => choose($, 'night')}>{isNight ? 'Тёмная' : <Text weight={c.weight}>Тёмная</Text>}</Button>
            <Button key="skin-calm" label="Бежевая" variant={isNight ? 'secondary' : 'primary'} onPress={() => choose($, 'calm')}>{isNight ? <Text weight={c.weight}>Бежевая</Text> : 'Бежевая'}</Button>
          </Box>
        </Box>

        <Box gap={2} flexWrap="wrap" marginTop="xs">
          {gauges.map(g => (
            <Box flexDirection="column" flexGrow={1} width="28%" minWidth={14}>
              <Box justifyContent="space-between">
                <Text weight={c.weight}>{g.name}</Text>
                <Text bold color={g.pct !== null && g.pct >= 65 ? tone(c, g.pct) : undefined}>{g.pct === null ? 'нет данных' : `${g.pct}%`}</Text>
              </Box>
              <Box width="100%" height={thin} backgroundColor="promptBorder">
                {g.pct !== null && <Box width={`${Math.min(100, Math.max(0, g.pct))}%`} height="100%" backgroundColor={tone(c, g.pct)} />}
              </Box>
              {!isCramped && <Text weight={c.weight} dimColor={c.isDim} size="caption">{g.note}</Text>}
            </Box>
          ))}
          {gauges.length === 0 && <Text weight={c.weight} dimColor={c.isDim}>Читаю лимиты.</Text>}
        </Box>

        {tip !== '' && !isTight && (
          <Box marginTop="xs"><Text weight={c.weight} size="caption" color={!spare || fits(2, spare.left) ? undefined : c.yellow}>
            {tip}
          </Text></Box>
        )}

        {q !== '' && (
          <Box backgroundColor={c.plate} paddingX={1} marginTop="xs">
            <Text color={c.yellow} bold>{q}</Text>
          </Box>
        )}

        {list.length > 0 && (
          flat([
<Box alignItems="center" gap={1} marginTop="xs">
              {'Svg' in table && <table.Svg source={ring(list, { ...c, text: isNight ? '#f3ebdf' : '#2b2433' })} alt={`Готово ${ready.length} из ${list.length}`} width={46} height={46} />}
              <Box flexDirection="column" flexGrow={1} flexShrink={1}>
                <Button key="tasks" label={titleOf(list)} plain onPress={() => update($, area, () => (isTake ? 'tasks' : 'take'))}>
                  <Text bold>{`${isTake ? '▸' : '▾'} ${titleOf(list)}${'Svg' in table ? '' : `, ${ready.length} из ${list.length}`}`}</Text>
                </Button>
                <Text weight={c.weight} dimColor={c.isDim} size="caption">{countOf(list)}</Text>
              </Box>
            </Box>,
!isTake && !isTight && ready.length > 0 && taskRow('done', `Готово: ${ready.length}`, 'done', () => update($, isDoneOpen, was => !was), isAllDone),
doneRows.map(t => taskRow(t.id, nameOf(t.t, sqls), 'done', () => update($, card, (was): string => (was === t.id ? '' : t.id)))),
isAllDone && openTask && stateOf(openTask) === 'done' && sheet(openTask),
!isTake && line.map(t => (
              flat([
taskRow(t.id, nameOf(t.t, sqls), stateOf(t), () => update($, card, (was): string => (was === t.id ? '' : t.id)), t === openTask, baseOf(t.t)),
t === openTask && sheet(t),
])
            )),
!isTake && todo.length > line.length && <Text weight={c.weight} dimColor={c.isDim} size="caption">{`И ещё ${todo.length - line.length}`}</Text>,
])
        )}

        {!isBare && flat([
<Box gap={1} alignItems="center" flexWrap="wrap" marginTop="xs">
            <Text bold>Что взять</Text>
            <Button key="tab-me" label={`Мне ${countOr(mine)}`} variant={isTake && tab === mine ? 'primary' : 'secondary'} onPress={() => pickTab('me')}>{isTake && tab === mine ? `Мне ${countOr(mine)}` : <Text weight={c.weight}>{`Мне ${countOr(mine)}`}</Text>}</Button>
            <Button key="tab-pc" label={`За ПК ${countOr(pc)}`} variant={isTake && tab === pc ? 'primary' : 'secondary'} onPress={() => pickTab('pc')}>{isTake && tab === pc ? `За ПК ${countOr(pc)}` : <Text weight={c.weight}>{`За ПК ${countOr(pc)}`}</Text>}</Button>
            <Button key="tab-ai" label={`Поручить Claude ${countOr(ai)}`} variant={isTake && tab === sorted ? 'primary' : 'secondary'} onPress={() => pickTab('ai')}>{isTake && tab === sorted ? `Поручить Claude ${countOr(ai)}` : <Text weight={c.weight}>{`Поручить Claude ${countOr(ai)}`}</Text>}</Button>
            <Button key="tab-later" label={`Ещё ${countOr(later)}`} variant={isTake && tab === later ? 'primary' : 'secondary'} onPress={() => pickTab('later')}>{isTake && tab === later ? `Ещё ${countOr(later)}` : <Text weight={c.weight}>{`Ещё ${countOr(later)}`}</Text>}</Button>
          </Box>,
isTake && tab.length > 0 && (
            <Text weight={c.weight} dimColor={c.isDim} size="caption">
              {tab === later
                ? 'Остальные дела, которые уже можно начать. Лимит тратят только те, где на метке есть слово «лимит».'
                : tab === sorted
                ? 'Делает Claude, это тратит лимит. На метке размер дела и хватит ли лимита, по прикидке.'
                : `Делаешь ты${tab === pc ? ' за компьютером' : ''}, лимит не тратится: можно в любое время. Отметки с телефона здесь не видны.`}
            </Text>
          ),
(isTake ? tab.slice(start, start + rows) : []).map(s => {
            const key = `${s.id}-${s.n}`
            const isOpen = shown === key
            const [word, force] = mark(s)

            return (
              flat([
<Box alignItems="center" gap={1}>
                  <Text weight={c.weight} color={force === 2 ? c.yellow : force === 1 ? c.soft : c.faint}>●</Text>
                  <Box flexGrow={1} flexShrink={1} minWidth={0}>
                    <Button
                      key={`step-${key}`}
                      label={short(s.t, 46)}
                      plain
                      onPress={() => update($, open, (was): string => (was === key ? '' : key))}><Text weight={c.weight} wrap="truncate-end">{short(s.t, 46)}</Text></Button>
                  </Box>
                  {s.sql !== '' && pill('SQL', c.blue)}
                  {force > 0 && pill(word, force === 2 ? c.yellow : c.violet)}
                  {inChat.includes(key) ? pill('В чате', c.blue) : s.ai ? pill(`${SIZE[s.z] ?? 'Среднее'}: ${!spare ? 'лимит неизвестен' : canTake(s) ? 'лимита хватит' : 'лимита мало'}`, spare && canTake(s) ? c.green : c.gray) : tab !== later ? null : pill(s.pc ? 'Нужен ПК' : 'Делаешь ты', c.blue)}
                </Box>,
isOpen && (
                  <Box flexDirection="column" gap="sm" paddingLeft={2} paddingBottom="sm">
                    <Text weight={c.weight} dimColor={c.isDim} size="caption">{`${s.plan}, шаг ${s.n}${s.sql ? `. ${s.sql}` : ''}`}</Text>
                    {s.t.length > 46 && <Text bold>{s.t}</Text>}
                    <Text weight={c.weight}>{s.tx || 'Подробности есть в HUGIN ID.'}</Text>
                    <Box gap={1} flexWrap="wrap" alignItems="center">
                      {s.ai && <Button key={`give-${key}`} label="Взять в чат" onPress={() => entrust($, s)}><Text weight={c.weight}>Взять в чат</Text></Button>}
                      {!s.ai && <Button key={`take-${key}`} label="Взять в чат" onPress={() => take($, s)}><Text weight={c.weight}>Взять в чат</Text></Button>}
                      <Button key={`talk-${key}`} label="Обсудить в чате" onPress={() => discuss($, s)}><Text weight={c.weight}>Обсудить в чате</Text></Button>
                      <Link href={`${HUGIN}plans.html#p-${encodeURIComponent(s.id)}`} label="Открыть в HUGIN ID" />
                    </Box>
                  </Box>
                ),
])
            )
          }),
isTake && pages > 1 && (
            <Box gap={1} alignItems="center">
              <Button key="page-back" label="Назад" plain onPress={() => flip(nowPage ? nowPage - 1 : pages - 1)}><Text weight={c.weight}>◂ Назад</Text></Button>
              <Text weight={c.weight} dimColor={c.isDim} size="caption">{`${nowPage + 1} из ${pages}`}</Text>
              <Button key="page-next" label="Дальше" plain onPress={() => flip((nowPage + 1) % pages)}><Text weight={c.weight}>Дальше ▸</Text></Button>
            </Box>
          ),
isTake && tab.length === 0 && blocks.steps === '' && <Text weight={c.weight} dimColor={c.isDim}>{tab === pc ? 'За ПК сейчас ничего не нужно.' : tab === mine ? 'От тебя сейчас ничего не нужно.' : 'Поручать сейчас нечего.'}</Text>,
isTake && blocks.steps === undefined && <Text weight={c.weight} dimColor={c.isDim} size="caption">Читаю HUGIN ID.</Text>,
isTake && isStale && <Text weight={c.weight} color={c.yellow} size="caption">Дела не прочитались, попробую через минуту. Они есть в HUGIN ID.</Text>,
])}

        {!b && !!blocks.base && !isCramped && (
          <Box gap={1} alignItems="center" marginTop="xs">
            <Text weight={c.weight}>Базы</Text>
            {pill('Нет данных', c.gray)}
            <Button key="base-again" label="Обновить" plain onPress={() => checkBase($)}><Text weight={c.weight}>Обновить</Text></Button>
          </Box>
        )}
        {b && !isCramped && <Box flexDirection="row" flexWrap="wrap" gap={1} alignItems="center" marginTop="xs">{bases.map(({ key, name, v, isOpen, flip }) => (
          flat([
<Button key={key} label={`${isOpen ? '▾' : '▸'} ${name}`} plain onPress={flip}><Text weight={c.weight}>{`${isOpen ? '▾' : '▸'} ${name}`}</Text></Button>,
pill(v.word, { good: c.green, bad: c.red, warn: c.yellow, dim: c.gray }[v.k]),
(isOpen || v.k !== 'good' || now - b.at > 432e5) && <Text weight={c.weight} size="caption" dimColor={c.isDim}>{since(b.at, now)}</Text>,
isOpen && (
              <Box flexDirection="column" gap="sm" paddingLeft={2} width="100%">
                <Text weight={c.weight}>{v.why}</Text>
                {v.steps.map((s, i) => <Text weight={c.weight}>{`${i + 1}. ${s}`}</Text>)}
                <Box gap={1} flexWrap="wrap" alignItems="center">
                  {v.links.map(([t, to]) => <Link href={to} label={t} />)}
                  <Button key={`${key}-again`} label="Обновить" onPress={() => checkBase($)}><Text weight={c.weight}>Обновить</Text></Button>
                </Box>
              </Box>
            ),
!isOpen && v.k === 'bad' && <Text weight={c.weight} size="caption" color={c.red}>Нажми на строку: там что случилось и что делать.</Text>,
])
        ))}</Box>}

        {news !== '' && <Box marginTop="xs"><Text weight={c.weight} size="caption" wrap="truncate-end" color={c.yellow}>{news}</Text></Box>}
        <Box gap={1} flexWrap="wrap" alignItems="center" marginTop="xs">
          <Button key="memory" label="Память чата" onPress={() => $.ui.open({ id: MEMORY, title: MEMORY_TITLE })}><Text weight={c.weight}>Память чата</Text></Button>
          <Button key="svodka" label="Сводка" onPress={() => void $.prompt.submit({ text: SUMMARY, consent: 'Кнопка «Сводка»' })}><Text weight={c.weight}>Сводка</Text></Button>
          <Button key="proverka" label="Проверка" onPress={() => void inspect($).then(text => $.prompt.submit({ text, consent: 'Кнопка «Проверка»' }))}><Text weight={c.weight}>Проверка</Text></Button>
          <Link href={HUGIN} label="HUGIN ID" />
          <Text weight={c.weight} dimColor={c.isDim} size="caption">{`${hub > 0 && !isStale ? `${hub}, ` : ''}панель ${VERSION}`}</Text>
        </Box>
      </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: SQL }, async ($, e) => {
    const { Box, Button, Code, Text } = $.ui.resolve(e)
    const c = SKINS[await read($, skin)]
    const { path, text } = await read($, sqlText)

    return (
      <Box flexDirection="column" gap="md" width="100%">
        <Text weight={c.weight} dimColor={c.isDim} size="caption">{path || 'Открой SQL из задачи на панели.'}</Text>
        {text !== '' && <Box><Button key="copy-all" label="Скопировать SQL" variant="primary" onPress={async () => {
          const got = await $.ui.copy({ text, surface: e.surface })
          $.ui.toast(got.isCopied ? 'SQL скопирован' : 'Приложение не дало скопировать, выдели текст вручную')
        }} /></Box>}
        {text !== '' && <Code source={text} language="sql" />}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: MEMORY }, async ($, e) => {
    const table = $.ui.resolve(e)
    const { Box, Button, Markdown, Text } = table
    const c = SKINS[await read($, skin)]
    const { chat, now } = await read($, info)
    const list = await read($, past)
    const chosen = await read($, view)
    const [at, part] = chosen ? chosen.split(':') : [String(list.length - 1), 'sum']
    const index = Number(at)
    const one = list[index]
    const memo = one ? shortOf(one.summary) || one.short || '' : ''
    const isBusy = await read($, isShortening)
    const pick = (i: number, p: string) => update($, view, () => `${i}:${p}`)
    const partOf = (id: string) => PARTS[id] ?? OTHER
    const why = (await read($, health)).blocks.memory

    return (
      <Box position="relative" width="100%" flexDirection="column">
      <Box position="relative" width="100%" flexDirection="column" gap="md">
        {chat && (
          <Box flexDirection="column" gap="xs">
            <Box justifyContent="space-between">
              <Text bold>{`Занято ${pctOf(chat)}%`}</Text>
              <Text weight={c.weight} dimColor={c.isDim}>{`${k(chat.used)} из ${k(chat.max)}`}</Text>
            </Box>
            <Box width="100%" height={e.surface === 'terminal' ? 1 : 0.3} backgroundColor="promptBorder">
              {chat.parts.map(x => (
                <Box width={`${Math.round((x.tokens / Math.max(1, chat.max)) * 100)}%`} height="100%" backgroundColor={c[partOf(x.id)[1]] as string} />
              ))}
            </Box>
            <Box gap={2} flexWrap="wrap">
              {chat.parts.map(x => (
                <Text weight={c.weight} size="caption" color={c[partOf(x.id)[1]] as string}>{`● ${partOf(x.id)[0]} ${k(x.tokens)}`}</Text>
              ))}
            </Box>
            <Text weight={c.weight} dimColor={c.isDim} size="caption">
              {chat.left < 0 ? 'Автосжатие выключено.' : `До автосжатия примерно ${k(chat.left)}. Числа приблизительные.`}
            </Text>
          </Box>
        )}

        {!chat && <Text weight={c.weight} color={c.yellow}>Сколько занято в чате, прочитать не удалось.</Text>}
        {why && <Text weight={c.weight} color={c.yellow}>{`Память чата: ${why}. Спроси у Claude, что он помнит.`}</Text>}

        {!one && !why && (
          <Box flexDirection="column" gap="xs">
            <Text bold color={c.green}>Чат ещё не сжимался</Text>
            <Text weight={c.weight}>Он помнит всю переписку с начала. После сжатия здесь появится, что осталось дословно, что в пересказе и какие твои сообщения ушли.</Text>
          </Box>
        )}

        {list.length > 1 && (
          <Box gap={1} flexWrap="wrap">
            {list.map((s, i) => (
              <Button key={`squeeze-${i}`} label={i === list.length - 1 ? 'Последнее' : s.at === 0 ? 'До мода' : ago(s.at, now)} variant={i === index ? 'primary' : 'secondary'} onPress={() => pick(i, 'sum')}>{i === index ? i === list.length - 1 ? 'Последнее' : s.at === 0 ? 'До мода' : ago(s.at, now) : <Text weight={c.weight}>{i === list.length - 1 ? 'Последнее' : s.at === 0 ? 'До мода' : ago(s.at, now)}</Text>}</Button>
            ))}
          </Box>
        )}

        {one && (
          <Box flexDirection="column" gap="sm">
            <Text bold>
              {one.at === 0
                ? 'Чат сжимался до включения мода'
                : `Сжался ${one.how}, ${ago(one.at, now)}${one.before && one.after ? `: было ${k(one.before)}, стало ${k(one.after)}` : ''}`}
            </Text>
            <Box gap={1} flexWrap="wrap">
              <Button key="part-sum" label="Коротко" variant={part === 'sum' ? 'primary' : 'secondary'} onPress={() => pick(index, 'sum')}>{part === 'sum' ? 'Коротко' : <Text weight={c.weight}>Коротко</Text>}</Button>
              {one.lost.length > 0 && (
                <Button key="part-lost" label={`Не нашлось ${one.lost.length}`} variant={part === 'lost' ? 'primary' : 'secondary'} onPress={() => pick(index, 'lost')}>{part === 'lost' ? `Не нашлось ${one.lost.length}` : <Text weight={c.weight}>{`Не нашлось ${one.lost.length}`}</Text>}</Button>
              )}
              <Button key="part-kept" label={`Дословно ${one.kept.length}`} variant={part === 'kept' ? 'primary' : 'secondary'} onPress={() => pick(index, 'kept')}>{part === 'kept' ? `Дословно ${one.kept.length}` : <Text weight={c.weight}>{`Дословно ${one.kept.length}`}</Text>}</Button>
              <Button key="part-gone" label={`Сжалось ${one.goneMine}`} variant={part === 'gone' ? 'primary' : 'secondary'} onPress={() => pick(index, 'gone')}>{part === 'gone' ? `Сжалось ${one.goneMine}` : <Text weight={c.weight}>{`Сжалось ${one.goneMine}`}</Text>}</Button>
            </Box>

            {part === 'lost' && (
              <Box flexDirection="column" gap="sm">
                <Text weight={c.weight} dimColor={c.isDim} size="caption">
                  Файлы, номера, версии и команды, которых после сжатия нет ни в пересказе, ни дословно. Мод сверяет их по буквам; потерянный смысл он не видит. Не всё здесь важно: нужное верни кнопкой.
                </Text>
                {one.lost.map((x, i) => (
                  <Box gap={1} alignItems="center" justifyContent="space-between">
                    <Box flexDirection="column" flexShrink={1}>
                      <Text bold color={c.yellow}>{x.n > 1 ? `${x.w} · ${x.n} раз` : x.w}</Text>
                      <Text weight={c.weight} dimColor={c.isDim} size="caption">{x.t}</Text>
                    </Box>
                    <Button key={`back-${i}`} label="Напомнить" onPress={() => put($, `Напоминаю про ${x.w}, раньше в этом чате было: «${x.t}» `)}><Text weight={c.weight}>Напомнить</Text></Button>
                  </Box>
                ))}
              </Box>
            )}
            {part === 'sum' && (
              <Box flexDirection="column" gap="sm">
                {memo ? <Markdown text={memo} /> : (
                  <Box flexDirection="column" gap="xs">
                    <Text weight={c.weight}>Этот пересказ длинный и технический. Сделать из него памятку на несколько строк?</Text>
                    <Box><Button key="brief" label={isBusy ? 'Сокращаю…' : 'Сделать коротко'} variant="primary" onPress={() => void brief($, one)} /></Box>
                    <Text weight={c.weight} dimColor={c.isDim} size="caption">Это небольшой запрос к быстрой модели, он немного тратит лимит. После следующих сжатий памятка появится сама.</Text>
                  </Box>
                )}
                <Box><Button key="part-full" label="Весь пересказ" onPress={() => pick(index, 'full')}><Text weight={c.weight}>Весь пересказ</Text></Button></Box>
              </Box>
            )}
            {part === 'full' && (
              <Box flexDirection="column" gap="sm">
                <Text weight={c.weight} dimColor={c.isDim} size="caption">Полный текст написан для Claude, читать его не обязательно.</Text>
                <Markdown text={one.summary || 'Пересказ не прочитался.'} />
              </Box>
            )}
            {part === 'kept' && (
              <Box flexDirection="column" gap="sm">
                <Text weight={c.weight} dimColor={c.isDim} size="caption">{one.at === 0 ? 'Мод тогда был выключен, поэтому списка нет.' : 'Последние сообщения, которые остались слово в слово. Всё, что написано после сжатия, чат тоже помнит.'}</Text>
                {one.kept.map(m => (
                  <Text weight={c.weight}>{`${m.me ? 'Ты' : 'Claude'}: ${short(m.t, 300)}`}</Text>
                ))}
              </Box>
            )}
            {part === 'gone' && (
              <Box flexDirection="column" gap="sm">
                <Text weight={c.weight} dimColor={c.isDim} size="caption">
                  {one.at === 0
                    ? 'Мод тогда был выключен, поэтому списка нет.'
                    : `Твои сообщения, от которых остался только пересказ. Ещё сжались ответы Claude: ${one.goneClaude}, действия: ${one.goneActs}. «Напомнить» вставит сообщение в поле ввода.`}
                </Text>
                {one.gone.map((t, i) => (
                  <Box gap={1} alignItems="center" justifyContent="space-between">
                    <Box flexShrink={1}>
                      <Text weight={c.weight}>{short(t, 200)}</Text>
                    </Box>
                    <Button key={`remind-${i}`} label="Напомнить" onPress={() => put($, `Напоминаю, раньше в этом чате было моё сообщение: «${t}» `)}><Text weight={c.weight}>Напомнить</Text></Button>
                  </Box>
                ))}
                {one.goneMine > one.gone.length && <Text weight={c.weight} dimColor={c.isDim} size="caption">{`Показаны последние ${one.gone.length}.`}</Text>}
              </Box>
            )}
          </Box>
        )}
      </Box>
      </Box>
    )
  })
}
