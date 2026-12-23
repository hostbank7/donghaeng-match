"use client";

import { EventCalendar } from "@/components/event-calendar";
import { Loading, PageHeader } from "@/components/ui";
import { useDb } from "@/lib/hooks/use-db";
import { useViewer } from "@/lib/hooks/use-viewer";
import { routes } from "@/lib/routes";

export default function CalendarPage() {
  const db = useDb();
  const viewer = useViewer(db);
  if (!db) return <Loading />;
  const seller = viewer.kind === "seller" ? viewer.seller : undefined;
  const events = db.events.filter((e) => e.status !== "DRAFT");
  return (
    <div>
      <PageHeader
        title="행사 달력"
        desc={
          seller
            ? "서울·경기·인천 행사를 한 달 달력으로 봅니다. 테두리가 있는 행사는 내가 신청한 행사입니다 (파랑: 확정, 노랑: 승인 대기)."
            : "서울·경기·인천 행사를 한 달 달력으로 봅니다. 행사를 누르면 장소와 시간을 볼 수 있어요."
        }
      />
      <EventCalendar db={db} events={events} mode="seller" sellerId={seller?.id} hrefFor={(e) => routes.event(e.id)} />
    </div>
  );
}
