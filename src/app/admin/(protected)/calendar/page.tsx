import Link from "next/link";
import type { Metadata } from "next";
import CopyButton from "@/components/copy-button";
import { getAllPensions } from "@/lib/data";
import { getCalendarEntries, listUpcomingBlocks } from "@/lib/availability";
import { formatKrw, formatDateTime, monthInSeoul, todayInSeoul } from "@/lib/format";
import {
  BOOKING_CHANNEL_CHIP,
  BOOKING_CHANNEL_LABELS,
  CALENDAR_LEGEND,
  bookingChannelLabel,
  icalFeedUrl,
  siteUrl,
} from "@/lib/ota";
import { activeUnits } from "@/lib/stay";
import {
  cancelExternalBlock,
  deleteExternalBlock,
  registerExternalBlock,
  registerFromNaverAlert,
  syncIcalAction,
  updateExternalBlockAmount,
} from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "통합 예약 달력",
  robots: { index: false, follow: false },
};

type SearchParams = {
  month?: string;
  msg?: string;
  error?: string;
  added?: string;
  synced?: string;
  updated?: string;
};

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 네이버 예약 알림 파서가 읽는 형식의 예시. 손님이 보낸 본문을 그대로 붙여넣는 것이 원칙이고,
// 이 예시는 ‘어떤 모양이면 읽히는지’ 확인할 때만 쓴다.
const NAVER_ALERT_EXAMPLE = `[네이버 예약] 예약이 확정되었습니다.
예약자: 홍길동
체크인: 2026. 12. 25.
체크아웃: 2026. 12. 27.
인원: 2명
결제금액: 250,000원`;

