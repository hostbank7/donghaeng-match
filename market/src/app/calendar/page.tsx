"use client";

import { EventCalendar } from "@/components/event-calendar";
import { Empty, Loading, PageHeader } from "@/components/ui";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { routes } from "@/lib/routes";

export default function SellerCalendarPage() {
  const db = useDb();
  const [session] = useSession();
  if (!db) return <Loading />;
  const seller = db.sellers.find((s) => s.id === session.sellerId);
  if (!seller) return <Empty>셀러 계정을 선택해 주세요.</Empty>;
  return (
    <div>
      <PageHeader title="행사 달력" desc="서울·경기·인천 행사를 한 달 달력으로 봅니다. 테두리가 있는 행사는 내가 신청한 행사입니다 (파랑: 확정, 노랑: 승인 대기)." />
      <EventCalendar db={db} events={db.events} mode="seller" sellerId={seller.id} hrefFor={(e) => routes.event(e.id)} />
    </div>
  );
}
