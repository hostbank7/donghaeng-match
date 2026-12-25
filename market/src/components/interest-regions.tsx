"use client";

import Link from "next/link";
import { Badge, Card, errorText, useToast } from "@/components/ui";
import { docAlerts, DOC_STATE_LABEL } from "@/lib/domain/docs";
import { regionOptions } from "@/lib/domain/ops";
import { DOC_LABEL } from "@/lib/domain/rules";
import type { Database, Seller } from "@/lib/domain/types";
import { routes } from "@/lib/routes";
import { setInterestRegions, today } from "@/lib/services";

/** 관심 지역 설정: 고른 지역의 새 행사·지역 공지만 받음 (안 고르면 전부) */
export function InterestRegionsCard({ db, seller }: { db: Database; seller: Seller }) {
  const toast = useToast();
  const mine = seller.interestRegions ?? [];
  const toggle = async (r: string) => {
    const next = mine.includes(r) ? mine.filter((x) => x !== r) : [...mine, r];
    try {
      await setInterestRegions(seller.id, next);
      toast(next.length ? `관심 지역: ${next.join(", ")}` : "관심 지역을 비웠습니다. 모든 지역 소식을 받습니다.");
    } catch (err) {
      toast(errorText(err), "error");
    }
  };
  return (
    <Card className="mb-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">⭐ 관심 지역</h2>
        <span className="text-xs text-slate-500">{mine.length ? `${mine.length}곳 선택` : "선택 안 함 = 모든 지역"}</span>
      </div>
      <p className="mt-1 text-xs text-slate-600">
        고른 지역에 새 행사가 열리면 알림 공지가 옵니다. 신청한 행사의 지역 공지는 관심 지역과 상관없이 받습니다.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {regionOptions(db).map((r) => {
          const on = mine.includes(r);
          return (
            <button
              key={r}
              aria-pressed={on}
              onClick={() => toggle(r)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${on ? "bg-orange-600 text-white" : "border border-slate-300 bg-white text-slate-600"}`}
            >
              {on ? "✓ " : ""}
              {r}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/** 서류 만료·반려 알림 (홈·내 신청 현황) */
export function DocAlertBanner({ db, sellerId }: { db: Database; sellerId: string }) {
  const issues = docAlerts(db, sellerId, today());
  if (!issues.length) return null;
  return (
    <Link
      href={routes.myDocs}
      className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100"
    >
      📎 서류 확인 필요:{" "}
      {issues.map((i) => (
        <Badge key={i.kind} tone={i.state === "EXPIRING" ? "amber" : "rose"}>
          {DOC_LABEL[i.kind].split("(")[0]} {DOC_STATE_LABEL[i.state].split(" —")[0]}
        </Badge>
      ))}
      <span className="ml-auto shrink-0 text-xs font-medium">내 서류 →</span>
    </Link>
  );
}
