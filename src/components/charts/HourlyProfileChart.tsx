import { useMemo } from 'react'
import { HOUR_LABELS, QUADRANT_META } from '../../constants'
import type { DongMetrics } from '../../types'
import { EChartBox } from './EChartBox'

interface HourlyProfileChartProps {
  dong: DongMetrics
  q1AverageProfile: number[]
  theme: 'light' | 'dark'
  heightClass?: string
}

export function HourlyProfileChart({
  dong,
  q1AverageProfile,
  theme,
  heightClass = 'h-[150px]',
}: HourlyProfileChartProps) {
  const isDark = theme === 'dark'
  const meta = QUADRANT_META[dong.quadrant]
  const qColor = isDark ? meta.darkColor : meta.color
  const textMain = isDark ? '#e2e8f0' : '#0f172a'
  const textMuted = isDark ? '#94a3b8' : '#64748b'
  const splitLine = isDark ? 'rgba(255,255,255,0.06)' : '#eef2f6'

  const option = useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
        borderWidth: 1,
        textStyle: { color: textMain, fontSize: 11.5, fontFamily: 'Pretendard, sans-serif' },
      },
      grid: { top: 18, right: 12, bottom: 24, left: 34 },
      xAxis: {
        type: 'category',
        data: HOUR_LABELS,
        axisLine: { lineStyle: { color: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' } },
        axisTick: { show: false },
        axisLabel: { color: textMuted, fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 120,
        interval: 30,
        splitLine: { lineStyle: { color: splitLine } },
        axisLabel: { color: textMuted, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' },
      },
      series: [
        {
          name: '심야 활성 상권 평균',
          type: 'line',
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: isDark ? '#5d96d6' : '#6b9cd4', type: 'dashed' },
          data: q1AverageProfile,
        },
        {
          name: dong.adm_nm,
          type: 'line',
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 2.4, color: qColor },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: `${qColor}28` },
                { offset: 1, color: `${qColor}02` },
              ],
            },
          },
          markArea: {
            silent: true,
            itemStyle: { color: isDark ? 'rgba(224,108,98,0.08)' : 'rgba(201,74,63,0.06)' },
            data: [[{ xAxis: '23시' }, { xAxis: '01시' }]],
            label: {
              show: true,
              position: 'insideTop',
              formatter: '막차 시간',
              color: isDark ? '#e06c62' : '#c94a3f',
              fontSize: 9.5,
              offset: [0, 3],
            },
          },
          data: dong.hourlyProfile,
        },
      ],
    }),
    [dong, q1AverageProfile, isDark, qColor, textMain, textMuted, splitLine]
  )

  return <EChartBox option={option} className={`w-full ${heightClass}`} />
}
