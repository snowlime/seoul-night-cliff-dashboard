import { HelpCircle } from 'lucide-react'
import { useState } from 'react'

interface HelpTipProps {
  text: string
  align?: 'left' | 'center' | 'right'
}

export function HelpTip({ text, align = 'center' }: HelpTipProps) {
  const [open, setOpen] = useState(false)

  const posClass =
    align === 'left'
      ? 'left-0'
      : align === 'right'
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2'

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        aria-label="설명 보기"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute top-full z-50 mt-1.5 w-56 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-normal leading-[1.45] text-slate-600 shadow-lg dark:border-white/15 dark:bg-[#1e222d] dark:text-slate-200 ${posClass}`}
        >
          {text}
        </span>
      )}
    </span>
  )
}
