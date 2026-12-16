// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import { initialScrollState, resolveScrollState, SETTLE_MS } from './useScrollDirection'

const TOP_OFFSET = 96

describe('resolveScrollState', () => {
  it('oculta la barra al bajar más allá del margen superior', () => {
    const next = resolveScrollState(initialScrollState(), 600, 0)
    expect(next.hidden).toBe(true)
    expect(next.needsResync).toBe(true)
  })

  it('mantiene la barra visible cerca del principio', () => {
    const next = resolveScrollState(initialScrollState(), TOP_OFFSET - 10, 0)
    expect(next.hidden).toBe(false)
  })

  it('ignora movimientos por debajo del umbral', () => {
    const base = initialScrollState(300)
    const next = resolveScrollState(base, 305, 0)
    expect(next).toBe(base)
  })

  it('muestra la barra al subir tras la transición', () => {
    let state = resolveScrollState(initialScrollState(), 600, 0)
    expect(state.hidden).toBe(true)

    // Primer evento tras la pausa: solo re-sincroniza.
    state = resolveScrollState(state, 500, SETTLE_MS + 10)
    expect(state.hidden).toBe(true)
    expect(state.needsResync).toBe(false)

    state = resolveScrollState(state, 480, SETTLE_MS + 20)
    expect(state.hidden).toBe(false)
  })

  it('no parpadea con el ajuste de scroll que provoca el layout', () => {
    const state = resolveScrollState(initialScrollState(), 600, 0)
    expect(state.hidden).toBe(true)

    // Al colapsar la barra el navegador reduce scrollY (delta negativo falso).
    for (let now = 0; now < SETTLE_MS; now += 16) {
      expect(resolveScrollState(state, 552, now)).toBe(state)
    }
  })

  it('re-sincroniza la posición al terminar la transición', () => {
    let state = resolveScrollState(initialScrollState(), 600, 0)
    state = resolveScrollState(state, 552, SETTLE_MS + 1)

    expect(state.hidden).toBe(true)
    expect(state.needsResync).toBe(false)
    expect(state.lastY).toBe(552)
  })

  it('no vuelve a mostrar la barra si el ajuste deja la página cerca del principio', () => {
    let state = resolveScrollState(initialScrollState(), 120, 0)
    expect(state.hidden).toBe(true)

    state = resolveScrollState(state, 72, SETTLE_MS + 1)
    expect(state.hidden).toBe(true)
  })

  it('muestra la barra si el ajuste deja la página exactamente arriba', () => {
    let state = resolveScrollState(initialScrollState(), 120, 0)
    expect(state.hidden).toBe(true)

    state = resolveScrollState(state, 0, SETTLE_MS + 1)
    expect(state.hidden).toBe(false)
  })
})
