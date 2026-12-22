"use client";

import { EventCalendar } from "@/components/event-calendar";
import { Loading, PageHeader } from "@/components/ui";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import { routes } from "@/lib/routes";

export default function AdminCalendarPage() {
  const db = useDb();
  const scope = useAdmin(db);
  if (!db) return <Loading />;
  return (
    <div>
      <PageHeader
        title="통합 캘린더"
        desc={`${scope.hq ? "모든 지역" : `${scope.admin?.regions.join("·")} 지역`} 행사 일정을 한눈에 보고, 날짜가 겹치는 행사의 모집 현황을 비교합니다. 행사를 누르면 현장 운영 화면으로 갑니다.`}
      />
      <EventCalendar db={db} events={scope.events} mode="admin" hrefFor={(e) => routes.adminOps(e.id)} />
    </div>
  );
}
