"use client";

import { useCallback, useMemo, useState } from "react";
import CctvQuote from "@/components/cctv-quote";
import { CCTV_PACKAGES, CCTV_POINTS, CCTV_UNIT_PRICES, won, type CctvTotals } from "@/lib/cctv";
import { setPlan, type PlanLine } from "@/lib/partner-plan";

type ItemKey = "full" | "partial" | "marketing" | "cleaning" | "facility" | "check" | "cctv";

type Item = {
  key: ItemKey;
  group: string;
  title: string;
  desc: string;
  price: string;
  href?: { label: string; target: string };
};

const ITEMS: Item[] = [
  {
    key: "full",
    group: "위탁 운영",
    title: "전체(풀) 위탁 운영",
    desc: "예약·응대·청소·현장관리까지 올인원으로 맡깁니다.",
    price: "매출의 25~30%",
    href: { label: "수수료 기준 보기", target: "#commission" },
  },
  {
    key: "partial",
    group: "위탁 운영",
    title: "부분 위탁 운영",
    desc: "예약·CS·채널관리만 맡기고 청소는 직접 하십니다.",
    price: "매출의 12~15%",
    href: { label: "수수료 기준 보기", target: "#commission" },
  },
  {
    key: "marketing",
    group: "마케팅 솔루션",
    title: "AI 5채널 마케팅 · 예약 대행",
    desc: "유튜브·틱톡·인스타·스레드·블로그 콘텐츠와 유입을 관리합니다.",
    price: "월 25만 원~ 또는 매출 8~12%",
  },
  {
    key: "cleaning",
    group: "객실 청소",
    title: "청소 · 입퇴실 정비",
    desc: "퇴실 청소, 침구·수건 세탁, 소모품 보충까지.",
    price: "객실 3.2만~5만 · 독채 6만~10만 원",
    href: { label: "청소 단가 보기", target: "#cleaning" },
  },
  {
    key: "facility",
    group: "집수리 · 긴급점검",
    title: "시설관리 · 집수리",
    desc: "목공·전기·설비 원스톱 수리, 데크·마당 정비까지.",
    price: "출장 점검 3만 원 (수리 시 무료)",
  },
  {
    key: "check",
    group: "집수리 · 긴급점검",
    title: "부재 중 긴급 확인 · 점검",
    desc: "동파·누수·문단속·택배 확인, 사진으로 보고합니다.",
    price: "건당 3만 원~ · 정기 순찰 월 10만 원~",
  },
  {
    key: "cctv",
    group: "스마트폰 원격 CCTV",
    title: "원격 CCTV · 시설 보안 관리",
    desc: "휴대폰으로 현장·출입·주차를 확인하고, 이상이 보이면 바로 점검·수리로 연결합니다.",
    price: "4채널 849,900원~ (VAT 별도)",
  },
];

const TOTAL_LABEL = "1,099,890";

