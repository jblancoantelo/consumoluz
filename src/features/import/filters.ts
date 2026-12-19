// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import type { FileKind, ImportPreview } from '../../types'

export type IssueTypeFilter = 'all' | 'error' | 'duplicate'
export type KindFilter = 'all' | FileKind

export function issueTypeOf(preview: ImportPreview): 'error' | 'duplicate' {
  return preview.status === 'duplicate' ? 'duplicate' : 'error'
}

export function countIssuesByType(issues: ImportPreview[]): Record<'error' | 'duplicate', number> {
  const counts = { error: 0, duplicate: 0 }
  for (const preview of issues) counts[issueTypeOf(preview)] += 1
  return counts
}

export function countIssuesByKind(issues: ImportPreview[]): Partial<Record<FileKind, number>> {
  const counts: Partial<Record<FileKind, number>> = {}
  for (const preview of issues) {
    const kind = preview.parsed?.kind
    if (!kind) continue
    counts[kind] = (counts[kind] ?? 0) + 1
  }
  return counts
}

export function filterIssues(
  issues: ImportPreview[],
  typeFilter: IssueTypeFilter,
  kindFilter: KindFilter,
): ImportPreview[] {
  return issues.filter((preview) => {
    if (typeFilter !== 'all' && issueTypeOf(preview) !== typeFilter) return false
    if (kindFilter !== 'all' && preview.parsed?.kind !== kindFilter) return false
    return true
  })
}
