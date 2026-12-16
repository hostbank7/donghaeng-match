/**
 * 샘플 데이터
 * - 서로 다른 지역/날짜의 행사 3곳 (월미도·송도는 같은 날 열려 중복 신청 차단을 시연)
 * - 일부 업종 마감, 신청 대기/확정/반려 건, 패널티 셀러 포함
 */
import type {
  Application,
  Booth,
  Category,
  Database,
  DocumentChecks,
  MarketEvent,
  Seller,
  SellerPenalty,
  ZoneType,
} from "../domain/types";

export const DB_VERSION = 1;

const categories: Category[] = [
  { id: "c-bunsik", name: "분식", emoji: "🍢", zone: "FOOD_TRUCK" },
  { id: "c-coffee", name: "커피/음료", emoji: "☕", zone: "FOOD_TRUCK" },
  { id: "c-skewer", name: "닭꼬치/튀김", emoji: "🍗", zone: "FOOD_TRUCK" },
  { id: "c-dessert", name: "디저트/간식", emoji: "🧁", zone: "FOOD_TRUCK" },
  { id: "c-meal", name: "식사류(버거·덮밥)", emoji: "🍔", zone: "FOOD_TRUCK" },
  { id: "c-craft", name: "수공예/일반부스", emoji: "🧶", zone: "GENERAL" },
  { id: "c-fashion", name: "의류/잡화", emoji: "👜", zone: "GENERAL" },
  { id: "c-kids", name: "체험/키즈", emoji: "🎈", zone: "GENERAL" },
  { id: "c-farm", name: "농산물/가공식품", emoji: "🥬", zone: "GENERAL" },
];

// ───────── 부스 좌표 헬퍼 ─────────
function row(
  eventId: string,
  zone: ZoneType,
  numbers: number[],
  opt: { x: number; y: number; stepX?: number; stepY?: number; w: number; h: number },
  extra: Partial<Booth> = {},
): Booth[] {
  const prefix = zone === "FOOD_TRUCK" ? "F" : "G";
  return numbers.map((n, i) => ({
    id: `${eventId}-${prefix}${n}`,
    eventId,
    number: `${prefix}-${String(n).padStart(2, "0")}`,
    zone,
    x: opt.x + i * (opt.stepX ?? 0),
    y: opt.y + i * (opt.stepY ?? 0),
    w: opt.w,
    h: opt.h,
    hasPower: zone === "FOOD_TRUCK",
    vehicleAccess: zone === "FOOD_TRUCK",
    blocked: false,
    ...extra,
  }));
}

const patch = (booths: Booth[], id: string, p: Partial<Booth>) => {
  const b = booths.find((x) => x.id === id);
  if (b) Object.assign(b, p);
};

// e1 인천 월미도 — 바다 앞 산책로
const e1Booths: Booth[] = [
  ...row("e1", "FOOD_TRUCK", [1, 2, 3, 4, 5, 6], { x: 6, y: 12, stepX: 14.5, w: 11, h: 15 }),
  ...row("e1", "GENERAL", [1, 2, 3, 4, 5], { x: 10, y: 44, stepX: 16, w: 10, h: 11 }),
  ...row("e1", "GENERAL", [6, 7, 8, 9, 10], { x: 10, y: 60, stepX: 16, w: 10, h: 11 }),
];
patch(e1Booths, "e1-F1", { memo: "입구 정면, 380V 전기 가능" });
patch(e1Booths, "e1-F6", { memo: "화장실 옆, 진입로 좁음(1톤 이하)" });
patch(e1Booths, "e1-G1", { hasPower: true, memo: "전기 1구(500W)" });
patch(e1Booths, "e1-G10", { blocked: true, memo: "소화전 앞 — 이용 불가" });

// e2 송도 센트럴파크 — 잔디광장
const e2Booths: Booth[] = [
  ...row("e2", "FOOD_TRUCK", [1, 2, 3, 4, 5], { x: 4, y: 8, stepY: 17, w: 13, h: 12 }),
  ...row("e2", "GENERAL", [1, 2, 3, 4], { x: 26, y: 18, stepX: 13, w: 9.5, h: 11 }),
  ...row("e2", "GENERAL", [5, 6, 7, 8], { x: 26, y: 42, stepX: 13, w: 9.5, h: 11 }),
  ...row("e2", "GENERAL", [9, 10, 11, 12], { x: 26, y: 66, stepX: 13, w: 9.5, h: 11 }),
];
patch(e2Booths, "e2-F1", { memo: "공원 동문 진입, 전기 220V" });
patch(e2Booths, "e2-F5", { memo: "경사로 — 고임목 필수" });
patch(e2Booths, "e2-G12", { blocked: true, memo: "무대 음향 장비 자리" });

