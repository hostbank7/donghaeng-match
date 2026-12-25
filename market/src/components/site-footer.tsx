"use client";

import Link from "next/link";
import { loginRequired } from "@/lib/auth";
import { dataSource, resetDemoData, today } from "@/lib/services";
import { useToast } from "./ui";
import { useDb } from "@/lib/hooks/use-db";
import { useViewer } from "@/lib/hooks/use-viewer";

/** 아래쪽 안내: 운영자 입구는 여기 (일반 메뉴에는 없음) */
export function SiteFooter() {
  const toast = useToast();
  const viewer = useViewer(useDb());
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-5 text-xs text-slate-500">
        <span className="font-bold text-slate-700">⛺ 마켓메이트</span>
        <span>서울·경기·인천 프리마켓·푸드트럭 입점 신청</span>
        <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/guide" className="hover:text-orange-700">입점 안내</Link>
          {viewer.kind !== "seller" && <Link href="/signup" className="hover:text-orange-700">셀러 가입</Link>}
          <Link href="/host" className="hover:text-orange-700">행사 개최 문의</Link>
          <Link href="/login?as=admin" className="hover:text-slate-900">운영자 로그인</Link>
          {!loginRequired && (
            <button
              className="hover:text-slate-900"
              onClick={async () => {
                if (!confirm("모든 데이터를 샘플 상태로 초기화할까요?")) return;
                await resetDemoData();
                toast("샘플 데이터로 초기화했습니다.");
              }}
            >
              ↺ 샘플 데이터 초기화
            </button>
          )}
        </span>
      </div>
      {!loginRequired && (
        <p className="border-t border-slate-100 px-4 py-2 text-center text-[11px] text-slate-400">
          시연 사이트 · 기준일 {today()} ·{" "}
          {dataSource === "supabase" ? "Supabase에 저장되며 다른 기기와 실시간으로 공유됩니다" : "데이터는 이 브라우저에만 저장됩니다"}
        </p>
      )}
    </footer>
  );
}
