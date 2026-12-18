/**
 * '지금 되는 것 / 상담 후 확정 / 준비 중' 상태 표기.
 *
 * 배포 시점의 사실을 그대로 적는다. 상태가 바뀌면 이 파일의 state만 고치고
 * STATUS_UPDATED_AT을 갱신하면 홈·숙소 화면에 같이 반영된다.
 */

export const STATUS_UPDATED_AT = "2026-12-18";

export type FeatureState = "live" | "conditional" | "planned";

export const FEATURE_STATE_LABELS: Record<FeatureState, string> = {
  live: "지금 가능",
  conditional: "조건부",
  planned: "준비 중",
};

export const FEATURE_STATE_STYLES: Record<FeatureState, string> = {
  live: "bg-emerald-100 text-emerald-800 border-emerald-200",
  conditional: "bg-amber-100 text-amber-900 border-amber-200",
  planned: "bg-stone-100 text-stone-600 border-stone-200",
};

export type ServiceStatusRow = {
  label: string;
  state: FeatureState;
  detail: string;
};

export const SERVICE_STATUS: ServiceStatusRow[] = [
  {
    label: "코스 안내",
    state: "live",
    detail: "화음휴양펜션을 중심으로 한 남원읍 코스 1개를 장소 6곳·예시 일정으로 안내합니다.",
  },
  {
    label: "숙소·객실 안내",
    state: "live",
    detail: "1호점 화음휴양펜션 5실의 객실 구성을 볼 수 있습니다. 요금은 상담 후 안내합니다.",
  },
  {
    label: "코스별 문의 · 유입 기록",
    state: "live",
    detail: "‘이 코스로 예약 문의’를 누르면 코스가 문의에 함께 기록되고, 코스별 방문도 따로 쌓입니다.",
  },
  {
    label: "마감 날짜 확인",
    state: "conditional",
    detail: "자체 확정 예약·에어비앤비·네이버 예약·관리자 차단을 반영합니다. 관리자가 동기화한 시점 기준이라 실시간은 아닙니다.",
  },
  {
    label: "숙박 문의 접수",
    state: "live",
    detail: "폼으로 접수하면 담당자가 확인해 전화·문자로 회신합니다.",
  },
  {
    label: "말로 문의 · 답변 듣기",
    state: "conditional",
    detail:
      "크롬·사파리에서는 마이크로 문의를 남기고, 답변을 소리로 들을 수 있습니다. 카톡 등 인앱 브라우저는 직접 입력입니다.",
  },
  {
    label: "예약 확정·결제",
    state: "planned",
    detail: "온라인 결제는 없습니다. 일정·요금 안내 후 계좌 입금으로 확정합니다.",
  },
  {
    label: "전화·카톡 상담",
    state: "planned",
    detail: "지금은 문의 폼만 운영합니다. 상시 번호·카톡 채널은 준비 중입니다.",
  },
  {
    label: "숙소 사진·후기",
    state: "planned",
    detail: "지금은 시범 제작 이미지만 있습니다(‘참고 이미지 · 시범 데모’ 표기). 실제 촬영본과 후기는 확보한 뒤 공개합니다.",
  },
  {
    label: "에어비앤비 자동 동기화",
    state: "conditional",
    detail: "관리자가 '전체 동기화'를 누르면 반영됩니다. 예약된 자동 실행은 아직 없습니다.",
  },
  {
    label: "파트너 상담·포털",
    state: "live",
    detail: "집·펜션 위탁 상담을 접수하고, 계약 파트너는 문의·매출·정산을 조회할 수 있습니다.",
  },
];