// e3 일산 아파트 — 단지 내 주차장
const e3Booths: Booth[] = [
  ...row("e3", "FOOD_TRUCK", [1, 2, 3, 4], { x: 10, y: 10, stepX: 21, w: 14, h: 15 }),
  ...row("e3", "GENERAL", [1, 2, 3, 4], { x: 12, y: 48, stepX: 20, w: 11, h: 12 }),
  ...row("e3", "GENERAL", [5, 6, 7, 8], { x: 12, y: 68, stepX: 20, w: 11, h: 12 }),
];
patch(e3Booths, "e3-F4", { memo: "지하주차장 출구 옆 — 높이 2.3m 제한" });
patch(e3Booths, "e3-G8", { blocked: true, memo: "단지 출입 동선 확보" });

const events: MarketEvent[] = [
  {
    id: "e1",
    name: "인천 월미도 주말 야시장",
    region: "인천 중구",
    venue: "월미도 문화의거리 해안산책로",
    address: "인천 중구 월미문화로 36",
    startDate: "2026-12-26",
    endDate: "2026-12-26",
    startTime: "15:00",
    endTime: "22:00",
    applyDeadline: "2026-12-22",
    description:
      "바다를 보며 즐기는 연말 야시장. 해 질 녘 방문객이 가장 많으며, 푸드트럭은 14시까지 입차 완료해 주세요.",
    status: "OPEN",
    floorPlan: { sample: "waterfront" },
    quotaCountMode: "OCCUPIED",
    quotas: [
      { categoryId: "c-bunsik", maxTeams: 1 },
      { categoryId: "c-coffee", maxTeams: 2 },
      { categoryId: "c-skewer", maxTeams: 1 },
      { categoryId: "c-dessert", maxTeams: 1 },
      { categoryId: "c-meal", maxTeams: 1 },
      { categoryId: "c-craft", maxTeams: 5 },
      { categoryId: "c-fashion", maxTeams: 2 },
      { categoryId: "c-kids", maxTeams: 2 },
    ],
    feeNote: "푸드트럭 5만원 · 일반부스 3만원 (현장 계좌이체, 확정 후 안내)",
    createdAt: "2026-11-20T09:00:00.000Z",
  },
  {
    id: "e2",
    name: "송도 센트럴파크 크리스마스 마켓",
    region: "인천 연수구",
    venue: "송도 센트럴파크 잔디광장",
    address: "인천 연수구 컨벤시아대로 160",
    startDate: "2026-12-26",
    endDate: "2026-12-27",
    startTime: "12:00",
    endTime: "20:00",
    applyDeadline: "2026-12-21",
    description: "이틀간 열리는 크리스마스 마켓. 양일 모두 참여 가능한 셀러만 신청해 주세요. 트리 점등식(18시) 진행.",
    status: "OPEN",
    floorPlan: { sample: "park" },
    quotaCountMode: "OCCUPIED",
    quotas: [
      { categoryId: "c-bunsik", maxTeams: 1 },
      { categoryId: "c-coffee", maxTeams: 2 },
      { categoryId: "c-skewer", maxTeams: 1 },
      { categoryId: "c-dessert", maxTeams: 2 },
      { categoryId: "c-meal", maxTeams: 1 },
      { categoryId: "c-craft", maxTeams: 5 },
      { categoryId: "c-fashion", maxTeams: 3 },
      { categoryId: "c-kids", maxTeams: 2 },
    ],
    feeNote: "푸드트럭 8만원(2일) · 일반부스 5만원(2일)",
    createdAt: "2026-11-25T09:00:00.000Z",
  },
  {
    id: "e3",
    name: "일산 호수마을 아파트 알뜰장터",
    region: "경기 고양시",
    venue: "호수마을 5단지 지상 주차장",
    address: "경기 고양시 일산동구 호수로 595",
    startDate: "2027-01-09",
    endDate: "2027-01-09",
    startTime: "10:00",
    endTime: "17:00",
    applyDeadline: "2027-01-05",
    description: "입주민 대상 생활 장터. 소음 민원 방지를 위해 발전기 사용 불가(전기 제공 부스만 이용).",
    status: "OPEN",
    floorPlan: { sample: "apartment" },
    quotaCountMode: "APPROVED",
    quotas: [
      { categoryId: "c-bunsik", maxTeams: 1 },
      { categoryId: "c-coffee", maxTeams: 1 },
      { categoryId: "c-skewer", maxTeams: 1 },
      { categoryId: "c-meal", maxTeams: 1 },
      { categoryId: "c-farm", maxTeams: 4 },
      { categoryId: "c-craft", maxTeams: 3 },
      { categoryId: "c-fashion", maxTeams: 3 },
      { categoryId: "c-kids", maxTeams: 2 },
    ],
    feeNote: "부스 이용료 무료 (관리사무소 협찬)",
    createdAt: "2026-12-01T09:00:00.000Z",
  },
];

