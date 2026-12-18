// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import { parseNumber, parseSheetRows } from './parseSheet'

const HEADER = ['CUPS', 'Fecha', 'Hora', 'Consumo (kWh)', 'P1', 'P2', 'P3', 'Método obtención']
const CUPS = 'ES0022000000000001AB'

function dayRows(date = '01/11/2026', value = 0.5): unknown[][] {
  return Array.from({ length: 24 }, (_, index) => [
    CUPS,
    date,
    index + 1,
    String(value).replace('.', ','),
    '0,1',
    '0,2',
    '0,2',
    'Real',
  ])
}

function dailyRows(dates: string[], value = 12): unknown[][] {
  return dates.map((date) => [CUPS, date, '', String(value).replace('.', ','), '2', '4', '6', 'Estimado'])
}

describe('parseNumber', () => {
  it('acepta coma decimal, punto de miles y Sin dato', () => {
    expect(parseNumber('1.234,56')).toBe(1234.56)
    expect(parseNumber('0,25')).toBe(0.25)
    expect(parseNumber('12.5')).toBe(12.5)
    expect(parseNumber('Sin dato')).toBeNull()
    expect(parseNumber('')).toBeNull()
  })
})

describe('parseSheetRows', () => {
  it('detecta un día con 24 horas y conserva el detalle', () => {
    const parsed = parseSheetRows([HEADER, ...dayRows()], '2026-11-01.xlsx')
    expect(parsed.kind).toBe('day')
    expect(parsed.complete).toBe(true)
    expect(parsed.observations).toHaveLength(24)
    expect(parsed.hourlyCount).toBe(24)
    expect(parsed.dailyCount).toBe(0)
    expect(parsed.observations[0].hour).toBe(1)
    expect(parsed.observations[0].method).toBe('real')
    expect(parsed.observations[0].sourceType).toBe('day')
    expect(parsed.observations[0].kwh).toBe(0.5)
    expect(parsed.warnings).toHaveLength(0)
  })

  it('detecta una semana completa de 7 días', () => {
    const dates = ['01/11/2026', '02/11/2026', '03/11/2026', '04/11/2026', '05/11/2026', '06/11/2026', '07/11/2026']
    const parsed = parseSheetRows([HEADER, ...dailyRows(dates)], '2026-11 sem 1.xlsx')
    expect(parsed.kind).toBe('week')
    expect(parsed.complete).toBe(true)
    expect(parsed.dailyCount).toBe(7)
    expect(parsed.observations[0].sourceType).toBe('week')
    expect(parsed.observations[0].method).toBe('estimated')
  })

  it('detecta un mes completo por contenido', () => {
    const dates = Array.from({ length: 30 }, (_, index) => `${String(index + 1).padStart(2, '0')}/11/2026`)
    const parsed = parseSheetRows([HEADER, ...dailyRows(dates)], '2026-11.xlsx')
    expect(parsed.kind).toBe('month')
    expect(parsed.complete).toBe(true)
    expect(parsed.dailyCount).toBe(30)
    expect(parsed.periodLabel).toBe('11/2026')
  })

  it('avisa de semana incompleta y de nombre que no coincide', () => {
    const dates = ['01/11/2026', '02/11/2026', '03/11/2026']
    const parsed = parseSheetRows([HEADER, ...dailyRows(dates)], '2026-10 sem 1.xlsx')
    expect(parsed.kind).toBe('week')
    expect(parsed.complete).toBe(false)
    expect(parsed.warnings.some((warning) => warning.includes('Semana incompleta'))).toBe(true)
    expect(parsed.warnings.some((warning) => warning.includes('El nombre indica'))).toBe(true)
  })

  it('avisa cuando hay varios CUPS', () => {
    const rows = dailyRows(['01/11/2026', '02/11/2026', '03/11/2026', '04/11/2026', '05/11/2026', '06/11/2026', '07/11/2026'])
    rows[0][0] = 'ES0000000000000000XX0X'
    const parsed = parseSheetRows([HEADER, ...rows], '2026-11 sem 1.xlsx')
    expect(parsed.cups).toHaveLength(2)
    expect(parsed.warnings.some((warning) => warning.includes('2 CUPS'))).toBe(true)
  })

  it('acepta la cabecera «Consumo kWh» sin paréntesis que exporta UFD', () => {
    const header = [...HEADER]
    header[3] = 'Consumo kWh'
    const parsed = parseSheetRows([header, ...dayRows('12/06/2026')], '2026-06-12.xlsx')
    expect(parsed.kind).toBe('day')
    expect(parsed.complete).toBe(true)
    expect(parsed.observations).toHaveLength(24)
    expect(parsed.observations[0].kwh).toBe(0.5)
    expect(parsed.warnings).toHaveLength(0)
  })

  it('considera completo el día de cambio a horario de verano con 23 horas', () => {
    const rows = dayRows('29/03/2026').filter((row) => Number(row[2]) !== 2)
    const parsed = parseSheetRows([HEADER, ...rows], '2026-03-29.xlsx')
    expect(parsed.kind).toBe('day')
    expect(parsed.complete).toBe(true)
    expect(parsed.observations).toHaveLength(23)
    expect(parsed.warnings).toHaveLength(0)
  })

  it('marca horas sin dato sin romper el día', () => {
    const rows = dayRows()
    rows[5][3] = 'Sin dato'
    const parsed = parseSheetRows([HEADER, ...rows], '2026-11-01.xlsx')
    expect(parsed.observations[5].kwh).toBeNull()
    expect(parsed.observations).toHaveLength(24)
  })
})
