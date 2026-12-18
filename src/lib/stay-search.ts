/**
 * 첫 화면의 '체크인 · 체크아웃 · 인원' 검색 값을 페이지 안에서 바로 넘기는 도우미.
 *
 * 서버 컴포넌트가 searchParams를 읽으면 홈이 매 요청 렌더링으로 바뀌어
 * 캐시(ISR)의 이점이 사라진다. 그래서 검색 값은 URL이 아니라 브라우저 이벤트로
 * 숙소 목록·문의 폼에 전달하고, 주소창에는 history.replaceState로만 남긴다.
 */

export const STAY_SEARCH_EVENT = "namwon:stay-search";

/** 숙소 카드의 ‘예약 문의’를 눌렀을 때 문의 폼에 숙소·옵션을 넘기는 이벤트. */
export const INQUIRY_TARGET_EVENT = "namwon:inquiry-target";

/** 코스 카드의 ‘이 코스로 문의’를 눌렀을 때 문의 폼에 코스를 넘기는 이벤트. */
export const COURSE_SELECT_EVENT = "namwon:course-select";

export function emitCourseSelect(courseSlug: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string>(COURSE_SELECT_EVENT, { detail: courseSlug }));
}

export function onCourseSelect(handler: (courseSlug: string) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<string>).detail;
    if (detail) handler(detail);
  };
  window.addEventListener(COURSE_SELECT_EVENT, listener);
  return () => window.removeEventListener(COURSE_SELECT_EVENT, listener);
}

export type InquiryTarget = { pensionSlug: string; unitId?: string };

export function emitInquiryTarget(value: InquiryTarget): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<InquiryTarget>(INQUIRY_TARGET_EVENT, { detail: value }));
  document.getElementById("inquiry")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function onInquiryTarget(handler: (value: InquiryTarget) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<InquiryTarget>).detail;
    if (detail?.pensionSlug) handler(detail);
  };
  window.addEventListener(INQUIRY_TARGET_EVENT, listener);
  return () => window.removeEventListener(INQUIRY_TARGET_EVENT, listener);
}

export type StaySearch = {
  checkIn: string;
  checkOut: string;
  guests: number;
};

export function emitStaySearch(value: StaySearch): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<StaySearch>(STAY_SEARCH_EVENT, { detail: value }));
}

export function onStaySearch(handler: (value: StaySearch) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<StaySearch>).detail;
    if (detail?.checkIn) handler(detail);
  };
  window.addEventListener(STAY_SEARCH_EVENT, listener);
  return () => window.removeEventListener(STAY_SEARCH_EVENT, listener);
}

/** 체크인 이후 숙박하는 날짜들(체크아웃 당일은 다음 손님 체크인 가능이므로 제외). */
export function stayDates(checkIn: string, checkOut: string): string[] {
  if (!checkIn || !checkOut || checkOut <= checkIn) return [];
  const dates: string[] = [];
  let cursor = checkIn;
  let guard = 0;
  while (cursor < checkOut && guard < 400) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return dates;
}

export function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const nights = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000);
  return nights > 0 ? nights : 0;
}

/** 기간 안에 마감된 날짜가 하나라도 있으면 기간 전체를 마감으로 본다. */
export function isRangeBlocked(blocked: Set<string>, checkIn: string, checkOut: string): boolean {
  return stayDates(checkIn, checkOut).some((date) => blocked.has(date));
}

export function formatRange(value: StaySearch): string {
  const label = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;
  const nights = nightsBetween(value.checkIn, value.checkOut);
  if (!value.checkOut) return `${label(value.checkIn)} 체크인`;
  return `${label(value.checkIn)} ~ ${label(value.checkOut)} · ${nights}박 · ${value.guests}명`;
}
