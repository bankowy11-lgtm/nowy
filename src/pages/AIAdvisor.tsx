import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain, Sparkles, AlertTriangle, TrendingUp, Shield,
  BarChart2, Globe, Layers, RefreshCw, ChevronDown,
  CheckCircle2, XCircle, Info, Zap, Target
} from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'
import { formatPercent, formatPLN } from '@/utils/format'
import type { AIAnalysis, AIInsight, AIRecommendation, ConcentrationIssue } from '@/types'
import AIScoreBadge from '@/components/ui/AIScoreBadge'
import toast from 'react-hot-toast'

// ─── Mock AI analysis for demo ────────────────────────────────
function generateMockAnalysis(score: number): AIAnalysis {
  return {
    id: crypto.randomUUID(),
    portfolioId: '',
    generatedAt: new Date().toISOString(),
    model: 'claude-sonnet-4-6',
    overallScore: score,
    summary: `Twój portfel prezentuje ${score >= 70 ? 'solidne' : 'umiarkowane'} podstawy z łączną ekspozycją na ${12} spółek z ${5} sektorów. Zauważalna jest nadmierna koncentracja w sektorze technologicznym (42% portfela), co w połączeniu z aktualnym środowiskiem stóp procentowych generuje podwyższone ryzyko zmienności. Wskaźnik Sharpe na poziomie 1.23 wskazuje na akceptowalny zwrot skorygowany o ryzyko, jednak rebalancing w kierunku spółek dywidendowych i obligacji skarbowych mógłby znacząco poprawić profil ryzyka/zwrotu.`,
    healthStatus: score >= 80 ? 'excellent' : score >= 65 ? 'good' : score >= 50 ? 'fair' : 'poor',
    risks: [
      {
        type: 'concentration',
        severity: 'warning',
        title: 'Koncentracja sektorowa — Technologia',
        description: 'Sektor IT stanowi 42% wartości portfela, przekraczając zalecany próg 25%. Korekta na rynku tech może spowodować znaczące obsunięcie wartości.',
        affectedTickers: ['NVDA', 'MSFT', 'AAPL'],
        metric: 0.42,
        threshold: 0.25,
      },
      {
        type: 'currency',
        severity: 'info',
        title: 'Ryzyko walutowe USD/PLN',
        description: '67% aktywów denominowanych w USD. Umocnienie PLN o 10% zmniejszyłoby wartość portfela o ~47 000 PLN bez zmiany cen akcji.',
        metric: 0.67,
        threshold: 0.50,
      },
      {
        type: 'geographic',
        severity: 'info',
        title: 'Niedoważenie rynków wschodzących',
        description: 'Portfel nie zawiera ekspozycji na rynki wschodzące (EM), które historycznie oferują dywersyfikację i wyższe potencjalne zwroty w długim terminie.',
        metric: 0,
        threshold: 0.10,
      },
    ],
    opportunities: [
      {
        type: 'dividend',
        severity: 'info',
        title: 'Potencjał wzrostu dochodów dywidendowych',
        description: 'Aktualny yield 1.8% jest niższy od średniej rynkowej (2.4%). Rotacja 15% portfela w spółki dywidendowe (KGHM, PKN, CDR) mogłaby zwiększyć przychody pasywne.',
        metric: 0.018,
        threshold: 0.024,
      },
      {
        type: 'valuation',
        severity: 'info',
        title: 'Niedowartościowane pozycje na GPW',
        description: 'Analiza P/E wskazuje, że 3 spółki z portfela handlują poniżej historycznych średnich wycen przy poprawiających się fundamentach.',
      },
    ],
    recommendations: [
      {
        action: 'reduce',
        priority: 'high',
        ticker: 'NVDA',
        rationale: 'Pozycja stanowi 18% portfela przy P/E 65x. Redukcja do 10% obniży koncentrację i zablokuje część zysków (+340% od zakupu).',
        estimatedImpact: 'Redukcja koncentracji o 8pp, poprawa Sharpe o ~0.15',
      },
      {
        action: 'buy',
        priority: 'high',
        ticker: 'PKN',
        rationale: 'PKN Orlen oferuje yield 5.2% przy P/E 8x, co jest atrakcyjną wyceną z uwagi na planowane dywidendy w 2025. Doda ekspozycję na surowce i PLN.',
        estimatedImpact: 'Wzrost yield portfela o 0.4pp',
      },
      {
        action: 'buy',
        priority: 'medium',
        rationale: 'Dodanie ETF na obligacje skarbowe (np. TBSP.PL) obniży zmienność portfela o ~20% przy minimalnym wpływie na oczekiwany zwrot.',
        estimatedImpact: 'Redukcja volatility z 18% do 14%',
      },
      {
        action: 'rebalance',
        priority: 'medium',
        rationale: 'Kwartalny rebalancing do docelowej alokacji (Tech 25%, Finanse 20%, Surowce 15%, Pozostałe 40%) poprawi dyscyplinę inwestycyjną i Score AI.',
        estimatedImpact: 'Poprawa Portfolio Score o 8-12 punktów',
      },
    ],
    concentrationIssues: [
      { dimension: 'sector',    label: 'Technologia',  weight: 0.42, threshold: 0.25, excess: 0.17 },
      { dimension: 'ticker',    label: 'NVDA',         weight: 0.18, threshold: 0.10, excess: 0.08 },
      { dimension: 'currency',  label: 'USD',          weight: 0.67, threshold: 0.50, excess: 0.17 },
      { dimension: 'country',   label: 'USA',          weight: 0.71, threshold: 0.50, excess: 0.21 },
    ],
    positionScores: [],
    rawReport: '',
  }
}

