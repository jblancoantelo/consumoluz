// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, ChevronsDownUp, ChevronsUpDown, Columns3 } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { formatKwh, formatPct, longDate } from '../lib/charts'
import { statusLabel } from '../lib/analytics'
import type { DayBucket, DayStatus } from '../types'
import { Badge, cn } from './ui'

type ColumnKey =
  | 'date'
  | 'real'
  | 'estimated'
  | 'totalized'
  | 'diff'
  | 'diffPct'
  | 'status'
  | 'sources'
  | 'hours'

const COLUMNS: { key: ColumnKey; label: string; locked?: boolean }[] = [
  { key: 'date', label: 'Fecha', locked: true },
  { key: 'real', label: 'Real' },
  { key: 'estimated', label: 'Estimado' },
  { key: 'totalized', label: 'Totalizado' },
  { key: 'diff', label: 'Δ kWh' },
  { key: 'diffPct', label: 'Δ %' },
  { key: 'status', label: 'Estado' },
  { key: 'sources', label: 'Fuente' },
  { key: 'hours', label: 'Horas' },
]

const DEFAULT_VISIBLE: ColumnKey[] = [
  'date',
  'real',
  'estimated',
  'totalized',
  'diff',
  'diffPct',
  'status',
]

const STORAGE_KEY = 'consumoluz:comparison-columns'

function loadVisible(): Set<ColumnKey> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set(DEFAULT_VISIBLE)
    const parsed = JSON.parse(raw) as ColumnKey[]
    return new Set(parsed.filter((key) => COLUMNS.some((column) => column.key === key)))
  } catch {
    return new Set(DEFAULT_VISIBLE)
  }
}

function statusVariant(status: DayStatus) {
  if (status === 'ok') return 'success' as const
  if (status === 'deviation') return 'danger' as const
  if (status === 'totalized-conflict' || status === 'real-conflict') return 'warning' as const
  if (status === 'partial') return 'info' as const
  return 'muted' as const
}

