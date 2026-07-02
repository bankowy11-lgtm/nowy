import { create } from 'zustand'
import { devtools, persist, subscribeWithSelector } from 'zustand/middleware'
import type {
  Portfolio, Position, PortfolioMetrics, MarketQuote,
  FXRate, Transaction, TimeRange, SortConfig, FilterConfig,
} from '@/types'
import {
  calculateAllocation, calculateMaxDrawdown, calculatePortfolioScore,
  calculateCAGR, calculateXIRR, buildXIRRCashFlows,
  calculateVolatility, calculateSharpe, calculateSortino,
  calculateBeta, calculateAlpha, calculateHistoricalVaR,
  calculateDailyReturns, round,
} from '@/lib/calculations'

interface PortfolioState {
  portfolios: Portfolio[]
  activePortfolioId: string | null
  positions: Position[]
  transactions: Transaction[]
  quotes: Record<string, MarketQuote>
  fxRates: Record<string, FXRate>
  quotesLastUpdated: Date | null
  metrics: PortfolioMetrics | null
  selectedTimeRange: TimeRange
  sortConfig: SortConfig
  filterConfig: FilterConfig
  selectedPositionId: string | null
  isLoadingQuotes: boolean
  isCalculating: boolean
}

interface PortfolioActions {
  setPortfolios: (p: Portfolio[]) => void
  setActivePortfolio: (id: string) => void
  addPortfolio: (p: Portfolio) => void
  setPositions: (positions: Position[]) => void
  addPositions: (positions: Position[]) => void
  upsertPosition: (position: Position) => void
  removePosition: (id: string) => void
  setTransactions: (transactions: Transaction[]) => void
  addTransaction: (tx: Transaction) => void
  updateQuotes: (quotes: MarketQuote[]) => void
  updateFXRates: (rates: FXRate[]) => void
  recalculateMetrics: (snapshotValues?: number[]) => void
  setTimeRange: (range: TimeRange) => void
  setSortConfig: (config: SortConfig) => void
  setFilterConfig: (config: Partial<FilterConfig>) => void
  setSelectedPosition: (id: string | null) => void
  setIsLoadingQuotes: (loading: boolean) => void
  clearPortfolio: () => void
  activePortfolio: () => Portfolio | null
  enrichedPositions: () => Position[]
  filteredPositions: () => Position[]
}

type PortfolioStore = PortfolioState & PortfolioActions

