"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useDb, useDbError } from "@/lib/hooks/use-db";
import { enterAsAdmin, leaveSession, useSession } from "@/lib/hooks/use-session";
import { useViewer, type Viewer } from "@/lib/hooks/use-viewer";
import { loginRequired, signOut, useAuth } from "@/lib/auth";
import { adminLabel, isHq } from "@/lib/domain/scope";
import { getCategory } from "@/lib/domain/rules";
import type { Database } from "@/lib/domain/types";
import { dataSource } from "@/lib/services";
import { activeAdminGroup, activeHref, ADMIN_GROUPS, groupCount, navCounts, SELLER_NAV, VISITOR_NAV, type NavItem } from "./site-nav";

/**
 * 상단 메뉴: 보는 사람에 따라 다르게
 * - 방문객: 행사·달력·공지·입점 안내 + 셀러 가입 (로그인 모드: 로그인도)
 * - 셀러: 내 홈·행사 찾기·내 신청·내 서류·알림 + 내 상호/로그아웃
 *   (운영자가 '셀러 화면 보기'로 들어온 경우: 운영자 화면으로 돌아가기)
 * - 운영자: 대분류 2개(드롭다운) + 소분류 탭
 */
export function AppHeader() {
  const db = useDb();
  const dbError = useDbError();
  const viewer = useViewer(db);
  const pathname = usePathname();
  const counts = navCounts(db, viewer);
  const [session] = useSession();
  const previewing = !loginRequired && viewer.kind === "seller" && !!session.previewBy;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      {viewer.kind === "admin" ? (
        <AdminBar db={db} viewer={viewer} pathname={pathname} counts={counts} />
      ) : (
        <PublicBar db={db} viewer={viewer} pathname={pathname} counts={counts} />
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
      {previewing && (
        <div className="bg-slate-900 px-4 py-1 text-center text-xs font-semibold text-white">
          🛠 운영자가 &lsquo;{viewer.seller?.businessName}&rsquo; 셀러 화면을 보는 중입니다. 여기서 한 신청·취소는 실제로 반영됩니다.
        </div>
      )}
      {viewer.kind === "admin" && db && !isHq(viewer.admin) && (
        <div className="bg-indigo-600 px-4 py-1 text-center text-xs font-semibold text-white">
          {adminLabel(viewer.admin)} — {viewer.admin?.regions.join("·")} 지역 행사·공지만 보이고 관리할 수 있습니다
        </div>
      )}
    </header>
  );
}

interface BarProps {
  db: Database | null;
  viewer: Viewer;
  pathname: string;
  counts: Record<string, number>;
}

function Logo({ href, tag }: { href: string; tag?: string }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2 font-extrabold text-slate-900">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-600 text-lg text-white">⛺</span>
      <span>
        마켓메이트
        {tag && <span className="ml-1.5 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">{tag}</span>}
      </span>
    </Link>
  );
}

