/**
 * 샘플 데이터 — 서울·경기·인천에서 실제로 장터가 열리는 장소를 무대로 한 예시
 * - 장소/지역은 실제, 행사·셀러·신청 내역은 모두 가상의 예시입니다.
 * - 월미도·송도·연남동은 같은 주말에 열려 1인 1일 1행사(중복 신청 차단)를 시연
 * - 일부 업종 마감, 신청 대기/확정/반려 건, 패널티 셀러 포함
 */
import { notifyText } from "../domain/notify";
import { newEventNotice } from "../domain/ops";
import type {
  AdminUser,
  AppNotification,
  Application,
  Booth,
  Category,
  Database,
  DocumentChecks,
  HostInquiry,
  MarketEvent,
  Notice,
  NoticeRead,
  Seller,
  SellerDocument,
  SellerPenalty,
  WaitlistEntry,
  ZoneType,
} from "../domain/types";

export const DB_VERSION = 10;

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

// ───────── 도면 유형별 기본 부스 배치 ─────────
/** 물가 산책로형: 상단 푸드트럭 6대 + 일반 부스 2줄 10칸 (16) */
const waterfrontBooths = (id: string): Booth[] => [
  ...row(id, "FOOD_TRUCK", [1, 2, 3, 4, 5, 6], { x: 6, y: 12, stepX: 14.5, w: 11, h: 15 }),
  ...row(id, "GENERAL", [1, 2, 3, 4, 5], { x: 10, y: 44, stepX: 16, w: 10, h: 11 }),
  ...row(id, "GENERAL", [6, 7, 8, 9, 10], { x: 10, y: 60, stepX: 16, w: 10, h: 11 }),
];
/** 공원 잔디광장형: 왼쪽 푸드트럭 5대 + 일반 부스 3줄 12칸 (17) */
const parkBooths = (id: string): Booth[] => [
  ...row(id, "FOOD_TRUCK", [1, 2, 3, 4, 5], { x: 4, y: 8, stepY: 17, w: 13, h: 12 }),
  ...row(id, "GENERAL", [1, 2, 3, 4], { x: 26, y: 18, stepX: 13, w: 9.5, h: 11 }),
  ...row(id, "GENERAL", [5, 6, 7, 8], { x: 26, y: 42, stepX: 13, w: 9.5, h: 11 }),
  ...row(id, "GENERAL", [9, 10, 11, 12], { x: 26, y: 66, stepX: 13, w: 9.5, h: 11 }),
];
/** 주차장형: 상단 푸드트럭 4대 + 일반 부스 2줄 8칸 (12) */
const parkingBooths = (id: string): Booth[] => [
  ...row(id, "FOOD_TRUCK", [1, 2, 3, 4], { x: 10, y: 10, stepX: 21, w: 14, h: 15 }),
  ...row(id, "GENERAL", [1, 2, 3, 4], { x: 12, y: 48, stepX: 20, w: 11, h: 12 }),
  ...row(id, "GENERAL", [5, 6, 7, 8], { x: 12, y: 68, stepX: 20, w: 11, h: 12 }),
];
/** 거리형(보행로): 보행로 양옆 일반 부스 12칸 + 오른쪽 푸드트럭 4대 (16) */
const streetBooths = (id: string): Booth[] => [
  ...row(id, "GENERAL", [1, 2, 3, 4, 5, 6], { x: 4, y: 22, stepX: 12, w: 9, h: 12 }),
  ...row(id, "GENERAL", [7, 8, 9, 10, 11, 12], { x: 4, y: 66, stepX: 12, w: 9, h: 12 }),
  ...row(id, "FOOD_TRUCK", [1, 2, 3, 4], { x: 81, y: 12, stepY: 20, w: 16, h: 14 }),
];

// e1 인천 월미도 — 바다 앞 산책로
const e1Booths = waterfrontBooths("e1");
patch(e1Booths, "e1-F1", { memo: "입구 정면, 380V 전기 가능" });
patch(e1Booths, "e1-F6", { memo: "화장실 옆, 진입로 좁음(1톤 이하)" });
patch(e1Booths, "e1-G1", { hasPower: true, memo: "전기 1구(500W)" });
patch(e1Booths, "e1-G10", { blocked: true, memo: "소화전 앞 — 이용 불가" });

// e2 송도 센트럴파크 — 잔디광장
const e2Booths = parkBooths("e2");
patch(e2Booths, "e2-F1", { memo: "공원 동문 진입, 전기 220V" });
patch(e2Booths, "e2-G6", { hasPower: true, memo: "포토존 옆 — 유동인구 많음" });
patch(e2Booths, "e2-G12", { blocked: true, memo: "잔디 보호구역 — 이용 불가" });

// e3 일산호수공원 — 주차장
const e3Booths = parkingBooths("e3");
patch(e3Booths, "e3-F4", { memo: "주차장 출구 옆 — 높이 2.3m 제한" });
patch(e3Booths, "e3-G8", { blocked: true, memo: "보행자 출입 동선 확보" });

