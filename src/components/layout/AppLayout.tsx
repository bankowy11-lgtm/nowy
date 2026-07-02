import { Outlet } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import AIChatPanel from '@/components/ai/AIChatPanel'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/lib/utils'

export default function AppLayout() {
  const { sidebarCollapsed, aiChatOpen } = useUIStore()

  return (
    <div className="flex h-screen overflow-hidden bg-surface-base text-ink-primary">
      {/* Aurora background glow */}
      <div className="pointer-events-none fixed inset-0 bg-aurora opacity-60 z-0" />

      {/* Sidebar */}
      <Sidebar />

      {/* Main area */}
      <div
        className={cn(
          'flex flex-col flex-1 min-w-0 transition-all duration-300 ease-out',
          sidebarCollapsed ? 'ml-16' : 'ml-64'
        )}
      >
        <TopBar />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto relative z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* AI Chat side panel */}
      <AnimatePresence>
        {aiChatOpen && (
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed right-0 top-0 bottom-0 w-96 z-50 border-l border-surface-border"
          >
            <AIChatPanel />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
