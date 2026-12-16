// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import {
  buildDayBuckets,
  buildPeriodSummaries,
  filterObservations,
  getCoverage,
} from '../lib/analytics'
import { quickRangeDates } from '../lib/dates'
import { useAppStore } from '../store/useAppStore'
import type { DayBucket, ImportRecord, Observation, PeriodSummary } from '../types'

export interface DataResult {
  imports: ImportRecord[]
  observations: Observation[]
  allBuckets: DayBucket[]
  buckets: DayBucket[]
  hourly: Observation[]
  periodsMonth: PeriodSummary[]
  periodsWeek: PeriodSummary[]
  coverage: ReturnType<typeof getCoverage>
  loading: boolean
}

export function useData(): DataResult {
  const settings = useAppStore((state) => state.settings)
  const filters = useAppStore((state) => state.filters)
  const imports = useLiveQuery(() => db.imports.orderBy('importedAt').reverse().toArray(), [], [])
  const observations = useLiveQuery(() => db.observations.toArray(), [], [])

  const loading = imports === undefined || observations === undefined
  const safeImports = imports ?? []
  const safeObservations = observations ?? []

  const allBuckets = useMemo(
    () => buildDayBuckets(safeObservations, safeImports, settings).buckets,
    [safeObservations, safeImports, settings],
  )

  // El rango rápido se resuelve contra la fecha más reciente con datos y se
  // traduce a `from`/`to` antes de filtrar; así no pisa los rangos manuales.
  const latestDate = useMemo(
    () => allBuckets.reduce((latest, bucket) => (bucket.date > latest ? bucket.date : latest), ''),
    [allBuckets],
  )
  const effectiveFilters = useMemo(() => {
    if (!filters.quickRange) return filters
    const dates = quickRangeDates(latestDate, filters.quickRange)
    return dates ? { ...filters, ...dates } : filters
  }, [filters, latestDate])

  // Filtramos las observaciones ANTES de consolidar los días: así cada día se
  // calcula solo con el rango elegido, sin mezclar el resto de fechas.
  const filteredObservations = useMemo(
    () => filterObservations(safeObservations, effectiveFilters),
    [safeObservations, effectiveFilters],
  )

  const { buckets, hourly } = useMemo(
    () => buildDayBuckets(filteredObservations, safeImports, settings),
    [filteredObservations, safeImports, settings],
  )

  const periodsMonth = useMemo(
    () => buildPeriodSummaries(buckets, 'month', settings),
    [buckets, settings],
  )
  const periodsWeek = useMemo(
    () => buildPeriodSummaries(buckets, 'week', settings),
    [buckets, settings],
  )
  const coverage = useMemo(() => getCoverage(buckets), [buckets])

  return {
    imports: safeImports,
    observations: safeObservations,
    allBuckets,
    buckets,
    hourly,
    periodsMonth,
    periodsWeek,
    coverage,
    loading,
  }
}
