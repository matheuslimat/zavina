import { forwardRef } from 'react'

// Mão: Phosphor Icons "hand-pointing-thin", licença MIT.
const FORA = 'M196,92a23.88,23.88,0,0,0-16.07,6.19A24,24,0,0,0,140,82.13V44a24,24,0,0,0-48,0v94L80.75,119.94A24,24,0,0,0,39.2,144l4.68,8.25C61.21,182.8,72.66,203,85.66,216.33,99.28,230.3,113.86,236,136,236a84.09,84.09,0,0,0,84-84V116A24,24,0,0,0,196,92Z'
const DENTRO = 'M212,152a76.09,76.09,0,0,1-76,76c-40,0-51.35-20.08-85.16-79.71L46.15,140v0a16,16,0,0,1,27.71-16,.75.75,0,0,1,.07.12l18.68,30A4,4,0,0,0,100,152V44a16,16,0,0,1,32,0v68a4,4,0,0,0,8,0V100a16,16,0,0,1,32,0v20a4,4,0,0,0,8,0v-4a16,16,0,0,1,32,0Z'

/**
 * Mão com seta que mostra o gesto. A ponta do dedo fica na origem do elemento,
 * no mesmo ponto em que a franja está sendo aberta.
 */
const MaoGuia = forwardRef<HTMLDivElement>(function MaoGuia(_, ref) {
  return (
    <div ref={ref} aria-hidden="true" className="mao-guia" data-lado="d">
      <svg viewBox="-184 -120 600 480" fill="none">
        <defs>
          <radialGradient id="mao-fundo"><stop stopColor="#1c0400" stopOpacity=".62" /><stop offset=".45" stopColor="#1c0400" stopOpacity=".34" /><stop offset="1" stopColor="#1c0400" stopOpacity="0" /></radialGradient>
          <linearGradient id="mao-d" gradientUnits="userSpaceOnUse" x1="170" x2="250"><stop stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
          <linearGradient id="mao-e" gradientUnits="userSpaceOnUse" x1="62" x2="-18"><stop stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
        </defs>
        <ellipse cx="122" cy="118" rx="290" ry="215" fill="url(#mao-fundo)" />
        <g className="mao-seta mao-seta-e" stroke="url(#mao-e)"><path d="M62 44H-120M-92 16l-28 28 28 28" /></g>
        <g className="mao-seta mao-seta-d" stroke="url(#mao-d)"><path d="M170 44H352M324 16l28 28-28 28" /></g>
        <path d={FORA} fill="#fff" fillOpacity=".3" />
        <path d={FORA + DENTRO} fill="#fff" fillRule="evenodd" />
      </svg>
    </div>
  )
})
export default MaoGuia
