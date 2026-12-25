'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReduced } from '@/lib/hooks'
import type { CharmMode } from '@/lib/threadState'
import { FOCO, Motor, type Fio } from './motor'

interface Props {
  host: React.RefObject<HTMLElement | null>
  fio: Fio
  mode: CharmMode
}

/**
 * Manequim com o Top Multiúso. A imagem é a foto real da peça: cada cordão da
 * franja usa os próprios pixels da foto, e só o movimento é calculado.
 */
export default function Manequim({ host, fio, mode }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const motor = useRef<Motor | null>(null)
  const latest = useRef({ fio, mode })
  latest.current = { fio, mode }
  const [ready, setReady] = useState(false)
  const reduced = useReduced()
  const { visible } = useInView(box, '60px')
  const awake = useRef(false)
  awake.current = visible

  useEffect(() => { motor.current?.dye(fio) }, [fio])
  useEffect(() => { if (motor.current) motor.current.mode = mode }, [mode])

  useEffect(() => {
    const canvas = cv.current!, area = box.current!, root = host.current!
    let m: Motor, raf = 0, alive = true, last = 0, first = 0, slow = 0, frames = 0, cap = 2, demo = -1, seen = false
    let off = () => {}
    const target = { x: 0, y: 0, on: 0 }

    const size = () => {
      const d = Math.min(devicePixelRatio, cap), r = area.getBoundingClientRect()
      m.resize(Math.max(2, Math.round(r.width * d)), Math.max(2, Math.round(r.height * d)))
    }
    const move = (e: PointerEvent) => {
      const r = area.getBoundingClientRect()
      const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height
      const [x, y] = m.toPiece(u, v)
      // entrar de fora não arrasta a franja de um lado ao outro
      if (!target.on) { m.franja.hand.x = x; m.franja.hand.y = y }
      target.x = x; target.y = y
      target.on = u >= 0 && u <= 1 && v >= 0 && v <= 1 ? 1 : 0
      seen = true
      demo = -1
    }
    const leave = () => { target.on = 0 }
    let sy = scrollY
    const scroll = () => { if (awake.current && !reduced) m.franja.blow(Math.min(0.05, Math.abs(scrollY - sy) / 5000)); sy = scrollY }

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (!awake.current) { last = 0; return }
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60
      last = t
      // na primeira vez, uma mão invisível passa e mostra que dá para mexer
      if (!seen && !reduced) {
        first += dt
        if (first > 1 && demo < 0) demo = 0
        if (demo >= 0) {
          demo += dt / 2.4
          if (demo >= 1) { seen = true; demo = -1; target.on = 0 } else {
            const x = 120 + 700 * demo, y = 1230 + 90 * Math.sin(demo * 6)
            if (!target.on) { m.franja.hand.x = x; m.franja.hand.y = y }
            Object.assign(target, { x, y, on: 1 })
          }
        }
      }
      const h = m.franja.hand, k = 1 - Math.exp(-dt * 18)
      h.x += (target.x - h.x) * k; h.y += (target.y - h.y) * k
      h.on += (target.on - h.on) * (1 - Math.exp(-dt * 9))
      m.draw(dt)
      if (++frames === 2) setReady(true)
      // aparelho que não acompanha recebe menos pixels, não menos fluidez
      slow = slow * 0.95 + dt * 0.05
      if (frames % 90 === 89 && slow > 0.022 && cap > 1) { cap = Math.max(1, cap - 0.5); size() }
    }

    const ro = new ResizeObserver(() => { if (m) { size(); if (reduced) m.draw(0) } })
    ;(async () => {
      try {
        m = new Motor(canvas, latest.current.fio)
        m.mode = latest.current.mode
        m.still = reduced
        await m.load()
      } catch { return } // sem WebGL2 fica a foto
      if (!alive) { m.dispose(); return }
      motor.current = m
      m.dye(latest.current.fio)
      size()
      ro.observe(area)
      root.addEventListener('pointermove', move, { passive: true })
      root.addEventListener('pointerdown', move, { passive: true })
      root.addEventListener('pointerleave', leave)
      root.addEventListener('pointercancel', leave)
      const up = (e: PointerEvent) => { if (e.pointerType !== 'mouse') leave() }
      root.addEventListener('pointerup', up)
      addEventListener('scroll', scroll, { passive: true })
      canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); setReady(false) })
      off = () => {
        root.removeEventListener('pointermove', move)
        root.removeEventListener('pointerdown', move)
        root.removeEventListener('pointerleave', leave)
        root.removeEventListener('pointercancel', leave)
        root.removeEventListener('pointerup', up)
        removeEventListener('scroll', scroll)
      }
      raf = requestAnimationFrame(loop)
    })()
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); off(); if (motor.current) { motor.current.dispose(); motor.current = null } }
  }, [host, reduced])

  return (
    <div ref={box} className="absolute inset-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/manequim/espera.webp" alt="Manequim com o Top Multiúso em crochê, de franjas longas" loading="lazy" decoding="async"
        className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${FOCO[0] * 100}% ${FOCO[1] * 100}%` }}
      />
      <canvas key={String(reduced)} ref={cv} aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? '' : 'opacity-0'}`} />
    </div>
  )
}
