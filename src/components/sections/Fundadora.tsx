import Drift from '@/components/ui/Drift'

export default function Fundadora() {
  return (
    <section id="fundadora" aria-labelledby="fundadora-nome" className="bg-white">
      <div className="miolo grid items-center gap-10 pb-24 sm:pb-36 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
        <Drift
          id="fundadora" alt="Vitória Camilo de braços cruzados, com colete e calça pretos, diante do painel da feira"
          sizes="(max-width: 1023px) 100vw, 620px" className="aspect-[4/5] rounded-3xl" by={4} focus="50% 20%"
        />
        <div>
          <h2 id="fundadora-nome" className="titulo titulo-xl">Vitória Camilo</h2>
          <p className="mt-4 text-[1.4rem] font-medium">Fundadora da Zavina</p>
          <p className="texto mt-6 max-w-[34ch] text-vinho/80">
            Na foto, na primeira feira de empreendedorismo feminino de Belém do Brejo do Cruz, em julho de 2026.
          </p>
        </div>
      </div>
    </section>
  )
}
