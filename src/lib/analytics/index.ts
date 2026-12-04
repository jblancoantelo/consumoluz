// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { format, getDay, getISOWeek, getISOWeekYear, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import type {
  AppSettings,
  Comparison,
  DayBucket,
  DayStatus,
  ImportRecord,
  Method,
  Observation,
  PeriodSummary,
  SourceRef,
  SourceType,
  ValueSet,
} from '../../types'

const METHOD_PRIORITY: Record<Method, number> = { real: 3, estimated: 2, unknown: 1 }
const SOURCE_PRIORITY: Record<SourceType, number> = { month: 3, week: 2, day: 1 }

const pad = (n: number) => String(n).padStart(2, '0')

export interface ObservationFilter {
  cups?: string
  from?: string
  to?: string
}

/**
 * Filtra las observaciones antes de consolidarlas en días. Es importante hacerlo
 * aquí y no después: si se mezclan varios CUPS en un mismo día, el día quedaría
 * atribuido a un solo CUPS y la suma incluiría los demás.
 */
export function filterObservations(
  observations: Observation[],
  filter: ObservationFilter,
): Observation[] {
  return observations.filter((observation) => {
    if (filter.cups && observation.cups !== filter.cups) return false
    if (filter.from && observation.date < filter.from) return false
    if (filter.to && observation.date > filter.to) return false
    return true
  })
}

function sum(values: number[]): number {
  return values.reduce((acc, value) => acc + value, 0)
}

function toValueSet(observation: Observation | undefined | null): ValueSet | null {
  if (!observation) return null
  return {
    kwh: observation.kwh,
    p1: observation.p1,
    p2: observation.p2,
    p3: observation.p3,
    partial: false,
  }
}

export function sumValueSets(items: Observation[]): ValueSet | null {
  if (!items.length) return null
  const kwhs = items.map((item) => item.kwh).filter((value): value is number => value != null)
  const p1s = items.map((item) => item.p1).filter((value): value is number => value != null)
  const p2s = items.map((item) => item.p2).filter((value): value is number => value != null)
  const p3s = items.map((item) => item.p3).filter((value): value is number => value != null)
  const partial = kwhs.length !== items.length
  return {
    kwh: kwhs.length ? sum(kwhs) : null,
    p1: p1s.length ? sum(p1s) : null,
    p2: p2s.length ? sum(p2s) : null,
    p3: p3s.length ? sum(p3s) : null,
    partial,
  }
}

export function toleranceFor(totalizedKwh: number, settings: AppSettings): number {
  return Math.max(settings.toleranceKwh, Math.abs(totalizedKwh) * (settings.tolerancePct / 100))
}

function compareObservation(
  a: Observation,
  b: Observation,
  importMap: Map<string, ImportRecord>,
): number {
  const method = METHOD_PRIORITY[b.method] - METHOD_PRIORITY[a.method]
  if (method !== 0) return method
  const source = SOURCE_PRIORITY[b.sourceType] - SOURCE_PRIORITY[a.sourceType]
  if (source !== 0) return source
  const aImport = importMap.get(a.importId)
  const bImport = importMap.get(b.importId)
  const complete = Number(Boolean(bImport?.complete)) - Number(Boolean(aImport?.complete))
  if (complete !== 0) return complete
  return (bImport?.importedAt ?? '').localeCompare(aImport?.importedAt ?? '')
}

function dedupeHourly(
  observations: Observation[],
  importMap: Map<string, ImportRecord>,
  toleranceKwh: number,
): { items: Observation[]; conflicts: Set<string> } {
  const groups = new Map<string, Observation[]>()
  for (const observation of observations) {
    if (observation.granularity !== 'hourly') continue
    const group = groups.get(observation.key)
    if (group) group.push(observation)
    else groups.set(observation.key, [observation])
  }
  const items: Observation[] = []
  const conflicts = new Set<string>()
  for (const [key, group] of groups) {
    const sorted = [...group].sort((a, b) => compareObservation(a, b, importMap))
    items.push(sorted[0])
    const realValues = group
      .filter((observation) => observation.method === 'real' && observation.kwh != null)
      .map((observation) => observation.kwh as number)
    if (realValues.length > 1) {
      const max = Math.max(...realValues)
      const min = Math.min(...realValues)
      if (max - min > toleranceKwh) conflicts.add(key)
    }
  }
  return { items, conflicts }
}

