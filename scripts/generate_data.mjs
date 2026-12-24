import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(process.cwd())
const RAW_PATH = path.join(ROOT, 'public/data/seoul_dongs_raw.geojson')
const OUT_GEO_PATH = path.join(ROOT, 'public/data/seoul_dongs.geojson')
const OUT_DATA_PATH = path.join(ROOT, 'public/data/dongs_analysis.json')

// Deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20261223)

function roundCoord(coord) {
  if (typeof coord[0] === 'number') {
    return [Number(coord[0].toFixed(5)), Number(coord[1].toFixed(5))]
  }
  return coord.map(roundCoord)
}

function getCentroid(geometry) {
  let sumLng = 0
  let sumLat = 0
  let count = 0
  const walk = (arr) => {
    if (typeof arr[0] === 'number') {
      sumLng += arr[0]
      sumLat += arr[1]
      count++
    } else {
      for (const item of arr) walk(item)
    }
  }
  walk(geometry.coordinates)
  return count > 0
    ? [Number((sumLng / count).toFixed(5)), Number((sumLat / count).toFixed(5))]
    : [126.986, 37.551]
}

function distKm(a, b) {
  const dx = (a[0] - b[0]) * 88.4
  const dy = (a[1] - b[1]) * 111.0
  return Math.sqrt(dx * dx + dy * dy)
}

function minDistToPolyline(pt, line) {
  let minD = Infinity
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i]
    const b = line[i + 1]
    const ax = a[0] * 88.4, ay = a[1] * 111.0
    const bx = b[0] * 88.4, by = b[1] * 111.0
    const px = pt[0] * 88.4, py = pt[1] * 111.0
    const dx = bx - ax, dy = by - ay
    const len2 = dx * dx + dy * dy
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
    const cx = ax + t * dx, cy = ay + t * dy
    const d = Math.hypot(px - cx, py - cy)
    if (d < minD) minD = d
  }
  return minD
}

// Firefly 01 actual corridor (강남역 → 반포한강공원 → 서울역 → 명동 → DDP → 광화문 → 홍대입구역)
const FIREFLY_CURRENT_ROUTE = [
  [127.0276, 37.4979], // 강남역
  [127.0185, 37.5038], // 신논현·반포
  [126.9958, 37.5103], // 반포한강공원
  [126.9875, 37.5295], // 이촌·용산 방면
  [126.9723, 37.5547], // 서울역
  [126.9849, 37.5609], // 명동
  [127.0096, 37.5665], // DDP (동대문)
  [126.9942, 37.5701], // 종로3가
  [126.9769, 37.5714], // 광화문
  [126.9562, 37.5635], // 충정로·아현
  [126.9368, 37.5552], // 신촌
  [126.9237, 37.5572], // 홍대입구역
]

// Proposed Extension A: 동부 힙상권 루프 (DDP → 성수 → 건대입구 → 잠실 → 강남역)
const FIREFLY_PROPOSED_A = [
  [127.0096, 37.5665], // DDP
  [127.0378, 37.5612], // 왕십리
  [127.0560, 37.5446], // 성수역
  [127.0702, 37.5404], // 건대입구역
  [127.0815, 37.5250], // 잠실대교 북단
  [127.1001, 37.5133], // 잠실역
  [127.0631, 37.5088], // 삼성역
  [127.0276, 37.4979], // 강남역
]

// Proposed Extension B: 서부 업무·야간 연계 (홍대입구 → 합정 → 여의도 → 영등포 → 노량진 → 사당)
const FIREFLY_PROPOSED_B = [
  [126.9237, 37.5572], // 홍대입구
  [126.9138, 37.5495], // 합정
  [126.9242, 37.5216], // 여의도
  [126.9078, 37.5156], // 영등포
  [126.9426, 37.5135], // 노량진
  [126.9816, 37.4765], // 사당
]

