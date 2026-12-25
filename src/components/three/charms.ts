import * as THREE from 'three'
import { DRAPE } from './yarn.glsl'

/** Pérolas soltas e pingentes (pérola, conta dourada e medalha), como no Cropped Lua. */
export function buildCharms(cols: number, height: number, drape: Record<string, THREE.IUniform>, gap = 4.4) {
  const group = new THREE.Group()
  const own: { dispose(): void }[] = []
  const keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }

  const loose: THREE.Vector3[] = []
  const drops: THREE.Vector3[] = []
  let k = 0
  for (let y = -height / 2 + 1.6; y < height / 2 - 0.8; y += gap * 0.62, k++) {
    for (let x = -cols / 2 + 1.4 + (k % 2) * gap / 2; x < cols / 2 - 0.8; x += gap) {
      const j = Math.sin(x * 12.9 + y * 78.2) * 0.4
      drops.push(new THREE.Vector3(x + j, y + j * 0.6, 1.08))
      if (x + gap / 2 < cols / 2 - 0.8) loose.push(new THREE.Vector3(x + gap / 2 - j, y - 0.75 + j * 0.5, 0.98))
    }
  }

  const pearlPop = { value: 0 }, metalPop = { value: 0 }
  const patch = (m: THREE.Material, pop: THREE.IUniform, swing: number) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, drape, { uPop: pop })
      sh.vertexShader = `uniform float uPop;\n${DRAPE}\n${sh.vertexShader}`.replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec3 anchor = instanceMatrix[3].xyz;
        float dl = fract(sin(dot(anchor.xy, vec2(12.98, 78.23))) * 43758.5) * .6;
        float pk = clamp(uPop * 1.6 - dl, 0., 1.);
        pk = pk * (1. + .9 * (1. - pk) * pk * 2.);
        vec3 lp = mat3(instanceMatrix) * transformed * pk;
        float an = sin(uTime * 1.1 + anchor.x * 1.7 + anchor.y) * ${swing.toFixed(2)};
        lp.xy = mat2(cos(an), sin(an), -sin(an), cos(an)) * lp.xy;
        lp.z += (1. - pk) * 1.4;
        vec4 mvPosition = modelViewMatrix * vec4(drape(anchor, 1.) + lp, 1.);
        gl_Position = projectionMatrix * mvPosition;`,
      )
    }
    m.customProgramCacheKey = () => `charm${swing}`
  }
  const pearl = keep(new THREE.MeshPhysicalMaterial({
    color: '#e6d6c8', roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.16, envMapIntensity: 0.8,
    iridescence: 0.55, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 420],
    sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ffd7cf'),
  }))
  const pearlDrop = keep(pearl.clone())
  const gold = keep(new THREE.MeshPhysicalMaterial({ color: '#e0a245', roughness: 0.24, metalness: 1, clearcoat: 0.4, clearcoatRoughness: 0.1, envMapIntensity: 1.15 }))
  const brushed = keep(gold.clone())
  brushed.roughness = 0.3
  patch(brushed, metalPop, 0.1)
  patch(pearl, pearlPop, 0)
  patch(pearlDrop, pearlPop, 0.1)
  patch(gold, metalPop, 0.1)

  const mx = new THREE.Matrix4()
  const make = (g: THREE.BufferGeometry, m: THREE.Material, pts: THREE.Vector3[]) => {
    const im = keep(new THREE.InstancedMesh(keep(g), m, pts.length))
    pts.forEach((p, i) => im.setMatrixAt(i, mx.makeTranslation(p.x, p.y, p.z)))
    im.frustumCulled = false
    group.add(im)
  }
  const ball = (r: number, y = 0) => new THREE.SphereGeometry(r, 32, 22).translate(0, y, 0)
  make(ball(0.24), pearl, loose)
  make(ball(0.23, -0.05), pearlDrop, drops)
  make(ball(0.17, -0.42), gold, drops)
  make(ball(0.23, -0.79), pearlDrop, drops)
  // Medalha: disco com borda arredondada, pendurado por uma argola
  const disc: [number, number][] = [[0, 0.05]]
  for (let q = 1; q <= 14; q++) disc.push([0.38 * (q / 14), 0.05 - 0.032 * (q / 14) ** 2])
  disc.push([0.4, 0.03], [0.42, 0.026], [0.432, 0], [0.42, -0.026], [0.4, -0.03], [0, -0.03])
  const medal = new THREE.LatheGeometry(disc.map(([x, y]) => new THREE.Vector2(x, y)), 72)
  // Metal batido: ondulações pequenas que quebram o reflexo
  const mp = medal.attributes.position
  for (let q = 0; q < mp.count; q++) {
    const x = mp.getX(q), z = mp.getZ(q)
    if (mp.getY(q) > 0 && Math.hypot(x, z) < 0.39) {
      mp.setY(q, mp.getY(q) + 0.0042 * (Math.sin(x * 23 + z * 9) * Math.sin(z * 26 - x * 6) + 0.6 * Math.sin(x * 47 + 1) * Math.sin(z * 41)))
    }
  }
  medal.computeVertexNormals()
  make(medal.rotateX(Math.PI / 2 - 0.16).translate(0, -1.52, 0.03), brushed, drops)
  make(new THREE.TorusGeometry(0.07, 0.018, 10, 24).rotateY(1.1).translate(0, -1.07, 0.03), gold, drops)

  // Sombra de contato dos enfeites sobre a trama, desenhada uma vez
  const W = 1024, H = Math.round((W * height) / cols)
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const c = cv.getContext('2d')!
  const px = W / cols
  c.fillStyle = '#000'
  c.fillRect(0, 0, W, H)
  const dot = (x: number, y: number, r: number, a = 1) => {
    // a luz vem do alto, à esquerda
    const cx = (x + 0.16 + cols / 2) * px, cy = (height / 2 - (y - 0.24)) * px, R = r * px * 1.75
    const g = c.createRadialGradient(cx, cy, r * px * 0.35, cx, cy, R)
    g.addColorStop(0, `rgba(255,255,255,${a})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill()
  }
  loose.forEach((p) => dot(p.x, p.y, 0.24))
  drops.forEach((p) => { dot(p.x, p.y - 0.05, 0.23); dot(p.x, p.y - 0.42, 0.17); dot(p.x, p.y - 0.79, 0.23); dot(p.x, p.y - 1.52, 0.43, 0.95) })
  const contact = keep(new THREE.CanvasTexture(cv))
  contact.colorSpace = THREE.NoColorSpace

  const sun = new THREE.DirectionalLight('#fff0dc', 1.5)
  sun.position.set(-4.2, 6.2, 6.6)
  group.add(sun)

  return {
    group, contact,
    setPop(p: number, m: number) { pearlPop.value = p; metalPop.value = m; group.visible = p > 0.002 || m > 0.002 },
    dispose() { own.forEach((x) => x.dispose()) },
  }
}

