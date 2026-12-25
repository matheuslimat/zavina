'use client'

import dynamic from 'next/dynamic'
import { useRef, useState } from 'react'
import { useMotionValueEvent, useScroll } from 'framer-motion'
import { threadState, type CharmMode } from '@/lib/threadState'
import type { View } from '@/components/three/ThreadStage'
import Bico from '@/components/ui/Bico'
import { useInView } from '@/lib/hooks'
import { waLink } from '@/lib/site'

const ThreadStage = dynamic(() => import('@/components/three/ThreadStage'), { ssr: false })

const YARNS = [
  { name: 'Candy', hex: '#F2BE40' },
  { name: 'Off white', hex: '#E6D8C6' },
  { name: 'Terracota', hex: '#A33A12' },
  { name: 'Verde', hex: '#1C6B3C' },
  { name: 'Azul', hex: '#28348F' },
  { name: 'Café', hex: '#4A2A20' },
]
const CHARMS: { mode: CharmMode; name: string; text: string }[] = [
  { mode: 'none', name: 'Só a trama', text: 'sem aplicações' },
  { mode: 'pearls', name: 'Pérolas', text: 'com pérolas' },
  { mode: 'full', name: 'Pérolas e medalhas', text: 'com pérolas e medalhas douradas' },
]

export default function SobMedida() {
  const root = useRef<HTMLElement>(null)
  const { seen } = useInView(root, '600px')
  const [yarn, setYarn] = useState(YARNS[0])
  const [charm, setCharm] = useState(CHARMS[2])
  const state = useRef(threadState({ morph: 1, charms: 1, color: YARNS[0].hex }))
  const view = useRef<View>({ zoom: 0.8, tilt: -0.1, lift: 0 })
  const { scrollYProgress } = useScroll({ target: root, offset: ['start end', 'end start'] })
  useMotionValueEvent(scrollYProgress, 'change', (v) => { view.current.tilt = -0.34 + v * 0.5 })

  const message = `Olá! Quero encomendar uma peça sob medida no tom ${yarn.name.toLowerCase()}, ${charm.text}. Como funciona?`

  return (
    <section
      id="sob-medida"
      ref={root}
      data-nav="escuro"
      aria-labelledby="medida-titulo"
      className="relative touch-pan-y bg-vinho-fundo text-white lg:min-h-[100svh]"
    >
      <Bico className="text-vinho-fundo" />
      <div className="relative h-[46svh] overflow-hidden lg:absolute lg:inset-y-0 lg:left-[44%] lg:right-0 lg:h-auto">
        {seen && <ThreadStage host={root} state={state} view={view} mode={charm.mode} near={7.6} />}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,#2A0000,transparent_24%)] lg:bg-[linear-gradient(to_right,#2A0000,transparent_24%)]" aria-hidden="true" />
      </div>

      <div className="miolo relative flex flex-col justify-center pb-20 pt-4 lg:pointer-events-none lg:min-h-[100svh] lg:pb-16 lg:pt-24">
        <div className="lg:pointer-events-auto lg:w-[40%]">
          <h2 id="medida-titulo" className="titulo titulo-lg max-w-[10ch]">Escolha o seu fio</h2>
          <p className="texto mt-4 max-w-[34ch] text-white/80">
            Seu look feito sob medida, só para você. Troque a cor e passe a mão na trama.
          </p>
          <div className="mt-10 flex flex-col items-start gap-8">
          <fieldset>
            <legend className="mb-3 text-white/85">Cor: <span className="font-bold text-white">{yarn.name}</span></legend>
            <div className="flex gap-2.5">
              {YARNS.map((y) => (
                <label key={y.name} className="relative cursor-pointer">
                  <input
                    type="radio" name="fio" className="peer sr-only" checked={yarn === y}
                    onChange={() => { setYarn(y); state.current.color = y.hex }}
                  />
                  <span
                    className="block size-11 rounded-full border border-white/25 ring-ouro ring-offset-[3px] ring-offset-vinho transition-shadow duration-300 peer-checked:ring-2 peer-focus-visible:ring-4"
                    style={{ background: y.hex }}
                  />
                  <span className="sr-only">{y.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-3 text-white/85">Acabamento</legend>
            <div className="flex flex-wrap gap-2">
              {CHARMS.map((c) => (
                <label key={c.mode} className="cursor-pointer">
                  <input type="radio" name="acabamento" className="peer sr-only" checked={charm === c} onChange={() => setCharm(c)} />
                  <span className="flex min-h-11 items-center rounded-full border border-white/30 px-4 transition-colors duration-300 peer-checked:border-white peer-checked:bg-white peer-checked:text-vinho peer-focus-visible:ring-4 peer-focus-visible:ring-ouro">
                    {c.name}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <a href={waLink(message)} target="_blank" rel="noopener noreferrer" className="botao botao-ouro shrink-0">
            Encomendar no WhatsApp
          </a>
          </div>
        </div>
      </div>
    </section>
  )
}
