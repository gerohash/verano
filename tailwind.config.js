/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0b0f19',
        panel: '#111622',
        panelSoft: '#0d1220',
        line: '#1e293b',
        lineSoft: '#182033',
        warm: '#272318',
        warmLine: '#3d3520',
        gold: {
          DEFAULT: '#e5c158',
          soft: '#f2dc98',
          deep: '#c9a94e',
        },
        mint: '#84d7b6',
        fog: '#aeb6c7',
        muted: '#8590a3',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        brand: ['"Fraunces Variable"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.02) inset, 0 30px 70px -50px rgba(0,0,0,0.9)',
        glow: '0 0 0 1px rgba(229,193,88,0.16), 0 18px 50px -30px rgba(229,193,88,0.35)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'soft-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translate3d(14px,-6px,0) scale(.985)' },
          '100%': { opacity: '1', transform: 'translate3d(0,0,0) scale(1)' },
        },
        'confetti-burst': {
          '0%': {
            opacity: '0',
            transform: 'translate3d(0,0,0) rotate(0deg) scale(.35)',
          },
          '12%': { opacity: '1' },
          '68%': { opacity: '1' },
          '100%': {
            opacity: '0',
            transform:
              'translate3d(var(--confetti-x), var(--confetti-y), 0) rotate(var(--confetti-rotate)) scale(var(--confetti-scale))',
          },
        },
        'celebration-ring': {
          '0%': { opacity: '0', transform: 'translate(-50%, -50%) scale(.25)' },
          '35%': { opacity: '.75' },
          '100%': { opacity: '0', transform: 'translate(-50%, -50%) scale(1.7)' },
        },
        'celebration-glow': {
          '0%': { opacity: '0', transform: 'translate(-50%, -50%) scale(.45)' },
          '35%': { opacity: '.45' },
          '100%': { opacity: '0', transform: 'translate(-50%, -50%) scale(1.25)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .55s cubic-bezier(.22,1,.36,1) both',
        'soft-in': 'soft-in .6s ease-out both',
        'toast-in': 'toast-in .32s cubic-bezier(.22,1,.36,1) both',
        'confetti-burst': 'confetti-burst 1.15s cubic-bezier(.16,.84,.36,1) forwards',
        'celebration-ring': 'celebration-ring .95s ease-out forwards',
        'celebration-glow': 'celebration-glow 1.1s ease-out forwards',
      },
    },
  },
  plugins: [],
}
