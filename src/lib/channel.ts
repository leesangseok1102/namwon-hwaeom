export type ChannelInput = {
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  from?: string | null;
  referrer?: string | null;
};

const ALIASES: Record<string, string> = {
  youtube: "youtube",
  yt: "youtube",
  youtu: "youtube",
  instagram: "instagram",
  insta: "instagram",
  ig: "instagram",
  tiktok: "tiktok",
  thread: "threads",
  threads: "threads",
  naver: "naver",
  blog: "naver",
  kakao: "kakao",
  facebook: "facebook",
  fb: "facebook",
  google: "google",
  gmail: "google",
  daum: "daum",
};

export const CHANNEL_LABELS: Record<string, string> = {
  youtube: "유튜브",
  instagram: "인스타그램",
  tiktok: "틱톡",
  threads: "스레드",
  naver: "네이버",
  kakao: "카카오",
  facebook: "페이스북",
  google: "구글",
  daum: "다음",
  direct: "직접 방문",
  referral: "기타 유입",
};

export function channelLabel(channel: string | null | undefined): string {
  if (!channel) return "알 수 없음";
  return CHANNEL_LABELS[channel] ?? channel;
}

function matchAlias(value: string): string | null {
  const token = value.trim().toLowerCase();
  if (!token) return null;
  if (ALIASES[token]) return ALIASES[token];
  const keys = Object.keys(ALIASES).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (key.length >= 3 && token.includes(key)) return ALIASES[key];
  }
  return null;
}

/**
 * UTM/`from` 파라미터와 리퍼러를 하나의 유입 채널로 정규화한다.
 * 예) ?utm_source=youtube / ?from=insta / 인스타그램 앱 리퍼러 → instagram
 */
export function normalizeChannel(input: ChannelInput): string {
  const explicit = matchAlias(input.from ?? "") ?? matchAlias(input.utmSource ?? "");
  if (explicit) return explicit;

  const ref = (input.referrer ?? "").toLowerCase();
  if (ref) {
    const byRef = matchAlias(ref);
    if (byRef) return byRef;
    try {
      return new URL(ref).hostname.replace(/^www\./, "").slice(0, 48);
    } catch {
      return "referral";
    }
  }

  return "direct";
}

function clip(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

export type CapturedChannel = {
  channel: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  referrer: string | null;
  landingPath: string | null;
};

export function buildChannelFromSearch(
  search: string,
  referrer: string | null,
  pathname: string,
): CapturedChannel {
  const params = new URLSearchParams(search);
  const utmSource = clip(params.get("utm_source"), 64);
  const utmMedium = clip(params.get("utm_medium"), 64);
  const utmCampaign = clip(params.get("utm_campaign"), 96);
  const from = clip(params.get("from"), 64);

  return {
    channel: normalizeChannel({ utmSource, utmMedium, utmCampaign, from, referrer }),
    utmSource,
    utmMedium,
    utmCampaign,
    referrer: clip(referrer, 300),
    landingPath: clip(`${pathname}${search}`, 300),
  };
}
