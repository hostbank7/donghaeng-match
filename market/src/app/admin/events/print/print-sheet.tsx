"use client";

import Link from "next/link";
import { useState } from "react";
import { FloorPlan } from "@/components/floor-plan";
import { Button, Empty, Loading } from "@/components/ui";
import {
  activeApplicationForBooth,
  boothState,
  boothsOfEvent,
  formatEventPeriod,
  getCategory,
  getEvent,
  getSeller,
  ZONE_LABEL,
} from "@/lib/domain/rules";
import { useDb } from "@/lib/hooks/use-db";
import { useAdmin } from "@/lib/hooks/use-admin";

export function PrintSheet({ eventId }: { eventId: string }) {
  const db = useDb();
  const scope = useAdmin(db);
  const [includePending, setIncludePending] = useState(false);
  const [showPhone, setShowPhone] = useState(true);
  if (!db) return <Loading />;
  const event = getEvent(db, eventId);
  if (!event) return <Empty>행사를 찾을 수 없습니다.</Empty>;
  if (!scope.canManage(event)) return <Empty>{scope.label}은(는) 담당 지역 행사만 볼 수 있습니다.</Empty>;

  const booths = boothsOfEvent(db, eventId);
  const rows = booths.map((b) => {
    const app = activeApplicationForBooth(db, b.id);
    const shown = app && (app.status === "APPROVED" || includePending) ? app : undefined;
    return { b, app: shown };
  });
  const confirmed = rows.filter((r) => r.app?.status === "APPROVED").length;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/admin/events" className="text-sm text-slate-500 hover:text-orange-600">← 행사 목록</Link>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-1.5"><input type="checkbox" className="accent-orange-600" checked={includePending} onChange={(e) => setIncludePending(e.target.checked)} />대기 건 포함</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" className="accent-orange-600" checked={showPhone} onChange={(e) => setShowPhone(e.target.checked)} />연락처 표시</label>
          <Button onClick={() => window.print()}>🖨 인쇄 / PDF 저장</Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm sm:p-6 print:overflow-visible print:rounded-none print:p-0 print:shadow-none">
        <div className="min-w-[640px] print:min-w-0">
        <header className="mb-4 flex items-end justify-between border-b-2 border-slate-900 pb-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">현장 운영용 부스 배치표</p>
            <h1 className="text-2xl font-extrabold">{event.name}</h1>
            <p className="mt-1 text-sm text-slate-600">{formatEventPeriod(event)} · {event.venue} ({event.address})</p>
          </div>
          <div className="text-right text-sm">
            <p>입점 확정 <b>{confirmed}</b> / 부스 {booths.length}</p>
            <p className="text-xs text-slate-500">출력 {new Date().toLocaleString("ko-KR")}</p>
          </div>
        </header>

        <FloorPlan
          plan={event.floorPlan}
          booths={booths}
          stateOf={(b) => {
            const s = boothState(db, b);
            return s === "PENDING" && !includePending ? "AVAILABLE" : s;
          }}
          labelOf={(b) => rows.find((r) => r.b.id === b.id)?.app?.businessName}
          className="print:break-inside-avoid"
        />

        <table className="mt-5 w-full border-collapse text-sm print:text-[11px]">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="border border-slate-300 px-2 py-1.5">부스</th>
              <th className="border border-slate-300 px-2 py-1.5">구역</th>
              <th className="border border-slate-300 px-2 py-1.5">상호명</th>
              <th className="border border-slate-300 px-2 py-1.5">업종</th>
              <th className="border border-slate-300 px-2 py-1.5">대표 메뉴</th>
              <th className="border border-slate-300 px-2 py-1.5">대표자{showPhone && " / 연락처"}</th>
              <th className="border border-slate-300 px-2 py-1.5">비고</th>
              <th className="w-14 border border-slate-300 px-2 py-1.5 text-center">도착</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ b, app }) => {
              const seller = app && getSeller(db, app.sellerId);
              return (
                <tr key={b.id} className={`break-inside-avoid ${!app ? "text-slate-400" : ""}`}>
                  <td className="whitespace-nowrap border border-slate-300 px-2 py-1.5 font-bold text-slate-900">{b.number}</td>
                  <td className="border border-slate-300 px-2 py-1.5 whitespace-nowrap">{ZONE_LABEL[b.zone].replace(" 존", "")}</td>
                  <td className="border border-slate-300 px-2 py-1.5 font-semibold text-slate-900">
                    {app ? app.businessName : b.blocked ? "이용 불가" : "(공석)"}
                    {app?.status === "PENDING" && <span className="ml-1 text-xs font-normal text-amber-700">[대기]</span>}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">{app && getCategory(db, app.categoryId)?.name}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{app?.menus.join(", ")}</td>
                  <td className="border border-slate-300 px-2 py-1.5 whitespace-nowrap">{seller && `${seller.ownerName}${showPhone ? ` / ${seller.phone}` : ""}`}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-xs">
                    {[b.hasPower && "전기", app?.vehicleMemo, b.memo].filter(Boolean).join(" · ")}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center">{app ? "☐" : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">※ 무단 불참은 경고 기록으로 남으며 누적 시 전 지점 입점이 제한됩니다. 현장 담당자는 도착 여부를 체크해 주세요.</p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-slate-400 sm:hidden print:hidden">휴대폰에서는 표를 좌우로 밀어 보세요. 인쇄는 PC에서 하는 게 좋아요.</p>
    </div>
  );
}
