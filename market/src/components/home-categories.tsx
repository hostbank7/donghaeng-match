"use client";

import Link from "next/link";
import { groupCount, NAV_GROUPS, navCounts } from "@/components/site-nav";
import type { Database } from "@/lib/domain/types";
import { useSession } from "@/lib/hooks/use-session";

/** 메인 화면 대분류 바로가기 (셀러용 + 운영자용) */
export function HomeCategories({ db }: { db: Database }) {
  const [session] = useSession();
  const counts = navCounts(db, session);
  return (
    <section aria-label="대분류 바로가기" className="mb-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {NAV_GROUPS.map((g) => {
          const admin = g.audience === "admin";
          const total = groupCount(g, counts);
          return (
            <div
              key={g.key}
              className={`flex flex-col rounded-2xl border p-3 sm:p-4 ${admin ? "border-slate-700 bg-slate-900 text-white" : "border-slate-200 bg-white"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className={`text-[11px] font-bold ${admin ? "text-slate-400" : "text-orange-600"}`}>{admin ? "운영자용" : "셀러용"}</p>
                  <h2 className="flex items-center gap-1.5 text-base font-extrabold sm:text-lg">
                    <span aria-hidden>{g.icon}</span>
                    {g.label}
                  </h2>
                </div>
                {total > 0 && <span className="shrink-0 rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">{total}</span>}
              </div>
              <p className={`mt-0.5 hidden text-xs sm:block ${admin ? "text-slate-400" : "text-slate-500"}`}>{g.desc}</p>
              <ul className="mt-2 space-y-0.5">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold ${
                        admin ? "text-slate-200 hover:bg-white/10" : "text-slate-700 hover:bg-orange-50"
                      }`}
                    >
                      <span className="truncate">{it.label}</span>
                      {(counts[it.href] ?? 0) > 0 ? (
                        <span className="shrink-0 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                          {counts[it.href]}
                        </span>
                      ) : (
                        <span className={`shrink-0 text-xs ${admin ? "text-slate-500" : "text-slate-300"}`}>›</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
