"use client";

import { useState } from "react";
import SpeakButton from "@/components/speak-button";
import { STATUS_CLASSES, STATUS_LABELS, formatDate, formatDateTime, stayLabel } from "@/lib/format";

type InquiryView = {
  receipt: string;
  guestName: string;
  pensionName: string;
  unitName: string | null;
  checkIn: string | null;
  checkOut: string | null;
  guests: number | null;
  status: string;
  createdAt: string;
  message: string | null;
  reply: string | null;
  repliedAt: string | null;
};

export default function InquiryLookup({ defaultReceipt = "" }: { defaultReceipt?: string }) {
  const [receipt, setReceipt] = useState(defaultReceipt.toUpperCase());
  const [last4, setLast4] = useState("");
  const [data, setData] = useState<InquiryView | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");
    setData(null);

    try {
      const response = await fetch("/api/inquiry-lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ receipt, phoneLast4: last4 }),
      });
      const result = (await response.json()) as { ok?: boolean; inquiry?: InquiryView; error?: string };

      if (!response.ok || !result.ok || !result.inquiry) {
        setError(result.error ?? "문의를 찾지 못했습니다. 접수번호와 연락처 뒷자리를 확인해 주세요.");
        return;
      }
      setData(result.inquiry);
    } catch {
      setError("네트워크 오류로 조회하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={onSubmit} className="card p-6 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="receipt">
              접수번호 <span className="text-clay-500">*</span>
            </label>
            <input
              id="receipt"
              value={receipt}
              onChange={(event) => setReceipt(event.target.value.toUpperCase())}
              maxLength={12}
              className="field font-mono tracking-widest"
              placeholder="예: 8D3E3A6B"
              autoComplete="off"
              autoCapitalize="characters"
            />
            <p className="mt-1.5 text-[11px] text-forest-400">문의를 남기면 화면에 나오는 8자리입니다.</p>
          </div>
          <div>
            <label className="label" htmlFor="last4">
              연락처 뒷 4자리 <span className="text-clay-500">*</span>
            </label>
            <input
              id="last4"
              value={last4}
              onChange={(event) => setLast4(event.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
              inputMode="numeric"
              maxLength={4}
              className="field tracking-[0.3em]"
              placeholder="0000"
              autoComplete="off"
            />
            <p className="mt-1.5 text-[11px] text-forest-400">문의할 때 적은 전화번호 마지막 4자리.</p>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary mt-5 w-full !py-3 disabled:opacity-60">
          {loading ? "확인 중..." : "내 문의 확인하기"}
        </button>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
            {error}
          </p>
        )}
      </form>

      {data && (
        <div className="card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">Inquiry</p>
              <h2 className="mt-1 font-serif text-xl text-forest-900">
                {data.guestName} 님의 문의
              </h2>
            </div>
            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STATUS_CLASSES[data.status] ?? ""}`}>
              {STATUS_LABELS[data.status] ?? data.status}
            </span>
          </div>

          <dl className="mt-4 grid gap-3 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-forest-400">접수번호</dt>
              <dd className="mt-0.5 font-mono font-semibold tracking-widest text-forest-800">{data.receipt}</dd>
            </div>
            <div>
              <dt className="text-forest-400">접수일</dt>
              <dd className="mt-0.5 font-medium text-forest-800">{formatDateTime(data.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-forest-400">숙소 · 옵션</dt>
              <dd className="mt-0.5 font-medium text-forest-800">
                {data.pensionName}
                {data.unitName ? ` · ${data.unitName}` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-forest-400">일정 · 인원</dt>
              <dd className="mt-0.5 font-medium text-forest-800">
                {stayLabel(data.checkIn, data.checkOut)} · {data.guests ?? 1}명
              </dd>
            </div>
            {data.message && (
              <div className="sm:col-span-2">
                <dt className="text-forest-400">내가 남긴 문의</dt>
                <dd className="mt-1 whitespace-pre-wrap rounded-xl bg-cream-50 px-4 py-3 leading-relaxed text-forest-700">
                  {data.message}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-emerald-900">답변</p>
              {data.reply && <SpeakButton text={data.reply} label="답변 듣기" />}
            </div>

            {data.reply ? (
              <>
                <p className="mt-2 whitespace-pre-wrap rounded-xl bg-white px-4 py-3 text-[13px] leading-relaxed text-forest-800">
                  {data.reply}
                </p>
                <p className="mt-2 text-[11px] text-emerald-800">
                  {data.repliedAt ? `${formatDateTime(data.repliedAt)} 등록` : "등록된 답변"} · 🔊 버튼을 누르면 소리로 들려드립니다.
                </p>
              </>
            ) : (
              <p className="mt-2 text-[13px] leading-relaxed text-emerald-900">
                아직 답변이 등록되지 않았습니다. 담당자가 확인한 뒤 이 화면에 답변을 남깁니다. 답변이 등록되면 🔊 버튼으로
                소리로도 들을 수 있습니다.
              </p>
            )}
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-forest-400">
            접수일 {formatDate(data.createdAt)} · 문의 응대를 위해 남긴 연락처로 담당자가 회신드립니다. 답변이 보이지 않으면
            접수번호와 연락처 뒷자리를 다시 확인해 주세요.
          </p>
        </div>
      )}
    </div>
  );
}
