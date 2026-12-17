import Link from "next/link";
import type { Metadata } from "next";
import { listPartnerInquiries } from "@/lib/data";
import { channelLabel } from "@/lib/channel";
import { formatDateTime } from "@/lib/format";
import { savePartnerMemo, updatePartnerInquiryStatus } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "파트너 상담",
  robots: { index: false, follow: false },
};

const STATUS_LABELS: Record<string, string> = {
  new: "신규",
  contacted: "연락함",
  proposal: "제안서 발송",
  contracted: "계약",
  closed: "종료",
};

const STATUS_CLASSES: Record<string, string> = {
  new: "border-amber-200 bg-amber-100 text-amber-800",
  contacted: "border-sky-200 bg-sky-100 text-sky-800",
  proposal: "border-violet-200 bg-violet-100 text-violet-800",
  contracted: "border-emerald-200 bg-emerald-100 text-emerald-800",
  closed: "border-stone-200 bg-stone-100 text-stone-500",
};

const SERVICE_LABELS: Record<string, string> = {
  full: "전체 위탁",
  partial: "부분 위탁",
  marketing: "예약·SNS 마케팅",
  cleaning: "청소·린넨",
  facility: "시설관리·집수리",
  check: "긴급 확인·점검",
  cctv: "원격 CCTV",
};

const PARTNER_TYPE_LABELS: Record<string, string> = {
  pension: "펜션 사업자",
  homeowner: "개인 주택·세컨하우스",
};

const TABS = [
  { value: "", label: "전체" },
  { value: "new", label: "신규" },
  { value: "contacted", label: "연락함" },
  { value: "proposal", label: "제안서" },
  { value: "contracted", label: "계약" },
  { value: "closed", label: "종료" },
];

export default async function AdminPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; updated?: string; error?: string }>;
}) {
  const params = await searchParams;
  const status = params.status && Object.keys(STATUS_LABELS).includes(params.status) ? params.status : undefined;
  const inquiries = await listPartnerInquiries({ status, limit: 300 });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">Partners</p>
          <h1 className="mt-1.5 font-serif text-2xl text-forest-900 sm:text-3xl">파트너 상담 관리</h1>
          <p className="mt-1.5 text-[13px] text-forest-500">
            /partner 페이지로 들어온 위탁·제휴 상담입니다. 연락 후 상태를 바꿔 주세요.
          </p>
        </div>
        <Link href="/partner" target="_blank" rel="noreferrer" className="text-[12px] font-semibold text-forest-600 hover:text-forest-900">
          파트너 페이지 보기 ↗
        </Link>
      </header>

      {params.updated && (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-[13px] text-emerald-800">저장되었습니다.</p>
      )}
      {params.error && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-[13px] text-red-700">처리 중 문제가 발생했습니다.</p>
      )}

      <div className="card flex flex-wrap gap-1.5 p-4">
        {TABS.map((tab) => {
          const active = (status ?? "") === tab.value;
          return (
            <Link
              key={tab.label}
              href={tab.value ? `/admin/partners?status=${tab.value}` : "/admin/partners"}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                active ? "bg-forest-700 text-cream-50" : "bg-cream-100 text-forest-600 hover:bg-cream-200"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
        <span className="ml-auto self-center text-[12px] text-forest-400">표시 {inquiries.length}건</span>
      </div>

      {inquiries.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-[14px] font-semibold text-forest-700">아직 파트너 상담이 없습니다.</p>
          <p className="mt-1.5 text-[12px] text-forest-400">/partner 상담 폼에서 테스트로 접수해 확인할 수 있습니다.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {inquiries.map((inquiry) => (
            <li key={inquiry.id} className="card overflow-hidden">
              <details>
                <summary className="flex cursor-pointer list-none flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-forest-900">{inquiry.contact_name}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLASSES[inquiry.status] ?? ""}`}>
                        {STATUS_LABELS[inquiry.status] ?? inquiry.status}
                      </span>
                      <span className="rounded-full bg-cream-100 px-2 py-0.5 text-[11px] font-medium text-forest-600">
                        {PARTNER_TYPE_LABELS[inquiry.partner_type] ?? inquiry.partner_type}
                      </span>
                      <span className="text-[11px] text-forest-400">{channelLabel(inquiry.channel)}</span>
                    </div>
                    <p className="mt-1 truncate text-[12px] text-forest-500">
                      {inquiry.business_name ?? "이름 미입력"} · {inquiry.location ?? "위치 미입력"} ·{" "}
                      {inquiry.rooms ? `${inquiry.rooms}실` : "규모 미입력"} · {inquiry.phone}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-forest-400">{formatDateTime(inquiry.created_at)}</span>
                </summary>

                <div className="border-t border-cream-200 bg-cream-50/60 px-5 py-5">
                  <dl className="grid gap-3 text-[13px] sm:grid-cols-2">
                    <div>
                      <dt className="text-forest-400">연락처</dt>
                      <dd className="mt-0.5 font-medium text-forest-800">
                        <a href={`tel:${inquiry.phone.replace(/[^0-9+]/g, "")}`} className="hover:underline">
                          {inquiry.phone}
                        </a>
                        {inquiry.email && <span className="block text-[12px] font-normal text-forest-500">{inquiry.email}</span>}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-forest-400">희망 서비스</dt>
                      <dd className="mt-0.5 flex flex-wrap gap-1.5">
                        {inquiry.services.length === 0 ? (
                          <span className="text-forest-500">선택 없음</span>
                        ) : (
                          inquiry.services.map((service) => (
                            <span key={service} className="rounded-full bg-white px-2 py-0.5 text-[11px] text-forest-600 ring-1 ring-cream-300">
                              {SERVICE_LABELS[service] ?? service}
                            </span>
                          ))
                        )}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-forest-400">요청 내용</dt>
                      <dd className="mt-1 whitespace-pre-wrap rounded-xl bg-white px-4 py-3 leading-relaxed text-forest-700">
                        {inquiry.message || "남긴 내용이 없습니다."}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-cream-200 bg-white p-4">
                      <p className="text-[12px] font-semibold text-forest-700">상태 변경</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {Object.entries(STATUS_LABELS).map(([nextStatus, label]) => (
                          <form key={nextStatus} action={updatePartnerInquiryStatus}>
                            <input type="hidden" name="id" value={inquiry.id} />
                            <input type="hidden" name="status" value={nextStatus} />
                            <button
                              type="submit"
                              disabled={inquiry.status === nextStatus}
                              className="rounded-full border border-forest-300 px-3.5 py-1.5 text-[12px] font-semibold text-forest-700 transition hover:bg-forest-50 disabled:opacity-40"
                            >
                              {label}
                            </button>
                          </form>
                        ))}
                      </div>
                    </div>

                    <form action={savePartnerMemo} className="rounded-2xl border border-cream-200 bg-white p-4">
                      <input type="hidden" name="id" value={inquiry.id} />
                      <label className="label" htmlFor={`memo-${inquiry.id}`}>
                        운영 메모
                      </label>
                      <textarea
                        id={`memo-${inquiry.id}`}
                        name="adminMemo"
                        rows={3}
                        defaultValue={inquiry.admin_memo ?? ""}
                        className="field resize-y !py-2.5 text-[13px]"
                        placeholder="통화 결과, 견적, 방문 일정 등"
                      />
                      <button type="submit" className="mt-3 w-full rounded-xl bg-forest-700 px-4 py-2.5 text-[12px] font-semibold text-cream-50">
                        메모 저장
                      </button>
                    </form>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
