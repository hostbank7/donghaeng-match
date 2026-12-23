"use client";

import { useCallback, useSyncExternalStore } from "react";
import { loginRequired } from "../data";

/**
 * 시연용 세션 (로그인 대체)
 * 실제 서비스에서는 Supabase Auth 등의 사용자 정보로 교체합니다.
 */
export interface Session {
  /** visitor: 로그인 전 방문객 */
  role: "visitor" | "seller" | "admin";
  sellerId: string;
  /** 운영자 계정 (본사 hq / 지역 담당) */
  adminId: string;
}

const KEY = "market-session";
// 처음에는 누구나 방문객 (시연 모드도 '체험하기'를 눌러야 셀러·운영자가 됨)
const DEFAULT: Session = { role: "visitor", sellerId: "", adminId: "" };
void loginRequired;
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Session = DEFAULT;

function read(): Session {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT;
    } catch {
      cached = DEFAULT;
    }
  }
  return cached;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** 세션 바꾸기 (훅 밖에서도: 로그인 연동 등) */
export function writeSession(next: Partial<Session>) {
  window.localStorage.setItem(KEY, JSON.stringify({ ...read(), ...next }));
  listeners.forEach((l) => l());
}

export function useSession() {
  const session = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const setSession = useCallback((next: Partial<Session>) => writeSession(next), []);
  return [session, setSession] as const;
}

/** 시연 모드 체험 계정 (셀러: 세진 레모네이드, 운영자: 본사) */
export const DEMO_SELLER_ID = "s9";
export const enterAsSeller = (sellerId = DEMO_SELLER_ID) => writeSession({ role: "seller", sellerId, adminId: "" });
export const enterAsAdmin = (adminId = "hq") => writeSession({ role: "admin", adminId, sellerId: "" });
export const leaveSession = () => writeSession({ role: "visitor", sellerId: "", adminId: "" });
