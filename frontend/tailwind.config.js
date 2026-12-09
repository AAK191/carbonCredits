/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          forest: '#104C3B',
          emerald: '#16A36A',
          amber: '#E8A23A',
          canvas: '#F7F9F7',
          ink: '#202A26',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};