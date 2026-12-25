import { BARRA, NOS as K, PAREDE, PECA, SOLTA } from '@/lib/franja'
import { Franja, type Mao } from './franja-fisica'

/** Franja solta abaixo dos bojos, ou dobrada por cima deles. */
export type Forma = 'solta' | 'dobrada'

export interface Fio {
  /** Cor do fio sob o sol da foto, em luz linear. */
  rgb: [number, number, number]
  /** Contraste das dobras: fios escuros pedem mais. */
  g: number
  /** Brilho acetinado. */
  s: number
  /** Quanto da variação de tom da foto se mantém. */
  t: number
}

/** Enquadramento, igual ao object-position da imagem de espera. */
export const FOCO = [0.56, 1] as const

const COMUM = /* glsl */ `
  uniform vec4 uView; // escala x, y e deslocamento, da peça para a tela
  vec4 clip(vec2 p) { return vec4(p * uView.xy + uView.zw, 0., 1.); }
`
const COR = /* glsl */ `
  uniform sampler2D uPeca;
  uniform vec3 uA, uB;     // fio anterior e atual
  uniform vec4 uGs;        // contraste e brilho dos dois
  uniform vec2 uTone;
  uniform float uSweep;    // a cor nova escorre do bojo até as pontas
  uniform vec3 uHand;
  const vec2 SZ = vec2(${PECA.w}., ${PECA.h}.);
  const vec3 LW = vec3(.3, .59, .11);
  const vec3 MEAN = vec3(.843, .548, .133);
  vec3 dye(vec3 lin, float L, vec3 y, vec2 gs, float k) {
    vec3 tone = lin / max(L * MEAN, 1e-4);
    vec3 c = y * pow(L, gs.x) * mix(vec3(1.), clamp(tone, .4, 2.2), k);
    float hi = smoothstep(.7, 1.45, L);
    return c + vec3(1., .82, .56) * gs.y * hi * hi;
  }
  vec4 yarn(vec2 p, vec2 q, float bias) {
    vec4 t = texture(uPeca, p / SZ, bias);
    vec3 lin = pow(t.rgb, vec3(2.2));
    float L = dot(lin, LW) / dot(MEAN, LW);
    // relevo da própria trama: a luz acompanha a mão
    vec2 e = vec2(1.6, 0.);
    vec2 g = vec2(dot(texture(uPeca, (p + e.xy) / SZ, bias).rgb - texture(uPeca, (p - e.xy) / SZ, bias).rgb, LW),
                  dot(texture(uPeca, (p + e.yx) / SZ, bias).rgb - texture(uPeca, (p - e.yx) / SZ, bias).rgb, LW));
    vec2 to = uHand.xy - q;
    float r = length(to);
    L *= 1. + clamp(dot(g, -to / (r + 40.)) * 1.5, -.35, .45) * exp(-r * r / 52000.) * uHand.z;
    float k = smoothstep(uSweep - 420., uSweep, q.y);
    vec3 c = mix(dye(lin, L, uB, uGs.zw, uTone.y), dye(lin, L, uA, uGs.xy, uTone.x), k);
    return vec4(c, t.a);
  }
  vec3 show(vec3 c) { c = c / (1. + max(c - .8, 0.) * .55); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
`

const TELA_V = /* glsl */ `#version 300 es
  in vec2 a; out vec2 v; ${COMUM}
  uniform vec4 uRect;
  void main() { v = a; gl_Position = clip(uRect.xy + a * uRect.zw); }`

