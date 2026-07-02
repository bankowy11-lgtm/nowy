import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Plus, X, TrendingUp, TrendingDown, DollarSign, Brain, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatPLN, formatDate } from '@/utils/format'
import type { Alert, AlertType } from '@/types'
import toast from 'react-hot-toast'

const MOCK_ALERTS: Alert[] = [
  { id:'1', portfolioId:'p', ticker:'NVDA', type:'price_above', threshold:1200, message:'NVDA przekroczyło 1200 USD', isActive:true, isTriggered:false, createdAt:'2024-01-15T10:00:00Z' },
  { id:'2', portfolioId:'p', ticker:'PKN', type:'dividend', threshold:undefined, message:'PKN — ex-date dywidendy za 7 dni', isActive:true, isTriggered:false, createdAt:'2024-02-01T10:00:00Z' },
  { id:'3', portfolioId:'p', ticker:'CDR', type:'stoploss', threshold:85, message:'CDR Stop-Loss @ 85 PLN', isActive:true, isTriggered:true, triggeredAt:'2024-03-10T14:22:00Z', createdAt:'2024-01-10T10:00:00Z' },
  { id:'4', portfolioId:'p', type:'ai_recommendation', message:'AI: Rozważ redukcję ekspozycji na tech (>40%)', isActive:true, isTriggered:false, createdAt:'2024-03-15T08:00:00Z' },
]

const TYPE_CONFIG: Record<AlertType, { label: string; icon: typeof Bell; color: string }> = {
  price_above:       { label: 'Cena powyżej',    icon: TrendingUp,  color: '#22D3A5' },
  price_below:       { label: 'Cena poniżej',    icon: TrendingDown,color: '#F4545E' },
  takeprofit:        { label: 'Take Profit',      icon: CheckCircle2,color: '#22D3A5' },
  stoploss:          { label: 'Stop Loss',        icon: X,           color: '#F4545E' },
  earnings:          { label: 'Wyniki',           icon: BarIcon,     color: '#F59E0B' },
  dividend:          { label: 'Dywidenda',        icon: DollarSign,  color: '#3B82F6' },
  ai_recommendation: { label: 'Rekomendacja AI', icon: Brain,       color: '#8B5CF6' },
}

function BarIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="14" width="4" height="8"/><rect x="10" y="8" width="4" height="14"/><rect x="18" y="3" width="4" height="19"/></svg>
}

