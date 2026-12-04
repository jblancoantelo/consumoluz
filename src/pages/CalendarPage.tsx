// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo, useState } from 'react'
import { CalendarDays, CalendarRange, MousePointerClick } from 'lucide-react'
import { ChartCard } from '../components/ChartCard'
import { Badge, Card, CardHeader, EmptyState, StatCard } from '../components/ui'
import { useData } from '../hooks/useData'
import { findGaps, hourRangeLabel, statusLabel } from '../lib/analytics'
import { plural } from '../lib/text'
import {
  CHART_COLORS,
  axisCommon,
  chartTheme,
  formatKwh,
  formatPct,
  longDate,
  shortDate,
  tooltipCommon,
  useIsDark,
} from '../lib/charts'
import { useAppStore } from '../store/useAppStore'

const HOURS = Array.from({ length: 24 }, (_, index) => index + 1)
const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const DAY_NAMES = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá']

function primaryValue(bucket: { real: { kwh: number | null } | null; totalized: { kwh: number | null } | null }) {
  return bucket.real?.kwh ?? bucket.totalized?.kwh ?? null
}

export function CalendarPage() {
  const { buckets, hourly, periodsMonth, coverage } = useData()
  const settings = useAppStore((state) => state.settings)
  const dark = useIsDark()
  const theme = chartTheme(dark)
  const [selected, setSelected] = useState<string | null>(null)

  const dailyData = useMemo(
    () =>
      buckets
        .map((bucket) => [bucket.date, primaryValue(bucket)] as [string, number | null])
        .filter((entry): entry is [string, number] => entry[1] != null),
    [buckets],
  )
  const values = dailyData.map((entry) => entry[1])
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 1
  const average = values.length ? values.reduce((acc, value) => acc + value, 0) / values.length : 0
  const firstDate = buckets[0]?.date
  const lastDate = buckets[buckets.length - 1]?.date
  const gaps = useMemo(() => findGaps(buckets), [buckets])

  const selectedBucket = useMemo(
    () => buckets.find((bucket) => bucket.date === selected) ?? null,
    [buckets, selected],
  )

  const calendarOption = useMemo(() => {
    if (!firstDate || !lastDate) return {}
    return {
      tooltip: {
        ...tooltipCommon(theme),
        formatter: (params: unknown) => {
          const item = (params as { data?: [string, number] }).data
          if (!item) return ''
          return `<strong>${longDate(item[0])}</strong><br/>${item[1].toFixed(2)} kWh`
        },
      },
      visualMap: {
        min,
        max: max || 1,
        calculable: true,
        orient: 'horizontal' as const,
        left: 'center',
        bottom: 0,
        textStyle: { color: theme.text, fontSize: 10 },
        inRange: { color: ['#0f172a', '#1d4ed8', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444'] },
      },
      calendar: {
        top: 42,
        left: 40,
        right: 20,
        bottom: 40,
        range: [firstDate, lastDate],
        cellSize: ['auto', 17] as (number | 'auto')[],
        splitLine: { show: false },
        itemStyle: {
          color: 'transparent',
          borderWidth: 1,
          borderColor: theme.dark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)',
        },
        dayLabel: { color: theme.text, fontSize: 10, nameMap: DAY_NAMES },
        monthLabel: { color: theme.textStrong, fontSize: 11, nameMap: MONTH_NAMES },
        yearLabel: { show: false },
      },
      series: [
        {
          name: 'Consumo diario',
          type: 'heatmap' as const,
          coordinateSystem: 'calendar' as const,
          data: dailyData,
          itemStyle: { borderColor: theme.dark ? '#070b14' : '#ffffff', borderWidth: 1 },
        },
      ],
    }
  }, [dailyData, firstDate, lastDate, max, min, theme])

  const hourDates = useMemo(
    () => [...new Set(hourly.map((observation) => observation.date))].sort(),
    [hourly],
  )
  const dateIndex = useMemo(() => new Map(hourDates.map((date, index) => [date, index])), [hourDates])
  const hourData = useMemo(
    () =>
      hourly
        .filter((observation) => observation.hour != null && observation.kwh != null)
        .map((observation) => [
          dateIndex.get(observation.date) ?? 0,
          (observation.hour as number) - 1,
          observation.kwh as number,
        ]),
    [hourly, dateIndex],
  )
  const hourValues = hourData.map((item) => item[2])
  const hourMax = hourValues.length ? Math.max(...hourValues) : 1

  const hourOption = useMemo(
    () => ({
      tooltip: {
        ...tooltipCommon(theme),
        formatter: (params: unknown) => {
          const item = (params as { data?: [number, number, number] }).data
          if (!item) return ''
          return `${shortDate(hourDates[item[0]] ?? '')} · ${hourRangeLabel(item[1] + 1)}<br/><strong>${item[2].toFixed(3)} kWh</strong>`
        },
      },
      grid: { left: 8, right: 18, top: 12, bottom: 56, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: hourDates.map(shortDate),
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'category' as const,
        data: HOURS.map((hour) => `${hour}`),
        ...axisCommon(theme),
      },
      visualMap: {
        min: 0,
        max: hourMax || 1,
        calculable: true,
        orient: 'horizontal' as const,
        left: 'center',
        bottom: 0,
        textStyle: { color: theme.text, fontSize: 10 },
        inRange: { color: ['#0f172a', '#1d4ed8', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444'] },
      },
      dataZoom: [
        { type: 'inside' as const, xAxisIndex: 0 },
        {
          type: 'slider' as const,
          xAxisIndex: 0,
          height: 14,
          bottom: 22,
          borderColor: 'transparent',
          fillerColor: 'rgba(129,140,248,0.18)',
          textStyle: { color: theme.text, fontSize: 9 },
        },
      ],
      series: [
        {
          name: 'Consumo',
          type: 'heatmap' as const,
          data: hourData,
          itemStyle: { borderColor: theme.dark ? '#070b14' : '#ffffff', borderWidth: 1 },
        },
      ],
    }),
    [hourData, hourDates, hourMax, theme],
  )

  const onEvents = useMemo(
    () => ({
      click: (params: unknown) => {
        const item = (params as { data?: [string, number] }).data
        if (item?.[0]) setSelected(item[0])
      },
    }),
    [],
  )

  if (buckets.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDays className="h-6 w-6" />}
        title="Calendario vacío"
        description="Cuando importes datos verás un mapa de calor por día y otro por hora, con los huecos marcados."
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Rango de datos"
          value={firstDate ? `${shortDate(firstDate)} – ${shortDate(lastDate ?? firstDate)}` : '—'}
          hint={`${coverage.days} días`}
          icon={<CalendarRange className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="Media diaria"
          value={formatKwh(average)}
          hint={`Mínimo ${formatKwh(min)} · máximo ${formatKwh(max)}`}
          icon={<CalendarDays className="h-4 w-4" />}
          tone="real"
        />
        <StatCard
          label="Días con real"
          value={`${coverage.daysWithReal}`}
          hint={`de ${coverage.days} días · ${coverage.hourlyDays} con detalle horario`}
          icon={<MousePointerClick className="h-4 w-4" />}
          tone="info"
        />
        <StatCard
          label="Huecos"
          value={`${gaps.length}`}
          hint={gaps.length ? `${gaps.reduce((acc, gap) => acc + gap.days, 0)} días sin datos` : 'Sin huecos'}
          icon={<CalendarDays className="h-4 w-4" />}
          tone={gaps.length ? 'danger' : 'estimated'}
        />
      </div>

      <ChartCard
        title="Calendario de consumo diario"
        subtitle="Haz clic en un día para ver su detalle"
        option={calendarOption}
        height={340}
        footer={<span>El color representa el consumo del cálculo principal (real si existe; si no, totalizado).</span>}
      />

      <ChartCard
        title="Mapa de calor día × hora"
        subtitle="Solo días con detalle horario"
        option={hourOption}
        height={400}
        footer={<span>Los días sin horas aparecen sin columnas: son los huecos del calendario.</span>}
      />

      {selectedBucket ? (
        <Card className="border-accent/30">
          <CardHeader
            title={`Detalle de ${longDate(selectedBucket.date)}`}
            subtitle={selectedBucket.cups}
            actions={
              <div className="flex items-center gap-2">
                <Badge variant={selectedBucket.status === 'ok' ? 'success' : selectedBucket.status === 'deviation' ? 'danger' : 'warning'}>
                  {statusLabel(selectedBucket.status)}
                </Badge>
                <button
                  type="button"
                  className="text-[11px] text-muted hover:text-text"
                  onClick={() => setSelected(null)}
                >
                  Cerrar
                </button>
              </div>
            }
          />
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Real', selectedBucket.real?.kwh ?? null],
              ['Estimado', selectedBucket.estimated?.kwh ?? null],
              ['Totalizado', selectedBucket.totalized?.kwh ?? null],
              ['Diferencia', selectedBucket.comparison?.diffKwh ?? null],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border border-border bg-panel-2/60 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
                <p className="num mt-1 text-sm font-semibold text-text">{formatKwh(value as number | null)}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border px-4 py-3 text-[11px] text-muted">
            <p>
              P1: {formatKwh(selectedBucket.real?.p1 ?? selectedBucket.totalized?.p1 ?? null)} · P2:{' '}
              {formatKwh(selectedBucket.real?.p2 ?? selectedBucket.totalized?.p2 ?? null)} · P3:{' '}
              {formatKwh(selectedBucket.real?.p3 ?? selectedBucket.totalized?.p3 ?? null)}
              {selectedBucket.comparison ? ` · Δ ${formatPct(selectedBucket.comparison.diffPct)}` : ''}
            </p>
            <p className="mt-1">
              Fuentes: {selectedBucket.sources.map((source) => source.fileName).join(', ') || '—'}
            </p>
          </div>
        </Card>
      ) : null}

      {gaps.length > 0 ? (
        <Card className="border-warning/25">
          <CardHeader
            title="Huecos del calendario"
            subtitle="Días sin ninguna observación"
            actions={<Badge variant="warning">{gaps.length} tramos</Badge>}
          />
          <div className="flex flex-wrap gap-2 p-4">
            {gaps.map((gap) => (
              <Badge key={`${gap.from}-${gap.to}`} variant="warning">
                {gap.from} → {gap.to} · {plural(gap.days, 'día', 'días')}
              </Badge>
            ))}
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title="Resumen por mes"
          subtitle="Totales del cálculo principal"
          actions={<Badge variant="muted">{periodsMonth.length} meses</Badge>}
        />
        <div className="scrollbar-thin overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead className="bg-panel-2 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Mes</th>
                <th className="px-3 py-2 font-medium">Días</th>
                <th className="px-3 py-2 font-medium">Con real</th>
                <th className="px-3 py-2 font-medium">Comparables</th>
                <th className="px-3 py-2 font-medium">Real</th>
                <th className="px-3 py-2 font-medium">Totalizado completo</th>
                <th className="px-3 py-2 font-medium">Δ</th>
              </tr>
            </thead>
            <tbody>
              {periodsMonth.map((item) => (
                <tr key={item.key} className="border-t border-border/70 hover:bg-panel-2/50">
                  <td className="whitespace-nowrap px-3 py-2 capitalize text-text">{item.label}</td>
                  <td className="num px-3 py-2 text-muted">{item.days}</td>
                  <td className="num px-3 py-2 text-muted">{item.daysWithReal}</td>
                  <td className="num px-3 py-2 text-muted">{item.daysComparable}</td>
                  <td className="num px-3 py-2 text-real">{formatKwh(item.realKwh)}</td>
                  <td className="num px-3 py-2 text-estimated">{formatKwh(item.totalizedFullKwh)}</td>
                  <td className={`num px-3 py-2 ${item.exceeds ? 'text-danger' : 'text-muted'}`}>
                    {formatPct(item.diffPct)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
