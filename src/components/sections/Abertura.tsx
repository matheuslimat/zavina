'use client'

import dynamic from 'next/dynamic'
import { useRef, useState } from 'react'
import { motion, useMotionTemplate, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion'
import Monogram from '@/components/ui/Monogram'
import Photo from '@/components/ui/Photo'
import { useProduct } from '@/components/ui/ProductDialog'
import type { View } from '@/components/three/ThreadStage'
import type { PhotoId } from '@/lib/photos'
import { threadState } from '@/lib/threadState'
import { useMedia, useReduced } from '@/lib/hooks'

const ThreadStage = dynamic(() => import('@/components/three/ThreadStage'), { ssr: false })

/** Roteiro da abertura, em telas roladas. */
const END = 5.7
const at = (screens: number) => screens / END
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const span = (p: number, a: number, b: number) => clamp((p - at(a)) / (at(b) - at(a)))
const smooth = (t: number) => t * t * (3 - 2 * t)

const STEPS: { photo: PhotoId; alt: string; title: string; text: string }[] = [
  {
    photo: 'cropped-lua-terracota-detalhe',
    alt: 'Trama terracota de perto, com pérolas, uma medalha dourada e a plaquinha Zavina',
    title: 'Cropped Lua',
    text: 'Pérolas e medalhas douradas presas uma a uma na trama. A plaquinha leva o nome da marca.',
  },
  {
    photo: 'cropped-lua-terracota',
    alt: 'Cropped Lua terracota de um ombro só, visto de frente no manequim',
    title: 'De um ombro só',
    text: 'O corte cruza o corpo e termina em ponta, onde ficam os pingentes mais longos.',
  },
  {
    photo: 'cropped-lua-terracota-espelho',
    alt: 'Cropped Lua terracota no manequim, com as costas refletidas no espelho',
    title: 'As costas também',
    text: 'As pérolas dão a volta inteira na peça. A alça é um cordão do mesmo fio.',
  },
]

export default function Abertura() {
  const root = useRef<HTMLElement>(null)
  const state = useRef(threadState())
  const view = useRef<View>({ zoom: 0, tilt: 0, lift: 0.13 })
  const reduced = useReduced()
  const wide = useMedia('(min-width: 1024px)')
  const { open } = useProduct()
  const [ready, setReady] = useState(false)
  const [live, setLive] = useState(true)
  const [step, setStep] = useState(-1)
  const { scrollYProgress: p } = useScroll({ target: root, offset: ['start start', 'end end'] })

  useMotionValueEvent(p, 'change', (v) => {
    if (reduced) return
    state.current.morph = span(v, 0.12, 2)
    state.current.charms = span(v, 2.05, 2.6)
    view.current.zoom = smooth(span(v, 0.7, 2.7))
    view.current.lift = 0.13 * (1 - smooth(span(v, 0.1, 0.9)))
    view.current.tilt = -0.3 * smooth(span(v, 1.2, 2.1)) + 0.34 * smooth(span(v, 2.1, 3.2))
    setLive(v < at(3.35))
    setStep(v < at(3.55) ? -1 : v < at(4.3) ? 0 : v < at(4.95) ? 1 : 2)
  })

  const t = (stops: number[]) => stops.map(at)
  // O título se abre junto com o fio que se solta.
  const track = useTransform(p, t([0, 0.55]), [-0.015, 0.09])
  const letterSpacing = useMotionTemplate`${track}em`
  const o1 = useTransform(p, t([0, 0.4, 0.75]), [1, 1, 0])
  const v1 = useTransform(o1, (o) => (o < 0.02 ? 'hidden' : 'visible'))
  const oThread = useTransform(p, t([0, 2.5, 2.8]), [1, 1, 0])
  const o2 = useTransform(p, t([1.05, 1.3, 1.75, 2]), [0, 1, 1, 0])
  const y2 = useTransform(p, t([1.05, 2]), [40, -40])
  const o3 = useTransform(p, t([2.15, 2.4, 2.8, 3]), [0, 1, 1, 0])
  const y3 = useTransform(p, t([2.15, 3]), [40, -40])
  const shade = useTransform(p, t([0.8, 1.2, 2.9, 3.1]), [0, 1, 1, 0])
  const mark = useTransform(p, t([0, 0.2]), [1, 0])

  // A trama 3D vira a foto da peça real, e a foto recua até virar cartão.
  const oPhoto = useTransform(p, t([2.85, 3.15]), [0, 1])
  const vPhoto = useTransform(oPhoto, (o) => (o < 0.01 ? 'hidden' : 'visible'))
  const k = useTransform(p, (v) => smooth(span(v, 3.1, 3.7)))
  const box = wide ? { l: 54, r: 7, t: 13, b: 9 } : { l: 5, r: 5, t: 10, b: 36 }
  const left = useTransform(k, (x) => `${box.l * x}%`)
  const right = useTransform(k, (x) => `${box.r * x}%`)
  const top = useTransform(k, (x) => `${box.t * x}%`)
  const bottom = useTransform(k, (x) => `${box.b * x}%`)
  const borderRadius = useTransform(k, (x) => 28 * x)
  const white = useTransform(k, [0, 0.35], [0, 1])
  const zoomPhoto = useTransform(p, t([2.85, 3.7]), [1.35, 1])

  if (reduced) return <Quieta />

  return (
    <section ref={root} aria-label="Zavina" className="relative touch-pan-y bg-vinho text-white" style={{ height: `${(END + 1) * 100}svh` }}>
      {/* Trechos em que a barra do topo fica clara sobre escuro, e âncora do menu */}
      <div data-nav="escuro" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0" style={{ height: `${3.35 * 100}svh` }} />
      <div id="lua" aria-hidden="true" className="absolute" style={{ top: `calc(${3.8 * 100}svh + 4rem)` }} />

      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div style={{ opacity: mark }} className="absolute inset-x-0 top-[37%] flex -translate-y-1/2 justify-center text-ouro">
          <Monogram className={`h-[min(50svh,80vw)] transition-opacity duration-700 ${ready ? 'opacity-0' : ''}`} weight={0.028} />
        </motion.div>
        <ThreadStage host={root} state={state} view={view} active={live} onReady={() => setReady(true)} />

        <motion.div
          style={{ opacity: shade }}
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(26_0_0/.9),rgb(26_0_0/.35)_36%,transparent_66%)]"
          aria-hidden="true"
        />

        <motion.div style={{ opacity: o1, visibility: v1 }} className="absolute inset-x-0 bottom-[7.5rem] text-center sm:bottom-[8rem]">
          <div className="miolo">
            <motion.h1 className="titulo text-[clamp(2.7rem,6vw,5.6rem)] sm:whitespace-nowrap" style={{ letterSpacing }}>
              Tudo começa <br className="sm:hidden" />com um fio
            </motion.h1>
            <p className="texto mt-3 text-white/85">Crochê feito à mão em Campina Grande, na Paraíba</p>
          </div>
        </motion.div>

        <Pista progress={p} opacity={oThread} label={o1} />

        <div className="miolo pointer-events-none absolute inset-x-0 bottom-0">
          <motion.p style={{ opacity: o2, y: y2 }} className="titulo titulo-xl absolute bottom-[14svh] max-w-[8ch]">Ponto por ponto</motion.p>
          <motion.p style={{ opacity: o3, y: y3 }} className="titulo titulo-xl absolute bottom-[14svh] max-w-[8ch]">Pérola por pérola</motion.p>
        </div>

        <motion.div style={{ opacity: white }} className="pointer-events-none absolute inset-0 bg-white" aria-hidden="true" />
        <motion.div
          style={{ opacity: oPhoto, visibility: vPhoto, left, right, top, bottom, borderRadius }}
          className="absolute overflow-hidden bg-vinho"
        >
          {STEPS.map((s, i) => (
            <div
              key={s.photo}
              className="absolute inset-0 transition-[clip-path] duration-[900ms] ease-fio"
              style={{ clipPath: i === 0 || step >= i ? 'inset(0% 0 0 0)' : 'inset(100% 0 0 0)' }}
            >
              <motion.div
                className="absolute inset-0 transition-transform duration-[1200ms] ease-fio"
                style={i === 0 ? { scale: zoomPhoto } : { transform: step >= i ? 'none' : 'translateY(12%) scale(1.12)' }}
              >
                <Photo id={s.photo} alt={s.alt} cover sizes="(max-width: 1023px) 100vw, 60vw" priority={i === 0} />
              </motion.div>
            </div>
          ))}
        </motion.div>

        <div className="miolo pointer-events-none absolute inset-0 text-vinho">
          <div className="absolute inset-x-5 top-[67%] sm:inset-x-8 lg:right-auto lg:top-1/2 lg:w-[42%] lg:-translate-y-1/2">
            <div className="grid">
              {STEPS.map((s, i) => (
                <div
                  key={s.photo}
                  aria-hidden={step !== i}
                  className={`col-start-1 row-start-1 transition-[opacity,transform] duration-700 ease-fio ${
                    step === i ? '' : i < step ? '-translate-y-6 opacity-0' : 'translate-y-6 opacity-0'
                  }`}
                >
                  <h2 className="titulo titulo-lg">{s.title}</h2>
                  <p className="texto mt-3 max-w-[36ch] text-vinho/80 lg:mt-5">{s.text}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              tabIndex={step < 0 ? -1 : 0}
              onClick={() => open('cropped-lua-terracota')}
              className={`botao botao-vinho pointer-events-auto mt-5 transition-opacity duration-500 lg:mt-9 ${step < 0 ? 'invisible opacity-0' : ''}`}
            >
              Ver a peça
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

/** O convite para rolar: uma pérola que desce pelo fio, com o texto ao lado. */
function Pista({ progress, opacity, label }: { progress: MotionValue<number>; opacity: MotionValue<number>; label: MotionValue<number> }) {
  const fill = useTransform(progress, [0, at(2.8)], [0, 1])
  return (
    <motion.div style={{ opacity }} className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
      <motion.span style={{ opacity: label }} className="mb-2 text-[1.05rem] font-medium">Role para baixo</motion.span>
      <span className="relative block h-16 w-px bg-white/25" aria-hidden="true">
        <motion.span style={{ scaleY: fill }} className="absolute inset-0 origin-top bg-ouro" />
        <span className="perola absolute -left-[6.5px] top-0 size-3.5 rounded-full" />
      </span>
    </motion.div>
  )
}

/** Versão sem animação de rolagem, para quem pediu menos movimento no aparelho. */
function Quieta() {
  const { open } = useProduct()
  return (
    <section aria-label="Zavina">
      <div data-nav="escuro" className="flex min-h-[100svh] flex-col items-center justify-center gap-8 bg-vinho px-5 text-center text-white">
        <Monogram className="h-[min(44svh,70vw)] text-ouro" weight={0.03} />
        <div>
          <h1 className="titulo titulo-xl">Tudo começa com um fio</h1>
          <p className="texto mt-3 text-white/85">Crochê feito à mão em Campina Grande, na Paraíba</p>
        </div>
      </div>
      <div id="lua" className="miolo grid gap-12 py-24 lg:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.photo}>
            <Photo id={s.photo} alt={s.alt} sizes="(max-width: 1023px) 100vw, 400px" className="w-full rounded-3xl" />
            <h2 className="titulo titulo-md mt-6">{s.title}</h2>
            <p className="texto mt-2 text-vinho/80">{s.text}</p>
          </div>
        ))}
        <button type="button" onClick={() => open('cropped-lua-terracota')} className="botao botao-vinho justify-self-start">Ver a peça</button>
      </div>
    </section>
  )
}
