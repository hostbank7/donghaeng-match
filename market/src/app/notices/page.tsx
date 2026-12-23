"use client";

import { NeedSeller } from "@/components/need-account";
import { NoticeCard } from "@/components/notice-card";
import { Empty, Loading, PageHeader } from "@/components/ui";
import { unreadNotices, visibleNotices } from "@/lib/domain/ops";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { today } from "@/lib/services";

export default function NoticesPage() {
  const db = useDb();
  const [session] = useSession();
  if (!db) return <Loading />;
  const seller = db.sellers.find((s) => s.id === session.sellerId);
  if (!seller) return <NeedSeller />;
  const list = visibleNotices(db, seller.id, today());
  const unread = unreadNotices(db, seller.id, today()).length;

  return (
    <div>
      <PageHeader
        title="공지사항"
        desc={`전체·지역 공지와, ${seller.businessName}님이 신청한 행사 공지를 모아 봅니다. ${unread ? `안 읽은 공지 ${unread}건` : "모두 읽었어요"}`}
      />
      {list.length === 0 ? (
        <Empty>지금 게시 중인 공지가 없습니다.</Empty>
      ) : (
        <div className="space-y-2">
          {list.map((n) => (
            <NoticeCard key={n.id} db={db} notice={n} sellerId={seller.id} />
          ))}
        </div>
      )}
    </div>
  );
}
