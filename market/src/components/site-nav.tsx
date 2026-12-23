"use client";

/**
 * 보는 사람별 메뉴
 * - 방문객: 행사 · 달력 · 공지 · 입점 안내
 * - 셀러: 내 홈 · 행사 찾기 · 내 신청 · 내 서류 · 알림
 * - 운영자: 대분류 2개(행사 운영 / 셀러·소통) 아래 소분류
 */
import { docAlerts, pendingDocuments } from "@/lib/domain/docs";
import { unreadNotifications } from "@/lib/domain/notify";
import { unreadNotices } from "@/lib/domain/ops";
import { eventsInScope, inquiriesInScope, notificationsInScope, sellerIdsInScope } from "@/lib/domain/scope";
import type { Database } from "@/lib/domain/types";
import type { Viewer } from "@/lib/hooks/use-viewer";
import { today } from "@/lib/services";

export interface NavItem {
  href: string;
  label: string;
  desc?: string;
}
export interface NavGroup {
  key: string;
  label: string;
  icon: string;
  desc: string;
  items: NavItem[];
}

export const VISITOR_NAV: NavItem[] = [
  { href: "/", label: "행사" },
  { href: "/calendar", label: "달력" },
  { href: "/notices", label: "공지" },
  { href: "/guide", label: "입점 안내" },
  { href: "/host", label: "행사 개최 문의" },
];

export const SELLER_NAV: NavItem[] = [
  { href: "/me", label: "내 홈" },
  { href: "/", label: "행사 찾기" },
  { href: "/my", label: "내 신청" },
  { href: "/my/docs", label: "내 서류" },
  { href: "/alerts", label: "알림" },
];

export const ADMIN_GROUPS: NavGroup[] = [
  {
    key: "ops",
    label: "행사 운영",
    icon: "🛠",
    desc: "모집부터 행사 당일까지",
    items: [
      { href: "/admin", label: "오늘 할 일", desc: "처리할 일과 지점별 모집 현황" },
      { href: "/admin/applications", label: "신청 관리", desc: "승인·반려·부스 재배정" },
      { href: "/admin/events", label: "행사·도면", desc: "행사 등록과 부스 배치" },
      { href: "/admin/events/ops", label: "현장 운영", desc: "체크인·무단 불참·우천 연기" },
      { href: "/admin/calendar", label: "캘린더", desc: "행사 일정 한눈에" },
    ],
  },
  {
    key: "manage",
    label: "셀러·소통",
    icon: "📣",
    desc: "개최 문의·셀러 관리·공지·문자 발송",
    items: [
      { href: "/admin/inquiries", label: "행사 개최 문의", desc: "지역에서 들어온 행사 요청" },
      { href: "/admin/sellers", label: "셀러 관리", desc: "경고 기록·무단 불참·입점 제한" },
      { href: "/admin/docs", label: "서류 확인", desc: "확인·반려, 만료 셀러" },
      { href: "/admin/notices", label: "공지 관리", desc: "공지 작성과 읽음 확인" },
      { href: "/admin/outbox", label: "문자 발송함", desc: "알림 문자·알림톡" },
      { href: "/admin/recruit", label: "공석 안내", desc: "빈자리 모집 문구 만들기" },
    ],
  },
];

const clean = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);
const ROOTS = new Set(["/", "/admin", "/my", "/me"]);

/** 목록 중 지금 화면에 해당하는 메뉴 (가장 길게 맞는 하나) */
export function activeHref(pathname: string, hrefs: string[]): string | undefined {
  const p = clean(pathname);
  const hit = hrefs
    .filter((h) => p === h || (!ROOTS.has(h) && p.startsWith(`${h}/`)))
    .sort((a, b) => b.length - a.length)[0];
  // 행사 상세는 '행사'/'행사 찾기' 메뉴로
  return hit ?? (p === "/event" && hrefs.includes("/") ? "/" : undefined);
}

export function activeAdminGroup(pathname: string): NavGroup {
  const href = activeHref(pathname, ADMIN_GROUPS.flatMap((g) => g.items.map((i) => i.href)));
  return ADMIN_GROUPS.find((g) => g.items.some((i) => i.href === href)) ?? ADMIN_GROUPS[0];
}

/** 메뉴 옆에 붙일 할 일 숫자 */
export function navCounts(db: Database | null, viewer: Viewer): Record<string, number> {
  if (!db) return {};
  if (viewer.kind === "seller" && viewer.seller) {
    const id = viewer.seller.id;
    return {
      "/me": unreadNotices(db, id, today()).length,
      "/my/docs": docAlerts(db, id, today()).length,
      "/alerts": unreadNotifications(db, id).length,
    };
  }
  if (viewer.kind === "admin") {
    const inScope = new Set(eventsInScope(db, viewer.admin).map((e) => e.id));
    const sellers = sellerIdsInScope(db, viewer.admin);
    return {
      "/admin/applications": db.applications.filter(
        (a) => inScope.has(a.eventId) && (a.status === "PENDING" || (a.status === "APPROVED" && !!a.withdrawRequestedAt)),
      ).length,
      "/admin/docs": pendingDocuments(db).filter((d) => !sellers || sellers.has(d.sellerId)).length,
      "/admin/inquiries": inquiriesInScope(viewer.admin, db.inquiries).filter((q) => q.status === "NEW").length,
      "/admin/outbox": notificationsInScope(db, viewer.admin, db.notifications).filter((n) => n.sms === "QUEUED").length,
    };
  }
  return {};
}

export const groupCount = (g: NavGroup, counts: Record<string, number>) => g.items.reduce((s, i) => s + (counts[i.href] ?? 0), 0);