/** «2026-03» → «Marzo 2026» */
function monthLabel(monthKey: string): string {
  const label = format(parseISO(`${monthKey}-01`), 'MMMM yyyy', { locale: es })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

interface MonthGroup {
  key: string
  label: string
  buckets: DayBucket[]
  comparableDays: number
  realKwh: number
  totalizedKwh: number
  diffKwh: number
  exceeds: boolean
}

function buildMonthGroups(buckets: DayBucket[]): MonthGroup[] {
  const groups = new Map<string, DayBucket[]>()
  for (const bucket of buckets) {
    const key = bucket.date.slice(0, 7)
    const list = groups.get(key)
    if (list) list.push(bucket)
    else groups.set(key, [bucket])
  }
  return [...groups.entries()].map(([key, items]) => {
    const comparable = items.filter((bucket) => bucket.real && bucket.totalized)
    const realKwh = comparable.reduce((acc, bucket) => acc + (bucket.real?.kwh ?? 0), 0)
    const totalizedKwh = comparable.reduce((acc, bucket) => acc + (bucket.totalized?.kwh ?? 0), 0)
    return {
      key,
      label: monthLabel(key),
      buckets: items,
      comparableDays: comparable.length,
      realKwh,
      totalizedKwh,
      diffKwh: realKwh - totalizedKwh,
      exceeds: comparable.some((bucket) => bucket.comparison?.exceeds),
    }
  })
}

export function ComparisonTable({
  buckets,
  maxHeight = 'max-h-[520px]',
  groupByMonth: collapsible = false,
}: {
  buckets: DayBucket[]
  maxHeight?: string
  /** Agrupa los días por mes natural en secciones plegables (plegadas por defecto). */
  groupByMonth?: boolean
}) {
  const [visible, setVisible] = useState<Set<ColumnKey>>(loadVisible)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...visible]))
  }, [visible])

  const toggle = (key: ColumnKey) => {
    setVisible((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const toggleGroup = (key: string) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const groups = useMemo(() => (collapsible ? buildMonthGroups(buckets) : null), [buckets, collapsible])
  const allExpanded = groups != null && groups.length > 0 && groups.every((group) => expanded.has(group.key))

  const columns = COLUMNS.filter((column) => visible.has(column.key))

  const toggleAll = () => {
    if (!groups) return
    setExpanded(allExpanded ? new Set() : new Set(groups.map((group) => group.key)))
  }

  const renderRow = (bucket: DayBucket) => (
    <tr key={`${bucket.cups}-${bucket.date}`} className="border-t border-border/70 hover:bg-panel-2/50">
      {visible.has('date') ? (
        <td className="whitespace-nowrap px-3 py-2 text-text">
          {longDate(bucket.date)}
          {bucket.partial ? (
            <span className="ml-1 text-[10px] text-warning" title="Alguna fuente es parcial">
              parcial
            </span>
          ) : null}
        </td>
      ) : null}
      {visible.has('real') ? (
        <td className="num whitespace-nowrap px-3 py-2 text-real">
          {formatKwh(bucket.real?.kwh ?? null)}
          {bucket.hasHourly ? (
            <span className="ml-1 text-[10px] text-muted">({bucket.hours}h)</span>
          ) : null}
        </td>
      ) : null}
      {visible.has('estimated') ? (
        <td className="num whitespace-nowrap px-3 py-2 text-estimated">
          {formatKwh(bucket.estimated?.kwh ?? null)}
        </td>
      ) : null}
      {visible.has('totalized') ? (
        <td className="num whitespace-nowrap px-3 py-2 text-text">
          {formatKwh(bucket.totalized?.kwh ?? null)}
          {bucket.totalizedMethod ? (
            <span className="ml-1 text-[10px] text-muted">
              {bucket.totalizedMethod === 'real' ? 'real' : 'est.'}
            </span>
          ) : null}
        </td>
      ) : null}
      {visible.has('diff') ? (
        <td
          className={cn(
            'num whitespace-nowrap px-3 py-2',
            bucket.comparison?.exceeds ? 'text-danger' : 'text-muted',
          )}
        >
          {bucket.comparison ? formatKwh(bucket.comparison.diffKwh) : '—'}
        </td>
      ) : null}
      {visible.has('diffPct') ? (
        <td
          className={cn(
            'num whitespace-nowrap px-3 py-2',
            bucket.comparison?.exceeds ? 'text-danger' : 'text-muted',
          )}
        >
          {bucket.comparison ? formatPct(bucket.comparison.diffPct) : '—'}
        </td>
      ) : null}
      {visible.has('status') ? (
        <td className="whitespace-nowrap px-3 py-2">
          <Badge variant={statusVariant(bucket.status)}>
            {bucket.totalizedConflict ? 'Conflicto totalizados' : statusLabel(bucket.status)}
          </Badge>
        </td>
      ) : null}
      {visible.has('sources') ? (
        <td className="max-w-[260px] truncate px-3 py-2 text-[11px] text-muted">
          <span title={bucket.sources.map((source) => source.fileName).join('\n')}>
            {bucket.sources.map((source) => source.fileName).join(', ') || '—'}
          </span>
        </td>
      ) : null}
      {visible.has('hours') ? (
        <td className="num whitespace-nowrap px-3 py-2 text-muted">
          {bucket.hasHourly ? `${bucket.hours}/24` : '—'}
        </td>
      ) : null}
    </tr>
  )

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-end gap-2">
        {groups ? (
          <button
            type="button"
            onClick={toggleAll}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-panel-2 px-2.5 text-xs font-medium text-text transition hover:bg-panel-3"
          >
            {allExpanded ? (
              <>
                <ChevronsDownUp className="h-3.5 w-3.5" /> Plegar todo
              </>
            ) : (
              <>
                <ChevronsUpDown className="h-3.5 w-3.5" /> Desplegar todo
              </>
            )}
          </button>
        ) : null}
        <details className="relative">
          <summary className="inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-lg border border-border bg-panel-2 px-2.5 text-xs font-medium text-text transition hover:bg-panel-3">
            <Columns3 className="h-3.5 w-3.5" /> Columnas
          </summary>
          <div className="absolute right-0 z-20 mt-1 w-48 rounded-xl border border-border bg-panel p-2 shadow-xl">
            {COLUMNS.map((column) => (
              <label
                key={column.key}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-panel-2',
                  column.locked ? 'cursor-not-allowed opacity-60' : '',
                )}
              >
                <input
                  type="checkbox"
                  checked={visible.has(column.key)}
                  disabled={column.locked}
                  onChange={() => toggle(column.key)}
                  className="accent-[var(--accent)]"
                />
                {column.label}
              </label>
            ))}
          </div>
        </details>
      </div>

      <div className={cn('scrollbar-thin overflow-auto rounded-xl border border-border', maxHeight)}>
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-panel-2 text-[11px] uppercase tracking-wide text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="whitespace-nowrap px-3 py-2 font-medium">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          {groups ? (
            groups.map((group) => {
              const open = expanded.has(group.key)
              return (
                <tbody key={group.key} className="border-t border-border">
                  <tr className="bg-panel-2/60 hover:bg-panel-2">
                    <td colSpan={columns.length} className="px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.key)}
                        aria-expanded={open}
                        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-1 py-1 text-left transition hover:bg-panel-3/60"
                      >
                        <ChevronRight
                          className={cn(
                            'h-4 w-4 shrink-0 text-muted transition-transform',
                            open ? 'rotate-90' : '',
                          )}
                        />
                        <span className="text-xs font-semibold capitalize text-text">{group.label}</span>
                        <span className="text-[11px] text-muted">{group.buckets.length} días</span>
                        <span className="num text-[11px] text-real">
                          Real {formatKwh(group.realKwh)}
                        </span>
                        <span className="num text-[11px] text-estimated">
                          Totalizado {formatKwh(group.totalizedKwh)}
                        </span>
                        <span
                          className={cn(
                            'num text-[11px]',
                            group.exceeds ? 'text-danger' : 'text-muted',
                          )}
                        >
                          Δ {formatKwh(group.diffKwh)}
                        </span>
                        {group.comparableDays < group.buckets.length ? (
                          <span className="text-[10px] text-muted-2">
                            {group.comparableDays} comparables
                          </span>
                        ) : null}
                      </button>
                    </td>
                  </tr>
                  {open ? group.buckets.map(renderRow) : null}
                </tbody>
              )
            })
          ) : (
            <tbody>{buckets.map(renderRow)}</tbody>
          )}
          {buckets.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center text-muted">
                  No hay días en el rango seleccionado.
                </td>
              </tr>
            </tbody>
          ) : null}
        </table>
      </div>
    </div>
  )
}
