// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

/**
 * Retrasos (en ms) para reintentar el ajuste de una gráfica tras un cambio de
 * orientación. En móvil el viewport termina de estabilizarse después de emitir
 * `orientationchange`/`resize`, así que un único ajuste inmediato puede leer un
 * tamaño intermedio o antiguo.
 */
export const ORIENTATION_RESIZE_DELAYS = [120, 350, 700] as const

export interface ChartSize {
  width: number
  height: number
}

/**
 * Indica si la gráfica debe redimensionarse. Se ignoran los contenedores sin
 * tamaño visible (por ejemplo, modales cerrados o pestañas ocultas) para no
 * dejar el canvas a 0 × 0.
 */
export function shouldResizeChart(current: ChartSize, container: ChartSize): boolean {
  if (container.width <= 0 || container.height <= 0) return false
  return (
    Math.abs(current.width - container.width) > 0.5 ||
    Math.abs(current.height - container.height) > 0.5
  )
}
