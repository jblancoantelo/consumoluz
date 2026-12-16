// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AlertDismissal, AlertRule, AppSettings } from '../types'
import type { QuickRange } from '../lib/dates'

export type ViewId =
  | 'dashboard'
  | 'evolution'
  | 'hourly'
  | 'weekday'
  | 'calendar'
  | 'breakdown'
  | 'comparison'
  | 'alerts'
  | 'data'
  | 'settings'

export type SeriesMode = 'both' | 'real' | 'totalized'

export interface Filters {
  /** Rango rápido activo; cadena vacía cuando el usuario elige fechas a mano. */
  quickRange: QuickRange | ''
  from: string
  to: string
  series: SeriesMode
}

export const DEFAULT_FILTERS: Filters = {
  quickRange: '1m',
  from: '',
  to: '',
  series: 'both',
}

interface AppState {
  activeView: ViewId
  setActiveView: (view: ViewId) => void
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  importOpen: boolean
  setImportOpen: (open: boolean) => void
  settings: AppSettings
  updateSettings: (patch: Partial<AppSettings>) => void
  alertRules: AlertRule[]
  addRule: (rule: AlertRule) => void
  updateRule: (id: string, patch: Partial<AlertRule>) => void
  deleteRule: (id: string) => void
  setAlertRules: (rules: AlertRule[]) => void
  dismissals: AlertDismissal[]
  dismissAlert: (alertId: string, ruleId: string, hours?: number) => void
  restoreDismissal: (alertId: string) => void
  clearDismissals: () => void
  setDismissals: (dismissals: AlertDismissal[]) => void
  filters: Filters
  setFilters: (patch: Partial<Filters>) => void
  resetFilters: () => void
  toast: { message: string; type: 'success' | 'error' | 'info' } | null
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void
  clearToast: () => void
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  currency: 'EUR',
  priceP1: 0.18,
  priceP2: 0.14,
  priceP3: 0.1,
  fixedDaily: 0,
  taxPct: 21,
  toleranceKwh: 0.05,
  tolerancePct: 1,
  showReal: true,
  showEstimated: true,
  showTotalized: true,
  decimals: 2,
}

const now = () => new Date().toISOString()

