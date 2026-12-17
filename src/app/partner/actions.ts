"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/supabase";
import { endPartnerSession, startPartnerSession, verifyPartnerPassword, verifyPartnerUsername } from "@/lib/partner-auth";

const LOGIN_WINDOW_MINUTES = 15;
const LOGIN_MAX_FAILURES = 5;

function text(formData: FormData, key: string, max = 300): string {
  const value = formData.get(key);
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

async function clientIp(): Promise<string> {
  const headerBag = await headers();
  const forwarded = headerBag.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || headerBag.get("x-real-ip") || "unknown";
  return crypto.createHash("sha256").update(`${ip}:bm-partner-login`).digest("hex").slice(0, 24);
}

export async function partnerLoginAction(formData: FormData) {
  const username = text(formData, "username", 60) || "partner";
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
      redirect("/partner/login?error=locked");
    }

    const valid = verifyPartnerUsername(username) && verifyPartnerPassword(password);
    await client.from("admin_login_attempts").insert({ ip, success: valid });

    if (!valid) redirect("/partner/login?error=invalid");
  } catch (error) {
    if (typeof error === "object" && error !== null && "digest" in error) throw error;
    console.error("[partner] 로그인 처리 실패", error);
    redirect("/partner/login?error=server");
  }

  await startPartnerSession(username);
  redirect("/partner/portal");
}

export async function partnerLogoutAction() {
  await endPartnerSession();
  redirect("/partner/login");
}
