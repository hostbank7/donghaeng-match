import type { SampleFloorPlan } from "@/lib/domain/types";

/**
 * 기본 샘플 도면 (SVG). viewBox 160x100 = 도면 좌표 % × (1.6, 1)
 * 부스 좌표(%)와 같은 비율로 늘어나도록 preserveAspectRatio="none"을 사용합니다.
 */
export const SAMPLE_PLAN_LABEL: Record<SampleFloorPlan, string> = {
  waterfront: "해안 산책로형",
  park: "공원 잔디광장형",
  apartment: "주차장형",
  street: "거리형(보행로)",
  blank: "빈 격자",
};

const Text = ({ x, y, children, size = 3, fill = "#64748b", anchor = "middle" }: {
  x: number;
  y: number;
  children: React.ReactNode;
  size?: number;
  fill?: string;
  anchor?: "start" | "middle" | "end";
}) => (
  <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor} fontWeight={600} style={{ letterSpacing: 0.2 }}>
    {children}
  </text>
);

function Grid() {
  return (
    <>
      <defs>
        <pattern id="grid" width="8" height="5" patternUnits="userSpaceOnUse">
          <path d="M 8 0 L 0 0 0 5" fill="none" stroke="#e2e8f0" strokeWidth="0.25" />
        </pattern>
      </defs>
      <rect width="160" height="100" fill="#f8fafc" />
      <rect width="160" height="100" fill="url(#grid)" />
    </>
  );
}

function Waterfront() {
  return (
    <>
      <rect width="160" height="100" fill="#f6efe3" />
      <rect y="0" width="160" height="7" fill="#cbd5e1" />
      <line x1="0" y1="3.5" x2="160" y2="3.5" stroke="#fff" strokeWidth="0.4" strokeDasharray="4 3" />
      <Text x={80} y={5}>차량 진입로</Text>
      <rect x="6" y="9" width="148" height="21" rx="1.5" fill="#fff7ed" stroke="#fb923c" strokeWidth="0.35" strokeDasharray="1.5 1" />
      <Text x={8} y={32.5} size={2.6} fill="#c2410c" anchor="start">푸드트럭 존</Text>
      <rect x="12" y="40" width="128" height="35" rx="1.5" fill="#f0fdf4" stroke="#4ade80" strokeWidth="0.35" strokeDasharray="1.5 1" />
      <Text x={14} y={77.5} size={2.6} fill="#15803d" anchor="start">일반 부스 존</Text>
      <rect x="143" y="44" width="14" height="26" rx="1" fill="#e0e7ff" />
      <Text x={150} y={58}>무대</Text>
      <rect x="0" y="40" width="9" height="12" rx="1" fill="#e2e8f0" />
      <Text x={4.5} y={47} size={2.4}>화장실</Text>
      <rect y="80" width="160" height="20" fill="#7dd3fc" />
      <path d="M0 84 Q 10 82 20 84 T 40 84 T 60 84 T 80 84 T 100 84 T 120 84 T 140 84 T 160 84" fill="none" stroke="#e0f2fe" strokeWidth="0.6" />
      <path d="M0 90 Q 10 88 20 90 T 40 90 T 60 90 T 80 90 T 100 90 T 120 90 T 140 90 T 160 90" fill="none" stroke="#e0f2fe" strokeWidth="0.6" />
      <Text x={80} y={96} fill="#0369a1">물가 산책로</Text>
    </>
  );
}

function Park() {
  return (
    <>
      <rect width="160" height="100" fill="#dcfce7" />
      <rect x="0" y="0" width="30" height="100" fill="#e7e5e4" />
      <Text x={14} y={97} size={2.6}>공원 순환도로</Text>
      <rect x="2" y="5" width="25" height="88" rx="1.5" fill="#fff7ed" stroke="#fb923c" strokeWidth="0.35" strokeDasharray="1.5 1" />
      <Text x={14.5} y={4} size={2.6} fill="#c2410c">푸드트럭 존</Text>
      <rect x="38" y="13" width="84" height="70" rx="2" fill="#f0fdf4" stroke="#4ade80" strokeWidth="0.35" strokeDasharray="1.5 1" />
      <Text x={80} y={11} size={2.6} fill="#15803d">잔디광장 · 일반 부스 존</Text>
      <ellipse cx="144" cy="62" rx="14" ry="22" fill="#7dd3fc" />
      <Text x={144} y={63} fill="#0369a1">호수</Text>
      <circle cx="144" cy="20" r="6" fill="#16a34a" />
      <polygon points="144,10 139,22 149,22" fill="#15803d" />
      <Text x={144} y={32} size={2.4}>포토존</Text>
      <rect x="40" y="88" width="80" height="8" rx="1" fill="#e0e7ff" />
      <Text x={80} y={93.5}>메인 무대</Text>
    </>
  );
}

