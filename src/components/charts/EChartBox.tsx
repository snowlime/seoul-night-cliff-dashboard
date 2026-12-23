import { useEffect, useRef } from 'react'
import * as echarts from 'echarts'

interface EChartBoxProps {
  option: echarts.EChartsCoreOption
  className?: string
  onChartClick?: (params: unknown) => void
  onChartMouseOver?: (params: unknown) => void
  onChartMouseOut?: () => void
}

export function EChartBox({
  option,
  className,
  onChartClick,
  onChartMouseOver,
  onChartMouseOut,
}: EChartBoxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const clickCbRef = useRef(onChartClick)
  const overCbRef = useRef(onChartMouseOver)
  const outCbRef = useRef(onChartMouseOut)

  clickCbRef.current = onChartClick
  overCbRef.current = onChartMouseOver
  outCbRef.current = onChartMouseOut

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const instance = echarts.init(el, undefined, { renderer: 'canvas' })
    chartRef.current = instance

    instance.on('click', (params) => clickCbRef.current?.(params))
    instance.on('mouseover', (params) => overCbRef.current?.(params))
    instance.on('mouseout', () => outCbRef.current?.())

    const ro = new ResizeObserver(() => {
      if (chartRef.current && !chartRef.current.isDisposed()) {
        chartRef.current.resize()
      }
    })
    ro.observe(el)

    return () => {
      ro.disconnect()
      instance.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const instance = chartRef.current
    if (!instance || instance.isDisposed()) return
    instance.setOption(option, { notMerge: true, lazyUpdate: true })
  }, [option])

  return <div ref={containerRef} className={className} />
}
