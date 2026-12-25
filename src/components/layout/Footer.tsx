import Monogram from '@/components/ui/Monogram'
import { waLink } from '@/lib/site'

export default function Footer() {
  return (
    <footer data-nav="escuro" className="bg-vinho text-white">
      <div className="miolo flex flex-col items-center pb-10 pt-24 text-center sm:pt-32">
        <Monogram className="w-28 text-ouro sm:w-36" weight={0.035} />
        <p className="titulo titulo-lg mt-10 max-w-[14ch]">Seu próximo look começa com uma mensagem.</p>
        <a href={waLink()} target="_blank" rel="noopener noreferrer" className="botao botao-ouro mt-8">Falar no WhatsApp</a>
        <p className="mt-24 text-sm text-white/70">© {new Date().getFullYear()} Zavina. Todos os direitos reservados.</p>
      </div>
    </footer>
  )
}
