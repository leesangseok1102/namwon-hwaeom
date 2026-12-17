import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { buildIcalFeed, type IcalFeedEvent } from "@/lib/ical";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/ical/[unitId]
 * 해당 객실·사이트(옵션)의 자체 확정 예약과 외부 차단(네이버 예약·관리자 차단 등)을
 * RFC 5545 iCalendar 피드로 내보낸다.
 * 에어비앤비 호스트 → 캘린더 → 캘린더 동기화 → 다른 캘린더 추가에 이 주소를 붙여넣으면
 * 우리 사이트 예약 날짜가 에어비앤비 달력에서 마감 처리된다.
 */
export async function GET(_request: NextRequest, context: { params: Promise<{ unitId: string }> }) {
  const { unitId } = await context.params;
  if (!UUID_RE.test(unitId)) {
    return NextResponse.json({ ok: false, error: "잘못된 옵션 ID입니다." }, { status: 400 });
  }

  try {
    const client = db();
    const { data: unitRow, error: unitError } = await client
      .from("units")
      .select("id, name, pension_id, status, pensions(name)")
      .eq("id", unitId)
      .maybeSingle();
    if (unitError) throw unitError;
    if (!unitRow) {
      return NextResponse.json({ ok: false, error: "옵션을 찾을 수 없습니다." }, { status: 404 });
    }

    const unit = unitRow as unknown as {
      id: string;
      name: string;
      pension_id: string;
      status: string;
      pensions?: { name?: string } | null;
    };
    const pensionName = unit.pensions?.name ?? "남원읍 여행";

    const [inquiryRes, blockRes] = await Promise.all([
      client
        .from("inquiries")
        .select("id, check_in, check_out, guest_name")
        .in("status", ["confirmed", "completed"])
        .not("check_in", "is", null)
        .not("check_out", "is", null)
        .or(`unit_id.eq.${unitId},and(unit_id.is.null,pension_id.eq.${unit.pension_id})`),
      client
        .from("external_blocks")
        .select("id, source, check_in, check_out, guest_name, summary")
        .eq("unit_id", unitId)
        .eq("status", "active")
        .in("source", ["naver", "other", "block"]),
    ]);

    if (inquiryRes.error) throw inquiryRes.error;
    if (blockRes.error) throw blockRes.error;

    const events: IcalFeedEvent[] = [];

    for (const raw of inquiryRes.data ?? []) {
      const row = raw as { id: string; check_in: string; check_out: string; guest_name: string | null };
      if (!row.check_in || !row.check_out || row.check_out <= row.check_in) continue;
      events.push({
        uid: `bm-inquiry-${row.id}@namwon-hwaeom`,
        start: row.check_in,
        end: row.check_out,
        summary: "예약됨 (남원읍 여행)",
        description: "남원읍 여행 자체 예약",
      });
    }

    const summaryBySource: Record<string, string> = {
      naver: "네이버 예약 (남원읍 여행)",
      other: "외부 예약 (남원읍 여행)",
      block: "예약 마감 (남원읍 여행)",
    };

    for (const raw of blockRes.data ?? []) {
      const row = raw as {
        id: string;
        source: string;
        check_in: string;
        check_out: string;
        guest_name: string | null;
        summary: string | null;
      };
      if (!row.check_in || !row.check_out || row.check_out <= row.check_in) continue;
      events.push({
        uid: `bm-${row.source}-${row.id}@namwon-hwaeom`,
        start: row.check_in,
        end: row.check_out,
        summary: summaryBySource[row.source] ?? "예약 마감 (남원읍 여행)",
        description: row.source === "block" ? "관리자 날짜 차단" : "남원읍 여행 외부 채널 예약",
      });
    }

    const feed = buildIcalFeed({
      calendarName: `남원읍 여행 · ${pensionName} · ${unit.name}`,
      events,
    });

    return new NextResponse(feed, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `inline; filename="namwon-${unitId}.ics"`,
        "Cache-Control": "no-store, max-age=0",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (error) {
    console.error("[api/ical] 피드 생성 실패", error);
    return NextResponse.json({ ok: false, error: "iCal 피드를 만들지 못했습니다." }, { status: 500 });
  }
}