function dedupeDailyCandidates(
  observations: Observation[],
  importMap: Map<string, ImportRecord>,
): Observation[] {
  const groups = new Map<string, Observation[]>()
  for (const observation of observations) {
    if (observation.granularity !== 'daily') continue
    const groupKey = `${observation.importId}|${observation.key}`
    const group = groups.get(groupKey)
    if (group) group.push(observation)
    else groups.set(groupKey, [observation])
  }
  const items: Observation[] = []
  for (const group of groups.values()) {
    const sorted = [...group].sort((a, b) => compareObservation(a, b, importMap))
    items.push(sorted[0])
  }
  return items
}

function sourceRef(observation: Observation, importMap: Map<string, ImportRecord>): SourceRef {
  const record = importMap.get(observation.importId)
  return {
    importId: observation.importId,
    fileName: record?.fileName ?? 'Importación',
    sourceType: observation.sourceType,
    method: observation.method,
    complete: record?.complete ?? false,
  }
}

function uniqueSources(sources: SourceRef[]): SourceRef[] {
  const map = new Map<string, SourceRef>()
  for (const source of sources) {
    const key = `${source.importId}|${source.sourceType}|${source.method}`
    if (!map.has(key)) map.set(key, source)
  }
  return [...map.values()]
}

function buildComparison(
  real: ValueSet | null,
  totalized: ValueSet | null,
  settings: AppSettings,
): Comparison | null {
  if (!real || !totalized || real.kwh == null || totalized.kwh == null) return null
  const diffKwh = real.kwh - totalized.kwh
  const tolerance = toleranceFor(totalized.kwh, settings)
  const diffPct = totalized.kwh === 0 ? 0 : (diffKwh / totalized.kwh) * 100
  const diffOrNull = (a: number | null, b: number | null) => (a == null || b == null ? null : a - b)
  return {
    realKwh: real.kwh,
    totalizedKwh: totalized.kwh,
    diffKwh,
    diffPct,
    tolerance,
    exceeds: Math.abs(diffKwh) > tolerance,
    realP1: real.p1,
    totalizedP1: totalized.p1,
    diffP1: diffOrNull(real.p1, totalized.p1),
    realP2: real.p2,
    totalizedP2: totalized.p2,
    diffP2: diffOrNull(real.p2, totalized.p2),
    realP3: real.p3,
    totalizedP3: totalized.p3,
    diffP3: diffOrNull(real.p3, totalized.p3),
  }
}

export interface DayBucketResult {
  buckets: DayBucket[]
  hourly: Observation[]
}

