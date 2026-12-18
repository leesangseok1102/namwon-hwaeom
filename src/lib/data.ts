import { db } from "./supabase";
import type { Inquiry, PartnerInquiry, Pension, Unit } from "./types";

export type ChannelStat = { channel: string; visits: number; inquiries: number };

async function attachUnits(pensions: Pension[]): Promise<Pension[]> {
  if (pensions.length === 0) return pensions;

  try {
    const { data, error } = await db()
      .from("units")
      .select("*")
      .in(
        "pension_id",
        pensions.map((pension) => pension.id),
      )
      .order("sort_order", { ascending: true });

    if (error) throw error;

    const grouped = new Map<string, Unit[]>();
    for (const unit of (data ?? []) as Unit[]) {
      const list = grouped.get(unit.pension_id) ?? [];
      list.push(unit);
      grouped.set(unit.pension_id, list);
    }

    return pensions.map((pension) => ({ ...pension, units: grouped.get(pension.id) ?? [] }));
  } catch (error) {
    console.error("[data] attachUnits 실패", error);
    return pensions.map((pension) => ({ ...pension, units: [] }));
  }
}

export async function getPublishedPensions(): Promise<Pension[]> {
  try {
    const { data, error } = await db()
      .from("pensions")
      .select("*")
      .eq("status", "published")
      .order("is_flagship", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) throw error;
    return attachUnits((data ?? []) as Pension[]);
  } catch (error) {
    console.error("[data] getPublishedPensions 실패", error);
    return [];
  }
}

export async function getPensionBySlug(slug: string): Promise<Pension | null> {
  try {
    const { data, error } = await db()
      .from("pensions")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    const [pension] = await attachUnits([data as Pension]);
    return pension;
  } catch (error) {
    console.error("[data] getPensionBySlug 실패", error);
    return null;
  }
}

export async function getAllPensions(): Promise<Pension[]> {
  try {
    const { data, error } = await db()
      .from("pensions")
      .select("*")
      .order("is_flagship", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) throw error;
    return attachUnits((data ?? []) as Pension[]);
  } catch (error) {
    console.error("[data] getAllPensions 실패", error);
    return [];
  }
}

export type InquiryFilters = {
  status?: string;
  pensionId?: string;
  channel?: string;
  limit?: number;
};

export async function listInquiries(filters: InquiryFilters = {}): Promise<Inquiry[]> {
  try {
    let query = db()
      .from("inquiries")
      .select("*, pensions(name, slug)")
      .order("created_at", { ascending: false })
      .limit(filters.limit ?? 200);

    if (filters.status) query = query.eq("status", filters.status);
    if (filters.pensionId) query = query.eq("pension_id", filters.pensionId);
    if (filters.channel) query = query.eq("channel", filters.channel);

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as unknown as Inquiry[];
  } catch (error) {
    console.error("[data] listInquiries 실패", error);
    return [];
  }
}

export async function getInquiryCounts(): Promise<Record<string, number>> {
  const counts = { pending: 0, confirmed: 0, completed: 0, cancelled: 0, total: 0 };
  try {
    const { data, error } = await db().from("inquiries").select("status");
    if (error) throw error;
    for (const row of data ?? []) {
      const status = (row as { status: string }).status;
      counts.total += 1;
      if (status in counts) counts[status as keyof typeof counts] += 1;
    }
  } catch (error) {
    console.error("[data] getInquiryCounts 실패", error);
  }
  return counts;
}

export async function getMonthlyInquiryCount(month: string): Promise<number> {
  try {
    const [year, monthNumber] = month.split("-").map((part) => Number(part));
    const start = `${month}-01T00:00:00+09:00`;
    const nextMonth = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
    const { count, error } = await db()
      .from("inquiries")
      .select("id", { count: "exact", head: true })
      .gte("created_at", start)
      .lt("created_at", `${nextMonth}T00:00:00+09:00`);
    if (error) throw error;
    return count ?? 0;
  } catch (error) {
    console.error("[data] getMonthlyInquiryCount 실패", error);
    return 0;
  }
}

