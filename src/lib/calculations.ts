/**
 * Portfolio AI Pro 2.0 — Financial Calculations Library
 *
 * Implements:
 *  - CAGR, IRR, XIRR
 *  - Sharpe Ratio, Sortino Ratio
 *  - Beta, Alpha, Correlation Matrix
 *  - Max Drawdown, Volatility
 *  - Value at Risk (VaR) — Historical & Parametric
 *  - Monte Carlo Simulation
 *  - Portfolio Score (AI composite)
 *  - FIRE / Retirement Planner
 *
 * All monetary values are in PLN unless stated otherwise.
 */

import Decimal from 'decimal.js'
import type {
  Transaction,
  PortfolioSnapshot,
  MonteCarloResult,
  AllocationBreakdown,
  Position,
} from '@/types'

// ─── Constants ───────────────────────────────────────────────

const RISK_FREE_RATE_ANNUAL = 0.055    // ~5.5% Polish 10Y bond yield (2024)
const TRADING_DAYS_PER_YEAR = 252
const MONTHS_PER_YEAR = 12

// ─── Basic Helpers ────────────────────────────────────────────

/** Round to n decimal places using Decimal.js for precision */
export function round(value: number, decimals = 2): number {
  return new Decimal(value).toDecimalPlaces(decimals).toNumber()
}

/** Format large numbers: 1234567 → "1.23M PLN" */
export function formatCompact(value: number, currency = 'PLN'): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000_000) return `${round(value / 1_000_000_000, 2)}B ${currency}`
  if (abs >= 1_000_000)     return `${round(value / 1_000_000, 2)}M ${currency}`
  if (abs >= 1_000)         return `${round(value / 1_000, 1)}k ${currency}`
  return `${round(value, 2)} ${currency}`
}

/** Safe division — returns 0 if divisor is 0 */
function safeDivide(a: number, b: number): number {
  return b === 0 ? 0 : a / b
}

// ─── CAGR ────────────────────────────────────────────────────

/**
 * Compound Annual Growth Rate
 * @param startValue  Initial investment value
 * @param endValue    Final investment value
 * @param years       Number of years
 * @returns CAGR as decimal (0.12 = 12%)
 */
export function calculateCAGR(startValue: number, endValue: number, years: number): number {
  if (startValue <= 0 || years <= 0) return 0
  return Math.pow(endValue / startValue, 1 / years) - 1
}

// ─── XIRR ────────────────────────────────────────────────────

/**
 * Extended Internal Rate of Return (XIRR)
 * Handles irregular cash flows with actual dates.
 *
 * Uses Newton–Raphson iteration.
 *
 * @param cashFlows  Array of { amount: number (negative = outflow), date: Date }
 * @returns XIRR as decimal, or 0 if no convergence
 */
export function calculateXIRR(
  cashFlows: { amount: number; date: Date }[]
): number {
  if (cashFlows.length < 2) return 0

  const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000
  const t0 = cashFlows[0].date.getTime()

  // Year fractions from first cash flow
  const t = cashFlows.map(cf => (cf.date.getTime() - t0) / MS_PER_YEAR)
  const c = cashFlows.map(cf => cf.amount)

  // NPV at rate r
  const npv = (r: number): number =>
    c.reduce((sum, ci, i) => sum + ci / Math.pow(1 + r, t[i]), 0)

  // dNPV/dr
  const dnpv = (r: number): number =>
    c.reduce((sum, ci, i) =>
      i === 0 ? sum : sum - (t[i] * ci) / Math.pow(1 + r, t[i] + 1), 0)

  let rate = 0.1  // initial guess
  for (let iter = 0; iter < 200; iter++) {
    const f  = npv(rate)
    const df = dnpv(rate)
    if (Math.abs(df) < 1e-12) break
    const newRate = rate - f / df
    if (Math.abs(newRate - rate) < 1e-7) return round(newRate, 6)
    rate = newRate
    if (rate < -0.999) rate = -0.999  // clamp
  }

  return round(rate, 6)
}

/**
 * Build XIRR cash flows from transactions + current portfolio value.
 * Buys are outflows (negative), sells and dividends are inflows (positive).
 */
export function buildXIRRCashFlows(
  transactions: Transaction[],
  currentPortfolioValuePLN: number,
  today = new Date()
): { amount: number; date: Date }[] {
  const flows: { amount: number; date: Date }[] = transactions.map(tx => ({
    amount: tx.type === 'buy'
      ? -(tx.totalPLN)
      : tx.type === 'sell' || tx.type === 'dividend'
        ? tx.totalPLN
        : 0,
    date: new Date(tx.date),
  })).filter(f => f.amount !== 0)

  // Terminal value = current portfolio (positive inflow)
  flows.push({ amount: currentPortfolioValuePLN, date: today })

  return flows.sort((a, b) => a.date.getTime() - b.date.getTime())
}

