"use client";

import { useEffect } from "react";
import { buildChannelFromSearch } from "@/lib/channel";

export const CHANNEL_COOKIE = "bm_ch";

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const value = part.trim();
    if (value.startsWith(prefix)) return decodeURIComponent(value.slice(prefix.length));
  }
  return null;
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; samesite=lax`;
}

function sessionId(): string {
  const key = "bm_sid";
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const created = `s_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(key, created);
    return created;
  } catch {
    return `s_${Date.now().toString(36)}`;
  }
}

/**
 * SNS 광고·게시물 링크(예: ?utm_source=youtube, ?from=insta)로 들어온 방문을
 * 감지해 1시간 동안 쿠키로 보관하고, 방문 로그를 한 번 남긴다.
 * 이후 문의 폼이 같은 쿠키를 읽어 유입 채널을 함께 저장한다.
 */
export default function ChannelTracker() {
  useEffect(() => {
    const hasParams =
      new URLSearchParams(window.location.search).toString().length > 0 &&
      ["utm_source", "utm_medium", "utm_campaign", "from", "ref", "gclid"].some((key) =>
        new URLSearchParams(window.location.search).has(key),
      );

    const stored = readCookie(CHANNEL_COOKIE);

    if (hasParams || !stored) {
      const captured = buildChannelFromSearch(
        window.location.search,
        document.referrer || null,
        window.location.pathname,
      );
      writeCookie(
        CHANNEL_COOKIE,
        JSON.stringify({ ...captured, capturedAt: new Date().toISOString() }),
        60 * 60,
      );
    }

    const current = readCookie(CHANNEL_COOKIE);
    if (!current) return;

    let alreadyLogged = false;
    try {
      alreadyLogged = sessionStorage.getItem("bm_visit_logged") === "1";
    } catch {
      alreadyLogged = false;
    }
    if (alreadyLogged) return;

    try {
      sessionStorage.setItem("bm_visit_logged", "1");
    } catch {
      /* storage unavailable: still send once per page load */
    }

    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(current) as Record<string, unknown>;
    } catch {
      parsed = {};
    }

    fetch("/api/visits", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        path: `${window.location.pathname}${window.location.search}`.slice(0, 300),
        channel: parsed.channel ?? "direct",
        utmSource: parsed.utmSource ?? null,
        utmMedium: parsed.utmMedium ?? null,
        utmCampaign: parsed.utmCampaign ?? null,
        referrer: parsed.referrer ?? null,
        sessionId: sessionId(),
      }),
      keepalive: true,
    }).catch(() => {
      /* 방문 로그 실패는 사용자 경험에 영향을 주지 않는다 */
    });
  }, []);

  return null;
}
