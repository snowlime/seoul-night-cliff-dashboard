import type { QuadrantCode } from './types'

export interface QuadrantMeta {
  code: QuadrantCode
  label: string
  shortLabel: string
  /** Calm, eye-friendly color for light mode */
  color: string
  /** Slightly lifted tone for dark mode */
  darkColor: string
  /** Soft pastel map polygon fill color (light mode) */
  mapLight: string
  /** Muted map polygon fill color (dark mode) */
  mapDark: string
  bgLight: string
  bgDark: string
  borderLight: string
  borderDark: string
  /** Plain one-line description (no jargon) */
  summary: string
  /** Short axis meaning for quadrant chart */
  axisHint: string
}

export const QUADRANT_META: Record<QuadrantCode, QuadrantMeta> = {
  Q2: {
    code: 'Q2',
    label: '심야 매출 부족',
    shortLabel: '심야 매출 부족',
    color: '#c44b41',
    darkColor: '#e07268',
    mapLight: '#e6948c',
    mapDark: '#a6544d',
    bgLight: '#fdf3f2',
    bgDark: 'rgba(224, 114, 104, 0.14)',
    borderLight: '#f3ccc8',
    borderDark: 'rgba(224, 114, 104, 0.35)',
    summary: '방문 수요는 많은데 밤 11시 이후 매출이 크게 빠지는 동네',
    axisHint: '예상↑ · 실제↓',
  },
  Q1: {
    code: 'Q1',
    label: '심야 활성 상권',
    shortLabel: '심야 활성 상권',
    color: '#2e6db4',
    darkColor: '#629bd9',
    mapLight: '#8bb3dc',
    mapDark: '#3f6a96',
    bgLight: '#eff5fc',
    bgDark: 'rgba(98, 155, 217, 0.14)',
    borderLight: '#c8ddf2',
    borderDark: 'rgba(98, 155, 217, 0.35)',
    summary: '방문 수요가 많고 자정 이후에도 매출이 꾸준한 동네',
    axisHint: '예상↑ · 실제↑',
  },
  Q4: {
    code: 'Q4',
    label: '기대 이상 상권',
    shortLabel: '기대 이상 상권',
    color: '#2a8563',
    darkColor: '#52b590',
    mapLight: '#83c2a9',
    mapDark: '#38755e',
    bgLight: '#eef7f3',
    bgDark: 'rgba(82, 181, 144, 0.14)',
    borderLight: '#c0e2d4',
    borderDark: 'rgba(82, 181, 144, 0.35)',
    summary: '동네 규모나 예상보다 밤 매출이 더 높게 나오는 동네',
    axisHint: '예상↓ · 실제↑',
  },
  Q3: {
    code: 'Q3',
    label: '야간 한산 지역',
    shortLabel: '야간 한산 지역',
    color: '#64748b',
    darkColor: '#8b9ab0',
    mapLight: '#e0e5ec',
    mapDark: '#262c38',
    bgLight: '#f1f5f9',
    bgDark: 'rgba(148, 163, 184, 0.12)',
    borderLight: '#dbe3ec',
    borderDark: 'rgba(148, 163, 184, 0.25)',
    summary: '주거지 위주로 밤 시간대 상권 활동이 적은 동네',
    axisHint: '예상↓ · 실제↓',
  },
}

export const QUADRANT_ORDER: QuadrantCode[] = ['Q2', 'Q1', 'Q4', 'Q3']

export const HOUR_LABELS = [
  '18시',
  '19시',
  '20시',
  '21시',
  '22시',
  '23시',
  '00시',
  '01시',
  '02시',
  '03시',
]

/** High-contrast complementary route palette (Amber Gold vs Vivid Violet) */
export const ROUTE_CURRENT_LIGHT = '#d97706'
export const ROUTE_CURRENT_DARK = '#fbbf24'
export const ROUTE_PROPOSED_LIGHT = '#7c3aed'
export const ROUTE_PROPOSED_DARK = '#c084fc'

export const SEOUL_CENTER: [number, number] = [126.986, 37.551]
export const SEOUL_DEFAULT_ZOOM = 10.62
