// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo, useState } from 'react'
import { Activity, Download, GitCompareArrows, TrendingUp } from 'lucide-react'
import { ChartCard } from '../components/ChartCard'
import { ComparisonTable } from '../components/ComparisonTable'
import { Badge, Button, Card, CardHeader, StatCard, Switch, Tabs } from '../components/ui'
import { useData } from '../hooks/useData'
import { dailyValues, movingAverage } from '../lib/analytics'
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

function sum(values: (number | null)[]): number {
  return values.reduce<number>((acc, value) => acc + (value ?? 0), 0)
}

export function EvolutionPage() {
  const { buckets, periodsMonth, coverage } = useData()
  const filters = useAppStore((state) => state.filters)
  const setFilters = useAppStore((state) => state.setFilters)
  const settings = useAppStore((state) => state.settings)
  const dark = useIsDark()
  const theme = chartTheme(dark)
  const [showAverage, setShowAverage] = useState(true)

  const values = useMemo(() => dailyValues(buckets), [buckets])
  const realTotal = sum(values.map((value) => value.real))
  const totalizedTotal = sum(values.map((value) => value.totalized))
  const comparable = values.filter((value) => value.real != null && value.totalized != null)
  const diff = comparable.reduce((acc, value) => acc + ((value.real ?? 0) - (value.totalized ?? 0)), 0)
  const diffPct = totalizedTotal ? (diff / totalizedTotal) * 100 : 0

  const showReal = filters.series !== 'totalized' && settings.showReal
  const showTotalized = filters.series !== 'real' && settings.showTotalized

  const evolutionOption = useMemo(() => {
    const dates = values.map((value) => shortDate(value.date))
    const averages = movingAverage(
      values.map((value) => value.primary),
      7,
    )
    return {
      tooltip: {
        trigger: 'axis' as const,
        ...tooltipCommon(theme),
        valueFormatter: kwhTooltipFormatter,
      },
      legend: { ...legendCommon(theme), data: ['Real', 'Totalizado', 'Media 7d'] },
      grid: { left: 8, right: 14, top: 30, bottom: 52, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: dates,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, interval: 'auto' as const },
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      dataZoom: zoomCommon(theme),
      series: [
        ...(showReal
          ? [
              {
                name: 'Real',
                type: 'line' as const,
                data: values.map((value) => value.real),
                smooth: true,
                symbol: 'none' as const,
                lineStyle: { width: 2.2, color: CHART_COLORS.real },
                areaStyle: { color: theme.area },
                connectNulls: false,
              },
            ]
          : []),
        ...(showTotalized
          ? [
              {
                name: 'Totalizado',
                type: 'line' as const,
                data: values.map((value) => value.totalized),
                smooth: true,
                symbol: 'none' as const,
                lineStyle: { width: 2, type: 'dashed' as const, color: CHART_COLORS.totalized },
                connectNulls: false,
              },
            ]
          : []),
        ...(showAverage
          ? [
              {
                name: 'Media 7d',
                type: 'line' as const,
                data: averages,
                smooth: true,
                symbol: 'none' as const,
                lineStyle: { width: 1.6, color: CHART_COLORS.accent },
                connectNulls: false,
              },
            ]
          : []),
      ],
    }
  }, [values, showReal, showTotalized, showAverage, theme])

  const diffOption = useMemo(() => {
    const dates = values.map((value) => shortDate(value.date))
    return {
      tooltip: {
        trigger: 'axis' as const,
        ...tooltipCommon(theme),
        valueFormatter: kwhTooltipFormatter,
      },
      grid: { left: 8, right: 14, top: 20, bottom: 52, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: dates,
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      dataZoom: zoomCommon(theme),
      series: [
        {
          name: 'Diferencia',
          type: 'bar' as const,
          barMaxWidth: 12,
          data: values.map((value) => ({
            value: value.diff,
            itemStyle: {
              color: (value.diff ?? 0) >= 0 ? CHART_COLORS.real : CHART_COLORS.danger,
              borderRadius: 3,
            },
          })),
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { color: theme.axis, type: 'solid' as const, width: 1 },
            data: [{ yAxis: 0 }],
          },
        },
      ],
    }
  }, [values, theme])

  const applyPreset = (days: number | 'all') => {
    if (days === 'all') {
      setFilters({ quickRange: '', from: '', to: '' })
      return
    }
    const last = buckets[buckets.length - 1]?.date
    if (!last) return
    const date = new Date(`${last}T12:00:00`)
    date.setDate(date.getDate() - (days - 1))
    setFilters({ quickRange: '', from: date.toISOString().slice(0, 10), to: last })
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total real"
          value={formatKwh(realTotal)}
          hint={`${coverage.daysWithReal} días con detalle horario`}
          icon={<Activity className="h-4 w-4" />}
          tone="real"
        />
        <StatCard
          label="Total totalizado"
          value={formatKwh(totalizedTotal)}
          hint={`${coverage.daysWithTotalized} días con total diario`}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="estimated"
        />
        <StatCard
          label="Diferencia comparable"
          value={formatKwh(diff)}
          hint={`${formatPct(diffPct)} sobre ${comparable.length} días comparables`}
          icon={<GitCompareArrows className="h-4 w-4" />}
          tone={Math.abs(diffPct) > settings.tolerancePct ? 'danger' : 'accent'}
        />
        <StatCard
          label="Meses"
          value={periodsMonth.length}
          hint={periodsMonth.map((period) => period.label).join(' · ')}
          icon={<Download className="h-4 w-4" />}
          tone="info"
        />
      </div>

      <Card>
        <CardHeader
          title="Serie diaria"
          subtitle="Zoom con rueda, arrastre o slider. El totalizado se muestra discontinuo."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Tabs
                value={filters.series}
                onChange={(series) => setFilters({ series })}
                options={[
                  { value: 'both', label: 'Ambos' },
                  { value: 'real', label: 'Real' },
                  { value: 'totalized', label: 'Totalizado' },
                ]}
              />
              <Switch checked={showAverage} onChange={setShowAverage} label="Media 7d" />
            </div>
          }
        />
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-2">
          {[
            ['7d', 7],
            ['30d', 30],
            ['90d', 90],
            ['Todo', 'all'],
          ].map(([label, days]) => (
            <Button
              key={String(label)}
              variant="ghost"
              size="sm"
              onClick={() => applyPreset(days as number | 'all')}
            >
              {label}
            </Button>
          ))}
          <span className="ml-auto text-[11px] text-muted">
            {values.length} días en el rango
          </span>
        </div>
        <div className="px-2 py-2">
          <ChartCard
            title=""
            option={evolutionOption}
            height={340}
            className="border-0 shadow-none"
          />
        </div>
      </Card>

      <ChartCard
        title="Diferencia real − totalizado"
        subtitle="Barras verdes si el real es mayor; rojas si es menor"
        option={diffOption}
        height={240}
        footer={
          <span>
            La tolerancia actual es {settings.toleranceKwh} kWh o {settings.tolerancePct} %. Las
            diferencias dentro de ese margen suelen ser redondeo horario.
          </span>
        }
      />

      <Card>
        <CardHeader
          title="Detalle diario"
          subtitle="Puedes ocultar columnas desde el selector"
          actions={
            <Badge variant={coverage.deviations ? 'danger' : 'success'}>
              {coverage.deviations ? `${coverage.deviations} desviaciones` : 'Sin desviaciones'}
            </Badge>
          }
        />
        <div className="p-4">
          <ComparisonTable buckets={buckets} />
        </div>
      </Card>
    </div>
  )
}
