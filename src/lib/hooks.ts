'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const useReduced = () => useMedia('(prefers-reduced-motion: reduce)')

/** Acompanha a entrada e a saída do elemento na tela, com folga. */
export function useInView(ref: React.RefObject<Element | null>, margin = '0px') {
  const [state, set] = useState({ visible: false, seen: false })
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(
      ([e]) => set((s) => ({ visible: e.isIntersecting, seen: s.seen || e.isIntersecting })),
      { rootMargin: margin },
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [ref, margin])
  return state
}
