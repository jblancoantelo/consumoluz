// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo } from 'react'
import { Coins, PieChart, Scale, Sigma } from 'lucide-react'
import { ChartCard } from '../components/ChartCard'
import { Badge, Card, CardHeader, EmptyState, StatCard } from '../components/ui'
import { useData } from '../hooks/useData'
import { boxplotData, estimateCost, histogram } from '../lib/analytics'
import { plural } from '../lib/text'
import {
  CHART_COLORS,
  axisCommon,
  chartTheme,
  formatKwh,
  formatMoney,
  formatPct,
  kwhTooltipFormatter,
  longDate,
  tooltipCommon,
  useIsDark,
} from '../lib/charts'
import { useAppStore } from '../store/useAppStore'
import type { DayBucket } from '../types'

function primary(bucket: DayBucket) {
  return bucket.real ?? bucket.totalized
}

function sum(values: number[]): number {
  return values.reduce((acc, value) => acc + value, 0)
}

export function BreakdownPage() {
  const { buckets } = useData()
  const settings = useAppStore((state) => state.settings)
  const dark = useIsDark()
  const theme = chartTheme(dark)

  const periodTotals = useMemo(() => {
    const p1 = sum(buckets.map((bucket) => primary(bucket)?.p1 ?? 0))
    const p2 = sum(buckets.map((bucket) => primary(bucket)?.p2 ?? 0))
    const p3 = sum(buckets.map((bucket) => primary(bucket)?.p3 ?? 0))
    const total = p1 + p2 + p3
    const withPeriods = buckets.filter((bucket) => {
      const value = primary(bucket)
      return value && (value.p1 != null || value.p2 != null || value.p3 != null)
    }).length
    return { p1, p2, p3, total, withPeriods }
  }, [buckets])

  const dailyValues = useMemo(
    () =>
      buckets
        .map((bucket) => primary(bucket)?.kwh)
        .filter((value): value is number => value != null),
    [buckets],
  )

  const cost = useMemo(() => {
    const costs = buckets
      .map((bucket) => estimateCost(primary(bucket), settings, 1))
      .filter((item): item is NonNullable<typeof item> => item != null)
    return {
      energy: sum(costs.map((item) => item.energy)),
      fixed: sum(costs.map((item) => item.fixed)),
      taxes: sum(costs.map((item) => item.taxes)),
      total: sum(costs.map((item) => item.total)),
      partial: costs.some((item) => item.partial),
      days: costs.length,
    }
  }, [buckets, settings])

  const pieOption = useMemo(
    () => ({
      tooltip: {
        trigger: 'item' as const,
        ...tooltipCommon(theme),
        formatter: (params: unknown) => {
          const item = params as { name?: string; value?: number; percent?: number }
          return `${item.name ?? ''}<br/><strong>${Number(item.value ?? 0).toFixed(2)} kWh</strong> · ${Number(item.percent ?? 0).toFixed(1)} %`
        },
      },
      legend: { bottom: 0, textStyle: { color: theme.text, fontSize: 11 }, icon: 'roundRect' },
      series: [
        {
          name: 'Reparto',
          type: 'pie' as const,
          radius: ['48%', '72%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: theme.dark ? '#0d1526' : '#ffffff', borderWidth: 2 },
          label: { color: theme.textStrong, fontSize: 11, formatter: '{b}\n{d}%' },
          labelLine: { lineStyle: { color: theme.axis } },
          data: [
            { value: periodTotals.p1, name: 'P1 · Punta', itemStyle: { color: CHART_COLORS.p1 } },
            { value: periodTotals.p2, name: 'P2 · Llano', itemStyle: { color: CHART_COLORS.p2 } },
            { value: periodTotals.p3, name: 'P3 · Valle', itemStyle: { color: CHART_COLORS.p3 } },
          ],
        },
      ],
    }),
    [periodTotals, theme],
  )

  const monthlyPeriods = useMemo(() => {
    const map = new Map<string, { p1: number; p2: number; p3: number }>()
    for (const bucket of buckets) {
      const key = bucket.date.slice(0, 7)
      const value = primary(bucket)
      const current = map.get(key) ?? { p1: 0, p2: 0, p3: 0 }
      current.p1 += value?.p1 ?? 0
      current.p2 += value?.p2 ?? 0
      current.p3 += value?.p3 ?? 0
      map.set(key, current)
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [buckets])

  const stackedOption = useMemo(
    () => ({
      tooltip: {
        trigger: 'axis' as const,
        ...tooltipCommon(theme),
        valueFormatter: kwhTooltipFormatter,
      },
      legend: { ...{ textStyle: { color: theme.text, fontSize: 11 }, icon: 'roundRect', top: 0 }, data: ['P1', 'P2', 'P3'] },
      grid: { left: 8, right: 14, top: 28, bottom: 28, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: monthlyPeriods.map(([key]) => key),
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      series: [
        { name: 'P1', type: 'bar' as const, stack: 'total', data: monthlyPeriods.map(([, item]) => item.p1), itemStyle: { color: CHART_COLORS.p1 } },
        { name: 'P2', type: 'bar' as const, stack: 'total', data: monthlyPeriods.map(([, item]) => item.p2), itemStyle: { color: CHART_COLORS.p2 } },
        { name: 'P3', type: 'bar' as const, stack: 'total', data: monthlyPeriods.map(([, item]) => item.p3), itemStyle: { color: CHART_COLORS.p3 } },
      ],
    }),
    [monthlyPeriods, theme],
  )

  const histogramOption = useMemo(() => {
    const bins = histogram(dailyValues, 12)
    return {
      tooltip: {
        trigger: 'axis' as const,
        ...tooltipCommon(theme),
        formatter: (params: unknown) => {
          const item = (params as { name?: string; value?: number }[])[0]
          return `${item?.name ?? ''} kWh<br/><strong>${plural(item?.value ?? 0, 'día', 'días')}</strong>`
        },
      },
      grid: { left: 8, right: 14, top: 20, bottom: 30, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: bins.map((bin) => `${bin.from.toFixed(1)}–${bin.to.toFixed(1)}`),
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, rotate: 30 },
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        minInterval: 1,
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} d' },
      },
      series: [
        {
          name: 'Días',
          type: 'bar' as const,
          data: bins.map((bin) => bin.count),
          barMaxWidth: 30,
          itemStyle: { color: CHART_COLORS.info, borderRadius: [4, 4, 0, 0] as [number, number, number, number] },
        },
      ],
    }
  }, [dailyValues, theme])

  const monthlyBoxOption = useMemo(() => {
    const map = new Map<string, number[]>()
    for (const bucket of buckets) {
      const value = primary(bucket)?.kwh
      if (value == null) continue
      const key = bucket.date.slice(0, 7)
      const list = map.get(key)
      if (list) list.push(value)
      else map.set(key, [value])
    }
    const entries = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    return {
      tooltip: { trigger: 'item' as const, ...tooltipCommon(theme) },
      grid: { left: 8, right: 14, top: 20, bottom: 30, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: entries.map(([key]) => key),
        ...axisCommon(theme),
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      series: [
        {
          name: 'Distribución mensual',
          type: 'boxplot' as const,
          data: entries.map(([, values]) => boxplotData(values) ?? []),
          itemStyle: { color: 'rgba(245,158,11,0.18)', borderColor: CHART_COLORS.estimated },
        },
      ],
    }
  }, [buckets, theme])

  const scatterOption = useMemo(() => {
    const points = buckets
      .filter((bucket) => bucket.real?.kwh != null && bucket.totalized?.kwh != null)
      .map((bucket) => [bucket.real?.kwh as number, bucket.totalized?.kwh as number])
    const all = points.flat()
    const maxValue = all.length ? Math.max(...all) * 1.05 : 1
    return {
      tooltip: {
        ...tooltipCommon(theme),
        formatter: (params: unknown) => {
          const item = (params as { data?: [number, number] }).data
          if (!item) return ''
          return `Real ${item[0].toFixed(2)} kWh<br/>Totalizado ${item[1].toFixed(2)} kWh`
        },
      },
      grid: { left: 8, right: 18, top: 20, bottom: 30, containLabel: true },
      xAxis: {
        type: 'value' as const,
        name: 'Real',
        min: 0,
        max: maxValue,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value}' },
      },
      yAxis: {
        type: 'value' as const,
        name: 'Totalizado',
        min: 0,
        max: maxValue,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value}' },
      },
      series: [
        {
          name: 'Días',
          type: 'scatter' as const,
          data: points,
          symbolSize: 9,
          itemStyle: { color: CHART_COLORS.accent, opacity: 0.75 },
        },
        {
          name: 'Sin diferencia',
          type: 'line' as const,
          data: [
            [0, 0],
            [maxValue, maxValue],
          ],
          symbol: 'none' as const,
          lineStyle: { color: CHART_COLORS.danger, type: 'dashed' as const, width: 1.2 },
          tooltip: { show: false },
        },
      ],
    }
  }, [buckets, theme])

  const extremes = useMemo(() => {
    const withValue = buckets
      .filter((bucket) => primary(bucket)?.kwh != null)
      .sort((a, b) => (primary(b)?.kwh ?? 0) - (primary(a)?.kwh ?? 0))
    return {
      top: withValue.slice(0, 5),
      bottom: withValue.slice(-5).reverse(),
    }
  }, [buckets])

  if (buckets.length === 0) {
    return (
      <EmptyState
        icon={<PieChart className="h-6 w-6" />}
        title="Sin datos para repartir"
        description="Importa ficheros para ver el reparto P1/P2/P3, la distribución diaria y los días extremos."
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Coste estimado"
          value={formatMoney(cost.total, settings.currency)}
          hint={`${cost.partial ? 'parcial · ' : ''}${cost.days} días · ${settings.taxPct} % impuestos`}
          icon={<Coins className="h-4 w-4" />}
          tone="estimated"
        />
        <StatCard
          label="Energía"
          value={formatMoney(cost.energy, settings.currency)}
          hint={`Término fijo: ${formatMoney(cost.fixed, settings.currency)}`}
          icon={<Sigma className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="P1 · Punta"
          value={formatKwh(periodTotals.p1)}
          hint={periodTotals.total ? `${((periodTotals.p1 / periodTotals.total) * 100).toFixed(1)} % del total` : '—'}
          icon={<PieChart className="h-4 w-4" />}
          tone="danger"
        />
        <StatCard
          label="P3 · Valle"
          value={formatKwh(periodTotals.p3)}
          hint={periodTotals.total ? `${((periodTotals.p3 / periodTotals.total) * 100).toFixed(1)} % del total` : '—'}
          icon={<Scale className="h-4 w-4" />}
          tone="real"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.2fr]">
        <ChartCard
          title="Reparto por periodos tarifarios"
          subtitle="Según el cálculo principal de cada día"
          option={pieOption}
          height={320}
          footer={
            <span>
              {periodTotals.withPeriods} de {buckets.length} días tienen desglose P1/P2/P3.
            </span>
          }
        />
        <ChartCard
          title="Evolución mensual P1/P2/P3"
          subtitle="Barras apiladas por mes natural"
          option={stackedOption}
          height={320}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Distribución del consumo diario"
          subtitle="Cuántos días caen en cada intervalo"
          option={histogramOption}
          height={300}
        />
        <ChartCard
          title="Dispersión por mes"
          subtitle="Caja y bigotes de los valores diarios"
          option={monthlyBoxOption}
          height={300}
        />
      </div>

      <ChartCard
        title="Real frente a totalizado"
        subtitle="Cada punto es un día comparable; la línea marca la coincidencia perfecta"
        option={scatterOption}
        height={340}
        footer={
          <span>
            Los puntos por encima de la diagonal indican que el totalizado supera al real; por
            debajo, al contrario.
          </span>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        {[
          { title: 'Días de mayor consumo', items: extremes.top, variant: 'danger' as const },
          { title: 'Días de menor consumo', items: extremes.bottom, variant: 'success' as const },
        ].map((group) => (
          <Card key={group.title}>
            <CardHeader title={group.title} subtitle="Top 5 del rango" actions={<Badge variant={group.variant}>{group.items.length}</Badge>} />
            <div className="divide-y divide-border">
              {group.items.map((bucket, index) => (
                <div key={bucket.date} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="num w-5 text-[11px] text-muted">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-text">{longDate(bucket.date)}</p>
                    <p className="text-[11px] text-muted">
                      {bucket.real ? 'cálculo real' : 'cálculo totalizado'} · P1{' '}
                      {formatKwh(primary(bucket)?.p1 ?? null)} · P2 {formatKwh(primary(bucket)?.p2 ?? null)} · P3{' '}
                      {formatKwh(primary(bucket)?.p3 ?? null)}
                    </p>
                  </div>
                  <span className="num text-sm font-semibold text-text">{formatKwh(primary(bucket)?.kwh ?? null)}</span>
                </div>
              ))}
              {group.items.length === 0 ? <p className="p-4 text-xs text-muted">Sin datos.</p> : null}
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Coste estimado del periodo"
          subtitle="Calculado con tus precios y el desglose P1/P2/P3"
          actions={<Badge variant="muted">{cost.days} días con coste</Badge>}
        />
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['Energía', cost.energy],
            ['Término fijo', cost.fixed],
            ['Impuestos', cost.taxes],
            ['Total', cost.total],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-border bg-panel-2/60 p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
              <p className="num mt-1 text-sm font-semibold text-text">{formatMoney(Number(value), settings.currency)}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-border px-4 py-3 text-[11px] text-muted">
          Precios: P1 {formatMoney(settings.priceP1, settings.currency, 3)}/kWh · P2{' '}
          {formatMoney(settings.priceP2, settings.currency, 3)}/kWh · P3{' '}
          {formatMoney(settings.priceP3, settings.currency, 3)}/kWh · fijo{' '}
          {formatMoney(settings.fixedDaily, settings.currency, 3)}/día · impuestos {settings.taxPct} %.{' '}
          {cost.partial ? 'Algunos días no tienen desglose completo: el coste es parcial.' : ''}
        </div>
      </Card>

      <Card className="p-4">
        <p className="text-[11px] text-muted">
          La diferencia global entre real y totalizado es{' '}
          <strong className="text-text">
            {formatPct(
              (() => {
                const real = sum(buckets.map((bucket) => bucket.real?.kwh ?? 0))
                const totalized = sum(buckets.map((bucket) => bucket.totalized?.kwh ?? 0))
                return totalized ? ((real - totalized) / totalized) * 100 : 0
              })(),
            )}
          </strong>{' '}
          sobre todos los días con datos. Usa la vista Real vs totalizado para el cálculo por días
          comparables.
        </p>
      </Card>
    </div>
  )
}
