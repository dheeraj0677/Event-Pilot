/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F0F4F9',
          100: '#DCE5F0',
          200: '#BACBE1',
          300: '#8EA8CA',
          400: '#5C7FAE',
          500: '#355A8A',
          600: '#1E416E',
          700: '#15325B',
          800: '#0E2647',
          900: '#0B1F3A',
          950: '#061224',
        },
        burgundy: {
          50: '#FBF2F4',
          100: '#F5E0E5',
          200: '#EBC2CD',
          300: '#DA94A7',
          400: '#C4607B',
          500: '#A63A57',
          600: '#8B1E3F',
          700: '#7A1C33',
          800: '#64172A',
          900: '#501222',
        },
        teal: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(11, 31, 58, 0.04), 0 1px 3px 0 rgba(11, 31, 58, 0.06)',
        elevated: '0 10px 30px -10px rgba(11, 31, 58, 0.14), 0 4px 10px -4px rgba(11, 31, 58, 0.06)',
      },
    },
  },
  plugins: [],
};
