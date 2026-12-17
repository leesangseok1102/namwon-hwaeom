/**
 * 파트너 페이지의 '서비스 조합'에서 고른 내용을 상담 신청 폼으로 넘기는 작은 저장소.
 * 같은 화면 안의 두 컴포넌트(조합 선택 · 상담 폼)만 잇는다. 서버로 보내지 않고 새로고침하면 사라진다.
 */

export type PlanLine = { label: string; value: string };

export type PartnerPlan = {
  /** 상담 폼의 서비스 체크박스 값(full·partial·marketing·cleaning·facility·check·cctv) */
  services: string[];
  /** 상담 폼 요청사항에 채울 글 */
  message: string;
  /** 화면에 보여 줄 예상 견적 줄 */
  lines: PlanLine[];
  /** 같은 내용을 다시 눌러도 폼이 갱신되도록 찍는 시각 */
  at: number;
};

let current: PartnerPlan | null = null;
const listeners = new Set<() => void>();

export function getPlan(): PartnerPlan | null {
  return current;
}

export function setPlan(next: PartnerPlan) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function subscribePlan(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
