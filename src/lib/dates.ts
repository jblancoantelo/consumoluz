// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { format, parseISO, subMonths } from 'date-fns'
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

export type QuickRange = '1m' | '3m' | '6m' | '1y'

const QUICK_RANGE_MONTHS: Record<QuickRange, number> = {
  '1m': 1,
  '3m': 3,
  '6m': 6,
  '1y': 12,
}

/** Opciones del filtro rápido de rango de fechas, en orden de interfaz. */
export const QUICK_RANGES: { id: QuickRange; label: string }[] = [
  { id: '1m', label: 'Último mes' },
  { id: '3m', label: 'Último trimestre' },
  { id: '6m', label: 'Último semestre' },
  { id: '1y', label: 'Último año' },
]

/**
 * Calcula el rango `[from, to]` de un filtro rápido tomando como referencia la
 * fecha más reciente con datos (`YYYY-MM-DD`). Devuelve `null` si la fecha no
 * es válida.
 */
export function quickRangeDates(
  latest: string,
  range: QuickRange,
): { from: string; to: string } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(latest)) return null
  const end = parseISO(latest)
  if (Number.isNaN(end.getTime())) return null
  const start = subMonths(end, QUICK_RANGE_MONTHS[range])
  return { from: format(start, 'yyyy-MM-dd'), to: latest }
}
