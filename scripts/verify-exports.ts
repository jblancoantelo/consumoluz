// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import fs from 'node:fs'
import path from 'node:path'
import readXlsxFile from 'read-excel-file/node'
import { parseSheetRows, normalizeHeader } from '../src/lib/parsers/parseSheet'
import { buildDayBuckets, getCoverage, buildPeriodSummaries } from '../src/lib/analytics'
import type { AppSettings, ImportRecord, Observation, ParsedFile } from '../src/types'

const folder = process.argv[2] ?? 'E:\\Temp\\VS\\exports\\luz'
const settings: AppSettings = {
  theme: 'dark',
  currency: 'EUR',
  priceP1: 0.18,
  priceP2: 0.14,
  priceP3: 0.1,
  fixedDaily: 0,
  taxPct: 21,
  toleranceKwh: 0.05,
  tolerancePct: 1,
  showReal: true,
  showEstimated: true,
  showTotalized: true,
  decimals: 2,
}

function listXlsx(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listXlsx(full))
    else if (entry.name.toLowerCase().endsWith('.xlsx')) out.push(full)
  }
  return out
}

const files = listXlsx(folder).sort()

const parsedFiles: ParsedFile[] = []
for (const file of files) {
  const name = path.basename(file)
  const rel = path.relative(folder, file).replace(/\\/g, '/')
  const sheets = await readXlsxFile(file)
  const sheet =
    sheets.find((candidate) =>
      candidate.data.some((row) => row.some((cell) => normalizeHeader(cell).includes('fecha'))),
    ) ?? sheets[0]
  try {
    const parsed = parseSheetRows(sheet.data, name)
    parsedFiles.push(parsed)
    console.log(
      `${rel.padEnd(32)} ${parsed.kind.padEnd(6)} ${parsed.periodLabel.padEnd(30)} filas=${String(parsed.rowCount).padEnd(3)} ${parsed.complete ? 'completo' : 'parcial '} ${parsed.warnings.length ? '⚠ ' + parsed.warnings.join(' | ') : ''}`,
    )
  } catch (error) {
    console.log(`${rel.padEnd(32)} ERROR ${error instanceof Error ? error.message : error}`)
  }
}

const imports: ImportRecord[] = parsedFiles.map((parsed, index) => ({
  id: `imp-${index}`,
  fileName: parsed.fileName,
  fileHash: `hash-${index}`,
  contentHash: parsed.contentHash,
  kind: parsed.kind,
  cups: parsed.cups,
  dateFrom: parsed.dateFrom,
  dateTo: parsed.dateTo,
  rowCount: parsed.rowCount,
  hourlyCount: parsed.hourlyCount,
  dailyCount: parsed.dailyCount,
  methods: parsed.methods,
  importedAt: new Date(2026, 10, 28, 12, index).toISOString(),
  complete: parsed.complete,
  periodLabel: parsed.periodLabel,
  warnings: parsed.warnings,
}))

const observations: Observation[] = parsedFiles.flatMap((parsed, index) =>
  parsed.observations.map((observation, obsIndex) => ({
    ...observation,
    id: `obs-${index}-${obsIndex}`,
    importId: `imp-${index}`,
  })),
)

const byContent = new Map<string, string[]>()
for (const parsed of parsedFiles) {
  const list = byContent.get(parsed.contentHash)
  if (list) list.push(parsed.fileName)
  else byContent.set(parsed.contentHash, [parsed.fileName])
}
console.log('\nDuplicados por contenido:')
for (const names of byContent.values()) {
  if (names.length > 1) console.log('  ' + names.join(' = '))
}

const { buckets } = buildDayBuckets(observations, imports, settings)
console.log('\nResumen')
console.log('Ficheros:', parsedFiles.length)
console.log('Observaciones:', observations.length)
console.log('Días:', buckets.length)
console.log('Cobertura:', getCoverage(buckets))
console.log('Meses:', buildPeriodSummaries(buckets, 'month', settings))
console.log(
  'Desviaciones:',
  buckets
    .filter((bucket) => bucket.status === 'deviation')
    .map((bucket) => `${bucket.date} real=${bucket.real?.kwh} tot=${bucket.totalized?.kwh} diff=${bucket.comparison?.diffKwh.toFixed(2)} (${bucket.comparison?.diffPct.toFixed(2)}%)`),
)
console.log(
  'Conflictos:',
  buckets
    .filter((bucket) => bucket.status === 'totalized-conflict' || bucket.status === 'real-conflict')
    .map((bucket) => `${bucket.date} ${bucket.status}`),
)
console.log(
  'Parciales:',
  buckets.filter((bucket) => bucket.partial).map((bucket) => bucket.date),
)
