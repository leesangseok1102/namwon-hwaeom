"use client";

import { useEffect, useState } from "react";
import { CHANNEL_COOKIE } from "@/components/channel-tracker";
import { emitCourseSelect } from "@/lib/stay-search";

/**
 * 코스별 유입 기록.
 *
 * 방문 기록(visits)에 `course` 를 함께 남긴다(opening view / ‘이 코스로 문의’ 클릭).
 * 나중에 “우리가 코스로 데려온 예약”을 세는 근거가 된다.
 */
function readChannelCookie(): Record<string, unknown> {
  if (typeof document === "undefined") return {};
  const prefix = `${CHANNEL_COOKIE}=`;
  for (const part of document.cookie.split(";")) {
    const value = part.trim();
    if (value.startsWith(prefix)) {
      try {
        return JSON.parse(decodeURIComponent(value.slice(prefix.length))) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
  }
  return {};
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

export function logCourseEvent(course: string, action: "view" | "inquiry"): void {
  const channel = readChannelCookie();
  fetch("/api/visits", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      path: `/course/${course}?action=${action}`,
      channel: channel.channel ?? "direct",
      utmSource: channel.utmSource ?? null,
      utmMedium: channel.utmMedium ?? null,
      utmCampaign: channel.utmCampaign ?? null,
      referrer: channel.referrer ?? null,
      sessionId: sessionId(),
      course,
    }),
    keepalive: true,
  }).catch(() => {
    /* 기록 실패는 화면에 영향을 주지 않는다 */
  });
}

/** 코스 화면을 처음 본 세션에서 한 번 기록한다. */
export default function CourseTracker({ course }: { course: string }) {
  useEffect(() => {
    const key = `bm_course_view_${course}`;
    try {
      if (sessionStorage.getItem(key) === "1") return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage unavailable: still log once per mount */
    }
    logCourseEvent(course, "view");
  }, [course]);

  return null;
}

type ButtonProps = {
  course: string;
  className?: string;
  children?: React.ReactNode;
};

/** ‘이 코스로 예약 문의’ — 코스를 문의 폼에 넘기고, 클릭을 유입 기록에 남긴다. */
export function CourseInquiryButton({ course, className, children }: ButtonProps) {
  const [sent, setSent] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        logCourseEvent(course, "inquiry");
        emitCourseSelect(course);
        setSent(true);
        document.getElementById("inquiry")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
      className={className ?? "btn-clay"}
      aria-live="polite"
    >
      {children ?? "이 코스로 예약 문의"}
      {sent && <span className="sr-only">문의 폼에 코스를 넣었습니다</span>}
    </button>
  );
}