export function buildDayBuckets(
  observations: Observation[],
  imports: ImportRecord[],
  settings: AppSettings,
): DayBucketResult {
  const importMap = new Map(imports.map((record) => [record.id, record]))
  const { items: hourly, conflicts: hourlyConflicts } = dedupeHourly(
    observations,
    importMap,
    settings.toleranceKwh,
  )
  const dailyCandidates = dedupeDailyCandidates(observations, importMap)

  const hourlyByDate = new Map<string, Observation[]>()
  for (const observation of hourly) {
    const list = hourlyByDate.get(observation.date)
    if (list) list.push(observation)
    else hourlyByDate.set(observation.date, [observation])
  }
  const dailyByDate = new Map<string, Observation[]>()
  for (const observation of dailyCandidates) {
    const list = dailyByDate.get(observation.date)
    if (list) list.push(observation)
    else dailyByDate.set(observation.date, [observation])
  }

  const dates = [...new Set([...hourlyByDate.keys(), ...dailyByDate.keys()])].sort()
  const buckets: DayBucket[] = []

  for (const date of dates) {
    const hourlyForDate = hourlyByDate.get(date) ?? []
    const realHourly = hourlyForDate.filter((observation) => observation.method === 'real')
    const estimatedHourly = hourlyForDate.filter((observation) => observation.method === 'estimated')
    const realDetail = sumValueSets(realHourly)
    const estimatedDetail = sumValueSets(estimatedHourly)

    const dailyForDate = dailyByDate.get(date) ?? []
    const sortedDaily = [...dailyForDate].sort((a, b) => compareObservation(a, b, importMap))
    const realDailyObs = sortedDaily.find((observation) => observation.method === 'real')
    const estimatedDailyObs = sortedDaily.find((observation) => observation.method === 'estimated')
    const totalizedObs = sortedDaily[0]
    const realDaily = toValueSet(realDailyObs)
    const estimatedDaily = toValueSet(estimatedDailyObs)
    const totalized = toValueSet(totalizedObs)

    const real = realDetail ?? realDaily
    const estimated = estimatedDaily ?? estimatedDetail
    const comparison = buildComparison(real, totalized, settings)

    const totalizedKwh = totalized?.kwh ?? null
    const totalizedConflict =
      totalizedKwh != null &&
      sortedDaily.some((observation) => {
        if (observation.kwh == null) return false
        return Math.abs(observation.kwh - totalizedKwh) > toleranceFor(totalizedKwh, settings)
      })

    const realConflict =
      [...hourlyConflicts].some((key) => key.startsWith(`${realHourly[0]?.cups ?? ''}|${date}|`)) ||
      (realDetail?.kwh != null &&
        realDaily?.kwh != null &&
        Math.abs(realDetail.kwh - realDaily.kwh) > toleranceFor(realDaily.kwh, settings))

    const sources = uniqueSources([
      ...hourlyForDate.map((observation) => sourceRef(observation, importMap)),
      ...dailyForDate.map((observation) => sourceRef(observation, importMap)),
    ])
    const totalizedSources = uniqueSources(
      dailyForDate.map((observation) => sourceRef(observation, importMap)),
    )

    const partial =
      (totalizedSources.length > 0 && !totalizedSources.some((source) => source.complete)) ||
      Boolean(realDetail?.partial) ||
      Boolean(estimatedDetail?.partial)

    let status: DayStatus = 'empty'
    if (totalizedConflict) status = 'totalized-conflict'
    else if (realConflict) status = 'real-conflict'
    else if (real && totalized) status = comparison?.exceeds ? 'deviation' : 'ok'
    else if (real) status = 'no-totalized'
    else if (totalized) status = 'no-real'

    buckets.push({
      date,
      cups: realHourly[0]?.cups ?? dailyForDate[0]?.cups ?? hourlyForDate[0]?.cups ?? '',
      realDetail,
      realDaily,
      estimatedDaily,
      estimatedDetail,
      totalized,
      totalizedMethod: totalizedObs?.method ?? null,
      totalizedSourceType: totalizedObs?.sourceType ?? null,
      totalizedSources,
      real,
      estimated,
      comparison,
      status,
      sources,
      hours: hourlyForDate.filter((observation) => observation.hour != null).length,
      hasHourly: hourlyForDate.length > 0,
      partial,
      totalizedConflict,
      realConflict,
    })
  }

  return { buckets, hourly }
}

export function buildPeriodSummaries(
  buckets: DayBucket[],
  period: 'month' | 'week',
  settings: AppSettings,
): PeriodSummary[] {
  const groups = new Map<string, DayBucket[]>()
  for (const bucket of buckets) {
    let key: string
    if (period === 'month') {
      key = bucket.date.slice(0, 7)
    } else {
      const date = parseISO(bucket.date)
      key = `${getISOWeekYear(date)}-W${pad(getISOWeek(date))}`
    }
    const group = groups.get(key)
    if (group) group.push(bucket)
    else groups.set(key, [bucket])
  }

  const summaries: PeriodSummary[] = []
  for (const [key, group] of groups) {
    const sorted = [...group].sort((a, b) => a.date.localeCompare(b.date))
    const comparable = sorted.filter((bucket) => bucket.real && bucket.totalized)
    const realKwh = sum(comparable.map((bucket) => bucket.real?.kwh ?? 0))
    const totalizedKwh = sum(comparable.map((bucket) => bucket.totalized?.kwh ?? 0))
    const totalizedFullKwh = sum(
      sorted.filter((bucket) => bucket.totalized?.kwh != null).map((bucket) => bucket.totalized?.kwh ?? 0),
    )
    const diffKwh = realKwh - totalizedKwh
    const diffPct = totalizedKwh === 0 ? 0 : (diffKwh / totalizedKwh) * 100
    const tolerance = toleranceFor(totalizedKwh, settings)
    const exceeds =
      comparable.some((bucket) => bucket.comparison?.exceeds) || Math.abs(diffKwh) > tolerance
    const from = sorted[0]?.date ?? ''
    const to = sorted[sorted.length - 1]?.date ?? ''
    let label: string
    if (period === 'month') {
      label = format(parseISO(`${key}-01`), 'MMMM yyyy', { locale: es })
    } else {
      label = `Semana ${key.split('-W')[1]} · ${format(parseISO(from), 'dd/MM')}–${format(parseISO(to), 'dd/MM/yyyy')}`
    }
    let status: DayStatus = 'empty'
    if (comparable.length === 0) status = sorted.some((bucket) => bucket.real) ? 'no-totalized' : 'no-real'
    else if (exceeds) status = 'deviation'
    else status = 'ok'

    summaries.push({
      key,
      label,
      from,
      to,
      days: sorted.length,
      daysWithReal: sorted.filter((bucket) => bucket.real).length,
      daysWithTotalized: sorted.filter((bucket) => bucket.totalized).length,
      daysComparable: comparable.length,
      realKwh,
      totalizedKwh,
      totalizedFullKwh,
      diffKwh,
      diffPct,
      exceeds,
      status,
    })
  }
  return summaries.sort((a, b) => b.from.localeCompare(a.from))
}

