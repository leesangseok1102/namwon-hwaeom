import Link from "next/link";
import type { Metadata } from "next";
import LandscapeBackdrop from "@/components/landscape-backdrop";
import PartnerInquiryForm from "@/components/partner-inquiry-form";
import CopyButton from "@/components/copy-button";
import { REFERENCE_CAPTION, REFERENCE_CREDIT, stayImages } from "@/content/stay-images";

export const metadata: Metadata = {
  title: "파트너 안내 | 펜션 위탁 운영",
  description:
    "남원읍 여행의 펜션 위탁 운영. 코스로 손님을 데려오고, 그 손님의 방을 숙소를 맡은 사람이 관리합니다. 예약·마케팅만, 청소·시설까지, 전체 운영 세 가지로 고를 수 있습니다.",
};

/** 선택지 3개 — 맡기는 범위가 곧 요율이다. */
const OPTIONS = [
  {
    key: "A",
    title: "예약·마케팅만",
    lead: "방은 사장님이 관리하고, 예약과 홍보만 맡깁니다.",
    rate: "매출의 8~12%",
    tasks: ["채널 등록·관리(자체·에어비앤비·네이버)", "SNS·블로그 콘텐츠와 유입 관리", "문의 응대와 예약 달력 정리"],
    owner: "청소·시설·현장 응대는 사장님",
    note: "빈 방을 채우는 데 집중하는 가장 가벼운 형태입니다.",
  },
  {
    key: "B",
    title: "청소·시설까지",
    lead: "예약은 사장님이, 청소와 시설 점검은 마을 사람이 맡습니다.",
    rate: "회전 청소 3.2만~5만 원 + 점검",
    tasks: ["퇴실 청소·침구·수건·소모품", "시설 점검(출장 3만 원, 수리 시 무료)", "긴급 확인(동파·누수·문단속) 사진 보고"],
    owner: "예약·요금·CS는 사장님",
    note: "숙소는 그대로 두고 손이 필요한 일만 넘기는 형태입니다.",
  },
  {
    key: "C",
    title: "전체 운영",
    lead: "예약부터 청소·시설·정산까지 한 사람이 끝까지 맡습니다.",
    rate: "매출의 25~30%",
    tasks: ["예약·응대·채널 관리", "청소·린넨·입퇴실 정비", "시설 점검·수리 연결", "월 정산 리포트"],
    owner: "사장님은 현장과 단골에 집중",
    note: "숙소 규모와 비품 포함 여부에 따라 요율을 조정합니다.",
  },
];

/** 정산 예시 — 6객실 · 월 40실박 기준(추정치). */
const SETTLEMENT_ROWS = [
  { label: "월 매출 (40실박 × 13만 원)", value: "520만 원", note: "하한" },
  { label: "월 매출 (40실박 × 15만 원)", value: "600만 원", note: "상한" },
  { label: "전체 운영 25~30%", value: "130만~180만 원", note: "520만×25% ~ 600만×30%" },
  { label: "예약·마케팅만 8~12%", value: "42만~72만 원", note: "520만×8% ~ 600만×12%" },
  { label: "청소 40회전 (3.2만~5만)", value: "128만~200만 원", note: "회전 청소만 맡길 때" },
];

const STEPS = [
  { step: "01", title: "상담 신청", body: "아래 폼으로 숙소 상황을 남겨 주시면 연락드립니다." },
  { step: "02", title: "현장 확인 · 견적", body: "숙소를 보고 맡길 범위와 비용을 정리합니다." },
  { step: "03", title: "계약", body: "업무 범위·수수료·정산 주기·책임 범위를 문서로 정합니다." },
  { step: "04", title: "운영 · 월 정산", body: "매달 문의·매출·수수료를 리포트로 보내 드립니다." },
];

