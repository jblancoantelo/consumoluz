// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import readXlsxFile from 'read-excel-file/browser'
import type { ParsedFile } from '../../types'
import { normalizeHeader, parseSheetRows } from './parseSheet'

export async function parseXlsxBuffer(buffer: ArrayBuffer, fileName: string): Promise<ParsedFile> {
  const sheets = await readXlsxFile(buffer)
  if (!sheets.length) throw new Error('El Excel no contiene hojas')
  const sheet =
    sheets.find((candidate) =>
      candidate.data.some((row) => row.some((cell) => normalizeHeader(cell).includes('fecha'))),
    ) ?? sheets[0]
  return parseSheetRows(sheet.data, fileName)
}