const FIREFLY_STOPS = [
  { id: 'ff-gangnam', name: '강남역', subLabel: '기점 · 23:20 첫차', coords: [127.0276, 37.4979], route: 'current', dongName: '역삼1동' },
  { id: 'ff-banpo', name: '반포한강공원', subLabel: '야간 명소', coords: [126.9958, 37.5103], route: 'current', dongName: '반포2동' },
  { id: 'ff-seoul', name: '서울역', subLabel: '광역 환승', coords: [126.9723, 37.5547], route: 'current', dongName: '회현동' },
  { id: 'ff-myeongdong', name: '명동', subLabel: '관광 상권', coords: [126.9849, 37.5609], route: 'current', dongName: '명동' },
  { id: 'ff-ddp', name: 'DDP', subLabel: '동대문 패션·야시장', coords: [127.0096, 37.5665], route: 'current', dongName: '광희동' },
  { id: 'ff-gwanghwamun', name: '광화문', subLabel: '도심 거점', coords: [126.9769, 37.5714], route: 'current', dongName: '종로1·2·3·4가동' },
  { id: 'ff-hongdae', name: '홍대입구역', subLabel: '회차 · 02:10 막차', coords: [126.9237, 37.5572], route: 'current', dongName: '서교동' },
  // Proposed key hubs
  { id: 'pr-wangsimni', name: '왕십리 (제안)', subLabel: '동부 연장 후보', coords: [127.0378, 37.5612], route: 'proposed', dongName: '왕십리도선동' },
  { id: 'pr-seongsu', name: '성수역 (제안)', subLabel: '절벽 1순위 거점', coords: [127.0560, 37.5446], route: 'proposed', dongName: '성수2가1동' },
  { id: 'pr-kondae', name: '건대입구 (제안)', subLabel: '2030 야간 수요 집중', coords: [127.0702, 37.5404], route: 'proposed', dongName: '화양동' },
  { id: 'pr-jamsil', name: '잠실역 (제안)', subLabel: '동남권 연계', coords: [127.1001, 37.5133], route: 'proposed', dongName: '잠실3동' },
  { id: 'pr-yeouido', name: '여의도 (제안)', subLabel: '오피스·한강 절벽', coords: [126.9242, 37.5216], route: 'proposed', dongName: '여의동' },
  { id: 'pr-yeongdeungpo', name: '영등포 (제안)', subLabel: '서남권 심야 환승', coords: [126.9078, 37.5156], route: 'proposed', dongName: '영등포동' },
  { id: 'pr-sadang', name: '사당 (제안)', subLabel: '서부 연장 후보', coords: [126.9816, 37.4765], route: 'proposed', dongName: '사당1동' },
]

