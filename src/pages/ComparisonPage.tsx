// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, GitCompareArrows, Layers, Ruler } from 'lucide-react'
import { ChartCard } from '../components/ChartCard'
import { ComparisonTable } from '../components/ComparisonTable'
import { Badge, Button, Card, CardHeader, EmptyState, StatCard, Tabs } from '../components/ui'
import { useData } from '../hooks/useData'
import { formatKwh, formatPct, shortDate, useIsDark } from '../lib/charts'
import { CHART_COLORS, axisCommon, chartTheme, kwhTooltipFormatter, legendCommon, tooltipCommon, zoomCommon } from '../lib/charts'
import { statusLabel } from '../lib/analytics'
import { useAppStore } from '../store/useAppStore'
import type { DayStatus, PeriodSummary } from '../types'

type PeriodMode = 'month' | 'week'

function sum(values: number[]): number {
  return values.reduce((acc, value) => acc + value, 0)
}

function statusVariant(status: DayStatus) {
  if (status === 'ok') return 'success' as const
  if (status === 'deviation') return 'danger' as const
  if (status === 'totalized-conflict' || status === 'real-conflict') return 'warning' as const
  if (status === 'partial') return 'info' as const
  return 'muted' as const
}

function totals(summaries: PeriodSummary[]) {
  return {
    real: sum(summaries.map((item) => item.realKwh)),
    totalized: sum(summaries.map((item) => item.totalizedKwh)),
    full: sum(summaries.map((item) => item.totalizedFullKwh)),
    comparableDays: sum(summaries.map((item) => item.daysComparable)),
    days: sum(summaries.map((item) => item.days)),
    realDays: sum(summaries.map((item) => item.daysWithReal)),
    totalizedDays: sum(summaries.map((item) => item.daysWithTotalized)),
  }
}

