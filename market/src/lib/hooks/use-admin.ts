"use client";

import { adminLabel, canManageEvent, canManageRegion, eventsInScope, getAdmin, isHq, sellerIdsInScope } from "../domain/scope";
import type { Database, MarketEvent } from "../domain/types";
import { useSession } from "./use-session";

/** 현재 운영자 계정과 담당 범위 */
export function useAdmin(db: Database | null) {
  const [session] = useSession();
  const admin = db ? getAdmin(db, session.adminId) : undefined;
  return {
    admin,
    hq: isHq(admin),
    label: adminLabel(admin),
    canManage: (e: MarketEvent) => canManageEvent(admin, e),
    canManageRegion: (region: string) => canManageRegion(admin, region),
    events: db ? eventsInScope(db, admin) : [],
    /** 볼 수 있는 셀러 id (본사 관리자는 null = 전체) */
    sellerIds: db ? sellerIdsInScope(db, admin) : null,
  };
}
