"use client";

import { useState } from "react";
import { CHANNEL_COOKIE } from "@/components/channel-tracker";
import DictationTextarea from "@/components/dictation-textarea";
import { receiptOf } from "@/lib/inquiry";

const SERVICES = [
  { value: "full", label: "전체 운영 (예약·청소·시설)" },
  { value: "partial", label: "예약·마케팅만" },
  { value: "cleaning", label: "청소·입퇴실 정비" },
  { value: "facility", label: "시설 점검·수리" },
  { value: "check", label: "긴급 확인·점검" },
];

type State =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | { kind: "done"; receipt: string };

function readChannelCookie(): Record<string, unknown> {
  if (typeof document === "undefined") return {};
  const prefix = `${CHANNEL_COOKIE}=`;
  for (const part of document.cookie.split(";")) {
    const value = part.trim();
    if (value.startsWith(prefix)) {
      try {
        return JSON.parse(decodeURIComponent(value.slice(prefix.length))) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
  }
  return {};
}

export default function PartnerInquiryForm() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [services, setServices] = useState<string[]>([]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const chosen = formData.getAll("services").map((value) => String(value));
    const channel = readChannelCookie();

    const payload = {
      partnerType: String(formData.get("partnerType") ?? "pension"),
      businessName: String(formData.get("businessName") ?? ""),
      location: String(formData.get("location") ?? ""),
      rooms: String(formData.get("rooms") ?? ""),
      contactName: String(formData.get("contactName") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      services: chosen,
      message: String(formData.get("message") ?? ""),
      consent: formData.get("consent") === "on",
      website: String(formData.get("website") ?? ""),
      channel: channel.channel ?? "direct",
    };

    setSubmitting(true);
    setState({ kind: "idle" });

    try {
      const response = await fetch("/api/partner-inquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok?: boolean; id?: string; error?: string };

      if (!response.ok || !result.ok) {
        setState({ kind: "error", message: result.error ?? "접수에 실패했습니다. 잠시 후 다시 시도해 주세요." });
        return;
      }

      setState({ kind: "done", receipt: receiptOf(result.id ?? "") });
      form.reset();
      setServices([]);
    } catch {
      setState({ kind: "error", message: "네트워크 오류로 접수하지 못했습니다. 잠시 후 다시 시도해 주세요." });
    } finally {
      setSubmitting(false);
    }
  }

  if (state.kind === "done") {
    return (
      <div className="card flex flex-col items-center px-6 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest-100 text-forest-700">
          <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h3 className="mt-5 font-serif text-2xl font-bold text-forest-800">상담 신청이 접수되었습니다</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-forest-600">
          남겨 주신 연락처로 확인 후 연락드립니다. 숙소·주택 상태를 보고 가능한 서비스와 비용을
          정리해 안내드리겠습니다.
        </p>
        {state.receipt && (
          <p className="mt-4 rounded-full bg-cream-100 px-4 py-2 text-[13px] font-semibold text-forest-700">
            접수번호 {state.receipt}
          </p>
        )}
        <button type="button" onClick={() => setState({ kind: "idle" })} className="btn-ghost mt-6 !py-2.5">
          새 상담 신청
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 sm:p-8">
      <fieldset>
        <legend className="label">상담 대상</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-cream-300 bg-white p-3.5 text-[13px] has-[:checked]:border-forest-500 has-[:checked]:bg-forest-50">
            <input type="radio" name="partnerType" value="pension" defaultChecked className="mt-0.5 h-4 w-4 text-forest-700" />
            <span>
              <span className="block font-semibold text-forest-800">펜션 사업자</span>
              <span className="block text-[12px] text-forest-500">운영 중이거나 오픈 준비 중인 펜션</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-cream-300 bg-white p-3.5 text-[13px] has-[:checked]:border-forest-500 has-[:checked]:bg-forest-50">
            <input type="radio" name="partnerType" value="homeowner" className="mt-0.5 h-4 w-4 text-forest-700" />
            <span>
              <span className="block font-semibold text-forest-800">개인 주택·세컨하우스 집주인</span>
              <span className="block text-[12px] text-forest-500">주말주택, 빈집, 임대 준비 중인 집</span>
            </span>
          </label>
        </div>
      </fieldset>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="businessName">
            숙소·주택 이름 <span className="text-forest-400">(선택)</span>
          </label>
          <input id="businessName" name="businessName" maxLength={80} className="field" placeholder="예: OO펜션 / OO동 주말주택" />
        </div>
        <div>
          <label className="label" htmlFor="location">
            위치 <span className="text-forest-400">(선택)</span>
          </label>
          <input id="location" name="location" maxLength={120} className="field" placeholder="예: 서귀포시 남원읍 태흥리" />
        </div>
        <div>
          <label className="label" htmlFor="rooms">
            객실·사이트 수 <span className="text-forest-400">(선택)</span>
          </label>
          <input id="rooms" name="rooms" type="number" min={0} max={200} className="field" placeholder="예: 5" />
        </div>
        <div>
          <label className="label" htmlFor="contactName">
            성함 <span className="text-clay-500">*</span>
          </label>
          <input id="contactName" name="contactName" required maxLength={40} className="field" placeholder="홍길동" autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="phone">
            연락처 <span className="text-clay-500">*</span>
          </label>
          <input id="phone" name="phone" required inputMode="tel" maxLength={20} className="field" placeholder="010-0000-0000" autoComplete="tel" />
        </div>
        <div>
          <label className="label" htmlFor="email">
            이메일 <span className="text-forest-400">(선택)</span>
          </label>
          <input id="email" name="email" type="email" maxLength={120} className="field" placeholder="name@example.com" autoComplete="email" />
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="label">필요한 서비스 (복수 선택)</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {SERVICES.map((service) => (
            <label key={service.value} className="flex items-center gap-2 rounded-xl border border-cream-300 bg-white px-3.5 py-3 text-[13px] text-forest-700 has-[:checked]:border-forest-500 has-[:checked]:bg-forest-50">
              <input
                type="checkbox"
                name="services"
                value={service.value}
                checked={services.includes(service.value)}
                onChange={(event) =>
                  setServices((prev) =>
                    event.target.checked ? [...prev, service.value] : prev.filter((value) => value !== service.value),
                  )
                }
                className="h-4 w-4 rounded border-cream-300 text-forest-700"
              />
              {service.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <label className="label" htmlFor="message">
          현재 상황 / 요청사항
        </label>
        <DictationTextarea
          id="message"
          name="message"
          rows={4}
          maxLength={1000}
          className="field resize-y"
          placeholder="예: 예약 응대와 청소만 맡기고 싶습니다. 주말 위주로 손님이 들어옵니다."
          buttonLabel="말로 입력"
          hint="마이크를 누르고 말하면 글로 바뀝니다."
        />
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="mt-4 flex items-start gap-2.5 text-[13px] leading-relaxed text-forest-600">
        <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 rounded border-cream-300 text-forest-700 focus:ring-forest-500" />
        <span>
          상담 응대를 위해 이름·연락처를 수집하며, 응대 완료 후 1년간 보관하고 파기합니다.
          <span className="text-clay-500"> *</span>
        </span>
      </label>

      {state.kind === "error" && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {state.message}
        </p>
      )}

      <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full !py-3.5 disabled:opacity-60">
        {submitting ? "접수 중..." : "파트너 상담 신청하기"}
      </button>
    </form>
  );
}
