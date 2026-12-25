'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { buildThread, TEX_W } from '@/lib/thread'
import type { CharmMode, ThreadState } from '@/lib/threadState'

const DRAPE = /* glsl */ `
  uniform float uTime;
  uniform float uWave;
  uniform vec2 uPointer;
  uniform float uPress;
  vec3 drape(vec3 p, float e) {
    float w = sin(p.x * .33 + uTime * .45) * .42 + sin(p.y * .47 + p.x * .21 - uTime * .37) * .32;
    p.z += w * e * uWave;
    vec2 d = p.xy - uPointer;
    float f = exp(-dot(d, d) / 5.) * uPress * e;
    p.z += f * 1.15;
    p.xy += d * f * .1;
    return p;
  }
`

const VERT = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  attribute vec2 aT; // x: índice no fio, y: ângulo na seção
  uniform sampler2D uLogo, uWeave;
  uniform float uCount, uMorph, uLogoScale, uRLogo, uRWeave;
  varying vec3 vN, vV;
  varying float vE, vDepth, vAng, vI;
  ${DRAPE}
  vec4 fetchAt(sampler2D s, float i) {
    return texelFetch(s, ivec2(int(mod(i, ${TEX_W}.)), int(floor(i / ${TEX_W}.))), 0);
  }
  vec3 at(float i, out float e, out float thick, out float depth) {
    i = clamp(i, 0., uCount - 1.);
    float i0 = floor(i), i1 = min(i0 + 1., uCount - 1.), fr = i - i0;
    vec4 a = mix(fetchAt(uLogo, i0), fetchAt(uLogo, i1), fr);
    vec4 b = mix(fetchAt(uWeave, i0), fetchAt(uWeave, i1), fr);
    float t = i / uCount;
    float k = clamp(uMorph * 1.7 - t * .7, 0., 1.);
    e = k * k * (3. - 2. * k);
    float arc = sin(3.14159 * e);
    vec3 A = vec3(a.xy * uLogoScale, a.z);
    vec3 p = mix(A, b.xyz, e);
    p.z += arc * (1.6 + 1.8 * sin(t * 40.));
    p.xy += arc * vec2(sin(t * 23. + 1.), cos(t * 31.)) * .9;
    thick = mix(a.w * uRLogo, uRWeave, e);
    depth = mix(1., smoothstep(-.3, .36, b.z), e);
    return drape(p, e);
  }
  void main() {
    float e, th, dp, x1, x2, x3;
    vec3 p = at(aT.x, e, th, dp);
    vec3 q0 = at(aT.x - 1.5, x1, x2, x3);
    vec3 q1 = at(aT.x + 1.5, x1, x2, x3);
    vec3 T = normalize(q1 - q0 + vec3(1e-5));
    vec3 ref = normalize(vec3(.25, .12, 1.) + vec3(0., 1.6, 0.) * smoothstep(.75, 1., abs(T.z)));
    vec3 N = normalize(cross(T, ref));
    vec3 B = cross(T, N);
    vec3 dir = cos(aT.y) * N + sin(aT.y) * B;
    vec4 mv = modelViewMatrix * vec4(p + dir * th, 1.);
    vN = normalMatrix * dir;
    vV = -mv.xyz;
    vE = e; vDepth = dp; vAng = aT.y; vI = aT.x;
    gl_Position = projectionMatrix * mv;
  }
