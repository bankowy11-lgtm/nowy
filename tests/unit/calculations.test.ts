import { describe, it, expect } from 'vitest'
import {
  calculateCAGR,
  calculateXIRR,
  calculateVolatility,
  calculateSharpe,
  calculateSortino,
  calculateMaxDrawdown,
  calculateBeta,
  calculateAlpha,
  calculateHistoricalVaR,
  calculatePortfolioScore,
  runMonteCarlo,
  calculateFIRE,
  calculateAllocation,
} from '@/lib/calculations'
import type { Position } from '@/types'

// ─── CAGR ────────────────────────────────────────────────────

describe('calculateCAGR', () => {
  it('returns 0 for zero start value', () => {
    expect(calculateCAGR(0, 100_000, 5)).toBe(0)
  })

  it('calculates 10% CAGR correctly', () => {
    const result = calculateCAGR(100_000, 161_051, 5) // 100k * 1.1^5
    expect(result).toBeCloseTo(0.1, 3)
  })

  it('handles negative growth', () => {
    const result = calculateCAGR(100_000, 50_000, 5)
    expect(result).toBeLessThan(0)
  })

  it('handles 1 year exactly', () => {
    expect(calculateCAGR(100, 120, 1)).toBeCloseTo(0.2, 4)
  })
})

// ─── XIRR ────────────────────────────────────────────────────

describe('calculateXIRR', () => {
  it('returns 0 for empty cash flows', () => {
    expect(calculateXIRR([])).toBe(0)
  })

  it('calculates simple annual return', () => {
    const flows = [
      { amount: -10_000, date: new Date('2022-01-01') },
      { amount:  11_000, date: new Date('2023-01-01') },
    ]
    expect(calculateXIRR(flows)).toBeCloseTo(0.1, 2)
  })

  it('handles irregular cash flows', () => {
    const flows = [
      { amount: -5_000,  date: new Date('2021-01-01') },
      { amount: -3_000,  date: new Date('2021-07-01') },
      { amount:  10_000, date: new Date('2022-06-15') },
    ]
    const result = calculateXIRR(flows)
    expect(result).toBeGreaterThan(0)
    expect(result).toBeLessThan(1)
  })
})

// ─── Volatility ───────────────────────────────────────────────

describe('calculateVolatility', () => {
  it('returns 0 for empty returns', () => {
    expect(calculateVolatility([])).toBe(0)
  })

  it('returns 0 for single return', () => {
    expect(calculateVolatility([0.01])).toBe(0)
  })

  it('annualizes correctly', () => {
    // Daily vol of 1% → annual ~15.87%
    const dailyReturns = Array(252).fill(0.01)
    const vol = calculateVolatility(dailyReturns)
    expect(vol).toBeGreaterThan(0)
  })

  it('returns higher vol for volatile series', () => {
    const stable   = Array(100).fill(0.001)
    const volatile = Array(50).fill(0.05).concat(Array(50).fill(-0.04))
    expect(calculateVolatility(volatile)).toBeGreaterThan(calculateVolatility(stable))
  })
})

// ─── Sharpe ───────────────────────────────────────────────────

describe('calculateSharpe', () => {
  it('returns 0 for zero volatility', () => {
    expect(calculateSharpe(0.10, 0)).toBe(0)
  })

  it('calculates correctly with default risk-free rate', () => {
    const result = calculateSharpe(0.15, 0.20, 0.05)  // (15%-5%) / 20% = 0.5
    expect(result).toBeCloseTo(0.5, 2)
  })

  it('returns negative for underperformance', () => {
    expect(calculateSharpe(0.03, 0.20, 0.05)).toBeLessThan(0)
  })
})

// ─── Sortino ──────────────────────────────────────────────────

describe('calculateSortino', () => {
  it('returns 0 for no negative returns', () => {
    const positiveOnly = Array(50).fill(0.01)
    const result = calculateSortino(positiveOnly, 0.10, 0.05)
    expect(result).toBeGreaterThanOrEqual(0)
  })
})

// ─── Max Drawdown ─────────────────────────────────────────────

describe('calculateMaxDrawdown', () => {
  it('returns 0 for monotone increasing', () => {
    expect(calculateMaxDrawdown([100, 110, 120, 130])).toBe(0)
  })

  it('calculates -50% drawdown', () => {
    const values = [100, 150, 200, 100, 80, 120]
    const dd = calculateMaxDrawdown(values)
    expect(dd).toBeCloseTo(-0.6, 1)   // 200→80 = -60%
  })

  it('handles single value', () => {
    expect(calculateMaxDrawdown([100])).toBe(0)
  })
})

// ─── Beta & Alpha ─────────────────────────────────────────────

describe('calculateBeta', () => {
  it('returns 1 for insufficient data', () => {
    expect(calculateBeta([0.01], [0.01])).toBe(1)
  })

  it('returns ~1 for perfectly correlated returns', () => {
    const r = Array(50).fill(0.01)
    expect(calculateBeta(r, r)).toBeCloseTo(1, 3)
  })

  it('returns higher beta for amplified returns', () => {
    const bench = Array(50).fill(0.01)
    const amp   = bench.map(r => r * 2)
    expect(calculateBeta(amp, bench)).toBeCloseTo(2, 1)
  })
})

