'use client'

import dynamic from 'next/dynamic'
import { useRef } from 'react'
import Bico from '@/components/ui/Bico'
import { useInView } from '@/lib/hooks'
import { INSTAGRAM, MAPS, WHATSAPP_LABEL, waLink } from '@/lib/site'

const ZavinaMap = dynamic(() => import('@/components/map/ZavinaMap'), { ssr: false })
const link = 'underline decoration-ouro decoration-2 underline-offset-4 hover:decoration-vinho'

export default function Contato() {
  const map = useRef<HTMLDivElement>(null)
  const { seen } = useInView(map, '300px')
  return (
    <section id="contato" aria-labelledby="contato-titulo" className="relative bg-nevoa py-24 sm:py-32">
      <Bico className="text-nevoa" />
      <div className="miolo grid gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 id="contato-titulo" className="titulo titulo-lg max-w-[12ch]">De Campina Grande para todo o Brasil</h2>
          <dl className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            <div>
              <dt className="text-[1.25rem] font-bold">Endereço</dt>
              <dd className="mt-1 text-vinho/80">
                Alto Branco, Campina Grande, PB<br />Rua e número em breve<br />
                <a href={MAPS} target="_blank" rel="noopener noreferrer" className={link}>Ver o bairro no mapa</a>
              </dd>
            </div>
            <div>
              <dt className="text-[1.25rem] font-bold">Atendimento</dt>
              <dd className="mt-1 text-vinho/80">Segunda a sexta, 9h às 18h<br />Sábado, 9h às 14h</dd>
            </div>
            <div>
              <dt className="text-[1.25rem] font-bold">WhatsApp</dt>
              <dd className="mt-1 text-vinho/80"><a href={waLink()} target="_blank" rel="noopener noreferrer" className={link}>{WHATSAPP_LABEL}</a></dd>
            </div>
            <div>
              <dt className="text-[1.25rem] font-bold">Instagram</dt>
              <dd className="mt-1 text-vinho/80"><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={link}>@zavina_brand</a></dd>
            </div>
          </dl>
        </div>
        <div ref={map} className="isolate h-[22rem] overflow-hidden rounded-3xl bg-white sm:h-[28rem]">{seen && <ZavinaMap />}</div>
      </div>
    </section>
  )
}
