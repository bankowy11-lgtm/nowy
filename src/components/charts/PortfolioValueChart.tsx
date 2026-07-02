import { useMemo, useRef } from 'react'
import ReactApexChart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { usePortfolioStore } from '@/store/portfolioStore'
import TimeRangePicker from '@/components/ui/TimeRangePicker'
import { formatPLN, formatPercent } from '@/utils/format'

// Mock snapshot data – replaced by real Supabase data via usePortfolioSnapshots hook
function generateMockData(days: number, seed: number): [number, number][] {
  let val = seed
  const now = Date.now()
  return Array.from({ length: days }, (_, i) => {
    val = val * (1 + (Math.random() - 0.47) * 0.018)
    return [now - (days - i) * 86_400_000, Math.round(val * 100) / 100]
  })
}

export default function PortfolioValueChart() {
  const { metrics, selectedTimeRange } = usePortfolioStore()
  const seed = metrics?.totalValue ?? 150_000

  const data = useMemo(() => {
    const daysMap: Record<string, number> = {
      '1D': 1, '1W': 7, '1M': 30, '3M': 90, '6M': 180, '1Y': 365, '3Y': 1095, '5Y': 1825, 'ALL': 2190
    }
    return generateMockData(daysMap[selectedTimeRange] ?? 365, seed * 0.65)
  }, [selectedTimeRange, seed])

  const startVal = data[0]?.[1] ?? 1
  const endVal   = data[data.length - 1]?.[1] ?? 1
  const change   = endVal - startVal
  const changePct= (change / startVal)
  const isPos    = change >= 0

  const color = isPos ? '#22D3A5' : '#F4545E'

  const options: ApexOptions = {
    chart: {
      type: 'area',
      background: 'transparent',
      toolbar: { show: false },
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 600,
        animateGradually: { enabled: true, delay: 50 },
      },
      sparkline: { enabled: false },
      zoom: { enabled: false },
    },
    dataLabels: { enabled: false },
    stroke: {
      curve: 'smooth',
      width: 2,
      colors: [color],
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.3,
        opacityTo: 0.01,
        stops: [0, 100],
        colorStops: [
          { offset: 0, color, opacity: 0.25 },
          { offset: 100, color, opacity: 0 },
        ],
      },
    },
    grid: {
      borderColor: '#1E2A42',
      strokeDashArray: 4,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
      padding: { left: 0, right: 0 },
    },
    xaxis: {
      type: 'datetime',
      labels: {
        style: { colors: '#4A5980', fontSize: '11px', fontFamily: 'JetBrains Mono' },
        datetimeFormatter: { year: 'yyyy', month: 'MMM', day: 'dd MMM', hour: 'HH:mm' },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#4A5980', fontSize: '11px', fontFamily: 'JetBrains Mono' },
        formatter: (v: number) => `${(v / 1000).toFixed(0)}k`,
      },
      opposite: true,
    },
    tooltip: {
      theme: 'dark',
      x: { format: 'dd MMM yyyy' },
      y: {
        formatter: (v: number) => formatPLN(v),
        title: { formatter: () => 'Wartość' },
      },
      style: { fontSize: '12px', fontFamily: 'JetBrains Mono' },
      custom: ({ series, seriesIndex, dataPointIndex }) => {
        const val = series[seriesIndex][dataPointIndex]
        const prev = dataPointIndex > 0 ? series[seriesIndex][dataPointIndex - 1] : val
        const d = val - prev
        const dp = (d / prev) * 100
        const c = d >= 0 ? '#22D3A5' : '#F4545E'
        return `
          <div style="background:#141B2D;border:1px solid #1E2A42;border-radius:10px;padding:10px 14px;">
            <div style="font-family:JetBrains Mono;font-size:16px;color:#F0F4FF;font-weight:600">
              ${formatPLN(val)}
            </div>
            <div style="font-family:JetBrains Mono;font-size:11px;color:${c};margin-top:2px">
              ${d >= 0 ? '+' : ''}${formatPLN(d)} (${d >= 0 ? '+' : ''}${dp.toFixed(2)}%)
            </div>
          </div>`
      },
    },
    markers: {
      size: 0,
      hover: { size: 4, sizeOffset: 2 },
    },
  }

  return (
    <div className="bg-glass border border-surface-border rounded-glass p-5
                    backdrop-blur-glass shadow-card h-full flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="text-xs text-ink-muted font-semibold uppercase tracking-widest">
            Wartość portfela
          </div>
          <div className="font-mono font-bold text-2xl text-ink-primary mt-1">
            {formatPLN(endVal)}
          </div>
          <div className={`text-sm font-mono mt-0.5 ${isPos ? 'text-bull' : 'text-bear'}`}>
            {isPos ? '+' : ''}{formatPLN(change)} ({isPos ? '+' : ''}{formatPercent(changePct)})
          </div>
        </div>
        <TimeRangePicker compact />
      </div>

      {/* Chart */}
      <div className="flex-1 min-h-0">
        <ReactApexChart
          type="area"
          series={[{ name: 'Wartość', data }]}
          options={options}
          height="100%"
        />
      </div>
    </div>
  )
}
