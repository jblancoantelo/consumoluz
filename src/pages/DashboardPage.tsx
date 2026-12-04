// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Clock3,
  Coins,
  Database,
  Gauge,
  PieChart,
  Upload,
  Zap,
} from 'lucide-react'
import { ChartCard } from '../components/ChartCard'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  StatCard,
} from '../components/ui'
import { useData } from '../hooks/useData'
import { evaluateRules } from '../lib/alerts/engine'
import {
  aggregateByHour,
  aggregateByWeekday,
  estimateCost,
  findGaps,
  hourRangeLabel,
} from '../lib/analytics'
import {
  CHART_COLORS,
  axisCommon,
  chartTheme,
  formatKwh,
  formatMoney,
  formatNumber,
  formatPct,
  legendCommon,
  shortDate,
  tooltipCommon,
  useIsDark,
} from '../lib/charts'
import { useAppStore } from '../store/useAppStore'
import type { DayBucket } from '../types'

function primary(bucket: DayBucket): number | null {
  return bucket.real?.kwh ?? bucket.totalized?.kwh ?? null
}

function sum(values: (number | null)[]): number {
  return values.reduce<number>((acc, value) => acc + (value ?? 0), 0)
}

function severityTone(severity: 'info' | 'warning' | 'critical') {
  if (severity === 'critical') return 'danger' as const
  if (severity === 'warning') return 'warning' as const
  return 'info' as const
}

