/**
 * 핵심 비즈니스 규칙 (순수 함수)
 * - 저장소에 의존하지 않고 Database 스냅샷만 받아 판단합니다.
 * - 서버(API/Supabase RPC)로 옮길 때도 그대로 재사용할 수 있습니다.
 */
import type {
  Application,
  ApplicationStatus,
  Booth,
  BoothState,
  Category,
  Database,
  DocumentChecks,
  MarketEvent,
  Seller,
  SellerDocument,
  ZoneType,
} from "./types";

/** 부스와 쿼터를 점유하는 신청 상태 */
export const ACTIVE_STATUSES: ApplicationStatus[] = ["PENDING", "APPROVED"];

export const isActive = (a: Application) => ACTIVE_STATUSES.includes(a.status);

export const ZONE_LABEL: Record<ZoneType, string> = {
  FOOD_TRUCK: "푸드트럭 존",
  GENERAL: "일반 부스 존",
};

export const BOOTH_STATE_LABEL: Record<BoothState, string> = {
  AVAILABLE: "신청 가능",
  PENDING: "대기 중",
  CONFIRMED: "입점 확정",
  UNAVAILABLE: "이용 불가",
};

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  PENDING: "신청 대기",
  APPROVED: "입점 확정",
  REJECTED: "반려",
  CANCELLED: "신청 취소",
};

export const MAX_MENUS = 3;

// ───────────────────────── 조회 헬퍼 ─────────────────────────

export const getCategory = (db: Database, id: string): Category | undefined =>
  db.categories.find((c) => c.id === id);

export const getEvent = (db: Database, id: string): MarketEvent | undefined =>
  db.events.find((e) => e.id === id);

export const getBooth = (db: Database, id: string): Booth | undefined =>
  db.booths.find((b) => b.id === id);

export const getSeller = (db: Database, id: string): Seller | undefined =>
  db.sellers.find((s) => s.id === id);

export const boothsOfEvent = (db: Database, eventId: string) =>
  db.booths
    .filter((b) => b.eventId === eventId)
    .sort((a, b) => a.number.localeCompare(b.number, "ko", { numeric: true }));

export const applicationsOfEvent = (db: Database, eventId: string) =>
  db.applications.filter((a) => a.eventId === eventId);

/** 부스를 현재 점유 중인 신청 (대기/확정) */
export const activeApplicationForBooth = (db: Database, boothId: string) =>
  db.applications.find((a) => a.boothId === boothId && isActive(a));

// ───────────────────────── 부스 상태 ─────────────────────────

export function boothState(db: Database, booth: Booth): BoothState {
  if (booth.blocked) return "UNAVAILABLE";
  const app = activeApplicationForBooth(db, booth.id);
  if (!app) return "AVAILABLE";
  return app.status === "APPROVED" ? "CONFIRMED" : "PENDING";
}

export interface ZoneSummary {
  total: number;
  available: number;
  pending: number;
  confirmed: number;
  unavailable: number;
}

const emptySummary = (): ZoneSummary => ({
  total: 0,
  available: 0,
  pending: 0,
  confirmed: 0,
  unavailable: 0,
});

/** 행사 부스 현황 (전체 + 구역별) */
export function boothSummary(db: Database, eventId: string) {
  const all = emptySummary();
  const byZone: Record<ZoneType, ZoneSummary> = {
    FOOD_TRUCK: emptySummary(),
    GENERAL: emptySummary(),
  };
  for (const b of boothsOfEvent(db, eventId)) {
    const s = boothState(db, b);
    const key = (
      { AVAILABLE: "available", PENDING: "pending", CONFIRMED: "confirmed", UNAVAILABLE: "unavailable" } as const
    )[s];
    for (const t of [all, byZone[b.zone]]) {
      t.total++;
      t[key]++;
    }
  }
  return { all, byZone };
}

// ───────────────────────── 업종 쿼터 ─────────────────────────

export interface QuotaUsage {
  categoryId: string;
  category?: Category;
  maxTeams: number;
  approved: number;
  pending: number;
  /** 쿼터 차감 기준에 따라 사용된 수 */
  used: number;
  remaining: number;
  soldOut: boolean;
}

