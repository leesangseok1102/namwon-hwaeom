"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CHANNEL_COOKIE } from "@/components/channel-tracker";
import DictationTextarea from "@/components/dictation-textarea";
import { formatKrw } from "@/lib/format";
import { receiptOf } from "@/lib/inquiry";
import { isRangeBlocked, onCourseSelect, onInquiryTarget, onStaySearch } from "@/lib/stay-search";

type UnitOption = {
  id: string;
  name: string;
  capacity: string | null;
  base_price: number | null;
  weekend_price: number | null;
  unit_type: string;
};

export type PensionOption = {
  id: string;
  name: string;
  slug: string;
  units: UnitOption[];
};

type Props = {
  pensions: PensionOption[];
  defaultPensionSlug?: string;
  defaultUnitId?: string;
  /** 코스 문의 — 코스 카드에서 넘어오면 코스 이름을 먼저 보여 준다. */
  course?: { slug: string; title: string } | null;
  /** 옵션(unit)별 마감 날짜(YYYY-MM-DD). 자체 확정 예약 + 에어비앤비 iCal + 네이버 예약 + 차단 */
  blockedDates?: Record<string, string[]>;
};

type State =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | { kind: "done"; receipt: string; pensionName: string; unitName: string | null; courseTitle: string | null };

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function seoulDateString(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addDaysStr(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split("-").map((part) => Number(part));
  const d = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function monthCells(month: string): (string | null)[] {
  const [year, mon] = month.split("-").map((part) => Number(part));
  const firstWeekday = new Date(Date.UTC(year, mon - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${month}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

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

export default function InquiryForm({
  pensions,
  defaultPensionSlug,
  defaultUnitId,
  course = null,
  blockedDates = {},
}: Props) {
  const [courseSlug, setCourseSlug] = useState(course?.slug ?? "");
  const [courseLabel, setCourseLabel] = useState(course?.title ?? "");

  // 코스 카드의 ‘이 코스로 예약 문의’를 누르면 그 코스가 여기로 들어온다.
  useEffect(
    () =>
      onCourseSelect((slug) => {
        setCourseSlug(slug);
        setCourseLabel(course && course.slug === slug ? course.title : slug);
      }),
    [course],
  );

  const initialPensionId = useMemo(() => {
    const matched = pensions.find((pension) => pension.slug === defaultPensionSlug);
    return matched?.id ?? "";
  }, [pensions, defaultPensionSlug]);

  // 숙소를 고르면 첫 옵션을 자동으로 잡아 달력이 바로 보이게 한다.
  const initialUnitId = useMemo(() => {
    if (defaultUnitId) return defaultUnitId;
    const matched = pensions.find((pension) => pension.id === initialPensionId);
    return matched?.units?.[0]?.id ?? "";
  }, [defaultUnitId, initialPensionId, pensions]);

  const today = useMemo(() => seoulDateString(new Date()), []);

  const [pensionId, setPensionId] = useState(initialPensionId);
  const [unitId, setUnitId] = useState(initialUnitId);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [calendarMonth, setCalendarMonth] = useState(() => today.slice(0, 7));
  const [rangeMessage, setRangeMessage] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);

  // 첫 화면의 ‘체크인·체크아웃·인원’ 검색 값을 그대로 받아 채운다.
  useEffect(
    () =>
      onStaySearch(({ checkIn: from, checkOut: to, guests: people }) => {
        setCheckIn(from);
        setCheckOut(to);
        setGuests(people);
        setRangeMessage("");
        setCalendarMonth(from.slice(0, 7));
      }),
    [],
  );

  // /?pension=...&unit=... 로 들어오거나 숙소 카드의 ‘예약 문의’를 누르면 그 숙소·옵션을 골라 둔다.
  useEffect(() => {
    function select(slug: string | null, unit: string | null) {
      const matched =
        pensions.find((pension) => pension.slug === slug) ??
        pensions.find((pension) => pension.units.some((item) => item.id === unit));
      if (!matched) return;
      setPensionId(matched.id);
      setUnitId(unit && matched.units.some((item) => item.id === unit) ? unit : matched.units[0]?.id ?? "");
    }

    const params = new URLSearchParams(window.location.search);
    select(params.get("pension"), params.get("unit"));

    return onInquiryTarget(({ pensionSlug, unitId }) => select(pensionSlug, unitId ?? null));
  }, [pensions]);

  const selectedPension = pensions.find((pension) => pension.id === pensionId) ?? null;
  const units = selectedPension?.units ?? [];
  const selectedUnit = units.find((unit) => unit.id === unitId) ?? null;

  const blockedSet = useMemo(() => {
    if (!selectedUnit) return new Set<string>();
    return new Set(blockedDates[selectedUnit.id] ?? []);
  }, [selectedUnit, blockedDates]);

  function onPensionChange(value: string) {
    setPensionId(value);
    const next = pensions.find((pension) => pension.id === value);
    setUnitId(next?.units?.[0]?.id ?? "");
    setRangeMessage("");
  }

  function onUnitChange(value: string) {
    setUnitId(value);
    setRangeMessage("");
    if (value) setCalendarMonth(today.slice(0, 7));
  }

  function onPickDate(date: string) {
    if (!selectedUnit) return;
    if (date < today) return;
    if (blockedSet.has(date)) {
      setRangeMessage("선택한 날짜는 예약 마감된 날입니다.");
      return;
    }
    setRangeMessage("");

    if (!checkIn || (checkIn && checkOut) || date <= checkIn) {
      setCheckIn(date);
      setCheckOut("");
      return;
    }

    // 체크인 ~ 체크아웃 사이에 마감된 날이 있으면 선택할 수 없다.
    let cursor = checkIn;
    while (cursor < date) {
      if (blockedSet.has(cursor)) {
        setRangeMessage("선택한 기간에 예약 마감된 날이 있습니다. 다른 기간을 선택해 주세요.");
        setCheckIn(date);
        setCheckOut("");
        return;
      }
      cursor = addDaysStr(cursor, 1);
    }
    setCheckOut(date);
  }

  const nights = checkIn && checkOut ? Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000) : 0;

  // 날짜를 직접 입력해도 마감일을 건너뛰지 못하게 미리 알려 준다(서버에서도 다시 검증).
  const rangeBlocked = Boolean(checkIn && checkOut && isRangeBlocked(blockedSet, checkIn, checkOut));
  const capacityMax = useMemo(() => {
    const numbers = (selectedUnit?.capacity ?? "").match(/\d+/g);
    return numbers && numbers.length > 0 ? Math.max(...numbers.map(Number)) : null;
  }, [selectedUnit]);
  const overCapacity = Boolean(capacityMax && guests > capacityMax);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const channel = readChannelCookie();

    const payload = {
      pensionId,
      unitId,
      course: courseSlug || null,
      guestName: String(formData.get("guestName") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      checkIn: checkIn || String(formData.get("checkIn") ?? ""),
      checkOut: checkOut || String(formData.get("checkOut") ?? ""),
      guests: String(formData.get("guests") ?? ""),
      message: String(formData.get("message") ?? ""),
      consent: formData.get("consent") === "on",
      website: String(formData.get("website") ?? ""),
      channel: channel.channel ?? "direct",
      utmSource: channel.utmSource ?? null,
      utmMedium: channel.utmMedium ?? null,
      utmCampaign: channel.utmCampaign ?? null,
      referrer: channel.referrer ?? null,
      landingPath: channel.landingPath ?? null,
    };

    setSubmitting(true);
    setState({ kind: "idle" });

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok?: boolean; id?: string; error?: string };

      if (!response.ok || !result.ok) {
        setState({ kind: "error", message: result.error ?? "접수에 실패했습니다. 잠시 후 다시 시도해 주세요." });
        return;
      }

      const receipt = receiptOf(result.id ?? "");
      setState({
        kind: "done",
        receipt,
        pensionName: selectedPension?.name ?? "숙소 미지정",
        unitName: selectedUnit?.name ?? null,
        courseTitle: courseLabel || null,
      });
      form.reset();
      setUnitId("");
      setPensionId("");
      setCheckIn("");
      setCheckOut("");
      setRangeMessage("");
    } catch {
      setState({ kind: "error", message: "네트워크 오류로 접수하지 못했습니다. 잠시 후 다시 시도해 주세요." });
    } finally {
      setSubmitting(false);
    }
  }

  if (state.kind === "done") {
    return (
      <div className="card flex flex-col items-center px-6 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest-100 text-forest-700">
          <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h3 className="mt-5 font-serif text-2xl font-bold text-forest-800">문의가 접수되었습니다</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-forest-600">
          {state.courseTitle ? `‘${state.courseTitle}’ 코스 · ` : ""}
          {state.pensionName}
          {state.unitName ? ` · ${state.unitName}` : ""} 문의로 접수했습니다. 남겨 주신 연락처로 확인 후
          순차적으로 연락드리겠습니다.
        </p>
        {state.receipt && (
          <p className="mt-4 rounded-full bg-cream-100 px-4 py-2 text-[13px] font-semibold text-forest-700">
            접수번호 {state.receipt}
          </p>
        )}
        <p className="mt-4 max-w-sm text-[12px] leading-relaxed text-forest-500">
          담당자가 답변을 남기면 ‘문의 확인’에서 접수번호와 연락처 뒷자리를 넣어 글과 🔊 소리로 들을 수 있습니다.
        </p>
        <div className="mt-5 flex flex-col items-center gap-2 sm:flex-row">
          {state.receipt && (
            <Link href={`/inquiry?receipt=${state.receipt}`} className="btn-primary !py-2.5">
              내 문의 확인하기
            </Link>
          )}
          <button type="button" onClick={() => setState({ kind: "idle" })} className="btn-ghost !py-2.5">
            새 문의 작성
          </button>
        </div>
      </div>
    );
  }

  const cells = monthCells(calendarMonth);
  const [calYear, calMonth] = calendarMonth.split("-");
  const todayMonth = today.slice(0, 7);

  return (
    <form onSubmit={onSubmit} className="card p-6 sm:p-8" noValidate={false}>
      {courseSlug && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-forest-200 bg-forest-50/70 px-4 py-3">
          <p className="text-[13px] leading-relaxed text-forest-700">
            <span className="font-semibold">코스 문의</span> · {courseLabel || courseSlug}
          </p>
          <button
            type="button"
            onClick={() => {
              setCourseSlug("");
              setCourseLabel("");
            }}
            className="text-[11px] font-medium text-forest-500 underline underline-offset-2"
          >
            코스 빼기
          </button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="pensionId">
            숙소
          </label>
          <select
            id="pensionId"
            name="pensionId"
            value={pensionId}
            onChange={(event) => onPensionChange(event.target.value)}
            className="field"
          >
            <option value="">상담 후 결정할게요</option>
            {pensions.map((pension) => (
              <option key={pension.id} value={pension.id}>
                {pension.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="unitId">
            객실 · 사이트 옵션
          </label>
          <select
            id="unitId"
            name="unitId"
            value={unitId}
            onChange={(event) => onUnitChange(event.target.value)}
            className="field disabled:bg-cream-100 disabled:text-forest-400"
            disabled={units.length === 0}
          >
            <option value="">{units.length === 0 ? "숙소를 먼저 선택해 주세요" : "옵션 상담"}</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
                {unit.base_price ? ` · ${formatKrw(unit.base_price)}~` : " · 상담"}
              </option>
            ))}
          </select>
          {selectedUnit && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-forest-500">
              {selectedUnit.capacity ? `${selectedUnit.capacity} 기준 · ` : ""}
              {selectedUnit.base_price ? `주중 ${formatKrw(selectedUnit.base_price)}` : "요금 상담"}
              {selectedUnit.weekend_price ? ` / 주말 ${formatKrw(selectedUnit.weekend_price)}` : ""}
            </p>
          )}
        </div>

        {selectedUnit ? (
          <div className="sm:col-span-2 rounded-2xl border border-cream-200 bg-cream-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-semibold text-forest-700">예약 가능 달력</p>
                <p className="mt-0.5 text-[11px] text-forest-400">
                  날짜를 누르면 체크인 → 체크아웃이 선택됩니다. 회색·취소선 날짜는 예약 마감입니다.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCalendarMonth(shiftMonth(calendarMonth, -1))}
                  disabled={calendarMonth <= todayMonth}
                  className="rounded-lg border border-cream-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-forest-600 disabled:opacity-30"
                  aria-label="이전 달"
                >
                  ←
                </button>
                <span className="min-w-[92px] text-center text-[13px] font-semibold text-forest-800">
                  {calYear}년 {Number(calMonth)}월
                </span>
                <button
                  type="button"
                  onClick={() => setCalendarMonth(shiftMonth(calendarMonth, 1))}
                  className="rounded-lg border border-cream-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-forest-600"
                  aria-label="다음 달"
                >
                  →
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1">
              {WEEKDAYS.map((day, idx) => (
                <div
                  key={day}
                  className={`py-1 text-center text-[11px] font-semibold ${
                    idx === 0 ? "text-rose-500" : idx === 6 ? "text-sky-600" : "text-forest-500"
                  }`}
                >
                  {day}
                </div>
              ))}
              {cells.map((date, idx) => {
                if (!date) return <div key={`blank-${idx}`} className="h-10 rounded-lg" />;
                const isPast = date < today;
                const isBlocked = blockedSet.has(date);
                const isStart = date === checkIn;
                const isEnd = date === checkOut;
                const inRange = Boolean(checkIn && checkOut && date > checkIn && date < checkOut);
                const isSelected = isStart || isEnd || inRange;
                const dayNumber = Number(date.slice(8, 10));
                return (
                  <button
                    key={date}
                    type="button"
                    onClick={() => onPickDate(date)}
                    disabled={isPast || isBlocked}
                    aria-label={`${date}${isBlocked ? " 예약 마감" : ""}`}
                    className={`flex h-10 flex-col items-center justify-center rounded-lg text-[12px] transition ${
                      isSelected
                        ? "bg-forest-700 font-semibold text-cream-50"
                        : isBlocked
                          ? "cursor-not-allowed bg-stone-200/70 text-stone-400 line-through"
                          : isPast
                            ? "cursor-default text-forest-300"
                            : "bg-white text-forest-700 ring-1 ring-cream-200 hover:bg-forest-50"
                    } ${date === today && !isSelected ? "outline outline-1 outline-clay-400" : ""}`}
                  >
                    <span>{dayNumber}</span>
                    {isBlocked && <span className="text-[9px] leading-none">마감</span>}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-forest-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded bg-stone-300" /> 마감 (자체 예약 · 에어비앤비 · 네이버 예약)
              </span>
              <span>
                {checkIn ? (
                  <>
                    선택: <strong className="font-semibold text-forest-700">{checkIn}</strong>
                    {checkOut ? ` ~ ${checkOut} (${nights}박)` : " ~ 체크아웃 선택"}
                  </>
                ) : (
                  "체크인 날짜를 선택해 주세요"
                )}
              </span>
            </div>
            {rangeMessage && <p className="mt-2 text-[12px] font-medium text-clay-600">{rangeMessage}</p>}
            {(checkIn || checkOut) && (
              <button
                type="button"
                onClick={() => {
                  setCheckIn("");
                  setCheckOut("");
                  setRangeMessage("");
                }}
                className="mt-2 text-[11px] font-medium text-forest-400 underline"
              >
                날짜 선택 지우기
              </button>
            )}
          </div>
        ) : (
          <div className="sm:col-span-2 rounded-xl bg-cream-100/70 px-4 py-3 text-[12px] text-forest-500">
            숙소와 옵션을 선택하면 예약 마감 날짜(자체 예약 · 에어비앤비 · 네이버 예약)가 표시된 달력으로 날짜를 고를 수 있습니다.
          </div>
        )}

        <div>
          <label className="label" htmlFor="guestName">
            성함 <span className="text-clay-500">*</span>
          </label>
          <input id="guestName" name="guestName" required maxLength={40} className="field" placeholder="홍길동" autoComplete="name" />
        </div>

        <div>
          <label className="label" htmlFor="phone">
            연락처 <span className="text-clay-500">*</span>
          </label>
          <input
            id="phone"
            name="phone"
            required
            inputMode="tel"
            maxLength={20}
            className="field"
            placeholder="010-0000-0000"
            autoComplete="tel"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="label" htmlFor="email">
            이메일 <span className="text-forest-400">(선택)</span>
          </label>
          <input id="email" name="email" type="email" maxLength={120} className="field" placeholder="name@example.com" autoComplete="email" />
        </div>

        <div>
          <label className="label" htmlFor="checkIn">
            체크인
          </label>
          <input
            id="checkIn"
            name="checkIn"
            type="date"
            min={today}
            value={checkIn}
            onChange={(event) => {
              const value = event.target.value;
              setCheckIn(value);
              setCheckOut("");
              setRangeMessage(blockedSet.has(value) ? "선택한 날짜는 예약 마감된 날입니다." : "");
            }}
            className="field"
          />
        </div>

        <div>
          <label className="label" htmlFor="checkOut">
            체크아웃
          </label>
          <input
            id="checkOut"
            name="checkOut"
            type="date"
            min={checkIn || today}
            value={checkOut}
            onChange={(event) => {
              const value = event.target.value;
              setCheckOut(value);
              setRangeMessage(
                value && value <= checkIn
                  ? "체크아웃은 체크인 다음 날 이후로 골라 주세요."
                  : value && blockedSet.has(value)
                    ? "체크아웃 날짜에 마감된 날이 포함되어 있습니다."
                    : "",
              );
            }}
            className="field"
          />
        </div>

        <div>
          <label className="label" htmlFor="guests">
            인원
          </label>
          <input
            id="guests"
            name="guests"
            type="number"
            min={1}
            max={80}
            value={guests}
            onChange={(event) => setGuests(Math.max(1, Math.min(80, Number(event.target.value) || 1)))}
            className="field"
          />
          {overCapacity && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-clay-600">
              이 옵션은 {selectedUnit?.capacity} 기준입니다. 인원이 넘으면 담당자가 추가 요금·다른 옵션을 안내드립니다.
            </p>
          )}
        </div>

        <div className="flex items-end">
          <p className="pb-1 text-[12px] leading-relaxed text-forest-400">
            객실·독채는 1실(1동) 기준으로 접수됩니다.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label className="label" htmlFor="message">
            요청사항
          </label>
          <DictationTextarea
            id="message"
            name="message"
            rows={4}
            maxLength={1000}
            className="field resize-y"
            placeholder="이용 인원, 원하는 객실, 도착 시간 등 편하게 적어 주세요."
            buttonLabel="말로 문의하기"
            hint="마이크를 누르고 말하면 글로 바뀝니다. 여러 번 나눠 말해도 이어서 붙습니다."
          />
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">website</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <label className="sm:col-span-2 flex items-start gap-2.5 text-[13px] leading-relaxed text-forest-600">
          <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 rounded border-cream-300 text-forest-700 focus:ring-forest-500" />
          <span>
            문의 응대를 위해 이름·연락처를 수집합니다. 응대 완료 후 1년간 보관하고 파기합니다.
            <span className="text-clay-500"> *</span>
          </span>
        </label>
      </div>

      {state.kind === "error" && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {state.message}
        </p>
      )}

      {rangeBlocked && (
        <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          선택하신 기간에 예약 마감된 날짜가 있습니다. 달력에서 다른 날짜를 골라 주세요.
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || rangeBlocked}
        className="btn-primary mt-6 w-full !py-3.5 disabled:opacity-60"
      >
        {submitting ? "접수 중..." : "숙박 문의 보내기"}
      </button>
      <p className="mt-3 text-center text-[12px] leading-relaxed text-forest-400">
        접수 후 담당자가 확인해 전화·문자로 회신드립니다. 온라인 결제는 아직 없고, 일정·요금을 안내드린 뒤 입금으로
        확정합니다.
      </p>
    </form>
  );
}
