/**
 * Portfolio AI Pro 2.0 — Market Data via Stooq + NBP (2026)
 *
 * Stooq.com — darmowe kursy, bez API key, obsługuje GPW i US
 * Dostęp przez Vite proxy /proxy/stooq → https://stooq.com
 *
 * Format URL: /proxy/stooq/q/l/?s=pkn.pl,nvda.us&f=sd2t2ohlcvn&h&e=csv
 *
 * Stooq symbole:
 *   GPW Warsaw:  PKN   → pkn.pl
 *   US NYSE/NASDAQ: NVDA → nvda.us
 *   London:     PFC   → pfc.uk
 *   Amsterdam:  ASML  → asml.nl (lub asml.us jako ADR)
 */

import type { MarketQuote, FXRate } from '@/types'

// ─── Ticker → Stooq symbol ───────────────────────────────────

const GPW = new Set([
  'ASB','CBF','DIAG','DNG','SNK','SYN2','PKN',
  'CDR','PKO','PZU','KGHM','LPP','ALE','CPS',
  'EUR','JSW','MBK','OPL','PEO','PGE','PGN',
  'XTB','ZEP','DNP','ENA','PCO','PLY','RBW',
])
const LSE = new Set(['PFC','BP','BARC','HSBA','LLOY','RIO','SHEL','VOD'])
const AMS = new Set(['ASML','INGA','PHIA'])
const FWB = new Set(['BMW','SAP','SIE','VOW3','BAS'])

// Spółki prywatne — brak notowań
const PRIVATE = new Set(['SPX'])

export function stooqSymbol(ticker: string): string | null {
  if (PRIVATE.has(ticker)) return null
  if (GPW.has(ticker))     return `${ticker.toLowerCase()}.pl`
  if (LSE.has(ticker))     return `${ticker.toLowerCase()}.uk`
  if (AMS.has(ticker))     return `${ticker.toLowerCase()}.nl`
  if (FWB.has(ticker))     return `${ticker.toLowerCase()}.de`
  return `${ticker.toLowerCase()}.us`
}

// ─── Parse Stooq CSV ─────────────────────────────────────────

// Nagłówek: Symbol,Date,Time,Open,High,Low,Close,Volume,Name
function parseStooqCSV(csv: string, symbolToTicker: Record<string, string>): MarketQuote[] {
  const lines  = csv.trim().split('\n')
  const quotes: MarketQuote[] = []

  for (let i = 1; i < lines.length; i++) {       // skip header
    const cols = lines[i].split(',')
    if (cols.length < 7) continue

    const stooqSym = cols[0].trim()
    const dateStr  = cols[1].trim()               // YYYY-MM-DD
    const close    = parseFloat(cols[6])
    const open     = parseFloat(cols[3])
    const high     = parseFloat(cols[4])
    const low      = parseFloat(cols[5])
    const volume   = parseInt(cols[7]) || 0

    if (!dateStr || isNaN(close) || close <= 0) continue

    const ticker = symbolToTicker[stooqSym] ?? stooqSym.split('.')[0].toUpperCase()

    // Stooq nie daje poprzedniego zamknięcia — używamy open jako przybliżenia
    const prevClose = open > 0 ? open : close
    const change    = close - prevClose
    const changePct = prevClose > 0 ? change / prevClose : 0

    // Waluta na podstawie rynku
    const suffix  = stooqSym.split('.').pop()
    const currency =
      suffix === 'pl' ? 'PLN' :
      suffix === 'uk' ? 'GBP' :
      suffix === 'nl' ? 'EUR' :
      suffix === 'de' ? 'EUR' : 'USD'

    quotes.push({
      ticker,
      price:         close,
      previousClose: prevClose,
      change,
      changePercent: changePct,
      volume,
      currency,
      lastUpdated:   new Date().toISOString(),
    })
  }

  return quotes
}

// ─── Fetch batch via proxy ───────────────────────────────────

