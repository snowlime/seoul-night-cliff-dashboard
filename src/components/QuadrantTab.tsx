import { useState } from 'react'
import { QUADRANT_META, QUADRANT_ORDER } from '../constants'
import type { AnalysisDataset, QuadrantCode } from '../types'
import { cn } from '../utils/format'
import { QuadrantScatterChart } from './charts/QuadrantScatterChart'
import { HelpTip } from './HelpTip'

interface QuadrantTabProps {
  dataset: AnalysisDataset
  theme: 'light' | 'dark'
  selectedAdmCd: string | null
  onSelectDong: (admCd: string) => void
}

export function QuadrantTab({
  dataset,
  theme,
  selectedAdmCd,
  onSelectDong,
}: QuadrantTabProps) {
  const [filter, setFilter] = useState<QuadrantCode | 'ALL'>('ALL')
  const isDark = theme === 'dark'

  const counts = dataset.dongs.reduce<Record<QuadrantCode, number>>(
    (acc, d) => {
      acc[d.quadrant]++
      return acc
    },
    { Q1: 0, Q2: 0, Q3: 0, Q4: 0 }
  )

  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4 p-4 lg:p-6">
      {/* Compact Header & Reset */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-1.5 text-[18px] font-bold tracking-[-0.02em] text-[var(--text)]">
            <span>4사분면 유형 비교</span>
            <HelpTip
              text="가로축은 예상 매출, 세로축은 실제 심야 매출입니다. 오른쪽 아래(심야 매출 부족)에 있을수록 수요 대비 밤 매출이 크게 떨어지는 동네입니다."
              align="left"
            />
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            유형 카드를 눌러 원하는 그룹만 모아 보거나, 점을 클릭해 동네별 상세 분석을 확인하세요.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFilter('ALL')}
          className={cn(
            'rounded-lg border px-3 py-1.5 text-[12px] font-medium transition',
            filter === 'ALL'
              ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
          )}
        >
          전체 보기 ({dataset.dongs.length})
        </button>
      </div>

      {/* 4 Clean Type Cards (double as filters!) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {QUADRANT_ORDER.map((q) => {
          const meta = QUADRANT_META[q]
          const active = filter === q
          const col = isDark ? meta.darkColor : meta.color
          const bg = isDark ? meta.bgDark : meta.bgLight
          const border = isDark ? meta.borderDark : meta.borderLight
          return (
            <button
              key={q}
              type="button"
              onClick={() => setFilter(active ? 'ALL' : q)}
              className="card-surface rounded-2xl p-3.5 text-left transition hover:border-[var(--border-strong)]"
              style={active ? { backgroundColor: bg, borderColor: border } : undefined}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: col }} />
                  <span className="text-[13px] font-semibold text-[var(--text)]">{meta.label}</span>
                </div>
                <span className="font-mono text-[15px] font-semibold text-[var(--text)] tabular-nums">
                  {counts[q]}
                  <span className="ml-0.5 text-[11px] font-normal text-[var(--text-muted)]">개</span>
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-[1.45] text-[var(--text-muted)]">
                {meta.summary}
              </p>
            </button>
          )
        })}
      </div>

      {/* Large Airy Scatter Card */}
      <div className="card-surface rounded-2xl p-4 lg:p-5">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span>
            구분 기준선: 예상 {dataset.meta.expectedMedian}억 · 실제 {dataset.meta.actualMedian}억
            (대각선 아래 = 예상보다 실제 매출 부족)
          </span>
          <span>원 크기 = 매출 부족분</span>
        </div>
        <QuadrantScatterChart
          dongs={dataset.dongs}
          expectedCut={dataset.meta.expectedMedian}
          actualCut={dataset.meta.actualMedian}
          selectedAdmCd={selectedAdmCd}
          activeQuadrantFilter={filter}
          theme={theme}
          onSelect={onSelectDong}
          heightClass="h-[540px] lg:h-[580px]"
        />
      </div>
    </div>
  )
}
