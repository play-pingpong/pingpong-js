import typography from '@tailwindcss/typography'

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['Fira Code', 'JetBrains Mono', 'Consolas', 'Monaco', 'monospace'],
      },
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
        dark: {
          bg: '#0f172a',
          surface: '#1e293b',
          border: '#334155',
        },
        accent: {
          purple: '#a855f7',
          cyan: '#06b6d4',
          emerald: '#10b981',
          amber: '#f59e0b',
        },
      },
      typography: (theme) => ({
        DEFAULT: {
          css: {
            maxWidth: 'none',
            color: theme('colors.gray.300'),
            a: {
              color: theme('colors.primary.400'),
              '&:hover': {
                color: theme('colors.primary.300'),
              },
            },
            h1: { 
              color: theme('colors.gray.100'),
              fontFamily: theme('fontFamily.sans').join(', '),
            },
            h2: { 
              color: theme('colors.gray.100'),
              fontFamily: theme('fontFamily.sans').join(', '),
            },
            h3: { 
              color: theme('colors.gray.100'),
              fontFamily: theme('fontFamily.sans').join(', '),
            },
            h4: { 
              color: theme('colors.gray.100'),
              fontFamily: theme('fontFamily.sans').join(', '),
            },
            strong: { color: theme('colors.gray.100') },
            code: {
              backgroundColor: theme('colors.gray.800'),
              color: theme('colors.primary.300'),
              padding: '0.25rem 0.4rem',
              borderRadius: '0.25rem',
              fontWeight: '500',
              fontFamily: theme('fontFamily.mono').join(', '),
            },
            'code::before': { content: '""' },
            'code::after': { content: '""' },
            pre: {
              fontFamily: theme('fontFamily.mono').join(', '),
            },
          },
        },
      }),
    },
  },
  plugins: [
    typography,
  ],
}