export function quotaUsage(db: Database, event: MarketEvent): QuotaUsage[] {
  const apps = applicationsOfEvent(db, event.id);
  return event.quotas.map((q) => {
    const mine = apps.filter((a) => a.categoryId === q.categoryId);
    const approved = mine.filter((a) => a.status === "APPROVED").length;
    const pending = mine.filter((a) => a.status === "PENDING").length;
    const used = event.quotaCountMode === "OCCUPIED" ? approved + pending : approved;
    const remaining = Math.max(0, q.maxTeams - used);
    return {
      categoryId: q.categoryId,
      category: getCategory(db, q.categoryId),
      maxTeams: q.maxTeams,
      approved,
      pending,
      used,
      remaining,
      soldOut: used >= q.maxTeams,
    };
  });
}

export const soldOutCategories = (db: Database, event: MarketEvent) =>
  quotaUsage(db, event).filter((q) => q.soldOut);

export const openCategories = (db: Database, event: MarketEvent) =>
  quotaUsage(db, event).filter((q) => !q.soldOut);

// ───────────────────────── 날짜 중복 ─────────────────────────

/** 두 기간(YYYY-MM-DD, 양끝 포함)이 겹치는지 */
export const dateRangesOverlap = (
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
) => aStart <= bEnd && bStart <= aEnd;

export const eventsOverlap = (a: MarketEvent, b: MarketEvent) =>
  dateRangesOverlap(a.startDate, a.endDate, b.startDate, b.endDate);

/**
 * 동일 사업자로 묶이는 셀러 id 목록
 * (같은 사업자번호로 여러 계정을 만들어도 1인 1일 1행사 원칙이 적용되도록)
 */
export function sameBusinessSellerIds(db: Database, sellerId: string): string[] {
  const me = getSeller(db, sellerId);
  if (!me) return [sellerId];
  const key = normalizeBizNo(me.businessNumber);
  return db.sellers.filter((s) => normalizeBizNo(s.businessNumber) === key).map((s) => s.id);
}

export const normalizeBizNo = (v: string) => v.replace(/[^0-9]/g, "");

/** 같은 날짜(겹치는 일정)에 이미 대기/확정된 신청 */
export function findDateConflicts(
  db: Database,
  sellerId: string,
  event: MarketEvent,
  ignoreApplicationId?: string,
): Application[] {
  const ids = sameBusinessSellerIds(db, sellerId);
  return db.applications.filter((a) => {
    if (a.id === ignoreApplicationId) return false;
    if (!ids.includes(a.sellerId) || !isActive(a)) return false;
    const other = getEvent(db, a.eventId);
    return !!other && eventsOverlap(other, event);
  });
}

// ───────────────────────── 패널티 ─────────────────────────

export function isRestricted(seller: Seller, today: string): boolean {
  if (!seller.penalty.restricted) return false;
  if (seller.penalty.restrictedUntil && seller.penalty.restrictedUntil < today) return false;
  return true;
}

// ───────────────────────── 신청 자격 검사 ─────────────────────────

export type EligibilityCode =
  | "EVENT_NOT_FOUND"
  | "SELLER_NOT_FOUND"
  | "EVENT_NOT_OPEN"
  | "DEADLINE_PASSED"
  | "SELLER_RESTRICTED"
  | "CATEGORY_NOT_ALLOWED"
  | "NOT_MY_CATEGORY"
  | "CATEGORY_SOLD_OUT"
  | "ALREADY_APPLIED_EVENT"
  | "DATE_CONFLICT"
  | "BOOTH_NOT_FOUND"
  | "BOOTH_NOT_AVAILABLE"
  | "ZONE_MISMATCH"
  | "DOC_EXPIRED";

export interface RuleViolation {
  code: EligibilityCode;
  message: string;
}

export interface EligibilityInput {
  sellerId: string;
  eventId: string;
  categoryId: string;
  boothId?: string;
  today: string;
}

/**
 * 셀러가 해당 행사/업종/부스로 신청할 수 있는지 검사합니다.
 * boothId 없이 호출하면 행사·업종 단위로만 검사합니다 (부스 선택 전 안내용).
 */
