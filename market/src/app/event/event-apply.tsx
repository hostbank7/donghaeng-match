"use client";

import { FieldContactLine } from "@/components/withdraw-box";
import { fieldContactOf, lastApplicationOf, missingDocsFor } from "@/lib/domain/seller-self";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BoothLegend, FloorPlan } from "@/components/floor-plan";
import { NoticeCard } from "@/components/notice-card";
import { Badge, Button, Card, Empty, ErrorList, Field, inputCls, Loading, StatusBadge, errorText, useToast } from "@/components/ui";
import {
  BOOTH_STATE_LABEL,
  boothState,
  boothsOfEvent,
  checkEligibility,
  DOC_LABEL,
  formatDateKo,
  formatEventPeriod,
  getCategory,
  getEvent,
  MAX_MENUS,
  quotaUsage,
  requiredDocs,
  validateForm,
  ZONE_LABEL,
} from "@/lib/domain/rules";
import { docsOnFile } from "@/lib/domain/docs";
import { categoryName, checkJoinWaitlist, noticesForEvent, publicNotices, regionKey, waitlistStatus } from "@/lib/domain/ops";
import type { Booth, Database, DocumentChecks, MarketEvent, Seller } from "@/lib/domain/types";
import { useDb } from "@/lib/hooks/use-db";
import { useViewer } from "@/lib/hooks/use-viewer";
import { loginRequired } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { mapUrl } from "@/lib/util";
import { joinWaitlist, leaveWaitlist, submitApplication, today } from "@/lib/services";

const EMPTY_DOCS: DocumentChecks = { businessLicense: false, healthCert: false, insurance: false, vehicleReg: false };

export function EventApply({ eventId }: { eventId: string }) {
  const db = useDb();
  const viewer = useViewer(db);
  if (!db) return <Loading />;
  const event = getEvent(db, eventId);
  if (!event) return <Empty>행사를 찾을 수 없습니다. <Link href="/" className="text-orange-600 underline">행사 보드로</Link></Empty>;
  if (viewer.kind !== "seller" || !viewer.seller) return <EventPublicView db={db} event={event} isAdmin={viewer.kind === "admin"} />;
  const seller = viewer.seller;
  // 셀러/행사가 바뀌면 폼 상태를 새로 시작
  return <ApplyView key={`${seller.id}-${event.id}`} db={db} event={event} seller={seller} />;
}

