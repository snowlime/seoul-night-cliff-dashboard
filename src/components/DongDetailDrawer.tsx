import { MapPin, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { QUADRANT_META } from '../constants'
import type { AnalysisDataset, DongMetrics } from '../types'
import { cn, formatSignedBillion } from '../utils/format'
import { CompareBarChart } from './charts/CompareBarChart'
import { HourlyProfileChart } from './charts/HourlyProfileChart'
import { ShapWaterfallChart } from './charts/ShapWaterfallChart'
import { HelpTip } from './HelpTip'

type DetailChartTab = 'hourly' | 'factors' | 'compare'

interface DongDetailDrawerProps {
  open: boolean
  dong: DongMetrics | null
  dataset: AnalysisDataset
  theme: 'light' | 'dark'
  onClose: () => void
  onViewOnMap?: (admCd: string) => void
}

const CHART_TABS: Array<{ id: DetailChartTab; label: string }> = [
  { id: 'hourly', label: '시간대별 매출' },
  { id: 'factors', label: '매출 증감 요인' },
  { id: 'compare', label: '자치구 비교' },
]

export function DongDetailDrawer({
  open,
  dong,
  dataset,
  theme,
  onClose,
  onViewOnMap,
}: DongDetailDrawerProps) {
  const isDark = theme === 'dark'
  const [chartTab, setChartTab] = useState<DetailChartTab>('hourly')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const guAverages = useMemo(() => {
    if (!dong) return { expected: 0, actual: 0 }
    const list = dataset.dongs.filter((d) => d.gu_nm === dong.gu_nm)
    const count = Math.max(1, list.length)
    return {
      expected: list.reduce((s, d) => s + d.expected, 0) / count,
      actual: list.reduce((s, d) => s + d.actual, 0) / count,
    }
  }, [dataset.dongs, dong])

  const q1AverageProfile = useMemo(() => {
    const q1 = dataset.dongs.filter((d) => d.quadrant === 'Q1')
    const count = Math.max(1, q1.length)
    return Array.from({ length: 10 }, (_, idx) =>
      Number((q1.reduce((s, d) => s + (d.hourlyProfile[idx] ?? 0), 0) / count).toFixed(1))
    )
  }, [dataset.dongs])

  if (!open || !dong) return null

  const meta = QUADRANT_META[dong.quadrant]
  const color = isDark ? meta.darkColor : meta.color
  const bg = isDark ? meta.bgDark : meta.bgLight
  const border = isDark ? meta.borderDark : meta.borderLight

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[2px] dark:bg-black/55"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-[480px] flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between border-b border-[var(--border)] px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--text)]">
                {dong.adm_nm}
              </h2>
              <span
                className="rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                style={{ color, backgroundColor: bg, borderColor: border }}
              >
                {meta.label}
              </span>
            </div>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {dong.gu_nm} · 체류인구 {dong.nightPop.toFixed(1)}만명 · 야간점포 {dong.nightStores}개
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Plain Summary */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5">
            <div className="text-[12px] font-semibold text-[var(--text)]">{dong.prescription}</div>
            <p className="mt-1 text-[13px] leading-[1.55] text-[var(--text-secondary)]">
              {dong.prescriptionDetail}
            </p>
          </div>

          {/* 4 Simple Stats */}
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-xl border border-[var(--border)] p-2.5">
              <div className="text-[10px] text-[var(--text-muted)]">예상 매출</div>
              <div className="mt-0.5 font-mono text-[14px] font-semibold text-[var(--text)] tabular-nums">
                {dong.expected.toFixed(1)}억
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] p-2.5">
              <div className="text-[10px] text-[var(--text-muted)]">실제 매출</div>
              <div className="mt-0.5 font-mono text-[14px] font-semibold text-[var(--text)] tabular-nums">
                {dong.actual.toFixed(1)}억
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] p-2.5">
              <div className="text-[10px] text-[var(--text-muted)]">매출 차이</div>
              <div
                className="mt-0.5 font-mono text-[14px] font-semibold tabular-nums"
                style={{ color: dong.gap > 15 ? color : 'var(--text)' }}
              >
                {formatSignedBillion(dong.gap)}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] p-2.5">
              <div className="flex items-center gap-0.5 text-[10px] text-[var(--text-muted)]">
                <span>자정 유지율</span>
                <HelpTip
                  text="저녁 10시 매출 대비 자정(00시) 매출이 얼마나 유지되는지 나타냅니다."
                  align="right"
                />
              </div>
              <div className="mt-0.5 font-mono text-[14px] font-semibold text-[var(--text)] tabular-nums">
                {dong.retentionRate.toFixed(0)}%
              </div>
            </div>
          </div>

          {/* Tabbed Chart Section — One clear chart at a time */}
          <section className="space-y-3">
            <div
              role="tablist"
              aria-label="상세 차트 전환"
              className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1"
            >
              {CHART_TABS.map(({ id, label }) => {
                const active = chartTab === id
                return (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setChartTab(id)}
                    className={cn(
                      'rounded-lg px-2 py-1.5 text-[12px] font-semibold transition',
                      active
                        ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            {chartTab === 'hourly' && (
              <div className="rounded-xl border border-[var(--border)] p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text)]">
                    <span>저녁 6시 ~ 새벽 3시 매출 흐름</span>
                    <HelpTip
                      text="저녁 8시를 100으로 봤을 때 새벽 3시까지 매출이 얼마나 줄어드는지 보여줍니다."
                      align="left"
                    />
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    점선: 심야 활성 상권 평균
                  </span>
                </div>
                <HourlyProfileChart
                  dong={dong}
                  q1AverageProfile={q1AverageProfile}
                  theme={theme}
                  heightClass="h-[240px]"
                />
              </div>
            )}

            {chartTab === 'factors' && (
              <div className="rounded-xl border border-[var(--border)] p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text)]">
                    <span>매출을 올리고 내린 요인</span>
                    <HelpTip
                      text="서울 평균에서 각 요인이 이 동네의 실제 매출을 얼마나 더하고(+) 뺐는지(-) 보여줍니다."
                      align="left"
                    />
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">단위: 억원</span>
                </div>
                <ShapWaterfallChart dong={dong} theme={theme} heightClass="h-[260px]" />
              </div>
            )}

            {chartTab === 'compare' && (
              <div className="rounded-xl border border-[var(--border)] p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-[var(--text)]">
                    {dong.gu_nm} 전체 평균과 비교
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">단위: 억원/월</span>
                </div>
                <CompareBarChart
                  dong={dong}
                  guAverageExpected={guAverages.expected}
                  guAverageActual={guAverages.actual}
                  theme={theme}
                  heightClass="h-[190px]"
                />
              </div>
            )}
          </section>
        </div>

        {/* Footer button */}
        {onViewOnMap && (
          <div className="shrink-0 border-t border-[var(--border)] px-5 py-3">
            <button
              type="button"
              onClick={() => {
                onViewOnMap(dong.adm_cd)
                onClose()
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] py-2.5 text-[13px] font-semibold text-[var(--text)] transition hover:bg-slate-200/70 dark:hover:bg-white/10"
            >
              <MapPin className="h-4 w-4" />
              <span>지도에서 위치 보기</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
