import { NOS as K } from '@/lib/franja'

/** 1000 px da foto são cerca de 55 cm: a gravidade segue essa escala. */
const G = 17800
const DT = 1 / 240
const R = 62

export interface Mao { x: number; y: number; on: number }

/**
 * Cada cordão é uma corrente pendurada: a tensão em cada ponto é o peso do que
 * ainda falta até a ponta. Resolve só o deslocamento lateral; a altura sai do
 * comprimento, que nunca muda.
 */
export class Franja {
  readonly n: number
  readonly rest: Float32Array // x, y, meia largura
  readonly pos: Float32Array // x, y, separação dos vizinhos, inclinação
  private x: Float32Array
  private y: Float32Array
  private u: Float32Array // deslocamento lateral
  private v: Float32Array
  private a: Float32Array
  private seg: Float32Array // comprimento de cada trecho
  private len: Float32Array
  private side: Int8Array
  private hold: Float32Array
  private phase: Float32Array
  private acc = 0
  private t = 0
  private gust = 0
  still = false

  constructor(dados: { n: number; b64: string }, /** Mão da pessoa, em pixels da peça. */ readonly hand: Mao) {
    const N = this.n = dados.n
    const nos = () => new Float32Array(N * K)
    this.rest = new Float32Array(N * K * 4); this.pos = new Float32Array(N * K * 4)
    this.x = nos(); this.y = nos(); this.u = nos(); this.v = nos(); this.a = nos(); this.seg = nos()
    this.len = new Float32Array(N); this.side = new Int8Array(N); this.hold = new Float32Array(N); this.phase = new Float32Array(N)
    const s = atob(dados.b64)
    const raw = new Uint8Array(s.length)
    for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i)
    const d = new Int16Array(raw.buffer)
    for (let i = 0; i < N; i++) {
      let L = 0
      for (let k = 0; k < K; k++) {
        const q = i * K + k
        for (let c = 0; c < 3; c++) this.rest[q * 4 + c] = d[q * 3 + c] / 16
        if (k) L += this.seg[q] = Math.hypot(this.rest[q * 4] - this.rest[q * 4 - 4], this.rest[q * 4 + 1] - this.rest[q * 4 - 3])
      }
      this.len[i] = L / (K - 1)
      this.phase[i] = Math.sin(i * 12.9898) * 1.6
    }
    this.place()
    this.publish()
  }

  blow(v: number) { this.gust = Math.min(1, this.gust + v) }

  /** x do cordão i na altura y, e a que fração do comprimento. */
  private crossing(i: number, y: number) {
    const b = i * K
    if (y < this.y[b]) return null
    for (let k = 1; k < K; k++) {
      if (this.y[b + k] >= y) {
        const f = (y - this.y[b + k - 1]) / Math.max(1e-3, this.y[b + k] - this.y[b + k - 1])
        return { x: this.x[b + k - 1] + (this.x[b + k] - this.x[b + k - 1]) * f, t: (k - 1 + f) / (K - 1) }
      }
    }
    return null
  }

  advance(dt: number) {
    this.acc = Math.min(this.acc + dt, DT * 12)
    while (this.acc >= DT) { this.step(); this.acc -= DT }
    this.publish()
  }

  private place() {
    const { x, y, u, rest, seg } = this
    for (let i = 0; i < this.n; i++) {
      for (let k = 0; k < K; k++) {
        const q = i * K + k
        if (!k) { x[q] = rest[q * 4]; y[q] = rest[q * 4 + 1]; continue }
        const m = seg[q] * 0.94, want = rest[q * 4] + u[q] - x[q - 1]
        const dx = want > m ? m : want < -m ? -m : want
        x[q] = x[q - 1] + dx
        y[q] = y[q - 1] + Math.sqrt(seg[q] * seg[q] - dx * dx)
        u[q] = x[q] - rest[q * 4]
      }
    }
  }

  private step() {
    const { u, v, a, rest, hand } = this
    this.t += DT
    this.gust *= 0.994
    const breeze = this.still ? 0 : 80 + 1300 * this.gust
    for (let i = 0; i < this.n; i++) {
      const b = i * K, h = this.len[i], c = G / h
      const wind = breeze * (Math.sin(this.t * 0.9 + rest[b * 4] * 0.0045) + 0.5 * Math.sin(this.t * 2.3 + this.phase[i]))
      const l = i > 0 ? b - K : b, r = i < this.n - 1 ? b + K : b
      for (let k = 1; k < K; k++) {
        const q = b + k, below = K - 1 - k
        const up = c * (below + 0.5) * (u[q - 1] - u[q]), vu = v[q - 1] - v[q]
        const dn = below ? c * (below - 0.5) * (u[q + 1] - u[q]) : up, vd = below ? v[q + 1] - v[q] : vu
        // tensão, atrito dentro do cordão, vizinhos, ar e brisa
        a[q] = up + dn + 34 * (vu + vd)
          + 26 * ((u[l + k] + u[r + k]) * 0.5 - u[q]) + 2.4 * ((v[l + k] + v[r + k]) * 0.5 - v[q])
          - 1.5 * v[q] + wind
      }
    }
    for (let q = 0; q < this.n * K; q++) { v[q] += a[q] * DT; u[q] += v[q] * DT }
    this.place()
    if (hand.on > 0.01) { this.comb(); this.place() }
  }

  /** A mão abre a franja; esticado demais, o cordão escorrega e volta balançando. */
  private comb() {
    const { x, y, hand } = this
    for (let i = 0; i < this.n; i++) {
      const b = i * K
      if (this.hold[i] > 0) this.hold[i] -= DT
      const c = this.crossing(i, hand.y) ?? (y[b + K - 1] < hand.y && y[b + K - 1] > hand.y - R ? { x: x[b + K - 1], t: 1 } : null)
      if (!c || c.t < 0.02) { this.side[i] = 0; continue }
      const near = Math.abs(c.x - hand.x)
      if (near > R * 1.25) { this.side[i] = c.x > hand.x ? 1 : -1; continue }
      if (this.side[i] === 0) this.side[i] = c.x > hand.x ? 1 : -1
      const s = this.side[i]
      const restX = this.restAt(i, c.t)
      const limit = 26 + 210 * c.t + 30 * Math.sin(i * 7.7)
      if (this.hold[i] <= 0 && Math.abs(hand.x + s * R - restX) > limit) { this.hold[i] = 0.42; this.side[i] = -s as 1 | -1; continue }
      if (this.hold[i] > 0) continue
      for (let k = 1; k < K; k++) {
        const q = b + k, dy = y[q] - hand.y
        if (Math.abs(dy) >= R) continue
        const want = hand.x + s * Math.sqrt(R * R - dy * dy)
        const miss = (want - x[q]) * s
        if (miss > 0) {
          const m = s * miss * 0.12 * hand.on
          this.u[q] += m
          this.v[q] += (m / DT) * 0.1 - this.v[q] * 0.05
        }
      }
    }
  }

  private restAt(i: number, t: number) {
    const f = t * (K - 1), k = Math.min(K - 2, Math.floor(f)), q = (i * K + k) * 4
    return this.rest[q] + (this.rest[q + 4] - this.rest[q]) * (f - k)
  }

  /** Posição e inclinação num ponto do cordão, para as pérolas enfiadas nele. */
  at(i: number, t: number): [number, number, number] {
    const f = t * (K - 1), k = Math.min(K - 2, Math.floor(f)), u = f - k, q = i * K + k
    const dx = this.x[q + 1] - this.x[q], dy = this.y[q + 1] - this.y[q]
    return [this.x[q] + dx * u, this.y[q] + dy * u, Math.atan2(-dx, dy)]
  }

  private publish() {
    const { x, y, rest, pos } = this
    for (let i = 0; i < this.n; i++) {
      const b = i * K, l = i > 0 ? b - K : b, r = i < this.n - 1 ? b + K : b
      for (let k = 0; k < K; k++) {
        const q = b + k, d = x[q] - rest[q * 4]
        pos[q * 4] = x[q]; pos[q * 4 + 1] = y[q]
        const a = Math.abs(d - (x[l + k] - rest[(l + k) * 4])) + Math.abs(d - (x[r + k] - rest[(r + k) * 4]))
        pos[q * 4 + 2] = Math.min(1, Math.max(0, a - 1.2) / 9)
        pos[q * 4 + 3] = k ? (x[q] - x[q - 1]) / this.len[i] : 0
      }
    }
  }
}
