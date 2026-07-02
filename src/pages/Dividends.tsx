import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import ReactApexChart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { DollarSign, Calendar, TrendingUp, Clock } from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { projectDividends } from '@/lib/calculations'
import { formatPLN, formatPercent, formatDate } from '@/utils/format'
import { cn } from '@/lib/utils'

const MONTHS_PL = ['Sty','Lut','Mar','Kwi','Maj','Cze','Lip','Sie','Wrz','Paź','Lis','Gru']

interface MockDividend {
  id: string; ticker: string; exDate: string; payDate: string
  amount: number; totalPLN: number; currency: string; type: 'regular' | 'special'
}

function generateMockDividends(): MockDividend[] {
  const tickers = ['PKN','KGHM','PZU','CDR','PKO','BDX','JNJ','KO']
  const events: MockDividend[] = []
  for (let m = 0; m < 12; m++) {
    const count = Math.floor(Math.random() * 3)
    for (let i = 0; i < count; i++) {
      const ticker = tickers[Math.floor(Math.random() * tickers.length)]
      const d = Math.floor(Math.random() * 28) + 1
      events.push({
        id: `${m}-${i}`,
        ticker,
        exDate:  `2024-${String(m + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,
        payDate: `2024-${String(m + 1).padStart(2,'0')}-${String(Math.min(d + 14, 28)).padStart(2,'0')}`,
        amount:  Number((Math.random() * 5 + 0.5).toFixed(2)),
        totalPLN: Number((Math.random() * 800 + 100).toFixed(2)),
        currency: Math.random() > 0.5 ? 'PLN' : 'USD',
        type:    Math.random() > 0.15 ? 'regular' : 'special',
      })
    }
  }
  return events.sort((a, b) => a.exDate.localeCompare(b.exDate))
}

export default function Dividends() {
  const { metrics, positions } = usePortfolioStore()
  const [activeTab, setActiveTab] = useState<'calendar' | 'history' | 'projection'>('calendar')

  const dividends = useMemo(generateMockDividends, [])
  const projections = useMemo(() =>
    projectDividends(positions, 5, 0.07),
  [positions])

  const totalYTD = dividends.reduce((s, d) => s + d.totalPLN, 0)
  const upcomingCount = dividends.filter(d => new Date(d.exDate) > new Date()).length

  // Monthly bar chart
  const monthlyData = MONTHS_PL.map((_, m) =>
    dividends
      .filter(d => new Date(d.exDate).getMonth() === m)
      .reduce((s, d) => s + d.totalPLN, 0)
  )

  const barOptions: ApexOptions = {
    chart: { type: 'bar', background: 'transparent', toolbar: { show: false } },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '55%', colors: { ranges: [{ from: 0, to: Infinity, color: '#22D3A5' }] } } },
    dataLabels: { enabled: false },
    grid: { borderColor: '#1E2A42', strokeDashArray: 4 },
    xaxis: {
      categories: MONTHS_PL,
      labels: { style: { colors: '#4A5980', fontSize: '11px' } },
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#4A5980', fontSize: '11px', fontFamily: 'JetBrains Mono' },
        formatter: (v: number) => `${(v / 1000).toFixed(1)}k`,
      },
    },
    tooltip: { theme: 'dark', y: { formatter: (v: number) => formatPLN(v) } },
  }

  // Projection area chart
  const projectionOptions: ApexOptions = {
    chart: { type: 'area', background: 'transparent', toolbar: { show: false } },
    stroke: { curve: 'smooth', width: 2, colors: ['#22D3A5'] },
    fill: {
      type: 'gradient',
      gradient: { colorStops: [
        { offset: 0,   color: '#22D3A5', opacity: 0.2 },
        { offset: 100, color: '#22D3A5', opacity: 0 },
      ]},
    },
    dataLabels: {
      enabled: true,
      formatter: (v: number) => formatPLN(v),
      style: { fontSize: '10px', fontFamily: 'JetBrains Mono', colors: ['#22D3A5'] },
      background: { enabled: false },
    },
    grid: { borderColor: '#1E2A42', strokeDashArray: 4 },
    xaxis: {
      categories: projections.map(p => p.year.toString()),
      labels: { style: { colors: '#4A5980', fontSize: '11px' } },
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#4A5980', fontSize: '11px', fontFamily: 'JetBrains Mono' },
        formatter: (v: number) => `${(v / 1000).toFixed(0)}k PLN`,
      },
    },
    tooltip: { theme: 'dark', y: { formatter: (v: number) => formatPLN(v) } },
    markers: { size: 5, colors: ['#22D3A5'], strokeColors: '#0F1629', strokeWidth: 2 },
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">

      {/* Header KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: DollarSign, label: 'Dywidendy YTD',    value: formatPLN(totalYTD),                        color: '#22D3A5' },
          { icon: TrendingUp, label: 'Yield portfela',   value: formatPercent(metrics?.dividendYield),       color: '#3B82F6' },
          { icon: Clock,      label: 'Nadchodzące',      value: `${upcomingCount} wypłat`,                  color: '#F59E0B' },
          { icon: Calendar,   label: 'Proj. rok (7% gr)',value: formatPLN(projections[0]?.totalDividendPLN), color: '#8B5CF6' },
        ].map(item => (
          <div key={item.label} className="p-4 bg-glass border border-surface-border rounded-card">
            <div className="flex items-center gap-2 mb-2">
              <item.icon className="w-4 h-4" style={{ color: item.color }} />
              <span className="text-2xs text-ink-muted uppercase tracking-wide">{item.label}</span>
            </div>
            <div className="font-mono font-bold text-lg" style={{ color: item.color }}>{item.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-surface-overlay border border-surface-border rounded-lg w-fit">
        {[
          { id: 'calendar',   label: 'Kalendarz',  icon: Calendar },
          { id: 'history',    label: 'Historia',   icon: DollarSign },
          { id: 'projection', label: 'Projekcja',  icon: TrendingUp },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all',
              activeTab === tab.id ? 'bg-accent text-white' : 'text-ink-muted hover:text-ink-primary'
            )}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Calendar tab ─────────────────────────────────────── */}
      {activeTab === 'calendar' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="bg-glass border border-surface-border rounded-glass p-5">
            <h3 className="text-sm font-semibold text-ink-primary mb-4">Miesięczne dywidendy — 2024</h3>
            <ReactApexChart
              type="bar"
              series={[{ name: 'Dywidendy PLN', data: monthlyData }]}
              options={barOptions}
              height={220}
            />
          </div>

          {/* Upcoming dividend events */}
          <div className="bg-glass border border-surface-border rounded-glass overflow-hidden">
            <div className="px-5 py-3 border-b border-surface-border">
              <h3 className="text-sm font-semibold text-ink-primary">Najbliższe wypłaty dywidend</h3>
            </div>
            <div className="divide-y divide-surface-border/50">
              {dividends
                .filter(d => new Date(d.exDate) >= new Date())
                .slice(0, 8)
                .map(d => (
                  <div key={d.id} className="flex items-center justify-between px-5 py-3
                                              hover:bg-surface-float transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-surface-float border border-surface-border
                                      flex items-center justify-center">
                        <span className="text-xs font-bold text-ink-secondary">{d.ticker.slice(0,2)}</span>
                      </div>
                      <div>
                        <div className="text-sm font-mono font-semibold text-ink-primary">{d.ticker}</div>
                        <div className="text-xs text-ink-muted">
                          Ex-date: {formatDate(d.exDate)} · Pay: {formatDate(d.payDate)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-mono font-semibold text-bull">+{formatPLN(d.totalPLN)}</div>
                      <div className="text-xs text-ink-muted">{d.amount} {d.currency}/akcja</div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* ── History tab ──────────────────────────────────────── */}
      {activeTab === 'history' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="bg-glass border border-surface-border rounded-glass overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-raised border-b border-surface-border">
                  {['Spółka','Ex-date','Pay-date','Kwota/akcja','Łącznie PLN','Typ'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-2xs text-ink-disabled font-semibold uppercase tracking-widest">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dividends.map(d => (
                  <tr key={d.id} className="border-b border-surface-border/50 hover:bg-surface-float transition-colors">
                    <td className="px-4 py-3 font-mono font-semibold text-ink-primary">{d.ticker}</td>
                    <td className="px-4 py-3 text-ink-secondary">{formatDate(d.exDate)}</td>
                    <td className="px-4 py-3 text-ink-secondary">{formatDate(d.payDate)}</td>
                    <td className="px-4 py-3 font-mono text-ink-secondary">{d.amount} {d.currency}</td>
                    <td className="px-4 py-3 font-mono font-semibold text-bull">+{formatPLN(d.totalPLN)}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'text-2xs px-2 py-0.5 rounded-pill border',
                        d.type === 'special'
                          ? 'text-accent border-accent/30 bg-accent-dim'
                          : 'text-ink-muted border-surface-border bg-surface-float'
                      )}>
                        {d.type === 'special' ? 'Specjalna' : 'Regularna'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* ── Projection tab ───────────────────────────────────── */}
      {activeTab === 'projection' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="bg-glass border border-surface-border rounded-glass p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-ink-primary">Projekcja dywidend (wzrost 7% rocznie)</h3>
              <span className="text-xs text-ink-muted">Zakładany DRIP</span>
            </div>
            {projections.length > 0 ? (
              <ReactApexChart
                type="area"
                series={[{ name: 'Dywidendy PLN', data: projections.map(p => p.totalDividendPLN) }]}
                options={projectionOptions}
                height={260}
              />
            ) : (
              <div className="h-48 flex items-center justify-center text-ink-muted text-sm">
                Dodaj pozycje z yield dywidend, aby zobaczyć projekcję.
              </div>
            )}
          </div>

          {/* Projection table */}
          {projections.length > 0 && (
            <div className="bg-glass border border-surface-border rounded-glass overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-raised border-b border-surface-border">
                    {['Rok','Dywidendy PLN','Yield','Miesięcznie'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-2xs text-ink-disabled font-semibold uppercase tracking-widest">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {projections.map(p => (
                    <tr key={p.year} className="border-b border-surface-border/50 hover:bg-surface-float">
                      <td className="px-4 py-3 font-mono text-ink-secondary">{p.year}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-bull">{formatPLN(p.totalDividendPLN)}</td>
                      <td className="px-4 py-3 font-mono text-ink-secondary">{formatPercent(p.yield)}</td>
                      <td className="px-4 py-3 font-mono text-ink-secondary">{formatPLN(p.totalDividendPLN / 12)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}
