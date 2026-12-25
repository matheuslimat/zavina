import { TEX_W } from '@/lib/thread'
import { STITCH_LENGTH, STITCH_SAMPLES, YARN_RADIUS } from '@/lib/stitch'

const f = (n: number) => n.toFixed(5)

/** Voltas de torção por amostra: um passo a cada 7,4 raios do fio. */
const PITCH = 7.4
const TW_WEAVE = STITCH_LENGTH / STITCH_SAMPLES / (PITCH * YARN_RADIUS)
const TW_LOGO = 0.007

/** Movimento do tecido: respira devagar e cede onde a pessoa toca. */
export const DRAPE = /* glsl */ `
  uniform float uTime;
  uniform float uWave;
  uniform vec2 uPointer;
  uniform float uPress;
  vec3 drape(vec3 p, float e) {
    float w = sin(p.x * .33 + uTime * .4) * .3 + sin(p.y * .47 + p.x * .21 - uTime * .33) * .24;
    p.z += w * e * uWave;
    vec2 d = p.xy - uPointer;
    float g = exp(-dot(d, d) / 3.2) * uPress * e;
    p.z -= g * .85;
    p.xy -= d * g * .1;
    return p;
  }
`

/**
 * Posição, referencial e fase de torção de qualquer ponto do fio.
 * uFront é o ponto que está sendo trabalhado agora: antes dele é trama,
 * depois dele o fio ainda está no monograma.
 */
const CORE = /* glsl */ `
  uniform sampler2D uLogo, uWeave, uFrame;
  uniform float uCount, uFront, uBand, uLogoScale, uRLogo;
  ${DRAPE}
  const float RW = ${f(YARN_RADIUS)};
  vec4 fetchAt(sampler2D s, float i) {
    return texelFetch(s, ivec2(int(mod(i, ${TEX_W}.)), int(floor(i / ${TEX_W}.))), 0);
  }
  float prog(float i) { return clamp((uFront - i) / uBand, 0., 1.); }
  vec3 centre(float i, out float e, out float r) {
    i = clamp(i, 0., uCount - 1.);
    float x = prog(i);
    e = x * x * (3. - 2. * x);
    vec4 a = fetchAt(uLogo, i);
    vec3 A = vec3(a.xy * uLogoScale, a.z + 2.4);
    vec3 B = fetchAt(uWeave, i).xyz;
    vec3 p = mix(A, B, e);
    float arc = sin(3.14159 * x);
    p.z += arc * 1.5;
    p.y -= arc * .55;
    r = mix(a.w * uRLogo, RW, smoothstep(.2, 1., x));
    return drape(p, e);
  }
  // Voltas de torção acumuladas até i. A taxa muda onde o fio muda de espessura.
  float G(float x) { return x * x * x - .5 * x * x * x * x; }
  float twist(float i) {
    float s = max(uFront - uBand, 0.);
    float I = i <= s ? i : s + uBand * (G(prog(s)) - G(prog(i)));
    return ${f(TW_LOGO)} * i + ${f(TW_WEAVE - TW_LOGO)} * I;
  }
  void yarn(float i, out vec3 p, out vec3 T, out vec3 N, out float e, out float r) {
    float x1, x2;
    p = centre(i, e, r);
    T = normalize(centre(i + 1., x1, x2) - centre(i - 1., x1, x2) + vec3(1e-6));
    N = mix(vec3(0., 0., 1.), fetchAt(uFrame, clamp(floor(i + .5), 0., uCount - 1.)).xyz, e);
    N = normalize(N - T * dot(N, T) + vec3(1e-6));
  }
`

export const YARN_VERT = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  attribute vec2 aT; // x: índice no fio, y: ângulo na seção, em voltas
  ${CORE}
  uniform float uCols;
  varying vec3 vN, vT, vP;
  varying vec2 vUv, vXY;
  varying float vE, vI, vA;
  flat varying float vSide;
  void main() {
    vec3 p, T, N; float e, r;
    yarn(aT.x, p, T, N, e, r);
    vec3 B = cross(T, N);
    float a = aT.y * 6.2831853;
    vec3 dir = cos(a) * N + sin(a) * B;
    vec4 mv = modelViewMatrix * vec4(p + dir * r, 1.);
    vN = normalMatrix * dir;
    vT = normalMatrix * T;
    vP = mv.xyz;
    vUv = vec2(twist(aT.x), aT.y);
    vI = aT.x; vA = aT.y; vE = e;
    vXY = fetchAt(uWeave, aT.x).xy;
    vSide = mod(floor(aT.x / (uCols * ${STITCH_SAMPLES}.)), 2.);
    gl_Position = projectionMatrix * mv;
  }
