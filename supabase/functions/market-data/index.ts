// Supabase Edge Function: market-data
// Fetches live quotes (Yahoo Finance) + NBP FX rates

import { createClient } from 'npm:@supabase/supabase-js'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { tickers, currencies } = await req.json() as {
      tickers: string[]
      currencies: string[]
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const results: Record<string, unknown> = {}

    // ─── Fetch FX rates from NBP (Polish National Bank) ──────
    const fxRates: Record<string, number> = {}
    const fxCurrencies = [...new Set(currencies.filter(c => c !== 'PLN'))]

    if (fxCurrencies.length > 0) {
      try {
        const nbpUrl = `https://api.nbp.pl/api/exchangerates/tables/A/?format=json`
        const nbpResp = await fetch(nbpUrl)
        if (nbpResp.ok) {
          const nbpData = await nbpResp.json()
          const rates = nbpData[0]?.rates ?? []
          for (const r of rates) {
            fxRates[r.code] = r.mid
          }
        }
      } catch (e) {
        console.warn('NBP API error:', e)
        // Fallback rates
        Object.assign(fxRates, { USD: 3.98, EUR: 4.27, GBP: 5.05, CHF: 4.45, JPY: 0.026 })
      }
    }

    // Cache FX rates in Supabase
    const today = new Date().toISOString().split('T')[0]
    for (const [code, rate] of Object.entries(fxRates)) {
      await supabase.from('fx_rates').upsert({
        from_currency: code,
        to_currency: 'PLN',
        rate,
        date: today,
        source: 'nbp',
      }, { onConflict: 'from_currency,to_currency,date' })
    }

    results.fxRates = fxRates

    // ─── Fetch stock quotes ───────────────────────────────────
    // Uses Yahoo Finance unofficial API (free)
    const quotes: Record<string, unknown>[] = []

    // Batch into groups of 10
    const batches: string[][] = []
    for (let i = 0; i < tickers.length; i += 10) {
      batches.push(tickers.slice(i, i + 10))
    }

    for (const batch of batches) {
      const symbols = batch.join(',')
      try {
        const url = `https://query1.finance.yahoo.com/v8/finance/quote?symbols=${encodeURIComponent(symbols)}&fields=symbol,shortName,regularMarketPrice,regularMarketPreviousClose,regularMarketChange,regularMarketChangePercent,regularMarketVolume,marketCap,dividendYield,trailingPE,currency`
        const resp = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0' }
        })

        if (resp.ok) {
          const data = await resp.json()
          const quoteResults = data.quoteResponse?.result ?? []

          for (const q of quoteResults) {
            const quote = {
              ticker:          q.symbol,
              name:            q.shortName ?? q.symbol,
              price:           q.regularMarketPrice ?? 0,
              previous_close:  q.regularMarketPreviousClose ?? 0,
              change:          q.regularMarketChange ?? 0,
              change_percent:  (q.regularMarketChangePercent ?? 0) / 100,
              volume:          q.regularMarketVolume ?? 0,
              market_cap:      q.marketCap ?? null,
              currency:        q.currency ?? 'PLN',
              dividend_yield:  q.dividendYield ?? null,
              pe_ratio:        q.trailingPE ?? null,
              last_updated:    new Date().toISOString(),
            }
            quotes.push(quote)

            // Cache in Supabase
            await supabase.from('market_quotes').upsert(quote, { onConflict: 'ticker' })
          }
        }
      } catch (e) {
        console.warn(`Quote fetch error for batch ${symbols}:`, e)
      }
    }

    results.quotes = quotes

    return new Response(
      JSON.stringify(results),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    console.error('[market-data]', err)
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
