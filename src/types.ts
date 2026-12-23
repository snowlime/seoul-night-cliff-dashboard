export type QuadrantCode = 'Q1' | 'Q2' | 'Q3' | 'Q4'

export interface ShapItem {
  feature: string
  label: string
  value: number // positive increases predicted night sales, negative reduces it (in 억원)
  rawValue?: string
}

export interface DongMetrics {
  /** 행정동 코드 (GeoJSON adm_cd / adm_cd2 와 매칭) */
  adm_cd: string
  /** 행정동 이름 (예: 역삼1동) */
  adm_nm: string
  /** 전체 명칭 (예: 서울특별시 강남구 역삼1동) */
  full_nm: string
  /** 자치구 이름 (예: 강남구) */
  gu_nm: string
  /** 중심 좌표 [lng, lat] */
  center: [number, number]
  /** 4사분면 분류 */
  quadrant: QuadrantCode
  /** 기대 심야 매출 (모델 예측·잠재력, 억원/월) */
  expected: number
  /** 실제 심야 매출 (23시~03시 카드매출 기준, 억원/월) */
  actual: number
  /** 수요 갭 (expected - actual, 양수면 막차 절벽/미충족 수요) */
  gap: number
  /** 갭 비율 (%) */
  gapPct: number
  /** 22~23시 대비 00~01시 매출 잔존율 (%) */
  retentionRate: number
  /** 심야 체류인구 (만 명/월) */
  nightPop: number
  /** 야간 영업 점포 수 */
  nightStores: number
  /** 대중교통 막차 단절 지수 (0~100, 높을수록 심각) */
  lastTrainCliffIndex: number
  /** 반딧불이 01 현행 노선 커버 여부 */
  inCurrentFirefly: boolean
  /** 제안 확장 노선 포함 여부 */
  inProposedFirefly: boolean
  /** 처방 정책 라벨 */
  prescription: string
  /** 처방 상세 설명 */
  prescriptionDetail: string
  /** 추정 월간 매출 회복 잠재액 (억원) */
  recoverableRevenue: number
  /** SHAP 기준값 (서울 평균 기대 심야매출, 억원) */
  shapBase: number
  /** SHAP 기여 요인 목록 */
  shap: ShapItem[]
  /** 시간대별 매출 지수 (18시 ~ 03시, 10개 포인트, 20시=100 기준) */
  hourlyProfile: number[]
}

export interface FireflyStop {
  id: string
  name: string
  subLabel: string
  coords: [number, number]
  route: 'current' | 'proposed'
  dongName: string
}

export interface HourlyTrendPoint {
  hour: string
  y2023: number
  y2024: number
  y2025: number
  event?: string
}

export interface AnalysisDataset {
  meta: {
    title: string
    sourceNote: string
    isSampleData: boolean
    generatedAt: string
    totalDongs: number
    expectedMedian: number
    actualMedian: number
  }
  hourlyTrend: HourlyTrendPoint[]
  fireflyStops: FireflyStop[]
  fireflyRoutes: {
    current: [number, number][]
    proposedA: [number, number][]
    proposedB: [number, number][]
  }
  dongs: DongMetrics[]
}

export interface SeoulGeoJSON {
  type: 'FeatureCollection'
  features: Array<{
    type: 'Feature'
    properties: {
      adm_cd?: string
      adm_cd2?: string
      adm_nm: string
      sggnm?: string
      sidonm?: string
      gu_nm?: string
      short_nm?: string
      [key: string]: unknown
    }
    geometry: {
      type: 'Polygon' | 'MultiPolygon'
      coordinates: unknown
    }
  }>
}
