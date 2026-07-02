import { useState } from 'react'
import { motion } from 'framer-motion'
import { Moon, Sun, Monitor, Palette, Bell, Database,
         Shield, Download, Upload, Trash2, Check } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/lib/utils'
import type { ThemeAccent } from '@/types'
import toast from 'react-hot-toast'

const ACCENT_OPTIONS: { value: ThemeAccent; label: string; rgb: string }[] = [
  { value: 'blue',    label: 'Niebieski', rgb: '59,130,246' },
  { value: 'violet',  label: 'Fioletowy', rgb: '139,92,246' },
  { value: 'emerald', label: 'Szmaragd',  rgb: '16,185,129' },
  { value: 'rose',    label: 'Różowy',    rgb: '244,63,94'  },
  { value: 'amber',   label: 'Bursztyn',  rgb: '245,158,11' },
  { value: 'cyan',    label: 'Cyjan',     rgb: '6,182,212'  },
]

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold text-ink-disabled uppercase tracking-widest mb-3">
      {children}
    </h2>
  )
}

function SettingRow({ label, description, children }: {
  label: string; description?: string; children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-surface-border/50 last:border-0">
      <div className="flex-1 mr-8">
        <div className="text-sm font-medium text-ink-primary">{label}</div>
        {description && <div className="text-xs text-ink-muted mt-0.5">{description}</div>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={cn(
        'relative w-10 h-5 rounded-full transition-colors duration-200',
        value ? 'bg-accent' : 'bg-surface-muted'
      )}
    >
      <motion.div
        animate={{ x: value ? 20 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm"
      />
    </button>
  )
}

export default function Settings() {
  const { theme, setTheme, accentColor, setAccentColor } = useUIStore()

  const [notifications, setNotifications] = useState({
    priceAlerts: true,
    dividendAlerts: true,
    aiRecommendations: true,
    weeklyReport: false,
  })

  const [display, setDisplay] = useState({
    showCents: true,
    compactNumbers: false,
    animationsEnabled: true,
  })

  const [baseCurrency, setBaseCurrency] = useState('PLN')
  const [benchmark, setBenchmark] = useState('WIG20')

  const handleExportData = () => {
    toast.success('Eksport danych rozpoczęty…')
  }

  const handleImportBackup = () => {
    toast('Wybierz plik backup JSON', { icon: 'ℹ️' })
  }

  const handleClearData = () => {
    if (confirm('Czy na pewno chcesz usunąć wszystkie dane portfela? Tej operacji nie można cofnąć.')) {
      toast.error('Wszystkie dane portfela zostały usunięte.')
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-8">

      {/* ── Appearance ──────────────────────────────────────── */}
      <section>
        <SectionTitle>Wygląd</SectionTitle>
        <div className="bg-glass border border-surface-border rounded-glass px-5">

          <SettingRow label="Motyw" description="Tryb ciemny, jasny lub automatyczny (systemowy)">
            <div className="flex gap-1 p-1 bg-surface-overlay border border-surface-border rounded-lg">
              {[
                { v: 'dark',   icon: Moon,    label: 'Ciemny' },
                { v: 'light',  icon: Sun,     label: 'Jasny'  },
                { v: 'system', icon: Monitor, label: 'Auto'   },
              ].map(opt => (
                <button
                  key={opt.v}
                  onClick={() => setTheme(opt.v as typeof theme)}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-all',
                    theme === opt.v ? 'bg-accent text-white' : 'text-ink-muted hover:text-ink-primary'
                  )}
                >
                  <opt.icon className="w-3 h-3" />
                  {opt.label}
                </button>
              ))}
            </div>
          </SettingRow>

          <SettingRow label="Kolor akcentu" description="Główny kolor interfejsu">
            <div className="flex gap-2">
              {ACCENT_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setAccentColor(opt.value)}
                  title={opt.label}
                  className="relative w-7 h-7 rounded-full border-2 transition-all"
                  style={{
                    background: `rgb(${opt.rgb})`,
                    borderColor: accentColor === opt.value ? `rgb(${opt.rgb})` : 'transparent',
                    boxShadow: accentColor === opt.value ? `0 0 12px rgb(${opt.rgb}/0.5)` : 'none',
                    outline: accentColor === opt.value ? `2px solid #0F1629` : 'none',
                    outlineOffset: '1px',
                  }}
                >
                  {accentColor === opt.value && (
                    <Check className="absolute inset-0 m-auto w-3.5 h-3.5 text-white" />
                  )}
                </button>
              ))}
            </div>
          </SettingRow>

          <SettingRow label="Animacje" description="Płynne przejścia i animacje interfejsu">
            <Toggle value={display.animationsEnabled}
              onChange={v => setDisplay(d => ({ ...d, animationsEnabled: v }))} />
          </SettingRow>

          <SettingRow label="Liczby kompaktowe" description="Skracanie: 1 234 567 → 1.2M">
            <Toggle value={display.compactNumbers}
              onChange={v => setDisplay(d => ({ ...d, compactNumbers: v }))} />
          </SettingRow>

          <SettingRow label="Pokaż grosze" description="Wyświetlaj pełną precyzję kwot">
            <Toggle value={display.showCents}
              onChange={v => setDisplay(d => ({ ...d, showCents: v }))} />
          </SettingRow>
        </div>
      </section>

      {/* ── Portfolio ─────────────────────────────────────────── */}
      <section>
        <SectionTitle>Portfel</SectionTitle>
        <div className="bg-glass border border-surface-border rounded-glass px-5">

          <SettingRow label="Waluta bazowa" description="Wszystkie kwoty przeliczane do tej waluty">
            <select
              value={baseCurrency}
              onChange={e => setBaseCurrency(e.target.value)}
              className="bg-surface-overlay border border-surface-border rounded-lg px-3 py-1.5
                         text-sm text-ink-primary focus:outline-none focus:border-accent/50"
            >
              {['PLN','EUR','USD','GBP','CHF'].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </SettingRow>

          <SettingRow label="Benchmark" description="Indeks do porównywania wyników portfela">
            <select
              value={benchmark}
              onChange={e => setBenchmark(e.target.value)}
              className="bg-surface-overlay border border-surface-border rounded-lg px-3 py-1.5
                         text-sm text-ink-primary focus:outline-none focus:border-accent/50"
            >
              {['WIG20','WIG','S&P 500','NASDAQ','MSCI World','DAX'].map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </SettingRow>
        </div>
      </section>

      {/* ── Notifications ─────────────────────────────────────── */}
      <section>
        <SectionTitle>Powiadomienia</SectionTitle>
        <div className="bg-glass border border-surface-border rounded-glass px-5">
          {[
            { key: 'priceAlerts',       label: 'Alerty cenowe',        desc: 'Powiadamiaj o przekroczeniu progu ceny' },
            { key: 'dividendAlerts',    label: 'Alerty dywidend',      desc: 'Informuj o zbliżających się ex-date' },
            { key: 'aiRecommendations', label: 'Rekomendacje AI',      desc: 'Powiadomienia o nowych rekomendacjach AI' },
            { key: 'weeklyReport',      label: 'Raport tygodniowy',    desc: 'Automatyczny raport portfela co poniedziałek' },
          ].map(item => (
            <SettingRow key={item.key} label={item.label} description={item.desc}>
              <Toggle
                value={notifications[item.key as keyof typeof notifications]}
                onChange={v => setNotifications(n => ({ ...n, [item.key]: v }))}
              />
            </SettingRow>
          ))}
        </div>
      </section>

      {/* ── Data & Privacy ────────────────────────────────────── */}
      <section>
        <SectionTitle>Dane i prywatność</SectionTitle>
        <div className="bg-glass border border-surface-border rounded-glass px-5">

          <SettingRow label="Eksport danych" description="Pobierz wszystkie dane portfela jako JSON">
            <button
              onClick={handleExportData}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-surface-overlay
                         border border-surface-border rounded-lg text-ink-secondary
                         hover:border-accent/40 hover:text-ink-primary transition-all"
            >
              <Download className="w-4 h-4" />
              Eksportuj
            </button>
          </SettingRow>

          <SettingRow label="Importuj backup" description="Przywróć dane z pliku backup">
            <button
              onClick={handleImportBackup}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-surface-overlay
                         border border-surface-border rounded-lg text-ink-secondary
                         hover:border-accent/40 hover:text-ink-primary transition-all"
            >
              <Upload className="w-4 h-4" />
              Importuj
            </button>
          </SettingRow>

          <SettingRow label="Usuń dane portfela" description="Nieodwracalne usunięcie wszystkich pozycji">
            <button
              onClick={handleClearData}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-bear/10
                         border border-bear/30 rounded-lg text-bear
                         hover:bg-bear/20 transition-all"
            >
              <Trash2 className="w-4 h-4" />
              Usuń
            </button>
          </SettingRow>
        </div>
      </section>

      {/* Version */}
      <div className="text-center text-2xs text-ink-disabled">
        Portfolio AI Pro 2.0.0 · React 19 · Supabase · Claude AI
      </div>
    </div>
  )
}