function ApplyView({ db, event, seller }: { db: Database; event: MarketEvent; seller: Seller }) {
  const router = useRouter();
  const toast = useToast();
  const [categoryId, setCategoryId] = useState<string>(() => {
    if (event.quotas.some((q) => q.categoryId === seller.defaultCategoryId)) return seller.defaultCategoryId;
    // 내 업종을 모집하지 않으면: 같은 구역의 열린 업종 → 아무 열린 업종 → 첫 업종
    const zone = getCategory(db, seller.defaultCategoryId)?.zone;
    const open = quotaUsage(db, event).filter((q) => !q.soldOut);
    return (open.find((q) => q.category?.zone === zone) ?? open[0] ?? { categoryId: event.quotas[0]?.categoryId ?? "" }).categoryId;
  });
  const [boothId, setBoothId] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState(seller.businessName);
  const [menus, setMenus] = useState<string[]>(["", "", ""]);
  const [vehicleMemo, setVehicleMemo] = useState(seller.vehicleNo ? `차량번호 ${seller.vehicleNo}` : "");
  // 서류 보관함에 있는(만료·반려 제외) 서류는 자동으로 체크
  const [docs, setDocs] = useState<DocumentChecks>(() => ({ ...EMPTY_DOCS, ...docsOnFile(db, seller.id, today()) }));
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const usage = useMemo(() => quotaUsage(db, event), [db, event]);

  const booths = boothsOfEvent(db, event.id);
  const category = getCategory(db, categoryId);
  const selected = booths.find((b) => b.id === boothId) ?? null;
  const myApp = db.applications.find(
    (a) => a.eventId === event.id && a.sellerId === seller.id && (a.status === "PENDING" || a.status === "APPROVED"),
  );
  const eventLevel = checkEligibility(db, { sellerId: seller.id, eventId: event.id, categoryId, today: today() });
  const boothLevel = selected
    ? checkEligibility(db, { sellerId: seller.id, eventId: event.id, categoryId, boothId: selected.id, today: today() }).filter(
        (v) => !eventLevel.some((e) => e.code === v.code),
      )
    : [];
  const blocked = eventLevel.length > 0;
  const notices = noticesForEvent(db, event, seller.id, today());
  const myWait = db.waitlist.find((w) => w.eventId === event.id && w.sellerId === seller.id);
  const wait = myWait ? waitlistStatus(db, myWait) : null;
  const canWait = !myWait && checkJoinWaitlist(db, { sellerId: seller.id, eventId: event.id, categoryId, today: today() }).length === 0;

  const onJoinWaitlist = async () => {
    try {
      await joinWaitlist(seller.id, event.id, categoryId);
      toast(`'${category?.name}' 대기 등록 완료! 자리가 나면 순번대로 알려 드려요.`);
    } catch (err) {
      toast(errorText(err), "error");
    }
  };
  const onLeaveWaitlist = async () => {
    if (!myWait || !confirm("대기 등록을 취소할까요? 순번이 사라집니다.")) return;
    try {
      await leaveWaitlist(myWait.id, seller.id);
      toast("대기 등록을 취소했습니다.");
    } catch (err) {
      toast(errorText(err), "error");
    }
  };
  const required = requiredDocs(category);
  const missing = missingDocsFor(db, seller.id, category, today());
  const last = lastApplicationOf(db, seller.id, event.id, categoryId);
  const loadLast = () => {
    if (!last) return;
    setMenus([...last.menus, "", "", ""].slice(0, MAX_MENUS));
    if (last.vehicleMemo) setVehicleMemo(last.vehicleMemo);
    toast(`'${getEvent(db, last.eventId)?.name ?? "지난 행사"}' 신청 내용을 불러왔어요. 필요하면 고쳐 주세요.`);
  };

  const pickBooth = (b: Booth) => {
    const st = boothState(db, b);
    if (st !== "AVAILABLE") {
      toast(`${b.number} · ${BOOTH_STATE_LABEL[st]}${b.memo ? `\n${b.memo}` : ""}`, "error");
      return;
    }
    if (category && category.zone !== b.zone) {
      toast(`'${category.name}' 업종은 ${ZONE_LABEL[category.zone]} 부스만 신청할 수 있어요.`, "error");
      return;
    }
    setBoothId(b.id);
    setErrors([]);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return setErrors(["도면에서 신청할 부스를 선택해 주세요."]);
    const form = { businessName, menus: menus.slice(0, MAX_MENUS), vehicleMemo, docs };
    const v = validateForm(form, category);
    if (v.length) return setErrors(v);
    setSubmitting(true);
    try {
      await submitApplication({ sellerId: seller.id, eventId: event.id, boothId: selected.id, categoryId, form });
      toast(`${selected.number} 부스 신청 완료! 운영자 승인 후 입점이 확정됩니다.`);
      router.push("/my");
    } catch (err) {
      setErrors(errorText(err).split("\n"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Link href="/" className="text-sm text-slate-500 hover:text-orange-600">← 행사 보드</Link>

      <EventInfoCard event={event} />

      {!myApp && missing.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span className="text-lg">📎</span>
          <span className="min-w-0 flex-1">
            <b>&lsquo;{category?.name}&rsquo;로 신청하려면 서류가 더 필요해요:</b> {missing.map((k) => DOC_LABEL[k]).join(", ")}
            <span className="block text-xs text-amber-800">
              내 서류에 미리 올려 두면 신청서에 자동으로 체크되고, 운영자 승인도 빨라져요. 만료되거나 반려된 서류도 여기에 포함돼요.
            </span>
          </span>
          <Link href={routes.myDocs} className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-amber-700">
            내 서류에서 올리기
          </Link>
        </div>
      )}

      {notices.length > 0 && (
        <section aria-label="행사 공지" className="space-y-2">
          {notices.map((n) => (
            <NoticeCard key={n.id} db={db} notice={n} sellerId={seller.id} defaultOpen={n.urgent && n.eventId === event.id} />
          ))}
        </section>
      )}

      {/* 업종 쿼터 */}
      <Card>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-bold">업종별 모집 현황</h2>
          <p className="text-xs text-slate-500">정원이 차면 자동 마감되어 같은 업종은 더 신청할 수 없어요.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {usage.map((q) => {
            const mine = q.categoryId === categoryId;
            return (
              <button
                key={q.categoryId}
                type="button"
                disabled={!!myApp}
                onClick={() => {
                  setCategoryId(q.categoryId);
                  setBoothId(null);
                }}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  q.soldOut ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-white hover:border-orange-300"
                } ${mine ? "ring-2 ring-orange-500" : ""}`}
              >
                <p className="truncate text-sm font-semibold">
                  {q.category?.emoji} {q.category?.name}
                </p>
                <p className="mt-0.5 text-xs">
                  {q.soldOut ? (
                    <span className="font-bold text-rose-600">마감</span>
                  ) : (
                    <span className="font-semibold text-emerald-700">{q.remaining}팀 남음</span>
                  )}
                  <span className="text-slate-400"> · 최대 {q.maxTeams}팀</span>
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        {/* 도면 */}
        <Card className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">부스 배치도</h2>
            <BoothLegend />
          </div>
          <FloorPlan
            plan={event.floorPlan}
            booths={booths}
            stateOf={(b) => boothState(db, b)}
            selectedId={boothId}
            onBoothClick={myApp || blocked ? undefined : pickBooth}
            isDisabled={(b) => !!category && b.zone !== category.zone}
          />
          <p className="mt-2 text-xs text-slate-500">
            {category ? `'${category.name}'는 ${ZONE_LABEL[category.zone]} 부스만 선택할 수 있습니다 (다른 구역은 흐리게 표시). ` : ""}
            모바일에서는 도면을 좌우로 밀어 볼 수 있어요.
          </p>

          {/* 모바일 친화 부스 목록 */}
          {!myApp && !blocked && category && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold">신청 가능한 {ZONE_LABEL[category.zone]} 부스</p>
              <div className="flex flex-wrap gap-2">
                {booths
                  .filter((b) => b.zone === category.zone && boothState(db, b) === "AVAILABLE")
                  .map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => pickBooth(b)}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                        b.id === boothId ? "border-slate-900 bg-slate-900 text-white" : "border-emerald-300 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {b.number}
                      {b.hasPower && " ⚡"}
                    </button>
                  ))}
                {booths.filter((b) => b.zone === category.zone && boothState(db, b) === "AVAILABLE").length === 0 && (
                  <p className="text-sm text-slate-500">빈 부스가 없습니다.</p>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* 신청 패널 */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          {myApp ? (
            <Card>
              <h2 className="font-bold">내 신청</h2>
              <div className="mt-3 space-y-2 text-sm">
                <p className="flex items-center gap-2">
                  <StatusBadge status={myApp.status} />
                  <span className="font-semibold">{db.booths.find((b) => b.id === myApp.boothId)?.number} 부스</span>
                </p>
                <p>업종: {getCategory(db, myApp.categoryId)?.name}</p>
                <p>메뉴: {myApp.menus.join(", ")}</p>
                {myApp.status === "APPROVED" && event.endDate >= today() && <FieldContactLine {...fieldContactOf(db, event)} />}
                {myApp.status === "APPROVED" && myApp.withdrawRequestedAt && <p className="text-amber-800">🙋 불참을 알렸어요 — 운영팀 확인 중</p>}
              </div>
              <Link href="/my" className="mt-4 block text-sm font-semibold text-orange-600">내 신청 현황 보기 →</Link>
            </Card>
          ) : (
            <Card>
              <h2 className="font-bold">입점 신청서</h2>
              {wait && (
                <div
                  className={`mt-3 rounded-xl px-3 py-2.5 text-sm ${wait.canApplyNow ? "bg-emerald-50 text-emerald-900" : "bg-sky-50 text-sky-900"}`}
                >
                  <p className="font-semibold">
                    {wait.canApplyNow
                      ? `🔔 '${categoryName(db, wait.entry.categoryId)}' 자리가 났어요! 대기 ${wait.position}순위 — 지금 신청하세요.`
                      : `⏳ '${categoryName(db, wait.entry.categoryId)}' 대기 ${wait.position}순위 (전체 ${wait.total}명)`}
                  </p>
                  <p className="mt-0.5 text-xs opacity-80">
                    자리가 나면 순번대로 안내드려요. 다른 셀러도 신청할 수 있으니 안내를 받으면 바로 신청해 주세요.
                  </p>
                  <button type="button" onClick={onLeaveWaitlist} className="mt-1 text-xs font-semibold underline">
                    대기 취소
                  </button>
                </div>
              )}
              {blocked ? (
                <div className="mt-3">
                  <ErrorList errors={eventLevel.map((v) => v.message)} />
                  {eventLevel.some((v) => v.code === "DOC_EXPIRED") && (
                    <Link href={routes.myDocs} className="mt-2 inline-block text-sm font-semibold text-orange-700 underline">
                      📎 내 서류에서 새 서류 올리기
                    </Link>
                  )}
                  {eventLevel.some((v) => v.code === "CATEGORY_SOLD_OUT") && (
                    <>
                      {canWait && (
                        <Button type="button" className="mt-3 w-full" onClick={onJoinWaitlist}>
                          ⏳ &lsquo;{category?.name}&rsquo; 대기 등록하기
                        </Button>
                      )}
                      <p className="mt-2 text-xs text-slate-500">
                        {canWait ? "대기 등록하면 취소·반려로 자리가 날 때 순번대로 알려 드려요. " : ""}
                        위 업종별 모집 현황에서 다른 업종을 선택하거나, 다른 지점 행사를 확인해 보세요.
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <form onSubmit={onSubmit} className="mt-3 space-y-4">
                  <div className="rounded-xl bg-slate-50 p-3 text-sm">
                    {selected ? (
                      <>
                        <p className="font-bold">
                          선택한 부스: <span className="text-orange-700">{selected.number}</span>{" "}
                          <span className="font-normal text-slate-500">({ZONE_LABEL[selected.zone]})</span>
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {selected.hasPower ? "⚡ 전기 가능" : "전기 없음"} · {selected.vehicleAccess ? "🚚 차량 진입 가능" : "차량 진입 불가"}
                          {selected.memo && ` · ${selected.memo}`}
                        </p>
                      </>
                    ) : (
                      <p className="text-slate-500">👆 도면에서 초록색 빈 부스를 눌러 선택하세요.</p>
                    )}
                  </div>
                  <ErrorList errors={boothLevel.map((v) => v.message)} />

                  <Field label="신청 업종">
                    <select
                      className={inputCls}
                      value={categoryId}
                      onChange={(e) => {
                        setCategoryId(e.target.value);
                        setBoothId(null);
                      }}
                    >
                      {usage.map((q) => (
                        <option key={q.categoryId} value={q.categoryId} disabled={q.soldOut}>
                          {q.category?.name} {q.soldOut ? "(마감)" : `(${q.remaining}팀 남음)`}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="상호명">
                    <input className={inputCls} value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
                  </Field>
                  <div>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                      <p className="text-sm font-semibold text-slate-700">대표 메뉴/품목 (최대 {MAX_MENUS}개)</p>
                      {last && (
                        <button type="button" onClick={loadLast} className="text-xs font-semibold text-orange-700 underline">
                          ↺ 지난 신청 내용 불러오기
                        </button>
                      )}
                    </div>
                    {last && (
                      <p className="mb-1.5 text-xs text-slate-500">
                        지난 신청({getEvent(db, last.eventId)?.name}): {last.menus.filter(Boolean).join(", ")}
                      </p>
                    )}
                    <div className="space-y-2">
                      {menus.map((m, i) => (
                        <input
                          key={i}
                          className={inputCls}
                          placeholder={`대표 메뉴 ${i + 1}${i === 0 ? " (필수)" : ""}`}
                          value={m}
                          maxLength={30}
                          onChange={(e) => setMenus(menus.map((x, j) => (j === i ? e.target.value : x)))}
                        />
                      ))}
                    </div>
                  </div>
                  <Field label="차량/부스 메모" hint="차량 크기, 전기 용량, 텐트 지참 여부 등">
                    <textarea className={inputCls} rows={2} value={vehicleMemo} onChange={(e) => setVehicleMemo(e.target.value)} />
                  </Field>
                  <fieldset>
                    <legend className="mb-1 text-sm font-semibold text-slate-700">기본 서류 확인</legend>
                    <p className="mb-1.5 text-xs text-slate-500">
                      <Link href={routes.myDocs} className="font-semibold text-orange-700 underline">내 서류</Link>에 올려 둔 서류는 자동으로 체크됩니다.
                    </p>
                    <div className="space-y-1.5">
                      {(Object.keys(DOC_LABEL) as (keyof DocumentChecks)[]).map((k) => {
                        const req = required.includes(k);
                        return (
                          <label key={k} className={`flex items-center gap-2 text-sm ${req ? "" : "text-slate-400"}`}>
                            <input
                              type="checkbox"
                              className="h-4 w-4 accent-orange-600"
                              checked={docs[k]}
                              onChange={(e) => setDocs({ ...docs, [k]: e.target.checked })}
                            />
                            {DOC_LABEL[k]} 보유 {req ? <span className="text-xs text-rose-600">필수</span> : <span className="text-xs">(선택)</span>}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                  <ErrorList errors={errors} />
                  <Button type="submit" className="w-full" disabled={submitting || !selected || boothLevel.length > 0}>
                    {submitting ? "신청 중…" : selected ? `${selected.number} 부스 신청하기` : "부스를 먼저 선택하세요"}
                  </Button>
                  <p className="text-center text-xs text-slate-500">
                    신청 즉시 부스가 &lsquo;대기 중&rsquo;으로 잡히며, 운영자 승인 후 입점이 확정됩니다.
                  </p>
                </form>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );

}

/** 행사 기본 정보 (방문객·셀러 공통) */
function EventInfoCard({ event, forSeller = true }: { event: MarketEvent; forSeller?: boolean }) {
  return (
  <Card>
    <div className="flex flex-wrap items-center gap-2">
      <Badge>📍 {event.region}</Badge>
      {forSeller && (
        <Badge tone={event.quotaCountMode === "OCCUPIED" ? "sky" : "slate"}>
          자리 계산: {event.quotaCountMode === "OCCUPIED" ? "신청+확정" : "확정"} 기준
        </Badge>
      )}
    </div>
    <h1 className="mt-2 text-2xl font-extrabold">{event.name}</h1>
    <div className="mt-2 grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
      <p>🗓 {formatEventPeriod(event)}</p>
      <p>
        📍 {event.venue} · {event.address}{" "}
        <a href={mapUrl(event.address || event.venue)} target="_blank" rel="noreferrer" className="ml-1 whitespace-nowrap text-xs font-semibold text-orange-700 underline">
          지도 보기
        </a>
      </p>
      <p>⏰ {forSeller ? "" : "셀러 "}신청 마감 {formatDateKo(event.applyDeadline)}</p>
      {event.feeNote && <p>💳 {event.feeNote}</p>}
    </div>
    {event.description && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{event.description}</p>}
    {event.status === "CANCELLED" && (
      <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-800">
        ⛔ 이 행사는 취소되었습니다{event.cancelReason ? ` — ${event.cancelReason}` : ""}. 신청 내역은 경고 기록 없이 정리되었습니다.
      </p>
    )}
    {event.postponedFrom && event.status !== "CANCELLED" && (
      <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-900">
        📆 일정이 변경되었습니다: {formatDateKo(event.postponedFrom)} → {formatEventPeriod(event)}
      </p>
    )}
  </Card>
  );
}

/** 셀러가 아닐 때: 행사 정보 · 업종별 자리 · 배치도 보기 + 가입/로그인 안내 */
function EventPublicView({ db, event, isAdmin }: { db: Database; event: MarketEvent; isAdmin: boolean }) {
  const usage = quotaUsage(db, event);
  const booths = boothsOfEvent(db, event.id);
  const notices = publicNotices(db, today()).filter(
    (n) => (n.scope === "REGION" && n.region === regionKey(event.region)) || (n.scope === "ALL" && (n.pinned || n.urgent)),
  );
  const open = event.status === "OPEN" && event.applyDeadline >= today();
  return (
    <div className="space-y-5">
      <Link href="/" className="text-sm text-slate-500 hover:text-orange-600">← 행사 목록</Link>
      <EventInfoCard event={event} forSeller={false} />

      {isAdmin ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-slate-300 bg-slate-50">
          <p className="text-sm text-slate-700">🛠 운영자는 행사 수정과 신청 관리를 운영자 화면에서 합니다.</p>
          <div className="flex gap-2">
            <Link href={routes.adminEditEvent(event.id)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">행사 수정</Link>
            <Link href={routes.adminApplications(event.id)} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">신청 관리</Link>
          </div>
        </Card>
      ) : (
        open && (
          <Card className="border-orange-200 bg-orange-50">
            <p className="font-bold text-orange-900">🙋 이 행사에 셀러로 참여하고 싶으신가요?</p>
            <p className="mt-1 text-sm text-orange-900/80">
              셀러 가입 후 아래 배치도에서 빈 부스를 골라 신청하면 운영팀이 확인 후 확정해 드려요. 신청 마감 {formatDateKo(event.applyDeadline)}.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/signup" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700">셀러 가입하고 신청</Link>
              {loginRequired && (
                <Link href="/login" className="rounded-lg border border-orange-300 bg-white px-4 py-2 text-sm font-semibold text-orange-800">로그인</Link>
              )}
            </div>
          </Card>
        )
      )}

      {notices.length > 0 && (
        <section aria-label="공지" className="space-y-2">
          {notices.map((n) => (
            <NoticeCard key={n.id} db={db} notice={n} sellerId={null} />
          ))}
        </section>
      )}

      <Card>
        <h2 className="mb-3 font-bold">업종별 모집 현황</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {usage.map((q) => (
            <div key={q.categoryId} className={`rounded-xl border px-3 py-2 ${q.soldOut ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-white"}`}>
              <p className="truncate text-sm font-semibold">
                {q.category?.emoji} {q.category?.name}
              </p>
              <p className="mt-0.5 text-xs">
                {q.soldOut ? <span className="font-bold text-rose-600">마감</span> : <span className="font-semibold text-emerald-700">{q.remaining}팀 남음</span>}
                <span className="text-slate-400"> · 최대 {q.maxTeams}팀</span>
              </p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">부스 배치도</h2>
          <BoothLegend />
        </div>
        <FloorPlan plan={event.floorPlan} booths={booths} stateOf={(b) => boothState(db, b)} />
        <p className="mt-2 text-xs text-slate-500">모바일에서는 도면을 좌우로 밀어 볼 수 있어요.</p>
      </Card>
    </div>
  );
}
