import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { logo, portrait, scene } from './raven'

export type SkinId = 'night' | 'calm'

/** Свои цвета панели: приложение даёт их моду только для своих кнопок и текста. */
export type Skin = {
  look: ThemeSetArgs
  scene: string
  docked: string
  portrait: string
  logo: string
  green: string
  yellow: string
  red: string
  blue: string
  gray: string
  ink: string
  bar: string
  plate: string
  soft: string
  faint: string
  violet: string
  clay: string
  /** Второстепенный текст бледнее основного; на светлом фоне так его трудно читать */
  isDim: boolean
  /** Плотность обычного текста панели; нет: как у приложения */
  weight?: 'medium'
}

// Ночь ворона: тёмная, цвета логотипа HUGIN ID.
const night = makeColors({
  label: 'HUGIN: ночь ворона',
  only: 'dark',
  roles: { accent: '#dcb27c', danger: '#e08f80', success: '#8fb3a0', warning: '#e3bd77', pro: '#a99bc4' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#191620',
        'surface-1': '#1d1a25',
        'surface-2': '#211e2a',
        'surface-3': '#262230',
        'text-primary': '#f3ebdf',
        'text-secondary': '#d3c9bf',
        'text-muted': '#b5aba6',
      },
    },
  },
})

// Бежевая: светлая тема HUGIN ID.
const calm = makeColors({
  label: 'HUGIN: бежевая',
  only: 'light',
  roles: { accent: '#a5523a', danger: '#b3261e', success: '#2c6b4f', warning: '#7d5506', pro: '#6d4f94' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e4d8c4',
        'surface-1': '#e8ddca',
        'surface-2': '#ebe1d0',
        'surface-3': '#ebe1d0',
        'text-primary': '#120c07',
        'text-secondary': '#241a11',
        'text-muted': '#3a2c1f',
      },
    },
  },
})

// Без размытия: по умолчанию приложение мажет фон под чатом и панелью.
const glass = { blur: 0, opacity: 0.2 }

const night3 = ['#f8ecda', '#dcb27c', '#2fb3a4'] as const
const night4 = ['#2c2836', '#191620', '#13111a', ...night3, 0.15] as const
const calm3 = ['#a5523a', '#b98a4a', '#1f6d64'] as const
const calm4 = ['#e4d8c4', '#e4d8c4', '#dfd2bc', ...calm3, 0.06] as const

// Чат в бежевой: простой шрифт без засечек, плотнее и чуть крупнее. Выбор владельца, вариант В.
const plain: ThemeSetArgs['style'] = {
  Text: { fontFamily: ['sans'], fontWeight: 'medium', fontSize: 17, lineHeight: 27 },
  Heading: { fontFamily: ['sans'] },
}

export const problems = [...night.problems, ...calm.problems]

export const SKINS: Record<SkinId, Skin> = {
  night: {
    look: { colors: night.theme, overrideColorScheme: 'dark', backdrop: { scene: 'night', glass } },
    scene: scene(...night4, false),
    docked: scene(...night4, true),
    portrait: portrait(...night3, 0.16),
    logo: logo(...night3),
    green: '#8fb3a0', yellow: '#e3bd77', red: '#e08f80', blue: '#8fb0d4', gray: '#b5aba6', ink: '#241c12',
    bar: '#dcb27c', plate: '#38301f', soft: '#a08a5c', faint: '#645c70', violet: '#a99bc4', clay: '#c98a6b', isDim: true,
  },
  calm: {
    look: { colors: { ...calm.theme, id: 'mod-theme-calm' }, overrideColorScheme: 'light', backdrop: { scene: 'calm', glass }, style: plain },
    scene: scene(...calm4, false),
    docked: scene(...calm4, true),
    portrait: portrait(...calm3, 0.06),
    logo: logo(...calm3),
    green: '#1d5a3f', yellow: '#6a4600', red: '#a01c15', blue: '#1d4a78', gray: '#2f2318', ink: '#fff8ea',
    bar: '#a5523a', plate: '#f3e2b8', soft: '#a98a55', faint: '#cbb595', violet: '#6d4f94', clay: '#a5523a', isDim: false, weight: 'medium',
  },
}
