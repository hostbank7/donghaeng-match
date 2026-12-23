/**
 * 운영 기능 규칙 (순수 함수): 공지사항 · 대기 등록 · 확정 안내 · 당일 체크인 · 일정 변경
 * - Supabase 구현에서는 같은 규칙을 DB 함수(supabase/migrations/…0004_operations.sql)가 수행합니다.
 */
import {
  checkEligibility,
  dateRangesOverlap,
  formatDateKo,
  formatEventPeriod,
  getCategory,
  getEvent,
  getSeller,
  isActive,
  quotaUsage,
  sameBusinessSellerIds,
} from "./rules";
import type { Application, Database, MarketEvent, Notice, NoticeAudience, NoticeScope, Seller, WaitlistEntry } from "./types";

// ───────────────────────── 공지사항 ─────────────────────────

export const NOTICE_SCOPE_LABEL: Record<NoticeScope, string> = {
  ALL: "전체",
  REGION: "지역",
  EVENT: "행사",
};

export const NOTICE_AUDIENCE_LABEL: Record<NoticeAudience, string> = {
  ALL: "신청자 + 대기 등록자",
  APPLICANTS: "신청자 (대기·확정)",
  APPROVED: "입점 확정 셀러만",
};

/** 지역 문자열의 첫 단어 (예: "서울 성동구" → "서울") */
export const regionKey = (region: string) => region.trim().split(/\s+/)[0] ?? "";

/** 공지 범위를 사람이 읽는 말로 */
export function noticeTargetLabel(db: Database, n: Notice): string {
  if (n.scope === "ALL") return "전체 셀러";
  if (n.scope === "REGION") return `${n.region ?? ""} 지역`;
  const ev = n.eventId ? getEvent(db, n.eventId) : undefined;
  return `${ev?.name ?? "삭제된 행사"} · ${NOTICE_AUDIENCE_LABEL[n.audience]}`;
}

/** 지역 소식을 받는 셀러: 관심 지역을 안 정했거나, 관심 지역에 포함되거나, 그 지역 행사에 신청 중인 셀러 */
export function regionAudienceIds(db: Database, region: string): string[] {
  const busy = new Set(
    db.applications
      .filter((a) => isActive(a) && regionKey(getEvent(db, a.eventId)?.region ?? "") === region)
      .map((a) => a.sellerId),
  );
  return db.sellers
    .filter((s) => !s.interestRegions?.length || s.interestRegions.includes(region) || busy.has(s.id))
    .map((s) => s.id);
}

/** 공지를 받는 셀러 id (전체 공지면 null = 모든 셀러) */
export function eventNoticeRecipientIds(db: Database, n: Notice): string[] | null {
  if (n.recipientIds) return n.recipientIds;
  if (n.scope === "REGION") return regionAudienceIds(db, n.region ?? "");
  if (n.scope !== "EVENT" || !n.eventId) return null;
  const apps = db.applications.filter((a) => a.eventId === n.eventId);
  const ids = new Set<string>();
  for (const a of apps) {
    if (n.audience === "APPROVED" ? a.status === "APPROVED" : isActive(a)) ids.add(a.sellerId);
  }
  if (n.audience === "ALL") db.waitlist.filter((w) => w.eventId === n.eventId).forEach((w) => ids.add(w.sellerId));
  return [...ids];
}

/** 공지를 받아야 하는 셀러 목록 (읽음 확인 대상) */
export function noticeRecipients(db: Database, n: Notice): Seller[] {
  const ids = eventNoticeRecipientIds(db, n);
  if (ids === null) return db.sellers;
  return ids.map((id) => getSeller(db, id)).filter((s): s is Seller => !!s);
}

export const isNoticeLive = (n: Notice, today: string) => !n.expiresAt || n.expiresAt >= today;

/** 이 셀러에게 보이는 공지 (sellerId 없으면 운영자: 전부) — 고정·긴급·최신 순 */
export function visibleNotices(db: Database, sellerId: string | null, today: string, opts: { includeExpired?: boolean } = {}) {
  return db.notices
    .filter((n) => opts.includeExpired || isNoticeLive(n, today))
    .filter((n) => {
      if (!sellerId) return true;
      const ids = eventNoticeRecipientIds(db, n);
      return ids === null || ids.includes(sellerId);
    })
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || Number(b.urgent) - Number(a.urgent) || b.createdAt.localeCompare(a.createdAt),
    );
}

