// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { format, parseISO, subDays } from 'date-fns'
import { es } from 'date-fns/locale'
import type {
  Alert,
  AlertDismissal,
  AlertRule,
  AppSettings,
  DayBucket,
  Observation,
} from '../../types'
import { aggregateByHour, aggregateByWeekday, findGaps } from '../analytics'
import { plural } from '../text'

function valueOf(bucket: DayBucket): number | null {
  return bucket.real?.kwh ?? bucket.totalized?.kwh ?? null
}

function withValues(buckets: DayBucket[]): DayBucket[] {
  return buckets.filter((bucket) => valueOf(bucket) != null)
}

function lastWithValues(buckets: DayBucket[], days: number): DayBucket[] {
  return withValues(buckets).slice(-days)
}

function sum(values: number[]): number {
  return values.reduce((acc, value) => acc + value, 0)
}

function average(values: number[]): number {
  return values.length ? sum(values) / values.length : 0
}

function median(values: number[]): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

function pctChange(from: number, to: number): number {
  if (from === 0) return to === 0 ? 0 : 100
  return ((to - from) / Math.abs(from)) * 100
}

function num(params: AlertRule['params'], key: string, fallback: number): number {
  const value = params[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function str(params: AlertRule['params'], key: string, fallback: string): string {
  const value = params[key]
  return typeof value === 'string' ? value : fallback
}

function periodLabel(buckets: DayBucket[]): string {
  if (!buckets.length) return '—'
  const from = buckets[0].date
  const to = buckets[buckets.length - 1].date
  if (from === to) return format(parseISO(from), 'dd MMM yyyy', { locale: es })
  return `${format(parseISO(from), 'dd MMM', { locale: es })} – ${format(parseISO(to), 'dd MMM yyyy', { locale: es })}`
}

function baseAlert(
  rule: AlertRule,
  title: string,
  message: string,
  buckets: DayBucket[],
  observed: number,
  threshold: number,
  unit: string,
  evidence: { label: string; value: number }[],
): Alert {
  const last = buckets[buckets.length - 1]?.date ?? format(new Date(), 'yyyy-MM-dd')
  return {
    id: `${rule.id}:${last}`,
    ruleId: rule.id,
    ruleName: rule.name,
    severity: rule.severity,
    title,
    message,
    period: periodLabel(buckets),
    observed,
    threshold,
    unit,
    evidence,
    date: last,
  }
}

function evaluateTrend(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = lastWithValues(buckets, Math.max(3, rule.windowDays))
  if (window.length < 3) return null
  const values = window.map((bucket) => valueOf(bucket) as number)
  const direction = str(rule.params, 'direction', 'up')
  const mode = str(rule.params, 'mode', 'consecutive')
  const minDeltaPct = num(rule.params, 'minDeltaPct', 2)
  const totalChange = pctChange(values[0], values[values.length - 1])
  const isUp = direction === 'up'
  const correctDirection = isUp ? totalChange > 0 : totalChange < 0
  if (!correctDirection || Math.abs(totalChange) < minDeltaPct) return null
  if (mode === 'consecutive') {
    for (let i = 1; i < values.length; i += 1) {
      if (isUp && values[i] <= values[i - 1]) return null
      if (!isUp && values[i] >= values[i - 1]) return null
    }
  }
  return baseAlert(
    rule,
    isUp ? 'Consumo en subida' : 'Consumo en bajada',
    `${isUp ? 'Sube' : 'Baja'} un ${Math.abs(totalChange).toFixed(1)} % en los últimos ${window.length} días con datos.`,
    window,
    Math.abs(totalChange),
    minDeltaPct,
    '%',
    window.map((bucket) => ({
      label: format(parseISO(bucket.date), 'dd/MM', { locale: es }),
      value: valueOf(bucket) as number,
    })),
  )
}

function evaluateThreshold(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = lastWithValues(buckets, Math.max(1, rule.windowDays))
  if (!window.length) return null
  const operator = str(rule.params, 'operator', '>')
  const threshold = num(rule.params, 'value', 0)
  const matches = window.filter((bucket) => {
    const value = valueOf(bucket) as number
    return operator === '<' ? value < threshold : value > threshold
  })
  if (!matches.length) return null
  const observed = operator === '<' ? Math.min(...matches.map((b) => valueOf(b) as number)) : Math.max(...matches.map((b) => valueOf(b) as number))
  return baseAlert(
    rule,
    'Umbral de consumo',
    `${plural(matches.length, 'día', 'días')} ${operator === '<' ? 'por debajo' : 'por encima'} de ${threshold} kWh.`,
    matches,
    observed,
    threshold,
    'kWh',
    matches.map((bucket) => ({
      label: format(parseISO(bucket.date), 'dd/MM', { locale: es }),
      value: valueOf(bucket) as number,
    })),
  )
}

function evaluateSpike(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = lastWithValues(buckets, Math.max(2, rule.windowDays))
  if (!window.length) return null
  const last = window[window.length - 1]
  const baselineDays = Math.max(7, num(rule.params, 'baselineDays', 30))
  const baseline = withValues(buckets).slice(0, -1).slice(-baselineDays)
  if (baseline.length < 7) return null
  const baselineMedian = median(baseline.map((bucket) => valueOf(bucket) as number))
  if (baselineMedian <= 0) return null
  const factor = num(rule.params, 'factor', 1.5)
  const observed = valueOf(last) as number
  if (observed <= baselineMedian * factor) return null
  return baseAlert(
    rule,
    'Pico de consumo',
    `${observed.toFixed(2)} kWh es un ${((observed / baselineMedian - 1) * 100).toFixed(0)} % más que la mediana de los ${baseline.length} días anteriores.`,
    [last],
    observed,
    baselineMedian * factor,
    'kWh',
    [{ label: 'Mediana base', value: baselineMedian }, { label: 'Día', value: observed }],
  )
}

function evaluatePeakHour(rule: AlertRule, buckets: DayBucket[], hourly: Observation[]): Alert | null {
  const lastDate = buckets[buckets.length - 1]?.date
  if (!lastDate) return null
  const from = format(subDays(parseISO(lastDate), rule.windowDays - 1), 'yyyy-MM-dd')
  const window = hourly.filter((observation) => observation.date >= from && observation.kwh != null)
  if (!window.length) return null
  const byHour = aggregateByHour(window)
  const total = sum(byHour.map((item) => item.total))
  if (total <= 0) return null
  const sharePct = num(rule.params, 'sharePct', 20)
  const topN = Math.max(1, num(rule.params, 'topN', 3))
  const ranked = [...byHour].sort((a, b) => b.total - a.total).slice(0, topN)
  const top = ranked[0]
  const share = (top.total / total) * 100
  if (share < sharePct) return null
  return baseAlert(
    rule,
    'Hora con más peso',
    `La hora ${top.hour} concentra el ${share.toFixed(1)} % del consumo en los últimos ${rule.windowDays} días.`,
    buckets.slice(-rule.windowDays),
    share,
    sharePct,
    '%',
    ranked.map((item) => ({ label: `Hora ${item.hour}`, value: item.average })),
  )
}

function evaluatePeakWeekday(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = lastWithValues(buckets, Math.max(7, rule.windowDays))
  if (window.length < 7) return null
  const byWeekday = aggregateByWeekday(window)
  if (!byWeekday.length) return null
  const overall = average(byWeekday.map((item) => item.average))
  if (overall <= 0) return null
  const top = [...byWeekday].sort((a, b) => b.average - a.average)[0]
  const factor = num(rule.params, 'factor', 1.3)
  const ratio = top.average / overall
  if (ratio < factor) return null
  return baseAlert(
    rule,
    'Día de la semana más alto',
    `${top.label} consume un ${((ratio - 1) * 100).toFixed(0)} % más que la media diaria.`,
    window,
    ratio,
    factor,
    '×',
    byWeekday.map((item) => ({ label: item.label, value: item.average })),
  )
}

function evaluateWeekend(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = lastWithValues(buckets, Math.max(7, rule.windowDays))
  if (window.length < 7) return null
  const weekend = window.filter((bucket) => [0, 6].includes(parseISO(bucket.date).getDay()))
  const weekday = window.filter((bucket) => ![0, 6].includes(parseISO(bucket.date).getDay()))
  if (!weekend.length || !weekday.length) return null
  const weekendAvg = average(weekend.map((bucket) => valueOf(bucket) as number))
  const weekdayAvg = average(weekday.map((bucket) => valueOf(bucket) as number))
  if (weekdayAvg <= 0) return null
  const ratio = weekendAvg / weekdayAvg
  const factor = num(rule.params, 'factor', 1.25)
  if (ratio < factor) return null
  return baseAlert(
    rule,
    'Fin de semana alto',
    `El fin de semana consume un ${((ratio - 1) * 100).toFixed(0)} % más que los laborables.`,
    window,
    ratio,
    factor,
    '×',
    [{ label: 'Finde', value: weekendAvg }, { label: 'Laborables', value: weekdayAvg }],
  )
}

function evaluatePeriodCompare(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const windowDays = Math.max(2, rule.windowDays)
  const values = lastWithValues(buckets, windowDays * 2)
  if (values.length < windowDays * 2) return null
  const previous = values.slice(0, windowDays)
  const current = values.slice(windowDays)
  const previousSum = sum(previous.map((bucket) => valueOf(bucket) as number))
  const currentSum = sum(current.map((bucket) => valueOf(bucket) as number))
  if (previousSum <= 0) return null
  const delta = pctChange(previousSum, currentSum)
  const deltaPct = num(rule.params, 'deltaPct', 15)
  const direction = str(rule.params, 'direction', 'up')
  if (direction === 'up' && delta < deltaPct) return null
  if (direction === 'down' && delta > -deltaPct) return null
  return baseAlert(
    rule,
    direction === 'up' ? 'Consumo semanal al alza' : 'Consumo semanal a la baja',
    `Los últimos ${windowDays} días ${delta >= 0 ? 'suben' : 'bajan'} un ${Math.abs(delta).toFixed(1)} % frente a los ${windowDays} anteriores.`,
    current,
    Math.abs(delta),
    deltaPct,
    '%',
    [
      { label: 'Periodo anterior', value: previousSum },
      { label: 'Periodo actual', value: currentSum },
    ],
  )
}

function evaluateNightShare(rule: AlertRule, buckets: DayBucket[], hourly: Observation[]): Alert | null {
  const lastDate = buckets[buckets.length - 1]?.date
  if (!lastDate) return null
  const from = format(subDays(parseISO(lastDate), rule.windowDays - 1), 'yyyy-MM-dd')
  const window = hourly.filter((observation) => observation.date >= from && observation.kwh != null)
  if (!window.length) return null
  const fromHour = num(rule.params, 'fromHour', 0)
  const toHour = num(rule.params, 'toHour', 6)
  const sharePct = num(rule.params, 'sharePct', 35)
  const night = window.filter((observation) => {
    const hourIndex = (observation.hour ?? 1) - 1
    return hourIndex >= fromHour && hourIndex < toHour
  })
  const total = sum(window.map((observation) => observation.kwh as number))
  if (total <= 0) return null
  const share = (sum(night.map((observation) => observation.kwh as number)) / total) * 100
  if (share < sharePct) return null
  return baseAlert(
    rule,
    'Consumo nocturno',
    `Las horas ${fromHour}:00–${toHour}:00 concentran el ${share.toFixed(1)} % del consumo.`,
    buckets.slice(-rule.windowDays),
    share,
    sharePct,
    '%',
    [{ label: 'Nocturno', value: share }, { label: 'Resto', value: 100 - share }],
  )
}

function evaluateEstimatedShare(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = buckets.slice(-rule.windowDays)
  if (!window.length) return null
  const estimated = window.filter((bucket) => bucket.totalizedMethod === 'estimated').length
  const share = (estimated / window.length) * 100
  const maxPct = num(rule.params, 'maxPct', 50)
  if (share < maxPct) return null
  return baseAlert(
    rule,
    'Demasiados datos estimados',
    `El ${share.toFixed(0)} % de los días del periodo son estimados.`,
    window,
    share,
    maxPct,
    '%',
    [{ label: 'Estimados', value: estimated }, { label: 'Totales', value: window.length }],
  )
}

function evaluateMissingDays(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const gaps = findGaps(buckets)
  const consecutiveDays = Math.max(1, num(rule.params, 'consecutiveDays', 2))
  const relevant = gaps.filter((gap) => gap.days >= consecutiveDays)
  if (!relevant.length) return null
  const biggest = [...relevant].sort((a, b) => b.days - a.days)[0]
  return baseAlert(
    rule,
    'Huecos de datos',
    `Faltan ${biggest.days} días seguidos entre ${biggest.from} y ${biggest.to}.`,
    buckets,
    biggest.days,
    consecutiveDays,
    'días',
    relevant.map((gap) => ({ label: `${gap.from} → ${gap.to}`, value: gap.days })),
  )
}

function evaluateStreak(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = lastWithValues(buckets, Math.max(2, rule.windowDays))
  if (!window.length) return null
  const direction = str(rule.params, 'direction', 'above')
  const threshold = num(rule.params, 'threshold', 10)
  const required = Math.max(1, num(rule.params, 'days', 5))
  let count = 0
  for (let i = window.length - 1; i >= 0; i -= 1) {
    const value = valueOf(window[i]) as number
    const matches = direction === 'above' ? value > threshold : value < threshold
    if (!matches) break
    count += 1
  }
  if (count < required) return null
  return baseAlert(
    rule,
    'Racha de consumo',
    `${count} días seguidos ${direction === 'above' ? 'por encima' : 'por debajo'} de ${threshold} kWh.`,
    window.slice(-count),
    count,
    required,
    'días',
    window.slice(-count).map((bucket) => ({
      label: format(parseISO(bucket.date), 'dd/MM', { locale: es }),
      value: valueOf(bucket) as number,
    })),
  )
}

function evaluateDataMismatch(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = buckets.slice(-rule.windowDays).filter((bucket) => bucket.comparison)
  const mismatches = window.filter((bucket) => bucket.comparison?.exceeds)
  if (!mismatches.length) return null
  const biggest = [...mismatches].sort(
    (a, b) => Math.abs(b.comparison?.diffKwh ?? 0) - Math.abs(a.comparison?.diffKwh ?? 0),
  )[0]
  return baseAlert(
    rule,
    'Real vs totalizado',
    `${plural(mismatches.length, 'día', 'días')} con diferencia superior a la tolerancia. La mayor: ${Math.abs(biggest.comparison?.diffKwh ?? 0).toFixed(2)} kWh (${Math.abs(biggest.comparison?.diffPct ?? 0).toFixed(1)} %).`,
    mismatches,
    Math.abs(biggest.comparison?.diffKwh ?? 0),
    biggest.comparison?.tolerance ?? 0,
    'kWh',
    mismatches.map((bucket) => ({
      label: format(parseISO(bucket.date), 'dd/MM', { locale: es }),
      value: bucket.comparison?.diffKwh ?? 0,
    })),
  )
}

function evaluateSourceConflict(rule: AlertRule, buckets: DayBucket[]): Alert | null {
  const window = buckets.slice(-rule.windowDays)
  const conflicts = window.filter((bucket) => bucket.totalizedConflict || bucket.realConflict)
  if (!conflicts.length) return null
  return baseAlert(
    rule,
    'Fuentes que no coinciden',
    `${plural(conflicts.length, 'día', 'días')} con conflicto entre mes/semana o entre detalle y total diario.`,
    conflicts,
    conflicts.length,
    0,
    'días',
    conflicts.map((bucket) => ({
      label: format(parseISO(bucket.date), 'dd/MM', { locale: es }),
      value: bucket.totalizedSources.length,
    })),
  )
}

export function evaluateRules(
  buckets: DayBucket[],
  hourly: Observation[],
  rules: AlertRule[],
  settings: AppSettings,
  dismissals: AlertDismissal[],
): Alert[] {
  const sorted = [...buckets].sort((a, b) => a.date.localeCompare(b.date))
  const now = Date.now()
  const activeDismissals = new Set(
    dismissals
      .filter((dismissal) => new Date(dismissal.dismissedUntil).getTime() > now)
      .map((dismissal) => dismissal.id),
  )
  const alerts: Alert[] = []
  for (const rule of rules) {
    if (!rule.enabled) continue
    let alert: Alert | null = null
    try {
      switch (rule.type) {
        case 'trend':
          alert = evaluateTrend(rule, sorted)
          break
        case 'threshold':
          alert = evaluateThreshold(rule, sorted)
          break
        case 'spike':
          alert = evaluateSpike(rule, sorted)
          break
        case 'peakHour':
          alert = evaluatePeakHour(rule, sorted, hourly)
          break
        case 'peakWeekday':
          alert = evaluatePeakWeekday(rule, sorted)
          break
        case 'weekend':
          alert = evaluateWeekend(rule, sorted)
          break
        case 'periodCompare':
          alert = evaluatePeriodCompare(rule, sorted)
          break
        case 'nightShare':
          alert = evaluateNightShare(rule, sorted, hourly)
          break
        case 'estimatedShare':
          alert = evaluateEstimatedShare(rule, sorted)
          break
        case 'missingDays':
          alert = evaluateMissingDays(rule, sorted)
          break
        case 'streak':
          alert = evaluateStreak(rule, sorted)
          break
        case 'dataMismatch':
          alert = evaluateDataMismatch(rule, sorted)
          break
        case 'sourceConflict':
          alert = evaluateSourceConflict(rule, sorted)
          break
        default:
          alert = null
      }
    } catch {
      alert = null
    }
    if (alert && !activeDismissals.has(alert.id)) alerts.push(alert)
  }
  const severityOrder = { critical: 0, warning: 1, info: 2 }
  return alerts.sort((a, b) => {
    const severity = severityOrder[a.severity] - severityOrder[b.severity]
    if (severity !== 0) return severity
    return b.date.localeCompare(a.date)
  })
}

export function ruleTypeLabel(type: AlertRule['type']): string {
  const labels: Record<AlertRule['type'], string> = {
    trend: 'Tendencia',
    threshold: 'Umbral',
    spike: 'Pico',
    peakHour: 'Hora pico',
    peakWeekday: 'Día de la semana',
    weekend: 'Fin de semana',
    periodCompare: 'Comparación de periodos',
    nightShare: 'Consumo nocturno',
    estimatedShare: 'Datos estimados',
    missingDays: 'Huecos',
    streak: 'Racha',
    dataMismatch: 'Real vs totalizado',
    sourceConflict: 'Conflicto de fuentes',
  }
  return labels[type]
}
