// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useEffect, useMemo, type ReactNode } from 'react'
import {
  Bell,
  CalendarDays,
  CalendarRange,
  Clock3,
  Database,
  Download,
  GitCompareArrows,
  LayoutDashboard,
  Menu,
  Moon,
  PieChart,
  Settings,
  Sun,
  TrendingUp,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react'
import { useData } from '../hooks/useData'
import { useScrollDirection } from '../hooks/useScrollDirection'
import { QUICK_RANGES, quickRangeDates } from '../lib/dates'
import { useIsDark } from '../lib/charts'
import { downloadUpdate, usePwaUpdate } from '../pwa/update'
import { DEFAULT_FILTERS, useAppStore, type Filters, type ViewId } from '../store/useAppStore'
import { Button, Input, Select, Toast, cn } from './ui'
import { ImportDialog } from '../features/import/ImportDialog'

const NAV_ITEMS: { id: ViewId; label: string; icon: typeof LayoutDashboard; hint: string }[] = [
  { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard, hint: 'KPIs y estado general' },
  { id: 'evolution', label: 'Evolución', icon: TrendingUp, hint: 'Serie diaria y diferencias' },
  { id: 'hourly', label: 'Perfil horario', icon: Clock3, hint: 'Horas y mapas de calor' },
  { id: 'weekday', label: 'Días de la semana', icon: CalendarDays, hint: 'Patrones semanales' },
  { id: 'calendar', label: 'Calendario', icon: CalendarRange, hint: 'Vista anual y horaria' },
  { id: 'breakdown', label: 'Reparto', icon: PieChart, hint: 'P1/P2/P3 y distribución' },
  { id: 'comparison', label: 'Real vs totalizado', icon: GitCompareArrows, hint: 'Comparativa y desviaciones' },
  { id: 'alerts', label: 'Avisos', icon: Bell, hint: 'Reglas y alertas activas' },
  { id: 'data', label: 'Datos', icon: Database, hint: 'Importaciones y calidad' },
  { id: 'settings', label: 'Configuración', icon: Settings, hint: 'Tarifa, tolerancias y tema' },
]

const VIEW_META: Record<ViewId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Resumen', subtitle: 'Una foto rápida de tu consumo' },
  evolution: { title: 'Evolución', subtitle: 'Compara el detalle real con el totalizado' },
  hourly: { title: 'Perfil horario', subtitle: 'Descubre a qué horas consumes más' },
  weekday: { title: 'Días de la semana', subtitle: 'Patrones entre laborables y fin de semana' },
  calendar: { title: 'Calendario', subtitle: 'Mapa de calor por día y por hora' },
  breakdown: { title: 'Reparto', subtitle: 'Periodos tarifarios, distribución y extremos' },
  comparison: { title: 'Real vs totalizado', subtitle: 'Diferencias entre cálculos y cobertura' },
  alerts: { title: 'Avisos', subtitle: 'Reglas configurables y alertas detectadas' },
  data: { title: 'Datos', subtitle: 'Importaciones, calidad y copias de seguridad' },
  settings: { title: 'Configuración', subtitle: 'Tarifa, tolerancias y preferencias' },
}

