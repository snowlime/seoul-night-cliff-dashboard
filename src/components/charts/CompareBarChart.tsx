import { useMemo } from 'react'
import { QUADRANT_META } from '../../constants'
import type { DongMetrics } from '../../types'
import { EChartBox } from './EChartBox'

interface CompareBarChartProps {
  dong: DongMetrics
  guAverageActual: number
  guAverageExpected: number
  theme: 'light' | 'dark'
  heightClass?: string
}

export function CompareBarChart({
  dong,
  guAverageActual,
  guAverageExpected,
  theme,
  heightClass = 'h-[136px]',
}: CompareBarChartProps) {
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
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
        borderWidth: 1,
        textStyle: { color: textMain, fontSize: 12, fontFamily: 'Pretendard, sans-serif' },
        valueFormatter: (v: number) => `${v.toFixed(1)}억`,
      },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 8,
        textStyle: { color: textMuted, fontSize: 11 },
      },
      grid: { top: 26, right: 38, bottom: 18, left: 68 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitLine } },
        axisLabel: { color: textMuted, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' },
      },
      yAxis: {
        type: 'category',
        data: [`${dong.gu_nm} 평균`, dong.adm_nm],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: textMain, fontSize: 11.5, fontWeight: 500 },
      },
      series: [
        {
          name: '예상',
          type: 'bar',
          barMaxWidth: 13,
          itemStyle: {
            color: isDark ? '#3f4756' : '#cbd5e1',
            borderRadius: [0, 4, 4, 0],
          },
          label: {
            show: true,
            position: 'right',
            color: textMuted,
            fontSize: 10.5,
            fontFamily: 'JetBrains Mono, monospace',
            formatter: (p: { value: number }) => `${p.value.toFixed(1)}`,
          },
          data: [Number(guAverageExpected.toFixed(1)), dong.expected],
        },
        {
          name: '실제',
          type: 'bar',
          barMaxWidth: 13,
          itemStyle: {
            color: (p: { dataIndex: number }) =>
              p.dataIndex === 1 ? qColor : isDark ? '#5d96d6' : '#3b78c4',
            borderRadius: [0, 4, 4, 0],
          },
          label: {
            show: true,
            position: 'right',
            color: textMain,
            fontSize: 10.5,
            fontWeight: 600,
            fontFamily: 'JetBrains Mono, monospace',
            formatter: (p: { value: number }) => `${p.value.toFixed(1)}`,
          },
          data: [Number(guAverageActual.toFixed(1)), dong.actual],
        },
      ],
    }),
    [dong, guAverageActual, guAverageExpected, isDark, qColor, textMain, textMuted, splitLine]
  )

  return <EChartBox option={option} className={`w-full ${heightClass}`} />
}
