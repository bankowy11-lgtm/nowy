// ============================================================
// Portfolio AI Pro 2.0 — Core Type Definitions
// ============================================================

// ─── Primitives ─────────────────────────────────────────────

/** ISO 8601 date string */
export type DateString = string

/** Currency code, e.g. "PLN", "USD", "EUR" */
export type CurrencyCode = string

/** Stock ticker symbol, e.g. "AAPL", "PKN" */
export type TickerSymbol = string

/** Asset class categories */
export type AssetClass = 'stocks' | 'etf' | 'bonds' | 'crypto' | 'commodities' | 'cash' | 'realestate' | 'funds'

/** Market/exchange identifiers */
export type Exchange = 'GPW' | 'NYSE' | 'NASDAQ' | 'LSE' | 'XETRA' | 'EURONEXT' | 'OTHER'

// ─── Portfolio Position ──────────────────────────────────────

export interface Position {
  id: string
  portfolioId: string

  // Identification
  ticker: TickerSymbol
  name: string
  logoUrl?: string
  isin?: string

  // Classification
  assetClass: AssetClass
  sector: string
  industry: string
  country: string
  exchange: Exchange
  currency: CurrencyCode

  // Transaction data
  quantity: number
  averagePrice: number         // in position currency
  totalCost: number            // quantity * averagePrice

  // Live market data (fetched externally)
  currentPrice?: number
  previousClose?: number
  dayChange?: number
  dayChangePercent?: number
  marketCap?: number
  peRatio?: number
  dividendYield?: number

  // Calculated fields (derived)
  currentValue?: number        // currentPrice * quantity
  gainLossPLN?: number         // (currentValue - totalCost) in PLN
  gainLossPercent?: number
  portfolioWeight?: number     // % of total portfolio
  realizedGain?: number

  // AI scoring
  aiScore?: number             // 0–100
  aiPotential?: 'high' | 'medium' | 'low'
  aiRisk?: 'high' | 'medium' | 'low'
  aiSummary?: string

  // Meta
  addedAt: DateString
  updatedAt: DateString
  notes?: string
  tags?: string[]
}

// ─── Transaction ─────────────────────────────────────────────

export type TransactionType = 'buy' | 'sell' | 'dividend' | 'split' | 'merger' | 'rights'

export interface Transaction {
  id: string
  positionId: string
  portfolioId: string
  type: TransactionType
  ticker: TickerSymbol
  date: DateString
  quantity: number
  price: number                // per share in original currency
  currency: CurrencyCode
  fxRate: number               // to PLN at time of transaction
  commission: number
  totalPLN: number             // (quantity * price * fxRate) + commission
  notes?: string
}

// ─── Portfolio ───────────────────────────────────────────────

export interface Portfolio {
  id: string
  userId: string
  name: string
  description?: string
  baseCurrency: CurrencyCode
  createdAt: DateString
  updatedAt: DateString
  version: number              // incremented on every import
  positions: Position[]
  transactions?: Transaction[]
  isActive: boolean
}

// ─── Portfolio Metrics (calculated) ──────────────────────────

export interface PortfolioMetrics {
  // Value
  totalValue: number           // PLN
  totalCost: number            // PLN
  totalGainLoss: number        // PLN
  totalGainLossPercent: number

  // Performance
  cagr: number                 // compound annual growth rate
  xirr: number                 // internal rate of return (time-weighted)
  irr: number                  // simple IRR

  // Risk metrics
  sharpeRatio: number
  sortinoRatio: number
  maxDrawdown: number          // as negative %
  volatility: number           // annualized standard deviation
  beta: number                 // vs benchmark (WIG20 or S&P500)
  alpha: number                // excess return vs benchmark
  var95: number                // Value at Risk, 95% confidence
  var99: number                // Value at Risk, 99% confidence

  // Income
  totalDividends: number       // PLN, YTD
  dividendYield: number        // %
  projectedAnnualDividend: number

  // AI composite
  portfolioScore: number       // 0–100
  healthStatus: 'excellent' | 'good' | 'fair' | 'poor' | 'critical'

  // Allocation breakdowns
  bySector: AllocationBreakdown[]
  byCountry: AllocationBreakdown[]
  byCurrency: AllocationBreakdown[]
  byAssetClass: AllocationBreakdown[]

  // Realized vs unrealized
  realizedGain: number
  unrealizedGain: number

  // Time-based
  todayChange: number
  todayChangePercent: number
  weekChange: number
  monthChange: number
  yearChange: number

  lastUpdated: DateString
}

export interface AllocationBreakdown {
  label: string
  value: number                // PLN
  weight: number               // 0–1
  gainLoss: number             // PLN
  gainLossPercent: number
  count: number                // number of positions
}

// ─── Historical Data ─────────────────────────────────────────

export interface PortfolioSnapshot {
  date: DateString
  totalValue: number
  totalCost: number
  gainLoss: number
  gainLossPercent: number
  dividendsCumulative: number
  portfolioId: string
}

export interface PriceDataPoint {
  time: number                 // Unix timestamp
  open: number
  high: number
  low: number
  close: number
  volume?: number
}

// ─── AI Types ────────────────────────────────────────────────

export interface AIAnalysis {
  id: string
  portfolioId: string
  generatedAt: DateString
  model: string

  // Overall assessment
  overallScore: number         // 0–100
  summary: string
  healthStatus: PortfolioMetrics['healthStatus']

  // Identified issues
  risks: AIInsight[]
  opportunities: AIInsight[]
  recommendations: AIRecommendation[]

  // Concentration analysis
  concentrationIssues: ConcentrationIssue[]

  // Per-position scores
  positionScores: PositionAIScore[]

  // Rebalancing suggestion
  rebalancingSuggestion?: RebalancingSuggestion