function Apartment() {
  const lines = Array.from({ length: 17 }, (_, i) => 6 + i * 9);
  return (
    <>
      <rect width="160" height="100" fill="#e5e7eb" />
      {lines.map((x) => (
        <line key={x} x1={x} y1="30" x2={x} y2="38" stroke="#fff" strokeWidth="0.4" />
      ))}
      <rect x="8" y="7" width="140" height="21" rx="1.5" fill="#fff7ed" stroke="#fb923c" strokeWidth="0.35" strokeDasharray="1.5 1" />
      <Text x={10} y={5.5} size={2.6} fill="#c2410c" anchor="start">푸드트럭 존 (지상 주차장 1열)</Text>
      <rect x="0" y="39" width="160" height="5" fill="#d1d5db" />
      <Text x={80} y={42.5} size={2.4}>주차장 차로 — 행사 중 차량 통제</Text>
      <rect x="9" y="46" width="135" height="37" rx="1.5" fill="#f0fdf4" stroke="#4ade80" strokeWidth="0.35" strokeDasharray="1.5 1" />
      <Text x={11} y={86} size={2.6} fill="#15803d" anchor="start">일반 부스 존</Text>
      <rect x="146" y="50" width="13" height="40" rx="1" fill="#cbd5e1" />
      <Text x={152.5} y={70} size={2.4}>건물</Text>
      <rect x="0" y="90" width="60" height="10" fill="#94a3b8" />
      <Text x={30} y={96} fill="#f8fafc">정문 · 보행 출입구</Text>
    </>
  );
}

function Street() {
  return (
    <>
      <rect width="160" height="100" fill="#eef2e6" />
      <rect x="0" y="0" width="122" height="14" fill="#d9e4cc" />
      <rect x="0" y="86" width="122" height="14" fill="#d9e4cc" />
      <Text x={61} y={8.5} size={2.6} fill="#4d7c0f">녹지 · 산책로</Text>
      <Text x={61} y={94.5} size={2.6} fill="#4d7c0f">녹지 · 산책로</Text>
      <rect x="2" y="16" width="118" height="68" rx="1.5" fill="#f0fdf4" stroke="#4ade80" strokeWidth="0.35" strokeDasharray="1.5 1" />
      <rect x="2" y="38" width="118" height="24" fill="#e7e5e4" />
      <line x1="4" y1="50" x2="118" y2="50" stroke="#fff" strokeWidth="0.5" strokeDasharray="3 2" />
      <Text x={61} y={51.5}>보행로 — 손님 동선 (차량 통제)</Text>
      <Text x={4} y={20} size={2.6} fill="#15803d" anchor="start">일반 부스 존</Text>
      <rect x="124" y="0" width="36" height="100" fill="#cbd5e1" />
      <rect x="126" y="8" width="32" height="84" rx="1.5" fill="#fff7ed" stroke="#fb923c" strokeWidth="0.35" strokeDasharray="1.5 1" />
      <Text x={142} y={5.5} size={2.6} fill="#c2410c">푸드트럭 존</Text>
      <Text x={142} y={97} size={2.4}>차량 진입</Text>
    </>
  );
}

export function SamplePlan({ kind }: { kind: SampleFloorPlan }) {
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
      {kind === "waterfront" && <Waterfront />}
      {kind === "park" && <Park />}
      {kind === "apartment" && <Apartment />}
      {kind === "street" && <Street />}
      {kind === "blank" && <Grid />}
    </svg>
  );
}
