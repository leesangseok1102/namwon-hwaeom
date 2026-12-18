/**
 * 코스(상품) 데이터 — 남원읍 여행.
 *
 * 지금은 1호점 화음휴양펜션을 중심으로 한 1개 코스만 둔다.
 * 장소는 실존하는 곳만 넣고, 확인하지 못한 값(요금·영업시간)은 "문의"로 적는다.
 * 확인 근거는 place.verified 에 남긴다(2026-12-18 확인).
 */

export type CoursePlaceKind = "walk" | "spot" | "food" | "cafe" | "stay";

export type CoursePlace = {
  key: string;
  name: string;
  kind: CoursePlaceKind;
  address: string;
  phone?: string;
  note: string;
  verified: string;
  lat?: number;
  lng?: number;
};

export type CourseStop = {
  time: string;
  title: string;
  placeKey?: string;
  body: string;
  move?: string;
  cost?: string;
};

export type Course = {
  slug: string;
  title: string;
  oneLine: string;
  summary: string;
  duration: string;
  distance: string;
  difficulty: string;
  season: string;
  includes: string[];
  staySlugs: string[];
  places: CoursePlace[];
  stops: CourseStop[];
  costNote: string;
  sources: string[];
};

export const PLACE_KIND_LABELS: Record<CoursePlaceKind, string> = {
  walk: "걷는 길",
  spot: "볼거리",
  food: "식사",
  cafe: "카페",
  stay: "숙소",
};

