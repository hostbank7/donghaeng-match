"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useDb, useDbError } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { loginRequired, signOut, useAuth } from "@/lib/auth";
import { adminLabel, getAdmin, isHq } from "@/lib/domain/scope";
import { getCategory, isRestricted } from "@/lib/domain/rules";
import { dataSource, resetDemoData, today } from "@/lib/services";
import { activeGroup, activeHref, groupCount, NAV_GROUPS, navCounts, type NavItem } from "./site-nav";
import { useToast } from "./ui";

export function AppHeader() {
  const db = useDb();
  const dbError = useDbError();
  const [session, setSession] = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const isAdminPath = pathname.startsWith("/admin");
  const admin = db ? getAdmin(db, session.adminId) : undefined;
  const counts = navCounts(db, session);
  const current = activeGroup(pathname);
  const here = activeHref(pathname);
  // 열린 메뉴는 그 화면에서만 (다른 화면으로 가면 자동으로 닫힘)
  const [menu, setMenu] = useState<{ key: string; path: string } | null>(null);
  const openKey = menu?.path === pathname ? menu.key : null;
  const toggle = (key: string) => setMenu(openKey === key ? null : { key, path: pathname });

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-x-2 gap-y-2 px-4 py-2.5 sm:gap-x-3" onKeyDown={(e) => e.key === "Escape" && setMenu(null)}>
        <Link href="/" className="flex shrink-0 items-center gap-2 font-extrabold text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-600 text-lg text-white">⛺</span>
          <span>
            마켓메이트
            <span className={`ml-1.5 hidden rounded px-1.5 py-0.5 text-[10px] font-bold sm:inline ${isAdminPath ? "bg-slate-900 text-white" : "bg-orange-100 text-orange-700"}`}>
              {isAdminPath ? "관리자" : "셀러"}
            </span>
          </span>
        </Link>

        {/* 대분류 메뉴 (데스크톱) */}
        <nav aria-label="대분류" className="ml-2 hidden items-center gap-0.5 lg:flex" onMouseLeave={() => setMenu(null)}>
          {NAV_GROUPS.map((g, i) => (
            <div key={g.key} className="relative flex items-center" onMouseEnter={() => setMenu({ key: g.key, path: pathname })}>
              {i === 2 && <span className="mx-1.5 h-4 w-px bg-slate-200" aria-hidden />}
              <button
                type="button"
                aria-expanded={openKey === g.key}
                onClick={() => toggle(g.key)}
                className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold ${
                  current?.key === g.key ? "text-orange-700" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {g.label}
                {g.audience === "admin" && <span className="rounded bg-slate-800 px-1 py-px text-[9px] font-bold text-white">운영</span>}
                {groupCount(g, counts) > 0 && <Dot n={groupCount(g, counts)} />}
                <span className="text-[10px] text-slate-400">▾</span>
              </button>
              {openKey === g.key && (
                <div className="absolute left-0 top-full z-50 w-72 pt-1">
                  <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                    <p className="px-2 pb-1 pt-0.5 text-[11px] text-slate-400">
                      {g.icon} {g.desc}
                    </p>
                    {g.items.map((it) => (
                      <MenuLink key={it.href} item={it} count={counts[it.href]} active={here === it.href} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>

        {loginRequired ? (
          <AuthBox />
        ) : (
        /* 시연 계정 전환 */
        <div className="ml-auto flex items-center gap-2">
          <SignupButton />
          <label className="sr-only" htmlFor="demo-account">시연 계정</label>
          <select
            id="demo-account"
            className="w-[7.5rem] rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-medium sm:w-auto sm:max-w-xs"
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
            className="hidden rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100 sm:block"
            title="샘플 데이터로 초기화"
            onClick={async () => {
              if (!confirm("모든 데이터를 샘플 상태로 초기화할까요?")) return;
              await resetDemoData();
              toast("샘플 데이터로 초기화했습니다.");
            }}
          >
            ↺<span className="hidden sm:inline"> 초기화</span>
          </button>
        </div>
        )}
        <button
          type="button"
          aria-label="전체 메뉴"
          aria-expanded={openKey === "all"}
          onClick={() => toggle("all")}
          className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-lg text-slate-700 lg:hidden"
        >
          {openKey === "all" ? "✕" : "☰"}
          {NAV_GROUPS.some((g) => groupCount(g, counts) > 0) && openKey !== "all" && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" aria-hidden />
          )}
        </button>
      </div>

      {/* 전체 메뉴 (휴대폰·태블릿) */}
      {openKey === "all" && (
        <nav aria-label="전체 메뉴" className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white lg:hidden">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 sm:grid-cols-2">
            {NAV_GROUPS.map((g) => (
              <section key={g.key}>
                <h2 className="mb-1 flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  {g.icon} {g.label}
                  <span className={`rounded px-1.5 py-px text-[10px] font-bold ${g.audience === "admin" ? "bg-slate-800 text-white" : "bg-orange-100 text-orange-700"}`}>
                    {g.audience === "admin" ? "운영자" : "셀러"}
                  </span>
                </h2>
                <div className="grid grid-cols-2 gap-1">
                  {g.items.map((it) => (
                    <MenuLink key={it.href} item={it} count={counts[it.href]} active={here === it.href} compact />
                  ))}
                </div>
              </section>
            ))}
            {!loginRequired && (
              <button
                className="justify-self-start text-xs text-slate-500 underline sm:hidden"
                onClick={async () => {
                  if (!confirm("모든 데이터를 샘플 상태로 초기화할까요?")) return;
                  await resetDemoData();
                  toast("샘플 데이터로 초기화했습니다.");
                }}
              >
                ↺ 샘플 데이터로 초기화
              </button>
            )}
          </div>
        </nav>
      )}

      {/* 지금 대분류의 소분류 탭 */}
      {current && (
        <div className="border-t border-slate-100 bg-slate-50/80">
          <nav aria-label={current.label} className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-1.5">
            <span className="mr-1 hidden shrink-0 text-xs font-bold text-slate-400 sm:inline">
              {current.icon} {current.label}
            </span>
            {current.items.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                aria-current={here === it.href ? "page" : undefined}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-semibold ${
                  here === it.href ? "bg-orange-600 text-white" : "text-slate-600 hover:bg-white"
                }`}
              >
                {it.label}
                {(counts[it.href] ?? 0) > 0 && <Dot n={counts[it.href]} light={here === it.href} />}
              </Link>
            ))}
          </nav>
        </div>
      )}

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
        <>
          <Link href="/login" className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100">
            로그인
          </Link>
          <SignupButton />
        </>
      )}
    </div>
  );
}

function Dot({ n, light }: { n: number; light?: boolean }) {
  return (
    <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${light ? "bg-white text-orange-700" : "bg-rose-500 text-white"}`}>
      {n}
    </span>
  );
}

function MenuLink({ item, count, active, compact }: { item: NavItem; count?: number; active: boolean; compact?: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-start justify-between gap-2 rounded-lg px-2 py-1.5 ${active ? "bg-orange-50 text-orange-700" : "text-slate-700 hover:bg-slate-50"}`}
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{item.label}</span>
        {!compact && <span className="block text-xs text-slate-400">{item.desc}</span>}
      </span>
      {(count ?? 0) > 0 && <Dot n={count!} />}
    </Link>
  );
}

/** 늘 보이는 셀러 가입 버튼 */
function SignupButton() {
  return (
    <Link
      href="/signup"
      className="shrink-0 whitespace-nowrap rounded-lg bg-orange-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-orange-700 sm:px-3 sm:text-sm"
    >
      <span className="sm:hidden">가입</span>
      <span className="hidden sm:inline">셀러 가입</span>
    </Link>
  );
}
