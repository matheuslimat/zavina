'use client'

import { useId, useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'

/** Leque de crochê: contorno com picôs e os vãos entre os pontos altos. */
const LEQUE = (() => {
  const W = 56, H = 34, cx = W / 2
  let d = `M0 ${H}`
  const n = 7
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (Math.PI * i) / n
    const x = cx + Math.cos(a) * (cx - 1), y = H - Math.sin(a) * (H - 7)
    if (i) {
      const am = a + Math.PI / n / 2
      d += `Q${(cx + Math.cos(am) * (cx + 5)).toFixed(1)} ${(H - Math.sin(am) * (H + 1)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
    } else d += `L${x.toFixed(1)} ${y.toFixed(1)}`
  }
  d += `L${W} ${H}Z`
  for (let i = 1; i < 7; i++) {
    const a = Math.PI - (Math.PI * (i + 0)) / 7
    const c = Math.cos(a), s = Math.sin(a)
    const p = (r: number, o: number) => `${(cx + c * r * 1.05 - s * o).toFixed(1)} ${(H - s * r - c * o).toFixed(1)}`
    d += `M${p(8, 0)}Q${p(15, 2.6)} ${p(20.5, 0)}Q${p(15, -2.6)} ${p(8, 0)}Z`
  }
  return d
})()

/**
 * Bico de crochê na borda de cima de uma seção. Cresce sobre a seção anterior
 * conforme a página rola, como o acabamento de uma barra.
 */
export default function Bico({ className }: { className: string }) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 1.02', 'start 0.7'] })
  const y = useTransform(scrollYProgress, [0, 1], ['100%', '0%'])
  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-[calc(100%-1px)] z-10 h-[34px] overflow-hidden ${className}`}>
      <motion.svg style={{ y }} className="block h-full w-full motion-reduce:!transform-none">
        <defs>
          <pattern id={id} width="56" height="34" patternUnits="userSpaceOnUse">
            <path d={LEQUE} fill="currentColor" fillRule="evenodd" />
          </pattern>
        </defs>
        <rect width="100%" height="34" fill={`url(#${id})`} />
      </motion.svg>
    </div>
  )
}
