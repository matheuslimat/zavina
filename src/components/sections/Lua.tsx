'use client'

import { useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion'
import Photo from '@/components/ui/Photo'
import { useProduct } from '@/components/ui/ProductDialog'
import type { PhotoId } from '@/lib/photos'

const STEPS: { photo: PhotoId; alt: string; title: string; text: string }[] = [
  {
    photo: 'cropped-lua-terracota-detalhe',
    alt: 'Trama terracota de perto, com pérolas, uma medalha dourada e a plaquinha Zavina',
    title: 'Cada pérola tem o seu lugar.',
    text: 'Pérolas e medalhas douradas são presas uma a uma na trama. A plaquinha assina a peça.',
  },
  {
    photo: 'cropped-lua-terracota',
    alt: 'Cropped Lua terracota de um ombro só, visto de frente no manequim',
    title: 'Um ombro só. Barra em ponta.',
    text: 'O corte atravessa o corpo na diagonal e termina de um lado, onde ficam os pingentes mais longos.',
  },
  {
    photo: 'cropped-lua-terracota-espelho',
    alt: 'Cropped Lua terracota no manequim, com as costas refletidas no espelho',
    title: 'Bonito também de costas.',
    text: 'As pérolas dão a volta inteira. A alça é um cordão feito com o mesmo fio.',
  },
]

export default function Lua() {
  const root = useRef<HTMLDivElement>(null)
  const { open } = useProduct()
  const [step, setStep] = useState(0)
  const { scrollYProgress: p } = useScroll({ target: root, offset: ['start start', 'end end'] })
  useMotionValueEvent(p, 'change', (v) => setStep(Math.min(2, Math.floor(v * 3))))

  return (
    <section id="lua" aria-labelledby="lua-titulo" className="bg-white">
      <div className="miolo pb-10 pt-28 sm:pt-40">
        <h2 id="lua-titulo" className="titulo titulo-xl">Cropped Lua.</h2>
        <p className="texto mt-5 max-w-[36ch] text-vinho/75">
          A peça que você acabou de ver nascer. Em terracota ou em off white.
        </p>
      </div>

      {/* Telas largas: a foto fica presa e o texto conduz. */}
      <div ref={root} className="miolo relative hidden h-[300vh] lg:block motion-reduce:lg:hidden">
        <div className="sticky top-0 grid h-screen grid-cols-[1fr_auto] items-center gap-16">
          <div className="relative h-72">
            {STEPS.map((s, i) => (
              <div
                key={s.photo}
                aria-hidden={step !== i}
                className={`absolute inset-x-0 top-0 transition-[opacity,transform] duration-700 ease-fio ${
                  step === i ? '' : i < step ? '-translate-y-8 opacity-0' : 'translate-y-8 opacity-0'
                }`}
              >
                <h3 className="titulo titulo-lg max-w-[12ch]">{s.title}</h3>
                <p className="texto mt-5 max-w-[38ch] text-vinho/75">{s.text}</p>
              </div>
            ))}
            <button type="button" onClick={() => open('cropped-lua-terracota')} className="botao botao-vinho absolute top-[calc(100%+3.5rem)]">
              Ver a peça
            </button>
          </div>
          <div className="relative aspect-[3/4] h-[min(80vh,760px)] overflow-hidden rounded-[2rem] bg-nevoa">
            {STEPS.map((s, i) => <Layer key={s.photo} i={i} p={p} {...s} />)}
          </div>
        </div>
      </div>

      {/* Telas pequenas: sequência simples. */}
      <div className="miolo grid gap-14 pb-8 lg:hidden motion-reduce:lg:grid motion-reduce:lg:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.photo}>
            <Photo id={s.photo} alt={s.alt} sizes="(max-width: 1023px) 100vw, 400px" className="w-full rounded-3xl" />
            <h3 className="titulo titulo-md mt-6">{s.title}</h3>
            <p className="mt-2 max-w-[42ch] text-vinho/75">{s.text}</p>
          </div>
        ))}
        <button type="button" onClick={() => open('cropped-lua-terracota')} className="botao botao-vinho justify-self-start">
          Ver a peça
        </button>
      </div>

      <div className="miolo grid gap-4 py-20 sm:grid-cols-2 sm:py-28">
        {([
          ['cropped-lua', 'cropped-lua-off-white', 'Off white, tomara que caia'],
          ['cropped-lua-assimetrico', 'cropped-lua-assimetrico', 'Off white, um ombro só'],
        ] as const).map(([id, photo, label]) => (
          <button key={id} type="button" onClick={() => open(id)} className="group relative aspect-[4/5] overflow-hidden rounded-3xl text-left">
            <Photo id={photo} alt="" cover sizes="(max-width: 639px) 100vw, 600px" className="transition-transform duration-1000 ease-fio group-hover:scale-[1.035]" />
            <span className="vidro absolute bottom-4 left-4 rounded-full px-5 py-2.5 font-medium">{label}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

/** Cada foto sobe como uma cortina sobre a anterior e desliza por dentro da moldura. */
function Layer({ i, p, photo, alt }: { i: number; p: MotionValue<number>; photo: PhotoId; alt: string }) {
  const a = i / 3 - 0.09, b = i / 3 + 0.05
  const clip = useTransform(p, [a, b], i === 0 ? [0, 0] : [100, 0])
  const clipPath = useTransform(clip, (v) => `inset(${v}% 0 0 0)`)
  const y = useTransform(p, [a, (i + 1) / 3 + 0.05], ['5%', '-5%'])
  return (
    <motion.div style={{ clipPath }} className="absolute inset-0">
      <motion.div style={{ y }} className="absolute -inset-y-[8%] inset-x-0">
        <Photo id={photo} alt={alt} cover sizes="570px" priority={i === 0} />
      </motion.div>
    </motion.div>
  )
}
