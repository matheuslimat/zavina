'use client'

import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import Photo from '@/components/ui/Photo'
import { useProduct } from '@/components/ui/ProductDialog'
import type { PhotoId } from '@/lib/photos'

/** Foto que corre mais devagar que a página, dentro de uma moldura fixa. */
function Drift({ id, alt, className, sizes, by = 7 }: { id: PhotoId; alt: string; className: string; sizes: string; by?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [`-${by}%`, `${by}%`])
  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div style={{ y }} className="absolute -inset-y-[10%] inset-x-0 motion-reduce:!transform-none">
        <Photo id={id} alt={alt} cover sizes={sizes} />
      </motion.div>
    </div>
  )
}

export default function Destaques() {
  const { open } = useProduct()
  return (
    <section id="bolsas" aria-label="Bolsas e saias em destaque">
      <div className="bg-candy">
        <div className="miolo grid items-center gap-12 py-24 md:grid-cols-2 md:py-36">
          <div>
            <h2 className="titulo titulo-xl">Bolsa Candy.</h2>
            <p className="texto mt-5 max-w-[34ch]">
              Amarelo suave e pérolas na alça. Use a curta na mão ou troque pela longa e saia andando.
            </p>
            <button type="button" onClick={() => open('bolsa-candy')} className="botao botao-vinho mt-8">Ver a Candy</button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Drift id="bolsa-candy" alt="Bolsa Candy amarela com alça curta de pérolas" sizes="(max-width: 767px) 50vw, 300px" className="aspect-[3/4] rounded-3xl" />
            <Drift id="bolsa-candy-alca-longa" alt="Bolsa Candy com alça longa de pérolas" sizes="(max-width: 767px) 50vw, 300px" className="mt-14 aspect-[3/4] rounded-3xl" by={4} />
          </div>
        </div>
      </div>

      <div className="grid bg-white md:grid-cols-2">
        <Drift id="saia-paraiso-tropical" alt="Saia listrada em vermelho, laranja, café e branco, usada na praia" sizes="(max-width: 767px) 100vw, 50vw" className="aspect-[11/10] md:aspect-auto md:min-h-[46rem]" />
        <div className="flex flex-col justify-center px-5 py-20 sm:px-8 md:px-16">
          <h2 className="titulo titulo-lg max-w-[11ch]">Saia Paraíso Tropical.</h2>
          <p className="texto mt-5 max-w-[34ch] text-vinho/75">
            Listras em vermelho, laranja, café e branco. Os fios soltos fazem parte do desenho e balançam junto.
          </p>
          <button type="button" onClick={() => open('saia-paraiso-tropical')} className="botao botao-vinho mt-8 self-start">Ver a saia</button>
        </div>
        <div className="order-last flex flex-col justify-center px-5 py-20 sm:px-8 md:order-none md:items-end md:px-16">
          <div className="md:max-w-[26rem]">
            <h2 className="titulo titulo-lg">Tote Brisa.</h2>
            <p className="texto mt-5 max-w-[34ch] text-vinho/75">Crochê encorpado, que para em pé sozinho, com alça de madeira.</p>
            <button type="button" onClick={() => open('bolsa-tote-brisa')} className="botao botao-vinho mt-8">Ver a Tote</button>
          </div>
        </div>
        <Drift id="bolsa-tote-brisa" alt="Bolsa Tote Brisa em crochê cru com alça de madeira" sizes="(max-width: 767px) 100vw, 50vw" className="aspect-[11/10] md:aspect-auto md:min-h-[46rem]" />
      </div>
    </section>
  )
}
