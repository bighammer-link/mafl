import type { Config } from 'tailwindcss'

const TAG_COLORS = 'red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'

export default <Partial<Config>>{
  darkMode: 'class',
  safelist: [
    {
      pattern: new RegExp(`^bg-(${TAG_COLORS})-(100|500)$`),
    },
    {
      pattern: new RegExp(`^bg-(${TAG_COLORS})-900$`),
      variants: ['dark'],
    },
    {
      pattern: new RegExp(`^text-(${TAG_COLORS})-800$`),
    },
    {
      pattern: new RegExp(`^text-(${TAG_COLORS})-300$`),
      variants: ['dark'],
    },
    {
      pattern: /^grid-cols-([1-9]|1[0-2])$/,
      variants: ['sm', 'md', 'lg', 'xl'],
    },
  ],
  theme: {
    extend: {
      colors: {
        'fg': 'rgba(var(--fg) / <alpha-value>)',
        'fg-dimmed': 'rgba(var(--fg-dimmed) / <alpha-value>)',
        'background': 'rgba(var(--background) / <alpha-value>)',
        'brand': {
          50: '#eaf4ec',
          100: '#cde3d1',
          200: '#afd2b4',
          300: '#91c198',
          400: '#7cb484',
          500: '#69a870',
          600: '#609966',
          700: '#56875a',
          800: '#4d7651',
          900: '#3f5640',
        },
      },
    },
  },
}
