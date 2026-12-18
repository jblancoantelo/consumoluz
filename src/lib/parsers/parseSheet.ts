// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import type {
  FileKind,
  Granularity,
  Method,
  ParsedFile,
  ParsedObservation,
  SourceType,
} from '../../types'

type Cell = unknown
type Row = Cell[]

const pad = (n: number) => String(n).padStart(2, '0')

export function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function parseDate(value: unknown): string | null {
  if (value == null || value === '') return null
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const d = new Date(Date.UTC(1899, 11, 30) + value * 86400000)
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  }
  const text = String(value).trim()
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text)
  if (dmy) {
    const day = Number(dmy[1])
    const month = Number(dmy[2])
    const year = Number(dmy[3])
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return `${year}-${pad(month)}-${pad(day)}`
    }
  }
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text)
  if (iso) {
    const year = Number(iso[1])
    const month = Number(iso[2])
    const day = Number(iso[3])
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return `${year}-${pad(month)}-${pad(day)}`
    }
  }
  return null
}

export function parseNumber(value: unknown): number | null {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'boolean') return value ? 1 : 0
  let text = String(value).trim().replace(/\s/g, '').replace(/€/g, '')
  if (!text) return null
  const normalized = normalizeHeader(text)
  if (
    normalized === 'sin dato' ||
    normalized === 's/d' ||
    normalized === 'n/a' ||
    normalized === 'na' ||
    normalized === '-' ||
    normalized === '--'
  ) {
    return null
  }
  if (text.includes(',') && text.includes('.')) {
    text = text.replace(/\./g, '').replace(',', '.')
  } else if (text.includes(',')) {
    text = text.replace(',', '.')
  }
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}

function parseHour(value: unknown): number | null {
  const n = parseNumber(value)
  if (n == null) return null
  if (!Number.isInteger(n) || n < 0 || n > 24) return null
  return n
}

function parseMethod(value: unknown): Method {
  const text = normalizeHeader(value)
  if (text.includes('real')) return 'real'
  if (text.includes('estima')) return 'estimated'
  return 'unknown'
}

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000)
}

function spanDays(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from) + 1
}

