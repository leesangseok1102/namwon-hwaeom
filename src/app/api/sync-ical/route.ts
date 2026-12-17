import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { syncIcal, type IcalSource } from "@/lib/sync-ical";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/sync-ical
 * 등록된 에어비앤비/기타 iCal URL을 읽어 외부 예약·차단 날짜를 동기화한다.
 * 관리자 로그인 세션(쿠키) 또는 SYNC_API_SECRET 헤더(x-sync-secret)가 필요하다.
 * body: { unitId?: string, source?: "airbnb" | "other" }  (생략 시 등록된 모든 옵션·채널)
 */
export async function POST(request: NextRequest) {
  const secret = process.env.SYNC_API_SECRET;
  const headerSecret = request.headers.get("x-sync-secret");
  const authorized = (await isAdmin()) || Boolean(secret && headerSecret && headerSecret === secret);
  if (!authorized) {
    return NextResponse.json({ ok: false, error: "관리자 인증이 필요합니다." }, { status: 401 });
  }

  let body: Record<string, unknown> = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object") body = parsed as Record<string, unknown>;
  } catch {
    body = {};
  }

  const unitId = typeof body.unitId === "string" && body.unitId.trim() ? body.unitId.trim() : undefined;
  const source: IcalSource | undefined = body.source === "airbnb" || body.source === "other" ? body.source : undefined;

  try {
    const summary = await syncIcal({ unitId, source });
    return NextResponse.json({ ...summary }, { status: summary.ok ? 200 : 502 });
  } catch (error) {
    console.error("[api/sync-ical] 동기화 실패", error);
    return NextResponse.json({ ok: false, error: "iCal 동기화 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json(
    { ok: false, error: "POST로 호출해 주세요. body: { unitId?, source? }" },
    { status: 405, headers: { Allow: "POST" } },
  );
}
