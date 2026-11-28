/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        petroleo: { DEFAULT: '#142C38', 700: '#1a3846', 600: '#204858' },
        profundo: '#204858',
        cobre: { DEFAULT: '#C58B55', 600: '#A9703F', 100: '#F3E5D6' },
        branco: '#F5F5F5',
        areia: '#E8E4DC',
      },
      fontFamily: {
        display: ['"Manrope Variable"', 'Manrope', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,44,56,.06), 0 8px 24px -8px rgba(20,44,56,.16)',
        lift: '0 2px 4px rgba(20,44,56,.08), 0 18px 40px -12px rgba(20,44,56,.28)',
      },
      borderRadius: { prax: '10px' },
    },
  },
  plugins: [],
};