export function checkEligibility(db: Database, input: EligibilityInput): RuleViolation[] {
  const errors: RuleViolation[] = [];
  const event = getEvent(db, input.eventId);
  const seller = getSeller(db, input.sellerId);
  if (!event) return [{ code: "EVENT_NOT_FOUND", message: "행사를 찾을 수 없습니다." }];
  if (!seller) return [{ code: "SELLER_NOT_FOUND", message: "셀러 정보를 찾을 수 없습니다." }];

  if (event.status !== "OPEN") {
    errors.push({ code: "EVENT_NOT_OPEN", message: "현재 모집 중인 행사가 아닙니다." });
  } else if (input.today > event.applyDeadline) {
    errors.push({ code: "DEADLINE_PASSED", message: `신청 마감일(${event.applyDeadline})이 지났습니다.` });
  }

  if (isRestricted(seller, input.today)) {
    const until = seller.penalty.restrictedUntil ? `${seller.penalty.restrictedUntil}까지 ` : "";
    errors.push({
      code: "SELLER_RESTRICTED",
      message: `노쇼/경고 누적으로 ${until}입점 신청이 제한된 계정입니다. 운영팀에 문의해 주세요.`,
    });
  }

  const category = getCategory(db, input.categoryId);
  const usage = quotaUsage(db, event).find((q) => q.categoryId === input.categoryId);
  if (input.categoryId !== seller.defaultCategoryId) {
    // 가입한 주 업종으로만 신청 (욕심 신청 → 불참 방지). 업종 변경은 운영팀이
    const mine = getCategory(db, seller.defaultCategoryId);
    errors.push({
      code: "NOT_MY_CATEGORY",
      message: `가입한 주 업종('${mine?.name ?? "미지정"}')으로만 신청할 수 있어요. 업종이 바뀌었다면 운영팀에 문의해 주세요.`,
    });
  } else if (!usage || !category) {
    errors.push({
      code: "CATEGORY_NOT_ALLOWED",
      message: category ? `이 행사는 '${category.name}' 업종을 모집하지 않아요.` : "이 행사에서 모집하지 않는 업종입니다.",
    });
  } else if (usage.soldOut) {
    errors.push({
      code: "CATEGORY_SOLD_OUT",
      message: `'${category.name}' 업종은 최대 ${usage.maxTeams}팀이 모두 찼습니다 (마감).`,
    });
  }

  const conflicts = findDateConflicts(db, input.sellerId, event);
  const sameEvent = conflicts.find((a) => a.eventId === event.id);
  if (sameEvent) {
    errors.push({ code: "ALREADY_APPLIED_EVENT", message: "이미 이 행사에 신청한 내역이 있습니다." });
  } else if (conflicts.length > 0) {
    const other = getEvent(db, conflicts[0].eventId);
    errors.push({
      code: "DATE_CONFLICT",
      message: `같은 날짜에 이미 '${other?.name ?? "다른 행사"}'에 신청(${APPLICATION_STATUS_LABEL[conflicts[0].status]})되어 있습니다. 1인 1일 1행사 원칙에 따라 중복 신청할 수 없습니다.`,
    });
  }

  for (const v of expiredDocsForEvent(db, input.sellerId, category, event)) errors.push(v);

  if (input.boothId) {
    const booth = getBooth(db, input.boothId);
    if (!booth || booth.eventId !== event.id) {
      errors.push({ code: "BOOTH_NOT_FOUND", message: "부스를 찾을 수 없습니다." });
    } else {
      if (boothState(db, booth) !== "AVAILABLE") {
        errors.push({ code: "BOOTH_NOT_AVAILABLE", message: `${booth.number} 부스는 신청할 수 없는 상태입니다.` });
      }
      if (category && category.zone !== booth.zone) {
        errors.push({
          code: "ZONE_MISMATCH",
          message: `'${category.name}' 업종은 ${ZONE_LABEL[category.zone]} 부스만 신청할 수 있습니다.`,
        });
      }
    }
  }
  return errors;
}

// ───────────────────────── 신청서 입력값 검사 ─────────────────────────

