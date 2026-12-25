/**
 * 메모리 스냅샷(Database)에 직접 적용하는 명령들 — 로컬 저장소 구현용.
 * Supabase 구현에서는 같은 규칙을 DB 함수(supabase/migrations)가 수행합니다.
 */
import { DomainError, fail } from "../domain/errors";
import { NO_SHOW_RESTRICT_THRESHOLD, PENALTY_LABEL, RESTRICT_DAYS, WARNING_RESTRICT_THRESHOLD } from "../domain/policy";
import {
  checkApprove,
  getEvent,
  checkEligibility,
  checkReassign,
  getCategory,
  getSeller,
  isActive,
  validateForm,
} from "../domain/rules";
import { formatBusinessNumber, formatPhone, validateSellerSignup, type SellerSignupInput } from "../domain/account";
import { checkReviewDoc, validateDocUpload, type DocUploadInput } from "../domain/docs";
import {
  cancelNoticeBody,
  checkAckGuide,
  checkJoinWaitlist,
  checkMarkNoShows,
  checkSetAttendance,
  newEventNotice,
  noShowCandidates,
  rescheduleConflicts,
  rescheduleNoticeBody,
  validateNotice,
  validateReschedule,
  waitlistEntriesClearedBy,
  type RescheduleInput,
} from "../domain/ops";
import type {
  Application,
  Booth,
  Database,
  DocStatus,
  MarketEvent,
  Notice,
  PenaltyType,
  Seller,
  SellerDocument,
  WaitlistEntry,
} from "../domain/types";
import { addDays, newId, nowIso } from "../util";
import type { SubmitApplicationInput } from "./repository";
import { INQUIRY_STATUS_LABEL, toInquiry, validateInquiry, type HostInquiryInput } from "../domain/inquiry";
import type { InquiryStatus } from "../domain/types";
import { applyProfile, checkConfirmPayment, checkReportPayment, checkWithdrawRequest, validateSellerProfile, type SellerProfileInput } from "../domain/seller-self";

function findApp(db: Database, id: string) {
  const app = db.applications.find((a) => a.id === id);
  if (!app) throw new DomainError(["신청 내역을 찾을 수 없습니다."]);
  return app;
}

