import { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, Download, Calendar, BarChart3, Loader2, CheckCircle2 } from 'lucide-react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import { usePortfolioStore } from '@/store/portfolioStore'
import { formatPLN, formatPercent, formatNumber, formatDate } from '@/utils/format'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

type ReportType = 'monthly' | 'quarterly' | 'annual' | 'custom'
type ExportFormat = 'pdf' | 'excel' | 'csv' | 'print'

const REPORT_TYPES = [
  { id: 'monthly',   label: 'Raport miesięczny', desc: 'Podsumowanie ostatniego miesiąca',  icon: Calendar },
  { id: 'quarterly', label: 'Raport kwartalny',  desc: 'Analiza ostatnich 3 miesięcy',       icon: BarChart3 },
  { id: 'annual',    label: 'Raport roczny',     desc: 'Pełne podsumowanie roku',             icon: FileText },
] as const

function ExportButton({
  format, label, onClick, loading
}: { format: ExportFormat; label: string; onClick: () => void; loading?: boolean }) {
  const icons = { pdf: '📄', excel: '📊', csv: '📋', print: '🖨️' }
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={cn(
        'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg',
        'border transition-all duration-150',
        loading
          ? 'bg-surface-float border-surface-border text-ink-disabled cursor-not-allowed'
          : 'bg-surface-overlay border-surface-border text-ink-secondary hover:border-accent/40 hover:text-ink-primary'
      )}
    >
      {loading
        ? <Loader2 className="w-4 h-4 animate-spin" />
        : <span>{icons[format]}</span>
      }
      {label}
    </button>
  )
}

