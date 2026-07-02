import { TrendingUp, TrendingDown, Activity } from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'
import { formatPLN, formatPercent } from '@/utils/format'

export function TopPositionsCard() {
  const { enrichedPositions } = usePortfolioStore()
  const top = enrichedPositions()
    .sort((a, b) => (b.currentValue ?? 0) - (a.currentValue ?? 0))
    .slice(0, 6)

  return (
    <div className="bg-glass border border-surface-border rounded-glass p-5 backdrop-blur-glass shadow-card">
      <h3 className="text-xs font-semibold text-ink-disabled uppercase tracking-widest mb-4">
        Top pozycji wg wartości
      </h3>
      <div className="space-y-2">
        {top.map(pos => {
          const gain = pos.gainLossPercent ?? 0
          return (
            <div key={pos.id} className="flex items-center gap-3 hover:bg-surface-float
                                          rounded-lg px-2 py-1.5 -mx-2 transition-colors cursor-pointer">
              <div className="w-7 h-7 rounded-lg bg-surface-float border border-surface-border
                              flex items-center justify-center text-2xs font-bold text-ink-secondary flex-shrink-0">
                {pos.ticker.slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-mono font-semibold text-ink-primary">{pos.ticker}</div>
                <div className="text-2xs text-ink-muted truncate">{pos.sector}</div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-sm font-mono text-ink-primary">
                  {formatPLN(pos.currentValue ?? 0)}
                </div>
                <div className={cn('text-2xs font-mono', gain >= 0 ? 'text-bull' : 'text-bear')}>
                  {gain >= 0 ? '+' : ''}{formatPercent(gain)}
                </div>
              </div>
              <div className="flex-shrink-0">
                {gain >= 0
                  ? <TrendingUp className="w-4 h-4 text-bull" />
                  : <TrendingDown className="w-4 h-4 text-bear" />
                }
              </div>
            </div>
          )
        })}
        {top.length === 0 && (
          <div className="text-center py-6 text-ink-muted text-sm">Brak pozycji</div>
        )}
      </div>
    </div>
  )
}

export function RecentActivityCard() {
  const mockActivity = [
    { id:'1', type:'import',    desc:'Zaimportowano 24 pozycje z CSV',                    time:'2 godz. temu',   color:'#22D3A5' },
    { id:'2', type:'dividend',  desc:'Dywidenda PKN: +342,00 PLN',                        time:'wczoraj',        color:'#3B82F6' },
    { id:'3', type:'ai',        desc:'AI Score zaktualizowany: 74/100',                   time:'3 dni temu',     color:'#8B5CF6' },
    { id:'4', type:'alert',     desc:'Alert wyzwolony: NVDA > 900 USD',                   time:'tydzień temu',   color:'#F59E0B' },
    { id:'5', type:'price',     desc:'Kurs CDR spadł o -8.3% (alert Stop Loss)',          time:'2 tyg. temu',    color:'#F4545E' },
  ]

  return (
    <div className="bg-glass border border-surface-border rounded-glass p-5 backdrop-blur-glass shadow-card">
      <h3 className="text-xs font-semibold text-ink-disabled uppercase tracking-widest mb-4 flex items-center gap-2">
        <Activity className="w-3.5 h-3.5" /> Ostatnia aktywność
      </h3>
      <div className="space-y-3">
        {mockActivity.map(a => (
          <div key={a.id} className="flex items-start gap-3">
            <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
              style={{ background: a.color, boxShadow: `0 0 4px ${a.color}` }} />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-ink-secondary leading-relaxed">{a.desc}</p>
              <p className="text-2xs text-ink-disabled mt-0.5">{a.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TopPositionsCard
