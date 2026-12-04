// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { lazy, Suspense } from 'react'
import { Layout } from './components/Layout'
import { useAppStore } from './store/useAppStore'

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
)
const EvolutionPage = lazy(() =>
  import('./pages/EvolutionPage').then((module) => ({ default: module.EvolutionPage })),
)
const HourlyPage = lazy(() =>
  import('./pages/HourlyPage').then((module) => ({ default: module.HourlyPage })),
)
const WeekdayPage = lazy(() =>
  import('./pages/WeekdayPage').then((module) => ({ default: module.WeekdayPage })),
)
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((module) => ({ default: module.CalendarPage })),
)
const BreakdownPage = lazy(() =>
  import('./pages/BreakdownPage').then((module) => ({ default: module.BreakdownPage })),
)
const ComparisonPage = lazy(() =>
  import('./pages/ComparisonPage').then((module) => ({ default: module.ComparisonPage })),
)
const AlertsPage = lazy(() =>
  import('./pages/AlertsPage').then((module) => ({ default: module.AlertsPage })),
)
const DataPage = lazy(() =>
  import('./pages/DataPage').then((module) => ({ default: module.DataPage })),
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })),
)

const VIEWS = {
  dashboard: DashboardPage,
  evolution: EvolutionPage,
  hourly: HourlyPage,
  weekday: WeekdayPage,
  calendar: CalendarPage,
  breakdown: BreakdownPage,
  comparison: ComparisonPage,
  alerts: AlertsPage,
  data: DataPage,
  settings: SettingsPage,
} as const

function PageFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent" />
        Cargando vista…
      </div>
    </div>
  )
}

export default function App() {
  const activeView = useAppStore((state) => state.activeView)
  const ActivePage = VIEWS[activeView] ?? DashboardPage

  return (
    <Layout>
      <Suspense fallback={<PageFallback />}>
        <ActivePage />
      </Suspense>
    </Layout>
  )
}