export function createDefaultRules(): AlertRule[] {
  const createdAt = now()
  return [
    {
      id: 'trend-up-5d',
      name: 'Consumo en subida',
      type: 'trend',
      enabled: true,
      severity: 'warning',
      windowDays: 5,
      params: { direction: 'up', mode: 'consecutive', minDeltaPct: 2 },
      cooldownHours: 24,
      createdAt,
    },
    {
      id: 'trend-down-5d',
      name: 'Consumo en bajada',
      type: 'trend',
      enabled: true,
      severity: 'info',
      windowDays: 5,
      params: { direction: 'down', mode: 'consecutive', minDeltaPct: 2 },
      cooldownHours: 24,
      createdAt,
    },
    {
      id: 'spike-daily',
      name: 'Pico diario',
      type: 'spike',
      enabled: true,
      severity: 'warning',
      windowDays: 1,
      params: { factor: 1.5, baselineDays: 30 },
      cooldownHours: 24,
      createdAt,
    },
    {
      id: 'threshold-daily',
      name: 'Umbral diario',
      type: 'threshold',
      enabled: false,
      severity: 'warning',
      windowDays: 1,
      params: { operator: '>', value: 20 },
      cooldownHours: 24,
      createdAt,
    },
    {
      id: 'peak-hour',
      name: 'Hora con más peso',
      type: 'peakHour',
      enabled: false,
      severity: 'info',
      windowDays: 14,
      params: { sharePct: 20, topN: 3 },
      cooldownHours: 48,
      createdAt,
    },
    {
      id: 'peak-weekday',
      name: 'Día de la semana más alto',
      type: 'peakWeekday',
      enabled: false,
      severity: 'info',
      windowDays: 28,
      params: { factor: 1.3 },
      cooldownHours: 72,
      createdAt,
    },
    {
      id: 'weekend-high',
      name: 'Fin de semana alto',
      type: 'weekend',
      enabled: false,
      severity: 'info',
      windowDays: 28,
      params: { factor: 1.25 },
      cooldownHours: 72,
      createdAt,
    },
    {
      id: 'period-compare-7d',
      name: 'Comparación semanal',
      type: 'periodCompare',
      enabled: true,
      severity: 'warning',
      windowDays: 7,
      params: { deltaPct: 15 },
      cooldownHours: 24,
      createdAt,
    },
    {
      id: 'night-share',
      name: 'Consumo nocturno',
      type: 'nightShare',
      enabled: false,
      severity: 'info',
      windowDays: 30,
      params: { fromHour: 0, toHour: 6, sharePct: 35 },
      cooldownHours: 72,
      createdAt,
    },
    {
      id: 'estimated-share',
      name: 'Demasiados datos estimados',
      type: 'estimatedShare',
      enabled: false,
      severity: 'info',
      windowDays: 30,
      params: { maxPct: 50 },
      cooldownHours: 168,
      createdAt,
    },
    {
      id: 'missing-days',
      name: 'Huecos de datos',
      type: 'missingDays',
      enabled: true,
      severity: 'warning',
      windowDays: 60,
      params: { consecutiveDays: 2 },
      cooldownHours: 24,
      createdAt,
    },
    {
      id: 'data-mismatch',
      name: 'Real vs totalizado',
      type: 'dataMismatch',
      enabled: true,
      severity: 'warning',
      windowDays: 30,
      params: {},
      cooldownHours: 24,
      createdAt,
    },
    {
      id: 'source-conflict',
      name: 'Mes y semana no coinciden',
      type: 'sourceConflict',
      enabled: true,
      severity: 'warning',
      windowDays: 60,
      params: {},
      cooldownHours: 24,
      createdAt,
    },
  ]
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeView: 'dashboard',
      setActiveView: (activeView) => set({ activeView }),
      sidebarOpen: false,
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      importOpen: false,
      setImportOpen: (importOpen) => set({ importOpen }),
      settings: DEFAULT_SETTINGS,
      updateSettings: (patch) =>
        set((state) => ({ settings: { ...state.settings, ...patch } })),
      alertRules: createDefaultRules(),
      addRule: (rule) => set((state) => ({ alertRules: [...state.alertRules, rule] })),
      updateRule: (id, patch) =>
        set((state) => ({
          alertRules: state.alertRules.map((rule) =>
            rule.id === id ? { ...rule, ...patch } : rule,
          ),
        })),
      deleteRule: (id) =>
        set((state) => ({ alertRules: state.alertRules.filter((rule) => rule.id !== id) })),
      setAlertRules: (alertRules) => set({ alertRules }),
      dismissals: [],
      dismissAlert: (alertId, ruleId, hours = 24) =>
        set((state) => ({
          dismissals: [
            ...state.dismissals.filter((dismissal) => dismissal.id !== alertId),
            {
              id: alertId,
              ruleId,
              dismissedUntil: new Date(Date.now() + hours * 3600_000).toISOString(),
            },
          ],
        })),
      restoreDismissal: (alertId) =>
        set((state) => ({
          dismissals: state.dismissals.filter((dismissal) => dismissal.id !== alertId),
        })),
      clearDismissals: () => set({ dismissals: [] }),
      setDismissals: (dismissals) => set({ dismissals }),
      filters: { ...DEFAULT_FILTERS },
      setFilters: (patch) => set((state) => ({ filters: { ...state.filters, ...patch } })),
      resetFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),
      toast: null,
      showToast: (message, type = 'info') => set({ toast: { message, type } }),
      clearToast: () => set({ toast: null }),
    }),
    {
      name: 'consumoluz-ui',
      version: 2,
      migrate: (persistedState, version) => {
        const state = persistedState as { filters?: Partial<Filters> } & Record<string, unknown>
        if (!state?.filters) return persistedState as AppState
        const { from = '', to = '', series = 'both' } = state.filters
        const quickRange = state.filters.quickRange ?? (from || to ? '' : DEFAULT_FILTERS.quickRange)
        const filters: Filters = {
          quickRange: version < 2 && !from && !to ? DEFAULT_FILTERS.quickRange : quickRange,
          from,
          to,
          series,
        }
        return { ...state, filters } as AppState
      },
      partialize: (state) => ({
        activeView: state.activeView,
        settings: state.settings,
        alertRules: state.alertRules,
        dismissals: state.dismissals,
        filters: state.filters,
      }),
    },
  ),
)
