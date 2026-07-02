import ReactApexChart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import type { AllocationBreakdown } from '@/types'
import { formatPLN, formatPercent } from '@/utils/format'

const PALETTE = [
  '#3B82F6','#22D3A5','#8B5CF6','#F59E0B','#F4545E',
  '#06B6D4','#EC4899','#10B981','#F97316','#6366F1',
  '#14B8A6','#EAB308','#EF4444','#8B5CF6','#22C55E',
]

interface Props {
  data: AllocationBreakdown[]
  title: string
  loading?: boolean
}

export default function AllocationDonut({ data, title, loading }: Props) {
  if (loading || !data.length) {
    return (
      <div className="bg-glass border border-surface-border rounded-glass p-5 h-72">
        <div className="h-3 w-24 bg-surface-muted rounded animate-pulse mb-4" />
        <div className="flex items-center justify-center h-48">
          <div className="w-32 h-32 rounded-full bg-surface-muted animate-pulse" />
        </div>
      </div>
    )
  }

  const top8  = data.slice(0, 8)
  const rest  = data.slice(8)
  const display = rest.length > 0
    ? [...top8, { label: 'Inne', value: rest.reduce((s, d) => s + d.value, 0),
        weight: rest.reduce((s, d) => s + d.weight, 0), gainLoss: 0, gainLossPercent: 0, count: rest.length }]
    : top8

  const options: ApexOptions = {
    chart: { type: 'donut', background: 'transparent', animations: { speed: 400 } },
    colors: PALETTE,
    labels: display.map(d => d.label),
    dataLabels: { enabled: false },
    legend: { show: false },
    stroke: { width: 2, colors: ['#0F1629'] },
    plotOptions: {
      pie: {
        donut: {
          size: '68%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Razem',
              fontSize: '11px',
              fontFamily: 'Inter',
              color: '#4A5980',
              formatter: () => formatPLN(display.reduce((s, d) => s + d.value, 0)),
            },
            value: {
              fontSize: '14px',
              fontFamily: 'JetBrains Mono',
              fontWeight: '600',
              color: '#F0F4FF',
              formatter: (v) => formatPLN(Number(v)),
            },
          },
        },
      },
    },
    tooltip: {
      theme: 'dark',
      fillSeriesColor: false,
      y: { formatter: (v) => `${formatPLN(v)} (${formatPercent(v / display.reduce((s,d)=>s+d.value,0))})` },
    },
  }

  return (
    <div className="bg-glass border border-surface-border rounded-glass p-5
                    backdrop-blur-glass shadow-card">
      <div className="text-xs text-ink-muted font-semibold uppercase tracking-widest mb-3">
        {title}
      </div>

      <div className="flex gap-4 items-start">
        {/* Chart */}
        <div className="flex-shrink-0">
          <ReactApexChart
            type="donut"
            series={display.map(d => d.value)}
            options={options}
            width={160}
            height={160}
          />
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-1.5 min-w-0">
          {display.map((d, i) => (
            <div key={d.label} className="flex items-center gap-2 group">
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: PALETTE[i % PALETTE.length] }}
              />
              <span className="text-xs text-ink-secondary truncate flex-1">{d.label}</span>
              <span className="text-xs font-mono text-ink-muted flex-shrink-0">
                {(d.weight * 100).toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
