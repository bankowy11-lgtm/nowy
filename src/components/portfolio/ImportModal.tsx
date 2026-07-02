import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Upload, FileText, Table2, FileImage, Clipboard,
  CheckCircle2, ChevronRight, Loader2, AlertTriangle, Info
} from 'lucide-react'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import { cn } from '@/lib/utils'
import { usePortfolioStore } from '@/store/portfolioStore'
import type { Position, AssetClass } from '@/types'
import toast from 'react-hot-toast'

// ─── Column auto-detection ────────────────────────────────────

type ColMap = Record<string, string>

function detectColumns(headers: string[]): ColMap {
  const normalized = headers.map(h => h.toLowerCase().trim()
    .replace(/\s+/g, '').replace(/[_\-]/g, ''))

  const rules: [string, string[]][] = [
    ['ticker',       ['ticker','symbol','kod','instrument','papier','akcja','isin']],
    ['name',         ['name','nazwa','company','firma','emitent','spolka']],
    ['quantity',     ['quantity','qty','ilosc','liczba','shares','sztuki','szt','ilosc']],
    ['averagePrice', ['averageprice','avgprice','sredniacena','cenazakupu','price','cena','kurs','sredniak']],
    ['currentPrice', ['currentprice','aktualnacena','cenabiezaca','last','kursaktualny']],
    ['currency',     ['currency','waluta','curr']],
    ['sector',       ['sector','sektor','branza']],
    ['industry',     ['industry','branża']],
    ['country',      ['country','kraj','panstwo']],
    ['exchange',     ['exchange','gielda','market','rynek']],
    ['totalCost',    ['totalcost','koszt','wartosczakupu','invested','zainwestowano','wartosc']],
    ['date',         ['date','data','datazakupu','purchasedate']],
    ['notes',        ['notes','note','notatka','uwagi','comment']],
  ]

  const result: ColMap = {}
  for (const [field, patterns] of rules) {
    const idx = normalized.findIndex(h => patterns.some(p => h.includes(p)))
    if (idx >= 0) result[field] = headers[idx]
  }
  return result
}

// ─── Row → Position parser ────────────────────────────────────

function parseNumber(val: string | undefined): number {
  if (!val) return 0
  // Handle Polish format: "1 234,56" or "1234.56" or "1,234.56"
  const cleaned = String(val)
    .replace(/\s/g, '')
    .replace(/,(\d{2})$/, '.$1')  // Polish decimal comma
    .replace(/[^0-9.\-]/g, '')
  return parseFloat(cleaned) || 0
}

function detectAssetClass(ticker: string, sector: string): AssetClass {
  const t = ticker.toUpperCase()
  if (t.includes('ETF') || sector?.toLowerCase().includes('etf')) return 'etf'
  if (t.includes('BOND') || sector?.toLowerCase().includes('obligacj')) return 'bonds'
  if (['BTC','ETH','BNB','SOL','ADA','XRP'].includes(t)) return 'crypto'
  return 'stocks'
}

function rowToPosition(
  row: Record<string, string>,
  colMap: ColMap,
  portfolioId: string
): Position | null {
  const ticker = (colMap.ticker ? row[colMap.ticker] : '').trim().toUpperCase()
  if (!ticker) return null

  const name     = colMap.name ? row[colMap.name]?.trim() || ticker : ticker
  const qty      = parseNumber(colMap.quantity ? row[colMap.quantity] : '')
  const avgPrice = parseNumber(colMap.averagePrice ? row[colMap.averagePrice] : '')
  const currency = (colMap.currency ? row[colMap.currency]?.trim().toUpperCase() : '') || 'PLN'
  const sector   = colMap.sector ? row[colMap.sector]?.trim() || 'Nieznany' : 'Nieznany'
  const country  = colMap.country ? row[colMap.country]?.trim() || 'Nieznany' : 'Nieznany'
  const industry = colMap.industry ? row[colMap.industry]?.trim() || sector : sector
  const exchange = colMap.exchange ? row[colMap.exchange]?.trim().toUpperCase() as Position['exchange'] : 'OTHER'
  const notes    = colMap.notes ? row[colMap.notes]?.trim() : undefined

  let totalCost = parseNumber(colMap.totalCost ? row[colMap.totalCost] : '')
  if (!totalCost && qty && avgPrice) totalCost = round2(qty * avgPrice)

  if (qty <= 0 && totalCost <= 0) return null // skip empty rows

  return {
    id:           crypto.randomUUID(),
    portfolioId,
    ticker,
    name,
    assetClass:   detectAssetClass(ticker, sector),
    sector,
    industry,
    country,
    exchange:     ['GPW','NYSE','NASDAQ','LSE','XETRA','EURONEXT'].includes(exchange) ? exchange as Position['exchange'] : 'OTHER',
    currency,
    quantity:     qty,
    averagePrice: avgPrice || (totalCost / Math.max(qty, 1)),
    totalCost,
    notes,
    tags:         [],
    addedAt:      new Date().toISOString(),
    updatedAt:    new Date().toISOString(),
  }
}

