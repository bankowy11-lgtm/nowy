export function formatPLN(value?: number | null, showCurrency = true): string {
  if (value === undefined || value === null || isNaN(value)) return '—'
  const formatted = new Intl.NumberFormat('pl-PL', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(value)
  return showCurrency ? `${formatted} PLN` : formatted
}

export function formatPercent(value?: number | null, opts: { decimals?: number; showSign?: boolean } = {}): string {
  if (value === undefined || value === null || isNaN(value)) return '—'
  const { decimals = 2, showSign = true } = opts
  const pct = (value * 100).toFixed(decimals)
  const prefix = showSign && value > 0 ? '+' : ''
  return `${prefix}${pct}%`
}

export function formatNumber(value?: number | null, decimals = 2): string {
  if (value === undefined || value === null || isNaN(value)) return '—'
  return new Intl.NumberFormat('pl-PL', {
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(value)
}

export function formatDate(date: string | Date, format: 'short' | 'long' | 'relative' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return '—'
  if (format === 'relative') {
    const diff = Date.now() - d.getTime()
    const days = Math.floor(diff / 86_400_000)
    if (days === 0) return 'dzisiaj'
    if (days === 1) return 'wczoraj'
    if (days < 7)  return `${days} dni temu`
    if (days < 30) return `${Math.floor(days / 7)} tyg. temu`
    return `${Math.floor(days / 30)} mies. temu`
  }
  return d.toLocaleDateString('pl-PL', format === 'long'
    ? { day: '2-digit', month: 'long', year: 'numeric' }
    : { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatCompact(value: number, currency = 'PLN'): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M ${currency}`
  if (abs >= 1_000)     return `${(value / 1_000).toFixed(1)}k ${currency}`
  return `${value.toFixed(2)} ${currency}`
}
