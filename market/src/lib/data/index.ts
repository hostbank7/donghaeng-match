import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { LocalStorageRepository } from "./local-repository";
import type { Repository } from "./repository";
import { SupabaseRepository } from "./supabase-repository";

/**
 * 앱 전체에서 쓰는 저장소 인스턴스.
 * NEXT_PUBLIC_SUPABASE_URL 과 키(NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 또는 NEXT_PUBLIC_SUPABASE_ANON_KEY)가
 * 있으면 Supabase, 없으면 브라우저 localStorage를 씁니다.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Supabase 클라이언트 (로컬 저장소 모드면 null) */
export const supabaseClient: SupabaseClient | null = url && key ? createClient(url, key) : null;

/**
 * 로그인 모드: Supabase 연결 + NEXT_PUBLIC_REQUIRE_LOGIN=1 일 때.
 * 이때는 시연 계정 선택 대신 이메일 인증번호로 로그인하고, DB의 demo_mode 도 false 로 두어야 합니다.
 */
export const loginRequired = !!supabaseClient && process.env.NEXT_PUBLIC_REQUIRE_LOGIN === "1";

function createRepository(): Repository {
  if (supabaseClient) {
    return new SupabaseRepository(supabaseClient, {
      bucket: process.env.NEXT_PUBLIC_SUPABASE_FLOOR_PLAN_BUCKET || "floor-plans",
    });
  }
  return new LocalStorageRepository();
}

export const repository: Repository = createRepository();

export type { Repository };