/** 방문객(로그인 전)에게 보여 줄 공지: 전체·지역 공지만 (행사 참여 셀러 공지·개별 공지 제외) */
export const publicNotices = (db: Database, today: string) =>
  visibleNotices(db, null, today).filter((n) => !n.recipientIds && (n.scope === "ALL" || (n.scope === "REGION" && !n.eventId)));

/** 특정 행사 화면에 함께 보여 줄 공지: 그 행사 공지 + 같은 지역 공지 + 전체 공지 중 고정/긴급 */
export function noticesForEvent(db: Database, event: MarketEvent, sellerId: string | null, today: string) {
  return visibleNotices(db, sellerId, today).filter(
    (n) =>
      n.eventId === event.id ||
      (n.scope === "REGION" && !n.eventId && n.region === regionKey(event.region)) ||
      (n.scope === "ALL" && (n.pinned || n.urgent)),
  );
}

export const isNoticeRead = (db: Database, noticeId: string, sellerId: string) =>
  db.noticeReads.some((r) => r.noticeId === noticeId && r.sellerId === sellerId);

export const unreadNotices = (db: Database, sellerId: string, today: string) =>
  visibleNotices(db, sellerId, today).filter((n) => !isNoticeRead(db, n.id, sellerId));

export function noticeReadStats(db: Database, n: Notice) {
  const recipients = noticeRecipients(db, n);
  const read = recipients.filter((s) => isNoticeRead(db, n.id, s.id));
  const unread = recipients.filter((s) => !isNoticeRead(db, n.id, s.id));
  return { recipients, read, unread };
}

export function validateNotice(db: Database, n: Notice): string[] {
  const errors: string[] = [];
  if (!n.title.trim()) errors.push("공지 제목을 입력해 주세요.");
  if (!n.body.trim()) errors.push("공지 내용을 입력해 주세요.");
  if (n.scope === "REGION" && !n.region?.trim()) errors.push("공지할 지역을 선택해 주세요.");
  if (n.scope === "EVENT" && (!n.eventId || !getEvent(db, n.eventId))) errors.push("공지할 행사를 선택해 주세요.");
  return errors;
}

/** 안 읽은 셀러에게 따로 보낼 문자 문구 */
export function buildNoticeSms(n: Notice, contact = "") {
  const body = n.body.trim().replace(/\n{2,}/g, "\n");
  return [`[마켓메이트${n.urgent ? " 긴급" : ""}] ${n.title.trim()}`, body.length > 140 ? `${body.slice(0, 140)}…` : body, contact && `문의 ${contact}`]
    .filter(Boolean)
    .join("\n");
}

export interface NoticeTemplate {
  key: string;
  label: string;
  urgent: boolean;
  audience: NoticeAudience;
  title: string;
  body: string;
}

/** 행사 공지 템플릿 */
export function noticeTemplates(event: MarketEvent): NoticeTemplate[] {
  const when = formatEventPeriod(event);
  return [
    {
      key: "arrival",
      label: "입차·세팅 안내",
      urgent: false,
      audience: "APPROVED",
      title: `[입차 안내] ${event.name}`,
      body: `입점 확정 셀러님께 안내드립니다.\n\n▶ 일시: ${when}\n▶ 장소: ${event.venue} (${event.address})\n▶ 입차: 행사 시작 1시간 전까지 완료\n▶ 세팅: 배정 부스 번호를 확인하고 부스 밖 진열은 삼가 주세요.\n\n현장 도착 후 운영 부스에서 체크인해 주세요.`,
    },
    {
      key: "rain",
      label: "우천 대비 안내",
      urgent: true,
      audience: "APPLICANTS",
      title: `[우천 대비] ${event.name}`,
      body: `행사일 비 예보가 있습니다.\n\n- 개최 여부는 행사 전날 18시까지 공지로 안내드립니다.\n- 텐트 고정용 모래주머니·방수포를 준비해 주세요.\n- 연기/취소 시 신청은 자동으로 유지·정리되며 별도 안내드립니다.`,
    },
    {
      key: "teardown",
      label: "철수 안내",
      urgent: false,
      audience: "APPROVED",
      title: `[철수 안내] ${event.name}`,
      body: `행사 종료(${event.endTime}) 후 30분 안에 철수를 완료해 주세요.\n\n- 쓰레기는 지정 장소에 분리 배출\n- 차량은 진입 순서의 역순으로 출차\n- 철수 시간 미준수 시 경고가 누적될 수 있습니다.`,
    },
  ];
}

