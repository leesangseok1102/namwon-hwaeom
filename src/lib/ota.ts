/** OTA(에어비앤비·네이버 예약) 연동에서 공통으로 쓰는 채널 표기·URL 도우미. */

export type BookingChannel = "direct" | "airbnb" | "naver" | "other" | "block";

export const BOOKING_CHANNEL_LABELS: Record<BookingChannel, string> = {
  direct: "자체 예약",
  airbnb: "에어비앤비",
  naver: "네이버 예약",
  other: "기타 외부",
  block: "날짜 차단",
};

export const BOOKING_CHANNEL_CHIP: Record<BookingChannel, string> = {
  direct: "bg-forest-600 text-cream-50",
  airbnb: "bg-rose-500 text-white",
  naver: "bg-emerald-500 text-white",
  other: "bg-sky-600 text-white",
  block: "bg-stone-500 text-white",
};

export const BOOKING_CHANNEL_DOT: Record<BookingChannel, string> = {
  direct: "bg-forest-600",
  airbnb: "bg-rose-500",
  naver: "bg-emerald-500",
  other: "bg-sky-600",
  block: "bg-stone-500",
};

export const BLOCK_SOURCE_TO_CHANNEL: Record<string, BookingChannel> = {
  airbnb: "airbnb",
  other: "other",
  naver: "naver",
  block: "block",
};

export const CALENDAR_LEGEND: { channel: BookingChannel; label: string }[] = [
  { channel: "direct", label: "자체 예약" },
  { channel: "airbnb", label: "에어비앤비 (iCal)" },
  { channel: "naver", label: "네이버 예약" },
  { channel: "other", label: "기타 외부" },
  { channel: "block", label: "관리자 차단" },
];

export function bookingChannelLabel(channel: string | null | undefined): string {
  if (!channel) return "기타 외부";
  return BOOKING_CHANNEL_LABELS[channel as BookingChannel] ?? channel;
}

export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (explicit) return explicit;
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.replace(/\/+$/, "");
  if (production) return `https://${production}`;
  return "https://namwon-hwaeom.vercel.app";
}

export function icalFeedUrl(unitId: string): string {
  return `${siteUrl()}/api/ical/${unitId}`;
}

/** http/https URL만 허용하고 정규화한다. 비었거나 형식이 틀리면 null. */
export function normalizeHttpUrl(value: string | null | undefined, max = 500): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString().slice(0, max);
  } catch {
    return null;
  }
}

/** 네이버 예약 바로가기 주소에 유입 추적(UTM) 파라미터를 붙인다. */
export function addNaverUtm(url: string): string {
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has("utm_source")) parsed.searchParams.set("utm_source", "naver_booking");
    if (!parsed.searchParams.has("utm_medium")) parsed.searchParams.set("utm_medium", "ota");
    if (!parsed.searchParams.has("utm_campaign")) parsed.searchParams.set("utm_campaign", "stay");
    return parsed.toString();
  } catch {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}utm_source=naver_booking`;
  }
}
