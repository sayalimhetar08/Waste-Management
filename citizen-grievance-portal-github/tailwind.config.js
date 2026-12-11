/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        clay: {
          bg: '#EAF6FF',
          card: '#FFFFFF',
          primary: '#38BDF8',
          'primary-dark': '#0369A1',
          text: '#173B57',
          muted: '#4F7592',
        },
        category: {
          garbage: { bg: '#FDE68A', icon: '#D97706' },
          pothole: { bg: '#C7D2FE', icon: '#4F46E5' },
          water: { bg: '#BAE6FD', icon: '#0284C7' },
          manhole: { bg: '#FECACA', icon: '#DC2626' },
          other: { bg: '#DDD6FE', icon: '#7C3AED' },
        },
        status: {
          pending: { bg: '#FCD34D', text: '#78350F' },
          inProgress: { bg: '#7DD3FC', text: '#0C4A6E' },
          resolved: { bg: '#86EFAC', text: '#14532D' },
          rejected: { bg: '#FCA5A5', text: '#7F1D1D' },
        },
        civic: {
          saffron: '#FF9933',
          green: '#138808',
        },
      },
      fontFamily: {
        sans: ['Nunito', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '24px',
        button: '20px',
        blob: '14px',
        input: '16px',
      },
      minHeight: {
        touch: '48px',
      },
      boxShadow: {
        'clay-card':
          'inset -5px -5px 10px rgba(14,165,233,0.12), inset 5px 5px 10px #FFFFFF, 0 10px 20px rgba(14,165,233,0.18)',
        'clay-card-hover':
          'inset -5px -5px 10px rgba(14,165,233,0.14), inset 5px 5px 10px #FFFFFF, 0 16px 28px rgba(14,165,233,0.25)',
        'clay-button':
          'inset -6px -6px 12px rgba(3,105,161,0.35), inset 6px 6px 12px rgba(255,255,255,0.45), 0 12px 20px rgba(14,165,233,0.35)',
        'clay-button-pressed':
          'inset -8px -8px 14px rgba(3,105,161,0.45), inset 8px 8px 14px rgba(255,255,255,0.25), 0 4px 10px rgba(14,165,233,0.25)',
        'clay-blob':
          'inset -3px -3px 6px rgba(0,0,0,0.1), inset 3px 3px 6px rgba(255,255,255,0.6), 0 6px 12px rgba(14,165,233,0.12)',
        'clay-input':
          'inset 4px 4px 8px rgba(14,165,233,0.16), inset -4px -4px 8px rgba(255,255,255,0.95), 0 2px 6px rgba(14,165,233,0.06)',
        'clay-badge':
          'inset -2px -2px 4px rgba(0,0,0,0.1), inset 2px 2px 4px rgba(255,255,255,0.65), 0 4px 8px rgba(14,165,233,0.12)',
        'clay-pressed':
          'inset 4px 4px 8px rgba(14,165,233,0.18), inset -4px -4px 8px rgba(255,255,255,0.85)',
      },
    },
  },
  plugins: [],
}