const PAREDE_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o;
  uniform sampler2D uParede, uSombra;
  void main() {
    vec3 c = texture(uParede, v).rgb;
    vec2 p = v * vec2(${PAREDE.w}., ${PAREDE.h}.) - vec2(${PAREDE.x}., 0.);
    vec3 lin = pow(c, vec3(2.2));
    // fim de tarde: a parede recua e a peça fica com o sol
    lin *= vec3(.44, .335, .30);
    vec2 s = (p - vec2(13., 9.)) / vec2(${PECA.w}., ${PECA.h}.);
    float sh = all(greaterThan(s, vec2(0.))) && all(lessThan(s, vec2(1.))) ? texture(uSombra, s).r : 0.;
    lin *= 1. - .72 * sh;
    o = vec4(pow(lin, vec3(1. / 2.2)), 1.);
  }`

const CORDAO_V = /* glsl */ `#version 300 es
  precision highp float;
  precision highp sampler2D;
  in vec2 a;  // posição no cordão, lado
  in float i; // cordão, já na ordem de profundidade
  uniform sampler2D uPos, uRest;
  uniform float uBack, uHalo, uN;
  uniform float uCai; // 0 recolhida, 1 toda caída
  ${COMUM}
  out vec2 vUv, vP;
  out float vS, vH, vO, vL, vT;
  flat out float vI, vG;
  vec4 pt(sampler2D s, float k, float n) { return texelFetch(s, ivec2(int(clamp(k, 0., ${K - 1}.)), int(n)), 0); }
  vec4 curve(sampler2D s, float n, float t, out vec2 d) {
    float f = t * ${K - 1}., k = min(floor(f), ${K - 2}.), u = f - k;
    vec4 a0 = pt(s, k - 1., n), b = pt(s, k, n), c = pt(s, k + 1., n), e = pt(s, k + 2., n);
    if (k < .5) a0 = 2. * b - c;
    if (k > ${K - 2.5}) e = 2. * c - b;
    d = normalize(.5 * ((c - a0) + 2. * (2. * a0 - 5. * b + 4. * c - e) * u + 3. * (3. * b - a0 - 3. * c + e) * u * u).xy + 1e-5);
    return .5 * (2. * b + (c - a0) * u + (2. * a0 - 5. * b + 4. * c - e) * u * u + (3. * b - a0 - 3. * c + e) * u * u * u);
  }
  void main() {
    float n = i;
    // o cordão entra pela borda: a ponta desce primeiro e puxa o resto
    float g = clamp(uCai * 1.4 - .4 * fract(n * .618), 0., 1.), T = a.x * g, X = 1. - g + T;
    vec2 dr, dp, dq;
    vec4 p, r;
    if (uBack > .5) {
      // segunda camada: cordões de trás, com outra textura e menos movimento
      float m = min(n + 2., uN - 1.), src = mod(n * 37. + 11., uN);
      vec4 rr = curve(uRest, n, T, dq);
      vec4 pm = curve(uPos, m, T, dp), rm = curve(uRest, m, T, dr);
      p = vec4(rr.xy + (pm.xy - rm.xy) * .6 + vec2(3., -14. * T), 0., 0.);
      r = curve(uRest, src, X * .97, dr);
      r.z = min(r.z, 4.);
    } else {
      p = curve(uPos, n, T, dp);
      r = curve(uRest, n, X, dr);
    }
    float w = r.z + uHalo;
    vec2 q = p.xy + vec2(-dp.y, dp.x) * -a.y * w;
    vUv = r.xy + vec2(-dr.y, dr.x) * -a.y * w;
    vP = q; vS = a.y * w; vH = r.z; vO = p.z; vL = p.w; vT = X; vI = n; vG = g;
    gl_Position = clip(q);
  }`

const CORDAO_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 vUv, vP;
  in float vS, vH, vO, vL, vT;
  flat in float vI, vG;
  out vec4 o;
  uniform float uBack, uFim, uAvulsos;
  ${COR}
  void main() {
    if (vG < .004) discard;
    float d = abs(vS) - vH;
    float moved = clamp(vO, 0., 1.);
    float inside = 1. - smoothstep(-.1, 1.1, d);
    vec4 y = yarn(vUv, vP, -.6);
    float dark = dot(texture(uPeca, vUv / SZ).rgb, LW);
    float cover = inside * y.a * smoothstep(.12, .3, dark);
    vec3 c = y.rgb;
    // solto dos vizinhos, o cordão mostra que é redondo e muda com o ângulo do sol
    float u = clamp(vS / max(vH, 1.), -1., 1.);
    c *= mix(1., (.76 + .34 * sqrt(1. - u * u * .92)) * (1. - .14 * u), moved);
    c *= 1. - .5 * clamp(vL, -.7, .7);
    if (uBack > .5) { if (vI < 2. || vI > uFim) discard; c *= .27 + .09 * sin(vI * 5.1); cover *= smoothstep(1., .985, vT); }
    // pontas avulsas da lateral só existem com a franja inteira caída
    if (vI > uAvulsos) cover *= smoothstep(.9, 1., vG);
    // sombra curta sobre quem está atrás
    float halo = (1. - smoothstep(0., 7., d)) * .34 * moved * step(.02, vT) * smoothstep(1., .97, vT) * (1. - uBack);
    float al = cover + halo * (1. - cover);
    o = vec4(show(c) * cover, al);
  }`

