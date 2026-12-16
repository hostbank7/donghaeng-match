import { LocalStorageRepository } from "./local-repository";
import type { Repository } from "./repository";

/**
 * 앱 전체에서 쓰는 저장소 인스턴스.
 * Supabase로 교체할 때: `export const repository: Repository = new SupabaseRepository(client)`
 */
export const repository: Repository = new LocalStorageRepository();

export type { Repository };
