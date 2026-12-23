"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, Field, inputCls, Loading, PageHeader, useToast } from "@/components/ui";
import { boothSummary, buildRecruitMessage, formatEventPeriod, openCategories, soldOutCategories } from "@/lib/domain/rules";
import { useDb } from "@/lib/hooks/use-db";
import { useAdmin } from "@/lib/hooks/use-admin";

export function RecruitGenerator() {
  const db = useDb();
  const scope = useAdmin(db);
  const params = useSearchParams();
  const toast = useToast();
  const [eventId, setEventId] = useState(params.get("event") ?? "");
  const [tone, setTone] = useState<"kakao" | "sms">("kakao");
  const [includeBoothNumbers, setIncludeBoothNumbers] = useState(true);
  const [contact, setContact] = useState("마켓메이트 운영팀 010-1234-5678");
  const [extra, setExtra] = useState("");
  const [edited, setEdited] = useState<string | null>(null);

  if (!db) return <Loading />;
  const candidates = scope.events
    .filter((e) => e.status === "OPEN")
    .map((e) => ({ e, s: boothSummary(db, e.id).all }))
    .sort((a, b) => b.s.available - a.s.available);
  const event = scope.events.find((e) => e.id === eventId) ?? candidates.find((c) => c.s.available > 0)?.e;
  const generated = event ? buildRecruitMessage(db, event, { tone, includeBoothNumbers, contact, extra }) : "";
  const text = edited ?? generated;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast("안내 문구를 복사했습니다. 알림톡/문자에 붙여 넣으세요.");
    } catch {
      toast("복사에 실패했습니다. 직접 선택해 복사해 주세요.", "error");
    }
  };

  const reset = () => setEdited(null);

  return (
    <div>
      <PageHeader title="공석 모집 안내 생성기" desc="잔여 부스와 마감되지 않은 업종을 기준으로 알림톡/문자 문구를 자동으로 만듭니다." />
      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <div className="space-y-3">
          {candidates.map(({ e, s }) => (
            <button
              key={e.id}
              onClick={() => {
                setEventId(e.id);
                reset();
              }}
              className={`block w-full rounded-2xl border bg-white p-4 text-left shadow-sm transition ${
                event?.id === e.id ? "border-orange-500 ring-2 ring-orange-200" : "border-slate-200 hover:border-orange-300"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold leading-snug">{e.name}</p>
                <Badge tone={s.available ? "green" : "slate"}>잔여 {s.available}</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">{formatEventPeriod(e)}</p>
              <p className="mt-2 text-xs text-slate-600">
                모집 가능 업종 {openCategories(db, e).length}개 · 마감 {soldOutCategories(db, e).length}개
              </p>
            </button>
          ))}
        </div>

        {event ? (
          <Card>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field group label="발송 채널">
                <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                  {(["kakao", "sms"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        setTone(t);
                        reset();
                      }}
                      className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${tone === t ? "bg-white shadow" : "text-slate-500"}`}
                    >
                      {t === "kakao" ? "알림톡 (상세)" : "문자 (짧게)"}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="문의처">
                <input className={inputCls} value={contact} onChange={(e) => { setContact(e.target.value); reset(); }} />
              </Field>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-orange-600" checked={includeBoothNumbers} onChange={(e) => { setIncludeBoothNumbers(e.target.checked); reset(); }} />
              부스 번호까지 안내
            </label>
            <div className="mt-3">
              <Field label="추가 문구 (선택)">
                <input className={inputCls} placeholder="예: 선착순 마감, 이용료 50% 할인" value={extra} onChange={(e) => { setExtra(e.target.value); reset(); }} />
              </Field>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex items-center justify-between">
                <p className="text-sm font-semibold">미리보기 {edited !== null && <span className="text-xs font-normal text-orange-600">(직접 수정됨)</span>}</p>
                <span className="text-xs text-slate-400">{text.length}자{tone === "sms" && text.length > 90 ? " · LMS" : ""}</span>
              </div>
              <textarea
                className={`${inputCls} min-h-[320px] font-mono text-[13px] leading-relaxed`}
                value={text}
                onChange={(e) => setEdited(e.target.value)}
              />
            </div>
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              {edited !== null && <Button variant="secondary" onClick={reset}>자동 문구로 되돌리기</Button>}
              <Button onClick={copy}>📋 원클릭 복사</Button>
            </div>
          </Card>
        ) : (
          <Card>모집 중인 행사가 없습니다.</Card>
        )}
      </div>
    </div>
  );
}
