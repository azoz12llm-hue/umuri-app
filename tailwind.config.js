/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        ios: {
          bg: '#000000',
          surface: '#1C1C1E',
          elevated: '#2C2C2E',
          accent: '#0A84FF',
          positive: '#30D158',
          negative: '#FF453A',
          warning: '#FF9F0A',
        },
      },
      borderRadius: {
        card: '16px',
        sheet: '24px',
      },
    },
  },
  plugins: [],
};
