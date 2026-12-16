// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import { CHANGELOG_ENTRIES, changesForVersion, parseChangelog } from './changelog'

const SAMPLE = `# Changelog

## [2026-12-16]

### Añadido
- Novedad A.

### Corregido
- Fallo corregido.
- Versión **0.4.3**.

## [2026-12-05] — Anterior

### Añadido
- Novedad B.
`

describe('changelog', () => {
  it('agrupa por fecha y sección y extrae la versión de la marca', () => {
    const entries = parseChangelog(SAMPLE)
    expect(entries).toHaveLength(2)
    expect(entries[0]).toMatchObject({
      date: '2026-12-16',
      version: '0.4.3',
      groups: [
        { title: 'Añadido', items: ['Novedad A.'] },
        { title: 'Corregido', items: ['Fallo corregido.'] },
      ],
    })
    expect(entries[1]).toMatchObject({ date: '2026-12-05', note: 'Anterior' })
    expect(entries[1].version).toBeUndefined()
  })

  it('ordena las entradas de más reciente a más antigua', () => {
    const unsorted = [
      '## [2026-12-01]',
      '',
      '### Añadido',
      '- Vieja.',
      '',
      '## [2026-12-20]',
      '',
      '### Añadido',
      '- Nueva.',
      '',
      '## [2026-12-05]',
      '',
      '### Añadido',
      '- Media.',
    ].join('\n')
    const entries = parseChangelog(unsorted)
    expect(entries.map((entry) => entry.date)).toEqual(['2026-12-20', '2026-12-05', '2026-12-01'])
  })

  it('elige la entrada de la versión y, si no existe, la más reciente', () => {
    const entries = parseChangelog(SAMPLE)
    expect(changesForVersion(entries, '0.4.3')?.date).toBe('2026-12-16')
    expect(changesForVersion(entries, '9.9.9')?.date).toBe('2026-12-16')
    expect(changesForVersion([], '0.4.3')).toBeNull()
  })

  it('el CHANGELOG.md real se parsea con versiones', () => {
    expect(CHANGELOG_ENTRIES.length).toBeGreaterThan(0)
    expect(CHANGELOG_ENTRIES[0].version).toMatch(/^\d+\.\d+\.\d+$/)
  })
})