// e4 서울숲 — 잔디광장
const e4Booths = parkBooths("e4");
patch(e4Booths, "e4-F5", { memo: "성수동 방향 출입구, 전기 220V" });
patch(e4Booths, "e4-G4", { blocked: true, memo: "나무 보호 — 이용 불가" });

// e5 연남동 경의선숲길 — 보행로
const e5Booths = streetBooths("e5");
patch(e5Booths, "e5-F4", { memo: "골목 진입 — 1톤 이하만 가능" });
patch(e5Booths, "e5-G6", { blocked: true, memo: "횡단보도 앞 — 이용 불가" });
patch(e5Booths, "e5-G12", { blocked: true, memo: "횡단보도 앞 — 이용 불가" });

// e6 올림픽공원 — 광장
const e6Booths = parkBooths("e6");
patch(e6Booths, "e6-F1", { memo: "광장 정문, 380V 전기 가능" });
patch(e6Booths, "e6-G9", { hasPower: true, memo: "전기 1구(500W)" });

// e7 광교호수공원 — 호숫가 산책로
const e7Booths = waterfrontBooths("e7");
patch(e7Booths, "e7-F6", { memo: "주차장 연결 — 진입 편함" });
patch(e7Booths, "e7-G5", { blocked: true, memo: "데크 보수 구간 — 이용 불가" });

// e8 분당 율동공원 — 잔디광장
const e8Booths = parkBooths("e8");
patch(e8Booths, "e8-G1", { hasPower: true, memo: "전기 1구(500W)" });
patch(e8Booths, "e8-G12", { blocked: true, memo: "산책로 동선 확보" });

// e9 부평 문화의거리 — 보행로 (기준일 당일 진행 중: 체크인·노쇼 시연)
const e9Booths = streetBooths("e9");
patch(e9Booths, "e9-F1", { memo: "부평역 방향 진입" });

const quotas = (q: Record<string, number>) =>
  Object.entries(q).map(([k, maxTeams]) => ({ categoryId: `c-${k}`, maxTeams }));

