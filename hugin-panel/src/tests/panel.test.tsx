import { expect, test } from 'claude-code/testing'

import { advice, fits, usual } from '../hooks/budget'
import { SKINS, problems } from '../hooks/look'
import { shortOf, squeeze, words } from '../hooks/memory'
import { since, verdict } from '../hooks/base'
import { BLOCKS, WAIT, chatFrom, isNewer, limitsOf, merge, report, stepsFrom, tasksFrom, tell } from '../hooks/health'
import { countOf, left, mark, question, takenKey } from '../hooks/register'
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
  expect(mark({ p: 4, goal: true })[0]).toBe('Сейчас')
  expect(mark({ p: 3, goal: true })[0]).toBe('Держит цель')
  expect(mark({ p: 3, goal: false })[0]).toBe('Важное')
  expect(mark({ p: 2, goal: false })[0]).toBe('')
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
  on('process.run', (_, e) => (JSON.stringify(e).includes('kapli-checks') ? { value: { exitCode: 0, stderr: '', stdout: JSON.stringify({ at: 1, isUp: false, isMainUp: true, isRead: false, flow: 'active', runAt: 2, run: 'success' }) } } : { value: { exitCode: isDown ? 1 : 0, stderr: '', stdout: isDown ? '' : '{"hub":102,"rules":41,"steps":[{"id":"playdev","n":8,"plan":"PlayDev","t":"Отправить","tx":"Загрузить архив","pc":false,"goal":true,"p":2,"sql":""},{"id":"modmain","n":2,"plan":"Модерация","t":"Копия","tx":"","pc":true,"goal":false,"p":4,"sql":"SQL: запустить"},{"id":"big","n":1,"plan":"Б","t":"Большое","tx":"","ai":true,"z":3,"goal":true,"p":2,"sql":""},{"id":"fast","n":3,"plan":"М","t":"Мелкое","tx":"","ai":true,"z":1,"goal":false,"p":3,"sql":""},{"id":"z0","n":1,"plan":"П","t":"Дело 0","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z1","n":1,"plan":"П","t":"Дело 1","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z2","n":1,"plan":"П","t":"Дело 2","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z3","n":1,"plan":"П","t":"Дело 3","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z4","n":1,"plan":"П","t":"Дело 4","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z5","n":1,"plan":"П","t":"Дело 5","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z6","n":1,"plan":"П","t":"Дело 6","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z7","n":1,"plan":"П","t":"Дело 7","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z8","n":1,"plan":"П","t":"Дело 8","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z9","n":1,"plan":"П","t":"Дело 9","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z10","n":1,"plan":"П","t":"Дело 10","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z11","n":1,"plan":"П","t":"Дело 11","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z12","n":1,"plan":"П","t":"Дело 12","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z13","n":1,"plan":"П","t":"Дело 13","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z14","n":1,"plan":"П","t":"Дело 14","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z15","n":1,"plan":"П","t":"Дело 15","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z16","n":1,"plan":"П","t":"Дело 16","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z17","n":1,"plan":"П","t":"Дело 17","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z18","n":1,"plan":"П","t":"Дело 18","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true},{"id":"z19","n":1,"plan":"П","t":"Дело 19","tx":"","ai":false,"pc":false,"z":1,"goal":false,"p":1,"sql":"","isLater":true}]}' } }) as never)
  on('tool.call', { tool: 'TaskCreate' }, (_, e) => ({ result: { task: { id: '1', subject: e.subject } } }))
  on('tool.call', { tool: 'TaskUpdate' }, (_, e) => ({ result: { success: true, taskId: e.taskId, updatedFields: [] } }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('prompt.fill', (_, e) => (filled.push(e.text), { value: { isFilled: true }, isFilled: true }) as never)
  on('session.compact', (_, e) => (asked.push(e.instructions ?? ''), { messages: after, tokensBefore: 25426, tokensAfter: 7167 }) as never)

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
    expect((await row.find({ type: 'Button', key: 'steps' }))?.props).toMatchObject({ label: 'Ждёт тебя: 1, за ПК: 1' })
    await row.unmount()
    const ui = await $.ui.mount({ ...pane, surface })
    for (const text of [/5 часов/, /2 ч 10 мин/, /до сжатия 88,4 тыс/, /^Перевод$/, /^В работе$/, /Готово 1|в работе 1/, /102, панель/]) expect(await ui.find({ type: 'Text', text })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'step-modmain-2' })).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /Держит цель/ })).toBeUndefined()
    await ui.press({ key: 'tasks' })
    expect(await ui.find({ type: 'Text', text: /Держит цель/ })).toBeDefined()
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
  await p.press({ key: 'tab-me' })
  await p.press({ key: 'step-playdev-8' })
  expect(await p.find({ type: 'Text', text: /Загрузить архив/ })).toBeDefined()
  expect((await p.find({ type: 'Link', text: /Открыть в HUGIN ID/ }))?.props).toMatchObject({ href: 'https://david0011115.github.io/qr-catalog-template/kapli-admin/plans.html#p-playdev' })
  await p.press({ key: 'talk-playdev-8' })
  expect(filled[0]).toContain('«Отправить»')
  expect(await p.find({ type: 'Text', text: /: лимита (хватит|мало)$/ })).toBeUndefined()
  expect(await p.find({ type: 'Text', text: /Делаешь ты, лимит не тратится/ })).toBeDefined()
  await p.press({ key: 'tab-pc' })
  expect(await p.find({ type: 'Text', text: /Делаешь ты за компьютером, лимит не тратится/ })).toBeDefined()
  expect(await p.find({ type: 'Button', key: 'step-modmain-2' })).toBeDefined()
  expect(await p.find({ type: 'Text', text: /Сейчас/ })).toBeDefined()
  expect(await p.find({ type: 'Text', text: /^SQL$/ })).toBeDefined()
  await p.press({ key: 'tab-ai' })
  expect(await p.find({ type: 'Text', text: /: лимита хватит$/ })).toBeDefined()
  expect(await p.find({ type: 'Text', text: /: лимита мало$/ })).toBeDefined()
  await p.press({ key: 'step-fast-3' })
  await p.press({ key: 'give-fast-3' })
  const order = filled.pop() ?? ''
  expect(takenKey(order)).toBe('fast-3')
  await $.prompt.submit({ text: order, origin: { kind: 'composer' } } as never)
  expect(await p.find({ type: 'Text', text: /В чате/ })).toBeDefined()
  await p.press({ key: 'tab-later' })
  expect(await p.find({ type: 'Button', key: 'step-z0-1' })).toBeDefined()
  expect(await p.find({ type: 'Button', key: 'step-z19-1' })).toBeUndefined()
  await p.press({ key: 'page-back' })
  await p.press({ key: 'step-z19-1' })
  await p.press({ key: 'take-z19-1' })
  expect(takenKey(filled.pop() ?? '')).toBe('z19-1')
  await p.press({ key: 'tab-pc' })
  await p.unmount()

  await $.session.compact({ trigger: 'auto', instructions: 'план', messages: before } as never)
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
  expect(filled[1]).toContain('Напоминаю про')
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
  for (let i = 0; i < 40 && !(await old.find({ type: 'Text', text: /Не читается: дела/ })); i++) await Promise.resolve()
  // Честный отказ: прошлого списка нет, счётчик не ноль, базы без ответа не зелёные.
  expect(await old.find({ type: 'Text', text: /Не читается: дела из HUGIN ID/ })).toBeDefined()
  expect(await old.find({ type: 'Button', key: 'step-modmain-2' })).toBeUndefined()
  expect((await old.find({ type: 'Button', key: 'tab-me' }))?.props).toMatchObject({ label: 'Мне —' })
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
  expect(advice(l(4), 0, 4)).toContain('осталось 96%, это примерно 24 таких ответа, как в этом чате')
  expect(advice(l(4), 0, 1)).toContain('больше 50')
  expect(advice(l(97), 0, 4)).toContain('может не хватить')
  expect(advice(l(89, 53 * 60000), 0)).toBe('На 5 часов осталось 11%. Прикидка: лимита хватит только на быстрое дело. Сброс через 53 мин, большое лучше начать после него.')
  expect(advice(l(3, 0, 94), 0)).toContain('На неделю осталось 6%')
  expect(advice(l(99, 5), 10)).toBe('Лимит сбросился. Новая цифра придёт с ответом Claude.')
  expect(advice(l(4), 3 * 3600000, 0, null, 1)).toContain('назад')
  expect(advice(l(4), 0, 0, { left: 40, max: 400 })).toContain('скоро сожмётся')
  expect(fits(2, 29)).toBe(false)
  expect(usual([1, 2])).toBe(0)
  expect(usual([0, 1, 2])).toBe(1)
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
  expect(ring([...list], { green: 'g', yellow: 'y', red: 'r', gray: 'x' }).match(/stroke="[gyr]"/g)).toEqual(['stroke="g"', 'stroke="y"'])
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
