// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import type { FileKind, ImportPreview } from '../../types'
import { countIssuesByKind, countIssuesByType, filterIssues } from './filters'

function preview(
  id: string,
  status: ImportPreview['status'],
  kind?: FileKind,
): ImportPreview {
  return {
    id,
    fileName: `${id}.xlsx`,
    fileHash: id,
    contentHash: kind ? `hash-${id}` : '',
    parsed: kind
      ? {
          fileName: `${id}.xlsx`,
          contentHash: `hash-${id}`,
          kind,
          cups: ['CUPS'],
          dateFrom: '2026-01-01',
          dateTo: '2026-01-01',
          periodLabel: '01/01/2026',
          complete: true,
          observations: [],
          methods: ['real'],
          warnings: [],
          rowCount: 24,
          hourlyCount: 24,
          dailyCount: 0,
        }
      : null,
    error: status === 'error' ? 'Error de lectura' : null,
    duplicate: status === 'duplicate',
    status,
  }
}

const issues: ImportPreview[] = [
  preview('err', 'error'),
  preview('dup-day', 'duplicate', 'day'),
  preview('dup-week', 'duplicate', 'week'),
  preview('dup-day-2', 'duplicate', 'day'),
]

describe('filtros de la pestaña de problemas', () => {
  it('cuenta por tipo de problema y por tipo detectado', () => {
    expect(countIssuesByType(issues)).toEqual({ error: 1, duplicate: 3 })
    expect(countIssuesByKind(issues)).toEqual({ day: 2, week: 1 })
  })

  it('filtra por tipo de problema', () => {
    expect(filterIssues(issues, 'error', 'all').map((item) => item.id)).toEqual(['err'])
    expect(filterIssues(issues, 'duplicate', 'all').map((item) => item.id)).toEqual([
      'dup-day',
      'dup-week',
      'dup-day-2',
    ])
  })

  it('filtra por tipo detectado y combina ambos filtros', () => {
    expect(filterIssues(issues, 'all', 'day').map((item) => item.id)).toEqual([
      'dup-day',
      'dup-day-2',
    ])
    expect(filterIssues(issues, 'duplicate', 'week').map((item) => item.id)).toEqual(['dup-week'])
    expect(filterIssues(issues, 'error', 'day')).toEqual([])
    expect(filterIssues(issues, 'all', 'all')).toHaveLength(4)
  })
})
