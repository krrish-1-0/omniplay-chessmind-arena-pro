/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        club: {
          bg: '#101216',
          surface: '#161920',
          elevated: '#1d212b',
          border: 'rgba(255, 255, 255, 0.08)',
          ink: '#eef0f4',
          muted: '#8b93a4',
          accent: '#d99b43',
          'accent-hover': '#e3aa58',
          cobalt: '#4f8cff',
        },
      },
      boxShadow: {
        bento: '0 1px 0 0 rgba(255,255,255,0.03) inset, 0 8px 24px -16px rgba(0,0,0,0.72)',
        'bento-hover': '0 1px 0 0 rgba(255,255,255,0.06) inset, 0 14px 32px -16px rgba(0,0,0,0.85)',
      },
    },
  },
  plugins: [],
};