const noPenalty = (): SellerPenalty => ({ warningCount: 0, noShowCount: 0, restricted: false, history: [] });

const seller = (
  id: string,
  ownerName: string,
  businessName: string,
  businessNumber: string,
  defaultCategoryId: string,
  extra: Partial<Seller> = {},
): Seller => ({
  id,
  ownerName,
  businessName,
  businessNumber,
  phone: `010-${String(1000 + Number(id.slice(1)) * 37).padStart(4, "0")}-${String(2000 + Number(id.slice(1)) * 113).slice(-4)}`,
  defaultCategoryId,
  penalty: noPenalty(),
  createdAt: "2026-10-01T00:00:00.000Z",
  ...extra,
});

const sellers: Seller[] = [
  seller("s1", "김민준", "민준이네 떡볶이", "123-45-10001", "c-bunsik", { vehicleNo: "12가 3456" }),
  seller("s2", "이서연", "서연 커피트럭", "123-45-10002", "c-coffee", { vehicleNo: "34나 5678" }),
  seller("s3", "박지훈", "불꽃 닭꼬치", "123-45-10003", "c-skewer", { vehicleNo: "56다 7890" }),
  seller("s4", "최유나", "유나공방", "123-45-10004", "c-craft"),
  seller("s5", "정하늘", "하늘 츄러스", "123-45-10005", "c-dessert", { vehicleNo: "78라 1234" }),
  seller("s6", "강도윤", "도윤 분식트럭", "123-45-10006", "c-bunsik", {
    vehicleNo: "90마 4321",
    penalty: {
      warningCount: 1,
      noShowCount: 0,
      restricted: false,
      history: [{ id: "p1", type: "WARNING", date: "2026-11-08", memo: "철수 시간 미준수(30분 초과)" }],
    },
  }),
  seller("s7", "윤재석", "재석 커피", "123-45-10007", "c-coffee", {
    vehicleNo: "11바 2233",
    penalty: {
      warningCount: 1,
      noShowCount: 2,
      restricted: true,
      restrictedUntil: "2027-02-28",
      // 최신순
      history: [
        { id: "p5", type: "RESTRICT", date: "2026-11-23", memo: "노쇼 2회 — 3개월 입점 제한" },
        { id: "p4", type: "NO_SHOW", date: "2026-11-22", memo: "청라 호수공원 마켓 무단 불참" },
        { id: "p3", type: "WARNING", date: "2026-11-01", memo: "당일 오전 취소 통보" },
        { id: "p2", type: "NO_SHOW", date: "2026-10-18", memo: "부평 가을장터 무단 불참" },
      ],
    },
  }),
  seller("s8", "한소희", "소희 핸드메이드", "123-45-10008", "c-craft"),
  seller("s9", "오세진", "세진 레모네이드", "123-45-10009", "c-coffee", { vehicleNo: "22사 3344" }),
  seller("s10", "서지아", "노을 캔들", "123-45-10010", "c-craft"),
  seller("s11", "문태오", "바다빛 액세서리", "123-45-10011", "c-fashion"),
  seller("s12", "임하준", "산타 어묵", "123-45-10012", "c-bunsik", { vehicleNo: "33아 4455" }),
  seller("s13", "배수아", "트리 오너먼트 공방", "123-45-10013", "c-craft"),
  seller("s14", "신우진", "겨울 니트샵", "123-45-10014", "c-fashion"),
  seller("s15", "조은비", "햇살농장", "123-45-10015", "c-farm"),
];

const docsFood: DocumentChecks = { businessLicense: true, healthCert: true, insurance: true, vehicleReg: true };
const docsGeneral: DocumentChecks = { businessLicense: true, healthCert: false, insurance: true, vehicleReg: false };

