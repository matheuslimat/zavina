'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import Photo from './Photo'
import { byId, formatPrice, type Product } from '@/lib/products'
import { waLink } from '@/lib/site'

const Ctx = createContext<{ open: (id: string) => void }>({ open: () => {} })
export const useProduct = () => useContext(Ctx)

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [product, setProduct] = useState<Product | null>(null)
  const [shot, setShot] = useState(0)

  const open = useCallback((id: string) => { setProduct(byId(id)); setShot(0) }, [])
  const api = useMemo(() => ({ open }), [open])

  useEffect(() => {
    if (!product) return
    ref.current?.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = '' }
  }, [product])

  const current = product?.shots[shot]
  return (
    <Ctx.Provider value={api}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby="peca-nome"
        onClose={() => setProduct(null)}
        onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close() }}
        className="m-auto max-h-[92svh] w-[min(62rem,calc(100vw-1.5rem))] max-w-none overflow-y-auto overscroll-contain rounded-[1.75rem] bg-white p-0 text-vinho"
      >
        {/* Primeiro no DOM: recebe o foco ao abrir e fica à mão durante a rolagem. */}
        <div className="sticky top-4 z-10 mr-4 flex h-0 justify-end">
          <button type="button" aria-label="Fechar" onClick={() => ref.current?.close()} className="vidro grid size-11 shrink-0 place-items-center rounded-full">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {product && current && (
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <div className="relative aspect-[4/5] max-h-[56svh] w-full bg-nevoa md:max-h-none">
              <Photo key={current.photo} id={current.photo} alt={`${product.name}, ${current.label}`} cover sizes="(max-width: 767px) 100vw, 520px" />
            </div>
            <div className="flex flex-col p-6 sm:p-9">
              <h2 id="peca-nome" className="titulo titulo-md pr-12">{product.name}</h2>
              <p className="mt-3 text-vinho/75">{product.description}</p>
              <p className="mt-5 text-xl font-semibold">{formatPrice(product.price)}</p>
              {product.shots.length > 1 && (
                <div className="mt-7 flex flex-wrap gap-3" role="group" aria-label="Fotos da peça">
                  {product.shots.map((s, i) => (
                    <button key={s.photo} type="button" aria-pressed={i === shot} onClick={() => setShot(i)} className="w-[5.5rem] text-left text-sm leading-tight">
                      <span className={`relative mb-1.5 block aspect-square overflow-hidden rounded-xl ring-vinho ring-offset-2 transition-shadow ${i === shot ? 'ring-2' : ''}`}>
                        <Photo id={s.photo} alt="" cover sizes="88px" />
                      </span>
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
              <a
                href={waLink(`Olá! Vi no site a peça "${product.name}" (${current.label}). ${product.price === null ? 'Qual o valor e quais tamanhos vocês têm?' : 'Quais tamanhos vocês têm?'}`)}
                target="_blank" rel="noopener noreferrer"
                className="botao botao-vinho mt-9 md:mt-auto"
              >
                Pedir no WhatsApp
              </a>
            </div>
          </div>
        )}
      </dialog>
    </Ctx.Provider>
  )
}
