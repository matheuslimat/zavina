'use client'

import dynamic from 'next/dynamic'
import { useRef } from 'react'
import { useInView } from '@/lib/hooks'
import { INSTAGRAM, MAPS, WHATSAPP_LABEL, waLink } from '@/lib/site'

const ZavinaMap = dynamic(() => import('@/components/map/ZavinaMap'), { ssr: false })
const link = 'underline decoration-ouro decoration-2 underline-offset-4 hover:decoration-vinho'

export default function Contato() {
  const map = useRef<HTMLDivElement>(null)
  const { seen } = useInView(map, '300px')
  return (
    <section id="contato" aria-labelledby="contato-titulo" className="bg-nevoa py-24 sm:py-32">
      <div className="miolo grid gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 id="contato-titulo" className="titulo titulo-lg max-w-[11ch]">Do sertão da Paraíba para todo o Brasil.</h2>
          <dl className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            <div>
              <dt className="font-semibold">Endereço</dt>
              <dd className="mt-1 text-vinho/80">
                Rua Cantidiano de Andrade, 790<br />Catolé do Rocha, PB, 58884-000<br />
                <a href={MAPS} target="_blank" rel="noopener noreferrer" className={link}>Como chegar</a>
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Atendimento</dt>
              <dd className="mt-1 text-vinho/80">Segunda a sexta, 9h às 18h<br />Sábado, 9h às 14h</dd>
            </div>
            <div>
              <dt className="font-semibold">WhatsApp</dt>
              <dd className="mt-1 text-vinho/80"><a href={waLink()} target="_blank" rel="noopener noreferrer" className={link}>{WHATSAPP_LABEL}</a></dd>
            </div>
            <div>
              <dt className="font-semibold">Instagram</dt>
              <dd className="mt-1 text-vinho/80"><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={link}>@zavina_brand</a></dd>
            </div>
          </dl>
        </div>
        <div ref={map} className="isolate h-[22rem] overflow-hidden rounded-3xl bg-white sm:h-[28rem]">{seen && <ZavinaMap />}</div>
      </div>
    </section>
  )
}
