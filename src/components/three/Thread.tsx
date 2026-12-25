'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildThread, bytes, TEX_W } from '@/lib/thread'
import { LIGHT_B64, ROW_HEIGHT, STITCH_ANGLES, STITCH_SAMPLES } from '@/lib/stitch'
import type { CharmMode, ThreadState } from '@/lib/threadState'
import { DETAIL_FRAG, HAIR_FRAG, HAIR_VERT, YARN_FRAG, YARN_VERT } from './yarn.glsl'
import { buildCharms } from './charms'

interface Props {
  state: React.MutableRefObject<ThreadState>
  cols?: number
  rows?: number
  radial?: number
  hairs?: number
  detail?: number
  logoScale?: number
  charmGap?: number
  wave?: number
  mode?: CharmMode
  staticFrame?: boolean
}

export default function Thread({
  state, cols = 26, rows = 18, radial = 12, hairs = 26000, detail = 1024, logoScale = 3.4, charmGap = 4.4, wave = 1, mode = 'full', staticFrame = false,
}: Props) {
  const { gl, camera, size } = useThree()
  const group = useRef<THREE.Group>(null)

  const kit = useMemo(() => {
    const data = buildThread(cols, rows)
    const own: { dispose(): void }[] = []
    const keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x }
    const tex = (arr: Float32Array<ArrayBuffer>) => {
      const t = keep(new THREE.DataTexture(arr, TEX_W, data.rowsTex, THREE.RGBAFormat, THREE.FloatType))
      t.needsUpdate = true
      return t
    }
    const light = keep(new THREE.DataTexture(bytes(LIGHT_B64), STITCH_SAMPLES, STITCH_ANGLES, THREE.RGBAFormat))
    light.wrapS = light.wrapT = THREE.RepeatWrapping
    light.minFilter = light.magFilter = THREE.LinearFilter
    light.needsUpdate = true

    const fabric = new THREE.Vector4(cols, rows * ROW_HEIGHT, 0, cols * STITCH_SAMPLES)
    const drape = {
      uTime: { value: 0 }, uWave: { value: wave },
      uPointer: { value: new THREE.Vector2(99, 99) }, uPress: { value: 0 },
    }
    const charms = keep(buildCharms(cols, rows * ROW_HEIGHT, drape, charmGap))
    const surface = keep(bakeDetail(gl, detail))
    const uniforms = {
      ...drape,
      uLogo: { value: tex(data.logo) }, uWeave: { value: tex(data.weave) }, uFrame: { value: tex(data.frame) },
      uLight: { value: light }, uDetail: { value: surface.texture }, uContact: { value: charms.contact },
      uCount: { value: data.count }, uFront: { value: 0 }, uBand: { value: STITCH_SAMPLES * 5 },
      uLogoScale: { value: logoScale }, uRLogo: { value: 0.056 }, uCols: { value: cols }, uFabric: { value: fabric },
      uPx: { value: 0.001 },
      uGold: { value: new THREE.Color('#d08a3c') }, uYarn: { value: new THREE.Color(state.current.color) },
    }

    const n = data.count, ring = radial + 1
    const aT = new Float32Array(n * ring * 2)
    const idx = new Uint32Array((n - 1) * radial * 6)
    for (let i = 0, o = 0; i < n; i++) {
      for (let j = 0; j < ring; j++) {
        aT[(i * ring + j) * 2] = i
        aT[(i * ring + j) * 2 + 1] = j / radial
        if (i < n - 1 && j < radial) {
          const a = i * ring + j
          idx[o++] = a; idx[o++] = a + ring; idx[o++] = a + 1
          idx[o++] = a + 1; idx[o++] = a + ring; idx[o++] = a + ring + 1
        }
      }
    }
    const geo = keep(new THREE.BufferGeometry())
    geo.setAttribute('aT', new THREE.BufferAttribute(aT, 2))
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * ring * 3), 3))
    geo.setIndex(new THREE.BufferAttribute(idx, 1))
    const mat = keep(new THREE.ShaderMaterial({ vertexShader: YARN_VERT, fragmentShader: YARN_FRAG, uniforms, side: THREE.DoubleSide }))
    const yarn = new THREE.Mesh(geo, mat)
    yarn.frustumCulled = false

    // Fibras soltas
    const SEG = 4
    const strip = keep(new THREE.InstancedBufferGeometry())
    const k = new Float32Array((SEG + 1) * 4), si: number[] = []
    for (let i = 0; i <= SEG; i++) {
      k.set([i / SEG, -1, i / SEG, 1], i * 4)
      if (i < SEG) si.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    const root = new Float32Array(hairs * 4)
    let seed = 7
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    for (let i = 0; i < hairs; i++) root.set([Math.floor(rnd() * n), rnd(), rnd(), rnd()], i * 4)
    strip.setAttribute('aK', new THREE.BufferAttribute(k, 2))
    strip.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3))
    strip.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 4))
    strip.setIndex(si)
    strip.instanceCount = hairs
    const hairMat = keep(new THREE.ShaderMaterial({
      vertexShader: HAIR_VERT, fragmentShader: HAIR_FRAG, uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    }))
    const fuzz = new THREE.Mesh(strip, hairMat)
    fuzz.frustumCulled = false
    fuzz.renderOrder = 2

    return { data, uniforms, fabric, charms, yarn, fuzz, dispose: () => own.forEach((x) => x.dispose()) }
  }, [cols, rows, radial, hairs, detail, logoScale, charmGap, wave, state, gl])

  useEffect(() => () => kit.dispose(), [kit])

  const tmp = useMemo(() => ({
    ray: new THREE.Raycaster(), plane: new THREE.Plane(), n: new THREE.Vector3(),
    hit: new THREE.Vector3(), pointer: new THREE.Vector2(), color: new THREE.Color(), morph: state.current.morph, pearls: 0, metal: 0,
  }), [state])

  useFrame((_, dt) => {
    const s = state.current
    const u = kit.uniforms
    const d = Math.min(dt, 0.05)
    const ease = (r: number) => (staticFrame ? 1 : 1 - Math.exp(-d * r))
    if (!staticFrame) u.uTime.value += d
    tmp.morph += (s.morph - tmp.morph) * ease(10)
    u.uFront.value = tmp.morph * (kit.data.count + u.uBand.value + 1)
    u.uYarn.value.lerp(tmp.color.set(s.color), ease(5))
    u.uPx.value = (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) / (size.height * gl.getPixelRatio())
    // Enfeite só entra com a trama pronta
    const done = Math.min(1, Math.max(0, (tmp.morph - 0.93) / 0.07))
    kit.fuzz.visible = !s.lite
    tmp.pearls += ((mode === 'none' ? 0 : s.charms * done) - tmp.pearls) * ease(6)
    tmp.metal += ((mode === 'full' ? s.charms * done : 0) - tmp.metal) * ease(6)
    kit.charms.setPop(tmp.pearls, tmp.metal)
    kit.fabric.z = tmp.pearls

    u.uPress.value += (s.press - u.uPress.value) * ease(5)
    if (s.press > 0 && group.current) {
      tmp.ray.setFromCamera(tmp.pointer.set(s.px, s.py), camera)
      group.current.getWorldDirection(tmp.n)
      tmp.plane.setFromNormalAndCoplanarPoint(tmp.n, group.current.getWorldPosition(tmp.hit))
      if (tmp.ray.ray.intersectPlane(tmp.plane, tmp.hit)) {
        group.current.worldToLocal(tmp.hit)
        const p = u.uPointer.value
        if (p.x > 90) p.set(tmp.hit.x, tmp.hit.y)
        p.x += (tmp.hit.x - p.x) * ease(7)
        p.y += (tmp.hit.y - p.y) * ease(7)
      }
    }
  })

  return (
    <group ref={group}>
      <primitive object={kit.yarn} />
      <primitive object={kit.fuzz} />
      <primitive object={kit.charms.group} />
    </group>
  )
}

/** Renderiza a superfície do fio uma vez, numa textura com mipmaps. */
function bakeDetail(gl: THREE.WebGLRenderer, size: number) {
  const target = new THREE.WebGLRenderTarget(size, size, {
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false,
    anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()),
  })
  const mat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: DETAIL_FRAG, depthTest: false,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
  quad.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(quad)
  const prev = gl.getRenderTarget()
  gl.setRenderTarget(target)
  gl.render(scene, new THREE.Camera())
  gl.setRenderTarget(prev)
  quad.geometry.dispose()
  mat.dispose()
  return target
}
