import { useMemo } from 'react'
import { QUADRANT_META } from '../../constants'
import type { DongMetrics, QuadrantCode } from '../../types'
import { EChartBox } from './EChartBox'

const LABELED_DONGS: Record<
  string,
  { label: string; position: 'top' | 'bottom' | 'left' | 'right'; offset?: [number, number] }
> = {
  역삼1동: { label: '역삼1동', position: 'left', offset: [-4, 0] },
  서교동: { label: '서교동', position: 'top' },
  명동: { label: '명동', position: 'left', offset: [-4, 0] },
  '종로1·2·3·4가동': { label: '종로1~4가', position: 'right', offset: [4, 2] },
  여의동: { label: '여의동', position: 'bottom', offset: [0, 4] },
  성수2가1동: { label: '성수2가1동', position: 'top', offset: [4, -4] },
  화양동: { label: '화양동', position: 'top', offset: [-4, -4] },
  을지로동: { label: '을지로동', position: 'left', offset: [-4, 0] },
  잠실3동: { label: '잠실3동', position: 'bottom', offset: [0, 6] },
  가산동: { label: '가산동', position: 'bottom', offset: [-4, 4] },
  합정동: { label: '합정동', position: 'top' },
}

interface QuadrantScatterChartProps {
  dongs: DongMetrics[]
  expectedCut: number
  actualCut: number
  selectedAdmCd: string | null
  activeQuadrantFilter: QuadrantCode | 'ALL'
  theme: 'light' | 'dark'
  onSelect: (admCd: string) => void
  heightClass?: string
}

