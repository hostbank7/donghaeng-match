"use client";

import { useEffect, useState } from "react";
import { repository } from "../data";
import type { Database } from "../domain/types";

export const DB_ERROR_EVENT = "market-db-error";

/** 저장소 스냅샷을 구독합니다. 첫 로드 전(또는 로드 실패 시)에는 null */
export function useDb(): Database | null {
  const [db, setDb] = useState<Database | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      repository.getSnapshot().then(
        (d) => {
          if (!alive) return;
          setDb(d);
          window.dispatchEvent(new CustomEvent(DB_ERROR_EVENT, { detail: null }));
        },
        (err: unknown) => {
          console.error(err);
          if (alive)
            window.dispatchEvent(
              new CustomEvent(DB_ERROR_EVENT, { detail: err instanceof Error ? err.message : String(err) }),
            );
        },
      );
    load();
    const unsub = repository.subscribe(load);
    const retry = () => load();
    window.addEventListener("market-db-retry", retry);
    return () => {
      alive = false;
      unsub();
      window.removeEventListener("market-db-retry", retry);
    };
  }, []);
  return db;
}

/** 데이터 로드 오류 메시지 (없으면 null) */
export function useDbError(): string | null {
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => setError((e as CustomEvent<string | null>).detail);
    window.addEventListener(DB_ERROR_EVENT, on);
    return () => window.removeEventListener(DB_ERROR_EVENT, on);
  }, []);
  return error;
}