/** 행사가 처음 모집을 시작하면 그 지역 관심 셀러에게 올리는 공지 */
export function newEventNotice(event: MarketEvent, id: string, createdAt: string): Notice {
  const region = regionKey(event.region);
  return {
    id,
    title: `[새 행사] ${event.name}`,
    body: [
      `${event.region} 지역에 새 행사가 열렸어요.`,
      "",
      `▶ 일시: ${formatEventPeriod(event)}`,
      `▶ 장소: ${event.venue}`,
      `▶ 신청 마감: ${formatDateKo(event.applyDeadline)}`,
      "",
      "행사 보드에서 도면을 보고 바로 신청하세요.",
    ].join("\n"),
    scope: region ? "REGION" : "ALL",
    region: region || undefined,
    eventId: event.id,
    audience: "ALL",
    pinned: false,
    urgent: false,
    expiresAt: event.applyDeadline,
    author: "자동 알림",
    createdAt,
  };
}

/** 셀러가 고를 수 있는 지역 목록 (기본 + 행사가 있는 지역) */
export function regionOptions(db: Database): string[] {
  return [...new Set(["서울", "경기", "인천", ...db.events.map((e) => regionKey(e.region))])].filter(Boolean);
}

// ───────────────────────── 대기 등록 ─────────────────────────

export const waitlistOf = (db: Database, eventId: string, categoryId: string) =>
  db.waitlist
    .filter((w) => w.eventId === eventId && w.categoryId === categoryId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));

export interface WaitlistStatus {
  entry: WaitlistEntry;
  /** 1부터 시작하는 순번 */
  position: number;
  total: number;
  remaining: number;
  /** 자리가 났고, 내 순번이 남은 자리 안에 들어옴 → 지금 신청 안내 */
  canApplyNow: boolean;
}

export function waitlistStatus(db: Database, entry: WaitlistEntry): WaitlistStatus {
  const list = waitlistOf(db, entry.eventId, entry.categoryId);
  const position = list.findIndex((w) => w.id === entry.id) + 1;
  const event = getEvent(db, entry.eventId);
  const usage = event ? quotaUsage(db, event).find((q) => q.categoryId === entry.categoryId) : undefined;
  const remaining = usage?.remaining ?? 0;
  const open = event?.status === "OPEN" && !usage?.soldOut;
  return { entry, position, total: list.length, remaining, canApplyNow: !!open && position > 0 && position <= remaining };
}

export const myWaitlist = (db: Database, sellerId: string) =>
  db.waitlist.filter((w) => w.sellerId === sellerId).map((w) => waitlistStatus(db, w));

/** 대기 등록 가능 여부: 업종 마감 말고는 신청 자격이 모두 있어야 하고, 행사당 1건 */
export function checkJoinWaitlist(
  db: Database,
  input: { sellerId: string; eventId: string; categoryId: string; today: string },
): string[] {
  const violations = checkEligibility(db, input);
  // 서류 만료는 신청할 때 다시 확인하므로 대기 등록은 막지 않음
  const errors = violations.filter((v) => v.code !== "CATEGORY_SOLD_OUT" && v.code !== "DOC_EXPIRED").map((v) => v.message);
  const soldOut = violations.some((v) => v.code === "CATEGORY_SOLD_OUT");
  if (!errors.length && !soldOut) errors.push("아직 자리가 있는 업종입니다. 바로 신청해 주세요.");
  if (db.waitlist.some((w) => w.eventId === input.eventId && w.sellerId === input.sellerId))
    errors.push("이 행사에 이미 대기 등록되어 있습니다.");
  return errors;
}

/** 신청이 들어가면, 같은 사업자의 겹치는 날짜 행사 대기 등록은 정리 */
export function waitlistEntriesClearedBy(db: Database, sellerId: string, event: MarketEvent): WaitlistEntry[] {
  const same = sameBusinessSellerIds(db, sellerId);
  return db.waitlist.filter((w) => {
    if (!same.includes(w.sellerId)) return false;
    const ev = getEvent(db, w.eventId);
    return !!ev && dateRangesOverlap(ev.startDate, ev.endDate, event.startDate, event.endDate);
  });
}

// ───────────────────────── 확정 안내 · 체크인 ─────────────────────────

export function checkAckGuide(app: Application | undefined, sellerId: string): string[] {
  if (!app) return ["신청 내역을 찾을 수 없습니다."];
  if (app.sellerId !== sellerId) return ["본인 신청만 확인할 수 있습니다."];
  if (app.status !== "APPROVED") return ["입점 확정된 신청만 안내문을 확인할 수 있습니다."];
  return [];
}

