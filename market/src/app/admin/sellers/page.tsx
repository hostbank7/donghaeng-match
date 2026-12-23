"use client";

import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { loginRequired } from "@/lib/auth";
import { enterAsSeller } from "@/lib/hooks/use-session";
import { Badge, Button, Card, Field, inputCls, Loading, Modal, PageHeader, errorText, useToast } from "@/components/ui";
import { getCategory, isRestricted } from "@/lib/domain/rules";
import type { PenaltyType, Seller } from "@/lib/domain/types";
import { DocChips } from "@/components/doc-review";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import { addPenalty, NO_SHOW_RESTRICT_THRESHOLD, PENALTY_DISPLAY, setSellerCategory, today, WARNING_RESTRICT_THRESHOLD } from "@/lib/services";

export default function SellersPage() {
  const db = useDb();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [target, setTarget] = useState<{ seller: Seller; type: PenaltyType } | null>(null);
  const [memo, setMemo] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const scope = useAdmin(db);
  const { hq } = scope;
  const router = useRouter();

  if (!db) return <Loading />;
  const sellers = db.sellers
    .filter((s) => !scope.sellerIds || scope.sellerIds.has(s.id))
    .filter((s) => !q || `${s.businessName} ${s.ownerName} ${s.businessNumber}`.includes(q))
    .sort((a, b) => b.penalty.noShowCount + b.penalty.warningCount - (a.penalty.noShowCount + a.penalty.warningCount));

  return (
    <div>
      <PageHeader
        title="셀러 관리 · 경고 기록"
        desc={`무단 불참 ${NO_SHOW_RESTRICT_THRESHOLD}회 또는 경고 ${WARNING_RESTRICT_THRESHOLD}회 누적 시 자동으로 90일 입점 제한됩니다.${hq ? "" : " 수동 제한·해제는 본사만 할 수 있습니다."}`}
      />
      <input className={`${inputCls} mb-4 sm:max-w-sm`} placeholder="상호·대표자·사업자번호 검색" value={q} onChange={(e) => setQ(e.target.value)} />

      <Card className="overflow-x-auto !p-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-4 py-2">셀러</th>
              <th className="px-2 py-2" title="셀러는 이 업종으로만 신청할 수 있어요">신청 업종</th>
              <th className="px-2 py-2">신청</th>
              <th className="px-2 py-2">경고</th>
              <th className="px-2 py-2">무단 불참</th>
              <th className="px-2 py-2">상태</th>
              <th className="px-4 py-2 text-right">처리</th>
            </tr>
          </thead>
          <tbody>
            {sellers.map((s) => {
              const restricted = isRestricted(s, today());
              const apps = db.applications.filter((a) => a.sellerId === s.id);
              return (
                <Fragment key={s.id}>
                  <tr className="border-t">
                    <td className="px-4 py-2.5">
                      <button className="text-left" onClick={() => setOpen(open === s.id ? null : s.id)}>
                        <p className="font-semibold">{s.businessName}</p>
                        <p className="text-xs text-slate-500">{s.ownerName} · {s.businessNumber} · {s.phone}</p>
                      </button>
                    </td>
                    <td className="px-2">
                      <select
                        aria-label={`${s.businessName} 신청 업종`}
                        className="max-w-[9.5rem] rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm"
                        value={s.defaultCategoryId}
                        onChange={async (e) => {
                          const to = getCategory(db, e.target.value);
                          if (!to || !confirm(`${s.businessName}의 신청 업종을 '${to.name}'(으)로 바꿀까요?\n이미 낸 신청은 그대로이고, 앞으로의 신청부터 이 업종으로만 할 수 있어요.${db.waitlist.some((w) => w.sellerId === s.id && w.categoryId !== to.id) ? "\n예전 업종으로 걸어 둔 자리 대기는 정리됩니다." : ""}`)) return;
                          try {
                            await setSellerCategory(s.id, to.id);
                            toast(`${s.businessName} 업종을 '${to.name}'(으)로 바꿨습니다.`);
                          } catch (err) {
                            toast(errorText(err));
                          }
                        }}
                      >
                        {db.categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.emoji} {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 text-xs text-slate-600">
                      확정 {apps.filter((a) => a.status === "APPROVED").length} · 대기 {apps.filter((a) => a.status === "PENDING").length}
                    </td>
                    <td className={`px-2 font-bold ${s.penalty.warningCount ? "text-amber-600" : "text-slate-300"}`}>{s.penalty.warningCount}</td>
                    <td className={`px-2 font-bold ${s.penalty.noShowCount ? "text-rose-600" : "text-slate-300"}`}>{s.penalty.noShowCount}</td>
                    <td className="px-2">
                      {restricted ? <Badge tone="rose">입점 제한{s.penalty.restrictedUntil ? ` ~${s.penalty.restrictedUntil}` : ""}</Badge> : <Badge tone="green">정상</Badge>}
                    </td>
                    <td className="px-4">
                      <div className="flex justify-end gap-1">
                        {!loginRequired && (
                          <Button
                            size="sm"
                            variant="ghost"
                            title="이 셀러가 보는 화면으로 들어가기"
                            onClick={() => {
                              enterAsSeller(s.id, scope.admin?.id ?? "hq");
                              router.push("/me");
                            }}
                          >
                            셀러 화면 보기
                          </Button>
                        )}
                        <Button size="sm" variant="secondary" onClick={() => setTarget({ seller: s, type: "WARNING" })}>경고</Button>
                        <Button size="sm" variant="secondary" onClick={() => setTarget({ seller: s, type: "NO_SHOW" })}>무단 불참</Button>
                        {!hq ? null : restricted ? (
                          <Button size="sm" variant="ghost" onClick={() => setTarget({ seller: s, type: "UNRESTRICT" })}>제한 해제</Button>
                        ) : (
                          <Button size="sm" variant="danger" onClick={() => setTarget({ seller: s, type: "RESTRICT" })}>제한</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {open === s.id && (
                    <tr className="bg-slate-50">
                      <td colSpan={7} className="px-4 py-2 text-xs text-slate-600">
                        <div className="mb-2">
                          <DocChips db={db} sellerId={s.id} />
                        </div>
                        {s.penalty.history.length === 0
                          ? "경고 기록 없음"
                          : s.penalty.history.map((h) => (
                              <p key={h.id}>{h.date} · <b>{PENALTY_DISPLAY[h.type]}</b> — {h.memo}</p>
                            ))}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Modal open={!!target} title={target ? `${PENALTY_DISPLAY[target.type]} — ${target.seller.businessName}` : ""} onClose={() => setTarget(null)}>
        <Field label="메모">
          <input className={inputCls} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: 12/26 월미도 무단 불참" autoFocus />
        </Field>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setTarget(null)}>닫기</Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (!target) return;
              try {
                const s = await addPenalty(target.seller.id, target.type, memo);
                toast(`${PENALTY_DISPLAY[target.type]} 처리했습니다.${s.penalty.restricted && target.type !== "RESTRICT" && target.type !== "UNRESTRICT" ? "\n누적 기준에 따라 입점 제한 상태입니다." : ""}`);
                setTarget(null);
                setMemo("");
              } catch (err) {
                toast(errorText(err), "error");
              }
            }}
          >
            기록하기
          </Button>
        </div>
      </Modal>
    </div>
  );
}