export function DashboardPage() {
  const { buckets, hourly, imports, coverage, loading } = useData()
  const settings = useAppStore((state) => state.settings)
  const filters = useAppStore((state) => state.filters)
  const alertRules = useAppStore((state) => state.alertRules)
  const dismissals = useAppStore((state) => state.dismissals)
  const setImportOpen = useAppStore((state) => state.setImportOpen)
  const setActiveView = useAppStore((state) => state.setActiveView)
  const dark = useIsDark()
  const theme = chartTheme(dark)

  const alerts = useMemo(
    () => evaluateRules(buckets, hourly, alertRules, settings, dismissals),
    [buckets, hourly, alertRules, settings, dismissals],
  )

  const stats = useMemo(() => {
    const values = buckets.map(primary).filter((value): value is number => value != null)
    const total = sum(values)
    const avg = values.length ? total / values.length : 0
    const sorted = [...buckets]
      .filter((bucket) => primary(bucket) != null)
      .sort((a, b) => (primary(b) as number) - (primary(a) as number))
    const max = sorted[0] ?? null
    const min = sorted[sorted.length - 1] ?? null
    const comparable = buckets.filter(
      (bucket) => bucket.real?.kwh != null && bucket.totalized?.kwh != null,
    )
    const realComparable = sum(comparable.map((bucket) => bucket.real?.kwh ?? null))
    const totalizedComparable = sum(comparable.map((bucket) => bucket.totalized?.kwh ?? null))
    const costs = buckets
      .map((bucket) => estimateCost(bucket.real ?? bucket.totalized, settings, 1))
      .filter((cost): cost is NonNullable<typeof cost> => cost != null)
    const cost = costs.length
      ? costs.reduce((acc, item) => acc + item.total, 0)
      : null
    const costPartial = costs.some((item) => item.partial)
    const p1 = sum(buckets.map((bucket) => (bucket.real ?? bucket.totalized)?.p1 ?? null))
    const p2 = sum(buckets.map((bucket) => (bucket.real ?? bucket.totalized)?.p2 ?? null))
    const p3 = sum(buckets.map((bucket) => (bucket.real ?? bucket.totalized)?.p3 ?? null))
    return {
      total,
      avg,
      max,
      min,
      realComparable,
      totalizedComparable,
      comparableDays: comparable.length,
      cost,
      costPartial,
      p1,
      p2,
      p3,
    }
  }, [buckets, settings])

  const topHours = useMemo(
    () =>
      [...aggregateByHour(hourly)]
        .filter((item) => item.count > 0)
        .sort((a, b) => b.average - a.average)
        .slice(0, 3),
    [hourly],
  )
  const topWeekdays = useMemo(
    () =>
      [...aggregateByWeekday(buckets)]
        .filter((item) => item.count > 0)
        .sort((a, b) => b.average - a.average)
        .slice(0, 3),
    [buckets],
  )
  const gaps = useMemo(() => findGaps(buckets), [buckets])

  const evolution = useMemo(() => {
    const recent = buckets.slice(-30)
    const dates = recent.map((bucket) => shortDate(bucket.date))
    const showReal = filters.series !== 'totalized' && settings.showReal
    const showTotalized = filters.series !== 'real' && settings.showTotalized
    return {
      tooltip: { trigger: 'axis' as const, ...tooltipCommon(theme) },
      legend: { ...legendCommon(theme), data: ['Real', 'Totalizado'] },
      grid: { left: 8, right: 12, top: 28, bottom: 24, containLabel: true },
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
      dataZoom: [{ type: 'inside' as const }],
      series: [
        ...(showReal
          ? [
              {
                name: 'Real',
                type: 'line' as const,
                data: recent.map((bucket) => bucket.real?.kwh ?? null),
                smooth: true,
                symbol: 'none' as const,
                lineStyle: { width: 2, color: CHART_COLORS.real },
                areaStyle: { color: theme.area },
              },
            ]
          : []),
        ...(showTotalized
          ? [
              {
                name: 'Totalizado',
                type: 'line' as const,
                data: recent.map((bucket) => bucket.totalized?.kwh ?? null),
                smooth: true,
                symbol: 'none' as const,
                lineStyle: { width: 2, type: 'dashed' as const, color: CHART_COLORS.totalized },
              },
            ]
          : []),
      ],
    }
  }, [buckets, filters.series, settings.showReal, settings.showTotalized, theme])

  if (!loading && imports.length === 0) {
    return (
      <div className="space-y-4">
        <Card className="overflow-hidden">
          <div className="glow flex flex-col items-start gap-5 p-6 sm:p-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent-2 text-white shadow-lg shadow-accent/20">
              <Zap className="h-6 w-6" />
            </div>
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Empieza cargando tus exports de UFD
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Puedes soltar un ZIP con todos los Excel o ir cargándolos uno a uno. La app detecta
                si cada fichero es de día, semana o mes, y conserva el detalle real y el totalizado
                para que puedas compararlos.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => setImportOpen(true)}>
                <Upload className="h-4 w-4" /> Importar ficheros
              </Button>
              <Button variant="secondary" onClick={() => setActiveView('data')}>
                Ver gestión de datos
              </Button>
            </div>
            <div className="grid w-full gap-2 sm:grid-cols-3">
              {[
                ['Día', '24 horas de detalle real'],
                ['Semana', '7 totales diarios'],
                ['Mes', 'todos los días del mes'],
              ].map(([title, description]) => (
                <div key={title} className="rounded-xl border border-border bg-panel/70 p-3">
                  <p className="text-xs font-semibold text-text">{title}</p>
                  <p className="mt-1 text-[11px] text-muted">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {alerts.length > 0 ? (
        <Card className="border-warning/30 bg-warning/5 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Bell className="h-4 w-4 text-warning" />
            <p className="text-sm font-medium text-text">
              {alerts.length === 1 ? '1 aviso activo' : `${alerts.length} avisos activos`}
            </p>
            <span className="text-xs text-muted">
              El más relevante: {alerts[0].message}
            </span>
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setActiveView('alerts')}>
              Ver avisos
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Consumo del periodo"
          value={formatKwh(stats.total)}
          hint={`${buckets.length} días · media ${formatKwh(stats.avg)}`}
          icon={<Zap className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="Día más alto"
          value={stats.max ? formatKwh(primary(stats.max)) : '—'}
          hint={stats.max ? `${shortDate(stats.max.date)} · ${stats.max.status === 'deviation' ? 'con desviación' : 'sin incidencias'}` : 'Sin datos'}
          icon={<ArrowUpRight className="h-4 w-4" />}
          tone="danger"
        />
        <StatCard
          label="Día más bajo"
          value={stats.min ? formatKwh(primary(stats.min)) : '—'}
          hint={stats.min ? shortDate(stats.min.date) : 'Sin datos'}
          icon={<ArrowDownRight className="h-4 w-4" />}
          tone="real"
        />
        <StatCard
          label="Coste estimado"
          value={stats.cost == null ? '—' : formatMoney(stats.cost, settings.currency)}
          hint={
            stats.cost == null
              ? 'Configura la tarifa para calcularlo'
              : `${stats.costPartial ? 'parcial · ' : ''}${settings.taxPct} % impuestos`
          }
          icon={<Coins className="h-4 w-4" />}
          tone="estimated"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <ChartCard
          title="Últimos 30 días"
          subtitle="Detalle real frente al totalizado"
          option={evolution}
          height={260}
          footer={
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-real" /> Real
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-estimated" /> Totalizado
              </span>
              <span className="ml-auto">
                Cobertura real: {coverage.daysWithReal} de {coverage.days} días
              </span>
            </div>
          }
        />

        <Card>
          <CardHeader
            title="Estado de los datos"
            subtitle="Calidad y cobertura"
            actions={<Badge variant={coverage.deviations || coverage.conflicts ? 'warning' : 'success'}>
              {coverage.deviations || coverage.conflicts ? 'Revisar' : 'Correcto'}
            </Badge>}
          />
          <div className="grid grid-cols-2 gap-2 p-4">
            {[
              ['Días con real', `${coverage.daysWithReal} / ${coverage.days}`, 'real'],
              ['Días con totalizado', `${coverage.daysWithTotalized} / ${coverage.days}`, 'estimated'],
              ['Días comparables', `${coverage.daysComparable}`, 'accent'],
              ['Días con horas', `${coverage.hourlyDays}`, 'info'],
              ['Desviaciones', `${coverage.deviations}`, coverage.deviations ? 'danger' : 'muted'],
              ['Conflictos', `${coverage.conflicts}`, coverage.conflicts ? 'warning' : 'muted'],
              ['Parciales', `${coverage.partialDays}`, coverage.partialDays ? 'warning' : 'muted'],
              ['Huecos', `${gaps.length}`, gaps.length ? 'warning' : 'muted'],
            ].map(([label, value, tone]) => (
              <div key={label} className="rounded-xl border border-border bg-panel-2/60 p-2.5">
                <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
                <p className={`num mt-0.5 text-sm font-semibold text-${tone}`}>{value}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border p-3">
            <Button variant="secondary" size="sm" className="w-full" onClick={() => setActiveView('comparison')}>
              <Gauge className="h-3.5 w-3.5" /> Ver comparativa
            </Button>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Horas con más consumo" subtitle="Media por hora con datos" actions={<Clock3 className="h-4 w-4 text-muted" />} />
          <div className="space-y-2 p-4">
            {topHours.length ? (
              topHours.map((hour) => (
                <div key={hour.hour} className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-text">Hora {hour.hour}</p>
                    <p className="text-[11px] text-muted">{hourRangeLabel(hour.hour)} · {hour.count} registros</p>
                  </div>
                  <Badge variant="accent">{formatKwh(hour.average)}</Badge>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted">Sin detalle horario en el rango.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Días de la semana" subtitle="Media diaria" actions={<CalendarDays className="h-4 w-4 text-muted" />} />
          <div className="space-y-2 p-4">
            {topWeekdays.length ? (
              topWeekdays.map((day) => (
                <div key={day.weekday} className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-text">{day.label}</p>
                    <p className="text-[11px] text-muted">{day.count} días</p>
                  </div>
                  <Badge variant="info">{formatKwh(day.average)}</Badge>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted">Sin datos diarios.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Reparto P1/P2/P3" subtitle="Según el cálculo principal" actions={<PieChart className="h-4 w-4 text-muted" />} />
          <div className="space-y-3 p-4">
            {[
              ['P1 · Punta', stats.p1, 'bg-[#ef4444]'],
              ['P2 · Llano', stats.p2, 'bg-[#3b82f6]'],
              ['P3 · Valle', stats.p3, 'bg-[#10b981]'],
            ].map(([label, value, color]) => {
              const total = stats.p1 + stats.p2 + stats.p3
              const pct = total > 0 ? (Number(value) / total) * 100 : 0
              return (
                <div key={String(label)}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted">{label}</span>
                    <span className="num text-text">{formatKwh(Number(value))}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-panel-3">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
            <p className="text-[11px] text-muted">
              {stats.comparableDays > 0
                ? `${formatPct(((stats.realComparable - stats.totalizedComparable) / (stats.totalizedComparable || 1)) * 100)} de diferencia sobre ${stats.comparableDays} días comparables.`
                : 'Carga ficheros de día para comparar con los totales.'}
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Avisos recientes"
          subtitle="Según tus reglas actuales"
          actions={<Button variant="ghost" size="sm" onClick={() => setActiveView('alerts')}>Gestionar</Button>}
        />
        <div className="divide-y divide-border">
          {alerts.slice(0, 4).map((alert) => (
            <div key={alert.id} className="flex flex-wrap items-start gap-2 p-3">
              <Badge variant={severityTone(alert.severity)}>{alert.ruleName}</Badge>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-text">{alert.message}</p>
                <p className="mt-0.5 text-[11px] text-muted">{alert.period}</p>
              </div>
              <span className="num text-xs text-muted">{formatNumber(alert.observed, 1)}{alert.unit}</span>
            </div>
          ))}
          {alerts.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted">
              No hay avisos activos. Puedes crear reglas en la sección Avisos.
            </div>
          ) : null}
        </div>
      </Card>

      {gaps.length > 0 ? (
        <Card className="border-warning/25 bg-warning/5 p-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <span className="font-medium text-text">Huecos detectados:</span>
            {gaps.slice(0, 4).map((gap) => (
              <Badge key={`${gap.from}-${gap.to}`} variant="warning">
                {gap.from} → {gap.to} ({gap.days}d)
              </Badge>
            ))}
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setActiveView('data')}>
              Ver detalle
            </Button>
          </div>
        </Card>
      ) : null}

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Database className="h-4 w-4 text-muted" />
          <p className="text-xs text-muted">
            {imports.length} importación(es) · {coverage.days} días · {coverage.hourlyDays} días con detalle horario.
          </p>
          <Button variant="secondary" size="sm" className="ml-auto" onClick={() => setActiveView('data')}>
            Gestionar datos
          </Button>
        </div>
      </Card>
    </div>
  )
}
