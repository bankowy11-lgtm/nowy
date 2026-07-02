/**
 * Portfolio AI Pro 2.0 — TanStack Query Data Hooks
 * All server state fetching and caching goes through these hooks.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, db } from '@/lib/supabase'
import { usePortfolioStore } from '@/store/portfolioStore'
import type { Portfolio, Position, Transaction, PortfolioSnapshot } from '@/types'

// ─── Query Keys ──────────────────────────────────────────────

export const qk = {
  portfolios:  ['portfolios'] as const,
  portfolio:   (id: string) => ['portfolios', id] as const,
  positions:   (pid: string) => ['positions', pid] as const,
  transactions:(pid: string) => ['transactions', pid] as const,
  snapshots:   (pid: string) => ['snapshots', pid] as const,
  dividends:   (pid: string) => ['dividends', pid] as const,
  alerts:      ['alerts'] as const,
  watchlist:   ['watchlist'] as const,
  aiAnalyses:  (pid: string) => ['ai-analyses', pid] as const,
  settings:    ['settings'] as const,
}

// ─── Portfolios ──────────────────────────────────────────────

export function usePortfolios() {
  const { setPortfolios, setActivePortfolio, activePortfolioId } = usePortfolioStore()

  return useQuery({
    queryKey: qk.portfolios,
    queryFn: async () => {
      const { data, error } = await db.portfolios()
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      const portfolios = data as Portfolio[]
      setPortfolios(portfolios)
      // Auto-select first active portfolio
      if (!activePortfolioId && portfolios.length > 0) {
        setActivePortfolio(portfolios[0].id)
      }
      return portfolios
    },
    staleTime: 30_000,
  })
}

// ─── Positions ───────────────────────────────────────────────

export function usePositions(portfolioId: string | null) {
  const { setPositions } = usePortfolioStore()

  return useQuery({
    queryKey: qk.positions(portfolioId ?? ''),
    enabled: !!portfolioId,
    queryFn: async () => {
      const { data, error } = await db.positions()
        .select('*')
        .eq('portfolio_id', portfolioId!)
        .order('total_cost', { ascending: false })
      if (error) throw error
      // Transform snake_case → camelCase
      const positions = (data ?? []).map(mapPosition)
      setPositions(positions)
      return positions
    },
    staleTime: 60_000,
  })
}

// ─── Transactions ─────────────────────────────────────────────

export function useTransactions(portfolioId: string | null) {
  const { setTransactions } = usePortfolioStore()

  return useQuery({
    queryKey: qk.transactions(portfolioId ?? ''),
    enabled: !!portfolioId,
    queryFn: async () => {
      const { data, error } = await db.transactions()
        .select('*')
        .eq('portfolio_id', portfolioId!)
        .order('date', { ascending: true })
      if (error) throw error
      const txs = (data ?? []).map(mapTransaction)
      setTransactions(txs)
      return txs
    },
    staleTime: 60_000,
  })
}

// ─── Portfolio Snapshots ──────────────────────────────────────

export function useSnapshots(portfolioId: string | null, days = 365) {
  return useQuery({
    queryKey: [...qk.snapshots(portfolioId ?? ''), days],
    enabled: !!portfolioId,
    queryFn: async () => {
      const since = new Date(Date.now() - days * 86_400_000).toISOString().split('T')[0]
      const { data, error } = await db.snapshots()
        .select('date, total_value, total_cost, gain_loss, gain_loss_percent, dividends_cumulative')
        .eq('portfolio_id', portfolioId!)
        .gte('date', since)
        .order('date', { ascending: true })
      if (error) throw error
      return (data ?? []) as PortfolioSnapshot[]
    },
    staleTime: 300_000,
  })
}

// ─── Market Quotes ────────────────────────────────────────────

export function useMarketQuotes(tickers: string[], currencies: string[]) {
  const { updateQuotes, updateFXRates, setIsLoadingQuotes } = usePortfolioStore()

  return useQuery({
    queryKey: ['market-quotes', tickers.sort().join(',')],
    enabled: tickers.length > 0,
    queryFn: async () => {
      setIsLoadingQuotes(true)
      try {
        const resp = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/market-data`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({ tickers, currencies }),
          }
        )

        if (!resp.ok) throw new Error(`Market data error: ${resp.status}`)
        const data = await resp.json()

        if (data.quotes) updateQuotes(data.quotes)
        if (data.fxRates) {
          updateFXRates(
            Object.entries(data.fxRates as Record<string, number>).map(([code, rate]) => ({
              from: code, to: 'PLN', rate, date: new Date().toISOString().split('T')[0]
            }))
          )
        }

        return data
      } finally {
        setIsLoadingQuotes(false)
      }
    },
    staleTime: 5 * 60_000,         // 5 minutes
    refetchInterval: 5 * 60_000,   // auto-refresh every 5 min
  })
}

// ─── Upsert Position ──────────────────────────────────────────

export function useUpsertPosition() {
  const qc = useQueryClient()
  const { upsertPosition, activePortfolioId } = usePortfolioStore()

  return useMutation({
    mutationFn: async (position: Partial<Position> & { portfolioId: string }) => {
      const { data, error } = await db.positions()
        .upsert({
          portfolio_id: position.portfolioId,
          ticker:        position.ticker,
          name:          position.name,
          quantity:      position.quantity,
          average_price: position.averagePrice,
          total_cost:    position.totalCost,
          currency:      position.currency ?? 'PLN',
          sector:        position.sector ?? 'Unknown',
          country:       position.country ?? 'Unknown',
          industry:      position.industry ?? 'Unknown',
          asset_class:   position.assetClass ?? 'stocks',
          notes:         position.notes,
        })
        .select()
        .single()
      if (error) throw error
      return mapPosition(data)
    },
    onSuccess: (position) => {
      upsertPosition(position)
      qc.invalidateQueries({ queryKey: qk.positions(activePortfolioId ?? '') })
    },
  })
}

// ─── Create Portfolio ─────────────────────────────────────────

export function useCreatePortfolio() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (input: { name: string; description?: string; baseCurrency?: string }) => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { data, error } = await db.portfolios()
        .insert({
          name:          input.name,
          description:   input.description,
          base_currency: input.baseCurrency ?? 'PLN',
          user_id:       user.id,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.portfolios }),
  })
}

// ─── Mappers (snake_case → camelCase) ────────────────────────

function mapPosition(row: Record<string, unknown>): Position {
  return {
    id:           row.id as string,
    portfolioId:  row.portfolio_id as string,
    ticker:       row.ticker as string,
    name:         row.name as string,
    logoUrl:      row.logo_url as string | undefined,
    isin:         row.isin as string | undefined,
    assetClass:   (row.asset_class ?? 'stocks') as Position['assetClass'],
    sector:       (row.sector ?? 'Unknown') as string,
    industry:     (row.industry ?? 'Unknown') as string,
    country:      (row.country ?? 'Unknown') as string,
    exchange:     (row.exchange ?? 'OTHER') as Position['exchange'],
    currency:     (row.currency ?? 'PLN') as string,
    quantity:     Number(row.quantity),
    averagePrice: Number(row.average_price),
    totalCost:    Number(row.total_cost),
    aiScore:      row.ai_score != null ? Number(row.ai_score) : undefined,
    aiPotential:  row.ai_potential as Position['aiPotential'],
    aiRisk:       row.ai_risk as Position['aiRisk'],
    aiSummary:    row.ai_summary as string | undefined,
    notes:        row.notes as string | undefined,
    tags:         (row.tags as string[]) ?? [],
    addedAt:      row.added_at as string,
    updatedAt:    row.updated_at as string,
  }
}

function mapTransaction(row: Record<string, unknown>): Transaction {
  return {
    id:           row.id as string,
    positionId:   row.position_id as string,
    portfolioId:  row.portfolio_id as string,
    type:         row.type as Transaction['type'],
    ticker:       row.ticker as string,
    date:         row.date as string,
    quantity:     Number(row.quantity),
    price:        Number(row.price),
    currency:     row.currency as string,
    fxRate:       Number(row.fx_rate),
    commission:   Number(row.commission),
    totalPLN:     Number(row.total_pln),
    notes:        row.notes as string | undefined,
  }
}
