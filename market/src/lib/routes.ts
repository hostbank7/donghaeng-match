/**
 * 화면 주소 모음. 정적 호스팅(GitHub Pages 등)에서도 새로 만든 행사가 열리도록
 * 행사 ID는 경로가 아니라 쿼리(?id=)로 넘깁니다.
 */
export const routes = {
  home: "/",
  me: "/me",
  guide: "/guide",
  my: "/my",
  notices: "/notices",
  myDocs: "/my/docs",
  calendar: "/calendar",
  alerts: "/alerts",
  event: (id: string) => `/event?id=${encodeURIComponent(id)}`,
  admin: "/admin",
  adminApplications: (eventId?: string, status?: string) => {
    const q = new URLSearchParams();
    if (eventId) q.set("event", eventId);
    if (status) q.set("status", status);
    const s = q.toString();
    return `/admin/applications${s ? `?${s}` : ""}`;
  },
  adminEvents: "/admin/events",
  adminNewEvent: "/admin/events/new",
  adminEditEvent: (id: string) => `/admin/events/edit?id=${encodeURIComponent(id)}`,
  adminPrint: (id: string) => `/admin/events/print?id=${encodeURIComponent(id)}`,
  adminRecruit: (eventId?: string) => `/admin/recruit${eventId ? `?event=${encodeURIComponent(eventId)}` : ""}`,
  adminSellers: "/admin/sellers",
  adminDocs: "/admin/docs",
  adminCalendar: "/admin/calendar",
  adminOutbox: "/admin/outbox",
  adminNotices: (eventId?: string) => `/admin/notices${eventId ? `?event=${encodeURIComponent(eventId)}` : ""}`,
  adminOps: (eventId?: string) => `/admin/events/ops${eventId ? `?id=${encodeURIComponent(eventId)}` : ""}`,
};
