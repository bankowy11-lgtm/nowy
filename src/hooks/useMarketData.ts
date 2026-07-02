import { useState, useEffect, useCallback, useRef } from 'react'
import { fetchQuotes, fetchNBPRates, isMarketOpen, getPrivateTickers, testConnection } from '@/lib/marketData'
import { usePortfolioStore } from '@/store/portfolioStore'
import toast from 'react-hot-toast'

const REFRESH_MS = 5 * 60 * 1000    // 5 minut
const STALE_MS   = 12 * 60 * 1000   // stare po 12 min

export function useMarketData() {
  const { positions, updateQuotes, updateFXRates, quotesLastUpdated, setIsLoadingQuotes } = usePortfolioStore()

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [progress,     setProgress]     = useState(0)
  const [fetchedCount, setFetchedCount] = useState(0)
  const [lastError,    setLastError]    = useState<string | null>(null)
  const [isConnected,  setIsConnected]  = useState<boolean | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const tickers = positions.map(p => p.ticker)
  const privateTickers = getPrivateTickers(tickers)

  // Test połączenia przy starcie
  useEffect(() => {
    testConnection().then(ok => {
      setIsConnected(ok)
      if (!ok) {
        console.warn('[MarketData] Proxy niedostępny — sprawdź czy Vite dev server działa')
      }
    })
  }, [])

  const refresh = useCallback(async (silent = false) => {
    if (!tickers.length || isRefreshing) return

    setIsRefreshing(true)
    setIsLoadingQuotes(true)
    setProgress(0)
    setFetchedCount(0)
    setLastError(null)

    const toastId = 'market-data'
    if (!silent) toast.loading('Pobieranie kursów ze Stooq…', { id: toastId })

    try {
      // 1. Kursy walut z NBP
      const fxRates = await fetchNBPRates()
      updateFXRates(fxRates)

      // 2. Kursy akcji ze Stooq
      const quotes = await fetchQuotes(
        tickers,
        (done, total) => {
          setProgress(Math.round((done / total) * 100))
          setFetchedCount(done)
        }
      )

      const count = Object.keys(quotes).length

      if (count === 0) {
        throw new Error('Stooq nie zwróciło żadnych danych. Sprawdź czy serwer Vite działa (npm run dev).')
      }

      updateQuotes(Object.values(quotes))
      setIsConnected(true)

      const skippedInfo = privateTickers.length
        ? ` · pominięto: ${privateTickers.join(', ')} (spółki prywatne)`
        : ''

      if (!silent) {
        toast.success(
          `✓ Zaktualizowano ${count}/${tickers.length - privateTickers.length} kursów${skippedInfo}`,
          { id: toastId, duration: 5000 }
        )
      }

      setLastError(null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setLastError(msg)
      setIsConnected(false)
      if (!silent) toast.error(msg, { id: toastId, duration: 6000 })
      console.error('[useMarketData]', err)
    } finally {
      setIsRefreshing(false)
      setIsLoadingQuotes(false)
      setProgress(100)
    }
  }, [tickers.join(','), isRefreshing, privateTickers.join(',')]) // eslint-disable-line

  // Auto-refresh
  useEffect(() => {
    if (!tickers.length) return

    const lastUpdate = quotesLastUpdated ? new Date(quotesLastUpdated as unknown as string).getTime() : 0
    const isStale    = Date.now() - lastUpdate > STALE_MS

    // Fetch przy starcie jeśli dane są stare
    if (isStale) {
      const t = setTimeout(() => refresh(true), 800)
      return () => clearTimeout(t)
    }

    timerRef.current = setInterval(() => {
      if (isMarketOpen()) refresh(true)
    }, REFRESH_MS)

    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [tickers.length]) // eslint-disable-line

  const lastUpdate = quotesLastUpdated ? new Date(quotesLastUpdated as unknown as string).getTime() : 0
  const isDataStale = Date.now() - lastUpdate > STALE_MS

  return {
    refresh:        () => refresh(false),
    isRefreshing,
    progress,
    fetchedCount,
    totalCount:     tickers.length - privateTickers.length,
    lastError,
    isDataStale,
    isConnected,
    quotesLastUpdated,
    privateTickers,
  }
}
