import type { Pension, PensionStage, StayType, Unit, UnitType } from "./types";

export const STAY_TYPE_LABELS: Record<StayType, string> = {
  experience: "체험숙박",
  pension: "펜션·독채",
  camping: "캠핑·글램핑",
  guesthouse: "민박·게스트하우스",
};

export const STAY_TYPE_OPTIONS: { value: StayType; label: string; hint: string }[] = [
  { value: "experience", label: "체험숙박", hint: "마을·농촌 체험과 함께" },
  { value: "pension", label: "펜션·독채", hint: "한 채를 온전히" },
  { value: "camping", label: "캠핑·글램핑", hint: "자연 속 하룻밤" },
  { value: "guesthouse", label: "민박", hint: "작고 아늑하게" },
];

export const STAGE_LABELS: Record<PensionStage, string> = {
  open: "운영 중",
  preparing: "오픈 준비 중",
  demo: "시범 데모",
};

export const UNIT_TYPE_LABELS: Record<UnitType, string> = {
  room: "객실",
  house: "독채",
  site: "캠핑 사이트",
  deck: "데크",
  glamping: "글램핑",
};

export function stayTypeLabel(value: string | null | undefined): string {
  if (!value) return "숙소";
  return STAY_TYPE_LABELS[value as StayType] ?? value;
}

export function stageLabel(value: string | null | undefined): string {
  if (!value) return "";
  return STAGE_LABELS[value as PensionStage] ?? value;
}

export function activeUnits(pension: Pension): Unit[] {
  return (pension.units ?? [])
    .filter((unit) => unit.status === "active")
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function lowestUnit(pension: Pension): Unit | null {
  const units = activeUnits(pension).filter((unit) => unit.base_price !== null);
  if (units.length === 0) return null;
  return units.reduce((min, unit) => ((unit.base_price ?? 0) < (min.base_price ?? 0) ? unit : min));
}

export function priceFrom(pension: Pension): number | null {
  const unit = lowestUnit(pension);
  if (unit?.base_price != null) return unit.base_price;
  return pension.base_price;
}

export function isDemo(pension: Pension): boolean {
  return pension.stage === "demo" || pension.stage === "preparing";
}
