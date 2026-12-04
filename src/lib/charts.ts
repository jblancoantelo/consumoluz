// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useEffect, useState } from 'react'
import { useAppStore } from '../store/useAppStore'

export const CHART_COLORS = {
  real: '#22c55e',
  totalized: '#f59e0b',
  estimated: '#f59e0b',
  p1: '#ef4444',
  p2: '#3b82f6',
  p3: '#10b981',
  accent: '#818cf8',
  accent2: '#a78bfa',
  danger: '#f87171',
  info: '#38bdf8',
  muted: '#94a3b8',
}

export function useIsDark(): boolean {
  const theme = useAppStore((state) => state.settings.theme)
  const [systemDark, setSystemDark] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(prefers-color-scheme: dark)').matches,
  )
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return theme === 'dark' || (theme === 'system' && systemDark)
}

export function chartTheme(dark: boolean) {
  return {
    dark,
    text: dark ? '#94a3b8' : '#64748b',
    textStrong: dark ? '#e6edf7' : '#0f172a',
    grid: dark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)',
    axis: dark ? 'rgba(148,163,184,0.25)' : 'rgba(15,23,42,0.15)',
    tooltipBg: dark ? '#0d1526' : '#ffffff',
    tooltipBorder: dark ? '#1e2d47' : '#dbe3ee',
    area: dark ? 'rgba(34,197,94,0.18)' : 'rgba(22,163,74,0.12)',
  }
}

export function axisCommon(theme: ReturnType<typeof chartTheme>) {
  return {
    axisLine: { lineStyle: { color: theme.axis } },
    axisTick: { show: false },
    axisLabel: { color: theme.text, fontSize: 10 },
    splitLine: { lineStyle: { color: theme.grid, type: 'dashed' as const } },
  }
}

export function tooltipCommon(theme: ReturnType<typeof chartTheme>) {
  return {
    backgroundColor: theme.tooltipBg,
    borderColor: theme.tooltipBorder,
    borderWidth: 1,
    textStyle: { color: theme.textStrong, fontSize: 12 },
    extraCssText: 'box-shadow: 0 12px 32px rgba(0,0,0,.25); border-radius: 12px;',
  }
}

export function legendCommon(theme: ReturnType<typeof chartTheme>) {
  return {
    textStyle: { color: theme.text, fontSize: 11 },
    icon: 'roundRect',
    itemWidth: 10,
    itemHeight: 8,
    top: 0,
  }
}

export function zoomCommon(theme: ReturnType<typeof chartTheme>) {
  return [
    { type: 'inside' as const, xAxisIndex: 0, filterMode: 'none' as const },
    {
      type: 'slider' as const,
      xAxisIndex: 0,
      height: 16,
      bottom: 4,
      borderColor: 'transparent',
      backgroundColor: theme.dark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)',
      fillerColor: theme.dark ? 'rgba(129,140,248,0.18)' : 'rgba(99,102,241,0.14)',
      handleStyle: { color: CHART_COLORS.accent },
      textStyle: { color: theme.text, fontSize: 9 },
      dataBackground: {
        lineStyle: { color: theme.axis },
        areaStyle: { color: theme.grid },
      },
      selectedDataBackground: {
        lineStyle: { color: CHART_COLORS.accent },
        areaStyle: { color: 'rgba(129,140,248,0.18)' },
      },
    },
  ]
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value == null || Number.isNaN(value)) return '—'
  return value.toLocaleString('es-ES', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatKwh(value: number | null | undefined, decimals = 2): string {
  if (value == null || Number.isNaN(value)) return '—'
  return `${formatNumber(value, decimals)} kWh`
}

/**
 * Formateador para los tooltips de ECharts. Los valores ausentes llegan como
 * null y no deben mostrarse como "NaN kWh".
 */
export function kwhTooltipFormatter(value: unknown): string {
  if (value == null) return '—'
  const numeric = Number(value)
  return Number.isFinite(numeric) ? formatKwh(numeric) : '—'
}

export function formatPct(value: number | null | undefined, decimals = 1): string {
  if (value == null || Number.isNaN(value)) return '—'
  return `${value >= 0 ? '+' : ''}${formatNumber(value, decimals)} %`
}

export function formatMoney(value: number | null | undefined, currency = 'EUR', decimals = 2): string {
  if (value == null || Number.isNaN(value)) return '—'
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function shortDate(iso: string): string {
  const [, month, day] = iso.split('-')
  return `${day}/${month}`
}

export function longDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  return `${day}/${month}/${year}`
}
