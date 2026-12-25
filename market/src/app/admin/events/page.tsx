"use client";

import Link from "next/link";
import { Badge, Card, Loading, PageHeader } from "@/components/ui";
import { boothSummary, formatEventPeriod, soldOutCategories } from "@/lib/domain/rules";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import { routes } from "@/lib/routes";

const STATUS = { OPEN: ["모집중", "green"], CLOSED: ["모집 마감", "slate"], DRAFT: ["임시저장", "amber"], CANCELLED: ["행사 취소", "rose"] } as const;

export default function AdminEventsPage() {
  const db = useDb();
  const scope = useAdmin(db);
  if (!db) return <Loading />;
  const events = [...scope.events].sort((a, b) => a.startDate.localeCompare(b.startDate));
  return (
    <div>
      <PageHeader
        title="행사·도면 관리"
        desc="행사를 등록하고 도면 위에 부스를 배치하며 업종별 자리 수를 정합니다."
        actions={
          <Link href="/admin/events/new" className="rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700">
            + 새 행사 등록
          </Link>
        }
      />
      <div className="space-y-3">
        {events.map((e) => {
          const s = boothSummary(db, e.id).all;
          const [label, tone] = STATUS[e.status];
          return (
            <Card key={e.id} className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={tone}>{label}</Badge>
                  <h3 className="font-bold">{e.name}</h3>
                </div>
                <p className="mt-1 text-sm text-slate-500">{formatEventPeriod(e)} · {e.region} {e.venue}</p>
                <p className="mt-1 text-xs text-slate-500">
                  부스 {s.total} · 확정 {s.confirmed} · 대기 {s.pending} · 잔여 {s.available} · 업종 {e.quotas.length}개 (마감 {soldOutCategories(db, e).length})
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm font-semibold">
                <Link href={routes.adminEditEvent(e.id)} className="rounded-lg bg-slate-900 px-3 py-2 text-white">도면·자리 수 편집</Link>
                <Link href={routes.adminOps(e.id)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-700">현장 운영</Link>
                <Link href={routes.adminPrint(e.id)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-700">현장 배치표</Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