// ─── Returns ─────────────────────────────────────────────────

/**
 * Calculate daily returns from portfolio snapshots
 */
export function calculateDailyReturns(snapshots: PortfolioSnapshot[]): number[] {
  const sorted = [...snapshots].sort((a, b) =>
    new Date(a.date).getTime() - new Date(b.date).getTime()
  )
  const returns: number[] = []
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1].totalValue
    const curr = sorted[i].totalValue
    if (prev > 0) returns.push((curr - prev) / prev)
  }
  return returns
}

// ─── Volatility ───────────────────────────────────────────────

/**
 * Annualized volatility (standard deviation of returns)
 */
export function calculateVolatility(dailyReturns: number[]): number {
  if (dailyReturns.length < 2) return 0
  const mean = dailyReturns.reduce((s, r) => s + r, 0) / dailyReturns.length
  const variance = dailyReturns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / (dailyReturns.length - 1)
  return Math.sqrt(variance) * Math.sqrt(TRADING_DAYS_PER_YEAR)
}

// ─── Sharpe Ratio ─────────────────────────────────────────────

/**
 * Sharpe Ratio = (Portfolio Return - Risk Free Rate) / Volatility
 */
export function calculateSharpe(
  annualReturn: number,
  annualVolatility: number,
  riskFreeRate = RISK_FREE_RATE_ANNUAL
): number {
  if (annualVolatility === 0) return 0
  return round((annualReturn - riskFreeRate) / annualVolatility, 3)
}

// ─── Sortino Ratio ────────────────────────────────────────────

/**
 * Sortino Ratio uses downside deviation (only negative returns) instead of total std dev
 */
export function calculateSortino(
  dailyReturns: number[],
  annualReturn: number,
  riskFreeRate = RISK_FREE_RATE_ANNUAL
): number {
  const negativeReturns = dailyReturns.filter(r => r < 0)
  if (negativeReturns.length === 0) return annualReturn > riskFreeRate ? Infinity : 0

  const downsideVariance = negativeReturns.reduce((s, r) => s + r * r, 0) / negativeReturns.length
  const downsideDeviation = Math.sqrt(downsideVariance) * Math.sqrt(TRADING_DAYS_PER_YEAR)

  if (downsideDeviation === 0) return 0
  return round((annualReturn - riskFreeRate) / downsideDeviation, 3)
}

// ─── Max Drawdown ─────────────────────────────────────────────

/**
 * Maximum Drawdown — largest peak-to-trough decline
 * @returns negative decimal, e.g. -0.35 means -35%
 */
export function calculateMaxDrawdown(values: number[]): number {
  if (values.length < 2) return 0
  let peak = values[0]
  let maxDD = 0
  for (const v of values) {
    if (v > peak) peak = v
    const dd = (v - peak) / peak
    if (dd < maxDD) maxDD = dd
  }
  return round(maxDD, 4)
}

/** Drawdown series for chart rendering */
export function calculateDrawdownSeries(values: number[]): number[] {
  let peak = values[0] ?? 0
  return values.map(v => {
    if (v > peak) peak = v
    return peak > 0 ? (v - peak) / peak : 0
  })
}

// ─── Beta & Alpha ─────────────────────────────────────────────

/**
 * Beta — portfolio sensitivity to benchmark
 * Cov(portfolio, benchmark) / Var(benchmark)
 */
export function calculateBeta(
  portfolioReturns: number[],
  benchmarkReturns: number[]
): number {
  const n = Math.min(portfolioReturns.length, benchmarkReturns.length)
  if (n < 2) return 1

  const pR = portfolioReturns.slice(0, n)
  const bR = benchmarkReturns.slice(0, n)

  const pMean = pR.reduce((s, r) => s + r, 0) / n
  const bMean = bR.reduce((s, r) => s + r, 0) / n

  let cov = 0, varB = 0
  for (let i = 0; i < n; i++) {
    cov  += (pR[i] - pMean) * (bR[i] - bMean)
    varB += Math.pow(bR[i] - bMean, 2)
  }

  return varB === 0 ? 1 : round(cov / varB, 4)
}

/**
 * Jensen's Alpha = actual return − [risk-free + beta × (benchmark return − risk-free)]
 */
