/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'var(--color-primary, #FF5A1F)',
          deep: 'var(--color-secondary, #E94B0B)',
          dark: '#111111',
          ink: '#171717',
          surface: '#F5F5F5',
        },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'Oswald', 'Impact', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        panel: '0 30px 80px -20px rgba(17, 17, 17, 0.28)',
        card: '0 14px 40px -18px rgba(17, 17, 17, 0.14)',
        pill: '0 10px 30px -10px rgba(17, 17, 17, 0.22)',
      },
      borderRadius: {
        panel: '2rem',
      },
    },
  },
  plugins: [],
};
