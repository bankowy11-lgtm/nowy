import { motion } from 'framer-motion'
import {
  TrendingUp, TrendingDown, Activity, Target, Shield,
  Award, Percent, DollarSign, Zap, BarChart2
} from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import KPICard from '@/components/dashboard/KPICard'
import PortfolioScoreGauge from '@/components/dashboard/PortfolioScoreGauge'
import AllocationDonut from '@/components/charts/AllocationDonut'
import PortfolioValueChart from '@/components/charts/PortfolioValueChart'
import TopPositionsCard, { RecentActivityCard } from '@/components/dashboard/TopPositionsCard'
import EmptyPortfolio from '@/components/dashboard/EmptyPortfolio'
import { formatPLN, formatPercent, formatNumber } from '@/utils/format'

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } }
}
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }
}

export default function Dashboard() {
  const { metrics, positions, isCalculating } = usePortfolioStore()

  if (!positions.length) return <EmptyPortfolio />

  // Bezpieczne wartości — metrics może być null podczas przeliczania
  const m = metrics
  const totalValue        = m?.totalValue        ?? 0
  const totalGainLoss     = m?.totalGainLoss     ?? 0
  const totalGainLossPct  = m?.totalGainLossPercent ?? 0
  const todayChange       = m?.todayChange       ?? 0
  const todayChangePct    = m?.todayChangePercent ?? 0
  const cagr              = m?.cagr              ?? 0
  const xirr              = m?.xirr              ?? 0
  const sharpe            = m?.sharpeRatio        ?? 0
  const sortino           = m?.sortinoRatio       ?? 0
  const maxDD             = m?.maxDrawdown        ?? 0
  const volatility        = m?.volatility         ?? 0
  const beta              = m?.beta               ?? 0
  const alpha             = m?.alpha              ?? 0
  const dividendYield     = m?.dividendYield      ?? 0
  const totalDividends    = m?.totalDividends     ?? 0
  const var95             = m?.var95              ?? 0
  const portfolioScore    = m?.portfolioScore     ?? 0
  const healthStatus      = m?.healthStatus       ?? 'fair'
  const bySector          = m?.bySector           ?? []
  const byCountry         = m?.byCountry          ?? []
  const byAssetClass      = m?.byAssetClass       ?? []

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">

      {/* KPI Grid */}
      <motion.div
        variants={containerVariants} initial="hidden" animate="show"
        className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-3"
      >
        <motion.div variants={itemVariants} className="col-span-2 md:col-span-1">
          <KPICard
            title="Wartość portfela"
            value={formatPLN(totalValue)}
            subValue={`${todayChange >= 0 ? '+' : ''}${formatPLN(todayChange, false)} dziś`}
            trend={todayChangePct}
            icon={DollarSign} variant="primary" loading={isCalculating}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard
            title="Całkowity zysk"
            value={formatPLN(totalGainLoss)}
            subValue={formatPercent(totalGainLossPct)}
            trend={totalGainLossPct}
            icon={totalGainLoss >= 0 ? TrendingUp : TrendingDown}
            variant={totalGainLoss >= 0 ? 'bull' : 'bear'} loading={isCalculating}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="CAGR" value={formatPercent(cagr)} subValue="Roczna stopa wzrostu"
            trend={cagr} icon={Activity} loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="XIRR" value={formatPercent(xirr)} subValue="Ważona czasem"
            trend={xirr} icon={Target} loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="Sharpe Ratio" value={formatNumber(sharpe, 2)}
            subValue={sharpe > 1 ? 'Dobry' : sharpe > 0 ? 'Akceptowalny' : 'Słaby'}
            icon={Award} neutral loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="Sortino Ratio" value={formatNumber(sortino, 2)}
            subValue="Ryzyko spadku" icon={Shield} neutral loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="Max Drawdown" value={formatPercent(maxDD)}
            subValue="Maks. obsunięcie" trend={maxDD} icon={TrendingDown}
            variant="bear" invertTrend loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="Zmienność" value={formatPercent(volatility)}
            subValue="Roczna" icon={BarChart2} neutral loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="Beta" value={formatNumber(beta, 2)} subValue="vs benchmark"
            icon={Activity} neutral loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="Alpha" value={formatPercent(alpha)} subValue="Nadmiar zwrotu"
            trend={alpha} icon={Zap} variant={alpha >= 0 ? 'bull' : 'bear'} loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="Yield dywidend" value={formatPercent(dividendYield)}
            subValue={`${formatPLN(totalDividends)} YTD`}
            icon={Percent} neutral loading={isCalculating} />
        </motion.div>

        <motion.div variants={itemVariants}>
          <KPICard title="VaR 95%" value={formatPercent(var95)} subValue="1-dniowy"
            icon={Shield} variant="bear" invertTrend loading={isCalculating} />
        </motion.div>
      </motion.div>

      {/* Main row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2"><PortfolioValueChart /></div>
        <PortfolioScoreGauge score={portfolioScore} status={healthStatus} loading={isCalculating} />
      </div>

      {/* Allocation row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AllocationDonut data={bySector}    title="Sektory"       loading={isCalculating} />
        <AllocationDonut data={byCountry}   title="Kraje"         loading={isCalculating} />
        <AllocationDonut data={byAssetClass}title="Klasy aktywów" loading={isCalculating} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <TopPositionsCard />
        <RecentActivityCard />
      </div>
    </div>
  )
}
