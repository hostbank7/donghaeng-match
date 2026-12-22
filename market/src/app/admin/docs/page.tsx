"use client";

import { useState } from "react";
import { DocChips, DocReviewItem } from "@/components/doc-review";
import { Badge, Card, Empty, Loading, PageHeader } from "@/components/ui";
import { docAlerts, pendingDocuments } from "@/lib/domain/docs";
import { getCategory, isActive, requiredDocs } from "@/lib/domain/rules";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import { today } from "@/lib/services";

export default function AdminDocsPage() {
  const db = useDb();
  const scope = useAdmin(db);
  const [tab, setTab] = useState<"PENDING" | "ALERT">("PENDING");
  if (!db) return <Loading />;
  // 지역 담당은 담당 지역 행사에 신청한 셀러 서류만
  const ids = new Set(scope.events.map((e) => e.id));
  const sellerIds = scope.hq ? null : new Set(db.applications.filter((a) => ids.has(a.eventId) && isActive(a)).map((a) => a.sellerId));
  const mine = (sellerId: string) => !sellerIds || sellerIds.has(sellerId);
  const sellerName = (id: string) => db.sellers.find((s) => s.id === id)?.businessName ?? id;

  const pending = pendingDocuments(db).filter((d) => mine(d.sellerId));
  const alerts = db.sellers
    .filter((s) => mine(s.id))
    .map((s) => {
      const req = requiredDocs(getCategory(db, s.defaultCategoryId));
      return { seller: s, req, issues: docAlerts(db, s.id, today()).filter((a) => req.includes(a.kind)) };
    })
    .filter((x) => x.issues.length > 0);

  return (
    <div>
      <PageHeader
        title="서류 확인"
        desc={`셀러가 올린 서류를 확인·반려하고, 만료됐거나 곧 만료되는 셀러를 찾습니다.${scope.hq ? "" : " (담당 지역 행사 신청 셀러만)"}`}
      />
      <div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1 sm:w-96">
        {([
          ["PENDING", `확인 대기 ${pending.length}`],
          ["ALERT", `만료·반려 ${alerts.length}`],
        ] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${tab === k ? "bg-white shadow" : "text-slate-500"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "PENDING" ? (
        pending.length === 0 ? (
          <Empty>확인할 서류가 없습니다.</Empty>
        ) : (
          <div className="space-y-2">
            {pending.map((d) => (
              <DocReviewItem key={d.id} doc={d} sellerName={sellerName(d.sellerId)} />
            ))}
          </div>
        )
      ) : alerts.length === 0 ? (
        <Empty>만료·반려된 필수 서류가 없습니다.</Empty>
      ) : (
        <div className="space-y-2">
          {alerts.map(({ seller, req }) => (
            <Card key={seller.id} className="!p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {seller.businessName} <span className="text-xs font-normal text-slate-500">{seller.ownerName} · {seller.phone}</span>
                </p>
                <Badge tone="amber">새 서류 요청 필요</Badge>
              </div>
              <div className="mt-2">
                <DocChips db={db} sellerId={seller.id} kinds={req} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
