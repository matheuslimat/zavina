import { BARRA, CORDOES as N, NOS as K, PAREDE, PECA } from '@/lib/franja'
import type { CharmMode } from '@/lib/threadState'
import { Enfeites, MAX } from './enfeites'
import { Franja } from './franja-fisica'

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
  uniform float uBack, uHalo;
  ${COMUM}
  out vec2 vUv, vP;
  out float vS, vH, vO, vL, vT;
  flat out float vI;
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
    vec2 dr, dp, dq;
    vec4 p, r;
    if (uBack > .5) {
      // segunda camada: cordões de trás, com outra textura e menos movimento
      float m = min(n + 2., ${N - 1}.), src = mod(n * 37. + 11., ${N}.);
      vec4 rr = curve(uRest, n, a.x, dq);
      vec4 pm = curve(uPos, m, a.x, dp), rm = curve(uRest, m, a.x, dr);
      p = vec4(rr.xy + (pm.xy - rm.xy) * .6 + vec2(3., -14. * a.x), 0., 0.);
      r = curve(uRest, src, a.x * .97, dr);
      r.z = min(r.z, 4.);
    } else {
      p = curve(uPos, n, a.x, dp);
      r = curve(uRest, n, a.x, dr);
    }
    float w = r.z + uHalo;
    vec2 q = p.xy + vec2(-dp.y, dp.x) * -a.y * w;
    vUv = r.xy + vec2(-dr.y, dr.x) * -a.y * w;
    vP = q; vS = a.y * w; vH = r.z; vO = p.z; vL = p.w; vT = a.x; vI = n;
    gl_Position = clip(q);
  }`

const CORDAO_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 vUv, vP;
  in float vS, vH, vO, vL, vT;
  flat in float vI;
  out vec4 o;
  uniform float uBack;
  ${COR}
  void main() {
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
    if (uBack > .5) { if (vI < 2. || vI > ${N - 12}.) discard; c *= .27 + .09 * sin(vI * 5.1); cover *= smoothstep(1., .985, vT); }
    // sombra curta sobre quem está atrás
    float halo = (1. - smoothstep(0., 7., d)) * .34 * moved * step(.02, vT) * smoothstep(1., .97, vT) * (1. - uBack);
    float al = cover + halo * (1. - cover);
    o = vec4(show(c) * cover, al);
  }`

const SOMBRA_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 vUv, vP; in float vS, vH, vO, vL, vT; flat in float vI;
  out vec4 o;
  uniform sampler2D uPeca;
  void main() { o = vec4(texture(uPeca, vUv / vec2(${PECA.w}., ${PECA.h}.), 1.).a * step(abs(vS), vH + .6)); }`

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
  in vec2 vP; in float vD; out vec4 o; ${COR}
  void main() {
    // o tecido cede de leve sob a mão
    vec2 to = vP - uHand.xy;
    vec2 p = vP + to * exp(-dot(to, to) / 5200.) * .055 * uHand.z;
    vec4 y = yarn(p, vP, -.6);
    float al = y.a * smoothstep(-7., 1., vD);
    o = vec4(show(y.rgb) * al, al);
  }`

