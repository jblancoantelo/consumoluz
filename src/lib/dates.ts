// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

/**
 * Clave de mes (`YYYY-MM`) de una fecha ISO (`YYYY-MM-DD`).
 * Si la fecha no es válida devuelve cadena vacía.
 */
export function monthKey(iso: string): string {
  return /^\d{4}-\d{2}/.test(iso) ? iso.slice(0, 7) : ''
}

/**
 * Etiqueta legible de un mes: `2026-03` → `Marzo 2026`.
 * Si la clave no es válida devuelve la propia clave.
 */
export function monthLabel(key: string): string {
  if (!/^\d{4}-\d{2}$/.test(key)) return key
  const label = format(parseISO(`${key}-01`), 'MMMM yyyy', { locale: es })
  return label.charAt(0).toUpperCase() + label.slice(1)
}
