import { db } from "./supabase";
import { addDays, isDateString } from "./ical";
import type { BookingChannel } from "./ota";

export type BlockedRange = {
  pensionId: string;
  /** null이면 해당 숙소의 모든 옵션에 적용(옵션 미지정 문의) */
  unitId: string | null;
  source: BookingChannel;
  checkIn: string;
  checkOut: string;
  guestName?: string | null;
  amount?: number | null;
};

export type AvailabilityUnit = { id: string; pension_id: string };

function dateList(start: string, endExclusive: string, from: string, toExclusive: string): string[] {
  const dates: string[] = [];
  let cursor = start < from ? from : start;
  const limit = endExclusive < toExclusive ? endExclusive : toExclusive;
  let guard = 0;
  while (cursor < limit && guard < 400) {
    if (isDateString(cursor)) dates.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return dates;
}

/**
 * 기간 [from, to) 안의 확정 예약(문의)과 외부 차단(external_blocks)을 읽는다.
 * 소비자 달력·관리자 통합 달력·서버 중복 예약 검증에서 함께 쓴다.
 */
export async function getBlockedRanges(options: {
  from: string;
  to: string;
  pensionId?: string;
}): Promise<BlockedRange[]> {
  const { from, to, pensionId } = options;
  const ranges: BlockedRange[] = [];

  try {
    let inquiryQuery = db()
      .from("inquiries")
      .select("pension_id, unit_id, check_in, check_out, guest_name, status")
      .in("status", ["confirmed", "completed"])
      .not("check_in", "is", null)
      .not("check_out", "is", null)
      .lt("check_in", to)
      .gt("check_out", from);
    if (pensionId) inquiryQuery = inquiryQuery.eq("pension_id", pensionId);

    const { data: inquiryRows, error: inquiryError } = await inquiryQuery;
    if (inquiryError) throw inquiryError;
    for (const raw of inquiryRows ?? []) {
      const row = raw as {
        pension_id: string | null;
        unit_id: string | null;
        check_in: string | null;
        check_out: string | null;
        guest_name?: string | null;
      };
      if (!row.pension_id || !row.check_in || !row.check_out) continue;
      ranges.push({
        pensionId: row.pension_id,
        unitId: row.unit_id,
        source: "direct",
        checkIn: row.check_in,
        checkOut: row.check_out,
        guestName: row.guest_name ?? null,
      });
    }
  } catch (error) {
    console.error("[availability] 문의 차단 범위 조회 실패", error);
  }

  try {
    let blockQuery = db()
      .from("external_blocks")
      .select("pension_id, unit_id, source, check_in, check_out, guest_name, amount")
      .eq("status", "active")
      .lt("check_in", to)
      .gt("check_out", from);
    if (pensionId) blockQuery = blockQuery.eq("pension_id", pensionId);

    const { data: blockRows, error: blockError } = await blockQuery;
    if (blockError) throw blockError;
    for (const raw of blockRows ?? []) {
      const row = raw as {
        pension_id: string;
        unit_id: string | null;
        source: string;
        check_in: string;
        check_out: string;
        guest_name?: string | null;
        amount?: number | null;
      };
      ranges.push({
        pensionId: row.pension_id,
        unitId: row.unit_id,
        source: (row.source as BookingChannel) ?? "other",
        checkIn: row.check_in,
        checkOut: row.check_out,
        guestName: row.guest_name ?? null,
        amount: row.amount ?? null,
      });
    }
  } catch (error) {
    console.error("[availability] 외부 차단 범위 조회 실패", error);
  }

  return ranges;
}

/** 옵션(unit)별 마감 날짜(YYYY-MM-DD) 목록으로 펼친다. */
export function buildBlockedDateMap(
  units: AvailabilityUnit[],
  ranges: BlockedRange[],
  from: string,
  toExclusive: string,
): Record<string, string[]> {
  const map: Record<string, Set<string>> = {};
  for (const unit of units) map[unit.id] = new Set<string>();

  for (const range of ranges) {
    for (const unit of units) {
      const applies = range.unitId === unit.id || (range.unitId === null && range.pensionId === unit.pension_id);
      if (!applies) continue;
      for (const date of dateList(range.checkIn, range.checkOut, from, toExclusive)) {
        map[unit.id].add(date);
      }
    }
  }

  const result: Record<string, string[]> = {};
  for (const [unitId, set] of Object.entries(map)) {
    result[unitId] = Array.from(set).sort();
  }
  return result;
}

/** 소비자 화면용: 옵션별 마감 날짜 맵 */
export async function getBlockedDateMap(
  units: AvailabilityUnit[],
  from: string,
  toExclusive: string,
): Promise<Record<string, string[]>> {
  if (units.length === 0) return {};
  const ranges = await getBlockedRanges({ from, to: toExclusive });
  return buildBlockedDateMap(units, ranges, from, toExclusive);
}

export type CalendarEntry = {
  id: string;
  pensionId: string;
  unitId: string | null;
  pensionName: string;
  unitName: string;
  channel: BookingChannel;
  checkIn: string;
  checkOut: string;
  guestName: string | null;
  guests: number | null;
  amount: number | null;
  memo: string | null;
  pending: boolean;
};

export function monthRange(month: string): { start: string; end: string; nextMonth: string } {
  const [year, monthNumber] = month.split("-").map((part) => Number(part));
  const start = `${month}-01`;
  const next = new Date(Date.UTC(year, monthNumber, 1));
  const nextMonth = next.toISOString().slice(0, 10);
  return { start, end: nextMonth, nextMonth: nextMonth.slice(0, 7) };
}

function fullName(pensionName: string | undefined, unitName: string | undefined): { pensionName: string; unitName: string } {
  return { pensionName: pensionName ?? "숙소 미지정", unitName: unitName ?? "옵션 미지정" };
}

/** 관리자 통합 예약 달력: 해당 월에 걸치는 자체 문의 + 외부(에어비앤비·네이버·차단) 예약 */
export async function getCalendarEntries(month: string): Promise<CalendarEntry[]> {
  const { start, end: endExclusive } = monthRange(month);
  const entries: CalendarEntry[] = [];

  try {
    const [{ data: pensions }, { data: units }] = await Promise.all([
      db().from("pensions").select("id, name"),
      db().from("units").select("id, name, pension_id"),
    ]);
    const pensionNames = new Map<string, string>();
    for (const row of (pensions ?? []) as { id: string; name: string }[]) pensionNames.set(row.id, row.name);
    const unitNames = new Map<string, string>();
    for (const row of (units ?? []) as { id: string; name: string }[]) unitNames.set(row.id, row.name);

    const { data: inquiryRows, error: inquiryError } = await db()
      .from("inquiries")
      .select("id, pension_id, unit_id, unit_name, guest_name, check_in, check_out, guests, quoted_amount, admin_memo, status")
      .in("status", ["pending", "confirmed", "completed"])
      .not("check_in", "is", null)
      .not("check_out", "is", null)
      .lt("check_in", endExclusive)
      .gt("check_out", start);
    if (inquiryError) throw inquiryError;

    for (const raw of inquiryRows ?? []) {
      const row = raw as {
        id: string;
        pension_id: string | null;
        unit_id: string | null;
        unit_name: string | null;
        guest_name: string;
        check_in: string;
        check_out: string;
        guests: number | null;
        quoted_amount: number | null;
        admin_memo: string | null;
        status: string;
      };
      const names = fullName(
        row.pension_id ? pensionNames.get(row.pension_id) : undefined,
        row.unit_id ? unitNames.get(row.unit_id) ?? row.unit_name ?? undefined : row.unit_name ?? undefined,
      );
      entries.push({
        id: `inquiry-${row.id}`,
        pensionId: row.pension_id ?? "",
        unitId: row.unit_id,
        pensionName: names.pensionName,
        unitName: names.unitName,
        channel: "direct",
        checkIn: row.check_in,
        checkOut: row.check_out,
        guestName: row.guest_name,
        guests: row.guests,
        amount: row.quoted_amount,
        memo: row.admin_memo,
        pending: row.status === "pending",
      });
    }

    const { data: blockRows, error: blockError } = await db()
      .from("external_blocks")
      .select("id, pension_id, unit_id, source, guest_name, check_in, check_out, guests, amount, memo, summary")
      .eq("status", "active")
      .lt("check_in", endExclusive)
      .gt("check_out", start);
    if (blockError) throw blockError;

    for (const raw of blockRows ?? []) {
      const row = raw as {
        id: string;
        pension_id: string;
        unit_id: string;
        source: string;
        guest_name: string | null;
        check_in: string;
        check_out: string;
        guests: number | null;
        amount: number | null;
        memo: string | null;
        summary: string | null;
      };
      const names = fullName(pensionNames.get(row.pension_id), unitNames.get(row.unit_id));
      const channel = (row.source as BookingChannel) ?? "other";
      entries.push({
        id: `block-${row.id}`,
        pensionId: row.pension_id,
        unitId: row.unit_id,
        pensionName: names.pensionName,
        unitName: names.unitName,
        channel,
        checkIn: row.check_in,
        checkOut: row.check_out,
        guestName: row.guest_name ?? row.summary,
        guests: row.guests,
        amount: row.amount,
        memo: row.memo,
        pending: false,
      });
    }
  } catch (error) {
    console.error("[availability] 통합 달력 조회 실패", error);
  }

  return entries.sort((a, b) => a.checkIn.localeCompare(b.checkIn) || a.pensionName.localeCompare(b.pensionName));
}

export type UpcomingBlock = CalendarEntry & { blockId: string; source: string; uid: string };

/** 관리자 화면용: 오늘 이후 활성 외부 예약·차단 목록 */
export async function listUpcomingBlocks(limit = 40): Promise<UpcomingBlock[]> {
  try {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const [{ data: pensions }, { data: units }] = await Promise.all([
      db().from("pensions").select("id, name"),
      db().from("units").select("id, name"),
    ]);
    const pensionNames = new Map<string, string>();
    for (const row of (pensions ?? []) as { id: string; name: string }[]) pensionNames.set(row.id, row.name);
    const unitNames = new Map<string, string>();
    for (const row of (units ?? []) as { id: string; name: string }[]) unitNames.set(row.id, row.name);

    const { data, error } = await db()
      .from("external_blocks")
      .select("id, pension_id, unit_id, source, external_uid, summary, guest_name, check_in, check_out, guests, amount, memo")
      .eq("status", "active")
      .gte("check_out", today)
      .order("check_in", { ascending: true })
      .limit(limit);
    if (error) throw error;

    return ((data ?? []) as {
      id: string;
      pension_id: string;
      unit_id: string;
      source: string;
      external_uid: string;
      summary: string | null;
      guest_name: string | null;
      check_in: string;
      check_out: string;
      guests: number | null;
      amount: number | null;
      memo: string | null;
    }[]).map((row) => {
      const names = fullName(pensionNames.get(row.pension_id), unitNames.get(row.unit_id));
      const channel = (row.source as BookingChannel) ?? "other";
      const entry: UpcomingBlock = {
        id: `block-${row.id}`,
        blockId: row.id,
        pensionId: row.pension_id,
        unitId: row.unit_id,
        pensionName: names.pensionName,
        unitName: names.unitName,
        channel,
        checkIn: row.check_in,
        checkOut: row.check_out,
        guestName: row.guest_name ?? row.summary,
        guests: row.guests,
        amount: row.amount,
        memo: row.memo,
        pending: false,
        source: row.source,
        uid: row.external_uid,
      };
      return entry;
    });
  } catch (error) {
    console.error("[availability] 외부 예약 목록 조회 실패", error);
    return [];
  }
}

/** 서버 검증용: 해당 옵션(또는 숙소 전체)의 기간 겹침 여부 */
export async function hasBlockingOverlap(options: {
  pensionId: string | null;
  unitId: string | null;
  checkIn: string;
  checkOut: string;
}): Promise<boolean> {
  const { pensionId, unitId, checkIn, checkOut } = options;
  if (!checkIn || !checkOut) return false;
  const ranges = await getBlockedRanges({ from: checkIn, to: checkOut, pensionId: pensionId ?? undefined });
  return ranges.some((range) => {
    if (range.checkIn >= checkOut || range.checkOut <= checkIn) return false;
    if (range.unitId === null) return range.pensionId === pensionId || pensionId === null;
    if (unitId) return range.unitId === unitId;
    return pensionId !== null && range.pensionId === pensionId;
  });
}
