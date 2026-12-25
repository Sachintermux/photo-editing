/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f3eeff',
          100: '#ebe0ff',
          400: '#b59af7', 500: '#8259eb',
          600: '#6942d5',
          700: '#5731bb', 900: '#332455', 950: '#23183b', 200: '#ded0ff'
        }
      }
    }
  },
  plugins: []
};
