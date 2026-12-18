import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { normalizeChannel } from "@/lib/channel";
import { hasBlockingOverlap } from "@/lib/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PER_HOUR = 8;

function clip(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ");
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function raw(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function isDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00+09:00`);
  return !Number.isNaN(date.getTime());
}

function ipHash(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return crypto.createHash("sha256").update(`${ip}:namwon-hwaeom`).digest("hex").slice(0, 24);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "잘못된 요청입니다." }, { status: 400 });
  }

  // 허니팟: 봇이 채우는 필드. 성공한 것처럼 응답하고 저장하지 않는다.
  if (raw(body.website, 50)) {
    return NextResponse.json({ ok: true, id: crypto.randomUUID() });
  }

  const guestName = clip(body.guestName, 40);
  const phoneRaw = clip(body.phone, 20);
  const email = clip(body.email, 120);
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 1000) : null;
  const checkIn = raw(body.checkIn, 10);
  const checkOut = raw(body.checkOut, 10);
  const guestsRaw = Number(body.guests ?? 0);
  const pensionId = raw(body.pensionId, 40);
  const unitId = raw(body.unitId, 40);
  const course = raw(body.course, 60);
  const consent = body.consent === true;

  if (!guestName || guestName.length < 1) {
    return NextResponse.json({ ok: false, error: "성함을 입력해 주세요." }, { status: 400 });
  }

  const digits = (phoneRaw ?? "").replace(/[^0-9]/g, "");
  if (!phoneRaw || digits.length < 7 || digits.length > 15) {
    return NextResponse.json({ ok: false, error: "연락처를 정확히 입력해 주세요." }, { status: 400 });
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ ok: false, error: "이메일 형식을 확인해 주세요." }, { status: 400 });
  }

  if (checkIn && !isDate(checkIn)) {
    return NextResponse.json({ ok: false, error: "체크인 날짜를 확인해 주세요." }, { status: 400 });
  }
  if (checkOut && !isDate(checkOut)) {
    return NextResponse.json({ ok: false, error: "체크아웃 날짜를 확인해 주세요." }, { status: 400 });
  }
  if (checkIn && checkOut && new Date(checkOut) <= new Date(checkIn)) {
    return NextResponse.json({ ok: false, error: "체크아웃은 체크인 이후로 선택해 주세요." }, { status: 400 });
  }

  const guests = Number.isFinite(guestsRaw) && guestsRaw > 0 ? Math.min(Math.floor(guestsRaw), 80) : null;

  if (!consent) {
    return NextResponse.json(
      { ok: false, error: "개인정보 수집·이용에 동의해 주세요." },
      { status: 400 },
    );
  }

  const channel = normalizeChannel({
    utmSource: raw(body.utmSource, 64),
    utmMedium: raw(body.utmMedium, 64),
    utmCampaign: raw(body.utmCampaign, 96),
    referrer: raw(body.referrer, 300),
    from: null,
  });

  try {
    const client = db();
    const hash = ipHash(request);

    const { count } = await client
      .from("inquiries")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", hash)
      .gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());

    if ((count ?? 0) >= MAX_PER_HOUR) {
      return NextResponse.json(
        { ok: false, error: "잠시 후 다시 시도해 주세요. 문의가 연속으로 접수되었습니다." },
        { status: 429 },
      );
    }

    let resolvedPensionId: string | null = null;
    if (pensionId) {
      const { data: pension } = await client
        .from("pensions")
        .select("id")
        .eq("id", pensionId)
        .eq("status", "published")
        .maybeSingle();
      resolvedPensionId = (pension as { id: string } | null)?.id ?? null;
    }

    let resolvedUnit: { id: string; name: string; base_price: number | null } | null = null;
    if (unitId) {
      const { data: unit } = await client
        .from("units")
        .select("id, name, base_price, pension_id, status")
        .eq("id", unitId)
        .eq("status", "active")
        .maybeSingle();

      const typedUnit = unit as
        | { id: string; name: string; base_price: number | null; pension_id: string }
        | null;

      if (typedUnit) {
        resolvedUnit = { id: typedUnit.id, name: typedUnit.name, base_price: typedUnit.base_price };
        // 옵션 소속 숙소가 지정되지 않았으면 옵션의 숙소를 따른다.
        if (!resolvedPensionId) resolvedPensionId = typedUnit.pension_id;
        // 다른 숙소의 옵션이면 무시한다.
        if (resolvedPensionId && typedUnit.pension_id !== resolvedPensionId) resolvedUnit = null;
      }
    }

    // 예약 마감일(자체 확정 예약 · 에어비앤비 iCal · 네이버 예약 · 관리자 차단)과 겹치면 접수하지 않는다.
    if (checkIn && checkOut && isDate(checkIn) && isDate(checkOut)) {
      const blocked = await hasBlockingOverlap({
        pensionId: resolvedPensionId,
        unitId: resolvedUnit?.id ?? null,
        checkIn,
        checkOut,
      });
      if (blocked) {
        return NextResponse.json(
          { ok: false, error: "선택한 날짜는 이미 예약 마감되었습니다. 달력에서 다른 날짜를 선택해 주세요." },
          { status: 409 },
        );
      }
    }

    const { data, error } = await client
      .from("inquiries")
      .insert({
        pension_id: resolvedPensionId,
        unit_id: resolvedUnit?.id ?? null,
        unit_name: resolvedUnit?.name ?? null,
        unit_price: resolvedUnit?.base_price ?? null,
        guest_name: guestName,
        phone: phoneRaw,
        email: email ?? null,
        check_in: checkIn && isDate(checkIn) ? checkIn : null,
        check_out: checkOut && isDate(checkOut) ? checkOut : null,
        guests,
        message: message || null,
        channel,
        course,
        utm_source: raw(body.utmSource, 64),
        utm_medium: raw(body.utmMedium, 64),
        utm_campaign: raw(body.utmCampaign, 96),
        referrer: raw(body.referrer, 300),
        landing_path: raw(body.landingPath, 300),
        ip_hash: hash,
        status: "pending",
      })
      .select("id")
      .single();

    if (error) throw error;

    return NextResponse.json({ ok: true, id: (data as { id: string }).id });
  } catch (error) {
    console.error("[api/inquiries] 저장 실패", error);
    return NextResponse.json(
      { ok: false, error: "접수 저장에 실패했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}