export interface ApplicationFormInput {
  businessName: string;
  menus: string[];
  vehicleMemo?: string;
  docs: DocumentChecks;
}

/** 업종/구역에 따라 필수인 서류 */
export function requiredDocs(category: Category | undefined): (keyof DocumentChecks)[] {
  const docs: (keyof DocumentChecks)[] = ["businessLicense", "insurance"];
  if (category?.zone === "FOOD_TRUCK") docs.push("healthCert", "vehicleReg");
  return docs;
}

export const DOC_LABEL: Record<keyof DocumentChecks, string> = {
  businessLicense: "사업자등록증",
  healthCert: "보건증(위생교육 이수증)",
  insurance: "영업배상책임보험",
  vehicleReg: "차량등록증·푸드트럭 영업신고증",
};

/** 서류 보관함에서 종류별 가장 최근 서류 (반려 제외) */
export function latestDocument(db: Database, sellerId: string, kind: keyof DocumentChecks): SellerDocument | undefined {
  return db.documents
    .filter((d) => d.sellerId === sellerId && d.kind === kind && d.status !== "REJECTED")
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt) || b.id.localeCompare(a.id))[0];
}

/** 필수 서류 중 보관함에 올린 최신 서류가 행사 마지막 날 전에 만료되는 것 */
export function expiredDocsForEvent(
  db: Database,
  sellerId: string,
  category: Category | undefined,
  event: MarketEvent,
): RuleViolation[] {
  if (!category) return [];
  return requiredDocs(category).flatMap((k) => {
    const doc = latestDocument(db, sellerId, k);
    if (!doc?.expiresAt || doc.expiresAt >= event.endDate) return [];
    return [
      {
        code: "DOC_EXPIRED" as const,
        message: `'${DOC_LABEL[k]}' 유효기간(${doc.expiresAt})이 행사 마지막 날(${event.endDate})보다 먼저 끝납니다. 내 서류에서 새 서류를 올려 주세요.`,
      },
    ];
  });
}

export function validateForm(form: ApplicationFormInput, category: Category | undefined): string[] {
  const errors: string[] = [];
  if (!form.businessName.trim()) errors.push("상호명을 입력해 주세요.");
  const menus = form.menus.map((m) => m.trim()).filter(Boolean);
  if (menus.length === 0) errors.push("대표 메뉴/품목을 1개 이상 입력해 주세요.");
  if (menus.length > MAX_MENUS) errors.push(`대표 메뉴는 최대 ${MAX_MENUS}개까지 입력할 수 있습니다.`);
  const missing = requiredDocs(category).filter((d) => !form.docs[d]);
  if (missing.length) errors.push(`필수 서류를 확인해 주세요: ${missing.map((d) => DOC_LABEL[d]).join(", ")}`);
  return errors;
}

// ───────────────────────── 관리자 처리 검사 ─────────────────────────

/** 승인 가능 여부 (APPROVED 기준 쿼터일 때 초과 승인 방지 등) */
export function checkApprove(db: Database, app: Application): string[] {
  const errors: string[] = [];
  if (app.status !== "PENDING") errors.push("대기 중인 신청만 승인할 수 있습니다.");
  const event = getEvent(db, app.eventId);
  if (!event) return ["행사를 찾을 수 없습니다."];
  const usage = quotaUsage(db, event).find((q) => q.categoryId === app.categoryId);
  if (usage && usage.approved >= usage.maxTeams) {
    errors.push(`'${usage.category?.name}' 업종 확정 팀이 이미 최대(${usage.maxTeams}팀)입니다.`);
  }
  const conflicts = findDateConflicts(db, app.sellerId, event, app.id).filter((a) => a.status === "APPROVED");
  if (conflicts.length) {
    errors.push("이 셀러는 같은 날짜의 다른 행사에 이미 입점 확정되어 있습니다.");
  }
  return errors;
}

