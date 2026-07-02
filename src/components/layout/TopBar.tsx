import { useLocation } from 'react-router-dom'
import { Search, Bell, MessageSquare, RefreshCw, WifiOff } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '@/store/uiStore'
import { usePortfolioStore } from '@/store/portfolioStore'
import { useMarketData } from '@/hooks/useMarketData'
import { cn } from '@/lib/utils'
import { formatPLN, formatPercent } from '@/utils/format'
import TimeRangePicker from '@/components/ui/TimeRangePicker'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':   'Dashboard',  '/portfolio':   'Portfel',
  '/analysis':    'Analiza',    '/charts':      'Wykresy',
  '/ai-advisor':  'AI Doradca', '/ai-chat':     'AI Chat',
  '/monte-carlo': 'Monte Carlo','/watchlist':   'Obserwowane',
  '/dividends':   'Dywidendy',  '/alerts':      'Alerty',
  '/reports':     'Raporty',    '/history':     'Historia',
  '/settings':    'Ustawienia',
}

export default function TopBar() {
  const location = useLocation()
  const { toggleAIChat, aiChatOpen } = useUIStore()
  const { metrics } = usePortfolioStore()
  const {
    refresh, isRefreshing, progress, fetchedCount, totalCount,
    lastError, isDataStale, isConnected, quotesLastUpdated,
  } = useMarketData()

  const title   = PAGE_TITLES[location.pathname] ?? 'Portfolio AI Pro'
  const lastTime = quotesLastUpdated
    ? new Date(quotesLastUpdated as unknown as string)
        .toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })
    : null

  const btnStyle =
    isRefreshing  ? 'bg-accent-dim text-accent border-accent/30 cursor-not-allowed' :
    lastError     ? 'bg-bear/10 text-bear border-bear/30 hover:bg-bear/20' :
    isDataStale   ? 'bg-warn/10 text-warn border-warn/30 hover:bg-warn/20' :
                    'bg-surface-overlay text-ink-secondary border-surface-border hover:border-accent/40 hover:text-ink-primary'

  const dotColor =
    isRefreshing  ? 'bg-accent animate-pulse' :
    lastError     ? 'bg-bear animate-pulse' :
    isDataStale   ? 'bg-warn' : 'bg-bull'

  return (
    <header className="h-16 flex items-center gap-3 px-5
                       border-b border-surface-border
                       bg-surface-raised/80 backdrop-blur-glass
                       sticky top-0 z-20 flex-shrink-0 relative overflow-hidden">

      <h1 className="font-display font-semibold text-base text-ink-primary flex-shrink-0">{title}</h1>

      {/* Live metrics */}
      {metrics && (
        <div className="hidden lg:flex items-center gap-5 ml-3">
          <Chip label="Wartość"   value={formatPLN(metrics.totalValue)} />
          <Chip label="Zysk łączny"
            value={`${metrics.totalGainLoss >= 0 ? '+' : ''}${formatPLN(metrics.totalGainLoss, false)}`}
            sub={formatPercent(metrics.totalGainLossPercent)}
            positive={metrics.totalGainLoss >= 0} colored />
          <Chip label="Dziś"
            value={`${metrics.todayChange >= 0 ? '+' : ''}${formatPLN(metrics.todayChange, false)}`}
            sub={formatPercent(metrics.todayChangePercent)}
            positive={metrics.todayChange >= 0} colored />
          <Chip label="Score AI" value={`${metrics.portfolioScore}/100`} />
        </div>
      )}

      <div className="flex-1" />

      {['/dashboard','/charts','/analysis'].includes(location.pathname) && <TimeRangePicker />}

      {/* ── Market data status + refresh ─────────────────────── */}
      <div className="flex items-center gap-2">

        {/* Status dot + czas */}
        <div className="flex items-center gap-1.5" title={lastError ?? (isDataStale ? 'Dane nieaktualne' : `Aktualne: ${lastTime}`)}>
          <div className={cn('w-2 h-2 rounded-full flex-shrink-0', dotColor)} />
          {isConnected === false && !isRefreshing && (
            <WifiOff className="w-3.5 h-3.5 text-bear" />
          )}
          {lastTime && !isRefreshing && !lastError && (
            <span className="hidden xl:block text-2xs font-mono text-ink-disabled">{lastTime}</span>
          )}
        </div>

        {/* Refresh button */}
        <motion.button
          onClick={refresh}
          disabled={isRefreshing}
          whileHover={{ scale: isRefreshing ? 1 : 1.03 }}
          whileTap={{ scale: isRefreshing ? 1 : 0.97 }}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
            btnStyle
          )}
        >
          <motion.div
            animate={isRefreshing ? { rotate: 360 } : {}}
            transition={isRefreshing ? { repeat: Infinity, duration: 0.9, ease: 'linear' } : {}}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </motion.div>
          {isRefreshing
            ? <span>{progress}% &nbsp;({fetchedCount}/{totalCount})</span>
            : <span>{lastError ? 'Spróbuj ponownie' : 'Odśwież kursy'}</span>
          }
        </motion.button>
      </div>

      {/* Progress bar */}
      <AnimatePresence>
        {isRefreshing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute bottom-0 left-0 right-0 h-0.5 bg-surface-border">
            <motion.div
              className="h-full bg-accent"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.25 }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <button className="flex items-center gap-2 px-3 py-1.5 text-xs text-ink-muted bg-surface-overlay border border-surface-border rounded-lg hover:border-accent/40 hover:text-ink-primary transition-all">
        <Search className="w-3.5 h-3.5" />
        <span className="hidden sm:block">Szukaj…</span>
      </button>

      {/* AI Chat */}
      <button onClick={toggleAIChat}
        className={cn('relative p-2 rounded-lg transition-all',
          aiChatOpen ? 'bg-accent-dim text-accent' : 'text-ink-muted hover:text-ink-primary hover:bg-surface-muted'
        )}>
        <MessageSquare className="w-4 h-4" />
        {aiChatOpen && <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-accent rounded-full" />}
      </button>

      <button className="relative p-2 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-muted transition-all">
        <Bell className="w-4 h-4" />
      </button>

      <div className="w-8 h-8 rounded-full bg-accent-dim border border-accent/30 flex items-center justify-center text-accent text-xs font-bold select-none">
        AI
      </div>
    </header>
  )
}

function Chip({ label, value, sub, positive, colored }:
  { label: string; value: string; sub?: string; positive?: boolean; colored?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-2xs text-ink-disabled uppercase tracking-wide">{label}</span>
      <span className={cn('font-mono text-sm font-semibold leading-tight',
        colored && positive !== undefined ? (positive ? 'text-bull' : 'text-bear') : 'text-ink-primary'
      )}>{value}</span>
      {sub && <span className={cn('text-2xs font-mono', colored && positive !== undefined ? (positive ? 'text-bull/70' : 'text-bear/70') : 'text-ink-muted')}>{sub}</span>}
    </div>
  )
}
