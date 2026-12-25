'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import Thread from './Thread'
import { buildStudio } from './charms'
import type { CharmMode, ThreadState } from '@/lib/threadState'
import { useInView, useMedia, useReduced } from '@/lib/hooks'

export interface View {
  /** 0: monograma inteiro na tela. 1: dentro da trama. */
  zoom: number
  /** Inclinação do tecido, em radianos. */
  tilt: number
  /** Quanto o conjunto sobe, em fração da altura visível. */
  lift: number
}

interface Props {
  host: React.RefObject<HTMLElement | null>
  state: React.RefObject<ThreadState>
  view: React.RefObject<View>
  mode?: CharmMode
  near?: number
  /** Falso quando algo opaco cobre a cena: para de desenhar. */
  active?: boolean
  onReady?: () => void
}

export default function ThreadStage({ host, state, view, mode, near = 6.8, active = true, onReady }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const { visible } = useInView(box, '80px')
  const reduced = useReduced()
  const small = useMedia('(max-width: 767px)')
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const probe = document.createElement('canvas').getContext('webgl2')
    if (!probe) setFailed(true)
    probe?.getExtension('WEBGL_lose_context')?.loseContext()
  }, [])

  // O cursor é lido na seção inteira, porque o texto fica por cima do tecido.
  useEffect(() => {
    const el = host.current
    if (!el) return
    const move = (e: PointerEvent) => {
      const r = box.current!.getBoundingClientRect()
      const s = state.current!
      s.px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      s.py = Math.max(-1, Math.min(1, 1 - ((e.clientY - r.top) / r.height) * 2))
      s.press = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom ? 1 : 0
    }
    const leave = () => { state.current!.press = 0 }
    el.addEventListener('pointermove', move, { passive: true })
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointercancel', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointercancel', leave)
    }
  }, [host, state])

  return (
    <div ref={box} className="absolute inset-0" aria-hidden="true">
      {!failed && (
        <Canvas
          key={small ? 's' : 'l'}
          flat
          frameloop={visible && active ? (reduced ? 'demand' : 'always') : 'never'}
          dpr={small ? [1, 1.5] : [1, 1.75]}
          camera={{ position: [0, 0, 18], fov: 35, near: 0.5, far: 80 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          style={{ opacity: ready ? 1 : 0, transition: 'opacity .7s', pointerEvents: 'none' }}
        >
          <Rig state={state} view={view} near={small ? near + 2.4 : near} still={reduced} onReady={() => { setReady(true); onReady?.() }} />
          <Thread
            state={state as React.MutableRefObject<ThreadState>}
            mode={mode}
            cols={small ? 14 : 26}
            rows={small ? 22 : 18}
            radial={small ? 8 : 12}
            hairs={small ? 7000 : 26000}
            detail={small ? 512 : 1024}
            charmGap={small ? 3.4 : 4.4}
            logoScale={3.4}
            wave={small ? 0.8 : 1}
            staticFrame={reduced}
          />
        </Canvas>
      )}
    </div>
  )
}

function Rig({ state, view, near, still, onReady }: { state: Props['state']; view: Props['view']; near: number; still: boolean; onReady: () => void }) {
  const { gl, camera, scene, size, setDpr, invalidate } = useThree()
  const n = useRef(0)
  const slow = useRef(0)

  useEffect(() => {
    const studio = buildStudio(gl)
    scene.environment = studio.texture
    return () => { studio.dispose(); scene.environment = null }
  }, [gl, scene])

  // Com movimento reduzido só redesenhamos quando algo muda.
  useEffect(() => {
    if (!still) return
    const id = setInterval(invalidate, 250)
    return () => clearInterval(id)
  }, [still, invalidate])

  useFrame((_, dt) => {
    if (++n.current === 3) onReady()
    // Se a placa não acompanha, baixa a resolução antes de perder fluidez.
    if (n.current > 40 && dt < 0.2) {
      slow.current = slow.current * 0.96 + dt * 0.04
      if (n.current % 120 === 100 && slow.current > 0.021) {
        if (state.current!.lite) setDpr(1)
        state.current!.lite = true
      }
    }
    const v = view.current!
    const aspect = size.width / size.height
    const half = Math.tan(THREE.MathUtils.degToRad(17.5))
    const far = Math.max(23.5, 4.1 / (half * aspect))
    const z = far + (near - far) * v.zoom
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 8)
    const px = still ? 0 : state.current!.px, py = still ? 0 : state.current!.py
    camera.position.z += (z - camera.position.z) * k
    camera.position.x += (px * 0.9 - camera.position.x) * k * 0.4
    camera.position.y += (py * 0.5 - v.lift * camera.position.z * half * 2 - camera.position.y) * k
    camera.rotation.set(0, camera.position.x * -0.03, 0)
    scene.rotation.x += (v.tilt - scene.rotation.x) * k
  })
  return null
}
