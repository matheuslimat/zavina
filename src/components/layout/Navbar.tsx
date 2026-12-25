'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useScroll } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import Monogram from '@/components/ui/Monogram'
import { waLink } from '@/lib/site'

const LINKS = [
  ['Cropped Lua', '#lua'],
  ['Franjas', '#franjas'],
  ['Bolsas', '#bolsas'],
  ['Sob medida', '#sob-medida'],
  ['Calçados', '#calcados'],
  ['Todas as peças', '#catalogo'],
  ['Contato', '#contato'],
] as const

export default function Navbar() {
  const [dark, setDark] = useState(true)
  const [menu, setMenu] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const { scrollYProgress } = useScroll()

  // A barra muda de tom conforme a seção que está passando por baixo dela.
  useEffect(() => {
    const live = new Set<Element>()
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? live.add(e.target) : live.delete(e.target)))
      setDark(live.size > 0)
    }, { rootMargin: '-28px 0px -96% 0px' })
    document.querySelectorAll('[data-nav="escuro"]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!menu) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); toggle.current?.focus() } }
    const wide = window.matchMedia('(min-width: 1024px)')
    const close = () => setMenu(false)
    window.addEventListener('keydown', esc)
    wide.addEventListener('change', close)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', esc)
      wide.removeEventListener('change', close)
      document.documentElement.style.overflow = ''
    }
  }, [menu])

  const onDark = dark || menu
  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${onDark ? 'text-white' : 'text-vinho'}`}>
      <div className={`relative transition-colors duration-500 ${menu ? 'bg-vinho' : onDark ? 'vidro-vinho' : 'vidro'}`}>
        <div className="miolo flex h-14 items-center justify-between">
          <a href="#topo" onClick={() => setMenu(false)} className="flex items-center gap-2.5 font-marca text-[1.35rem] tracking-[.14em]" aria-label="Zavina, voltar ao início">
            <Monogram className={`w-7 transition-colors duration-500 ${onDark ? 'text-ouro' : ''}`} weight={0.075} />
            ZAVINA
          </a>
          <nav aria-label="Principal" className="hidden gap-6 text-[1.08rem] lg:flex">
            {LINKS.map(([label, href]) => (
              <a key={href} href={href} className="py-2 opacity-85 transition-opacity hover:opacity-100">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <a href={waLink()} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-9 items-center rounded-full px-4 text-[1.08rem] font-medium transition-colors duration-500 ${onDark ? 'bg-ouro text-vinho-fundo' : 'bg-vinho text-white'}`}>
              WhatsApp
            </a>
            <button ref={toggle} type="button" aria-expanded={menu} aria-controls="menu" aria-label={menu ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenu(!menu)} className="-mr-2.5 grid size-11 place-items-center lg:hidden">
              {menu ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </div>
        </div>
        {/* O fio que acompanha a leitura da página. */}
        <motion.div aria-hidden="true" style={{ scaleX: scrollYProgress }} className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-ouro" />
      </div>
      <nav id="menu" aria-label="Menu" hidden={!menu} className="h-[calc(100dvh-3.5rem)] overflow-y-auto bg-vinho lg:hidden">
        <ul className="miolo pt-8">
          {LINKS.map(([label, href]) => (
            <li key={href}><a href={href} onClick={() => setMenu(false)} className="titulo titulo-md block py-3.5">{label}</a></li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
