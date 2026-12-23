"use client";

/**
 * 로그인 (Supabase Auth, 이메일 인증번호 방식) — loginRequired 일 때만 사용.
 * 로그인/로그아웃이 바뀌면 DB의 whoami()로 연결된 셀러·운영자를 찾아 화면 세션을 맞춥니다.
 */
import { useSyncExternalStore } from "react";
import { loginRequired, repository, supabaseClient } from "./data";
import type { SupabaseRepository } from "./data/supabase-repository";
import { writeSession } from "./hooks/use-session";

export { loginRequired };

interface AuthState {
  ready: boolean;
  email: string | null;
}

// 서버 렌더와 첫 화면 그리기(hydration)는 항상 이 초기값으로 맞춤
const INITIAL: AuthState = { ready: !loginRequired, email: null };
let state: AuthState = INITIAL;
const listeners = new Set<() => void>();
let started = false;

function set(next: AuthState) {
  state = next;
  listeners.forEach((l) => l());
}

/** 로그인한 사용자에 맞춰 세션(셀러/운영자 id) 갱신 */
async function syncSession(email: string | null) {
  if (!email) {
    writeSession({ role: "visitor", sellerId: "", adminId: "" });
    return;
  }
  const me = await (repository as SupabaseRepository).whoami();
  writeSession({ sellerId: me.sellerId ?? "", adminId: me.adminId ?? "", role: me.adminId ? "admin" : me.sellerId ? "seller" : "visitor" });
}

function start() {
  if (started || !loginRequired || !supabaseClient) return;
  started = true;
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    const email = session?.user.email ?? null;
    // 콜백 안에서 다른 Supabase 호출을 바로 하지 않도록 다음 틱에 실행
    setTimeout(() => {
      syncSession(email)
        .catch(() => undefined)
        .finally(() => set({ ready: true, email }));
    }, 0);
  });
}

function subscribe(cb: () => void) {
  start();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useAuth(): AuthState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );
}

export async function sendLoginCode(email: string) {
  const { error } = await supabaseClient!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  if (error) throw new Error(`인증번호를 보내지 못했습니다: ${error.message}`);
}

/** 인증번호 확인 → 연결된 계정 { sellerId, adminId } */
export async function verifyLoginCode(email: string, code: string) {
  const { error } = await supabaseClient!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
  if (error) throw new Error("인증번호가 맞지 않거나 만료되었습니다. 다시 받아 주세요.");
  const me = await (repository as SupabaseRepository).whoami();
  writeSession({ sellerId: me.sellerId ?? "", adminId: me.adminId ?? "", role: me.adminId ? "admin" : "seller" });
  return me;
}

export async function signOut() {
  await supabaseClient?.auth.signOut();
  writeSession({ role: "visitor", sellerId: "", adminId: "" });
}

/** 가입 직후 세션 갱신 */
export const refreshSession = () => syncSession(state.email);
