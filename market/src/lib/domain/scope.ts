/**
 * 운영자 담당 범위: 본사 관리자는 전체, 지역 운영자(서울·경기·인천)는 담당 지역 행사와 그 행사 셀러만.
 * 화면에서 범위를 나누고, 로그인 모드에서는 DB 트리거가 지역 밖 변경을 막습니다 (마이그레이션 0008).
 */
import { regionKey } from "./ops";
import type { AdminUser, Database, MarketEvent, Notice } from "./types";

export const HQ_ID = "hq";

export const getAdmin = (db: Database, id: string | undefined) => db.admins.find((a) => a.id === id) ?? db.admins.find((a) => a.role === "HQ");

export const isHq = (admin: AdminUser | undefined) => !admin || admin.role === "HQ";

export function canManageRegion(admin: AdminUser | undefined, region: string) {
  return isHq(admin) || admin!.regions.includes(regionKey(region));
}

export const canManageEvent = (admin: AdminUser | undefined, event: MarketEvent) => canManageRegion(admin, event.region);

export const eventsInScope = (db: Database, admin: AdminUser | undefined) => db.events.filter((e) => canManageEvent(admin, e));

/** 공지를 볼 수 있는지 (지역 담당은 전체 공지는 읽기만) */
export function canSeeNotice(db: Database, admin: AdminUser | undefined, n: Notice) {
  if (isHq(admin) || n.scope === "ALL") return true;
  if (n.scope === "REGION") return admin!.regions.includes(n.region ?? "");
  const ev = db.events.find((e) => e.id === n.eventId);
  return !!ev && canManageEvent(admin, ev);
}

export function canEditNotice(db: Database, admin: AdminUser | undefined, n: Notice) {
  if (isHq(admin)) return true;
  return n.scope !== "ALL" && canSeeNotice(db, admin, n);
}

/** 화면에 보이는 운영자 이름: 본사 관리자 / 서울 운영자 / 경기 운영자 / 인천 운영자 */
export const adminLabel = (admin: AdminUser | undefined) =>
  !admin ? "운영자" : admin.role === "HQ" ? "본사 관리자" : `${admin.regions.join("·")} 운영자`;

/**
 * 지역 운영자가 볼 수 있는 셀러 (본사 관리자는 null = 전체)
 * 담당 지역 행사에 신청(대기 등록 포함)한 적이 있거나, 관심 지역이 담당 지역인 셀러
 */
export function sellerIdsInScope(db: Database, admin: AdminUser | undefined): Set<string> | null {
  if (isHq(admin)) return null;
  const ids = new Set(eventsInScope(db, admin).map((e) => e.id));
  const out = new Set<string>();
  db.applications.forEach((a) => ids.has(a.eventId) && out.add(a.sellerId));
  db.waitlist.forEach((w) => ids.has(w.eventId) && out.add(w.sellerId));
  db.sellers.forEach((s) => s.interestRegions?.some((r) => admin!.regions.includes(r)) && out.add(s.id));
  return out;
}

/** 문자 발송함: 지역 운영자는 담당 셀러에게 가는 것만 (다른 지역 행사 안내는 제외) */
export function notificationsInScope<T extends { sellerId: string; link?: string }>(db: Database, admin: AdminUser | undefined, list: T[]): T[] {
  const sellers = sellerIdsInScope(db, admin);
  if (!sellers) return list;
  const evIds = new Set(eventsInScope(db, admin).map((e) => e.id));
  return list.filter((n) => {
    if (!sellers.has(n.sellerId)) return false;
    const m = n.link?.match(/[?&]id=([^&]+)/);
    return !m || evIds.has(decodeURIComponent(m[1]));
  });
}

/** 행사 개최 문의: 지역 운영자는 담당 지역 문의만 ('기타' 지역은 본사 관리자) */
export function inquiriesInScope<T extends { region: string }>(admin: AdminUser | undefined, list: T[]): T[] {
  return isHq(admin) ? list : list.filter((q) => canManageRegion(admin, q.region));
}
