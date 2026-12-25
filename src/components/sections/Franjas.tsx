'use client'

import Drift from '@/components/ui/Drift'
import Photo from '@/components/ui/Photo'
import { useProduct } from '@/components/ui/ProductDialog'

export default function Franjas() {
  const { open } = useProduct()
  return (
    <section id="franjas" aria-labelledby="franjas-titulo" className="relative bg-white">
      <div className="miolo grid gap-4 pb-20 pt-10 sm:grid-cols-2 sm:pb-28">
        {([
          ['cropped-lua', 'cropped-lua-off-white', 'Lua off white, tomara que caia'],
          ['cropped-lua-assimetrico', 'cropped-lua-assimetrico', 'Lua off white, um ombro só'],
        ] as const).map(([id, photo, label]) => (
          <button key={id} type="button" onClick={() => open(id)} className="group relative aspect-[4/5] overflow-hidden rounded-3xl text-left">
            <Photo id={photo} alt="" cover sizes="(max-width: 639px) 100vw, 600px" className="transition-transform duration-1000 ease-fio group-hover:scale-[1.035]" />
            <span className="vidro absolute bottom-4 left-4 rounded-full px-5 py-2 font-medium">{label}</span>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.15fr_1fr]">
        <Drift
          id="cropped-franjas-look" alt="Mulher de cropped off white com franjas e saia amarela de amarração" sizes="(max-width: 1023px) 100vw, 55vw"
          className="aspect-[4/5] lg:aspect-auto lg:min-h-[56rem]" focus="50% 30%"
        />
        <div className="flex flex-col justify-center px-5 py-16 sm:px-8 lg:px-16">
          <h2 id="franjas-titulo" className="titulo titulo-lg">Cropped Franjas</h2>
          <p className="texto mt-5 max-w-[34ch] text-vinho/80">
            Em fio Encanto off white. As franjas acompanham cada passo e a amarração nas costas ajusta a peça ao corpo.
          </p>
          <button type="button" onClick={() => open('cropped-franjas')} className="botao botao-vinho mt-8 self-start">Ver o cropped</button>
          <div className="mt-14 grid grid-cols-2 gap-3 sm:gap-4">
            <Drift id="cropped-franjas-look-2" alt="A mesma mulher de cabeça baixa, com o cropped de franjas visto de frente" sizes="(max-width: 1023px) 50vw, 280px" className="aspect-[3/4] rounded-2xl" by={4} />
            <Drift id="cropped-franjas-costas" alt="Costas do cropped, com amarração trançada" sizes="(max-width: 1023px) 50vw, 280px" className="mt-10 aspect-[3/4] rounded-2xl" by={7} />
          </div>
        </div>
      </div>
    </section>
  )
}
