/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Design tokens mapped from :root CSS variables
        brand: {
          primary: '#4F46E5',
          primaryHover: '#4338CA',
          soft: '#EEF2FF',
        },
        surface: {
          app: '#F8FAFC',
          card: '#FFFFFF',
          column: '#F1F5F9',
        },
        border: {
          subtle: '#E2E8F0',
        },
        text: {
          primary: '#0F172A',
          secondary: '#475569',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