`

const LIGHT = /* glsl */ `
  uniform sampler2D uLight, uDetail, uContact;
  uniform vec3 uGold, uYarn;
  uniform vec4 uFabric; // largura e altura da trama, liga dos enfeites, amostras por carreira
  // ambiente e sombra assados na trama, mais a sombra das pérolas
  vec2 baked(float i, float ang, float side, vec2 xy, float e) {
    vec4 b = texture2D(uLight, vec2((i + .5) / ${STITCH_SAMPLES}., ang + .5 / 24.));
    vec2 l = mix(b.xy, b.zw, side);
    float c = texture2D(uContact, xy / uFabric.xy + .5).r * uFabric.z;
    l *= vec2(1. - .6 * c, 1. - .92 * c);
    // A última carreira ainda não tem outra por cima: recebe mais luz
    float open = 1. - smoothstep(.2, 1.4, (uFront - i) / uFabric.w);
    l = mix(l + vec2(.05, 0.), max(l, vec2(.5, .45)), open);
    return mix(vec2(.8, .9), l, e);
  }
`

export const YARN_FRAG = /* glsl */ `
  precision highp float;
  uniform float uFront;
  ${LIGHT}
  varying vec3 vN, vT, vP;
  varying vec2 vUv, vXY;
  varying float vE, vI, vA;
  flat varying float vSide;
  void main() {
    vec3 V = normalize(-vP), N0 = normalize(vN), T = normalize(vT);
    vec3 B = normalize(cross(T, N0));
    vec4 d = texture2D(uDetail, vUv);
    vec2 slope = (d.xy * 2. - 1.) * 3.2;
    vec3 N = normalize(N0 - slope.x * T - slope.y * B);
    vec2 l = baked(vI, vA, vSide, vXY, vE);

    vec3 L = normalize(vec3(-.42, .62, .66));
    float nl = dot(N, L);
    float key = clamp((nl + .22) / 1.22, 0., 1.) * l.y;
    float hemi = .72 + .28 * N.y;
    float cav = d.z;

    vec3 alb = mix(uGold, uYarn, smoothstep(.35, .75, vE)) * (.84 + .3 * d.w);
    // Luz que rebate dentro do fio sai mais saturada nos vãos
    vec3 amb = vec3(.46, .36, .31) * l.x * hemi;
    vec3 bounce = alb * .5 * (1. - l.x) * (.16 + .5 * l.y);
    vec3 c = alb * (vec3(1.5, 1.3, 1.08) * key + amb + bounce) * mix(.12, 1., cav);

    // Brilho alongado das fibras (Kajiya-Kay), discreto no algodão e forte no fio dourado
    vec3 F = normalize(T + B * (.62 + .5 * (d.w - .5)));
    vec3 H = normalize(L + V);
    float th = dot(F, H), sn = sqrt(max(0., 1. - th * th));
    float sp = pow(sn, mix(60., 26., vE)) * smoothstep(-.2, .5, nl) * cav * l.y;
    c += sp * mix(vec3(1.5, 1.12, .66) * (.35 + d.w), mix(alb, vec3(1., .9, .8), .16) * .2, vE);

    // Penugem: a borda do fio clareia contra a luz
    float rim = pow(1. - clamp(dot(N0, V), 0., 1.), 3.);
    c += alb * rim * (.3 * l.x + .2 * l.y);
    c *= mix(1., .9 + .1 * smoothstep(-2., 2., vXY.y), vE);
    gl_FragColor = vec4(c / (1. + max(c - .82, 0.) * .7), 1.);
    #include <colorspace_fragment>
  }