const events: MarketEvent[] = [
  {
    id: "e1",
    name: "월미도 연말 바다 야시장",
    region: "인천 중구",
    venue: "월미도 문화의거리 해안산책로",
    address: "인천 중구 월미문화로 일대",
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
    quotas: quotas({ bunsik: 1, coffee: 2, skewer: 1, dessert: 1, meal: 1, craft: 5, fashion: 2, kids: 2 }),
    feeNote: "푸드트럭 5만원 · 일반부스 3만원",
    createdAt: "2026-11-20T09:00:00.000Z",
  },
  {
    id: "e2",
    name: "송도 센트럴파크 크리스마스 마켓",
    region: "인천 연수구",
    venue: "송도 센트럴파크 잔디광장",
    address: "인천 연수구 송도동 센트럴파크 일대",
    startDate: "2026-12-26",
    endDate: "2026-12-27",
    startTime: "12:00",
    endTime: "20:00",
    applyDeadline: "2026-12-21",
    description: "이틀간 열리는 크리스마스 마켓. 양일 모두 참여 가능한 셀러만 신청해 주세요. 18시 포토존 점등.",
    status: "OPEN",
    floorPlan: { sample: "park" },
    quotaCountMode: "OCCUPIED",
    quotas: quotas({ bunsik: 1, coffee: 2, skewer: 1, dessert: 2, meal: 1, craft: 5, fashion: 3, kids: 2 }),
    feeNote: "푸드트럭 8만원(2일) · 일반부스 5만원(2일)",
    createdAt: "2026-11-25T09:00:00.000Z",
  },
  {
    id: "e3",
    name: "일산호수공원 새해 알뜰장터",
    region: "경기 고양시",
    venue: "일산호수공원 주차장 구역",
    address: "경기 고양시 일산동구 호수로 일대",
    startDate: "2027-01-09",
    endDate: "2027-01-09",
    startTime: "10:00",
    endTime: "17:00",
    applyDeadline: "2027-01-05",
    description: "가족 단위 방문객 중심의 생활 장터. 소음 민원 방지를 위해 발전기 사용 불가(전기 제공 부스만 이용).",
    status: "OPEN",
    floorPlan: { sample: "apartment" },
    quotaCountMode: "APPROVED",
    quotas: quotas({ bunsik: 1, coffee: 1, skewer: 1, meal: 1, farm: 4, craft: 3, fashion: 3, kids: 2 }),
    feeNote: "일반부스 2만원 · 푸드트럭 4만원",
    createdAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "e4",
    name: "서울숲 겨울 플리마켓",
    region: "서울 성동구",
    venue: "서울숲 가족마당",
    address: "서울 성동구 뚝섬로 273 (서울숲)",
    startDate: "2027-01-09",
    endDate: "2027-01-09",
    startTime: "11:00",
    endTime: "18:00",
    applyDeadline: "2027-01-04",
    description: "성수동 인근 주말 나들이객이 많은 플리마켓. 친환경 포장재 사용 셀러를 우대합니다.",
    status: "OPEN",
    floorPlan: { sample: "park" },
    quotaCountMode: "OCCUPIED",
    quotas: quotas({ bunsik: 1, coffee: 2, dessert: 2, meal: 1, craft: 5, fashion: 3, kids: 2 }),
    feeNote: "푸드트럭 7만원 · 일반부스 4만원",
    createdAt: "2026-12-02T09:00:00.000Z",
  },
  {
    id: "e5",
    name: "연남동 경의선숲길 골목마켓",
    region: "서울 마포구",
    venue: "경의선숲길 연남동 구간",
    address: "서울 마포구 연남동 경의선숲길 일대",
    startDate: "2026-12-27",
    endDate: "2026-12-27",
    startTime: "13:00",
    endTime: "20:00",
    applyDeadline: "2026-12-23",
    description: "산책로를 따라 열리는 골목 마켓. 보행로 확보를 위해 부스 밖 진열은 금지됩니다.",
    status: "OPEN",
    floorPlan: { sample: "street" },
    quotaCountMode: "OCCUPIED",
    quotas: quotas({ coffee: 1, dessert: 1, skewer: 1, meal: 1, craft: 4, fashion: 3, kids: 1 }),
    feeNote: "일반부스 4만원 · 푸드트럭 6만원",
    createdAt: "2026-12-03T09:00:00.000Z",
  },
  {
    id: "e6",
    name: "올림픽공원 새해맞이 마켓",
    region: "서울 송파구",
    venue: "올림픽공원 평화의광장",
    address: "서울 송파구 올림픽로 424 (올림픽공원)",
    startDate: "2027-01-16",
    endDate: "2027-01-16",
    startTime: "11:00",
    endTime: "19:00",
    applyDeadline: "2027-01-10",
    description: "넓은 광장에서 열리는 새해 마켓. 승인 확정 기준으로 정원을 관리하므로 신청은 정원보다 많이 받을 수 있어요.",
    status: "OPEN",
    floorPlan: { sample: "park" },
    quotaCountMode: "APPROVED",
    quotas: quotas({ bunsik: 1, coffee: 2, skewer: 1, dessert: 1, meal: 2, craft: 5, fashion: 2, kids: 3 }),
    feeNote: "푸드트럭 7만원 · 일반부스 4만원",
    createdAt: "2026-12-05T09:00:00.000Z",
  },
  {
    id: "e7",
    name: "광교호수공원 주말 호숫가 마켓",
    region: "경기 수원시",
    venue: "광교호수공원 호숫가 산책로",
    address: "경기 수원시 영통구 광교호수공원 일대",
    startDate: "2027-01-23",
    endDate: "2027-01-24",
    startTime: "11:00",
    endTime: "18:00",
    applyDeadline: "2027-01-17",
    description: "토·일 이틀 운영. 호숫가 데크 위 부스는 고정 장치 사용이 제한됩니다.",
    status: "OPEN",
    floorPlan: { sample: "waterfront" },
    quotaCountMode: "OCCUPIED",
    quotas: quotas({ bunsik: 1, coffee: 2, skewer: 1, dessert: 1, meal: 1, craft: 5, fashion: 2, kids: 2 }),
    feeNote: "푸드트럭 9만원(2일) · 일반부스 6만원(2일)",
    createdAt: "2026-12-08T09:00:00.000Z",
  },
  {
    id: "e8",
    name: "분당 율동공원 로컬 장터",
    region: "경기 성남시",
    venue: "율동공원 잔디광장",
    address: "경기 성남시 분당구 율동공원 일대",
    startDate: "2027-01-30",
    endDate: "2027-01-30",
    startTime: "10:00",
    endTime: "16:00",
    applyDeadline: "2027-01-26",
    description: "지역 농가·공방 중심의 로컬 장터. 농산물/가공식품 셀러를 우선 모집합니다.",
    status: "OPEN",
    floorPlan: { sample: "park" },
    quotaCountMode: "OCCUPIED",
    quotas: quotas({ bunsik: 1, coffee: 1, dessert: 1, meal: 1, farm: 3, craft: 4, kids: 2 }),
    feeNote: "일반부스 3만원 · 푸드트럭 5만원",
    createdAt: "2026-12-10T09:00:00.000Z",
  },
  {
    id: "e9",
    name: "부평 문화의거리 연말 장터",
    region: "인천 부평구",
    venue: "부평 문화의거리 보행로",
    address: "인천 부평구 부평문화로 일대",
    startDate: "2026-12-16",
    endDate: "2026-12-16",
    startTime: "14:00",
    endTime: "21:00",
    applyDeadline: "2026-12-11",
    description: "오늘 진행 중인 행사입니다. 운영 화면에서 체크인과 노쇼 처리를 시연할 수 있어요.",
    status: "CLOSED",
    floorPlan: { sample: "street" },
    quotaCountMode: "OCCUPIED",
    quotas: quotas({ bunsik: 1, coffee: 1, craft: 4, fashion: 2, farm: 2 }),
    feeNote: "일반부스 3만원 · 푸드트럭 5만원",
    createdAt: "2026-11-15T09:00:00.000Z",
  },
];

