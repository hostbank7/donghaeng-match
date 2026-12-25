/**
 * 애플리케이션 서비스 (화면이 호출하는 진입점)
 * 규칙 검사와 저장은 저장소 구현이 원자적으로 처리합니다:
 *  - 로컬: data/commands.ts + 메모리 큐
 *  - Supabase: supabase/migrations 의 DB 함수 (행 잠금 + 유니크 인덱스)
 */
import type { HostInquiryInput } from "./domain/inquiry";
import type { SellerProfileInput } from "./domain/seller-self";
import type { InquiryStatus } from "./domain/types";
import { repository } from "./data";
import type { SubmitApplicationInput } from "./data/repository";
import type { RescheduleInput } from "./domain/ops";
import type { Booth, MarketEvent, Notice, PenaltyType } from "./domain/types";

export { DomainError } from "./domain/errors";
export { validateEventDraft } from "./data/commands";
export {
  NO_SHOW_RESTRICT_THRESHOLD,
  PENALTY_LABEL,
  PENALTY_DISPLAY,
  RESTRICT_DAYS,
  WARNING_RESTRICT_THRESHOLD,
} from "./domain/policy";
export { newId, today } from "./util";
import type { SellerSignupInput } from "./domain/account";
import type { DocUploadInput } from "./domain/docs";
import type { DocStatus, SellerDocument } from "./domain/types";
export type { SubmitApplicationInput };

/** 현재 저장소 종류 (화면 안내용) */
export const dataSource = repository.kind;

// 셀러
export const submitApplication = (input: SubmitApplicationInput) => repository.submitApplication(input);
export const cancelMyApplication = (appId: string, sellerId: string) => repository.cancelMyApplication(appId, sellerId);
export const joinWaitlist = (sellerId: string, eventId: string, categoryId: string) =>
  repository.joinWaitlist(sellerId, eventId, categoryId);
export const leaveWaitlist = (entryId: string, sellerId: string) => repository.leaveWaitlist(entryId, sellerId);
export const ackGuide = (appId: string, sellerId: string) => repository.ackGuide(appId, sellerId);
export const registerSeller = (input: SellerSignupInput) => repository.registerSeller(input);
export const markNotificationsRead = (sellerId: string) => repository.markNotificationsRead(sellerId);
export const markNotificationsSent = (ids: string[]) => repository.markNotificationsSent(ids);
export const requestWithdraw = (applicationId: string, sellerId: string, reason: string) =>
  repository.requestWithdraw(applicationId, sellerId, reason);
export const reportPayment = (applicationId: string, sellerId: string, depositor: string) =>
  repository.reportPayment(applicationId, sellerId, depositor);
export const confirmPayment = (applicationId: string, ok: boolean) => repository.confirmPayment(applicationId, ok);
export const setSellerCategory = (sellerId: string, categoryId: string) => repository.setSellerCategory(sellerId, categoryId);
export const updateSellerProfile = (sellerId: string, input: SellerProfileInput) => repository.updateSellerProfile(sellerId, input);
export const submitHostInquiry = (input: HostInquiryInput) => repository.submitHostInquiry(input);
export const updateHostInquiry = (id: string, status: InquiryStatus, memo: string, handledBy: string) =>
  repository.updateHostInquiry(id, status, memo, handledBy);
export const setInterestRegions = (sellerId: string, regions: string[]) => repository.setInterestRegions(sellerId, regions);
export const uploadSellerDocument = (input: DocUploadInput, file: Blob) => repository.uploadSellerDocument(input, file);
export const openSellerDocument = (doc: SellerDocument) => repository.openSellerDocument(doc);
export const reviewSellerDocument = (docId: string, status: DocStatus, note: string) => repository.reviewSellerDocument(docId, status, note);
export const markNoticeRead = (noticeId: string, sellerId: string) => repository.markNoticeRead(noticeId, sellerId);

// 운영자: 신청 처리
export const approveApplication = (appId: string, adminMemo?: string) => repository.approveApplication(appId, adminMemo);
/** 반려 → 부스와 업종 쿼터가 다시 열림 */
export const rejectApplication = (appId: string, reason: string) => repository.rejectApplication(appId, reason);
/** 대기/확정 건 취소 → 공석 발생 */
export const cancelApprovedApplication = (appId: string, reason: string) => repository.cancelApplication(appId, reason);
export const reassignBooth = (appId: string, boothId: string) => repository.reassignBooth(appId, boothId);

// 운영자: 행사
export const saveEvent = (event: MarketEvent, booths: Booth[]) => repository.saveEvent(event, booths);
export const deleteEvent = (eventId: string) => repository.deleteEvent(eventId);
/** 일정 변경(우천 연기 등) → 날짜가 겹치게 된 신청 id 목록 */
export const rescheduleEvent = (eventId: string, input: RescheduleInput) => repository.rescheduleEvent(eventId, input);
export const cancelEvent = (eventId: string, reason: string) => repository.cancelEvent(eventId, reason);
export const uploadFloorPlan = (eventId: string, image: Blob) => repository.uploadFloorPlan(eventId, image);

// 운영자: 현장 · 공지
export const setAttendance = (appId: string, checkedIn: boolean) => repository.setAttendance(appId, checkedIn);
export const markNoShows = (eventId: string) => repository.markNoShows(eventId);
export const saveNotice = (notice: Notice) => repository.saveNotice(notice);
export const deleteNotice = (noticeId: string) => repository.deleteNotice(noticeId);

// 운영자: 패널티
export const addPenalty = (sellerId: string, type: PenaltyType, memo: string, eventId?: string) =>
  repository.addPenalty(sellerId, type, memo, eventId);

export const resetDemoData = () => repository.reset();