export const usePortfolioStore = create<PortfolioStore>()(
  devtools(
    subscribeWithSelector(
      persist(
        (set, get) => ({
          portfolios: [],
          activePortfolioId: null,
          positions: [],
          transactions: [],
          quotes: {},
          fxRates: {},
          quotesLastUpdated: null,
          metrics: null,
          selectedTimeRange: '1Y',
          sortConfig: { field: 'currentValue', direction: 'desc' },
          filterConfig: {},
          selectedPositionId: null,
          isLoadingQuotes: false,
          isCalculating: false,

          setPortfolios: (portfolios) => set({ portfolios }),

          setActivePortfolio: (id) => {
            set({ activePortfolioId: id, selectedPositionId: null })
          },

          addPortfolio: (portfolio) =>
            set(state => ({ portfolios: [...state.portfolios, portfolio] })),

          setPositions: (positions) => {
            set({ positions })
            setTimeout(() => get().recalculateMetrics(), 0)
          },

          addPositions: (newPositions) => {
            set(state => {
              const existing = new Map(state.positions.map(p => [p.ticker, p]))
              for (const np of newPositions) {
                if (existing.has(np.ticker)) {
                  // Merge: avg the price, sum qty
                  const ex = existing.get(np.ticker)!
                  const totalQty = ex.quantity + np.quantity
                  const avgPrice = (ex.averagePrice * ex.quantity + np.averagePrice * np.quantity) / totalQty
                  existing.set(np.ticker, {
                    ...ex,
                    quantity: totalQty,
                    averagePrice: round(avgPrice, 4),
                    totalCost: round(totalQty * avgPrice, 2),
                  })
                } else {
                  existing.set(np.ticker, np)
                }
              }
              return { positions: Array.from(existing.values()) }
            })
            setTimeout(() => get().recalculateMetrics(), 0)
          },

          upsertPosition: (position) => {
            set(state => {
              const idx = state.positions.findIndex(p => p.id === position.id || p.ticker === position.ticker)
              if (idx >= 0) {
                const next = [...state.positions]
                next[idx] = position
                return { positions: next }
              }
              return { positions: [...state.positions, position] }
            })
            setTimeout(() => get().recalculateMetrics(), 0)
          },

          removePosition: (id) => {
            set(state => ({ positions: state.positions.filter(p => p.id !== id) }))
            setTimeout(() => get().recalculateMetrics(), 0)
          },

          setTransactions: (transactions) => set({ transactions }),
          addTransaction: (tx) => set(state => ({ transactions: [...state.transactions, tx] })),

          updateQuotes: (quotes) => {
            const quoteMap = { ...get().quotes }
            for (const q of quotes) quoteMap[q.ticker] = q

            const positions = get().positions.map(pos => {
              const q = quoteMap[pos.ticker]
              if (!q) return pos
              const fxKey = `${pos.currency}_PLN`
              const rate = get().fxRates[fxKey]?.rate ?? 1
              return {
                ...pos,
                currentPrice: q.price,
                previousClose: q.previousClose,
                dayChange: q.change,
                dayChangePercent: q.changePercent,
                currentValue: q.price * pos.quantity * rate,
              }
            })
            set({ quotes: quoteMap, positions, quotesLastUpdated: new Date() })
            setTimeout(() => get().recalculateMetrics(), 0)
          },

          updateFXRates: (rates) => {
            const map: Record<string, FXRate> = {}
            for (const r of rates) map[`${r.from}_${r.to}`] = r
            set({ fxRates: map })
          },

          recalculateMetrics: (snapshotValues) => {
            const { positions, transactions, fxRates } = get()
            if (!positions.length) { set({ metrics: null }); return }
            set({ isCalculating: true })
            try {
              const posInPLN = positions.map(pos => {
                const rate = fxRates[`${pos.currency}_PLN`]?.rate ?? 1
                return {
                  ...pos,
                  currentValue: (pos.currentValue ?? pos.totalCost) * (pos.currency === 'PLN' ? 1 : rate),
                  totalCost: pos.totalCost * (pos.currency === 'PLN' ? 1 : rate),
                }
              })

              const totalValue = posInPLN.reduce((s, p) => s + (p.currentValue ?? 0), 0)
              const totalCost  = posInPLN.reduce((s, p) => s + p.totalCost, 0)
              const totalGainLoss = totalValue - totalCost
              const maxWeight = posInPLN.length ? Math.max(...posInPLN.map(p => (p.currentValue ?? 0) / Math.max(totalValue, 1))) : 0

              const earliestTx = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0]
              const ageYears = earliestTx
                ? (Date.now() - new Date(earliestTx.date).getTime()) / (365.25 * 86400000)
                : 1
              const cagr = calculateCAGR(totalCost, totalValue, Math.max(ageYears, 0.083))

              const xirrFlows = buildXIRRCashFlows(transactions, totalValue)
              const xirr = calculateXIRR(xirrFlows)

              const dailyReturns = snapshotValues && snapshotValues.length > 1
                ? calculateDailyReturns(snapshotValues.map((v, i) => ({
                    date: new Date(Date.now() - (snapshotValues.length - i) * 86400000).toISOString(),
                    totalValue: v, totalCost, gainLoss: v - totalCost,
                    gainLossPercent: (v - totalCost) / totalCost,
                    dividendsCumulative: 0, portfolioId: '',
                  })))
                : []

              const volatility  = dailyReturns.length > 5 ? calculateVolatility(dailyReturns) : 0.15
              const sharpe      = calculateSharpe(cagr, volatility)
              const sortino     = calculateSortino(dailyReturns, cagr)
              const maxDD       = snapshotValues ? calculateMaxDrawdown(snapshotValues) : -0.10
              const var95       = calculateHistoricalVaR(dailyReturns, 0.95)

              const bySector    = calculateAllocation(posInPLN, 'sector',     totalValue)
              const byCountry   = calculateAllocation(posInPLN, 'country',    totalValue)
              const byCurrency  = calculateAllocation(posInPLN, 'currency',   totalValue)
              const byAssetClass= calculateAllocation(posInPLN, 'assetClass', totalValue)
              const sectorMax   = bySector.length ? Math.max(...bySector.map(s => s.weight)) : 0

              const todayChange = posInPLN.reduce((s, p) => {
                const rate = fxRates[`${p.currency}_PLN`]?.rate ?? 1
                return s + (p.dayChange ?? 0) * p.quantity * (p.currency === 'PLN' ? 1 : rate)
              }, 0)

              const thisYear = new Date().getFullYear()
              const totalDividends = transactions
                .filter(tx => tx.type === 'dividend' && new Date(tx.date).getFullYear() === thisYear)
                .reduce((s, tx) => s + tx.totalPLN, 0)
              const dividendYield = totalValue > 0 ? totalDividends / totalValue : 0

              const { score: portfolioScore } = calculatePortfolioScore({
                sharpe, sortino, maxDrawdown: maxDD, volatility,
                concentrationMax: maxWeight, sectorConcentrationMax: sectorMax,
                beta: 1.0, numberOfPositions: positions.length, cagr, dividendYield,
              })

              const healthStatus = portfolioScore >= 80 ? 'excellent' : portfolioScore >= 65 ? 'good' : portfolioScore >= 50 ? 'fair' : portfolioScore >= 35 ? 'poor' : 'critical'

              set({
                metrics: {
                  totalValue: round(totalValue, 2), totalCost: round(totalCost, 2),
                  totalGainLoss: round(totalGainLoss, 2),
                  totalGainLossPercent: round(totalGainLoss / Math.max(totalCost, 1), 6),
                  cagr: round(cagr, 6), xirr: round(xirr, 6), irr: round(cagr, 6),
                  sharpeRatio: sharpe, sortinoRatio: sortino,
                  maxDrawdown: maxDD, volatility: round(volatility, 6),
                  beta: 1.0, alpha: calculateAlpha(cagr, 0.08, 1.0),
                  var95, var99: calculateHistoricalVaR(dailyReturns, 0.99),
                  totalDividends: round(totalDividends, 2),
                  dividendYield: round(dividendYield, 6),
                  projectedAnnualDividend: round(totalDividends * 1.2, 2),
                  portfolioScore, healthStatus,
                  bySector, byCountry, byCurrency, byAssetClass,
                  realizedGain: transactions.filter(tx => tx.type === 'sell').reduce((s, tx) => s + tx.totalPLN, 0),
                  unrealizedGain: round(totalGainLoss, 2),
                  todayChange: round(todayChange, 2),
                  todayChangePercent: round(todayChange / Math.max(totalValue - todayChange, 1), 6),
                  weekChange: 0, monthChange: 0, yearChange: 0,
                  lastUpdated: new Date().toISOString(),
                },
                isCalculating: false,
              })
            } catch (err) {
              console.error('[Store] metrics error:', err)
              set({ isCalculating: false })
            }
          },

          setTimeRange:      (range)  => set({ selectedTimeRange: range }),
          setSortConfig:     (config) => set({ sortConfig: config }),
          setFilterConfig:   (config) => set(state => ({ filterConfig: { ...state.filterConfig, ...config } })),
          setSelectedPosition: (id)   => set({ selectedPositionId: id }),
          setIsLoadingQuotes:  (l)    => set({ isLoadingQuotes: l }),

          clearPortfolio: () => {
            set({ positions: [], transactions: [], metrics: null })
          },

          activePortfolio: () => {
            const { portfolios, activePortfolioId } = get()
            return portfolios.find(p => p.id === activePortfolioId) ?? null
          },

          enrichedPositions: () => {
            const { positions, fxRates, metrics } = get()
            const totalValue = metrics?.totalValue ?? 1
            return positions.map(pos => {
              const rate = fxRates[`${pos.currency}_PLN`]?.rate ?? 1
              const currentPrice  = pos.currentPrice ?? pos.averagePrice
              const currentValue  = pos.currentValue ?? (currentPrice * pos.quantity * (pos.currency === 'PLN' ? 1 : rate))
              const gainLossPLN   = currentValue - pos.totalCost * (pos.currency === 'PLN' ? 1 : rate)
              const gainLossPct   = pos.totalCost > 0 ? gainLossPLN / (pos.totalCost * (pos.currency === 'PLN' ? 1 : rate)) : 0
              return {
                ...pos, currentPrice, currentValue,
                gainLossPLN: round(gainLossPLN, 2),
                gainLossPercent: round(gainLossPct, 6),
                portfolioWeight: totalValue > 0 ? currentValue / totalValue : 0,
              }
            })
          },

          filteredPositions: () => {
            const { filterConfig, sortConfig } = get()
            let positions = get().enrichedPositions()
            if (filterConfig.search) {
              const q = filterConfig.search.toLowerCase()
              positions = positions.filter(p =>
                p.ticker.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)
              )
            }
            if (filterConfig.sectors?.length)     positions = positions.filter(p => filterConfig.sectors!.includes(p.sector))
            if (filterConfig.countries?.length)   positions = positions.filter(p => filterConfig.countries!.includes(p.country))
            if (filterConfig.assetClasses?.length) positions = positions.filter(p => filterConfig.assetClasses!.includes(p.assetClass))
            if (filterConfig.aiScoreMin !== undefined) positions = positions.filter(p => (p.aiScore ?? 0) >= filterConfig.aiScoreMin!)
            positions.sort((a, b) => {
              const av = (a as any)[sortConfig.field] ?? 0
              const bv = (b as any)[sortConfig.field] ?? 0
              const diff = typeof av === 'string' ? String(av).localeCompare(String(bv)) : Number(av) - Number(bv)
              return sortConfig.direction === 'asc' ? diff : -diff
            })
            return positions
          },
        }),
        {
          name: 'portfolio-ai-pro-v2',
          // Persist positions, transactions, portfolios to localStorage
          partialize: (state) => ({
            positions:          state.positions,
            transactions:       state.transactions,
            portfolios:         state.portfolios,
            activePortfolioId:  state.activePortfolioId,
            selectedTimeRange:  state.selectedTimeRange,
            sortConfig:         state.sortConfig,
            fxRates:            state.fxRates,
          }),
          onRehydrateStorage: () => (state) => {
            // Recalculate metrics after loading from localStorage
            if (state && state.positions.length > 0) {
              setTimeout(() => state.recalculateMetrics(), 100)
            }
          },
        }
      )
    ),
    { name: 'PortfolioStore' }
  )
)