// 확정 셀러 안내문 (행사별 공통 틀)
const minusHour = (t: string) => `${String(Math.max(0, Number(t.slice(0, 2)) - 1)).padStart(2, "0")}${t.slice(2)}`;
for (const e of events) {
  e.guide = [
    `▶ 입차: ${minusHour(e.startTime)}까지 (늦으면 차량 진입이 막힐 수 있어요)`,
    `▶ 장소: ${e.venue} — 도착하면 운영 부스에서 체크인`,
    "▶ 준비물: 테이블·조명·연장선, 쓰레기봉투, 사업자등록증 사본",
    `▶ 철수: ${e.endTime} 종료 후 30분 안에 완료`,
  ].join("\n");
}
// 현장 연락처: 일부 행사만 따로 적고, 나머지는 지역 운영자 번호가 보임
const FIELD: Record<string, string> = { e1: "현장 매니저 한바다 010-3300-1001", e2: "현장 매니저 송도윤 010-3300-1002", e4: "현장 매니저 서은숲 010-3300-1004" };
for (const e of events) if (FIELD[e.id]) e.fieldContact = FIELD[e.id];
// 참가비 입금 계좌 (시연용 가짜 계좌)
for (const e of events) e.payAccount = "국민은행 000000-00-000000 (주)마켓메이트 · 시연용";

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
  seller("s16", "권도현", "한입 수제버거", "123-45-10016", "c-meal", { vehicleNo: "45자 6677" }),
  seller("s17", "남궁별", "구름 크로플", "123-45-10017", "c-dessert", { vehicleNo: "67차 8899" }),
  seller("s18", "황민서", "숲길 드립커피", "123-45-10018", "c-coffee", { vehicleNo: "89카 1122" }),
  seller("s19", "유채원", "골목 빈티지", "123-45-10019", "c-fashion"),
  seller("s20", "장서윤", "흙손 도자기공방", "123-45-10020", "c-craft"),
  seller("s21", "송지호", "꼬마 과학놀이", "123-45-10021", "c-kids"),
  seller("s22", "백승우", "바리스타 트럭 온", "123-45-10022", "c-coffee", { vehicleNo: "12타 3344" }),
  // 직접 해 보기용 테스트 셀러: 휴대폰 010-1111-2222 로 로그인, 서류 4종 확인 완료, 신청 내역 없음
  seller("s23", "테스트", "마켓메이트 테스트 트럭", "999-88-77777", "c-meal", { vehicleNo: "11테 2222", phone: "010-1111-2222" }),
];
/** 로그인 화면에 예시로 보여 줄 테스트 셀러 */
export const TEST_SELLER_ID = "s23";

