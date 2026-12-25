'use client'

import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import Photo from './Photo'
import type { PhotoId } from '@/lib/photos'

interface Props {
  id: PhotoId
  alt: string
  className: string
  sizes: string
  by?: number
  /** Ponto da foto que deve continuar visível no corte. */
  focus?: string
}

/** Foto que se abre ao entrar na tela e corre mais devagar que a página. */
export default function Drift({ id, alt, className, sizes, by = 6, focus }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const { scrollYProgress: enter } = useScroll({ target: ref, offset: ['start end', 'start 0.45'] })
  const y = useTransform(scrollYProgress, [0, 1], [`-${by}%`, `${by}%`])
  const scale = useTransform(enter, [0, 1], [1.22, 1])
  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div style={{ y, scale }} className="absolute -inset-y-[9%] inset-x-0 motion-reduce:!transform-none">
        <Photo id={id} alt={alt} cover sizes={sizes} focus={focus} />
      </motion.div>
    </div>
  )
}
