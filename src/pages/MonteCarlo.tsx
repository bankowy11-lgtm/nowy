import { useState, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import ReactApexChart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { Dice5, Play, Info, TrendingUp, AlertTriangle, Target, Calculator } from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { runMonteCarlo, calculateFIRE } from '@/lib/calculations'
import type { MonteCarloResult } from '@/types'
import { formatPLN, formatPercent } from '@/utils/format'
import { cn } from '@/lib/utils'

interface SimParams {
  years: number
  simulations: number
  annualReturn: number
  annualVolatility: number
  annualContribution: number
  inflationRate: number
}

const PRESETS = [
  { label: 'Konserwatywny', return: 0.06, vol: 0.10, color: '#22D3A5' },
  { label: 'Zrównoważony',  return: 0.09, vol: 0.15, color: '#3B82F6' },
  { label: 'Agresywny',     return: 0.12, vol: 0.22, color: '#F59E0B' },
  { label: 'Spekulacyjny',  return: 0.18, vol: 0.35, color: '#F4545E' },
]

function StatBox({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="flex flex-col gap-1 p-4 bg-glass border border-surface-border rounded-card">
      <span className="text-2xs text-ink-muted uppercase tracking-wide">{label}</span>
      <span className="font-mono font-bold text-xl" style={{ color: color ?? '#F0F4FF' }}>{value}</span>
      {sub && <span className="text-2xs text-ink-disabled">{sub}</span>}
    </div>
  )
}

function RangeInput({ label, value, min, max, step, format, onChange }: {
  label: string; value: number; min: number; max: number; step: number
  format: (v: number) => string; onChange: (v: number) => void
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between">
        <label className="text-xs text-ink-secondary">{label}</label>
        <span className="text-xs font-mono text-accent">{format(value)}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 appearance-none bg-surface-muted rounded-full cursor-pointer
                   [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5
                   [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full
                   [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:cursor-pointer"
      />
    </div>
  )
}

export default function MonteCarlo() {
  const { metrics } = usePortfolioStore()
  const initialValue = metrics?.totalValue ?? 100_000

  const [params, setParams] = useState<SimParams>({
    years: 20,
    simulations: 3000,
    annualReturn: (metrics?.cagr ?? 0.09),
    annualVolatility: (metrics?.volatility ?? 0.15),
    annualContribution: 12_000,
    inflationRate: 0.025,
  })

  const [result, setResult]   = useState<MonteCarloResult | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [activeView, setActiveView] = useState<'projection' | 'distribution' | 'fire'>('projection')

  const set = (k: keyof SimParams) => (v: number) => setParams(p => ({ ...p, [k]: v }))

  const runSimulation = useCallback(async () => {
    setIsRunning(true)
    // Run in next tick to allow UI to update
    await new Promise(r => setTimeout(r, 50))
    const r = runMonteCarlo(
      initialValue,
      params.annualReturn,
      params.annualVolatility,
      params.years,
      params.simulations,
      params.annualContribution,
    )
    setResult(r)
    setIsRunning(false)
  }, [initialValue, params])

  const fire = useMemo(() => {
    if (!result) return null
    return calculateFIRE({
      currentPortfolioValue: initialValue,
      annualExpenses: 60_000,
      annualSavings: params.annualContribution,
      annualReturn: params.annualReturn,
      annualVolatility: params.annualVolatility,
      inflationRate: params.inflationRate,
    })
  }, [result, initialValue, params])

  // Chart for projection fan
  const projectionOptions: ApexOptions = useMemo(() => ({
    chart: { type: 'line', background: 'transparent', toolbar: { show: false }, animations: { speed: 400 } },
    stroke: { curve: 'smooth', width: [1, 1.5, 2, 1.5, 1], dashArray: [4, 2, 0, 2, 4] },
    colors: ['#4A5980', '#3B82F6', '#22D3A5', '#F59E0B', '#F4545E'],
    grid: { borderColor: '#1E2A42', strokeDashArray: 4 },
    xaxis: {
      categories: result ? Array.from({ length: params.years + 1 }, (_, i) =>
        new Date().getFullYear() + i) : [],
      labels: { style: { colors: '#4A5980', fontSize: '11px', fontFamily: 'JetBrains Mono' } },
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#4A5980', fontSize: '11px', fontFamily: 'JetBrains Mono' },
        formatter: (v: number) => `${(v / 1_000).toFixed(0)}k`,
      },
    },
    tooltip: {
      theme: 'dark',
      y: { formatter: (v: number) => formatPLN(v) },
    },
    legend: {
      labels: { colors: '#8B9DC3' },
      fontSize: '11px',
      fontFamily: 'JetBrains Mono',
    },
  }), [result, params.years])

  const projectionSeries = result ? [
    { name: 'P10 (pesymistyczny)',  data: result.percentiles.p10 },
    { name: 'P25',                  data: result.percentiles.p25 },
    { name: 'P50 (mediana)',         data: result.percentiles.p50 },
    { name: 'P75',                  data: result.percentiles.p75 },
    { name: 'P90 (optymistyczny)',  data: result.percentiles.p90 },
  ] : []

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20
                        flex items-center justify-center">
          <Dice5 className="w-5 h-5 text-violet-400" />
        </div>
        <div>
          <h2 className="font-display font-bold text-2xl text-ink-primary">Symulacja Monte Carlo</h2>
          <p className="text-sm text-ink-muted">
            {params.simulations.toLocaleString()} symulacji · horyzont {params.years} lat
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">

        {/* ── Controls ────────────────────────────────────── */}
        <div className="xl:col-span-1 space-y-4">
          <div className="bg-glass border border-surface-border rounded-glass p-5 space-y-5">
            <h3 className="text-sm font-semibold text-ink-primary">Parametry symulacji</h3>

            {/* Presets */}
            <div className="space-y-2">
              <span className="text-xs text-ink-muted">Scenariusz</span>
              <div className="grid grid-cols-2 gap-1.5">
                {PRESETS.map(p => (
                  <button
                    key={p.label}
                    onClick={() => setParams(prev => ({ ...prev, annualReturn: p.return, annualVolatility: p.vol }))}
                    className={cn(
                      'text-2xs px-2 py-1.5 rounded-lg border transition-all',
                      params.annualReturn === p.return && params.annualVolatility === p.vol
                        ? 'border-accent/50 bg-accent-dim text-accent'
                        : 'border-surface-border text-ink-muted hover:border-surface-muted'
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <RangeInput label="Horyzont (lata)" value={params.years} min={1} max={40} step={1}
                format={v => `${v} lat`} onChange={set('years')} />
              <RangeInput label="Oczekiwany zwrot" value={params.annualReturn} min={0.01} max={0.30} step={0.005}
                format={v => formatPercent(v)} onChange={set('annualReturn')} />
              <RangeInput label="Zmienność roczna" value={params.annualVolatility} min={0.02} max={0.60} step={0.005}
                format={v => formatPercent(v)} onChange={set('annualVolatility')} />
              <RangeInput label="Roczna wpłata (PLN)" value={params.annualContribution} min={0} max={200_000} step={1_000}
                format={v => formatPLN(v)} onChange={set('annualContribution')} />
              <RangeInput label="Inflacja" value={params.inflationRate} min={0} max={0.15} step={0.005}
                format={v => formatPercent(v)} onChange={set('inflationRate')} />
              <RangeInput label="Symulacje" value={params.simulations} min={500} max={10_000} step={500}
                format={v => v.toLocaleString()} onChange={set('simulations')} />
            </div>

            <button
              onClick={runSimulation}
              disabled={isRunning}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium',
                'transition-all duration-150',
                isRunning
                  ? 'bg-surface-float text-ink-muted'
                  : 'bg-accent text-white hover:opacity-90 shadow-glow'
              )}
            >
              {isRunning
                ? <><Dice5 className="w-4 h-4 animate-spin" />Symulacja…</>
                : <><Play className="w-4 h-4" />Uruchom symulację</>
              }
            </button>
          </div>

          {/* Starting value */}
          <div className="p-4 bg-glass border border-surface-border rounded-card">
            <div className="text-2xs text-ink-muted mb-1">Wartość startowa</div>
            <div className="font-mono font-bold text-lg text-ink-primary">{formatPLN(initialValue)}</div>
            <div className="text-2xs text-ink-disabled mt-0.5">Aktualny portfel</div>
          </div>
        </div>

        {/* ── Results ─────────────────────────────────────── */}
        <div className="xl:col-span-3 space-y-4">

          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-surface-overlay border border-surface-border rounded-lg w-fit">
            {[
              { id: 'projection',   label: 'Projekcja',     icon: TrendingUp },
              { id: 'distribution', label: 'Rozkład',       icon: BarChart },
              { id: 'fire',         label: 'FIRE Kalkulator', icon: Calculator },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveView(tab.id as typeof activeView)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all',
                  activeView === tab.id
                    ? 'bg-accent text-white'
                    : 'text-ink-muted hover:text-ink-primary'
                )}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── No result ── */}
          {!result && !isRunning && (
            <div className="flex flex-col items-center gap-4 py-20 text-center
                            bg-glass border border-surface-border rounded-glass">
              <Dice5 className="w-12 h-12 text-ink-disabled" />
              <div>
                <p className="text-sm font-medium text-ink-primary">Skonfiguruj parametry i uruchom symulację</p>
                <p className="text-xs text-ink-muted mt-1">
                  {params.simulations.toLocaleString()} ścieżek przez {params.years} lat
                </p>
              </div>
            </div>
          )}

          {/* ── Running ── */}
          {isRunning && (
            <div className="flex flex-col items-center gap-4 py-20 text-center
                            bg-glass border border-surface-border rounded-glass">
              <div className="relative">
                <div className="w-12 h-12 rounded-full border-2 border-accent/20 border-t-accent animate-spin" />
                <Dice5 className="absolute inset-0 m-auto w-5 h-5 text-accent" />
              </div>
              <p className="text-sm text-ink-primary">
                Przetwarzam {params.simulations.toLocaleString()} symulacji…
              </p>
            </div>
          )}

          {/* ── Results ── */}
          {result && !isRunning && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">

              {/* KPI strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatBox label="Mediana (P50)" value={formatPLN(result.finalValueStats.median)}
                  sub={`za ${params.years} lat`} color="#22D3A5" />
                <StatBox label="P10 (pesymistyczny)" value={formatPLN(result.finalValueStats.p10)}
                  color="#F4545E" />
                <StatBox label="P90 (optymistyczny)" value={formatPLN(result.finalValueStats.p90)}
                  color="#F59E0B" />
                <StatBox label="CAGR (oczekiwane)"
                  value={formatPercent(result.expectedCAGR)}
                  sub={`P(zysk) = ${formatPercent(result.probabilityOfProfit)}`}
                  color="#3B82F6" />
              </div>

              {/* Projection chart */}
              {activeView === 'projection' && (
                <div className="bg-glass border border-surface-border rounded-glass p-5">
                  <h3 className="text-sm font-semibold text-ink-primary mb-4">
                    Projekcja wartości portfela (wachlarz percentylowy)
                  </h3>
                  <ReactApexChart
                    type="line"
                    series={projectionSeries}
                    options={projectionOptions}
                    height={340}
                  />
                </div>
              )}

              {/* FIRE tab */}
              {activeView === 'fire' && fire && (
                <div className="space-y-4">
                  <div className="p-6 bg-accent-gradient border border-accent/20 rounded-glass text-center">
                    <div className="text-4xl font-mono font-bold text-ink-primary">
                      {fire.yearsToFIRE < 100 ? `${fire.yearsToFIRE} lat` : '> 100 lat'}
                    </div>
                    <div className="text-sm text-ink-muted mt-1">do finansowej niezależności (FIRE)</div>
                    <div className="text-2xs text-ink-disabled mt-2">
                      Przy wydatkach 60 000 PLN/rok · Reguła 4% SWR
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <StatBox label="Cel portfela" value={formatPLN(fire.targetPortfolioValue)} />
                    <StatBox label="Roczna wypłata" value={formatPLN(fire.safeWithdrawalAmount)} color="#22D3A5" />
                    <StatBox label="Miesięczny dochód" value={formatPLN(fire.monthlyExpensesCovered)} color="#3B82F6" />
                    <StatBox label="Data FIRE"
                      value={fire.yearsToFIRE < 100
                        ? fire.projectedRetirementDate.getFullYear().toString()
                        : '—'
                      } />
                  </div>

                  <div className="flex items-start gap-2 p-3 bg-surface-overlay border border-surface-border rounded-card text-xs text-ink-muted">
                    <Info className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
                    Kalkulacja FIRE oparta na regule 4% bezpiecznej stopy wypłat (Trinity Study).
                    Wyniki są projekcją, nie gwarancją. Uwzględnij podatki i inflację.
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

// Inline icon stub (avoids import issues if not in lucide version)
function BarChart({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="14" width="4" height="8"/><rect x="10" y="8" width="4" height="14"/>
      <rect x="18" y="3" width="4" height="19"/>
    </svg>
  )
}
