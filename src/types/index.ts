// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

export type FileKind = 'day' | 'week' | 'month' | 'hourly'
export type Granularity = 'hourly' | 'daily'
export type Method = 'real' | 'estimated' | 'unknown'
export type SourceType = 'day' | 'week' | 'month'

export interface ValueSet {
  kwh: number | null
  p1: number | null
  p2: number | null
  p3: number | null
  partial?: boolean
}

export interface Observation {
  id: string
  importId: string
  cups: string
  /** Fecha ISO corta: YYYY-MM-DD */
  date: string
  /** 1..24 en los ficheros de UFD; null para totales diarios */
  hour: number | null
  granularity: Granularity
  /** Clave de deduplicación: cups|date|hour */
  key: string
  kwh: number | null
  p1: number | null
  p2: number | null
  p3: number | null
  method: Method
  sourceType: SourceType
}

export interface ImportRecord {
  id: string
  fileName: string
  fileHash: string
  contentHash: string
  kind: FileKind
  cups: string[]
  dateFrom: string
  dateTo: string
  rowCount: number
  hourlyCount: number
  dailyCount: number
  methods: Method[]
  importedAt: string
  complete: boolean
  periodLabel: string
  warnings: string[]
}

export interface ParsedObservation {
  cups: string
  date: string
  hour: number | null
  granularity: Granularity
  key: string
  kwh: number | null
  p1: number | null
  p2: number | null
  p3: number | null
  method: Method
  sourceType: SourceType
}

export interface ParsedFile {
  fileName: string
  contentHash: string
  kind: FileKind
  cups: string[]
  dateFrom: string
  dateTo: string
  periodLabel: string
  complete: boolean
  observations: ParsedObservation[]
  methods: Method[]
  warnings: string[]
  rowCount: number
  hourlyCount: number
  dailyCount: number
}

export interface ImportPreview {
  id: string
  fileName: string
  fileHash: string
  contentHash: string
  parsed: ParsedFile | null
  error: string | null
  duplicate: boolean
  status: 'ready' | 'duplicate' | 'error'
}

export interface SourceRef {
  importId: string
  fileName: string
  sourceType: SourceType
  method: Method
  complete: boolean
}

export interface Comparison {
  realKwh: number
  totalizedKwh: number
  diffKwh: number
  diffPct: number
  tolerance: number
  exceeds: boolean
  realP1: number | null
  totalizedP1: number | null
  diffP1: number | null
  realP2: number | null
  totalizedP2: number | null
  diffP2: number | null
  realP3: number | null
  totalizedP3: number | null
  diffP3: number | null
}

export type DayStatus =
  | 'ok'
  | 'deviation'
  | 'no-real'
  | 'no-totalized'
  | 'real-conflict'
  | 'totalized-conflict'
  | 'partial'
  | 'empty'

export interface DayBucket {
  date: string
  cups: string
  realDetail: ValueSet | null
  realDaily: ValueSet | null
  estimatedDaily: ValueSet | null
  estimatedDetail: ValueSet | null
  totalized: ValueSet | null
  totalizedMethod: Method | null
  totalizedSourceType: SourceType | null
  totalizedSources: SourceRef[]
  real: ValueSet | null
  estimated: ValueSet | null
  comparison: Comparison | null
  status: DayStatus
  sources: SourceRef[]
  hours: number
  hasHourly: boolean
  partial: boolean
  totalizedConflict: boolean
  realConflict: boolean
}

export interface PeriodSummary {
  key: string
  label: string
  from: string
  to: string
  days: number
  daysWithReal: number
  daysWithTotalized: number
  daysComparable: number
  realKwh: number
  totalizedKwh: number
  totalizedFullKwh: number
  diffKwh: number
  diffPct: number
  exceeds: boolean
  status: DayStatus
}

export type ThemeMode = 'dark' | 'light' | 'system'

export interface AppSettings {
  theme: ThemeMode
  currency: string
  priceP1: number
  priceP2: number
  priceP3: number
  fixedDaily: number
  taxPct: number
  toleranceKwh: number
  tolerancePct: number
  showReal: boolean
  showEstimated: boolean
  showTotalized: boolean
  decimals: number
}

export type AlertSeverity = 'info' | 'warning' | 'critical'

export type AlertRuleType =
  | 'trend'
  | 'threshold'
  | 'spike'
  | 'peakHour'
  | 'peakWeekday'
  | 'weekend'
  | 'periodCompare'
  | 'nightShare'
  | 'estimatedShare'
  | 'missingDays'
  | 'streak'
  | 'dataMismatch'
  | 'sourceConflict'

export interface AlertRule {
  id: string
  name: string
  type: AlertRuleType
  enabled: boolean
  severity: AlertSeverity
  windowDays: number
  params: Record<string, number | string | boolean>
  cooldownHours: number
  createdAt: string
}

export interface Alert {
  id: string
  ruleId: string
  ruleName: string
  severity: AlertSeverity
  title: string
  message: string
  period: string
  observed: number
  threshold: number
  unit: string
  evidence: { label: string; value: number }[]
  date: string
}

export interface AlertDismissal {
  id: string
  ruleId: string
  dismissedUntil: string
}

export interface JsonBackup {
  app: 'consumoluz'
  schemaVersion: 1
  exportedAt: string
  imports: ImportRecord[]
  observations: Observation[]
  settings: AppSettings
  alertRules: AlertRule[]
  alertDismissals: AlertDismissal[]
}
