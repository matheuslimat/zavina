/**
 * Um único fio, dois estados.
 *
 * O mesmo conjunto ordenado de pontos descreve (A) o monograma da Zavina e
 * (B) uma trama de crochê em carreiras de vai e vem. A cena 3D interpola de um
 * para o outro no vertex shader, então o logo literalmente vira tecido.
 */
import { CatmullRomCurve3, Vector3 } from 'three'

export const TEX_W = 128

type P3 = readonly [number, number, number]

/** Um ponto de crochê: avança 1 em x e sobe 1 carreira em y. */
const STITCH: readonly P3[] = [
  [0.02, 0.98, 0.06],
  [0.12, 0.5, -0.2],
  [0.42, 0.02, -0.12],
  [0.56, 0.12, 0.2],
  [0.36, 0.56, 0.36],
  [0.22, 0.98, 0.14],
  [0.54, 0.94, -0.12],
  [0.84, 0.46, 0.16],
  [1.04, 0.16, 0.12],
  [0.98, 0.6, -0.1],
  [0.7, 1.08, 0.18],
  [0.76, 1.2, 0.36],
]

/** Traço do Z do logo, em coordenadas do próprio logo (centro 0,0 e raio 1). */
const Z_STROKE: readonly (readonly [number, number])[] = [
  [-0.337, 0.349], [-0.41, 0.39], [-0.437, 0.425], [-0.37, 0.455], [-0.2, 0.472],
  [0.03, 0.474], [0.25, 0.456], [0.225, 0.472], [0.17, 0.43], [-0.05, 0.215],
  [-0.3, -0.03], [-0.5, -0.19], [-0.69, -0.3], [-0.665, -0.297], [-0.58, -0.262],
  [-0.3, -0.243], [0.03, -0.238], [0.32, -0.25], [0.6, -0.283], [0.928, -0.345],
]

export interface ThreadData {
  count: number
  rowsTex: number
  logo: Float32Array<ArrayBuffer>
  weave: Float32Array<ArrayBuffer>
}

export function buildThread(cols: number, rows: number, sub = 28): ThreadData {
  const ctrl: Vector3[] = []
  for (let r = 0; r < rows; r++) {
    const dir = r % 2 === 0 ? 1 : -1
    for (let c = 0; c < cols; c++) {
      const base = dir === 1 ? c : cols - c
      for (const [x, y, z] of STITCH) {
        ctrl.push(new Vector3(base + dir * x - cols / 2, r + y - rows / 2, z))
      }
    }
  }
  const total = cols * rows * sub
  const rowsTex = Math.ceil(total / TEX_W)
  const count = rowsTex * TEX_W

  const weave = new Float32Array(count * 4)
  sampleCatmull(ctrl, count, weave)

  // Logo: o Z termina encostado no aro e o fio segue dando três voltas nele.
  const zCurve = new CatmullRomCurve3(
    Z_STROKE.map(([x, y]) => new Vector3(x, y, 0)), false, 'catmullrom', 0.35,
  )
  const logo = new Float32Array(count * 4)
  const zEnd = Math.floor(count * 0.24)
  const a0 = Math.atan2(-0.345, 0.928)
  const v = new Vector3()
  for (let i = 0; i < count; i++) {
    if (i <= zEnd) {
      zCurve.getPointAt(i / zEnd, v)
      logo.set([v.x, v.y, 0.03, 0.8], i * 4)
    } else {
      const t = (i - zEnd) / (count - zEnd)
      const a = a0 + t * Math.PI * 2 * 3
      const R = 0.99 + 0.02 * Math.sin(a * 0.67 + 1.2)
      const thick = 0.75 + 0.35 * Math.sin(a * 0.5 + 0.6)
      logo.set([Math.cos(a) * R, Math.sin(a) * R + 0.008 * Math.sin(a * 0.34), 0.02 * Math.sin(a * 1.3), thick], i * 4)
    }
  }
  return { count, rowsTex, logo, weave }
}

/** Catmull-Rom reamostrada por comprimento de arco: a torção do fio fica uniforme. */
function sampleCatmull(p: Vector3[], count: number, out: Float32Array) {
  const n = p.length - 1
  const fine = count * 3
  const pts = new Float32Array(fine * 3)
  const len = new Float32Array(fine)
  for (let i = 0; i < fine; i++) {
    const f = (i / (fine - 1)) * n
    const k = Math.min(Math.floor(f), n - 1)
    const t = f - k
    const a = p[Math.max(k - 1, 0)], b = p[k], c = p[k + 1], d = p[Math.min(k + 2, n)]
    const cr = (w: number, x: number, y: number, z: number) =>
      0.5 * (2 * x + (y - w) * t + (2 * w - 5 * x + 4 * y - z) * t * t + (3 * x - w - 3 * y + z) * t * t * t)
    pts[i * 3] = cr(a.x, b.x, c.x, d.x)
    pts[i * 3 + 1] = cr(a.y, b.y, c.y, d.y)
    pts[i * 3 + 2] = cr(a.z, b.z, c.z, d.z)
    if (i) len[i] = len[i - 1] + Math.hypot(pts[i * 3] - pts[i * 3 - 3], pts[i * 3 + 1] - pts[i * 3 - 2], pts[i * 3 + 2] - pts[i * 3 - 1])
  }
  let j = 0
  for (let i = 0; i < count; i++) {
    const target = (i / (count - 1)) * len[fine - 1]
    while (j < fine - 2 && len[j + 1] < target) j++
    const u = Math.min(1, (target - len[j]) / Math.max(len[j + 1] - len[j], 1e-6))
    for (let q = 0; q < 3; q++) out[i * 4 + q] = pts[j * 3 + q] + (pts[j * 3 + 3 + q] - pts[j * 3 + q]) * u
    out[i * 4 + 3] = 1
  }
}
