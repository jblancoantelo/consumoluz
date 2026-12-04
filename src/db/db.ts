// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import Dexie, { type Table } from 'dexie'
import type { ImportRecord, Observation, ParsedFile } from '../types'

export class ConsumoDB extends Dexie {
  imports!: Table<ImportRecord, string>
  observations!: Table<Observation, string>

  constructor() {
    super('consumoluz')
    this.version(1).stores({
      imports: 'id, fileHash, contentHash, importedAt, kind',
      observations:
        'id, importId, key, date, cups, granularity, method, [cups+date], [date+granularity]',
    })
  }
}

export const db = new ConsumoDB()

export async function hasImportHash(hash: string, contentHash?: string): Promise<boolean> {
  if ((await db.imports.where('fileHash').equals(hash).count()) > 0) return true
  if (contentHash) {
    return (await db.imports.where('contentHash').equals(contentHash).count()) > 0
  }
  return false
}

export async function addImport(parsed: ParsedFile, fileHash: string): Promise<ImportRecord> {
  const importId = crypto.randomUUID()
  const record: ImportRecord = {
    id: importId,
    fileName: parsed.fileName,
    fileHash,
    contentHash: parsed.contentHash,
    kind: parsed.kind,
    cups: parsed.cups,
    dateFrom: parsed.dateFrom,
    dateTo: parsed.dateTo,
    rowCount: parsed.rowCount,
    hourlyCount: parsed.hourlyCount,
    dailyCount: parsed.dailyCount,
    methods: parsed.methods,
    importedAt: new Date().toISOString(),
    complete: parsed.complete,
    periodLabel: parsed.periodLabel,
    warnings: parsed.warnings,
  }
  const observations: Observation[] = parsed.observations.map((observation) => ({
    ...observation,
    id: crypto.randomUUID(),
    importId,
  }))
  await db.transaction('rw', db.imports, db.observations, async () => {
    await db.imports.add(record)
    await db.observations.bulkAdd(observations)
  })
  return record
}

export async function deleteImport(importId: string): Promise<void> {
  await db.transaction('rw', db.imports, db.observations, async () => {
    await db.observations.where('importId').equals(importId).delete()
    await db.imports.delete(importId)
  })
}

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.imports, db.observations, async () => {
    await db.observations.clear()
    await db.imports.clear()
  })
}

export async function replaceAllData(
  imports: ImportRecord[],
  observations: Observation[],
): Promise<void> {
  await db.transaction('rw', db.imports, db.observations, async () => {
    await db.observations.clear()
    await db.imports.clear()
    if (imports.length) await db.imports.bulkAdd(imports)
    if (observations.length) await db.observations.bulkAdd(observations)
  })
}

export async function mergeData(
  imports: ImportRecord[],
  observations: Observation[],
): Promise<{ addedImports: number; addedObservations: number }> {
  const existing = await db.imports.toArray()
  const existingHashes = new Set(existing.map((record) => record.fileHash))
  const existingContent = new Set(existing.map((record) => record.contentHash).filter(Boolean))
  const newImports = imports.filter(
    (record) =>
      !existingHashes.has(record.fileHash) &&
      (!record.contentHash || !existingContent.has(record.contentHash)),
  )
  const newIds = new Set(newImports.map((record) => record.id))
  const newObservations = observations.filter((observation) => newIds.has(observation.importId))
  await db.transaction('rw', db.imports, db.observations, async () => {
    if (newImports.length) await db.imports.bulkAdd(newImports)
    if (newObservations.length) await db.observations.bulkAdd(newObservations)
  })
  return {
    addedImports: newImports.length,
    addedObservations: newObservations.length,
  }
}
