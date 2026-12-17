/**
 * 숙소별 참고 이미지.
 *
 * 실제 촬영본이 아직 없어 시범 제작 이미지(AI 생성)를 예시로 쓴다.
 * 화면에는 항상 REFERENCE_CAPTION을 함께 표시하고, 정식 오픈 전에 실사로 교체한다.
 * 출처 표: public/images/stays/README.md
 */

export type StayImage = {
  src: string;
  alt: string;
};

export const REFERENCE_CAPTION = "참고 이미지 · 시범 데모(정식 오픈 시 실사 교체)";
export const REFERENCE_CREDIT = "사진: 시범 제작 이미지";

export const STAY_IMAGES: Record<string, StayImage[]> = {
  hwaeum: [
    { src: "/images/stays/hwaeum-1.jpg", alt: "해안도로변 화음휴양펜션 외관과 저녁 바다" },
    { src: "/images/stays/hwaeum-2.jpg", alt: "복층 객실 지붕창으로 보이는 밤하늘과 바다" },
    { src: "/images/stays/hwaeum-3.jpg", alt: "화음휴양펜션 개별 바비큐 테라스" },
  ],
  "taeheung-sea": [{ src: "/images/stays/taeheung-1.jpg", alt: "태흥리 바다뷰 펜션 데크와 마당" }],
  "wimi-orchard": [{ src: "/images/stays/wimi-1.jpg", alt: "감귤밭에 둘러싸인 위미 독채" }],
};

export function stayImages(slug: string | null | undefined): StayImage[] {
  if (!slug) return [];
  return STAY_IMAGES[slug] ?? [];
}

export function primaryStayImage(slug: string | null | undefined): StayImage | null {
  return stayImages(slug)[0] ?? null;
}
