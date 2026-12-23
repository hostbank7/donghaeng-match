"use client";

import { Empty, Loading } from "@/components/ui";
import { boothsOfEvent, getEvent } from "@/lib/domain/rules";
import { useDb } from "@/lib/hooks/use-db";
import { useAdmin } from "@/lib/hooks/use-admin";
import { EventEditor } from "../event-editor";

export function EditEvent({ eventId }: { eventId: string }) {
  const db = useDb();
  const scope = useAdmin(db);
  if (!db) return <Loading />;
  const event = getEvent(db, eventId);
  if (!event) return <Empty>행사를 찾을 수 없습니다.</Empty>;
  if (!scope.canManage(event)) return <Empty>{scope.label}은(는) 담당 지역 행사만 볼 수 있습니다.</Empty>;
  // key: 저장 후 새 스냅샷이 오면 편집 상태를 다시 맞춤
  return <EventEditor key={eventId} db={db} initial={event} initialBooths={boothsOfEvent(db, eventId)} isNew={false} />;
}
