import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { normalizeChannel } from "@/lib/channel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_SERVICES = new Set(["full", "partial", "marketing", "cleaning", "facility", "check", "cctv"]);
const MAX_PER_HOUR = 6;

function clip(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ");
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function ipHash(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return crypto.createHash("sha256").update(`${ip}:namwon-partner`).digest("hex").slice(0, 24);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "잘못된 요청입니다." }, { status: 400 });
  }

  if (clip(body.website, 50)) {
    return NextResponse.json({ ok: true, id: crypto.randomUUID() });
  }

  const partnerType = body.partnerType === "homeowner" ? "homeowner" : "pension";
  const contactName = clip(body.contactName, 40);
  const phoneRaw = clip(body.phone, 20);
  const email = clip(body.email, 120);
  const services = Array.isArray(body.services)
    ? (body.services as unknown[])
        .map((value) => String(value))
        .filter((value) => ALLOWED_SERVICES.has(value))
        .slice(0, 10)
    : [];
  const roomsRaw = Number(body.rooms ?? 0);
  const consent = body.consent === true;

  if (!contactName) {
    return NextResponse.json({ ok: false, error: "성함을 입력해 주세요." }, { status: 400 });
  }

  const digits = (phoneRaw ?? "").replace(/[^0-9]/g, "");
  if (!phoneRaw || digits.length < 7 || digits.length > 15) {
    return NextResponse.json({ ok: false, error: "연락처를 정확히 입력해 주세요." }, { status: 400 });
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ ok: false, error: "이메일 형식을 확인해 주세요." }, { status: 400 });
  }

  if (!consent) {
    return NextResponse.json({ ok: false, error: "개인정보 수집·이용에 동의해 주세요." }, { status: 400 });
  }

  const channel = normalizeChannel({
    utmSource: clip(body.utmSource, 64),
    referrer: clip(body.referrer, 300),
  });

  try {
    const client = db();
    const hash = ipHash(request);

    const { count } = await client
      .from("partner_inquiries")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", hash)
      .gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());

    if ((count ?? 0) >= MAX_PER_HOUR) {
      return NextResponse.json(
        { ok: false, error: "잠시 후 다시 시도해 주세요. 상담 신청이 연속으로 접수되었습니다." },
        { status: 429 },
      );
    }

    const { data, error } = await client
      .from("partner_inquiries")
      .insert({
        partner_type: partnerType,
        business_name: clip(body.businessName, 80),
        location: clip(body.location, 120),
        rooms: Number.isFinite(roomsRaw) && roomsRaw > 0 ? Math.min(Math.floor(roomsRaw), 200) : null,
        contact_name: contactName,
        phone: phoneRaw,
        email: email ?? null,
        services,
        message: clip(body.message, 1000),
        channel: body.channel ? String(body.channel).slice(0, 48) : channel,
        ip_hash: hash,
        status: "new",
      })
      .select("id")
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, id: (data as { id: string }).id });
  } catch (error) {
    console.error("[api/partner-inquiries] 저장 실패", error);
    return NextResponse.json(
      { ok: false, error: "접수 저장에 실패했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}
