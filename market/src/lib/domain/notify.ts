/**
 * 셀러 개인 알림 (알림함 + 문자·알림톡 발송함)
 * - 로컬 저장소: 명령 실행 전후 스냅샷을 비교해 알림을 만듭니다 (deriveNotifications).
 * - Supabase: 같은 문구를 DB 트리거가 만듭니다 (migrations/…0007_notifications.sql).
 * 문구를 바꾸면 두 곳을 함께 바꾸세요. 두 저장소 테스트가 같은 결과인지 확인합니다.
 */
import { DOC_LABEL, formatDateKo, getBooth, getEvent, isActive } from "./rules";
import { categoryName, eventNoticeRecipientIds, regionKey, waitlistOf, waitlistStatus } from "./ops";
import { PENALTY_DISPLAY } from "./policy";
import type { AppNotification, Database, NotificationKind, SmsStatus } from "./types";

/** 문자 끝에 붙는 운영팀 연락처 */
export const OPS_CONTACT = "마켓메이트 운영팀 010-1234-5678";

export const NOTIFICATION_KIND_LABEL: Record<NotificationKind, string> = {
  APPROVED: "입점 확정",
  REJECTED: "신청 반려",
  CANCELLED: "신청 취소",
  BOOTH_MOVED: "부스 변경",
  WAITLIST_OPEN: "대기 자리",
  DOC_VERIFIED: "서류 확인",
  DOC_REJECTED: "서류 반려",
  PENALTY: "이용 안내",
  URGENT_NOTICE: "긴급 공지",
  NEW_EVENT: "새 행사",
};

/** 문자를 보내지 않고 앱 알림만 하는 종류 */
export const APP_ONLY_KINDS: NotificationKind[] = ["DOC_VERIFIED"];

/** 알림톡 템플릿 코드 (발송 업체에 등록할 이름) */
export const ALIMTALK_TEMPLATE: Record<NotificationKind, string> = {
  APPROVED: "MM_APPROVED",
  REJECTED: "MM_REJECTED",
  CANCELLED: "MM_CANCELLED",
  BOOTH_MOVED: "MM_BOOTH_MOVED",
  WAITLIST_OPEN: "MM_WAITLIST_OPEN",
  DOC_VERIFIED: "MM_DOC_VERIFIED",
  DOC_REJECTED: "MM_DOC_REJECTED",
  PENALTY: "MM_PENALTY",
  URGENT_NOTICE: "MM_URGENT",
  NEW_EVENT: "MM_NEW_EVENT",
};

type Draft = Omit<AppNotification, "id" | "createdAt" | "sms">;

function make(d: Draft, id: string, createdAt: string): AppNotification {
  const sms: SmsStatus = APP_ONLY_KINDS.includes(d.kind) ? "SKIPPED" : "QUEUED";
  return { ...d, id, createdAt, sms };
}

/** 알림 문구 (SQL 트리거와 같은 문구) */
export const notifyText = {
  approved: (eventName: string, booth: string) => ({
    title: `[입점 확정] ${eventName}`,
    body: `${booth} 부스로 입점이 확정되었습니다. 내 신청 현황에서 행사 안내문을 꼭 확인해 주세요.`,
  }),
  rejected: (eventName: string, reason: string) => ({ title: `[신청 반려] ${eventName}`, body: `신청이 반려되었습니다. 사유: ${reason}` }),
  cancelled: (eventName: string, reason: string) => ({ title: `[신청 취소] ${eventName}`, body: `운영팀이 신청을 취소했습니다. 사유: ${reason}` }),
  boothMoved: (eventName: string, from: string, to: string) => ({
    title: `[부스 변경] ${eventName}`,
    body: `배정 부스가 ${from} → ${to}(으)로 바뀌었습니다.`,
  }),
  waitlistOpen: (eventName: string, category: string) => ({
    title: `[자리 났어요] ${eventName}`,
    body: `대기하던 '${category}' 자리가 났습니다. 먼저 신청하는 분께 배정되니 서둘러 신청해 주세요.`,
  }),
  docVerified: (label: string) => ({ title: `[서류 확인] ${label}`, body: "운영팀이 서류를 확인했습니다." }),
  docRejected: (label: string, note: string) => ({ title: `[서류 반려] ${label}`, body: `사유: ${note}\n내 서류에서 다시 올려 주세요.` }),
  penalty: (label: string, memo: string) => ({ title: `[이용 안내] ${label}`, body: memo }),
  urgent: (title: string, body: string) => ({ title: `[긴급 공지] ${title}`, body }),
  newEvent: (eventName: string, region: string, deadline: string) => ({
    title: `[새 행사] ${eventName}`,
    body: `관심 지역(${region})에 새 행사가 열렸어요. 신청 마감: ${formatDateKo(deadline)}`,
  }),
};

/**
 * 명령 실행 전(before)·후(after) 스냅샷을 비교해 새 알림을 만듭니다.
 * newId는 알림 id 생성기 (테스트에서 고정 가능).
 */
