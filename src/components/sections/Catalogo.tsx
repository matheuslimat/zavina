'use client'

import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import Photo from '@/components/ui/Photo'
import { useProduct } from '@/components/ui/ProductDialog'
import { CATEGORIES, formatPrice, products, type Category } from '@/lib/products'

type Filter = 'Tudo' | Category
const FILTERS: Filter[] = ['Tudo', ...CATEGORIES]

export default function Catalogo() {
  const [filter, setFilter] = useState<Filter>('Tudo')
  const { open } = useProduct()
  const list = filter === 'Tudo' ? products : products.filter((p) => p.category === filter)

  return (
    <section id="catalogo" aria-labelledby="catalogo-titulo" className="bg-white py-24 sm:py-36">
      <div className="miolo">
        <div className="flex flex-col gap-8">
          <h2 id="catalogo-titulo" className="titulo titulo-xl">Todas as peças.</h2>
          <LayoutGroup id="filtros">
            <div className="sem-barra -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
              <div className="flex w-max rounded-full bg-nevoa p-1" role="group" aria-label="Filtrar por categoria">
                {FILTERS.map((f) => (
                  <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className="relative min-h-11 rounded-full px-4 font-medium sm:px-5">
                    {filter === f && (
                      <motion.span layoutId="pilula" className="absolute inset-0 rounded-full bg-vinho" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                    )}
                    <span className={`relative transition-colors duration-300 ${filter === f ? 'text-white' : ''}`}>{f}</span>
                  </button>
                ))}
              </div>
            </div>
          </LayoutGroup>
        </div>

        <p className="sr-only" role="status">{list.length} peças</p>
        <ul className="mt-12 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((p) => (
              <motion.li key={p.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                <button type="button" onClick={() => open(p.id)} className="group block w-full text-left">
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-nevoa">
                    <Photo id={p.shots[0].photo} alt="" cover sizes="(max-width: 1023px) 50vw, 295px" className="transition-transform duration-1000 ease-fio group-hover:scale-[1.04]" />
                  </span>
                  <span className="mt-3 block font-semibold leading-snug tracking-tight">{p.name}</span>
                  <span className="mt-0.5 block text-[.95rem] text-vinho/70">{formatPrice(p.price)}</span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </section>
  )
}