export interface HourlyAggregate {
  hour: number
  count: number
  average: number
  min: number
  max: number
  total: number
}

export function aggregateByHour(hourly: Observation[]): HourlyAggregate[] {
  const groups = new Map<number, number[]>()
  for (const observation of hourly) {
    if (observation.hour == null || observation.kwh == null) continue
    const values = groups.get(observation.hour)
    if (values) values.push(observation.kwh)
    else groups.set(observation.hour, [observation.kwh])
  }
  return [...groups.entries()]
    .map(([hour, values]) => ({
      hour,
      count: values.length,
      average: sum(values) / values.length,
      min: Math.min(...values),
      max: Math.max(...values),
      total: sum(values),
    }))
    .sort((a, b) => a.hour - b.hour)
}

export interface WeekdayAggregate {
  weekday: number
  label: string
  count: number
  average: number
  total: number
  min: number
  max: number
}

const WEEKDAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

export function aggregateByWeekday(buckets: DayBucket[]): WeekdayAggregate[] {
  const groups = new Map<number, number[]>()
  for (const bucket of buckets) {
    const value = bucket.real?.kwh ?? bucket.totalized?.kwh
    if (value == null) continue
    const weekday = getDay(parseISO(bucket.date))
    const values = groups.get(weekday)
    if (values) values.push(value)
    else groups.set(weekday, [value])
  }
  return WEEKDAY_ORDER.filter((weekday) => groups.has(weekday)).map((weekday) => {
    const values = groups.get(weekday) as number[]
    return {
      weekday,
      label: WEEKDAY_LABELS[weekday],
      count: values.length,
      average: sum(values) / values.length,
      total: sum(values),
      min: Math.min(...values),
      max: Math.max(...values),
    }
  })
}

export interface DailyValue {
  date: string
  real: number | null
  totalized: number | null
  primary: number | null
  diff: number | null
  status: DayStatus
}

export function dailyValues(buckets: DayBucket[]): DailyValue[] {
  return buckets.map((bucket) => ({
    date: bucket.date,
    real: bucket.real?.kwh ?? null,
    totalized: bucket.totalized?.kwh ?? null,
    primary: bucket.real?.kwh ?? bucket.totalized?.kwh ?? null,
    diff: bucket.comparison?.diffKwh ?? null,
    status: bucket.status,
  }))
}

export function movingAverage(values: (number | null)[], window: number): (number | null)[] {
  return values.map((_, index) => {
    const slice = values.slice(Math.max(0, index - window + 1), index + 1).filter((v): v is number => v != null)
    if (!slice.length) return null
    return sum(slice) / slice.length
  })
}

export function histogram(values: number[], binCount = 12): { from: number; to: number; count: number }[] {
  if (!values.length) return []
  const min = Math.min(...values)
  const max = Math.max(...values)
  const width = (max - min) / binCount || 1
  const bins = Array.from({ length: binCount }, (_, index) => ({
    from: min + index * width,
    to: min + (index + 1) * width,
    count: 0,
  }))
  for (const value of values) {
    const index = Math.min(binCount - 1, Math.floor((value - min) / width))
    bins[index].count += 1
  }
  return bins
}

export interface Gap {
  from: string
  to: string
  days: number
}