// 관심 지역 (지역 소식·새 행사 알림 범위)
const INTEREST: Record<string, string[]> = {
  s1: ["인천", "경기"],
  s3: ["인천"],
  s5: ["인천", "서울"],
  s15: ["경기"],
  ...Object.fromEntries(["s16", "s17", "s18", "s19", "s20", "s21", "s22"].map((id) => [id, ["서울"]])),
};
for (const s of sellers) if (INTEREST[s.id]) s.interestRegions = INTEREST[s.id];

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
  // e3 일산호수공원(확정 기준 쿼터): 분식 확정 1/1 마감, 커피는 대기만 있어 아직 열림
  app("e3", "F1", "s1", "c-bunsik", ["국물떡볶이", "순대", "튀김"], "APPROVED", "2026-12-07T09:00:00.000Z"),
  app("e3", "F2", "s2", "c-coffee", ["아메리카노", "카페라떼", "자몽티"], "PENDING", "2026-12-12T09:00:00.000Z"),
  app("e3", "G1", "s15", "c-farm", ["유기농 사과", "수제 잼", "쌀 조청"], "APPROVED", "2026-12-08T09:00:00.000Z"),
  app("e3", "G3", "s4", "c-craft", ["라탄 바구니", "마크라메", "코스터"], "PENDING", "2026-12-14T09:00:00.000Z"),
  // e4 서울숲: 식사류(1/1) 마감, 커피(확정1+대기1=2/2) 마감
  app("e4", "F1", "s16", "c-meal", ["치즈버거", "베이컨버거", "감자튀김"], "APPROVED", "2026-12-06T09:00:00.000Z"),
  app("e4", "F2", "s18", "c-coffee", ["핸드드립", "카페라떼", "밀크티"], "APPROVED", "2026-12-07T09:00:00.000Z"),
  app("e4", "F3", "s22", "c-coffee", ["아메리카노", "바닐라라떼", "핫초코"], "PENDING", "2026-12-15T09:00:00.000Z"),
  app("e4", "G1", "s20", "c-craft", ["머그컵", "접시", "수저받침"], "APPROVED", "2026-12-08T09:00:00.000Z"),
  app("e4", "G2", "s21", "c-kids", ["슬라임 만들기", "만화경 만들기"], "PENDING", "2026-12-14T09:00:00.000Z"),
  app("e4", "G5", "s19", "c-fashion", ["빈티지 셔츠", "가죽 벨트", "스카프"], "APPROVED", "2026-12-09T09:00:00.000Z"),
  // e5 연남동: 디저트(1/1) 확정 마감, 공방 1건 반려
  app("e5", "F1", "s17", "c-dessert", ["크로플", "아이스크림 크로플", "뱅쇼"], "APPROVED", "2026-12-08T09:00:00.000Z"),
  app("e5", "F2", "s16", "c-meal", ["치즈버거", "감자튀김"], "PENDING", "2026-12-15T09:00:00.000Z"),
  app("e5", "G1", "s19", "c-fashion", ["빈티지 니트", "모자", "에코백"], "APPROVED", "2026-12-09T09:00:00.000Z"),
  app("e5", "G2", "s20", "c-craft", ["머그컵", "화병"], "PENDING", "2026-12-13T09:00:00.000Z"),
  app("e5", "G3", "s10", "c-craft", ["소이 캔들", "디퓨저"], "REJECTED", "2026-12-10T09:00:00.000Z", {
    rejectReason: "골목 구간 화기·향 제품 판매 제한. 월미도·송도 행사 신청을 권장드립니다.",
  }),
  // e6 올림픽공원(확정 기준 쿼터): 분식 확정 1/1 마감, 디저트는 대기만 있어 아직 열림
  app("e6", "F1", "s12", "c-bunsik", ["부산어묵", "떡볶이", "핫바"], "APPROVED", "2026-12-09T09:00:00.000Z"),
  app("e6", "F2", "s17", "c-dessert", ["크로플", "붕어빵"], "PENDING", "2026-12-14T09:00:00.000Z"),
  app("e6", "F3", "s22", "c-coffee", ["아메리카노", "유자차", "핫초코"], "APPROVED", "2026-12-10T09:00:00.000Z"),
  app("e6", "G1", "s21", "c-kids", ["슬라임 만들기", "에어로켓 만들기"], "APPROVED", "2026-12-10T09:00:00.000Z"),
  app("e6", "G2", "s13", "c-craft", ["새해 오너먼트", "복주머니 키링"], "PENDING", "2026-12-15T09:00:00.000Z"),
  // e7 광교호수공원
  app("e7", "F1", "s18", "c-coffee", ["핸드드립", "콜드브루", "밀크티"], "APPROVED", "2026-12-11T09:00:00.000Z"),
  app("e7", "F2", "s16", "c-meal", ["치즈버거", "치킨버거", "감자튀김"], "APPROVED", "2026-12-11T09:00:00.000Z"),
  app("e7", "G1", "s14", "c-fashion", ["니트 목도리", "털모자"], "PENDING", "2026-12-15T09:00:00.000Z"),
  app("e7", "G2", "s20", "c-craft", ["머그컵", "접시", "화병"], "APPROVED", "2026-12-12T09:00:00.000Z"),
  // e8 율동공원: 커피(1/1) 확정 마감
  app("e8", "F1", "s22", "c-coffee", ["아메리카노", "카페라떼"], "APPROVED", "2026-12-12T09:00:00.000Z"),
  app("e8", "G2", "s15", "c-farm", ["유기농 사과", "수제 잼", "들기름"], "PENDING", "2026-12-15T09:00:00.000Z"),
  // e9 부평(오늘): 확정 5팀 중 3팀 체크인 완료
  app("e9", "F1", "s1", "c-bunsik", ["국물떡볶이", "어묵"], "APPROVED", "2026-11-28T09:00:00.000Z", {
    guideAckAt: "2026-12-12T10:00:00.000Z", attendance: "CHECKED_IN", checkedInAt: "2026-12-16T12:40:00.000Z",
  }),
  app("e9", "F2", "s9", "c-coffee", ["레모네이드", "핫초코"], "APPROVED", "2026-11-29T09:00:00.000Z"),
  app("e9", "G1", "s4", "c-craft", ["라탄 소품", "키링"], "APPROVED", "2026-11-29T09:00:00.000Z", {
    guideAckAt: "2026-12-13T10:00:00.000Z", attendance: "CHECKED_IN", checkedInAt: "2026-12-16T12:55:00.000Z",
  }),
  app("e9", "G2", "s11", "c-fashion", ["은반지", "헤어핀"], "APPROVED", "2026-11-30T09:00:00.000Z", {
    guideAckAt: "2026-12-14T10:00:00.000Z",
  }),
  app("e9", "G3", "s15", "c-farm", ["유기농 사과", "쌀 조청"], "APPROVED", "2026-11-30T09:00:00.000Z", {
    attendance: "CHECKED_IN", checkedInAt: "2026-12-16T13:05:00.000Z",
  }),
];

