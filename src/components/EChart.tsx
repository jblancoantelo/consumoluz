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
    const chart = echarts.init(containerRef.current, undefined, { renderer: 'canvas' })
    chartRef.current = chart
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(containerRef.current)
    return () => {
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    const toolbox = (option.toolbox ?? {}) as Record<string, unknown>
    const feature = {
      saveAsImage: {
        title: 'Guardar PNG',
        pixelRatio: 2,
        backgroundColor: 'transparent',
        name: 'consumo-luz',
      },
      restore: { title: 'Restaurar zoom' },
      ...((toolbox.feature as Record<string, unknown> | undefined) ?? {}),
    }
    chart.setOption(
      {
        backgroundColor: 'transparent',
        animationDuration: 280,
        ...option,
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

  return <div ref={containerRef} className={className} style={{ height, width: '100%' }} />
}
