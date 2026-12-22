/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#03060C',
          900: '#060A14',
          850: '#090F1D',
          800: '#0D1426',
          700: '#131D33',
          600: '#1C2944',
        },
        navy: {
          50: '#0F1A2E',
          100: '#16243E',
          200: '#1E3154',
          300: '#64748B',
          400: '#94A3B8',
          500: '#CBD5E1',
          600: '#E2E8F0',
          700: '#38BDF8',
          800: '#0B162C',
          900: '#F1F5F9',
          950: '#03060C',
        },
        burgundy: {
          50: 'rgba(34, 211, 238, 0.10)',
          100: 'rgba(34, 211, 238, 0.18)',
          200: 'rgba(56, 189, 248, 0.35)',
          300: '#67E8F9',
          400: '#22D3EE',
          500: '#06B6D4',
          600: '#0891B2',
          700: '#22D3EE',
          800: '#0EA5E9',
          900: '#0E7490',
        },
        teal: {
          50: 'rgba(16, 185, 129, 0.12)',
          100: 'rgba(16, 185, 129, 0.22)',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#34D399',
          800: '#6EE7B7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 0 0 1px rgba(148, 163, 184, 0.12), 0 8px 32px rgba(2, 6, 23, 0.55)',
        elevated: '0 0 0 1px rgba(34, 211, 238, 0.28), 0 18px 50px -12px rgba(14, 165, 233, 0.22)',
        glow: '0 0 28px rgba(34, 211, 238, 0.32)',
      },
    },
  },
  plugins: [],
};