function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split("-").map((part) => Number(part));
  const d = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function monthCells(month: string): (string | null)[][] {
  const [year, mon] = month.split("-").map((part) => Number(part));
  const first = new Date(Date.UTC(year, mon - 1, 1));
  const startWeekday = first.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: startWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${month}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export default async function AdminCalendarPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const month = params.month && /^\d{4}-\d{2}$/.test(params.month) ? params.month : monthInSeoul();
  const redirectTo = `/admin/calendar?month=${month}`;
  const today = todayInSeoul();

  const [pensions, entries, upcoming] = await Promise.all([
    getAllPensions(),
    getCalendarEntries(month),
    listUpcomingBlocks(30),
  ]);

  const unitOptions = pensions.flatMap((pension) =>
    activeUnits(pension).map((unit) => ({
      id: unit.id,
      label: `${pension.name} · ${unit.name}`,
      unit,
      pensionName: pension.name,
    })),
  );

  const [year, mon] = month.split("-").map((part) => Number(part));
  const weeks = monthCells(month);
  const monthEntries = entries;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">Unified Calendar</p>
          <h1 className="mt-1.5 font-serif text-2xl text-forest-900 sm:text-3xl">통합 예약 달력</h1>
          <p className="mt-1.5 text-[13px] text-forest-500">
            자체 예약 · 에어비앤비(iCal 동기화) · 네이버 예약 · 날짜 차단을 한 화면에서 확인하고 등록·동기화합니다.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/calendar?month=${shiftMonth(month, -1)}`}
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-[12px] font-semibold text-forest-600 hover:bg-cream-100"
          >
            ← 이전 달
          </Link>
          <span className="font-serif text-lg font-bold text-forest-800">
            {year}년 {mon}월
          </span>
          <Link
            href={`/admin/calendar?month=${shiftMonth(month, 1)}`}
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-[12px] font-semibold text-forest-600 hover:bg-cream-100"
          >
            다음 달 →
          </Link>
          <Link
            href="/admin/calendar"
            className="rounded-xl bg-cream-100 px-3 py-2 text-[12px] font-semibold text-forest-600 hover:bg-cream-200"
          >
            이번 달
          </Link>
        </div>
      </header>

      {params.msg && (
        <p
          className={`rounded-2xl border px-5 py-3.5 text-[13px] ${
            params.error
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {params.msg}
        </p>
      )}
      {params.error && !params.msg && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-[13px] text-red-700">
          처리 중 문제가 발생했습니다. 입력값을 확인해 주세요.
        </p>
      )}

      <section className="card overflow-hidden p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {CALENDAR_LEGEND.map((item) => (
              <span key={item.channel} className="inline-flex items-center gap-1.5 text-[12px] text-forest-600">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${BOOKING_CHANNEL_CHIP[item.channel].split(" ")[0]}`} />
                {item.label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 text-[12px] text-forest-400">
              점선 = 접수 대기(문의)
            </span>
          </div>
          <form action={syncIcalAction}>
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <button
              type="submit"
              className="rounded-xl bg-forest-700 px-4 py-2 text-[12px] font-semibold text-cream-50 hover:bg-forest-800"
            >
              ↻ 에어비앤비 iCal 전체 동기화
            </button>
          </form>
        </div>

        <div className="mt-4 overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((day, idx) => (
                <div
                  key={day}
                  className={`px-2 py-1.5 text-center text-[12px] font-semibold ${
                    idx === 0 ? "text-rose-500" : idx === 6 ? "text-sky-600" : "text-forest-500"
                  }`}
                >
                  {day}
                </div>
              ))}
              {weeks.flat().map((date, idx) => {
                if (!date) return <div key={`empty-${idx}`} className="min-h-[96px] rounded-xl bg-cream-50/60" />;
                const dayEntries = monthEntries.filter((entry) => entry.checkIn <= date && date < entry.checkOut);
                const isToday = date === today;
                const dayNumber = Number(date.slice(8, 10));
                return (
                  <div
                    key={date}
                    className={`min-h-[96px] rounded-xl border p-1.5 ${
                      isToday ? "border-clay-400 bg-clay-500/5" : "border-cream-200 bg-white"
                    }`}
                  >
                    <div className={`text-[11px] font-semibold ${isToday ? "text-clay-600" : "text-forest-500"}`}>
                      {dayNumber}
                    </div>
                    <div className="mt-1 space-y-1">
                      {dayEntries.slice(0, 4).map((entry) => (
                        <div
                          key={`${entry.id}-${date}`}
                          title={`${entry.pensionName} · ${entry.unitName} · ${bookingChannelLabel(entry.channel)}${
                            entry.guestName ? ` · ${entry.guestName}` : ""
                          } · ${entry.checkIn}~${entry.checkOut}`}
                          className={`truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium leading-tight ${
                            BOOKING_CHANNEL_CHIP[entry.channel]
                          } ${entry.pending ? "border border-dashed border-current opacity-70" : ""}`}
                        >
                          {entry.unitName} · {junctionLabel(entry.channel)}
                        </div>
                      ))}
                      {dayEntries.length > 4 && (
                        <div className="px-1 text-[10px] font-medium text-forest-500">+{dayEntries.length - 4}건 더</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-bold text-forest-900">에어비앤비 · 외부 iCal 연동 현황</h2>
            <p className="mt-1 text-[12px] text-forest-400">
              옵션별 에어비앤비 iCal 주소는 <Link href="/admin/pensions" className="font-semibold text-forest-600 underline">숙소·요금</Link>에서
              입력합니다. 아래 주소를 에어비앤비 호스트 달력의 ‘다른 캘린더 가져오기’에 붙여넣으면 우리 사이트 예약이 에어비앤비에 마감으로 표시됩니다.
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-2.5">
          {unitOptions.map((option) => {
            const unit = option.unit;
            const hasExternal = Boolean(unit.airbnb_ical_url || unit.other_ical_url);
            return (
              <li key={unit.id} className="rounded-2xl border border-cream-200 bg-cream-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-forest-800">{option.label}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-forest-500">
                      <span>에어비앤비: {unit.airbnb_ical_url ? "연결됨" : "미설정"}</span>
                      <span>기타 iCal: {unit.other_ical_url ? "연결됨" : "미설정"}</span>
                      <span>네이버 예약 URL: {unit.naver_booking_url ? "옵션 전용" : "숙소 공통/미설정"}</span>
                      {unit.ical_synced_at && (
                        <span>
                          최근 동기화 {formatDateTime(unit.ical_synced_at)}
                          {unit.ical_sync_result ? ` · ${unit.ical_sync_result}` : ""}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={icalFeedUrl(unit.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-cream-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-forest-600 hover:bg-cream-100"
                    >
                      내보내기 피드 보기
                    </a>
                    {hasExternal && (
                      <form action={syncIcalAction}>
                        <input type="hidden" name="unitId" value={unit.id} />
                        <input type="hidden" name="redirectTo" value={redirectTo} />
                        <button
                          type="submit"
                          className="rounded-lg bg-forest-700 px-2.5 py-1.5 text-[11px] font-semibold text-cream-50 hover:bg-forest-800"
                        >
                          ↻ 지금 동기화
                        </button>
                      </form>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="min-w-0 flex-1 truncate rounded-lg bg-white px-3 py-1.5 font-mono text-[11px] text-forest-600 ring-1 ring-cream-200">
                    내보내기: {icalFeedUrl(unit.id)}
                  </p>
                  <CopyButton value={icalFeedUrl(unit.id)} label="내보내기 주소 복사" doneLabel="복사됨" size="sm" />
                </div>
                {(unit.airbnb_ical_url || unit.other_ical_url) && (
                  <p className="mt-1 truncate rounded-lg bg-white px-3 py-1.5 font-mono text-[11px] text-forest-400 ring-1 ring-cream-200">
                    가져오기: {unit.airbnb_ical_url ?? unit.other_ical_url}
                  </p>
                )}
              </li>
            );
          })}
          {unitOptions.length === 0 && (
            <li className="rounded-xl bg-cream-100 px-4 py-3 text-[12px] text-forest-500">등록된 옵션이 없습니다.</li>
          )}
        </ul>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-serif text-lg font-bold text-forest-900">네이버 예약 알림 → 자동 등록</h2>
          <p className="mt-1 text-[12px] leading-relaxed text-forest-400">
            네이버 예약 확정 문자·메일 본문을 그대로 붙여넣으면 예약자 · 체크인/체크아웃 · 인원 · 결제 금액을 읽어
            예약을 등록하고 해당 날짜를 마감 처리합니다.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-cream-100/70 px-3.5 py-2.5">
            <p className="text-[12px] text-forest-600">어떤 모양이면 읽히는지 볼 때만 쓰는 예시 본문입니다.</p>
            <CopyButton value={NAVER_ALERT_EXAMPLE} label="예시 본문 복사" size="sm" />
          </div>
          <form action={registerFromNaverAlert} className="mt-4 space-y-3">
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <div>
              <label className="label" htmlFor="naverAlertUnit">
                옵션 선택 *
              </label>
              <select id="naverAlertUnit" name="unitId" required className="field !py-2.5 text-[13px]" defaultValue="">
                <option value="">옵션을 선택해 주세요</option>
                {unitOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="naverAlertText">
                네이버 예약 알림 본문 *
              </label>
              <textarea
                id="naverAlertText"
                name="alertText"
                rows={6}
                required
                className="field resize-y !py-2.5 text-[12px]"
                placeholder={"예) [네이버 예약] 예약이 확정되었습니다.\n예약자: 홍길동\n체크인: 2026. 12. 25.\n체크아웃: 2026. 12. 27.\n인원: 2명\n결제금액: 250,000원"}
              />
            </div>
            <button type="submit" className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-[12px] font-semibold text-white hover:bg-emerald-700">
              알림 분석 후 예약 등록
            </button>
          </form>
        </div>

        <div className="card p-5">
          <h2 className="font-serif text-lg font-bold text-forest-900">직접 등록 · 날짜 차단</h2>
          <p className="mt-1 text-[12px] leading-relaxed text-forest-400">
            네이버·에어비앤비 예약을 직접 넣거나, 단순 마감(휴무·점검) 날짜를 차단할 때 사용합니다.
          </p>
          <form action={registerExternalBlock} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <div className="sm:col-span-2">
              <label className="label" htmlFor="blockUnit">
                옵션 선택 *
              </label>
              <select id="blockUnit" name="unitId" required className="field !py-2.5 text-[13px]" defaultValue="">
                <option value="">옵션을 선택해 주세요</option>
                {unitOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="blockChannel">
                구분 *
              </label>
              <select id="blockChannel" name="channel" className="field !py-2.5 text-[13px]" defaultValue="naver">
                <option value="naver">네이버 예약</option>
                <option value="airbnb">에어비앤비 예약 (수동)</option>
                <option value="other">기타 외부 예약</option>
                <option value="block">날짜 차단 (마감)</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="blockGuest">
                예약자명 (차단 시 비움)
              </label>
              <input id="blockGuest" name="guestName" maxLength={80} className="field !py-2.5 text-[13px]" placeholder="예: 홍길동" />
            </div>
            <div>
              <label className="label" htmlFor="blockCheckIn">
                체크인 *
              </label>
              <input id="blockCheckIn" name="checkIn" type="date" required className="field !py-2.5 text-[13px]" />
            </div>
            <div>
              <label className="label" htmlFor="blockCheckOut">
                체크아웃 *
              </label>
              <input id="blockCheckOut" name="checkOut" type="date" required className="field !py-2.5 text-[13px]" />
            </div>
            <div>
              <label className="label" htmlFor="blockGuests">
                인원
              </label>
              <input id="blockGuests" name="guests" type="number" min={1} max={80} className="field !py-2.5 text-[13px]" placeholder="예: 2" />
            </div>
            <div>
              <label className="label" htmlFor="blockAmount">
                금액(원)
              </label>
              <input id="blockAmount" name="amount" inputMode="numeric" className="field !py-2.5 text-[13px]" placeholder="예: 250000" />
            </div>
            <div>
              <label className="label" htmlFor="blockPhone">
                연락처
              </label>
              <input id="blockPhone" name="phone" maxLength={30} className="field !py-2.5 text-[13px]" placeholder="010-0000-0000" />
            </div>
            <div>
              <label className="label" htmlFor="blockMemo">
                메모
              </label>
              <input id="blockMemo" name="memo" maxLength={500} className="field !py-2.5 text-[13px]" placeholder="예약번호 등" />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="w-full rounded-xl bg-forest-700 px-4 py-2.5 text-[12px] font-semibold text-cream-50 hover:bg-forest-800">
                등록 · 날짜 마감
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-cream-200 px-5 py-4">
          <div>
            <h2 className="font-serif text-lg font-bold text-forest-900">다가오는 외부 예약 · 날짜 차단</h2>
            <p className="mt-0.5 text-[12px] text-forest-400">
              에어비앤비 iCal로 들어온 예약의 금액은 여기서 입력하면 수익·수수료 탭에 반영됩니다.
            </p>
          </div>
          <span className="text-[12px] text-forest-400">{upcoming.length}건</span>
        </div>

        {upcoming.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-forest-400">
            예정된 외부 예약·차단이 없습니다. 에어비앤비 iCal을 연결하고 동기화하거나 위에서 네이버 예약을 등록해 보세요.
          </p>
        ) : (
          <ul className="divide-y divide-cream-200">
            {upcoming.map((item) => (
              <li key={item.blockId} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${BOOKING_CHANNEL_CHIP[item.channel]}`}>
                      {bookingChannelLabel(item.channel)}
                    </span>
                    <span className="text-[13px] font-semibold text-forest-800">
                      {item.pensionName} · {item.unitName}
                    </span>
                    <span className="text-[12px] text-forest-500">
                      {item.checkIn} ~ {item.checkOut}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-forest-500">
                    {item.guestName ?? "예약자 미상"}
                    {item.guests ? ` · ${item.guests}명` : ""}
                    {item.amount != null ? ` · ${formatKrw(item.amount)}` : " · 금액 미입력"}
                    {item.memo ? ` · ${item.memo}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {item.channel !== "block" && (
                    <form action={updateExternalBlockAmount} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={item.blockId} />
                      <input type="hidden" name="redirectTo" value={redirectTo} />
                      <input
                        name="amount"
                        defaultValue={item.amount ?? ""}
                        inputMode="numeric"
                        placeholder="금액(원)"
                        aria-label={`${item.unitName} 예약 금액`}
                        className="field !w-28 !py-1.5 text-[12px]"
                      />
                      <button
                        type="submit"
                        className="rounded-lg border border-cream-300 px-2 py-1 text-[11px] font-semibold text-forest-600 hover:bg-cream-100"
                      >
                        금액 저장
                      </button>
                    </form>
                  )}
                  {item.channel !== "block" && (
                    <form action={cancelExternalBlock}>
                      <input type="hidden" name="id" value={item.blockId} />
                      <input type="hidden" name="redirectTo" value={redirectTo} />
                      <button
                        type="submit"
                        className="rounded-lg border border-stone-300 px-2 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-50"
                      >
                        취소(마감 해제)
                      </button>
                    </form>
                  )}
                  <form action={deleteExternalBlock}>
                    <input type="hidden" name="id" value={item.blockId} />
                    <input type="hidden" name="redirectTo" value={redirectTo} />
                    <button
                      type="submit"
                      className="rounded-lg border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                    >
                      삭제
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="rounded-2xl border border-cream-200 bg-white px-5 py-4 text-[12px] leading-relaxed text-forest-500">
        <strong className="font-semibold text-forest-700">연동 방법</strong> — ① 에어비앤비 호스트 → 캘린더 → ‘다른 캘린더’에서
        에어비앤비 iCal 주소를 복사해 <Link href="/admin/pensions" className="underline">숙소·요금</Link>의 옵션에 저장하면
        예약이 자동으로 이 달력에 들어옵니다. ② 같은 화면의 옵션별 ‘내보내기 피드’ 주소
        (<code className="rounded bg-cream-100 px-1">{siteUrl()}/api/ical/옵션ID</code>)를 에어비앤비 ‘캘린더 가져오기’에
        추가하면 자체 예약·네이버 예약·차단 날짜가 에어비앤비에 마감으로 반영됩니다. ③ 네이버 예약은 알림 본문을
        붙여넣어 등록하거나 {BOOKING_CHANNEL_LABELS.naver}으로 직접 등록합니다.
      </p>
    </div>
  );
}

function junctionLabel(channel: keyof typeof BOOKING_CHANNEL_LABELS): string {
  switch (channel) {
    case "direct":
      return "자체";
    case "airbnb":
      return "에어비앤비";
    case "naver":
      return "네이버";
    case "other":
      return "기타";
    case "block":
      return "차단";
    default:
      return channel;
  }
}