const SOMBRA_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 vUv, vP; in float vS, vH, vO, vL, vT; flat in float vI, vG;
  out vec4 o;
  uniform sampler2D uPeca; uniform float uAvulsos;
  void main() { if (vI > uAvulsos && vG < 1.) discard; o = vec4(texture(uPeca, vUv / vec2(${PECA.w}., ${PECA.h}.), 1.).a * step(abs(vS), vH + .6) * step(.004, vG)); }`

const BORRA_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uD;
  void main() {
    float s = 0., w = 0.;
    for (int k = -7; k <= 7; k++) { float g = exp(-float(k * k) / 18.); s += texture(uT, v + uD * float(k)).r * g; w += g; }
    o = vec4(s / w);
  }`

const BOJO_V = /* glsl */ `#version 300 es
  in vec2 a; in float b; ${COMUM}
  out vec2 vP; out float vD;
  void main() { vP = a; vD = b - a.y; gl_Position = clip(a); }`
const BOJO_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 vP; in float vD; out vec4 o; uniform float uAl; ${COR}
  void main() {
    // o tecido cede de leve sob a mão
    vec2 to = vP - uHand.xy;
    vec2 p = vP + to * exp(-dot(to, to) / 5200.) * .055 * uHand.z;
    vec4 y = yarn(p, vP, -.6);
    float al = y.a * smoothstep(-7., 1., vD) * uAl;
    o = vec4(show(y.rgb) * al, al);
  }`

/** Plaquinha: centro e giro medidos no decote, ao lado da alça. */
const PLACA = { x: 498.5, y: 497, giro: -0.5227, w: 62, h: 12.9 }
const PLACA_V = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 a; ${COMUM}
  uniform vec3 uHand; uniform float uSombra;
  out vec2 v;
  void main() {
    vec2 m = vec2(${PLACA.w.toFixed(1)}, ${PLACA.h.toFixed(1)}) + uSombra * 9.;
    v = (a * 2. - 1.) * m;
    float s = sin(${PLACA.giro}), k = cos(${PLACA.giro});
    vec2 c = vec2(${PLACA.x}, ${PLACA.y});
    // acompanha o tecido, que cede sob a mão
    vec2 to = c - uHand.xy;
    c -= to * exp(-dot(to, to) / 5200.) * .055 * uHand.z;
    gl_Position = clip(c + mat2(k, s, -s, k) * v + uSombra * vec2(1.6, 2.6));
  }`
