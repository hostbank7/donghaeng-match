"use client";

import { NeedSeller } from "@/components/need-account";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Card, Empty, Loading, PageHeader } from "@/components/ui";
import { myNotifications, NOTIFICATION_KIND_LABEL } from "@/lib/domain/notify";
import type { AppNotification, Database, NotificationKind } from "@/lib/domain/types";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { markNotificationsRead } from "@/lib/services";

const TONE: Record<NotificationKind, "slate" | "green" | "amber" | "indigo" | "rose" | "orange" | "sky"> = {
  APPROVED: "indigo",
  REJECTED: "rose",
  CANCELLED: "rose",
  BOOTH_MOVED: "amber",
  WAITLIST_OPEN: "green",
  DOC_VERIFIED: "green",
  DOC_REJECTED: "rose",
  PENALTY: "orange",
  URGENT_NOTICE: "rose",
  NEW_EVENT: "sky",
};

export default function AlertsPage() {
  const db = useDb();
  const [session] = useSession();
  if (!db) return <Loading />;
  const seller = db.sellers.find((s) => s.id === session.sellerId);
  if (!seller) return <NeedSeller />;
  // 계정을 바꾸면 새로 그려서 '새 알림' 표시를 다시 계산
  return <AlertList key={seller.id} db={db} sellerId={seller.id} />;
}

function AlertList({ db, sellerId }: { db: Database; sellerId: string }) {
  const list = myNotifications(db, sellerId);
  // 처음 열었을 때 안 읽은 알림을 기억해 두고 표시, 읽음 처리는 바로
  const [fresh] = useState(() => new Set(list.filter((n) => !n.readAt).map((n) => n.id)));
  useEffect(() => {
    if (fresh.size) markNotificationsRead(sellerId).catch(() => undefined);
  }, [fresh, sellerId]);

  return (
    <div>
      <PageHeader
        title="알림"
        desc="입점 확정·반려, 대기 자리, 서류 확인 결과, 긴급 공지처럼 나에게 온 알림입니다. 같은 내용이 문자(알림톡)로도 발송됩니다."
      />
      {list.length === 0 ? (
        <Empty>아직 받은 알림이 없습니다.</Empty>
      ) : (
        <div className="space-y-2">
          {list.map((n) => (
            <AlertItem key={n.id} n={n} fresh={fresh.has(n.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function AlertItem({ n, fresh }: { n: AppNotification; fresh: boolean }) {
  const inner = (
    <Card className={`!p-3 ${fresh ? "border-orange-300 bg-orange-50/60" : ""}`}>
      <div className="flex items-start gap-2">
        {fresh && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" aria-label="새 알림" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={TONE[n.kind]}>{NOTIFICATION_KIND_LABEL[n.kind]}</Badge>
            <span className="text-xs text-slate-400">{n.createdAt.slice(0, 16).replace("T", " ")}</span>
          </div>
          <p className="mt-1 font-semibold">{n.title}</p>
          <p className="mt-0.5 line-clamp-3 whitespace-pre-line text-sm text-slate-600">{n.body}</p>
        </div>
        {n.link && <span className="self-center text-slate-400">›</span>}
      </div>
    </Card>
  );
  return n.link ? (
    <Link href={n.link} className="block hover:opacity-90">
      {inner}
    </Link>
  ) : (
    inner
  );
}
