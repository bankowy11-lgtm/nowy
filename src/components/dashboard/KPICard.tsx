import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

interface KPICardProps {
  title: string
  value: string
  subValue?: string
  trend?: number           // positive = up, negative = down
  invertTrend?: boolean    // for Max Drawdown: lower is better
  icon: LucideIcon
  variant?: 'primary' | 'bull' | 'bear' | 'neutral'
  neutral?: boolean        // no color-coding on trend
  loading?: boolean
  onClick?: () => void
}

export default function KPICard({
  title, value, subValue, trend, invertTrend,
  icon: Icon, variant = 'neutral', neutral, loading, onClick,
}: KPICardProps) {

  const isPositive = invertTrend
    ? (trend ?? 0) > -0.05  // drawdown < -5% is "bad"
    : (trend ?? 0) >= 0

  const trendColor = neutral || trend === undefined
    ? 'text-ink-secondary'
    : isPositive ? 'text-bull' : 'text-bear'

  const cardBg = variant === 'primary' ? 'bg-accent-gradient border-accent/20'
    : variant === 'bull' ? 'bg-bull-gradient border-bull/20'
    : variant === 'bear' ? 'bg-bear-gradient border-bear/20'
    : 'bg-glass border-surface-border'

  if (loading) return <KPICardSkeleton />

  return (
    <motion.div
      whileHover={{ scale: 1.01, y: -2 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      onClick={onClick}
      className={cn(
        'relative flex flex-col gap-3 p-4 rounded-card border',
        'backdrop-blur-glass shadow-card hover:shadow-card-hover',
        'transition-shadow duration-200 cursor-pointer select-none',
        cardBg
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-ink-muted font-medium uppercase tracking-wide truncate">
          {title}
        </span>
        <div className={cn(
          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
          variant === 'primary' ? 'bg-accent-dim'
          : variant === 'bull' ? 'bg-bull/10'
          : variant === 'bear' ? 'bg-bear/10'
          : 'bg-surface-float'
        )}>
          <Icon className={cn(
            'w-4 h-4',
            variant === 'primary' ? 'text-accent'
            : variant === 'bull' ? 'text-bull'
            : variant === 'bear' ? 'text-bear'
            : 'text-ink-secondary'
          )} />
        </div>
      </div>

      {/* Value */}
      <div className="space-y-0.5">
        <motion.div
          key={value}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-mono font-semibold text-xl text-ink-primary leading-tight"
        >
          {value}
        </motion.div>

        {subValue && (
          <div className={cn('flex items-center gap-1 text-xs', trendColor)}>
            {!neutral && trend !== undefined && (
              isPositive
                ? <TrendingUp className="w-3 h-3" />
                : <TrendingDown className="w-3 h-3" />
            )}
            <span>{subValue}</span>
          </div>
        )}
      </div>

      {/* Trend bar */}
      {trend !== undefined && !neutral && (
        <div className="h-0.5 w-full bg-surface-float rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.abs(trend) * 200)}%` }}
            transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
            className={cn(
              'h-full rounded-full',
              isPositive ? 'bg-bull' : 'bg-bear'
            )}
          />
        </div>
      )}
    </motion.div>
  )
}

function KPICardSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4 rounded-card border border-surface-border bg-glass">
      <div className="flex items-center justify-between">
        <div className="h-3 w-20 bg-surface-muted rounded animate-shimmer
                        bg-gradient-to-r from-surface-muted via-surface-float to-surface-muted
                        bg-[length:400%_100%]" />
        <div className="w-8 h-8 rounded-lg bg-surface-muted animate-pulse" />
      </div>
      <div className="space-y-1.5">
        <div className="h-7 w-28 bg-surface-muted rounded animate-shimmer
                        bg-gradient-to-r from-surface-muted via-surface-float to-surface-muted
                        bg-[length:400%_100%]" />
        <div className="h-3 w-16 bg-surface-muted rounded animate-pulse" />
      </div>
      <div className="h-0.5 w-full bg-surface-float rounded-full" />
    </div>
  )
}