function round2(n: number) { return Math.round(n * 100) / 100 }

// ─── Component ────────────────────────────────────────────────

type Step = 'select' | 'preview' | 'importing' | 'done'

interface ParsedPreview {
  headers: string[]
  rows: Record<string, string>[]
  colMap: ColMap
  positions: Position[]
}

interface Props { onClose: () => void }

export default function ImportModal({ onClose }: Props) {
  const [step, setStep]       = useState<Step>('select')
  const [preview, setPreview] = useState<ParsedPreview | null>(null)
  const [progress, setProgress] = useState(0)
  const [errors, setErrors]   = useState<string[]>([])

  const { addPositions, activePortfolioId } = usePortfolioStore()
  const portfolioId = activePortfolioId ?? 'default'

  // ─── Parse helpers ─────────────────────────────────────────

  const processRows = useCallback((rawRows: Record<string, string>[], headers: string[]) => {
    const colMap   = detectColumns(headers)
    const positions: Position[] = []
    const errs: string[] = []

    for (const row of rawRows) {
      const pos = rowToPosition(row, colMap, portfolioId)
      if (pos) {
        positions.push(pos)
      } else {
        const t = colMap.ticker ? row[colMap.ticker] : '?'
        if (t && t.trim()) errs.push(`Pominięto wiersz: ${t} (brak qty/ceny)`)
      }
    }

    if (positions.length === 0) {
      toast.error('Nie znaleziono żadnych pozycji. Sprawdź format pliku.')
      return
    }

    setErrors(errs)
    setPreview({ headers, rows: rawRows.slice(0, 5), colMap, positions })
    setStep('preview')
  }, [portfolioId])

  const parseCSV = useCallback((text: string) => {
    Papa.parse<Record<string, string>>(text, {
      header: true, skipEmptyLines: true,
      transformHeader: h => h.trim(),
      complete: (r) => processRows(r.data, r.meta.fields ?? []),
      error: (err) => toast.error(`Błąd CSV: ${err.message}`),
    })
  }, [processRows])

  const parseExcel = useCallback((buf: ArrayBuffer) => {
    const wb   = XLSX.read(buf, { type: 'array' })
    const ws   = wb.Sheets[wb.SheetNames[0]]
    const data = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '', raw: false })
    if (!data.length) { toast.error('Pusty arkusz Excel'); return }
    const headers = Object.keys(data[0])
    processRows(data, headers)
  }, [processRows])

  // ─── Dropzone ──────────────────────────────────────────────
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => {
      const f = files[0]; if (!f) return
      const ext = f.name.split('.').pop()?.toLowerCase()
      if (ext === 'csv' || ext === 'txt') f.text().then(parseCSV)
      else if (['xlsx','xls'].includes(ext ?? '')) f.arrayBuffer().then(parseExcel)
      else toast.error('Obsługiwane: CSV, XLSX, XLS')
    },
    accept: {
      'text/csv': ['.csv','.txt'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxSize: 20 * 1024 * 1024,
  })

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (!text.trim()) { toast.error('Schowek jest pusty'); return }
      parseCSV(text)
    } catch { toast.error('Brak dostępu do schowka') }
  }

  // ─── Confirm import ────────────────────────────────────────
  const handleImport = async () => {
    if (!preview?.positions.length) return
    setStep('importing')
    for (let p = 0; p <= 100; p += 20) {
      setProgress(p); await new Promise(r => setTimeout(r, 80))
    }
    addPositions(preview.positions)
    setStep('done')
    toast.success(`Zaimportowano ${preview.positions.length} pozycji!`)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-2xl bg-surface-overlay border border-surface-border rounded-glass shadow-card overflow-hidden z-10"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-border">
          <div>
            <h2 className="font-semibold text-ink-primary">Importuj portfel</h2>
            <p className="text-xs text-ink-muted mt-0.5">CSV · Excel · Wklej z tabeli brokera</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-float">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">

            {/* ── SELECT ── */}
            {step === 'select' && (
              <motion.div key="select" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>

                {/* Format info */}
                <div className="mb-4 p-3 bg-accent-dim border border-accent/20 rounded-card flex gap-2">
                  <Info className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Oczekiwane kolumny CSV: <span className="text-accent font-mono">ticker, name, quantity, averagePrice, currency, sector, country</span><br/>
                    Kolumny są wykrywane automatycznie — mogą być po polsku lub angielsku.
                  </p>
                </div>

                {/* Dropzone */}
                <div {...getRootProps()} className={cn(
                  'border-2 border-dashed rounded-glass p-10 text-center cursor-pointer transition-all duration-200',
                  isDragActive ? 'border-accent bg-accent-dim' : 'border-surface-border hover:border-accent/50 hover:bg-surface-float'
                )}>
                  <input {...getInputProps()} />
                  <div className="flex flex-col items-center gap-3">
                    <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', isDragActive ? 'bg-accent-dim' : 'bg-surface-float')}>
                      <Upload className={cn('w-6 h-6', isDragActive ? 'text-accent' : 'text-ink-muted')} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-ink-primary">
                        {isDragActive ? 'Upuść plik tutaj' : 'Przeciągnij plik CSV lub Excel'}
                      </p>
                      <p className="text-xs text-ink-muted mt-1">lub kliknij, aby wybrać z dysku</p>
                    </div>
                  </div>
                </div>

                {/* Quick actions */}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  {[
                    { icon: FileText,  label: 'Plik CSV',       desc: 'Exporty z DM BOŚ, mBank, XTB…' },
                    { icon: Table2,    label: 'Plik Excel',      desc: 'Arkusze .xlsx / .xls' },
                    { icon: Clipboard, label: 'Wklej tabelę',   desc: 'Kopiuj z przeglądarki/brokera', action: handlePaste },
                    { icon: FileImage, label: 'Przykładowy CSV', desc: 'Pobierz szablon', action: () => downloadTemplate() },
                  ].map(item => (
                    <button key={item.label} onClick={item.action}
                      className="flex items-center gap-3 p-3 bg-surface-raised border border-surface-border rounded-card
                                 hover:border-accent/40 hover:bg-surface-float transition-all text-left group">
                      <item.icon className="w-5 h-5 text-ink-muted group-hover:text-accent transition-colors" />
                      <div>
                        <div className="text-sm text-ink-primary">{item.label}</div>
                        <div className="text-2xs text-ink-muted">{item.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ── PREVIEW ── */}
            {step === 'preview' && preview && (
              <motion.div key="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">

                {/* Stats */}
                <div className="flex gap-3">
                  <div className="flex-1 p-3 bg-bull/10 border border-bull/20 rounded-card text-center">
                    <div className="text-2xl font-bold text-bull">{preview.positions.length}</div>
                    <div className="text-xs text-ink-muted">pozycji gotowych</div>
                  </div>
                  {errors.length > 0 && (
                    <div className="flex-1 p-3 bg-warn/10 border border-warn/20 rounded-card text-center">
                      <div className="text-2xl font-bold text-warn">{errors.length}</div>
                      <div className="text-xs text-ink-muted">pominięto</div>
                    </div>
                  )}
                </div>

                {/* Mapped columns */}
                <div className="p-3 bg-surface-raised border border-surface-border rounded-card">
                  <p className="text-xs text-ink-muted mb-2 font-semibold uppercase tracking-widest">Wykryte kolumny</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(preview.colMap).map(([field, col]) => (
                      <span key={field} className="text-2xs px-2 py-0.5 bg-accent-dim border border-accent/20 rounded-pill text-accent">
                        {field} → <span className="text-ink-secondary">{col}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Data preview */}
                <div className="rounded-card border border-surface-border overflow-auto max-h-52">
                  <table className="w-full text-2xs">
                    <thead>
                      <tr className="bg-surface-raised border-b border-surface-border">
                        {['Ticker','Nazwa','Ilość','Śr. cena','Waluta','Sektor'].map(h => (
                          <th key={h} className="px-3 py-2 text-left text-ink-muted font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.positions.slice(0, 8).map((pos, i) => (
                        <tr key={i} className="border-b border-surface-border/50 hover:bg-surface-float">
                          <td className="px-3 py-1.5 font-mono font-bold text-ink-primary">{pos.ticker}</td>
                          <td className="px-3 py-1.5 text-ink-secondary max-w-[120px] truncate">{pos.name}</td>
                          <td className="px-3 py-1.5 font-mono text-ink-secondary">{pos.quantity}</td>
                          <td className="px-3 py-1.5 font-mono text-ink-secondary">{pos.averagePrice} {pos.currency}</td>
                          <td className="px-3 py-1.5 text-ink-muted">{pos.currency}</td>
                          <td className="px-3 py-1.5 text-ink-muted truncate max-w-[80px]">{pos.sector}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Errors */}
                {errors.length > 0 && (
                  <div className="flex items-start gap-2 p-3 bg-warn/5 border border-warn/20 rounded-card">
                    <AlertTriangle className="w-4 h-4 text-warn flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-ink-muted">
                      {errors.slice(0, 3).map((e, i) => <div key={i}>{e}</div>)}
                      {errors.length > 3 && <div>…i {errors.length - 3} więcej</div>}
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <button onClick={() => setStep('select')}
                    className="px-4 py-2.5 text-sm text-ink-muted border border-surface-border rounded-lg hover:text-ink-primary transition-colors">
                    ← Wróć
                  </button>
                  <button onClick={handleImport}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-accent text-white text-sm font-semibold rounded-lg hover:opacity-90 shadow-glow">
                    Importuj {preview.positions.length} pozycji
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── IMPORTING ── */}
            {step === 'importing' && (
              <motion.div key="importing" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="flex flex-col items-center gap-5 py-10">
                <Loader2 className="w-10 h-10 text-accent animate-spin" />
                <p className="text-sm text-ink-primary">Zapisywanie pozycji…</p>
                <div className="w-full bg-surface-muted rounded-full h-2">
                  <motion.div className="h-full bg-accent rounded-full" animate={{ width: `${progress}%` }} />
                </div>
                <span className="text-xs font-mono text-accent">{progress}%</span>
              </motion.div>
            )}

            {/* ── DONE ── */}
            {step === 'done' && preview && (
              <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-4 py-10 text-center">
                <CheckCircle2 className="w-14 h-14 text-bull" />
                <div>
                  <p className="text-lg font-bold text-ink-primary">Import zakończony!</p>
                  <p className="text-sm text-ink-muted mt-1">
                    Dodano <span className="text-bull font-semibold">{preview.positions.length}</span> pozycji do portfela
                  </p>
                </div>
                <button onClick={onClose}
                  className="px-8 py-2.5 bg-bull text-white font-semibold rounded-lg hover:opacity-90">
                  Przejdź do portfela
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  )
}

function downloadTemplate() {
  const csv = [
    'ticker,name,quantity,averagePrice,currency,sector,country,exchange',
    'PKN,PKN Orlen SA,100,55.20,PLN,Energetyczny,Polska,GPW',
    'KGHM,KGHM Polska Miedz,50,120.50,PLN,Materiałowy,Polska,GPW',
    'CDR,CD Projekt SA,30,180.00,PLN,Technologiczny,Polska,GPW',
    'NVDA,NVIDIA Corporation,10,850.00,USD,Technologiczny,USA,NASDAQ',
    'MSFT,Microsoft Corporation,5,420.00,USD,Technologiczny,USA,NASDAQ',
    'PKO,PKO Bank Polski,200,45.80,PLN,Finansowy,Polska,GPW',
    'PZU,Powszechny Zaklad Ubezpieczen,80,42.00,PLN,Finansowy,Polska,GPW',
  ].join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'portfolio-template.csv'
  a.click()
  URL.revokeObjectURL(a.href)
  toast.success('Pobrano szablon CSV!')
}