export default function ServiceBuilder() {
  const [selected, setSelected] = useState<ItemKey[]>(["cctv"]);
  const [cctv, setCctv] = useState<CctvTotals | null>(null);

  const has = (key: ItemKey) => selected.includes(key);
  const toggle = (key: ItemKey) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const onCctvChange = useCallback((totals: CctvTotals) => setCctv(totals), []);

  const { lines, message } = useMemo(() => {
    const picked = ITEMS.filter((item) => selected.includes(item.key));
    const rows: PlanLine[] = picked.map((item) =>
      item.key === "cctv" && cctv
        ? { label: item.title, value: `${cctv.presetLabel} · ${won(cctv.total)}원 (VAT 포함)` }
        : { label: item.title, value: item.price },
    );

    const once: string[] = [];
    if (has("cctv")) {
      const amount = cctv?.total ?? Number(TOTAL_LABEL.replace(/,/g, ""));
      once.push(`${won(amount)}원 (VAT 포함${cctv ? `, ${cctv.presetLabel}` : ""})`);
    }
    const monthly: string[] = [];
    if (has("marketing")) monthly.push("마케팅 250,000원~");
    if (has("check")) monthly.push("정기 순찰 100,000원~(선택)");
    const rate: string[] = [];
    if (has("full")) rate.push("전체 위탁 25~30%");
    if (has("partial")) rate.push("부분 위탁 12~15%");
    if (has("marketing")) rate.push("마케팅 8~12%");

    const parts = [
      once.length ? `1회성 ${once.join(" · ")}` : null,
      monthly.length ? `월 ${monthly.join(" · ")}` : null,
      rate.length ? `매출 연동 ${rate.join(" · ")}` : null,
    ].filter(Boolean) as string[];

    const msg = [
      picked.length ? `[고른 서비스] ${picked.map((item) => item.title).join(" · ")}` : "[고른 서비스] 아직 없음",
      parts.length ? `[예상 견적] ${parts.join(" / ")}` : null,
      "파트너 페이지에서 고른 구성입니다. 현장 확인 후 확정해 주세요.",
    ]
      .filter(Boolean)
      .join("\n");

    return { lines: rows, message: msg };
  }, [selected, cctv]);

  const apply = () => {
    setPlan({ services: selected, message, lines, at: Date.now() });
    document.getElementById("apply")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cctvTotal = cctv?.total ?? Number(TOTAL_LABEL.replace(/,/g, ""));

  return (
    <div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
      <div className="space-y-2.5">
        {ITEMS.map((item) => (
          <label
            key={item.key}
            className={`flex cursor-pointer items-start gap-3.5 rounded-3xl border p-4 transition sm:p-5 ${
              has(item.key) ? "border-forest-500 bg-white shadow-card" : "border-cream-200 bg-white/70 hover:border-forest-300"
            }`}
          >
            <input
              type="checkbox"
              checked={has(item.key)}
              onChange={() => toggle(item.key)}
              className="mt-1 h-4.5 w-4.5 shrink-0 rounded border-cream-300 text-forest-700 focus:ring-forest-500"
            />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-clay-500">{item.group}</span>
              </span>
              <span className="mt-1 block font-serif text-[17px] font-bold text-forest-800">{item.title}</span>
              <span className="mt-1 block text-[12.5px] leading-relaxed text-forest-600">{item.desc}</span>
              <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="rounded-full bg-cream-100 px-3 py-1 text-[11.5px] font-semibold text-forest-700">{item.price}</span>
                {item.href && (
                  <a href={item.href.target} className="text-[11.5px] text-forest-500 underline decoration-forest-300 underline-offset-4">
                    {item.href.label} ↓
                  </a>
                )}
              </span>
            </span>
          </label>
        ))}

        {has("cctv") && (
          <div className="mt-4 space-y-4">
            <div className="relative overflow-hidden rounded-4xl bg-forest-800 px-5 py-8 text-cream-100 sm:px-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-clay-300">Smart Security · 진솔루션 연계</p>
              <p className="mt-3 font-serif text-[1.7rem] leading-[1.3] text-cream-50 sm:text-[2.3rem] sm:leading-[1.25]">
                “관리는 핸드폰으로 하십시오”
              </p>
              <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-cream-100/80">
                집을 비운 사이에도 현장·출입·주차를 휴대폰으로 확인하고, 이상이 보이면 남원읍 담당자가 바로 가 봅니다. CCTV 설치와
                점검·수리까지 한 줄로 연결하는 스마트폰 원격 시설 보안 관리입니다.
              </p>
              <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
                {CCTV_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-[12.5px] text-cream-100/85">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-clay-300" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {CCTV_PACKAGES.map((pack) => (
                <article key={pack.key} className="card flex flex-col p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif text-[17px] font-bold text-forest-800">{pack.title}</h4>
                    <span className="rounded-full bg-cream-100 px-2 py-0.5 text-[10.5px] font-semibold text-forest-600">{pack.key}CH</span>
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-forest-600">{pack.config}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-forest-400">{pack.storage}</p>
                  <p className="mt-3 font-serif text-lg text-clay-600">{pack.price}</p>
                  <p className="mt-0.5 text-[11px] text-forest-500">VAT 포함 {pack.gross}</p>
                  <p className="mt-auto pt-2 text-[11px] text-forest-400">{pack.note}</p>
                </article>
              ))}
            </div>

            <CctvQuote onChange={onCctvChange} />

            <details className="card px-5 py-4">
              <summary className="cursor-pointer list-none text-[13px] font-semibold text-forest-700">
                기준 단가표 보기 (VAT 별도) <span className="text-forest-400">▾</span>
              </summary>
              <dl className="mt-3 space-y-3">
                {CCTV_UNIT_PRICES.map((row) => (
                  <div key={row.group} className="border-t border-cream-200 pt-3 first:border-0 first:pt-0">
                    <dt className="text-[12px] font-semibold text-forest-800">{row.group}</dt>
                    <dd className="mt-0.5 text-[11.5px] leading-relaxed text-forest-600">{row.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-forest-400">
                CD관·몰딩·난공사·폴대·브래킷 등 현장 여건에 따라 추가 비용이 생길 수 있습니다. 기본 A/S 3년 · 견적 유효기간 5일.
              </p>
            </details>
          </div>
        )}
      </div>

      {/* 선택 요약 · 신청 */}
      <aside className="lg:sticky lg:top-24">
        <div className="card p-5 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">My Plan</p>
          <h3 className="mt-1.5 font-serif text-xl font-bold text-forest-800">고른 서비스</h3>
          <p className="mt-1 text-[12px] leading-relaxed text-forest-500">
            원하는 항목만 체크하세요. {selected.length}개 선택됨.
          </p>

          {lines.length ? (
            <dl className="mt-4 space-y-2.5 border-t border-cream-200 pt-4 text-[12.5px]">
              {lines.map((line) => (
                <div key={line.label}>
                  <dt className="text-[11.5px] text-forest-500">{line.label}</dt>
                  <dd className="mt-0.5 font-semibold leading-snug text-forest-800">{line.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 rounded-xl bg-cream-100 px-3.5 py-3 text-[12px] leading-relaxed text-forest-500">
              아직 고른 항목이 없습니다. 위에서 필요한 서비스를 눌러 주세요.
            </p>
          )}

          {has("cctv") && (
            <div className="mt-4 rounded-2xl bg-forest-800 px-4 py-3.5 text-cream-100">
              <p className="text-[11px] text-cream-100/60">CCTV 설치 예상 (VAT 포함)</p>
              <p className="mt-1 font-mono text-[22px] font-bold tabular-nums text-cream-50">{won(cctvTotal)}원</p>
              <p className="mt-1 text-[11px] text-cream-100/60">{cctv ? cctv.presetLabel : "4채널 기본형"} · 기본 A/S 3년</p>
            </div>
          )}

          <button type="button" onClick={apply} className="btn-clay mt-4 w-full !py-3.5">
            이 구성으로 상담 신청
          </button>
          <p className="mt-2 text-[11px] leading-relaxed text-forest-400">
            누르면 아래 상담 신청서에 고른 항목과 예상 견적이 채워집니다. 상담·현장 확인은 무료이고, 진행하지 않으셔도 됩니다.
          </p>
        </div>
      </aside>
    </div>
  );
}