export const NAMWON_COURSE: Course = {
  slug: "namwon-haean",
  title: "큰엉과 올레 5코스, 감귤 한 상자 — 남원읍 하룻밤",
  oneLine: "태흥리 바다에서 큰엉까지, 차로 십여 분 남원읍의 하루",
  summary:
    "1호점 화음휴양펜션을 중심으로 한 남원읍 코스입니다. 숙소 앞 태흥리 포구에서 바다를 보고, 올레 5코스 안내소와 남원큰엉해안을 지나, 다음 날 감귤밭과 동백 숲까지. 이동은 모두 차로 십여 분 안쪽입니다.",
  duration: "1박 2일 (숙소 중심 반나절 + 다음 날 오전)",
  distance: "숙소 기준 차 3~18분 · 가장 가까운 바다는 도보 20분(1.4km)",
  difficulty: "하 (차로 이동, 걷는 구간 짧음)",
  season: "사계절 · 겨울은 감귤 수확 철과 동백",
  includes: [
    "화음휴양펜션 1박 (복층 A·E동 지붕창)",
    "태흥리 바다·올레 5코스 안내",
    "남원큰엉해안 이동 안내",
    "숙소 개별 바비큐",
  ],
  staySlugs: ["hwaeum"],
  places: [
    {
      key: "hwaeum",
      name: "화음휴양펜션 (1호점)",
      kind: "stay",
      address: "제주특별자치도 서귀포시 남원읍 태위로894번길 36",
      phone: "064-764-7004",
      note: "해안도로변 5실. 복층 A·E동은 지붕창으로 바다와 밤하늘의 별을 방 안에서 봅니다. 각 동마다 개별 바비큐를 합니다.",
      verified: "주소·전화: 화음휴양펜션 안내, 좌표: 구글맵 태위로894번길 36 (2026-12-18)",
      lat: 33.2819483,
      lng: 126.7414523,
    },
    {
      key: "port",
      name: "태흥2리 포구",
      kind: "walk",
      address: "제주특별자치도 서귀포시 남원읍 태흥리",
      note: "숙소에서 도보 21분(1.4km), 차로 3분. 방파제를 따라 걷는 짧은 바다 산책입니다.",
      verified: "위치: 구글맵 태흥2리 포구, 이동 시간: TMAP·카카오 경로 (2026-12-18)",
      lat: 33.2872803,
      lng: 126.7504696,
    },
    {
      key: "olle",
      name: "제주올레 5코스 공식안내소",
      kind: "spot",
      address: "제주특별자치도 서귀포시 남원읍 남태해안로 140",
      phone: "070-4152-1752",
      note: "남원-쇠소깍으로 이어지는 5코스 안내소입니다. 숙소에서 차로 5분(2.5km). 코스 전체를 걸으려면 하루가 필요합니다.",
      verified: "주소·전화: 카카오맵 등록, 이동 시간: TMAP 경로 (2026-12-18)",
      lat: 33.2779206,
      lng: 126.7196597,
    },
    {
      key: "keuneong",
      name: "남원큰엉해안",
      kind: "spot",
      address: "제주특별자치도 서귀포시 남원읍 태위로 522-17",
      note: "용암이 만든 검은 해안 절벽입니다. 숙소에서 차로 12분(4.3km). 해 질 무렵 빛이 좋습니다.",
      verified: "위치: 구글·카카오맵 큰엉해안경승지, 이동 시간: TMAP 경로 (2026-12-18)",
      lat: 33.2733222,
      lng: 126.7037752,
    },
    {
      key: "gamgyul",
      name: "자파리감귤체험농장",
      kind: "spot",
      address: "제주특별자치도 서귀포시 남원읍 태수로 161",
      phone: "010-5296-2910",
      note: "겨울 감귤 따기 체험을 하는 농장입니다. 숙소에서 차로 5분(2.1km). 방문 전에 전화로 예약해 주세요.",
      verified: "주소·전화: 구글맵 등록, 이동 시간: TMAP 경로 (2026-12-18)",
      lat: 33.2966548,
      lng: 126.7327603,
    },
    {
      key: "camellia",
      name: "위미 동백나무 군락",
      kind: "spot",
      address: "제주특별자치도 서귀포시 남원읍 위미중앙로300번길 15",
      note: "1~2월에 동백이 붉게 피는 숲입니다. 숙소에서 차로 18분(7.8km).",
      verified: "위치: 카카오·구글맵 등록, 이동 시간: TMAP 경로 (2026-12-18)",
      lat: 33.2729754,
      lng: 126.674787,
    },
  ],
  stops: [
    {
      time: "14:00",
      title: "화음휴양펜션 체크인",
      placeKey: "hwaeum",
      body: "입실은 14시, 퇴실은 11시입니다. A·E동은 지붕창이 있는 복층이라 저녁에 별이 보입니다.",
    },
    {
      time: "15:00",
      title: "태흥2리 포구 산책",
      placeKey: "port",
      body: "숙소에서 가장 가까운 바다입니다. 방파제를 따라 걷고 돌아오면 한 시간이면 충분합니다.",
      move: "숙소 → 포구 도보 21분 · 차 3분 (1.4km)",
    },
    {
      time: "16:00",
      title: "올레 5코스 안내소",
      placeKey: "olle",
      body: "남원-쇠소깍 구간의 들머리를 확인합니다. 짧게 한 구간만 걸어도 좋습니다.",
      move: "포구 → 안내소 차 5분 (2.5km)",
    },
    {
      time: "17:30",
      title: "남원큰엉해안",
      placeKey: "keuneong",
      body: "검은 절벽에 파도가 부딪히는 곳. 해 질 무렵이 가장 좋습니다.",
      move: "안내소 → 큰엉 차 12분 (4.3km)",
    },
    {
      time: "18:30",
      title: "저녁 · 숙소 개별 바비큐",
      placeKey: "hwaeum",
      body: "각 동마다 개별 바비큐를 합니다. 숯·그릴 준비는 숙소에 미리 말해 두세요.",
      cost: "식사·숯불 비용은 숙소 문의",
    },
    {
      time: "20:00",
      title: "지붕창으로 보는 별",
      placeKey: "hwaeum",
      body: "복층 A·E동 지붕창. 불을 끄면 방 안에서 별이 보입니다.",
    },
    {
      time: "다음 날 09:00",
      title: "감귤 따기 체험",
      placeKey: "gamgyul",
      body: "겨울 감귤 수확 철에 맞춘 체험입니다. 방문 전 전화로 예약해 주세요.",
      move: "숙소 → 농장 차 5분 (2.1km)",
      cost: "체험비는 농장 문의",
    },
    {
      time: "10:30",
      title: "위미 동백나무 군락",
      placeKey: "camellia",
      body: "1~2월에만 붉은 동백을 볼 수 있습니다. 시기가 아니면 남원포구 쪽으로 돌아와도 좋습니다.",
      move: "농장 → 동백 군락 차 18분 (7.8km)",
    },
    {
      time: "11:00",
      title: "체크아웃",
      placeKey: "hwaeum",
      body: "일정이 길어지면 숙소에 미리 말씀해 주세요. 짐은 프런트에 맡길 수 있습니다.",
    },
  ],
  costNote:
    "숙박 요금은 객실과 시기에 따라 달라 상담 후 안내합니다(1호점 5실). 감귤체험·식사·바비큐 비용은 별도이며, 금액은 각 업소에 문의해 주세요.",
  sources: [
    "장소 주소·전화: 카카오맵·구글맵 등록 정보 (2026-12-18 확인)",
    "이동 시간·거리: TMAP·카카오 경로 검색 (2026-12-18, 차량·도보 기준)",
    "숙소 정보: 화음휴양펜션 안내(객실 5실, 복층 A·E동, 개별 바비큐)",
    "남원읍 여행 DB에 등록된 1호점 숙소·객실 정보",
  ],
};

export const UPCOMING_COURSES = [
  { title: "올레 5코스 종주 (남원–쇠소깍)", note: "숙소에서 들머리까지 이동과 중간 식사 지점을 정리한 뒤 엽니다." },
  { title: "남원읍 시장·포구 먹거리", note: "식당 영업시간과 영업일을 확인한 뒤 엽니다." },
];

export const COURSES: Course[] = [NAMWON_COURSE];

export function courseBySlug(slug: string | null | undefined): Course | null {
  if (!slug) return null;
  return COURSES.find((course) => course.slug === slug) ?? null;
}

export function courseTitle(slug: string | null | undefined): string {
  return courseBySlug(slug)?.title ?? slug ?? "";
}

export function coursePlace(course: Course, key: string | undefined): CoursePlace | null {
  if (!key) return null;
  return course.places.find((place) => place.key === key) ?? null;
}
