import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { normalizeChannel } from "@/lib/channel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function raw(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  const sessionId = raw(body.sessionId, 64);
  const path = raw(body.path, 300);
  if (!sessionId || !path) return new NextResponse(null, { status: 204 });

  const utmSource = raw(body.utmSource, 64);
  const utmMedium = raw(body.utmMedium, 64);
  const utmCampaign = raw(body.utmCampaign, 96);
  const referrer = raw(body.referrer, 300);
  const course = raw(body.course, 60);
  const channel = normalizeChannel({ utmSource, utmMedium, utmCampaign, referrer });

  try {
    await db().from("visits").insert({
      path,
      channel,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      referrer,
      session_id: sessionId,
      course,
    });
  } catch (error) {
    console.error("[api/visits] 저장 실패", error);
  }

  return new NextResponse(null, { status: 204 });
}
