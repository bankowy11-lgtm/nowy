import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables.\n' +
    'Copy .env.example to .env.local and fill in your Supabase project credentials.'
  )
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
  db: {
    schema: 'public',
  },
})

/** Type-safe table helper */
export const db = {
  portfolios:  () => supabase.from('portfolios'),
  positions:   () => supabase.from('positions'),
  transactions:() => supabase.from('transactions'),
  snapshots:   () => supabase.from('portfolio_snapshots'),
  dividends:   () => supabase.from('dividend_events'),
  alerts:      () => supabase.from('alerts'),
  watchlist:   () => supabase.from('watchlist_items'),
  aiAnalyses:  () => supabase.from('ai_analyses'),
  importLog:   () => supabase.from('import_sessions'),
  settings:    () => supabase.from('user_settings'),
}
