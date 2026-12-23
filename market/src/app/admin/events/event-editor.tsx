"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useMemo, useState } from "react";
import { FloorPlan } from "@/components/floor-plan";
import { SAMPLE_PLAN_LABEL } from "@/components/sample-plans";
import { Badge, Button, Card, ErrorList, Field, inputCls, PageHeader, errorText, useToast } from "@/components/ui";
import { activeApplicationForBooth, quotaUsage, ZONE_LABEL } from "@/lib/domain/rules";
import type { Booth, Database, MarketEvent, SampleFloorPlan, ZoneType } from "@/lib/domain/types";
import { deleteEvent, newId, saveEvent, today, uploadFloorPlan, validateEventDraft } from "@/lib/services";
import { routes } from "@/lib/routes";

const SIZE: Record<ZoneType, { w: number; h: number }> = {
  FOOD_TRUCK: { w: 12, h: 14 },
  GENERAL: { w: 9, h: 10 },
};

export function newEventDraft(): MarketEvent {
  return {
    id: newId("e"),
    name: "",
    region: "",
    venue: "",
    address: "",
    startDate: today(),
    endDate: today(),
    startTime: "11:00",
    endTime: "19:00",
    applyDeadline: today(),
    description: "",
    status: "OPEN",
    floorPlan: { sample: "blank" },
    quotas: [
      { categoryId: "c-bunsik", maxTeams: 1 },
      { categoryId: "c-coffee", maxTeams: 2 },
      { categoryId: "c-skewer", maxTeams: 1 },
      { categoryId: "c-craft", maxTeams: 5 },
    ],
    quotaCountMode: "OCCUPIED",
    feeNote: "",
    guide: "▶ 입차: 행사 시작 1시간 전까지\n▶ 도착하면 운영 부스에서 체크인\n▶ 준비물: 테이블·조명·연장선, 쓰레기봉투\n▶ 철수: 종료 후 30분 안에 완료",
    createdAt: new Date().toISOString(),
  };
}

/** 업로드 이미지를 최대 1600px JPEG로 줄임 (저장 용량 절약) */
async function resizeImage(file: File, max = 1600): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("이미지를 읽을 수 없습니다."));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("이미지를 변환할 수 없습니다."))), "image/jpeg", 0.8),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

function nextNumber(booths: Booth[], zone: ZoneType) {
  const prefix = zone === "FOOD_TRUCK" ? "F" : "G";
  const nums = booths
    .filter((b) => b.number.startsWith(`${prefix}-`))
    .map((b) => Number(b.number.slice(2)) || 0);
  return `${prefix}-${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(2, "0")}`;
}

