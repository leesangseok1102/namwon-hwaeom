import type { Metadata } from "next";
import { getAllPensions } from "@/lib/data";
import { formatDateTime, formatKrw } from "@/lib/format";
import { hideUnit, savePension, saveUnit, syncIcalAction } from "@/app/admin/actions";
import type { Pension, Unit } from "@/lib/types";
import { STAY_TYPE_OPTIONS, UNIT_TYPE_LABELS } from "@/lib/stay";
import { icalFeedUrl } from "@/lib/ota";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "펜션 관리",
  robots: { index: false, follow: false },
};

const STATUS_LABEL: Record<string, string> = {
  published: "공개",
  draft: "임시",
  archived: "보관",
};

const STAGE_OPTIONS = [
  { value: "open", label: "운영 중" },
  { value: "preparing", label: "오픈 준비 중" },
  { value: "demo", label: "시범 데모" },
];

function UnitFields({ pensionId, unit }: { pensionId: string; unit?: Unit }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="pensionId" value={pensionId} />
      {unit && <input type="hidden" name="id" value={unit.id} />}

      <div className="sm:col-span-2">
        <label className="label">옵션 이름 *</label>
        <input
          name="name"
          defaultValue={unit?.name ?? ""}
          required
          maxLength={80}
          className="field !py-2.5 text-[13px]"
          placeholder="예: 데크 사이트 (텐트 미포함)"
        />
      </div>
      <div>
        <label className="label">유형</label>
        <select name="unitType" defaultValue={unit?.unit_type ?? "room"} className="field !py-2.5 text-[13px]">
          {Object.entries(UNIT_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">기준 인원</label>
        <input name="capacity" defaultValue={unit?.capacity ?? ""} maxLength={40} className="field !py-2.5 text-[13px]" placeholder="예: 4인" />
      </div>
      <div>
        <label className="label">주중·기본 요금(원)</label>
        <input name="basePrice" defaultValue={unit?.base_price ?? ""} inputMode="numeric" className="field !py-2.5 text-[13px]" placeholder="예: 50000" />
      </div>
      <div>
        <label className="label">주말 요금(원, 선택)</label>
        <input name="weekendPrice" defaultValue={unit?.weekend_price ?? ""} inputMode="numeric" className="field !py-2.5 text-[13px]" placeholder="예: 70000" />
      </div>
      <div className="sm:col-span-2">
        <label className="label">설명</label>
        <input name="unitDescription" defaultValue={unit?.description ?? ""} maxLength={500} className="field !py-2.5 text-[13px]" placeholder="예: 데크와 전기만 제공. 텐트는 직접 준비" />
      </div>
      <div className="sm:col-span-2">
        <label className="label">포함 사항 (쉼표로 구분)</label>
        <input name="includes" defaultValue={(unit?.includes ?? []).join(", ")} className="field !py-2.5 text-[13px]" placeholder="전기, 데크, 주차" />
      </div>
      <div>
        <label className="label">판매 상태</label>
        <select name="unitStatus" defaultValue={unit?.status ?? "active"} className="field !py-2.5 text-[13px]">
          <option value="active">판매 중</option>
          <option value="hidden">숨김</option>
        </select>
      </div>
      <div>
        <label className="label">정렬</label>
        <input name="unitSortOrder" defaultValue={unit?.sort_order ?? 0} inputMode="numeric" className="field !py-2.5 text-[13px]" />
      </div>
      <div className="sm:col-span-2 rounded-2xl border border-cream-200 bg-white/70 p-3.5">
        <p className="text-[12px] font-semibold text-forest-700">OTA 연동 (에어비앤비 · 네이버 예약)</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">에어비앤비 iCal 주소 (가져오기)</label>
            <input
              name="airbnbIcalUrl"
              defaultValue={unit?.airbnb_ical_url ?? ""}
              maxLength={500}
              className="field !py-2.5 text-[12px]"
              placeholder="https://www.airbnb.co.kr/calendar/ical/....ics?s=..."
            />
            <p className="mt-1 text-[11px] text-forest-400">에어비앤비 호스트 → 캘린더 → 다른 캘린더 내보내기 주소를 붙여넣습니다.</p>
          </div>
          <div className="sm:col-span-2">
            <label className="label">기타 외부 iCal 주소 (선택)</label>
            <input
              name="otherIcalUrl"
              defaultValue={unit?.other_ical_url ?? ""}
              maxLength={500}
              className="field !py-2.5 text-[12px]"
              placeholder="https://.../calendar.ics"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">네이버 예약 URL (선택 · 비우면 숙소 공통 URL)</label>
            <input
              name="naverBookingUrl"
              defaultValue={unit?.naver_booking_url ?? ""}
              maxLength={500}
              className="field !py-2.5 text-[12px]"
              placeholder="https://m.booking.naver.com/booking/..."
            />
            <p className="mt-1 text-[11px] text-forest-400">소비자 화면 버튼에 ?utm_source=naver_booking 이 자동으로 붙습니다.</p>
          </div>
        </div>
      </div>
      <div className="sm:col-span-2 flex items-center gap-2">
        <button type="submit" className="rounded-xl bg-forest-700 px-4 py-2.5 text-[12px] font-semibold text-cream-50">
          {unit ? "옵션 저장" : "옵션 추가"}
        </button>
      </div>
    </div>
  );
}

function UnitsSection({ pension }: { pension: Pension }) {
  const units = pension.units ?? [];
  const redirectTo = "/admin/pensions";

  return (
    <div className="mt-6 rounded-2xl border border-cream-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[13px] font-bold text-forest-800">객실 · 사이트 옵션 ({units.length})</h3>
        <p className="text-[11px] text-forest-400">옵션마다 가격이 다르게 노출됩니다</p>
      </div>

      <ul className="mt-3 space-y-2">
        {units.length === 0 && <li className="rounded-xl bg-cream-100 px-4 py-3 text-[12px] text-forest-500">등록된 옵션이 없습니다.</li>}
        {units.map((unit) => (
          <li key={unit.id} className="rounded-xl border border-cream-200">
            <details>
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-semibold text-forest-800">{unit.name}</span>
                  <span className="rounded-full bg-cream-100 px-2 py-0.5 text-[11px] text-forest-500">
                    {UNIT_TYPE_LABELS[unit.unit_type] ?? unit.unit_type}
                  </span>
                  {unit.status === "hidden" && (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-500">숨김</span>
                  )}
                  {(unit.airbnb_ical_url || unit.other_ical_url) && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">iCal 연동</span>
                  )}
                  {unit.naver_booking_url && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">네이버 예약</span>
                  )}
                </span>
                <span className="text-[12px] text-forest-600">
                  {unit.base_price ? formatKrw(unit.base_price) : "상담"} {unit.weekend_price ? ` / 주말 ${formatKrw(unit.weekend_price)}` : ""}
                </span>
              </summary>
              <div className="border-t border-cream-200 bg-cream-50/60 p-4">
                <form action={saveUnit}>
                  <UnitFields pensionId={pension.id} unit={unit} />
                </form>
                <div className="mt-3 rounded-xl border border-cream-200 bg-white p-3.5">
                  <p className="text-[12px] font-semibold text-forest-700">iCal 내보내기 피드 (에어비앤비로 보내기)</p>
                  <p className="mt-1 break-all rounded-lg bg-cream-50 px-3 py-1.5 font-mono text-[11px] text-forest-600 ring-1 ring-cream-200">
                    {icalFeedUrl(unit.id)}
                  </p>
                  <p className="mt-1.5 text-[11px] text-forest-400">
                    자체 예약·네이버 예약·차단 날짜를 이 주소로 내보냅니다. 에어비앤비 호스트 달력의 ‘다른 캘린더 가져오기’에 붙여넣으세요.
                  </p>
                  {(unit.ical_synced_at || unit.ical_sync_result) && (
                    <p className="mt-1.5 text-[11px] text-forest-500">
                      최근 동기화 {unit.ical_synced_at ? formatDateTime(unit.ical_synced_at) : "-"}
                      {unit.ical_sync_result ? ` · ${unit.ical_sync_result}` : ""}
                    </p>
                  )}
                  {(unit.airbnb_ical_url || unit.other_ical_url) && (
                    <form action={syncIcalAction} className="mt-2">
                      <input type="hidden" name="unitId" value={unit.id} />
                      <input type="hidden" name="redirectTo" value={redirectTo} />
                      <button type="submit" className="rounded-lg bg-forest-700 px-3 py-1.5 text-[11px] font-semibold text-cream-50 hover:bg-forest-800">
                        ↻ 지금 에어비앤비 iCal 동기화
                      </button>
                    </form>
                  )}
                </div>
                {unit.status === "active" && (
                  <form action={hideUnit} className="mt-2">
                    <input type="hidden" name="id" value={unit.id} />
                    <button type="submit" className="text-[11px] font-medium text-stone-500 hover:text-red-600">
                      이 옵션 숨기기
                    </button>
                  </form>
                )}
              </div>
            </details>
          </li>
        ))}
      </ul>

      <details className="mt-3 rounded-xl border border-dashed border-forest-300/60 p-4">
        <summary className="cursor-pointer text-[12px] font-semibold text-forest-700">+ 옵션 추가</summary>
        <form action={saveUnit} className="mt-3">
          <UnitFields pensionId={pension.id} />
        </form>
      </details>
    </div>
  );
}

