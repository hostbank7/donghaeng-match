"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDb, useDbError } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { docAlerts, pendingDocuments } from "@/lib/domain/docs";
import { loginRequired, signOut, useAuth } from "@/lib/auth";
import { unreadNotifications } from "@/lib/domain/notify";
import { unreadNotices } from "@/lib/domain/ops";
import { adminLabel, getAdmin, isHq } from "@/lib/domain/scope";
import { getCategory, isRestricted } from "@/lib/domain/rules";
import { dataSource, resetDemoData, today } from "@/lib/services";
import { useToast } from "./ui";

const SELLER_NAV = [
  { href: "/", label: "행사" },
  { href: "/my", label: "내 신청" },
  { href: "/calendar", label: "달력" },
  { href: "/my/docs", label: "내 서류" },
  { href: "/notices", label: "공지" },
  { href: "/alerts", label: "알림" },
];
const ADMIN_NAV = [
  { href: "/admin", label: "통합 관제" },
  { href: "/admin/applications", label: "신청 관리" },
  { href: "/admin/events", label: "행사·도면" },
  { href: "/admin/events/ops", label: "현장 운영" },
  { href: "/admin/calendar", label: "캘린더" },
  { href: "/admin/docs", label: "서류 확인" },
  { href: "/admin/notices", label: "공지 관리" },
  { href: "/admin/outbox", label: "문자 발송함" },
  { href: "/admin/recruit", label: "공석 안내" },
  { href: "/admin/sellers", label: "셀러·패널티" },
];

export function AppHeader() {
  const db = useDb();
  const dbError = useDbError();
  const [session, setSession] = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const isAdminPath = pathname.startsWith("/admin");
  const nav = isAdminPath ? ADMIN_NAV : SELLER_NAV;

  const active = (href: string) => {
    if (href === "/" || href === "/admin" || href === "/my") return pathname === href || pathname === `${href}/`;
    if (href === "/admin/events") return pathname.startsWith(href) && !pathname.startsWith("/admin/events/ops");
    return pathname.startsWith(href);
  };
  const unread = db && !isAdminPath ? unreadNotices(db, session.sellerId, today()).length : 0;
  const docIssues = db && !isAdminPath ? docAlerts(db, session.sellerId, today()).length : 0;
  const admin = db ? getAdmin(db, session.adminId) : undefined;
  const pendingDocs = db && isAdminPath ? pendingDocuments(db).length : 0;
  const alerts = db && !isAdminPath ? unreadNotifications(db, session.sellerId).length : 0;
  const queued = db && isAdminPath ? db.notifications.filter((n) => n.sms === "QUEUED").length : 0;
  const count = (href: string) => (href === "/notices" ? unread : href === "/my/docs" ? docIssues : href === "/admin/docs" ? pendingDocs : href === "/alerts" ? alerts : href === "/admin/outbox" ? queued : 0);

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

        {loginRequired ? (
          <AuthBox />
        ) : (
        /* 시연 계정 전환 */
        <div className="ml-auto flex items-center gap-2">
          <label className="sr-only" htmlFor="demo-account">시연 계정</label>
          <select
            id="demo-account"
            className="max-w-[11rem] rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-medium sm:max-w-xs"
            value={isAdminPath ? `admin:${admin?.id ?? "hq"}` : session.sellerId}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "__signup") {
                router.push("/signup");
              } else if (v.startsWith("admin:")) {
                setSession({ role: "admin", adminId: v.slice(6) });
                router.push("/admin");
              } else {
                setSession({ role: "seller", sellerId: v });
                if (isAdminPath) router.push("/");
              }
            }}
          >
            <optgroup label="운영자">
              {(db?.admins.length ? db.admins : [{ id: "hq", name: "", role: "HQ" as const, regions: [], phone: "" }]).map((a) => (
                <option key={a.id} value={`admin:${a.id}`}>
                  🛠 {a.role === "HQ" ? `본사 운영자 ${a.name}` : `${a.regions.join("·")} 담당 ${a.name}`}
                </option>
              ))}
            </optgroup>
            <optgroup label="새 셀러">
              <option value="__signup">➕ 새 셀러로 가입하기</option>
            </optgroup>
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
        )}

        {/* 셀러 메뉴는 휴대폰에서 한 줄 6칸으로, 운영자 메뉴는 가로 스크롤 */}
        <nav
          className={`-mx-1 w-full gap-1 sm:order-none sm:mx-0 sm:flex sm:w-auto ${
            isAdminPath ? "flex overflow-x-auto" : "grid grid-cols-6"
          }`}
        >
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`relative whitespace-nowrap rounded-lg py-1.5 font-semibold ${
                isAdminPath ? "px-3 text-sm" : "px-0.5 text-center text-[13px] sm:px-3 sm:text-sm"
              } ${active(n.href) ? "bg-orange-50 text-orange-700" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {n.label}
              {count(n.href) > 0 && (
                <span
                  className={`rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white ${
                    isAdminPath ? "ml-1" : "absolute -right-0.5 -top-1.5 leading-none sm:static sm:ml-1 sm:leading-normal"
                  }`}
                >
                  {count(n.href)}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </div>
      {dbError && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-2 bg-rose-600 px-4 py-2 text-center text-sm text-white">
          데이터를 불러오지 못했습니다{dataSource === "supabase" ? " (Supabase 연결 확인)" : ""}: {dbError}
          <button
            className="rounded bg-white/20 px-2 py-0.5 text-xs font-semibold hover:bg-white/30"
            onClick={() => window.dispatchEvent(new Event("market-db-retry"))}
          >
            다시 시도
          </button>
        </div>
      )}
      {isAdminPath && db && !isHq(admin) && (
        <div className="bg-indigo-600 px-4 py-1 text-center text-xs font-semibold text-white">
          {adminLabel(admin)} — {admin?.regions.join("·")} 지역 행사·공지만 보이고 관리할 수 있습니다
        </div>
      )}
      {!loginRequired && (
        <div className="bg-slate-900 px-4 py-1 text-center text-[11px] text-slate-300">
          시연 모드 · 기준일 {today()} ·{" "}
          {dataSource === "supabase" ? "Supabase에 저장되며 다른 기기와 실시간으로 공유됩니다" : "데이터는 이 브라우저(localStorage)에만 저장됩니다"}
        </div>
      )}
    </header>
  );
}

/** 로그인 모드: 로그인한 이메일 + 로그아웃 */
function AuthBox() {
  const auth = useAuth();
  const router = useRouter();
  return (
    <div className="ml-auto flex items-center gap-2 text-xs">
      {!auth.ready ? null : auth.email ? (
        <>
          <span className="max-w-[10rem] truncate text-slate-500 sm:max-w-xs">{auth.email}</span>
          <button
            className="rounded-lg border border-slate-300 px-2 py-1.5 font-semibold text-slate-600 hover:bg-slate-100"
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
          >
            로그아웃
          </button>
        </>
      ) : (
        <Link href="/login" className="rounded-lg bg-orange-600 px-3 py-1.5 font-semibold text-white hover:bg-orange-700">
          로그인
        </Link>
      )}
    </div>
  );
}

