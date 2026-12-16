import { createClient } from "@supabase/supabase-js";
import { LocalStorageRepository } from "./local-repository";
import type { Repository } from "./repository";
import { SupabaseRepository } from "./supabase-repository";

/**
 * 앱 전체에서 쓰는 저장소 인스턴스.
 * NEXT_PUBLIC_SUPABASE_URL 과 키(NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 또는 NEXT_PUBLIC_SUPABASE_ANON_KEY)가
 * 있으면 Supabase, 없으면 브라우저 localStorage를 씁니다.
 */
function createRepository(): Repository {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    return new SupabaseRepository(createClient(url, key), {
      bucket: process.env.NEXT_PUBLIC_SUPABASE_FLOOR_PLAN_BUCKET || "floor-plans",
    });
  }
  return new LocalStorageRepository();
}

export const repository: Repository = createRepository();

export type { Repository };
