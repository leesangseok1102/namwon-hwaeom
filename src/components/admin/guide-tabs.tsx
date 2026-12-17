"use client";

import { useState } from "react";
import { CAUTIONS, CHANGELOG, GUIDE_TABS, HOW_TO, PRINT_CHECKLIST, type GuideTabKey } from "@/content/admin-guide";

export default function GuideTabs({ defaultTab = "update" as GuideTabKey }: { defaultTab?: GuideTabKey }) {
  const [tab, setTab] = useState<GuideTabKey>(defaultTab);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="hide-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {GUIDE_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              aria-pressed={tab === item.key}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                tab === item.key
                  ? "bg-forest-700 text-cream-50"
                  : "bg-white text-forest-600 ring-1 ring-cream-300 hover:bg-cream-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-[12px] font-semibold text-forest-600 hover:bg-cream-100"
        >
          인쇄 · PDF로 저장
        </button>
      </div>

      {tab === "update" && (
        <ol className="mt-5 space-y-3">
          {CHANGELOG.map((entry) => (
            <li key={`${entry.date}-${entry.title}`} className="rounded-2xl border border-cream-200 bg-white p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-[11px] font-semibold text-forest-600">
                  {entry.date}
                </span>
                <h3 className="text-[14px] font-semibold text-forest-900">{entry.title}</h3>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-forest-600">{entry.detail}</p>
              <p className="mt-2 font-mono text-[11px] text-forest-400">{entry.affects}</p>
            </li>
          ))}
        </ol>
      )}

      {tab === "howto" && (
        <div className="mt-5 space-y-3">
          {HOW_TO.map((item, index) => (
            <section key={item.title} className="rounded-2xl border border-cream-200 bg-white p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest-50 text-[11px] font-bold text-forest-600">
                  {index + 1}
                </span>
                <h3 className="text-[14px] font-semibold text-forest-900">{item.title}</h3>
                <span className="rounded-full border border-cream-300 px-2 py-0.5 text-[10px] font-semibold text-forest-500">
                  {item.who}
                </span>
              </div>
              <ol className="mt-3 space-y-2">
                {item.steps.map((step, stepIndex) => (
                  <li key={step} className="flex gap-2.5 text-[13px] leading-relaxed text-forest-700">
                    <span className="mt-0.5 shrink-0 font-semibold text-clay-500">{stepIndex + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {item.note && (
                <p className="mt-3 rounded-xl bg-cream-100/80 px-3.5 py-2.5 text-[12px] leading-relaxed text-forest-600">
                  {item.note}
                </p>
              )}
            </section>
          ))}
        </div>
      )}

      {tab === "caution" && (
        <div className="mt-5 space-y-3">
          {CAUTIONS.map((item) => (
            <section key={item.title} className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-5">
              <h3 className="text-[14px] font-semibold text-amber-900">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-amber-900/85">{item.body}</p>
            </section>
          ))}
        </div>
      )}

      {/* 인쇄용 1장 요약 — 화면에서는 숨긴다 */}
      <section className="mt-5 hidden rounded-2xl border border-cream-300 p-5 print:block">
        <h2 className="font-serif text-lg font-bold text-forest-900">하루 운영 요약 (인쇄용)</h2>
        <ol className="mt-3 space-y-1.5 text-[12px] leading-relaxed text-forest-700">
          {PRINT_CHECKLIST.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
        <p className="mt-3 text-[11px] text-forest-500">
          문의: 관리자 → 예약·문의 | 달력: 관리자 → 통합 달력 | 남원읍 여행 · 화음휴양펜션
        </p>
      </section>
    </div>
  );
}
