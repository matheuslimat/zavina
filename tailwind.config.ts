import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        vinho: { DEFAULT: '#400000', fundo: '#2A0000', claro: '#6E1A14' },
        ouro: '#E0A35C',
        terracota: '#A33A12',
        candy: '#F3D768',
        nevoa: '#F3F0F1',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        marca: ['var(--font-marca)', 'serif'],
      },
      transitionTimingFunction: { fio: 'cubic-bezier(.2,.8,.2,1)' },
    },
  },
  plugins: [],
}

export default config
