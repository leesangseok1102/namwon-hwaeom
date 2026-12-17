import Link from "next/link";
import type { Metadata } from "next";
import { getPensionBySlug, listInquiries } from "@/lib/data";
import { channelLabel } from "@/lib/channel";
import { formatDateTime, formatKrw, monthInSeoul, STATUS_CLASSES, STATUS_LABELS, stayLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "파트너 포털",
  robots: { index: false, follow: false },
};

export default async function PartnerPortalPage() {
  const pension = await getPensionBySlug("hwaeum");
  const inquiries = pension ? await listInquiries({ pensionId: pension.id, limit: 50 }) : [];
  const month = monthInSeoul();

  const monthInquiries = inquiries.filter((inquiry) => inquiry.created_at.slice(0, 7) === month);
  const confirmed = inquiries.filter((inquiry) => inquiry.status === "confirmed" || inquiry.status === "completed");
  const monthSales = confirmed
    .filter((inquiry) => inquiry.created_at.slice(0, 7) === month)
    .reduce((sum, inquiry) => sum + Number(inquiry.quoted_amount ?? 0), 0);
  const rate = Number(pension?.commission_rate ?? 30);
  const commission = Math.round((monthSales * rate) / 100);

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">Partner Portal</p>
          <h1 className="mt-1.5 font-serif text-2xl text-forest-900 sm:text-3xl">
            {pension?.name ?? "파트너 숙소"}
          </h1>
          <p className="mt-1.5 text-[13px] text-forest-500">
            위탁 운영 현황입니다. 이번 달 문의와 정산 예상액을 확인하세요.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          시범 데모 화면
        </span>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <p className="text-[12px] text-forest-500">이번 달 문의</p>
          <p className="mt-2 font-serif text-3xl text-forest-900">{monthInquiries.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-[12px] text-forest-500">확정·완료</p>
          <p className="mt-2 font-serif text-3xl text-forest-900">{confirmed.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-[12px] text-forest-500">이번 달 매출</p>
          <p className="mt-2 font-serif text-3xl text-forest-900">{formatKrw(monthSales)}</p>
        </div>
        <div className="card p-5">
          <p className="text-[12px] text-forest-500">위탁 수수료 ({rate}%)</p>
          <p className="mt-2 font-serif text-3xl text-clay-600">{formatKrw(commission)}</p>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-cream-200 px-5 py-4">
          <h2 className="font-serif text-lg font-bold text-forest-900">최근 문의</h2>
          <span className="text-[12px] text-forest-400">단위: 객실·사이트 옵션</span>
        </div>

        {inquiries.length === 0 ? (
          <p className="px-5 py-12 text-center text-[13px] text-forest-400">
            아직 접수된 문의가 없습니다. 공개 사이트에서 문의가 들어오면 여기에 표시됩니다.
          </p>
        ) : (
          <ul className="divide-y divide-cream-200">
            {inquiries.slice(0, 8).map((inquiry) => (
              <li key={inquiry.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold text-forest-800">{inquiry.guest_name}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLASSES[inquiry.status] ?? ""}`}>
                      {STATUS_LABELS[inquiry.status] ?? inquiry.status}
                    </span>
                    <span className="text-[11px] text-forest-400">{channelLabel(inquiry.channel)}</span>
                  </div>
                  <p className="mt-1 truncate text-[12px] text-forest-500">
                    {inquiry.unit_name ?? "옵션 미지정"} · {stayLabel(inquiry.check_in, inquiry.check_out)} ·{" "}
                    {inquiry.guests ?? 1}명
                    {inquiry.quoted_amount ? ` · ${formatKrw(inquiry.quoted_amount)}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-forest-400">{formatDateTime(inquiry.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-serif text-lg font-bold text-forest-900">계약 서비스</h2>
          <ul className="mt-4 space-y-3 text-[13px] text-forest-600">
            <li className="flex items-start justify-between gap-3">
              <span>전체 위탁 운영 대행</span>
              <span className="shrink-0 font-semibold text-forest-800">매출 {rate}%</span>
            </li>
            <li className="flex items-start justify-between gap-3">
              <span>청소·입퇴실 정비</span>
              <span className="shrink-0 font-semibold text-forest-800">객실 3.2만~5만 원 · 독채 6만~10만 원</span>
            </li>
            <li className="flex items-start justify-between gap-3">
              <span>부재 중 긴급 확인</span>
              <span className="shrink-0 font-semibold text-forest-800">건당 3만 원~ / 정기 순찰 월 10만 원~</span>
            </li>
          </ul>
          <p className="mt-4 text-[11px] leading-relaxed text-forest-400">
            표시된 조건은 시범 데모용 예시입니다. 실제 계약 시 정산 기준을 문서로 확정합니다.
          </p>
        </div>

        <div className="card p-6">
          <h2 className="font-serif text-lg font-bold text-forest-900">정산 안내</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-forest-600">
            매월 말 확정·완료 예약을 기준으로 매출과 수수료를 계산하고, 다음 달 10일까지 정산서를
            보내 드립니다.
          </p>
          <p className="mt-3 rounded-xl bg-cream-100 px-4 py-3 text-[12px] leading-relaxed text-forest-600">
            정산 관련 문의는 파트너 상담 폼으로 남겨 주시면 담당자가 확인합니다.
          </p>
          <Link href="/partner#apply" className="mt-4 inline-block text-[13px] font-semibold text-forest-700 underline decoration-forest-300 underline-offset-4">
            담당자에게 문의 →
          </Link>
        </div>
      </section>
    </div>
  );
}
