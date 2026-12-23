// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import type { ImportRecord } from '../../types'
import {
  EMPTY_IMPORT_LIST_FILTER,
  filterImports,
  hasImportError,
  importFilterOptions,
  importMonth,
  importYear,
} from './importListFilters'

function record(
  id: string,
  dateFrom: string,
  options: { complete?: boolean; warnings?: string[]; importedAt?: string } = {},
): ImportRecord {
  return {
    id,
    fileName: `${id}.xlsx`,
    fileHash: id,
    contentHash: `hash-${id}`,
    kind: 'day',
    cups: ['CUPS'],
    dateFrom,
    dateTo: dateFrom || '2026-01-01',
    rowCount: 24,
    hourlyCount: 24,
    dailyCount: 0,
    methods: ['real'],
    importedAt: options.importedAt ?? '2026-01-02T10:00:00.000Z',
    complete: options.complete ?? true,
    periodLabel: dateFrom || 'Sin fecha',
    warnings: options.warnings ?? [],
  }
}

const records = [
  record('ene-ok', '2025-01-15'),
  record('mar-parcial', '2025-03-10', { complete: false }),
  record('jun-aviso', '2025-06-01', { warnings: ['Aviso de prueba'] }),
  record('oct-ok', '2026-10-01'),
  record('dic-ok', '2026-12-01'),
]

describe('filtros de la lista de importaciones', () => {
  it('extrae año y mes del periodo y cae a la fecha de importación', () => {
    const sinFecha = record('sin-fecha', '', { importedAt: '2024-07-15T10:00:00.000Z' })
    expect(importYear(records[0])).toBe('2025')
    expect(importMonth(records[0])).toBe('01')
    expect(importYear(sinFecha)).toBe('2024')
    expect(importMonth(sinFecha)).toBe('07')
  })

  it('detecta importaciones incompletas o con avisos', () => {
    expect(hasImportError(records[0])).toBe(false)
    expect(hasImportError(records[1])).toBe(true)
    expect(hasImportError(records[2])).toBe(true)
  })

  it('filtra por año, por mes y por datos con errores', () => {
    expect(filterImports(records, { ...EMPTY_IMPORT_LIST_FILTER, year: '2026' }).map((r) => r.id)).toEqual([
      'oct-ok',
      'dic-ok',
    ])
    expect(filterImports(records, { ...EMPTY_IMPORT_LIST_FILTER, month: '03' }).map((r) => r.id)).toEqual([
      'mar-parcial',
    ])
    expect(filterImports(records, { ...EMPTY_IMPORT_LIST_FILTER, errorsOnly: true }).map((r) => r.id)).toEqual([
      'mar-parcial',
      'jun-aviso',
    ])
  })

  it('combina los filtros y devuelve todo sin filtros', () => {
    expect(
      filterImports(records, { year: '2025', month: '06', errorsOnly: true }).map((r) => r.id),
    ).toEqual(['jun-aviso'])
    expect(filterImports(records, { year: '2026', month: '06', errorsOnly: true })).toEqual([])
    expect(filterImports(records, EMPTY_IMPORT_LIST_FILTER)).toHaveLength(records.length)
  })

  it('ordena las opciones disponibles de años y meses', () => {
    expect(importFilterOptions(records)).toEqual({
      years: ['2026', '2025'],
      months: ['01', '03', '06', '10', '12'],
    })
  })
})