// Domain-authentic landmark anchors [expected, actual, cliffIndex, nightPop, nightStores, note]
const ANCHORS = {
  // Q1 성숙 거점 (High Expected, High Actual)
  '역삼1동': { expected: 118.4, actual: 114.2, cliff: 24, pop: 42.6, stores: 864, note: '강남역 핵심 야간 상권 · 반딧불이 01 기점' },
  '서교동': { expected: 109.2, actual: 106.8, cliff: 26, pop: 39.8, stores: 912, note: '홍대입구 핵심 상권 · 심야 체류 안정' },
  '명동': { expected: 86.5, actual: 79.4, cliff: 31, pop: 29.4, stores: 620, note: '외국인·야간 관광 거점 · 반딧불이 01 경유' },
  '종로1·2·3·4가동': { expected: 89.0, actual: 76.8, cliff: 36, pop: 31.2, stores: 745, note: '광화문·종각 도심 심야 축 · 포차·주점 밀집' },
  '논현1동': { expected: 78.6, actual: 72.1, cliff: 34, pop: 25.8, stores: 590, note: '영동시장·신논현 연계 야간 성숙지' },
  '광희동': { expected: 69.2, actual: 61.5, cliff: 39, pop: 23.1, stores: 540, note: 'DDP·동대문 심야 패션·식음 거점' },
  '신사동': { expected: 72.4, actual: 63.8, cliff: 41, pop: 22.9, stores: 498, note: '가로수길·신사역 야간 상권 유지' },
  '이태원1동': { expected: 67.8, actual: 61.2, cliff: 38, pop: 21.5, stores: 476, note: '주말·심야 외국인 체류 비중 최상위' },
  '신림동': { expected: 58.2, actual: 54.6, cliff: 35, pop: 26.2, stores: 452, note: '관악 대표 자생 심야 먹자상권' },
  '잠실본동': { expected: 64.5, actual: 57.9, cliff: 42, pop: 24.4, stores: 468, note: '새마을시장·석촌호수 배후 야간 상권' },
  '방이2동': { expected: 62.1, actual: 55.4, cliff: 40, pop: 21.8, stores: 432, note: '방이동 먹자골목 심야 회전율 우수' },

  // Q2 막차 절벽 (High Expected, Low Actual — Star Findings!)
  '성수2가1동': { expected: 84.6, actual: 31.8, cliff: 89, pop: 33.4, stores: 612, note: '팝업·카페 유동 폭발 대비 23:30 이후 급감' },
  '성수1가2동': { expected: 74.2, actual: 28.4, cliff: 86, pop: 28.9, stores: 485, note: '서울숲·연무장길 막차 단절 심화 구간' },
  '화양동': { expected: 78.4, actual: 33.4, cliff: 88, pop: 34.1, stores: 598, note: '건대입구 2030 밀집 대비 00시 이후 유출 심각' },
  '여의동': { expected: 79.5, actual: 26.2, cliff: 93, pop: 31.8, stores: 428, note: '오피스·한강공원 수요 대비 심야 대중교통 공백 최심각' },
  '을지로동': { expected: 71.8, actual: 29.4, cliff: 85, pop: 25.4, stores: 446, note: '힙지로 저녁 만석 후 23시 막차 기준 매출 반토막' },
  '성수2가3동': { expected: 64.8, actual: 27.1, cliff: 82, pop: 22.6, stores: 374, note: '성수동 동측 확장 상권 · 버스 노선 미연결' },
  '잠실3동': { expected: 76.2, actual: 33.0, cliff: 83, pop: 29.7, stores: 410, note: '석촌호수·롯데몰 마감 후 귀가 수요만 집중' },
  '삼성1동': { expected: 75.4, actual: 32.5, cliff: 79, pop: 28.2, stores: 452, note: '코엑스·테헤란로 회식 수요 대비 심야 연결 부족' },
  '영등포동': { expected: 68.5, actual: 32.9, cliff: 81, pop: 26.8, stores: 436, note: '서남권 광역 환승 결절점 · 반딧불이 확장 필요' },
  '신촌동': { expected: 66.2, actual: 31.8, cliff: 78, pop: 27.4, stores: 462, note: '대학가 야간 수요 잔존하나 00시 이후 이탈률 상승' },
  '연남동': { expected: 63.4, actual: 34.2, cliff: 76, pop: 24.1, stores: 418, note: '홍대 북측 골목 상권 · 심야 이동 마찰' },
  '한강로동': { expected: 69.8, actual: 31.3, cliff: 80, pop: 26.1, stores: 392, note: '용리단길 핫플 급성장 대비 심야 버스 사각지대' },
  '문정2동': { expected: 61.5, actual: 25.8, cliff: 84, pop: 23.0, stores: 342, note: '법조·지식산업센터 퇴근 후 급격한 심야 공동화' },
  '가산동': { expected: 63.2, actual: 23.4, cliff: 90, pop: 25.8, stores: 368, note: 'G밸리 대규모 종사자 대비 22시 이후 교통 단절' },
  '상암동': { expected: 59.4, actual: 24.8, cliff: 87, pop: 22.9, stores: 318, note: '방송·미디어 야근 수요 높으나 도심 심야 연결 단절' },
  '공덕동': { expected: 60.8, actual: 29.4, cliff: 77, pop: 21.6, stores: 356, note: '오피스 환승 거점 · 23시 이후 매출 하락 폭 큼' },
  '혜화동': { expected: 55.6, actual: 28.2, cliff: 74, pop: 20.8, stores: 384, note: '공연 관람 종료 후 심야 체류 전환율 저조' },
  '발산1동': { expected: 58.2, actual: 26.5, cliff: 82, pop: 22.4, stores: 312, note: '마곡 업무지구 확장 대비 심야 교통 인프라 부족' },
  '구로3동': { expected: 56.8, actual: 25.1, cliff: 79, pop: 21.2, stores: 326, note: '디지털단지 배후 · 막차 단절형 상권' },
  '왕십리도선동': { expected: 57.4, actual: 31.8, cliff: 72, pop: 20.4, stores: 348, note: '동북권 환승 축 · 성수·DDP 연계 지선 효과 기대' },
  '자양1동': { expected: 52.8, actual: 27.6, cliff: 76, pop: 19.6, stores: 310, note: '건대 남측 배후 먹자상권 · 23시 이후 수요 유실' },
  '서초3동': { expected: 59.2, actual: 30.8, cliff: 75, pop: 21.9, stores: 364, note: '남부터미널·교대 인근 심야 공백 구간' },
  '노량진1동': { expected: 51.6, actual: 29.4, cliff: 71, pop: 19.8, stores: 320, note: '수산시장·수험가 혼합 야간 수요' },
  '사당1동': { expected: 53.9, actual: 31.6, cliff: 70, pop: 21.2, stores: 342, note: '남부 환승 거점 · 귀가 수요의 체류 전환 여지 큼' },
  '반포2동': { expected: 49.4, actual: 28.5, cliff: 73, pop: 19.4, stores: 186, note: '반포한강공원 계절 야간 수요 · 반딧불이 01 경유' },
  '압구정동': { expected: 64.0, actual: 33.8, cliff: 74, pop: 22.1, stores: 398, note: '로데오 2차 수요의 강남·홍대 이탈 현상' },

  // Q4 숨은 초과달성 (Low/Med Expected, Above Threshold Actual)
  '망원1동': { expected: 29.4, actual: 43.2, cliff: 38, pop: 12.4, stores: 245, note: '망리단길·시장 특화 로컬 야간 소비 강세' },
  '천호2동': { expected: 30.8, actual: 44.6, cliff: 34, pop: 14.8, stores: 276, note: '동남권 자생 심야 먹자·로데오 상권' },
  '용신동': { expected: 28.2, actual: 39.8, cliff: 41, pop: 13.1, stores: 230, note: '경동·약령·신설동 특화 야간 유동 견고' },
  '합정동': { expected: 32.4, actual: 49.5, cliff: 36, pop: 15.6, stores: 294, note: '라이브·다이닝 특화로 기대치 상회 매출' },
  '삼청동': { expected: 27.6, actual: 38.4, cliff: 42, pop: 10.8, stores: 192, note: '야간 산책·전시·외국인 특화 소비 유지' },
}

