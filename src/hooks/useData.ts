import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { buildDayBuckets, buildPeriodSummaries, getCoverage } from '../lib/analytics'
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

  const { buckets: allBuckets, hourly: allHourly } = useMemo(
    () => buildDayBuckets(safeObservations, safeImports, settings),
    [safeObservations, safeImports, settings],
  )

  const buckets = useMemo(() => {
    return allBuckets.filter((bucket) => {
      if (filters.cups && bucket.cups !== filters.cups) return false
      if (filters.from && bucket.date < filters.from) return false
      if (filters.to && bucket.date > filters.to) return false
      return true
    })
  }, [allBuckets, filters.cups, filters.from, filters.to])

  const hourly = useMemo(() => {
    return allHourly.filter((observation) => {
      if (filters.cups && observation.cups !== filters.cups) return false
      if (filters.from && observation.date < filters.from) return false
      if (filters.to && observation.date > filters.to) return false
      return true
    })
  }, [allHourly, filters.cups, filters.from, filters.to])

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
