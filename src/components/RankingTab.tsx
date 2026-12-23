import { ArrowDown, ArrowUp, MapPin, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { QUADRANT_META, QUADRANT_ORDER } from '../constants'
import type { AnalysisDataset, QuadrantCode } from '../types'
import { cn, formatSignedBillion } from '../utils/format'

type SortKey = 'gap' | 'expected' | 'actual' | 'retentionRate'

interface RankingTabProps {
  dataset: AnalysisDataset
  theme: 'light' | 'dark'
  onSelectDong: (admCd: string) => void
  onViewOnMap: (admCd: string) => void
}

export function RankingTab({
  dataset,
  theme,
  onSelectDong,
  onViewOnMap,
}: RankingTabProps) {
  const [query, setQuery] = useState('')
  const [qFilter, setQFilter] = useState<QuadrantCode | 'ALL'>('Q2')
  const [sortKey, setSortKey] = useState<SortKey>('gap')
  const [sortDesc, setSortDesc] = useState(true)
  const isDark = theme === 'dark'

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return dataset.dongs
      .filter((d) => (qFilter === 'ALL' ? true : d.quadrant === qFilter))
      .filter((d) =>
        q
          ? d.adm_nm.toLowerCase().includes(q) ||
            d.gu_nm.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => (sortDesc ? b[sortKey] - a[sortKey] : a[sortKey] - b[sortKey]))
  }, [dataset.dongs, query, qFilter, sortKey, sortDesc])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDesc((v) => !v)
    } else {
      setSortKey(key)
      setSortDesc(key !== 'retentionRate')
    }
  }

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return null
    return sortDesc ? (
      <ArrowDown className="inline h-3 w-3" />
    ) : (
      <ArrowUp className="inline h-3 w-3" />
    )
  }

  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[var(--text)]">
            개선 우선순위 표
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            행을 누르면 상세 분석 창이 열립니다. 총 {rows.length}개 동
          </p>
        </div>

        {/* Search & filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="card-surface flex items-center gap-1.5 rounded-xl px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="동네 또는 자치구 검색"
              className="w-40 bg-transparent text-[12px] text-[var(--text)] placeholder:text-slate-400 focus:outline-none sm:w-48"
            />
          </div>

          <div className="card-surface flex items-center gap-0.5 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setQFilter('ALL')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
                qFilter === 'ALL'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
              )}
            >
              전체
            </button>
            {QUADRANT_ORDER.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQFilter(q)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
                  qFilter === q
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                )}
              >
                {QUADRANT_META[q].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card-surface overflow-hidden rounded-2xl">
        <div className="max-h-[calc(100vh-220px)] overflow-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
            <thead className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-semibold text-[var(--text-muted)]">
              <tr>
                <th className="w-14 px-4 py-3 text-center">순위</th>
                <th className="px-4 py-3">행정동</th>
                <th className="px-4 py-3">자치구</th>
                <th className="px-4 py-3">유형</th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => handleSort('expected')} className="hover:text-[var(--text)]">
                    예상 매출 <SortIcon col="expected" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => handleSort('actual')} className="hover:text-[var(--text)]">
                    실제 매출 <SortIcon col="actual" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => handleSort('gap')} className="hover:text-[var(--text)]">
                    매출 차이 <SortIcon col="gap" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => handleSort('retentionRate')} className="hover:text-[var(--text)]">
                    자정 유지율 <SortIcon col="retentionRate" />
                  </button>
                </th>
                <th className="px-4 py-3">노선 상태</th>
                <th className="w-20 px-4 py-3 text-center">지도</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-[var(--text-muted)]">
                    조건에 맞는 동네가 없습니다.
                  </td>
                </tr>
              ) : (
                rows.map((d, idx) => {
                  const meta = QUADRANT_META[d.quadrant]
                  const col = isDark ? meta.darkColor : meta.color
                  const bg = isDark ? meta.bgDark : meta.bgLight
                  return (
                    <tr
                      key={d.adm_cd}
                      onClick={() => onSelectDong(d.adm_cd)}
                      className="cursor-pointer transition hover:bg-[var(--surface-subtle)]/70"
                    >
                      <td className="px-4 py-3 text-center font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--text)]">{d.adm_nm}</td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{d.gu_nm}</td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold"
                          style={{ color: col, backgroundColor: bg }}
                        >
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[var(--text-secondary)] tabular-nums">
                        {d.expected.toFixed(1)}억
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[var(--text)] tabular-nums">
                        {d.actual.toFixed(1)}억
                      </td>
                      <td
                        className="px-4 py-3 text-right font-mono font-semibold tabular-nums"
                        style={{ color: d.gap > 15 ? col : 'var(--text)' }}
                      >
                        {formatSignedBillion(d.gap)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[var(--text-secondary)] tabular-nums">
                        {d.retentionRate.toFixed(0)}%
                      </td>
                      <td className="px-4 py-3 text-[12px]">
                        {d.inCurrentFirefly ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
                            현재 경유
                          </span>
                        ) : d.inProposedFirefly ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-800 dark:bg-violet-400/15 dark:text-violet-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-violet-600 dark:bg-violet-400" />
                            제안 후보
                          </span>
                        ) : (
                          <span className="text-[var(--text-muted)]">미연결</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onViewOnMap(d.adm_cd)
                          }}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                          title="지도에서 보기"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
