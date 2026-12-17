"use client";

import { useMemo, useState } from "react";
import { emitStaySearch, nightsBetween } from "@/lib/stay-search";

function todayInSeoul(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/**
 * 첫 화면의 3요소 검색. 값을 숙소 목록과 문의 폼에 바로 넘긴다.
 * (스크롤만 하고 새로고침은 하지 않는다 — 캐시된 페이지를 그대로 쓴다.)
 */
export default function QuickSearch() {
  const today = useMemo(() => todayInSeoul(), []);
  const [checkIn, setCheckIn] = useState(addDays(today, 1));
  const [checkOut, setCheckOut] = useState(addDays(today, 3));
  const [guests, setGuests] = useState(2);
  const [message, setMessage] = useState("");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkIn) {
      setMessage("체크인 날짜를 골라 주세요.");
      return;
    }
    if (!checkOut || checkOut <= checkIn) {
      setMessage("체크아웃은 체크인 다음 날 이후로 골라 주세요.");
      return;
    }
    setMessage("");
    emitStaySearch({ checkIn, checkOut, guests });
    document.getElementById("stay")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const nights = nightsBetween(checkIn, checkOut);

  return (
    <form
      onSubmit={onSubmit}
      className="mt-10 rounded-3xl border border-cream-100/25 bg-cream-50/95 p-4 text-forest-800 shadow-soft backdrop-blur sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <div>
          <label htmlFor="quick-check-in" className="mb-1 block text-[11px] font-semibold text-forest-500">
            체크인
          </label>
          <input
            id="quick-check-in"
            type="date"
            value={checkIn}
            min={today}
            onChange={(event) => {
              const value = event.target.value;
              setCheckIn(value);
              if (value && checkOut <= value) setCheckOut(addDays(value, 1));
              setMessage("");
            }}
            className="field !py-2.5 text-[14px]"
          />
        </div>
        <div>
          <label htmlFor="quick-check-out" className="mb-1 block text-[11px] font-semibold text-forest-500">
            체크아웃
          </label>
          <input
            id="quick-check-out"
            type="date"
            value={checkOut}
            min={checkIn ? addDays(checkIn, 1) : today}
            onChange={(event) => {
              setCheckOut(event.target.value);
              setMessage("");
            }}
            className="field !py-2.5 text-[14px]"
          />
        </div>
        <div className="sm:w-24">
          <label htmlFor="quick-guests" className="mb-1 block text-[11px] font-semibold text-forest-500">
            인원
          </label>
          <input
            id="quick-guests"
            type="number"
            min={1}
            max={80}
            value={guests}
            onChange={(event) => setGuests(Math.max(1, Math.min(80, Number(event.target.value) || 1)))}
            className="field !py-2.5 text-[14px]"
          />
        </div>
        <button type="submit" className="btn-clay h-[46px] whitespace-nowrap !py-0">
          예약 가능한 숙소 보기
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-forest-500">
        {nights > 0 ? `${nights}박 기준으로 마감된 숙소를 표시합니다. ` : ""}
        마감 여부는 관리자가 마지막으로 동기화한 날짜 기준입니다.
      </p>
      {message && <p className="mt-1 text-[12px] font-medium text-clay-600">{message}</p>}
    </form>
  );
}
