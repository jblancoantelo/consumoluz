// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { z } from 'zod'
import type {
  AlertDismissal,
  AlertRule,
  AppSettings,
  DayBucket,
  ImportRecord,
  JsonBackup,
  Observation,
} from '../types'
import { statusLabel } from './analytics'

const nullableNumber = z.number().nullable()

const methodSchema = z.enum(['real', 'estimated', 'unknown'])
const sourceTypeSchema = z.enum(['day', 'week', 'month'])
const granularitySchema = z.enum(['hourly', 'daily'])
const fileKindSchema = z.enum(['day', 'week', 'month', 'hourly'])
const severitySchema = z.enum(['info', 'warning', 'critical'])
const ruleTypeSchema = z.enum([
  'trend',
  'threshold',
  'spike',
  'peakHour',
  'peakWeekday',
  'weekend',
  'periodCompare',
  'nightShare',
  'estimatedShare',
  'missingDays',
  'streak',
  'dataMismatch',
  'sourceConflict',
])

const importSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  fileHash: z.string(),
  contentHash: z.string().optional().default(''),
  kind: fileKindSchema,
  cups: z.array(z.string()),
  dateFrom: z.string(),
  dateTo: z.string(),
  rowCount: z.number(),
  hourlyCount: z.number(),
  dailyCount: z.number(),
  methods: z.array(methodSchema),
  importedAt: z.string(),
  complete: z.boolean(),
  periodLabel: z.string(),
  warnings: z.array(z.string()),
})

const observationSchema = z.object({
  id: z.string(),
  importId: z.string(),
  cups: z.string(),
  date: z.string(),
  hour: nullableNumber,
  granularity: granularitySchema,
  key: z.string(),
  kwh: nullableNumber,
  p1: nullableNumber,
  p2: nullableNumber,
  p3: nullableNumber,
  method: methodSchema,
  sourceType: sourceTypeSchema,
})

const settingsSchema = z.object({
  theme: z.enum(['dark', 'light', 'system']),
  currency: z.string(),
  priceP1: z.number(),
  priceP2: z.number(),
  priceP3: z.number(),
  fixedDaily: z.number(),
  taxPct: z.number(),
  toleranceKwh: z.number(),
  tolerancePct: z.number(),
  showReal: z.boolean(),
  showEstimated: z.boolean(),
  showTotalized: z.boolean(),
  decimals: z.number(),
})

const alertRuleSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: ruleTypeSchema,
  enabled: z.boolean(),
  severity: severitySchema,
  windowDays: z.number(),
  params: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])),
  cooldownHours: z.number(),
  createdAt: z.string(),
})

const dismissalSchema = z.object({
  id: z.string(),
  ruleId: z.string(),
  dismissedUntil: z.string(),
})

export const backupSchema = z.object({
  app: z.literal('consumoluz'),
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  imports: z.array(importSchema),
  observations: z.array(observationSchema),
  settings: settingsSchema,
  alertRules: z.array(alertRuleSchema),
  alertDismissals: z.array(dismissalSchema),
})

export function buildBackup(
  imports: ImportRecord[],
  observations: Observation[],
  settings: AppSettings,
  alertRules: AlertRule[],
  alertDismissals: AlertDismissal[],
): JsonBackup {
  return {
    app: 'consumoluz',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    imports,
    observations,
    settings,
    alertRules,
    alertDismissals,
  }
}

export async function readBackupFile(file: File): Promise<JsonBackup> {
  let raw: unknown
  try {
    raw = JSON.parse(await file.text())
  } catch {
    throw new Error('El fichero no es un JSON válido.')
  }
  const result = backupSchema.safeParse(raw)
  if (!result.success) {
    const first = result.error.issues[0]
    throw new Error(
      first
        ? `Copia de seguridad no válida: ${first.path.join('.') || 'raíz'} — ${first.message}`
        : 'Copia de seguridad no válida.',
    )
  }
  return result.data as JsonBackup
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function downloadJson(backup: JsonBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const stamp = new Date().toISOString().slice(0, 10)
  downloadBlob(blob, `consumoluz-${stamp}.json`)
}

function csvNumber(value: number | null | undefined, decimals: number): string {
  if (value == null || Number.isNaN(value)) return ''
  return value.toFixed(decimals).replace('.', ',')
}

function csvCell(value: string): string {
  return /[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function toCsv(buckets: DayBucket[], decimals = 2): string {
  const header = [
    'Fecha',
    'CUPS',
    'Real kWh',
    'Estimado kWh',
    'Totalizado kWh',
    'Diferencia kWh',
    'Diferencia %',
    'Estado',
    'Horas',
    'P1 kWh',
    'P2 kWh',
    'P3 kWh',
    'Fuentes',
  ]
  const rows = buckets.map((bucket) => {
    const primary = bucket.real ?? bucket.totalized
    return [
      bucket.date,
      bucket.cups,
      csvNumber(bucket.real?.kwh, decimals),
      csvNumber(bucket.estimated?.kwh, decimals),
      csvNumber(bucket.totalized?.kwh, decimals),
      csvNumber(bucket.comparison?.diffKwh, decimals),
      csvNumber(bucket.comparison?.diffPct, decimals),
      statusLabel(bucket.status),
      bucket.hasHourly ? String(bucket.hours) : '',
      csvNumber(primary?.p1, decimals),
      csvNumber(primary?.p2, decimals),
      csvNumber(primary?.p3, decimals),
      csvCell(bucket.sources.map((source) => source.fileName).join(' | ')),
    ].join(';')
  })
  return `\ufeff${[header.join(';'), ...rows].join('\r\n')}`
}

export function downloadCsv(buckets: DayBucket[], decimals = 2): void {
  const blob = new Blob([toCsv(buckets, decimals)], { type: 'text/csv;charset=utf-8' })
  const stamp = new Date().toISOString().slice(0, 10)
  downloadBlob(blob, `consumoluz-diario-${stamp}.csv`)
}
