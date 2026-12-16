// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import { shouldResizeChart } from './chartResize'

describe('shouldResizeChart', () => {
  it('redimensiona cuando cambia el ancho del contenedor', () => {
    expect(
      shouldResizeChart({ width: 800, height: 320 }, { width: 390, height: 320 }),
    ).toBe(true)
  })

  it('redimensiona cuando cambia el alto del contenedor', () => {
    expect(
      shouldResizeChart({ width: 800, height: 320 }, { width: 800, height: 260 }),
    ).toBe(true)
  })

  it('no redimensiona si el tamaño no ha cambiado', () => {
    expect(
      shouldResizeChart({ width: 800, height: 320 }, { width: 800, height: 320 }),
    ).toBe(false)
  })

  it('tolera diferencias subpíxel', () => {
    expect(
      shouldResizeChart({ width: 800, height: 320 }, { width: 800.4, height: 320.2 }),
    ).toBe(false)
  })

  it('ignora contenedores ocultos o sin tamaño', () => {
    expect(shouldResizeChart({ width: 800, height: 320 }, { width: 0, height: 320 })).toBe(false)
    expect(shouldResizeChart({ width: 800, height: 320 }, { width: 800, height: 0 })).toBe(false)
  })
})