/** 방문객·셀러 */
function PublicBar({ db, viewer, pathname, counts }: BarProps) {
  const [session] = useSession();
  const seller = viewer.kind === "seller" ? viewer.seller : undefined;
  const previewBy = seller && !loginRequired ? session.previewBy : undefined;
  const nav = seller ? SELLER_NAV : VISITOR_NAV;
  const here = activeHref(pathname, nav.map((n) => n.href));
  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 pb-1.5 pt-2.5 sm:pb-2.5">
      <Logo href={seller ? "/me" : "/"} />
      <nav
        aria-label="메뉴"
        className={`order-last -mx-1 grid w-full gap-1 sm:order-none sm:mx-0 sm:flex sm:w-auto ${seller ? "grid-cols-5" : "grid-cols-4"}`}
      >
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={here === n.href ? "page" : undefined}
            className={`relative whitespace-nowrap rounded-lg px-0.5 py-1.5 text-center text-[13px] font-semibold sm:px-3 sm:text-sm ${
              here === n.href ? "bg-orange-50 text-orange-700" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {n.label}
            {(counts[n.href] ?? 0) > 0 && (
              <span className="absolute -right-0.5 -top-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white sm:static sm:ml-1">
                {counts[n.href]}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2 text-xs">
        {seller ? (
          <>
            <span className="hidden max-w-[12rem] truncate font-semibold text-slate-600 sm:inline">
              {db ? getCategory(db, seller.defaultCategoryId)?.emoji : ""} {seller.businessName}
            </span>
            {previewBy ? <BackToAdmin adminId={previewBy} /> : <LogoutButton />}
          </>
        ) : (
          <VisitorBox />
        )}
      </div>
    </div>
  );
}

function VisitorBox() {
  const auth = useAuth();
  if (loginRequired && !auth.ready) return null;
  // 로그인 모드: 로그인했지만 셀러 정보가 없으면 가입을 마무리하도록
  if (loginRequired && auth.email)
    return (
      <>
        <Link href="/signup" className="rounded-lg bg-orange-600 px-3 py-1.5 font-bold text-white hover:bg-orange-700">
          셀러 가입 마무리
        </Link>
        <LogoutButton />
      </>
    );
  return (
    <>
      {loginRequired && (
        <Link href="/login" className="whitespace-nowrap rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 sm:px-3 sm:text-sm">
          로그인
        </Link>
      )}
      <Link href="/signup" className="whitespace-nowrap rounded-lg bg-orange-600 px-2.5 py-1.5 font-bold text-white shadow-sm hover:bg-orange-700 sm:px-3 sm:text-sm">
        셀러 가입
      </Link>
    </>
  );
}

/** 운영자가 셀러 화면을 보는 중일 때 */
function BackToAdmin({ adminId }: { adminId: string }) {
  const router = useRouter();
  return (
    <button
      className="whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 font-semibold text-white hover:bg-slate-800"
      onClick={() => {
        enterAsAdmin(adminId);
        router.push("/admin/sellers");
      }}
    >
      🛠 운영자 화면으로
    </button>
  );
}

function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="whitespace-nowrap rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100"
      onClick={async () => {
        if (loginRequired) await signOut();
        else leaveSession();
        router.push("/");
      }}
    >
      로그아웃
    </button>
  );
}

/** 운영자 */
function AdminBar({ db, viewer, pathname, counts }: BarProps) {
  const auth = useAuth();
  const current = activeAdminGroup(pathname);
  const here = activeHref(pathname, ADMIN_GROUPS.flatMap((g) => g.items.map((i) => i.href)));
  // 열린 메뉴는 그 화면에서만 (다른 화면으로 가면 자동으로 닫힘)
  const [menu, setMenu] = useState<{ key: string; path: string } | null>(null);
  const openKey = menu?.path === pathname ? menu.key : null;
  const toggle = (key: string) => setMenu(openKey === key ? null : { key, path: pathname });

  return (
    <>
      <div className="mx-auto flex max-w-6xl items-center gap-x-2 px-4 py-2.5 sm:gap-x-3" onKeyDown={(e) => e.key === "Escape" && setMenu(null)}>
        <Logo href="/admin" tag="운영자" />

        {/* 대분류 (데스크톱) */}
        <nav aria-label="대분류" className="ml-2 hidden items-center gap-0.5 lg:flex" onMouseLeave={() => setMenu(null)}>
          {ADMIN_GROUPS.map((g) => (
            <div key={g.key} className="relative" onMouseEnter={() => setMenu({ key: g.key, path: pathname })}>
              <button
                type="button"
                aria-expanded={openKey === g.key}
                onClick={() => toggle(g.key)}
                className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold ${current.key === g.key ? "text-orange-700" : "text-slate-700 hover:bg-slate-100"}`}
              >
                {g.label}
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

        <div className="ml-auto flex items-center gap-2 text-xs">
          {loginRequired ? (
            <span className="hidden max-w-[12rem] truncate text-slate-500 sm:inline">{auth.email}</span>
          ) : (
            <>
              <label className="sr-only" htmlFor="demo-admin">운영자 계정</label>
              <select
                id="demo-admin"
                className="w-[8.5rem] rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-medium sm:w-auto"
                value={viewer.admin?.id ?? "hq"}
                onChange={(e) => enterAsAdmin(e.target.value)}
              >
                {db?.admins.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.role === "HQ" ? `본사 ${a.name}` : `${a.regions.join("·")} 담당 ${a.name}`}
                  </option>
                ))}
              </select>
            </>
          )}
          <span className="hidden sm:block">
            <LogoutButton />
          </span>
        </div>

        <button
          type="button"
          aria-label="전체 메뉴"
          aria-expanded={openKey === "all"}
          onClick={() => toggle("all")}
          className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-lg text-slate-700 lg:hidden"
        >
          {openKey === "all" ? "✕" : "☰"}
          {ADMIN_GROUPS.some((g) => groupCount(g, counts) > 0) && openKey !== "all" && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" aria-hidden />
          )}
        </button>
      </div>

      {/* 전체 메뉴 (휴대폰·태블릿) */}
      {openKey === "all" && (
        <nav aria-label="전체 메뉴" className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white lg:hidden">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 sm:grid-cols-2">
            {ADMIN_GROUPS.map((g) => (
              <section key={g.key}>
                <h2 className="mb-1 text-sm font-extrabold text-slate-900">
                  {g.icon} {g.label}
                </h2>
                <div className="grid grid-cols-2 gap-1">
                  {g.items.map((it) => (
                    <MenuLink key={it.href} item={it} count={counts[it.href]} active={here === it.href} compact />
                  ))}
                </div>
              </section>
            ))}
            <div className="sm:hidden">
              <LogoutButton />
            </div>
          </div>
        </nav>
      )}

      {/* 지금 대분류의 소분류 탭 */}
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
    </>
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
        {!compact && item.desc && <span className="block text-xs text-slate-400">{item.desc}</span>}
      </span>
      {(count ?? 0) > 0 && <Dot n={count!} />}
    </Link>
  );
}
