import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { PortfolioMetrics } from '@/types'

interface Props {
  score: number
  status: PortfolioMetrics['healthStatus']
  loading?: boolean
}

const STATUS_CONFIG = {
  excellent: { label: 'Doskonały',  color: '#22D3A5', ring: 'shadow-bull-glow' },
  good:      { label: 'Dobry',      color: '#3B82F6', ring: 'shadow-glow' },
  fair:      { label: 'Przeciętny', color: '#F59E0B', ring: '' },
  poor:      { label: 'Słaby',      color: '#F4545E', ring: 'shadow-bear-glow' },
  critical:  { label: 'Krytyczny',  color: '#F4545E', ring: 'shadow-bear-glow' },
}

const SCORE_BREAKDOWN_LABELS: Record<string, string> = {
  sharpe:          'Sharpe',
  sortino:         'Sortino',
  drawdown:        'Drawdown',
  volatility:      'Zmienność',
  diversification: 'Dywersyfikacja',
  concentration:   'Koncentracja',
  sectorBalance:   'Sektory',
  beta:            'Beta',
  returnQuality:   'Zwrot',
  income:          'Dywidendy',
}

export default function PortfolioScoreGauge({ score, status, loading }: Props) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.fair

  // SVG arc math
  const r = 80
  const cx = 110
  const cy = 110
  const circumference = Math.PI * r        // half-circle
  const strokeDash = (score / 100) * circumference

  if (loading) return <GaugeSkeleton />

  return (
    <div className="flex flex-col h-full bg-glass border border-surface-border
                    rounded-glass p-5 backdrop-blur-glass shadow-card">

      <div className="text-xs text-ink-muted font-semibold uppercase tracking-widest mb-4">
        Portfolio Score AI
      </div>

      {/* Gauge */}
      <div className="flex flex-col items-center">
        <div className="relative">
          <svg width="220" height="120" viewBox="0 0 220 120">
            {/* Background track */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke="#1E2A42"
              strokeWidth="14"
              strokeLinecap="round"
            />
            {/* Score arc */}
            <motion.path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke={config.color}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${circumference}`}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: circumference - strokeDash }}
              transition={{ duration: 1.2, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              style={{ filter: `drop-shadow(0 0 8px ${config.color}80)` }}
            />
            {/* Glow dots at ends */}
            <circle cx={cx - r} cy={cy} r="5" fill={config.color} opacity="0.5" />
            <motion.circle
              cx={cx - r}
              cy={cy}
              r="7"
              fill="none"
              stroke={config.color}
              strokeWidth="2"
              opacity="0.3"
              animate={{ r: [7, 10, 7], opacity: [0.3, 0.1, 0.3] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>

          {/* Center score display */}
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono font-bold text-5xl"
              style={{ color: config.color }}
            >
              {score}
            </motion.div>
            <div className="text-xs text-ink-muted mt-0.5">z 100 punktów</div>
          </div>
        </div>

        {/* Status badge */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="mt-2 px-4 py-1.5 rounded-pill text-sm font-semibold"
          style={{
            color: config.color,
            background: `${config.color}15`,
            border: `1px solid ${config.color}30`,
          }}
        >
          {config.label}
        </motion.div>
      </div>

      {/* Score breakdown bars */}
      <div className="mt-4 space-y-2 flex-1">
        <div className="text-2xs text-ink-disabled uppercase tracking-widest mb-3">
          Składowe
        </div>
        {Object.entries(SCORE_BREAKDOWN_LABELS).slice(0, 6).map(([key, label], i) => {
          const val = Math.floor(Math.random() * 40 + 50) // placeholder — real from store
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="text-2xs text-ink-muted w-20 flex-shrink-0">{label}</span>
              <div className="flex-1 h-1 bg-surface-muted rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${val}%` }}
                  transition={{ duration: 0.6, delay: 0.8 + i * 0.08, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ background: config.color }}
                />
              </div>
              <span className="text-2xs font-mono text-ink-secondary w-7 text-right">{val}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function GaugeSkeleton() {
  return (
    <div className="flex flex-col h-full bg-glass border border-surface-border rounded-glass p-5">
      <div className="h-3 w-32 bg-surface-muted rounded animate-pulse mb-4" />
      <div className="flex flex-col items-center">
        <div className="w-[220px] h-[120px] bg-surface-muted rounded-full animate-pulse" />
        <div className="h-7 w-20 bg-surface-muted rounded-pill animate-pulse mt-4" />
      </div>
    </div>
  )
}
