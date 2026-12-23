import { Check, Copy, Download, FileJson, X } from 'lucide-react'
import { useState } from 'react'

interface DataSchemaModalProps {
  open: boolean
  onClose: () => void
  totalDongs: number
}

const SAMPLE_SNIPPET = `{
  "meta": {
    "title": "서울 심야 상권 지도",
    "isSampleData": false,
    "totalDongs": 425,
    "expectedMedian": 36.0,
    "actualMedian": 36.0
  },
  "dongs": [
    {
      "adm_cd": "1168064000",
      "adm_nm": "역삼1동",
      "gu_nm": "강남구",
      "quadrant": "Q1",
      "expected": 118.4,
      "actual": 114.2,
      "gap": 4.2,
      "retentionRate": 69.2,
      "shapBase": 24.5,
      "shap": [
        { "feature": "night_pop", "label": "심야 체류인구", "value": 34.0 }
      ]
    }
  ]
}`

export function DataSchemaModal({ open, onClose, totalDongs }: DataSchemaModalProps) {
  const [copied, setCopied] = useState(false)
  if (!open) return null

  const copySnippet = async () => {
    await navigator.clipboard?.writeText(SAMPLE_SNIPPET)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-[2px] dark:bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FileJson className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-[15px] font-bold text-[var(--text)]">데이터 안내</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)]"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
            <div>
              <div className="text-[12px] font-semibold text-[var(--text)]">
                전체 시스템 이해 가이드 (.md)
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                화면 구성, 4가지 유형 설명, 데이터 교체 방법을 정리한 문서입니다.
              </p>
            </div>
            <a
              href={`${import.meta.env.BASE_URL}SYSTEM_GUIDE.md`}
              download="서울_심야_상권_시스템_가이드.md"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11.5px] font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span>가이드 다운로드</span>
            </a>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-100">
            서울 {totalDongs}개 행정동 경계와 반딧불이 01 정류장은 실제 위치이며, 매출과 요인 분석 수치는 화면 확인용 <strong>예시 데이터</strong>입니다.
          </div>

          <p className="text-[12px]">
            실제 분석 결과로 바꾸려면 아래 두 파일만 덮어쓰고 다시 빌드하면 됩니다.
          </p>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <div className="font-mono text-[11px] font-semibold text-[var(--text)]">
                public/data/seoul_dongs.geojson
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">행정동 경계 파일</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <div className="font-mono text-[11px] font-semibold text-[var(--text)]">
                public/data/dongs_analysis.json
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">매출·유형·SHAP 분석 JSON</p>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">JSON 예시 구조</span>
              <button
                type="button"
                onClick={copySnippet}
                className="flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? '복사됨' : '복사'}</span>
              </button>
            </div>
            <pre className="max-h-48 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text)]">
              {SAMPLE_SNIPPET}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
