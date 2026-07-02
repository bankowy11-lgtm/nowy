// ─── AuthLayout.tsx ───────────────────────────────────────────
import { Outlet } from 'react-router-dom'
import { Zap } from 'lucide-react'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-base p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center gap-2 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-accent-dim border border-accent/30
                          flex items-center justify-center">
            <Zap className="w-6 h-6 text-accent" />
          </div>
          <div className="text-center">
            <h1 className="font-display font-bold text-xl text-ink-primary">Portfolio AI Pro</h1>
            <p className="text-xs text-ink-muted">2.0 · Profesjonalna analiza portfela</p>
          </div>
        </div>
        <Outlet />
      </div>
    </div>
  )
}
