import Link from "next/link";
import type { Metadata } from "next";
import { getAllPensions, listInquiries } from "@/lib/data";
import { channelLabel, CHANNEL_LABELS } from "@/lib/channel";
import { formatDateTime, formatKrw, STATUS_CLASSES, STATUS_LABELS, stayLabel } from "@/lib/format";
import { updateInquiryDetails, updateInquiryStatus } from "@/app/admin/actions";
import ReplyEditor from "@/components/admin/reply-editor";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "예약·문의 관리",
  robots: { index: false, follow: false },
};

type SearchParams = {
  status?: string;
  pension?: string;
  channel?: string;
  updated?: string;
  error?: string;
};

const STATUS_TABS = [
  { value: "", label: "전체" },
  { value: "pending", label: "대기" },
  { value: "confirmed", label: "확정" },
  { value: "completed", label: "완료" },
  { value: "cancelled", label: "취소" },
];

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const status = params.status && ["pending", "confirmed", "completed", "cancelled"].includes(params.status) ? params.status : undefined;
  const pensionId = params.pension || undefined;
  const channel = params.channel || undefined;

  const [pensions, inquiries] = await Promise.all([
    getAllPensions(),
    listInquiries({ status, pensionId, channel, limit: 300 }),
  ]);

  const queryString = (next: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    const merged = { status, pension: pensionId, channel, ...next };
    for (const [key, value] of Object.entries(merged)) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/admin/inquiries?${text}` : "/admin/inquiries";
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">Inquiries</p>
          <h1 className="mt-1.5 font-serif text-2xl text-forest-900 sm:text-3xl">예약·문의 관리</h1>
          <p className="mt-1.5 text-[13px] text-forest-500">
            상태를 바꾸고 견적 금액을 입력하면 수익·수수료 탭에 바로 반영됩니다.
          </p>
        </div>
        <p className="text-[12px] text-forest-400">표시 {inquiries.length}건</p>
      </header>

      {params.updated && (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-[13px] text-emerald-800">
          {params.updated === "reply"
            ? "답변을 저장했습니다. 손님은 ‘문의 확인’ 화면에서 접수번호와 연락처 뒷자리를 넣으면 이 답변을 글과 소리로 볼 수 있습니다."
            : "저장되었습니다."}
        </p>
      )}
      {params.error && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-[13px] text-red-700">
          처리 중 문제가 발생했습니다. 입력값을 확인해 주세요.
        </p>
      )}

      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = (status ?? "") === tab.value;
            return (
              <Link
                key={tab.label}
                href={queryString({ status: tab.value || undefined })}
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                  active ? "bg-forest-700 text-cream-50" : "bg-cream-100 text-forest-600 hover:bg-cream-200"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <form method="get" className="mt-4 grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
          {status && <input type="hidden" name="status" value={status} />}
          <select name="pension" defaultValue={pensionId ?? ""} className="field !py-2.5 text-[13px]">
            <option value="">모든 숙소</option>
            {pensions.map((pension) => (
              <option key={pension.id} value={pension.id}>
                {pension.name}
              </option>
            ))}
          </select>
          <select name="channel" defaultValue={channel ?? ""} className="field !py-2.5 text-[13px]">
            <option value="">모든 유입 채널</option>
            {Object.entries(CHANNEL_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-xl bg-forest-700 px-5 py-2.5 text-[13px] font-semibold text-cream-50">
            필터 적용
          </button>
        </form>
      </div>

      {inquiries.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-[14px] font-semibold text-forest-700">조건에 맞는 문의가 없습니다.</p>
          <p className="mt-1.5 text-[12px] text-forest-400">필터를 바꾸거나 공개 사이트에서 문의를 남겨 테스트해 보세요.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {inquiries.map((inquiry) => (
            <li key={inquiry.id} className="card overflow-hidden">
              <details className="group">
                <summary className="flex cursor-pointer list-none flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-forest-900">{inquiry.guest_name}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLASSES[inquiry.status] ?? ""}`}>
                        {STATUS_LABELS[inquiry.status] ?? inquiry.status}
                      </span>
                      <span className="rounded-full bg-cream-100 px-2 py-0.5 text-[11px] font-medium text-forest-600">
                        {channelLabel(inquiry.channel)}
                      </span>
                      {inquiry.reply_message ? (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          답변 등록
                        </span>
                      ) : null}
                      {inquiry.quoted_amount ? (
                        <span className="text-[11px] font-semibold text-forest-500">{formatKrw(inquiry.quoted_amount)}</span>
                      ) : null}
                    </div>
                    <p className="truncate text-[12px] text-forest-500">
                      {inquiry.pensions?.name ?? "숙소 미지정"}
                      {inquiry.unit_name ? ` · ${inquiry.unit_name}` : ""} · {stayLabel(inquiry.check_in, inquiry.check_out)} ·{" "}
                      {inquiry.guests ?? 1}명 · {inquiry.phone}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-[11px] text-forest-400">
                    <span>{formatDateTime(inquiry.created_at)}</span>
                    <span className="rounded-full border border-cream-300 px-2 py-1 text-forest-500 group-open:hidden">열기</span>
                  </div>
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
                      <dt className="text-forest-400">숙소 · 옵션</dt>
                      <dd className="mt-0.5 font-medium text-forest-800">
                        {inquiry.pensions?.name ?? "숙소 미지정"}
                        {inquiry.unit_name ? ` · ${inquiry.unit_name}` : ""}
                        {inquiry.unit_price ? ` (${formatKrw(inquiry.unit_price)}~)` : ""}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-forest-400">일정 · 인원</dt>
                      <dd className="mt-0.5 font-medium text-forest-800">
                        {stayLabel(inquiry.check_in, inquiry.check_out)} · {inquiry.guests ?? 1}명
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-forest-400">요청사항</dt>
                      <dd className="mt-1 whitespace-pre-wrap rounded-xl bg-white px-4 py-3 leading-relaxed text-forest-700">
                        {inquiry.message || "남긴 요청사항이 없습니다."}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-forest-400">유입 경로</dt>
                      <dd className="mt-0.5 text-[12px] text-forest-600">
                        {channelLabel(inquiry.channel)}
                        {inquiry.utm_source && ` · utm_source=${inquiry.utm_source}`}
                        {inquiry.utm_medium && ` · medium=${inquiry.utm_medium}`}
                        {inquiry.utm_campaign && ` · campaign=${inquiry.utm_campaign}`}
                        {inquiry.landing_path && <span className="block text-forest-400">첫 페이지 {inquiry.landing_path}</span>}
                        {inquiry.referrer && <span className="block truncate text-forest-400">리퍼러 {inquiry.referrer}</span>}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-cream-200 bg-white p-4">
                      <p className="text-[12px] font-semibold text-forest-700">상태 변경</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(["pending", "confirmed", "completed", "cancelled"] as const).map((nextStatus) => (
                          <form key={nextStatus} action={updateInquiryStatus}>
                            <input type="hidden" name="id" value={inquiry.id} />
                            <input type="hidden" name="status" value={nextStatus} />
                            <button
                              type="submit"
                              disabled={inquiry.status === nextStatus}
                              className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition disabled:opacity-40 ${
                                nextStatus === "cancelled"
                                  ? "border-stone-300 text-stone-600 hover:bg-stone-50"
                                  : "border-forest-300 text-forest-700 hover:bg-forest-50"
                              }`}
                            >
                              {STATUS_LABELS[nextStatus]}
                            </button>
                          </form>
                        ))}
                      </div>
                      <p className="mt-3 text-[11px] leading-relaxed text-forest-400">
                        상태를 바꾸면 즉시 저장됩니다. 취소는 기록을 남기기 위해 삭제 대신 사용합니다.
                      </p>
                    </div>

                    <form action={updateInquiryDetails} className="rounded-2xl border border-cream-200 bg-white p-4">
                      <input type="hidden" name="id" value={inquiry.id} />
                      <label className="label" htmlFor={`amount-${inquiry.id}`}>
                        견적·예약 금액(원)
                      </label>
                      <input
                        id={`amount-${inquiry.id}`}
                        name="quotedAmount"
                        inputMode="numeric"
                        defaultValue={inquiry.quoted_amount ?? ""}
                        placeholder="예: 350000"
                        className="field !py-2.5 text-[13px]"
                      />
                      <label className="label mt-3" htmlFor={`memo-${inquiry.id}`}>
                        운영 메모
                      </label>
                      <textarea
                        id={`memo-${inquiry.id}`}
                        name="adminMemo"
                        rows={2}
                        defaultValue={inquiry.admin_memo ?? ""}
                        className="field resize-y !py-2.5 text-[13px]"
                        placeholder="통화 결과, 입금 여부 등"
                      />
                      <button type="submit" className="mt-3 w-full rounded-xl bg-forest-700 px-4 py-2.5 text-[12px] font-semibold text-cream-50">
                        저장
                      </button>
                    </form>
                  </div>
                  <div className="mt-4">
                    <ReplyEditor
                      key={`${inquiry.id}-${inquiry.replied_at ?? "none"}`}
                      inquiryId={inquiry.id}
                      guestName={inquiry.guest_name}
                      defaultReply={inquiry.reply_message ?? ""}
                      repliedAt={inquiry.replied_at}
                    />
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