export function findGaps(buckets: DayBucket[]): Gap[] {
  if (!buckets.length) return []
  const sorted = [...buckets].sort((a, b) => a.date.localeCompare(b.date))
  const gaps: Gap[] = []
  for (let i = 1; i < sorted.length; i += 1) {
    const previous = parseISO(sorted[i - 1].date)
    const current = parseISO(sorted[i].date)
    const diff = Math.round((current.getTime() - previous.getTime()) / 86400000)
    if (diff > 1) {
      const from = new Date(previous.getTime() + 86400000)
      const to = new Date(current.getTime() - 86400000)
      gaps.push({
        from: format(from, 'yyyy-MM-dd'),
        to: format(to, 'yyyy-MM-dd'),
        days: diff - 1,
      })
    }
  }
  return gaps
}

export interface Coverage {
  days: number
  firstDate: string | null
  lastDate: string | null
  daysWithReal: number
  daysWithTotalized: number
  daysComparable: number
  hourlyDays: number
  estimatedDays: number
  partialDays: number
  deviations: number
  conflicts: number
}

export function getCoverage(buckets: DayBucket[]): Coverage {
  return {
    days: buckets.length,
    firstDate: buckets[0]?.date ?? null,
    lastDate: buckets[buckets.length - 1]?.date ?? null,
    daysWithReal: buckets.filter((bucket) => bucket.real).length,
    daysWithTotalized: buckets.filter((bucket) => bucket.totalized).length,
    daysComparable: buckets.filter((bucket) => bucket.real && bucket.totalized).length,
    hourlyDays: buckets.filter((bucket) => bucket.hasHourly).length,
    estimatedDays: buckets.filter(
      (bucket) => bucket.totalizedMethod === 'estimated' || bucket.estimated,
    ).length,
    partialDays: buckets.filter((bucket) => bucket.partial).length,
    deviations: buckets.filter((bucket) => bucket.status === 'deviation').length,
    conflicts: buckets.filter(
      (bucket) => bucket.status === 'totalized-conflict' || bucket.status === 'real-conflict',
    ).length,
  }
}

export interface CostEstimate {
  energy: number
  fixed: number
  taxes: number
  total: number
  partial: boolean
}

export function estimateCost(value: ValueSet | null, settings: AppSettings, days = 1): CostEstimate | null {
  if (!value || value.kwh == null) return null
  const hasPeriods = value.p1 != null || value.p2 != null || value.p3 != null
  if (!hasPeriods) return null
  const energy =
    (value.p1 ?? 0) * settings.priceP1 +
    (value.p2 ?? 0) * settings.priceP2 +
    (value.p3 ?? 0) * settings.priceP3
  const fixed = days * settings.fixedDaily
  const taxes = (energy + fixed) * (settings.taxPct / 100)
  return {
    energy,
    fixed,
    taxes,
    total: energy + fixed + taxes,
    partial: value.p1 == null || value.p2 == null || value.p3 == null,
  }
}

export function hourLabel(hour: number): string {
  return `${pad(hour)}`
}

export function hourRangeLabel(hour: number): string {
  const start = (hour - 1 + 24) % 24
  const end = hour % 24
  return `${pad(start)}:00–${pad(end)}:00`
}

export interface BoxStats {
  min: number
  q1: number
  median: number
  q3: number
  max: number
}

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0
  const position = (sorted.length - 1) * q
  const base = Math.floor(position)
  const rest = position - base
  const next = sorted[base + 1]
  return next == null ? sorted[base] : sorted[base] + rest * (next - sorted[base])
}

export function boxStats(values: number[]): BoxStats | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return {
    min: sorted[0],
    q1: quantile(sorted, 0.25),
    median: quantile(sorted, 0.5),
    q3: quantile(sorted, 0.75),
    max: sorted[sorted.length - 1],
  }
}

/** Devuelve los valores [min, q1, mediana, q3, max] que espera ECharts. */
export function boxplotData(values: number[]): number[] | null {
  const stats = boxStats(values)
  if (!stats) return null
  return [stats.min, stats.q1, stats.median, stats.q3, stats.max]
}

export function statusLabel(status: DayStatus): string {
  switch (status) {
    case 'ok':
      return 'OK'
    case 'deviation':
      return 'Desviación'
    case 'no-real':
      return 'Sin real'
    case 'no-totalized':
      return 'Sin totalizado'
    case 'real-conflict':
      return 'Conflicto real/real'
    case 'totalized-conflict':
      return 'Conflicto de totalizados'
    case 'partial':
      return 'Parcial'
    default:
      return 'Sin datos'
  }
}