export function ComparisonPage() {
  const { buckets, periodsMonth, periodsWeek, coverage } = useData()
  const settings = useAppStore((state) => state.settings)
  const [period, setPeriod] = useState<PeriodMode>('month')
  const dark = useIsDark()
  const theme = chartTheme(dark)

  const summaries = period === 'month' ? periodsMonth : periodsWeek
  const chronological = useMemo(() => [...summaries].reverse(), [summaries])
  const global = useMemo(() => totals(summaries), [summaries])
  const diff = global.real - global.totalized
  const diffPct = global.totalized === 0 ? 0 : (diff / global.totalized) * 100
  const coveragePct = global.days === 0 ? 0 : (global.comparableDays / global.days) * 100

  const conflicts = useMemo(
    () => buckets.filter((bucket) => bucket.totalizedConflict || bucket.realConflict),
    [buckets],
  )
  const deviations = useMemo(
    () => buckets.filter((bucket) => bucket.status === 'deviation'),
    [buckets],
  )

  const periodChart = useMemo(() => {
    const labels = chronological.map((item) => item.label)
    return {
      tooltip: {
        trigger: 'axis' as const,
        ...tooltipCommon(theme),
        valueFormatter: kwhTooltipFormatter,
      },
      legend: {
        ...legendCommon(theme),
        data: ['Real (días comparables)', 'Totalizado (mismos días)', 'Totalizado periodo completo'],
      },
      grid: { left: 8, right: 14, top: 30, bottom: 52, containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: labels,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, interval: 0, rotate: labels.length > 6 ? 22 : 0 },
      },
      yAxis: {
        type: 'value' as const,
        ...axisCommon(theme),
        axisLabel: { ...axisCommon(theme).axisLabel, formatter: '{value} kWh' },
      },
      dataZoom: zoomCommon(theme),
      series: [
        {
          name: 'Real (días comparables)',
          type: 'bar' as const,
          barMaxWidth: 26,
          data: chronological.map((item) => item.realKwh),
          itemStyle: { color: CHART_COLORS.real, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'Totalizado (mismos días)',
          type: 'bar' as const,
          barMaxWidth: 26,
          data: chronological.map((item) => item.totalizedKwh),
          itemStyle: { color: CHART_COLORS.totalized, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'Totalizado periodo completo',
          type: 'line' as const,
          data: chronological.map((item) => item.totalizedFullKwh),
          symbol: 'circle' as const,
          symbolSize: 5,
          lineStyle: { width: 1.6, type: 'dashed' as const, color: CHART_COLORS.accent },
          itemStyle: { color: CHART_COLORS.accent },
        },
      ],
    }
  }, [chronological, theme])

  if (buckets.length === 0) {
    return (
      <EmptyState
        title="Sin datos para comparar"
        description="Importa exports de UFD para ver la diferencia entre el cálculo real (horario) y el totalizado (semanal o mensual)."
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Real comparable"
          value={formatKwh(global.real)}
          hint={`${global.comparableDays} días con ambos cálculos`}
          icon={<GitCompareArrows className="h-4 w-4" />}
          tone="real"
        />
        <StatCard
          label="Totalizado comparable"
          value={formatKwh(global.totalized)}
          hint={`Mismos ${global.comparableDays} días`}
          icon={<Layers className="h-4 w-4" />}
          tone="estimated"
        />
        <StatCard
          label="Diferencia"
          value={formatKwh(diff)}
          hint={`${formatPct(diffPct)} · tolerancia ${settings.toleranceKwh} kWh / ${settings.tolerancePct} %`}
          icon={<Ruler className="h-4 w-4" />}
          tone={Math.abs(diffPct) > settings.tolerancePct ? 'danger' : 'accent'}
        />
        <StatCard
          label="Cobertura comparable"
          value={`${coveragePct.toFixed(0)} %`}
          hint={`${global.comparableDays} de ${global.days} días`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="info"
        />
      </div>

      <Card className="border-info/25 bg-info/5 p-4">
        <div className="flex flex-wrap items-start gap-3">
          <GitCompareArrows className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          <div className="min-w-0 flex-1 text-xs leading-5 text-muted">
            <p className="font-medium text-text">Cómo se calcula esta comparativa</p>
            <p className="mt-1">
              Solo se suman los días en los que existen <strong className="text-text">ambos</strong>{' '}
              cálculos. El totalizado del periodo completo ({formatKwh(global.full)}) se muestra
              aparte para que no falsee la diferencia. La tolerancia actual es{' '}
              <strong className="text-text">{settings.toleranceKwh} kWh</strong> o{' '}
              <strong className="text-text">{settings.tolerancePct} %</strong>, la mayor de las dos.
            </p>
          </div>
        </div>
      </Card>

      <ChartCard
        title="Totales por periodo"
        subtitle="Barras: solo días con ambos cálculos. Línea: totalizado de todos los días del periodo"
        actions={
          <Tabs
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'month', label: 'Meses' },
              { value: 'week', label: 'Semanas' },
            ]}
          />
        }
        option={periodChart}
        height={320}
        footer={
          <span>
            {period === 'month' ? 'Agrupado por mes natural.' : 'Agrupado por semana ISO.'} Las
            barras solo incluyen días con real y totalizado; la línea incluye todo el totalizado
            disponible del periodo.
          </span>
        }
      />

      <Card>
        <CardHeader
          title="Resumen por periodo"
          subtitle="Los días comparables no tienen por qué coincidir con los días del periodo"
          actions={<Badge variant="muted">{summaries.length} periodos</Badge>}
        />
        <div className="scrollbar-thin overflow-auto">
          <table className="w-full min-w-[860px] border-collapse text-left text-xs">
            <thead className="bg-panel-2 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Periodo</th>
                <th className="px-3 py-2 font-medium">Rango</th>
                <th className="px-3 py-2 font-medium">Días</th>
                <th className="px-3 py-2 font-medium">Comparables</th>
                <th className="px-3 py-2 font-medium">Real</th>
                <th className="px-3 py-2 font-medium">Totalizado comparable</th>
                <th className="px-3 py-2 font-medium">Totalizado completo</th>
                <th className="px-3 py-2 font-medium">Δ kWh</th>
                <th className="px-3 py-2 font-medium">Δ %</th>
                <th className="px-3 py-2 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((item) => (
                <tr key={item.key} className="border-t border-border/70 hover:bg-panel-2/50">
                  <td className="whitespace-nowrap px-3 py-2 capitalize text-text">{item.label}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted">
                    {shortDate(item.from)} – {shortDate(item.to)}
                  </td>
                  <td className="num px-3 py-2 text-muted">{item.days}</td>
                  <td className="num px-3 py-2 text-muted">
                    {item.daysComparable} / {item.daysWithTotalized}
                  </td>
                  <td className="num px-3 py-2 text-real">{formatKwh(item.realKwh)}</td>
                  <td className="num px-3 py-2 text-estimated">{formatKwh(item.totalizedKwh)}</td>
                  <td className="num px-3 py-2 text-text">{formatKwh(item.totalizedFullKwh)}</td>
                  <td className={`num px-3 py-2 ${item.exceeds ? 'text-danger' : 'text-muted'}`}>
                    {formatKwh(item.diffKwh)}
                  </td>
                  <td className={`num px-3 py-2 ${item.exceeds ? 'text-danger' : 'text-muted'}`}>
                    {formatPct(item.diffPct)}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={statusVariant(item.status)}>{statusLabel(item.status)}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {conflicts.length > 0 ? (
        <Card className="border-warning/30">
          <CardHeader
            title="Conflictos entre fuentes"
            subtitle="Mes y semana no coinciden, o el detalle horario difiere del total diario"
            actions={<Badge variant="warning">{conflicts.length} días</Badge>}
          />
          <div className="divide-y divide-border">
            {conflicts.map((bucket) => (
              <div key={bucket.date} className="flex flex-wrap items-start gap-2 p-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-text">
                    {bucket.date} ·{' '}
                    {bucket.totalizedConflict ? 'conflicto de totalizados' : 'conflicto real/real'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Fuentes: {bucket.totalizedSources.map((source) => source.fileName).join(', ') || '—'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-2">
                    Se usa como referencia el totalizado de mes (prioridad) y se conserva el resto.
                  </p>
                </div>
                <Badge variant="warning">Totalizado: {formatKwh(bucket.totalized?.kwh ?? null)}</Badge>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title="Detalle diario"
          subtitle="Agrupado por mes (plegado). Despliega un mes para ver el detalle diario"
          actions={
            <div className="flex items-center gap-2">
              <Badge variant={deviations.length ? 'danger' : 'success'}>
                {deviations.length ? `${deviations.length} desviaciones` : 'Sin desviaciones'}
              </Badge>
              <Badge variant="muted">{buckets.length} días</Badge>
            </div>
          }
        />
        <div className="p-4">
          <ComparisonTable buckets={buckets} groupByMonth />
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const table = document.querySelector('table')
              table?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
          >
            Ir al detalle diario
          </Button>
          <p className="text-[11px] text-muted">
            Cobertura real: {coverage.daysWithReal} de {coverage.days} días · con horas:{' '}
            {coverage.hourlyDays} · parciales: {coverage.partialDays}
          </p>
        </div>
      </Card>
    </div>
  )
}
