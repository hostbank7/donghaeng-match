"use client";

import Link from "next/link";
import { DocAlertBanner } from "@/components/interest-regions";
import { docAlerts } from "@/lib/domain/docs";
import { unreadNotifications } from "@/lib/domain/notify";
import { categoryName, myWaitlist, unreadNotices } from "@/lib/domain/ops";
import { getEvent } from "@/lib/domain/rules";
import type { Database } from "@/lib/domain/types";
import { routes } from "@/lib/routes";
import { today } from "@/lib/services";

/** 안 읽은 긴급 공지 · 대기 순번 도래 알림 */
function alertsOf(db: Database, sellerId: string) {
  const urgent = unreadNotices(db, sellerId, today()).filter((n) => n.urgent);
  const ready = myWaitlist(db, sellerId).filter((w) => w.canApplyNow);
  const docIssues = docAlerts(db, sellerId, today()).length;
  const fresh = unreadNotifications(db, sellerId).filter((n) => n.kind !== "URGENT_NOTICE" && n.kind !== "WAITLIST_OPEN");
  return { urgent, ready, docIssues, fresh };
}

/** 보여 줄 알림이 있는지 */
export function hasSellerAlerts(db: Database, sellerId: string) {
  const a = alertsOf(db, sellerId);
  return a.urgent.length + a.ready.length + a.docIssues + a.fresh.length > 0;
}

export function SellerAlerts({ db, sellerId }: { db: Database; sellerId: string }) {
  // 긴급 공지·대기 자리는 아래에 따로 보여 주므로 fresh에는 그 밖의 새 알림만
  const { urgent, ready, docIssues, fresh } = alertsOf(db, sellerId);
  if (!urgent.length && !ready.length && !docIssues && !fresh.length) return null;
  return (
    <div className="space-y-2">
      {fresh.length > 0 && (
        <Link
          href={routes.alerts}
          className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-900 hover:bg-indigo-100"
        >
          🔔 새 알림 {fresh.length}건: {fresh[0].title}
          <span className="ml-auto shrink-0 text-xs font-medium">알림 보기 →</span>
        </Link>
      )}
      <DocAlertBanner db={db} sellerId={sellerId} />
      {ready.map((w) => (
        <Link
          key={w.entry.id}
          href={routes.event(w.entry.eventId)}
          className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
        >
          🔔 대기하던 &lsquo;{getEvent(db, w.entry.eventId)?.name}&rsquo; {categoryName(db, w.entry.categoryId)} 자리가 났어요! 지금 신청하세요 →
        </Link>
      ))}
      {urgent.map((n) => (
        <Link
          key={n.id}
          href={routes.notices}
          className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900 hover:bg-rose-100"
        >
          🚨 긴급 공지: {n.title} <span className="ml-auto shrink-0 text-xs font-medium">확인하기 →</span>
        </Link>
      ))}
    </div>
  );
}
