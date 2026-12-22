/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0B0A08',
          900: '#11100E',
          800: '#1A1815',
          700: '#24211D',
          600: '#332F29',
        },
        cream: {
          50: '#FAF6EE',
          100: '#F4EEE2',
          200: '#E8DEC8',
          300: '#D4C5A8',
        },
        vermilion: {
          400: '#EE5236',
          500: '#D9381E',
          600: '#B82B14',
          700: '#92200E',
        },
        ochre: {
          300: '#F3C959',
          400: '#E6A91A',
          500: '#C98F10',
        },
        palm: {
          400: '#2E9666',
          500: '#1F6E4A',
          600: '#175438',
        },
        // Map legacy token names cleanly so every portal updates cohesively
        obsidian: {
          950: '#0B0A08',
          900: '#11100E',
          850: '#151311',
          800: '#1A1815',
          700: '#24211D',
          600: '#332F29',
        },
        navy: {
          50: '#1A1815',
          100: '#24211D',
          200: '#332F29',
          300: '#8A8072',
          400: '#B5AB9A',
          500: '#D4C5A8',
          600: '#E8DEC8',
          700: '#E6A91A',
          800: '#1A1815',
          900: '#F4EEE2',
          950: '#0B0A08',
        },
        burgundy: {
          50: 'rgba(217, 56, 30, 0.14)',
          100: 'rgba(217, 56, 30, 0.24)',
          200: 'rgba(217, 56, 30, 0.45)',
          300: '#F3C959',
          400: '#EE5236',
          500: '#D9381E',
          600: '#B82B14',
          700: '#D9381E',
          800: '#B82B14',
          900: '#92200E',
        },
        teal: {
          50: 'rgba(31, 110, 74, 0.2)',
          100: 'rgba(31, 110, 74, 0.35)',
          400: '#4CC28C',
          500: '#2E9666',
          600: '#1F6E4A',
          700: '#4CC28C',
          800: '#7BD8AD',
        },
      },
      fontFamily: {
        sans: ['Space Grotesk', 'system-ui', 'sans-serif'],
        display: ['Anton', 'Space Grotesk', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '4px 4px 0 0 #0B0A08',
        elevated: '6px 6px 0 0 #D9381E',
        cream: '5px 5px 0 0 #11100E',
      },
    },
  },
  plugins: [],
};
