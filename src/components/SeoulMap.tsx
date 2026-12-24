import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Map as MLMap,
  Marker,
  NavigationControl,
  Popup,
  setWorkerUrl,
  type ExpressionSpecification,
  type GeoJSONSourceSpecification,
  type MapLayerMouseEvent,
} from 'maplibre-gl'
import { BusFront, Search, X } from 'lucide-react'
import {
  QUADRANT_META,
  QUADRANT_ORDER,
  ROUTE_CURRENT_DARK,
  ROUTE_CURRENT_LIGHT,
  ROUTE_PROPOSED_DARK,
  ROUTE_PROPOSED_LIGHT,
  SEOUL_CENTER,
  SEOUL_DEFAULT_ZOOM,
} from '../constants'
import type { AnalysisDataset, DongMetrics, QuadrantCode, SeoulGeoJSON } from '../types'
import { cn, formatBillion, formatSignedBillion } from '../utils/format'

setWorkerUrl(new URL(`${import.meta.env.BASE_URL}maplibre-gl-worker.mjs`, document.baseURI).href)

const HAN_RIVER_COORDS: [number, number][] = [
  [126.78, 37.595],
  [126.825, 37.579],
  [126.868, 37.562],
  [126.902, 37.541],
  [126.932, 37.53],
  [126.956, 37.523],
  [126.982, 37.515],
  [127.008, 37.519],
  [127.032, 37.532],
  [127.058, 37.528],
  [127.086, 37.522],
  [127.11, 37.545],
  [127.138, 37.565],
  [127.18, 37.575],
]

const STOP_LABEL_CONFIG: Record<
  string,
  { short: string; anchor: 'left' | 'right' | 'top' | 'bottom'; offset: [number, number] }
> = {
  'ff-gangnam': { short: '강남역', anchor: 'top', offset: [0, 9] },
  'ff-banpo': { short: '반포한강', anchor: 'top', offset: [0, 9] },
  'ff-seoul': { short: '서울역', anchor: 'right', offset: [-9, 6] },
  'ff-myeongdong': { short: '명동', anchor: 'left', offset: [9, 3] },
  'ff-ddp': { short: 'DDP', anchor: 'bottom', offset: [0, -9] },
  'ff-gwanghwamun': { short: '광화문', anchor: 'bottom', offset: [0, -9] },
  'ff-hongdae': { short: '홍대입구', anchor: 'bottom', offset: [0, -9] },
  'pr-wangsimni': { short: '왕십리', anchor: 'bottom', offset: [4, -9] },
  'pr-seongsu': { short: '성수', anchor: 'bottom', offset: [0, -9] },
  'pr-kondae': { short: '건대입구', anchor: 'left', offset: [9, -2] },
  'pr-jamsil': { short: '잠실', anchor: 'top', offset: [0, 9] },
  'pr-yeouido': { short: '여의도', anchor: 'left', offset: [9, 0] },
  'pr-yeongdeungpo': { short: '영등포', anchor: 'right', offset: [-9, 0] },
  'pr-sadang': { short: '사당', anchor: 'top', offset: [0, 9] },
}

const ROUTE_INFO: Record<string, { title: string; path: string; kind: 'current' | 'proposed' }> = {
  current: {
    title: '현재 심야버스 (반딧불이 01)',
    path: '강남역 → 반포한강 → 서울역 → 명동 → DDP → 광화문 → 홍대입구',
    kind: 'current',
  },
  proposedA: {
    title: '제안 심야버스 · 동부 연장 구간',
    path: 'DDP → 왕십리 → 성수 → 건대입구 → 잠실 → 삼성 → 강남역',
    kind: 'proposed',
  },
  proposedB: {
    title: '제안 심야버스 · 서부 연장 구간',
    path: '홍대입구 → 합정 → 여의도 → 영등포 → 노량진 → 사당',
    kind: 'proposed',
  },
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v))
}

