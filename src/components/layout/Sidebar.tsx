import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, BarChart3, LineChart, Brain, MessageSquare,
  Eye, DollarSign, Bell, FileText, History, Settings,
  TrendingUp, Dice5, ChevronLeft, ChevronRight, Zap
} from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { usePortfolioStore } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'
import { formatCompact } from '@/lib/calculations'

interface NavItem {
  path: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
  group?: string
}

const NAV_ITEMS: NavItem[] = [
  // Main
  { path: '/dashboard',   label: 'Dashboard',    icon: LayoutDashboard, group: 'main' },
  { path: '/portfolio',   label: 'Portfel',       icon: BarChart3,       group: 'main' },
  { path: '/analysis',    label: 'Analiza',       icon: TrendingUp,      group: 'main' },
  { path: '/charts',      label: 'Wykresy',       icon: LineChart,       group: 'main' },
  // AI
  { path: '/ai-advisor',  label: 'AI Doradca',    icon: Brain,           group: 'ai' },
  { path: '/ai-chat',     label: 'AI Chat',       icon: MessageSquare,   group: 'ai' },
  { path: '/monte-carlo', label: 'Monte Carlo',   icon: Dice5,           group: 'ai' },
  // Tracking
  { path: '/watchlist',   label: 'Obserwowane',   icon: Eye,             group: 'track' },
  { path: '/dividends',   label: 'Dywidendy',     icon: DollarSign,      group: 'track' },
  { path: '/alerts',      label: 'Alerty',        icon: Bell,            group: 'track' },
  // Reports
  { path: '/reports',     label: 'Raporty',       icon: FileText,        group: 'reports' },
  { path: '/history',     label: 'Historia',      icon: History,         group: 'reports' },
  // Settings
  { path: '/settings',    label: 'Ustawienia',    icon: Settings,        group: 'config' },
]

const GROUP_LABELS: Record<string, string> = {
  main: 'GŁÓWNE',
  ai: 'INTELIGENCJA AI',
  track: 'ŚLEDZENIE',
  reports: 'RAPORTY',
  config: '',
}

export default function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore()
  const { metrics } = usePortfolioStore()
  const location = useLocation()

  const groups = Array.from(new Set(NAV_ITEMS.map(i => i.group)))

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 64 : 256 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="fixed left-0 top-0 bottom-0 z-30 flex flex-col
                 bg-surface-raised border-r border-surface-border overflow-hidden"
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-surface-border flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-accent-dim border border-accent/30 flex items-center justify-center flex-shrink-0">
            <Zap className="w-4 h-4 text-accent" />
          </div>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="min-w-0"
            >
              <div className="font-display font-semibold text-sm text-ink-primary truncate">
                Portfolio AI
              </div>
              <div className="text-2xs text-ink-muted truncate">Pro 2.0</div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Portfolio value summary */}
      {!sidebarCollapsed && metrics && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mx-3 mt-3 p-3 rounded-card bg-surface-overlay border border-surface-border"
        >
          <div className="text-2xs text-ink-muted mb-1">Wartość portfela</div>
          <div className="font-mono font-semibold text-sm text-ink-primary">
            {formatCompact(metrics.totalValue)}
          </div>
          <div className={cn(
            'text-2xs font-mono mt-0.5',
            metrics.todayChange >= 0 ? 'text-bull' : 'text-bear'
          )}>
            {metrics.todayChange >= 0 ? '+' : ''}
            {formatCompact(metrics.todayChange)} dzisiaj
          </div>
        </motion.div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-2 scrollbar-thin">
        {groups.map(group => (
          <div key={group} className="mb-1">
            {/* Group label */}
            {!sidebarCollapsed && GROUP_LABELS[group!] && (
              <div className="px-4 pt-4 pb-1 text-2xs text-ink-disabled font-semibold tracking-widest">
                {GROUP_LABELS[group!]}
              </div>
            )}
            {sidebarCollapsed && <div className="h-2" />}

            {NAV_ITEMS.filter(i => i.group === group).map(item => {
              const Icon = item.icon
              const isActive = location.pathname === item.path

              return (
                <NavLink key={item.path} to={item.path}>
                  <motion.div
                    whileHover={{ x: 2 }}
                    className={cn(
                      'relative flex items-center gap-3 mx-2 px-3 py-2 rounded-lg cursor-pointer',
                      'transition-colors duration-150',
                      isActive
                        ? 'bg-accent-dim text-accent'
                        : 'text-ink-secondary hover:bg-surface-muted hover:text-ink-primary'
                    )}
                  >
                    {/* Active indicator */}
                    {isActive && (
                      <motion.div
                        layoutId="nav-active"
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-accent rounded-full"
                      />
                    )}

                    <Icon className={cn('w-4 h-4 flex-shrink-0', isActive && 'text-accent')} />

                    {!sidebarCollapsed && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-sm font-medium truncate"
                      >
                        {item.label}
                      </motion.span>
                    )}

                    {/* Tooltip on collapsed */}
                    {sidebarCollapsed && (
                      <div className="absolute left-full ml-2 px-2 py-1 text-xs
                                      bg-surface-float border border-surface-border rounded-lg
                                      whitespace-nowrap opacity-0 pointer-events-none
                                      group-hover:opacity-100 z-50">
                        {item.label}
                      </div>
                    )}
                  </motion.div>
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Collapse button */}
      <div className="p-3 border-t border-surface-border flex-shrink-0">
        <button
          onClick={toggleSidebar}
          className="w-full flex items-center justify-center gap-2 p-2 rounded-lg
                     text-ink-muted hover:text-ink-primary hover:bg-surface-muted
                     transition-colors duration-150"
        >
          {sidebarCollapsed
            ? <ChevronRight className="w-4 h-4" />
            : <><ChevronLeft className="w-4 h-4" /><span className="text-xs">Zwiń</span></>
          }
        </button>
      </div>
    </motion.aside>
  )
}
