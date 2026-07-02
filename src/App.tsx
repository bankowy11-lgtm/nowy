import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { router } from '@/router'
import { queryClient } from '@/lib/queryClient'
import { useUIStore, applyAccentColor } from '@/store/uiStore'
import { usePortfolioStore } from '@/store/portfolioStore'
import { buildPositions, PORTFOLIO_TOTAL_COST } from '@/data/myPortfolio'

const DEFAULT_PORTFOLIO_ID = 'my-portfolio-2024'

export default function App() {
  const { theme, accentColor } = useUIStore()
  const { positions, setPositions, portfolios, addPortfolio, setActivePortfolio } = usePortfolioStore()

  // Apply theme & accent
  useEffect(() => {
    const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('dark', isDark)
    applyAccentColor(accentColor)
  }, [theme, accentColor])

  // System preference listener
  useEffect(() => {
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const h = (e: MediaQueryListEvent) => document.documentElement.classList.toggle('dark', e.matches)
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [theme])

  // ── Load user's portfolio on first run ────────────────────────
  useEffect(() => {
    // Ensure default portfolio exists
    const hasPortfolio = portfolios.find(p => p.id === DEFAULT_PORTFOLIO_ID)
    if (!hasPortfolio) {
      addPortfolio({
        id:           DEFAULT_PORTFOLIO_ID,
        userId:       'local',
        name:         'Mój portfel',
        description:  'Portfel zaimportowany z portfel_nowy_format.csv',
        baseCurrency: 'PLN',
        version:      1,
        isActive:     true,
        positions:    [],
        createdAt:    new Date().toISOString(),
        updatedAt:    new Date().toISOString(),
      })
    }
    setActivePortfolio(DEFAULT_PORTFOLIO_ID)

    // Load positions if store is empty
    if (positions.length === 0) {
      const loaded = buildPositions(DEFAULT_PORTFOLIO_ID)
      setPositions(loaded)
    }
  }, [])  // eslint-disable-line

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#141B2D',
            color: '#F0F4FF',
            border: '1px solid #1E2A42',
            borderRadius: '12px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#22D3A5', secondary: '#141B2D' } },
          error:   { iconTheme: { primary: '#F4545E', secondary: '#141B2D' } },
          duration: 4000,
        }}
      />
    </QueryClientProvider>
  )
}
