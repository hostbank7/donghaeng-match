"use client";

import Link from "next/link";
import { useState } from "react";
import { NeedSeller } from "@/components/need-account";
import { Button, Card, ErrorList, Field, inputCls, Loading, PageHeader, errorText, useToast } from "@/components/ui";
import { formatPhone } from "@/lib/domain/account";
import { ZONE_LABEL } from "@/lib/domain/rules";
import { validateSellerProfile, type SellerProfileInput } from "@/lib/domain/seller-self";
import type { Database, Seller } from "@/lib/domain/types";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { updateSellerProfile } from "@/lib/services";

export default function ProfilePage() {
  const db = useDb();
  const [session] = useSession();
  if (!db) return <Loading />;
  const seller = db.sellers.find((s) => s.id === session.sellerId);
  if (!seller) return <NeedSeller />;
  // key: 다른 셀러로 바뀌면 입력칸을 새로
  return <ProfileForm key={seller.id} db={db} seller={seller} />;
}

function ProfileForm({ db, seller }: { db: Database; seller: Seller }) {
  const toast = useToast();
  const [f, setF] = useState<SellerProfileInput>({
    ownerName: seller.ownerName,
    businessName: seller.businessName,
    phone: seller.phone,
    vehicleNo: seller.vehicleNo ?? "",
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof SellerProfileInput>(k: K, v: SellerProfileInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const cat = db.categories.find((c) => c.id === seller.defaultCategoryId);
  const changed =
    f.ownerName !== seller.ownerName ||
    f.businessName !== seller.businessName ||
    f.phone !== seller.phone ||
    (f.vehicleNo ?? "") !== (seller.vehicleNo ?? "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validateSellerProfile(db, f, seller.id);
    if (v.length) return setErrors(v);
    setBusy(true);
    try {
      await updateSellerProfile(seller.id, { ...f, vehicleNo: cat?.zone === "FOOD_TRUCK" ? f.vehicleNo : "" });
      setErrors([]);
      toast("내 정보를 저장했습니다. 앞으로 알림 문자는 새 번호로 갑니다.");
    } catch (err) {
      setErrors(errorText(err).split("\n"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="내 정보 수정" desc="연락처가 바뀌면 여기서 고쳐 주세요. 확정·반려 알림 문자는 이 번호로 갑니다." />
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="대표자 이름">
              <input className={inputCls} value={f.ownerName} onChange={(e) => set("ownerName", e.target.value)} autoComplete="name" />
            </Field>
            <Field label="상호 (부스 이름)" hint="앞으로 내는 신청서에 이 이름이 들어가요.">
              <input className={inputCls} value={f.businessName} onChange={(e) => set("businessName", e.target.value)} />
            </Field>
            <Field label="휴대폰">
              <input
                className={inputCls}
                inputMode="tel"
                autoComplete="tel"
                value={f.phone}
                onChange={(e) => set("phone", e.target.value)}
                onBlur={(e) => set("phone", formatPhone(e.target.value))}
              />
            </Field>
            <Field label="사업자등록번호" hint="바꾸려면 운영팀에 문의해 주세요.">
              <input className={inputCls} value={seller.businessNumber} disabled />
            </Field>
          </div>
          <Field label="신청 업종" hint="가입할 때 고른 업종으로만 신청할 수 있어요. 업종이 바뀌었다면 운영팀에 문의해 주세요.">
            <input className={inputCls} value={cat ? `${cat.emoji} ${cat.name} · ${ZONE_LABEL[cat.zone]}` : "미지정"} disabled />
          </Field>
          {cat?.zone === "FOOD_TRUCK" && (
            <Field label="푸드트럭 차량번호 (선택)">
              <input className={inputCls} placeholder="12가 3456" value={f.vehicleNo ?? ""} onChange={(e) => set("vehicleNo", e.target.value)} />
            </Field>
          )}
          <ErrorList errors={errors} />
          <Button type="submit" className="w-full" disabled={busy || !changed}>
            {busy ? "저장 중…" : changed ? "저장하기" : "바뀐 내용이 없어요"}
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-slate-500">
        관심 지역은{" "}
        <Link href="/my" className="font-semibold text-orange-700 underline">
          내 신청
        </Link>
        에서, 서류는{" "}
        <Link href="/my/docs" className="font-semibold text-orange-700 underline">
          내 서류
        </Link>
        에서 바꿀 수 있어요.
      </p>
    </div>
  );
}
