import { useMemo } from 'react'
import type { DongMetrics } from '../../types'
import { EChartBox } from './EChartBox'

interface ShapWaterfallChartProps {
  dong: DongMetrics
  theme: 'light' | 'dark'
  heightClass?: string
}

export function ShapWaterfallChart({
  dong,
  theme,
  heightClass = 'h-[220px]',
}: ShapWaterfallChartProps) {
  const isDark = theme === 'dark'
  const textMain = isDark ? '#e2e8f0' : '#0f172a'
  const textMuted = isDark ? '#94a3b8' : '#64748b'
  const splitLine = isDark ? 'rgba(255,255,255,0.06)' : '#eef2f6'

  const option = useMemo(() => {
    const categories = ['서울 평균', ...dong.shap.map((s) => s.label), '실제 매출']
    const assist: Array<number | string> = []
    const pos: Array<number | string> = []
    const neg: Array<number | string> = []
    const total: Array<number | string> = []
    const rawValues: string[] = [`기준값 ${dong.shapBase.toFixed(1)}억`]

    assist.push(0)
    pos.push('-')
    neg.push('-')
    total.push(dong.shapBase)

    let running = dong.shapBase
    for (const item of dong.shap) {
      rawValues.push(item.rawValue ?? '')
      if (item.value >= 0) {
        assist.push(Number(running.toFixed(1)))
        pos.push(Number(item.value.toFixed(1)))
        neg.push('-')
        total.push('-')
        running += item.value
      } else {
        const abs = Math.abs(item.value)
        running -= abs
        assist.push(Number(Math.max(0, running).toFixed(1)))
        pos.push('-')
        neg.push(Number(abs.toFixed(1)))
        total.push('-')
      }
    }

    rawValues.push(`${dong.adm_nm} 실제`)
    assist.push(0)
    pos.push('-')
    neg.push('-')
    total.push(dong.actual)

    const allPoints = [
      ...dong.shap.reduce<number[]>((acc, s) => {
        const prev = acc.length ? acc[acc.length - 1] : dong.shapBase
        acc.push(prev + s.value)
        return acc
      }, []),
      dong.shapBase,
      dong.actual,
      0,
    ]
    const yMin = Math.floor(Math.min(...allPoints) / 20) * 20
    const yMax = Math.ceil((Math.max(...allPoints) + 12) / 20) * 20

    const posCol = isDark ? '#4eb08a' : '#2c8a66'
    const negCol = isDark ? '#e06c62' : '#c94a3f'
    const baseCol = isDark ? '#475569' : '#94a3b8'
    const finalCol = isDark ? '#5d96d6' : '#2e6db4'

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
        borderWidth: 1,
        textStyle: { color: textMain, fontSize: 12, fontFamily: 'Pretendard, sans-serif' },
        formatter: (params: Array<{ dataIndex: number }>) => {
          if (!params?.length) return ''
          const idx = params[0].dataIndex
          const cat = categories[idx]
          const rawInfo = rawValues[idx]
            ? `<div style="font-size:11px;color:${textMuted};">${rawValues[idx]}</div>`
            : ''
          if (idx === 0) {
            return `<div><strong>${cat}</strong><div style="font-family:'JetBrains Mono',monospace;">${dong.shapBase.toFixed(1)}억</div>${rawInfo}</div>`
          }
          if (idx === categories.length - 1) {
            return `<div><strong>${cat}</strong><div style="font-family:'JetBrains Mono',monospace;color:${finalCol};">${dong.actual.toFixed(1)}억</div>${rawInfo}</div>`
          }
          const item = dong.shap[idx - 1]
          const sign = item.value >= 0 ? '+' : ''
          const col = item.value >= 0 ? posCol : negCol
          return `<div><strong>${cat}</strong><div style="font-family:'JetBrains Mono',monospace;color:${col};">${sign}${item.value.toFixed(1)}억</div>${rawInfo}</div>`
        },
      },
      grid: { top: 24, right: 8, bottom: 38, left: 32 },
      xAxis: {
        type: 'category',
        data: categories,
        axisLine: { lineStyle: { color: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' } },
        axisTick: { show: false },
        axisLabel: {
          color: textMuted,
          fontSize: 9.5,
          interval: 0,
          formatter: (val: string) => (val.length > 5 ? `${val.slice(0, 4)}\n${val.slice(4)}` : val),
        },
      },
      yAxis: {
        type: 'value',
        min: Math.max(0, yMin),
        max: yMax,
        interval: 20,
        splitLine: { lineStyle: { color: splitLine } },
        axisLabel: { color: textMuted, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' },
      },
      series: [
        {
          name: 'Assist',
          type: 'bar',
          stack: 'wf',
          silent: true,
          itemStyle: { color: 'transparent' },
          data: assist,
        },
        {
          name: '상승',
          type: 'bar',
          stack: 'wf',
          barMaxWidth: 26,
          itemStyle: { color: posCol, borderRadius: [3, 3, 3, 3] },
          label: {
            show: true,
            position: 'top',
            distance: 5,
            fontSize: 9.5,
            color: posCol,
            fontFamily: 'JetBrains Mono, monospace',
            formatter: (p: { value: number | string }) =>
              p.value === '-' ? '' : `+${Number(p.value).toFixed(1)}`,
          },
          data: pos,
        },
        {
          name: '하락',
          type: 'bar',
          stack: 'wf',
          barMaxWidth: 26,
          itemStyle: { color: negCol, borderRadius: [3, 3, 3, 3] },
          label: {
            show: true,
            position: 'bottom',
            distance: 5,
            fontSize: 9.5,
            color: negCol,
            fontFamily: 'JetBrains Mono, monospace',
            formatter: (p: { value: number | string }) =>
              p.value === '-' ? '' : `-${Number(p.value).toFixed(1)}`,
          },
          data: neg,
        },
        {
          name: '기준/최종',
          type: 'bar',
          stack: 'wf',
          barMaxWidth: 26,
          itemStyle: {
            color: (p: { dataIndex: number }) => (p.dataIndex === 0 ? baseCol : finalCol),
            borderRadius: [3, 3, 0, 0],
          },
          label: {
            show: true,
            position: 'top',
            fontSize: 9.5,
            fontWeight: 600,
            color: textMain,
            fontFamily: 'JetBrains Mono, monospace',
            formatter: (p: { value: number | string }) =>
              p.value === '-' ? '' : `${Number(p.value).toFixed(1)}`,
          },
          data: total,
        },
      ],
    }
  }, [dong, isDark, textMain, textMuted, splitLine])

  return <EChartBox option={option} className={`w-full ${heightClass}`} />
}
