// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import { CHANGELOG_ENTRIES, changesForVersion, parseChangelog, parseInlineMarkdown } from './changelog'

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

  it('ordena las entradas por fecha y versión de más reciente a más antigua', () => {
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
      '## [2026-12-20]',
      '',
      '### Añadido',
      '- Nueva menor.',
      '- Versión **0.2.1**.',
      '',
      '## [2026-12-20]',
      '',
      '### Añadido',
      '- Nueva mayor.',
      '- Versión **0.10.0**.',
      '',
      '## [2026-12-05]',
      '',
      '### Añadido',
      '- Media.',
    ].join('\n')
    const entries = parseChangelog(unsorted)
    expect(entries.map((entry) => entry.date)).toEqual([
      '2026-12-20',
      '2026-12-20',
      '2026-12-20',
      '2026-12-05',
      '2026-12-01',
    ])
    expect(entries.slice(0, 3).map((entry) => entry.version)).toEqual(['0.10.0', '0.2.1', undefined])
  })

  it('combina las entradas de una misma versión repartidas en varias fechas', () => {
    const entries = parseChangelog(
      [
        '## [2026-12-04]',
        '',
        '### Corregido',
        '- Fallo.',
        '- Versión **0.1.0**.',
        '',
        '## [2026-12-03]',
        '',
        '### Añadido',
        '- Inicio.',
        '- Versión **0.1.0**.',
      ].join('\n'),
    )
    const merged = changesForVersion(entries, '0.1.0')
    expect(merged?.groups).toEqual([
      { title: 'Corregido', items: ['Fallo.'], paragraphs: [], rows: [] },
      { title: 'Añadido', items: ['Inicio.'], paragraphs: [], rows: [] },
    ])
    expect(merged?.rows).toEqual([])
  })

  it('interpreta el formato con tabla de cambios, «Por qué hacía falta» y «Qué se hizo»', () => {
    const entries = parseChangelog(
      [
        '# Changelog',
        '',
        '```md',
        '## [YYYY-MM-DD] — Ejemplo dentro de un bloque de código',
        '```',
        '',
        '## [2026-12-23] — Título descriptivo del cambio',
        '',
        '| Cambio | Detalle |',
        '|--------|---------|',
        '| `src/x.ts` | Cambio concreto. |',
        '',
        '### Por qué hacía falta',
        '- El problema que lo motivó.',
        '',
        '### Qué se hizo',
        '- La solución aplicada.',
        '',
        '- Versión **0.5.0**.',
      ].join('\n'),
    )
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      date: '2026-12-23',
      note: 'Título descriptivo del cambio',
      version: '0.5.0',
      rows: [
        ['Cambio', 'Detalle'],
        ['`src/x.ts`', 'Cambio concreto.'],
      ],
      groups: [
        { title: 'Por qué hacía falta', items: ['El problema que lo motivó.'] },
        { title: 'Qué se hizo', items: ['La solución aplicada.'] },
      ],
    })
  })

  it('elige la entrada de la versión y, si no existe, la más reciente', () => {
    const entries = parseChangelog(SAMPLE)
    expect(changesForVersion(entries, '0.4.3')?.date).toBe('2026-12-16')
    expect(changesForVersion(entries, '9.9.9')?.date).toBe('2026-12-16')
    expect(changesForVersion([], '0.4.3')).toBeNull()
  })

  it('convierte el formato inline de Markdown en tokens', () => {
    expect(parseInlineMarkdown('Un **cambio** con `código` y [enlace](https://example.com).')).toEqual([
      { type: 'text', text: 'Un ' },
      { type: 'strong', text: 'cambio' },
      { type: 'text', text: ' con ' },
      { type: 'code', text: 'código' },
      { type: 'text', text: ' y ' },
      { type: 'link', text: 'enlace', href: 'https://example.com' },
      { type: 'text', text: '.' },
    ])
  })

  it('deja el texto plano intacto y no interpreta asteriscos sueltos', () => {
    expect(parseInlineMarkdown('Sin formato; 2 * 3 = 6.')).toEqual([
      { type: 'text', text: 'Sin formato; 2 * 3 = 6.' },
    ])
  })

  it('solo convierte en enlace las URL http o https', () => {
    expect(parseInlineMarkdown('[mal](javascript:alert(1))')).toEqual([
      { type: 'text', text: '[mal](javascript:alert(1))' },
    ])
  })

  it('el CHANGELOG.md real se parsea con versiones', () => {
    expect(CHANGELOG_ENTRIES.length).toBeGreaterThan(0)
    expect(CHANGELOG_ENTRIES[0].version).toMatch(/^\d+\.\d+\.\d+$/)
  })
})
