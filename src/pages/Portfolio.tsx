import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronUp, ChevronDown, ChevronsUpDown, Search,
  Plus, Download, RefreshCw, Brain, Trash2, Upload, FileDown
} from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'
import { formatPLN, formatPercent, formatNumber } from '@/utils/format'
import type { Position, SortConfig } from '@/types'
import ImportModal from '@/components/portfolio/ImportModal'
import AddPositionModal from '@/components/portfolio/AddPositionModal'
import PositionDrawer from '@/components/portfolio/PositionDrawer'
import AIScoreBadge from '@/components/ui/AIScoreBadge'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'

function SortIcon({ field, sortConfig }: { field: string; sortConfig: SortConfig }) {
  if (sortConfig.field !== field) return <ChevronsUpDown className="w-3 h-3 opacity-30" />
  return sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3 text-accent" /> : <ChevronDown className="w-3 h-3 text-accent" />
}

export default function Portfolio() {
  const { filteredPositions, setSortConfig, sortConfig, setFilterConfig, filterConfig,
          metrics, removePosition, clearPortfolio } = usePortfolioStore()

  const [importOpen, setImportOpen]   = useState(false)
  const [addOpen, setAddOpen]         = useState(false)
  const [drawerPos, setDrawerPos]     = useState<Position | null>(null)

  const positions = filteredPositions()

  const handleSort = (field: string) => {
    setSortConfig({
      field,
      direction: sortConfig.field === field && sortConfig.direction === 'desc' ? 'asc' : 'desc',
    })
  }

  const handleDelete = (pos: Position, e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm(`Usunąć ${pos.ticker} z portfela?`)) {
      removePosition(pos.id)
      toast.success(`${pos.ticker} usunięty`)
    }
  }

  const handleClearAll = () => {
    if (confirm('Usunąć WSZYSTKIE pozycje z portfela? Tej operacji nie można cofnąć.')) {
      clearPortfolio()
      toast.success('Portfel wyczyszczony')
    }
  }

  const exportCSV = () => {
    const pos = filteredPositions()
    const headers = ['ticker','name','quantity','averagePrice','currency','sector','country','exchange',
                     'totalCost','currentValue','gainLossPLN','gainLossPercent','portfolioWeight']
    const rows = pos.map(p => headers.map(h => String((p as Record<string,unknown>)[h] ?? '')))
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `portfel-${new Date().toISOString().slice(0,10)}.csv`
    a.click(); URL.revokeObjectURL(a.href)
    toast.success('Eksport CSV gotowy!')
  }

  const exportExcel = () => {
    const pos = filteredPositions()
    const data = pos.map(p => ({
      Ticker: p.ticker, Nazwa: p.name, Kraj: p.country, Sektor: p.sector,
      Waluta: p.currency, Ilość: p.quantity, 'Śr. cena': p.averagePrice,
      'Akt. cena': p.currentPrice ?? p.averagePrice,
      'Koszt PLN': p.totalCost, 'Wart. PLN': p.currentValue ?? p.totalCost,
      'Zysk PLN': p.gainLossPLN ?? 0,
      'Zysk %': ((p.gainLossPercent ?? 0) * 100).toFixed(2) + '%',
      'Udział %': ((p.portfolioWeight ?? 0) * 100).toFixed(2) + '%',
    }))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Portfel')
    XLSX.writeFile(wb, `portfel-${new Date().toISOString().slice(0,10)}.xlsx`)
    toast.success('Eksport Excel gotowy!')
  }

  const cols = [
    { key: 'ticker',       label: 'Spółka',     w: 'min-w-[180px]', sortable: true,
      render: (p: Position) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-surface-float border border-surface-border flex items-center justify-center flex-shrink-0">
            {p.logoUrl
              ? <img src={p.logoUrl} alt="" className="w-full h-full object-cover rounded-lg" />
              : <span className="text-xs font-bold text-ink-secondary">{p.ticker.slice(0,2)}</span>
            }
          </div>
          <div>
            <div className="text-sm font-mono font-semibold text-ink-primary">{p.ticker}</div>
            <div className="text-2xs text-ink-muted truncate max-w-[110px]">{p.name}</div>
          </div>
        </div>
      )
    },
    { key: 'country',  label: 'Kraj',     sortable: true, render: (p: Position) => <span className="text-xs text-ink-secondary">{p.country}</span> },
    { key: 'sector',   label: 'Sektor',   sortable: true,
      render: (p: Position) => (
        <span className="px-2 py-0.5 text-2xs rounded-pill bg-surface-float text-ink-secondary border border-surface-border truncate block max-w-[110px]">
          {p.sector}
        </span>
      )
    },
    { key: 'currency', label: 'Waluta',   sortable: true, render: (p: Position) => <span className="text-xs font-mono text-ink-muted">{p.currency}</span> },
    { key: 'quantity', label: 'Ilość',    sortable: true, align: 'right' as const,
      render: (p: Position) => <span className="text-sm font-mono text-ink-secondary">{formatNumber(p.quantity, 4)}</span>
    },
    { key: 'averagePrice', label: 'Śr. cena', sortable: true, align: 'right' as const,
      render: (p: Position) => <span className="text-sm font-mono text-ink-secondary">{formatNumber(p.averagePrice, 2)}</span>
    },
    { key: 'currentPrice', label: 'Akt. cena', sortable: true, align: 'right' as const,
      render: (p: Position) => (
        <div className="text-right">
          <div className="text-sm font-mono text-ink-primary">{formatNumber(p.currentPrice ?? p.averagePrice, 2)}</div>
          {p.dayChangePercent != null && (
            <div className={cn('text-2xs font-mono', p.dayChangePercent >= 0 ? 'text-bull' : 'text-bear')}>
              {p.dayChangePercent >= 0 ? '+' : ''}{formatPercent(p.dayChangePercent)}
            </div>
          )}
        </div>
      )
    },
    { key: 'totalCost', label: 'Koszt', sortable: true, align: 'right' as const,
      render: (p: Position) => <span className="text-sm font-mono text-ink-secondary">{formatPLN(p.totalCost)}</span>
    },
    { key: 'currentValue', label: 'Wartość', sortable: true, align: 'right' as const,
      render: (p: Position) => <span className="text-sm font-mono font-semibold text-ink-primary">{formatPLN(p.currentValue ?? p.totalCost)}</span>
    },
    { key: 'gainLossPLN', label: 'Zysk PLN', sortable: true, align: 'right' as const,
      render: (p: Position) => {
        const v = p.gainLossPLN ?? 0
        return <span className={cn('text-sm font-mono font-semibold', v >= 0 ? 'text-bull' : 'text-bear')}>{v >= 0 ? '+' : ''}{formatPLN(v)}</span>
      }
    },
    { key: 'gainLossPercent', label: 'Zysk %', sortable: true, align: 'right' as const,
      render: (p: Position) => {
        const v = p.gainLossPercent ?? 0
        return <span className={cn('text-sm font-mono font-semibold', v >= 0 ? 'text-bull' : 'text-bear')}>{v >= 0 ? '+' : ''}{formatPercent(v)}</span>
      }
    },
    { key: 'portfolioWeight', label: 'Udział', sortable: true, align: 'right' as const,
      render: (p: Position) => (
        <div className="flex items-center gap-2 justify-end">
          <div className="w-12 h-1 bg-surface-muted rounded-full overflow-hidden">
            <div className="h-full bg-accent rounded-full" style={{ width: `${((p.portfolioWeight ?? 0) * 100).toFixed(1)}%` }} />
          </div>
          <span className="text-xs font-mono text-ink-secondary w-10 text-right">{formatPercent(p.portfolioWeight)}</span>
        </div>
      )
    },
    { key: 'aiScore', label: 'AI', sortable: true, align: 'center' as const,
      render: (p: Position) => <AIScoreBadge score={p.aiScore} risk={p.aiRisk} />
    },
    { key: 'actions', label: '', sortable: false,
      render: (p: Position) => (
        <button onClick={(e) => handleDelete(p, e)}
          className="p-1.5 opacity-0 group-hover:opacity-100 text-ink-disabled hover:text-bear hover:bg-bear/10 rounded-lg transition-all">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )
    },
  ]

  return (
    <div className="flex flex-col h-full p-6 gap-4">

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
          <input type="text" placeholder="Szukaj (ticker, nazwa)…"
            value={filterConfig.search ?? ''}
            onChange={e => setFilterConfig({ search: e.target.value })}
            className="w-full pl-9 pr-4 py-2 text-sm bg-surface-overlay border border-surface-border
                       rounded-lg text-ink-primary placeholder-ink-disabled
                       focus:outline-none focus:border-accent/50 transition-all"
          />
        </div>

        <div className="hidden md:flex items-center gap-4 text-xs text-ink-muted">
          <span><span className="text-ink-primary font-semibold">{positions.length}</span> pozycji</span>
          {metrics && (
            <span>Razem: <span className={cn('font-semibold', metrics.totalGainLoss >= 0 ? 'text-bull' : 'text-bear')}>
              {metrics.totalGainLoss >= 0 ? '+' : ''}{formatPLN(metrics.totalGainLoss)}
            </span></span>
          )}
        </div>

        <div className="flex-1" />

        {positions.length > 0 && (
          <>
            <button onClick={exportCSV}
              className="flex items-center gap-1.5 px-3 py-2 text-xs text-ink-secondary bg-surface-overlay border border-surface-border rounded-lg hover:border-surface-muted transition-all">
              <FileDown className="w-3.5 h-3.5" /> CSV
            </button>
            <button onClick={exportExcel}
              className="flex items-center gap-1.5 px-3 py-2 text-xs text-ink-secondary bg-surface-overlay border border-surface-border rounded-lg hover:border-surface-muted transition-all">
              <Download className="w-3.5 h-3.5" /> Excel
            </button>
            <button onClick={handleClearAll}
              className="flex items-center gap-1.5 px-3 py-2 text-xs text-bear bg-bear/10 border border-bear/20 rounded-lg hover:bg-bear/20 transition-all">
              <Trash2 className="w-3.5 h-3.5" /> Wyczyść
            </button>
          </>
        )}

        <button onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 px-3 py-2 text-sm text-ink-secondary bg-surface-overlay border border-surface-border rounded-lg hover:border-accent/40 hover:text-accent transition-all">
          <Plus className="w-4 h-4" /> Dodaj ręcznie
        </button>

        <button onClick={() => setImportOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-accent text-white rounded-lg hover:opacity-90 shadow-glow active:scale-95 transition-all">
          <Upload className="w-4 h-4" /> Importuj CSV
        </button>
      </div>

      {/* Empty state */}
      {positions.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-surface-float border border-surface-border flex items-center justify-center">
            <Brain className="w-8 h-8 text-ink-disabled" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-ink-primary">Portfel jest pusty</h3>
            <p className="text-sm text-ink-muted mt-1 max-w-sm">
              Zaimportuj plik CSV z brokera lub dodaj pozycje ręcznie
            </p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setImportOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-accent text-white text-sm font-semibold rounded-lg hover:opacity-90 shadow-glow">
              <Upload className="w-4 h-4" /> Importuj CSV / Excel
            </button>
            <button onClick={() => setAddOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 text-sm text-ink-secondary bg-surface-overlay border border-surface-border rounded-lg hover:border-accent/40 hover:text-ink-primary transition-all">
              <Plus className="w-4 h-4" /> Dodaj ręcznie
            </button>
          </div>
          <p className="text-xs text-ink-disabled">Obsługiwane formaty: CSV, XLSX, XLS, wklejanie z tabeli</p>
        </div>
      )}

      {/* Table */}
      {positions.length > 0 && (
        <div className="flex-1 overflow-auto rounded-glass border border-surface-border bg-surface-raised/50">
          <table className="w-full border-collapse min-w-[1400px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-surface-raised border-b border-surface-border">
                {cols.map(col => (
                  <th key={col.key}
                    onClick={() => col.sortable && handleSort(col.key)}
                    className={cn(
                      'px-4 py-3 text-2xs font-semibold uppercase tracking-widest text-ink-disabled select-none whitespace-nowrap',
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left',
                      col.sortable && 'cursor-pointer hover:text-ink-muted transition-colors',
                      col.key === 'ticker' ? 'min-w-[180px]' : ''
                    )}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      {col.sortable && <SortIcon field={col.key} sortConfig={sortConfig} />}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {positions.map((pos, i) => (
                  <motion.tr key={pos.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15, delay: Math.min(i * 0.02, 0.3) }}
                    onClick={() => setDrawerPos(pos)}
                    className="border-b border-surface-border/50 cursor-pointer hover:bg-surface-float transition-colors group"
                  >
                    {cols.map(col => (
                      <td key={col.key}
                        className={cn('px-4 py-3',
                          col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''
                        )}
                      >
                        {col.render(pos)}
                      </td>
                    ))}
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>

            {/* Footer totals */}
            {metrics && (
              <tfoot className="sticky bottom-0 bg-surface-raised border-t-2 border-surface-border">
                <tr>
                  <td colSpan={7} className="px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">
                    Suma ({positions.length} pozycji)
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-mono font-semibold text-ink-primary">{formatPLN(metrics.totalCost)}</td>
                  <td className="px-4 py-3 text-right text-sm font-mono font-bold text-ink-primary">{formatPLN(metrics.totalValue)}</td>
                  <td className={cn('px-4 py-3 text-right text-sm font-mono font-bold', metrics.totalGainLoss >= 0 ? 'text-bull' : 'text-bear')}>
                    {metrics.totalGainLoss >= 0 ? '+' : ''}{formatPLN(metrics.totalGainLoss)}
                  </td>
                  <td className={cn('px-4 py-3 text-right text-sm font-mono font-bold', metrics.totalGainLoss >= 0 ? 'text-bull' : 'text-bear')}>
                    {metrics.totalGainLoss >= 0 ? '+' : ''}{formatPercent(metrics.totalGainLossPercent)}
                  </td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      {importOpen && <ImportModal onClose={() => setImportOpen(false)} />}
      {addOpen    && <AddPositionModal onClose={() => setAddOpen(false)} />}
      {drawerPos  && <PositionDrawer position={drawerPos} onClose={() => setDrawerPos(null)} />}
    </div>
  )
}
