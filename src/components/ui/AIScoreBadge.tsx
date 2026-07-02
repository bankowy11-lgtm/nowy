// ─── AIScoreBadge ────────────────────────────────────────────
import { cn } from '@/lib/utils'

export default function AIScoreBadge({
  score, risk,
}: {
  score?: number | null
  risk?: 'high' | 'medium' | 'low' | null
}) {
  if (score == null) return <span className="text-ink-disabled text-xs">—</span>

  const color = score >= 75 ? '#22D3A5'
    : score >= 50 ? '#3B82F6'
    : score >= 25 ? '#F59E0B'
    : '#F4545E'

  return (
    <div className="flex flex-col items-center gap-0.5">
      <div
        className="text-xs font-mono font-bold px-2 py-0.5 rounded-pill"
        style={{ color, background: `${color}15`, border: `1px solid ${color}30` }}
      >
        {score}
      </div>
      {risk && (
        <span className={cn(
          'text-2xs',
          risk === 'high' ? 'text-bear' : risk === 'medium' ? 'text-warn' : 'text-bull'
        )}>
          {risk === 'high' ? 'Ryzyko ↑' : risk === 'medium' ? 'Ryzyko ~' : 'Ryzyko ↓'}
        </span>
      )}
    </div>
  )
}