  rawReport: string            // full markdown report
}

export interface AIInsight {
  type: 'concentration' | 'volatility' | 'drawdown' | 'currency' | 'geographic' | 'sector' | 'dividend' | 'valuation' | 'liquidity'
  severity: 'critical' | 'warning' | 'info'
  title: string
  description: string
  affectedTickers?: TickerSymbol[]
  metric?: number
  threshold?: number
}

export interface AIRecommendation {
  action: 'buy' | 'sell' | 'reduce' | 'increase' | 'hold' | 'rebalance' | 'diversify'
  priority: 'high' | 'medium' | 'low'
  ticker?: TickerSymbol
  rationale: string
  estimatedImpact?: string
}

export interface ConcentrationIssue {
  dimension: 'ticker' | 'sector' | 'country' | 'currency' | 'assetClass'
  label: string
  weight: number               // 0–1
  threshold: number            // recommended max 0–1
  excess: number               // weight - threshold
}

export interface PositionAIScore {
  ticker: TickerSymbol
  score: number
  potential: 'high' | 'medium' | 'low'
  risk: 'high' | 'medium' | 'low'
  summary: string
}

export interface RebalancingSuggestion {
  targetAllocation: AllocationBreakdown[]
  trades: RebalanceTrade[]
  estimatedCost: number
  estimatedImprovements: { metric: string; before: number; after: number }[]
}

export interface RebalanceTrade {
  ticker: TickerSymbol
  action: 'buy' | 'sell'
  quantity: number
  estimatedValuePLN: number
  reason: string
}

// ─── Chat Message ─────────────────────────────────────────────

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: DateString
  isStreaming?: boolean
}

// ─── Market Data ──────────────────────────────────────────────

export interface MarketQuote {
  ticker: TickerSymbol
  price: number
  previousClose: number
  change: number
  changePercent: number
  volume?: number
  marketCap?: number
  currency: CurrencyCode
  lastUpdated: DateString
}

export interface FXRate {
  from: CurrencyCode
  to: CurrencyCode
  rate: number
  date: DateString
}

export interface DividendEvent {
  id: string
  positionId: string
  ticker: TickerSymbol
  exDate: DateString
  payDate?: DateString
  amount: number               // per share in original currency
  amountPLN: number
  currency: CurrencyCode
  type: 'regular' | 'special' | 'return_of_capital'
  quantity: number             // shares held at ex-date
  totalPLN: number
}

// ─── Alert ───────────────────────────────────────────────────

export type AlertType = 'price_above' | 'price_below' | 'takeprofit' | 'stoploss' | 'earnings' | 'dividend' | 'ai_recommendation'

export interface Alert {
  id: string
  portfolioId: string
  ticker?: TickerSymbol
  type: AlertType
  threshold?: number
  message: string
  isActive: boolean
  isTriggered: boolean
  triggeredAt?: DateString
  createdAt: DateString
}

// ─── Watchlist ────────────────────────────────────────────────

export interface WatchlistItem {
  id: string
  userId: string
  ticker: TickerSymbol
  name: string
  logoUrl?: string
  addedAt: DateString
  targetPrice?: number
  notes?: string
  aiScore?: number
  alerts?: Alert[]
}

// ─── Import ──────────────────────────────────────────────────

export type ImportSource = 'csv' | 'excel' | 'pdf' | 'ocr' | 'paste' | 'manual'

export interface ImportSession {
  id: string
  portfolioId: string
  source: ImportSource
  fileName?: string
  importedAt: DateString
  rowsTotal: number
  rowsImported: number
  rowsSkipped: number
  errors: ImportError[]
  preview?: ImportRow[]
}

export interface ImportRow {
  rowNumber: number
  rawData: Record<string, string>
  parsed?: Partial<Transaction>
  error?: string
  status: 'ok' | 'warning' | 'error'
}

export interface ImportError {
  row: number
  field: string
  message: string
}

// ─── Monte Carlo ──────────────────────────────────────────────

export interface MonteCarloResult {
  years: number
  simulations: number
  percentiles: {
    p10: number[]              // pessimistic scenario (yearly values)
    p25: number[]
    p50: number[]              // median
    p75: number[]
    p90: number[]              // optimistic scenario
  }
  finalValueStats: {
    min: number
    p10: number
    p25: number
    median: number
    p75: number
    p90: number
    max: number
    mean: number
  }
  probabilityOfProfit: number
  probabilityOfDoubling: number
  expectedCAGR: number
}

// ─── User & Settings ─────────────────────────────────────────

export type ThemeAccent = 'blue' | 'violet' | 'emerald' | 'rose' | 'amber' | 'cyan'

export interface UserSettings {
  userId: string
  theme: 'dark' | 'light' | 'system'
  accentColor: ThemeAccent
  baseCurrency: CurrencyCode
  language: 'pl' | 'en'
  benchmarkIndex: string       // e.g. "WIG20", "SP500"
  notifications: {
    priceAlerts: boolean
    dividendAlerts: boolean
    aiRecommendations: boolean
    weeklyReport: boolean
  }
  display: {
    showCents: boolean
    showPercentages: boolean
    compactNumbers: boolean
    animationsEnabled: boolean
  }
}

// ─── UI State ────────────────────────────────────────────────

export type ViewMode = 'dashboard' | 'portfolio' | 'analysis' | 'charts' | 'ai' | 'watchlist' | 'dividends' | 'alerts' | 'reports' | 'history' | 'settings'

export type TimeRange = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '3Y' | '5Y' | 'ALL'

export interface SortConfig {
  field: string
  direction: 'asc' | 'desc'
}

export interface FilterConfig {
  sectors?: string[]
  countries?: string[]
  assetClasses?: AssetClass[]
  aiScoreMin?: number
  search?: string
}