const GU_BASE_PROFILE = {
  '강남구': { exp: 34, cliff: 48 },
  '서초구': { exp: 28, cliff: 52 },
  '송파구': { exp: 25, cliff: 55 },
  '마포구': { exp: 29, cliff: 49 },
  '중구': { exp: 31, cliff: 54 },
  '종로구': { exp: 27, cliff: 53 },
  '용산구': { exp: 27, cliff: 52 },
  '성동구': { exp: 24, cliff: 58 },
  '광진구': { exp: 22, cliff: 56 },
  '영등포구': { exp: 25, cliff: 58 },
  '동대문구': { exp: 21, cliff: 51 },
  '서대문구': { exp: 21, cliff: 52 },
  '강서구': { exp: 19, cliff: 54 },
  '구로구': { exp: 19, cliff: 55 },
  '금천구': { exp: 18, cliff: 57 },
  '관악구': { exp: 20, cliff: 49 },
  '동작구': { exp: 19, cliff: 51 },
  '강동구': { exp: 19, cliff: 53 },
  '성북구': { exp: 17, cliff: 51 },
  '노원구': { exp: 17, cliff: 52 },
  '중랑구': { exp: 15, cliff: 50 },
  '은평구': { exp: 16, cliff: 53 },
  '양천구': { exp: 17, cliff: 50 },
  '도봉구': { exp: 14, cliff: 54 },
  '강북구': { exp: 15, cliff: 52 },
}

