"use client";

import type { AdminUser, Database, Seller } from "../domain/types";
import { useSession } from "./use-session";

/** 지금 보는 사람: 방문객 · 셀러 · 운영자 */
export type ViewerKind = "visitor" | "seller" | "admin";

export interface Viewer {
  kind: ViewerKind;
  seller?: Seller;
  admin?: AdminUser;
}

export function viewerOf(db: Database | null, session: { role: string; sellerId: string; adminId: string }): Viewer {
  if (session.role === "admin" && session.adminId) {
    const admin = db?.admins.find((a) => a.id === session.adminId);
    if (!db || admin) return { kind: "admin", admin };
  }
  const seller = db?.sellers.find((s) => s.id === session.sellerId);
  if (seller) return { kind: "seller", seller };
  return { kind: "visitor" };
}

export function useViewer(db: Database | null): Viewer {
  const [session] = useSession();
  return viewerOf(db, session);
}
