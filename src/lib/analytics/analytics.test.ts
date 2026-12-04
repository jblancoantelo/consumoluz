// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { describe, expect, it } from 'vitest'
import {
  buildDayBuckets,
  buildPeriodSummaries,
  estimateCost,
  filterObservations,
  toleranceFor,
} from './index'
import type { AppSettings, ImportRecord, Observation } from '../../types'

const SETTINGS: AppSettings = {
  theme: 'dark',
  currency: 'EUR',
  priceP1: 0.2,
  priceP2: 0.15,
  priceP3: 0.1,
  fixedDaily: 0.5,
  taxPct: 21,
  toleranceKwh: 0.05,
  tolerancePct: 1,
  showReal: true,
  showEstimated: true,
  showTotalized: true,
  decimals: 2,
}

function importRecord(id: string, kind: ImportRecord['kind'], complete = true): ImportRecord {
  return {
    id,
    fileName: `${id}.xlsx`,
    fileHash: `hash-${id}`,
    contentHash: `content-${id}`,
    kind,
    cups: ['ES0022000000000001AB'],
    dateFrom: '2026-11-01',
    dateTo: '2026-11-30',
    rowCount: 1,
    hourlyCount: 0,
    dailyCount: 1,
    methods: [kind === 'day' ? 'real' : 'estimated'],
    importedAt: '2026-11-28T10:00:00.000Z',
    complete,
    periodLabel: '11/2026',
    warnings: [],
  }
}

function hourly(
  importId: string,
  date: string,
  hour: number,
  kwh: number,
  cups = 'ES0022000000000001AB',
): Observation {
  return {
    id: `${importId}-${date}-${hour}`,
    importId,
    cups,
    date,
    hour,
    granularity: 'hourly',
    key: `${cups}|${date}|${hour}`,
    kwh,
    p1: kwh / 2,
    p2: kwh / 3,
    p3: kwh / 6,
    method: 'real',
    sourceType: 'day',
  }
}

function daily(
  importId: string,
  date: string,
  kwh: number,
  sourceType: Observation['sourceType'],
  method: Observation['method'] = 'estimated',
  cups = 'ES0022000000000001AB',
): Observation {
  return {
    id: `${importId}-${date}`,
    importId,
    cups,
    date,
    hour: null,
    granularity: 'daily',
    key: `${cups}|${date}|0`,
    kwh,
    p1: kwh / 2,
    p2: kwh / 3,
    p3: kwh / 6,
    method,
    sourceType,
  }
}

function dayWithHours(
  importId: string,
  date: string,
  total = 10,
  cups = 'ES0022000000000001AB',
): Observation[] {
  return Array.from({ length: 24 }, (_, index) => hourly(importId, date, index + 1, total / 24, cups))
}

