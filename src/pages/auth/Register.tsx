import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Register() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [loading, setLoading]   = useState(false)
  const navigate = useNavigate()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) return toast.error('Hasła nie pasują do siebie')
    if (password.length < 8)  return toast.error('Hasło musi mieć min. 8 znaków')
    setLoading(true)
    try {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      toast.success('Konto utworzone! Sprawdź email w celu potwierdzenia.')
      navigate('/auth/login')
    } catch (err: unknown) {
      toast.error((err as Error).message ?? 'Błąd rejestracji')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-glass border border-surface-border rounded-glass p-6 shadow-card space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-ink-primary">Utwórz konto</h2>
        <p className="text-xs text-ink-muted mt-0.5">Bezpłatny dostęp do Portfolio AI Pro</p>
      </div>
      <form onSubmit={handleRegister} className="space-y-4">
        {[
          { label:'Email', type:'email', val:email, set:setEmail, ph:'jan@example.com' },
          { label:'Hasło', type:'password', val:password, set:setPassword, ph:'min. 8 znaków' },
          { label:'Potwierdź hasło', type:'password', val:confirm, set:setConfirm, ph:'••••••••' },
        ].map(f => (
          <div key={f.label} className="space-y-1.5">
            <label className="text-xs text-ink-secondary">{f.label}</label>
            <input type={f.type} value={f.val} onChange={e => f.set(e.target.value)} placeholder={f.ph}
              className="w-full px-3 py-2.5 bg-surface-overlay border border-surface-border rounded-lg
                         text-sm text-ink-primary placeholder-ink-disabled
                         focus:outline-none focus:border-accent/50 transition-colors" />
          </div>
        ))}
        <button type="submit" disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-accent text-white
                     text-sm font-medium rounded-lg hover:opacity-90 shadow-glow
                     disabled:opacity-60 disabled:cursor-not-allowed">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Zarejestruj się'}
        </button>
      </form>
      <p className="text-center text-xs text-ink-muted">
        Masz już konto?{' '}
        <Link to="/auth/login" className="text-accent hover:underline">Zaloguj się</Link>
      </p>
    </div>
  )
}
