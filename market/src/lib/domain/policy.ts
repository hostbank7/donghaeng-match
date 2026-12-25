import type { PenaltyType } from "./types";

/** 노쇼/경고 누적 시 자동 입점 제한 기준 (DB 함수 add_penalty와 같은 값) */
export const NO_SHOW_RESTRICT_THRESHOLD = 2;
export const WARNING_RESTRICT_THRESHOLD = 3;
export const RESTRICT_DAYS = 90;

export const PENALTY_LABEL: Record<PenaltyType, string> = {
  WARNING: "경고",
  NO_SHOW: "노쇼",
  LATE_CANCEL: "당일 취소",
  RESTRICT: "입점 제한",
  UNRESTRICT: "제한 해제",
};

/** 화면 표시용 (쉬운 말). DB·문자 문구는 PENALTY_LABEL 그대로 */
export const PENALTY_DISPLAY: Record<PenaltyType, string> = { ...PENALTY_LABEL, NO_SHOW: "무단 불참" };
