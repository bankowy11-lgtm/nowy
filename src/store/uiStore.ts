import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ThemeAccent } from '@/types'

// CSS variables for dynamic accent colors
const ACCENT_VARS: Record<ThemeAccent, string> = {
  blue:    '59, 130, 246',   // #3B82F6
  violet:  '139, 92, 246',   // #8B5CF6
  emerald: '16, 185, 129',   // #10B981
  rose:    '244, 63, 94',    // #F43F5E
  amber:   '245, 158, 11',   // #F59E0B
  cyan:    '6, 182, 212',    // #06B6D4
}

export function applyAccentColor(accent: ThemeAccent) {
  document.documentElement.style.setProperty('--accent-rgb', ACCENT_VARS[accent])
}

interface UIState {
  theme: 'dark' | 'light' | 'system'
  accentColor: ThemeAccent
  sidebarCollapsed: boolean
  activeModal: string | null
  commandPaletteOpen: boolean
  notificationsPanelOpen: boolean
  aiChatOpen: boolean
}

interface UIActions {
  setTheme: (theme: UIState['theme']) => void
  setAccentColor: (color: ThemeAccent) => void
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  openModal: (id: string) => void
  closeModal: () => void
  toggleCommandPalette: () => void
  toggleNotifications: () => void
  toggleAIChat: () => void
}

export const useUIStore = create<UIState & UIActions>()(
  persist(
    (set) => ({
      theme: 'dark',
      accentColor: 'blue',
      sidebarCollapsed: false,
      activeModal: null,
      commandPaletteOpen: false,
      notificationsPanelOpen: false,
      aiChatOpen: false,

      setTheme: (theme) => {
        set({ theme })
        const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
        document.documentElement.classList.toggle('dark', isDark)
      },

      setAccentColor: (color) => {
        set({ accentColor: color })
        applyAccentColor(color)
      },

      toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      openModal: (id) => set({ activeModal: id }),
      closeModal: () => set({ activeModal: null }),
      toggleCommandPalette: () => set(s => ({ commandPaletteOpen: !s.commandPaletteOpen })),
      toggleNotifications: () => set(s => ({ notificationsPanelOpen: !s.notificationsPanelOpen })),
      toggleAIChat: () => set(s => ({ aiChatOpen: !s.aiChatOpen })),
    }),
    { name: 'portfolio-ai-pro-ui' }
  )
)
