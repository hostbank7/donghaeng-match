"use client";

import { NeedSeller } from "@/components/need-account";
import Link from "next/link";
import { DocAlertBanner, InterestRegionsCard } from "@/components/interest-regions";
import { Badge, Button, Card, Empty, Loading, PageHeader, StatusBadge, errorText, useToast } from "@/components/ui";
import { formatEventPeriod, getBooth, getCategory, getEvent, isRestricted } from "@/lib/domain/rules";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { categoryName, myWaitlist } from "@/lib/domain/ops";
import {
  ackGuide,
  cancelMyApplication,
  leaveWaitlist,
  NO_SHOW_RESTRICT_THRESHOLD,
  PENALTY_DISPLAY,
  today,
  WARNING_RESTRICT_THRESHOLD,
} from "@/lib/services";
import { routes } from "@/lib/routes";
import { FieldContactLine, WithdrawBox } from "@/components/withdraw-box";
import { fieldContactOf } from "@/lib/domain/seller-self";

export default function MyPage() {
  const db = useDb();
  const [session] = useSession();
  const toast = useToast();
  if (!db) return <Loading />;
  const seller = db.sellers.find((s) => s.id === session.sellerId);
  if (!seller) return <NeedSeller />;

  const apps = db.applications
    .filter((a) => a.sellerId === seller.id)
    .sort((a, b) => (getEvent(db, a.eventId)?.startDate ?? "").localeCompare(getEvent(db, b.eventId)?.startDate ?? ""));
  const restricted = isRestricted(seller, today());
  const p = seller.penalty;
  const waits = myWaitlist(db, seller.id);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast(ok);
    } catch (err) {
      toast(errorText(err), "error");
    }
  };

  return (
    <div>
      <PageHeader
        title="내 신청 현황"
        desc={`${seller.businessName} · ${seller.ownerName} 대표 · 사업자 ${seller.businessNumber}`}
        actions={
          <Link href="/my/profile" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            ✏️ 내 정보 수정
          </Link>
        }
      />

      <div className="mb-5">
        <DocAlertBanner db={db} sellerId={seller.id} />
      </div>
      <InterestRegionsCard db={db} seller={seller} />

      {/* 패널티 안내 */}
      <Card className={`mb-5 ${restricted ? "border-rose-300 bg-rose-50" : p.warningCount || p.noShowCount ? "border-amber-300 bg-amber-50" : ""}`}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-bold">이용 상태</h2>
          {restricted ? (
            <Badge tone="rose">🚫 입점 제한{p.restrictedUntil ? ` (~${p.restrictedUntil})` : ""}</Badge>
          ) : (
            <Badge tone="green">정상</Badge>
          )}
          <span className="text-sm text-slate-600">경고 {p.warningCount}회 · 무단 불참 {p.noShowCount}회</span>
        </div>
        <p className="mt-2 text-xs text-slate-600">
          무단 불참 {NO_SHOW_RESTRICT_THRESHOLD}회 또는 경고 {WARNING_RESTRICT_THRESHOLD}회가 쌓이면 90일간 모든 지점 행사 신청이 제한됩니다.
          불참이 예상되면 행사 3일 전까지 운영팀에 알려 주세요.
        </p>
        {p.history.length > 0 && (
          <ul className="mt-3 space-y-1 border-t border-black/5 pt-2 text-xs text-slate-600">
            {p.history.map((h) => (
              <li key={h.id}>
                <span className="font-semibold">{h.date}</span> · {PENALTY_DISPLAY[h.type]} — {h.memo}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {waits.length > 0 && (
        <Card className="mb-5">
          <h2 className="font-bold">대기 등록 ({waits.length})</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {waits.map((w) => {
              const e = getEvent(db, w.entry.eventId);
              return (
                <li key={w.entry.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <Link href={routes.event(w.entry.eventId)} className="font-semibold hover:text-orange-700">
                    {e?.name}
                  </Link>
                  <span className="text-slate-500">· {categoryName(db, w.entry.categoryId)}</span>
                  {w.canApplyNow ? (
                    <Badge tone="green">🔔 자리 났어요 — 지금 신청</Badge>
                  ) : (
                    <Badge tone="sky">{w.position}순위 / {w.total}명</Badge>
                  )}
                  <button
                    className="ml-auto text-xs font-semibold text-slate-500 underline"
                    onClick={() => confirm("대기 등록을 취소할까요?") && run(() => leaveWaitlist(w.entry.id, seller.id), "대기 등록을 취소했습니다.")}
                  >
                    대기 취소
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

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
                  <div className="mt-3 rounded-lg bg-indigo-50 px-3 py-2.5 text-sm text-indigo-900">
                    <p className="font-semibold">
                      🎉 입점 확정! {e?.feeNote ? `${e.feeNote}.` : ""}
                      {a.attendance === "CHECKED_IN" && <Badge tone="green" className="ml-2">✔ 체크인 완료</Badge>}
                      {a.attendance === "NO_SHOW" && <Badge tone="rose" className="ml-2">무단 불참 처리됨</Badge>}
                    </p>
                    {e?.postponedFrom && (
                      <p className="mt-1 font-semibold text-amber-800">📆 일정 변경: {formatEventPeriod(e)} (기존 {e.postponedFrom})</p>
                    )}
                    {e?.guide && (
                      <div className="mt-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-slate-700">
                        <p className="mb-1 text-xs font-bold text-indigo-700">행사 안내문</p>
                        <p className="whitespace-pre-line text-sm leading-relaxed">{e.guide}</p>
                      </div>
                    )}
                    {e && e.endDate >= today() && <FieldContactLine {...fieldContactOf(db, e)} />}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {a.guideAckAt ? (
                        <span className="text-xs text-indigo-700">✔ 안내문 확인 완료 ({a.guideAckAt.slice(0, 10)})</span>
                      ) : (
                        <Button size="sm" onClick={() => run(() => ackGuide(a.id, seller.id), "안내문을 확인했습니다. 행사 당일 뵐게요!")}>
                          안내문을 확인했어요
                        </Button>
                      )}
                      <span className="text-xs text-indigo-700/80">무단 불참은 경고 기록으로 남아요.</span>
                    </div>
                    {e && <WithdrawBox app={a} event={e} sellerId={seller.id} />}
                  </div>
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