async function fetchStooqBatch(
  batch: string[],
  symbolToTicker: Record<string, string>
): Promise<MarketQuote[]> {
  const symbols = batch.join(',')
  const url     = `/proxy/stooq/q/l/?s=${symbols}&f=sd2t2ohlcvn&h&e=csv`

  const resp = await fetch(url, {
    headers: { 'Accept': 'text/csv,text/plain,*/*' },
    cache: 'no-store',
  })

  if (!resp.ok) throw new Error(`Stooq HTTP ${resp.status}`)

  const text = await resp.text()

  if (!text || text.trim() === '' || text.startsWith('<')) {
    throw new Error('Stooq zwróciło pustą lub błędną odpowiedź')
  }

  return parseStooqCSV(text, symbolToTicker)
}

// ─── Main fetch function ─────────────────────────────────────

export async function fetchQuotes(
  tickers: string[],
  onProgress?: (done: number, total: number) => void
): Promise<Record<string, MarketQuote>> {
  const results: Record<string, MarketQuote> = {}

  // Build symbol → original ticker map
  const symbolToTicker: Record<string, string> = {}
  const symbols: string[] = []

  for (const t of tickers) {
    const sym = stooqSymbol(t)
    if (!sym) continue
    symbolToTicker[sym] = t
    symbols.push(sym)
  }

  if (!symbols.length) return results

  // Stooq obsługuje do ~15 symboli na jedno zapytanie
  const BATCH = 12
  let done    = 0

  for (let i = 0; i < symbols.length; i += BATCH) {
    const batch = symbols.slice(i, i + BATCH)

    try {
      const quotes = await fetchStooqBatch(batch, symbolToTicker)
      for (const q of quotes) {
        results[q.ticker] = q
      }
    } catch (err) {
      console.warn(`[Stooq] Batch error (${batch.join(',')})`, err)
      // Spróbuj pojedynczo jeśli batch nie zadziałał
      for (const sym of batch) {
        try {
          const singles = await fetchStooqBatch([sym], symbolToTicker)
          for (const q of singles) results[q.ticker] = q
          await sleep(100)
        } catch { /* pomiń ten ticker */ }
      }
    }

    done += batch.length
    onProgress?.(Math.min(done, symbols.length), symbols.length)

    if (i + BATCH < symbols.length) await sleep(300)
  }

  return results
}

// ─── NBP FX Rates ────────────────────────────────────────────

export async function fetchNBPRates(): Promise<FXRate[]> {
  const today = new Date().toISOString().slice(0, 10)
  try {
    const resp = await fetch('/proxy/nbp/api/exchangerates/tables/A/?format=json', {
      cache: 'no-store',
    })
    if (!resp.ok) throw new Error(`NBP HTTP ${resp.status}`)
    const data = await resp.json()
    const rates: FXRate[] = [{ from: 'PLN', to: 'PLN', rate: 1, date: today }]
    for (const r of (data[0]?.rates ?? [])) {
      rates.push({ from: r.code, to: 'PLN', rate: r.mid, date: today })
    }
    console.log(`[NBP] Pobrano ${rates.length} kursów walut`)
    return rates
  } catch (err) {
    console.warn('[NBP] Fallback na kursy przybliżone:', err)
    // Przybliżone kursy 2026 jako fallback
    return [
      { from: 'PLN', to: 'PLN', rate: 1,    date: today },
      { from: 'USD', to: 'PLN', rate: 3.85,  date: today },
      { from: 'EUR', to: 'PLN', rate: 4.18,  date: today },
      { from: 'GBP', to: 'PLN', rate: 4.92,  date: today },
      { from: 'CHF', to: 'PLN', rate: 4.35,  date: today },
      { from: 'SEK', to: 'PLN', rate: 0.365, date: today },
    ]
  }
}

// ─── Helpers ─────────────────────────────────────────────────

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

export function isMarketOpen(): boolean {
  const now = new Date()
  const day = now.getDay()
  const h   = now.getUTCHours()
  return day >= 1 && day <= 5 && h >= 7 && h <= 21
}

export function getPrivateTickers(tickers: string[]): string[] {
  return tickers.filter(t => PRIVATE.has(t))
}

// ─── Test connection (wywołaj przy starcie) ──────────────────

export async function testConnection(): Promise<boolean> {
  try {
    const resp = await fetch('/proxy/stooq/q/l/?s=pkn.pl&f=sd2t2ohlcvn&h&e=csv', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!resp.ok) return false
    const text = await resp.text()
    return text.includes(',') && text.length > 30
  } catch {
    return false
  }
}
