"use client";

import { useState } from "react";

type Props = {
  value: string;
  label?: string;
  doneLabel?: string;
  className?: string;
  /** 좁은 버튼(관리자 목록·표 안)에 쓰는 작은 크기 */
  size?: "sm" | "md";
};

/**
 * 원클릭 복사. clipboard API가 막힌 웹뷰(구형 안드로이드)에서는 textarea 폴백을 쓴다.
 * 실패해도 버튼 라벨은 그대로 두고, 사용자가 주소를 직접 고를 수 있게 값을 title로 노출한다.
 */
export default function CopyButton({ value, label = "복사", doneLabel = "복사됨", className = "", size = "md" }: Props) {
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        fallbackCopy(value);
      }
      setFailed(false);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      try {
        fallbackCopy(value);
        setFailed(false);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      } catch {
        setFailed(true);
        setTimeout(() => setFailed(false), 2500);
      }
    }
  }

  const sizing = size === "sm" ? "min-h-[34px] px-2.5 text-[11px]" : "min-h-11 px-4 text-[13px]";

  return (
    <button
      type="button"
      onClick={copy}
      title={value}
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white font-semibold text-forest-700 transition hover:bg-forest-50 ${sizing} ${className}`}
    >
      {done ? `${doneLabel} ✓` : failed ? "직접 복사해 주세요" : label}
    </button>
  );
}

function fallbackCopy(value: string) {
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("copy failed");
}
