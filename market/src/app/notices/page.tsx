"use client";

import Link from "next/link";
import { NoticeCard } from "@/components/notice-card";
import { Empty, Loading, PageHeader } from "@/components/ui";
import { publicNotices, unreadNotices, visibleNotices } from "@/lib/domain/ops";
import { useDb } from "@/lib/hooks/use-db";
import { useViewer } from "@/lib/hooks/use-viewer";
import { today } from "@/lib/services";

export default function NoticesPage() {
  const db = useDb();
  const viewer = useViewer(db);
  if (!db) return <Loading />;
  const seller = viewer.kind === "seller" ? viewer.seller : undefined;
  // 방문객: 전체·지역 공지만 / 셀러: 내가 신청한 행사 공지까지
  const list = seller ? visibleNotices(db, seller.id, today()) : publicNotices(db, today());
  const unread = seller ? unreadNotices(db, seller.id, today()).length : 0;

  return (
    <div>
      <PageHeader
        title="공지사항"
        desc={
          seller
            ? `전체·지역 공지와, ${seller.businessName}님이 신청한 행사 공지를 모아 봅니다. ${unread ? `안 읽은 공지 ${unread}건` : "모두 읽었어요"}`
            : "전체·지역 공지입니다. 신청한 행사의 공지는 셀러 로그인 후 볼 수 있어요."
        }
      />
      {list.length === 0 ? (
        <Empty>지금 게시 중인 공지가 없습니다.</Empty>
      ) : (
        <div className="space-y-2">
          {list.map((n) => (
            <NoticeCard key={n.id} db={db} notice={n} sellerId={seller?.id ?? null} />
          ))}
        </div>
      )}
      {!seller && (
        <p className="mt-4 text-center text-sm text-slate-500">
          셀러이신가요?{" "}
          <Link href="/signup" className="font-semibold text-orange-700 underline">
            셀러 가입
          </Link>
        </p>
      )}
    </div>
  );
}
