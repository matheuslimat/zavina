'use client'

import Bico from '@/components/ui/Bico'
import Drift from '@/components/ui/Drift'
import { useProduct } from '@/components/ui/ProductDialog'

export default function Destaques() {
  const { open } = useProduct()
  return (
    <section id="bolsas" aria-label="Bolsas e saias em destaque">
      <div className="relative bg-candy">
        <Bico className="text-candy" />
        <div className="miolo grid items-center gap-12 py-24 md:grid-cols-2 md:py-36">
          <div>
            <h2 className="titulo titulo-xl">Bolsa Candy</h2>
            <p className="texto mt-5 max-w-[32ch]">
              Amarelo suave e pérolas na alça. Use a curta na mão ou troque pela longa, no ombro.
            </p>
            <button type="button" onClick={() => open('bolsa-candy')} className="botao botao-vinho mt-8">Ver a Candy</button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Drift id="bolsa-candy" alt="Bolsa Candy amarela com alça curta de pérolas" sizes="(max-width: 767px) 50vw, 300px" className="aspect-[3/4] rounded-3xl" />
            <Drift id="bolsa-candy-alca-longa" alt="Bolsa Candy com alça longa de pérolas" sizes="(max-width: 767px) 50vw, 300px" className="mt-14 aspect-[3/4] rounded-3xl" by={3} />
          </div>
        </div>
      </div>

      <div className="relative grid bg-white md:grid-cols-2">
        <Bico className="text-white" />
        <Drift id="saia-paraiso-tropical" alt="Saia listrada em vermelho, laranja, café e branco, usada na praia" sizes="(max-width: 767px) 100vw, 50vw" className="aspect-[11/10] md:aspect-auto md:min-h-[46rem]" />
        <div className="flex flex-col justify-center px-5 py-20 sm:px-8 md:px-16">
          <h2 className="titulo titulo-lg max-w-[10ch]">Saia Paraíso Tropical</h2>
          <p className="texto mt-5 max-w-[34ch] text-vinho/80">
            Listras em vermelho, laranja, café e branco. Os fios soltos fazem parte do desenho.
          </p>
          <button type="button" onClick={() => open('saia-paraiso-tropical')} className="botao botao-vinho mt-8 self-start">Ver a saia</button>
        </div>
        <div className="order-last flex flex-col justify-center px-5 py-20 sm:px-8 md:order-none md:items-end md:px-16">
          <div className="md:max-w-[26rem]">
            <h2 className="titulo titulo-lg">Tote Brisa</h2>
            <p className="texto mt-5 max-w-[34ch] text-vinho/80">Feita em crochê, com alça de madeira e plaquinha dourada.</p>
            <button type="button" onClick={() => open('bolsa-tote-brisa')} className="botao botao-vinho mt-8">Ver a Tote</button>
          </div>
        </div>
        <Drift id="bolsa-tote-brisa" alt="Bolsa Tote Brisa em crochê cru com alça de madeira" sizes="(max-width: 767px) 100vw, 50vw" className="aspect-[11/10] md:aspect-auto md:min-h-[46rem]" />
      </div>
    </section>
  )
}