export function calculateAlpha(
  portfolioAnnualReturn: number,
  benchmarkAnnualReturn: number,
  beta: number,
  riskFreeRate = RISK_FREE_RATE_ANNUAL
): number {
  return round(
    portfolioAnnualReturn - (riskFreeRate + beta * (benchmarkAnnualReturn - riskFreeRate)),
    4
  )
}

// ─── Correlation Matrix ───────────────────────────────────────

export function calculateCorrelationMatrix(
  returnSeries: Record<string, number[]>
): Record<string, Record<string, number>> {
  const tickers = Object.keys(returnSeries)
  const result: Record<string, Record<string, number>> = {}

  for (const ti of tickers) {
    result[ti] = {}
    for (const tj of tickers) {
      if (ti === tj) { result[ti][tj] = 1; continue }
      result[ti][tj] = pearsonCorrelation(returnSeries[ti], returnSeries[tj])
    }
  }
  return result
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length)
  if (n < 2) return 0
  const xMean = xs.slice(0, n).reduce((s, v) => s + v, 0) / n
  const yMean = ys.slice(0, n).reduce((s, v) => s + v, 0) / n
  let num = 0, dx2 = 0, dy2 = 0
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - xMean
    const dy = ys[i] - yMean
    num += dx * dy
    dx2 += dx * dx
    dy2 += dy * dy
  }
  const denom = Math.sqrt(dx2 * dy2)
  return denom === 0 ? 0 : round(num / denom, 4)
}

// ─── Value at Risk ────────────────────────────────────────────

/**
 * Historical VaR — nth percentile of daily losses
 * @param confidence  0.95 for 95%, 0.99 for 99%
 * @returns VaR as negative number (e.g. -0.023 = lose 2.3% on worst days)
 */
export function calculateHistoricalVaR(
  dailyReturns: number[],
  confidence = 0.95
): number {
  if (dailyReturns.length < 10) return 0
  const sorted = [...dailyReturns].sort((a, b) => a - b)
  const index = Math.floor((1 - confidence) * sorted.length)
  return round(sorted[index] ?? 0, 4)
}

/**
 * Parametric VaR (Gaussian)
 */
export function calculateParametricVaR(
  portfolioValue: number,
  dailyReturns: number[],
  confidence = 0.95
): number {
  const mean = dailyReturns.reduce((s, r) => s + r, 0) / dailyReturns.length
  const variance = dailyReturns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / dailyReturns.length
  const std = Math.sqrt(variance)
  // z-scores: 95%→1.645, 99%→2.326
  const z = confidence >= 0.99 ? 2.326 : 1.645
  return round((mean - z * std) * portfolioValue, 2)
}

// ─── Allocation ───────────────────────────────────────────────

export function calculateAllocation(
  positions: Position[],
  groupBy: 'sector' | 'country' | 'currency' | 'assetClass',
  totalValue: number
): AllocationBreakdown[] {
  const groups = new Map<string, { value: number; cost: number; count: number }>()

  for (const pos of positions) {
    const key = groupBy === 'sector' ? pos.sector
      : groupBy === 'country' ? pos.country
      : groupBy === 'currency' ? pos.currency
      : pos.assetClass

    const val = pos.currentValue ?? pos.totalCost
    const existing = groups.get(key) ?? { value: 0, cost: 0, count: 0 }
    groups.set(key, {
      value: existing.value + val,
      cost: existing.cost + pos.totalCost,
      count: existing.count + 1,
    })
  }

  return Array.from(groups.entries())
    .map(([label, { value, cost, count }]) => ({
      label,
      value,
      weight: safeDivide(value, totalValue),
      gainLoss: value - cost,
      gainLossPercent: safeDivide(value - cost, cost),
      count,
    }))
    .sort((a, b) => b.value - a.value)
}

// ─── Monte Carlo ──────────────────────────────────────────────

/**
 * Monte Carlo simulation for portfolio future value.
 *
 * Uses Geometric Brownian Motion:
 *   S(t+1) = S(t) * exp((μ - σ²/2)Δt + σ√Δt * Z)
 *   where Z ~ N(0,1)
 *
 * @param initialValue       Current portfolio value (PLN)
 * @param annualReturn       Expected annual return (e.g. 0.08 for 8%)
 * @param annualVolatility   Annual volatility (e.g. 0.15 for 15%)
 * @param years              Projection horizon
 * @param simulations        Number of paths (default 5000)
 * @param annualContribution Optional regular contribution per year
 */
