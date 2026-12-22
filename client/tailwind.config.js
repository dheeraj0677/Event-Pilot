/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#F7F5F0',
        pine: {
          50: '#EEF3F0',
          100: '#DCE6E0',
          200: '#BDD0C4',
          500: '#2E6250',
          600: '#214B3C',
          700: '#163A2F',
          800: '#102B22',
          900: '#0A1D17',
        },
        terracotta: {
          50: '#FDF3F0',
          100: '#F9E1D9',
          200: '#F1C1B1',
          400: '#D47254',
          500: '#BF5333',
          600: '#A34327',
          700: '#84341E',
        },
        sage: {
          50: '#F3F7F4',
          100: '#E8EFEA',
          200: '#D2DFD6',
        },
        ochre: {
          50: '#FBF6EB',
          100: '#F4E8CD',
          600: '#A87214',
          700: '#85580D',
        },
        stoneink: {
          900: '#1F2421',
          700: '#3D423E',
          500: '#686B64',
          300: '#B9B7AE',
          200: '#DFDDD3',
          100: '#ECEAE3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(22, 58, 47, 0.05), 0 4px 14px rgba(22, 58, 47, 0.04)',
        hover: '0 8px 28px rgba(22, 58, 47, 0.09)',
      },
    },
  },
  plugins: [],
};
