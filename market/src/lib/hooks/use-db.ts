"use client";

import { useEffect, useState } from "react";
import { repository } from "../data";
import type { Database } from "../domain/types";

/** 저장소 스냅샷을 구독합니다. 첫 로드 전에는 null */
export function useDb(): Database | null {
  const [db, setDb] = useState<Database | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => repository.getSnapshot().then((d) => alive && setDb(d));
    load();
    const unsub = repository.subscribe(load);
    return () => {
      alive = false;
      unsub();
    };
  }, []);
  return db;
}
