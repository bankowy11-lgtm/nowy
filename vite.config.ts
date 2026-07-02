import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@':       path.resolve(__dirname, './src'),
      '@ui':     path.resolve(__dirname, './src/components/ui'),
      '@layout': path.resolve(__dirname, './src/components/layout'),
      '@charts': path.resolve(__dirname, './src/components/charts'),
      '@pages':  path.resolve(__dirname, './src/pages'),
      '@hooks':  path.resolve(__dirname, './src/hooks'),
      '@store':  path.resolve(__dirname, './src/store'),
      '@lib':    path.resolve(__dirname, './src/lib'),
      '@api':    path.resolve(__dirname, './src/api'),
      '@utils':  path.resolve(__dirname, './src/utils'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // Stooq — kursy GPW i US (darmowe, bez klucza)
      '/proxy/stooq': {
        target:      'https://stooq.com',
        changeOrigin: true,
        secure:       true,
        rewrite:      (p) => p.replace(/^\/proxy\/stooq/, ''),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          'Accept':     'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Referer':    'https://stooq.com/',
        },
      },
      // NBP — kursy walut PLN (oficjalne API Narodowego Banku Polskiego)
      '/proxy/nbp': {
        target:      'https://api.nbp.pl',
        changeOrigin: true,
        secure:       true,
        rewrite:      (p) => p.replace(/^\/proxy\/nbp/, ''),
      },
    },
  },
  build: {
    target: 'ES2020',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor':  ['react', 'react-dom', 'react-router-dom'],
          'query-vendor':  ['@tanstack/react-query'],
          'motion-vendor': ['framer-motion'],
          'charts-vendor': ['apexcharts', 'react-apexcharts'],
          'utils-vendor':  ['date-fns', 'zod', 'decimal.js', 'papaparse', 'xlsx'],
        },
      },
    },
  },
})
