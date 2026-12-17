"use client";

import CopyButton from "@/components/copy-button";
import { INTERNAL_NOTE, MARKETING_SCENARIOS, scenarioLink } from "@/content/marketing-scenarios";

/**
 * SNS·쇼츠 마케팅 시범 시나리오 4채널.
 * 대본·해시태그·전용 유입 링크를 버튼 한 번으로 복사한다.
 */
export default function MarketingScenarios({ baseUrl, compact = false }: { baseUrl: string; compact?: boolean }) {
  return (
    <section id="marketing" className="scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">SNS Scenario</p>
          <h2 className="section-title mt-2">SNS·쇼츠 마케팅 시범 시나리오</h2>
        </div>
        <p className="max-w-md text-[12px] leading-relaxed text-forest-400">{INTERNAL_NOTE}</p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {MARKETING_SCENARIOS.map((scenario) => {
          const link = scenarioLink(baseUrl, scenario, scenario.channel === "스레드" ? "/partner" : "/");
          return (
            <article key={scenario.channel} className="card flex flex-col p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-forest-700 px-2.5 py-0.5 text-[11px] font-semibold text-cream-50">
                  {scenario.channel}
                </span>
                <span className="rounded-full border border-cream-300 px-2 py-0.5 text-[10px] text-forest-500">{scenario.length}</span>
                <span className="font-mono text-[10px] text-forest-400">utm_source={scenario.utmSource}</span>
              </div>

              <h3 className="mt-3 font-serif text-lg font-bold text-forest-900">{scenario.title}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-clay-600">{scenario.hook}</p>

              {!compact && (
                <ul className="mt-3 space-y-1 text-[12px] leading-relaxed text-forest-600">
                  {scenario.scenes.map((scene) => (
                    <li key={scene} className="flex gap-1.5">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-clay-400" />
                      {scene}
                    </li>
                  ))}
                </ul>
              )}

              <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-cream-50 px-3.5 py-3 text-[12px] leading-relaxed text-forest-700">
                {scenario.script}
              </pre>

              <p className="mt-2 text-[11px] leading-relaxed text-forest-500">{scenario.hashtags.join(" ")}</p>

              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                <CopyButton value={scenario.script} label="대본 복사" size="sm" />
                <CopyButton value={scenario.hashtags.join(" ")} label="해시태그 복사" size="sm" />
                <CopyButton value={link} label="유입 링크 복사" size="sm" />
              </div>
              <p className="mt-2 truncate font-mono text-[10px] text-forest-400">{link}</p>
              <p className="mt-1 text-[11px] text-forest-400">{scenario.cta}</p>
            </article>
          );
        })}
      </div>

      <p className="mt-4 rounded-2xl border border-cream-200 bg-white px-4 py-3 text-[12px] leading-relaxed text-forest-500">
        촬영은 마을 현장에서 실제로 하고, 게시 전에 촌장·사무장과 한 번 확인합니다. 스크립트의 인물·상황은 예시이며, 실제
        손님 얼굴은 동의 없이 쓰지 않습니다.
      </p>
    </section>
  );
}
