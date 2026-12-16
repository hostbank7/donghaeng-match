/** 규칙 위반 에러 — 여러 메시지를 담아 화면에 그대로 보여줍니다 */
export class DomainError extends Error {
  constructor(public messages: string[]) {
    super(messages.join("\n"));
    this.name = "DomainError";
  }
}

export const fail = (messages: string[]) => {
  if (messages.length) throw new DomainError(messages);
};
