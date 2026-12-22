"use client";

import { adminLabel, canManageEvent, eventsInScope, getAdmin, isHq } from "../domain/scope";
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
    events: db ? eventsInScope(db, admin) : [],
  };
}