export function submitApplication(db: Database, input: SubmitApplicationInput, today: string): Application {
  fail(validateForm(input.form, getCategory(db, input.categoryId)));
  fail(
    checkEligibility(db, {
      sellerId: input.sellerId,
      eventId: input.eventId,
      categoryId: input.categoryId,
      boothId: input.boothId,
      today,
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
    createdAt: nowIso(),
  };
  db.applications.push(app);
  // 신청이 들어가면 같은 날짜 행사들의 대기 등록은 정리
  const cleared = new Set(waitlistEntriesClearedBy(db, input.sellerId, getEvent(db, input.eventId)!).map((w) => w.id));
  db.waitlist = db.waitlist.filter((w) => !cleared.has(w.id));
  return app;
}

export function cancelMyApplication(db: Database, appId: string, sellerId: string) {
  const app = findApp(db, appId);
  fail(app.sellerId !== sellerId ? ["본인 신청만 취소할 수 있습니다."] : []);
  fail(app.status !== "PENDING" ? ["대기 중인 신청만 직접 취소할 수 있습니다. 확정 건은 운영팀에 문의해 주세요."] : []);
  Object.assign(app, { status: "CANCELLED", decidedAt: nowIso() } satisfies Partial<Application>);
}

export function approveApplication(db: Database, appId: string, adminMemo?: string) {
  const app = findApp(db, appId);
  fail(checkApprove(db, app));
  Object.assign(app, { status: "APPROVED", decidedAt: nowIso(), adminMemo: adminMemo || app.adminMemo });
}

export function rejectApplication(db: Database, appId: string, reason: string) {
  const app = findApp(db, appId);
  fail(app.status !== "PENDING" ? ["대기 중인 신청만 반려할 수 있습니다."] : []);
  fail(!reason.trim() ? ["반려 사유를 입력해 주세요."] : []);
  Object.assign(app, { status: "REJECTED", rejectReason: reason.trim(), decidedAt: nowIso() });
}

export function cancelApplication(db: Database, appId: string, reason: string) {
  const app = findApp(db, appId);
  fail(!isActive(app) ? ["대기/확정 상태의 신청만 취소할 수 있습니다."] : []);
  Object.assign(app, { status: "CANCELLED", rejectReason: reason.trim() || "운영팀 취소", decidedAt: nowIso() });
}

export function reassignBooth(db: Database, appId: string, boothId: string) {
  const app = findApp(db, appId);
  fail(checkReassign(db, app, boothId));
  app.boothId = boothId;
}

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
  const dup = nums.filter((n, i) => n && nums.indexOf(n) !== i);
  if (nums.some((n) => !n)) errors.push("부스 번호가 비어 있는 부스가 있습니다.");
  if (dup.length) errors.push(`부스 번호가 중복됩니다: ${[...new Set(dup)].sort().join(", ")}`);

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

export function saveEvent(db: Database, event: MarketEvent, booths: Booth[]) {
  fail(validateEventDraft(db, event, booths));
  const i = db.events.findIndex((e) => e.id === event.id);
  // 처음 모집을 시작하는 행사면 지역 관심 셀러에게 자동 공지
  if (event.status === "OPEN" && (i < 0 || db.events[i].status !== "OPEN"))
    db.notices.push(newEventNotice(event, newId("n"), nowIso()));
  if (i >= 0) db.events[i] = event;
  else db.events.push(event);
  db.booths = [
    ...db.booths.filter((b) => b.eventId !== event.id),
    ...booths.map((b) => ({ ...b, number: b.number.trim(), eventId: event.id })),
  ];
}

export function deleteEvent(db: Database, eventId: string) {
  db.events = db.events.filter((e) => e.id !== eventId);
  db.booths = db.booths.filter((b) => b.eventId !== eventId);
  db.applications = db.applications.filter((a) => a.eventId !== eventId);
  db.waitlist = db.waitlist.filter((w) => w.eventId !== eventId);
  const gone = new Set(db.notices.filter((n) => n.eventId === eventId).map((n) => n.id));
  db.notices = db.notices.filter((n) => !gone.has(n.id));
  db.noticeReads = db.noticeReads.filter((r) => !gone.has(r.noticeId));
}

export function addPenalty(
  db: Database,
  sellerId: string,
  type: PenaltyType,
  memo: string,
  eventId: string | undefined,
  today: string,
): Seller {
  const s = getSeller(db, sellerId);
  if (!s) throw new DomainError(["셀러를 찾을 수 없습니다."]);
  const p = s.penalty;
  const push = (t: PenaltyType, m: string) => p.history.unshift({ id: newId("p"), type: t, date: today, eventId, memo: m });

  push(type, memo.trim() || `${PENALTY_LABEL[type]} 처리`);
  if (type === "WARNING" || type === "LATE_CANCEL") p.warningCount++;
  if (type === "NO_SHOW") p.noShowCount++;
  if (type === "RESTRICT") {
    p.restricted = true;
    p.restrictedUntil = addDays(today, RESTRICT_DAYS);
  }
  if (type === "UNRESTRICT") {
    p.restricted = false;
    p.restrictedUntil = undefined;
  }
  // 자동 제한은 경고/노쇼를 기록할 때만 판단 (운영자의 수동 제한·해제는 그대로 존중)
  const counts = type === "WARNING" || type === "LATE_CANCEL" || type === "NO_SHOW";
  if (counts && !p.restricted && (p.noShowCount >= NO_SHOW_RESTRICT_THRESHOLD || p.warningCount >= WARNING_RESTRICT_THRESHOLD)) {
    p.restricted = true;
    p.restrictedUntil = addDays(today, RESTRICT_DAYS);
    push("RESTRICT", `자동 제한: 노쇼 ${p.noShowCount}회 / 경고 ${p.warningCount}회 누적 (${RESTRICT_DAYS}일)`);
  }
  return s;
}

// ───────────────────────── 대기 등록 ─────────────────────────

export function joinWaitlist(db: Database, sellerId: string, eventId: string, categoryId: string, today: string): WaitlistEntry {
  fail(checkJoinWaitlist(db, { sellerId, eventId, categoryId, today }));
  const entry: WaitlistEntry = { id: newId("w"), eventId, categoryId, sellerId, createdAt: nowIso() };
  db.waitlist.push(entry);
  return entry;
}

export function leaveWaitlist(db: Database, entryId: string, sellerId: string) {
  const entry = db.waitlist.find((w) => w.id === entryId);
  fail(!entry ? ["대기 등록 내역을 찾을 수 없습니다."] : entry.sellerId !== sellerId ? ["본인 대기 등록만 취소할 수 있습니다."] : []);
  db.waitlist = db.waitlist.filter((w) => w.id !== entryId);
}

// ───────────────────────── 확정 안내 · 체크인 ─────────────────────────

export function ackGuide(db: Database, appId: string, sellerId: string) {
  const app = db.applications.find((a) => a.id === appId);
  fail(checkAckGuide(app, sellerId));
  app!.guideAckAt ??= nowIso();
}

export function setAttendance(db: Database, appId: string, checkedIn: boolean, today: string) {
  const app = findApp(db, appId);
  fail(checkSetAttendance(db, app, today));
  if (checkedIn) Object.assign(app, { attendance: "CHECKED_IN", checkedInAt: nowIso() } satisfies Partial<Application>);
  else Object.assign(app, { attendance: undefined, checkedInAt: undefined });
}

export function markNoShows(db: Database, eventId: string, today: string): number {
  fail(checkMarkNoShows(db, eventId, today));
  const ev = getEvent(db, eventId)!;
  const targets = noShowCandidates(db, eventId);
  for (const app of targets) {
    app.attendance = "NO_SHOW";
    addPenalty(db, app.sellerId, "NO_SHOW", `${ev.name} 무단 불참 (체크인 없음)`, eventId, today);
  }
  return targets.length;
}

// ───────────────────────── 공지 ─────────────────────────

export function saveNotice(db: Database, notice: Notice) {
  fail(validateNotice(db, notice));
  const clean: Notice = {
    ...notice,
    title: notice.title.trim(),
    body: notice.body.trim(),
    region: notice.scope === "REGION" ? notice.region?.trim() : undefined,
    eventId: notice.scope === "EVENT" ? notice.eventId : undefined,
    audience: notice.scope === "EVENT" ? notice.audience : "ALL",
    expiresAt: notice.expiresAt || undefined,
  };
  const i = db.notices.findIndex((n) => n.id === notice.id);
  if (i >= 0) db.notices[i] = clean;
  else db.notices.push(clean);
}

export function deleteNotice(db: Database, noticeId: string) {
  db.notices = db.notices.filter((n) => n.id !== noticeId);
  db.noticeReads = db.noticeReads.filter((r) => r.noticeId !== noticeId);
}

export function markNoticeRead(db: Database, noticeId: string, sellerId: string) {
  fail(!db.notices.some((n) => n.id === noticeId) ? ["공지를 찾을 수 없습니다."] : []);
  if (!db.noticeReads.some((r) => r.noticeId === noticeId && r.sellerId === sellerId))
    db.noticeReads.push({ noticeId, sellerId, readAt: nowIso() });
}

// ───────────────────────── 일정 변경 · 행사 취소 ─────────────────────────

export function rescheduleEvent(db: Database, eventId: string, input: RescheduleInput): string[] {
  fail(validateReschedule(db, eventId, input));
  const ev = getEvent(db, eventId)!;
  const body = rescheduleNoticeBody(ev, input);
  const conflicts = rescheduleConflicts(db, eventId, input.startDate, input.endDate).map((a) => a.id);
  Object.assign(ev, {
    postponedFrom: ev.postponedFrom ?? ev.startDate,
    startDate: input.startDate,
    endDate: input.endDate,
    applyDeadline: input.applyDeadline || ev.applyDeadline,
  } satisfies Partial<MarketEvent>);
  db.notices.push({
    id: newId("n"),
    title: `[일정 변경] ${ev.name}`,
    body,
    scope: "EVENT",
    eventId,
    audience: "ALL",
    pinned: false,
    urgent: true,
    createdAt: nowIso(),
  });
  return conflicts;
}

export function cancelEvent(db: Database, eventId: string, reason: string) {
  const ev = getEvent(db, eventId);
  fail(!ev ? ["행사를 찾을 수 없습니다."] : ev.status === "CANCELLED" ? ["이미 취소된 행사입니다."] : !reason.trim() ? ["취소 사유를 입력해 주세요."] : []);
  const active = db.applications.filter((a) => a.eventId === eventId && isActive(a));
  const recipientIds = [...new Set([...active.map((a) => a.sellerId), ...db.waitlist.filter((w) => w.eventId === eventId).map((w) => w.sellerId)])];
  for (const a of active)
    Object.assign(a, { status: "CANCELLED", rejectReason: `행사 취소: ${reason.trim()}`, decidedAt: nowIso() } satisfies Partial<Application>);
  db.waitlist = db.waitlist.filter((w) => w.eventId !== eventId);
  Object.assign(ev!, { status: "CANCELLED", cancelReason: reason.trim() } satisfies Partial<MarketEvent>);
  db.notices.push({
    id: newId("n"),
    title: `[행사 취소] ${ev!.name}`,
    body: cancelNoticeBody(ev!, reason),
    scope: "EVENT",
    eventId,
    audience: "ALL",
    pinned: false,
    urgent: true,
    recipientIds,
    createdAt: nowIso(),
  });
}

// ───────────────────────── 관심 지역 · 서류 보관함 ─────────────────────────

export function setInterestRegions(db: Database, sellerId: string, regions: string[]) {
  const s = getSeller(db, sellerId);
  if (!s) throw new DomainError(["셀러를 찾을 수 없습니다."]);
  s.interestRegions = [...new Set(regions.map((r) => r.trim()).filter(Boolean))];
}

export function addSellerDocument(db: Database, input: DocUploadInput, fileUrl: string, today: string, size?: number): SellerDocument {
  fail(!getSeller(db, input.sellerId) ? ["셀러를 찾을 수 없습니다."] : validateDocUpload(input, today, size));
  const doc: SellerDocument = {
    id: newId("d"),
    sellerId: input.sellerId,
    kind: input.kind,
    fileName: input.fileName.trim(),
    fileUrl,
    expiresAt: input.expiresAt || undefined,
    status: "PENDING",
    uploadedAt: nowIso(),
  };
  db.documents.push(doc);
  return doc;
}

export function reviewSellerDocument(db: Database, docId: string, status: DocStatus, note: string) {
  const doc = db.documents.find((d) => d.id === docId);
  fail(checkReviewDoc(doc, status, note));
  Object.assign(doc!, { status, reviewNote: note.trim() || undefined, reviewedAt: nowIso() } satisfies Partial<SellerDocument>);
}

// ───────────────────────── 알림 ─────────────────────────

export function markNotificationsRead(db: Database, sellerId: string) {
  const now = nowIso();
  for (const n of db.notifications) if (n.sellerId === sellerId && !n.readAt) n.readAt = now;
}

/** 운영자: 문자·알림톡 발송 완료 처리 (발송 업체 연동 전에는 직접 보낸 뒤 표시) */
export function markNotificationsSent(db: Database, ids: string[]): number {
  const now = nowIso();
  let n = 0;
  for (const m of db.notifications)
    if (ids.includes(m.id) && m.sms === "QUEUED") {
      m.sms = "SENT";
      m.sentAt = now;
      n++;
    }
  return n;
}

// ───────────────────────── 셀러 가입 ─────────────────────────

export function registerSeller(db: Database, input: SellerSignupInput): Seller {
  fail(validateSellerSignup(db, input));
  const seller: Seller = {
    id: newId("s"),
    ownerName: input.ownerName.trim(),
    businessName: input.businessName.trim(),
    businessNumber: formatBusinessNumber(input.businessNumber),
    phone: formatPhone(input.phone),
    defaultCategoryId: input.defaultCategoryId,
    vehicleNo: input.vehicleNo?.trim() || undefined,
    penalty: { warningCount: 0, noShowCount: 0, restricted: false, history: [] },
    interestRegions: input.interestRegions?.length ? [...new Set(input.interestRegions)].sort() : undefined,
    createdAt: nowIso(),
  };
  db.sellers.push(seller);
  return seller;
}

// ───────────────────────── 행사 개최 문의 ─────────────────────────

export function submitHostInquiry(db: Database, input: HostInquiryInput): string {
  fail(validateInquiry(input));
  const q = toInquiry(newId("q"), input, nowIso());
  db.inquiries.push(q);
  return q.id;
}

export function updateHostInquiry(db: Database, id: string, status: InquiryStatus, memo: string, handledBy: string) {
  const q = db.inquiries.find((x) => x.id === id);
  if (!q) throw new DomainError(["문의를 찾을 수 없습니다."]);
  if (!INQUIRY_STATUS_LABEL[status]) throw new DomainError(["처리 상태를 확인해 주세요."]);
  q.status = status;
  q.adminMemo = memo.trim() || undefined;
  q.handledBy = handledBy;
  q.updatedAt = nowIso();
}

// ───────────────────────── 셀러 스스로: 불참 알리기 · 내 정보 ─────────────────────────

export function requestWithdraw(db: Database, appId: string, sellerId: string, reason: string, today: string) {
  const app = findApp(db, appId);
  fail(checkWithdrawRequest(db, app, sellerId, reason, today));
  app.withdrawReason = reason.trim();
  app.withdrawRequestedAt = nowIso();
}

/** 운영자: 셀러 주 업종 변경 (셀러는 가입한 업종으로만 신청하므로 업종 변경은 운영팀이) */
export function setSellerCategory(db: Database, sellerId: string, categoryId: string) {
  const s = db.sellers.find((x) => x.id === sellerId);
  if (!s) throw new DomainError(["셀러 정보를 찾을 수 없습니다."]);
  const c = db.categories.find((x) => x.id === categoryId);
  if (!c) throw new DomainError(["업종을 선택해 주세요."]);
  s.defaultCategoryId = c.id;
  if (c.zone !== "FOOD_TRUCK") s.vehicleNo = undefined;
  // 예전 업종으로 걸어 둔 자리 대기는 이제 신청할 수 없으니 정리
  db.waitlist = db.waitlist.filter((w) => w.sellerId !== sellerId || w.categoryId === c.id);
}

export function updateSellerProfile(db: Database, sellerId: string, input: SellerProfileInput) {
  const s = db.sellers.find((x) => x.id === sellerId);
  if (!s) throw new DomainError(["셀러 정보를 찾을 수 없습니다."]);
  fail(validateSellerProfile(db, input, sellerId));
  applyProfile(s, input);
}

// ───────────────────────── 참가비 입금 ─────────────────────────

export function reportPayment(db: Database, appId: string, sellerId: string, depositor: string) {
  const app = findApp(db, appId);
  fail(checkReportPayment(app, sellerId, depositor));
  Object.assign(app, { payStatus: "REPORTED", payDepositor: depositor.trim(), payReportedAt: nowIso() } satisfies Partial<Application>);
}

/** 운영자: 입금 확인 (ok=false 면 확인 취소 → 셀러 알림 전 상태로) */
export function confirmPayment(db: Database, appId: string, ok: boolean) {
  const app = findApp(db, appId);
  fail(checkConfirmPayment(app));
  if (ok) Object.assign(app, { payStatus: "CONFIRMED", payConfirmedAt: nowIso() } satisfies Partial<Application>);
  else Object.assign(app, { payStatus: app.payReportedAt ? "REPORTED" : undefined, payConfirmedAt: undefined });
}
