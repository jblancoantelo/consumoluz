// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useEffect, useRef } from 'react'
import * as echarts from 'echarts/core'
import {
  BarChart,
  BoxplotChart,
  HeatmapChart,
  LineChart,
  PieChart,
  ScatterChart,
} from 'echarts/charts'
import {
  BrushComponent,
  CalendarComponent,
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { EChartsOption } from 'echarts'
import type { EChartsType } from 'echarts/core'
import { ORIENTATION_RESIZE_DELAYS, shouldResizeChart } from '../lib/chartResize'

echarts.use([
  BarChart,
  BoxplotChart,
  HeatmapChart,
  LineChart,
  PieChart,
  ScatterChart,
  BrushComponent,
  CalendarComponent,
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  VisualMapComponent,
  CanvasRenderer,
])

export type ChartOption = EChartsOption

export function EChart({
  option,
  height = 320,
  className,
  onEvents,
}: {
  option: ChartOption
  height?: number | string
  className?: string
  onEvents?: Record<string, (params: unknown) => void>
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<EChartsType | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const container = containerRef.current
    const chart = echarts.init(container, undefined, { renderer: 'canvas' })
    chartRef.current = chart

    let frame: number | null = null
    const timers = new Set<number>()

    const resizeNow = () => {
      frame = null
      if (!chartRef.current) return
      const width = container.clientWidth
      const height = container.clientHeight
      if (
        !shouldResizeChart(
          { width: chart.getWidth(), height: chart.getHeight() },
          { width, height },
        )
      ) {
        return
      }
      chart.resize()
    }

    // Se agrupan las peticiones en un frame para leer el layout ya actualizado
    // y evitar bucles de ResizeObserver.
    const scheduleResize = () => {
      if (frame != null) return
      frame = window.requestAnimationFrame(resizeNow)
    }

    // En móvil el cambio de orientación emite resize/orientationchange antes
    // de que el viewport acabe de estabilizarse; se reintenta unos instantes
    // después para que las gráficas recuperen el ancho correcto.
    const scheduleOrientationResize = () => {
      scheduleResize()
      for (const delay of ORIENTATION_RESIZE_DELAYS) {
        const timer = window.setTimeout(() => {
          timers.delete(timer)
          scheduleResize()
        }, delay)
        timers.add(timer)
      }
    }

    const observer = new ResizeObserver(scheduleResize)
    observer.observe(container)
    window.addEventListener('resize', scheduleResize)
    window.addEventListener('orientationchange', scheduleOrientationResize)
    window.visualViewport?.addEventListener('resize', scheduleResize)

    // Zoom por selección: al terminar de arrastrar con la herramienta de
    // selección, se aplica el rango al dataZoom y se sale del modo brush.
    const endBrush = () => {
      chart.dispatchAction({ type: 'brush', areas: [] })
      chart.dispatchAction({
        type: 'takeGlobalCursor',
        key: 'brush',
        brushOption: { brushType: false },
      })
      chart.dispatchAction({ type: 'hideTip' })
    }

    const onBrushEnd = (params: unknown) => {
      const areas = (params as { areas?: Array<{ coordRange?: unknown[] }> }).areas
      const range = areas?.[0]?.coordRange

      const option = chart.getOption() as {
        dataZoom?: unknown[]
        xAxis?: Array<{ data?: unknown[] }>
      }

      const categoryData = option.xAxis?.[0]?.data
      const toIndex = (value: unknown): number => {
        if (Array.isArray(categoryData)) {
          const index = categoryData.indexOf(value)
          if (index >= 0) return index
        }
        return typeof value === 'number' ? value : Number.NaN
      }

      const first = range && range.length >= 2 ? toIndex(range[0]) : Number.NaN
      const second = range && range.length >= 2 ? toIndex(range[1]) : Number.NaN

      if (
        option.dataZoom?.length &&
        Number.isFinite(first) &&
        Number.isFinite(second) &&
        first !== second
      ) {
        chart.dispatchAction({
          type: 'dataZoom',
          startValue: Math.min(first, second),
          endValue: Math.max(first, second),
        })
      }

      // Se sale siempre del modo brush: si la selección no cubría un rango
      // válido (un solo punto, fuera del eje o eje sin zoom) el rectángulo
      // quedaría pintado y la herramienta seguiría capturando el ratón.
      endBrush()
    }

    chart.on('brushEnd', onBrushEnd)
    return () => {
      chart.off('brushEnd', onBrushEnd)
      observer.disconnect()
      window.removeEventListener('resize', scheduleResize)
      window.removeEventListener('orientationchange', scheduleOrientationResize)
      window.visualViewport?.removeEventListener('resize', scheduleResize)
      if (frame != null) window.cancelAnimationFrame(frame)
      for (const timer of timers) window.clearTimeout(timer)
      timers.clear()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    const toolbox = (option.toolbox ?? {}) as Record<string, unknown>
    const canBrush = Boolean(option.dataZoom)
    const feature = {
      saveAsImage: {
        title: 'Guardar PNG',
        pixelRatio: 2,
        backgroundColor: 'transparent',
        name: 'consumo-luz',
      },
      restore: { title: 'Restaurar zoom' },
      ...(canBrush
        ? {
            brush: {
              type: ['lineX', 'clear'],
              title: { lineX: 'Seleccionar zona para ampliar', clear: 'Quitar selección' },
            },
          }
        : {}),
      ...((toolbox.feature as Record<string, unknown> | undefined) ?? {}),
    }
    chart.setOption(
      {
        backgroundColor: 'transparent',
        animationDuration: 280,
        ...option,
        ...(canBrush
          ? {
              brush: {
                xAxisIndex: 'all' as const,
                brushType: 'lineX' as const,
                brushMode: 'single' as const,
                transformable: false,
                removeOnClick: true,
                throttleType: 'debounce' as const,
                throttleDelay: 200,
                ...((option.brush as Record<string, unknown> | undefined) ?? {}),
              },
            }
          : {}),
        toolbox: { ...toolbox, feature },
      },
      { notMerge: true },
    )
  }, [option])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !onEvents) return
    const entries = Object.entries(onEvents)
    for (const [event, handler] of entries) chart.on(event, handler)
    return () => {
      for (const [event, handler] of entries) chart.off(event, handler)
    }
  }, [onEvents])

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ height, width: '100%', minWidth: 0 }}
    />
  )
}
