import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 py-20">
      <div className="text-6xl font-bold font-mono text-ink-disabled">404</div>
      <div className="text-center">
        <h2 className="text-xl font-semibold text-ink-primary">Strona nie znaleziona</h2>
        <p className="text-sm text-ink-muted mt-1">Sprawdź adres URL lub wróć do dashboardu.</p>
      </div>
      <Link to="/dashboard"
        className="flex items-center gap-2 px-5 py-2.5 bg-accent text-white text-sm font-medium
                   rounded-lg hover:opacity-90 transition-opacity shadow-glow">
        <Home className="w-4 h-4" /> Wróć do dashboardu
      </Link>
    </div>
  )
}
