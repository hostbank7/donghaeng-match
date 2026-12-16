"use client";

import Link from "next/link";
import { Badge, Button, Card, Empty, Loading, PageHeader, StatusBadge, errorText, useToast } from "@/components/ui";
import { formatEventPeriod, getBooth, getCategory, getEvent, isRestricted } from "@/lib/domain/rules";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import {
  cancelMyApplication,
  NO_SHOW_RESTRICT_THRESHOLD,
  PENALTY_LABEL,
  today,
  WARNING_RESTRICT_THRESHOLD,
} from "@/lib/services";
import { routes } from "@/lib/routes";

export default function MyPage() {
  const db = useDb();
  const [session] = useSession();
  const toast = useToast();
  if (!db) return <Loading />;
  const seller = db.sellers.find((s) => s.id === session.sellerId);
  if (!seller) return <Empty>셀러 계정을 선택해 주세요.</Empty>;

  const apps = db.applications
    .filter((a) => a.sellerId === seller.id)
    .sort((a, b) => (getEvent(db, a.eventId)?.startDate ?? "").localeCompare(getEvent(db, b.eventId)?.startDate ?? ""));
  const restricted = isRestricted(seller, today());
  const p = seller.penalty;

  return (
    <div>
      <PageHeader
        title="내 신청 현황"
        desc={`${seller.businessName} · ${seller.ownerName} 대표 · 사업자 ${seller.businessNumber}`}
      />

      {/* 패널티 안내 */}
      <Card className={`mb-5 ${restricted ? "border-rose-300 bg-rose-50" : p.warningCount || p.noShowCount ? "border-amber-300 bg-amber-50" : ""}`}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-bold">이용 상태</h2>
          {restricted ? (
            <Badge tone="rose">🚫 입점 제한{p.restrictedUntil ? ` (~${p.restrictedUntil})` : ""}</Badge>
          ) : (
            <Badge tone="green">정상</Badge>
          )}
          <span className="text-sm text-slate-600">경고 {p.warningCount}회 · 노쇼 {p.noShowCount}회</span>
        </div>
        <p className="mt-2 text-xs text-slate-600">
          노쇼(무단 불참) {NO_SHOW_RESTRICT_THRESHOLD}회 또는 경고 {WARNING_RESTRICT_THRESHOLD}회가 쌓이면 90일간 모든 지점 행사 신청이 제한됩니다.
          불참이 예상되면 행사 3일 전까지 운영팀에 알려 주세요.
        </p>
        {p.history.length > 0 && (
          <ul className="mt-3 space-y-1 border-t border-black/5 pt-2 text-xs text-slate-600">
            {p.history.map((h) => (
              <li key={h.id}>
                <span className="font-semibold">{h.date}</span> · {PENALTY_LABEL[h.type]} — {h.memo}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {apps.length === 0 ? (
        <Empty>
          아직 신청한 행사가 없어요. <Link href="/" className="font-semibold text-orange-600">행사 보드에서 신청하기 →</Link>
        </Empty>
      ) : (
        <div className="space-y-3">
          {apps.map((a) => {
            const e = getEvent(db, a.eventId);
            const booth = getBooth(db, a.boothId);
            const cat = getCategory(db, a.categoryId);
            return (
              <Card key={a.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={a.status} />
                      <Link href={routes.event(a.eventId)} className="font-bold hover:text-orange-700">
                        {e?.name ?? "삭제된 행사"}
                      </Link>
                    </div>
                    {e && <p className="mt-1 text-sm text-slate-500">{formatEventPeriod(e)} · {e.venue}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-orange-700">{booth?.number ?? "-"}</p>
                    <p className="text-xs text-slate-500">{cat?.emoji} {cat?.name}</p>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-600">대표 메뉴: {a.menus.join(", ")}</p>

                {a.status === "PENDING" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    <span>⏳ 운영자 검토 중입니다. 승인되면 입점이 확정돼요.</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        if (!confirm("신청을 취소할까요? 부스가 다른 셀러에게 열립니다.")) return;
                        try {
                          await cancelMyApplication(a.id, seller.id);
                          toast("신청을 취소했습니다.");
                        } catch (err) {
                          toast(errorText(err), "error");
                        }
                      }}
                    >
                      신청 취소
                    </Button>
                  </div>
                )}
                {a.status === "APPROVED" && (
                  <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
                    🎉 입점 확정! {e?.feeNote ? `${e.feeNote}. ` : ""}행사 당일 시작 1시간 전까지 세팅을 마쳐 주세요. 무단 불참 시 노쇼로 기록됩니다.
                  </p>
                )}
                {a.status === "REJECTED" && (
                  <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
                    <span className="font-semibold">반려 사유:</span> {a.rejectReason}
                  </p>
                )}
                {a.status === "CANCELLED" && (
                  <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">
                    취소됨{a.rejectReason ? ` — ${a.rejectReason}` : ""}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
