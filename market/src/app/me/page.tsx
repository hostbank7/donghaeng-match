"use client";

import Link from "next/link";
import { NeedSeller } from "@/components/need-account";
import { hasSellerAlerts, SellerAlerts } from "@/components/seller-alerts";
import { Badge, Card, Loading } from "@/components/ui";
import { docAlerts } from "@/lib/domain/docs";
import { unreadNotifications } from "@/lib/domain/notify";
import { myWaitlist, unreadNotices } from "@/lib/domain/ops";
import { findDateConflicts, formatDateKo, formatEventPeriod, getBooth, getCategory, getEvent, isRestricted, quotaUsage } from "@/lib/domain/rules";
import type { Application, Database, MarketEvent, Seller } from "@/lib/domain/types";
import { useDb } from "@/lib/hooks/use-db";
import { useViewer } from "@/lib/hooks/use-viewer";
import { routes } from "@/lib/routes";
import { today } from "@/lib/services";

const daysLeft = (date: string) =>
  Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000);
const dLabel = (date: string) => {
  const d = daysLeft(date);
  return d === 0 ? "오늘" : d > 0 ? `D-${d}` : "지남";
};

/** 셀러 내 홈: 다음 일정 · 해야 할 일 · 신청할 수 있는 행사 */
export default function SellerHomePage() {
  const db = useDb();
  const viewer = useViewer(db);
  if (!db) return <Loading />;
  if (viewer.kind !== "seller" || !viewer.seller) return <NeedSeller />;
  return <SellerHome db={db} seller={viewer.seller} />;
}

