/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        lux: {
          bg: '#070708',
          surface: '#131416',
          elevated: '#1B1D20',
          gold: '#C8A96A',
          goldActive: '#DEC287',
          goldInk: '#0B0B0D',
          olive: '#1D2A22',
          oliveBorder: '#2E4235',
          positive: '#34C759',
          negative: '#E5484D',
          warning: '#E5A93C',
        },
      },
      borderRadius: {
        card: '18px',
        sheet: '26px',
        dock: '28px',
      },
    },
  },
  plugins: [],
};
