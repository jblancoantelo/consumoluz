// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import rawChangelog from '../../CHANGELOG.md?raw'

export interface ChangelogGroup {
  title: string
  items: string[]
}

export interface ChangelogEntry {
  date: string
  note: string
  version?: string
  groups: ChangelogGroup[]
}

const VERSION_MARKER = /^Versión\s+\*\*([0-9]+\.[0-9]+\.[0-9]+)\*\*\.?$/

/** Convierte el Markdown de `CHANGELOG.md` en entradas ordenadas de más reciente a más antigua. */
export function parseChangelog(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = []
  let entry: ChangelogEntry | null = null
  let group: ChangelogGroup | null = null

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trimEnd()
    const entryMatch = /^##\s+\[([^\]]+)\](?:\s+[—–-]\s+(.+))?$/.exec(line)
    if (entryMatch) {
      entry = { date: entryMatch[1], note: entryMatch[2]?.trim() ?? '', groups: [] }
      entries.push(entry)
      group = null
      continue
    }
    if (!entry) continue

    const groupMatch = /^###\s+(.+)$/.exec(line)
    if (groupMatch) {
      group = { title: groupMatch[1].trim(), items: [] }
      entry.groups.push(group)
      continue
    }

    const itemMatch = /^[-*]\s+(.+)$/.exec(line)
    if (itemMatch && group) {
      const item = itemMatch[1].trim()
      const versionMatch = VERSION_MARKER.exec(item)
      if (versionMatch) {
        entry.version = versionMatch[1]
        continue
      }
      group.items.push(item)
    }
  }

  for (const item of entries) {
    item.groups = item.groups.filter((section) => section.items.length > 0)
  }

  return entries.sort((a, b) => b.date.localeCompare(a.date))
}

export const CHANGELOG_ENTRIES = parseChangelog(rawChangelog)

/** Cambios de la versión indicada; si no está marcada en el changelog, usa la entrada más reciente. */
export function changesForVersion(entries: ChangelogEntry[], version: string): ChangelogEntry | null {
  return entries.find((entry) => entry.version === version) ?? entries[0] ?? null
}
