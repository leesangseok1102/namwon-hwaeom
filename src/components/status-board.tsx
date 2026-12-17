import {
  FEATURE_STATE_LABELS,
  FEATURE_STATE_STYLES,
  SERVICE_STATUS,
  STATUS_UPDATED_AT,
} from "@/content/service-status";

/**
 * 홈의 '지금 되는 것 / 준비 중' 표.
 * 노란 배너 한 줄 대신 기능별 상태를 사실대로 보여 준다.
 */
export default function StatusBoard({ compact = false }: { compact?: boolean }) {
  const rows = compact ? SERVICE_STATUS.slice(0, 5) : SERVICE_STATUS;

  return (
    <section aria-labelledby="status-board-title" className="rounded-3xl border border-cream-200 bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="status-board-title" className="font-serif text-lg font-bold text-forest-800">
          지금 되는 것 · 준비 중인 것
        </h2>
        <p className="text-[11px] text-forest-400">{STATUS_UPDATED_AT} 기준</p>
      </div>
      <p className="mt-1.5 text-[12px] leading-relaxed text-forest-500">
        2027년 정식 운영을 준비하는 시범 안내 페이지입니다. 아래 표에 적힌 것만 실제로 됩니다.
      </p>

      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {rows.map((row) => (
          <li key={row.label} className="rounded-2xl border border-cream-200 bg-cream-50/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-forest-800">{row.label}</span>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${FEATURE_STATE_STYLES[row.state]}`}>
                {FEATURE_STATE_LABELS[row.state]}
              </span>
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-forest-500">{row.detail}</p>
          </li>
        ))}
      </ul>

      <p className="mt-4 rounded-xl bg-cream-100/80 px-4 py-3 text-[12px] leading-relaxed text-forest-600">
        <strong className="font-semibold text-forest-800">‘시범 데모’ 표시가 있는 숙소</strong>는 실제 운영 정보가 아니라
        운영 방식을 보여 드리기 위한 예시입니다. 실제 예약은 상담으로 확정합니다.
      </p>
    </section>
  );
}
