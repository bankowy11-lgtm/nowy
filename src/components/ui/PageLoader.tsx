import { motion } from 'framer-motion'
import { Zap } from 'lucide-react'

export default function PageLoader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-surface-base z-50">
      <div className="flex flex-col items-center gap-4">
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          className="w-12 h-12 rounded-xl bg-accent-dim border border-accent/30
                     flex items-center justify-center"
        >
          <Zap className="w-6 h-6 text-accent" />
        </motion.div>
        <div className="flex gap-1">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 0.6, delay: i * 0.12, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-accent"
            />
          ))}
        </div>
      </div>
    </div>
  )
}
