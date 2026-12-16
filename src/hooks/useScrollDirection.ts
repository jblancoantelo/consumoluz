// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useEffect, useRef, useState } from 'react'

/** Desplazamiento mínimo (px) para considerar un cambio de dirección. */
export const DEFAULT_THRESHOLD = 12
/** Por encima de esta posición (px) la barra siempre se muestra. */
export const DEFAULT_TOP_OFFSET = 96
/** Margen para dejar que la transición CSS y el anclaje de scroll se asienten. */
export const SETTLE_MS = 450

export interface ScrollDirectionState {
  hidden: boolean
  lastY: number
  /** Instante (ms) hasta el que se ignoran los eventos de scroll. */
  lockUntil: number
  /** Hay que re-sincronizar `lastY` en el siguiente evento válido. */
  needsResync: boolean
}

export function initialScrollState(y = 0): ScrollDirectionState {
  return { hidden: false, lastY: Math.max(0, y), lockUntil: 0, needsResync: false }
}

function settle(state: ScrollDirectionState, hidden: boolean, now: number): ScrollDirectionState {
  if (state.hidden === hidden) return state
  return { ...state, hidden, lockUntil: now + SETTLE_MS, needsResync: true }
}

/**
 * Calcula el siguiente estado a partir de la posición de scroll.
 *
 * Ocultar o mostrar la barra cambia la altura del documento, por lo que el
 * navegador ajusta `scrollY` para anclar el contenido. Ese ajuste llegaría como
 * un cambio de dirección opuesto y provocaría un bucle (parpadeo), así que los
 * eventos posteriores a un cambio se ignoran hasta que la transición termina y
 * después se re-sincroniza la última posición.
 */
export function resolveScrollState(
  state: ScrollDirectionState,
  y: number,
  now: number,
  threshold = DEFAULT_THRESHOLD,
  topOffset = DEFAULT_TOP_OFFSET,
): ScrollDirectionState {
  const currentY = Math.max(0, y)

  if (state.needsResync) {
    if (now < state.lockUntil) return state
    const settled = { ...state, needsResync: false, lastY: currentY }
    // Al llegar al principio exacto mostramos la barra; si el ajuste de layout
    // nos deja cerca pero no arriba, mantenemos lo decidido para no parpadear.
    return currentY === 0 ? settle(settled, false, now) : settled
  }

  const delta = currentY - state.lastY
  if (Math.abs(delta) < threshold) {
    return currentY <= topOffset ? settle(state, false, now) : state
  }

  const moved = { ...state, lastY: currentY }
  if (currentY <= topOffset) return settle(moved, false, now)
  return settle(moved, delta > 0, now)
}

/**
 * Devuelve `true` mientras el usuario hace scroll hacia abajo y `false` al
 * subir o al acercarse al principio de la página.
 *
 * @param threshold  Desplazamiento mínimo (px) para considerar un cambio de dirección.
 * @param topOffset  Por debajo de esta posición siempre se muestra (evita parpadeos arriba).
 */
export function useScrollDirection(
  threshold = DEFAULT_THRESHOLD,
  topOffset = DEFAULT_TOP_OFFSET,
): boolean {
  const [hidden, setHidden] = useState(false)
  const stateRef = useRef(initialScrollState())

  useEffect(() => {
    stateRef.current = { ...stateRef.current, lastY: Math.max(0, window.scrollY) }
    let frame = 0

    const update = () => {
      frame = 0
      const next = resolveScrollState(stateRef.current, window.scrollY, performance.now(), threshold, topOffset)
      if (next === stateRef.current) return
      stateRef.current = next
      setHidden(next.hidden)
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
