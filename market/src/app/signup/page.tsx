"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorList, Field, inputCls, Loading, PageHeader, errorText, useToast } from "@/components/ui";
import { formatBusinessNumber, formatPhone, validateSellerSignup, type SellerSignupInput } from "@/lib/domain/account";
import { regionOptions } from "@/lib/domain/ops";
import { ZONE_LABEL } from "@/lib/domain/rules";
import type { ZoneType } from "@/lib/domain/types";
import { loginRequired, refreshSession, useAuth } from "@/lib/auth";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { registerSeller } from "@/lib/services";

const EMPTY: SellerSignupInput = {
  ownerName: "",
  businessName: "",
  businessNumber: "",
  phone: "",
  defaultCategoryId: "",
  vehicleNo: "",
  interestRegions: [],
  agreed: false,
};

export default function SignupPage() {
  const db = useDb();
  const auth = useAuth();
  const [session, setSession] = useSession();
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState<SellerSignupInput>(EMPTY);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  if (!db || !auth.ready) return <Loading />;

  if (loginRequired && !auth.email)
    return (
      <Card className="mx-auto max-w-md py-10 text-center">
        <p className="font-semibold">먼저 이메일로 로그인해 주세요.</p>
        <p className="mt-1 text-sm text-slate-500">로그인한 이메일에 셀러 정보가 연결됩니다.</p>
        <Link href="/login" className="mt-4 inline-block rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white">
          로그인
        </Link>
      </Card>
    );
  if (loginRequired && session.sellerId)
    return (
      <Card className="mx-auto max-w-md py-10 text-center">
        <p className="font-semibold">이미 셀러로 가입되어 있습니다.</p>
        <Link href="/my" className="mt-4 inline-block text-sm font-semibold text-orange-700 underline">
          내 신청 현황으로
        </Link>
      </Card>
    );

  const set = <K extends keyof SellerSignupInput>(k: K, v: SellerSignupInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const cat = db.categories.find((c) => c.id === f.defaultCategoryId);
  const zones: ZoneType[] = ["FOOD_TRUCK", "GENERAL"];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = { ...f, vehicleNo: cat?.zone === "FOOD_TRUCK" ? f.vehicleNo : undefined };
    const v = validateSellerSignup(db, input);
    if (v.length) return setErrors(v);
    setBusy(true);
    try {
      const id = await registerSeller(input);
      if (loginRequired) await refreshSession();
      else setSession({ role: "seller", sellerId: id, adminId: "", previewBy: undefined });
      toast("가입했습니다! 서류를 미리 올려 두면 신청할 때 자동으로 체크됩니다.");
      router.push("/my/docs");
    } catch (err) {
      setErrors(errorText(err).split("\n"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="셀러 가입" desc="한 번 가입하면 서울·경기·인천 어느 지점 행사든 같은 계정으로 신청할 수 있어요." />
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="대표자 이름">
              <input className={inputCls} value={f.ownerName} onChange={(e) => set("ownerName", e.target.value)} autoComplete="name" />
            </Field>
            <Field label="상호 (부스 이름)">
              <input className={inputCls} value={f.businessName} onChange={(e) => set("businessName", e.target.value)} />
            </Field>
            <Field label="사업자등록번호" hint="같은 사업자는 한 계정만 가입할 수 있어요.">
              <input
                className={inputCls}
                inputMode="numeric"
                placeholder="123-45-67890"
                value={f.businessNumber}
                onChange={(e) => set("businessNumber", e.target.value)}
                onBlur={(e) => set("businessNumber", formatBusinessNumber(e.target.value))}
              />
            </Field>
            <Field label="휴대폰" hint="확정·반려 알림 문자를 받는 번호입니다.">
              <input
                className={inputCls}
                inputMode="tel"
                placeholder="010-1234-5678"
                autoComplete="tel"
                value={f.phone}
                onChange={(e) => set("phone", e.target.value)}
                onBlur={(e) => set("phone", formatPhone(e.target.value))}
              />
            </Field>
          </div>
          <Field label="주 업종" hint="행사 신청은 이 업종으로만 할 수 있어요. 나중에 바꾸려면 운영팀에 문의해 주세요.">
            <select className={inputCls} value={f.defaultCategoryId} onChange={(e) => set("defaultCategoryId", e.target.value)}>
              <option value="">선택해 주세요</option>
              {zones.map((z) => (
                <optgroup key={z} label={ZONE_LABEL[z]}>
                  {db.categories
                    .filter((c) => c.zone === z)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </Field>
          {cat?.zone === "FOOD_TRUCK" && (
            <Field label="푸드트럭 차량번호 (선택)">
              <input className={inputCls} placeholder="12가 3456" value={f.vehicleNo ?? ""} onChange={(e) => set("vehicleNo", e.target.value)} />
            </Field>
          )}
          <fieldset>
            <legend className="mb-1 text-sm font-semibold text-slate-700">관심 지역 (선택)</legend>
            <div className="flex flex-wrap gap-2">
              {regionOptions(db).map((r) => {
                const on = f.interestRegions?.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set("interestRegions", on ? f.interestRegions!.filter((x) => x !== r) : [...(f.interestRegions ?? []), r])}
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold ${on ? "bg-orange-600 text-white" : "border border-slate-300 bg-white text-slate-600"}`}
                  >
                    {on ? "✓ " : ""}
                    {r}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-xs text-slate-500">고른 지역에 새 행사가 열리면 알려 드려요. 안 고르면 모든 지역 소식을 받습니다.</p>
          </fieldset>
          <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-orange-600" checked={f.agreed} onChange={(e) => set("agreed", e.target.checked)} />
            <span>
              <b>[필수] 개인정보 수집·이용 동의</b>
              <span className="block text-xs text-slate-500">
                수집 항목: 대표자 이름, 상호, 사업자등록번호, 휴대폰, 차량번호, 제출 서류 · 목적: 입점 신청 심사와 행사 안내 연락 · 보관: 탈퇴 후 1년
              </span>
            </span>
          </label>
          <ErrorList errors={errors} />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "가입 중…" : "가입하기"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
