'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import Bico from '@/components/ui/Bico'
import Photo from '@/components/ui/Photo'
import { useProduct } from '@/components/ui/ProductDialog'
import { useMedia } from '@/lib/hooks'
import { byId } from '@/lib/products'

const LINE = ['sandalia-lumiere', 'scarpin-lauren', 'papete-lara', 'sandalia-isis', 'tamanco-serena', 'tamanco-louise', 'rasteira-larissa'].map(byId)

export default function Calcados() {
  const root = useRef<HTMLElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const { open } = useProduct()
  const pinned = useMedia('(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)')
  const [extra, setExtra] = useState(0)

  useEffect(() => {
    if (!pinned || !rail.current) { setExtra(0); return }
    const el = rail.current
    const measure = () => setExtra(Math.max(0, el.scrollWidth - document.documentElement.clientWidth))
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    ro.observe(document.documentElement)
    return () => ro.disconnect()
  }, [pinned])

  const { scrollYProgress } = useScroll({ target: root, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, (v) => -v * extra)

  return (
    <section id="calcados" ref={root} aria-labelledby="calcados-titulo" className="relative bg-nevoa" style={pinned ? { height: `calc(100vh + ${extra}px)` } : undefined}>
      <Bico className="text-nevoa" />
      <div className={pinned ? 'sticky top-0 flex h-screen flex-col justify-center overflow-hidden pt-12' : 'py-24'}>
        <div className="miolo">
          <h2 id="calcados-titulo" className="titulo titulo-lg">Calçados</h2>
          <p className="texto mt-3 max-w-[40ch] text-vinho/75">Sandálias, tamancos e scarpins para completar o look.</p>
        </div>
        <div className={pinned ? '' : 'sem-barra snap-x snap-mandatory overflow-x-auto'}>
          <motion.div
            ref={rail}
            style={{ x: pinned ? x : 0 }}
            className="mt-10 flex w-max gap-4 px-5 sm:px-8 xl:px-[max(2rem,calc((100vw-1240px)/2+2rem))]"
          >
            {LINE.map((p) => (
              <button key={p.id} type="button" onClick={() => open(p.id)} className="group w-[min(78vw,27rem)] shrink-0 snap-center text-left lg:w-[min(27rem,58vh)]">
                <span className="relative block aspect-square overflow-hidden rounded-3xl bg-white">
                  <Photo id={p.shots[0].photo} alt={`${p.name}, ${p.shots[0].label}`} cover sizes="(max-width: 1023px) 78vw, 432px" />
                  {p.shots[1] && (
                    <Photo id={p.shots[1].photo} alt="" cover sizes="(max-width: 1023px) 78vw, 432px" className="opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100" />
                  )}
                </span>
                <span className="mt-4 block text-[1.4rem] font-medium">{p.name}</span>
                <span className="block text-vinho/70">{p.shots.map((s) => s.label).join(' ou ').toLowerCase()}</span>
              </button>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