/** Smooth 2D color ramp expression per quadrant based on normalized intensity (0..1) */
function buildQuadrantFillExpr(q: QuadrantCode, isDark: boolean): ExpressionSpecification {
  if (q === 'Q2') {
    // 심야 매출 부족: 부족분(gap)이 클수록 더 진한 코랄 레드
    return isDark
      ? ['interpolate', ['linear'], ['get', 'intensity'], 0, '#5a2d2a', 0.5, '#9d4841', 1, '#df6b61']
      : ['interpolate', ['linear'], ['get', 'intensity'], 0, '#f7d5d1', 0.5, '#e58f87', 1, '#c4463c']
  }
  if (q === 'Q1') {
    // 심야 활성 상권: 실제 매출 규모가 클수록 더 진한 차분한 블루
    return isDark
      ? ['interpolate', ['linear'], ['get', 'intensity'], 0, '#274261', 0.5, '#3e6d9e', 1, '#639ee0']
      : ['interpolate', ['linear'], ['get', 'intensity'], 0, '#d2e4f6', 0.5, '#8bb3dc', 1, '#2f6db3']
  }
  if (q === 'Q4') {
    // 기대 이상 상권: 예상보다 실제 매출이 많이 높을수록 더 진한 에메랄드 세이지
    return isDark
      ? ['interpolate', ['linear'], ['get', 'intensity'], 0, '#20473a', 0.5, '#35745d', 1, '#52b892']
      : ['interpolate', ['linear'], ['get', 'intensity'], 0, '#d3ede2', 0.5, '#82c2a9', 1, '#288562']
  }
  // Q3 야간 한산 지역: 차분한 회색 계열 (매출 차이 크기에 따라 미세한 명도 변화)
  return isDark
    ? ['interpolate', ['linear'], ['get', 'intensity'], 0, '#1f2530', 1, '#364052']
    : ['interpolate', ['linear'], ['get', 'intensity'], 0, '#ebeff4', 1, '#cbd4e0']
}

interface SeoulMapProps {
  geojson: SeoulGeoJSON
  dataset: AnalysisDataset
  theme: 'light' | 'dark'
  selectedAdmCd: string | null
  onSelect: (admCd: string, fly?: boolean) => void
  quadrantFilter: QuadrantCode | 'ALL'
  onQuadrantFilterChange: (q: QuadrantCode | 'ALL') => void
  showCurrentRoute: boolean
  onToggleCurrentRoute: (next: boolean) => void
  showProposedRoute: boolean
  onToggleProposedRoute: (next: boolean) => void
  flySignal?: number
}