/** 부스 재배정 가능 여부 */
export function checkReassign(db: Database, app: Application, targetBoothId: string): string[] {
  const errors: string[] = [];
  if (!isActive(app)) errors.push("대기/확정 상태의 신청만 부스를 변경할 수 있습니다.");
  const booth = getBooth(db, targetBoothId);
  if (!booth || booth.eventId !== app.eventId) return [...errors, "같은 행사의 부스만 선택할 수 있습니다."];
  if (booth.id === app.boothId) errors.push("현재 배정된 부스와 같습니다.");
  else if (boothState(db, booth) !== "AVAILABLE") errors.push(`${booth.number} 부스는 비어 있지 않습니다.`);
  const category = getCategory(db, app.categoryId);
  if (category && category.zone !== booth.zone) {
    errors.push(`'${category.name}' 업종은 ${ZONE_LABEL[category.zone]}에만 배정할 수 있습니다.`);
  }
  return errors;
}

// ───────────────────────── 공석 모집 안내 ─────────────────────────

export function formatDateKo(date: string) {
  const d = new Date(`${date}T00:00:00`);
  const w = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${w})`;
}

export function formatEventPeriod(e: MarketEvent) {
  const days = e.startDate === e.endDate ? formatDateKo(e.startDate) : `${formatDateKo(e.startDate)} ~ ${formatDateKo(e.endDate)}`;
  return `${days} ${e.startTime}~${e.endTime}`;
}

export interface RecruitOptions {
  tone: "kakao" | "sms";
  includeBoothNumbers: boolean;
  contact: string;
  extra?: string;
}

/** 공석 모집 안내 문구 생성 (마감되지 않은 업종 기준) */
export function buildRecruitMessage(db: Database, event: MarketEvent, opts: RecruitOptions): string {
  const open = openCategories(db, event);
  const { byZone } = boothSummary(db, event.id);
  const availableBooths = boothsOfEvent(db, event.id).filter((b) => boothState(db, b) === "AVAILABLE");
  const zoneLine = (z: ZoneType) => {
    const nums = availableBooths.filter((b) => b.zone === z).map((b) => b.number);
    if (!nums.length) return null;
    return `${ZONE_LABEL[z]} ${nums.length}자리${opts.includeBoothNumbers ? ` (${nums.join(", ")})` : ""}`;
  };
  const zones = (["FOOD_TRUCK", "GENERAL"] as ZoneType[]).map(zoneLine).filter(Boolean) as string[];
  const cats = open
    .filter((q) => byZone[q.category?.zone ?? "GENERAL"].available > 0)
    .map((q) => `${q.category?.emoji ?? ""} ${q.category?.name} (${q.remaining}팀)`.trim());

  if (opts.tone === "sms") {
    return [
      `[공석모집] ${event.name}`,
      `${formatEventPeriod(event)} / ${event.venue}`,
      zones.length ? `잔여: ${zones.join(", ")}` : "잔여 부스 없음",
      cats.length ? `모집업종: ${cats.map((c) => c.replace(/^\S+\s/, "")).join(", ")}` : "모집 업종 없음",
      `신청마감 ${formatDateKo(event.applyDeadline)}`,
      opts.extra?.trim(),
      `문의 ${opts.contact}`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `📢 [공석 모집 안내] ${event.name}`,
    "",
    "안녕하세요, 셀러님! 아래 행사에 빈자리가 생겨 추가 모집합니다.",
    "",
    `▶ 일시: ${formatEventPeriod(event)}`,
    `▶ 장소: ${event.venue} (${event.address})`,
    `▶ 신청 마감: ${formatDateKo(event.applyDeadline)}`,
    "",
    "■ 잔여 부스",
    ...(zones.length ? zones.map((z) => `- ${z}`) : ["- 현재 잔여 부스가 없습니다."]),
    "",
    "■ 모집 업종 (잔여 팀 수)",
    ...(cats.length ? cats.map((c) => `- ${c}`) : ["- 모든 업종이 마감되었습니다."]),
    "",
    "※ 동일 업종은 정원이 차면 자동 마감됩니다.",
    "※ 같은 날짜에 다른 지점 행사에 신청하신 분은 중복 신청이 불가합니다.",
    ...(opts.extra?.trim() ? ["", opts.extra.trim()] : []),
    "",
    `☎ 문의: ${opts.contact}`,
  ].join("\n");
}
