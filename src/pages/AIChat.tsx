import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Bot, User, Trash2, Copy, Sparkles, StopCircle } from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'
import { formatPLN, formatPercent } from '@/utils/format'
import type { ChatMessage } from '@/types'
import toast from 'react-hot-toast'

const QUICK_PROMPTS = [
  'Czy mój portfel jest zbyt ryzykowny?',
  'Jak zwiększyć przychody z dywidend?',
  'Co powinienem sprzedać?',
  'Jak wygląda moja ekspozycja na AI?',
  'Jak poprawić dywersyfikację geograficzną?',
  'Który sektor jest niedoważony?',
]

function buildSystemPrompt(metrics: ReturnType<typeof usePortfolioStore.getState>['metrics'], positions: ReturnType<typeof usePortfolioStore.getState>['positions']): string {
  if (!metrics) return 'Jesteś ekspertem finansowym pomagającym analizować portfele inwestycyjne.'

  const positionSummary = positions
    .slice(0, 20)
    .map(p => `${p.ticker} (${p.name}): ${p.quantity} szt. @ ${p.averagePrice} ${p.currency}, wartość ${formatPLN(p.currentValue ?? p.totalCost)}, zysk ${formatPercent(p.gainLossPercent ?? 0)}`)
    .join('\n')

  return `Jesteś zaawansowanym AI doradcą portfelowym. Analizujesz portfel inwestycyjny użytkownika i odpowiadasz po polsku.

DANE PORTFELA:
- Łączna wartość: ${formatPLN(metrics.totalValue)}
- Łączny koszt: ${formatPLN(metrics.totalCost)}
- Zysk/strata: ${formatPLN(metrics.totalGainLoss)} (${formatPercent(metrics.totalGainLossPercent)})
- CAGR: ${formatPercent(metrics.cagr)}
- XIRR: ${formatPercent(metrics.xirr)}
- Sharpe Ratio: ${metrics.sharpeRatio.toFixed(2)}
- Sortino Ratio: ${metrics.sortinoRatio.toFixed(2)}
- Max Drawdown: ${formatPercent(metrics.maxDrawdown)}
- Zmienność roczna: ${formatPercent(metrics.volatility)}
- Beta: ${metrics.beta.toFixed(2)}
- Alpha: ${formatPercent(metrics.alpha)}
- Yield dywidend: ${formatPercent(metrics.dividendYield)}
- Portfolio Score: ${metrics.portfolioScore}/100
- Stan zdrowia: ${metrics.healthStatus}

GŁÓWNE SEKTORY: ${metrics.bySector.slice(0, 5).map(s => `${s.label} ${(s.weight * 100).toFixed(1)}%`).join(', ')}
KRAJE: ${metrics.byCountry.slice(0, 5).map(c => `${c.label} ${(c.weight * 100).toFixed(1)}%`).join(', ')}
WALUTY: ${metrics.byCurrency.map(c => `${c.label} ${(c.weight * 100).toFixed(1)}%`).join(', ')}

POZYCJE (${positions.length} łącznie):
${positionSummary}

INSTRUKCJE:
- Odpowiadaj konkretnie, powołując się na rzeczywiste dane portfela
- Używaj terminologii finansowej, ale wyjaśniaj skróty
- Podawaj procentowe i kwotowe odniesienia do danych portfela
- Proponuj konkretne akcje z uzasadnieniem
- Zachowaj profesjonalny, ale przystępny ton
- Odpowiadaj w języku polskim`
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user'

  const copyToClipboard = () => {
    navigator.clipboard.writeText(msg.content)
    toast.success('Skopiowano do schowka')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('flex gap-3 group', isUser && 'flex-row-reverse')}
    >
      {/* Avatar */}
      <div className={cn(
        'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5',
        isUser ? 'bg-accent-dim border border-accent/30' : 'bg-surface-float border border-surface-border'
      )}>
        {isUser
          ? <User className="w-3.5 h-3.5 text-accent" />
          : <Bot className="w-3.5 h-3.5 text-ink-secondary" />
        }
      </div>

      {/* Bubble */}
      <div className={cn('max-w-[80%] space-y-1', isUser && 'items-end flex flex-col')}>
        <div className={cn(
          'px-4 py-3 rounded-2xl text-sm leading-relaxed',
          isUser
            ? 'bg-accent text-white rounded-tr-sm'
            : 'bg-surface-overlay border border-surface-border text-ink-secondary rounded-tl-sm'
        )}>
          {msg.isStreaming
            ? <span>{msg.content}<span className="animate-pulse">▋</span></span>
            : <span className="whitespace-pre-wrap">{msg.content}</span>
          }
        </div>

        {/* Actions */}
        <div className={cn(
          'flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity',
          isUser && 'flex-row-reverse'
        )}>
          <button onClick={copyToClipboard}
            className="p-1 text-ink-disabled hover:text-ink-muted transition-colors">
            <Copy className="w-3 h-3" />
          </button>
          <span className="text-2xs text-ink-disabled">
            {new Date(msg.timestamp).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    </motion.div>
  )
}