const FAQ = [
  {
    q: "수수료에 청소비가 포함되나요?",
    a: "전체 운영(매출 25~30%)에는 퇴실 청소와 입퇴실 정비가 포함됩니다. 예약·마케팅만(8~12%)에는 포함되지 않고, 청소만 맡기실 때는 회전 1회 3.2만~5만 원으로 계산합니다.",
  },
  {
    q: "어디까지 책임지나요?",
    a: "업무 범위·긴급 출동 조건·추가 비용 기준·정산 주기·사고·파손 책임을 계약서에 적습니다. 책임 한도는 해당 월 구독료(수수료)를 넘지 않는 것으로 시작합니다.",
  },
  {
    q: "예약은 어디로 들어오나요?",
    a: "자체 사이트 문의, 에어비앤비, 네이버 예약을 한 달력에서 관리합니다. 예약이 들어오면 채널과 상관없이 마감 처리하고, 매달 채널별 매출·수수료를 정리해 보내 드립니다.",
  },
  {
    q: "상담만 받아도 비용이 있나요?",
    a: "없습니다. 상담과 현장 확인까지 무료이고, 진행하지 않으셔도 됩니다. 계약서에 서명하기 전에는 어떤 비용도 발생하지 않습니다.",
  },
  {
    q: "요금은 언제 확정되나요?",
    a: "아래 금액은 2026년 12월 시세와 남원읍 기준으로 계산한 추정치입니다. 실제 요율·단가는 상담과 현장 확인 뒤 협의로 정합니다.",
  },
];

const OWNER_MESSAGE = `안녕하세요, 남원읍 여행입니다.
보내주신 집(펜션) 위탁 상담 가능 여부 확인했습니다.
가능하시면 이번 주 중 15분 통화로 맡길 범위만 정하고, 방문 확인 후 견적 드리겠습니다.
상담은 무료이고, 진행하지 않으셔도 됩니다.`;