describe('buildDayBuckets', () => {
  it('usa el detalle horario como real y el total diario como totalizado', () => {
    const imports = [importRecord('day', 'day'), importRecord('week', 'week')]
    const observations = [
      ...dayWithHours('day', '2026-11-17', 10),
      daily('week', '2026-11-17', 10.02, 'week'),
    ]
    const { buckets } = buildDayBuckets(observations, imports, SETTINGS)
    const bucket = buckets[0]
    expect(bucket.real?.kwh).toBeCloseTo(10)
    expect(bucket.totalized?.kwh).toBeCloseTo(10.02)
    expect(bucket.hasHourly).toBe(true)
    expect(bucket.hours).toBe(24)
    expect(bucket.comparison?.exceeds).toBe(false)
    expect(bucket.status).toBe('ok')
  })

  it('marca desviación cuando supera la tolerancia', () => {
    const imports = [importRecord('day', 'day'), importRecord('week', 'week')]
    const observations = [...dayWithHours('day', '2026-11-17', 10), daily('week', '2026-11-17', 12, 'week')]
    const { buckets } = buildDayBuckets(observations, imports, SETTINGS)
    expect(buckets[0].comparison?.diffKwh).toBeCloseTo(-2)
    expect(buckets[0].comparison?.exceeds).toBe(true)
    expect(buckets[0].status).toBe('deviation')
  })

  it('prioriza el totalizado de mes y marca conflicto con la semana', () => {
    const imports = [importRecord('week', 'week'), importRecord('month', 'month')]
    const observations = [
      daily('week', '2026-11-17', 10.02, 'week'),
      daily('month', '2026-11-17', 11.5, 'month'),
    ]
    const { buckets } = buildDayBuckets(observations, imports, SETTINGS)
    const bucket = buckets[0]
    expect(bucket.totalized?.kwh).toBeCloseTo(11.5)
    expect(bucket.totalizedSourceType).toBe('month')
    expect(bucket.totalizedConflict).toBe(true)
    expect(bucket.status).toBe('totalized-conflict')
  })

  it('mantiene los días sin real como totalizado', () => {
    const imports = [importRecord('week', 'week')]
    const { buckets } = buildDayBuckets([daily('week', '2026-11-17', 9.5, 'week')], imports, SETTINGS)
    expect(buckets[0].real).toBeNull()
    expect(buckets[0].totalized?.kwh).toBeCloseTo(9.5)
    expect(buckets[0].status).toBe('no-real')
  })

  it('no mezcla suministros cuando se filtra por CUPS', () => {
    const cupsA = 'ES0022000000000001AB'
    const cupsB = 'ES0022000000000002CD'
    const imports = [importRecord('dayA', 'day'), importRecord('dayB', 'day')]
    const observations = [
      ...dayWithHours('dayA', '2026-11-17', 10, cupsA),
      ...dayWithHours('dayB', '2026-11-17', 5, cupsB),
    ]

    const soloA = buildDayBuckets(
      filterObservations(observations, { cups: cupsA }),
      imports,
      SETTINGS,
    ).buckets
    const soloB = buildDayBuckets(
      filterObservations(observations, { cups: cupsB }),
      imports,
      SETTINGS,
    ).buckets
    const todos = buildDayBuckets(observations, imports, SETTINGS).buckets

    expect(soloA).toHaveLength(1)
    expect(soloA[0].cups).toBe(cupsA)
    expect(soloA[0].real?.kwh).toBeCloseTo(10)
    expect(soloB).toHaveLength(1)
    expect(soloB[0].cups).toBe(cupsB)
    expect(soloB[0].real?.kwh).toBeCloseTo(5)
    expect(todos[0].real?.kwh).toBeCloseTo(15)
  })
})

describe('buildPeriodSummaries', () => {
  it('compara solo los días con ambos cálculos y separa el totalizado completo', () => {
    const imports = [importRecord('day', 'day'), importRecord('week', 'week')]
    const observations = [
      ...dayWithHours('day', '2026-11-01', 10),
      ...dayWithHours('day', '2026-11-02', 12),
      daily('week', '2026-11-01', 10, 'week'),
      daily('week', '2026-11-02', 12, 'week'),
      daily('week', '2026-11-03', 8, 'week'),
    ]
    const { buckets } = buildDayBuckets(observations, imports, SETTINGS)
    const [summary] = buildPeriodSummaries(buckets, 'month', SETTINGS)
    expect(summary.days).toBe(3)
    expect(summary.daysComparable).toBe(2)
    expect(summary.realKwh).toBeCloseTo(22)
    expect(summary.totalizedKwh).toBeCloseTo(22)
    expect(summary.totalizedFullKwh).toBeCloseTo(30)
  })
})

describe('tolerancias y coste', () => {
  it('usa la mayor entre kWh y porcentaje', () => {
    expect(toleranceFor(10, SETTINGS)).toBeCloseTo(0.1)
    expect(toleranceFor(1, SETTINGS)).toBeCloseTo(0.05)
  })

  it('estima energía, término fijo e impuestos', () => {
    const cost = estimateCost({ kwh: 10, p1: 2, p2: 3, p3: 5 }, SETTINGS, 1)
    expect(cost?.energy).toBeCloseTo(2 * 0.2 + 3 * 0.15 + 5 * 0.1)
    expect(cost?.fixed).toBeCloseTo(0.5)
    expect(cost?.taxes).toBeCloseTo(((cost?.energy ?? 0) + 0.5) * 0.21)
    expect(cost?.total).toBeCloseTo((cost?.energy ?? 0) + 0.5 + (cost?.taxes ?? 0))
  })

  it('devuelve null si no hay desglose P1/P2/P3', () => {
    expect(estimateCost({ kwh: 10, p1: null, p2: null, p3: null }, SETTINGS, 1)).toBeNull()
  })
})