export async function getRecentInquiries(limit = 6): Promise<Inquiry[]> {
  return listInquiries({ limit });
}

export async function getChannelStats(sinceDays = 30): Promise<ChannelStat[]> {
  const since = new Date();
  since.setDate(since.getDate() - sinceDays);

  const visits = new Map<string, number>();
  const inquiries = new Map<string, number>();

  try {
    const { data: visitRows, error: visitError } = await db()
      .from("visits")
      .select("channel")
      .gte("created_at", since.toISOString());
    if (visitError) throw visitError;
    for (const row of visitRows ?? []) {
      const channel = ((row as { channel: string | null }).channel ?? "direct") || "direct";
      visits.set(channel, (visits.get(channel) ?? 0) + 1);
    }

    const { data: inquiryRows, error: inquiryError } = await db()
      .from("inquiries")
      .select("channel")
      .gte("created_at", since.toISOString());
    if (inquiryError) throw inquiryError;
    for (const row of inquiryRows ?? []) {
      const channel = ((row as { channel: string | null }).channel ?? "direct") || "direct";
      inquiries.set(channel, (inquiries.get(channel) ?? 0) + 1);
    }
  } catch (error) {
    console.error("[data] getChannelStats 실패", error);
  }

  const channels = new Set([...visits.keys(), ...inquiries.keys()]);
  return Array.from(channels)
    .map((channel) => ({
      channel,
      visits: visits.get(channel) ?? 0,
      inquiries: inquiries.get(channel) ?? 0,
    }))
    .sort((a, b) => b.inquiries - a.inquiries || b.visits - a.visits);
}

export type CourseStat = {
  course: string;
  visits: number;
  inquiryClicks: number;
  inquiries: number;
};

/**
 * 코스별 유입·문의(최근 N일).
 * 방문 기록(visits)의 `course` 와 문의(inquiries)의 `course` 를 함께 센다.
 * “코스로 데려온 예약”을 세는 최소 근거다.
 */
export async function getCourseStats(sinceDays = 30): Promise<CourseStat[]> {
  const since = new Date();
  since.setDate(since.getDate() - sinceDays);
  const map = new Map<string, CourseStat>();

  function row(course: string): CourseStat {
    const found = map.get(course);
    if (found) return found;
    const created = { course, visits: 0, inquiryClicks: 0, inquiries: 0 };
    map.set(course, created);
    return created;
  }

  try {
    const { data, error } = await db()
      .from("visits")
      .select("course, path")
      .not("course", "is", null)
      .gte("created_at", since.toISOString());
    if (error) throw error;
    for (const raw of data ?? []) {
      const rowData = raw as { course: string | null; path: string | null };
      if (!rowData.course) continue;
      const target = row(rowData.course);
      if ((rowData.path ?? "").includes("action=inquiry")) target.inquiryClicks += 1;
      else target.visits += 1;
    }
  } catch (error) {
    console.error("[data] getCourseStats 방문 집계 실패", error);
  }

  try {
    const { data, error } = await db()
      .from("inquiries")
      .select("course")
      .not("course", "is", null)
      .gte("created_at", since.toISOString());
    if (error) throw error;
    for (const raw of data ?? []) {
      const course = (raw as { course: string | null }).course;
      if (!course) continue;
      row(course).inquiries += 1;
    }
  } catch (error) {
    console.error("[data] getCourseStats 문의 집계 실패", error);
  }

  return Array.from(map.values()).sort((a, b) => b.inquiries - a.inquiries || b.visits - a.visits);
}

export type RevenueChannelKey = "direct" | "airbnb" | "naver" | "other";
export type ChannelRevenue = { bookings: number; sales: number; commission: number };

export type RevenueRow = {
  pension: Pension;
  bookings: number;
  grossSales: number;
  commissionRate: number;
  commissionAmount: number;
  channels: Record<RevenueChannelKey, ChannelRevenue>;
};

