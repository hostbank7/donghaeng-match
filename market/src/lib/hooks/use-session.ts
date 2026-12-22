"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * 시연용 세션 (로그인 대체)
 * 실제 서비스에서는 Supabase Auth 등의 사용자 정보로 교체합니다.
 */
export interface Session {
  role: "seller" | "admin";
  sellerId: string;
  /** 운영자 계정 (본사 hq / 지역 담당) */
  adminId: string;
}

const KEY = "market-session";
const DEFAULT: Session = { role: "seller", sellerId: "s5", adminId: "hq" };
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

export function useSession() {
  const session = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const setSession = useCallback((next: Partial<Session>) => {
    window.localStorage.setItem(KEY, JSON.stringify({ ...read(), ...next }));
    listeners.forEach((l) => l());
  }, []);
  return [session, setSession] as const;
}
