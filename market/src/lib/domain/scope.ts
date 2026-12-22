/**
 * 운영자 담당 범위: 본사는 전체, 지역 담당은 담당 지역(지역 첫 단어) 행사만.
 * ※ MVP에서는 화면에서 범위를 나눕니다. 서버(DB 함수)에서의 지역 권한 검사는 로그인 도입 때 JWT에 담당 지역을 넣어 함께 적용합니다.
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

export const adminLabel = (admin: AdminUser | undefined) =>
  !admin ? "운영자" : admin.role === "HQ" ? `본사 ${admin.name}` : `${admin.regions.join("·")} 담당 ${admin.name}`;
