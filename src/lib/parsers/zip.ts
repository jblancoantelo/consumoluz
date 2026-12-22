// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { unzipSync } from 'fflate'

export interface ExtractedFile {
  name: string
  buffer: ArrayBuffer
}

/** Límite de anidamiento para evitar ZIP dentro de ZIP sin fin. */
const MAX_ZIP_DEPTH = 4

function normalizePath(name: string): string {
  return name.replace(/\\/g, '/')
}

function pathSegments(name: string): string[] {
  return normalizePath(name)
    .split('/')
    .filter((segment) => segment.length > 0)
}

function isJunkPath(segments: string[]): boolean {
  return segments.some(
    (segment) => segment === '__MACOSX' || segment.startsWith('.') || segment.startsWith('~$'),
  )
}

function isUsefulXlsx(name: string): boolean {
  const segments = pathSegments(name)
  const base = segments[segments.length - 1] ?? ''
  if (!/\.xlsx$/i.test(base)) return false
  if (isJunkPath(segments)) return false
  return true
}

function isNestedZip(name: string): boolean {
  const segments = pathSegments(name)
  const base = segments[segments.length - 1] ?? ''
  if (!/\.zip$/i.test(base)) return false
  if (isJunkPath(segments)) return false
  return true
}

function extractRecursive(
  entries: Record<string, Uint8Array>,
  depth: number,
  files: ExtractedFile[],
): void {
  for (const [rawName, data] of Object.entries(entries)) {
    const normalized = normalizePath(rawName)
    // Las entradas de directorio terminan en `/`; no aportan ficheros por sí solas.
    if (normalized.endsWith('/')) continue

    if (isUsefulXlsx(normalized)) {
      const copy = new Uint8Array(data.byteLength)
      copy.set(data)
      const segments = pathSegments(normalized)
      files.push({
        name: segments[segments.length - 1] ?? normalized,
        buffer: copy.buffer,
      })
      continue
    }

    if (isNestedZip(normalized) && depth < MAX_ZIP_DEPTH) {
      try {
        extractRecursive(unzipSync(data), depth + 1, files)
      } catch {
        // Un ZIP anidado corrupto no debe impedir importar el resto.
      }
    }
  }
}

export function extractXlsxFromZip(buffer: ArrayBuffer): ExtractedFile[] {
  const entries = unzipSync(new Uint8Array(buffer))
  const files: ExtractedFile[] = []
  extractRecursive(entries, 0, files)
  return files
}