export default function PartnerPage() {
  const villagePhotos = stayImages("hwaeum");

  return (
    <div className="bg-cream-50">
      <header className="sticky top-0 z-50 border-b border-cream-200/80 bg-cream-50/90 backdrop-blur-md">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-cream-50">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M4 20V10.8L12 4l8 6.8V20h-5.4v-5.6H9.4V20H4Z" fill="currentColor" opacity="0.92" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block font-serif text-[17px] font-bold text-forest-800">남원읍 여행</span>
              <span className="block text-[10px] tracking-[0.18em] text-forest-500">PARTNER</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="hidden text-[13px] font-medium text-forest-600 hover:text-forest-900 sm:block">
              여행 사이트
            </Link>
            <Link href="/partner/login" className="rounded-full border border-forest-300/70 px-4 py-2 text-[12px] font-semibold text-forest-700 hover:bg-forest-50">
              파트너 로그인
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* ① 한 줄 정의 */}
        <section className="relative isolate overflow-hidden pb-16 pt-20 text-cream-100 sm:pb-20 sm:pt-24">
          <LandscapeBackdrop />
          <div className="wrap relative">
            <p className="inline-flex items-center gap-2 rounded-full border border-cream-100/25 bg-white/5 px-4 py-1.5 text-[11px] tracking-[0.16em] text-cream-100/90 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-clay-300" />
              FOR PENSION OWNERS
            </p>
            <h1 className="mt-6 max-w-3xl font-serif text-[2.1rem] leading-[1.3] text-cream-50 sm:text-5xl sm:leading-[1.2]">
              동네 코스로 손님을 데려오고,
              <br />
              그 손님의 방을 우리가 관리합니다.
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-cream-100/85">
              숙소를 맡는 사람이 예약·청소·시설·점검을 끝까지 확인합니다. 멀리 계셔도 집 걱정 없이
              지내시도록, 필요한 만큼만 골라 맡기세요.
            </p>
            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-cream-100/85">
              <li>· 상담은 무료, 계약 전 비용 없음</li>
              <li>· 맡긴 범위만큼만 수수료</li>
              <li>· 매달 정산 리포트</li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="#options" className="btn-clay">
                맡길 범위 고르기
              </Link>
              <Link
                href="#apply"
                className="inline-flex items-center justify-center rounded-full border border-cream-100/35 px-6 py-3 text-sm font-semibold text-cream-50 transition hover:bg-white/10"
              >
                파트너 상담 신청
              </Link>
            </div>
            <p className="mt-8 max-w-xl text-[12px] leading-relaxed text-cream-100/60">
              ※ 아래 금액은 2026년 12월 시세와 남원읍 기준으로 계산한 추정치입니다. 실제 요율·단가는 상담 후
              협의로 조정됩니다. (계산 기준: 6객실 · 월 40실박 · 1박 13~15만 원)
            </p>
          </div>
        </section>

        {/* ② 선택지 3개 */}
        <section id="options" className="wrap scroll-mt-20 py-16 sm:py-20">
          <p className="eyebrow">Options</p>
          <h2 className="section-title mt-2">맡길 범위는 세 가지</h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
            예약·마케팅만 맡기는 가벼운 형태부터, 청소·시설까지, 전체 운영까지. 숙소 상황에 맞춰 고르시면
            됩니다.
          </p>

          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {OPTIONS.map((option) => (
              <article key={option.key} className="card flex h-full flex-col p-6">
                <span className="font-serif text-2xl text-clay-500">{option.key}</span>
                <h3 className="mt-1 font-serif text-xl font-bold text-forest-800">{option.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-forest-600">{option.lead}</p>
                <p className="mt-4 rounded-xl bg-cream-100 px-4 py-2.5 text-[13px] font-semibold text-forest-800">
                  {option.rate}
                </p>
                <ul className="mt-4 space-y-1.5 text-[12px] leading-relaxed text-forest-600">
                  {option.tasks.map((task) => (
                    <li key={task} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-clay-400" />
                      {task}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-4">
                  <p className="text-[11px] text-forest-400">사장님 몫 · {option.owner}</p>
                  <p className="mt-1.5 border-t border-cream-200 pt-2 text-[11px] leading-relaxed text-forest-400">
                    {option.note}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <p className="mt-5 rounded-2xl border border-cream-200 bg-white/70 px-5 py-4 text-[12px] leading-relaxed text-forest-600">
            <span className="font-semibold text-forest-700">선택 옵션</span> · 스마트폰 원격 CCTV·시설 관리 연동
            지원 — 필요하시면 협력사 실비로 연결해 드립니다. (설치·A/S는 협력사 몫)
          </p>
        </section>

        {/* ③ 정산 예시 */}
        <section id="settlement" className="scroll-mt-20 bg-cream-100/60 py-16 sm:py-20">
          <div className="wrap">
            <p className="eyebrow">Settlement</p>
            <h2 className="section-title mt-2">정산은 이렇게 계산합니다</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
              6객실 · 월 40실박을 기준으로 계산한 예시입니다. 남원읍은 1호점 화음휴양펜션 5실부터 시작합니다. 매달 같은 방식으로
              정산 내역을 보내 드립니다.
            </p>

            <div className="mt-7 overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-card">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-forest-800 text-[12px] text-cream-100">
                  <tr>
                    <th className="px-5 py-4 font-semibold">항목</th>
                    <th className="px-5 py-4 font-semibold">금액</th>
                    <th className="hidden px-5 py-4 font-semibold sm:table-cell">계산</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {SETTLEMENT_ROWS.map((row) => (
                    <tr key={row.label}>
                      <td className="px-5 py-3.5 text-forest-700">{row.label}</td>
                      <td className="px-5 py-3.5 font-semibold text-forest-900">{row.value}</td>
                      <td className="hidden px-5 py-3.5 text-[12px] text-forest-400 sm:table-cell">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-[12px] leading-relaxed text-amber-900">
              위 금액은 2026년 12월 시세와 남원읍 기준으로 계산한 <strong className="font-semibold">추정치</strong>
              입니다. 실제 요율·단가는 상담 후 협의로 조정됩니다. 정산 주기와 부가세 포함 여부는 계약서에 함께
              적습니다.
            </p>
          </div>
        </section>

        {/* ④ 진행 순서 */}
        <section id="process" className="scroll-mt-20 py-16 sm:py-20">
          <div className="wrap">
            <p className="eyebrow">Process</p>
            <h2 className="section-title mt-2">진행 순서</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step) => (
                <div key={step.step} className="rounded-3xl border border-cream-200 bg-white p-6">
                  <span className="font-serif text-sm text-clay-500">{step.step}</span>
                  <h3 className="mt-2 font-semibold text-forest-800">{step.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-forest-600">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ⑤ FAQ */}
        <section id="faq" className="scroll-mt-20 bg-cream-100/60 py-16 sm:py-20">
          <div className="wrap">
            <p className="eyebrow">FAQ</p>
            <h2 className="section-title mt-2">맡기기 전에 많이 묻는 것</h2>
            <div className="mt-7 space-y-3">
              {FAQ.map((item) => (
                <details key={item.q} className="group rounded-2xl border border-cream-200 bg-white p-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold text-forest-800">
                    {item.q}
                    <span className="shrink-0 text-forest-400 transition group-open:rotate-45">＋</span>
                  </summary>
                  <p className="mt-3 text-[13px] leading-relaxed text-forest-600">{item.a}</p>
                </details>
              ))}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {villagePhotos.slice(0, 3).map((photo) => (
                <img
                  key={photo.src}
                  src={photo.src}
                  alt={photo.alt}
                  width={940}
                  height={529}
                  loading="lazy"
                  className="h-32 w-full rounded-2xl object-cover sm:h-36"
                />
              ))}
            </div>
            <p className="mt-2 text-[11px] text-forest-400">
              제주 남원읍 현장 · {REFERENCE_CAPTION} · {REFERENCE_CREDIT}
            </p>
          </div>
        </section>

        {/* ⑥ 상담 폼 */}
        <section id="apply" className="scroll-mt-20 py-16 sm:py-20">
          <div className="wrap grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <p className="eyebrow">Apply</p>
              <h2 className="section-title mt-2">파트너 상담 신청</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-forest-600">
                지금 운영 중인 숙소 상황을 간단히 남겨 주세요. 가능한 범위와 비용을 정리해 연락드립니다. 상담과
                현장 확인까지 무료입니다.
              </p>
              <div className="mt-5 rounded-2xl border border-cream-200 bg-white p-5">
                <p className="text-[13px] font-semibold text-forest-800">문자로 먼저 안내하실 때</p>
                <p className="mt-1 text-[12px] leading-relaxed text-forest-500">
                  사장님께 보낼 안내 문구입니다. 이름·지역만 바꿔 보내세요.
                </p>
                <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-cream-50 px-3.5 py-3 text-[12px] leading-relaxed text-forest-700">
                  {OWNER_MESSAGE}
                </pre>
                <CopyButton value={OWNER_MESSAGE} label="안내 문구 복사" className="mt-3" />
              </div>
              <div className="mt-6 rounded-2xl border border-cream-200 bg-white p-5 text-[13px] leading-relaxed text-forest-600">
                <p className="font-semibold text-forest-800">이미 계약한 파트너는</p>
                <p className="mt-1">파트너 로그인에서 이번 달 문의·매출·정산 내역을 확인하실 수 있습니다.</p>
                <Link href="/partner/login" className="mt-3 inline-block text-[13px] font-semibold text-forest-700 underline decoration-forest-300 underline-offset-4">
                  파트너 로그인 →
                </Link>
              </div>
              <p className="mt-4 text-[12px] leading-relaxed text-forest-400">
                운영 · 화음휴양펜션 | 제주특별자치도 서귀포시 남원읍 태위로894번길 36 · 064-764-7004
              </p>
            </div>

            <PartnerInquiryForm />
          </div>
        </section>

        {/* 홈케어 분리 안내 — 1줄 배너 */}
        <section className="wrap pb-16">
          <p className="rounded-2xl bg-forest-800 px-5 py-4 text-center text-[12px] leading-relaxed text-cream-100/85">
            주말주택·개인주택 청소와 수리는 숙박과 따로 운영합니다. → 마을 홈케어 (준비 중)
          </p>
        </section>
      </main>

      <footer className="border-t border-cream-200 bg-cream-50 py-10">
        <div className="wrap flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-serif text-[15px] font-bold text-forest-800">남원읍 여행 · 파트너</p>
            <p className="mt-1 text-[12px] text-forest-500">운영 · 화음휴양펜션</p>
            <p className="mt-1 text-[12px] text-forest-400">표시된 요금은 추정치이며 현장 확인 후 협의로 정합니다.</p>
          </div>
          <div className="flex gap-4 text-[12px] text-forest-500">
            <Link href="/" className="hover:text-forest-800">
              여행 사이트
            </Link>
            <Link href="/partner/login" className="hover:text-forest-800">
              파트너 로그인
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
