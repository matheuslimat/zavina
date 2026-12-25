'use client'

import dynamic from 'next/dynamic'
import { useRef, useState } from 'react'
import { motion, useMotionTemplate, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import Monogram from '@/components/ui/Monogram'
import { threadState } from '@/lib/threadState'
import type { View } from '@/components/three/ThreadStage'
import { useReduced } from '@/lib/hooks'

const ThreadStage = dynamic(() => import('@/components/three/ThreadStage'), { ssr: false })

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a))
const smooth = (t: number) => t * t * (3 - 2 * t)

export default function Hero() {
  const root = useRef<HTMLElement>(null)
  const state = useRef(threadState())
  const view = useRef<View>({ zoom: 0, tilt: 0, lift: 0.12 })
  const reduced = useReduced()
  const [ready, setReady] = useState(false)
  const { scrollYProgress: p } = useScroll({ target: root, offset: ['start start', 'end end'] })

  const drive = (v: number) => {
    state.current.morph = smooth(span(v, 0.06, 0.5))
    state.current.charms = span(v, 0.58, 0.78)
    view.current.zoom = smooth(span(v, 0.16, 0.86))
    view.current.lift = 0.12 * (1 - smooth(span(v, 0.05, 0.4)))
    view.current.tilt = -0.42 * smooth(span(v, 0.3, 0.62)) + 0.24 * smooth(span(v, 0.62, 0.95))
  }
  useMotionValueEvent(p, 'change', (v) => { if (!reduced) drive(v) })

  // O título estica junto com o fio.
  const stretch = useTransform(p, [0, 0.13], [80, 125])
  const fontStretch = useMotionTemplate`${stretch}%`
  const o1 = useTransform(p, [0, 0.1, 0.17], [1, 1, 0])
  const o2 = useTransform(p, [0.3, 0.38, 0.5, 0.56], [0, 1, 1, 0])
  const y2 = useTransform(p, [0.3, 0.56], [50, -50])
  const o3 = useTransform(p, [0.64, 0.72, 1], [0, 1, 1])
  const y3 = useTransform(p, [0.64, 1], [50, -10])
  const v1 = useTransform(o1, (o) => (o < 0.02 ? 'hidden' : 'visible'))
  const shade = useTransform(p, [0.25, 0.4], [0, 1])
  const mark = useTransform(p, [0, 0.05], [1, 0])

  return (
    <section
      ref={root}
      data-nav="escuro"
      aria-label="Zavina"
      className="relative h-[380svh] touch-pan-y bg-vinho text-white motion-reduce:h-[100svh]"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* Fica atrás do 3D: aparece antes dele carregar e se não houver WebGL. */}
        <motion.div style={{ opacity: reduced ? 1 : mark }} className="absolute inset-x-0 top-[37%] flex -translate-y-1/2 justify-center text-ouro">
          <Monogram className={`h-[min(56svh,82vw)] transition-opacity duration-700 ${ready ? 'opacity-0' : ''}`} weight={0.03} />
        </motion.div>
        <ThreadStage host={root} state={state} view={view} onReady={() => setReady(true)} />

        <motion.div
          style={{ opacity: reduced ? 0 : shade }}
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(42_0_0/.92),rgb(42_0_0/.45)_38%,transparent_70%)]"
          aria-hidden="true"
        />

        <motion.div style={reduced ? { opacity: 1, visibility: 'visible' } : { opacity: o1, visibility: v1 }} className="absolute inset-x-0 bottom-0 pb-[max(2.5rem,6svh)] text-center">
          <div className="miolo">
            <motion.h1 className="titulo text-[clamp(2.35rem,6.6vw,6rem)] sm:whitespace-nowrap" style={{ fontStretch: reduced ? '94%' : fontStretch }}>
              Tudo começa com um fio.
            </motion.h1>
            <p className="texto mx-auto mt-4 max-w-[52ch] text-white/80">
              Crochê feito à mão em Catolé do Rocha, na Paraíba.
            </p>
          </div>
        </motion.div>

        <div className="miolo pointer-events-none absolute inset-x-0 bottom-0 motion-reduce:hidden">
          <motion.p style={{ opacity: o2, y: y2 }} className="titulo titulo-xl absolute bottom-[9svh] max-w-[9ch]">
            Ponto por ponto.
          </motion.p>
          <motion.p style={{ opacity: o3, y: y3 }} className="titulo titulo-xl absolute bottom-[9svh] max-w-[9ch]">
            Pérola por pérola.
          </motion.p>
        </div>
      </div>
    </section>
  )
}
