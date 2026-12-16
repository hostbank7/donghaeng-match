"use client";

import { useRef } from "react";
import type { Booth, BoothState, FloorPlan as FloorPlanData } from "@/lib/domain/types";
import { SamplePlan } from "./sample-plans";

export const STATE_STYLE: Record<BoothState, string> = {
  AVAILABLE: "bg-emerald-500 text-white border-emerald-700 hover:bg-emerald-600",
  PENDING: "bg-amber-400 text-amber-950 border-amber-600",
  CONFIRMED: "bg-indigo-500 text-white border-indigo-700",
  UNAVAILABLE: "bg-slate-400/80 text-white border-slate-500 [background-image:repeating-linear-gradient(45deg,transparent_0_4px,rgba(255,255,255,.25)_4px_8px)]",
};

const ZONE_STYLE = {
  FOOD_TRUCK: "bg-orange-500/90 text-white border-orange-700",
  GENERAL: "bg-emerald-600/90 text-white border-emerald-800",
};

interface Props {
  plan: FloorPlanData;
  booths: Booth[];
  /** 신청 화면: 부스 상태별 색상. 없으면 구역 색상(에디터) */
  stateOf?: (b: Booth) => BoothState;
  selectedId?: string | null;
  onBoothClick?: (b: Booth) => void;
  /** 부스에 표시할 추가 라벨 (예: 상호명) */
  labelOf?: (b: Booth) => string | undefined;
  /** 부스가 비활성(클릭 불가)인지 */
  isDisabled?: (b: Booth) => boolean;
  /** 에디터 모드: 빈 곳 클릭 시 좌표(%) */
  onCanvasClick?: (x: number, y: number) => void;
  /** 에디터 모드: 드래그로 이동 */
  onBoothMove?: (id: string, x: number, y: number) => void;
  className?: string;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round = (v: number) => Math.round(v * 10) / 10;

export function FloorPlan({
  plan,
  booths,
  stateOf,
  selectedId,
  onBoothClick,
  labelOf,
  isDisabled,
  onCanvasClick,
  onBoothMove,
  className = "",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);

  const toPercent = (clientX: number, clientY: number) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 };
  };

  return (
    <div className={`overflow-x-auto rounded-xl border border-slate-200 bg-white ${className}`}>
      <div
        ref={ref}
        className={`relative aspect-[16/10] w-full min-w-[560px] select-none ${onCanvasClick ? "cursor-crosshair" : ""}`}
        onClick={(e) => {
          if (!onCanvasClick || e.target !== e.currentTarget) return;
          const p = toPercent(e.clientX, e.clientY);
          onCanvasClick(round(p.x), round(p.y));
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !onBoothMove) return;
          const booth = booths.find((b) => b.id === d.id);
          if (!booth) return;
          const p = toPercent(e.clientX, e.clientY);
          d.moved = true;
          onBoothMove(d.id, round(clamp(p.x - d.dx, 0, 100 - booth.w)), round(clamp(p.y - d.dy, 0, 100 - booth.h)));
        }}
        onPointerUp={() => {
          setTimeout(() => (drag.current = null), 0);
        }}
      >
        {plan.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={plan.imageUrl} alt="행사장 도면" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
        ) : (
          <div className="pointer-events-none absolute inset-0">
            <SamplePlan kind={plan.sample} />
          </div>
        )}

        {booths.map((b) => {
          const state = stateOf?.(b);
          const color = state ? STATE_STYLE[state] : ZONE_STYLE[b.zone];
          const disabled = isDisabled?.(b) ?? false;
          const selected = b.id === selectedId;
          const label = labelOf?.(b);
          return (
            <button
              key={b.id}
              type="button"
              title={`${b.number}${b.memo ? ` · ${b.memo}` : ""}`}
              aria-label={`${b.number} 부스${state ? ` ${state}` : ""}`}
              aria-pressed={selected}
              disabled={disabled && !onBoothMove}
              onPointerDown={(e) => {
                if (!onBoothMove) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                const p = toPercent(e.clientX, e.clientY);
                drag.current = { id: b.id, dx: p.x - b.x, dy: p.y - b.y, moved: false };
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (drag.current?.moved) return;
                onBoothClick?.(b);
              }}
              style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`, touchAction: onBoothMove ? "none" : undefined }}
              className={`absolute flex flex-col items-center justify-center overflow-hidden rounded-md border text-[11px] font-bold leading-tight shadow-sm transition ${color} ${
                selected ? "z-10 scale-110 ring-4 ring-slate-900/80 ring-offset-1" : ""
              } ${disabled && !onBoothMove ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${onBoothMove ? "cursor-move" : ""}`}
            >
              <span>{b.number}</span>
              {label && <span className="mt-0.5 max-w-full truncate px-0.5 text-[9px] font-medium opacity-90">{label}</span>}
              <span className="pointer-events-none absolute right-0.5 top-0.5 flex gap-px text-[8px]">
                {b.hasPower && <span title="전기">⚡</span>}
                {b.vehicleAccess && <span title="차량 진입">🚚</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function BoothLegend() {
  const items: [BoothState, string][] = [
    ["AVAILABLE", "신청 가능"],
    ["PENDING", "대기 중"],
    ["CONFIRMED", "입점 확정"],
    ["UNAVAILABLE", "이용 불가"],
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
      {items.map(([s, label]) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className={`inline-block h-3 w-4 rounded border ${STATE_STYLE[s]}`} />
          {label}
        </span>
      ))}
      <span>⚡ 전기 · 🚚 차량 진입</span>
    </div>
  );
}
