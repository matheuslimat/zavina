export type CharmMode = 'none' | 'pearls' | 'full'

/** Valores vivos, lidos a cada quadro. Mutáveis para não re-renderizar o React. */
export interface ThreadState {
  morph: number
  charms: number
  color: string
  /** 1 enquanto o cursor está sobre o tecido. */
  press: number
  /** Posição do cursor no tecido, de -1 a 1. */
  px: number
  py: number
  /** Ligado quando o aparelho não acompanha: desliga a penugem. */
  lite?: boolean
}

export const threadState = (init: Partial<ThreadState> = {}): ThreadState => ({
  morph: 0, charms: 0, color: '#A33A12', press: 0, px: 0, py: 0, ...init,
})
