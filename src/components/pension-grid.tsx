"use client";

import { useEffect, useMemo, useState } from "react";
import type { Pension } from "@/lib/types";
import PensionCard from "@/components/pension-card";
import { STAY_TYPE_OPTIONS, activeUnits } from "@/lib/stay";
import { formatRange, isRangeBlocked, onStaySearch, type StaySearch } from "@/lib/stay-search";

type Props = {
  pensions: Pension[];
  /** 옵션(unit)별 마감 날짜. 첫 화면 검색 값으로 ‘선택 기간 마감’을 표시하는 데 쓴다. */
  blockedDates?: Record<string, string[]>;
};

export default function PensionGrid({ pensions, blockedDates = {} }: Props) {
  const [filter, setFilter] = useState<string>("all");
  const [range, setRange] = useState<StaySearch | null>(null);

  useEffect(() => onStaySearch((value) => setRange(value)), []);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: pensions.length };
    for (const pension of pensions) {
      const key = pension.stay_type ?? "pension";
      map[key] = (map[key] ?? 0) + 1;
    }
    return map;
  }, [pensions]);

  // 선택한 기간에 모든 옵션이 마감이면 그 숙소는 '마감'으로 본다.
  const closedByPension = useMemo(() => {
    const result: Record<string, boolean> = {};
    if (!range) return result;
    for (const pension of pensions) {
      const units = activeUnits(pension);
      if (units.length === 0) {
        result[pension.id] = false;
        continue;
      }
      result[pension.id] = units.every((unit) =>
        isRangeBlocked(new Set(blockedDates[unit.id] ?? []), range.checkIn, range.checkOut),
      );
    }
    return result;
  }, [pensions, blockedDates, range]);

  const visible = useMemo(
    () => (filter === "all" ? pensions : pensions.filter((pension) => (pension.stay_type ?? "pension") === filter)),
    [filter, pensions],
  );

  const closedCount = range ? visible.filter((pension) => closedByPension[pension.id]).length : 0;
  const openCount = range ? visible.length - closedCount : 0;

  return (
    <div>
      <div className="hide-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
            filter === "all" ? "bg-forest-700 text-cream-50" : "bg-white text-forest-600 ring-1 ring-cream-300 hover:bg-cream-100"
          }`}
        >
          전체 {counts.all}
        </button>
        {STAY_TYPE_OPTIONS.map((option) => {
          const count = counts[option.value] ?? 0;
          if (count === 0) return null;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                filter === option.value
                  ? "bg-forest-700 text-cream-50"
                  : "bg-white text-forest-600 ring-1 ring-cream-300 hover:bg-cream-100"
              }`}
            >
              {option.label} {count}
            </button>
          );
        })}
      </div>

      {range && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest-200 bg-forest-50/70 px-4 py-3">
          <p className="text-[13px] leading-relaxed text-forest-700">
            <strong className="font-semibold">{formatRange(range)}</strong> 기준 · 예약 가능 {openCount}곳
            {closedCount > 0 ? ` · 마감 ${closedCount}곳` : ""}
          </p>
          <div className="flex items-center gap-2">
            <a href="#inquiry" className="rounded-full bg-forest-700 px-3.5 py-1.5 text-[12px] font-semibold text-cream-50">
              이 날짜로 문의하기
            </a>
            <button
              type="button"
              onClick={() => setRange(null)}
              className="text-[11px] font-medium text-forest-500 underline underline-offset-2"
            >
              날짜 지우기
            </button>
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-cream-300 bg-white/60 px-6 py-14 text-center">
          <p className="text-[14px] font-semibold text-forest-700">아직 이 유형의 숙소를 준비 중입니다.</p>
          <p className="mt-1.5 text-[12px] text-forest-400">다른 유형을 선택하시거나 문의를 남겨 주세요.</p>
        </div>
      ) : (
        <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((pension) => (
            <PensionCard
              key={pension.id}
              pension={pension}
              rangeClosed={range ? Boolean(closedByPension[pension.id]) : false}
            />
          ))}
        </div>
      )}
    </div>
  );
}
