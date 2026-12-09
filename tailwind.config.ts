import type { Config } from 'tailwindcss';
export default {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: {
      ink: 'rgb(var(--ink) / <alpha-value>)',
      paper: 'rgb(var(--paper) / <alpha-value>)',
      card: 'rgb(var(--card) / <alpha-value>)',
      line: 'rgb(var(--line) / <alpha-value>)',
      accent: 'rgb(var(--accent) / <alpha-value>)',
      gold: 'rgb(var(--gold) / <alpha-value>)',
    },
    fontFamily: {
      ui: ['var(--font-ui)', 'var(--font-ui-hi)', 'system-ui', 'sans-serif'],
      read: ['var(--font-read)', 'var(--font-read-hi)', 'Georgia', 'serif'],
    },
  }},
  plugins: [],
} satisfies Config;
