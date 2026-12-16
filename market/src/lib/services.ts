/**
 * 애플리케이션 서비스 (유스케이스)
 * - 화면은 이 함수들만 호출합니다. 규칙 검사(domain/rules) + 저장(repository)을 한 트랜잭션으로 묶습니다.
 */
import { repository } from "./data";
import {
  checkApprove,
  checkEligibility,
  checkReassign,
  getCategory,
  getSeller,
  isActive,
  validateForm,
  type ApplicationFormInput,
} from "./domain/rules";
import type {
  Application,
  Booth,
  Database,
  MarketEvent,
  PenaltyRecord,
  PenaltyType,
  Seller,
} from "./domain/types";

/** 규칙 위반 에러 — 여러 메시지를 담아 화면에 그대로 보여줍니다 */
export class DomainError extends Error {
  constructor(public messages: string[]) {
    super(messages.join("\n"));
    this.name = "DomainError";
  }
}

const fail = (messages: string[]) => {
  if (messages.length) throw new DomainError(messages);
};

/** 기준일 (YYYY-MM-DD). 시연을 위해 NEXT_PUBLIC_DEMO_TODAY로 고정할 수 있습니다 */
export function today(): string {
  const fixed = process.env.NEXT_PUBLIC_DEMO_TODAY;
  if (fixed) return fixed;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const now = () => new Date().toISOString();

// ───────────────────────── 셀러 ─────────────────────────

export interface SubmitApplicationInput {
  sellerId: string;
  eventId: string;
  boothId: string;
  categoryId: string;
  form: ApplicationFormInput;
}

/** 부스 신청 (가예약 → 신청 대기) */
export function submitApplication(input: SubmitApplicationInput): Promise<Application> {
  return repository.transaction((db) => {
    const category = getCategory(db, input.categoryId);
    fail(validateForm(input.form, category));
    fail(
      checkEligibility(db, {
        sellerId: input.sellerId,
        eventId: input.eventId,
        categoryId: input.categoryId,
        boothId: input.boothId,
        today: today(),
      }).map((v) => v.message),
    );
    const app: Application = {
      id: newId("a"),
      eventId: input.eventId,
      boothId: input.boothId,
      sellerId: input.sellerId,
      categoryId: input.categoryId,
      businessName: input.form.businessName.trim(),
      menus: input.form.menus.map((m) => m.trim()).filter(Boolean),
      vehicleMemo: input.form.vehicleMemo?.trim() || undefined,
      docs: input.form.docs,
      status: "PENDING",
      createdAt: now(),
    };
    db.applications.push(app);
    return app;
  });
}

/** 셀러 본인의 대기 중 신청 취소 → 부스·쿼터 반환 */
export function cancelMyApplication(appId: string, sellerId: string) {
  return repository.transaction((db) => {
    const app = findApp(db, appId);
    fail(app.sellerId !== sellerId ? ["본인 신청만 취소할 수 있습니다."] : []);
    fail(app.status !== "PENDING" ? ["대기 중인 신청만 직접 취소할 수 있습니다. 확정 건은 운영팀에 문의해 주세요."] : []);
    Object.assign(app, { status: "CANCELLED", decidedAt: now() } satisfies Partial<Application>);
  });
}

// ───────────────────────── 관리자: 신청 처리 ─────────────────────────

function findApp(db: Database, id: string) {
  const app = db.applications.find((a) => a.id === id);
  if (!app) throw new DomainError(["신청 내역을 찾을 수 없습니다."]);
  return app;
}

export function approveApplication(appId: string, adminMemo?: string) {
  return repository.transaction((db) => {
    const app = findApp(db, appId);
    fail(checkApprove(db, app));
    Object.assign(app, { status: "APPROVED", decidedAt: now(), adminMemo: adminMemo || app.adminMemo });
  });
}

/** 반려 → 부스와 업종 쿼터가 다시 열림 */
export function rejectApplication(appId: string, reason: string) {
  return repository.transaction((db) => {
    const app = findApp(db, appId);
    fail(app.status !== "PENDING" ? ["대기 중인 신청만 반려할 수 있습니다."] : []);
    fail(!reason.trim() ? ["반려 사유를 입력해 주세요."] : []);
    Object.assign(app, { status: "REJECTED", rejectReason: reason.trim(), decidedAt: now() });
  });
}

/** 확정 건 취소 (셀러 요청/운영 사유) → 공석 발생 */
export function cancelApprovedApplication(appId: string, reason: string) {
  return repository.transaction((db) => {
    const app = findApp(db, appId);
    fail(!isActive(app) ? ["대기/확정 상태의 신청만 취소할 수 있습니다."] : []);
    Object.assign(app, { status: "CANCELLED", rejectReason: reason.trim() || "운영팀 취소", decidedAt: now() });
  });
}

export function reassignBooth(appId: string, boothId: string) {
  return repository.transaction((db) => {
    const app = findApp(db, appId);
    fail(checkReassign(db, app, boothId));
    app.boothId = boothId;
  });
}

// ───────────────────────── 관리자: 행사/부스 ─────────────────────────

export function validateEventDraft(db: Database, event: MarketEvent, booths: Booth[]): string[] {
  const errors: string[] = [];
  if (!event.name.trim()) errors.push("행사명을 입력해 주세요.");
  if (!event.venue.trim()) errors.push("장소를 입력해 주세요.");
  if (!event.startDate || !event.endDate) errors.push("행사 날짜를 입력해 주세요.");
  else if (event.endDate < event.startDate) errors.push("종료일이 시작일보다 빠릅니다.");
  if (event.applyDeadline && event.startDate && event.applyDeadline > event.startDate)
    errors.push("신청 마감일은 행사 시작일 이전이어야 합니다.");
  if (event.quotas.length === 0) errors.push("업종 쿼터를 1개 이상 설정해 주세요.");
  if (event.quotas.some((q) => q.maxTeams < 1)) errors.push("업종별 최대 팀 수는 1 이상이어야 합니다.");

  const nums = booths.map((b) => b.number.trim());
  const dup = nums.filter((n, i) => nums.indexOf(n) !== i);
  if (nums.some((n) => !n)) errors.push("부스 번호가 비어 있는 부스가 있습니다.");
  if (dup.length) errors.push(`부스 번호가 중복됩니다: ${[...new Set(dup)].join(", ")}`);

  // 신청이 걸려 있는 부스 삭제/구역 변경 방지
  const active = db.applications.filter((a) => a.eventId === event.id && isActive(a));
  for (const a of active) {
    const b = booths.find((x) => x.id === a.boothId);
    if (!b) {
      const old = db.booths.find((x) => x.id === a.boothId);
      errors.push(`${old?.number ?? a.boothId} 부스에는 '${a.businessName}' 신청이 있어 삭제할 수 없습니다.`);
    } else if (getCategory(db, a.categoryId)?.zone !== b.zone) {
      errors.push(`${b.number} 부스는 '${a.businessName}' 신청이 있어 구역을 바꿀 수 없습니다.`);
    }
  }
  return errors;
}

export function saveEvent(event: MarketEvent, booths: Booth[]) {
  return repository.transaction((db) => {
    fail(validateEventDraft(db, event, booths));
    const i = db.events.findIndex((e) => e.id === event.id);
    if (i >= 0) db.events[i] = event;
    else db.events.push(event);
    db.booths = [...db.booths.filter((b) => b.eventId !== event.id), ...booths.map((b) => ({ ...b, eventId: event.id }))];
  });
}

export function deleteEvent(eventId: string) {
  return repository.deleteEvent(eventId);
}

export function resetDemoData() {
  return repository.reset();
}

// ───────────────────────── 관리자: 패널티 ─────────────────────────

/** 노쇼 누적 시 자동 입점 제한 기준 */
export const NO_SHOW_RESTRICT_THRESHOLD = 2;
export const WARNING_RESTRICT_THRESHOLD = 3;
export const RESTRICT_DAYS = 90;

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export function addPenalty(sellerId: string, type: PenaltyType, memo: string, eventId?: string) {
  return repository.transaction((db) => {
    const s = getSeller(db, sellerId);
    if (!s) throw new DomainError(["셀러를 찾을 수 없습니다."]);
    const p = s.penalty;
    const push = (t: PenaltyType, m: string) =>
      p.history.unshift({ id: newId("p"), type: t, date: today(), eventId, memo: m } satisfies PenaltyRecord);

    push(type, memo.trim() || defaultPenaltyMemo(type));
    if (type === "WARNING" || type === "LATE_CANCEL") p.warningCount++;
    if (type === "NO_SHOW") p.noShowCount++;
    if (type === "RESTRICT") {
      p.restricted = true;
      p.restrictedUntil = addDays(today(), RESTRICT_DAYS);
    }
    if (type === "UNRESTRICT") {
      p.restricted = false;
      p.restrictedUntil = undefined;
    }
    // 자동 제한
    if (
      !p.restricted &&
      (p.noShowCount >= NO_SHOW_RESTRICT_THRESHOLD || p.warningCount >= WARNING_RESTRICT_THRESHOLD)
    ) {
      p.restricted = true;
      p.restrictedUntil = addDays(today(), RESTRICT_DAYS);
      push("RESTRICT", `자동 제한: 노쇼 ${p.noShowCount}회 / 경고 ${p.warningCount}회 누적 (${RESTRICT_DAYS}일)`);
    }
    return s as Seller;
  });
}

export const PENALTY_LABEL: Record<PenaltyType, string> = {
  WARNING: "경고",
  NO_SHOW: "노쇼",
  LATE_CANCEL: "당일 취소",
  RESTRICT: "입점 제한",
  UNRESTRICT: "제한 해제",
};

const defaultPenaltyMemo = (t: PenaltyType) => `${PENALTY_LABEL[t]} 처리`;
