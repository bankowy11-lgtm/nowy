import { useState } from 'react'
import { motion } from 'framer-motion'
import { Upload, FileText, Zap } from 'lucide-react'
import ImportModal from '@/components/portfolio/ImportModal'

export function EmptyPortfolio() {
  const [importOpen, setImportOpen] = useState(false)
  return (
    <div className="flex flex-col items-center justify-center h-full gap-8 py-20 px-6">
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="w-20 h-20 rounded-3xl bg-accent-dim border border-accent/20 flex items-center justify-center">
        <Zap className="w-10 h-10 text-accent" />
      </motion.div>
      <div className="text-center max-w-md">
        <h2 className="text-2xl font-bold text-ink-primary">Witaj w Portfolio AI Pro!</h2>
        <p className="text-sm text-ink-muted mt-2 leading-relaxed">
          Zaimportuj portfel lub dodaj pozycje ręcznie, aby rozpocząć analizę.
        </p>
      </div>
      <div className="flex gap-4">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={() => setImportOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-accent text-white text-sm font-semibold rounded-lg hover:opacity-90 shadow-glow">
          <Upload className="w-4 h-4" /> Importuj CSV
        </motion.button>
      </div>
      {importOpen && <ImportModal onClose={() => setImportOpen(false)} />}
    </div>
  )
}

export default EmptyPortfolio
