import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading]   = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return toast.error('Wypełnij wszystkie pola')
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      navigate('/dashboard')
      toast.success('Zalogowano pomyślnie!')
    } catch (err: unknown) {
      toast.error((err as Error).message ?? 'Błąd logowania')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async () => {
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: 'demo@portfolio-ai.pro',
        password: 'demo123456',
      })
      if (error) throw error
      navigate('/dashboard')
    } catch {
      // In dev without Supabase, just navigate
      navigate('/dashboard')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-glass border border-surface-border rounded-glass p-6 shadow-card space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-ink-primary">Zaloguj się</h2>
        <p className="text-xs text-ink-muted mt-0.5">Witaj z powrotem w Portfolio AI Pro</p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs text-ink-secondary">Email</label>
          <input
            type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder="jan@example.com" autoComplete="email"
            className="w-full px-3 py-2.5 bg-surface-overlay border border-surface-border rounded-lg
                       text-sm text-ink-primary placeholder-ink-disabled
                       focus:outline-none focus:border-accent/50 transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-ink-secondary">Hasło</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'} value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" autoComplete="current-password"
              className="w-full px-3 py-2.5 pr-10 bg-surface-overlay border border-surface-border rounded-lg
                         text-sm text-ink-primary placeholder-ink-disabled
                         focus:outline-none focus:border-accent/50 transition-colors"
            />
            <button type="button" onClick={() => setShowPass(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary">
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit" disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-accent text-white
                     text-sm font-medium rounded-lg hover:opacity-90 transition-opacity shadow-glow
                     disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Zaloguj się'}
        </button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-surface-border" />
        </div>
        <div className="relative flex justify-center text-2xs text-ink-disabled">
          <span className="px-2 bg-surface-overlay">lub</span>
        </div>
      </div>

      <button
        onClick={handleDemoLogin} disabled={loading}
        className="w-full py-2.5 text-sm text-ink-secondary bg-surface-overlay
                   border border-surface-border rounded-lg hover:border-accent/40
                   hover:text-ink-primary transition-all"
      >
        Wejdź jako demo
      </button>

      <p className="text-center text-xs text-ink-muted">
        Nie masz konta?{' '}
        <Link to="/auth/register" className="text-accent hover:underline">Zarejestruj się</Link>
      </p>
    </div>
  )
}
