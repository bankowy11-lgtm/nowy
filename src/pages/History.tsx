// History.tsx
import { History as HistoryIcon, GitCompare } from 'lucide-react'
import { formatDate, formatPLN } from '@/utils/format'

export default function History() {
  const mockVersions = [
    { id: 'v3', version: 3, date: '2024-03-15T12:00:00Z', positions: 24, totalValue: 187_000, source: 'CSV import' },
    { id: 'v2', version: 2, date: '2024-02-01T09:00:00Z', positions: 20, totalValue: 162_000, source: 'Ręczny wpis' },
    { id: 'v1', version: 1, date: '2024-01-01T08:00:00Z', positions: 15, totalValue: 120_000, source: 'CSV import' },
  ]
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-2xl text-ink-primary flex items-center gap-3">
            <HistoryIcon className="w-6 h-6 text-accent" /> Historia wersji
          </h2>
          <p className="text-sm text-ink-muted mt-1">Każdy import tworzy nową wersję portfela</p>
        </div>
      </div>
      <div className="space-y-3">
        {mockVersions.map((v, i) => (
          <div key={v.id} className="flex items-center justify-between p-5 bg-glass border border-surface-border rounded-glass">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-accent-dim border border-accent/30
                              flex items-center justify-center text-sm font-bold text-accent">
                v{v.version}
              </div>
              <div>
                <div className="text-sm font-semibold text-ink-primary">
                  {i === 0 ? '🟢 Aktualna wersja' : `Wersja ${v.version}`}
                </div>
                <div className="text-xs text-ink-muted mt-0.5">
                  {formatDate(v.date, 'long')} · {v.source} · {v.positions} pozycji
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm font-mono font-semibold text-ink-primary">{formatPLN(v.totalValue)}</div>
                <div className="text-2xs text-ink-muted">Wartość portfela</div>
              </div>
              {i > 0 && (
                <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-accent
                                   border border-accent/30 bg-accent-dim rounded-lg hover:bg-accent/20 transition-colors">
                  <GitCompare className="w-3.5 h-3.5" /> Porównaj
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
