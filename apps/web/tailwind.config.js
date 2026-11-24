/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#0a081a',
          board: '#120d2c',
          card: '#1a143d',
          gold: '#eab308',
          crimson: '#ef4444',
          cyan: '#06b6d4',
          emerald: '#10b981',
        },
      },
      fontFamily: {
        arabic: ['Tajawal', 'Cairo', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