export function runMonteCarlo(
  initialValue: number,
  annualReturn: number,
  annualVolatility: number,
  years: number,
  simulations = 5000,
  annualContribution = 0
): MonteCarloResult {
  const dt = 1 / TRADING_DAYS_PER_YEAR
  const steps = Math.round(years * TRADING_DAYS_PER_YEAR)
  const dailyContribution = annualContribution / TRADING_DAYS_PER_YEAR

  // Box-Muller transform for N(0,1)
  function normalRandom(): number {
    let u = 0, v = 0
    while (u === 0) u = Math.random()
    while (v === 0) v = Math.random()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }

  const drift = (annualReturn - 0.5 * annualVolatility ** 2) * dt
  const diffusion = annualVolatility * Math.sqrt(dt)

  // Store final values and yearly snapshots for percentile paths
  const finalValues: number[] = []
  const yearlyPaths: number[][] = Array.from({ length: years + 1 }, () => [])
  yearlyPaths[0] = Array(simulations).fill(initialValue)

  for (let sim = 0; sim < simulations; sim++) {
    let value = initialValue
    let yearIndex = 1

    for (let step = 1; step <= steps; step++) {
      value = value * Math.exp(drift + diffusion * normalRandom()) + dailyContribution
      if (value < 0) value = 0

      if (step === Math.round(yearIndex * TRADING_DAYS_PER_YEAR) && yearIndex <= years) {
        yearlyPaths[yearIndex].push(value)
        yearIndex++
      }
    }
    finalValues.push(value)
  }

  // Compute percentiles for each year
  const getPercentile = (arr: number[], p: number): number => {
    if (arr.length === 0) return 0
    const sorted = [...arr].sort((a, b) => a - b)
    const index = Math.floor(p * (sorted.length - 1))
    return sorted[index]
  }

  const percentiles = {
    p10: yearlyPaths.map(p => getPercentile(p, 0.10)),
    p25: yearlyPaths.map(p => getPercentile(p, 0.25)),
    p50: yearlyPaths.map(p => getPercentile(p, 0.50)),
    p75: yearlyPaths.map(p => getPercentile(p, 0.75)),
    p90: yearlyPaths.map(p => getPercentile(p, 0.90)),
  }

  const sorted = [...finalValues].sort((a, b) => a - b)

  return {
    years,
    simulations,
    percentiles,
    finalValueStats: {
      min:    sorted[0],
      p10:    getPercentile(sorted, 0.10),
      p25:    getPercentile(sorted, 0.25),
      median: getPercentile(sorted, 0.50),
      p75:    getPercentile(sorted, 0.75),
      p90:    getPercentile(sorted, 0.90),
      max:    sorted[sorted.length - 1],
      mean:   finalValues.reduce((s, v) => s + v, 0) / simulations,
    },
    probabilityOfProfit:   finalValues.filter(v => v > initialValue).length / simulations,
    probabilityOfDoubling: finalValues.filter(v => v > initialValue * 2).length / simulations,
    expectedCAGR: calculateCAGR(initialValue, getPercentile(sorted, 0.50), years),
  }
}

// ─── FIRE Calculator ──────────────────────────────────────────

export interface FIREResult {
  yearsToFIRE: number
  targetPortfolioValue: number
  projectedRetirementDate: Date
  safeWithdrawalAmount: number
  monthlyExpensesCovered: number
  successRate: number
}

/**
 * FIRE (Financial Independence, Retire Early) Calculator
 * Uses the 4% Safe Withdrawal Rate rule + Monte Carlo validation
 */
export function calculateFIRE(params: {
  currentPortfolioValue: number
  annualExpenses: number          // in PLN
  annualSavings: number           // annual contribution
  annualReturn: number            // expected return
  annualVolatility: number
  inflationRate?: number
  withdrawalRate?: number         // default 4%
  safetyMargin?: number           // default 1.1 = 10% safety margin
}): FIREResult {
  const {
    currentPortfolioValue,
    annualExpenses,
    annualSavings,
    annualReturn,
    annualVolatility,
    inflationRate = 0.025,
    withdrawalRate = 0.04,
    safetyMargin = 1.1,
  } = params

  // Real return after inflation
  const realReturn = (1 + annualReturn) / (1 + inflationRate) - 1

  // Target portfolio = annual expenses / withdrawal rate
  const target = (annualExpenses * safetyMargin) / withdrawalRate

  // Years to FIRE using geometric series
  let years = 0
  let portfolio = currentPortfolioValue
  while (portfolio < target && years < 100) {
    portfolio = portfolio * (1 + realReturn) + annualSavings
    years++
  }

  // Validate with Monte Carlo
  const mc = years <= 50 ? runMonteCarlo(
    currentPortfolioValue, annualReturn, annualVolatility, years, 2000, annualSavings
  ) : null

  const retirementDate = new Date()
  retirementDate.setFullYear(retirementDate.getFullYear() + years)

  return {
    yearsToFIRE: years,
    targetPortfolioValue: target,
    projectedRetirementDate: retirementDate,
    safeWithdrawalAmount: target * withdrawalRate,
    monthlyExpensesCovered: (target * withdrawalRate) / 12,
    successRate: mc ? mc.probabilityOfProfit : 0,
  }
}