export function QuadrantScatterChart({
  dongs,
  expectedCut,
  actualCut,
  selectedAdmCd,
  activeQuadrantFilter,
  theme,
  onSelect,
  heightClass = 'h-[540px]',
}: QuadrantScatterChartProps) {
  const isDark = theme === 'dark'
  const textMain = isDark ? '#e2e8f0' : '#0f172a'
  const textMuted = isDark ? '#94a3b8' : '#64748b'
  const splitLine = isDark ? 'rgba(255,255,255,0.06)' : '#eef2f6'
  const axisLine = isDark ? 'rgba(255,255,255,0.14)' : '#cbd5e1'

  const option = useMemo(() => {
    const byQ: Record<QuadrantCode, Array<Record<string, unknown>>> = {
      Q1: [],
      Q2: [],
      Q3: [],
      Q4: [],
    }

    let selectedItem: Record<string, unknown> | null = null

    for (const d of dongs) {
      const meta = QUADRANT_META[d.quadrant]
      const col = isDark ? meta.darkColor : meta.color
      const dimmed = activeQuadrantFilter !== 'ALL' && d.quadrant !== activeQuadrantFilter
      const labelCfg = !dimmed ? LABELED_DONGS[d.adm_nm] : undefined

      const pt: Record<string, unknown> = {
        value: [d.expected, d.actual, d.gap, d.adm_cd, d.adm_nm, d.gu_nm, d.quadrant],
        itemStyle: {
          color: col,
          opacity: dimmed ? 0.08 : d.quadrant === 'Q3' ? 0.28 : 0.88,
          borderColor: isDark ? '#11151d' : '#ffffff',
          borderWidth: dimmed ? 0 : d.quadrant === 'Q3' ? 0.5 : 1.2,
        },
        symbolSize:
          d.quadrant === 'Q2'
            ? Math.max(10, Math.min(22, 8.5 + d.gap * 0.24))
            : d.quadrant === 'Q3'
              ? 5.5
              : 10.5,
        label: labelCfg
          ? {
              show: true,
              position: labelCfg.position,
              offset: labelCfg.offset ?? [0, 0],
              distance: 6,
              formatter: labelCfg.label,
              color: textMain,
              fontSize: 11,
              fontWeight: 600,
              fontFamily: 'Pretendard, sans-serif',
              backgroundColor: isDark ? 'rgba(22,25,34,0.92)' : 'rgba(255,255,255,0.94)',
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
              borderWidth: 1,
              padding: [2, 5],
              borderRadius: 4,
            }
          : { show: false },
      }

      byQ[d.quadrant].push(pt)

      if (d.adm_cd === selectedAdmCd) {
        selectedItem = {
          value: [d.expected, d.actual, d.gap, d.adm_cd, d.adm_nm, d.gu_nm, d.quadrant],
          itemStyle: {
            color: col,
            borderColor: isDark ? '#f8fafc' : '#0f172a',
            borderWidth: 2.8,
          },
          symbolSize: 20,
        }
      }
    }

    const maxVal = 128

    const colQ1 = isDark ? QUADRANT_META.Q1.darkColor : QUADRANT_META.Q1.color
    const colQ2 = isDark ? QUADRANT_META.Q2.darkColor : QUADRANT_META.Q2.color
    const colQ3 = isDark ? QUADRANT_META.Q3.darkColor : QUADRANT_META.Q3.color
    const colQ4 = isDark ? QUADRANT_META.Q4.darkColor : QUADRANT_META.Q4.color

    const pillBg = (q: QuadrantCode) => (isDark ? QUADRANT_META[q].bgDark : QUADRANT_META[q].bgLight)
    const pillBorder = (q: QuadrantCode) =>
      isDark ? QUADRANT_META[q].borderDark : QUADRANT_META[q].borderLight

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? 'rgba(255,255,255,0.14)' : '#e2e8f0',
        borderWidth: 1,
        textStyle: { color: textMain, fontSize: 12, fontFamily: 'Pretendard, sans-serif' },
        formatter: (p: {
          data?: { value?: [number, number, number, string, string, string, QuadrantCode] }
        }) => {
          const v = p.data?.value
          if (!v) return ''
          const meta = QUADRANT_META[v[6]]
          const col = isDark ? meta.darkColor : meta.color
          const bg = isDark ? meta.bgDark : meta.bgLight
          const sign = v[2] > 0 ? '+' : ''
          return `
            <div style="min-width:170px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <strong style="font-size:13px;">${v[4]}</strong>
                <span style="font-size:10px;padding:1px 6px;border-radius:99px;background:${bg};color:${col};font-weight:600;white-space:nowrap;">${meta.label}</span>
              </div>
              <div style="font-size:11px;color:${textMuted};margin:2px 0 6px;">${v[5]}</div>
              <div style="display:flex;justify-content:space-between;font-size:11px;">
                <span style="color:${textMuted};">예상 매출</span>
                <span style="font-family:'JetBrains Mono',monospace;">${v[0].toFixed(1)}억</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11px;">
                <span style="color:${textMuted};">실제 매출</span>
                <span style="font-family:'JetBrains Mono',monospace;">${v[1].toFixed(1)}억</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11px;margin-top:4px;padding-top:4px;border-top:1px solid ${splitLine};">
                <span style="color:${textMuted};">매출 차이</span>
                <strong style="font-family:'JetBrains Mono',monospace;color:${v[2] > 15 ? colQ2 : textMain};">${sign}${v[2].toFixed(1)}억</strong>
              </div>
            </div>
          `
        },
      },
      grid: { top: 48, right: 32, bottom: 54, left: 60 },
      xAxis: {
        name: '예상 심야 매출 (억원/월) →',
        nameLocation: 'middle',
        nameGap: 34,
        nameTextStyle: { color: textMuted, fontSize: 12, fontWeight: 600 },
        type: 'value',
        min: 0,
        max: maxVal,
        interval: 20,
        splitLine: { lineStyle: { color: splitLine } },
        axisLine: { lineStyle: { color: axisLine } },
        axisLabel: { color: textMuted, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' },
      },
      yAxis: {
        name: '실제 심야 매출 (억원/월)',
        nameGap: 18,
        nameTextStyle: { color: textMuted, fontSize: 12, fontWeight: 600, align: 'left' },
        type: 'value',
        min: 0,
        max: maxVal,
        interval: 20,
        splitLine: { lineStyle: { color: splitLine } },
        axisLine: { lineStyle: { color: axisLine } },
        axisLabel: { color: textMuted, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' },
      },
      series: [
        {
          name: '배경',
          type: 'scatter',
          silent: true,
          symbolSize: 0,
          data: [],
          markArea: {
            silent: true,
            data: [
              // Q2 (soft coral tint)
              [
                {
                  coord: [expectedCut, 0],
                  itemStyle: {
                    color: isDark ? 'rgba(224,114,104,0.11)' : 'rgba(196,75,65,0.075)',
                  },
                },
                { coord: [maxVal, actualCut] },
              ],
              // Q1 (soft blue tint)
              [
                {
                  coord: [expectedCut, actualCut],
                  itemStyle: {
                    color: isDark ? 'rgba(98,155,217,0.07)' : 'rgba(46,109,180,0.045)',
                  },
                },
                { coord: [maxVal, maxVal] },
              ],
              // Q4 (soft green tint)
              [
                {
                  coord: [0, actualCut],
                  itemStyle: {
                    color: isDark ? 'rgba(82,181,144,0.07)' : 'rgba(42,133,99,0.045)',
                  },
                },
                { coord: [expectedCut, maxVal] },
              ],
            ],
          },
          markLine: {
            silent: true,
            symbol: 'none',
            data: [
              {
                xAxis: expectedCut,
                lineStyle: { color: isDark ? '#64748b' : '#94a3b8', type: 'dashed', width: 1.5 },
                label: {
                  show: true,
                  position: 'insideEndTop',
                  formatter: `기준 ${expectedCut}억`,
                  color: textMuted,
                  fontSize: 10,
                  fontFamily: 'JetBrains Mono, monospace',
                },
              },
              {
                yAxis: actualCut,
                lineStyle: { color: isDark ? '#64748b' : '#94a3b8', type: 'dashed', width: 1.5 },
                label: {
                  show: true,
                  position: 'insideEndTop',
                  formatter: `기준 ${actualCut}억`,
                  color: textMuted,
                  fontSize: 10,
                  fontFamily: 'JetBrains Mono, monospace',
                },
              },
              [
                {
                  coord: [0, 0],
                  lineStyle: {
                    color: isDark ? 'rgba(148,163,184,0.34)' : 'rgba(100,116,139,0.32)',
                    type: 'dotted',
                    width: 1.4,
                  },
                  label: {
                    show: true,
                    position: 'middle',
                    distance: 8,
                    formatter: '예상 = 실제',
                    color: textMuted,
                    fontSize: 10.5,
                  },
                },
                { coord: [maxVal, maxVal] },
              ],
            ],
          },
        },
        {
          name: 'Q3',
          type: 'scatter',
          data: byQ.Q3,
          labelLayout: { hideOverlap: true },
          emphasis: { scale: 1.5 },
        },
        {
          name: 'Q4',
          type: 'scatter',
          data: byQ.Q4,
          labelLayout: { hideOverlap: true },
          emphasis: { scale: 1.4 },
        },
        {
          name: 'Q1',
          type: 'scatter',
          data: byQ.Q1,
          labelLayout: { hideOverlap: true },
          emphasis: { scale: 1.4 },
        },
        {
          name: 'Q2',
          type: 'scatter',
          data: byQ.Q2,
          labelLayout: { hideOverlap: true },
          emphasis: { scale: 1.35 },
        },
        ...(selectedItem
          ? [{ name: 'selected', type: 'scatter', silent: true, z: 10, data: [selectedItem] }]
          : []),
      ],
      graphic: [
        {
          type: 'text',
          right: 44,
          top: 58,
          style: {
            text: `${QUADRANT_META.Q1.label} (${QUADRANT_META.Q1.axisHint})`,
            fill: colQ1,
            fontSize: 11.5,
            fontWeight: 700,
            fontFamily: 'Pretendard, sans-serif',
            backgroundColor: pillBg('Q1'),
            borderColor: pillBorder('Q1'),
            borderWidth: 1,
            borderRadius: 6,
            padding: [4, 8],
          },
        },
        {
          type: 'text',
          right: 44,
          bottom: 66,
          style: {
            text: `${QUADRANT_META.Q2.label} (${QUADRANT_META.Q2.axisHint})`,
            fill: colQ2,
            fontSize: 11.5,
            fontWeight: 700,
            fontFamily: 'Pretendard, sans-serif',
            backgroundColor: pillBg('Q2'),
            borderColor: pillBorder('Q2'),
            borderWidth: 1,
            borderRadius: 6,
            padding: [4, 8],
          },
        },
        {
          type: 'text',
          left: 72,
          top: 58,
          style: {
            text: `${QUADRANT_META.Q4.label} (${QUADRANT_META.Q4.axisHint})`,
            fill: colQ4,
            fontSize: 11.5,
            fontWeight: 700,
            fontFamily: 'Pretendard, sans-serif',
            backgroundColor: pillBg('Q4'),
            borderColor: pillBorder('Q4'),
            borderWidth: 1,
            borderRadius: 6,
            padding: [4, 8],
          },
        },
        {
          type: 'text',
          left: 72,
          bottom: 132,
          style: {
            text: `${QUADRANT_META.Q3.label} (${QUADRANT_META.Q3.axisHint})`,
            fill: colQ3,
            fontSize: 11,
            fontWeight: 600,
            fontFamily: 'Pretendard, sans-serif',
            backgroundColor: pillBg('Q3'),
            borderColor: pillBorder('Q3'),
            borderWidth: 1,
            borderRadius: 6,
            padding: [3, 7],
          },
        },
      ],
    }
  }, [
    dongs,
    expectedCut,
    actualCut,
    selectedAdmCd,
    activeQuadrantFilter,
    isDark,
    textMain,
    textMuted,
    splitLine,
    axisLine,
  ])

  return (
    <EChartBox
      option={option}
      className={`w-full ${heightClass}`}
      onChartClick={(p) => {
        const params = p as { data?: { value?: [number, number, number, string] } }
        const code = params.data?.value?.[3]
        if (code) onSelect(code)
      }}
    />
  )
}