function emptyChannels(): Record<RevenueChannelKey, ChannelRevenue> {
  return {
    direct: { bookings: 0, sales: 0, commission: 0 },
    airbnb: { bookings: 0, sales: 0, commission: 0 },
    naver: { bookings: 0, sales: 0, commission: 0 },
    other: { bookings: 0, sales: 0, commission: 0 },
  };
}

export async function getRevenueSummary(month: string): Promise<RevenueRow[]> {
  const pensions = await getAllPensions();
  const rows: RevenueRow[] = pensions.map((pension) => ({
    pension,
    bookings: 0,
    grossSales: 0,
    commissionRate: Number(pension.commission_rate ?? 0),
    commissionAmount: 0,
    channels: emptyChannels(),
  }));

  const start = `${month}-01`;
  const [year, monthNumber] = month.split("-").map((part) => Number(part));
  const nextMonth = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);

  try {
    // 자체 예약(홈페이지 문의) — 기존 기준: 접수월(created_at) 기준
    const { data, error } = await db()
      .from("inquiries")
      .select("pension_id, quoted_amount, status, check_in, created_at")
      .in("status", ["confirmed", "completed"])
      .gte("created_at", `${start}T00:00:00+09:00`)
      .lt("created_at", `${nextMonth}T00:00:00+09:00`);

    if (error) throw error;

    for (const raw of data ?? []) {
      const row = raw as { pension_id: string | null; quoted_amount: number | null };
      const target = rows.find((item) => item.pension.id === row.pension_id);
      if (!target) continue;
      target.channels.direct.bookings += 1;
      target.channels.direct.sales += Number(row.quoted_amount ?? 0);
    }

    // 외부 채널(에어비앤비 iCal · 네이버 예약 · 기타) — 체크인월 기준
    try {
      const { data: blockData, error: blockError } = await db()
        .from("external_blocks")
        .select("pension_id, source, amount, check_in")
        .eq("status", "active")
        .in("source", ["airbnb", "naver", "other"])
        .gte("check_in", start)
        .lt("check_in", nextMonth);
      if (blockError) throw blockError;

      for (const raw of blockData ?? []) {
        const row = raw as { pension_id: string | null; source: string; amount: number | null; check_in: string };
        const target = rows.find((item) => item.pension.id === row.pension_id);
        if (!target) continue;
        const key: RevenueChannelKey = row.source === "airbnb" ? "airbnb" : row.source === "naver" ? "naver" : "other";
        target.channels[key].bookings += 1;
        target.channels[key].sales += Number(row.amount ?? 0);
      }
    } catch (blockError) {
      console.error("[data] getRevenueSummary 외부 예약 집계 실패", blockError);
    }
  } catch (error) {
    console.error("[data] getRevenueSummary 실패", error);
  }

  for (const row of rows) {
    const keys: RevenueChannelKey[] = ["direct", "airbnb", "naver", "other"];
    for (const key of keys) {
      row.channels[key].commission = Math.round((row.channels[key].sales * row.commissionRate) / 100);
    }
    row.bookings = keys.reduce((sum, key) => sum + row.channels[key].bookings, 0);
    row.grossSales = keys.reduce((sum, key) => sum + row.channels[key].sales, 0);
    row.commissionAmount = Math.round((row.grossSales * row.commissionRate) / 100);
  }

  return rows;
}

export async function listPartnerInquiries(filters: { status?: string; limit?: number } = {}): Promise<PartnerInquiry[]> {
  try {
    let query = db()
      .from("partner_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(filters.limit ?? 200);

    if (filters.status) query = query.eq("status", filters.status);

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as PartnerInquiry[];
  } catch (error) {
    console.error("[data] listPartnerInquiries 실패", error);
    return [];
  }
}

export async function getPartnerInquiryCount(): Promise<number> {
  try {
    const { count, error } = await db()
      .from("partner_inquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "new");
    if (error) throw error;
    return count ?? 0;
  } catch (error) {
    console.error("[data] getPartnerInquiryCount 실패", error);
    return 0;
  }
}
