// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useEffect, useRef, useState } from 'react'

/**
 * Devuelve `true` mientras el usuario hace scroll hacia abajo y `false` al
 * subir o al acercarse al principio de la página.
 *
 * @param threshold  Desplazamiento mínimo (px) para considerar un cambio de dirección.
 * @param topOffset  Por debajo de esta posición siempre se muestra (evita parpadeos arriba).
 */
export function useScrollDirection(threshold = 8, topOffset = 96): boolean {
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    lastY.current = window.scrollY
    let frame = 0

    const update = () => {
      frame = 0
      const y = Math.max(0, window.scrollY)
      const delta = y - lastY.current
      if (Math.abs(delta) < threshold) return
      lastY.current = y
      setHidden(y > topOffset && delta > 0)
    }

    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [threshold, topOffset])

  return hidden
}
