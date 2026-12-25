import { CORDOES } from '@/lib/franja'
import type { CharmMode } from '@/lib/threadState'
import type { Franja } from './franja-fisica'

type P = [number, number]
const BOJOS: P[][] = [
  [[60, 405], [120, 400], [270, 462], [362, 528], [362, 596], [296, 676], [222, 758], [142, 802], [128, 812], [80, 700], [54, 560]],
  [[408, 588], [426, 536], [522, 462], [640, 418], [790, 394], [842, 408], [832, 500], [802, 660], [776, 786], [772, 846], [715, 848], [650, 822], [590, 782], [512, 718], [446, 652]],
]
const inside = (p: P, poly: P[]) => {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

/** Recortes em enfeites.webp */
const PEARL = [0, 1, 2], GOLD = [3, 4, 5], MEDAL = 6

interface Drop { x: number; y: number; a: number; v: number; medal: boolean; seed: number }
interface Loose { x: number; y: number; seed: number }
interface Bead { i: number; t: number; gold: boolean; seed: number; r: number }

const STRIDE = 8
export const MAX = 260

export class Enfeites {
  /** x, y, raio, giro, recorte, brilho, opacidade, altura */
  readonly data = new Float32Array(MAX * STRIDE)
  count = 0
  private drops: Drop[] = []
  private loose: Loose[] = []
  private beads: Bead[] = []
  private pearls = 0
  private metal = 0
  private t = 0

  constructor() {
    let seed = 11
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let row = 0
    for (let y = 428; y < 850; y += 58, row++) {
      let col = 0
      for (let x = 30 + (row % 2) * 48; x < 890; x += 96, col++) {
        const p: P = [x + (rnd() - 0.5) * 26, y + (rnd() - 0.5) * 18]
        const s = rnd()
        const fits = BOJOS.some((b) => inside([p[0] - 14, p[1] - 13], b) && inside([p[0] + 14, p[1] + 13], b) && inside([p[0] + 14, p[1] - 13], b) && inside([p[0] - 14, p[1] + 13], b))
        if (!fits) continue
        if (row % 2 === 0 && (col + row / 2) % 2 === 0) this.drops.push({ x: p[0], y: p[1] + (s - 0.5) * 22, a: 0, v: 0, medal: true, seed: s })
        else if ((col * 2 + row * 3) % 5 < 2) this.loose.push({ x: p[0], y: p[1], seed: s })
      }
    }
    for (let i = 2; i < CORDOES - 2; i += 4) {
      const n = (i * 7) % 5
      this.beads.push({ i, t: 0.2 + 0.76 * (((i * 0.618) % 1)), gold: n === 1, seed: rnd(), r: 11.5 + rnd() * 2 })
    }
  }

  update(dt: number, mode: CharmMode, fr: Franja, still: boolean) {
    this.t += dt
    const e = still ? 1 : 1 - Math.exp(-dt * 3.2)
    this.pearls += ((mode === 'none' ? 0 : 1) - this.pearls) * e
    this.metal += ((mode === 'full' ? 1 : 0) - this.metal) * e
    this.count = 0
    const pop = (v: number, s: number) => {
      const k = Math.min(1, Math.max(0, v * 1.7 - s * 0.7))
      return k * (1 + 1.5 * (1 - k) * k)
    }
    for (const b of this.beads) {
      const k = pop(b.gold ? this.metal : this.pearls, b.seed)
      if (k < 0.02) continue
      const [x, y] = fr.at(b.i, b.t)
      this.put(x, y, (b.gold ? 8.6 : b.r) * k, 0, b.gold ? GOLD[b.i % 3] : PEARL[b.i % 3], 1, k, 1)
    }
    for (const l of this.loose) {
      const k = pop(this.pearls, l.seed)
      if (k > 0.02) this.put(l.x, l.y, (12.5 + l.seed * 2) * k, 0, PEARL[Math.floor(l.seed * 3) % 3], 1, k, 0.8)
    }
    const h = fr.hand
    for (const d of this.drops) {
      // pêndulo: a mão empurra, a brisa mexe de leve
      const n = 3
      for (let s = 0; s < n; s++) {
        const q = dt / n
        let f = -190 * Math.sin(d.a) - 2.6 * d.v + (still ? 0 : 1.4 * Math.sin(this.t * 1.7 + d.seed * 40))
        const dx = d.x + Math.sin(-d.a) * 50 - h.x, dy = d.y + 50 - h.y
        const r2 = dx * dx + dy * dy
        if (h.on > 0.01 && r2 < 4900) f += -Math.sign(dx || 1) * (1 - Math.sqrt(r2) / 70) * 230 * h.on
        d.v += f * q
        d.a += d.v * q
      }
      const k = pop(this.pearls, d.seed), m = pop(this.metal, d.seed)
      const sx = -Math.sin(d.a), cy = Math.cos(d.a)
      const at = (l: number): P => [d.x + sx * l, d.y + cy * l]
      if (k < 0.02) continue
      if (m > 0.02) {
        const [x, y] = at(74)
        // a medalha vira no balanço e pega o sol
        const flash = 0.5 + 0.5 * Math.sin(d.a * 9 + d.seed * 9 + this.t * (still ? 0 : 0.55))
        this.put(x, y, 19 * m, d.a, MEDAL, flash, m, 1.1)
      }
      const [ax, ay] = at(0), [bx, by] = at(19.5), [cx, cy2] = at(39)
      this.put(cx, cy2, 10.8 * k, 0, PEARL[1], 1, k, 1.1)
      if (m > 0.02) this.put(bx, by, 9 * m, 0, GOLD[Math.floor(d.seed * 3) % 3], 1, m, 1.1)
      if (m < 0.98) this.put(bx, by, 8.4 * k * (1 - m), 0, PEARL[2], 1, k, 1.1)
      this.put(ax, ay, 11 * k, 0, PEARL[0], 1, k, 1)
    }
  }

  private put(...v: [number, number, number, number, number, number, number, number]) {
    if (this.count >= MAX) return
    this.data.set(v, this.count++ * STRIDE)
  }
}
