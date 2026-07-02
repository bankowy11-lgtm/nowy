/**
 * Supabase Database Types — auto-generated stub
 *
 * W produkcji wygeneruj te typy komendą:
 *   supabase gen types typescript --local > src/types/database.ts
 *
 * Ten plik jest placeholderem który pozwala uruchomić projekt
 * bez skonfigurowanego Supabase CLI.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      portfolios: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          base_currency: string
          version: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description?: string | null
          base_currency?: string
          version?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['portfolios']['Insert']>
      }
      positions: {
        Row: {
          id: string
          portfolio_id: string
          user_id: string
          ticker: string
          name: string
          logo_url: string | null
          isin: string | null
          asset_class: string
          sector: string
          industry: string
          country: string
          exchange: string
          currency: string
          quantity: number
          average_price: number
          total_cost: number
          ai_score: number | null
          ai_potential: string | null
          ai_risk: string | null
          ai_summary: string | null
          ai_updated_at: string | null
          notes: string | null
          tags: string[]
          added_at: string
          updated_at: string
        }
        Insert: Partial<Database['public']['Tables']['positions']['Row']> & {
          portfolio_id: string
          user_id: string
          ticker: string
          name: string
        }
        Update: Partial<Database['public']['Tables']['positions']['Row']>
      }
      transactions: {
        Row: {
          id: string
          position_id: string | null
          portfolio_id: string
          user_id: string
          type: string
          ticker: string
          date: string
          quantity: number
          price: number
          currency: string
          fx_rate: number
          commission: number
          total_pln: number
          notes: string | null
          created_at: string
          import_session_id: string | null
        }
        Insert: Partial<Database['public']['Tables']['transactions']['Row']> & {
          portfolio_id: string
          user_id: string
          type: string
          ticker: string
          date: string
          quantity: number
          price: number
          total_pln: number
        }
        Update: Partial<Database['public']['Tables']['transactions']['Row']>
      }
      portfolio_snapshots: {
        Row: {
          id: string
          portfolio_id: string
          user_id: string
          date: string
          total_value: number
          total_cost: number
          gain_loss: number
          gain_loss_percent: number
          dividends_cumulative: number
          metrics: Json | null
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['portfolio_snapshots']['Row']> & {
          portfolio_id: string
          user_id: string
          date: string
          total_value: number
          total_cost: number
          gain_loss: number
          gain_loss_percent: number
        }
        Update: Partial<Database['public']['Tables']['portfolio_snapshots']['Row']>
      }
      dividend_events: {
        Row: {
          id: string
          position_id: string | null
          portfolio_id: string
          user_id: string
          ticker: string
          ex_date: string
          pay_date: string | null
          amount: number
          amount_pln: number
          currency: string
          type: string
          quantity: number
          total_pln: number
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['dividend_events']['Row']> & {
          portfolio_id: string
          user_id: string
          ticker: string
          ex_date: string
          amount: number
          amount_pln: number
          quantity: number
          total_pln: number
        }
        Update: Partial<Database['public']['Tables']['dividend_events']['Row']>
      }
      alerts: {
        Row: {
          id: string
          portfolio_id: string | null
          user_id: string
          ticker: string | null
          type: string
          threshold: number | null
          message: string
          is_active: boolean
          is_triggered: boolean
          triggered_at: string | null
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['alerts']['Row']> & {
          user_id: string
          type: string
          message: string
        }
        Update: Partial<Database['public']['Tables']['alerts']['Row']>
      }
      watchlist_items: {
        Row: {
          id: string
          user_id: string
          ticker: string
          name: string
          logo_url: string | null
          target_price: number | null
          notes: string | null
          ai_score: number | null
          added_at: string
        }
        Insert: Partial<Database['public']['Tables']['watchlist_items']['Row']> & {
          user_id: string
          ticker: string
          name: string
        }
        Update: Partial<Database['public']['Tables']['watchlist_items']['Row']>
      }
      ai_analyses: {
        Row: {
          id: string
          portfolio_id: string
          user_id: string
          generated_at: string
          model: string
          overall_score: number
          summary: string
          health_status: string
          risks: Json
          opportunities: Json
          recommendations: Json
          concentration_issues: Json
          position_scores: Json
          rebalancing_suggestion: Json | null
          raw_report: string
          tokens_used: number | null
        }
        Insert: Partial<Database['public']['Tables']['ai_analyses']['Row']> & {
          portfolio_id: string
          user_id: string
          overall_score: number
          summary: string
          health_status: string
          raw_report: string
        }
        Update: Partial<Database['public']['Tables']['ai_analyses']['Row']>
      }
      ai_chat_messages: {
        Row: {
          id: string
          user_id: string
          portfolio_id: string | null
          role: string
          content: string
          timestamp: string
          session_id: string
        }
        Insert: Partial<Database['public']['Tables']['ai_chat_messages']['Row']> & {
          user_id: string
          role: string
          content: string
        }
        Update: Partial<Database['public']['Tables']['ai_chat_messages']['Row']>
      }
      import_sessions: {
        Row: {
          id: string
          portfolio_id: string
          user_id: string
          source: string
          file_name: string | null
          imported_at: string
          rows_total: number
          rows_imported: number
          rows_skipped: number
          errors: Json
          preview: Json | null
        }
        Insert: Partial<Database['public']['Tables']['import_sessions']['Row']> & {
          portfolio_id: string
          user_id: string
          source: string
          rows_total: number
          rows_imported: number
          rows_skipped: number
        }
        Update: Partial<Database['public']['Tables']['import_sessions']['Row']>
      }
      fx_rates: {
        Row: {
          id: string
          from_currency: string
          to_currency: string
          rate: number
          date: string
          source: string
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['fx_rates']['Row']> & {
          from_currency: string
          to_currency: string
          rate: number
          date: string
        }
        Update: Partial<Database['public']['Tables']['fx_rates']['Row']>
      }
      market_quotes: {
        Row: {
          ticker: string
          name: string | null
          price: number | null
          previous_close: number | null
          change: number | null
          change_percent: number | null
          volume: number | null
          market_cap: number | null
          currency: string
          exchange: string | null
          sector: string | null
          industry: string | null
          country: string | null
          logo_url: string | null
          dividend_yield: number | null
          pe_ratio: number | null
          last_updated: string
        }
        Insert: Partial<Database['public']['Tables']['market_quotes']['Row']> & {
          ticker: string
        }
        Update: Partial<Database['public']['Tables']['market_quotes']['Row']>
      }
      user_settings: {
        Row: {
          user_id: string
          theme: string
          accent_color: string
          base_currency: string
          language: string
          benchmark_index: string
          notifications: Json
          display: Json
          created_at: string
          updated_at: string
        }
        Insert: Partial<Database['public']['Tables']['user_settings']['Row']> & {
          user_id: string
        }
        Update: Partial<Database['public']['Tables']['user_settings']['Row']>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      asset_class: 'stocks' | 'etf' | 'bonds' | 'crypto' | 'commodities' | 'cash' | 'realestate' | 'funds'
      transaction_type: 'buy' | 'sell' | 'dividend' | 'split' | 'merger' | 'rights'
      alert_type: 'price_above' | 'price_below' | 'takeprofit' | 'stoploss' | 'earnings' | 'dividend' | 'ai_recommendation'
      import_source: 'csv' | 'excel' | 'pdf' | 'ocr' | 'paste' | 'manual'
      health_status: 'excellent' | 'good' | 'fair' | 'poor' | 'critical'
    }
  }
}
