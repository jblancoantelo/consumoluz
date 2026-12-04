// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { unzipSync } from 'fflate'

export interface ExtractedFile {
  name: string
  buffer: ArrayBuffer
}

function isUsefulXlsx(name: string): boolean {
  const base = name.split('/').pop() ?? name
  if (!/\.xlsx$/i.test(base)) return false
  if (base.startsWith('~$')) return false
  if (name.startsWith('__MACOSX')) return false
  if (base.startsWith('.')) return false
  return true
}

export function extractXlsxFromZip(buffer: ArrayBuffer): ExtractedFile[] {
  const entries = unzipSync(new Uint8Array(buffer))
  const files: ExtractedFile[] = []
  for (const [name, data] of Object.entries(entries)) {
    if (!isUsefulXlsx(name)) continue
    const copy = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
    files.push({
      name: name.split('/').pop() ?? name,
      buffer: copy,
    })
  }
  return files
}
