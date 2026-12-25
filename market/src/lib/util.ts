/** 기준일 (YYYY-MM-DD). 시연을 위해 NEXT_PUBLIC_DEMO_TODAY로 고정할 수 있습니다 */
export function today(): string {
  const fixed = process.env.NEXT_PUBLIC_DEMO_TODAY;
  if (fixed) return fixed;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const nowIso = () => new Date().toISOString();

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** from → to 날짜 차이(일). to가 더 늦으면 양수 */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

/** 네이버 지도에서 주소 검색 */
export const mapUrl = (address: string) => `https://map.naver.com/p/search/${encodeURIComponent(address)}`;
