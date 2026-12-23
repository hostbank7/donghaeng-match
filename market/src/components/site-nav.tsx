"use client";

/**
 * 사이트 전체 메뉴 (대분류 → 소분류). 셀러용·운영자용 대분류를 한 메뉴에 함께 보여 줍니다.
 * 헤더의 대분류 메뉴, 현재 대분류의 소분류 탭, 메인 화면의 대분류 바로가기가 모두 이 목록을 씁니다.
 */
import { docAlerts, pendingDocuments } from "@/lib/domain/docs";
import { unreadNotifications } from "@/lib/domain/notify";
import { unreadNotices } from "@/lib/domain/ops";
import { eventsInScope, getAdmin } from "@/lib/domain/scope";
import type { Database } from "@/lib/domain/types";
import type { Session } from "@/lib/hooks/use-session";
import { today } from "@/lib/services";

export interface NavItem {
  href: string;
  label: string;
  desc: string;
}
export interface NavGroup {
  key: string;
  label: string;
  icon: string;
  audience: "seller" | "admin";
  desc: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    key: "events",
    label: "행사 정보",
    icon: "🎪",
    audience: "seller",
    desc: "어디서 언제 열리는지 보고 바로 신청",
    items: [
      { href: "/", label: "행사 보드", desc: "모집 중인 행사와 빈 부스" },
      { href: "/calendar", label: "행사 달력", desc: "서울·경기·인천 한 달 일정" },
      { href: "/notices", label: "공지사항", desc: "전체·지역·내 행사 공지" },
    ],
  },
  {
    key: "mine",
    label: "내 활동",
    icon: "🙋",
    audience: "seller",
    desc: "내 신청·서류·알림을 한곳에서",
    items: [
      { href: "/my", label: "내 신청 현황", desc: "대기·확정·안내문·관심 지역" },
      { href: "/my/docs", label: "내 서류", desc: "서류 파일과 유효기간" },
      { href: "/alerts", label: "알림", desc: "확정·반려·자리 알림" },
      { href: "/signup", label: "셀러 가입", desc: "새 셀러 계정 만들기" },
    ],
  },
  {
    key: "ops",
    label: "행사 운영",
    icon: "🛠",
    audience: "admin",
    desc: "모집부터 행사 당일까지",
    items: [
      { href: "/admin", label: "통합 관제", desc: "지점별 모집 현황 비교" },
      { href: "/admin/applications", label: "신청 관리", desc: "승인·반려·부스 재배정" },
      { href: "/admin/events", label: "행사·도면", desc: "행사 등록과 부스 배치" },
      { href: "/admin/events/ops", label: "현장 운영", desc: "체크인·노쇼·우천 연기" },
      { href: "/admin/calendar", label: "캘린더", desc: "행사 일정 한눈에" },
    ],
  },
  {
    key: "manage",
    label: "셀러·소통",
    icon: "📣",
    audience: "admin",
    desc: "셀러 관리와 공지·문자 발송",
    items: [
      { href: "/admin/sellers", label: "셀러·패널티", desc: "경고·노쇼·입점 제한" },
      { href: "/admin/docs", label: "서류 확인", desc: "확인·반려, 만료 셀러" },
      { href: "/admin/notices", label: "공지 관리", desc: "공지 작성과 읽음 확인" },
      { href: "/admin/outbox", label: "문자 발송함", desc: "알림 문자·알림톡" },
      { href: "/admin/recruit", label: "공석 안내", desc: "빈자리 모집 문구 만들기" },
    ],
  },
];

const clean = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);

/** 이 메뉴가 지금 화면인지 (가장 길게 맞는 메뉴 하나만) */
export function activeHref(pathname: string): string | undefined {
  const p = clean(pathname);
  const all = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href));
  return all
    .filter((h) => p === h || (h !== "/" && h !== "/admin" && h !== "/my" && p.startsWith(`${h}/`)))
    .sort((a, b) => b.length - a.length)[0];
}

export function activeGroup(pathname: string): NavGroup | undefined {
  const href = activeHref(pathname);
  if (href) return NAV_GROUPS.find((g) => g.items.some((i) => i.href === href));
  // 메뉴에 없는 화면(행사 상세·로그인 등)은 영역으로 판단
  return clean(pathname).startsWith("/admin") ? NAV_GROUPS[2] : NAV_GROUPS[0];
}

/** 메뉴 옆에 붙일 할 일 숫자 */
export function navCounts(db: Database | null, session: Session): Record<string, number> {
  if (!db) return {};
  const admin = getAdmin(db, session.adminId);
  const inScope = new Set(eventsInScope(db, admin).map((e) => e.id));
  return {
    "/notices": session.sellerId ? unreadNotices(db, session.sellerId, today()).length : 0,
    "/my/docs": session.sellerId ? docAlerts(db, session.sellerId, today()).length : 0,
    "/alerts": session.sellerId ? unreadNotifications(db, session.sellerId).length : 0,
    "/admin/applications": db.applications.filter((a) => a.status === "PENDING" && inScope.has(a.eventId)).length,
    "/admin/docs": pendingDocuments(db).length,
    "/admin/outbox": db.notifications.filter((n) => n.sms === "QUEUED").length,
  };
}

export const groupCount = (g: NavGroup, counts: Record<string, number>) => g.items.reduce((s, i) => s + (counts[i.href] ?? 0), 0);
