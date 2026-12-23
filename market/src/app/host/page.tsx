"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Card, ErrorList, Field, inputCls, PageHeader, errorText } from "@/components/ui";
import { formatPhone } from "@/lib/domain/account";
import {
  INQUIRY_KIND_LABEL,
  INQUIRY_REGIONS,
  VISITOR_SCALE,
  validateInquiry,
  type HostInquiryInput,
} from "@/lib/domain/inquiry";
import { OPS_CONTACT } from "@/lib/domain/notify";
import type { InquiryKind } from "@/lib/domain/types";
import { submitHostInquiry } from "@/lib/services";

const EMPTY: HostInquiryInput = {
  orgName: "",
  contactName: "",
  phone: "",
  email: "",
  regionKey: "",
  regionDetail: "",
  venue: "",
  preferredDate: "",
  scale: "",
  kind: "UNSURE",
  message: "",
  agreed: false,
};

const KINDS: [InquiryKind, string, string][] = [
  ["FLEA", "🛍", "핸드메이드·리빙·잡화 부스"],
  ["FOOD_TRUCK", "🚚", "푸드트럭·음료"],
  ["BOTH", "🎪", "둘 다 함께"],
  ["UNSURE", "💬", "상담 후 결정"],
];

/** 행사 개최 문의: 지자체·상가·아파트·기업 등 누구나 (로그인 없이) */
export default function HostInquiryPage() {
  const [f, setF] = useState<HostInquiryInput>(EMPTY);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ id: string; region: string } | null>(null);
  const set = <K extends keyof HostInquiryInput>(k: K, v: HostInquiryInput[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validateInquiry(f);
    if (v.length) return setErrors(v);
    setBusy(true);
    try {
      const id = await submitHostInquiry(f);
      setDone({ id, region: f.regionKey });
      setF(EMPTY);
      setErrors([]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrors(errorText(err).split("\n"));
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <Card className="mx-auto max-w-lg py-10 text-center">
        <p className="text-4xl">📮</p>
        <p className="mt-2 text-lg font-extrabold">문의가 접수되었어요</p>
        <p className="mt-2 text-sm text-slate-600">
          {done.region === "그 외" ? "본사 운영팀" : `${done.region} 지역 운영자`}가 내용을 확인하고 남겨 주신 연락처로 2~3일 안에 연락드립니다.
        </p>
        <p className="mt-1 text-xs text-slate-400">접수 번호 {done.id}</p>
        <p className="mt-3 text-xs text-slate-500">급하시면 {OPS_CONTACT}로 전화 주세요.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white">
            홈으로
          </Link>
          <button onClick={() => setDone(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
            다른 문의 하기
          </button>
        </div>
      </Card>
    );

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="행사 개최 문의"
        desc="우리 동네·상가·아파트·회사에서 프리마켓이나 푸드트럭 행사를 열고 싶으신가요? 남겨 주시면 해당 지역 운영자가 연락드립니다."
      />
      <ol className="mb-4 grid grid-cols-3 gap-2 text-center text-xs font-semibold text-slate-700">
        {[
          ["1", "문의 남기기", "1~2분"],
          ["2", "운영자 상담", "2~3일 안에 연락"],
          ["3", "행사 개최", "셀러 모집·현장 운영"],
        ].map(([n, t, d]) => (
          <li key={n} className="rounded-xl border border-orange-100 bg-orange-50 px-2 py-2.5">
            <span className="mx-auto mb-1 grid h-5 w-5 place-items-center rounded-full bg-orange-600 text-[11px] font-extrabold text-white">{n}</span>
            {t}
            <span className="block font-normal text-slate-500">{d}</span>
          </li>
        ))}
      </ol>
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <section className="space-y-3">
            <h2 className="text-sm font-extrabold text-slate-800">누가 문의하시나요?</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="기관·단체·회사 이름" hint="개인이면 이름을 적어 주세요.">
                <input className={inputCls} placeholder="예: ○○동 상인회" value={f.orgName} onChange={(e) => set("orgName", e.target.value)} />
              </Field>
              <Field label="담당자 이름">
                <input className={inputCls} autoComplete="name" value={f.contactName} onChange={(e) => set("contactName", e.target.value)} />
              </Field>
              <Field label="연락처">
                <input
                  className={inputCls}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="010-1234-5678"
                  value={f.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  onBlur={(e) => set("phone", formatPhone(e.target.value))}
                />
              </Field>
              <Field label="이메일 (선택)">
                <input className={inputCls} type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-extrabold text-slate-800">어디서, 언제 열고 싶으세요?</h2>
            <fieldset>
              <legend className="mb-1 text-sm font-semibold text-slate-700">지역</legend>
              <div className="flex flex-wrap gap-2">
                {INQUIRY_REGIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={f.regionKey === r}
                    onClick={() => set("regionKey", r)}
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold ${f.regionKey === r ? "bg-orange-600 text-white" : "border border-slate-300 bg-white text-slate-600"}`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="시·구 (자세한 지역)">
                <input className={inputCls} placeholder="예: 수원시 팔달구" value={f.regionDetail} onChange={(e) => set("regionDetail", e.target.value)} />
              </Field>
              <Field label="장소 (선택)">
                <input className={inputCls} placeholder="예: 단지 내 중앙광장" value={f.venue} onChange={(e) => set("venue", e.target.value)} />
              </Field>
              <Field label="희망 날짜 (선택)" hint="미정이면 비워 두세요.">
                <input className={inputCls} type="date" value={f.preferredDate} onChange={(e) => set("preferredDate", e.target.value)} />
              </Field>
              <Field label="예상 방문객 (선택)">
                <select className={inputCls} value={f.scale} onChange={(e) => set("scale", e.target.value)}>
                  <option value="">선택 안 함</option>
                  {VISITOR_SCALE.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-extrabold text-slate-800">어떤 행사를 원하세요?</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {KINDS.map(([k, emoji, d]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={f.kind === k}
                  onClick={() => set("kind", k)}
                  className={`rounded-xl border p-3 text-left text-sm ${f.kind === k ? "border-orange-500 bg-orange-50 ring-2 ring-orange-200" : "border-slate-200 bg-white"}`}
                >
                  <span className="text-xl">{emoji}</span>
                  <span className="block font-bold">{INQUIRY_KIND_LABEL[k]}</span>
                  <span className="block text-xs text-slate-500">{d}</span>
                </button>
              ))}
            </div>
            <Field label="문의 내용" hint="행사 목적, 원하는 부스 수, 전기·주차 여건, 궁금한 점 등을 자유롭게 적어 주세요.">
              <textarea className={`${inputCls} min-h-32`} maxLength={2000} value={f.message} onChange={(e) => set("message", e.target.value)} />
            </Field>
          </section>

          <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-orange-600" checked={f.agreed} onChange={(e) => set("agreed", e.target.checked)} />
            <span>
              <b>[필수] 개인정보 수집·이용 동의</b>
              <span className="block text-xs text-slate-500">
                수집 항목: 기관명, 담당자 이름, 연락처, 이메일 · 목적: 행사 개최 상담 연락 · 보관: 상담 종료 후 1년
              </span>
            </span>
          </label>
          <ErrorList errors={errors} />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "보내는 중…" : "문의 보내기"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