`

const FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uGold, uYarn, uShade;
  varying vec3 vN, vV;
  varying float vE, vDepth, vAng, vI;
  void main() {
    vec3 V = normalize(vV);
    vec3 N = normalize(vN);
    // Fio torcido: três cabos em espiral mais uma leve penugem
    float tw = vAng * 3. + vI * 2.45;
    float ply = .5 + .5 * cos(tw);
    float groove = smoothstep(0., .55, ply);
    vec3 side = normalize(cross(N, V) + 1e-4);
    N = normalize(N + .5 * sin(tw) * side * vE);
    float fuzz = fract(sin(dot(floor(vec2(vAng * 9., vI * 6.)), vec2(12.9, 78.2))) * 43758.5);
    vec3 L = normalize(vec3(-.45, .75, .7));
    float dif = smoothstep(-.45, 1., dot(N, L));
    float rim = pow(1. - max(dot(normalize(vN), V), 0.), 2.2);
    float sp = pow(max(dot(N, normalize(L + V)), 0.), mix(38., 10., vE)) * mix(.75, .05, vE);
    vec3 base = mix(uGold, uYarn, vE);
    float ao = mix(.2, 1., vDepth);
    float strand = mix(1., mix(.5, 1.06, groove) * (.94 + .12 * fuzz), vE);
    vec3 c = base * (mix(.42, .26, vE) + dif * 1.1) * ao * strand;
    c += base * rim * .28 * ao * mix(1., .6, vE) + sp * mix(vec3(1., .86, .62), base * 2., vE) * ao;
    c = mix(uShade * .5, c, mix(1., smoothstep(0., .4, ao), vE));
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

interface Props {
  state: React.MutableRefObject<ThreadState>
  cols?: number
  rows?: number
  radial?: number
  logoScale?: number
  wave?: number
  mode?: CharmMode
  staticFrame?: boolean
}

export default function Thread({
  state, cols = 30, rows = 16, radial = 7, logoScale = 3.4, wave = 1, mode = 'full', staticFrame = false,
}: Props) {
  const { gl, scene, camera } = useThree()
  const group = useRef<THREE.Group>(null)

  const { mesh, shared, mat } = useMemo(() => {
    const data = buildThread(cols, rows)
    const tex = (arr: Float32Array<ArrayBuffer>) => {
      const t = new THREE.DataTexture(arr, TEX_W, data.rowsTex, THREE.RGBAFormat, THREE.FloatType)
      t.needsUpdate = true
      return t
    }
    const shared = {
      uTime: { value: 0 }, uWave: { value: wave },
      uPointer: { value: new THREE.Vector2(99, 99) }, uPress: { value: 0 },
    }
    const n = data.count
    const ring = radial + 1 // vértice repetido na emenda, para o ângulo não saltar
    const aT = new Float32Array(n * ring * 2)
    const idx = new Uint32Array((n - 1) * radial * 6)
    let o = 0
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < ring; j++) {
        aT[(i * ring + j) * 2] = i
        aT[(i * ring + j) * 2 + 1] = (j / radial) * Math.PI * 2
        if (i < n - 1 && j < radial) {
          const a = i * ring + j
          idx.set([a, a + 1, a + ring, a + 1, a + ring + 1, a + ring], o)
          o += 6
        }
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('aT', new THREE.BufferAttribute(aT, 2))
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * ring * 3), 3))
    geo.setIndex(new THREE.BufferAttribute(idx, 1))
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
      uniforms: {
        ...shared,
        uLogo: { value: tex(data.logo) }, uWeave: { value: tex(data.weave) },
        uCount: { value: n }, uMorph: { value: 0 }, uLogoScale: { value: logoScale },
        uRLogo: { value: 0.052 }, uRWeave: { value: 0.2 },
        uGold: { value: new THREE.Color('#E0A35C') },
        uYarn: { value: new THREE.Color(state.current.color) },
        uShade: { value: new THREE.Color('#1d0000') },
      },
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.frustumCulled = false
    return { mesh, shared, mat }
  }, [cols, rows, radial, logoScale, wave, state])

  const charms = useMemo(() => buildCharms(cols, rows, shared), [cols, rows, shared])

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.03).texture
    scene.environment = env
    pm.dispose()
    return () => { env.dispose(); scene.environment = null }
  }, [gl, scene])

  useEffect(() => () => {
    mesh.geometry.dispose()
    mat.uniforms.uLogo.value.dispose()
    mat.uniforms.uWeave.value.dispose()
    mat.dispose()
  }, [mesh, mat])
  useEffect(() => () => charms.dispose(), [charms])

  const tmp = useMemo(() => ({
    ray: new THREE.Raycaster(), plane: new THREE.Plane(), n: new THREE.Vector3(),
    hit: new THREE.Vector3(), pointer: new THREE.Vector2(), color: new THREE.Color(), pearls: 0, metal: 0,
  }), [])

  useFrame((_, dt) => {
    const s = state.current
    const d = Math.min(dt, 0.05)
    const ease = (r: number) => (staticFrame ? 1 : 1 - Math.exp(-d * r))
    if (!staticFrame) shared.uTime.value += d
    mat.uniforms.uMorph.value += (s.morph - mat.uniforms.uMorph.value) * ease(9)
    mat.uniforms.uYarn.value.lerp(tmp.color.set(s.color), ease(5))
    tmp.pearls += ((mode === 'none' ? 0 : s.charms) - tmp.pearls) * ease(6)
    tmp.metal += ((mode === 'full' ? s.charms : 0) - tmp.metal) * ease(6)
    charms.setPop(tmp.pearls, tmp.metal)

    shared.uPress.value += (s.press - shared.uPress.value) * ease(5)
    if (s.press > 0 && group.current) {
      tmp.ray.setFromCamera(tmp.pointer.set(s.px, s.py), camera)
      group.current.getWorldDirection(tmp.n)
      tmp.plane.setFromNormalAndCoplanarPoint(tmp.n, group.current.getWorldPosition(tmp.hit))
      if (tmp.ray.ray.intersectPlane(tmp.plane, tmp.hit)) {
        group.current.worldToLocal(tmp.hit)
        const p = shared.uPointer.value
        if (p.x > 90) p.set(tmp.hit.x, tmp.hit.y)
        p.x += (tmp.hit.x - p.x) * ease(7)
        p.y += (tmp.hit.y - p.y) * ease(7)
      }
    }
  })

  return (
    <group ref={group}>
      <primitive object={mesh} />
      <primitive object={charms.group} />
    </group>
  )
}

/** Pérolas soltas e pingentes (pérola, conta dourada e medalha), como no Cropped Lua. */
function buildCharms(cols: number, rows: number, shared: Record<string, THREE.IUniform>) {
  const group = new THREE.Group()
  const loose: THREE.Vector3[] = []
  const drops: THREE.Vector3[] = []
  let k = 0
  for (let y = -rows / 2 + 1.6; y < rows / 2 - 0.8; y += 2.15, k++) {
    for (let x = -cols / 2 + 1.4 + (k % 2) * 2; x < cols / 2 - 0.8; x += 4) {
      const j = Math.sin(x * 12.9 + y * 78.2) * 0.35
      drops.push(new THREE.Vector3(x + j, y + j * 0.6, 0.62))
      if (x + 2 < cols / 2 - 0.8) loose.push(new THREE.Vector3(x + 2 - j, y + 0.35 + j, 0.6))
    }
  }
  const pearlPop = { value: 0 }
  const metalPop = { value: 0 }
  const patch = (m: THREE.Material, pop: THREE.IUniform, swing: number) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, shared, { uPop: pop })
      sh.vertexShader = `uniform float uPop;\n${DRAPE}\n${sh.vertexShader}`.replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec3 anchor = instanceMatrix[3].xyz;
        float dl = fract(sin(dot(anchor.xy, vec2(12.98, 78.23))) * 43758.5) * .6;
        float pk = clamp((uPop * 1.6 - dl), 0., 1.);
        pk = pk * (1. + .9 * (1. - pk) * pk * 2.);
        vec3 lp = mat3(instanceMatrix) * transformed * pk;
        float an = sin(uTime * 1.25 + anchor.x * 1.7 + anchor.y) * ${swing.toFixed(2)};
        lp.xy = mat2(cos(an), sin(an), -sin(an), cos(an)) * lp.xy;
        vec4 mvPosition = modelViewMatrix * vec4(drape(anchor, 1.) + lp, 1.);
        gl_Position = projectionMatrix * mvPosition;`,
      )
    }
    m.customProgramCacheKey = () => `charm${swing}`
  }
  const pearl = new THREE.MeshPhysicalMaterial({
    color: '#cbb8a5', roughness: 0.34, metalness: 0.08, clearcoat: 0.6, clearcoatRoughness: 0.12,
    envMapIntensity: 0.3,
  })
  const pearlDrop = pearl.clone()
  const gold = new THREE.MeshStandardMaterial({ color: '#dc9a36', roughness: 0.24, metalness: 1, envMapIntensity: 0.95 })
  patch(pearl, pearlPop, 0)
  patch(pearlDrop, pearlPop, 0.13)
  patch(gold, metalPop, 0.13)

  const make = (g: THREE.BufferGeometry, m: THREE.Material, pts: THREE.Vector3[]) => {
    const im = new THREE.InstancedMesh(g, m, pts.length)
    const mx = new THREE.Matrix4()
    pts.forEach((p, i) => im.setMatrixAt(i, mx.makeTranslation(p.x, p.y, p.z)))
    im.frustumCulled = false
    group.add(im)
  }
  const sphere = (r: number, y = 0) => new THREE.SphereGeometry(r, 20, 14).translate(0, y, 0)
  make(sphere(0.2), pearl, loose)
  make(sphere(0.19, -0.05), pearlDrop, drops)
  make(sphere(0.13, -0.36), gold, drops)
  make(sphere(0.19, -0.67), pearlDrop, drops)
  make(new THREE.SphereGeometry(0.34, 32, 20).scale(1, 1, 0.22).translate(0, -1.19, 0.04), gold, drops)
  const lights = new THREE.DirectionalLight('#fff1df', 0.9)
  lights.position.set(-4, 7, 8)
  group.add(lights)

  return {
    group,
    setPop(p: number, m: number) { pearlPop.value = p; metalPop.value = m; group.visible = p > 0.002 || m > 0.002 },
    dispose() {
      group.traverse((o) => { if (o instanceof THREE.InstancedMesh) { o.geometry.dispose(); o.dispose() } })
      pearl.dispose(); pearlDrop.dispose(); gold.dispose()
    },
  }
}
