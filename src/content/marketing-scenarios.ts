/**
 * SNS·쇼츠 마케팅 '시범 시나리오' 예시 (4채널).
 *
 * 실제로 촬영·게시한 것이 아니라, 마케팅 방식을 내부에서 이해하고 연습하기 위한 가상 예시다.
 * 화면에는 항상 INTERNAL_NOTE를 함께 표시한다.
 */

export const INTERNAL_NOTE = "※ 내부 시연용 가상 시나리오 예시입니다 (정식 오픈 시 실제 촬영·실채널 게시 연동)";

export type MarketingScenario = {
  channel: string;
  badge: string;
  utmSource: string;
  title: string;
  hook: string;
  length: string;
  scenes: string[];
  script: string;
  hashtags: string[];
  cta: string;
};

export const MARKETING_SCENARIOS: MarketingScenario[] = [
  {
    channel: "유튜브 쇼츠",
    badge: "YouTube Shorts",
    utmSource: "youtube_shorts",
    title: "해안도로 끝, 지붕창으로 별을 보는 집",
    hook: "첫 3초: 노을 진 바다 위로 지붕창이 열리는 화면 + 자막 ‘제주 남원읍’",
    length: "20초",
    scenes: [
      "0~3초 해안도로, 노을 진 바다와 펜션 외관",
      "3~9초 문 열고 들어가 복층 계단 오르는 발",
      "9~15초 지붕창 위로 별이 쏟아지는 밤하늘",
      "15~20초 개별 바비큐 테라스, 자막 ‘이번 주말, 여기 어때요’",
    ],
    script:
      "제주 남원읍, 해안도로 끝.\n문을 열면 파도 소리가 먼저 들어옵니다.\n복층 지붕창으로는 밤에 별이, 낮에는 바다가 보입니다.\n저녁엔 동마다 바비큐.\n겨울 감귤밭도 걸어서 갑니다.\n화음휴양펜션.",
    hashtags: ["#화음휴양펜션", "#남원읍여행", "#제주여행", "#서귀포펜션", "#태흥리", "#올레길", "#감귤", "#바다뷰숙소"],
    cta: "프로필 링크에서 날짜 확인",
  },
  {
    channel: "인스타그램 릴스",
    badge: "Instagram Reels",
    utmSource: "instagram_reels",
    title: "18평 복층 한 채, 하루만 빌려봤습니다",
    hook: "첫 장면: 이불 정리된 침대 위로 지붕창 빛이 떨어지는 장면",
    length: "15초",
    scenes: [
      "0~3초 침대 위로 쏟아지는 아침 빛, 지붕창",
      "3~8초 18평 거실과 주방, 커피 내리는 손",
      "8~12초 테라스 문 열고 바다 바라보기",
      "12~15초 해 질 무렵 바비큐 불 붙이는 장면",
    ],
    script:
      "18평 복층 한 채.\n아침엔 지붕창으로 빛이 들어오고,\n낮엔 테라스에서 바다를 봅니다.\n저녁엔 동마다 따로 바비큐.\n가족이든 친구끼리든, 하루만 빌려보세요.\n화음휴양펜션.",
    hashtags: ["#화음휴양펜션", "#남원읍여행", "#복층펜션", "#바다뷰펜션", "#제주숙소", "#가족여행", "#감성숙소"],
    cta: "저장해 두고 주말에 보세요",
  },
  {
    channel: "틱톡",
    badge: "TikTok",
    utmSource: "tiktok",
    title: "여기 뭐 하는 데야? 하고 들어왔다가 하루 묵고 갑니다",
    hook: "첫 장면: ‘태흥리’ 표지판 클로즈업, 손으로 톡톡",
    length: "18초",
    scenes: [
      "0~3초 해안도로 표지판, 걸어 들어오는 발",
      "3~8초 감귤밭 사이 길, 귤 하나 따는 손",
      "8~13초 올레길 바다, 발 담그기",
      "13~18초 밤 테라스 조명, 자막 ‘여기 뭐 하는 데야’",
    ],
    script:
      "여기 뭐 하는 데야?\n하고 들어왔는데,\n걸어서 5분이 바다,\n감귤밭 사이 길로 올레길,\n밤엔 지붕창으로 별 보고 잤습니다.\n남원읍, 제주.",
    hashtags: ["#화음휴양펜션", "#남원읍여행", "#틱톡여행", "#제주", "#올레길", "#감귤밭", "#숨은여행지"],
    cta: "위치 ‘태흥리’ 검색",
  },
  {
    channel: "스레드",
    badge: "Threads",
    utmSource: "threads",
    title: "요즘 예약이 예전 같지 않으신가요? (펜션 사장님용)",
    hook: "글 3줄 + 펜션 외관 사진 1장",
    length: "글 3줄",
    scenes: [
      "사진 1장: 해안도로변 펜션 외관 (hwaeum-1)",
      "본문: 3줄 + 링크",
    ],
    script:
      "빈 방이 아까울 때가 있습니다.\n예약·응대·청소까지 맡기고 수수료는 맡긴 범위만큼만.\n상담은 무료이고, 진행하지 않으셔도 됩니다.\n→ 남원읍 여행 파트너 안내",
    hashtags: ["#펜션위탁", "#빈방활용", "#세컨하우스", "#남원읍", "#제주펜션"],
    cta: "파트너 안내 페이지 링크",
  },
];

export function scenarioLink(baseUrl: string, scenario: MarketingScenario, path = "/"): string {
  return `${baseUrl}${path}?utm_source=${scenario.utmSource}&utm_medium=social&utm_campaign=namwon_demo`;
}