export default function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>(MOCK_ALERTS)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newAlert, setNewAlert] = useState({ ticker: '', type: 'price_above' as AlertType, threshold: '' })

  const toggleAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, isActive: !a.isActive } : a))
  }

  const removeAlert = (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id))
    toast.success('Alert usunięty')
  }

  const addAlert = () => {
    if (!newAlert.ticker) return toast.error('Podaj ticker')
    const config = TYPE_CONFIG[newAlert.type]
    const alert: Alert = {
      id: crypto.randomUUID(),
      portfolioId: 'p',
      ticker: newAlert.ticker.toUpperCase(),
      type: newAlert.type,
      threshold: newAlert.threshold ? Number(newAlert.threshold) : undefined,
      message: `${newAlert.ticker.toUpperCase()} — ${config.label}${newAlert.threshold ? ` @ ${formatPLN(Number(newAlert.threshold))}` : ''}`,
      isActive: true,
      isTriggered: false,
      createdAt: new Date().toISOString(),
    }
    setAlerts(prev => [alert, ...prev])
    setShowAddForm(false)
    setNewAlert({ ticker: '', type: 'price_above', threshold: '' })
    toast.success('Alert dodany!')
  }

  const active    = alerts.filter(a => a.isActive && !a.isTriggered)
  const triggered = alerts.filter(a => a.isTriggered)
  const inactive  = alerts.filter(a => !a.isActive && !a.isTriggered)

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-2xl text-ink-primary">Alerty</h2>
          <p className="text-sm text-ink-muted mt-1">{active.length} aktywnych · {triggered.length} wyzwolonych</p>
        </div>
        <button
          onClick={() => setShowAddForm(s => !s)}
          className="flex items-center gap-2 px-4 py-2 bg-accent text-white text-sm font-medium rounded-lg hover:opacity-90 shadow-glow transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Dodaj alert
        </button>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="p-5 bg-accent-gradient border border-accent/20 rounded-glass space-y-4"
          >
            <h3 className="text-sm font-semibold text-ink-primary">Nowy alert</h3>
            <div className="grid grid-cols-3 gap-3">
              <input
                placeholder="Ticker (np. NVDA)"
                value={newAlert.ticker}
                onChange={e => setNewAlert(p => ({ ...p, ticker: e.target.value }))}
                className="px-3 py-2 bg-surface-overlay border border-surface-border rounded-lg text-sm text-ink-primary focus:outline-none focus:border-accent/50"
              />
              <select
                value={newAlert.type}
                onChange={e => setNewAlert(p => ({ ...p, type: e.target.value as AlertType }))}
                className="px-3 py-2 bg-surface-overlay border border-surface-border rounded-lg text-sm text-ink-primary focus:outline-none focus:border-accent/50"
              >
                {Object.entries(TYPE_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
              </select>
              <input
                type="number"
                placeholder="Próg (PLN)"
                value={newAlert.threshold}
                onChange={e => setNewAlert(p => ({ ...p, threshold: e.target.value }))}
                className="px-3 py-2 bg-surface-overlay border border-surface-border rounded-lg text-sm text-ink-primary focus:outline-none focus:border-accent/50"
              />
            </div>
            <div className="flex gap-2">
              <button onClick={addAlert} className="px-4 py-2 bg-accent text-white text-sm rounded-lg hover:opacity-90">Dodaj</button>
              <button onClick={() => setShowAddForm(false)} className="px-4 py-2 text-sm text-ink-muted hover:text-ink-primary">Anuluj</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Triggered */}
      {triggered.length > 0 && (
        <AlertGroup label="🔔 Wyzwolone" alerts={triggered} onToggle={toggleAlert} onRemove={removeAlert} />
      )}

      {/* Active */}
      <AlertGroup label="Aktywne" alerts={active} onToggle={toggleAlert} onRemove={removeAlert} />

      {/* Inactive */}
      {inactive.length > 0 && (
        <AlertGroup label="Wyłączone" alerts={inactive} onToggle={toggleAlert} onRemove={removeAlert} dimmed />
      )}
    </div>
  )
}

function AlertGroup({ label, alerts, onToggle, onRemove, dimmed }:
  { label: string; alerts: Alert[]; onToggle: (id:string)=>void; onRemove: (id:string)=>void; dimmed?: boolean }) {
  if (!alerts.length) return null
  return (
    <div>
      <h3 className="text-xs font-semibold text-ink-disabled uppercase tracking-widest mb-3">{label}</h3>
      <div className="space-y-2">
        {alerts.map(alert => {
          const cfg = TYPE_CONFIG[alert.type] ?? TYPE_CONFIG.price_above
          const Icon = cfg.icon
          return (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: dimmed ? 0.5 : 1, y: 0 }}
              className={cn(
                'flex items-center gap-4 p-4 rounded-card border transition-all',
                alert.isTriggered
                  ? 'bg-warn/5 border-warn/20'
                  : 'bg-glass border-surface-border hover:bg-surface-float'
              )}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: `${cfg.color}15` }}>
                <Icon className="w-4 h-4" style={{ color: cfg.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {alert.ticker && (
                    <span className="text-sm font-mono font-bold text-ink-primary">{alert.ticker}</span>
                  )}
                  <span className="text-2xs px-1.5 py-0.5 rounded-pill border"
                    style={{ color: cfg.color, borderColor: `${cfg.color}30`, background: `${cfg.color}10` }}>
                    {cfg.label}
                  </span>
                </div>
                <p className="text-xs text-ink-muted mt-0.5 truncate">{alert.message}</p>
                <p className="text-2xs text-ink-disabled mt-0.5">
                  {alert.isTriggered && alert.triggeredAt
                    ? `Wyzwolono: ${formatDate(alert.triggeredAt, 'long')}`
                    : `Dodano: ${formatDate(alert.createdAt, 'relative')}`
                  }
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={() => onToggle(alert.id)}
                  className={cn('w-9 h-5 rounded-full transition-colors', alert.isActive ? 'bg-accent' : 'bg-surface-muted')}>
                  <div style={{ transform: `translateX(${alert.isActive ? 16 : 2}px)`, transition: "transform 0.2s" }}
                    className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </button>
                <button onClick={() => onRemove(alert.id)}
                  className="p-1.5 text-ink-disabled hover:text-bear hover:bg-bear/10 rounded-lg transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
