// Charts.tsx
import { useState } from 'react'
import PortfolioValueChart from '@/components/charts/PortfolioValueChart'
import AllocationDonut from '@/components/charts/AllocationDonut'
import { usePortfolioStore } from '@/store/portfolioStore'

export default function Charts() {
  const { metrics } = usePortfolioStore()
  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <h2 className="font-display font-bold text-2xl text-ink-primary">Wykresy</h2>
      <div className="h-96"><PortfolioValueChart /></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <AllocationDonut data={metrics?.bySector ?? []}    title="Sektory" />
        <AllocationDonut data={metrics?.byCountry ?? []}   title="Kraje" />
        <AllocationDonut data={metrics?.byCurrency ?? []}  title="Waluty" />
      </div>
    </div>
  )
}