export function deriveNotifications(before: Database, after: Database, now: string, newId: () => string): AppNotification[] {
  const out: AppNotification[] = [];
  const push = (d: Draft) => out.push(make(d, newId(), now));
  const prevApps = new Map(before.applications.map((a) => [a.id, a]));
  const touched = new Set<string>(); // 대기 자리 다시 계산할 "행사|업종"

  for (const a of after.applications) {
    const prev = prevApps.get(a.id);
    const ev = getEvent(after, a.eventId);
    if (!ev) continue;
    if (!prev || prev.status !== a.status) touched.add(`${a.eventId}|${a.categoryId}`);
    if (!prev) continue;
    if (prev.status !== a.status) {
      if (a.status === "APPROVED")
        push({ sellerId: a.sellerId, kind: "APPROVED", ...notifyText.approved(ev.name, getBooth(after, a.boothId)?.number ?? ""), link: "/my" });
      if (a.status === "REJECTED")
        push({ sellerId: a.sellerId, kind: "REJECTED", ...notifyText.rejected(ev.name, a.rejectReason ?? ""), link: "/my" });
      if (a.status === "CANCELLED" && a.rejectReason && ev.status !== "CANCELLED")
        push({ sellerId: a.sellerId, kind: "CANCELLED", ...notifyText.cancelled(ev.name, a.rejectReason), link: "/my" });
    } else if (isActive(a) && prev.boothId !== a.boothId) {
      const from = getBooth(after, prev.boothId)?.number ?? getBooth(before, prev.boothId)?.number ?? "";
      push({ sellerId: a.sellerId, kind: "BOOTH_MOVED", ...notifyText.boothMoved(ev.name, from, getBooth(after, a.boothId)?.number ?? ""), link: "/my" });
    }
  }

  // 대기 등록이 빠지면 뒤 순번이 앞당겨짐
  const left = new Set(after.waitlist.map((w) => w.id));
  for (const w of before.waitlist) if (!left.has(w.id)) touched.add(`${w.eventId}|${w.categoryId}`);
  const sent = new Set(after.notifications.map((n) => n.ref).filter(Boolean));
  for (const key of touched) {
    const [eventId, categoryId] = key.split("|");
    const ev = getEvent(after, eventId);
    if (!ev) continue;
    for (const w of waitlistOf(after, eventId, categoryId)) {
      const ref = `wait:${w.id}`;
      if (sent.has(ref) || !waitlistStatus(after, w).canApplyNow) continue;
      sent.add(ref);
      push({ sellerId: w.sellerId, kind: "WAITLIST_OPEN", ...notifyText.waitlistOpen(ev.name, categoryName(after, categoryId)), link: `/event?id=${eventId}`, ref });
    }
  }

  const prevDocs = new Map(before.documents.map((d) => [d.id, d]));
  for (const d of after.documents) {
    const prev = prevDocs.get(d.id);
    if (!prev || prev.status === d.status) continue;
    if (d.status === "VERIFIED") push({ sellerId: d.sellerId, kind: "DOC_VERIFIED", ...notifyText.docVerified(DOC_LABEL[d.kind]), link: "/my/docs" });
    if (d.status === "REJECTED")
      push({ sellerId: d.sellerId, kind: "DOC_REJECTED", ...notifyText.docRejected(DOC_LABEL[d.kind], d.reviewNote ?? ""), link: "/my/docs" });
  }

  const prevHistory = new Set(before.sellers.flatMap((s) => s.penalty.history.map((h) => h.id)));
  for (const s of after.sellers) {
    // 이력은 최신이 앞 → 일어난 순서대로 알림
    for (const h of [...s.penalty.history].reverse()) {
      if (prevHistory.has(h.id)) continue;
      push({ sellerId: s.id, kind: "PENALTY", ...notifyText.penalty(PENALTY_DISPLAY[h.type], h.memo), link: "/my" });
    }
  }

  const prevNotices = new Set(before.notices.map((n) => n.id));
  for (const n of after.notices) {
    if (prevNotices.has(n.id) || !n.urgent) continue;
    const ids = eventNoticeRecipientIds(after, n) ?? after.sellers.map((s) => s.id);
    for (const sellerId of ids) push({ sellerId, kind: "URGENT_NOTICE", ...notifyText.urgent(n.title, n.body), link: "/notices" });
  }

  const prevEvents = new Map(before.events.map((e) => [e.id, e]));
  for (const e of after.events) {
    if (e.status !== "OPEN" || prevEvents.get(e.id)?.status === "OPEN") continue;
    const region = regionKey(e.region);
    for (const s of after.sellers.filter((x) => x.interestRegions?.includes(region)))
      push({ sellerId: s.id, kind: "NEW_EVENT", ...notifyText.newEvent(e.name, region, e.applyDeadline), link: `/event?id=${e.id}` });
  }
  return out;
}

export const myNotifications = (db: Database, sellerId: string) =>
  db.notifications.filter((n) => n.sellerId === sellerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));

export const unreadNotifications = (db: Database, sellerId: string) => myNotifications(db, sellerId).filter((n) => !n.readAt);

/** 문자 문구 (알림톡 미연동 시 그대로 복사해 보냄) */
export const smsText = (n: AppNotification, contact: string) => `[마켓메이트] ${n.title}\n${n.body}\n\n문의: ${contact}`;

/** 발송 대기 목록 CSV (전화번호, 이름, 템플릿, 문구) */
export function outboxCsv(db: Database, list: AppNotification[], contact: string): string {
  const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
  const rows = list.map((n) => {
    const s = db.sellers.find((x) => x.id === n.sellerId);
    return [s?.phone ?? "", s?.businessName ?? n.sellerId, ALIMTALK_TEMPLATE[n.kind], smsText(n, contact)].map(esc).join(",");
  });
  return ["전화번호,상호,템플릿,문구", ...rows].join("\n");
}