function PensionFields({ pension }: { pension?: Pension }) {
  const roomsText = (pension?.rooms ?? [])
    .map((room) => [room.name, room.capacity ?? "", room.note ?? ""].join(" | "))
    .join("\n");

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {pension && <input type="hidden" name="id" value={pension.id} />}

      <div>
        <label className="label">숙소 이름 *</label>
        <input name="name" defaultValue={pension?.name ?? ""} required maxLength={80} className="field !py-2.5 text-[13px]" placeholder="예: 화음휴양펜션" />
      </div>
      <div>
        <label className="label">주소 슬러그 * (영문·숫자·-)</label>
        <input
          name="slug"
          defaultValue={pension?.slug ?? ""}
          required
          pattern="[a-z0-9][a-z0-9\-]{1,58}[a-z0-9]"
          className="field !py-2.5 text-[13px]"
          placeholder="예: hwaeum"
        />
        <p className="mt-1 text-[11px] text-forest-400">공개 주소: /pensions/슬러그</p>
      </div>
      <div>
        <label className="label">숙소 유형</label>
        <select name="stayType" defaultValue={pension?.stay_type ?? "pension"} className="field !py-2.5 text-[13px]">
          {STAY_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">운영 단계</label>
        <select name="stage" defaultValue={pension?.stage ?? "open"} className="field !py-2.5 text-[13px]">
          {STAGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">지역</label>
        <input name="region" defaultValue={pension?.region ?? ""} maxLength={80} className="field !py-2.5 text-[13px]" placeholder="예: 제주 서귀포시 남원읍" />
      </div>
      <div>
        <label className="label">주소</label>
        <input name="address" defaultValue={pension?.address ?? ""} maxLength={200} className="field !py-2.5 text-[13px]" placeholder="예: 제주특별자치도 서귀포시 남원읍 태위로894번길 36" />
      </div>
      <div className="sm:col-span-2">
        <label className="label">한 줄 소개</label>
        <input name="summary" defaultValue={pension?.summary ?? ""} maxLength={300} className="field !py-2.5 text-[13px]" placeholder="카드에 표시되는 한 줄 설명" />
      </div>
      <div className="sm:col-span-2">
        <label className="label">소개 본문 (빈 줄로 문단 구분)</label>
        <textarea name="description" defaultValue={pension?.description ?? ""} rows={4} maxLength={4000} className="field resize-y !py-2.5 text-[13px]" />
      </div>
      <div>
        <label className="label">편의 시설 (쉼표로 구분)</label>
        <input name="amenities" defaultValue={(pension?.amenities ?? []).join(", ")} className="field !py-2.5 text-[13px]" placeholder="주차, 마을 식당, 산책로" />
      </div>
      <div>
        <label className="label">카드 메모 (배지 옆 짧은 설명)</label>
        <input name="memo" defaultValue={pension?.memo ?? ""} maxLength={120} className="field !py-2.5 text-[13px]" placeholder="예: 오픈 준비 중 · 시범 등록" />
      </div>
      <div>
        <label className="label">객실 요약 (한 줄에 하나: 이름 | 인원 | 비고)</label>
        <textarea name="rooms" defaultValue={roomsText} rows={2} className="field resize-y !py-2.5 text-[13px]" placeholder="독채 A동 | 4인 | 상담 후 안내" />
      </div>
      <div>
        <label className="label">기본 요금(원, 비우면 &lsquo;상담 후 안내&rsquo;)</label>
        <input name="basePrice" defaultValue={pension?.base_price ?? ""} inputMode="numeric" className="field !py-2.5 text-[13px]" placeholder="예: 120000" />
      </div>
      <div>
        <label className="label">위탁 수수료율(%)</label>
        <input name="commissionRate" defaultValue={pension?.commission_rate ?? 30} inputMode="decimal" className="field !py-2.5 text-[13px]" placeholder="예: 30" />
      </div>
      <div>
        <label className="label">문의 전화 (선택)</label>
        <input name="contactPhone" defaultValue={pension?.contact_phone ?? ""} maxLength={40} className="field !py-2.5 text-[13px]" placeholder="비우면 홈페이지 폼 안내" />
      </div>
      <div>
        <label className="label">네이버 예약 URL (숙소 공통 · 선택)</label>
        <input
          name="naverBookingUrl"
          defaultValue={pension?.naver_booking_url ?? ""}
          maxLength={500}
          className="field !py-2.5 text-[13px]"
          placeholder="https://m.booking.naver.com/booking/..."
        />
        <p className="mt-1 text-[11px] text-forest-400">옵션에 따로 입력하지 않으면 이 주소를 씁니다. 소비자 화면에 UTM이 자동으로 붙습니다.</p>
      </div>
      <div>
        <label className="label">정렬 순서</label>
        <input name="sortOrder" defaultValue={pension?.sort_order ?? 0} inputMode="numeric" className="field !py-2.5 text-[13px]" />
      </div>
      <div>
        <label className="label">공개 상태</label>
        <select name="status" defaultValue={pension?.status ?? "draft"} className="field !py-2.5 text-[13px]">
          <option value="draft">임시 (사이트에 안 보임)</option>
          <option value="published">공개</option>
          <option value="archived">보관</option>
        </select>
      </div>
      <div className="flex items-end pb-1">
        <label className="flex items-center gap-2 text-[13px] text-forest-700">
          <input type="checkbox" name="isFlagship" defaultChecked={pension?.is_flagship ?? false} className="h-4 w-4 rounded border-cream-300 text-forest-700" />
          1호점(직영)으로 표시
        </label>
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="rounded-xl bg-forest-700 px-5 py-2.5 text-[13px] font-semibold text-cream-50">
          {pension ? "수정 저장" : "펜션 등록"}
        </button>
      </div>
    </div>
  );
}

export default async function AdminPensionsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; unitSaved?: string; error?: string; synced?: string; msg?: string; syncMsg?: string }>;
}) {
  const [params, pensions] = await Promise.all([searchParams, getAllPensions()]);
  const published = pensions.filter((pension) => pension.status === "published").length;
  const totalUnits = pensions.reduce((sum, pension) => sum + (pension.units?.length ?? 0), 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">Pensions</p>
          <h1 className="mt-1.5 font-serif text-2xl text-forest-900 sm:text-3xl">숙소 · 요금 관리</h1>
          <p className="mt-1.5 text-[13px] text-forest-500">
            숙소 {pensions.length}곳 · 공개 {published}곳 · 옵션 {totalUnits}개. 옵션별 가격은 공개 사이트에 바로 반영됩니다.
          </p>
        </div>
      </header>

      {params.saved && (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-[13px] text-emerald-800">숙소 정보가 저장되었습니다.</p>
      )}
      {params.unitSaved && (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-[13px] text-emerald-800">옵션이 저장되었습니다.</p>
      )}
      {params.synced && (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-[13px] text-emerald-800">
          {params.msg ?? params.syncMsg ?? "iCal 동기화를 마쳤습니다."}
        </p>
      )}
      {params.error && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-[13px] text-red-700">
          {params.error === "url"
            ? "연동 URL 형식이 올바르지 않습니다. http:// 또는 https://로 시작하는 주소를 입력해 주세요."
            : "저장하지 못했습니다. 이름·슬러그(영문 소문자·숫자·-)를 확인해 주세요."}
        </p>
      )}

      <details className="card p-5" open={pensions.length === 0}>
        <summary className="cursor-pointer text-[14px] font-semibold text-forest-800">+ 새 펜션 등록</summary>
        <form action={savePension} className="mt-4">
          <PensionFields />
        </form>
      </details>

      <ul className="space-y-3">
        {pensions.map((pension) => (
          <li key={pension.id} className="card overflow-hidden">
            <details>
              <summary className="flex cursor-pointer list-none flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold text-forest-900">{pension.name}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        pension.status === "published"
                          ? "border-emerald-200 bg-emerald-100 text-emerald-800"
                          : pension.status === "archived"
                            ? "border-stone-200 bg-stone-100 text-stone-500"
                            : "border-amber-200 bg-amber-100 text-amber-800"
                      }`}
                    >
                      {STATUS_LABEL[pension.status] ?? pension.status}
                    </span>
                    {pension.stage !== "open" && (
                      <span className="rounded-full bg-clay-500/10 px-2 py-0.5 text-[11px] font-semibold text-clay-600">
                        {STAGE_OPTIONS.find((option) => option.value === pension.stage)?.label ?? pension.stage}
                      </span>
                    )}
                    {pension.is_flagship && (
                      <span className="rounded-full bg-forest-500/10 px-2 py-0.5 text-[11px] font-semibold text-forest-700">1호점</span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-[12px] text-forest-500">
                    /pensions/{pension.slug} · {pension.region ?? "지역 미입력"} · 옵션 {pension.units?.length ?? 0}개 · 수수료 {pension.commission_rate}%
                  </p>
                </div>
                <span className="shrink-0 text-[12px] text-forest-400">수정</span>
              </summary>
              <div className="border-t border-cream-200 bg-cream-50/60 px-5 py-5">
                <form action={savePension}>
                  <PensionFields pension={pension} />
                </form>
                <UnitsSection pension={pension} />
              </div>
            </details>
          </li>
        ))}
      </ul>

      <p className="rounded-2xl border border-cream-200 bg-white px-5 py-4 text-[12px] leading-relaxed text-forest-500">
        삭제 대신 <strong className="font-semibold text-forest-700">보관</strong> 상태를 사용하세요. 이미 들어온 문의와
        수익 기록이 함께 남고, 사이트에서는 내려갑니다. 옵션도 삭제 대신 ‘숨김’으로 두면 과거 문의 기록이 유지됩니다.
      </p>
    </div>
  );
}