/** Estúdio com janelas de luz: é o que aparece refletido nas pérolas e nas medalhas. */
export function buildStudio(gl: THREE.WebGLRenderer) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#1b0e0b')
  const own: { dispose(): void }[] = []
  const panel = (w: number, h: number, p: [number, number, number], c: string, k: number) => {
    const g = new THREE.PlaneGeometry(w, h), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })
    const q = new THREE.Mesh(g, m)
    q.position.set(...p)
    q.lookAt(0, 0, 0)
    scene.add(q)
    own.push(g, m)
  }
  panel(5, 7, [-6, 6, 7], '#fff3e2', 9)
  panel(2.2, 9, [8, 1, 5], '#ffd9b8', 4)
  panel(12, 3, [0, -8, 4], '#6d2a18', 2.2)
  panel(10, 5, [-3, 5, 13], '#ffe2bd', 2.6)
  panel(16, 3, [0, 0.4, 14], '#f0b070', 1.3)
  panel(16, 8, [0, -6, 13], '#5a2a14', 1)
  panel(9, 2, [2, 10, 0], '#ffffff', 5)
  const pm = new THREE.PMREMGenerator(gl)
  const rt = pm.fromScene(scene, 0.015)
  pm.dispose()
  own.forEach((x) => x.dispose())
  return rt
}
