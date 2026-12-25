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
  /** 운영자가 '셀러 화면 보기'로 들어왔을 때 돌아갈 운영자 계정 */
  previewBy?: string;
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

/** 계정 전환 (시연 모드: 로그인 대신) */
export const enterAsSeller = (sellerId: string, previewBy?: string) => writeSession({ role: "seller", sellerId, adminId: "", previewBy });
export const enterAsAdmin = (adminId = "hq") => writeSession({ role: "admin", adminId, sellerId: "", previewBy: undefined });
export const leaveSession = () => writeSession({ role: "visitor", sellerId: "", adminId: "", previewBy: undefined });
