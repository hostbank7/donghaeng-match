"use client";

import { useState } from "react";
import { Loading } from "@/components/ui";
import type { Database } from "@/lib/domain/types";
import { useDb } from "@/lib/hooks/use-db";
import { EventEditor, newEventDraft } from "../event-editor";

export default function NewEventPage() {
  const db = useDb();
  if (!db) return <Loading />;
  return <NewEventEditor db={db} />;
}

// 데이터 로드 후(브라우저)에만 렌더되므로 새 id/오늘 날짜가 요청마다 만들어짐
function NewEventEditor({ db }: { db: Database }) {
  const [draft] = useState(newEventDraft);
  return <EventEditor db={db} initial={draft} initialBooths={[]} isNew />;
}
