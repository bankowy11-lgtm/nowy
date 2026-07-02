import { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Plus, Save } from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import type { Position, AssetClass } from '@/types'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface Props { onClose: () => void }

const SECTORS = ['Technologiczny','Finansowy','Energetyczny','Materiałowy','Przemysłowy',
  'Konsumencki','Ochrona zdrowia','Telekomunikacja','Nieruchomości','Usługi komunalne','Inny']

const COUNTRIES = ['Polska','USA','Niemcy','Francja','Wielka Brytania','Niderlandy',
  'Szwajcaria','Japonia','Chiny','Inny']

interface FormData {
  ticker: string; name: string; quantity: string; averagePrice: string
  currency: string; sector: string; country: string; exchange: string
  assetClass: AssetClass; notes: string
}

const INIT: FormData = {
  ticker: '', name: '', quantity: '', averagePrice: '',
  currency: 'PLN', sector: 'Inny', country: 'Polska',
  exchange: 'GPW', assetClass: 'stocks', notes: '',
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-ink-secondary">{label}</label>
      {children}
      {error && <p className="text-2xs text-bear">{error}</p>}
    </div>
  )
}

const inputCls = "w-full px-3 py-2 bg-surface-overlay border border-surface-border rounded-lg text-sm text-ink-primary placeholder-ink-disabled focus:outline-none focus:border-accent/50 transition-colors"

export default function AddPositionModal({ onClose }: Props) {
  const [form, setForm] = useState<FormData>(INIT)
  const [errors, setErrors] = useState<Partial<FormData>>({})
  const { upsertPosition, activePortfolioId } = usePortfolioStore()

  const set = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const validate = (): boolean => {
    const errs: Partial<FormData> = {}
    if (!form.ticker.trim())     errs.ticker       = 'Ticker jest wymagany'
    if (!form.quantity.trim())   errs.quantity     = 'Ilość jest wymagana'
    if (!form.averagePrice.trim()) errs.averagePrice = 'Cena zakupu jest wymagana'
    if (parseFloat(form.quantity)   <= 0) errs.quantity     = 'Ilość musi być > 0'
    if (parseFloat(form.averagePrice) <= 0) errs.averagePrice = 'Cena musi być > 0'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSave = () => {
    if (!validate()) return
    const qty   = parseFloat(form.quantity.replace(',', '.'))
    const price = parseFloat(form.averagePrice.replace(',', '.'))
    const pos: Position = {
      id:           crypto.randomUUID(),
      portfolioId:  activePortfolioId ?? 'default',
      ticker:       form.ticker.trim().toUpperCase(),
      name:         form.name.trim() || form.ticker.trim().toUpperCase(),
      assetClass:   form.assetClass,
      sector:       form.sector,
      industry:     form.sector,
      country:      form.country,
      exchange:     form.exchange as Position['exchange'],
      currency:     form.currency.toUpperCase(),
      quantity:     qty,
      averagePrice: price,
      totalCost:    Math.round(qty * price * 100) / 100,
      notes:        form.notes || undefined,
      tags:         [],
      addedAt:      new Date().toISOString(),
      updatedAt:    new Date().toISOString(),
    }
    upsertPosition(pos)
    toast.success(`Dodano ${pos.ticker} do portfela!`)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-lg bg-surface-overlay border border-surface-border rounded-glass shadow-card z-10 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-border sticky top-0 bg-surface-overlay z-10">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-accent" />
            <h2 className="font-semibold text-ink-primary">Dodaj pozycję ręcznie</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-float">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Ticker + Name */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ticker *" error={errors.ticker}>
              <input value={form.ticker} onChange={set('ticker')} placeholder="np. PKN, NVDA"
                className={cn(inputCls, errors.ticker && 'border-bear/50')}
                onBlur={() => setForm(f => ({ ...f, ticker: f.ticker.toUpperCase() }))}
              />
            </Field>
            <Field label="Nazwa spółki">
              <input value={form.name} onChange={set('name')} placeholder="Pełna nazwa (opcjonalnie)"
                className={inputCls} />
            </Field>
          </div>

          {/* Quantity + Price */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ilość (szt.) *" error={errors.quantity}>
              <input type="number" value={form.quantity} onChange={set('quantity')}
                placeholder="np. 100" min="0" step="any"
                className={cn(inputCls, errors.quantity && 'border-bear/50')} />
            </Field>
            <Field label="Średnia cena zakupu *" error={errors.averagePrice}>
              <input type="number" value={form.averagePrice} onChange={set('averagePrice')}
                placeholder="np. 55.20" min="0" step="any"
                className={cn(inputCls, errors.averagePrice && 'border-bear/50')} />
            </Field>
          </div>

          {/* Calculated total */}
          {form.quantity && form.averagePrice && (
            <div className="px-3 py-2 bg-accent-dim border border-accent/20 rounded-card">
              <span className="text-xs text-ink-muted">Łączny koszt: </span>
              <span className="text-sm font-mono font-semibold text-accent">
                {(parseFloat(form.quantity || '0') * parseFloat(form.averagePrice || '0')).toFixed(2)} {form.currency}
              </span>
            </div>
          )}

          {/* Currency + Exchange */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Waluta">
              <select value={form.currency} onChange={set('currency')} className={inputCls}>
                {['PLN','USD','EUR','GBP','CHF','SEK','NOK','DKK','CZK'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Giełda">
              <select value={form.exchange} onChange={set('exchange')} className={inputCls}>
                {['GPW','NYSE','NASDAQ','LSE','XETRA','EURONEXT','OTHER'].map(e => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
            </Field>
          </div>

          {/* Sector + Country */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Sektor">
              <select value={form.sector} onChange={set('sector')} className={inputCls}>
                {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Kraj">
              <select value={form.country} onChange={set('country')} className={inputCls}>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
          </div>

          {/* Asset class */}
          <Field label="Klasa aktywów">
            <div className="flex gap-2 flex-wrap">
              {[
                { v: 'stocks',      l: 'Akcje' },
                { v: 'etf',         l: 'ETF' },
                { v: 'bonds',       l: 'Obligacje' },
                { v: 'crypto',      l: 'Krypto' },
                { v: 'commodities', l: 'Surowce' },
              ].map(opt => (
                <button key={opt.v} type="button"
                  onClick={() => setForm(f => ({ ...f, assetClass: opt.v as AssetClass }))}
                  className={cn(
                    'px-3 py-1 text-xs rounded-pill border transition-all',
                    form.assetClass === opt.v
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface-float text-ink-muted border-surface-border hover:border-accent/40'
                  )}>
                  {opt.l}
                </button>
              ))}
            </div>
          </Field>

          {/* Notes */}
          <Field label="Notatki (opcjonalnie)">
            <textarea value={form.notes} onChange={set('notes')} rows={2}
              placeholder="Np. 'Zakup długoterminowy', 'Dywidenda Q3 2024'…"
              className={cn(inputCls, 'resize-none')} />
          </Field>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose}
              className="flex-1 py-2.5 text-sm text-ink-muted border border-surface-border rounded-lg hover:text-ink-primary transition-colors">
              Anuluj
            </button>
            <button onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-accent text-white text-sm font-semibold rounded-lg hover:opacity-90 shadow-glow">
              <Save className="w-4 h-4" />
              Zapisz pozycję
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
