/**
 * 문의 접수번호 — 문의 UUID 앞 8자를 대문자로 쓴다.
 * 접수 확인 화면과 ‘문의 확인’ 조회가 같은 규칙을 쓰도록 한 곳에 둔다.
 */
export function receiptOf(id: string): string {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

/** 손님 화면에 보여 줄 이름(가운데 글자는 가린다). */
export function maskName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "손님";
  if (trimmed.length === 1) return "○";
  return `${trimmed.slice(0, 1)}${"○".repeat(Math.min(trimmed.length - 1, 2))}`;
}