// 확정 안내문 확인 (일부만 확인 → 운영자가 미확인 셀러를 챙기는 모습)
for (const id of ["a1", "a4", "a9", "a13", "a17", "a18"]) {
  applications.find((a) => a.id === id)!.guideAckAt = "2026-12-14T11:00:00.000Z";
}

// 불참 알리기 (운영자 신청 관리에서 확인 후 취소 처리하는 모습)
Object.assign(applications.find((a) => a.eventId === "e7" && a.sellerId === "s18")!, {
  withdrawReason: "차량 정비가 길어져 이 날은 참가가 어렵습니다. 죄송합니다.",
  withdrawRequestedAt: "2026-12-15T09:30:00.000Z",
});

// 참가비: 일부는 입금 확인 끝, 일부는 셀러가 '입금했어요'만 누른 상태
for (const [ev, s, status] of [["e9", "s1", "CONFIRMED"], ["e9", "s4", "CONFIRMED"], ["e1", "s2", "REPORTED"], ["e2", "s12", "REPORTED"], ["e3", "s1", "REPORTED"]] as const) {
  const a = applications.find((x) => x.eventId === ev && x.sellerId === s)!;
  const owner = sellers.find((x) => x.id === s)!;
  Object.assign(a, { payStatus: status, payDepositor: owner.ownerName, payReportedAt: "2026-12-14T03:00:00.000Z" });
  if (status === "CONFIRMED") a.payConfirmedAt = "2026-12-14T08:00:00.000Z";
}

// 마감 업종 대기 등록
const waitlist: WaitlistEntry[] = [
  { id: "w1", eventId: "e1", categoryId: "c-bunsik", sellerId: "s6", createdAt: "2026-12-10T10:00:00.000Z" },
  { id: "w2", eventId: "e4", categoryId: "c-coffee", sellerId: "s9", createdAt: "2026-12-15T10:00:00.000Z" },
  { id: "w3", eventId: "e4", categoryId: "c-meal", sellerId: "s3", createdAt: "2026-12-15T11:00:00.000Z" },
];

const notices: Notice[] = [
  {
    id: "n1",
    title: "마켓메이트 이용 안내 — 1인 1일 1행사",
    body: "같은 날짜에는 한 행사에만 신청할 수 있어요 (사업자번호 기준).\n\n- 업종 정원이 차면 자동 마감되며, 마감 업종은 '대기 등록'을 해 두면 자리가 났을 때 순번대로 알려 드려요.\n- 입점이 확정되면 '내 신청'에서 행사 안내문을 꼭 확인해 주세요.\n- 무단 불참(노쇼) 2회 누적 시 90일간 입점이 제한됩니다.",
    scope: "ALL",
    audience: "ALL",
    pinned: true,
    urgent: false,
    createdAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "n2",
    title: "서울 지역 겨울 행사 전기 사용 안내",
    body: "서울숲·올림픽공원·연남동 행사는 공원 관리 규정상 개인 발전기 사용이 불가합니다.\n전기가 필요한 셀러는 전기 제공(⚡) 부스를 신청해 주세요. 전열기구는 1kW 이하만 가능합니다.",
    scope: "REGION",
    region: "서울",
    audience: "ALL",
    pinned: false,
    urgent: false,
    expiresAt: "2027-02-28",
    createdAt: "2026-12-10T09:00:00.000Z",
  },
  {
    id: "n3",
    title: "[강풍 대비] 송도 센트럴파크 크리스마스 마켓",
    body: "행사 기간 해안가 강풍 예보가 있습니다.\n\n- 텐트 다리마다 모래주머니(10kg 이상)를 꼭 준비해 주세요.\n- 가벼운 진열대·배너는 사용을 자제해 주세요.\n- 개최 여부는 12/25(금) 18시에 다시 안내드립니다.",
    scope: "EVENT",
    eventId: "e2",
    audience: "APPLICANTS",
    pinned: false,
    urgent: true,
    createdAt: "2026-12-15T09:00:00.000Z",
  },
  {
    id: "n4",
    title: "[입차 안내] 월미도 연말 바다 야시장",
    body: "푸드트럭은 14시까지 월미문화로 해안 진입로로 입차해 주세요.\n일반 부스는 14시 30분까지 세팅을 마쳐 주세요. 주차는 월미공원 공영주차장을 이용해 주세요.",
    scope: "EVENT",
    eventId: "e1",
    audience: "APPROVED",
    pinned: false,
    urgent: false,
    createdAt: "2026-12-14T09:00:00.000Z",
  },
];

