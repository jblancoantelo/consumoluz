// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo } from 'react'
import { Clock3, Flame, Moon, Timer } from 'lucide-react'
import { ChartCard } from '../components/ChartCard'
import { Badge, Card, CardHeader, EmptyState, StatCard, Tabs } from '../components/ui'
import { useData } from '../hooks/useData'
import { aggregateByHour, boxplotData, hourRangeLabel } from '../lib/analytics'
import {
  CHART_COLORS,
  axisCommon,
  chartTheme,
  formatKwh,
  formatPct,
  kwhTooltipFormatter,
  legendCommon,
  shortDate,
  tooltipCommon,
  useIsDark,
  zoomCommon,
} from '../lib/charts'
import { useAppStore } from '../store/useAppStore'

const HOURS = Array.from({ length: 24 }, (_, index) => index + 1)

export function HourlyPage() {
  const { hourly, buckets } = useData()
  const settings = useAppStore((state) => state.settings)
  const dark = useIsDark()
  const theme = chartTheme(dark)

  const aggregates = useMemo(() => aggregateByHour(hourly), [hourly])
  const byHour = useMemo(
    () => new Map(aggregates.map((item) => [item.hour, item])),
    [aggregates],
  )
  const total = useMemo(() => aggregates.reduce((acc, item) => acc + item.total, 0), [aggregates])
  const peak = useMemo(
    () => [...aggregates].sort((a, b) => b.average - a.average)[0] ?? null,
    [aggregates],
  )
  const valley = useMemo(
    () => [...aggregates].sort((a, b) => a.average - b.average)[0] ?? null,
    [aggregates],
  )
  const night = useMemo(() => {
    const values = hourly.filter(
      (observation) => observation.hour != null && observation.hour >= 1 && observation.hour <= 6,
    )
    return values.reduce((acc, observation) => acc + (observation.kwh ?? 0), 0)
  }, [hourly])
  const nightShare = total > 0 ? (night / total) * 100 : 0
  const days = useMemo(() => new Set(hourly.map((observation) => observation.date)).size, [hourly])

  const valuesByHour = useMemo(() => {
    const map = new Map<number, number[]>()
    for (const observation of hourly) {
      if (observation.hour == null || observation.kwh == null) continue
      const list = map.get(observation.hour)
      if (list) list.push(observation.kwh)
      else map.set(observation.hour, [observation.kwh])
    }
    return map
  }, [hourly])

  const profileOption = useMemo(() => {
    const labels = HOURS.map((hour) => `${hour}`)
    return {
      tooltip: {
        trigger: 'axis' as const,
        ...tooltipCommon(theme),
        valueFormatter: kwhTooltipFormatter,
      },
      legend: { ...legendCommon(theme), data: ['Media', 'Mínimo', 'Máximo'] },
      grid: { left: 8, right: 14, top: 30, bottom: 32, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: labels,
        name: 'Hora',
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      series: [
        {
          name: 'Media',
          type: 'bar' as const,
          barMaxWidth: 22,
          data: HOURS.map((hour) => byHour.get(hour)?.average ?? null),
          itemStyle: {
            color: CHART_COLORS.accent,
            borderRadius: [4, 4, 0, 0] as [number, number, number, number],
          },
        },
        {
          name: 'Mínimo',
          type: 'line' as const,
          data: HOURS.map((hour) => byHour.get(hour)?.min ?? null),
          symbol: 'none' as const,
          color: CHART_COLORS.info,
          lineStyle: { width: 1.2, type: 'dashed' as const, color: CHART_COLORS.info },
          connectNulls: false,
        },
        {
          name: 'Máximo',
          type: 'line' as const,
          data: HOURS.map((hour) => byHour.get(hour)?.max ?? null),
          symbol: 'none' as const,
          color: CHART_COLORS.danger,
          lineStyle: { width: 1.2, type: 'dashed' as const, color: CHART_COLORS.danger },
          connectNulls: false,
        },
      ],
    }
  }, [byHour, peak, theme])

  const dates = useMemo(
    () => [...new Set(hourly.map((observation) => observation.date))].sort(),
    [hourly],
  )
  const dateIndex = useMemo(() => new Map(dates.map((date, index) => [date, index])), [dates])
  const heatmapData = useMemo(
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
  const heatValues = heatmapData.map((item) => item[2])
  const heatMin = heatValues.length ? Math.min(...heatValues) : 0
  const heatMax = heatValues.length ? Math.max(...heatValues) : 1

  const heatmapOption = useMemo(
    () => ({
      tooltip: {
        ...tooltipCommon(theme),
        formatter: (params: unknown) => {
          const data = (params as { data?: [number, number, number] }).data
          if (!data) return ''
          return `${shortDate(dates[data[0]] ?? '')} · ${hourRangeLabel(data[1] + 1)}<br/><strong>${data[2].toFixed(3)} kWh</strong>`
        },
      },
      grid: { left: 8, right: 18, top: 12, bottom: 56, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: dates.map(shortDate),
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, interval: 'auto' as const },
      },
      yAxis: {
        type: 'category' as const,
        data: HOURS.map((hour) => `${hour}`),
        ...axisCommon(theme),
        name: 'Hora',
      },
      visualMap: {
        min: heatMin,
        max: heatMax,
        calculable: true,
        orient: 'horizontal' as const,
        left: 'center',
        bottom: 0,
        textStyle: { color: theme.text, fontSize: 10 },
        inRange: { color: ['#1e293b', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444'] },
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
          data: heatmapData,
          itemStyle: { borderColor: theme.dark ? '#070b14' : '#ffffff', borderWidth: 1 },
          emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(0,0,0,.35)' } },
        },
      ],
    }),
    [dates, heatmapData, heatMin, heatMax, theme],
  )

  const boxOption = useMemo(() => {
    const boxHours = HOURS.filter((hour) => (valuesByHour.get(hour)?.length ?? 0) > 0)
    return {
      tooltip: {
        trigger: 'item' as const,
        ...tooltipCommon(theme),
      },
      grid: { left: 8, right: 14, top: 20, bottom: 32, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: boxHours.map((hour) => `${hour}`),
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      series: [
        {
          name: 'Distribución',
          type: 'boxplot' as const,
          data: boxHours.map((hour) => boxplotData(valuesByHour.get(hour) ?? []) ?? []),
          itemStyle: { color: 'rgba(129,140,248,0.25)', borderColor: CHART_COLORS.accent },
        },
      ],
    }
  }, [valuesByHour, theme])

  if (hourly.length === 0) {
    return (
      <EmptyState
        icon={<Clock3 className="h-6 w-6" />}
        title="Todavía no hay detalle horario"
        description="Los ficheros de día contienen 24 filas horarias. Importa alguno para ver el perfil por horas, el mapa de calor y la distribución."
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Consumo horario total"
          value={formatKwh(total)}
          hint={`${days} días · ${hourly.length} registros`}
          icon={<Timer className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="Hora punta"
          value={peak ? `Hora ${peak.hour}` : '—'}
          hint={peak ? `${hourRangeLabel(peak.hour)} · media ${formatKwh(peak.average)}` : 'Sin datos'}
          icon={<Flame className="h-4 w-4" />}
          tone="danger"
        />
        <StatCard
          label="Hora valle"
          value={valley ? `Hora ${valley.hour}` : '—'}
          hint={valley ? `${hourRangeLabel(valley.hour)} · media ${formatKwh(valley.average)}` : 'Sin datos'}
          icon={<Clock3 className="h-4 w-4" />}
          tone="real"
        />
        <StatCard
          label="Peso nocturno"
          value={formatPct(nightShare)}
          hint="Horas 1–6 sobre el total horario"
          icon={<Moon className="h-4 w-4" />}
          tone="info"
        />
      </div>

      <ChartCard
        title="Perfil horario medio"
        subtitle="Media, mínimo y máximo por hora del día"
        option={profileOption}
        height={320}
        footer={
          <span>
            La media se calcula solo con los días que tienen esa hora. {days} días con detalle
            horario en el rango seleccionado.
          </span>
        }
      />

      <ChartCard
        title="Mapa de calor día × hora"
        subtitle="Cada fila es una hora; cada columna, un día con datos"
        option={heatmapOption}
        height={420}
        footer={<span>Usa la rueda o el slider para hacer zoom en el eje de días.</span>}
      />

      <ChartCard
        title="Distribución por hora"
        subtitle="Caja y bigotes con mínimo, cuartiles y máximo"
        option={boxOption}
        height={300}
        footer={
          <span>
            Útil para ver la dispersión: una caja estrecha indica un consumo muy estable a esa hora.
          </span>
        }
      />

      <Card>
        <CardHeader
          title="Detalle por hora"
          subtitle="Agregados del rango seleccionado"
          actions={<Badge variant="muted">{aggregates.length} horas con datos</Badge>}
        />
        <div className="scrollbar-thin max-h-[420px] overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-panel-2 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Hora</th>
                <th className="px-3 py-2 font-medium">Intervalo</th>
                <th className="px-3 py-2 font-medium">Registros</th>
                <th className="px-3 py-2 font-medium">Media</th>
                <th className="px-3 py-2 font-medium">Mínimo</th>
                <th className="px-3 py-2 font-medium">Máximo</th>
                <th className="px-3 py-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {HOURS.map((hour) => {
                const item = byHour.get(hour)
                return (
                  <tr key={hour} className="border-t border-border/70 hover:bg-panel-2/50">
                    <td className="px-3 py-2 font-medium text-text">{hour}</td>
                    <td className="px-3 py-2 text-muted">{hourRangeLabel(hour)}</td>
                    <td className="num px-3 py-2 text-muted">{item?.count ?? 0}</td>
                    <td className="num px-3 py-2 text-text">{formatKwh(item?.average ?? null, settings.decimals)}</td>
                    <td className="num px-3 py-2 text-muted">{formatKwh(item?.min ?? null, settings.decimals)}</td>
                    <td className="num px-3 py-2 text-muted">{formatKwh(item?.max ?? null, settings.decimals)}</td>
                    <td className="num px-3 py-2 text-muted">{formatKwh(item?.total ?? null, settings.decimals)}</td>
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