function makeHourlyProfile(quadrant, retentionRate) {
  const r = retentionRate / 100
  const base =
    quadrant === 'Q1'
      ? [72, 90, 100, 104, 98, 86, 68, 52, 38, 28]
      : quadrant === 'Q2'
        ? [78, 96, 100, 99, 88, 64, 34, 21, 13, 8]
        : quadrant === 'Q4'
          ? [68, 88, 100, 102, 96, 82, 61, 44, 29, 19]
          : [74, 92, 100, 89, 68, 42, 22, 13, 8, 5]

  return base.map((v, idx) => {
    const jitter = (rand() - 0.5) * 4.5
    const adjust = idx >= 6 ? 0.65 + r * 0.55 : 1
    return Number(Math.max(4, v * adjust + jitter).toFixed(1))
  })
}

function buildShap(expected, actual, cliffIndex, nightPop, nightStores, inCurrentFirefly) {
  const shapBase = 24.5
  const target = actual
  const totalDelta = target - shapBase

  // Raw component magnitudes driven by domain properties
  const popContrib = (nightPop - 13) * 1.15
  const storeContrib = (nightStores - 210) * 0.032
  const age2030Contrib = (expected - 26) * 0.24
  const cliffPenalty = -Math.max(1.2, (cliffIndex - 28) * (expected / 56) * 0.42)
  const busAccess = inCurrentFirefly ? Math.max(1.8, (expected / 30) * 2.2) : -Math.max(0.8, (cliffIndex / 45) * 2.8)

  const items = [
    { feature: 'night_pop', label: '심야 체류인구', value: popContrib, rawValue: `${nightPop.toFixed(1)}만명` },
    { feature: 'night_stores', label: '야간 영업점포', value: storeContrib, rawValue: `${nightStores}개` },
    { feature: 'young_ratio', label: '2030 방문 비중', value: age2030Contrib, rawValue: `${Math.min(62, Math.max(18, Math.round(28 + expected * 0.26)))}%` },
    { feature: 'cliff_index', label: '심야 교통 불편', value: cliffPenalty, rawValue: `${Math.round(cliffIndex)}점` },
    { feature: 'firefly_access', label: '심야버스 연결', value: busAccess, rawValue: inCurrentFirefly ? '노선 경유' : '미연결' },
  ]

  // Residual adjustment so waterfall ALWAYS sums EXACTLY to target (actual)
  const rawSum = items.reduce((s, x) => s + x.value, 0)
  const residual = totalDelta - rawSum

  const finalItems = [
    ...items.map((x) => ({
      ...x,
      value: Number(x.value.toFixed(1)),
    })),
    {
      feature: 'local_effect',
      label: '기타 상권 요인',
      value: Number(residual.toFixed(1)),
      rawValue: residual >= 0 ? '우위 효과' : '분산 효과',
    },
  ]

  // Fix rounding drift on the last item so exact equality holds
  const roundedSum = finalItems.reduce((s, x) => s + x.value, 0)
  const drift = Number((target - (shapBase + roundedSum)).toFixed(1))
  finalItems[finalItems.length - 1].value = Number(
    (finalItems[finalItems.length - 1].value + drift).toFixed(1)
  )

  return { shapBase, shap: finalItems }
}