export default function Reports() {
  const { metrics, positions, filteredPositions } = usePortfolioStore()
  const [selectedType, setSelectedType] = useState<ReportType>('monthly')
  const [exporting, setExporting] = useState<ExportFormat | null>(null)

  const pos = filteredPositions()

  // ── PDF Export ───────────────────────────────────────────────
  const exportPDF = async () => {
    setExporting('pdf')
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

      // Cover header
      doc.setFillColor(10, 14, 26)
      doc.rect(0, 0, 297, 40, 'F')
      doc.setTextColor(240, 244, 255)
      doc.setFontSize(20)
      doc.setFont('helvetica', 'bold')
      doc.text('Portfolio AI Pro 2.0', 14, 20)
      doc.setFontSize(10)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(139, 157, 195)
      doc.text(`Raport portfela · ${new Date().toLocaleDateString('pl-PL')}`, 14, 30)

      // Metrics section
      doc.setTextColor(240, 244, 255)
      doc.setFontSize(13)
      doc.setFont('helvetica', 'bold')
      doc.text('Podsumowanie portfela', 14, 55)

      const metricsData = [
        ['Wartość portfela', formatPLN(metrics?.totalValue)],
        ['Łączny koszt',     formatPLN(metrics?.totalCost)],
        ['Zysk/Strata',      formatPLN(metrics?.totalGainLoss)],
        ['Zmiana %',         formatPercent(metrics?.totalGainLossPercent)],
        ['CAGR',             formatPercent(metrics?.cagr)],
        ['XIRR',             formatPercent(metrics?.xirr)],
        ['Sharpe Ratio',     formatNumber(metrics?.sharpeRatio, 2)],
        ['Sortino Ratio',    formatNumber(metrics?.sortinoRatio, 2)],
        ['Max Drawdown',     formatPercent(metrics?.maxDrawdown)],
        ['Zmienność',        formatPercent(metrics?.volatility)],
        ['Portfolio Score',  `${metrics?.portfolioScore ?? 0}/100`],
        ['Yield dywidend',   formatPercent(metrics?.dividendYield)],
      ]

      autoTable(doc, {
        startY: 60,
        head: [['Metryka', 'Wartość']],
        body: metricsData,
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [20, 27, 45] },
        styles: { textColor: [240, 244, 255], fontSize: 9, cellPadding: 4 },
        columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
        margin: { left: 14 },
        tableWidth: 120,
      })

      // Positions table
      doc.addPage()
      doc.setFillColor(10, 14, 26)
      doc.rect(0, 0, 297, 20, 'F')
      doc.setTextColor(240, 244, 255)
      doc.setFontSize(13)
      doc.setFont('helvetica', 'bold')
      doc.text('Pozycje portfela', 14, 14)

      autoTable(doc, {
        startY: 25,
        head: [['Ticker', 'Nazwa', 'Kraj', 'Sektor', 'Ilość', 'Śr. cena', 'Akt. cena',
                 'Koszt PLN', 'Wartość PLN', 'Zysk PLN', 'Zysk %']],
        body: pos.map(p => [
          p.ticker,
          p.name.slice(0, 20),
          p.country,
          p.sector.slice(0, 12),
          formatNumber(p.quantity, 2),
          formatNumber(p.averagePrice, 2),
          formatNumber(p.currentPrice ?? p.averagePrice, 2),
          formatPLN(p.totalCost),
          formatPLN(p.currentValue ?? p.totalCost),
          formatPLN(p.gainLossPLN ?? 0),
          formatPercent(p.gainLossPercent ?? 0),
        ]),
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold', fontSize: 7 },
        alternateRowStyles: { fillColor: [20, 27, 45] },
        styles: { textColor: [240, 244, 255], fontSize: 7, cellPadding: 2 },
        columnStyles: {
          8: { halign: 'right' }, 9: { halign: 'right' }, 10: { halign: 'right' },
        },
        margin: { left: 14 },
      })

      doc.save(`portfolio-ai-pro-raport-${new Date().toISOString().slice(0, 10)}.pdf`)
      toast.success('Raport PDF wygenerowany!')
    } catch (err) {
      toast.error('Błąd generowania PDF')
      console.error(err)
    } finally {
      setExporting(null)
    }
  }

  // ── Excel Export ─────────────────────────────────────────────
  const exportExcel = () => {
    setExporting('excel')
    try {
      const wb = XLSX.utils.book_new()

      // Summary sheet
      const summaryData = [
        ['Portfolio AI Pro 2.0 — Raport portfela'],
        [`Wygenerowano: ${new Date().toLocaleString('pl-PL')}`],
        [],
        ['METRYKI'],
        ['Wartość portfela',     metrics?.totalValue ?? 0],
        ['Łączny koszt',         metrics?.totalCost ?? 0],
        ['Zysk/Strata PLN',      metrics?.totalGainLoss ?? 0],
        ['Zysk/Strata %',        metrics?.totalGainLossPercent ?? 0],
        ['CAGR',                 metrics?.cagr ?? 0],
        ['XIRR',                 metrics?.xirr ?? 0],
        ['Sharpe Ratio',         metrics?.sharpeRatio ?? 0],
        ['Sortino Ratio',        metrics?.sortinoRatio ?? 0],
        ['Max Drawdown',         metrics?.maxDrawdown ?? 0],
        ['Zmienność roczna',     metrics?.volatility ?? 0],
        ['Beta',                 metrics?.beta ?? 0],
        ['Alpha',                metrics?.alpha ?? 0],
        ['VaR 95%',              metrics?.var95 ?? 0],
        ['Portfolio Score AI',   metrics?.portfolioScore ?? 0],
        ['Yield dywidend',       metrics?.dividendYield ?? 0],
      ]
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData)
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Podsumowanie')

      // Positions sheet
      const posData = [
        ['Ticker','Nazwa','Kraj','Sektor','Branża','Waluta','Ilość',
         'Śr. cena','Akt. cena','Koszt PLN','Wartość PLN','Zysk PLN','Zysk %',
         'Udział %','Yield dywidend','AI Score'],
        ...pos.map(p => [
          p.ticker, p.name, p.country, p.sector, p.industry, p.currency,
          p.quantity, p.averagePrice, p.currentPrice ?? p.averagePrice,
          p.totalCost, p.currentValue ?? p.totalCost,
          p.gainLossPLN ?? 0, (p.gainLossPercent ?? 0) * 100,
          (p.portfolioWeight ?? 0) * 100, (p.dividendYield ?? 0) * 100,
          p.aiScore ?? '',
        ]),
      ]
      const wsPositions = XLSX.utils.aoa_to_sheet(posData)
      XLSX.utils.book_append_sheet(wb, wsPositions, 'Pozycje')

      XLSX.writeFile(wb, `portfolio-ai-pro-${new Date().toISOString().slice(0,10)}.xlsx`)
      toast.success('Eksport Excel gotowy!')
    } catch (err) {
      toast.error('Błąd eksportu Excel')
    } finally {
      setExporting(null)
    }
  }

  // ── CSV Export ───────────────────────────────────────────────
  const exportCSV = () => {
    setExporting('csv')
    try {
      const headers = ['ticker','name','country','sector','currency','quantity',
        'averagePrice','currentPrice','totalCost','currentValue','gainLossPLN',
        'gainLossPercent','portfolioWeight','dividendYield','aiScore']
      const rows = pos.map(p => headers.map(h => String((p as Record<string,unknown>)[h] ?? '')))
      const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `portfolio-${new Date().toISOString().slice(0,10)}.csv`
      a.click(); URL.revokeObjectURL(url)
      toast.success('Eksport CSV gotowy!')
    } catch {
      toast.error('Błąd eksportu CSV')
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">

      <div>
        <h2 className="font-display font-bold text-2xl text-ink-primary">Raporty</h2>
        <p className="text-sm text-ink-muted mt-1">Generuj i eksportuj raporty portfela</p>
      </div>

      {/* Report type selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {REPORT_TYPES.map(rt => (
          <motion.button
            key={rt.id}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => setSelectedType(rt.id)}
            className={cn(
              'flex flex-col gap-3 p-5 rounded-glass border text-left transition-all',
              selectedType === rt.id
                ? 'border-accent/50 bg-accent-gradient'
                : 'border-surface-border bg-glass hover:border-surface-muted'
            )}
          >
            <rt.icon className={cn('w-5 h-5', selectedType === rt.id ? 'text-accent' : 'text-ink-muted')} />
            <div>
              <div className={cn('font-semibold text-sm', selectedType === rt.id ? 'text-ink-primary' : 'text-ink-secondary')}>
                {rt.label}
              </div>
              <div className="text-xs text-ink-muted mt-0.5">{rt.desc}</div>
            </div>
            {selectedType === rt.id && (
              <CheckCircle2 className="w-4 h-4 text-accent self-end" />
            )}
          </motion.button>
        ))}
      </div>

      {/* Export options */}
      <div className="p-5 bg-glass border border-surface-border rounded-glass space-y-4">
        <h3 className="text-sm font-semibold text-ink-primary">Format eksportu</h3>
        <div className="flex flex-wrap gap-3">
          <ExportButton format="pdf"   label="PDF"   onClick={exportPDF}   loading={exporting === 'pdf'} />
          <ExportButton format="excel" label="Excel" onClick={exportExcel} loading={exporting === 'excel'} />
          <ExportButton format="csv"   label="CSV"   onClick={exportCSV}   loading={exporting === 'csv'} />
          <ExportButton format="print" label="Drukuj" onClick={() => window.print()} />
        </div>
      </div>

      {/* Preview summary */}
      <div className="p-5 bg-glass border border-surface-border rounded-glass space-y-3">
        <h3 className="text-sm font-semibold text-ink-primary">Podgląd raportu</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {[
            { l: 'Liczba pozycji',  v: pos.length },
            { l: 'Wartość portfela', v: formatPLN(metrics?.totalValue) },
            { l: 'Zysk/Strata',      v: formatPLN(metrics?.totalGainLoss) },
            { l: 'Portfolio Score',  v: `${metrics?.portfolioScore ?? 0}/100` },
          ].map(i => (
            <div key={i.l} className="p-3 bg-surface-raised border border-surface-border rounded-card">
              <div className="text-ink-muted mb-1">{i.l}</div>
              <div className="font-mono font-semibold text-ink-primary">{i.v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