`

/** Fibras soltas: fitas finíssimas que nascem na superfície do fio. */
export const HAIR_VERT = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  attribute vec4 aRoot; // índice no fio, ângulo, semente, semente
  attribute vec2 aK;    // posição ao longo da fibra, lado da fita
  ${CORE}
  uniform float uCols, uPx;
  ${LIGHT}
  varying vec3 vC;
  varying float vA;
  void main() {
    vec3 p, T, N; float e, r;
    yarn(aRoot.x, p, T, N, e, r);
    vec3 B = cross(T, N);
    float a = aRoot.y * 6.2831853;
    vec3 dir = cos(a) * N + sin(a) * B, tan2 = cross(T, dir);
    float s1 = aRoot.z, s2 = aRoot.w, k = aK.x;
    float len = r * mix(.22, 1.35, s1 * s1 * s1 * s1) ;
    vec3 g = normalize(dir * mix(.2, 1., s2) + T * (fract(s1 * 7.3) * 2. - 1.) * 1.1 + tan2 * (fract(s2 * 9.1) * 2. - 1.) * .9);
    vec3 cu = normalize(tan2 * (fract(s1 * 17.7) - .5) + T * (fract(s2 * 23.3) - .5) + dir * .25);
    vec3 q = p + dir * r * .96 + g * len * k + cu * len * k * k * .9;
    vec3 q2 = q + (g + cu * 1.8 * k) * .01;
    vec4 m0 = modelViewMatrix * vec4(q, 1.), m1 = modelViewMatrix * vec4(q2, 1.);
    vec4 c0 = projectionMatrix * m0;
    vec2 t2 = normalize((m1.xyz / -m1.z - m0.xyz / -m0.z).xy + 1e-7);
    // Nunca mais fina que um pixel: o que falta de largura vira transparência
    float px = uPx * -m0.z, w = max(.0056 * r / RW, px * .9);
    m0.xy += vec2(-t2.y, t2.x) * aK.y * w * .5;
    gl_Position = projectionMatrix * m0;
    float side = mod(floor(aRoot.x / (uCols * ${STITCH_SAMPLES}.)), 2.);
    vec2 l = baked(aRoot.x, aRoot.y, side, fetchAt(uWeave, aRoot.x).xy, e);
    vec3 alb = mix(uGold, uYarn, smoothstep(.35, .75, e));
    vC = (alb * 1.05 + .035) * (l.y * 1.1 + l.x * .55);
    vA = .8 * (.0056 / max(w, .0056)) * (1. - .75 * k) * mix(.25, 1., e);
  }
`

export const HAIR_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vC;
  varying float vA;
  void main() {
    gl_FragColor = vec4(vC, vA);
    #include <colorspace_fragment>
  }
`

/**
 * Desenha uma única vez a superfície do fio desenrolada: cabos torcidos, cada um
 * com suas fibras. rg: inclinação, b: vão entre cabos, a: variação de cada fibra.
 */
export const DETAIL_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  const float PLIES = 5.;
  float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float vn(vec2 p, vec2 per) {
    vec2 i = floor(p), g = fract(p); g = g * g * (3. - 2. * g);
    vec2 a = mod(i, per), b = mod(i + 1., per);
    return mix(mix(h1(a), h1(vec2(b.x, a.y)), g.x), mix(h1(vec2(a.x, b.y)), h1(b), g.x), g.y);
  }
  // devolve altura (em raios do fio), vão e tom da fibra
  vec3 surf(vec2 uv) {
    float a = fract(uv.y + uv.x);
    float w = (vn(vec2(a * 12., uv.x * 7.), vec2(12., 7.)) - .5) * .16;
    float c = a * PLIES + w;
    float id = mod(floor(c), PLIES), x = fract(c) * 2. - 1.;
    float fat = .9 + .1 * vn(vec2(id * 3. + 1.5, uv.x * 5.), vec2(64., 5.));
    float body = sqrt(max(0., 1. - .96 * x * x)) * fat;
    // fibras quase paralelas ao fio: correm em sentido contrário ao dos cabos
    float q = x * 7. + uv.x * 26. + (vn(vec2(uv.x * 9., x * 2. + id * 5.), vec2(9., 64.)) - .5) * 3.;
    float f1 = vn(vec2(q * 1.0 + id * 37., uv.x * 5.), vec2(1e4, 5.));
    float f2 = vn(vec2(q * 2.3 + id * 71., uv.x * 8.), vec2(1e4, 8.));
    float f3 = vn(vec2(q * 4.7 + id * 13., uv.x * 11.), vec2(1e4, 11.));
    float fib = f1 * .45 + f2 * .35 + f3 * .2;
    float ridge = 1. - abs(2. * fract(q * 1.6) - 1.);
    return vec3(.62 * body + .05 * fib + .006 * ridge * body, pow(clamp((body - .16) / .74, 0., 1.), .8), clamp(fib * 1.25 - .12, 0., 1.));
  }
  void main() {
    const float LEN = ${f(PITCH)}; // passo da torção, em raios do fio
    vec2 e = vec2(1. / 1400.);
    vec3 s = surf(vUv);
    float hx = (surf(vUv + vec2(e.x, 0.)).x - surf(vUv - vec2(e.x, 0.)).x) / (2. * e.x * LEN);
    float hy = (surf(vUv + vec2(0., e.y)).x - surf(vUv - vec2(0., e.y)).x) / (2. * e.y * 6.2831853);
    gl_FragColor = vec4(clamp(vec2(hx, hy) / 3.2, -1., 1.) * .5 + .5, s.y * (.8 + .2 * s.z), s.z);
  }
`