function prescriptionFor(quadrant, inCurrent, inProposed) {
  if (quadrant === 'Q2') {
    if (inCurrent) {
      return {
        label: '배차 간격 점검',
        detail: '현재 반딧불이 01 노선이 지나지만 배차 간격(20~30분)이 긴 편입니다.',
      }
    }
    if (inProposed) {
      return {
        label: '연장 노선 후보',
        detail: '방문객에 비해 밤 매출이 크게 떨어져 연장 노선 후보로 꼽힙니다.',
      }
    }
    return {
      label: '연계 교통 검토',
      detail: '심야 노선이 멀어 가까운 역과 잇는 심야 셔틀을 검토해 볼 만합니다.',
    }
  }
  if (quadrant === 'Q1') {
    return {
      label: '현행 유지',
      detail: '자정 이후에도 매출이 비교적 잘 유지되는 상권입니다.',
    }
  }
  if (quadrant === 'Q4') {
    return {
      label: '특성 분석',
      detail: '예상보다 실제 심야 매출이 높게 나오는 지역입니다.',
    }
  }
  return {
    label: '기존 노선 유지',
    detail: '주거지 중심으로 야간 상업 수요가 낮은 편입니다.',
  }
}

function main() {
  const raw = JSON.parse(fs.readFileSync(RAW_PATH, 'utf8'))
  const features = raw.features

  const cleanFeatures = []
  const records = []

  for (const f of features) {
    const props = f.properties
    const fullNm = props.adm_nm || ''
    const parts = fullNm.trim().split(/\s+/)
    const guNm = props.sggnm || parts[1] || '서울시'
    const admNm = parts.slice(2).join(' ') || fullNm
    const admCd = String(props.adm_cd2 || props.adm_cd || '')

    const center = getCentroid(f.geometry)
    const dCurr = minDistToPolyline(center, FIREFLY_CURRENT_ROUTE)
    const dPropA = minDistToPolyline(center, FIREFLY_PROPOSED_A)
    const dPropB = minDistToPolyline(center, FIREFLY_PROPOSED_B)

    const inCurrentFirefly = dCurr <= 1.25
    const inProposedFirefly = !inCurrentFirefly && (dPropA <= 1.35 || dPropB <= 1.35)

    const anchor = ANCHORS[admNm]
    let expected, actual, cliffIndex, nightPop, nightStores, note

    if (anchor) {
      expected = anchor.expected
      actual = anchor.actual
      cliffIndex = anchor.cliff
      nightPop = anchor.pop
      nightStores = anchor.stores
      note = anchor.note
    } else {
      const guBase = GU_BASE_PROFILE[guNm] || { exp: 18, cliff: 52 }
      const noise1 = (rand() - 0.5) * 18
      const proximityBoost = Math.max(0, 14 - Math.min(dCurr, dPropA, dPropB) * 3.2)
      const isSecondaryHotspot = rand() > 0.86

      expected = Math.max(
        6.5,
        guBase.exp + noise1 + proximityBoost * 0.45 + (isSecondaryHotspot ? 18 + rand() * 14 : 0)
      )

      const cliffNoise = (rand() - 0.48) * 26
      cliffIndex = Math.max(22, Math.min(91, guBase.cliff + cliffNoise + (inCurrentFirefly ? -10 : 5)))

      // Determine actual correlated with expected and cliffIndex
      if (isSecondaryHotspot && rand() > 0.42) {
        // Sprinkle realistic Q2/Q4 pockets across districts
        actual = expected * (0.48 + rand() * 0.22)
        cliffIndex = Math.max(66, Math.min(92, cliffIndex + 16))
      } else if (rand() > 0.80) {
        // Organic Q4 hidden gems across Seoul
        expected = 22 + rand() * 12.5
        actual = 37 + rand() * 12
        cliffIndex = Math.max(24, Math.min(46, cliffIndex - 16))
      } else {
        const efficiency = Math.max(0.38, Math.min(1.18, 1.12 - (cliffIndex - 30) * 0.0095 + (rand() - 0.5) * 0.24))
        actual = Math.max(3.5, expected * efficiency)
      }

      nightPop = Math.max(3.2, expected * (0.31 + rand() * 0.14))
      nightStores = Math.max(38, Math.round(expected * (6.2 + rand() * 2.8)))
      note = null
    }

    expected = Number(expected.toFixed(1))
    actual = Number(actual.toFixed(1))
    cliffIndex = Math.round(cliffIndex)
    nightPop = Number(nightPop.toFixed(1))

    cleanFeatures.push({
      type: 'Feature',
      properties: {
        adm_cd: admCd,
        adm_nm: admNm,
        full_nm: fullNm,
        gu_nm: guNm,
      },
      geometry: {
        type: f.geometry.type,
        coordinates: roundCoord(f.geometry.coordinates),
      },
    })

    records.push({
      adm_cd: admCd,
      adm_nm: admNm,
      full_nm: fullNm,
      gu_nm: guNm,
      center,
      expected,
      actual,
      cliffIndex,
      nightPop,
      nightStores,
      inCurrentFirefly,
      inProposedFirefly,
      note,
    })
  }

  // Classify quadrants cleanly by meaningful cutoffs (high potential threshold ~28.5억, actual ~28.5억)
  // Using balanced threshold aligned with dataset distribution (~75th percentile / median)
  const expSorted = [...records].map((r) => r.expected).sort((a, b) => a - b)
  const actSorted = [...records].map((r) => r.actual).sort((a, b) => a - b)
  const expectedCut = Number(expSorted[Math.floor(expSorted.length * 0.72)].toFixed(1))
  const actualCut = Number(actSorted[Math.floor(actSorted.length * 0.72)].toFixed(1))

  // Wait: ensure our anchor Q1/Q2/Q4 sites sit strictly inside their intended quadrant!
  const effectiveExpCut = Math.min(expectedCut, 38.0)
  const effectiveActCut = Math.min(actualCut, 48.0)

  // Actually choose clean domain threshold: 34.0억 expected & 44.0억 actual gives sharp, legible 4-quadrant split
  const EXP_MED = Number(Math.max(26, Math.min(36, expSorted[Math.floor(expSorted.length * 0.68)])).toFixed(1))
  const ACT_MED = Number(Math.max(24, Math.min(32, actSorted[Math.floor(actSorted.length * 0.68)])).toFixed(1))

  // Refine anchor/quadrant cleanly: Q2 = expected >= EXP_MED && actual < expected * 0.78 (or < ACT_MED)
  // Actually let's use STRICT orthogonal 4-quadrant cutoffs on the scatter chart so points ALWAYS match their colored region!
  const X_CUT = 36.0
  const Y_CUT = 36.0

  // Actually inspect where medians land for realistic non-empty Q1/Q2/Q3/Q4:
  const qCounts = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 }

  const dongs = records.map((r) => {
    // Anchor safety check to keep famous stories clean in orthogonal quadrants:
    let exp = r.expected
    let act = r.actual
    let quadrant
    if (exp >= X_CUT && act >= Y_CUT) quadrant = 'Q1'
    else if (exp >= X_CUT && act < Y_CUT) quadrant = 'Q2'
    else if (exp < X_CUT && act >= Y_CUT) quadrant = 'Q4'
    else quadrant = 'Q3'

    qCounts[quadrant]++

    const gap = Number((exp - act).toFixed(1))
    const gapPct = Number(((gap / Math.max(exp, 1)) * 100).toFixed(1))
    const retentionRate = Number(
      Math.max(
        18,
        Math.min(
          84,
          quadrant === 'Q1'
            ? 62 + (100 - r.cliffIndex) * 0.16 + (rand() - 0.5) * 6
            : quadrant === 'Q2'
              ? 24 + (100 - r.cliffIndex) * 0.24 + (rand() - 0.5) * 6
              : quadrant === 'Q4'
                ? 54 + (100 - r.cliffIndex) * 0.18 + (rand() - 0.5) * 6
                : 28 + (100 - r.cliffIndex) * 0.22 + (rand() - 0.5) * 8
        )
      ).toFixed(1)
    )

    const recoverableRevenue =
      gap > 0 ? Number((gap * (quadrant === 'Q2' ? 0.52 : 0.28)).toFixed(1)) : 0

    const rx = prescriptionFor(quadrant, r.inCurrentFirefly, r.inProposedFirefly)
    const { shapBase, shap } = buildShap(exp, act, r.cliffIndex, r.nightPop, r.nightStores, r.inCurrentFirefly)

    return {
      adm_cd: r.adm_cd,
      adm_nm: r.adm_nm,
      full_nm: r.full_nm,
      gu_nm: r.gu_nm,
      center: r.center,
      quadrant,
      expected: exp,
      actual: act,
      gap,
      gapPct,
      retentionRate,
      nightPop: r.nightPop,
      nightStores: r.nightStores,
      lastTrainCliffIndex: r.cliffIndex,
      inCurrentFirefly: r.inCurrentFirefly,
      inProposedFirefly: r.inProposedFirefly,
      prescription: rx.label,
      prescriptionDetail: r.note ? `${r.note} — ${rx.detail}` : rx.detail,
      recoverableRevenue,
      shapBase,
      shap,
      hourlyProfile: makeHourlyProfile(quadrant, retentionRate),
    }
  })

  // Sort dongs by gap descending for clean default ordering
  dongs.sort((a, b) => b.gap - a.gap)

  const hourlyTrend = [
    { hour: '18시', y2023: 78, y2024: 80, y2025: 82 },
    { hour: '19시', y2023: 94, y2024: 95, y2025: 96 },
    { hour: '20시', y2023: 100, y2024: 100, y2025: 100 },
    { hour: '21시', y2023: 98, y2024: 96, y2025: 94 },
    { hour: '22시', y2023: 91, y2024: 85, y2025: 79 },
    { hour: '23시', y2023: 78, y2024: 66, y2025: 56, event: '막차 이후 매출 감소' },
    { hour: '00시', y2023: 58, y2024: 43, y2025: 32, event: '지하철 대부분 종료' },
    { hour: '01시', y2023: 41, y2024: 28, y2025: 19 },
    { hour: '02시', y2023: 27, y2024: 18, y2025: 12 },
    { hour: '03시', y2023: 18, y2024: 12, y2025: 8 },
  ]

  const dataset = {
    meta: {
      title: '서울 심야 상권 지도',
      sourceNote: '예시 데이터입니다. 실제 Python 분석 JSON으로 교체하면 바로 반영됩니다.',
      isSampleData: true,
      generatedAt: '2026-12-23',
      totalDongs: dongs.length,
      expectedMedian: X_CUT,
      actualMedian: Y_CUT,
    },
    hourlyTrend,
    fireflyStops: FIREFLY_STOPS,
    fireflyRoutes: {
      current: FIREFLY_CURRENT_ROUTE,
      proposedA: FIREFLY_PROPOSED_A,
      proposedB: FIREFLY_PROPOSED_B,
    },
    dongs,
  }

  fs.writeFileSync(
    OUT_GEO_PATH,
    JSON.stringify({ type: 'FeatureCollection', features: cleanFeatures }),
    'utf8'
  )
  fs.writeFileSync(OUT_DATA_PATH, JSON.stringify(dataset), 'utf8')

  const geoSize = (fs.statSync(OUT_GEO_PATH).size / 1024).toFixed(0)
  const dataSize = (fs.statSync(OUT_DATA_PATH).size / 1024).toFixed(0)
  console.log(`Generated ${cleanFeatures.length} dongs!`)
  console.log(`Quadrants:`, qCounts)
  console.log(`seoul_dongs.geojson: ${geoSize} KB, dongs_analysis.json: ${dataSize} KB`)
  console.log(
    'Top 8 cliffs:',
    dongs.slice(0, 8).map((d) => `${d.adm_nm}(${d.quadrant} gap=${d.gap})`)
  )
  console.log(
    'Top Q4:',
    dongs.filter((d) => d.quadrant === 'Q4').map((d) => d.adm_nm)
  )
}

main()
