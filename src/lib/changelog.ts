// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import rawChangelog from '../../CHANGELOG.md?raw'

export interface ChangelogGroup {
  title: string
  items: string[]
  paragraphs: string[]
  rows: string[][]
}

export interface ChangelogEntry {
  date: string
  note: string
  version?: string
  /** Filas de tablas Markdown que aparecen antes de la primera sección `###`. */
  rows: string[][]
  groups: ChangelogGroup[]
}

export type InlineToken =
  | { type: 'text'; text: string }
  | { type: 'strong'; text: string }
  | { type: 'code'; text: string }
  | { type: 'link'; text: string; href: string }

const VERSION_MARKER = /^Versión\s+\*\*([0-9]+\.[0-9]+\.[0-9]+)\*\*\.?$/

const INLINE_MARKDOWN =
  /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g

/** Convierte el formato inline de Markdown (negrita, código y enlaces) en tokens seguros. */
export function parseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = []
  let lastIndex = 0

  for (const match of text.matchAll(INLINE_MARKDOWN)) {
    const index = match.index ?? 0
    if (index > lastIndex) tokens.push({ type: 'text', text: text.slice(lastIndex, index) })
    const value = match[0]
    if (value.startsWith('**')) {
      tokens.push({ type: 'strong', text: value.slice(2, -2) })
    } else if (value.startsWith('`')) {
      tokens.push({ type: 'code', text: value.slice(1, -1) })
    } else {
      const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(value)
      tokens.push(link ? { type: 'link', text: link[1], href: link[2] } : { type: 'text', text: value })
    }
    lastIndex = index + value.length
  }

  if (lastIndex < text.length) tokens.push({ type: 'text', text: text.slice(lastIndex) })
  return tokens
}

/** Separa una fila de tabla Markdown (`| a | b |`) en celdas; `null` si no es una fila. */
function splitTableRow(line: string): string[] | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null
  return trimmed
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim())
}

/** Una fila separadora (`|---|---|`) no es contenido de la tabla. */
function isTableSeparator(cells: string[]): boolean {
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
}

/** Convierte el Markdown de `CHANGELOG.md` en entradas ordenadas de más reciente a más antigua. */
export function parseChangelog(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = []
  let entry: ChangelogEntry | null = null
  let group: ChangelogGroup | null = null
  let paragraph: string[] = []
  let inFence = false

  const flushParagraph = () => {
    if (paragraph.length === 0) return
    const text = paragraph.join(' ').replace(/\s+/g, ' ').trim()
    const target = group ?? null
    if (target && text) target.paragraphs.push(text)
    else if (entry && text && !entry.note) entry.note = text
    paragraph = []
  }

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trimEnd()
    const trimmed = line.trim()
    if (/^(```|~~~)/.test(trimmed)) {
      flushParagraph()
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const entryMatch = /^##\s+\[([^\]]+)\](?:\s+[—–-]\s+(.+))?$/.exec(line)
    if (entryMatch) {
      flushParagraph()
      entry = { date: entryMatch[1], note: entryMatch[2]?.trim() ?? '', rows: [], groups: [] }
      entries.push(entry)
      group = null
      continue
    }
    if (!entry) continue

    if (/^#{1,6}\s/.test(line)) {
      flushParagraph()
      const groupMatch = /^###\s+(.+)$/.exec(line)
      if (groupMatch) {
        group = { title: groupMatch[1].trim(), items: [], paragraphs: [], rows: [] }
        entry.groups.push(group)
      } else {
        group = null
      }
      continue
    }

    const tableCells = splitTableRow(line)
    if (tableCells) {
      flushParagraph()
      if (isTableSeparator(tableCells)) continue
      if (group) group.rows.push(tableCells)
      else entry.rows.push(tableCells)
      continue
    }

    const itemMatch = /^[-*]\s+(.+)$/.exec(line)
    if (itemMatch) {
      flushParagraph()
      const item = itemMatch[1].trim()
      const versionMatch = VERSION_MARKER.exec(item)
      if (versionMatch) {
        entry.version = versionMatch[1]
      } else if (group) {
        group.items.push(item)
      } else if (!entry.note) {
        entry.note = item
      }
      continue
    }

    if (trimmed === '') {
      flushParagraph()
      continue
    }

    if (group) paragraph.push(trimmed)
  }
  flushParagraph()

  for (const item of entries) {
    item.groups = item.groups.filter(
      (section) => section.items.length > 0 || section.paragraphs.length > 0 || section.rows.length > 0,
    )
  }

  return entries.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date)
    if (byDate !== 0) return byDate
    return compareVersions(b.version, a.version)
  })
}

function compareVersions(a?: string, b?: string): number {
  if (!a || !b) return a ? 1 : b ? -1 : 0
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

export const CHANGELOG_ENTRIES = parseChangelog(rawChangelog)

/**
 * Cambios de la versión indicada. Si una versión ocupa varias fechas, combina
 * sus secciones; si no está marcada en el changelog, usa la entrada más reciente.
 */
export function changesForVersion(entries: ChangelogEntry[], version: string): ChangelogEntry | null {
  const matching = entries.filter((entry) => entry.version === version)
  if (matching.length === 0) return entries[0] ?? null
  const groups: ChangelogGroup[] = []
  const rows: string[][] = []
  for (const entry of matching) {
    rows.push(...entry.rows)
    for (const group of entry.groups) {
      const existing = groups.find((candidate) => candidate.title === group.title)
      if (existing) {
        existing.items.push(...group.items)
        existing.paragraphs.push(...group.paragraphs)
        existing.rows.push(...group.rows)
      } else {
        groups.push({
          title: group.title,
          items: [...group.items],
          paragraphs: [...group.paragraphs],
          rows: [...group.rows],
        })
      }
    }
  }
  return {
    date: matching[0].date,
    note: matching[0].note,
    version,
    rows,
    groups,
  }
}