export function Layout({ children }: { children: ReactNode }) {
  const activeView = useAppStore((state) => state.activeView)
  const setActiveView = useAppStore((state) => state.setActiveView)
  const sidebarOpen = useAppStore((state) => state.sidebarOpen)
  const setSidebarOpen = useAppStore((state) => state.setSidebarOpen)
  const setImportOpen = useAppStore((state) => state.setImportOpen)
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const filters = useAppStore((state) => state.filters)
  const setFilters = useAppStore((state) => state.setFilters)
  const resetFilters = useAppStore((state) => state.resetFilters)
  const { allBuckets } = useData()
  const dark = useIsDark()
  const updateAvailable = usePwaUpdate()
  const filtersHidden = useScrollDirection()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#070b14' : '#f6f7fb')
  }, [dark])

  const latestDate = useMemo(
    () => allBuckets.reduce((latest, bucket) => (bucket.date > latest ? bucket.date : latest), ''),
    [allBuckets],
  )
  const quickDates = filters.quickRange ? quickRangeDates(latestDate, filters.quickRange) : null
  const fromValue = quickDates?.from ?? filters.from
  const toValue = quickDates?.to ?? filters.to
  const meta = VIEW_META[activeView]

  return (
    <div className="min-h-screen bg-bg text-text">
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-panel transition-transform lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center gap-2 border-b border-border px-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-2 text-white shadow-lg shadow-accent/20">
            <Zap className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Consumo Luz</p>
            <p className="text-[11px] text-muted">UFD · datos locales</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <nav className="scrollbar-thin flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeView === item.id
            return (
              <button
                key={item.id}
                type="button"
                title={item.hint}
                onClick={() => {
                  setActiveView(item.id)
                  setSidebarOpen(false)
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition',
                  active
                    ? 'bg-accent/10 text-accent'
                    : 'text-muted hover:bg-panel-2 hover:text-text',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.id === 'alerts' ? (
                  <span className="ml-auto rounded-full bg-panel-3 px-1.5 text-[10px] text-muted">!</span>
                ) : null}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div className="rounded-xl border border-border bg-panel-2 p-3">
            <p className="text-[11px] font-medium text-text">Todo se queda en tu navegador</p>
            <p className="mt-1 text-[11px] leading-4 text-muted">
              IndexedDB para los datos y JSON para las copias. Sin servidor ni subidas.
            </p>
            <a
              href="https://github.com/jblancoantelo/consumoluz"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-[11px] text-accent hover:underline"
            >
              Código fuente (AGPLv3)
            </a>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-bg/85 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-semibold sm:text-lg">{meta.title}</h1>
              <p className="hidden truncate text-xs text-muted sm:block">{meta.subtitle}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Importar</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                updateSettings({ theme: dark ? 'light' : 'dark' })
              }
              aria-label="Cambiar tema"
              title="Cambiar tema"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>

          <div
            className={cn(
              'grid overflow-hidden transition-all duration-300 ease-out',
              filtersHidden ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100',
            )}
            aria-hidden={filtersHidden}
            inert={filtersHidden}
          >
            <div className="min-h-0">
              <div className="flex flex-wrap items-end gap-2 border-t border-border/70 px-4 py-2 sm:px-6">
                <label className="flex items-center gap-1.5 text-[11px] text-muted">
                  Periodo
                  <Select
                    value={filters.quickRange}
                    onChange={(event) => {
                      const quickRange = event.target.value as Filters['quickRange']
                      if (quickRange) {
                        setFilters({ quickRange, from: '', to: '' })
                      } else {
                        setFilters({ quickRange: '', from: fromValue, to: toValue })
                      }
                    }}
                    className="h-8 w-[150px] text-xs"
                  >
                    {QUICK_RANGES.map((range) => (
                      <option key={range.id} value={range.id}>
                        {range.label}
                      </option>
                    ))}
                    <option value="">Personalizado</option>
                  </Select>
                </label>
                <div className="flex items-center gap-1">
                  <Input
                    type="date"
                    aria-label="Desde"
                    title="Desde"
                    value={fromValue}
                    onChange={(event) =>
                      setFilters({ quickRange: '', from: event.target.value, to: toValue })
                    }
                    className="h-8 w-[138px] text-xs"
                  />
                  <Input
                    type="date"
                    aria-label="Hasta"
                    title="Hasta"
                    value={toValue}
                    onChange={(event) =>
                      setFilters({ quickRange: '', from: fromValue, to: event.target.value })
                    }
                    className="h-8 w-[138px] text-xs"
                  />
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-muted">
                  Series
                  <Select
                    value={filters.series}
                    onChange={(event) =>
                      setFilters({ series: event.target.value as typeof filters.series })
                    }
                    className="h-8 w-[150px] text-xs"
                  >
                    <option value="both">Real y totalizado</option>
                    <option value="real">Solo real</option>
                    <option value="totalized">Solo totalizado</option>
                  </Select>
                </label>
                {filters.from ||
                filters.to ||
                filters.quickRange !== DEFAULT_FILTERS.quickRange ||
                filters.series !== 'both' ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={resetFilters}
                    aria-label="Limpiar filtros"
                    title="Limpiar filtros"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
                <span className="ml-auto hidden text-[11px] text-muted sm:block">
                  {settings.toleranceKwh} kWh / {settings.tolerancePct} % de tolerancia
                </span>
              </div>
            </div>
          </div>
        </header>

        {updateAvailable ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-accent/30 bg-accent/10 px-4 py-2 text-sm sm:px-6"
          >
            <span className="font-medium">Hay una versión nueva de la app.</span>
            <Button variant="primary" size="sm" onClick={() => void downloadUpdate()}>
              <Download className="h-3.5 w-3.5" />
              Descargar la nueva versión
            </Button>
          </div>
        ) : null}

        <main className="glow min-h-[calc(100vh-7rem)] px-4 py-4 sm:px-6 sm:py-6">
          {children}
        </main>
      </div>

      <ImportDialog />
      <Toast />
    </div>
  )
}