function daysInMonth(iso: string): number {
  const [y, m] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

function isDstSpringDay(iso: string): boolean {
  const date = new Date(`${iso}T00:00:00Z`)
  if (date.getUTCMonth() !== 2 || date.getUTCDay() !== 0) return false
  return date.getUTCDate() + 7 > 31
}

function isConsecutive(sortedDates: string[]): boolean {
  if (sortedDates.length < 2) return true
  for (let i = 1; i < sortedDates.length; i += 1) {
    if (dayNumber(sortedDates[i]) - dayNumber(sortedDates[i - 1]) !== 1) return false
  }
  return true
}

function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

function contentSignature(observations: ParsedObservation[]): string {
  const text = observations
    .map(
      (observation) =>
        `${observation.key}=${observation.kwh ?? ''},${observation.p1 ?? ''},${observation.p2 ?? ''},${observation.p3 ?? ''},${observation.method}`,
    )
    .sort()
    .join(';')
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `${(hash >>> 0).toString(16).padStart(8, '0')}-${text.length.toString(16)}`
}

function formatPeriodLabel(kind: FileKind, from: string, to: string): string {
  if (kind === 'day') return formatShortDate(from)
  if (kind === 'month') return `${from.slice(5, 7)}/${from.slice(0, 4)}`
  if (kind === 'hourly') return `${formatShortDate(from)} – ${formatShortDate(to)} (horario)`
  return `${formatShortDate(from)} – ${formatShortDate(to)}`
}

interface HeaderMap {
  headerRow: number
  cups: number
  date: number
  hour: number | null
  kwh: number
  p1: number | null
  p2: number | null
  p3: number | null
  method: number | null
}

function findHeader(rows: Row[]): HeaderMap {
  const scanLimit = Math.min(rows.length, 10)
  for (let r = 0; r < scanLimit; r += 1) {
    const row = rows[r] ?? []
    const headers = row.map(normalizeHeader)
    const date = headers.findIndex((h) => h === 'fecha')
    // UFD exporta la cabecera como «Consumo (kWh)» en unos ficheros y «Consumo kWh» en otros.
    const kwh = headers.findIndex((h) => {
      const compact = h.replace(/[\s()]/g, '')
      return compact === 'consumo' || compact === 'consumokwh'
    })
    const cups = headers.findIndex(
      (h) => h.includes('codigo universal') || h === 'cups' || h.includes('punto de suministro'),
    )
    if (date === -1 || kwh === -1) continue
    const find = (predicate: (h: string) => boolean) => {
      const index = headers.findIndex(predicate)
      return index === -1 ? null : index
    }
    return {
      headerRow: r,
      cups: cups === -1 ? 0 : cups,
      date,
      hour: find((h) => h === 'hora'),
      kwh,
      p1: find((h) => h.startsWith('p1')),
      p2: find((h) => h.startsWith('p2')),
      p3: find((h) => h.startsWith('p3')),
      method: find((h) => h.includes('metodo') || h.includes('obtencion')),
    }
  }
  throw new Error('No se reconoce la cabecera del Excel (se esperaba Fecha y Consumo)')
}

function detectFilenameHint(fileName: string): { kind: FileKind; date?: string; month?: string } | null {
  const base = fileName.replace(/\\/g, '/').split('/').pop() ?? fileName
  const day = /^(\d{4})-(\d{2})-(\d{2})/.exec(base)
  if (day) return { kind: 'day', date: `${day[1]}-${day[2]}-${day[3]}` }
  const week = /^(\d{4})-(\d{2})\s+sem\s+\d+/i.exec(base)
  if (week) return { kind: 'week', month: `${week[1]}-${week[2]}` }
  const month = /^(\d{4})-(\d{2})(?:\D|$)/.exec(base)
  if (month) return { kind: 'month', month: `${month[1]}-${month[2]}` }
  return null
}

function checkFilename(fileName: string, kind: FileKind, from: string, to: string, warnings: string[]): void {
  const hint = detectFilenameHint(fileName)
  if (!hint) return
  if (hint.kind === 'day') {
    if (kind !== 'day' && kind !== 'hourly') {
      warnings.push(`El nombre indica un día pero el contenido parece ${kind === 'week' ? 'una semana' : 'un mes'}`)
    } else if (hint.date && hint.date !== from) {
      warnings.push(`El nombre indica ${formatShortDate(hint.date)} pero el contenido empieza en ${formatShortDate(from)}`)
    }
    return
  }
  if (hint.kind === 'week') {
    if (kind !== 'week') warnings.push('El nombre indica una semana pero el contenido no parece semanal')
    if (hint.month) {
      const monthStart = `${hint.month}-01`
      const monthEnd = `${hint.month}-${pad(daysInMonth(monthStart))}`
      const overlaps = from <= monthEnd && to >= monthStart
      if (!overlaps) {
        warnings.push(`El nombre indica ${hint.month} pero el contenido va de ${from} a ${to}`)
      }
    }
    return
  }
  if (hint.kind === 'month') {
    if (kind !== 'month') warnings.push('El nombre indica un mes pero el contenido no parece mensual')
    if (hint.month && from.slice(0, 7) !== hint.month) {
      warnings.push(`El nombre indica ${hint.month} pero el contenido empieza en ${from.slice(0, 7)}`)
    }
  }
}

export function parseSheetRows(rows: Row[], fileName: string): ParsedFile {
  const header = findHeader(rows)
  const observations: ParsedObservation[] = []
  const warnings: string[] = []
  const cupsSet = new Set<string>()
  const methodSet = new Set<Method>()
  const dates = new Set<string>()
  const keyCounts = new Map<string, number>()
  let rowCount = 0
  let hasHour = false
  let invalidRows = 0

  for (let r = header.headerRow + 1; r < rows.length; r += 1) {
    const row = rows[r] ?? []
    const date = parseDate(row[header.date])
    if (!date) {
      if (row.some((cell) => cell != null && String(cell).trim() !== '')) invalidRows += 1
      continue
    }
    const cups = String(row[header.cups] ?? '').trim()
    if (!cups) {
      invalidRows += 1
      continue
    }
    const hour = header.hour == null ? null : parseHour(row[header.hour])
    if (hour != null) hasHour = true
    const kwh = parseNumber(row[header.kwh])
    const p1 = header.p1 == null ? null : parseNumber(row[header.p1])
    const p2 = header.p2 == null ? null : parseNumber(row[header.p2])
    const p3 = header.p3 == null ? null : parseNumber(row[header.p3])
    const method = header.method == null ? 'unknown' : parseMethod(row[header.method])
    const granularity: Granularity = hour == null ? 'daily' : 'hourly'
    const key = `${cups}|${date}|${hour ?? 0}`

    cupsSet.add(cups)
    methodSet.add(method)
    dates.add(date)
    keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1)
    rowCount += 1
    observations.push({
      cups,
      date,
      hour,
      granularity,
      key,
      kwh,
      p1,
      p2,
      p3,
      method,
      sourceType: 'day',
    })
  }

  if (observations.length === 0) {
    throw new Error('El Excel no contiene filas de consumo válidas')
  }

  const sortedDates = [...dates].sort()
  const from = sortedDates[0]
  const to = sortedDates[sortedDates.length - 1]
  const span = spanDays(from, to)

  let kind: FileKind
  if (hasHour) {
    kind = sortedDates.length === 1 ? 'day' : 'hourly'
  } else if (sortedDates.length === 1) {
    kind = 'day'
  } else if (span <= 7) {
    kind = 'week'
  } else {
    kind = 'month'
  }

  const sourceType: SourceType = kind === 'month' ? 'month' : kind === 'week' ? 'week' : 'day'
  for (const observation of observations) {
    observation.sourceType = sourceType
  }

  let complete = true
  if (kind === 'day' && hasHour) {
    const hours = new Set(observations.filter((o) => o.hour != null).map((o) => o.hour))
    // El último domingo de marzo (cambio a horario de verano en España) solo tiene 23 horas.
    const expectedHours = isDstSpringDay(from) ? 23 : 24
    complete = hours.size === expectedHours
    if (!complete) warnings.push(`Día incompleto: ${hours.size} de ${expectedHours} horas`)
  } else if (kind === 'week') {
    complete = sortedDates.length === 7 && span === 7 && isConsecutive(sortedDates)
    if (!complete) warnings.push(`Semana incompleta: ${sortedDates.length} de 7 días`)
  } else if (kind === 'month') {
    const expected = daysInMonth(from)
    complete = sortedDates.length === expected && from.endsWith('-01') && to.endsWith(`-${pad(expected)}`)
    if (!complete) warnings.push(`Mes incompleto: ${sortedDates.length} de ${expected} días`)
  } else if (kind === 'hourly') {
    complete = false
    warnings.push('Rango horario de varios días: se tratará como detalle, no como semana/mes')
  }

  checkFilename(fileName, kind, from, to, warnings)

  const duplicateKeys = [...keyCounts.values()].filter((count) => count > 1).length
  if (duplicateKeys > 0) {
    warnings.push(`${duplicateKeys} claves repetidas dentro del fichero (misma fecha y hora)`)
  }
  if (invalidRows > 0) {
    warnings.push(`${invalidRows} filas ignoradas por fecha o CUPS no válidos`)
  }
  if (cupsSet.size > 1) {
    warnings.push(`El fichero contiene ${cupsSet.size} CUPS distintos`)
  }
  if (methodSet.has('unknown')) {
    warnings.push('Hay filas sin método de obtención reconocido')
  }

  const hourlyCount = observations.filter((o) => o.granularity === 'hourly').length
  const dailyCount = observations.length - hourlyCount

  return {
    fileName,
    contentHash: contentSignature(observations),
    kind,
    cups: [...cupsSet],
    dateFrom: from,
    dateTo: to,
    periodLabel: formatPeriodLabel(kind, from, to),
    complete,
    observations,
    methods: [...methodSet],
    warnings,
    rowCount,
    hourlyCount,
    dailyCount,
  }
}