export function EventEditor({ db, initial, initialBooths, isNew }: { db: Database; initial: MarketEvent; initialBooths: Booth[]; isNew: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const scope = useAdmin(db);
  // 지역 운영자가 새 행사를 만들면 담당 지역으로 시작
  const [ev, setEv] = useState<MarketEvent>(() =>
    isNew && !scope.hq && !initial.region && scope.admin?.regions[0] ? { ...initial, region: `${scope.admin.regions[0]} ` } : initial,
  );
  const [booths, setBooths] = useState<Booth[]>(initialBooths);
  const [zone, setZone] = useState<ZoneType>("FOOD_TRUCK");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof MarketEvent>(k: K, v: MarketEvent[K]) => setEv((e) => ({ ...e, [k]: v }));
  const selected = booths.find((b) => b.id === selectedId) ?? null;
  const updateBooth = (id: string, patch: Partial<Booth>) => setBooths((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const usage = useMemo(() => quotaUsage(db, ev), [db, ev]);

  const addBooth = (x: number, y: number) => {
    const size = SIZE[zone];
    const b: Booth = {
      id: newId(`${ev.id}-b`),
      eventId: ev.id,
      number: nextNumber(booths, zone),
      zone,
      x: Math.min(100 - size.w, Math.max(0, x - size.w / 2)),
      y: Math.min(100 - size.h, Math.max(0, y - size.h / 2)),
      ...size,
      hasPower: zone === "FOOD_TRUCK",
      vehicleAccess: zone === "FOOD_TRUCK",
      blocked: false,
      memo: "",
    };
    setBooths((bs) => [...bs, b]);
    setSelectedId(b.id);
  };

  const onSave = async () => {
    const draft = { ...ev, region: ev.region.trim(), name: ev.name.trim() };
    const v = validateEventDraft(db, draft, booths);
    if (!scope.hq && draft.region && !scope.canManageRegion(draft.region))
      v.unshift(`담당 지역(${scope.admin?.regions.join("·")}) 행사만 등록·수정할 수 있습니다. 지역은 '${scope.admin?.regions[0]} ○○구'처럼 적어 주세요.`);
    if (v.length) {
      setErrors(v);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSaving(true);
    try {
      await saveEvent(draft, booths);
      toast(isNew ? "새 행사를 등록했습니다." : "저장했습니다.");
      setErrors([]);
      if (isNew) router.replace(routes.adminEditEvent(draft.id));
    } catch (err) {
      setErrors(errorText(err).split("\n"));
    } finally {
      setSaving(false);
    }
  };

  const occupied = (b: Booth) => activeApplicationForBooth(db, b.id);

  return (
    <div className="space-y-5">
      <Link href="/admin/events" className="text-sm text-slate-500 hover:text-orange-600">← 행사 목록</Link>
      <PageHeader
        title={isNew ? "새 행사 등록" : `행사 편집 — ${initial.name}`}
        desc="기본 정보, 도면과 부스, 업종별 자리 수를 정합니다."
        actions={
          <>
            {!isNew && (
              <>
                <Link href={routes.event(ev.id)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700">
                  셀러 화면 보기
                </Link>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    if (!confirm("행사와 모든 부스·신청 내역을 삭제할까요?")) return;
                    await deleteEvent(ev.id);
                    toast("행사를 삭제했습니다.");
                    router.push("/admin/events");
                  }}
                >
                  삭제
                </Button>
              </>
            )}
            <Button onClick={onSave} disabled={saving}>{saving ? "저장 중…" : "저장"}</Button>
          </>
        }
      />
      <ErrorList errors={errors} />

      {/* 기본 정보 */}
      <Card>
        <h2 className="mb-3 font-bold">1. 기본 정보</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="행사명">
            <input className={inputCls} value={ev.name} onChange={(e) => set("name", e.target.value)} placeholder="예: 송도 센트럴파크 마켓" />
          </Field>
          <Field label="지역" hint="시·도 + 시·군·구 (홈 필터에 사용)">
            <input className={inputCls} value={ev.region} onChange={(e) => set("region", e.target.value)} placeholder="예: 인천 연수구" />
          </Field>
          <Field label="모집 상태">
            <select className={inputCls} value={ev.status} onChange={(e) => set("status", e.target.value as MarketEvent["status"])}>
              <option value="OPEN">모집중 (공개)</option>
              <option value="CLOSED">모집 마감</option>
              <option value="DRAFT">임시저장 (비공개)</option>
              {ev.status === "CANCELLED" && <option value="CANCELLED">행사 취소됨</option>}
            </select>
          </Field>
          <Field label="장소명">
            <input className={inputCls} value={ev.venue} onChange={(e) => set("venue", e.target.value)} />
          </Field>
          <Field label="주소">
            <input className={inputCls} value={ev.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
          <Field label="신청 마감일">
            <input type="date" className={inputCls} value={ev.applyDeadline} onChange={(e) => set("applyDeadline", e.target.value)} />
          </Field>
          <Field label="시작일">
            <input type="date" className={inputCls} value={ev.startDate} onChange={(e) => setEv((x) => ({ ...x, startDate: e.target.value, endDate: x.endDate < e.target.value ? e.target.value : x.endDate }))} />
          </Field>
          <Field label="종료일" hint="여러 날 행사면 마지막 날">
            <input type="date" className={inputCls} value={ev.endDate} onChange={(e) => set("endDate", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="시작 시각">
              <input type="time" className={inputCls} value={ev.startTime} onChange={(e) => set("startTime", e.target.value)} />
            </Field>
            <Field label="종료 시각">
              <input type="time" className={inputCls} value={ev.endTime} onChange={(e) => set("endTime", e.target.value)} />
            </Field>
          </div>
          <Field label="이용료 안내 (결제는 MVP 범위 밖)">
            <input className={inputCls} value={ev.feeNote ?? ""} onChange={(e) => set("feeNote", e.target.value)} placeholder="예: 푸드트럭 5만원 · 일반 3만원" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="설명">
              <textarea className={inputCls} rows={2} value={ev.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="확정 셀러 안내문" hint="입점이 확정된 셀러의 '내 신청' 화면에 보이고, 셀러가 '확인했어요'를 누르면 현장 운영 화면에 표시됩니다.">
              <textarea className={inputCls} rows={4} value={ev.guide ?? ""} onChange={(e) => set("guide", e.target.value)} placeholder="입차 시간, 주차 위치, 준비물, 철수 안내 등" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="참가비 입금 계좌" hint="확정 셀러 화면에 보이고, 셀러가 '입금했어요'를 누르면 신청 관리에서 입금 확인할 수 있어요.">
              <input
                className={inputCls}
                value={ev.payAccount ?? ""}
                onChange={(e) => set("payAccount", e.target.value)}
                placeholder="예: 국민은행 123456-01-123456 (주)마켓메이트"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="당일 현장 연락처" hint="확정 셀러 화면에 '당일 문의'로 보이고 누르면 바로 전화가 걸립니다. 비워 두면 지역 운영자 번호가 보여요.">
              <input
                className={inputCls}
                value={ev.fieldContact ?? ""}
                onChange={(e) => set("fieldContact", e.target.value)}
                placeholder="예: 현장 매니저 김현장 010-1234-5678"
              />
            </Field>
          </div>
        </div>
      </Card>

      {/* 도면 & 부스 */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">2. 도면 & 부스 배치 <span className="text-sm font-normal text-slate-500">({booths.length}개)</span></h2>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select
              className={`${inputCls} !w-auto`}
              value={ev.floorPlan.imageUrl ? "upload" : ev.floorPlan.sample}
              onChange={(e) => {
                if (e.target.value !== "upload") set("floorPlan", { sample: e.target.value as SampleFloorPlan });
              }}
              aria-label="도면"
            >
              {(Object.keys(SAMPLE_PLAN_LABEL) as SampleFloorPlan[]).map((k) => (
                <option key={k} value={k}>샘플: {SAMPLE_PLAN_LABEL[k]}</option>
              ))}
              {ev.floorPlan.imageUrl && <option value="upload">업로드한 도면</option>}
            </select>
            <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
              도면 이미지 업로드
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const url = await uploadFloorPlan(ev.id, await resizeImage(f));
                    set("floorPlan", { ...ev.floorPlan, imageUrl: url });
                    toast("도면을 불러왔습니다. 저장해야 반영됩니다.");
                  } catch (err) {
                    toast(errorText(err), "error");
                  }
                  e.target.value = "";
                }}
              />
            </label>
            {ev.floorPlan.imageUrl && (
              <Button variant="ghost" size="sm" onClick={() => set("floorPlan", { sample: ev.floorPlan.sample })}>이미지 제거</Button>
            )}
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2 text-sm">
          <span className="font-semibold text-slate-600">새 부스 구역:</span>
          {(["FOOD_TRUCK", "GENERAL"] as ZoneType[]).map((z) => (
            <button
              key={z}
              onClick={() => setZone(z)}
              className={`rounded-lg px-3 py-1.5 font-semibold ${zone === z ? (z === "FOOD_TRUCK" ? "bg-orange-500 text-white" : "bg-emerald-600 text-white") : "bg-white text-slate-600"}`}
            >
              {z === "FOOD_TRUCK" ? "🚚 " : "⛺ "}{ZONE_LABEL[z]}
            </button>
          ))}
          <span className="text-xs text-slate-500">도면의 빈 곳을 클릭하면 부스 추가 · 부스를 끌어서 이동 · 클릭하면 편집</span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <FloorPlan
            plan={ev.floorPlan}
            booths={booths}
            selectedId={selectedId}
            onCanvasClick={addBooth}
            onBoothClick={(b) => setSelectedId(b.id)}
            onBoothMove={(id, x, y) => updateBooth(id, { x, y })}
            labelOf={(b) => (b.blocked ? "이용불가" : occupied(b)?.businessName)}
          />

          <div className="rounded-xl border border-slate-200 p-3">
            {selected ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold">부스 편집</p>
                  {occupied(selected) && <Badge tone="indigo">신청 있음: {occupied(selected)!.businessName}</Badge>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="부스 번호">
                    <input className={inputCls} value={selected.number} onChange={(e) => updateBooth(selected.id, { number: e.target.value })} />
                  </Field>
                  <Field label="구역">
                    <select className={inputCls} value={selected.zone} onChange={(e) => updateBooth(selected.id, { zone: e.target.value as ZoneType })}>
                      <option value="FOOD_TRUCK">푸드트럭</option>
                      <option value="GENERAL">일반</option>
                    </select>
                  </Field>
                  <Field label="너비 %">
                    <input type="number" step={0.5} min={3} max={40} className={inputCls} value={selected.w} onChange={(e) => updateBooth(selected.id, { w: Number(e.target.value) })} />
                  </Field>
                  <Field label="높이 %">
                    <input type="number" step={0.5} min={3} max={40} className={inputCls} value={selected.h} onChange={(e) => updateBooth(selected.id, { h: Number(e.target.value) })} />
                  </Field>
                </div>
                <div className="space-y-1.5 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" className="accent-orange-600" checked={selected.hasPower} onChange={(e) => updateBooth(selected.id, { hasPower: e.target.checked })} />⚡ 전기 제공</label>
                  <label className="flex items-center gap-2"><input type="checkbox" className="accent-orange-600" checked={selected.vehicleAccess} onChange={(e) => updateBooth(selected.id, { vehicleAccess: e.target.checked })} />🚚 차량 진입 가능</label>
                  <label className="flex items-center gap-2"><input type="checkbox" className="accent-orange-600" checked={selected.blocked} onChange={(e) => updateBooth(selected.id, { blocked: e.target.checked })} />🚫 이용 불가로 막기</label>
                </div>
                <Field label="메모 (전기/차량 진입 등)">
                  <textarea className={inputCls} rows={2} value={selected.memo ?? ""} onChange={(e) => updateBooth(selected.id, { memo: e.target.value })} />
                </Field>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const copy = { ...selected, id: newId(`${ev.id}-b`), number: nextNumber(booths, selected.zone), x: Math.min(100 - selected.w, selected.x + selected.w + 1) };
                      setBooths((bs) => [...bs, copy]);
                      setSelectedId(copy.id);
                    }}
                  >
                    옆에 복제
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={!!occupied(selected)}
                    title={occupied(selected) ? "신청이 있는 부스는 삭제할 수 없습니다" : ""}
                    onClick={() => {
                      setBooths((bs) => bs.filter((b) => b.id !== selected.id));
                      setSelectedId(null);
                    }}
                  >
                    삭제
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}>닫기</Button>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-500">
                <p className="font-semibold text-slate-700">부스를 선택하세요</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs">
                  <li>빈 곳 클릭 → 선택한 구역으로 부스 추가</li>
                  <li>부스 드래그 → 위치 이동</li>
                  <li>부스 클릭 → 번호·구역·옵션·메모 편집</li>
                  <li>주황 = 푸드트럭 존, 초록 = 일반 존</li>
                </ul>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-orange-50 p-2"><b className="text-base">{booths.filter((b) => b.zone === "FOOD_TRUCK").length}</b><br />푸드트럭</div>
                  <div className="rounded-lg bg-emerald-50 p-2"><b className="text-base">{booths.filter((b) => b.zone === "GENERAL").length}</b><br />일반</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* 업종 쿼터 */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">3. 업종별 자리 수 (같은 업종 최대 몇 팀)</h2>
          <label className="flex items-center gap-2 text-sm">
            자리 계산 기준
            <select className={`${inputCls} !w-auto`} value={ev.quotaCountMode} onChange={(e) => set("quotaCountMode", e.target.value as MarketEvent["quotaCountMode"])}>
              <option value="OCCUPIED">신청 대기 + 확정 (점유 기준)</option>
              <option value="APPROVED">입점 확정만</option>
            </select>
          </label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {db.categories.map((c) => {
            const q = ev.quotas.find((x) => x.categoryId === c.id);
            const u = usage.find((x) => x.categoryId === c.id);
            return (
              <div key={c.id} className={`flex items-center gap-3 rounded-xl border p-3 ${q ? "border-orange-200 bg-orange-50/50" : "border-slate-200"}`}>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-orange-600"
                  checked={!!q}
                  aria-label={`${c.name} 모집`}
                  onChange={(e) =>
                    set("quotas", e.target.checked ? [...ev.quotas, { categoryId: c.id, maxTeams: 1 }] : ev.quotas.filter((x) => x.categoryId !== c.id))
                  }
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.emoji} {c.name}</p>
                  <p className="text-xs text-slate-500">
                    {c.zone === "FOOD_TRUCK" ? "푸드트럭 존" : "일반 존"}
                    {u && ` · 사용 ${u.used}/${u.maxTeams}`}
                    {u?.soldOut && <span className="font-bold text-rose-600"> 마감</span>}
                  </p>
                </div>
                {q && (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={1}
                      max={50}
                      className={`${inputCls} !w-16 text-center`}
                      value={q.maxTeams}
                      aria-label={`${c.name} 최대 팀 수`}
                      onChange={(e) => set("quotas", ev.quotas.map((x) => (x.categoryId === c.id ? { ...x, maxTeams: Number(e.target.value) } : x)))}
                    />
                    <span className="text-xs text-slate-500">팀</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex justify-end">
        <Button onClick={onSave} disabled={saving}>{saving ? "저장 중…" : isNew ? "행사 등록" : "변경사항 저장"}</Button>
      </div>
    </div>
  );
}
