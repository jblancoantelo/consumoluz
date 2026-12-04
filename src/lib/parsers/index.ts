// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import type { ParsedFile } from '../../types'
import { parseXlsxBuffer } from './readWorkbook'
import { extractXlsxFromZip } from './zip'

export interface ExpandedFile {
  name: string
  buffer: ArrayBuffer
  hash: string
}

export async function hashBuffer(buffer: ArrayBuffer): Promise<string> {
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer)
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  // Fallback muy simple para entornos sin WebCrypto.
  const bytes = new Uint8Array(buffer)
  let hash = 2166136261
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i]
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export async function expandFile(file: File): Promise<ExpandedFile[]> {
  const name = file.name
  if (/\.zip$/i.test(name)) {
    const buffer = await file.arrayBuffer()
    const entries = extractXlsxFromZip(buffer)
    if (!entries.length) throw new Error('El ZIP no contiene ficheros .xlsx')
    return Promise.all(
      entries.map(async (entry) => ({
        name: entry.name,
        buffer: entry.buffer,
        hash: await hashBuffer(entry.buffer),
      })),
    )
  }
  if (/\.xlsx$/i.test(name)) {
    const buffer = await file.arrayBuffer()
    return [{ name, buffer, hash: await hashBuffer(buffer) }]
  }
  throw new Error(`Formato no soportado: ${name}. Usa .xlsx o un .zip que los contenga.`)
}

export async function parseFileBuffer(buffer: ArrayBuffer, fileName: string): Promise<ParsedFile> {
  return parseXlsxBuffer(buffer, fileName)
}

export { parseSheetRows } from './parseSheet'
export { parseNumber, normalizeHeader } from './parseSheet'
