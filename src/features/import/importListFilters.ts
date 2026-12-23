// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { monthKey } from '../../lib/dates'
import type { ImportRecord } from '../../types'

export interface ImportListFilter {
  /** Año del periodo (`YYYY`) o vacío para todos. */
  year: string
  /** Mes del periodo (`01`..`12`) o vacío para todos. */
  month: string
  /** Solo importaciones incompletas o con avisos. */
  errorsOnly: boolean
}

export const EMPTY_IMPORT_LIST_FILTER: ImportListFilter = {
  year: '',
  month: '',
  errorsOnly: false,
}

/** Mes (`YYYY-MM`) del periodo importado; usa la fecha de importación si falta. */
export function importPeriodKey(record: ImportRecord): string {
  return monthKey(record.dateFrom) || monthKey(record.importedAt)
}

export function importYear(record: ImportRecord): string {
  const key = importPeriodKey(record)
  return /^\d{4}/.test(key) ? key.slice(0, 4) : ''
}

export function importMonth(record: ImportRecord): string {
  const key = importPeriodKey(record)
  return /^\d{4}-\d{2}/.test(key) ? key.slice(5, 7) : ''
}

/** Una importación tiene errores si está incompleta o trae avisos del parser. */
export function hasImportError(record: ImportRecord): boolean {
  return !record.complete || record.warnings.length > 0
}

export function filterImports(
  records: ImportRecord[],
  filter: ImportListFilter,
): ImportRecord[] {
  return records.filter((record) => {
    if (filter.year && importYear(record) !== filter.year) return false
    if (filter.month && importMonth(record) !== filter.month) return false
    if (filter.errorsOnly && !hasImportError(record)) return false
    return true
  })
}

/** Años y meses disponibles en los datos, ordenados para los desplegables. */
export function importFilterOptions(records: ImportRecord[]): {
  years: string[]
  months: string[]
} {
  const years = new Set<string>()
  const months = new Set<string>()
  for (const record of records) {
    const year = importYear(record)
    const month = importMonth(record)
    if (year) years.add(year)
    if (month) months.add(month)
  }
  return {
    years: [...years].sort((a, b) => b.localeCompare(a)),
    months: [...months].sort(),
  }
}