const ENF_V = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 a; in vec4 b, c;
  ${COMUM}
  uniform float uShadow;
  out vec2 v; flat out vec3 vC;
  void main() {
    v = a * 2. - 1.;
    float r = b.z * mix(1.103, 1.62, uShadow);
    // a medalha gira no próprio eixo e estreita
    vec2 thin = vec2(c.x > 5.5 ? mix(.66, 1., smoothstep(0., .8, c.y)) : 1., 1.);
    float s = sin(b.w), k = cos(b.w);
    vec2 q = mat2(k, s, -s, k) * (v * thin) * r + b.xy + vec2(.3, .42) * b.z * uShadow * c.w;
    vC = c.xyz;
    gl_Position = clip(q);
  }`
const ENF_F = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 v; flat in vec3 vC; out vec4 o;
  uniform sampler2D uEnf; uniform float uShadow;
  vec4 cut(float n) { return texture(uEnf, (vec2(mod(n, 4.), floor(n / 4.)) + v * .5 + .5) / vec2(4., 2.), -.7); }
  void main() {
    if (uShadow > .5) {
      float d = length(v);
      float k = 1. - smoothstep(.2, 1., d);
      float al = (k * k * .55 + k * .16) * vC.z;
      o = vec4(vec3(.13, .055, .025) * al, al);
      return;
    }
    vec4 t = cut(vC.x);
    vec3 c = t.rgb;
    if (vC.x > 5.5) {
      // medalha: do âmbar na sombra ao dourado em cheio
      vec4 u = cut(7.);
      float f = smoothstep(.15, .95, vC.y + v.x * .35 - v.y * .25);
      c = mix(u.rgb * 1.15, t.rgb, f);
      float d = length(v) * 1.103;
      float rim = smoothstep(.86, .93, d);
      c = mix(c, vec3(1., .86, .45) * t.a * (.55 + .6 * smoothstep(-.4, .9, -v.x - v.y)), rim * .8);
      c += vec3(1., .85, .5) * t.a * .25 * smoothstep(.75, 1., vC.y);
    } else if (vC.x < 2.5) {
      // pérola: tira o reflexo da peça terracota e devolve o nácar
      float l = dot(c, vec3(.3, .59, .11));
      c = mix(c, vec3(l), .62);
      c = (c * 1.24 - .05 * t.a) * vec3(1.05, .955, .825);
    } else c *= vec3(1.1, 1., .86);
    o = vec4(min(c, vec3(t.a)), t.a);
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

async function bitmap(src: string, premultiply: boolean) {
  const r = await fetch(src)
  if (!r.ok) throw new Error(`${r.status} ${src}`)
  return createImageBitmap(await r.blob(), { premultiplyAlpha: premultiply ? 'premultiply' : 'none', colorSpaceConversion: 'none' })
}

export class Motor {
  readonly franja = new Franja()
  private enf = new Enfeites()
  private gl: WebGL2RenderingContext
  private prog!: Record<'parede' | 'cordao' | 'sombra' | 'borra' | 'bojo' | 'enf', Prog>
  private tex: Record<string, WebGLTexture> = {}
  private vao: Record<string, WebGLVertexArrayObject> = {}
  private fbo: { f: WebGLFramebuffer; t: WebGLTexture }[] = []
  private inst!: WebGLBuffer
  private view = { s: 1, x: 0, y: 0 }
  private from: Fio
  private to: Fio
  private sweep = 1e4
  mode: CharmMode = 'full'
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
    const dir = '/images/manequim/'
    const [w, p, e] = await Promise.all([bitmap(`${dir}parede.webp`, false), bitmap(`${dir}peca.webp`, false), bitmap(`${dir}enfeites.webp`, true)])
    if (gl.isContextLost()) throw new Error('contexto perdido')
    this.prog = {
      parede: program(gl, TELA_V, PAREDE_F), cordao: program(gl, CORDAO_V, CORDAO_F), sombra: program(gl, CORDAO_V, SOMBRA_F),
      borra: program(gl, TELA_V, BORRA_F), bojo: program(gl, BOJO_V, BOJO_F), enf: program(gl, ENF_V, ENF_F),
    }
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
    const image = (b: ImageBitmap) => {
      const t = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4)
      b.close()
      return t
    }
    const table = (d: Float32Array) => {
      const t = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, K, N, 0, gl.RGBA, gl.FLOAT, d)
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST)
      return t
    }
    this.tex = { parede: image(w), peca: image(p), enf: image(e), rest: table(this.franja.rest), pos: table(this.franja.pos) }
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
    this.geometry()
  }

  private buffer(d: Float32Array, use: number = this.gl.STATIC_DRAW) {
    const b = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, b)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, d, use)
    return b
  }

  private geometry() {
    const gl = this.gl
    const attr = (loc: number, n: number, stride = 0, off = 0, div = 0) => {
      if (loc < 0) return
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off)
      gl.vertexAttribDivisor(loc, div)
    }
    const make = (f: () => void) => { const v = gl.createVertexArray()!; gl.bindVertexArray(v); f(); return v }
    const quad = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])
    for (const k of ['parede', 'borra'] as const) this.vao[k] = make(() => { this.buffer(quad); attr(this.prog[k].a('a'), 2) })

    const seg: number[] = []
    for (let r = 0; r <= ROWS; r++) seg.push(r / ROWS, -1, r / ROWS, 1)
    // ordem embaralhada: cada cordão tem quem passe na frente e atrás
    const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => Math.sin(a * 91.7) - Math.sin(b * 91.7))
    for (const k of ['cordao', 'sombra'] as const) {
      this.vao[k] = make(() => {
        this.buffer(new Float32Array(seg)); attr(this.prog[k].a('a'), 2)
        this.buffer(new Float32Array(order)); attr(this.prog[k].a('i'), 1, 0, 0, 1)
      })
    }
    const edge = (x: number) => {
      for (let i = 1; i < BARRA.length; i++) if (x <= BARRA[i][0]) {
        const [a, b] = [BARRA[i - 1], BARRA[i]]
        return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
      }
      return BARRA[BARRA.length - 1][1]
    }
    const cup: number[] = []
    for (let x = 0; x <= PECA.w; x += 4) { const e = edge(x); cup.push(x, 0, e, x, e + 9, e) }
    this.vao.bojo = make(() => { this.buffer(new Float32Array(cup)); attr(this.prog.bojo.a('a'), 2, 12); attr(this.prog.bojo.a('b'), 1, 12, 8) })
    this.vao.enf = make(() => {
      this.buffer(quad); attr(this.prog.enf.a('a'), 2)
      this.inst = this.buffer(new Float32Array(MAX * 8), gl.DYNAMIC_DRAW)
      attr(this.prog.enf.a('b'), 4, 32, 0, 1); attr(this.prog.enf.a('c'), 4, 32, 16, 1)
    })
    gl.bindVertexArray(null)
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
    if (!this.still) this.franja.blow(0.22)
  }

  draw(dt: number) {
    const { gl, prog, tex, vao, franja } = this
    franja.still = this.still
    franja.advance(dt)
    this.enf.update(Math.min(dt, 0.04), this.mode, franja, this.still)
    this.sweep = Math.min(1e4, this.sweep + dt * 1700)

    gl.bindTexture(gl.TEXTURE_2D, tex.pos)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, K, N, gl.RGBA, gl.FLOAT, franja.pos)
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
    bind(p, 'uPos', tex.pos, 0); bind(p, 'uRest', tex.rest, 1); bind(p, 'uPeca', tex.peca, 2)
    gl.bindVertexArray(vao.sombra)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip, N)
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

    // 3. cordões de trás, da frente, e os bojos por cima
    gl.enable(gl.BLEND)
    const color = (q: Prog) => {
      gl.uniform4f(q.u('uView'), ...view)
      gl.uniform3f(q.u('uA'), ...this.from.rgb); gl.uniform3f(q.u('uB'), ...this.to.rgb)
      gl.uniform4f(q.u('uGs'), this.from.g, this.from.s, this.to.g, this.to.s)
      gl.uniform2f(q.u('uTone'), this.from.t, this.to.t)
      gl.uniform1f(q.u('uSweep'), this.sweep)
      gl.uniform3f(q.u('uHand'), franja.hand.x, franja.hand.y, franja.hand.on)
      bind(q, 'uPeca', tex.peca, 2)
    }
    p = prog.cordao
    gl.useProgram(p.p)
    color(p)
    bind(p, 'uPos', tex.pos, 0); bind(p, 'uRest', tex.rest, 1)
    gl.bindVertexArray(vao.cordao)
    gl.uniform1f(p.u('uBack'), 1)
    gl.uniform1f(p.u('uHalo'), 1.2)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip, N)
    gl.uniform1f(p.u('uBack'), 0)
    gl.uniform1f(p.u('uHalo'), 7)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip, N)
    p = prog.bojo
    gl.useProgram(p.p)
    color(p)
    gl.bindVertexArray(vao.bojo)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, (PECA.w / 4 + 1) * 2)

    // 4. pérolas e medalhas, com a sombra de cada uma
    if (this.enf.count) {
      p = prog.enf
      gl.useProgram(p.p)
      gl.uniform4f(p.u('uView'), ...view)
      bind(p, 'uEnf', tex.enf, 3)
      gl.bindVertexArray(vao.enf)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.inst)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.enf.data, 0, this.enf.count * 8)
      for (const k of [1, 0]) {
        gl.uniform1f(p.u('uShadow'), k)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.enf.count)
      }
    }
    gl.bindVertexArray(null)
  }

  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
}

const ROWS = 63