const PLACA_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o;
  uniform sampler2D uPlaca; uniform vec3 uHand; uniform float uSombra, uAl, uLuz;
  void main() {
    vec2 m = vec2(${PLACA.w.toFixed(1)}, ${PLACA.h.toFixed(1)});
    if (uSombra > .5) {
      float d = length(max(abs(v) - m + 3., 0.)) - 3.;
      float k = 1. - smoothstep(-2.5, 6.5, d);
      float al = k * k * .62 * uAl;
      o = vec4(vec3(.12, .05, .02) * al, al);
      return;
    }
    vec4 t = texture(uPlaca, v / m * .5 + .5, -.8);
    vec3 c = pow(t.rgb, vec3(2.2)) * vec3(1.12, .93, .66);
    // metal escovado: o reflexo corre quando a mão ou a luz se move
    float f = v.x * .021 + v.y * .03 - uLuz;
    float b = exp(-f * f * 9.) + .5 * exp(-(f + .75) * (f + .75) * 40.);
    c *= 1.02 + .6 * b;
    c = pow(clamp(c / (1. + max(c - .8, 0.) * .5), 0., 1.), vec3(1. / 2.2));
    float al = t.a * uAl;
    o = vec4(c * al, al);
  }`

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const sh = gl.createShader(t)!
    gl.shaderSource(sh, s)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader')
    gl.attachShader(p, sh)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link')
  const cache = new Map<string, WebGLUniformLocation | null>()
  return {
    p,
    u: (n: string) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n)! },
    a: (n: string) => gl.getAttribLocation(p, n),
  }
}
type Prog = ReturnType<typeof program>

async function bitmap(src: string) {
  const r = await fetch(src)
  if (!r.ok) throw new Error(`${r.status} ${src}`)
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
}

interface Peca { franja: Franja; img: WebGLTexture; rest: WebGLTexture; pos: WebGLTexture; fios: WebGLVertexArrayObject; sombra: WebGLVertexArrayObject; fixo: WebGLVertexArrayObject }

const DIR = '/images/manequim/'
const passo = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export class Motor {
  /** Mão da pessoa, em pixels da peça. Vale para as duas formas. */
  readonly hand: Mao = { x: 0, y: 0, on: 0 }
  private gl: WebGL2RenderingContext
  private prog!: Record<'parede' | 'cordao' | 'sombra' | 'borra' | 'bojo' | 'placa', Prog>
  private tex: Record<string, WebGLTexture> = {}
  private vao: Record<string, WebGLVertexArrayObject> = {}
  private fbo: { f: WebGLFramebuffer; t: WebGLTexture }[] = []
  private formas: Partial<Record<Forma, Peca>> = {}
  private pedido: Promise<void> | null = null
  private view = { s: 1, x: 0, y: 0 }
  private from: Fio
  private to: Fio
  private sweep = 1e4
  private alvo: Forma = 'solta'
  /** 0 com a franja solta, 1 com ela dobrada. */
  private dobra = 0
  private t = 0
  still = false
  private readonly sw = 304
  private readonly sh = 618

  constructor(private cv: HTMLCanvasElement, fio: Fio) {
    const gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
    if (!gl) throw new Error('sem WebGL2')
    this.gl = gl
    this.from = this.to = fio
  }

  async load() {
    const gl = this.gl
    const [w, p, l] = await Promise.all([bitmap(`${DIR}parede.webp`), bitmap(`${DIR}peca.webp`), bitmap(`${DIR}placa.webp`)])
    if (gl.isContextLost()) throw new Error('contexto perdido')
    this.prog = {
      parede: program(gl, TELA_V, PAREDE_F), cordao: program(gl, CORDAO_V, CORDAO_F), sombra: program(gl, CORDAO_V, SOMBRA_F),
      borra: program(gl, TELA_V, BORRA_F), bojo: program(gl, BOJO_V, BOJO_F), placa: program(gl, PLACA_V, PLACA_F),
    }
    this.tex = { parede: this.image(w), placa: this.image(l) }
    for (let i = 0; i < 2; i++) {
      const t = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.sw, this.sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR)
      for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE)
      const f = gl.createFramebuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, f)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
      this.fbo.push({ f, t })
    }
    for (const k of ['parede', 'borra', 'placa'] as const) this.vao[k] = this.make(() => { this.buffer(QUAD); this.attr(this.prog[k].a('a'), 2) })
    gl.bindVertexArray(null)
    this.formas.solta = this.montar(SOLTA, p, BARRA)
  }

  /** A segunda forma só é baixada quando faz falta. */
  carregarDobra() {
    return this.pedido ??= (async () => {
      const [d, img] = await Promise.all([import('@/lib/franja-dobrada'), bitmap(`${DIR}dobrada.webp`)])
      if (this.gl.isContextLost()) return
      this.formas.dobrada = this.montar(d.DOBRADA, img, d.BORDA)
    })().catch((e) => { this.pedido = null; throw e })
  }

  private image(b: ImageBitmap) {
    const gl = this.gl, t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4)
    b.close()
    return t
  }

  /** Imagem, física e malhas de uma das formas. */
  private montar(dados: { n: number; b64: string }, b: ImageBitmap, barra: [number, number][]): Peca {
    const gl = this.gl, franja = new Franja(dados, this.hand), N = franja.n
    const table = (d: Float32Array) => {
      const t = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, K, N, 0, gl.RGBA, gl.FLOAT, d)
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST)
      return t
    }
    const seg: number[] = []
    for (let r = 0; r <= ROWS; r++) seg.push(r / ROWS, -1, r / ROWS, 1)
    // ordem embaralhada: cada cordão tem quem passe na frente e atrás
    const order = Array.from({ length: N }, (_, i) => i).sort((p, q) => Math.sin(p * 91.7) - Math.sin(q * 91.7))
    const tiras = (k: 'cordao' | 'sombra') => this.make(() => {
      this.buffer(new Float32Array(seg)); this.attr(this.prog[k].a('a'), 2)
      this.buffer(new Float32Array(order)); this.attr(this.prog[k].a('i'), 1, 0, 0, 1)
    })
    const edge = (x: number) => {
      for (let i = 1; i < barra.length; i++) if (x <= barra[i][0]) {
        const [p, q] = [barra[i - 1], barra[i]]
        return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])
      }
      return barra[barra.length - 1][1]
    }
    const cup: number[] = []
    for (let x = 0; x <= PECA.w; x += 4) { const e = edge(x); cup.push(x, 0, e, x, e + 9, e) }
    const fixo = this.make(() => { this.buffer(new Float32Array(cup)); this.attr(this.prog.bojo.a('a'), 2, 12); this.attr(this.prog.bojo.a('b'), 1, 12, 8) })
    const peca = { franja, img: this.image(b), rest: table(franja.rest), pos: table(franja.pos), fios: tiras('cordao'), sombra: tiras('sombra'), fixo }
    gl.bindVertexArray(null)
    return peca
  }

  private attr(loc: number, n: number, stride = 0, off = 0, div = 0) {
    if (loc < 0) return
    const gl = this.gl
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off)
    gl.vertexAttribDivisor(loc, div)
  }

  private make(f: () => void) {
    const v = this.gl.createVertexArray()!
    this.gl.bindVertexArray(v)
    f()
    return v
  }

  private buffer(d: Float32Array, use: number = this.gl.STATIC_DRAW) {
    const b = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, b)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, d, use)
    return b
  }

  resize(w: number, h: number) {
    this.cv.width = w
    this.cv.height = h
    const s = Math.max(w / PAREDE.w, h / PAREDE.h)
    this.view = { s, x: (w - PAREDE.w * s) * FOCO[0] + PAREDE.x * s, y: (h - PAREDE.h * s) * FOCO[1] }
  }

  /** Da tela (0 a 1) para pixels da peça. */
  toPiece(u: number, v: number): [number, number] {
    return [(u * this.cv.width - this.view.x) / this.view.s, (v * this.cv.height - this.view.y) / this.view.s]
  }

  /** De pixels da peça para a tela (0 a 1). */
  toScreen(x: number, y: number): [number, number] {
    return [(x * this.view.s + this.view.x) / this.cv.width, (y * this.view.s + this.view.y) / this.cv.height]
  }

  dye(f: Fio) {
    if (f === this.to) return
    this.from = this.to
    this.to = f
    this.sweep = this.still ? 1e4 : 330
    this.blow(0.22)
  }

  blow(v: number) { if (!this.still) for (const f of Object.values(this.formas)) f.franja.blow(v) }

  /** Troca a forma de usar; a franja passa por cima da borda e cai. */
  async vestir(f: Forma) {
    this.alvo = f
    if (f === 'dobrada') await this.carregarDobra()
    if (this.alvo !== f) return
    if (this.still) this.dobra = f === 'dobrada' ? 1 : 0
    this.blow(0.5)
  }

  draw(dt: number) {
    const { gl, prog, tex, vao } = this
    this.t += dt
    this.sweep = Math.min(1e4, this.sweep + dt * 1700)
    const quer = this.alvo === 'dobrada' && this.formas.dobrada ? 1 : 0
    this.dobra += Math.max(-dt / 1.5, Math.min(dt / 1.5, quer - this.dobra))
    const d = this.dobra
    // uma recolhe enquanto a outra cai, com um respiro entre as duas
    const ativas = ([['solta', 1 - passo(0, 0.6, d)], ['dobrada', passo(0.22, 1, d)]] as const)
      .flatMap(([k, cai]) => { const f = this.formas[k]; return f && cai > 0 ? [{ k, cai, ...f }] : [] })
    for (const f of ativas) {
      f.franja.still = this.still
      f.franja.advance(dt)
      gl.bindTexture(gl.TEXTURE_2D, f.pos)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, K, f.franja.n, gl.RGBA, gl.FLOAT, f.franja.pos)
    }
    const bind = (p: Prog, n: string, t: WebGLTexture, u: number) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), u) }
    const strip = (ROWS + 1) * 2

    // 1. sombra da franja, borrada
    gl.disable(gl.BLEND)
    gl.viewport(0, 0, this.sw, this.sh)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[0].f)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    let p = prog.sombra
    gl.useProgram(p.p)
    gl.uniform4f(p.u('uView'), 2 / PECA.w, 2 / PECA.h, -1, -1)
    gl.uniform1f(p.u('uBack'), 0)
    gl.uniform1f(p.u('uHalo'), 0.6)
    for (const f of ativas) {
      gl.uniform1f(p.u('uN'), f.franja.n); gl.uniform1f(p.u('uCai'), f.cai)
      gl.uniform1f(p.u('uAvulsos'), f.k === 'solta' ? f.franja.n - 10 : 1e4)
      bind(p, 'uPos', f.pos, 0); bind(p, 'uRest', f.rest, 1); bind(p, 'uPeca', f.img, 2)
      gl.bindVertexArray(f.sombra)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip, f.franja.n)
    }
    gl.disable(gl.BLEND)
    p = prog.borra
    gl.useProgram(p.p)
    gl.uniform4f(p.u('uView'), 2, 2, -1, -1)
    gl.uniform4f(p.u('uRect'), 0, 0, 1, 1)
    gl.bindVertexArray(vao.borra)
    for (const [src, dst, dx, dy] of [[0, 1, 1 / this.sw, 0], [1, 0, 0, 1 / this.sh]] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[dst].f)
      bind(p, 'uT', this.fbo[src].t, 0)
      gl.uniform2f(p.u('uD'), dx, dy)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    // 2. parede e manequim
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    const W = this.cv.width, H = this.cv.height, { s, x, y } = this.view
    gl.viewport(0, 0, W, H)
    const view = [(2 * s) / W, (-2 * s) / H, (2 * x) / W - 1, 1 - (2 * y) / H] as const
    p = prog.parede
    gl.useProgram(p.p)
    gl.uniform4f(p.u('uView'), ...view)
    gl.uniform4f(p.u('uRect'), -PAREDE.x, 0, PAREDE.w, PAREDE.h)
    bind(p, 'uParede', tex.parede, 0); bind(p, 'uSombra', this.fbo[0].t, 1)
    gl.bindVertexArray(vao.parede)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    gl.enable(gl.BLEND)
    const color = (q: Prog, img: WebGLTexture) => {
      gl.useProgram(q.p)
      gl.uniform4f(q.u('uView'), ...view)
      gl.uniform3f(q.u('uA'), ...this.from.rgb); gl.uniform3f(q.u('uB'), ...this.to.rgb)
      gl.uniform4f(q.u('uGs'), this.from.g, this.from.s, this.to.g, this.to.s)
      gl.uniform2f(q.u('uTone'), this.from.t, this.to.t)
      gl.uniform1f(q.u('uSweep'), this.sweep)
      gl.uniform3f(q.u('uHand'), this.hand.x, this.hand.y, this.hand.on)
      bind(q, 'uPeca', img, 2)
    }
    const fios = (f: (typeof ativas)[number]) => {
      const q = prog.cordao
      color(q, f.img)
      gl.uniform1f(q.u('uN'), f.franja.n); gl.uniform1f(q.u('uCai'), f.cai)
      gl.uniform1f(q.u('uFim'), f.franja.n - (f.k === 'solta' ? 12 : 9))
      gl.uniform1f(q.u('uAvulsos'), f.k === 'solta' ? f.franja.n - 10 : 1e4)
      bind(q, 'uPos', f.pos, 0); bind(q, 'uRest', f.rest, 1)
      gl.bindVertexArray(f.fios)
      for (const [back, halo] of [[1, 1.2], [0, 7]]) {
        gl.uniform1f(q.u('uBack'), back); gl.uniform1f(q.u('uHalo'), halo)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip, f.franja.n)
      }
    }
    const fixo = (f: Peca, al: number) => {
      color(prog.bojo, f.img)
      gl.uniform1f(prog.bojo.u('uAl'), al)
      gl.bindVertexArray(f.fixo)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (PECA.w / 4 + 1) * 2)
    }

    // 3. franja solta, bojos por cima e a plaquinha no decote
    const solta = ativas.find((f) => f.k === 'solta'), dobrada = ativas.find((f) => f.k === 'dobrada')
    if (solta) fios(solta)
    fixo(this.formas.solta!, 1)
    const al = 1 - passo(0.5, 0.8, d)
    if (al > 0) {
      p = prog.placa
      gl.useProgram(p.p)
      gl.uniform4f(p.u('uView'), ...view)
      gl.uniform3f(p.u('uHand'), this.hand.x, this.hand.y, this.hand.on)
      gl.uniform1f(p.u('uAl'), al)
      gl.uniform1f(p.u('uLuz'), (this.still ? 0.2 : 1.5 * Math.sin(this.t * 0.45)) + this.hand.on * (this.hand.x - PLACA.x) * 0.004)
      bind(p, 'uPlaca', tex.placa, 3)
      gl.bindVertexArray(vao.placa)
      for (const k of [1, 0]) { gl.uniform1f(p.u('uSombra'), k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    }

    // 4. franja dobrada: cobre os bojos e a plaquinha
    if (dobrada) { fios(dobrada); fixo(dobrada, passo(0.18, 0.34, d)) }
    gl.bindVertexArray(null)
  }

  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
}

const ROWS = 63
const QUAD = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])