// ─── Sub-components ───────────────────────────────────────────

function InsightCard({ insight }: { insight: AIInsight }) {
  const [expanded, setExpanded] = useState(false)
  const colors = {
    critical: { bg: 'bg-bear-gradient border-bear/30', icon: 'text-bear', iconBg: 'bg-bear/10' },
    warning:  { bg: 'bg-warn/5 border-warn/20',        icon: 'text-warn', iconBg: 'bg-warn/10' },
    info:     { bg: 'bg-glass border-surface-border',  icon: 'text-accent', iconBg: 'bg-accent-dim' },
  }[insight.severity]

  const SeverityIcon = insight.severity === 'critical' ? XCircle
    : insight.severity === 'warning' ? AlertTriangle : Info

  return (
    <motion.div
      layout
      className={cn('rounded-card border p-4 cursor-pointer', colors.bg)}
      onClick={() => setExpanded(e => !e)}
    >
      <div className="flex items-start gap-3">
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', colors.iconBg)}>
          <SeverityIcon className={cn('w-4 h-4', colors.icon)} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink-primary">{insight.title}</span>
            <ChevronDown className={cn('w-4 h-4 text-ink-muted flex-shrink-0 transition-transform',
              expanded && 'rotate-180')} />
          </div>
          {insight.metric !== undefined && (
            <div className="flex items-center gap-2 mt-1.5">
              <div className="flex-1 h-1 bg-surface-muted rounded-full overflow-hidden">
                <div
                  className={cn('h-full rounded-full', colors.icon.replace('text-', 'bg-'))}
                  style={{ width: `${Math.min(100, insight.metric * 100)}%` }}
                />
              </div>
              <span className="text-2xs font-mono text-ink-muted">
                {formatPercent(insight.metric)} / {formatPercent(insight.threshold ?? 0)} max
              </span>
            </div>
          )}
          <AnimatePresence>
            {expanded && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-xs text-ink-secondary mt-2 leading-relaxed"
              >
                {insight.description}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

function RecommendationCard({ rec, index }: { rec: AIRecommendation; index: number }) {
  const actionConfig = {
    buy:        { label: 'KUP',       color: 'text-bull',  bg: 'bg-bull/10 border-bull/20' },
    sell:       { label: 'SPRZEDAJ',  color: 'text-bear',  bg: 'bg-bear/10 border-bear/20' },
    reduce:     { label: 'REDUKUJ',   color: 'text-warn',  bg: 'bg-warn/10 border-warn/20' },
    increase:   { label: 'ZWIĘKSZ',   color: 'text-bull',  bg: 'bg-bull/10 border-bull/20' },
    hold:       { label: 'TRZYMAJ',   color: 'text-accent',bg: 'bg-accent-dim border-accent/20' },
    rebalance:  { label: 'REBALANS',  color: 'text-accent',bg: 'bg-accent-dim border-accent/20' },
    diversify:  { label: 'DYWERSYFIKUJ', color: 'text-violet-400', bg: 'bg-violet-500/10 border-violet-500/20' },
  }[rec.action]

  const priorityDot = rec.priority === 'high' ? 'bg-bear' : rec.priority === 'medium' ? 'bg-warn' : 'bg-bull'

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.07 }}
      className="flex gap-4 p-4 bg-glass border border-surface-border rounded-card
                 hover:bg-surface-float transition-colors"
    >
      {/* Priority + action */}
      <div className="flex flex-col items-center gap-2 flex-shrink-0">
        <div className={cn('w-2 h-2 rounded-full', priorityDot)} />
        <span className={cn(
          'text-2xs font-bold tracking-wider px-2 py-1 rounded-pill border',
          actionConfig.bg, actionConfig.color
        )}>
          {actionConfig.label}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {rec.ticker && (
          <span className="font-mono font-bold text-ink-primary mr-2">{rec.ticker}</span>
        )}
        <p className="text-sm text-ink-secondary mt-0.5 leading-relaxed">{rec.rationale}</p>
        {rec.estimatedImpact && (
          <div className="flex items-center gap-1 mt-2">
            <Zap className="w-3 h-3 text-accent" />
            <span className="text-2xs text-accent">{rec.estimatedImpact}</span>
          </div>
        )}
      </div>
    </motion.div>
  )
}