export default function AIChat() {
  const [messages, setMessages]     = useState<ChatMessage[]>([])
  const [input, setInput]           = useState('')
  const [isStreaming, setIsStreaming]= useState(false)
  const abortRef                    = useRef<AbortController | null>(null)
  const bottomRef                   = useRef<HTMLDivElement>(null)
  const inputRef                    = useRef<HTMLTextAreaElement>(null)

  const { metrics, positions } = usePortfolioStore()

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isStreaming) return

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
    }

    const assistantMsgId = crypto.randomUUID()
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      isStreaming: true,
    }

    setMessages(prev => [...prev, userMsg, assistantMsg])
    setInput('')
    setIsStreaming(true)

    abortRef.current = new AbortController()

    try {
      const systemPrompt = buildSystemPrompt(metrics, positions)
      const history = messages.slice(-10).map(m => ({ role: m.role, content: m.content }))

      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortRef.current.signal,
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1024,
          system: systemPrompt,
          messages: [...history, { role: 'user', content: text.trim() }],
          stream: true,
        }),
      })

      if (!resp.ok) throw new Error(`API error: ${resp.status}`)

      const reader = resp.body!.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter(l => l.startsWith('data: '))

        for (const line of lines) {
          const data = line.slice(6)
          if (data === '[DONE]') continue
          try {
            const parsed = JSON.parse(data)
            const delta = parsed.delta?.text ?? ''
            if (delta) {
              accumulated += delta
              setMessages(prev => prev.map(m =>
                m.id === assistantMsgId
                  ? { ...m, content: accumulated }
                  : m
              ))
            }
          } catch { /* skip malformed SSE */ }
        }
      }

      // Finalize message
      setMessages(prev => prev.map(m =>
        m.id === assistantMsgId ? { ...m, isStreaming: false } : m
      ))
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') return

      // Fallback response when API not configured
      const fallback = `Przepraszam, nie mogę teraz połączyć się z API. 
      
Aby skorzystać z AI Chat, skonfiguruj zmienną środowiskową VITE_ANTHROPIC_API_KEY w pliku .env.local.

Na podstawie danych Twojego portfela mogę powiedzieć, że:
- Wartość portfela: ${formatPLN(metrics?.totalValue ?? 0)}
- Zysk/strata: ${formatPLN(metrics?.totalGainLoss ?? 0)}
- Portfolio Score: ${metrics?.portfolioScore ?? 0}/100`

      setMessages(prev => prev.map(m =>
        m.id === assistantMsgId ? { ...m, content: fallback, isStreaming: false } : m
      ))
    } finally {
      setIsStreaming(false)
    }
  }, [messages, metrics, positions, isStreaming])

  const stopStreaming = () => {
    abortRef.current?.abort()
    setIsStreaming(false)
    setMessages(prev => prev.map(m =>
      m.isStreaming ? { ...m, isStreaming: false } : m
    ))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  const clearChat = () => {
    setMessages([])
    toast.success('Historia czatu wyczyszczona')
  }

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto">

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-surface-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent-dim border border-accent/30
                          flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h2 className="font-semibold text-ink-primary text-sm">AI Chat — Doradca Portfelowy</h2>
            <p className="text-2xs text-ink-muted">
              {metrics
                ? `Portfel: ${formatPLN(metrics.totalValue)} · Score: ${metrics.portfolioScore}/100`
                : 'Brak danych portfela'
              }
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={clearChat}
            className="p-2 text-ink-muted hover:text-bear hover:bg-bear/10
                       rounded-lg transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── Messages ───────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">

        {/* Welcome */}
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-6 py-10 text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-accent-dim border border-accent/20
                            flex items-center justify-center animate-float">
              <Bot className="w-7 h-7 text-accent" />
            </div>
            <div>
              <h3 className="font-semibold text-ink-primary">Witaj! Jestem Twoim doradcą AI</h3>
              <p className="text-sm text-ink-muted mt-1 max-w-sm">
                Mam pełen dostęp do danych Twojego portfela. Zapytaj mnie o cokolwiek.
              </p>
            </div>

            {/* Quick prompts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
              {QUICK_PROMPTS.map(prompt => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="text-left p-3 text-xs text-ink-secondary bg-surface-overlay
                             border border-surface-border rounded-card
                             hover:border-accent/40 hover:text-ink-primary hover:bg-surface-float
                             transition-all duration-150"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Message list */}
        <AnimatePresence initial={false}>
          {messages.map(msg => (
            <MessageBubble key={msg.id} msg={msg} />
          ))}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* ── Input ──────────────────────────────────────────── */}
      <div className="px-6 py-4 border-t border-surface-border">
        <div className="flex gap-3 items-end">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Zapytaj o swój portfel… (Enter = wyślij, Shift+Enter = nowa linia)"
              rows={1}
              className="w-full px-4 py-3 pr-12 text-sm bg-surface-overlay border border-surface-border
                         rounded-xl text-ink-primary placeholder-ink-disabled
                         focus:outline-none focus:border-accent/50 focus:bg-surface-float
                         transition-all duration-150 resize-none overflow-hidden"
              style={{ minHeight: 44, maxHeight: 200 }}
              onInput={e => {
                const t = e.target as HTMLTextAreaElement
                t.style.height = 'auto'
                t.style.height = `${t.scrollHeight}px`
              }}
            />
          </div>

          {isStreaming ? (
            <button
              onClick={stopStreaming}
              className="flex-shrink-0 w-11 h-11 flex items-center justify-center
                         bg-bear/10 border border-bear/30 text-bear rounded-xl
                         hover:bg-bear/20 transition-colors"
            >
              <StopCircle className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim()}
              className={cn(
                'flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl',
                'transition-all duration-150',
                input.trim()
                  ? 'bg-accent text-white hover:opacity-90 shadow-glow'
                  : 'bg-surface-float text-ink-disabled cursor-not-allowed'
              )}
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>

        <p className="text-2xs text-ink-disabled mt-2 text-center">
          AI może popełniać błędy. Nie traktuj odpowiedzi jako porady inwestycyjnej.
        </p>
      </div>
    </div>
  )
}
