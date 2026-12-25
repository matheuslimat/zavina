/**
 * Um único fio, dois estados.
 *
 * O mesmo conjunto ordenado de pontos descreve (A) o monograma da Zavina e
 * (B) uma trama de ponto baixo. Na cena, o fio se solta do monograma e vai
 * sendo trabalhado, ponto a ponto, na trama.
 */
import { CatmullRomCurve3, Vector3 } from 'three'
import { FRAME_B64, PATH_B64, ROW_HEIGHT, STITCH_SAMPLES as S } from './stitch'

export const TEX_W = 256

/** Traço do Z do logo, em coordenadas do próprio logo (centro 0,0 e raio 1). */
const Z_STROKE: readonly (readonly [number, number])[] = [
  [-0.337, 0.349], [-0.41, 0.39], [-0.437, 0.425], [-0.37, 0.455], [-0.2, 0.472],
  [0.03, 0.474], [0.25, 0.456], [0.225, 0.472], [0.17, 0.43], [-0.05, 0.215],
  [-0.3, -0.03], [-0.5, -0.19], [-0.69, -0.3], [-0.665, -0.297], [-0.58, -0.262],
  [-0.3, -0.243], [0.03, -0.238], [0.32, -0.25], [0.6, -0.283], [0.928, -0.345],
]

export function bytes(b64: string) {
  const s = atob(b64)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

export interface ThreadData {
  count: number
  rowsTex: number
  /** xyz do monograma e espessura relativa. */
  logo: Float32Array<ArrayBuffer>
  /** xyz da trama. */
  weave: Float32Array<ArrayBuffer>
  /** Normal de referência da seção do fio na trama. */
  frame: Float32Array<ArrayBuffer>
}

/** Ruído suave 1D: tira a regularidade de máquina dos pontos. */
const wobble = (x: number, seed: number) => {
  const h = (n: number) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 }
  const k = Math.floor(x), f = x - k, u = f * f * (3 - 2 * f)
  return h(k) + (h(k + 1) - h(k)) * u
}

export function buildThread(cols: number, rows: number): ThreadData {
  const path = new Int16Array(bytes(PATH_B64).buffer)
  const fr = new Int8Array(bytes(FRAME_B64).buffer)
  const total = cols * rows * S
  const rowsTex = Math.ceil(total / TEX_W)
  const count = rowsTex * TEX_W
  const weave = new Float32Array(count * 4)
  const frame = new Float32Array(count * 4)

  for (let i = 0; i < count; i++) {
    const n = Math.min(i, total - 1)
    const q = Math.floor(n / S), k = n % S
    const row = Math.floor(q / cols), c = q % cols
    const flip = row % 2 === 1
    const x = path[k * 3] / 8192, y = path[k * 3 + 1] / 8192, z = path[k * 3 + 2] / 8192
    const t = n / S
    const px = flip ? cols - 1 - c + (1 - x) : c + x
    weave[i * 4] = px - cols / 2 + 0.045 * wobble(t * 1.7, 1) + 0.05 * wobble(row * 1.3 + px * 0.21, 5)
    weave[i * 4 + 1] = (row - rows / 2) * ROW_HEIGHT + y + 0.04 * wobble(t * 1.9, 2) + 0.06 * wobble(px * 0.35 + row * 7.7, 3)
    weave[i * 4 + 2] = (flip ? -z : z) + 0.035 * wobble(t * 1.4, 4)
    frame[i * 4] = (flip ? -1 : 1) * fr[k * 3] / 127
    frame[i * 4 + 1] = fr[k * 3 + 1] / 127
    frame[i * 4 + 2] = (flip ? -1 : 1) * fr[k * 3 + 2] / 127
  }

  // Logo: o Z termina encostado no aro e o fio segue dando três voltas nele.
  const zCurve = new CatmullRomCurve3(Z_STROKE.map(([x, y]) => new Vector3(x, y, 0)), false, 'catmullrom', 0.35)
  const logo = new Float32Array(count * 4)
  const zEnd = Math.floor(count * 0.2)
  const a0 = Math.atan2(-0.345, 0.928)
  const v = new Vector3()
  for (let i = 0; i < count; i++) {
    if (i <= zEnd) {
      zCurve.getPointAt(i / zEnd, v)
      logo.set([v.x, v.y, 0.03, 0.85], i * 4)
    } else {
      const t = (i - zEnd) / (count - zEnd)
      const a = a0 + t * Math.PI * 2 * 3
      const R = 0.99 + 0.02 * Math.sin(a * 0.67 + 1.2)
      logo.set([Math.cos(a) * R, Math.sin(a) * R + 0.008 * Math.sin(a * 0.34), 0.02 * Math.sin(a * 1.3), 0.8 + 0.3 * Math.sin(a * 0.5 + 0.6)], i * 4)
    }
  }
  return { count, rowsTex, logo, weave, frame }
}