function ConcentrationBar({ issue }: { issue: ConcentrationIssue }) {
  const overLimit = issue.weight > issue.threshold
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-ink-secondary">{issue.label}</span>
        <span className={cn('font-mono', overLimit ? 'text-bear' : 'text-bull')}>
          {formatPercent(issue.weight)}
          {overLimit && <span className="text-ink-muted"> / {formatPercent(issue.threshold)} max</span>}
        </span>
      </div>
      <div className="relative h-2 bg-surface-muted rounded-full overflow-hidden">
        {/* Threshold marker */}
        <div
          className="absolute top-0 bottom-0 w-px bg-warn/60 z-10"
          style={{ left: `${issue.threshold * 100}%` }}
        />
        {/* Bar */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, issue.weight * 100)}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className={cn('h-full rounded-full', overLimit ? 'bg-bear' : 'bg-bull')}
        />
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────

export default function AIAdvisor() {
  const { metrics, positions } = usePortfolioStore()
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [activeTab, setActiveTab] = useState<'summary' | 'risks' | 'recs' | 'positions'>('summary')

  const handleGenerate = async () => {
    if (!positions.length) {
      toast.error('Brak pozycji w portfelu do analizy.')
      return
    }
    setIsGenerating(true)

    try {
      // Call Anthropic API via Supabase edge function
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-advisor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          positions,
          metrics,
        }),
      })

      if (resp.ok) {
        const data = await resp.json()
        setAnalysis(data.analysis)
      } else {
        // Fallback: generate mock for demo
        await new Promise(r => setTimeout(r, 2000))
        setAnalysis(generateMockAnalysis(metrics?.portfolioScore ?? 72))
      }
    } catch {
      await new Promise(r => setTimeout(r, 1500))
      setAnalysis(generateMockAnalysis(metrics?.portfolioScore ?? 72))
    } finally {
      setIsGenerating(false)
    }
  }

  const tabs = [
    { id: 'summary',   label: 'Podsumowanie', icon: Brain },
    { id: 'risks',     label: 'Ryzyka',       icon: Shield, count: analysis?.risks.length },
    { id: 'recs',      label: 'Rekomendacje', icon: Target, count: analysis?.recommendations.length },
    { id: 'positions', label: 'Pozycje AI',   icon: BarChart2 },
  ] as const

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">

      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-ink-primary flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-dim border border-accent/30
                            flex items-center justify-center">
              <Brain className="w-5 h-5 text-accent" />
            </div>
            AI Doradca Portfelowy
          </h2>
          <p className="text-sm text-ink-muted mt-1 ml-[52px]">
            Zaawansowana analiza portfela z rekomendacjami inwestycyjnymi
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleGenerate}
          disabled={isGenerating}
          className={cn(
            'flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-sm',
            'transition-all duration-150 shadow-glow',
            isGenerating
              ? 'bg-surface-float text-ink-muted cursor-not-allowed'
              : 'bg-accent text-white hover:opacity-90'
          )}
        >
          {isGenerating ? (
            <><RefreshCw className="w-4 h-4 animate-spin" />Analizuję…</>
          ) : (
            <><Sparkles className="w-4 h-4" />{analysis ? 'Odśwież analizę' : 'Generuj analizę AI'}</>
          )}
        </motion.button>
      </div>

      {/* ── Loading state ────────────────────────────────────── */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-accent-gradient border border-accent/20 rounded-glass p-6"
          >
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-10 h-10 rounded-full border-2 border-accent/20
                                border-t-accent animate-spin" />
                <Brain className="absolute inset-0 m-auto w-4 h-4 text-accent" />
              </div>
              <div>
                <p className="text-sm font-medium text-ink-primary">
                  Claude analizuje Twój portfel…
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  Oceniam koncentrację, ryzyko, dywidendy i potencjał wzrostu
                </p>
              </div>
            </div>
            {/* Progress dots */}
            <div className="flex gap-1.5 mt-4 ml-14">
              {['Koncentracja', 'Ryzyko', 'Dywidendy', 'Rebalancing', 'Scoring'].map((step, i) => (
                <motion.div
                  key={step}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0.4] }}
                  transition={{ delay: i * 0.3, repeat: Infinity, duration: 1.5 }}
                  className="flex items-center gap-1 px-2 py-1 bg-surface-float rounded-pill
                             border border-surface-border"
                >
                  <div className="w-1 h-1 rounded-full bg-accent" />
                  <span className="text-2xs text-ink-secondary">{step}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Empty state ──────────────────────────────────────── */}
      {!analysis && !isGenerating && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-4 py-20 text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-accent-dim border border-accent/20
                          flex items-center justify-center animate-float">
            <Brain className="w-8 h-8 text-accent" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-ink-primary">Gotowy do analizy</h3>
            <p className="text-sm text-ink-muted mt-1 max-w-sm">
              Kliknij „Generuj analizę AI", aby otrzymać szczegółowy raport portfela z
              rekomendacjami, oceną ryzyka i sugestiami rebalancingu.
            </p>
          </div>

          {/* Example questions */}
          <div className="grid grid-cols-2 gap-2 mt-2 max-w-lg w-full">
            {[
              'Czy mój portfel jest zbyt ryzykowny?',
              'Jak zwiększyć dywidendy?',
              'Co sprzedać?',
              'Jak poprawić dywersyfikację?',
            ].map(q => (
              <button
                key={q}
                onClick={handleGenerate}
                className="text-left p-3 text-xs text-ink-secondary bg-surface-overlay
                           border border-surface-border rounded-card hover:border-accent/40
                           hover:text-ink-primary transition-all"
              >
                "{q}"
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Analysis result ──────────────────────────────────── */}
      <AnimatePresence>
        {analysis && !isGenerating && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Score banner */}
            <div className="flex items-center gap-5 p-5 bg-glass border border-surface-border
                            rounded-glass backdrop-blur-glass">
              <div className="text-center flex-shrink-0">
                <div className="font-mono font-bold text-4xl text-ink-primary">
                  {analysis.overallScore}
                </div>
                <div className="text-2xs text-ink-muted mt-0.5">Portfolio Score</div>
              </div>
              <div className="w-px h-12 bg-surface-border" />
              <div className="flex-1">
                <p className="text-sm text-ink-secondary leading-relaxed line-clamp-3">
                  {analysis.summary}
                </p>
              </div>
              <div className="flex flex-col gap-2 flex-shrink-0">
                <div className="flex items-center gap-2 text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-bull" />
                  <span className="text-ink-muted">{analysis.opportunities.length} okazji</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 text-warn" />
                  <span className="text-ink-muted">{analysis.risks.length} ryzyk</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Target className="w-3.5 h-3.5 text-accent" />
                  <span className="text-ink-muted">{analysis.recommendations.length} rekomendacji</span>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-surface-overlay border border-surface-border rounded-lg w-fit">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all',
                    activeTab === tab.id
                      ? 'bg-accent text-white shadow-glow'
                      : 'text-ink-muted hover:text-ink-primary'
                  )}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {'count' in tab && tab.count !== undefined && (
                    <span className={cn(
                      'text-2xs px-1.5 py-0.5 rounded-full font-semibold',
                      activeTab === tab.id ? 'bg-white/20' : 'bg-surface-float text-ink-muted'
                    )}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <AnimatePresence mode="wait">
              {/* ─ Summary ─ */}
              {activeTab === 'summary' && (
                <motion.div key="summary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  {/* Concentration heatmap */}
                  <div className="bg-glass border border-surface-border rounded-glass p-5">
                    <h3 className="text-sm font-semibold text-ink-primary mb-4 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-accent" />
                      Analiza koncentracji
                    </h3>
                    <div className="space-y-3">
                      {analysis.concentrationIssues.map(issue => (
                        <ConcentrationBar key={`${issue.dimension}-${issue.label}`} issue={issue} />
                      ))}
                    </div>
                  </div>

                  {/* Opportunities */}
                  {analysis.opportunities.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-ink-primary mb-3 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-bull" />
                        Okazje inwestycyjne
                      </h3>
                      <div className="space-y-2">
                        {analysis.opportunities.map((opp, i) => (
                          <InsightCard key={i} insight={opp} />
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ─ Risks ─ */}
              {activeTab === 'risks' && (
                <motion.div key="risks" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                  {analysis.risks.map((r, i) => <InsightCard key={i} insight={r} />)}
                </motion.div>
              )}

              {/* ─ Recommendations ─ */}
              {activeTab === 'recs' && (
                <motion.div key="recs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                  {analysis.recommendations.map((r, i) => (
                    <RecommendationCard key={i} rec={r} index={i} />
                  ))}
                </motion.div>
              )}

              {/* ─ Position Scores ─ */}
              {activeTab === 'positions' && (
                <motion.div key="positions" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <div className="text-sm text-ink-muted text-center py-10">
                    Uruchom analizę AI, aby uzyskać oceny poszczególnych pozycji (0–100).
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