describe('calculateAlpha', () => {
  it('returns 0 for market-matching return at beta 1', () => {
    expect(calculateAlpha(0.10, 0.10, 1.0, 0.05)).toBeCloseTo(0, 4)
  })

  it('returns positive alpha for outperformance', () => {
    // Portfolio 15%, market 10%, beta 1, rf 5%
    // Expected: 5% + 1*(10%-5%) = 10%, actual 15%, alpha = 5%
    expect(calculateAlpha(0.15, 0.10, 1.0, 0.05)).toBeCloseTo(0.05, 4)
  })
})

// ─── Value at Risk ────────────────────────────────────────────

describe('calculateHistoricalVaR', () => {
  it('returns 0 for insufficient data', () => {
    expect(calculateHistoricalVaR([0.01, -0.02], 0.95)).toBe(0)
  })

  it('VaR 95% is worse than VaR 90%', () => {
    const returns = Array.from({ length: 100 }, (_, i) => (i - 50) / 1000)
    const var90 = calculateHistoricalVaR(returns, 0.90)
    const var95 = calculateHistoricalVaR(returns, 0.95)
    expect(var95).toBeLessThan(var90) // more negative
  })
})

// ─── Portfolio Score ──────────────────────────────────────────

describe('calculatePortfolioScore', () => {
  it('returns score between 0 and 100', () => {
    const { score } = calculatePortfolioScore({
      sharpe: 1.5, sortino: 2, maxDrawdown: -0.15,
      volatility: 0.15, concentrationMax: 0.15,
      sectorConcentrationMax: 0.30, beta: 1.0,
      numberOfPositions: 20, cagr: 0.10, dividendYield: 0.02,
    })
    expect(score).toBeGreaterThanOrEqual(0)
    expect(score).toBeLessThanOrEqual(100)
  })

  it('well-diversified portfolio scores higher', () => {
    const good = calculatePortfolioScore({
      sharpe: 2, sortino: 2.5, maxDrawdown: -0.05,
      volatility: 0.10, concentrationMax: 0.05,
      sectorConcentrationMax: 0.15, beta: 0.9,
      numberOfPositions: 30, cagr: 0.12, dividendYield: 0.03,
    })
    const poor = calculatePortfolioScore({
      sharpe: 0.2, sortino: 0.3, maxDrawdown: -0.50,
      volatility: 0.40, concentrationMax: 0.50,
      sectorConcentrationMax: 0.80, beta: 2.5,
      numberOfPositions: 3, cagr: 0.02, dividendYield: 0,
    })
    expect(good.score).toBeGreaterThan(poor.score)
  })
})

// ─── Monte Carlo ──────────────────────────────────────────────

describe('runMonteCarlo', () => {
  it('returns correct year count', () => {
    const result = runMonteCarlo(100_000, 0.08, 0.15, 10, 100)
    expect(result.years).toBe(10)
    expect(result.percentiles.p50).toHaveLength(11) // years 0..10
  })

  it('median > initial for positive expected return', () => {
    const result = runMonteCarlo(100_000, 0.10, 0.15, 5, 500)
    expect(result.finalValueStats.median).toBeGreaterThan(100_000)
  })

  it('probability of profit > 0.5 for positive drift', () => {
    const result = runMonteCarlo(100_000, 0.08, 0.15, 10, 500)
    expect(result.probabilityOfProfit).toBeGreaterThan(0.5)
  })

  it('p90 > p50 > p10', () => {
    const result = runMonteCarlo(100_000, 0.08, 0.15, 5, 500)
    const { p10, p50, p90 } = result.finalValueStats
    expect(p90).toBeGreaterThan(p50)
    expect(p50).toBeGreaterThan(p10)
  })
})

// ─── Allocation ───────────────────────────────────────────────

describe('calculateAllocation', () => {
  const positions: Position[] = [
    { id: '1', portfolioId: 'p', ticker: 'AAPL', name: 'Apple', sector: 'Technology',
      country: 'USA', currency: 'USD', assetClass: 'stocks', industry: 'Tech',
      exchange: 'NASDAQ', quantity: 10, averagePrice: 100, totalCost: 1000,
      currentValue: 1500, addedAt: "", updatedAt: "", tags: [] },
    { id: '2', portfolioId: 'p', ticker: 'PKN', name: 'PKN Orlen', sector: 'Energy',
      country: 'PL', currency: 'PLN', assetClass: 'stocks', industry: 'Oil',
      exchange: 'GPW', quantity: 20, averagePrice: 50, totalCost: 1000,
      currentValue: 500, addedAt: "", updatedAt: "", tags: [] },
  ]

  it('weights sum to 1', () => {
    const alloc = calculateAllocation(positions, 'sector', 2000)
    const total = alloc.reduce((s, a) => s + a.weight, 0)
    expect(total).toBeCloseTo(1, 5)
  })

  it('returns correct sector count', () => {
    const alloc = calculateAllocation(positions, 'sector', 2000)
    expect(alloc).toHaveLength(2)
  })

  it('sorts by value descending', () => {
    const alloc = calculateAllocation(positions, 'sector', 2000)
    expect(alloc[0].value).toBeGreaterThanOrEqual(alloc[1].value)
  })
})
