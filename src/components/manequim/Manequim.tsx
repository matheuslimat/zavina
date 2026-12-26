'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReduced } from '@/lib/hooks'
import MaoGuia from './MaoGuia'
import { FOCO, Motor, type Fio, type Forma } from './motor'

/** Gesto da mão-guia, em pixels da peça e segundos. */
const CENTRO = 450, ALTURA = 1180, GESTO = 4.6

interface Props {
  host: React.RefObject<HTMLElement | null>
  fio: Fio
  forma: Forma
}

/**
 * Manequim com o Top Multiúso. A imagem é a foto real da peça: cada cordão da
 * franja usa os próprios pixels da foto, e só o movimento é calculado.
 */
export default function Manequim({ host, fio, forma }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const guide = useRef<HTMLDivElement>(null)
  const motor = useRef<Motor | null>(null)
  const latest = useRef({ fio, forma })
  latest.current = { fio, forma }
  const [ready, setReady] = useState(false)
  const reduced = useReduced()
  const { visible } = useInView(box, '60px')
  const awake = useRef(false)
  awake.current = visible

  useEffect(() => { motor.current?.dye(fio) }, [fio])
  useEffect(() => { motor.current?.vestir(forma).catch(() => {}) }, [forma])

  useEffect(() => {
    const canvas = cv.current!, area = box.current!, root = host.current!, mao = guide.current!
    let m: Motor, raf = 0, alive = true, last = 0, slow = 0, frames = 0, cap = 2
    // guia: espera, tempo do gesto, há quanto tempo a pessoa parou e quanto ela já mexeu
    let wait = 0.9, demo = -1, idle = 0, combed = 0, own = false, px = 0
    // quem ainda não mexeu vê a mão logo; quem já mexeu, só depois de uma pausa maior
    const pausa = () => (combed > 260 ? 7 : 2.5)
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
      if (!target.on || !own) { m.hand.x = x; m.hand.y = y }
      target.x = x; target.y = y
      target.on = u >= 0 && u <= 1 && v >= 0 && v <= 1 ? 1 : 0
      // a mão-guia sai da frente enquanto a pessoa mexe
      if (target.on) {
        if (own && e.type === 'pointermove' && y > 620) combed += Math.abs(x - px)
        own = true
        px = x
        demo = -1
        idle = 0
      } else if (own) leave()
    }
    const leave = () => { if (own) { wait = pausa(); combed = 0 } target.on = 0; own = false }
    let sy = scrollY
    const scroll = () => { if (awake.current && !reduced) m.blow(Math.min(0.05, Math.abs(scrollY - sy) / 5000)); sy = scrollY }

    const show = (x: number, y: number, o: number, lado: string) => {
      const [u, v] = m.toScreen(x, y)
      mao.style.opacity = String(o)
      mao.style.transform = `translate3d(${u * area.clientWidth}px, ${v * area.clientHeight}px, 0)`
      if (mao.dataset.lado !== lado) mao.dataset.lado = lado
    }

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (!awake.current) { last = 0; return }
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60
      last = t
      // a mão-guia passa pela franja, e a franja abre de verdade sob o dedo
      if (own) {
        mao.style.opacity = '0'
        // mouse parado em cima não esconde a mão para sempre
        if ((idle += dt) > pausa()) { leave(); wait = 0 }
      } else if (reduced) {
        show(CENTRO, ALTURA, 1, 'ambos')
      } else if (demo < 0) {
        mao.style.opacity = '0'
        if ((wait -= dt) <= 0) demo = 0
      } else {
        demo += dt
        const p = demo / GESTO
        if (p >= 1) { demo = -1; wait = 1.8; target.on = 0 } else {
          const x = CENTRO - 285 * Math.cos(p * Math.PI * 2), y = ALTURA + 34 * Math.sin(p * Math.PI * 2)
          if (!target.on) { m.hand.x = x; m.hand.y = y }
          Object.assign(target, { x, y, on: p < 0.95 ? 1 : 0 })
          show(x, y, Math.min(1, p / 0.09, (1 - p) / 0.09), p < 0.5 ? 'd' : 'e')
        }
      }
      const h = m.hand, k = 1 - Math.exp(-dt * 18)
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
      // em desenvolvimento o React monta, desmonta e monta de novo na hora: só a que fica usa o canvas
      await Promise.resolve()
      if (!alive) return
      try {
        m = new Motor(canvas, latest.current.fio)
        m.still = reduced
        await m.load()
      } catch { return } // sem WebGL2 fica a foto
      if (!alive) { m.dispose(); return }
      motor.current = m
      m.dye(latest.current.fio)
      m.vestir(latest.current.forma).catch(() => {})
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
      // adianta a segunda forma, para a troca ser imediata
      setTimeout(() => { if (alive) m.carregarDobra().catch(() => {}) }, 1500)
    })()
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); off(); if (motor.current) { motor.current.dispose(); motor.current = null } }
  }, [host, reduced])

  return (
    <div ref={box} className="absolute inset-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={forma === 'dobrada' ? '/images/manequim/espera-dobrada.webp' : '/images/manequim/espera.webp'}
        alt={`Manequim com o Top Multiúso em crochê, com a franja ${forma}`} loading="lazy" decoding="async"
        className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${FOCO[0] * 100}% ${FOCO[1] * 100}%` }}
      />
      <canvas key={String(reduced)} ref={cv} aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? '' : 'opacity-0'}`} />
      <MaoGuia ref={guide} />
    </div>
  )
}
