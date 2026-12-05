// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import { formatBuildTime, isNewBuild, versionLabel } from './version'

describe('versión y compilación', () => {
  it('formatea la fecha de compilación ordenable', () => {
    expect(formatBuildTime('20261204-234501')).toBe('04/12/2026 23:45')
  })

  it('deja intacto un valor que no tiene el formato esperado', () => {
    expect(formatBuildTime('sin-fecha')).toBe('sin-fecha')
  })

  it('detecta una compilación nueva comparando la fecha de compilación', () => {
    expect(isNewBuild({ version: '0.2.0', buildTime: '20261204-234501' }, '20261204-234500')).toBe(
      true,
    )
    expect(isNewBuild({ version: '0.2.0', buildTime: '20261204-234501' }, '20261204-234501')).toBe(
      false,
    )
  })

  it('no marca versión nueva si no hay datos remotos', () => {
    expect(isNewBuild(null)).toBe(false)
    expect(isNewBuild({ version: '0.2.0', buildTime: '' })).toBe(false)
  })

  it('compone la etiqueta con y sin fecha', () => {
    expect(versionLabel('0.2.0', '20261204-234501')).toBe('v0.2.0 (04/12/2026 23:45)')
    expect(versionLabel('0.2.0', '')).toBe('v0.2.0')
  })
})
