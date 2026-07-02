// ─── Watchlist.tsx ────────────────────────────────────────────
import { useState } from 'react'
import { Eye, Plus, Trash2, TrendingUp } from 'lucide-react'
import { formatDate } from '@/utils/format'
import toast from 'react-hot-toast'
import type { WatchlistItem } from '@/types'

const MOCK_WATCHLIST: WatchlistItem[] = [
  { id:'1', userId:'u', ticker:'MSFT', name:'Microsoft Corporation', addedAt:'2024-01-10T10:00:00Z', targetPrice:450, aiScore:88 },
  { id:'2', userId:'u', ticker:'ASML', name:'ASML Holding',          addedAt:'2024-02-05T10:00:00Z', targetPrice:800, aiScore:82 },
  { id:'3', userId:'u', ticker:'LPP',  name:'LPP SA',                addedAt:'2024-03-01T10:00:00Z', targetPrice:20000, aiScore:74 },
]

export default function Watchlist() {
  const [items, setItems] = useState<WatchlistItem[]>(MOCK_WATCHLIST)
  const [newTicker, setNewTicker] = useState('')

  const add = () => {
    if (!newTicker.trim()) return
    const item: WatchlistItem = {
      id: crypto.randomUUID(), userId: 'u',
      ticker: newTicker.toUpperCase(), name: newTicker.toUpperCase(),
      addedAt: new Date().toISOString(),
    }
    setItems(p => [item, ...p])
    setNewTicker('')
    toast.success(`${item.ticker} dodano do obserwowanych`)
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-accent-dim border border-accent/30 flex items-center justify-center">
          <Eye className="w-5 h-5 text-accent" />
        </div>
        <h2 className="font-display font-bold text-2xl text-ink-primary">Obserwowane</h2>
      </div>

      <div className="flex gap-2">
        <input
          value={newTicker} onChange={e => setNewTicker(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && add()}
          placeholder="Ticker (np. AAPL)…"
          className="flex-1 px-3 py-2 bg-surface-overlay border border-surface-border rounded-lg text-sm
                     text-ink-primary placeholder-ink-disabled focus:outline-none focus:border-accent/50"
        />
        <button onClick={add} className="flex items-center gap-1.5 px-4 py-2 bg-accent text-white text-sm rounded-lg hover:opacity-90">
          <Plus className="w-4 h-4" />Dodaj
        </button>
      </div>

      <div className="space-y-2">
        {items.map(item => (
          <div key={item.id} className="flex items-center justify-between p-4 bg-glass border border-surface-border
                                        rounded-card hover:bg-surface-float transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-surface-float border border-surface-border
                              flex items-center justify-center text-xs font-bold text-ink-secondary">
                {item.ticker.slice(0,2)}
              </div>
              <div>
                <div className="text-sm font-mono font-semibold text-ink-primary">{item.ticker}</div>
                <div className="text-xs text-ink-muted">{item.name} · Dodano: {formatDate(item.addedAt, 'relative')}</div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {item.aiScore && (
                <div className="text-xs font-mono text-accent border border-accent/30 bg-accent-dim
                                rounded-pill px-2 py-0.5">{item.aiScore}</div>
              )}
              {item.targetPrice && (
                <div className="text-xs text-ink-muted">
                  Cel: <span className="text-bull font-mono">{item.targetPrice}</span>
                </div>
              )}
              <button onClick={() => setItems(p => p.filter(i => i.id !== item.id))}
                className="p-1.5 text-ink-disabled hover:text-bear hover:bg-bear/10 rounded-lg transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
