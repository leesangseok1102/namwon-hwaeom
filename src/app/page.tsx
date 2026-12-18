import Link from "next/link";
import SiteHeader from "@/components/site-header";
import PensionGrid from "@/components/pension-grid";
import InquiryForm from "@/components/inquiry-form";
import QuickSearch from "@/components/quick-search";
import StatusBoard from "@/components/status-board";
import CopyButton from "@/components/copy-button";
import CourseTracker, { CourseInquiryButton } from "@/components/course-tracking";
import { getPublishedPensions } from "@/lib/data";
import { activeUnits } from "@/lib/stay";
import { getBlockedDateMap } from "@/lib/availability";
import { addDays } from "@/lib/ical";
import { todayInSeoul } from "@/lib/format";
import { REFERENCE_CAPTION, primaryStayImage } from "@/content/stay-images";
import { NAMWON_COURSE, PLACE_KIND_LABELS, UPCOMING_COURSES, coursePlace } from "@/content/courses";

// 5분 캐시(ISR). 관리자 화면·문의 API는 종전대로 매 요청 최신값을 쓴다.
export const revalidate = 300;

const VILLAGE_FACTS = [
  { year: "도보 20분", text: "태흥2리 포구 · 바다 산책 (1.4km, 차 3분)" },
  { year: "차 5분", text: "제주올레 5코스 공식안내소 (남원-쇠소깍, 2.5km)" },
  { year: "차 12분", text: "남원큰엉해안 (4.3km) · 위미 동백나무 군락은 차 18분" },
  { year: "겨울", text: "감귤 수확 철 — 자파리감귤체험농장 차 5분 (2.1km)" },
];

const COURSE_META = [
  { label: "기간", value: NAMWON_COURSE.duration },
  { label: "이동", value: NAMWON_COURSE.distance },
  { label: "체력", value: NAMWON_COURSE.difficulty },
  { label: "계절", value: NAMWON_COURSE.season },
];

