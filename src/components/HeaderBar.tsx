import { Database, LayoutGrid, ListOrdered, Map as MapIcon, Moon, Sun } from 'lucide-react'
import { cn } from '../utils/format'

export type MainTab = 'map' | 'quadrant' | 'ranking'

interface HeaderBarProps {
  activeTab: MainTab
  onTabChange: (tab: MainTab) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  isSampleData: boolean
  onOpenSchema: () => void
}

const TABS: Array<{ id: MainTab; label: string; icon: typeof MapIcon }> = [
  { id: 'map', label: '지도 보기', icon: MapIcon },
  { id: 'quadrant', label: '4사분면 비교', icon: LayoutGrid },
  { id: 'ranking', label: '우선순위 표', icon: ListOrdered },
]

export function HeaderBar({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  isSampleData,
  onOpenSchema,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-40 h-[56px] w-full border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1680px] items-center justify-between gap-3 px-4 lg:px-6">
        {/* Title */}
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#c94a3f]" />
          <h1 className="truncate text-[15px] font-bold tracking-[-0.02em] text-[var(--text)]">
            서울 심야 상권 지도
          </h1>
        </div>

        {/* 3 Clear Navigation Tabs */}
        <nav
          aria-label="화면 전환"
          className="flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition',
                  active
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            )
          })}
        </nav>

        {/* Right utilities */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)]"
            title={theme === 'light' ? '어두운 화면으로 전환' : '밝은 화이트 모드로 전환'}
            aria-label={theme === 'light' ? '어두운 화면으로 전환' : '밝은 화이트 모드로 전환'}
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">다크 모드</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">화이트 모드</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSchema}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)]"
            title="데이터 정보 및 교체 방법"
          >
            <Database className="h-3 w-3 text-amber-600 dark:text-amber-400" />
            <span className="hidden sm:inline">{isSampleData ? '예시 데이터' : '데이터 정보'}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
