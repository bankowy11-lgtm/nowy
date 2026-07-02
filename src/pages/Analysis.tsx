import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import ReactApexChart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { BarChart3, TrendingDown, Activity, Grid3x3, PieChart } from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { calculateDrawdownSeries } from '@/lib/calculations'
import { formatPLN, formatPercent, formatNumber } from '@/utils/format'
import { cn } from '@/lib/utils'

type AnalysisTab = 'overview' | 'drawdown' | 'allocation' | 'heatmap' | 'monthly'

const MONTHS_PL = ['Sty','Lut','Mar','Kwi','Maj','Cze','Lip','Sie','Wrz','Paź','Lis','Gru']

// Generate mock monthly returns grid
function generateMonthlyReturns(): number[][] {
  const years = [2021, 2022, 2023, 2024]
  return years.map(() =>
    Array.from({ length: 12 }, () => (Math.random() - 0.45) * 0.08)
  )
}

// Mock drawdown data
function generateDrawdownData() {
  const days = 365
  let value = 100_000
  const values: number[] = [value]
  for (let i = 1; i < days; i++) {
    value *= 1 + (Math.random() - 0.48) * 0.018
    values.push(value)
  }
  return calculateDrawdownSeries(values)
}

export default function Analysis() {
  const { metrics, positions, selectedTimeRange } = usePortfolioStore()
  const [activeTab, setActiveTab] = useState<AnalysisTab>('overview')

  const monthlyReturns = useMemo(generateMonthlyReturns, [])
  const drawdownData   = useMemo(generateDrawdownData,   [])

  const tabs = [
    { id: 'overview',   label: 'Przegląd',         icon: BarChart3 },
    { id: 'drawdown',   label: 'Drawdown',          icon: TrendingDown },
    { id: 'allocation', label: 'Alokacja',          icon: PieChart },
    { id: 'heatmap',    label: 'Mapa ciepła',       icon: Grid3x3 },
    { id: 'monthly',    label: 'Miesięczne zwroty', icon: Activity },
  ] as const

  // ── Drawdown chart options ──────────────────────────────────
  const drawdownOptions: ApexOptions = {
    chart: { type: 'area', background: 'transparent', toolbar: { show: false }, animations: { speed: 400 } },
    stroke: { curve: 'smooth', width: 1.5, colors: ['#F4545E'] },
    fill: {
      type: 'gradient',
      gradient: {
        colorStops: [
          { offset: 0,   color: '#F4545E', opacity: 0.3 },
          { offset: 100, color: '#F4545E', opacity: 0.02 },
        ],
      },
    },
    grid: { borderColor: '#1E2A42', strokeDashArray: 4 },
    xaxis: {
      type: 'numeric',
      labels: { style: { colors: '#4A5980', fontSize: '10px' } },
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#4A5980', fontSize: '10px', fontFamily: 'JetBrains Mono' },
        formatter: (v: number) => `${(v * 100).toFixed(1)}%`,
      },
      max: 0,
    },
    tooltip: {
      theme: 'dark',
      y: { formatter: (v: number) => formatPercent(v) },
    },
    annotations: {
      yaxis: [{
        y: metrics?.maxDrawdown ?? -0.10,
        borderColor: '#F4545E',
        strokeDashArray: 4,
        label: {
          text: `Max DD: ${formatPercent(metrics?.maxDrawdown)}`,
          style: { background: '#F4545E20', color: '#F4545E', fontSize: '10px' },
        },
      }],
    },
  }

  // ── Monthly returns heatmap ─────────────────────────────────
  const heatmapOptions: ApexOptions = {
    chart: { type: 'heatmap', background: 'transparent', toolbar: { show: false } },
    dataLabels: {
      enabled: true,
      formatter: (v: number) => `${(Number(v) * 100).toFixed(1)}%`,
      style: { fontSize: '10px', fontFamily: 'JetBrains Mono', colors: ['#F0F4FF'] },
    },
    colors: ['#22D3A5'],
    stroke: { width: 2, colors: ['#0F1629'] },
    plotOptions: {
      heatmap: {
        radius: 4,
        colorScale: {
          ranges: [
            { from: -0.10, to: -0.05, color: '#F4545E', name: '< -5%' },
            { from: -0.05, to: -0.02, color: '#F97316', name: '-5% to -2%' },
            { from: -0.02, to: 0.00,  color: '#F59E0B', name: '-2% to 0%' },
            { from: 0.00,  to: 0.02,  color: '#10B981', name: '0% to 2%' },
            { from: 0.02,  to: 0.05,  color: '#22D3A5', name: '2% to 5%' },
            { from: 0.05,  to: 0.20,  color: '#3B82F6', name: '> 5%' },
          ],
        },
      },
    },
    xaxis: {
      categories: MONTHS_PL,
      labels: { style: { colors: '#4A5980', fontSize: '11px' } },
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: {
      labels: { style: { colors: '#4A5980', fontSize: '11px' } },
    },
    tooltip: {
      theme: 'dark',
      y: { formatter: (v: number) => formatPercent(Number(v)) },
    },
    legend: { show: true, labels: { colors: '#8B9DC3' } },
  }

  const heatmapSeries = [2021, 2022, 2023, 2024].map((year, i) => ({
    name: year.toString(),
    data: monthlyReturns[i].map((v, m) => ({ x: MONTHS_PL[m], y: v })),
  }))

  // ── Bar chart for monthly P&L ───────────────────────────────
  const monthlyBarOptions: ApexOptions = {
    chart: { type: 'bar', background: 'transparent', toolbar: { show: false } },
    plotOptions: {
      bar: {
        borderRadius: 4,
        columnWidth: '60%',
        colors: {
          ranges: [
            { from: -Infinity, to: 0,        color: '#F4545E' },
            { from: 0,         to: Infinity,  color: '#22D3A5' },
          ],
        },
      },
    },
    grid: { borderColor: '#1E2A42', strokeDashArray: 4 },
    dataLabels: { enabled: false },
    xaxis: {
      categories: MONTHS_PL,
      labels: { style: { colors: '#4A5980', fontSize: '11px' } },
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#4A5980', fontSize: '11px', fontFamily: 'JetBrains Mono' },
        formatter: (v: number) => `${(v * 100).toFixed(1)}%`,
      },
    },
    tooltip: {
      theme: 'dark',
      y: { formatter: (v: number) => formatPercent(v) },
    },
  }

  // Treemap data
  const treemapOptions: ApexOptions = {
    chart: { type: 'treemap', background: 'transparent', toolbar: { show: false } },
    dataLabels: {
      enabled: true,
      style: { fontSize: '12px', fontFamily: 'JetBrains Mono', colors: ['#F0F4FF'] },
      formatter: (_: string, opts: { value: number; dataPointIndex: number }) =>
        `${formatPLN(opts.value)}`,
    },
    colors: ['#22D3A5', '#3B82F6', '#8B5CF6', '#F59E0B', '#F4545E',
             '#06B6D4', '#EC4899', '#10B981'],
    plotOptions: {
      treemap: {
        distributed: true,
        enableShades: false,
      },
    },
    tooltip: {
      theme: 'dark',
      y: { formatter: (v: number) => formatPLN(v) },
    },
  }

  const treemapSeries = [{
    data: (metrics?.bySector ?? []).map(s => ({
      x: s.label,
      y: Math.round(s.value),
    })),
  }]

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <h2 className="font-display font-bold text-2xl text-ink-primary">Analiza portfela</h2>
        <p className="text-sm text-ink-muted mt-1">
          Kompleksowy widok ryzyka, alokacji i zwrotów
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-surface-overlay border border-surface-border rounded-lg w-fit flex-wrap">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all',
              activeTab === tab.id
                ? 'bg-accent text-white shadow-glow'
                : 'text-ink-muted hover:text-ink-primary'
            )}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Overview tab ─────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">

          {/* Risk metrics grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Sharpe Ratio',   value: formatNumber(metrics?.sharpeRatio, 2), color: (metrics?.sharpeRatio ?? 0) >= 1 ? '#22D3A5' : '#F59E0B' },
              { label: 'Sortino Ratio',  value: formatNumber(metrics?.sortinoRatio, 2), color: (metrics?.sortinoRatio ?? 0) >= 1.5 ? '#22D3A5' : '#F59E0B' },
              { label: 'Beta',           value: formatNumber(metrics?.beta, 2), color: '#3B82F6' },
              { label: 'Alpha',          value: formatPercent(metrics?.alpha), color: (metrics?.alpha ?? 0) >= 0 ? '#22D3A5' : '#F4545E' },
              { label: 'Zmienność',      value: formatPercent(metrics?.volatility), color: '#F59E0B' },
              { label: 'Max Drawdown',   value: formatPercent(metrics?.maxDrawdown), color: '#F4545E' },
              { label: 'VaR 95%',        value: formatPercent(metrics?.var95), color: '#F4545E' },
              { label: 'VaR 99%',        value: formatPercent(metrics?.var99), color: '#F4545E' },
            ].map(item => (
              <div key={item.label}
                className="p-4 bg-glass border border-surface-border rounded-card">
                <div className="text-2xs text-ink-muted mb-1">{item.label}</div>
                <div className="font-mono font-bold text-xl" style={{ color: item.color }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Treemap */}
          <div className="bg-glass border border-surface-border rounded-glass p-5">
            <h3 className="text-sm font-semibold text-ink-primary mb-4">Treemap — alokacja sektorowa</h3>
            {(metrics?.bySector ?? []).length > 0 ? (
              <ReactApexChart
                type="treemap"
                series={treemapSeries}
                options={treemapOptions}
                height={320}
              />
            ) : (
              <div className="h-48 flex items-center justify-center text-ink-muted text-sm">
                Brak danych sektorowych
              </div>
            )}
          </div>

          {/* Benchmark comparison placeholder */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Portfel',  value: formatPercent(metrics?.cagr),  color: '#22D3A5' },
              { label: 'WIG20',    value: '+6.2%',                        color: '#3B82F6' },
              { label: 'S&P 500',  value: '+12.1%',                       color: '#8B5CF6' },
            ].map(b => (
              <div key={b.label} className="p-4 bg-glass border border-surface-border rounded-card text-center">
                <div className="text-xs text-ink-muted mb-1">{b.label} (CAGR)</div>
                <div className="font-mono font-bold text-2xl" style={{ color: b.color }}>{b.value}</div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Drawdown tab ─────────────────────────────────────── */}
      {activeTab === 'drawdown' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="bg-glass border border-surface-border rounded-glass p-5">
            <h3 className="text-sm font-semibold text-ink-primary mb-1">Krzywa obsunięcia kapitału</h3>
            <p className="text-xs text-ink-muted mb-4">
              Max Drawdown: <span className="text-bear font-mono font-semibold">{formatPercent(metrics?.maxDrawdown)}</span>
            </p>
            <ReactApexChart
              type="area"
              series={[{ name: 'Drawdown', data: drawdownData.map((v, i) => [i, v]) }]}
              options={drawdownOptions}
              height={300}
            />
          </div>
        </motion.div>
      )}

      {/* ── Heatmap tab ──────────────────────────────────────── */}
      {activeTab === 'heatmap' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="bg-glass border border-surface-border rounded-glass p-5">
            <h3 className="text-sm font-semibold text-ink-primary mb-4">
              Miesięczna mapa ciepła zwrotów
            </h3>
            <ReactApexChart
              type="heatmap"
              series={heatmapSeries}
              options={heatmapOptions}
              height={220}
            />
          </div>
        </motion.div>
      )}

      {/* ── Monthly returns tab ──────────────────────────────── */}
      {activeTab === 'monthly' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="bg-glass border border-surface-border rounded-glass p-5">
            <h3 className="text-sm font-semibold text-ink-primary mb-4">Miesięczne zwroty — 2024</h3>
            <ReactApexChart
              type="bar"
              series={[{ name: 'Zwrot', data: monthlyReturns[3] }]}
              options={monthlyBarOptions}
              height={280}
            />
          </div>

          {/* Monthly table */}
          <div className="bg-glass border border-surface-border rounded-glass overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-surface-border bg-surface-raised">
                  <th className="px-4 py-3 text-left text-ink-disabled font-semibold uppercase tracking-widest">Rok</th>
                  {MONTHS_PL.map(m => (
                    <th key={m} className="px-2 py-3 text-center text-ink-disabled font-semibold uppercase tracking-widest">{m}</th>
                  ))}
                  <th className="px-4 py-3 text-right text-ink-disabled font-semibold uppercase tracking-widest">Rok</th>
                </tr>
              </thead>
              <tbody>
                {[2021, 2022, 2023, 2024].map((year, yi) => {
                  const ytd = monthlyReturns[yi].reduce((acc, r) => (1 + acc) * (1 + r) - 1, 0)
                  return (
                    <tr key={year} className="border-b border-surface-border/50 hover:bg-surface-float">
                      <td className="px-4 py-2 font-mono text-ink-secondary">{year}</td>
                      {monthlyReturns[yi].map((r, mi) => (
                        <td key={mi} className={cn(
                          'px-2 py-2 text-center font-mono',
                          r >= 0.03 ? 'text-bull' :
                          r >= 0    ? 'text-emerald-400' :
                          r >= -0.03 ? 'text-warn' : 'text-bear'
                        )}>
                          {r >= 0 ? '+' : ''}{(r * 100).toFixed(1)}%
                        </td>
                      ))}
                      <td className={cn(
                        'px-4 py-2 text-right font-mono font-semibold',
                        ytd >= 0 ? 'text-bull' : 'text-bear'
                      )}>
                        {ytd >= 0 ? '+' : ''}{(ytd * 100).toFixed(1)}%
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  )
}
