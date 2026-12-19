// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import { fileImportPhase, percentOf } from './progress'

describe('percentOf', () => {
  it('calcula el porcentaje entero de avance', () => {
    expect(percentOf(0, 10)).toBe(0)
    expect(percentOf(1, 3)).toBe(33)
    expect(percentOf(2, 3)).toBe(67)
    expect(percentOf(10, 10)).toBe(100)
  })

  it('devuelve 0 cuando aún no se conoce el total', () => {
    expect(percentOf(3, 0)).toBe(0)
    expect(percentOf(3, Number.NaN)).toBe(0)
  })

  it('acota el resultado entre 0 y 100', () => {
    expect(percentOf(-1, 10)).toBe(0)
    expect(percentOf(15, 10)).toBe(100)
  })
})

describe('fileImportPhase', () => {
  const done = new Set(['a'])

  it('no marca nada cuando no se está importando', () => {
    expect(fileImportPhase({ importing: false, done, activeId: 'b', id: 'a' })).toBeNull()
  })

  it('distingue importado, en curso y pendiente', () => {
    expect(fileImportPhase({ importing: true, done, activeId: 'b', id: 'a' })).toBe('done')
    expect(fileImportPhase({ importing: true, done, activeId: 'b', id: 'b' })).toBe('importing')
    expect(fileImportPhase({ importing: true, done, activeId: 'b', id: 'c' })).toBe('pending')
  })
})