// ─── Portfolio Score (0–100) ──────────────────────────────────

/**
 * Composite Portfolio Health Score
 * Weighs: diversification, risk-adjusted return, volatility, drawdown, concentration
 */
export function calculatePortfolioScore(params: {
  sharpe: number
  sortino: number
  maxDrawdown: number
  volatility: number
  concentrationMax: number    // max single position weight
  sectorConcentrationMax: number
  beta: number
  numberOfPositions: number
  cagr: number
  dividendYield: number
}): { score: number; breakdown: Record<string, number> } {
  const {
    sharpe, sortino, maxDrawdown, volatility,
    concentrationMax, sectorConcentrationMax,
    beta, numberOfPositions, cagr, dividendYield
  } = params

  // Component scores (0–10 each)
  const scores = {
    // Sharpe: >2 excellent, >1 good, <0 bad
    sharpe:          Math.min(10, Math.max(0, sharpe * 4 + 3)),
    // Sortino: similar but higher threshold
    sortino:         Math.min(10, Math.max(0, sortino * 3 + 2)),
    // Drawdown: <-5% = 10, -20% = 5, <-40% = 0
    drawdown:        Math.min(10, Math.max(0, 10 + maxDrawdown * 25)),
    // Volatility: <10% = 10, 20% = 5, >30% = 0
    volatility:      Math.min(10, Math.max(0, 10 - volatility * 40)),
    // Diversification: 20+ positions = 10, 1 = 0
    diversification: Math.min(10, numberOfPositions * 0.5),
    // Single position concentration: <5% = 10, >30% = 0
    concentration:   Math.min(10, Math.max(0, 10 - concentrationMax * 25)),
    // Sector concentration: <20% = 10, >50% = 0
    sectorBalance:   Math.min(10, Math.max(0, 10 - sectorConcentrationMax * 15)),
    // Beta: 0.8–1.2 ideal = 10, >2 or <0 = 0
    beta:            Math.min(10, Math.max(0, 10 - Math.abs(beta - 1) * 5)),
    // Return quality: CAGR > 10% = 10
    returnQuality:   Math.min(10, Math.max(0, cagr * 80)),
    // Income: dividend >3% = 8 bonus
    income:          Math.min(10, dividendYield * 200),
  }

  // Weights
  const weights = {
    sharpe:          0.15,
    sortino:         0.10,
    drawdown:        0.12,
    volatility:      0.10,
    diversification: 0.12,
    concentration:   0.10,
    sectorBalance:   0.08,
    beta:            0.08,
    returnQuality:   0.10,
    income:          0.05,
  }

  const totalScore = Object.entries(scores).reduce(
    (sum, [key, val]) => sum + val * (weights[key as keyof typeof weights] ?? 0),
    0
  ) * 10   // scale to 0–100

  return {
    score: Math.round(Math.min(100, Math.max(0, totalScore))),
    breakdown: Object.fromEntries(
      Object.entries(scores).map(([k, v]) => [k, round(v * 10, 0)])
    ),
  }
}

// ─── Dividend Projection ──────────────────────────────────────

export function projectDividends(
  positions: Position[],
  years = 5,
  dividendGrowthRate = 0.05
): { year: number; totalDividendPLN: number; yield: number }[] {
  const currentAnnualDividend = positions.reduce((sum, pos) => {
    const annual = (pos.dividendYield ?? 0) * (pos.currentValue ?? pos.totalCost)
    return sum + annual
  }, 0)

  return Array.from({ length: years }, (_, i) => {
    const year = new Date().getFullYear() + i + 1
    const totalDividendPLN = currentAnnualDividend * Math.pow(1 + dividendGrowthRate, i + 1)
    const totalValue = positions.reduce((s, p) => s + (p.currentValue ?? p.totalCost), 0)
    return {
      year,
      totalDividendPLN: round(totalDividendPLN, 2),
      yield: safeDivide(totalDividendPLN, totalValue),
    }
  })
}
