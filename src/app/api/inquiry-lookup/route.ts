import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { maskName, receiptOf } from "@/lib/inquiry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 손님 ‘문의 확인’ 조회.
 * 접수번호(문의 UUID 앞 8자) + 연락처 뒷 4자리가 둘 다 맞을 때만 그 문의 하나를 돌려준다.
 * 다른 사람의 문의가 보이지 않도록 목록이 아니라 한 건만, 이름은 가려서 응답한다.
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 12;
// 서버 인스턴스별 최선 노력 제한(서버리스라 인스턴스가 늘면 따로 센다).
const attempts = new Map<string, number[]>();

function throttled(key: string): boolean {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  recent.push(now);
  attempts.set(key, recent);
  if (attempts.size > 500) {
    for (const [entryKey, list] of attempts) {
      if (list.every((at) => now - at >= WINDOW_MS)) attempts.delete(entryKey);
    }
  }
  return recent.length > MAX_ATTEMPTS;
}

function ipKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return crypto.createHash("sha256").update(`${ip}:bm-inquiry-lookup`).digest("hex").slice(0, 24);
}

export function GET() {
  return NextResponse.json({ ok: false, error: "POST로 조회해 주세요." }, { status: 405 });
}

type Row = {
  id: string;
  guest_name: string;
  check_in: string | null;
  check_out: string | null;
  guests: number | null;
  unit_name: string | null;
  message: string | null;
  reply_message: string | null;
  replied_at: string | null;
  status: string;
  created_at: string;
  pensions?: { name: string } | null;
};

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "잘못된 요청입니다." }, { status: 400 });
  }

  const receipt = String(body.receipt ?? "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 12);
  const last4 = String(body.phoneLast4 ?? "").replace(/[^0-9]/g, "");

  if (receipt.length < 6 || last4.length !== 4) {
    return NextResponse.json(
      { ok: false, error: "접수번호 8자리와 연락처 뒷 4자리를 확인해 주세요." },
      { status: 400 },
    );
  }

  if (throttled(ipKey(request))) {
    return NextResponse.json(
      { ok: false, error: "조회 시도가 많습니다. 10분 뒤에 다시 시도해 주세요." },
      { status: 429 },
    );
  }

  try {
    const { data, error } = await db()
      .from("inquiries")
      .select(
        "id, guest_name, check_in, check_out, guests, unit_name, message, reply_message, replied_at, status, created_at, pensions(name)",
      )
      .ilike("phone", `%${last4}`)
      .order("created_at", { ascending: false })
      .limit(30);

    if (error) throw error;

    const match = ((data ?? []) as unknown as Row[]).find((row) => receiptOf(row.id) === receipt);

    if (!match) {
      return NextResponse.json(
        { ok: false, error: "접수번호와 연락처 뒷자리가 맞는 문의를 찾지 못했습니다. 접수번호는 접수 화면에 나온 8자리입니다." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      inquiry: {
        receipt: receiptOf(match.id),
        guestName: maskName(match.guest_name),
        pensionName: match.pensions?.name ?? "숙소 미지정",
        unitName: match.unit_name,
        checkIn: match.check_in,
        checkOut: match.check_out,
        guests: match.guests,
        status: match.status,
        createdAt: match.created_at,
        message: match.message,
        reply: match.reply_message,
        repliedAt: match.replied_at,
      },
    });
  } catch (error) {
    console.error("[api/inquiry-lookup] 조회 실패", error);
    return NextResponse.json(
      { ok: false, error: "조회 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}
