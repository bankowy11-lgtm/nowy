/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: {
          base:    '#0A0E1A',
          raised:  '#0F1629',
          overlay: '#141B2D',
          float:   '#1A2239',
          border:  '#1E2A42',
          muted:   '#243050',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          dim:     'rgb(var(--accent-rgb) / 0.15)',
          glow:    'rgb(var(--accent-rgb) / 0.4)',
        },
        bull:  { DEFAULT: '#22D3A5', dim: 'rgba(34,211,165,0.15)' },
        bear:  { DEFAULT: '#F4545E', dim: 'rgba(244,84,94,0.15)'  },
        warn:  { DEFAULT: '#F59E0B', dim: 'rgba(245,158,11,0.15)' },
        ink: {
          primary:   '#F0F4FF',
          secondary: '#8B9DC3',
          muted:     '#4A5980',
          disabled:  '#2D3A54',
        },
      },
      fontFamily: {
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem' }],
      },
      backgroundImage: {
        'glass':          'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
        'glass-hover':    'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.04) 100%)',
        'bull-gradient':  'linear-gradient(135deg, rgba(34,211,165,0.15) 0%, rgba(34,211,165,0.03) 100%)',
        'bear-gradient':  'linear-gradient(135deg, rgba(244,84,94,0.15) 0%, rgba(244,84,94,0.03) 100%)',
        'accent-gradient':'linear-gradient(135deg, rgb(var(--accent-rgb) / 0.2) 0%, rgb(var(--accent-rgb) / 0.04) 100%)',
        'aurora':         'radial-gradient(ellipse 80% 50% at 50% -20%, rgb(var(--accent-rgb) / 0.15) 0%, transparent 70%)',
      },
      backdropBlur: {
        xs:    '2px',
        glass: '20px',
      },
      boxShadow: {
        'glass':      '0 1px 0 0 rgba(255,255,255,0.06) inset, 0 8px 32px rgba(0,0,0,0.4)',
        'glass-sm':   '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 2px 8px rgba(0,0,0,0.3)',
        'glow':       '0 0 20px rgb(var(--accent-rgb) / 0.3), 0 0 60px rgb(var(--accent-rgb) / 0.1)',
        'bull-glow':  '0 0 20px rgba(34,211,165,0.25)',
        'bear-glow':  '0 0 20px rgba(244,84,94,0.25)',
        'card':       '0 4px 24px rgba(0,0,0,0.5), 0 1px 0 0 rgba(255,255,255,0.05) inset',
        'card-hover': '0 8px 40px rgba(0,0,0,0.6), 0 1px 0 0 rgba(255,255,255,0.08) inset',
      },
      borderRadius: {
        'glass': '16px',
        'card':  '12px',
        'pill':  '9999px',
      },
      animation: {
        'pulse-slow':     'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in':        'fadeIn 0.3s ease-out',
        'slide-up':       'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in':       'scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        'shimmer':        'shimmer 2s linear infinite',
        'float':          'float 6s ease-in-out infinite',
        'glow-pulse':     'glowPulse 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:    { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp:   { from: { transform: 'translateY(16px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        scaleIn:   { from: { transform: 'scale(0.95)', opacity: '0' }, to: { transform: 'scale(1)', opacity: '1' } },
        shimmer:   { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        float:     { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        glowPulse: { '0%, 100%': { opacity: '0.6' }, '50%': { opacity: '1' } },
      },
    },
  },
  plugins: [],
}
