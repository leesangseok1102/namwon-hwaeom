import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import CopyButton from "@/components/copy-button";
import { getPensionBySlug, getPublishedPensions } from "@/lib/data";
import { formatKrw, todayInSeoul } from "@/lib/format";
import { activeUnits, priceFrom, stageLabel, stayTypeLabel, UNIT_TYPE_LABELS } from "@/lib/stay";
import { getBlockedDateMap } from "@/lib/availability";
import { addDays } from "@/lib/ical";
import { addNaverUtm, siteUrl } from "@/lib/ota";
import { REFERENCE_CAPTION, REFERENCE_CREDIT, stayImages } from "@/content/stay-images";

// 5분 캐시(ISR). 관리자 저장·동기화는 별도 화면에서 즉시 확인한다.
export const revalidate = 300;

// 발행된 숙소는 빌드 때 미리 렌더해 두고, 나중에 추가된 숙소는 첫 요청 때 생성한다.
export const dynamicParams = true;

export async function generateStaticParams() {
  const pensions = await getPublishedPensions();
  return pensions.map((pension) => ({ slug: pension.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pension = await getPensionBySlug(slug);
  if (!pension) return { title: "숙소를 찾을 수 없습니다" };
  return {
    title: `${pension.name} · ${stayTypeLabel(pension.stay_type)}`,
    description: pension.summary ?? "남원읍 여행 숙소 안내",
    alternates: { canonical: `/pensions/${slug}` },
    openGraph: {
      title: `${pension.name} · 남원읍 여행`,
      description: pension.summary ?? "남원읍 여행 숙소 안내",
      url: `/pensions/${slug}`,
      type: "website",
    },
  };
}

export default async function PensionDetailPage({ params }: Props) {
  const { slug } = await params;
  const pension = await getPensionBySlug(slug);
  if (!pension) notFound();

  const units = activeUnits(pension);
  const amenities = pension.amenities ?? [];
  const paragraphs = (pension.description ?? pension.summary ?? "").split(/\n{2,}/).filter(Boolean);
  const from = priceFrom(pension);
  const isDemo = pension.stage !== "open";
  const images = stayImages(pension.slug);
  const shareUrl = `${siteUrl()}/pensions/${slug}?utm_source=kakao&utm_medium=share&utm_campaign=${slug}`;

  // 옵션별 마감 날짜(자체 예약 + 에어비앤비 iCal + 네이버 예약 + 차단) — 향후 90일
  const today = todayInSeoul();
  const blockedByUnit = await getBlockedDateMap(
    units.map((unit) => ({ id: unit.id, pension_id: pension.id })),
    today,
    addDays(today, 90),
  );

  return (
    <>
      <SiteHeader />
      <main className="pb-20">
        <section className="relative overflow-hidden bg-forest-800 pb-14 pt-16 text-cream-100">
          <svg viewBox="0 0 1200 300" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
            <circle cx="920" cy="70" r="36" fill="#f2e9da" opacity="0.35" />
            <path d="M0 220 L120 180 L230 210 L360 158 L490 206 L620 164 L750 212 L880 170 L1010 216 L1130 176 L1200 206 L1200 300 L0 300 Z" fill="#4c6b4e" opacity="0.45" />
            <path d="M0 260 L140 236 L280 262 L420 232 L560 264 L700 234 L840 266 L980 238 L1120 266 L1200 244 L1200 300 L0 300 Z" fill="#16241c" />
          </svg>
          <div className="wrap relative">
            <nav className="text-[12px] text-cream-100/60">
              <Link href="/" className="hover:text-cream-50">
                남원읍 여행
              </Link>
              <span className="mx-2">/</span>
              <Link href="/#stay" className="hover:text-cream-50">
                숙박
              </Link>
            </nav>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-cream-50">
                {stayTypeLabel(pension.stay_type)}
              </span>
              {pension.is_flagship && (
                <span className="rounded-full bg-forest-700 px-2.5 py-1 text-[11px] font-semibold text-cream-50">1호점</span>
              )}
              {isDemo && (
                <span className="rounded-full bg-clay-500 px-2.5 py-1 text-[11px] font-semibold text-white">
                  {stageLabel(pension.stage)}
                </span>
              )}
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-cream-100/85">{pension.region ?? "제주 서귀포시 남원읍"}</span>
            </div>
            <h1 className="mt-4 font-serif text-3xl text-cream-50 sm:text-4xl">{pension.name}</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-cream-100/80">
              {pension.summary ?? "남원읍 안의 조용한 숙소입니다."}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <CopyButton
                value={shareUrl}
                label="이 숙소 카톡으로 공유"
                doneLabel="공유 링크 복사됨"
                className="!border-cream-100/30 !bg-white/10 !text-cream-50 hover:!bg-white/20"
              />
              <span className="text-[11px] text-cream-100/60">붙여넣으면 그 숙소 소개가 바로 뜹니다.</span>
            </div>
          </div>
        </section>

        <section className="wrap -mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-8">
            {images.length > 0 && (
              <div className="card overflow-hidden p-2">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {images.slice(0, 3).map((image, index) => (
                    <img
                      key={image.src}
                      src={image.src}
                      alt={image.alt}
                      width={940}
                      height={529}
                      loading={index === 0 ? "eager" : "lazy"}
                      className={`w-full rounded-2xl object-cover ${
                        index === 0 ? "col-span-2 h-48 sm:col-span-1 sm:h-44" : "h-28 sm:h-44"
                      }`}
                    />
                  ))}
                </div>
                <p className="px-2 pb-1 pt-2 text-[11px] text-forest-400">
                  {REFERENCE_CAPTION} · {REFERENCE_CREDIT}
                </p>
              </div>
            )}

            <div className="card p-7 sm:p-9">
              <h2 className="font-serif text-xl font-bold text-forest-800">숙소 소개</h2>
              <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-forest-600">
                {paragraphs.length > 0 ? (
                  paragraphs.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)
                ) : (
                  <p>숙소 소개는 준비 중입니다. 문의 주시면 자세히 안내드립니다.</p>
                )}
              </div>

              {amenities.length > 0 && (
                <>
                  <h2 className="mt-9 font-serif text-xl font-bold text-forest-800">편의 시설</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {amenities.map((amenity) => (
                      <li key={amenity} className="chip !bg-cream-100 !text-forest-700">
                        {amenity}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <div className="card p-7 sm:p-9">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <h2 className="font-serif text-xl font-bold text-forest-800">객실 · 사이트 옵션</h2>
                <p className="text-[12px] text-forest-400">옵션마다 가격이 다릅니다 · {units.length}개</p>
              </div>

              {units.length === 0 ? (
                <p className="mt-4 rounded-xl bg-cream-100 px-4 py-5 text-[13px] text-forest-500">
                  옵션 정보는 상담으로 안내드립니다. 아래 문의 폼에 원하는 형태를 적어 주세요.
                </p>
              ) : (
                <ul className="mt-5 space-y-3">
                  {units.map((unit) => (
                    <li key={unit.id} className="rounded-2xl border border-cream-200 bg-cream-50/60 p-5">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[15px] font-semibold text-forest-900">{unit.name}</span>
                            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-forest-500 ring-1 ring-cream-300">
                              {UNIT_TYPE_LABELS[unit.unit_type] ?? unit.unit_type}
                            </span>
                            {unit.capacity && <span className="text-[12px] text-forest-500">{unit.capacity} 기준</span>}
                          </div>
                          {unit.description && (
                            <p className="mt-2 text-[13px] leading-relaxed text-forest-600">{unit.description}</p>
                          )}
                          {(unit.includes ?? []).length > 0 && (
                            <ul className="mt-3 flex flex-wrap gap-1.5">
                              {(unit.includes ?? []).map((item) => (
                                <li key={item} className="rounded-full bg-white px-2.5 py-1 text-[11px] text-forest-600 ring-1 ring-cream-200">
                                  {item}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div className="shrink-0 text-left sm:text-right">
                          <p className="font-serif text-lg text-forest-800">
                            {unit.base_price ? `${formatKrw(unit.base_price)}~` : "상담 후 안내"}
                          </p>
                          <span
                            className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              unit.base_price
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-amber-200 bg-amber-50 text-amber-900"
                            }`}
                          >
                            {unit.base_price ? "지금 가능" : "상담 후 확정"}
                          </span>
                          {unit.weekend_price && (
                            <p className="text-[11px] text-forest-400">주말 {formatKrw(unit.weekend_price)}</p>
                          )}
                          <Link
                            href={`/?pension=${pension.slug}&unit=${unit.id}#inquiry`}
                            className="mt-3 inline-flex items-center justify-center rounded-full bg-forest-700 px-4 py-2 text-[12px] font-semibold text-cream-50 hover:bg-forest-800"
                          >
                            이 옵션으로 문의
                          </Link>
                          {(unit.naver_booking_url || pension.naver_booking_url) && (
                            <a
                              href={addNaverUtm((unit.naver_booking_url || pension.naver_booking_url) as string)}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 flex items-center justify-center rounded-full border border-emerald-500/60 bg-emerald-50 px-4 py-2 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              네이버 예약 ↗
                            </a>
                          )}
                          {(blockedByUnit[unit.id] ?? []).length > 0 && (
                            <p className="mt-2 max-w-[180px] text-[11px] leading-relaxed text-forest-500 sm:ml-auto">
                              마감일:{" "}
                              {(blockedByUnit[unit.id] ?? [])
                                .slice(0, 8)
                                .map((date) => `${Number(date.slice(5, 7))}.${date.slice(8, 10)}`)
                                .join(", ")}
                              {(blockedByUnit[unit.id] ?? []).length > 8 ? " …" : ""}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {isDemo && (
                <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] leading-relaxed text-amber-900">
                  이 숙소는 <strong className="font-semibold">{stageLabel(pension.stage)}</strong> 상태입니다. 표시된
                  요금과 옵션은 확정 전 예시이며, 실제 예약은 상담으로 안내드립니다.
                </p>
              )}
            </div>
          </div>

          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <div className="card p-7">
              <p className="text-[12px] text-forest-400">1박 최저</p>
              <p className="mt-1 font-serif text-2xl text-forest-800">
                {from ? `${formatKrw(from)}~` : "상담 후 안내"}
              </p>
              <p className="mt-2 text-[12px] leading-relaxed text-forest-400">
                주중·주말, 인원, 옵션에 따라 달라집니다. 시범 운영 기간에는 상담으로 확정합니다.
              </p>

              <dl className="mt-6 space-y-3 border-t border-cream-200 pt-5 text-[13px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-forest-400">주소</dt>
                  <dd className="text-right font-medium text-forest-700">{pension.address ?? "상담으로 안내"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-forest-400">문의</dt>
                  <dd className="text-right font-medium text-forest-700">{pension.contact_phone ?? "홈페이지 문의 폼"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-forest-400">옵션</dt>
                  <dd className="text-right font-medium text-forest-700">{units.length}개</dd>
                </div>
              </dl>

              <Link href={`/?pension=${pension.slug}#inquiry`} className="btn-primary mt-6 w-full">
                숙박 문의하기
              </Link>
              <p className="mt-2 text-center text-[11px] leading-relaxed text-forest-400">
                문의 폼에서 🎤 말로 문의하기를 누르면 말로 남길 수 있습니다.
              </p>
              {pension.naver_booking_url && (
                <a
                  href={addNaverUtm(pension.naver_booking_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-emerald-500/60 bg-emerald-50 px-6 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
                >
                  네이버 예약하기 ↗
                </a>
              )}
              <Link href="/#stay" className="btn-ghost mt-2 w-full !border-0">
                다른 숙소 보기
              </Link>
            </div>
          </aside>
        </section>
      </main>
    </>
  );
}
