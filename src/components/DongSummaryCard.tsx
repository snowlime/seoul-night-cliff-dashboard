import { ArrowRight, BusFront } from 'lucide-react'
import { useMemo } from 'react'
import { QUADRANT_META } from '../constants'
import type { AnalysisDataset, DongMetrics } from '../types'
import { cn, formatSignedBillion } from '../utils/format'
import { CompareBarChart } from './charts/CompareBarChart'
import { HelpTip } from './HelpTip'

interface DongSummaryCardProps {
  dataset: AnalysisDataset
  dong: DongMetrics
  theme: 'light' | 'dark'
  onOpenDetail: () => void
  onSelectDong: (admCd: string) => void
}

export function DongSummaryCard({
  dataset,
  dong,
  theme,
  onOpenDetail,
  onSelectDong,
}: DongSummaryCardProps) {
  const isDark = theme === 'dark'
  const meta = QUADRANT_META[dong.quadrant]
  const color = isDark ? meta.darkColor : meta.color
  const bg = isDark ? meta.bgDark : meta.bgLight
  const border = isDark ? meta.borderDark : meta.borderLight

  const guAverages = useMemo(() => {
    const list = dataset.dongs.filter((d) => d.gu_nm === dong.gu_nm)
    const count = Math.max(1, list.length)
    return {
      expected: list.reduce((s, d) => s + d.expected, 0) / count,
      actual: list.reduce((s, d) => s + d.actual, 0) / count,
    }
  }, [dataset.dongs, dong.gu_nm])

  const topPicks = useMemo(
    () =>
      dataset.dongs
        .filter((d) => d.quadrant === 'Q2' && d.adm_cd !== dong.adm_cd)
        .slice(0, 3),
    [dataset.dongs, dong.adm_cd]
  )

  return (
    <aside className="card-surface flex h-full flex-col justify-between overflow-y-auto rounded-2xl p-5">
      <div className="space-y-5">
        {/* Small calm guidance line */}
        <p className="text-[11px] font-medium text-[var(--text-muted)]">
          지도에서 다른 동네를 누르면 내용이 바로 바뀝니다.
        </p>

        {/* Dong title */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--text)]">
                {dong.adm_nm}
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">{dong.gu_nm}</p>
            </div>
            <span
              className="shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
              style={{ color, backgroundColor: bg, borderColor: border }}
            >
              {meta.label}
            </span>
          </div>

          <p className="mt-3 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
            {dong.prescriptionDetail}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
            {(() => {
              const routeLabel = dong.inCurrentFirefly
                ? '현재 심야버스 경유'
                : dong.inProposedFirefly
                  ? '제안 심야버스 후보'
                  : '심야버스 미연결'
              const routeBadgeStyle = dong.inCurrentFirefly
                ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/30'
                : dong.inProposedFirefly
                  ? 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-400/15 dark:text-violet-300 dark:border-violet-400/30'
                  : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)]'
              return (
                <>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium',
                      routeBadgeStyle
                    )}
                  >
                    <BusFront className="h-3 w-3" />
                    {routeLabel}
                  </span>
                  {dong.prescription !== routeLabel && dong.prescription !== '연장 노선 후보' && (
                    <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[var(--text-muted)]">
                      {dong.prescription}
                    </span>
                  )}
                </>
              )
            })()}
          </div>
        </div>

        {/* 3 Clear Numbers */}
        <div className="grid grid-cols-3 gap-2.5 border-y border-[var(--border)] py-4">
          <div>
            <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <span>예상 매출</span>
              <HelpTip text="체류인구와 야간 점포 수 기준으로 예상되는 월 심야 매출입니다." align="left" />
            </div>
            <div className="mt-1 font-mono text-[17px] font-semibold text-[var(--text)] tabular-nums">
              {dong.expected.toFixed(1)}
              <span className="ml-0.5 text-[11px] font-normal text-[var(--text-muted)]">억</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[var(--text-muted)]">실제 매출</div>
            <div className="mt-1 font-mono text-[17px] font-semibold text-[var(--text)] tabular-nums">
              {dong.actual.toFixed(1)}
              <span className="ml-0.5 text-[11px] font-normal text-[var(--text-muted)]">억</span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <span>매출 차이</span>
              <HelpTip text="예상 매출에서 실제 매출을 뺀 값입니다. +가 클수록 밤 매출이 부족합니다." align="right" />
            </div>
            <div
              className={cn(
                'mt-1 font-mono text-[17px] font-semibold tabular-nums',
                dong.gap > 15
                  ? 'text-[#c44b41] dark:text-[#e07268]'
                  : dong.gap < 0
                    ? 'text-[#2a8563] dark:text-[#52b590]'
                    : 'text-[var(--text)]'
              )}
            >
              {formatSignedBillion(dong.gap)}
            </div>
          </div>
        </div>

        {/* Single clean comparison chart */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[var(--text)]">
              {dong.gu_nm} 평균과 비교
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">단위: 억원/월</span>
          </div>
          <CompareBarChart
            dong={dong}
            guAverageExpected={guAverages.expected}
            guAverageActual={guAverages.actual}
            theme={theme}
            heightClass="h-[138px]"
          />
        </div>

        {/* Primary CTA to open deeper drawer */}
        <button
          type="button"
          onClick={onOpenDetail}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          <span>시간대·요인 상세 분석 보기</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Subtle footer quick picks */}
      <div className="mt-5 border-t border-[var(--border)] pt-3.5">
        <div className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">
          심야 매출 부족이 큰 다른 동네
        </div>
        <div className="flex flex-wrap gap-1.5">
          {topPicks.map((p) => (
            <button
              key={p.adm_cd}
              type="button"
              onClick={() => onSelectDong(p.adm_cd)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              {p.adm_nm}
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}
