"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/supabase";
import { assertAdmin, endSession, startSession, verifyPassword, verifyUsername } from "@/lib/auth";
import { normalizeHttpUrl } from "@/lib/ota";
import { parseNaverAlert } from "@/lib/naver-alert";
import { syncIcal, type IcalSource } from "@/lib/sync-ical";

const INQUIRY_STATUSES = ["pending", "confirmed", "completed", "cancelled"] as const;
const PENSION_STATUSES = ["draft", "published", "archived"] as const;
const STAY_TYPES = ["experience", "pension", "camping", "guesthouse"] as const;
const PENSION_STAGES = ["open", "preparing", "demo"] as const;
const UNIT_TYPES = ["room", "house", "site", "deck", "glamping"] as const;
const PARTNER_STATUSES = ["new", "contacted", "proposal", "contracted", "closed"] as const;

const LOGIN_WINDOW_MINUTES = 15;
const LOGIN_MAX_FAILURES = 5;

function text(formData: FormData, key: string, max = 300): string {
  const value = formData.get(key);
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function number(formData: FormData, key: string): number | null {
  const value = text(formData, key, 20).replace(/[^0-9]/g, "");
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function clientIp(): Promise<string> {
  const headerBag = await headers();
  const forwarded = headerBag.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || headerBag.get("x-real-ip") || "unknown";
  return crypto.createHash("sha256").update(`${ip}:bm-admin-login`).digest("hex").slice(0, 24);
}

function optionalUrl(formData: FormData, key: string, max = 500): { value: string | null; invalid: boolean } {
  const raw = text(formData, key, max + 200);
  if (!raw) return { value: null, invalid: false };
  const normalized = normalizeHttpUrl(raw, max);
  return normalized ? { value: normalized, invalid: false } : { value: null, invalid: true };
}

function safePath(value: string, fallback: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

function withParams(path: string, params: Record<string, string>): string {
  const [base, query = ""] = path.split("?");
  const search = new URLSearchParams(query);
  for (const [key, value] of Object.entries(params)) search.set(key, value);
  return `${base}?${search.toString()}`;
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

type UnitRef = { id: string; name: string; pension_id: string };

async function findUnit(unitId: string): Promise<UnitRef | null> {
  if (!unitId) return null;
  const { data, error } = await db().from("units").select("id, name, pension_id").eq("id", unitId).maybeSingle();
  if (error) {
    console.error("[admin] 옵션 조회 실패", error);
    return null;
  }
  return (data as UnitRef | null) ?? null;
}

export async function loginAction(formData: FormData) {
  const username = text(formData, "username", 60) || "admin";
  const password = String(formData.get("password") ?? "");
  const ip = await clientIp();

  try {
    const client = db();
    const since = new Date(Date.now() - LOGIN_WINDOW_MINUTES * 60 * 1000).toISOString();
    const { count } = await client
      .from("admin_login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("ip", ip)
      .eq("success", false)
      .gte("created_at", since);

    if ((count ?? 0) >= LOGIN_MAX_FAILURES) {
      redirect("/admin/login?error=locked");
    }

    const valid = verifyUsername(username) && verifyPassword(password);

    await client.from("admin_login_attempts").insert({ ip, success: valid });

    if (!valid) {
      redirect("/admin/login?error=invalid");
    }
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
    // 리다이렉트 예외는 Next.js가 처리하므로 그대로 던진다.
    if (typeof error === "object" && error !== null && "digest" in error) throw error;
    console.error("[admin] 로그인 처리 실패", error);
    redirect("/admin/login?error=server");
  }

  await startSession(username);
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

export async function updateInquiryStatus(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  const status = text(formData, "status", 20);

  if (!id || !INQUIRY_STATUSES.includes(status as (typeof INQUIRY_STATUSES)[number])) {
    redirect("/admin/inquiries?error=invalid");
  }

  const { error } = await db()
    .from("inquiries")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    console.error("[admin] 문의 상태 변경 실패", error);
    redirect("/admin/inquiries?error=update");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin/revenue");
  redirect("/admin/inquiries?updated=1");
}

export async function updateInquiryDetails(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  if (!id) redirect("/admin/inquiries?error=invalid");

  const quotedAmount = number(formData, "quotedAmount");
  const adminMemo = text(formData, "adminMemo", 1000);

  const { error } = await db()
    .from("inquiries")
    .update({
      quoted_amount: quotedAmount,
      admin_memo: adminMemo || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("[admin] 문의 상세 저장 실패", error);
    redirect("/admin/inquiries?error=update");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin/revenue");
  redirect("/admin/inquiries?updated=1");
}

/**
 * 손님이 ‘문의 확인’ 화면에서 읽을 답변 멘트를 저장한다.
 * 비우고 저장하면 답변을 지운 것으로 보고 replied_at도 지운다.
 */
export async function saveInquiryReply(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  if (!id) redirect("/admin/inquiries?error=invalid");

  const replyMessage = text(formData, "replyMessage", 2000);

  const { error } = await db()
    .from("inquiries")
    .update({
      reply_message: replyMessage || null,
      replied_at: replyMessage ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("[admin] 문의 답변 저장 실패", error);
    redirect("/admin/inquiries?error=reply");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/inquiries");
  redirect("/admin/inquiries?updated=reply");
}

function parseAmenities(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function parseRooms(value: string): { name: string; capacity?: string; note?: string }[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((line) => {
      const [name, capacity, note] = line.split("|").map((part) => part?.trim());
      return { name: name || "객실", capacity: capacity || undefined, note: note || undefined };
    });
}

export async function savePension(formData: FormData) {
  await assertAdmin();

  const id = text(formData, "id", 40);
  const name = text(formData, "name", 80);
  const slug = text(formData, "slug", 60).toLowerCase();
  const status = text(formData, "status", 20);
  const commissionRate = Number(text(formData, "commissionRate", 10).replace(/[^0-9.]/g, ""));
  const naverBookingUrl = optionalUrl(formData, "naverBookingUrl");

  if (!name) redirect("/admin/pensions?error=name");
  if (!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(slug)) redirect("/admin/pensions?error=slug");
  if (!PENSION_STATUSES.includes(status as (typeof PENSION_STATUSES)[number])) {
    redirect("/admin/pensions?error=status");
  }
  if (naverBookingUrl.invalid) redirect("/admin/pensions?error=url");

  const payload = {
    name,
    slug,
    region: text(formData, "region", 80) || null,
    address: text(formData, "address", 200) || null,
    summary: text(formData, "summary", 300) || null,
    description: text(formData, "description", 4000) || null,
    amenities: parseAmenities(text(formData, "amenities", 800)),
    rooms: parseRooms(text(formData, "rooms", 1200)),
    base_price: number(formData, "basePrice"),
    commission_rate: Number.isFinite(commissionRate) && commissionRate >= 0 && commissionRate <= 100 ? commissionRate : 30,
    status,
    is_flagship: formData.get("isFlagship") === "on",
    sort_order: number(formData, "sortOrder") ?? 0,
    contact_phone: text(formData, "contactPhone", 40) || null,
    stay_type: STAY_TYPES.includes(text(formData, "stayType", 20) as (typeof STAY_TYPES)[number])
      ? text(formData, "stayType", 20)
      : "pension",
    stage: PENSION_STAGES.includes(text(formData, "stage", 20) as (typeof PENSION_STAGES)[number])
      ? text(formData, "stage", 20)
      : "open",
    memo: text(formData, "memo", 120) || null,
    naver_booking_url: naverBookingUrl.value,
    updated_at: new Date().toISOString(),
  };

  const client = db();
  const query = id
    ? client.from("pensions").update(payload).eq("id", id)
    : client.from("pensions").insert(payload);

  const { error } = await query;

  if (error) {
    console.error("[admin] 펜션 저장 실패", error);
    redirect("/admin/pensions?error=save");
  }

  revalidatePath("/");
  revalidatePath("/admin/pensions");
  revalidatePath("/admin/revenue");
  redirect("/admin/pensions?saved=1");
}

export async function updateCommissionRate(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  const rate = Number(text(formData, "commissionRate", 10).replace(/[^0-9.]/g, ""));

  if (!id || !Number.isFinite(rate) || rate < 0 || rate > 100) {
    redirect("/admin/revenue?error=rate");
  }

  const { error } = await db()
    .from("pensions")
    .update({ commission_rate: rate, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    console.error("[admin] 수수료율 저장 실패", error);
    redirect("/admin/revenue?error=save");
  }

  revalidatePath("/admin/revenue");
  redirect(`/admin/revenue?updated=1`);
}

export async function saveUnit(formData: FormData) {
  await assertAdmin();

  const id = text(formData, "id", 40);
  const pensionId = text(formData, "pensionId", 40);
  const name = text(formData, "name", 80);
  const unitTypeInput = text(formData, "unitType", 20);

  if (!pensionId || !name) redirect("/admin/pensions?error=unit");

  const unitType = UNIT_TYPES.includes(unitTypeInput as (typeof UNIT_TYPES)[number]) ? unitTypeInput : "room";
  const status = text(formData, "unitStatus", 20) === "hidden" ? "hidden" : "active";
  const airbnbIcalUrl = optionalUrl(formData, "airbnbIcalUrl");
  const otherIcalUrl = optionalUrl(formData, "otherIcalUrl");
  const naverBookingUrl = optionalUrl(formData, "naverBookingUrl");
  if (airbnbIcalUrl.invalid || otherIcalUrl.invalid || naverBookingUrl.invalid) {
    redirect("/admin/pensions?error=url");
  }

  const payload = {
    pension_id: pensionId,
    name,
    unit_type: unitType,
    capacity: text(formData, "capacity", 40) || null,
    base_price: number(formData, "basePrice"),
    weekend_price: number(formData, "weekendPrice"),
    description: text(formData, "unitDescription", 500) || null,
    includes: parseAmenities(text(formData, "includes", 400)),
    status,
    sort_order: number(formData, "unitSortOrder") ?? 0,
    airbnb_ical_url: airbnbIcalUrl.value,
    other_ical_url: otherIcalUrl.value,
    naver_booking_url: naverBookingUrl.value,
    updated_at: new Date().toISOString(),
  };

  const client = db();
  const { error } = id
    ? await client.from("units").update(payload).eq("id", id)
    : await client.from("units").insert(payload);

  if (error) {
    console.error("[admin] 옵션 저장 실패", error);
    redirect("/admin/pensions?error=unit");
  }

  revalidatePath("/");
  revalidatePath("/admin/pensions");
  redirect("/admin/pensions?unitSaved=1");
}

export async function hideUnit(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  if (!id) redirect("/admin/pensions?error=unit");

  const { error } = await db().from("units").update({ status: "hidden", updated_at: new Date().toISOString() }).eq("id", id);
  if (error) {
    console.error("[admin] 옵션 숨김 실패", error);
    redirect("/admin/pensions?error=unit");
  }

  revalidatePath("/");
  revalidatePath("/admin/pensions");
  redirect("/admin/pensions?unitSaved=1");
}

export async function updatePartnerInquiryStatus(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  const status = text(formData, "status", 20);

  if (!id || !PARTNER_STATUSES.includes(status as (typeof PARTNER_STATUSES)[number])) {
    redirect("/admin/partners?error=invalid");
  }

  const { error } = await db()
    .from("partner_inquiries")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    console.error("[admin] 파트너 상담 상태 변경 실패", error);
    redirect("/admin/partners?error=update");
  }

  revalidatePath("/admin/partners");
  revalidatePath("/admin");
  redirect("/admin/partners?updated=1");
}

export async function savePartnerMemo(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  if (!id) redirect("/admin/partners?error=invalid");

  const { error } = await db()
    .from("partner_inquiries")
    .update({ admin_memo: text(formData, "adminMemo", 1000) || null, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    console.error("[admin] 파트너 메모 저장 실패", error);
    redirect("/admin/partners?error=update");
  }

  revalidatePath("/admin/partners");
  redirect("/admin/partners?updated=1");
}

// ============================================================
// OTA 연동 — iCal 동기화 · 네이버 예약 등록 · 날짜 차단
// ============================================================

function refreshAvailabilityPaths() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/pensions");
  revalidatePath("/admin/revenue");
}

export async function syncIcalAction(formData: FormData) {
  await assertAdmin();
  const unitId = text(formData, "unitId", 40) || undefined;
  const sourceRaw = text(formData, "source", 20);
  const source: IcalSource | undefined = sourceRaw === "airbnb" || sourceRaw === "other" ? sourceRaw : undefined;
  const redirectTo = safePath(text(formData, "redirectTo", 200), "/admin/calendar");

  let message = "iCal 동기화를 실행하지 못했습니다.";
  try {
    const summary = await syncIcal({ unitId, source });
    message = summary.message;
  } catch (error) {
    console.error("[admin] iCal 동기화 실패", error);
    message = "iCal 동기화 중 오류가 발생했습니다.";
  }

  refreshAvailabilityPaths();
  redirect(withParams(redirectTo, { synced: "1", msg: message }));
}

type ExternalChannel = "naver" | "airbnb" | "other" | "block";
const EXTERNAL_CHANNELS: ExternalChannel[] = ["naver", "airbnb", "other", "block"];
const EXTERNAL_SUMMARY: Record<ExternalChannel, string> = {
  naver: "네이버 예약",
  airbnb: "에어비앤비 예약",
  other: "기타 외부 예약",
  block: "관리자 날짜 차단",
};

export async function registerExternalBlock(formData: FormData) {
  await assertAdmin();
  const redirectTo = safePath(text(formData, "redirectTo", 200), "/admin/calendar");
  const unitId = text(formData, "unitId", 40);
  const channelRaw = text(formData, "channel", 20);
  const checkIn = text(formData, "checkIn", 10);
  const checkOut = text(formData, "checkOut", 10);
  const guestName = text(formData, "guestName", 80) || null;
  const phone = text(formData, "phone", 30) || null;
  const memo = text(formData, "memo", 500) || null;
  const guests = number(formData, "guests");
  const amount = number(formData, "amount");

  if (!EXTERNAL_CHANNELS.includes(channelRaw as ExternalChannel)) {
    redirect(withParams(redirectTo, { error: "channel", msg: "등록 구분을 확인해 주세요." }));
  }
  const channel = channelRaw as ExternalChannel;
  const unit = await findUnit(unitId);
  if (!unit) {
    redirect(withParams(redirectTo, { error: "unit", msg: "옵션을 선택해 주세요." }));
  }
  if (!isIsoDate(checkIn) || !isIsoDate(checkOut) || checkOut <= checkIn) {
    redirect(withParams(redirectTo, { error: "date", msg: "체크인·체크아웃 날짜를 올바르게 입력해 주세요." }));
  }

  const label = EXTERNAL_SUMMARY[channel];
  const summary = guestName ? `${label} · ${guestName}` : label;
  const externalUid = `${channel}-${crypto.randomUUID()}`;

  const { error } = await db()
    .from("external_blocks")
    .insert({
      pension_id: unit.pension_id,
      unit_id: unit.id,
      source: channel,
      external_uid: externalUid,
      summary,
      guest_name: channel === "block" ? null : guestName,
      phone: channel === "block" ? null : phone,
      check_in: checkIn,
      check_out: checkOut,
      guests: channel === "block" ? null : guests,
      amount: channel === "block" ? null : amount,
      memo,
      status: "active",
    });

  if (error) {
    console.error("[admin] 외부 예약·차단 등록 실패", error);
    redirect(withParams(redirectTo, { error: "save", msg: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." }));
  }

  refreshAvailabilityPaths();
  redirect(
    withParams(redirectTo, {
      added: "1",
      msg: `${unit.name} · ${label} ${checkIn}~${checkOut} 등록 완료`,
    }),
  );
}

export async function registerFromNaverAlert(formData: FormData) {
  await assertAdmin();
  const redirectTo = safePath(text(formData, "redirectTo", 200), "/admin/calendar");
  const unitId = text(formData, "unitId", 40);
  const alertText = String(formData.get("alertText") ?? "").slice(0, 6000);
  const unit = await findUnit(unitId);
  if (!unit) {
    redirect(withParams(redirectTo, { error: "unit", msg: "옵션을 선택해 주세요." }));
  }

  const parsed = parseNaverAlert(alertText);
  if (!parsed.checkIn || !parsed.checkOut) {
    redirect(
      withParams(redirectTo, {
        error: "parse",
        msg: "알림에서 체크인·체크아웃 날짜를 찾지 못했습니다. 본문에 날짜가 포함돼 있는지 확인하거나 아래 직접 등록을 이용해 주세요.",
      }),
    );
  }

  const summary = parsed.guestName ? `네이버 예약 · ${parsed.guestName}` : "네이버 예약";
  const { error } = await db()
    .from("external_blocks")
    .insert({
      pension_id: unit.pension_id,
      unit_id: unit.id,
      source: "naver",
      external_uid: `naver-${crypto.randomUUID()}`,
      summary,
      guest_name: parsed.guestName,
      phone: parsed.phone,
      check_in: parsed.checkIn,
      check_out: parsed.checkOut,
      guests: parsed.guests,
      amount: parsed.amount,
      memo: "네이버 예약 알림 붙여넣기로 등록",
      raw: { parser: "naver-alert", text: alertText.slice(0, 2000), parsed },
      status: "active",
    });

  if (error) {
    console.error("[admin] 네이버 예약 알림 등록 실패", error);
    redirect(withParams(redirectTo, { error: "save", msg: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." }));
  }

  refreshAvailabilityPaths();
  const parts = [
    parsed.guestName ?? "예약자 미상",
    `${parsed.checkIn}~${parsed.checkOut}`,
    parsed.guests ? `${parsed.guests}명` : null,
    parsed.amount ? `${parsed.amount.toLocaleString("ko-KR")}원` : null,
  ].filter(Boolean);
  redirect(withParams(redirectTo, { added: "1", msg: `네이버 예약 등록 완료 — ${unit.name} · ${parts.join(" · ")}` }));
}

export async function updateExternalBlockAmount(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  const redirectTo = safePath(text(formData, "redirectTo", 200), "/admin/calendar");
  const amount = number(formData, "amount");
  if (!id) redirect(withParams(redirectTo, { error: "invalid", msg: "대상 예약을 찾지 못했습니다." }));

  const { error } = await db()
    .from("external_blocks")
    .update({ amount, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("[admin] 외부 예약 금액 저장 실패", error);
    redirect(withParams(redirectTo, { error: "save", msg: "금액을 저장하지 못했습니다." }));
  }
  refreshAvailabilityPaths();
  redirect(withParams(redirectTo, { updated: "1", msg: "예약 금액을 저장했습니다." }));
}

export async function cancelExternalBlock(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  const redirectTo = safePath(text(formData, "redirectTo", 200), "/admin/calendar");
  if (!id) redirect(withParams(redirectTo, { error: "invalid", msg: "대상 예약을 찾지 못했습니다." }));

  const { error } = await db()
    .from("external_blocks")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("[admin] 외부 예약 취소 실패", error);
    redirect(withParams(redirectTo, { error: "save", msg: "취소 처리하지 못했습니다." }));
  }
  refreshAvailabilityPaths();
  redirect(withParams(redirectTo, { updated: "1", msg: "취소(마감 해제)했습니다. 소비자 달력에서 다시 예약할 수 있습니다." }));
}

export async function deleteExternalBlock(formData: FormData) {
  await assertAdmin();
  const id = text(formData, "id", 40);
  const redirectTo = safePath(text(formData, "redirectTo", 200), "/admin/calendar");
  if (!id) redirect(withParams(redirectTo, { error: "invalid", msg: "대상 예약을 찾지 못했습니다." }));

  const { error } = await db().from("external_blocks").delete().eq("id", id);
  if (error) {
    console.error("[admin] 외부 예약 삭제 실패", error);
    redirect(withParams(redirectTo, { error: "save", msg: "삭제하지 못했습니다." }));
  }
  refreshAvailabilityPaths();
  redirect(withParams(redirectTo, { updated: "1", msg: "기록을 삭제했습니다." }));
}
