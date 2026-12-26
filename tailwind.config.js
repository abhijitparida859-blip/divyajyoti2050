/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: 'class',
  theme: {
    extend: {
      // Steps the pages use that Tailwind does not have: without them the colour is silently missing
      opacity: { 12: '0.12', 18: '0.18', 82: '0.82', 88: '0.88', 92: '0.92', 94: '0.94', 96: '0.96' },
      colors: {
        cosmic: {
          950: '#060714', 900: '#0B0D21', 800: '#141738', 700: '#1F2454',
          gold: '#FFD700', amber: '#F59E0B', saffron: '#FF6F00', rudraksha: '#8B4513',
          emerald: '#10B981', celestial: '#38BDF8', amethyst: '#A855F7'
        },
        // User-selectable theme tokens (src/core/ui/appearance.ts + index.css)
        dj: {
          bg: 'rgb(var(--dj-bg) / <alpha-value>)',
          surface: 'rgb(var(--dj-surface) / <alpha-value>)',
          'surface-2': 'rgb(var(--dj-surface-2) / <alpha-value>)',
          line: 'rgb(var(--dj-line) / <alpha-value>)',
          text: 'rgb(var(--dj-text) / <alpha-value>)',
          muted: 'rgb(var(--dj-muted) / <alpha-value>)',
          accent: 'rgb(var(--dj-accent) / <alpha-value>)',
          'accent-2': 'rgb(var(--dj-accent-2) / <alpha-value>)',
          'on-accent': 'rgb(var(--dj-on-accent) / <alpha-value>)',
          danger: 'rgb(var(--dj-danger) / <alpha-value>)',
          good: 'rgb(var(--dj-good) / <alpha-value>)',
          bad: 'rgb(var(--dj-bad) / <alpha-value>)',
          info: 'rgb(var(--dj-info) / <alpha-value>)',
          pink: 'rgb(var(--dj-pink) / <alpha-value>)',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Noto Sans Devanagari', 'Noto Sans Oriya', 'sans-serif'],
        // Every family names an Odia font: without one the phone's own font is used, and many of those break joined letters
        serif: ['Rozha One', 'Noto Serif Devanagari', 'Noto Serif Oriya', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'Noto Sans Devanagari', 'Noto Sans Oriya', 'monospace']
      },
      animation: {
        'spin-slow': 'spin 40s linear infinite',
        'spin-slower': 'spin 90s linear infinite',
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'cosmic-float': 'cosmicFloat 7s ease-in-out infinite',
        'cosmic-twinkle': 'cosmicTwinkle 3s ease-in-out infinite',
        'cosmic-drift': 'cosmicDrift 18s ease-in-out infinite alternate',
        'cosmic-drift-slow': 'cosmicDrift 28s ease-in-out infinite alternate-reverse',
        'cosmic-marquee': 'cosmicMarquee 30s linear infinite',
        'cosmic-rise': 'cosmicRise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
      keyframes: {
        float: { '0%, 100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-10px)' } },
        cosmicFloat: { '0%, 100%': { transform: 'translateY(0px) rotateX(6deg)' }, '50%': { transform: 'translateY(-12px) rotateX(-6deg)' } },
        cosmicTwinkle: { '0%, 100%': { opacity: '0.25', transform: 'scale(0.9)' }, '50%': { opacity: '1', transform: 'scale(1.15)' } },
        cosmicDrift: { '0%': { transform: 'translate(0, 0) scale(1)' }, '100%': { transform: 'translate(60px, -40px) scale(1.15)' } },
        cosmicMarquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        cosmicRise: { '0%': { opacity: '0', transform: 'translateY(22px) scale(0.98)' }, '100%': { opacity: '1', transform: 'translateY(0) scale(1)' } },
      }
    },
  },
  plugins: [],
}