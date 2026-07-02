import { cn } from '@/lib/utils'
import { usePortfolioStore } from '@/store/portfolioStore'
import type { TimeRange } from '@/types'

const RANGES: TimeRange[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '3Y', '5Y', 'ALL']

export default function TimeRangePicker({ compact = false }: { compact?: boolean }) {
  const { selectedTimeRange, setTimeRange } = usePortfolioStore()

  return (
    <div className={cn(
      'flex items-center gap-0.5 p-0.5 bg-surface-overlay border border-surface-border rounded-lg',
      compact && 'text-xs'
    )}>
      {RANGES.map(r => (
        <button
          key={r}
          onClick={() => setTimeRange(r)}
          className={cn(
            'px-2 py-1 rounded-md font-mono transition-all duration-150',
            compact ? 'text-2xs' : 'text-xs',
            selectedTimeRange === r
              ? 'bg-accent text-white'
              : 'text-ink-muted hover:text-ink-primary hover:bg-surface-float'
          )}
        >
          {r}
        </button>
      ))}
    </div>
  )
}
