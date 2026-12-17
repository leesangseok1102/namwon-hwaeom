import { db } from "./supabase";
import { parseIcal, type ParsedIcalEvent } from "./ical";

export type IcalSource = "airbnb" | "other";

export type SyncUnitResult = {
  unitId: string;
  unitName: string;
  pensionName: string;
  source: IcalSource;
  ok: boolean;
  total: number;
  added: number;
  updated: number;
  cancelled: number;
  error?: string;
};

export type SyncSummary = {
  ok: boolean;
  syncedAt: string;
  results: SyncUnitResult[];
  message: string;
};

type UnitRow = {
  id: string;
  name: string;
  pension_id: string;
  airbnb_ical_url: string | null;
  other_ical_url: string | null;
  pensions?: { name?: string } | null;
};

function isSafeExternalUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { ok: false, error: "URL 형식이 올바르지 않습니다." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "http/https 주소만 동기화할 수 있습니다." };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return { ok: false, error: "내부 주소는 동기화할 수 없습니다." };
  }
  return { ok: true, url: parsed.toString() };
}

async function syncOneUnitSource(
  unit: UnitRow,
  source: IcalSource,
  url: string,
): Promise<SyncUnitResult> {
  const base: SyncUnitResult = {
    unitId: unit.id,
    unitName: unit.name,
    pensionName: unit.pensions?.name ?? "숙소",
    source,
    ok: false,
    total: 0,
    added: 0,
    updated: 0,
    cancelled: 0,
  };

  const checked = isSafeExternalUrl(url);
  if (!checked.ok) return { ...base, error: checked.error };

  let text: string;
  try {
    const response = await fetch(checked.url, {
      headers: {
        accept: "text/calendar, text/plain, */*",
        "user-agent": "NamwonHwaeom-iCalSync/1.0 (+https://namwon-hwaeom.vercel.app)",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      return { ...base, error: `외부 캘린더 응답 오류 (HTTP ${response.status})` };
    }
    text = await response.text();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { ...base, error: `외부 캘린더를 불러오지 못했습니다: ${reason.slice(0, 120)}` };
  }

  if (!/BEGIN:VCALENDAR/i.test(text)) {
    return { ...base, error: "응답이 iCal(VCALENDAR) 형식이 아닙니다." };
  }

  const events: ParsedIcalEvent[] = parseIcal(text).slice(0, 800);
  const client = db();

  const { data: existingRows, error: existingError } = await client
    .from("external_blocks")
    .select("id, external_uid, status, check_in, check_out, summary")
    .eq("unit_id", unit.id)
    .eq("source", source);
  if (existingError) {
    console.error("[sync-ical] 기존 동기화 행 조회 실패", existingError);
    return { ...base, error: "기존 동기화 기록을 읽지 못했습니다." };
  }

  const existing = new Map<string, { id: string; status: string; check_in: string; check_out: string; summary: string | null }>();
  for (const row of (existingRows ?? []) as { id: string; external_uid: string; status: string; check_in: string; check_out: string; summary: string | null }[]) {
    existing.set(row.external_uid, row);
  }

  const seen = new Set<string>();
  const toInsert: Record<string, unknown>[] = [];
  let updated = 0;

  for (const event of events) {
    const uid = event.uid.slice(0, 200);
    if (seen.has(uid)) continue;
    seen.add(uid);
    const prev = existing.get(uid);
    if (!prev) {
      toInsert.push({
        pension_id: unit.pension_id,
        unit_id: unit.id,
        source,
        external_uid: uid,
        summary: event.summary,
        check_in: event.start,
        check_out: event.end,
        status: "active",
        raw: event,
      });
      continue;
    }
    const changed =
      prev.status !== "active" ||
      prev.check_in !== event.start ||
      prev.check_out !== event.end ||
      (prev.summary ?? null) !== (event.summary ?? null);
    if (changed) {
      const { error } = await client
        .from("external_blocks")
        .update({
          check_in: event.start,
          check_out: event.end,
          summary: event.summary,
          status: "active",
          raw: event,
          updated_at: new Date().toISOString(),
        })
        .eq("id", prev.id);
      if (!error) updated += 1;
    }
  }

  let added = 0;
  if (toInsert.length > 0) {
    const { error: insertError, count } = await client
      .from("external_blocks")
      .upsert(toInsert, { onConflict: "unit_id,source,external_uid", ignoreDuplicates: false, count: "exact" });
    if (insertError) {
      console.error("[sync-ical] 외부 예약 저장 실패", insertError);
      return { ...base, error: "동기화한 예약을 저장하지 못했습니다." };
    }
    added = count ?? toInsert.length;
  }

  let cancelled = 0;
  const stale = [...existing.entries()].filter(([uid, row]) => row.status === "active" && !seen.has(uid));
  for (const [, row] of stale) {
    const { error } = await client
      .from("external_blocks")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", row.id);
    if (!error) cancelled += 1;
  }

  const result: SyncUnitResult = {
    ...base,
    ok: true,
    total: events.length,
    added,
    updated,
    cancelled,
  };

  const label = source === "airbnb" ? "에어비앤비" : "기타 iCal";
  try {
    await client
      .from("units")
      .update({
        ical_synced_at: new Date().toISOString(),
        ical_sync_result: `${label} ${events.length}건 (신규 ${added} · 갱신 ${updated} · 취소 ${cancelled})`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", unit.id);
  } catch (syncMetaError) {
    console.error("[sync-ical] 동기화 시각 기록 실패", syncMetaError);
  }

  return result;
}

export async function syncIcal(options: { unitId?: string; source?: IcalSource } = {}): Promise<SyncSummary> {
  const syncedAt = new Date().toISOString();
  let unitQuery = db()
    .from("units")
    .select("id, name, pension_id, airbnb_ical_url, other_ical_url, pensions(name)")
    .order("sort_order", { ascending: true });
  if (options.unitId) unitQuery = unitQuery.eq("id", options.unitId);

  const { data, error } = await unitQuery;
  if (error) {
    console.error("[sync-ical] 옵션 조회 실패", error);
    return { ok: false, syncedAt, results: [], message: "숙소 옵션을 불러오지 못했습니다." };
  }

  const units = (data ?? []) as unknown as UnitRow[];
  const sources: IcalSource[] = options.source ? [options.source] : ["airbnb", "other"];
  const results: SyncUnitResult[] = [];

  for (const unit of units) {
    for (const source of sources) {
      const url = source === "airbnb" ? unit.airbnb_ical_url : unit.other_ical_url;
      if (!url || !url.trim()) continue;
      results.push(await syncOneUnitSource(unit, source, url));
    }
  }

  if (results.length === 0) {
    return { ok: true, syncedAt, results, message: "동기화할 외부 iCal URL이 등록되어 있지 않습니다." };
  }

  const okCount = results.filter((item) => item.ok).length;
  const totalEvents = results.reduce((sum, item) => sum + item.total, 0);
  const totalCancelled = results.reduce((sum, item) => sum + item.cancelled, 0);
  const failures = results.filter((item) => !item.ok);
  const message =
    failures.length === 0
      ? `외부 iCal ${okCount}개 동기화 완료 · 예약 ${totalEvents}건 반영 (취소 ${totalCancelled}건)`
      : `외부 iCal ${okCount}/${results.length}개 동기화 · 실패 ${failures.length}건 (${failures[0].pensionName} ${failures[0].unitName}: ${failures[0].error ?? "오류"})`;

  return { ok: failures.length === 0, syncedAt, results, message };
}
