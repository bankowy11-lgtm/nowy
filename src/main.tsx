import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Apply dark mode class immediately to avoid flash of unstyled content
const savedTheme = localStorage.getItem('portfolio-ai-pro-ui')
try {
  const parsed = JSON.parse(savedTheme ?? '{}')
  const theme = parsed?.state?.theme ?? 'dark'
  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', isDark)
} catch {
  // Default: dark mode
  document.documentElement.classList.add('dark')
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