notices.push(newEventNotice(events.find((e) => e.id === "e8")!, "n5", "2026-12-10T09:00:00.000Z"));
const AUTHOR: Record<string, string> = { n1: "본사 관리자", n2: "서울 운영자", n3: "인천 운영자", n4: "인천 운영자" };
for (const n of notices) n.author ??= AUTHOR[n.id];

// 운영자: 본사 관리자 + 지역 운영자
const admins: AdminUser[] = [
  { id: "hq", name: "본사 관리자", role: "HQ", regions: [], phone: "010-1234-5678" },
  { id: "m-seoul", name: "서울 운영자", role: "REGION", regions: ["서울"], phone: "010-2000-0001" },
  { id: "m-gyeonggi", name: "경기 운영자", role: "REGION", regions: ["경기"], phone: "010-2000-0002" },
  { id: "m-incheon", name: "인천 운영자", role: "REGION", regions: ["인천"], phone: "010-2000-0003" },
];

// 서류 보관함 (샘플은 파일 없이 목록만)
const doc = (
  id: string,
  sellerId: string,
  kind: SellerDocument["kind"],
  status: SellerDocument["status"],
  uploadedAt: string,
  extra: Partial<SellerDocument> = {},
): SellerDocument => ({
  id,
  sellerId,
  kind,
  fileName: `${kind}.jpg`,
  status,
  uploadedAt: `${uploadedAt}T09:00:00.000Z`,
  reviewedAt: status === "PENDING" ? undefined : `${uploadedAt}T15:00:00.000Z`,
  ...extra,
});
const documents: SellerDocument[] = [
  doc("d1", "s1", "businessLicense", "VERIFIED", "2026-10-02"),
  doc("d2", "s1", "healthCert", "VERIFIED", "2026-10-02", { expiresAt: "2027-06-30" }),
  doc("d3", "s1", "insurance", "VERIFIED", "2026-10-02", { expiresAt: "2027-03-31" }),
  doc("d4", "s1", "vehicleReg", "VERIFIED", "2026-10-02"),
  doc("d5", "s5", "businessLicense", "VERIFIED", "2026-10-05"),
  doc("d6", "s5", "healthCert", "PENDING", "2026-12-14", { expiresAt: "2027-08-31" }),
  doc("d7", "s5", "insurance", "VERIFIED", "2026-10-05", { expiresAt: "2027-05-31" }),
  doc("d8", "s2", "healthCert", "VERIFIED", "2026-01-05", { expiresAt: "2026-12-31" }),
  doc("d9", "s2", "insurance", "PENDING", "2026-12-13", { expiresAt: "2027-12-31" }),
  // 구름 크로플: 보건증이 1/10 만료 → 1/23 광교 행사 신청이 막힘
  doc("d10", "s17", "businessLicense", "VERIFIED", "2026-11-02"),
  doc("d11", "s17", "healthCert", "VERIFIED", "2026-01-11", { expiresAt: "2027-01-10" }),
  doc("d12", "s17", "insurance", "VERIFIED", "2026-11-02", { expiresAt: "2027-10-31" }),
  doc("d13", "s8", "insurance", "REJECTED", "2026-12-09", {
    expiresAt: "2027-06-30",
    reviewNote: "보험증권 사진이 흐려 보장 기간을 확인할 수 없습니다. 다시 촬영해 올려 주세요.",
  }),
  doc("d14", "s12", "healthCert", "PENDING", "2026-12-15", { expiresAt: "2027-04-30" }),
  doc("d15", "s19", "businessLicense", "PENDING", "2026-12-15"),
  // 테스트 셀러: 서류가 모두 있어 어느 업종이든 바로 신청 가능
  doc("d16", "s23", "businessLicense", "VERIFIED", "2026-12-01"),
  doc("d17", "s23", "healthCert", "VERIFIED", "2026-12-01", { expiresAt: "2027-12-31" }),
  doc("d18", "s23", "insurance", "VERIFIED", "2026-12-01", { expiresAt: "2027-12-31" }),
  doc("d19", "s23", "vehicleReg", "VERIFIED", "2026-12-01"),
];

