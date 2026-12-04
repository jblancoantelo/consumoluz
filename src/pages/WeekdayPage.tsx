// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo } from 'react'
import { CalendarDays, CalendarRange, Sun, TrendingDown, TrendingUp } from 'lucide-react'
import { getDay, parseISO } from 'date-fns'
import { ChartCard } from '../components/ChartCard'
import { Badge, Card, CardHeader, EmptyState, StatCard } from '../components/ui'
import { useData } from '../hooks/useData'
import { aggregateByWeekday, boxplotData } from '../lib/analytics'
import {
  CHART_COLORS,
  axisCommon,
  chartTheme,
  formatKwh,
  formatPct,
  kwhTooltipFormatter,
  tooltipCommon,
  useIsDark,
} from '../lib/charts'
import { useAppStore } from '../store/useAppStore'

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
const WEEKDAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const WEEKDAY_LONG = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const HOURS = Array.from({ length: 24 }, (_, index) => index + 1)

function primary(bucket: { real: { kwh: number | null } | null; totalized: { kwh: number | null } | null }) {
  return bucket.real?.kwh ?? bucket.totalized?.kwh ?? null
}

export function WeekdayPage() {
  const { buckets, hourly } = useData()
  const settings = useAppStore((state) => state.settings)
  const dark = useIsDark()
  const theme = chartTheme(dark)

  const weekdays = useMemo(() => aggregateByWeekday(buckets), [buckets])
  const byWeekday = useMemo(
    () => new Map(weekdays.map((item) => [item.weekday, item])),
    [weekdays],
  )

  const valuesByWeekday = useMemo(() => {
    const map = new Map<number, number[]>()
    for (const bucket of buckets) {
      const value = primary(bucket)
      if (value == null) continue
      const weekday = getDay(parseISO(bucket.date))
      const list = map.get(weekday)
      if (list) list.push(value)
      else map.set(weekday, [value])
    }
    return map
  }, [buckets])

  const ranking = useMemo(
    () => [...weekdays].sort((a, b) => b.average - a.average),
    [weekdays],
  )
  const highest = ranking[0] ?? null
  const lowest = ranking[ranking.length - 1] ?? null

  const weekend = useMemo(() => {
    const values = buckets
      .filter((bucket) => [0, 6].includes(getDay(parseISO(bucket.date))))
      .map(primary)
      .filter((value): value is number => value != null)
    return values.length ? values.reduce((acc, value) => acc + value, 0) / values.length : null
  }, [buckets])

  const weekdayAverage = useMemo(() => {
    const values = buckets
      .filter((bucket) => ![0, 6].includes(getDay(parseISO(bucket.date))))
      .map(primary)
      .filter((value): value is number => value != null)
    return values.length ? values.reduce((acc, value) => acc + value, 0) / values.length : null
  }, [buckets])

  const weekendRatio =
    weekend != null && weekdayAverage != null && weekdayAverage > 0
      ? (weekend / weekdayAverage - 1) * 100
      : null

  const barOption = useMemo(
    () => ({
      tooltip: {
        trigger: 'axis' as const,
        ...tooltipCommon(theme),
        valueFormatter: kwhTooltipFormatter,
      },
      grid: { left: 8, right: 14, top: 24, bottom: 30, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: WEEKDAY_ORDER.map((weekday) => WEEKDAY_LABELS[weekday]),
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      series: [
        {
          name: 'Media diaria',
          type: 'bar' as const,
          barMaxWidth: 38,
          data: WEEKDAY_ORDER.map((weekday) => {
            const item = byWeekday.get(weekday)
            const isWeekend = weekday === 0 || weekday === 6
            return {
              value: item?.average ?? null,
              itemStyle: {
                color: isWeekend ? CHART_COLORS.estimated : CHART_COLORS.accent,
                borderRadius: [5, 5, 0, 0] as [number, number, number, number],
              },
            }
          }),
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { color: theme.axis, type: 'dashed' as const },
            label: { color: theme.text, fontSize: 10, formatter: 'media global' },
            data: [{ yAxis: weekdays.length ? weekdays.reduce((acc, item) => acc + item.total, 0) / weekdays.reduce((acc, item) => acc + item.count, 0) : 0 }],
          },
        },
      ],
    }),
    [byWeekday, weekdays, theme],
  )

  const boxOption = useMemo(() => {
    const days = WEEKDAY_ORDER.filter((weekday) => (valuesByWeekday.get(weekday)?.length ?? 0) > 0)
    return {
      tooltip: { trigger: 'item' as const, ...tooltipCommon(theme) },
      grid: { left: 8, right: 14, top: 20, bottom: 30, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: days.map((weekday) => WEEKDAY_LABELS[weekday]),
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      series: [
        {
          name: 'Distribución diaria',
          type: 'boxplot' as const,
          data: days.map((weekday) => boxplotData(valuesByWeekday.get(weekday) ?? []) ?? []),
          itemStyle: { color: 'rgba(56,189,248,0.18)', borderColor: CHART_COLORS.info },
        },
      ],
    }
  }, [valuesByWeekday, theme])

  const heatmapOption = useMemo(() => {
    const cells = new Map<string, { total: number; count: number }>()
    for (const observation of hourly) {
      if (observation.hour == null || observation.kwh == null) continue
      const weekday = getDay(parseISO(observation.date))
      const key = `${weekday}|${observation.hour}`
      const cell = cells.get(key)
      if (cell) {
        cell.total += observation.kwh
        cell.count += 1
      } else {
        cells.set(key, { total: observation.kwh, count: 1 })
      }
    }
    const data: [number, number, number][] = []
    let max = 0
    for (const [key, cell] of cells) {
      const [weekday, hour] = key.split('|').map(Number)
      const value = cell.total / cell.count
      max = Math.max(max, value)
      data.push([hour - 1, WEEKDAY_ORDER.indexOf(weekday), Number(value.toFixed(3))])
    }
    return {
      tooltip: {
        ...tooltipCommon(theme),
        formatter: (params: unknown) => {
          const item = (params as { data?: [number, number, number] }).data
          if (!item) return ''
          return `${WEEKDAY_LONG[WEEKDAY_ORDER[item[1]]]} · ${item[0] + 1}:00<br/><strong>${item[2].toFixed(3)} kWh</strong> de media`
        },
      },
      grid: { left: 8, right: 18, top: 12, bottom: 52, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: HOURS.map((hour) => `${hour}`),
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'category' as const,
        data: WEEKDAY_ORDER.map((weekday) => WEEKDAY_LABELS[weekday]),
        ...axisCommon(theme),
      },
      visualMap: {
        min: 0,
        max: max || 1,
        calculable: true,
        orient: 'horizontal' as const,
        left: 'center',
        bottom: 0,
        textStyle: { color: theme.text, fontSize: 10 },
        inRange: { color: ['#0f172a', '#1d4ed8', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444'] },
      },
      series: [
        {
          name: 'Media',
          type: 'heatmap' as const,
          data,
          itemStyle: { borderColor: theme.dark ? '#070b14' : '#ffffff', borderWidth: 1 },
        },
      ],
    }
  }, [hourly, theme])

  if (buckets.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDays className="h-6 w-6" />}
        title="Sin días que analizar"
        description="Importa ficheros de semana, mes o día para comparar el consumo entre los días de la semana."
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Día más alto"
          value={highest ? highest.label : '—'}
          hint={highest ? `${formatKwh(highest.average)} de media · ${highest.count} días` : 'Sin datos'}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="danger"
        />
        <StatCard
          label="Día más bajo"
          value={lowest ? lowest.label : '—'}
          hint={lowest ? `${formatKwh(lowest.average)} de media · ${lowest.count} días` : 'Sin datos'}
          icon={<TrendingDown className="h-4 w-4" />}
          tone="real"
        />
        <StatCard
          label="Fin de semana"
          value={weekend == null ? '—' : formatKwh(weekend)}
          hint="Media por día (sábado y domingo)"
          icon={<Sun className="h-4 w-4" />}
          tone="estimated"
        />
        <StatCard
          label="Finde vs laborables"
          value={weekendRatio == null ? '—' : formatPct(weekendRatio)}
          hint={weekdayAverage == null ? 'Sin datos' : `Laborables: ${formatKwh(weekdayAverage)}`}
          icon={<CalendarRange className="h-4 w-4" />}
          tone={weekendRatio != null && weekendRatio > 20 ? 'danger' : 'info'}
        />
      </div>

      <ChartCard
        title="Consumo medio por día de la semana"
        subtitle="Los fines de semana se destacan en ámbar"
        option={barOption}
        height={300}
        footer={
          <span>
            Solo se usan días con algún valor. La línea discontinua es la media global del periodo.
          </span>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Distribución por día"
          subtitle="Dispersión de los valores diarios"
          option={boxOption}
          height={300}
        />
        <ChartCard
          title="Día de la semana × hora"
          subtitle="Media horaria por día de la semana"
          option={heatmapOption}
          height={300}
        />
      </div>

      <Card>
        <CardHeader
          title="Resumen semanal"
          subtitle="Agregados por día de la semana"
          actions={<Badge variant="muted">{settings.decimals} decimales</Badge>}
        />
        <div className="scrollbar-thin overflow-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-xs">
            <thead className="bg-panel-2 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Día</th>
                <th className="px-3 py-2 font-medium">Días</th>
                <th className="px-3 py-2 font-medium">Media</th>
                <th className="px-3 py-2 font-medium">Mínimo</th>
                <th className="px-3 py-2 font-medium">Máximo</th>
                <th className="px-3 py-2 font-medium">Total</th>
                <th className="px-3 py-2 font-medium">Peso</th>
              </tr>
            </thead>
            <tbody>
              {WEEKDAY_ORDER.map((weekday) => {
                const item = byWeekday.get(weekday)
                const totalAll = weekdays.reduce((acc, entry) => acc + entry.total, 0)
                const share = item && totalAll > 0 ? (item.total / totalAll) * 100 : 0
                return (
                  <tr key={weekday} className="border-t border-border/70 hover:bg-panel-2/50">
                    <td className="px-3 py-2 font-medium text-text">
                      {WEEKDAY_LONG[weekday]}
                      {weekday === 0 || weekday === 6 ? (
                        <span className="ml-1 text-[10px] text-estimated">finde</span>
                      ) : null}
                    </td>
                    <td className="num px-3 py-2 text-muted">{item?.count ?? 0}</td>
                    <td className="num px-3 py-2 text-text">{formatKwh(item?.average ?? null, settings.decimals)}</td>
                    <td className="num px-3 py-2 text-muted">{formatKwh(item?.min ?? null, settings.decimals)}</td>
                    <td className="num px-3 py-2 text-muted">{formatKwh(item?.max ?? null, settings.decimals)}</td>
                    <td className="num px-3 py-2 text-muted">{formatKwh(item?.total ?? null, settings.decimals)}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-panel-3">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
                        </div>
                        <span className="num text-[11px] text-muted">{share.toFixed(1)} %</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
