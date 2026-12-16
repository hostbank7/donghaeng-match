"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { getCategory, isRestricted } from "@/lib/domain/rules";
import { resetDemoData, today } from "@/lib/services";
import { useToast } from "./ui";

const SELLER_NAV = [
  { href: "/", label: "행사 보드" },
  { href: "/my", label: "내 신청 현황" },
];
const ADMIN_NAV = [
  { href: "/admin", label: "통합 관제" },
  { href: "/admin/applications", label: "신청 관리" },
  { href: "/admin/events", label: "행사·도면" },
  { href: "/admin/recruit", label: "공석 안내" },
  { href: "/admin/sellers", label: "셀러·패널티" },
];

export function AppHeader() {
  const db = useDb();
  const [session, setSession] = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const isAdminPath = pathname.startsWith("/admin");
  const nav = isAdminPath ? ADMIN_NAV : SELLER_NAV;

  const active = (href: string) => (href === "/" || href === "/admin" ? pathname === href : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <Link href={isAdminPath ? "/admin" : "/"} className="flex items-center gap-2 font-extrabold text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-600 text-lg text-white">⛺</span>
          <span>
            마켓메이트
            <span className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${isAdminPath ? "bg-slate-900 text-white" : "bg-orange-100 text-orange-700"}`}>
              {isAdminPath ? "관리자" : "셀러"}
            </span>
          </span>
        </Link>

        {/* 시연 계정 전환 */}
        <div className="ml-auto flex items-center gap-2">
          <label className="sr-only" htmlFor="demo-account">시연 계정</label>
          <select
            id="demo-account"
            className="max-w-[11rem] rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-medium sm:max-w-xs"
            value={isAdminPath ? "admin" : session.sellerId}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "admin") {
                setSession({ role: "admin" });
                router.push("/admin");
              } else {
                setSession({ role: "seller", sellerId: v });
                if (isAdminPath) router.push("/");
              }
            }}
          >
            <option value="admin">🛠 운영자(주최자)</option>
            <optgroup label="셀러 계정">
              {db?.sellers.map((s) => {
                const c = getCategory(db, s.defaultCategoryId);
                return (
                  <option key={s.id} value={s.id}>
                    {isRestricted(s, today()) ? "🚫 " : ""}
                    {s.businessName} ({c?.name})
                  </option>
                );
              })}
            </optgroup>
          </select>
          <button
            className="rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100"
            title="샘플 데이터로 초기화"
            onClick={async () => {
              if (!confirm("모든 데이터를 샘플 상태로 초기화할까요?")) return;
              await resetDemoData();
              toast("샘플 데이터로 초기화했습니다.");
            }}
          >
            ↺ 초기화
          </button>
        </div>

        <nav className="-mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:mx-0 sm:w-auto">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold ${
                active(n.href) ? "bg-orange-50 text-orange-700" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="bg-slate-900 px-4 py-1 text-center text-[11px] text-slate-300">
        시연 모드 · 기준일 {today()} · 데이터는 이 브라우저(localStorage)에만 저장됩니다
      </div>
    </header>
  );
}
