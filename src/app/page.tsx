import Link from "next/link";
import SiteHeader from "@/components/site-header";
import PensionGrid from "@/components/pension-grid";
import InquiryForm from "@/components/inquiry-form";
import QuickSearch from "@/components/quick-search";
import StatusBoard from "@/components/status-board";
import CopyButton from "@/components/copy-button";
import { getPublishedPensions } from "@/lib/data";
import { activeUnits } from "@/lib/stay";
import { getBlockedDateMap } from "@/lib/availability";
import { addDays } from "@/lib/ical";
import { todayInSeoul } from "@/lib/format";
import { REFERENCE_CAPTION, primaryStayImage } from "@/content/stay-images";

// 5분 캐시(ISR). 관리자 화면·문의 API는 종전대로 매 요청 최신값을 쓴다.
export const revalidate = 300;

const STATS = [
  { value: "숙소 3곳", label: "화음휴양펜션 · 인근 독채" },
  { value: "객실 5실", label: "13평 · 18평 · 복층" },
  { value: "해안도로변", label: "태흥리 바다까지 걸어서" },
  { value: "2013년부터", label: "화음휴양펜션 운영" },
];

const REASONS = [
  {
    title: "해안도로변, 바다와 별",
    body: "제주 남원읍 태흥리, 해안도로를 끼고 앉은 휴양펜션입니다. 복층 A·E동은 지붕창으로 바다와 밤하늘의 별을 방 안에서 봅니다. 조용한 동네라 저녁은 파도 소리가 먼저 들립니다.",
    icon: (
      <path d="M4 20V10.8L12 4l8 6.8V20h-5.4v-5.6H9.4V20H4Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    ),
  },
  {
    title: "취향대로 고르는 하룻밤",
    body: "13평형과 18평형, 지붕창이 있는 복층까지. 혼자 오는 짧은 여행부터 가족·친구 단체까지 인원에 맞춰 고르고, 각 동마다 개별 바비큐를 합니다.",
    icon: (
      <path d="M4 18 12 6l8 12M8.5 18 12 12l3.5 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
  {
    title: "남원읍 안에서 함께",
    body: "걸어서 바다, 차로 십 분이면 위미동백수목원과 남원큰엉. 겨울 감귤밭과 올레길, 가시리 유채꽃까지 제주 동부 여행의 중심에 있습니다.",
    icon: (
      <path d="M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
];

const VILLAGE_FACTS = [
  { year: "도보 5분", text: "태흥리 해안 · 올레길 (바다 산책)" },
  { year: "차 10분", text: "위미동백수목원 · 남원큰엉해안경승지" },
  { year: "차 20분", text: "표선해수욕장 · 성산일출봉 방면" },
  { year: "겨울", text: "감귤 수확 철, 남원읍 감귤밭 풍경" },
];

export default async function HomePage() {
  const pensions = await getPublishedPensions();
  const flagship = pensions.find((pension) => pension.is_flagship) ?? pensions[0];
  const options = pensions.map((pension) => ({
    id: pension.id,
    name: pension.name,
    slug: pension.slug,
    units: activeUnits(pension).map((unit) => ({
      id: unit.id,
      name: unit.name,
      capacity: unit.capacity,
      base_price: unit.base_price,
      weekend_price: unit.weekend_price,
      unit_type: unit.unit_type,
    })),
  }));
  const totalUnits = options.reduce((sum, pension) => sum + pension.units.length, 0);
  const heroImage = primaryStayImage(flagship?.slug);

  // 소비자 예약 달력에 표시할 마감 날짜(자체 확정 예약 + 에어비앤비 iCal + 네이버 예약 + 차단)
  // 60일만 읽는다. 150일치는 Supabase 응답이 느려져 첫 화면이 늦어진다.
  const today = todayInSeoul();
  const availabilityHorizon = addDays(today, 60);
  const blockedByUnit = await getBlockedDateMap(
    pensions.flatMap((pension) => activeUnits(pension).map((unit) => ({ id: unit.id, pension_id: pension.id }))),
    today,
    availabilityHorizon,
  );

  return (
    <>
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden pb-16 pt-20 sm:pb-24 sm:pt-28">
          <div className="absolute inset-0 -z-10">
            {heroImage && <img src={heroImage.src} alt="" className="h-full w-full object-cover" aria-hidden="true" />}
            <div className="absolute inset-0 bg-gradient-to-r from-forest-900/95 via-forest-900/85 to-forest-900/45" />
          </div>
          <div className="wrap relative">
            <div className="max-w-2xl animate-fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-cream-100/25 bg-white/5 px-4 py-1.5 text-[11px] font-medium tracking-[0.16em] text-cream-100/90 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-clay-300" />
                제주 서귀포시 남원읍 태흥리 · 해안도로변
              </p>
              <h1 className="mt-6 font-serif text-[2.4rem] leading-[1.25] text-cream-50 sm:text-6xl sm:leading-[1.18]">
                바다와 별이
                <br />
                창문 안으로.
              </h1>
              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-cream-100/85 sm:text-base">
                화음휴양펜션과 남원읍의 독채까지. 객실과 옵션을 한곳에서 비교하고, 문의를 남기면
                담당자가 직접 확인해 답합니다.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="#stay" className="btn-clay">
                  숙소 둘러보기
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
                <Link
                  href="#inquiry"
                  className="inline-flex items-center justify-center rounded-full border border-cream-100/35 px-6 py-3 text-sm font-semibold text-cream-50 transition hover:bg-white/10"
                >
                  예약 문의
                </Link>
              </div>

              <QuickSearch />
            </div>

            {heroImage && <p className="mt-4 text-[10px] text-cream-100/50">{REFERENCE_CAPTION}</p>}

            <dl className="mt-14 grid grid-cols-2 gap-x-4 gap-y-6 border-t border-cream-100/15 pt-8 sm:mt-20 sm:grid-cols-4">
              {STATS.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-[11px] tracking-[0.12em] text-cream-100/60">{stat.label}</dt>
                  <dd className="mt-1.5 font-serif text-xl text-cream-50 sm:text-2xl">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Reasons */}
        <section className="wrap -mt-6 pb-20 sm:pb-24">
          <div className="grid gap-5 md:grid-cols-3">
            {REASONS.map((reason) => (
              <div key={reason.title} className="card p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-50 text-forest-600">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
                    {reason.icon}
                  </svg>
                </span>
                <h2 className="mt-5 font-serif text-lg font-bold text-forest-800">{reason.title}</h2>
                <p className="mt-2 text-[14px] leading-relaxed text-forest-600">{reason.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Stay */}
        <section id="stay" className="scroll-mt-20 bg-cream-100/60 py-20 sm:py-24">
          <div className="wrap">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Stay</p>
                <h2 className="section-title mt-2">남원읍에서 묵을 곳</h2>
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-forest-600">
                  숙소마다, 그리고 같은 숙소 안에서도 옵션마다 가격이 다릅니다. 원하는 방식으로 골라
                  문의해 주세요. 총 {pensions.length}곳 · {totalUnits}개 옵션.
                </p>
              </div>
              <p className="text-[12px] text-forest-400">
                * 시범 운영 기간으로 일부 숙소·요금은 오픈 준비 중입니다.
              </p>
            </div>

            <div className="mt-7">
              <PensionGrid pensions={pensions} blockedDates={blockedByUnit} />
            </div>

            <div className="mt-8">
              <StatusBoard />
            </div>
          </div>
        </section>

        {/* Village */}
        <section id="village" className="scroll-mt-20 py-20 sm:py-24">
          <div className="wrap grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div>
              <p className="eyebrow">Village</p>
              <h2 className="section-title mt-2">
                이 집에서 시작하는
                <br />
                남원읍의 하루
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-forest-600">
                화음휴양펜션은 제주 서귀포시 남원읍 태흥리, 해안도로변에 2013년부터 자리한 휴양펜션입니다.
                걸어서 닿는 태흥리 바다와 올레길, 차로 십 분 안쪽의 위미동백수목원·남원큰엉, 그리고 겨울
                감귤밭. 남원읍 여행은 이 집을 1호점으로 두고, 마을 안의 다른 숙소까지 함께 안내합니다.
              </p>

              <dl className="mt-8 space-y-3">
                {VILLAGE_FACTS.map((fact) => (
                  <div
                    key={fact.text}
                    className="flex flex-col gap-1 rounded-2xl border border-cream-200 bg-white/70 px-5 py-4 sm:flex-row sm:items-center sm:gap-5"
                  >
                    <dt className="w-32 shrink-0 font-serif text-[15px] font-bold text-clay-500">{fact.year}</dt>
                    <dd className="text-[14px] text-forest-700">{fact.text}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative">
              <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-br from-forest-100/70 via-cream-200/50 to-transparent blur-xl" />
              <div className="card overflow-hidden">
                <div className="relative h-48 bg-forest-800">
                  <svg viewBox="0 0 480 200" className="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
                    <circle cx="360" cy="52" r="30" fill="#f2e9da" opacity="0.4" />
                    <path d="M0 150 L70 118 L130 140 L200 104 L270 138 L340 108 L410 142 L480 116 L480 200 L0 200 Z" fill="#4c6b4e" opacity="0.55" />
                    <path d="M0 172 L80 150 L160 172 L240 148 L320 174 L400 152 L480 172 L480 200 L0 200 Z" fill="#1c2b22" />
                    <g fill="#0f1811">
                      <path d="M96 160 l12 -26 l12 26 z" />
                      <path d="M132 166 l9 -20 l9 20 z" />
                      <path d="M392 162 l12 -26 l12 26 z" />
                    </g>
                  </svg>
                </div>
                <div className="p-7">
                  <p className="font-serif text-lg leading-relaxed text-forest-800">
                    “머무는 동안 불편한 게 없도록, 예약 문의부터 도착 안내까지 한 사람이 끝까지
                    확인하겠습니다.”
                  </p>
                  <p className="mt-4 text-[13px] text-forest-500">남원읍 여행 · 화음휴양펜션</p>
                  <div className="mt-6 grid grid-cols-3 gap-3 border-t border-cream-200 pt-5 text-center">
                    <div>
                      <p className="font-serif text-xl text-forest-800">5실</p>
                      <p className="mt-0.5 text-[11px] text-forest-400">객실 수</p>
                    </div>
                    <div>
                      <p className="font-serif text-xl text-forest-800">복층</p>
                      <p className="mt-0.5 text-[11px] text-forest-400">A · E동 지붕창</p>
                    </div>
                    <div>
                      <p className="font-serif text-xl text-forest-800">14시</p>
                      <p className="mt-0.5 text-[11px] text-forest-400">입실 (퇴실 11시)</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Inquiry */}
        <section id="inquiry" className="scroll-mt-20 bg-cream-100/40 py-20 sm:py-24">
          <div className="wrap grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div className="lg:sticky lg:top-24">
              <p className="eyebrow">Inquiry</p>
              <h2 className="section-title mt-2">숙박·체험 문의</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-forest-600">
                숙소와 옵션, 원하는 날짜와 인원을 남겨 주시면 담당자가 확인 후 연락드립니다. 단체·체험·장기
                체류도 같은 폼으로 접수됩니다.
              </p>

              <ul className="mt-8 space-y-4 text-[14px] text-forest-600">
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-50 text-[11px] font-bold text-forest-600">1</span>
                  숙소와 옵션을 고르고 문의를 남깁니다.
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-50 text-[11px] font-bold text-forest-600">2</span>
                  담당자가 일정과 요금을 확인합니다.
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-50 text-[11px] font-bold text-forest-600">3</span>
                  연락처로 안내드리고 예약을 확정합니다.
                </li>
              </ul>

              <div className="mt-8 rounded-2xl border border-cream-200 bg-white/70 p-5 text-[13px] leading-relaxed text-forest-600">
                <p className="font-semibold text-forest-700">화음휴양펜션</p>
                <p className="mt-1">제주특별자치도 서귀포시 남원읍 태위로894번길 36 · 064-764-7004</p>
                <p className="mt-1 text-forest-400">
                  문의 폼으로 남겨 주시면 담당자가 확인 후 순차적으로 연락드립니다.
                </p>
              </div>
            </div>

            <InquiryForm
              pensions={options}
              defaultPensionSlug={flagship?.slug}
              blockedDates={blockedByUnit}
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-cream-200 bg-cream-50 py-10">
        <div className="wrap flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-serif text-[15px] font-bold text-forest-800">남원읍 여행</p>
            <p className="mt-1 text-[12px] text-forest-500">
              운영 · 화음휴양펜션 | 제주특별자치도 서귀포시 남원읍 태위로894번길 36
            </p>
            <p className="mt-1 text-[12px] text-forest-400">
              정식 오픈 전 시범 안내 페이지입니다. 표시된 요금·정보는 확정 전 안내용입니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[12px] text-forest-500">
            <CopyButton value="https://namwon-hwaeom.vercel.app/" label="남원읍 여행 링크 복사" size="sm" />
            <Link href="/#stay" className="hover:text-forest-800">
              숙박
            </Link>
            <Link href="/#village" className="hover:text-forest-800">
              마을 이야기
            </Link>
            <Link href="/partner" className="hover:text-forest-800">
              집·펜션 맡기기
            </Link>
            <Link href="/inquiry" className="hover:text-forest-800">
              문의 확인
            </Link>
            <Link href="/admin" className="text-forest-400 hover:text-forest-800">
              관리자
            </Link>
          </div>
        </div>
      </footer>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LodgingBusiness",
            name: "화음휴양펜션",
            description: "제주 서귀포시 남원읍 태흥리 해안도로변 휴양펜션",
            telephone: "+82-64-764-7004",
            address: {
              "@type": "PostalAddress",
              streetAddress: "태위로894번길 36",
              addressLocality: "서귀포시 남원읍",
              addressRegion: "제주특별자치도",
              addressCountry: "KR",
            },
            areaServed: "대한민국",
          }),
        }}
      />
    </>
  );
}
