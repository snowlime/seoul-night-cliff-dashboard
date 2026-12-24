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
  heightClass = 'h-[240px]',
}: ShapWaterfallChartProps) {
  const isDark = theme === 'dark'
  const textMain = isDark ? '#e2e8f0' : '#0f172a'
  const textMuted = isDark ? '#94a3b8' : '#64748b'
  const splitLine = isDark ? 'rgba(255,255,255,0.06)' : '#eef2f6'
  const zeroLine = isDark ? 'rgba(255,255,255,0.28)' : '#94a3b8'

  const posCol = isDark ? '#52b590' : '#2a8563'
  const negCol = isDark ? '#e07268' : '#c44b41'

  const { groupedItems, positiveSum, negativeSum } = useMemo(() => {
    const positives = dong.shap
      .filter((s) => s.value >= 0)
      .sort((a, b) => b.value - a.value)
    const negatives = dong.shap
      .filter((s) => s.value < 0)
      .sort((a, b) => a.value - b.value)

    const pSum = positives.reduce((acc, s) => acc + s.value, 0)
    const nSum = negatives.reduce((acc, s) => acc + s.value, 0)

    return {
      groupedItems: [...positives, ...negatives],
      positiveSum: pSum,
      negativeSum: nSum,
    }
  }, [dong.shap])

  const option = useMemo(() => {
    const maxAbs = Math.max(
      10,
      ...groupedItems.map((item) => Math.abs(item.value))
    )
    // Round bound to a clean even multiple of 20 so X-axis ticks (-80, -40, 0, +40, +80) never crowd
    const bound = Math.ceil((maxAbs * 1.55) / 20) * 20

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? 'rgba(255,255,255,0.14)' : '#e2e8f0',
        borderWidth: 1,
        textStyle: { color: textMain, fontSize: 12, fontFamily: 'Pretendard, sans-serif' },
        formatter: (params: Array<{ dataIndex: number }>) => {
          if (!params?.length) return ''
          const item = groupedItems[params[0].dataIndex]
          if (!item) return ''
          const isPos = item.value >= 0
          const sign = isPos ? '+' : ''
          const col = isPos ? posCol : negCol
          const rawLine = item.rawValue
            ? `<div style="font-size:11px;color:${textMuted};margin-top:2px;">현재 수치: ${item.rawValue}</div>`
            : ''
          return `
            <div>
              <div style="font-weight:600;">${item.label}</div>
              <div style="font-family:'JetBrains Mono',monospace;font-weight:700;color:${col};margin-top:2px;">
                ${sign}${item.value.toFixed(1)}억 (${isPos ? '매출 상승 요인' : '매출 하락 요인'})
              </div>
              ${rawLine}
            </div>
          `
        },
      },
      grid: { top: 10, right: 48, bottom: 24, left: 94 },
      xAxis: {
        type: 'value',
        min: -bound,
        max: bound,
        interval: bound / 2,
        splitLine: { lineStyle: { color: splitLine } },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: textMuted,
          fontSize: 10,
          fontFamily: 'JetBrains Mono, monospace',
          formatter: (val: number) => (val > 0 ? `+${val}` : `${val}`),
        },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: groupedItems.map((item) => item.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: textMain,
          fontSize: 11.5,
          fontWeight: 500,
          fontFamily: 'Pretendard, sans-serif',
        },
      },
      series: [
        {
          name: '요인 영향',
          type: 'bar',
          barMaxWidth: 18,
          data: groupedItems.map((item) => {
            const isPos = item.value >= 0
            return {
              value: item.value,
              itemStyle: {
                color: isPos ? posCol : negCol,
                borderRadius: isPos ? [0, 5, 5, 0] : [5, 0, 0, 5],
              },
              label: {
                show: true,
                position: isPos ? 'right' : 'left',
                distance: 6,
                color: isPos ? posCol : negCol,
                fontSize: 11,
                fontWeight: 600,
                fontFamily: 'JetBrains Mono, monospace',
                formatter: `${isPos ? '+' : ''}${item.value.toFixed(1)}억`,
              },
            }
          }),
          markLine: {
            silent: true,
            symbol: 'none',
            label: { show: false },
            lineStyle: { color: zeroLine, width: 1.4, type: 'solid' },
            data: [{ xAxis: 0 }],
          },
        },
      ],
    }
  }, [groupedItems, isDark, textMain, textMuted, splitLine, zeroLine, posCol, negCol])

  return (
    <div className="space-y-3">
      {/* Clear 1-glance summary formula: 서울 평균 + 상승 합계 - 하락 합계 = 실제 매출 */}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[var(--surface-subtle)] p-2 text-center">
        <div>
          <div className="text-[10px] text-[var(--text-muted)]">서울 평균</div>
          <div className="mt-0.5 font-mono text-[12px] font-semibold text-[var(--text)] tabular-nums">
            {dong.shapBase.toFixed(1)}억
          </div>
        </div>
        <div>
          <div className="text-[10px] font-medium text-[#2a8563] dark:text-[#52b590]">상승 합계</div>
          <div className="mt-0.5 font-mono text-[12px] font-semibold text-[#2a8563] tabular-nums dark:text-[#52b590]">
            +{positiveSum.toFixed(1)}억
          </div>
        </div>
        <div>
          <div className="text-[10px] font-medium text-[#c44b41] dark:text-[#e07268]">하락 합계</div>
          <div className="mt-0.5 font-mono text-[12px] font-semibold text-[#c44b41] tabular-nums dark:text-[#e07268]">
            {negativeSum.toFixed(1)}억
          </div>
        </div>
        <div className="border-l border-[var(--border-strong)] pl-1">
          <div className="text-[10px] font-medium text-[#2e6db4] dark:text-[#629bd9]">실제 매출</div>
          <div className="mt-0.5 font-mono text-[12px] font-bold text-[#2e6db4] tabular-nums dark:text-[#629bd9]">
            {dong.actual.toFixed(1)}억
          </div>
        </div>
      </div>

      {/* Color group legend */}
      <div className="flex items-center justify-between px-1 text-[10.5px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#2a8563] dark:bg-[#52b590]" />
          <span>위쪽 초록: 매출을 올린 요인 (+)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#c44b41] dark:bg-[#e07268]" />
          <span>아래쪽 빨강: 매출을 내린 요인 (-)</span>
        </span>
      </div>

      <EChartBox option={option} className={`w-full ${heightClass}`} />
    </div>
  )
}
