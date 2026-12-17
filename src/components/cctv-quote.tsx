"use client";

import { useEffect, useMemo, useState } from "react";
import { PRESETS, compute, fmtQty, won, type CctvTotals, type CctvPreset, type Storage } from "@/lib/cctv";

/**
 * 진솔루션 CCTV 간편 견적 계산기.
 * 단가·산출 로직은 진솔루션이 준 기준 단가표(2026-12-11 확정)와 계산기 HTML을 따른다(lib/cctv.ts).
 * 금액은 모두 VAT 별도 공급가로 계산하고, 부가세·합계를 함께 보여 준다.
 */

function Stepper({
  label,
  spec,
  value,
  onChange,
}: {
  label: string;
  spec: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-[13.5px] font-semibold text-forest-800">{label}</p>
        <p className="mt-0.5 text-[11px] text-forest-400">{spec}</p>
      </div>
      <div className="flex shrink-0 items-center overflow-hidden rounded-xl border border-cream-300 bg-white">
        <button
          type="button"
          aria-label={`${label} 줄이기`}
          onClick={() => onChange(Math.max(0, value - 1))}
          className="h-10 w-10 text-lg text-clay-600 transition hover:bg-cream-100"
        >
          −
        </button>
        <span className="w-10 text-center font-mono text-[17px] font-bold tabular-nums text-forest-900">
          {value}
          <span className="ml-0.5 text-[10px] font-normal text-forest-400">대</span>
        </span>
        <button
          type="button"
          aria-label={`${label} 늘리기`}
          onClick={() => onChange(Math.min(32, value + 1))}
          className="h-10 w-10 text-lg text-clay-600 transition hover:bg-cream-100"
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function CctvQuote({ onChange }: { onChange?: (totals: CctvTotals) => void }) {
  const [nIn, setNIn] = useState(2);
  const [nOutFix, setNOutFix] = useState(2);
  const [nOutPtz, setNOutPtz] = useState(0);
  const [storage, setStorage] = useState<Storage>("hdd");
  const [presetKey, setPresetKey] = useState<string>("ch4");

  const calc = useMemo(() => compute(nIn, nOutFix, nOutPtz, storage), [nIn, nOutFix, nOutPtz, storage]);
  const activePreset: CctvPreset | undefined = PRESETS.find((p) => p.key === presetKey);

  // 기본 패키지(SD·4·8채널)는 고정 견적이 있으니 그것을 그대로 보여 준다. 직접 구성·16채널은 기준 단가로 계산한다.
  const fixed =
    activePreset?.supply && activePreset.gross
      ? { supply: activePreset.supply, total: activePreset.gross, vat: activePreset.gross - activePreset.supply }
      : null;
  const quote = fixed ?? { supply: calc.supply, total: calc.total, vat: calc.vat };

  useEffect(() => {
    onChange?.({
      supply: quote.supply,
      vat: quote.vat,
      total: quote.total,
      n: calc.n,
      preset: presetKey,
      presetLabel: activePreset ? activePreset.label : `직접 구성 ${calc.n}대`,
    });
  }, [calc.n, presetKey, activePreset, onChange, quote.supply, quote.vat, quote.total]);

  const pick = (p: CctvPreset) => {
    setNIn(p.nIn);
    setNOutFix(p.nOutFix);
    setNOutPtz(p.nOutPtz);
    setStorage(p.storage);
    setPresetKey(p.key);
  };

  const touch = () => setPresetKey("custom");

  return (
    <div className="overflow-hidden rounded-4xl border border-cream-200 bg-white shadow-card">
      <div className="grid gap-0 lg:grid-cols-[1.05fr_0.95fr]">
        {/* 입력 */}
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-serif text-lg font-bold text-forest-800 sm:text-xl">간편 견적 계산기</h4>
              <p className="mt-1 text-[12px] leading-relaxed text-forest-500">
                채널을 고르거나 대수를 직접 조정하면 공급가·부가세·합계가 바로 계산됩니다.
              </p>
            </div>
            <span className="rounded-full bg-cream-100 px-3 py-1 text-[11px] font-semibold text-forest-600">VAT 별도 기준</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => pick(p)}
                aria-pressed={presetKey === p.key}
                className={`rounded-2xl border px-2.5 py-2.5 text-left transition ${
                  presetKey === p.key
                    ? "border-forest-700 bg-forest-700 text-cream-50"
                    : "border-cream-300 bg-cream-50 text-forest-700 hover:bg-cream-100"
                }`}
              >
                <span className="block text-[12.5px] font-bold">{p.label}</span>
                <span className={`mt-0.5 block text-[10.5px] ${presetKey === p.key ? "text-cream-100/75" : "text-forest-400"}`}>
                  {p.sub}
                </span>
              </button>
            ))}
          </div>

          {activePreset?.supply ? (
            <p className="mt-2 rounded-xl bg-cream-100/80 px-3 py-2 text-[11px] leading-relaxed text-forest-600">
              이 구성은 <strong className="font-semibold text-forest-800">기본 패키지 고정 견적 {activePreset.price}</strong>(VAT 포함{" "}
              {won(activePreset.gross ?? 0)}원)으로 드립니다. 오른쪽 금액이 그 견적입니다.
            </p>
          ) : presetKey === "custom" ? (
            <p className="mt-2 text-[11px] text-clay-600">직접 설정한 구성입니다. 위 기본 패키지를 누르면 그 구성으로 돌아갑니다.</p>
          ) : null}

          <div className="mt-4 divide-y divide-cream-200 border-y border-cream-200">
            <Stepper
              label="실내 고정 카메라"
              spec="VIGI C440 4MP · 60,000원/대"
              value={nIn}
              onChange={(v) => {
                setNIn(v);
                touch();
              }}
            />
            <Stepper
              label="실외 고정 카메라"
              spec="VIGI C340 4MP · 62,000원/대"
              value={nOutFix}
              onChange={(v) => {
                setNOutFix(v);
                touch();
              }}
            />
            <Stepper
              label="실외 회전 카메라"
              spec="VIGI C540 4MP · 90,000원/대"
              value={nOutPtz}
              onChange={(v) => {
                setNOutPtz(v);
                touch();
              }}
            />
          </div>

          <div className="mt-4">
            <p className="text-[12px] font-semibold text-forest-600">저장 방식</p>
            <div className="mt-2 flex gap-2 rounded-2xl bg-cream-100 p-1">
              {[
                { key: "hdd" as Storage, label: "녹화기 + HDD", hint: "NVR·1~2TB · 여러 화면 다시 보기" },
                { key: "sd" as Storage, label: "MicroSD 카드", hint: "녹화기 없이 경제형" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setStorage(opt.key);
                    touch();
                  }}
                  aria-pressed={storage === opt.key}
                  className={`flex-1 rounded-xl px-3 py-2.5 text-left transition ${
                    storage === opt.key ? "bg-white text-forest-900 shadow-card" : "text-forest-500 hover:text-forest-700"
                  }`}
                >
                  <span className="block text-[12.5px] font-bold">{opt.label}</span>
                  <span className="mt-0.5 block text-[10.5px]">{opt.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-forest-400">
            총 {calc.n}대 기준 · 기본 A/S 3년 · 견적 유효기간 5일. 현장 여건(CD관·몰딩·난공사·폴대·브래킷)에 따라 추가 비용이
            생길 수 있습니다.
          </p>

          <details className="mt-4 rounded-2xl border border-cream-200 bg-cream-50 px-4 py-3">
            <summary className="cursor-pointer list-none text-[12.5px] font-semibold text-forest-700">
              항목별 산출 내역 보기 <span className="text-forest-400">▾</span>
            </summary>
            <p className="mt-2 text-[11px] leading-relaxed text-forest-400">
              기준 단가로 다시 계산하면 공급가 {won(calc.supply)}원입니다. 고정 패키지 견적과는 택배비·회선부자재 포함 여부가 달라
              차이가 납니다.
            </p>
            <div className="mt-3 space-y-4 text-[12px]">
              {[
                { title: "자재", rows: calc.mat, sum: calc.matSum },
                { title: "시공·출장", rows: calc.lab, sum: calc.labSum },
              ].map((group) => (
                <div key={group.title}>
                  <p className="mb-1.5 font-semibold text-forest-700">{group.title}</p>
                  <ul className="space-y-1">
                    {group.rows.map((row) => (
                      <li key={row.label} className="flex items-baseline justify-between gap-3 text-forest-600">
                        <span className="min-w-0">
                          <span className="font-medium text-forest-800">{row.label}</span>
                          <span className="ml-1 text-[11px] text-forest-400">{row.spec}</span>
                        </span>
                        <span className="shrink-0 font-mono tabular-nums">
                          {row.qty > 0 ? `${fmtQty(row.qty)} × ${won(row.unit)} = ${won(row.amount)}` : "—"}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1.5 border-t border-cream-300 pt-1.5 text-right font-semibold text-forest-800">
                    소계 {won(group.sum)}원
                  </p>
                </div>
              ))}
            </div>
          </details>
        </div>

        {/* 결과 */}
        <div className="flex flex-col justify-between gap-6 bg-forest-900 p-5 text-cream-100 sm:p-7">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-clay-300">
              {fixed ? "기본 패키지 견적 (VAT 포함)" : "기준 단가 계산 (VAT 포함)"}
            </p>
            <p className="mt-3 flex flex-wrap items-baseline gap-1.5">
              <span className="font-mono text-[2.2rem] font-bold leading-none tabular-nums text-cream-50 sm:text-[2.6rem]">
                {won(quote.total)}
              </span>
              <span className="text-[13px] text-cream-100/70">원</span>
            </p>

            <dl className="mt-5 space-y-2 border-t border-cream-100/15 pt-5 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-cream-100/70">공급가액 (VAT 별도)</dt>
                <dd className="font-mono tabular-nums">{won(quote.supply)}원</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-cream-100/70">부가세 (10%)</dt>
                <dd className="font-mono tabular-nums">{won(quote.vat)}원</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-cream-100/70">카메라 대수</dt>
                <dd className="font-mono tabular-nums">{calc.n}대</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-cream-100/70">1대당 평균 (공급가)</dt>
                <dd className="font-mono tabular-nums">{won(calc.n > 0 ? Math.round(quote.supply / calc.n) : 0)}원</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-cream-100/15 bg-white/[0.06] p-4 text-[12px] leading-relaxed text-cream-100/80">
            <p className="font-semibold text-cream-50">관리는 핸드폰으로 하십시오</p>
            <p className="mt-1.5">
              설치 뒤에는 휴대폰 앱으로 {calc.n}대의 화면을 언제 어디서나 확인합니다. 이상이 보이면 그 자리에서 전화 한 통으로
              긴급점검·수리까지 연결됩니다.
            </p>
          </div>

          <p className="text-[11px] leading-relaxed text-cream-100/50">
            * 최종 금액은 현장 확인 후 확정합니다. 현장 여건(CD관·몰딩·난공사·폴대·브래킷)에 따라 추가 비용이 생길 수 있습니다.
          </p>
        </div>
      </div>
    </div>
  );
}
