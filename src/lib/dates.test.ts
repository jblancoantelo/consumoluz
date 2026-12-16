// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import { monthKey, monthLabel, quickRangeDates } from './dates'

describe('monthKey', () => {
  it('devuelve el año y el mes de una fecha ISO', () => {
    expect(monthKey('2026-03-15')).toBe('2026-03')
  })

  it('devuelve cadena vacía si la fecha no es válida', () => {
    expect(monthKey('')).toBe('')
    expect(monthKey('marzo')).toBe('')
  })
})

describe('quickRangeDates', () => {
  it('resta el número de meses del filtro rápido', () => {
    expect(quickRangeDates('2026-12-16', '1m')).toEqual({ from: '2026-11-16', to: '2026-12-16' })
    expect(quickRangeDates('2026-12-16', '3m')).toEqual({ from: '2026-09-16', to: '2026-12-16' })
    expect(quickRangeDates('2026-12-16', '6m')).toEqual({ from: '2026-06-16', to: '2026-12-16' })
    expect(quickRangeDates('2026-12-16', '1y')).toEqual({ from: '2025-12-16', to: '2026-12-16' })
  })

  it('devuelve null si la fecha no es válida', () => {
    expect(quickRangeDates('', '1m')).toBeNull()
    expect(quickRangeDates('16/12/2026', '3m')).toBeNull()
  })
})

describe('monthLabel', () => {
  it('formatea el mes en español con la inicial en mayúscula', () => {
    expect(monthLabel('2026-03')).toBe('Marzo 2026')
    expect(monthLabel('2026-12')).toBe('Diciembre 2026')
  })

  it('devuelve la clave tal cual si no es un mes válido', () => {
    expect(monthLabel('2026')).toBe('2026')
    expect(monthLabel('')).toBe('')
  })
})