export default async function HomePage() {
  const course = NAMWON_COURSE;
  const pensions = await getPublishedPensions();
  const courseStays = pensions.filter((pension) => course.staySlugs.includes(pension.slug));
  const otherStays = pensions.filter((pension) => !course.staySlugs.includes(pension.slug));
  const orderedPensions = [...courseStays, ...otherStays];
  const flagship = courseStays.find((pension) => pension.is_flagship) ?? courseStays[0] ?? pensions[0];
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
  const heroImage = primaryStayImage(flagship?.slug);

  // 소비자 예약 달력에 표시할 마감 날짜(자체 확정 예약 + 에어비앤비 iCal + 네이버 예약 + 차단)
  // 60일만 읽는다. 150일치를 읽으면 첫 화면이 느려진다.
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
      <CourseTracker course={course.slug} />

      <main>
        {/* Hero — 1호점을 중심으로 한 코스 하나를 앞세운다 */}
        <section className="relative isolate overflow-hidden pb-16 pt-20 sm:pb-20 sm:pt-28">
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
              <h1 className="mt-6 font-serif text-[2.2rem] leading-[1.28] text-cream-50 sm:text-6xl sm:leading-[1.18]">
                태흥리 바다에서
                <br />
                <span className="whitespace-nowrap">큰엉까지</span>, 하룻밤
              </h1>
              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-cream-100/85 sm:text-base">
                숙소 앞 포구에서 바다를 보고, 올레 5코스 들머리와 큰엉해안을 지나, 다음 날 감귤밭과 동백 숲까지.
                이동은 모두 차로 십여 분, 1호점 화음휴양펜션에서 시작합니다.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <CourseInquiryButton course={course.slug} className="btn-clay">
                  이 코스로 예약 문의
                </CourseInquiryButton>
                <Link
                  href="#course"
                  className="inline-flex items-center justify-center rounded-full border border-cream-100/35 px-6 py-3 text-sm font-semibold text-cream-50 transition hover:bg-white/10"
                >
                  코스 자세히 보기
                </Link>
              </div>
            </div>

            {heroImage && <p className="mt-4 text-[10px] text-cream-100/50">{REFERENCE_CAPTION}</p>}

            <dl className="mt-14 grid grid-cols-2 gap-x-4 gap-y-6 border-t border-cream-100/15 pt-8 sm:mt-16 sm:grid-cols-4">
              {COURSE_META.map((meta) => (
                <div key={meta.label}>
                  <dt className="text-[11px] tracking-[0.12em] text-cream-100/60">{meta.label}</dt>
                  <dd className="mt-1.5 text-[13px] font-semibold leading-relaxed text-cream-50 sm:text-[14px]">
                    {meta.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 코스 카드 */}
        <section className="wrap -mt-6 pb-16 sm:pb-20">
          <article className="card overflow-hidden">
            <div className="border-b border-cream-200 bg-cream-50/70 px-6 py-5 sm:px-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-forest-700 px-3 py-1 text-[11px] font-semibold text-cream-50">코스 1</span>
                <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-forest-600 ring-1 ring-cream-300">
                  바다 · 올레 · 감귤
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-forest-600 ring-1 ring-cream-300">
                  장소 6곳
                </span>
              </div>
              <h2 className="mt-4 font-serif text-2xl leading-snug text-forest-800 sm:text-3xl">{course.title}</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-forest-600">{course.summary}</p>
            </div>
            <div className="grid gap-6 px-6 py-6 sm:px-8 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <p className="eyebrow">포함</p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {course.includes.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-[13px] leading-relaxed text-forest-600">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-clay-400" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 rounded-xl bg-cream-100/80 px-4 py-3 text-[12px] leading-relaxed text-forest-600">
                  {course.costNote}
                </p>
              </div>
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-cream-200 bg-cream-50/60 p-5">
                <div>
                  <p className="text-[13px] font-semibold text-forest-800">이 코스로 문의하면</p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-forest-500">
                    숙소·인원·날짜를 한 번에 접수합니다. 코스 이름이 함께 기록되어 담당자가 코스 기준으로
                    확인합니다.
                  </p>
                </div>
                <CourseInquiryButton course={course.slug} className="btn-primary w-full" />
              </div>
            </div>
          </article>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {UPCOMING_COURSES.map((item) => (
              <div key={item.title} className="rounded-2xl border border-dashed border-cream-300 bg-white/60 px-5 py-4">
                <p className="text-[13px] font-semibold text-forest-700">
                  {item.title}
                  <span className="ml-2 rounded-full bg-cream-100 px-2 py-0.5 text-[11px] font-semibold text-forest-500">
                    준비 중
                  </span>
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-forest-500">{item.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 코스 타임라인 */}
        <section id="course" className="scroll-mt-20 bg-cream-100/60 py-20 sm:py-24">
          <div className="wrap">
            <p className="eyebrow">Course</p>
            <h2 className="section-title mt-2">1박 2일, 이렇게 움직입니다</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
              아래 시간은 예시 일정입니다. 도착 시간과 인원에 맞춰 조정합니다. 이동 시간·거리는 차량 기준으로
              확인한 값입니다.
            </p>

            <ol className="mt-9 space-y-3">
              {course.stops.map((stop, index) => {
                const place = coursePlace(course, stop.placeKey);
                return (
                  <li key={`${stop.time}-${stop.title}`} className="card p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
                      <div className="flex shrink-0 items-start gap-3 sm:w-32 sm:flex-col sm:gap-1">
                        <span className="font-serif text-[15px] font-bold text-clay-600">{stop.time}</span>
                        <span className="text-[11px] text-forest-400">{index === 0 ? "출발" : `${index}번째`}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[15px] font-semibold text-forest-800">{stop.title}</h3>
                          {place && (
                            <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-semibold text-forest-600">
                              {PLACE_KIND_LABELS[place.kind]} · {place.name}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-forest-600">{stop.body}</p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-forest-400">
                          {stop.move && <span>이동 · {stop.move}</span>}
                          {stop.cost && <span>비용 · {stop.cost}</span>}
                          {place && <span>{place.address}</span>}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* 코스 내 숙소 */}
        <section id="stay" className="scroll-mt-20 py-20 sm:py-24">
          <div className="wrap">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Stay</p>
                <h2 className="section-title mt-2">코스의 숙소 — 화음휴양펜션</h2>
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-forest-600">
                  1호점 화음휴양펜션 5실로 시작합니다. 2·3호점은 협의 중이며, 실제 운영이 확정되면 이 자리에
                  올립니다.
                </p>
              </div>
              <p className="text-[12px] text-forest-400">* 요금은 시기·인원에 따라 달라 상담 후 안내합니다.</p>
            </div>

            <div className="mt-6">
              <QuickSearch />
            </div>

            <div className="mt-7">
              <PensionGrid pensions={orderedPensions} blockedDates={blockedByUnit} />
            </div>

            <div className="mt-8">
              <StatusBoard />
            </div>
          </div>
        </section>

        {/* 장소 안내 */}
        <section id="places" className="scroll-mt-20 bg-cream-100/60 py-20 sm:py-24">
          <div className="wrap">
            <p className="eyebrow">Places</p>
            <h2 className="section-title mt-2">코스에 들어가는 여섯 곳</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
              주소와 전화번호는 지도 등록 정보로 확인한 값입니다. 영업시간처럼 바뀌는 정보는 미리 전화로 확인해
              주세요.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {course.places.map((place) => (
                <article key={place.key} className="card p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-semibold text-forest-600">
                      {PLACE_KIND_LABELS[place.kind]}
                    </span>
                    <span className="text-[11px] text-forest-300">
                      {place.lat && place.lng ? `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}` : "위치 확인"}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-bold text-forest-800">{place.name}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-forest-600">{place.note}</p>
                  <dl className="mt-3 space-y-1 text-[12px] text-forest-500">
                    <div className="flex gap-2">
                      <dt className="w-10 shrink-0 text-forest-400">주소</dt>
                      <dd>{place.address}</dd>
                    </div>
                    {place.phone && (
                      <div className="flex gap-2">
                        <dt className="w-10 shrink-0 text-forest-400">전화</dt>
                        <dd>
                          <a href={`tel:${place.phone.replace(/[^0-9+]/g, "")}`} className="font-semibold text-forest-700 underline decoration-forest-300 underline-offset-4">
                            {place.phone}
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                  <p className="mt-3 border-t border-cream-200 pt-2 text-[10px] leading-relaxed text-forest-300">
                    확인 · {place.verified}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-cream-200 bg-white/70 px-5 py-4">
              <p className="text-[12px] font-semibold text-forest-700">자료 확인 기준</p>
              <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-forest-400">
                {course.sources.map((source) => (
                  <li key={source}>· {source}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 마을 이야기 */}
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
                걸어서 닿는 태흥2리 포구와 올레길, 차로 십여 분의 남원큰엉과 동백 숲, 그리고 겨울 감귤밭.
                남원읍 여행은 이 집을 1호점으로 두고 코스를 엽니다.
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
                    “머무는 동안 불편한 게 없도록, 예약 문의부터 도착 안내까지 한 사람이 끝까지 확인하겠습니다.”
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
              <h2 className="section-title mt-2">코스·숙박 문의</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-forest-600">
                코스 하나로 숙소와 주변 체험을 함께 안내합니다. 원하는 날짜와 인원을 남겨 주시면 담당자가 확인 후
                연락드립니다.
              </p>

              <ul className="mt-8 space-y-4 text-[14px] text-forest-600">
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-50 text-[11px] font-bold text-forest-600">1</span>
                  코스와 객실, 날짜·인원을 고릅니다.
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
              course={{ slug: course.slug, title: course.title }}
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
            <Link href="/#course" className="hover:text-forest-800">
              코스
            </Link>
            <Link href="/#stay" className="hover:text-forest-800">
              숙소
            </Link>
            <Link href="/#places" className="hover:text-forest-800">
              장소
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