function SellerHome({ db, seller }: { db: Database; seller: Seller }) {
  const t = today();
  const cat = getCategory(db, seller.defaultCategoryId);
  const mine = db.applications.filter((a) => a.sellerId === seller.id);
  const upcoming = (status: Application["status"]) =>
    mine
      .filter((a) => a.status === status)
      .map((a) => ({ a, e: getEvent(db, a.eventId) }))
      .filter((x): x is { a: Application; e: MarketEvent } => !!x.e && x.e.endDate >= t && x.e.status !== "CANCELLED")
      .sort((x, y) => x.e.startDate.localeCompare(y.e.startDate));
  const confirmed = upcoming("APPROVED");
  const pending = upcoming("PENDING");
  const waits = myWaitlist(db, seller.id);
  const needAck = confirmed.filter((x) => !x.a.guideAckAt);
  const unreadN = unreadNotices(db, seller.id, t).length;
  const docIssues = docAlerts(db, seller.id, t).length;
  const unreadAlerts = unreadNotifications(db, seller.id).length;

  // 지금 신청할 수 있는 행사: 모집 중 · 아직 신청 안 함 · 내 업종 자리 남음 · 같은 날 신청 없음
  const appliedIds = new Set(mine.filter((a) => a.status === "PENDING" || a.status === "APPROVED").map((a) => a.eventId));
  const canApply = db.events
    .filter((e) => e.status === "OPEN" && e.applyDeadline >= t && !appliedIds.has(e.id))
    .map((e) => ({ e, q: quotaUsage(db, e).find((q) => q.categoryId === seller.defaultCategoryId) }))
    .filter((x) => x.q && !x.q.soldOut && findDateConflicts(db, seller.id, x.e).length === 0)
    .sort((x, y) => x.e.startDate.localeCompare(y.e.startDate));
  const restricted = isRestricted(seller, t);

  const todo = (
    <>
      {needAck.map(({ a, e }) => (
        <Link
          key={a.id}
          href={routes.my}
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100"
        >
          📄 &lsquo;{e.name}&rsquo; 입점 안내문을 확인해 주세요 <span className="ml-auto shrink-0 text-xs font-medium">확인하기 →</span>
        </Link>
      ))}
    </>
  );
  const hasTodo = needAck.length > 0 || unreadN > 0 || hasSellerAlerts(db, seller.id);

  return (
    <div className="space-y-6">
      {/* 인사 */}
      <section className="rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 p-5 text-white sm:p-6">
        <p className="text-sm font-semibold opacity-90">
          {cat?.emoji} {cat?.name} · 관심 지역 {seller.interestRegions?.length ? seller.interestRegions.join("·") : "없음"}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold">{seller.businessName}님, 안녕하세요 👋</h1>
        <div className="mt-4 grid max-w-md grid-cols-3 gap-2 text-center">
          <Stat label="입점 확정" value={confirmed.length} />
          <Stat label="승인 대기" value={pending.length} />
          <Stat label="자리 대기" value={waits.length} />
        </div>
      </section>

      {restricted && (
        <Card className="border-rose-300 bg-rose-50 text-sm font-semibold text-rose-800">
          🚫 지금은 입점 제한 기간이라 새 신청을 할 수 없어요. 자세한 내용은 운영팀에 문의해 주세요.
        </Card>
      )}

      {/* 해야 할 일 */}
      <section>
        <h2 className="mb-2 text-lg font-extrabold">해야 할 일</h2>
        {hasTodo ? (
          <div className="space-y-2">
            {todo}
            <SellerAlerts db={db} sellerId={seller.id} />
            {unreadN > 0 && (
              <Link
                href={routes.notices}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                📢 안 읽은 공지 {unreadN}건 <span className="ml-auto shrink-0 text-xs font-medium text-slate-500">공지 보기 →</span>
              </Link>
            )}
          </div>
        ) : (
          <Card className="text-sm text-slate-600">✅ 지금 처리할 일이 없어요.</Card>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        {/* 다음 일정 */}
        <section>
          <h2 className="mb-2 flex items-center justify-between text-lg font-extrabold">
            다음 일정
            <Link href={routes.my} className="text-xs font-semibold text-orange-700">내 신청 전체 →</Link>
          </h2>
          {confirmed.length + pending.length === 0 ? (
            <Card className="text-sm text-slate-600">
              아직 잡힌 일정이 없어요.{" "}
              <Link href="/" className="font-semibold text-orange-700 underline">행사 찾기</Link>
            </Card>
          ) : (
            <div className="space-y-2">
              {[...confirmed, ...pending].map(({ a, e }) => (
                <Link key={a.id} href={routes.my} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-orange-300">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-orange-50 text-center">
                    <span className="text-xs font-bold text-orange-700">{dLabel(e.startDate)}</span>
                    <span className="text-sm font-extrabold text-slate-900">{getBooth(db, a.boothId)?.number ?? "-"}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{e.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {formatEventPeriod(e)} · {e.venue}
                    </p>
                  </div>
                  <span className="shrink-0"><Badge tone={a.status === "APPROVED" ? "indigo" : "amber"}>{a.status === "APPROVED" ? "입점 확정" : "승인 대기"}</Badge></span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 신청할 수 있는 행사 */}
        <section>
          <h2 className="mb-2 flex items-center justify-between text-lg font-extrabold">
            지금 신청할 수 있는 행사
            <Link href="/" className="text-xs font-semibold text-orange-700">전체 행사 →</Link>
          </h2>
          {restricted || canApply.length === 0 ? (
            <Card className="text-sm text-slate-600">
              {restricted ? "입점 제한 기간이 끝나면 다시 신청할 수 있어요." : `지금 ${cat?.name ?? "내 업종"} 자리가 남은 행사가 없어요. 마감된 행사는 자리 대기를 걸어 둘 수 있어요.`}
            </Card>
          ) : (
            <div className="space-y-2">
              {canApply.slice(0, 4).map(({ e, q }) => (
                <Link key={e.id} href={routes.event(e.id)} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-orange-300">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{e.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      📍 {e.region} · {formatDateKo(e.startDate)} · 마감 {formatDateKo(e.applyDeadline)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                    {cat?.emoji} {q!.remaining}자리
                  </span>
                </Link>
              ))}
              {canApply.length > 4 && <p className="text-center text-xs text-slate-500">외 {canApply.length - 4}곳 더 있어요</p>}
            </div>
          )}
        </section>
      </div>

      {/* 바로가기 */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Quick href={routes.notices} icon="📢" label="공지사항" badge={unreadN} />
        <Quick href={routes.calendar} icon="📅" label="행사 달력" />
        <Quick href={routes.myDocs} icon="📁" label="내 서류" badge={docIssues} />
        <Quick href={routes.alerts} icon="🔔" label="알림" badge={unreadAlerts} />
        <Quick href={routes.guide} icon="📘" label="입점 안내·FAQ" />
        <Quick href="/my/profile" icon="✏️" label="내 정보 수정" />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-white/15 px-2 py-2">
      <p className="text-xl font-extrabold">{value}</p>
      <p className="text-[11px] font-semibold opacity-90">{label}</p>
    </div>
  );
}

function Quick({ href, icon, label, badge = 0 }: { href: string; icon: string; label: string; badge?: number }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 hover:border-orange-300">
      <span aria-hidden>{icon}</span>
      {label}
      {badge > 0 && <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{badge}</span>}
    </Link>
  );
}
