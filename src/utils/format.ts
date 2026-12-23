export function cn(...inputs: Array<string | false | null | undefined>): string {
  return inputs.filter(Boolean).join(' ')
}

export function formatBillion(val: number, decimals = 1): string {
  const abs = Math.abs(val)
  const formatted = abs.toLocaleString('ko-KR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return val < 0 ? `-₩${formatted}억` : `₩${formatted}억`
}

export function formatSignedBillion(val: number, decimals = 1): string {
  const sign = val > 0 ? '+' : val < 0 ? '-' : ''
  const formatted = Math.abs(val).toLocaleString('ko-KR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `${sign}${formatted}억`
}

export function formatPct(val: number, signed = false): string {
  const sign = signed && val > 0 ? '+' : ''
  return `${sign}${val.toFixed(1)}%`
}