export function SeoulMap({
  geojson,
  dataset,
  theme,
  selectedAdmCd,
  onSelect,
  quadrantFilter,
  onQuadrantFilterChange,
  showCurrentRoute,
  onToggleCurrentRoute,
  showProposedRoute,
  onToggleProposedRoute,
  flySignal,
}: SeoulMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MLMap | null>(null)
  const popupRef = useRef<Popup | null>(null)
  const markersRef = useRef<Marker[]>([])
  const hoveringRouteRef = useRef(false)
  const [mapReady, setMapReady] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)

  const isDark = theme === 'dark'

  const dongMap = useMemo(() => {
    const m = new Map<string, DongMetrics>()
    for (const d of dataset.dongs) m.set(d.adm_cd, d)
    return m
  }, [dataset.dongs])

  const dongByName = useMemo(() => {
    const m = new Map<string, DongMetrics>()
    for (const d of dataset.dongs) m.set(d.adm_nm, d)
    return m
  }, [dataset.dongs])

  const onSelectRef = useRef(onSelect)
  const dongMapRef = useRef(dongMap)
  const isDarkRef = useRef(isDark)
  onSelectRef.current = onSelect
  dongMapRef.current = dongMap
  isDarkRef.current = isDark

  const enrichedGeoJSON = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: geojson.features.map((f) => {
        const cd = String(f.properties.adm_cd || '')
        const d = dongMap.get(cd) || dongByName.get(f.properties.adm_nm)
        const q = d?.quadrant ?? 'Q3'
        const gap = d?.gap ?? 0
        const actual = d?.actual ?? 0

        // Intensity 0..1 within each category so deeper color = stronger revenue gap/scale
        let intensity = 0.25
        if (q === 'Q2') {
          intensity = clamp01((gap - 2) / 48)
        } else if (q === 'Q1') {
          intensity = clamp01((actual - 36) / 72)
        } else if (q === 'Q4') {
          intensity = clamp01((Math.abs(gap) - 3) / 20)
        } else {
          intensity = clamp01(Math.abs(gap) / 18)
        }

        return {
          type: 'Feature' as const,
          properties: {
            adm_cd: d?.adm_cd ?? cd,
            adm_nm: d?.adm_nm ?? f.properties.adm_nm,
            gu_nm: d?.gu_nm ?? f.properties.gu_nm ?? '',
            quadrant: q,
            expected: d?.expected ?? 0,
            actual,
            gap,
            intensity: Number(intensity.toFixed(3)),
          },
          geometry: f.geometry,
        }
      }),
    }
  }, [geojson, dongMap, dongByName])

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return dataset.dongs.filter((d) => d.quadrant === 'Q2').slice(0, 6)
    return dataset.dongs
      .filter(
        (d) =>
          d.adm_nm.toLowerCase().includes(q) ||
          d.gu_nm.toLowerCase().includes(q) ||
          d.full_nm.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [searchQuery, dataset.dongs])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const map = new MLMap({
      container: el,
      center: SEOUL_CENTER,
      zoom: SEOUL_DEFAULT_ZOOM,
      minZoom: 9.6,
      maxZoom: 14.5,
      pitch: 0,
      bearing: 0,
      pitchWithRotate: false,
      dragRotate: false,
      canvasContextAttributes: { antialias: true },
      attributionControl: false,
      style: {
        version: 8,
        name: 'Seoul Calm 2D Map',
        sources: {},
        layers: [
          {
            id: 'map-bg',
            type: 'background',
            paint: { 'background-color': '#f1f4f8' },
          },
        ],
      },
    })

    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')

    popupRef.current = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12,
      maxWidth: '260px',
    })

    map.on('load', () => {
      map.addSource('han-river', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: HAN_RIVER_COORDS },
        },
      })
      map.addLayer({
        id: 'han-river-core',
        type: 'line',
        source: 'han-river',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#d4e4f4',
          'line-width': 22,
          'line-opacity': 0.9,
        },
      })

      map.addSource('dongs', {
        type: 'geojson',
        data: enrichedGeoJSON as unknown as GeoJSONSourceSpecification['data'],
      })

      // Crisp 2D fill layer with intensity shading
      map.addLayer({
        id: 'dongs-fill',
        type: 'fill',
        source: 'dongs',
        paint: {
          'fill-color': [
            'case',
            ['==', ['get', 'quadrant'], 'Q2'], buildQuadrantFillExpr('Q2', false),
            ['==', ['get', 'quadrant'], 'Q1'], buildQuadrantFillExpr('Q1', false),
            ['==', ['get', 'quadrant'], 'Q4'], buildQuadrantFillExpr('Q4', false),
            buildQuadrantFillExpr('Q3', false),
          ],
          'fill-opacity': 0.9,
        },
      })

      map.addLayer({
        id: 'dongs-border',
        type: 'line',
        source: 'dongs',
        paint: {
          'line-color': 'rgba(255, 255, 255, 0.92)',
          'line-width': 0.85,
        },
      })

      map.addLayer({
        id: 'dongs-highlight',
        type: 'line',
        source: 'dongs',
        filter: ['==', ['get', 'adm_cd'], ''],
        paint: {
          'line-color': '#0f172a',
          'line-width': 2.6,
          'line-opacity': 0.98,
        },
      })

      // Proposed night bus routes (Vivid Violet dashed line + solid crisp casing)
      map.addSource('firefly-proposed', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { routeId: 'proposedA' },
              geometry: { type: 'LineString', coordinates: dataset.fireflyRoutes.proposedA },
            },
            {
              type: 'Feature',
              properties: { routeId: 'proposedB' },
              geometry: { type: 'LineString', coordinates: dataset.fireflyRoutes.proposedB },
            },
          ],
        },
      })
      map.addLayer({
        id: 'firefly-proposed-casing',
        type: 'line',
        source: 'firefly-proposed',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': 7.5,
          'line-opacity': 0.94,
        },
      })
      map.addLayer({
        id: 'firefly-proposed-line',
        type: 'line',
        source: 'firefly-proposed',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ROUTE_PROPOSED_LIGHT,
          'line-width': 3.6,
          'line-dasharray': [2.2, 1.5],
          'line-opacity': 0.98,
        },
      })
      map.addLayer({
        id: 'firefly-proposed-hit',
        type: 'line',
        source: 'firefly-proposed',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#000000',
          'line-width': 16,
          'line-opacity': 0,
        },
      })

      const proposedWaypoints = [
        ...dataset.fireflyRoutes.proposedA,
        ...dataset.fireflyRoutes.proposedB,
      ]
      map.addSource('firefly-proposed-waypoints', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: proposedWaypoints.map((coords) => ({
            type: 'Feature',
            properties: {},
            geometry: { type: 'Point', coordinates: coords },
          })),
        },
      })
      map.addLayer({
        id: 'firefly-proposed-waypoints-dots',
        type: 'circle',
        source: 'firefly-proposed-waypoints',
        paint: {
          'circle-radius': 3.2,
          'circle-color': ROUTE_PROPOSED_LIGHT,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1.5,
        },
      })

      // Current Firefly 01 night bus route (Bold Amber Gold solid line + crisp casing)
      map.addSource('firefly-current', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: { routeId: 'current' },
          geometry: { type: 'LineString', coordinates: dataset.fireflyRoutes.current },
        },
      })
      map.addLayer({
        id: 'firefly-current-casing',
        type: 'line',
        source: 'firefly-current',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': 8.2,
          'line-opacity': 0.96,
        },
      })
      map.addLayer({
        id: 'firefly-current-line',
        type: 'line',
        source: 'firefly-current',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ROUTE_CURRENT_LIGHT,
          'line-width': 4.2,
          'line-opacity': 1,
        },
      })
      map.addLayer({
        id: 'firefly-current-hit',
        type: 'line',
        source: 'firefly-current',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#000000',
          'line-width': 16,
          'line-opacity': 0,
        },
      })

      // Main Stop dots
      map.addSource('firefly-stops-pts', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: dataset.fireflyStops.map((s) => ({
            type: 'Feature',
            properties: { route: s.route },
            geometry: { type: 'Point', coordinates: s.coords },
          })),
        },
      })
      map.addLayer({
        id: 'firefly-stops-dots-proposed',
        type: 'circle',
        source: 'firefly-stops-pts',
        filter: ['==', ['get', 'route'], 'proposed'],
        paint: {
          'circle-radius': 5.2,
          'circle-color': '#f5f3ff',
          'circle-stroke-color': ROUTE_PROPOSED_LIGHT,
          'circle-stroke-width': 2.5,
        },
      })
      map.addLayer({
        id: 'firefly-stops-dots-current',
        type: 'circle',
        source: 'firefly-stops-pts',
        filter: ['==', ['get', 'route'], 'current'],
        paint: {
          'circle-radius': 5.4,
          'circle-color': '#ffffff',
          'circle-stroke-color': ROUTE_CURRENT_LIGHT,
          'circle-stroke-width': 2.6,
        },
      })

      // Crisp bus stop labels with distinct color dot per route
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = dataset.fireflyStops.map((stop) => {
        const cfg = STOP_LABEL_CONFIG[stop.id] ?? {
          short: stop.name.replace(' (제안)', ''),
          anchor: 'left' as const,
          offset: [9, 0] as [number, number],
        }
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.dataset.route = stop.route
        btn.className =
          'stop-pill inline-flex cursor-pointer select-none items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition'

        const dot = document.createElement('span')
        dot.className = 'stop-dot inline-block h-1.5 w-1.5 shrink-0 rounded-full'
        const txt = document.createElement('span')
        txt.textContent = cfg.short
        btn.appendChild(dot)
        btn.appendChild(txt)

        btn.addEventListener('click', (ev) => {
          ev.stopPropagation()
          const target = Array.from(dongMapRef.current.values()).find(
            (d) => d.adm_nm === stop.dongName
          )
          if (target) onSelectRef.current(target.adm_cd, true)
        })
        return new Marker({ element: btn, anchor: cfg.anchor, offset: cfg.offset })
          .setLngLat(stop.coords)
          .addTo(map)
      })

      // Route hover tooltips
      const showRoutePopup = (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0]
        if (!feat) return
        hoveringRouteRef.current = true
        map.getCanvas().style.cursor = 'pointer'
        const routeId = String((feat.properties as Record<string, unknown>).routeId || 'current')
        const info = ROUTE_INFO[routeId] ?? ROUTE_INFO.current
        const dark = isDarkRef.current
        const accent =
          info.kind === 'current'
            ? dark
              ? ROUTE_CURRENT_DARK
              : ROUTE_CURRENT_LIGHT
            : dark
              ? ROUTE_PROPOSED_DARK
              : ROUTE_PROPOSED_LIGHT
        const badgeText = info.kind === 'current' ? '심야버스 실선 · 운행 중 (23:20~02:10)' : '심야버스 점선 · 연장 제안'

        popupRef.current
          ?.setLngLat(e.lngLat)
          .setHTML(`
            <div style="min-width:195px;max-width:250px;">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
                <span style="display:inline-block;width:14px;height:0;border-top:${info.kind === 'current' ? '3px solid' : '3px dashed'} ${accent};"></span>
                <strong style="font-size:12px;">${info.title}</strong>
              </div>
              <div style="font-size:10px;opacity:0.72;margin-bottom:5px;">${badgeText}</div>
              <div style="font-size:11.5px;line-height:1.5;font-weight:500;">${info.path}</div>
            </div>
          `)
          .addTo(map)
      }

      for (const hitLayer of ['firefly-current-hit', 'firefly-proposed-hit']) {
        map.on('mousemove', hitLayer, showRoutePopup)
        map.on('mouseleave', hitLayer, () => {
          hoveringRouteRef.current = false
          map.getCanvas().style.cursor = ''
          popupRef.current?.remove()
        })
      }

      map.on('mousemove', 'dongs-fill', (e: MapLayerMouseEvent) => {
        if (hoveringRouteRef.current) return
        const feat = e.features?.[0]
        if (!feat) return
        map.getCanvas().style.cursor = 'pointer'
        const props = feat.properties as Record<string, string | number>
        const q = (props.quadrant as QuadrantCode) || 'Q3'
        const meta = QUADRANT_META[q]
        const dark = isDarkRef.current
        const col = dark ? meta.darkColor : meta.color
        const bg = dark ? meta.bgDark : meta.bgLight
        const expected = Number(props.expected)
        const actual = Number(props.actual)
        const gap = Number(props.gap)

        popupRef.current
          ?.setLngLat(e.lngLat)
          .setHTML(`
            <div style="min-width:162px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <strong style="font-size:13px;">${props.adm_nm}</strong>
                <span style="font-size:10px;padding:1px 6px;border-radius:99px;background:${bg};color:${col};font-weight:600;white-space:nowrap;">${meta.shortLabel}</span>
              </div>
              <div style="font-size:11px;opacity:0.65;margin:2px 0 6px;">${props.gu_nm}</div>
              <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px;">
                <span style="opacity:0.7;">예상 / 실제</span>
                <span style="font-family:'JetBrains Mono',monospace;">${formatBillion(expected)} / ${formatBillion(actual)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11px;padding-top:3px;border-top:1px solid rgba(100,116,139,0.2);">
                <span style="opacity:0.7;">매출 차이</span>
                <strong style="font-family:'JetBrains Mono',monospace;color:${gap > 15 ? col : 'inherit'};">${formatSignedBillion(gap)}</strong>
              </div>
            </div>
          `)
          .addTo(map)
      })

      map.on('mouseleave', 'dongs-fill', () => {
        if (hoveringRouteRef.current) return
        map.getCanvas().style.cursor = ''
        popupRef.current?.remove()
      })

      map.on('click', 'dongs-fill', (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0]
        if (!feat) return
        const code = String((feat.properties as Record<string, unknown>).adm_cd)
        onSelectRef.current(code, false)
      })

      setMapReady(true)
    })

    mapRef.current = map

    return () => {
      popupRef.current?.remove()
      markersRef.current.forEach((m) => m.remove())
      map.remove()
      mapRef.current = null
      setMapReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync colors, theme, quadrant filter, selection border, and bus route visibility
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    map.setPaintProperty('map-bg', 'background-color', isDark ? '#10141c' : '#f1f4f8')
    map.setPaintProperty('han-river-core', 'line-color', isDark ? '#1a2d45' : '#d4e4f4')
    map.setPaintProperty(
      'dongs-border',
      'line-color',
      isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.92)'
    )
    map.setPaintProperty('dongs-highlight', 'line-color', isDark ? '#f8fafc' : '#0f172a')

    const currColor = isDark ? ROUTE_CURRENT_DARK : ROUTE_CURRENT_LIGHT
    const propColor = isDark ? ROUTE_PROPOSED_DARK : ROUTE_PROPOSED_LIGHT
    const casingColor = isDark ? '#0e1015' : '#ffffff'

    map.setPaintProperty('firefly-current-line', 'line-color', currColor)
    map.setPaintProperty('firefly-current-casing', 'line-color', casingColor)
    map.setPaintProperty('firefly-stops-dots-current', 'circle-stroke-color', currColor)
    map.setPaintProperty('firefly-stops-dots-current', 'circle-color', isDark ? '#161922' : '#ffffff')

    map.setPaintProperty('firefly-proposed-line', 'line-color', propColor)
    map.setPaintProperty('firefly-proposed-casing', 'line-color', casingColor)
    map.setPaintProperty('firefly-proposed-waypoints-dots', 'circle-color', propColor)
    map.setPaintProperty('firefly-proposed-waypoints-dots', 'circle-stroke-color', casingColor)
    map.setPaintProperty('firefly-stops-dots-proposed', 'circle-stroke-color', propColor)
    map.setPaintProperty(
      'firefly-stops-dots-proposed',
      'circle-color',
      isDark ? '#1e1633' : '#f5f3ff'
    )

    const dimmed = isDark ? '#1a1f29' : '#eaeff4'

    const fillColorExpr: ExpressionSpecification =
      quadrantFilter === 'ALL'
        ? [
            'case',
            ['==', ['get', 'quadrant'], 'Q2'], buildQuadrantFillExpr('Q2', isDark),
            ['==', ['get', 'quadrant'], 'Q1'], buildQuadrantFillExpr('Q1', isDark),
            ['==', ['get', 'quadrant'], 'Q4'], buildQuadrantFillExpr('Q4', isDark),
            buildQuadrantFillExpr('Q3', isDark),
          ]
        : [
            'case',
            ['==', ['get', 'quadrant'], quadrantFilter],
            buildQuadrantFillExpr(quadrantFilter, isDark),
            dimmed,
          ]

    map.setPaintProperty('dongs-fill', 'fill-color', fillColorExpr)

    map.setFilter(
      'dongs-highlight',
      selectedAdmCd ? ['==', ['get', 'adm_cd'], selectedAdmCd] : ['==', ['get', 'adm_cd'], '']
    )

    const currVis = showCurrentRoute ? 'visible' : 'none'
    const propVis = showProposedRoute ? 'visible' : 'none'
    for (const id of [
      'firefly-current-casing',
      'firefly-current-line',
      'firefly-current-hit',
      'firefly-stops-dots-current',
    ]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', currVis)
    }
    for (const id of [
      'firefly-proposed-casing',
      'firefly-proposed-line',
      'firefly-proposed-hit',
      'firefly-proposed-waypoints-dots',
      'firefly-stops-dots-proposed',
    ]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', propVis)
    }

    for (const m of markersRef.current) {
      const el = m.getElement()
      const isCurrent = el.dataset.route === 'current'
      el.style.display =
        (isCurrent && showCurrentRoute) || (!isCurrent && showProposedRoute) ? 'inline-flex' : 'none'
      el.style.background = isDark ? 'rgba(20,23,32,0.95)' : 'rgba(255,255,255,0.96)'
      el.style.color = isCurrent
        ? isDark
          ? '#fde68a'
          : '#92400e'
        : isDark
          ? '#e9d5ff'
          : '#5b21b6'
      el.style.border = isCurrent
        ? isDark
          ? '1px solid rgba(251,191,36,0.55)'
          : '1px solid rgba(217,119,6,0.45)'
        : isDark
          ? '1px solid rgba(192,132,252,0.55)'
          : '1px solid rgba(124,58,237,0.45)'
      el.style.boxShadow = isDark
        ? '0 2px 6px rgba(0,0,0,0.45)'
        : '0 1px 4px rgba(15,23,42,0.14)'

      const dot = el.querySelector('.stop-dot') as HTMLElement | null
      if (dot) {
        dot.style.backgroundColor = isCurrent ? currColor : propColor
      }
    }
  }, [mapReady, isDark, quadrantFilter, selectedAdmCd, showCurrentRoute, showProposedRoute])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !flySignal || !selectedAdmCd) return
    const target = dongMap.get(selectedAdmCd)
    if (!target) return
    map.flyTo({
      center: target.center,
      zoom: Math.max(map.getZoom(), 11.9),
      duration: 700,
      essential: true,
    })
  }, [flySignal, selectedAdmCd, dongMap, mapReady])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => mapRef.current?.resize())
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const currColor = isDark ? ROUTE_CURRENT_DARK : ROUTE_CURRENT_LIGHT
  const propColor = isDark ? ROUTE_PROPOSED_DARK : ROUTE_PROPOSED_LIGHT

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--map-bg)]">
      <div ref={containerRef} className="h-full w-full" />

      {/* Top clean toolbar */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-start justify-between gap-2">
        {/* Search + Quadrant Filter */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <div className="card-surface flex items-center gap-1.5 rounded-xl px-3 py-1.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 160)}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSearchOpen(true)
                }}
                placeholder="동네 검색 (예: 성수)"
                className="w-36 bg-transparent text-[12px] text-[var(--text)] placeholder:text-slate-400 focus:outline-none sm:w-40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {searchOpen && (
              <div className="card-surface absolute top-full left-0 z-30 mt-1.5 w-64 overflow-hidden rounded-xl shadow-xl">
                <div className="border-b border-[var(--border)] px-3 py-1.5 text-[10px] font-medium text-[var(--text-muted)]">
                  {searchQuery.trim() ? '검색 결과' : '심야 매출 부족 주요 동네'}
                </div>
                {searchResults.length === 0 ? (
                  <div className="px-3 py-3 text-[12px] text-[var(--text-muted)]">
                    일치하는 동네가 없습니다
                  </div>
                ) : (
                  <div className="max-h-56 overflow-auto py-1">
                    {searchResults.map((d) => {
                      const meta = QUADRANT_META[d.quadrant]
                      return (
                        <button
                          key={d.adm_cd}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault()
                            onSelect(d.adm_cd, true)
                            setSearchQuery('')
                            setSearchOpen(false)
                          }}
                          className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left transition hover:bg-[var(--surface-subtle)]"
                        >
                          <div className="min-w-0 truncate">
                            <span className="text-[12px] font-medium text-[var(--text)]">
                              {d.adm_nm}
                            </span>
                            <span className="ml-1.5 text-[11px] text-[var(--text-muted)]">
                              {d.gu_nm}
                            </span>
                          </div>
                          <span
                            className="shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                            style={{
                              color: isDark ? meta.darkColor : meta.color,
                              background: isDark ? meta.bgDark : meta.bgLight,
                            }}
                          >
                            {meta.shortLabel}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="card-surface flex items-center gap-0.5 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => onQuadrantFilterChange('ALL')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
                quadrantFilter === 'ALL'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
              )}
            >
              전체
            </button>
            {QUADRANT_ORDER.map((q) => {
              const meta = QUADRANT_META[q]
              const active = quadrantFilter === q
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => onQuadrantFilterChange(active ? 'ALL' : q)}
                  title={meta.summary}
                  className={cn(
                    'flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition',
                    active
                      ? 'bg-[var(--surface-subtle)] text-[var(--text)] ring-1 ring-[var(--border-strong)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                  )}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: isDark ? meta.darkColor : meta.color }}
                  />
                  <span className="hidden whitespace-nowrap xl:inline">{meta.shortLabel}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right: Clear Night Bus route toggles with Bus icon */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleCurrentRoute(!showCurrentRoute)}
            title="현재 운행 중인 반딧불이 01 심야버스 (노선에 마우스를 올리면 경유 구간을 볼 수 있습니다)"
            className={cn(
              'card-surface flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition',
              showCurrentRoute
                ? 'text-amber-800 ring-1 ring-amber-500/50 dark:text-amber-300'
                : 'text-[var(--text-muted)] opacity-70'
            )}
          >
            <BusFront className="h-3.5 w-3.5 shrink-0" />
            <span
              className="inline-block h-[3px] w-3.5 rounded-full"
              style={{ backgroundColor: showCurrentRoute ? currColor : 'currentColor' }}
            />
            <span>현재 심야버스</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleProposedRoute(!showProposedRoute)}
            title="연장 제안 심야버스: 동부(왕십리·성수·건대·잠실) / 서부(여의도·영등포·사당)"
            className={cn(
              'card-surface flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition',
              showProposedRoute
                ? 'text-violet-800 ring-1 ring-violet-500/50 dark:text-violet-300'
                : 'text-[var(--text-muted)] opacity-70'
            )}
          >
            <BusFront className="h-3.5 w-3.5 shrink-0" />
            <span
              className="inline-block h-0 w-3.5 border-t-[3px] border-dashed"
              style={{ borderColor: showProposedRoute ? propColor : 'currentColor' }}
            />
            <span>제안 심야버스</span>
          </button>
        </div>
      </div>

      {/* Clear bottom-left legend covering 4 area types, intensity cue & 2 bus routes */}
      <div className="card-surface pointer-events-none absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-3 py-2 text-[11px] text-[var(--text-secondary)]">
        {QUADRANT_ORDER.map((q) => (
          <div key={q} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{
                backgroundColor: isDark ? QUADRANT_META[q].mapDark : QUADRANT_META[q].mapLight,
              }}
            />
            <span>{QUADRANT_META[q].label}</span>
          </div>
        ))}

        <span className="h-3 w-px bg-[var(--border-strong)]" />

        <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
          <span
            className="inline-block h-2.5 w-8 rounded-sm"
            style={{
              background: isDark
                ? 'linear-gradient(to right, #5a2d2a, #9d4841, #df6b61)'
                : 'linear-gradient(to right, #f7d5d1, #e58f87, #c4463c)',
            }}
          />
          <span>진할수록 차이 큼</span>
        </div>

        {(showCurrentRoute || showProposedRoute) && (
          <span className="h-3 w-px bg-[var(--border-strong)]" />
        )}

        {showCurrentRoute && (
          <div className="flex items-center gap-1 font-medium text-amber-800 dark:text-amber-300">
            <BusFront className="h-3 w-3" />
            <span
              className="inline-block h-[3px] w-3.5 rounded-full"
              style={{ backgroundColor: currColor }}
            />
            <span>현재 심야버스</span>
          </div>
        )}

        {showProposedRoute && (
          <div className="flex items-center gap-1 font-medium text-violet-800 dark:text-violet-300">
            <BusFront className="h-3 w-3" />
            <span
              className="inline-block h-0 w-3.5 border-t-[3px] border-dashed"
              style={{ borderColor: propColor }}
            />
            <span>제안 심야버스</span>
          </div>
        )}
      </div>
    </div>
  )
}
