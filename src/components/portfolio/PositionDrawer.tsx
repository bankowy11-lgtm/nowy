import { motion, AnimatePresence } from 'framer-motion'
import { X, TrendingUp, TrendingDown, ExternalLink, Brain,
         DollarSign, BarChart2, Calendar, Tag, Edit3 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatPLN, formatPercent, formatNumber, formatDate } from '@/utils/format'
import type { Position } from '@/types'
import AIScoreBadge from '@/components/ui/AIScoreBadge'

interface Props {
  position: Position | null
  onClose: () => void
}

function Row({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-surface-border/50 last:border-0">
      <span className="text-xs text-ink-muted">{label}</span>
      <span className={cn('text-sm text-ink-primary', mono && 'font-mono')}>
        {value}
      </span>
    </div>
  )
}

export default function PositionDrawer({ position, onClose }: Props) {
  if (!position) return null

  const gainLoss    = position.gainLossPLN ?? 0
  const gainLossPct = position.gainLossPercent ?? 0
  const isProfit    = gainLoss >= 0

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-40">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/50 backdrop-blur-xs"
        />

        {/* Drawer */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="absolute right-0 top-0 bottom-0 w-full max-w-sm
                     bg-surface-overlay border-l border-surface-border
                     flex flex-col overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className={cn(
            'p-5 flex items-start justify-between flex-shrink-0',
            isProfit ? 'bg-bull-gradient' : 'bg-bear-gradient'
          )}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface-float border border-surface-border
                              flex items-center justify-center overflow-hidden">
                {position.logoUrl
                  ? <img src={position.logoUrl} alt={position.ticker} className="w-full h-full object-cover" />
                  : <span className="text-sm font-bold text-ink-secondary">{position.ticker.slice(0, 2)}</span>
                }
              </div>
              <div>
                <div className="font-mono font-bold text-ink-primary">{position.ticker}</div>
                <div className="text-xs text-ink-muted max-w-[180px] truncate">{position.name}</div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-ink-muted hover:text-ink-primary
                         hover:bg-surface-float transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* P&L Banner */}
          <div className="px-5 py-3 flex items-center justify-between bg-surface-raised border-b border-surface-border">
            <div>
              <div className="text-2xs text-ink-muted mb-0.5">Aktualna wartość</div>
              <div className="font-mono font-bold text-lg text-ink-primary">
                {formatPLN(position.currentValue ?? position.totalCost)}
              </div>
            </div>
            <div className="text-right">
              <div className={cn(
                'flex items-center gap-1 font-mono font-semibold text-base',
                isProfit ? 'text-bull' : 'text-bear'
              )}>
                {isProfit ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                {isProfit ? '+' : ''}{formatPLN(gainLoss)}
              </div>
              <div className={cn('text-xs font-mono', isProfit ? 'text-bull' : 'text-bear')}>
                {isProfit ? '+' : ''}{formatPercent(gainLossPct)}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5">

            {/* AI Score */}
            {position.aiScore != null && (
              <div className="p-4 bg-accent-gradient border border-accent/20 rounded-card flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-accent-dim flex items-center justify-center flex-shrink-0">
                  <Brain className="w-4 h-4 text-accent" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-ink-primary">AI Score</span>
                    <AIScoreBadge score={position.aiScore} risk={position.aiRisk} />
                  </div>
                  {position.aiSummary && (
                    <p className="text-xs text-ink-secondary leading-relaxed">{position.aiSummary}</p>
                  )}
                </div>
              </div>
            )}

            {/* Price details */}
            <div>
              <h3 className="text-2xs text-ink-disabled uppercase tracking-widest mb-3 flex items-center gap-2">
                <BarChart2 className="w-3 h-3" /> Ceny
              </h3>
              <div className="bg-surface-raised border border-surface-border rounded-card px-4">
                <Row label="Cena zakupu (śr.)"   value={`${formatNumber(position.averagePrice, 2)} ${position.currency}`} mono />
                <Row label="Cena aktualna"        value={
                  <span className={cn(isProfit ? 'text-bull' : 'text-bear')}>
                    {formatNumber(position.currentPrice ?? position.averagePrice, 2)} {position.currency}
                  </span>
                } />
                {position.dayChangePercent !== undefined && (
                  <Row label="Zmiana dziś"        value={
                    <span className={position.dayChangePercent >= 0 ? 'text-bull' : 'text-bear'}>
                      {position.dayChangePercent >= 0 ? '+' : ''}{formatPercent(position.dayChangePercent)}
                    </span>
                  } />
                )}
                <Row label="Poprzednie zamknięcie" value={`${formatNumber(position.previousClose, 2)} ${position.currency}`} mono />
              </div>
            </div>

            {/* Position details */}
            <div>
              <h3 className="text-2xs text-ink-disabled uppercase tracking-widest mb-3 flex items-center gap-2">
                <DollarSign className="w-3 h-3" /> Pozycja
              </h3>
              <div className="bg-surface-raised border border-surface-border rounded-card px-4">
                <Row label="Ilość"         value={formatNumber(position.quantity, 4)} mono />
                <Row label="Koszt zakupu"  value={formatPLN(position.totalCost)} mono />
                <Row label="Udział portfela" value={formatPercent(position.portfolioWeight)} mono />
                {position.dividendYield != null && (
                  <Row label="Yield dywidend" value={formatPercent(position.dividendYield)} mono />
                )}
              </div>
            </div>

            {/* Classification */}
            <div>
              <h3 className="text-2xs text-ink-disabled uppercase tracking-widest mb-3 flex items-center gap-2">
                <Tag className="w-3 h-3" /> Klasyfikacja
              </h3>
              <div className="bg-surface-raised border border-surface-border rounded-card px-4">
                <Row label="Sektor"      value={position.sector} />
                <Row label="Branża"      value={position.industry} />
                <Row label="Kraj"        value={position.country} />
                <Row label="Giełda"      value={position.exchange} />
                <Row label="Waluta"      value={position.currency} />
                <Row label="Klasa"       value={position.assetClass} />
                {position.isin && <Row label="ISIN" value={position.isin} mono />}
              </div>
            </div>

            {/* Meta */}
            <div>
              <h3 className="text-2xs text-ink-disabled uppercase tracking-widest mb-3 flex items-center gap-2">
                <Calendar className="w-3 h-3" /> Historia
              </h3>
              <div className="bg-surface-raised border border-surface-border rounded-card px-4">
                <Row label="Dodano"     value={formatDate(position.addedAt, 'long')} />
                <Row label="Zaktualizowano" value={formatDate(position.updatedAt, 'relative')} />
              </div>
            </div>

            {/* Notes */}
            {position.notes && (
              <div className="p-4 bg-surface-raised border border-surface-border rounded-card">
                <div className="text-2xs text-ink-disabled uppercase tracking-widest mb-2">Notatki</div>
                <p className="text-sm text-ink-secondary leading-relaxed">{position.notes}</p>
              </div>
            )}

            {/* Tags */}
            {position.tags && position.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {position.tags.map(tag => (
                  <span key={tag}
                    className="px-2 py-1 text-2xs bg-surface-float border border-surface-border
                               rounded-pill text-ink-muted">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="p-4 border-t border-surface-border flex gap-2 flex-shrink-0">
            <button className="flex-1 flex items-center justify-center gap-2 py-2 text-sm
                               bg-surface-float border border-surface-border rounded-lg
                               text-ink-secondary hover:text-ink-primary hover:border-accent/40
                               transition-all">
              <Edit3 className="w-4 h-4" />
              Edytuj
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 py-2 text-sm
                               bg-accent text-white rounded-lg hover:opacity-90 transition-opacity">
              <ExternalLink className="w-4 h-4" />
              Szczegóły
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
