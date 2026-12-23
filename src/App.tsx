import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { DataSchemaModal } from './components/DataSchemaModal'
import { DongDetailDrawer } from './components/DongDetailDrawer'
import { DongSummaryCard } from './components/DongSummaryCard'
import { HeaderBar, type MainTab } from './components/HeaderBar'
import { HelpTip } from './components/HelpTip'
import { QuadrantTab } from './components/QuadrantTab'
import { RankingTab } from './components/RankingTab'
import { SeoulMap } from './components/SeoulMap'
import type { AnalysisDataset, QuadrantCode, SeoulGeoJSON } from './types'
import { formatBillion } from './utils/format'

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('map')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('seoul-night-theme') === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const [dataset, setDataset] = useState<AnalysisDataset | null>(null)
  const [geojson, setGeojson] = useState<SeoulGeoJSON | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [selectedAdmCd, setSelectedAdmCd] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [quadrantFilter, setQuadrantFilter] = useState<QuadrantCode | 'ALL'>('ALL')
  const [is3D, setIs3D] = useState(false) // Clean 2D default!
  const [showCurrentRoute, setShowCurrentRoute] = useState(true)
  const [showProposedRoute, setShowProposedRoute] = useState(true)
  const [flySignal, setFlySignal] = useState(0)
  const [schemaOpen, setSchemaOpen] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('seoul-night-theme', theme)
    } catch {
      // ignore storage failure
    }
  }, [theme])

  useEffect(() => {
    let mounted = true
    const base = import.meta.env.BASE_URL
    Promise.all([
      fetch(`${base}data/dongs_analysis.json`).then((r) => {
        if (!r.ok) throw new Error('dongs_analysis.json 로딩 실패')
        return r.json() as Promise<AnalysisDataset>
      }),
      fetch(`${base}data/seoul_dongs.geojson`).then((r) => {
        if (!r.ok) throw new Error('seoul_dongs.geojson 로딩 실패')
        return r.json() as Promise<SeoulGeoJSON>
      }),
    ])
      .then(([data, geo]) => {
        if (!mounted) return
        setDataset(data)
        setGeojson(geo)
        const initial = data.dongs.find((d) => d.adm_nm === '성수2가1동') ?? data.dongs[0]
        setSelectedAdmCd(initial?.adm_cd ?? null)
      })
      .catch((err) => {
        if (!mounted) return
        setError(err instanceof Error ? err.message : '데이터를 불러오지 못했습니다.')
      })

    return () => {
      mounted = false
    }
  }, [])

  const selectedDong = useMemo(() => {
    if (!dataset) return null
    return dataset.dongs.find((d) => d.adm_cd === selectedAdmCd) ?? dataset.dongs[0] ?? null
  }, [dataset, selectedAdmCd])

  const summaryStats = useMemo(() => {
    if (!dataset) return { total: 0, q2Count: 0, totalGap: 0 }
    const q2 = dataset.dongs.filter((d) => d.quadrant === 'Q2')
    return {
      total: dataset.dongs.length,
      q2Count: q2.length,
      totalGap: q2.reduce((s, d) => s + Math.max(0, d.gap), 0),
    }
  }, [dataset])

  const handleSelectOnMap = (admCd: string, shouldFly = false) => {
    setSelectedAdmCd(admCd)
    if (shouldFly) setFlySignal((n) => n + 1)
  }

  const handleSelectAndOpenDetail = (admCd: string) => {
    setSelectedAdmCd(admCd)
    setDetailOpen(true)
  }

  const handleJumpToMap = (admCd: string) => {
    setSelectedAdmCd(admCd)
    setActiveTab('map')
    setTimeout(() => setFlySignal((n) => n + 1), 120)
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-center">
        <AlertCircle className="h-8 w-8 text-[#c94a3f]" />
        <h1 className="mt-3 text-[16px] font-semibold text-[var(--text)]">데이터 로딩 오류</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">{error}</p>
      </div>
    )
  }

  if (!dataset || !geojson || !selectedDong) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] text-[var(--text-secondary)]">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        <p className="mt-3 text-[13px]">서울 행정동 데이터를 불러오는 중...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors">
      <HeaderBar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab)
          window.scrollTo({ top: 0 })
        }}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        isSampleData={dataset.meta.isSampleData}
        onOpenSchema={() => setSchemaOpen(true)}
      />

      {activeTab === 'map' && (
        <main className="mx-auto flex max-w-[1680px] flex-col gap-3 p-3.5 lg:h-[calc(100vh-56px)] lg:overflow-hidden lg:p-5">
          {/* Ultra-clean 3-metric summary bar */}
          <div className="grid shrink-0 grid-cols-3 gap-2.5 sm:gap-3">
            <div className="card-surface flex items-baseline justify-between rounded-xl px-4 py-2.5">
              <span className="text-[12px] font-medium text-[var(--text-muted)]">전체 행정동</span>
              <span className="font-mono text-[18px] font-semibold text-[var(--text)] tabular-nums">
                {summaryStats.total}
                <span className="ml-0.5 text-[11px] font-normal text-[var(--text-muted)]">개</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setQuadrantFilter((prev) => (prev === 'Q2' ? 'ALL' : 'Q2'))}
              className={`card-surface flex items-baseline justify-between rounded-xl px-4 py-2.5 text-left transition ${
                quadrantFilter === 'Q2' ? 'ring-1 ring-[#c44b41]/50' : ''
              }`}
            >
              <span className="flex items-center gap-1 text-[12px] font-medium text-[#c44b41] dark:text-[#e07268]">
                <span>심야 매출 부족</span>
                <HelpTip
                  text="방문 수요는 많지만 밤 11시 이후 매출이 크게 빠지는 동네입니다. 누르면 지도에서 해당 동네만 강조됩니다."
                  align="left"
                />
              </span>
              <span className="font-mono text-[18px] font-semibold text-[#c44b41] tabular-nums dark:text-[#e07268]">
                {summaryStats.q2Count}
                <span className="ml-0.5 text-[11px] font-normal opacity-80">개</span>
              </span>
            </button>

            <div className="card-surface flex items-baseline justify-between rounded-xl px-4 py-2.5">
              <span className="flex items-center gap-1 text-[12px] font-medium text-[var(--text-muted)]">
                <span>월 부족 매출 합계</span>
                <HelpTip
                  text="심야 매출 부족 동네들의 예상 매출에서 실제 매출을 뺀 월 합계입니다."
                  align="right"
                />
              </span>
              <span className="font-mono text-[18px] font-semibold text-[var(--text)] tabular-nums">
                {formatBillion(summaryStats.totalGap, 0)}
              </span>
            </div>
          </div>

          {/* Spacious Map + Calm Summary Card */}
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 lg:grid-cols-[1fr_360px]">
            <div className="h-[58vh] min-h-[420px] lg:h-full">
              <SeoulMap
                geojson={geojson}
                dataset={dataset}
                theme={theme}
                selectedAdmCd={selectedDong.adm_cd}
                onSelect={handleSelectOnMap}
                quadrantFilter={quadrantFilter}
                onQuadrantFilterChange={setQuadrantFilter}
                is3D={is3D}
                onToggle3D={setIs3D}
                showCurrentRoute={showCurrentRoute}
                onToggleCurrentRoute={setShowCurrentRoute}
                showProposedRoute={showProposedRoute}
                onToggleProposedRoute={setShowProposedRoute}
                flySignal={flySignal}
              />
            </div>

            <div className="min-h-[420px] lg:h-full lg:min-h-0">
              <DongSummaryCard
                dataset={dataset}
                dong={selectedDong}
                theme={theme}
                onOpenDetail={() => setDetailOpen(true)}
                onSelectDong={(cd) => handleSelectOnMap(cd, true)}
              />
            </div>
          </div>
        </main>
      )}

      {activeTab === 'quadrant' && (
        <QuadrantTab
          dataset={dataset}
          theme={theme}
          selectedAdmCd={selectedDong.adm_cd}
          onSelectDong={handleSelectAndOpenDetail}
        />
      )}

      {activeTab === 'ranking' && (
        <RankingTab
          dataset={dataset}
          theme={theme}
          onSelectDong={handleSelectAndOpenDetail}
          onViewOnMap={handleJumpToMap}
        />
      )}

      <DongDetailDrawer
        open={detailOpen}
        dong={selectedDong}
        dataset={dataset}
        theme={theme}
        onClose={() => setDetailOpen(false)}
        onViewOnMap={activeTab === 'map' ? undefined : handleJumpToMap}
      />

      <DataSchemaModal
        open={schemaOpen}
        onClose={() => setSchemaOpen(false)}
        totalDongs={dataset.meta.totalDongs}
      />
    </div>
  )
}

export default App