export function checkSetAttendance(db: Database, app: Application | undefined, today: string): string[] {
  if (!app) return ["신청 내역을 찾을 수 없습니다."];
  if (app.status !== "APPROVED") return ["입점 확정된 신청만 체크인할 수 있습니다."];
  if (app.attendance === "NO_SHOW") return ["이미 노쇼 처리된 신청입니다. 패널티 관리에서 확인해 주세요."];
  const ev = getEvent(db, app.eventId);
  if (ev && today < ev.startDate) return ["행사 당일부터 체크인할 수 있습니다."];
  return [];
}

/** 노쇼 처리 대상: 확정됐지만 체크인하지 않은 신청 */
export const noShowCandidates = (db: Database, eventId: string) =>
  db.applications.filter((a) => a.eventId === eventId && a.status === "APPROVED" && !a.attendance);

export function checkMarkNoShows(db: Database, eventId: string, today: string): string[] {
  const ev = getEvent(db, eventId);
  if (!ev) return ["행사를 찾을 수 없습니다."];
  if (today < ev.startDate) return ["행사 당일부터 노쇼 처리할 수 있습니다."];
  if (!noShowCandidates(db, eventId).length) return ["노쇼 처리할 셀러가 없습니다. (모두 체크인 완료)"];
  return [];
}

export function attendanceSummary(db: Database, eventId: string) {
  const approved = db.applications.filter((a) => a.eventId === eventId && a.status === "APPROVED");
  return {
    approved: approved.length,
    checkedIn: approved.filter((a) => a.attendance === "CHECKED_IN").length,
    noShow: approved.filter((a) => a.attendance === "NO_SHOW").length,
    acked: approved.filter((a) => a.guideAckAt).length,
  };
}

// ───────────────────────── 일정 변경 · 행사 취소 ─────────────────────────

export interface RescheduleInput {
  startDate: string;
  endDate: string;
  applyDeadline: string;
  reason: string;
}

export function validateReschedule(db: Database, eventId: string, input: RescheduleInput): string[] {
  const ev = getEvent(db, eventId);
  if (!ev) return ["행사를 찾을 수 없습니다."];
  const errors: string[] = [];
  if (ev.status === "CANCELLED") errors.push("취소된 행사는 일정을 바꿀 수 없습니다.");
  if (!input.startDate || !input.endDate) errors.push("새 행사 날짜를 입력해 주세요.");
  else if (input.endDate < input.startDate) errors.push("종료일이 시작일보다 빠릅니다.");
  if (input.applyDeadline && input.startDate && input.applyDeadline > input.startDate)
    errors.push("신청 마감일은 행사 시작일 이전이어야 합니다.");
  if (ev.startDate === input.startDate && ev.endDate === input.endDate) errors.push("기존 일정과 같습니다.");
  if (!input.reason.trim()) errors.push("변경 사유를 입력해 주세요.");
  return errors;
}

/** 새 날짜에서 같은 사업자의 다른 활성 신청과 겹치는 이 행사 신청 */
export function rescheduleConflicts(db: Database, eventId: string, startDate: string, endDate: string): Application[] {
  return db.applications.filter((a) => {
    if (a.eventId !== eventId || !isActive(a)) return false;
    const same = sameBusinessSellerIds(db, a.sellerId);
    return db.applications.some((o) => {
      if (o.eventId === eventId || !isActive(o) || !same.includes(o.sellerId)) return false;
      const ev = getEvent(db, o.eventId);
      return !!ev && dateRangesOverlap(ev.startDate, ev.endDate, startDate, endDate);
    });
  });
}

export function rescheduleNoticeBody(event: MarketEvent, input: RescheduleInput) {
  const next = { ...event, startDate: input.startDate, endDate: input.endDate };
  return [
    `${event.name} 일정이 변경되었습니다.`,
    "",
    `▶ 기존: ${formatEventPeriod(event)}`,
    `▶ 변경: ${formatEventPeriod(next)}`,
    `▶ 사유: ${input.reason.trim()}`,
    "",
    "기존 신청과 배정 부스는 그대로 유지됩니다.",
    "변경된 날짜에 참여가 어려우면 '내 신청'에서 취소하거나 운영팀에 알려 주세요.",
  ].join("\n");
}

export function cancelNoticeBody(event: MarketEvent, reason: string) {
  return [
    `${formatDateKo(event.startDate)} ${event.name} 행사가 취소되었습니다.`,
    "",
    `▶ 사유: ${reason.trim()}`,
    "",
    "해당 행사 신청은 모두 취소 처리되었으며 패널티는 없습니다.",
    "이용료를 미리 보내신 경우 운영팀이 개별 연락드립니다.",
  ].join("\n");
}

export const categoryName = (db: Database, id: string) => getCategory(db, id)?.name ?? id;
