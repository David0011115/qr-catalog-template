import { expect, test } from 'claude-code/testing'

import { advice, fits } from '../hooks/budget'
import { SKINS, problems } from '../hooks/look'
import { shortOf, squeeze, words } from '../hooks/memory'
import { since, verdict } from '../hooks/base'
import { BLOCKS, WAIT, chatFrom, isNewer, limitsOf, merge, report, stepsFrom, tasksFrom, tell } from '../hooks/health'
import { countOf, left, question } from '../hooks/register'
import { checksFrom, checksRow, nowRow, route, span, titleIn } from '../hooks/now'
import { baseOf, nameOf, numbers, placeOf, ring, stateOf, titleOf } from '../hooks/sql'

const pane = {
  plugin: 'hugin-panel', component: 'Pane', requestId: 'hugin',
  props: { title: 'HUGIN', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const
const memory = { ...pane, requestId: 'pamyat' } as const
const band = { plugin: 'hugin-panel', component: 'AbovePrompt', props: { hasSurvey: false } } as const
const START = 'This session is being continued from a previous conversation.\n<system-reminder>x</system-reminder>\nSummary:\n'
const msg = (handle: string, role: 'user' | 'assistant', text: string, acts = 0) =>
  ({ handle, role, text, toolUses: Array.from({ length: acts }, (_, i) => ({ tool_use_id: `t${i}`, tool: 'Bash', input: {} })) }) as never
const before = [msg('a', 'user', 'Синий цвет'), msg('b', 'assistant', 'Правлю kapli-admin/plans.js и sw.js по № 81, версия 2.8.1', 2), msg('n', 'user', '<task-notification>x</task-notification>'), msg('c', 'user', 'Число 47'), msg('d', 'assistant', 'Готово')]
const after = [msg('s', 'user', START + '1. Просьбы: синий цвет, файл sw.js'), msg('c', 'user', 'Число 47'), msg('d', 'assistant', 'Готово')]

test('вопрос, время и метки', () => {
  expect(question('Готово.\n\n**Делаем 3?**')).toBe('Делаем 3?')
  expect(question('Готово.')).toBe('')
  expect(left(130 * 60000, 0)).toBe('сброс через 2 ч 10 мин')
  expect(left(0, 5)).toBe('')
})

test('короткая часть пересказа', () => {
  expect(shortOf('1. Код\nx\n\n## 9. Коротко для владельца\n**Делаем**\n- Мод')).toBe('**Делаем**\n- Мод')
  expect(shortOf('1. Код про «Коротко для владельца» внутри строки')).toBe('')
})

test('приложение примет тему', () => {
  expect(problems.filter(p => p.startsWith("Desktop won't paint")).length).toBe(0)
})

test('сжатие разобрано: пересказ, дословно, ушло', () => {
  const one = squeeze({ trigger: 'auto', messages: before }, { messages: after, tokensBefore: 25426, tokensAfter: 7167 }, 5)
  expect(one.summary).toBe('1. Просьбы: синий цвет, файл sw.js')
  expect(one.lost.map(x => x.w).sort()).toEqual(['2.8.1', 'plans.js', '№ 81'])
  expect(one.kept.map(m => m.t)).toEqual(['Число 47', 'Готово'])
  expect(one.gone).toEqual(['Синий цвет'])
  expect([one.goneMine, one.goneClaude, one.goneActs]).toEqual([1, 1, 2])
  expect(words(msg('z', 'user', START + 'x'))).toBe('')
})

test('панели показывают лимиты, чат, задачи, шаги и сжатие', async ($, on) => {
  const opened: string[] = []
  const filled: string[] = []
  const asked: string[] = []
  on('model.complete', () => ({ value: { isAnswered: true, text: '**Делаем**\n- Мод', usage: {} } }) as never)
  const worn: string[] = []
  let isRefused = false
  const kept: Record<string, unknown> = {}
  let isDown = false
  let isBroken = false
  const sent: string[] = []
  on('store.get', (_, e) => ({ value: kept[e.key] }) as never)
  on('store.set', (_, e) => ((kept[e.key] = e.value), { value: undefined }) as never)
  on('clock.every', () => ({ value: undefined }) as never)
  on('prompt.submit', (_, e) => (sent.push(e.text), { text: e.text }) as never)
  on('session.version', () => ({ value: { version: '2.1.358', base: '2.1.358' } }) as never)
  on('session.measure', () => ({ changed: [] }) as never)
  on('tool.call', { tool: 'TaskList' }, () => ({ result: { tasks: [{ id: '1', subject: 'Перевод', status: 'in_progress', blockedBy: [] }] } }) as never)
  on('ui.place', () => ({ value: { isPlaced: true, requestId: 'r' } }) as never)
  on('clock.after', () => ({ value: undefined }) as never)
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('ui.open', (_, e) => (opened.push(e.id), { value: { isPlaced: true } }))
  let isUp = true
  on('ui.panes', () => ({ value: isUp ? [{ id: 'hugin', title: 'x', isShown: true, isFocused: false, isPlaced: true }] : [] }) as never)
  on('ui.close', () => ((isUp = false), { value: undefined }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  on('ui.log', () => ({ value: undefined }) as never)
  on('theme.set', (_, e) => {
    if (isRefused) throw new Error('отказ')
    worn.push(JSON.stringify(e.backdrop))

    return { value: { isDrawn: true } } as never
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.root', () => ({ value: '/' }))
  on('session.messages', () => ({ value: [] }) as never)
  on('clock.now', () => ({ value: 1 }))
  on('session.usage', () => ({ value: isBroken ? { rateLimits: [{ kind: 'five_hour', used: 1 }], context: {} } : { startedAt: 0, rateLimits: [{ kind: 'five_hour', percentUsed: 42.4, resetsAt: '1970-01-01T02:10:00Z' }, { kind: 'seven_day', percentUsed: 71 }],
    context: { breakdown: { totalTokens: 278600, rawMaxTokens: 400000, isAutoCompactEnabled: true, autoCompactThreshold: 367000,
      categories: [{ id: 'messages', kind: 'used', tokens: 250000 }, { id: 'free_space', kind: 'free', tokens: 1 }] } } } }) as never)
  let app = 'idle'
  on('session.info', () => ({ value: { transcriptPath: '', state: { status: app } } }) as never)
  on('session.state', (_, e) => ({ status: e.status }) as never)
  on('turn.start', (_, e) => ({ turnId: e.turnId }) as never)
  on('process.run', (_, e) => (JSON.stringify(e).includes('checks.json') ? { value: { exitCode: 0, stderr: '', stdout: isDown ? 'null' : JSON.stringify({ at: 1, all: 18, ok: 18, bad: 0, live: false, runAt: 1, end: 'success' }) } } : JSON.stringify(e).includes('kapli-checks') ? { value: { exitCode: 0, stderr: '', stdout: JSON.stringify({ at: 1, isUp: false, isMainUp: true, isRead: false, flow: 'active', runAt: 2, run: 'success' }) } } : { value: { exitCode: isDown ? 1 : 0, stderr: '', stdout: isDown ? '' : '{"hub":102,"rules":41,"steps":[{"id":"playdev","n":8,"plan":"PlayDev","t":"Отправить","tx":"Загрузить архив","pc":false,"goal":true,"p":2,"sql":""},{"id":"modmain","n":2,"plan":"Модерация","t":"Копия","tx":"","pc":true,"goal":false,"p":4,"sql":"SQL: запустить"},{"id":"big","n":1,"plan":"Б","t":"Большое","tx":"","ai":true,"z":3,"goal":true,"p":2,"sql":""},{"id":"fast","n":3,"plan":"М","t":"Мелкое","tx":"","ai":true,"z":1,"goal":false,"p":3,"sql":""},{"id":"z0","n":1,"plan":"П","t":"Дело 0","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z1","n":1,"plan":"П","t":"Дело 1","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z2","n":1,"plan":"П","t":"Дело 2","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z3","n":1,"plan":"П","t":"Дело 3","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z4","n":1,"plan":"П","t":"Дело 4","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z5","n":1,"plan":"П","t":"Дело 5","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z6","n":1,"plan":"П","t":"Дело 6","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z7","n":1,"plan":"П","t":"Дело 7","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z8","n":1,"plan":"П","t":"Дело 8","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z9","n":1,"plan":"П","t":"Дело 9","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z10","n":1,"plan":"П","t":"Дело 10","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z11","n":1,"plan":"П","t":"Дело 11","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z12","n":1,"plan":"П","t":"Дело 12","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z13","n":1,"plan":"П","t":"Дело 13","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z14","n":1,"plan":"П","t":"Дело 14","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z15","n":1,"plan":"П","t":"Дело 15","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z16","n":1,"plan":"П","t":"Дело 16","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z17","n":1,"plan":"П","t":"Дело 17","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z18","n":1,"plan":"П","t":"Дело 18","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z19","n":1,"plan":"П","t":"Дело 19","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true}]}' } }) as never)
  on('tool.call', { tool: 'TaskCreate' }, (_, e) => ({ result: { task: { id: '1', subject: e.subject } } }))
  on('tool.call', { tool: 'TaskUpdate' }, (_, e) => ({ result: { success: true, taskId: e.taskId, updatedFields: [] } }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('prompt.fill', (_, e) => (filled.push(e.text), { value: { isFilled: true }, isFilled: true }) as never)
  on('session.compact', async (_, e) => (asked.push(e.instructions ?? ''), { messages: after, tokensBefore: 25426, tokensAfter: 7167 }) as never)

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'TaskCreate', subject: 'Перевод', description: 'x' })
  await $.tool.call({ tool: 'TaskUpdate', taskId: '1', status: 'in_progress' })
  expect(opened).toEqual(['hugin'])
  for (let i = 0; i < 400; i++) await Promise.resolve()

  for (const surface of ['desktop', 'mobile', 'terminal', 'vscode'] as const) {
    const row = await $.ui.mount({ ...band, surface } as never)
    expect(await row.find({ type: 'Text', text: /^5 часов 42%$/ })).toBeDefined()
    expect(await row.find({ type: 'Text', text: /^Неделя 71%$/ })).toBeDefined()
    expect((await row.find({ type: 'Button', key: 'chat' }))?.props).toMatchObject({ label: 'Чат 70%' })
    expect(await row.find({ type: 'Button', key: 'steps' })).toBeUndefined()
    await row.unmount()
    const ui = await $.ui.mount({ ...pane, surface })
    for (const text of [/5 часов/, /2 ч 10 мин/, /до сжатия 88,4 тыс/, /^Сейчас$/, /^Сейчас ничего не делается$/, /^Свободен$/, /^18 из 18$/, /Готово 1|в работе 1/, /102, панель/]) expect(await ui.find({ type: 'Text', text })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Что взять/ })).toBeUndefined()
    await ui.press({ key: 'tasks' })
    expect(await ui.find({ type: 'Text', text: /^Перевод$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^Свободен$/ })).toBeUndefined()
    await ui.press({ key: 'tasks' })
    await ui.unmount()
    const mem = await $.ui.mount({ ...memory, surface })
    expect(await mem.find({ type: 'Text', text: /ещё не сжимался/ })).toBeDefined()
    await mem.unmount()
  }

  const p = await $.ui.mount({ ...pane, surface: 'desktop' })
  expect(worn.map(w => JSON.parse(w).scene)).toEqual(['night'])
  expect(JSON.parse(worn[0] ?? '').glass.blur).toBe(0)
  // Отказ приложения: панель остаётся в прежних цветах, а не с тёмным текстом на тёмном.
  isRefused = true
  await p.press({ key: 'skin-calm' })
  expect((await p.find({ type: 'Button', key: 'skin-night' }))?.props).toMatchObject({ variant: 'primary' })
  isRefused = false
  await p.press({ key: 'skin-calm' })
  expect(JSON.parse(worn[1] ?? '').scene).toBe('calm')
  expect(kept.skin).toBe('calm')
  expect((await p.find({ type: 'Button', key: 'skin-calm' }))?.props).toMatchObject({ variant: 'primary' })
  expect((await p.find({ type: 'Svg' }))?.props).toMatchObject({ source: SKINS.calm.portrait })
  for (const id of ['night', 'calm'] as const) {
    const back = await $.ui.mount({ plugin: 'hugin-panel', component: 'Backdrop', requestId: 'b', props: { scene: id, plugin: 'hugin-panel' }, surface: 'desktop' } as never)
    expect((await back.find({ type: 'Svg' }))?.props).toMatchObject({ source: SKINS[id].docked })
    await back.unmount()
  }
  await p.press({ key: 'main' })
  expect(await p.find({ type: 'Text', text: /получила ответ. Она только спрашивает/ })).toBeDefined()
  await p.unmount()
  // Перемена не от нажатия: открытая панель перерисуется позже, поэтому смотрим на новую.
  const isSeen = async (text: RegExp) => {
    const one = await $.ui.mount({ ...pane, surface: 'desktop' })
    const is = !!(await one.find({ type: 'Text', text }))
    await one.unmount()

    return is
  }
  // Идёт ответ: видна задача и метка, потом вопрос из ответа, и ничего не «идёт».
  app = 'busy'
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  expect(await isSeen(/^Задача № 1, всего меньше минуты$/)).toBe(true)
  expect(await isSeen(/^В работе$/)).toBe(true)
  await $.turn.complete({ answer: 'Готово. Делаем дальше?', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' } as never)
  app = 'idle'
  await $.session.state({ status: 'idle' } as never)
  expect(await isSeen(/^Готово. Делаем дальше\?$/)).toBe(true)
  expect(await isSeen(/^Ждёт тебя$/)).toBe(true)
  expect(await isSeen(/^В работе$/)).toBe(false)
  // Путь появляется только из задач чата.
  expect(await isSeen(/^Путь до/)).toBe(false)
  await $.tool.call({ tool: 'TaskUpdate', taskId: '1', subject: '2.10.0, шаг 1, Состав: двенадцать разделов' })
  expect(await isSeen(/^Путь до 2\.10\.0$/)).toBe(true)
  await $.prompt.submit({ text: 'да', origin: { kind: 'composer' } } as never)

  await $.session.compact({ trigger: 'auto', instructions: 'план', messages: before } as never)
  expect(await isSeen(/^Чат сжимается$/)).toBe(false)
  expect(asked[0]).toContain('план')
  expect(asked[0]).toContain('по-русски')

  const mem = await $.ui.mount({ ...memory, surface: 'desktop' })
  expect(await mem.find({ type: 'Markdown' })).toBeUndefined()
  await mem.press({ key: 'brief' })
  for (let i = 0; i < 40 && !(await mem.find({ type: 'Markdown' })); i++) await Promise.resolve()
  expect((await mem.find({ type: 'Markdown' }))?.props).toMatchObject({ text: '**Делаем**\n- Мод' })
  await mem.press({ key: 'part-full' })
  expect((await mem.find({ type: 'Markdown' }))?.props).toMatchObject({ text: '1. Просьбы: синий цвет, файл sw.js' })
  await mem.press({ key: 'part-lost' })
  expect(await mem.find({ type: 'Text', text: /plans\.js/ })).toBeDefined()
  await mem.press({ key: 'back-0' })
  expect(filled[0]).toContain('Напоминаю про')
  await mem.press({ key: 'part-gone' })
  expect(await mem.find({ type: 'Text', text: /Синий цвет/ })).toBeDefined()
  await mem.unmount()
  for (const surface of ['desktop', 'mobile'] as const) {
    const at = await $.ui.mount({ plugin: 'hugin-panel', component: 'Placed', requestId: 'r', props: { id: 'squeeze-1', plugin: 'hugin-panel' }, surface } as never)
    expect(await at.find({ type: 'Text', text: /Здесь чат сжался: было 25,4 тыс\., стало 7,2 тыс/ })).toBeDefined()
    expect(await at.find({ type: 'Text', text: /Не нашлось в пересказе/ })).toBeDefined()
    await at.unmount()
  }

  isDown = true
  await $.turn.complete({ answer: 'Готово.', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as never)
  const old = await $.ui.mount({ ...pane, surface: 'desktop' })
  for (let i = 0; i < 40 && !(await old.find({ type: 'Text', text: /Не читается: HUGIN ID/ })); i++) await Promise.resolve()
  // Честный отказ: прошлого списка нет, счётчик не ноль, базы без ответа не зелёные.
  expect(await old.find({ type: 'Text', text: /Не читается: HUGIN ID/ })).toBeDefined()
  expect(await old.find({ type: 'Text', text: /^18 из 18$/ })).toBeUndefined()
  expect(await old.find({ type: 'Text', text: /^Нет данных$/ })).toBeDefined()
  isBroken = true
  await $.session.measure({} as never)
  expect(await old.find({ type: 'Text', text: /^Лимиты$/ })).toBeDefined()
  expect(await old.find({ type: 'Text', text: /^не прочитались$/ })).toBeDefined()
  expect(await old.find({ type: 'Text', text: /^42%$/ })).toBeUndefined()
  sent.length = 0
  await old.press({ key: 'proverka' })
  for (let i = 0; i < 200 && !sent.length; i++) await Promise.resolve()
  expect(sent[0]).toContain('Не получают: лимиты (приложение отдаёт их в другом виде)')
  expect(sent[0]).toContain('gates.mjs')
  isBroken = false
  await $.session.measure({} as never)
  expect(await old.find({ type: 'Text', text: /^42%$/ })).toBeDefined()
  await old.unmount()
  await $.command.run({ command: 'panel', args: '' } as never)
  const back = await $.ui.mount({ plugin: 'hugin-panel', component: 'Backdrop', requestId: 'b', props: { scene: 'calm', plugin: 'hugin-panel' }, surface: 'desktop' } as never)
  expect((await back.find({ type: 'Svg' }))?.props).toMatchObject({ source: SKINS.calm.scene })
  await back.unmount()
  const row = await $.ui.mount({ ...band, surface: 'desktop' } as never)
  const was = opened.length
  await row.press({ key: 'panel' })
  expect(opened.slice(was)).toEqual(['hugin'])
  await row.unmount()
})

test('совет по лимиту', () => {
  const l = (pct: number, at = 0, week = 41) => [{ kind: 'five_hour', pct, at }, { kind: 'seven_day', pct: week, at: 0 }]
  expect(advice(l(4), 0)).toBe('На 5 часов осталось 96%. Прикидка: лимита должно хватить и на большое дело.')
  expect(advice(l(4), 0, [1, 0, 3])).toContain('осталось 96%. Последние 3 ответа здесь потратили 4%.')
  expect(advice(l(4), 0, [0, 0, 0, 0, 0])).toContain('Последние 5 ответов здесь потратили меньше 1%')
  expect(advice(l(89, 53 * 60000), 0)).toBe('На 5 часов осталось 11%. Прикидка: лимита хватит только на быстрое дело. Сброс через 53 мин, большое лучше начать после него.')
  expect(advice(l(3, 0, 94), 0)).toContain('На неделю осталось 6%')
  expect(advice(l(99, 5), 10)).toBe('Лимит сбросился. Новая цифра придёт с ответом Claude.')
  expect(advice(l(4), 3 * 3600000, [], null, 1)).toContain('назад')
  expect(advice(l(4), 0, [], { left: 40, max: 400 })).toContain('скоро сожмётся')
  expect(fits(2, 14)).toBe(false)
  expect(fits(2, 15)).toBe(true)
})

test('база: ответ, сбой, сон, расписание', () => {
  const day = 864e5, now = 100 * day
  const b = { at: now - day, isUp: true, isRead: true, flow: 'active', runAt: now - day - 9, run: 'success' }
  expect(verdict(b, now).word).toBe('Отвечает')
  expect(verdict({ ...b, isRead: false }, now).why).toContain('059')
  expect(verdict({ ...b, isUp: false }, now).word).toBe('База не отвечает')
  expect(verdict({ ...b, isUp: false }, now).steps[1]).toContain('Resume project')
  expect(verdict({ ...b, at: now - 4.9 * day }, now).k).toBe('good')
  expect(verdict({ ...b, at: now - 6 * day }, now).word).toBe('Нет проверки 6 дн')
  expect(verdict({ ...b, run: 'failure', runAt: now }, now).word).toBe('Проверка не удалась')
  expect(verdict({ ...b, flow: 'disabled_inactivity' }, now).why).toContain('60 дней')
  expect(verdict({ ...b, at: 0 }, now).k).toBe('dim')
  expect(verdict({ ...b, isMainUp: true, isUp: false }, now, true).word).toBe('Отвечает')
  expect(verdict({ ...b, isMainUp: false }, now, true).why).toContain('Срочно')
  expect(verdict({ ...b, isMainUp: false }, now).k).toBe('good')
  expect(since(now - 2 * 36e5, now)).toBe('проверена 2 ч назад')
})

test('задача с SQL: номера, база, место и метки', () => {
  const t = '050 и 051, тестовая база → Обновления: «Защита аккаунта», шаг 5'
  expect(numbers(t)).toEqual(['050', '051'])
  expect(numbers('060, 12, 21, 039, 040, тестовая база → x')).toEqual(['060', '12', '21', '039', '040'])
  expect(numbers('2026 год')).toEqual([])
  expect(numbers('Перевод 048')).toEqual([])
  expect(baseOf(t)).toBe('test')
  expect(baseOf('055, основная база')).toBe('main')
  expect(placeOf(t)).toBe('Защита аккаунта')
  expect(nameOf('048, уборка, тестовая база → Планы: «У»', [])).toBe('048, уборка')
  expect(nameOf('Перевести новость', [])).toBe('Перевести новость')
  const list = [{ id: '1', t: '054, чат, тестовая база', st: 'completed' }, { id: '2', t: '048, тестовая база', st: 'in_progress' }, { id: '3', t: '049, тестовая база', st: 'pending' }] as const
  expect(titleOf([...list])).toBe('SQL: тестовая база')
  expect(countOf([...list])).toBe('Готово 1, в работе 1, осталось 1')
  expect(stateOf({ ...list[1], isBad: true })).toBe('bad')
  expect(countOf([list[0], { ...list[1], isBad: true }])).toBe('Готово 1, с ошибкой 1')
  expect(ring([...list], { green: 'g', yellow: 'y', red: 'r', gray: 'x', text: 't' }).match(/stroke="[gyr]"/g)).toEqual(['stroke="g"', 'stroke="y"'])
})

test('нет данных: пусто и причина, а не ноль и не прошлое', () => {
  expect(limitsOf([], false)).toEqual({ got: [], why: WAIT })
  expect(limitsOf([], true).why).toContain('не отдаёт')
  for (const bad of [undefined, {}, [{ kind: 'five_hour' }], [{ kind: 'other', percentUsed: 3 }], [{ kind: 'five_hour', percentUsed: NaN }]]) expect(limitsOf(bad, true).why).not.toBe('')
  expect(limitsOf([{ kind: 'five_hour', percentUsed: 0 }], true)).toEqual({ got: [{ kind: 'five_hour', pct: 0, at: 0 }], why: '' })
  for (const bad of [undefined, {}, { totalTokens: 5, rawMaxTokens: 0, categories: [] }, { totalTokens: 'x', rawMaxTokens: 9, categories: [] }]) expect(chatFrom(bad, []).got).toBe(null)
  for (const bad of [undefined, { hub: 0, steps: [] }, { hub: 5 }, { hub: 5, steps: [{ id: 'a', t: 'undefined', p: 1 }] }]) expect(stepsFrom(bad).got).toBe(null)
  expect(stepsFrom({ hub: 5, steps: [], rules: 41 }).got?.rules).toBe(41)
})

test('задачи сверены со списком приложения', () => {
  const own = [{ id: '1', t: 'А', st: 'in_progress', isBad: true }, { id: '2', t: 'Б', st: 'pending' }, { id: '3', t: 'В', st: 'completed' }] as never
  const app = tasksFrom({ tasks: [{ id: '1', subject: 'А2', status: 'completed' }, { id: '4', subject: 'Г', status: 'pending' }, { id: '5', subject: 'Д', status: 'completed' }] }).got ?? []
  expect(merge(own, app).map(t => `${t.id}${t.t}${t.st}`)).toEqual(['1А2completed', '3Вcompleted', '4Гpending'])
  expect(tasksFrom({ tasks: [{ id: '1', subject: 'А', status: 'done' }] }).got).toBe(null)
  expect(tasksFrom(undefined).why).not.toBe('')
})

test('после обновления Claude Code', () => {
  expect(isNewer('2.1.358', '2.1.358')).toBe(false)
  expect(isNewer('2.1.42', '2.1.358')).toBe(false)
  expect(isNewer('2.2.0', '2.1.358')).toBe(true)
  const ok = Object.fromEntries(Object.keys(BLOCKS).map(id => [id, '']))
  expect(tell({ cc: '2.1.358', passed: '', blocks: ok })).toBe('')
  expect(tell({ cc: '9.0.0', passed: '', blocks: ok })).toContain('Нажми «Проверка»')
  expect(tell({ cc: '9.0.0', passed: '9.0.0', blocks: ok })).toBe('')
  expect(tell({ cc: '9.0.0', passed: '9.0.0', blocks: { ...ok, base: 'x' } })).toContain('Не читается: базы')
  expect(tell({ cc: '', passed: '', blocks: { limits: WAIT } })).toBe('')
  expect(report({ cc: '', passed: '', blocks: {} }, '1', 'x')).toContain('ни одна часть')
})

test('сводка: только то, что известно', () => {
  const M = 60000, now = 1000 * M
  const list = [{ id: '38', t: '2.10.0, шаг 4, Сборка: черновик → Обновления: «Итог»', st: 'in_progress', at: now - 6 * M }] as never
  const run = { st: 'busy', from: now - 20 * M, end: 0, how: '', pack: 0, packs: [] as [number, number][] } as const
  // Время берётся от задачи, если она начата в этом ответе, иначе от начала ответа.
  expect(nowRow(run, list, '', now)).toMatchObject({ name: 'Сборка: черновик', note: 'Задача № 38: 6 мин, всего 20 мин', word: 'В работе' })
  expect(nowRow({ ...run, from: now - 2 * M }, list, '', now).note).toBe('Задача № 38, всего 2 мин')
  expect(nowRow({ ...run, from: 0 }, list, '', now).note).toContain('не видно')
  expect(nowRow(run, [], '', now).name).toBe('Claude отвечает')
  expect(nowRow({ ...run, from: 0, end: now - 9 * M }, list, '', now).name).toBe('Фоновая работа')
  // Сжатие: своя строка, а его минуты из времени работы вычитаются.
  expect(nowRow({ ...run, pack: now - 2 * M }, list, '', now)).toMatchObject({ name: 'Чат сжимается', note: 'идёт 2 мин, работа на паузе', word: 'Сжатие' })
  expect(nowRow({ ...run, pack: now - 20 * M }, list, '', now).word).toBe('В работе')
  expect(nowRow({ ...run, packs: [[now - 5 * M, 2 * M]] }, list, '', now).note).toBe('Задача № 38: 4 мин, всего 18 мин')
  expect(nowRow({ ...run, packs: [[now - 9 * M, 2 * M]] }, list, '', now).note).toBe('Задача № 38: 6 мин, всего 18 мин')
  expect(nowRow({ ...run, st: 'waiting' }, list, '', now).word).toBe('Ждёт тебя')
  const idle = { st: 'idle', from: 0, end: now - 4 * M, how: 'answer', pack: 0, packs: [] as [number, number][] } as const
  expect(nowRow(idle, list, 'Делать?', now)).toMatchObject({ name: 'Делать?', note: 'Ответ готов 4 мин назад', word: 'Ждёт тебя' })
  expect(nowRow(idle, list, '', now).word).toBe('Готово')
  expect(nowRow({ ...idle, how: 'aborted' }, list, '', now).word).toBe('Остановлен')
  expect(nowRow({ ...idle, how: 'error' }, list, '', now).k).toBe('bad')
  expect(nowRow({ st: '', from: 0, end: 0, how: '', pack: 0, packs: [] }, list, '', now).word).toBe('Нет данных')
  const c = { at: now - 65 * M, all: 18, ok: 18, bad: 0, live: false, runAt: now - 70 * M, end: 'success' }
  expect(checksRow(c, now)).toMatchObject({ note: '1 ч 5 мин назад', word: '18 из 18', k: 'good' })
  expect(checksRow({ ...c, ok: 16, bad: 2 }, now)).toMatchObject({ word: 'Красных 2', k: 'bad' })
  expect(checksRow({ ...c, ok: 17 }, now).k).toBe('warn')
  expect(checksRow({ ...c, live: true, runAt: now - 3 * M }, now)).toMatchObject({ note: 'Идут 3 мин, прошлый итог 18 из 18', word: 'Идут' })
  expect(checksRow({ ...c, runAt: now, end: 'cancelled' }, now).word).toBe('Не закончились')
  expect(checksRow(null, now).word).toBe('Нет данных')
  for (const bad of [null, {}, { ...c, at: 0 }, { ...c, all: 0 }, { ...c, ok: 'x' }]) expect(checksFrom(bad)).toBe(null)
  expect(span(0, now)).toBe('')
})

test('путь до выпуска из задач', () => {
  const t = (id: string, s: string, st: string) => ({ id, t: s, st })
  const list = [t('3', '2.10.0, шаг 3, Новость: текст', 'pending'), t('1', '2.10.0, шаг 1, Состав: 12 разделов', 'completed'), t('2', '2.10.0, шаг 2, Проверка, ты: разделы', 'pending'), t('4', '2.10.0, шаг 4, Сборка: x', 'in_progress'), t('9', 'Перевод', 'pending'), t('8', '2.9.0, шаг 1, Состав: x', 'completed')] as never
  expect(route(list)?.stages.map(x => `${x.name} ${x.k}`)).toEqual(['Состав done', 'Проверка you', 'Новость next', 'Сборка work'])
  expect([route(list)?.ver, route(list)?.done]).toEqual(['2.10.0', 1])
  expect(route([t('8', '2.9.0, шаг 1, Состав: x', 'completed')] as never)).toBe(null)
  expect(titleIn(t('2', '2.10.0, шаг 2, Проверка, ты: разделы → Обновления: «Итог»', 'pending') as never)).toBe('Проверка: разделы')
  expect(merge([], list).map(x => x.id)).toEqual(['3', '1', '2', '4', '9'])
})
