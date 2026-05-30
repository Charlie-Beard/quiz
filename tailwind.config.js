/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        sol: {
          // Light palette
          base3:   '#FDF6E3',
          base2:   '#EEE8D5',
          base1:   '#93A1A1',
          base0:   '#839496',
          base00:  '#657B83',
          base01:  '#586E75',
          base02:  '#073642',
          // Dark palette
          dbase03: '#002B36',
          dbase02: '#073642',
          dbase01: '#586E75',
          dbase00: '#657B83',
          dbase0:  '#839496',
          dbase1:  '#93A1A1',
          dbase2:  '#EEE8D5',
          dbase3:  '#FDF6E3',
          // Accents (same in both)
          blue:    '#268BD2',
          cyan:    '#2AA198',
          green:   '#859900',
          red:     '#DC322F',
          amber:   '#B58900',
          coral:   '#CB4B16',
          violet:  '#6C71C4',
          magenta: '#D33682',
        }
      },
      fontFamily: {
        sans: ['InterVariable', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains MonoVariable', 'JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        card:      '0 1px 3px 0 rgba(7,54,66,0.08), 0 1px 2px -1px rgba(7,54,66,0.06)',
        'card-hover': '0 4px 12px 0 rgba(7,54,66,0.12), 0 2px 4px -1px rgba(7,54,66,0.08)',
        'card-lg': '0 8px 24px 0 rgba(7,54,66,0.10), 0 4px 8px -2px rgba(7,54,66,0.06)',
      },
      animation: {
        'fade-in':       'fadeIn 0.2s ease-out',
        'slide-up':      'slideUp 0.25s ease-out',
        'pop':           'pop 0.15s ease-out',
        'pulse-soft':    'pulseSoft 2s ease-in-out infinite',
        'score-fly':     'scoreFly 1.2s ease-out forwards',
        'bar-reveal':    'barReveal 0.5s ease-out forwards',
        'correct-flash': 'correctFlash 0.4s ease-out',
      },
      keyframes: {
        fadeIn:       { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp:      { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pop:          { '0%': { transform: 'scale(0.95)' }, '50%': { transform: 'scale(1.02)' }, '100%': { transform: 'scale(1)' } },
        pulseSoft:    { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.6 } },
        scoreFly:     { '0%': { opacity: 1, transform: 'translateY(0) scale(1)' }, '60%': { opacity: 1, transform: 'translateY(-40px) scale(1.3)' }, '100%': { opacity: 0, transform: 'translateY(-80px) scale(0.8)' } },
        barReveal:    { from: { width: '0%' }, to: { width: 'var(--bar-w)' } },
        correctFlash: { '0%': { backgroundColor: 'transparent' }, '30%': { backgroundColor: 'rgba(133,153,0,0.25)' }, '100%': { backgroundColor: 'transparent' } },
      }
    },
  },
  plugins: [],
};