let seq = 0;
function app(
  eventId: string,
  boothNo: string,
  sellerId: string,
  categoryId: string,
  menus: string[],
  status: Application["status"],
  createdAt: string,
  extra: Partial<Application> = {},
): Application {
  const s = sellers.find((x) => x.id === sellerId)!;
  const food = categories.find((c) => c.id === categoryId)!.zone === "FOOD_TRUCK";
  seq++;
  return {
    id: `a${seq}`,
    eventId,
    boothId: `${eventId}-${boothNo}`,
    sellerId,
    categoryId,
    businessName: s.businessName,
    menus,
    vehicleMemo: food ? `${s.vehicleNo ?? ""} / 1톤 트럭, 전기 필요` : undefined,
    docs: food ? docsFood : docsGeneral,
    status,
    createdAt,
    decidedAt: status === "PENDING" ? undefined : createdAt.replace("T09", "T15"),
    ...extra,
  };
}

const applications: Application[] = [
  // e1 월미도: 분식(1/1) 마감, 커피(확정1+대기1=2/2) 마감
  app("e1", "F1", "s1", "c-bunsik", ["국물떡볶이", "김말이튀김", "어묵꼬치"], "APPROVED", "2026-12-02T09:00:00.000Z"),
  app("e1", "F2", "s2", "c-coffee", ["아메리카노", "뱅쇼", "유자차"], "APPROVED", "2026-12-03T09:00:00.000Z"),
  app("e1", "F4", "s9", "c-coffee", ["수제 레모네이드", "자몽에이드", "핫초코"], "PENDING", "2026-12-14T09:00:00.000Z"),
  app("e1", "G1", "s4", "c-craft", ["라탄 소품", "마크라메 키링", "드림캐처"], "APPROVED", "2026-12-04T09:00:00.000Z"),
  app("e1", "G2", "s8", "c-craft", ["뜨개 인형", "손거울", "비즈 팔찌"], "PENDING", "2026-12-15T09:00:00.000Z"),
  app("e1", "G3", "s11", "c-fashion", ["조개 귀걸이", "은반지", "헤어핀"], "APPROVED", "2026-12-05T09:00:00.000Z"),
  app("e1", "G5", "s10", "c-craft", ["소이 캔들", "디퓨저", "석고 방향제"], "APPROVED", "2026-12-06T09:00:00.000Z"),
  // e2 송도: 분식 확정(1/1), 닭꼬치 대기(1/1) → 둘 다 마감
  app("e2", "F1", "s3", "c-skewer", ["소금 닭꼬치", "양념 닭꼬치", "감자튀김"], "PENDING", "2026-12-13T09:00:00.000Z"),
  app("e2", "F2", "s12", "c-bunsik", ["부산어묵", "떡꼬치", "핫바"], "APPROVED", "2026-12-05T09:00:00.000Z"),
  app("e2", "G1", "s13", "c-craft", ["트리 오너먼트", "리스", "크리스마스 카드"], "APPROVED", "2026-12-06T09:00:00.000Z"),
  app("e2", "G2", "s14", "c-fashion", ["니트 목도리", "털모자", "장갑"], "PENDING", "2026-12-15T09:00:00.000Z"),
  app("e2", "G4", "s8", "c-craft", ["뜨개 인형"], "REJECTED", "2026-12-08T09:00:00.000Z", {
    rejectReason: "판매 품목 사진 미제출 및 동일 품목 셀러 다수. 다른 지점 행사 신청을 권장드립니다.",
  }),
  // e3 일산(확정 기준 쿼터): 분식 확정 1/1 마감, 커피는 대기만 있어 아직 열림
  app("e3", "F1", "s1", "c-bunsik", ["국물떡볶이", "순대", "튀김"], "APPROVED", "2026-12-07T09:00:00.000Z"),
  app("e3", "F2", "s2", "c-coffee", ["아메리카노", "카페라떼", "자몽티"], "PENDING", "2026-12-12T09:00:00.000Z"),
  app("e3", "G1", "s15", "c-farm", ["유기농 사과", "수제 잼", "쌀 조청"], "APPROVED", "2026-12-08T09:00:00.000Z"),
  app("e3", "G3", "s4", "c-craft", ["라탄 바구니", "마크라메", "코스터"], "PENDING", "2026-12-14T09:00:00.000Z"),
];

export function createSeedDatabase(): Database {
  // 매번 새 객체를 만들어 원본이 변하지 않도록 깊은 복사
  return structuredClone({
    version: DB_VERSION,
    categories,
    events,
    booths: [...e1Booths, ...e2Booths, ...e3Booths],
    applications,
    sellers,
  });
}
