"use client";

import Link from "next/link";
import type { Pension } from "@/lib/types";
import { formatKrw } from "@/lib/format";
import { activeUnits, priceFrom, stageLabel, stayTypeLabel } from "@/lib/stay";
import { addNaverUtm } from "@/lib/ota";
import { emitInquiryTarget } from "@/lib/stay-search";
import { REFERENCE_CAPTION, primaryStayImage } from "@/content/stay-images";

const STAGE_STYLES: Record<string, string> = {
  open: "bg-cream-50/15 text-cream-100",
  preparing: "bg-amber-400/90 text-amber-950",
  demo: "bg-clay-500/95 text-white",
};

export default function PensionCard({ pension, rangeClosed = false }: { pension: Pension; rangeClosed?: boolean }) {
  const units = activeUnits(pension);
  const price = priceFrom(pension);
  const typeLabel = stayTypeLabel(pension.stay_type);
  const stage = pension.stage ?? "open";
  const image = primaryStayImage(pension.slug);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-soft">
      <div className="relative h-44 overflow-hidden bg-forest-800">
        {image ? (
          <img
            src={image.src}
            alt={image.alt}
            width={940}
            height={529}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
        <svg viewBox="0 0 400 160" className="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`pc-${pension.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2c4232" />
              <stop offset="100%" stopColor="#16241c" />
            </linearGradient>
          </defs>
          <rect width="400" height="160" fill={`url(#pc-${pension.id})`} />
          <circle cx="310" cy="44" r="26" fill="#f2e9da" opacity="0.35" />
          {pension.stay_type === "camping" ? (
            <g fill="#0f1811">
              <path d="M150 128 l40 -58 l40 58 z" />
              <path d="M206 128 l28 -40 l28 40 z" opacity="0.85" />
              <path d="M96 132 l18 -26 l18 26 z" opacity="0.75" />
            </g>
          ) : (
            <g fill="#0f1811">
              <path d="M210 128 v-28 l28 -22 l28 22 v28 h-16 v-18 h-24 v18 z" opacity="0.9" />
              <path d="M286 132 v-20 l20 -16 l20 16 v20 h-12 v-13 h-16 v13 z" opacity="0.7" />
            </g>
          )}
          <path d="M0 140 L70 122 L140 140 L210 120 L280 142 L350 124 L400 140 L400 160 L0 160 Z" fill="#1c2b22" />
        </svg>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent" />
        {image && (
          <span className="absolute bottom-2 right-2 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
            {REFERENCE_CAPTION}
          </span>
        )}
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-cream-50 backdrop-blur">
            {typeLabel}
          </span>
          {pension.is_flagship && (
            <span className="rounded-full bg-forest-700/90 px-2.5 py-1 text-[11px] font-semibold text-cream-50">
              1호점
            </span>
          )}
          {stage !== "open" && (
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STAGE_STYLES[stage] ?? STAGE_STYLES.open}`}>
              {stageLabel(stage)}
            </span>
          )}
          {rangeClosed && (
            <span className="rounded-full bg-stone-800/90 px-2.5 py-1 text-[11px] font-semibold text-white">
              선택 기간 마감
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-serif text-xl font-bold text-forest-800">{pension.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-forest-600">
          {pension.summary ?? "남원읍 안의 조용한 숙소입니다."}
        </p>

        {(pension.amenities ?? []).length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {(pension.amenities ?? []).slice(0, 3).map((amenity) => (
              <li key={amenity} className="chip">
                {amenity}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-3 border-t border-cream-200 pt-4">
            <div>
              <p className="text-[11px] text-forest-400">
                {units.length > 0 ? `${units.length}개 옵션` : "옵션 상담"}
              </p>
              <p className="mt-0.5 font-serif text-lg text-forest-800">
                {price ? `${formatKrw(price)}~` : "상담 후 안내"}
              </p>
              {rangeClosed && <p className="mt-0.5 text-[11px] font-medium text-clay-600">선택하신 날짜는 마감입니다</p>}
            </div>
            <Link
              href={`/pensions/${pension.slug}`}
              className="rounded-full border border-forest-300/70 px-4 py-2 text-[12px] font-semibold text-forest-700 transition hover:border-forest-500 hover:bg-forest-50"
            >
              옵션 보기
            </Link>
          </div>
          <button
            type="button"
            onClick={() => emitInquiryTarget({ pensionSlug: pension.slug })}
            className="mt-2 flex w-full items-center justify-center rounded-full bg-forest-700 px-4 py-2.5 text-[12px] font-semibold text-cream-50 transition hover:bg-forest-800"
          >
            예약 문의
          </button>
          {pension.naver_booking_url && (
            <a
              href={addNaverUtm(pension.naver_booking_url)}
              target="_blank"
              rel="noreferrer"
              className="mt-2 flex w-full items-center justify-center rounded-full border border-emerald-500/60 bg-emerald-50 px-4 py-2.5 text-[12px] font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              네이버 예약 ↗
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
