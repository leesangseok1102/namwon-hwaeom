import Link from "next/link";
import type { Metadata } from "next";
import { getChannelStats, getCourseStats, getInquiryCounts, getMonthlyInquiryCount, getPartnerInquiryCount, getRecentInquiries } from "@/lib/data";
import { courseTitle } from "@/content/courses";
import { hasDatabaseConfig } from "@/lib/supabase";
import { channelLabel } from "@/lib/channel";
import { formatDateTime, monthInSeoul, STATUS_CLASSES, STATUS_LABELS, stayLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "운영 대시보드",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  const month = monthInSeoul();
  const [counts, monthCount, channels, recent, partnerNew, courses] = await Promise.all([
    getInquiryCounts(),
    getMonthlyInquiryCount(month),
    getChannelStats(30),
    getRecentInquiries(6),
    getPartnerInquiryCount(),
    getCourseStats(30),
  ]);

  const maxVisits = Math.max(1, ...channels.map((item) => item.visits));
  const totalVisits = channels.reduce((sum, item) => sum + item.visits, 0);
  const totalChannelInquiries = channels.reduce((sum, item) => sum + item.inquiries, 0);

  const kpis = [
    { label: "전체 문의", value: counts.total, hint: "누적 접수" },
    { label: "대기", value: counts.pending, hint: "연락이 필요한 문의", accent: counts.pending > 0 },
    { label: "확정", value: counts.confirmed, hint: "예약 확정" },
    { label: "이번 달 신규", value: monthCount, hint: `${month} 접수` },
  ];

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">Dashboard</p>
        <h1 className="mt-1.5 font-serif text-2xl text-forest-900 sm:text-3xl">운영 대시보드</h1>
        <p className="mt-1.5 text-[13px] text-forest-500">
          최근 30일 유입과 지금 처리해야 할 문의를 한 화면에 모았습니다.
        </p>
      </header>

      <Link
        href="/admin/guide"
        className="block rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 transition hover:bg-emerald-100/70"
      >
        <p className="text-[12px] font-semibold text-emerald-800">새 기능 · 2026-12-18 업데이트</p>
        <p className="mt-1 text-[13px] leading-relaxed text-emerald-900">
          첫 화면을 코스 중심으로 바꾸고, 파트너 안내를 6섹션으로 줄였습니다(CCTV 계산기 삭제). 코스별 유입도
          이 화면 아래에서 확인하실 수 있습니다.{' '}
          <span className="font-semibold underline underline-offset-2">사용 안내 보기 →</span>
        </p>
      </Link>

      {!hasDatabaseConfig() && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-[13px] text-amber-800">
          Supabase 환경변수가 없어 데이터를 읽지 못했습니다. 배포 환경의 환경변수를 확인해 주세요.
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card p-5">
            <p className="text-[12px] font-medium text-forest-500">{kpi.label}</p>
            <p className={`mt-2 font-serif text-3xl ${kpi.accent ? "text-clay-600" : "text-forest-900"}`}>
              {kpi.value}
            </p>
            <p className="mt-1 text-[11px] text-forest-400">{kpi.hint}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-lg font-bold text-forest-900">SNS 채널별 유입 · 문의</h2>
              <p className="mt-1 text-[12px] text-forest-400">최근 30일 · 방문 {totalVisits}회 · 문의 {totalChannelInquiries}건</p>
            </div>
            <Link href="/admin/inquiries" className="text-[12px] font-semibold text-forest-600 hover:text-forest-900">
              문의 보기 →
            </Link>
          </div>

          {channels.length === 0 ? (
            <p className="mt-6 rounded-xl bg-cream-100/70 px-4 py-6 text-center text-[13px] text-forest-400">
              아직 유입 기록이 없습니다. SNS 링크에 <code className="rounded bg-white px-1">?utm_source=youtube</code> 같은
              파라미터를 붙여 공유해 보세요.
            </p>
          ) : (
            <div className="mt-5 space-y-3.5">
              {channels.map((row) => {
                const conversion = row.visits > 0 ? Math.round((row.inquiries / row.visits) * 1000) / 10 : 0;
                return (
                  <div key={row.channel}>
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="font-medium text-forest-800">{channelLabel(row.channel)}</span>
                      <span className="text-forest-500">
                        방문 {row.visits} · 문의 {row.inquiries} · 전환 {conversion}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-200">
                      <div
                        className="h-full rounded-full bg-forest-500"
                        style={{ width: `${Math.round((row.visits / maxVisits) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="card p-6">
            <h2 className="font-serif text-lg font-bold text-forest-900">오늘 할 일</h2>
            <ul className="mt-4 space-y-3 text-[13px] text-forest-600">
              <li className="flex items-center justify-between gap-3">
                <span>대기 중인 문의 확인</span>
                <Link href="/admin/inquiries?status=pending" className="rounded-full bg-cream-100 px-3 py-1 font-semibold text-forest-700">
                  {counts.pending}건
                </Link>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>확정 후 견적 미입력</span>
                <Link href="/admin/inquiries?status=confirmed" className="rounded-full bg-cream-100 px-3 py-1 font-semibold text-forest-700">
                  견적 입력
                </Link>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>파트너 상담 신규</span>
                <Link href="/admin/partners?status=new" className="rounded-full bg-cream-100 px-3 py-1 font-semibold text-forest-700">
                  {partnerNew}건
                </Link>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>이번 달 수수료 확인</span>
                <Link href="/admin/revenue" className="rounded-full bg-cream-100 px-3 py-1 font-semibold text-forest-700">
                  수익 탭
                </Link>
              </li>
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="font-serif text-lg font-bold text-forest-900">공개 사이트 링크</h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-forest-400">
              SNS에 공유할 때 아래 형태로 채널을 구분해 두면 유입 통계가 자동으로 쌓입니다.
            </p>
            <ul className="mt-3 space-y-1.5 text-[12px] text-forest-600">
              <li className="truncate rounded-lg bg-cream-100/80 px-3 py-2">/?utm_source=youtube</li>
              <li className="truncate rounded-lg bg-cream-100/80 px-3 py-2">/?utm_source=instagram</li>
              <li className="truncate rounded-lg bg-cream-100/80 px-3 py-2">/?from=tiktok · /?from=threads</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-cream-200 px-6 py-5">
          <div>
            <h2 className="font-serif text-lg font-bold text-forest-900">코스별 유입 · 문의</h2>
            <p className="mt-1 text-[12px] text-forest-400">최근 30일 · “이 코스로 예약 문의”를 누른 횟수와 접수된 문의</p>
          </div>
        </div>
        {courses.length === 0 ? (
          <p className="px-6 py-8 text-center text-[13px] text-forest-400">
            아직 코스 유입 기록이 없습니다. 코스 화면을 열거나 ‘이 코스로 예약 문의’를 누르면 여기에 쌓입니다.
          </p>
        ) : (
          <ul className="divide-y divide-cream-200">
            {courses.map((row) => (
              <li key={row.course} className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[13px] font-semibold text-forest-800">{courseTitle(row.course)}</span>
                <span className="text-[12px] text-forest-500">
                  코스 화면 {row.visits} · 문의 클릭 {row.inquiryClicks} · 접수 {row.inquiries}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-cream-200 px-6 py-5">
          <h2 className="font-serif text-lg font-bold text-forest-900">최근 문의</h2>
          <Link href="/admin/inquiries" className="text-[12px] font-semibold text-forest-600 hover:text-forest-900">
            전체 보기 →
          </Link>
        </div>

        {recent.length === 0 ? (
          <p className="px-6 py-10 text-center text-[13px] text-forest-400">아직 접수된 문의가 없습니다.</p>
        ) : (
          <ul className="divide-y divide-cream-200">
            {recent.map((inquiry) => (
              <li key={inquiry.id} className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold text-forest-800">{inquiry.guest_name}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLASSES[inquiry.status] ?? ""}`}>
                      {STATUS_LABELS[inquiry.status] ?? inquiry.status}
                    </span>
                    <span className="text-[11px] text-forest-400">{channelLabel(inquiry.channel)}</span>
                  </div>
                  <p className="mt-1 truncate text-[12px] text-forest-500">
                    {inquiry.pensions?.name ?? "숙소 미지정"} · {stayLabel(inquiry.check_in, inquiry.check_out)} ·{" "}
                    {inquiry.guests ?? 1}명
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-forest-400">{formatDateTime(inquiry.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
