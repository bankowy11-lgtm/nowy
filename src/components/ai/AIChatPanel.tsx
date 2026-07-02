import { useState, useRef, useCallback } from 'react'
import { Send, X, Bot, Sparkles } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { usePortfolioStore } from '@/store/portfolioStore'
import { formatPLN } from '@/utils/format'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/types'

const QUICK = ['Jak oceniasz mój portfel?', 'Co warto kupić?', 'Gdzie jest największe ryzyko?']

export default function AIChatPanel() {
  const { toggleAIChat } = useUIStore()
  const { metrics } = usePortfolioStore()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)

  const send = useCallback(async (text: string) => {
    if (!text.trim() || streaming) return
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: text.trim(), timestamp: new Date().toISOString() }
    const asstId = crypto.randomUUID()
    const asstMsg: ChatMessage = { id: asstId, role: 'assistant', content: '', timestamp: new Date().toISOString(), isStreaming: true }
    setMessages(p => [...p, userMsg, asstMsg])
    setInput('')
    setStreaming(true)

    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6', max_tokens: 512, stream: true,
          system: `Jesteś asystentem portfela inwestycyjnego. Portfel: wartość ${formatPLN(metrics?.totalValue ?? 0)}, Score ${metrics?.portfolioScore ?? 0}/100. Odpowiadaj krótko po polsku.`,
          messages: [{ role: 'user', content: text.trim() }],
        }),
      })
      if (!resp.ok) throw new Error()
      const reader = resp.body!.getReader()
      const dec = new TextDecoder()
      let acc = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        for (const line of dec.decode(value).split('\n').filter(l => l.startsWith('data: '))) {
          try { const delta = JSON.parse(line.slice(6)).delta?.text ?? ''; acc += delta } catch {}
          setMessages(p => p.map(m => m.id === asstId ? { ...m, content: acc } : m))
        }
      }
    } catch {
      setMessages(p => p.map(m => m.id === asstId
        ? { ...m, content: `Przepraszam, wystąpił błąd. Portfel: ${formatPLN(metrics?.totalValue ?? 0)}, Score ${metrics?.portfolioScore ?? 0}/100.` }
        : m
      ))
    } finally {
      setStreaming(false)
      setMessages(p => p.map(m => m.id === asstId ? { ...m, isStreaming: false } : m))
    }
  }, [streaming, metrics])

  return (
    <div className="h-full flex flex-col bg-surface-overlay">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-border flex-shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent" />
          <span className="text-sm font-semibold text-ink-primary">AI Chat</span>
        </div>
        <button onClick={toggleAIChat} className="p-1.5 text-ink-muted hover:text-ink-primary hover:bg-surface-float rounded-lg">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 scrollbar-thin">
        {messages.length === 0 && (
          <div className="flex flex-col gap-2 pt-4">
            <div className="flex flex-col items-center gap-2 mb-3">
              <Bot className="w-8 h-8 text-accent" />
              <p className="text-xs text-ink-muted text-center">Zapytaj o swój portfel</p>
            </div>
            {QUICK.map(q => (
              <button key={q} onClick={() => send(q)}
                className="text-left p-2.5 text-xs text-ink-secondary bg-surface-raised border border-surface-border
                           rounded-lg hover:border-accent/40 hover:text-ink-primary transition-all">
                {q}
              </button>
            ))}
          </div>
        )}
        {messages.map(m => (
          <div key={m.id} className={cn('flex gap-2', m.role === 'user' && 'flex-row-reverse')}>
            <div className={cn(
              'max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed',
              m.role === 'user'
                ? 'bg-accent text-white rounded-tr-sm'
                : 'bg-surface-raised border border-surface-border text-ink-secondary rounded-tl-sm'
            )}>
              {m.content}{m.isStreaming && <span className="animate-pulse">▋</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="px-3 py-3 border-t border-surface-border flex-shrink-0">
        <div className="flex gap-2">
          <input
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !streaming && send(input)}
            placeholder="Zapytaj…"
            className="flex-1 px-3 py-2 text-xs bg-surface-overlay border border-surface-border
                       rounded-lg text-ink-primary placeholder-ink-disabled
                       focus:outline-none focus:border-accent/50"
          />
          <button onClick={() => send(input)} disabled={!input.trim() || streaming}
            className={cn('w-8 h-8 flex items-center justify-center rounded-lg transition-all',
              input.trim() && !streaming ? 'bg-accent text-white hover:opacity-90' : 'bg-surface-float text-ink-disabled cursor-not-allowed'
            )}>
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