// 셀러 알림함 샘플 (문자 발송 대기/완료 섞어서)
const ev = (id: string) => events.find((e) => e.id === id)!;
const notifications: AppNotification[] = [
  { id: "m1", sellerId: "s1", kind: "APPROVED", ...notifyText.approved(ev("e1").name, "F-01"), link: "/my",
    createdAt: "2026-12-02T15:00:00.000Z", readAt: "2026-12-02T18:00:00.000Z", sms: "SENT", sentAt: "2026-12-02T15:05:00.000Z" },
  { id: "m2", sellerId: "s8", kind: "REJECTED",
    ...notifyText.rejected(ev("e2").name, "판매 품목 사진 미제출 및 동일 품목 셀러 다수. 다른 지점 행사 신청을 권장드립니다."),
    link: "/my", createdAt: "2026-12-08T15:00:00.000Z", sms: "SENT", sentAt: "2026-12-08T15:05:00.000Z" },
  { id: "m3", sellerId: "s8", kind: "DOC_REJECTED",
    ...notifyText.docRejected("영업배상책임보험", "보험증권 사진이 흐려 보장 기간을 확인할 수 없습니다. 다시 촬영해 올려 주세요."),
    link: "/my/docs", createdAt: "2026-12-09T15:00:00.000Z", sms: "QUEUED" },
  { id: "m4", sellerId: "s5", kind: "DOC_VERIFIED", ...notifyText.docVerified("사업자등록증"), link: "/my/docs",
    createdAt: "2026-10-05T15:00:00.000Z", readAt: "2026-10-05T16:00:00.000Z", sms: "SKIPPED" },
  { id: "m5", sellerId: "s5", kind: "NEW_EVENT", ...notifyText.newEvent(ev("e5").name, "서울", ev("e5").applyDeadline),
    link: "/event?id=e5", createdAt: "2026-12-01T09:00:00.000Z", sms: "QUEUED" },
];

const noticeReads: NoticeRead[] = [
  ...["s1", "s2", "s4", "s8", "s12", "s13", "s16", "s18"].map((sellerId) => ({
    noticeId: "n1", sellerId, readAt: "2026-12-02T09:00:00.000Z",
  })),
  { noticeId: "n2", sellerId: "s18", readAt: "2026-12-11T09:00:00.000Z" },
  { noticeId: "n3", sellerId: "s12", readAt: "2026-12-15T10:00:00.000Z" },
  { noticeId: "n4", sellerId: "s1", readAt: "2026-12-14T10:00:00.000Z" },
  { noticeId: "n4", sellerId: "s11", readAt: "2026-12-14T12:00:00.000Z" },
];

// 행사 개최 문의 (운영자 화면 '행사 개최 문의'에서 처리)
const inquiries: HostInquiry[] = [
  {
    id: "q1",
    orgName: "수원 행궁동 상인회",
    contactName: "정민호",
    phone: "010-3100-2201",
    email: "haenggung@example.com",
    region: "경기 수원시 팔달구",
    venue: "행궁동 공방거리 일대",
    preferredDate: "2027-04-17",
    scale: "5천~1만 명",
    kind: "BOTH",
    message: "봄 축제 기간에 맞춰 주말 이틀 동안 프리마켓과 푸드트럭을 함께 열고 싶습니다. 거리 통제는 상인회에서 협조 가능합니다.",
    status: "NEW",
    createdAt: "2026-12-15T10:20:00.000Z",
  },
  {
    id: "q2",
    orgName: "마포구 ○○아파트 입주자대표회의",
    contactName: "한지수",
    phone: "02-300-1234",
    region: "서울 마포구",
    venue: "단지 내 중앙광장",
    preferredDate: "2027-03-13",
    scale: "1천 명 미만",
    kind: "FLEA",
    message: "입주민 대상 플리마켓을 처음 열어 보려고 합니다. 부스 20개 정도 규모로 가능한지, 비용은 어떻게 되는지 궁금합니다.",
    status: "CONTACTED",
    adminMemo: "12/16 통화 — 3월 둘째 주 토요일 희망, 현장 답사 일정 조율 중",
    handledBy: "서울 운영자",
    createdAt: "2026-12-12T08:00:00.000Z",
    updatedAt: "2026-12-16T02:00:00.000Z",
  },
  {
    id: "q3",
    orgName: "인천 송도 ○○기업 사내행사팀",
    contactName: "오세라",
    phone: "010-5520-7788",
    region: "인천 연수구",
    venue: "사옥 앞 광장",
    scale: "1천~5천 명",
    kind: "FOOD_TRUCK",
    message: "임직원 가족 초청 행사에 푸드트럭 5대 정도를 불러 운영하고 싶습니다. 5월 중 평일 점심 가능 여부 문의드립니다.",
    status: "NEW",
    createdAt: "2026-12-14T05:30:00.000Z",
  },
];

export function createSeedDatabase(): Database {
  // 매번 새 객체를 만들어 원본이 변하지 않도록 깊은 복사
  return structuredClone({
    version: DB_VERSION,
    categories,
    events,
    booths: [...e1Booths, ...e2Booths, ...e3Booths, ...e4Booths, ...e5Booths, ...e6Booths, ...e7Booths, ...e8Booths, ...e9Booths],
    applications,
    sellers,
    waitlist,
    notices,
    noticeReads,
    documents,
    admins,
    notifications,
    inquiries,
  });
}
