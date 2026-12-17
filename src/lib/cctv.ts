/**
 * 진솔루션 CCTV 기준 단가·산출 로직.
 * 진솔루션 기준 단가표(2026-12-11 확정)와 견적 계산기 HTML의 계산 방식을 그대로 옮겼다.
 * 금액은 모두 VAT 별도 공급가. 기본 패키지(4·8·16채널) 고정 견적과는 택배비·회선부자재 포함 여부 등으로 조금 다를 수 있다.
 */

export type Storage = "hdd" | "sd";

export const UNIT = {
  c440: 60000, // 실내 고정 VIGI C440 4MP 터렛
  c340: 62000, // 실외 고정 VIGI C340 4MP 불렛
  c540: 90000, // 실외 회전 VIGI C540 4MP 팬틸트
  nvr4: 70000,
  nvr8: 100000,
  nvr16: 144000,
  hdd1: 130000,
  hdd2: 195000,
  sd32: 22000,
  hub6: 43900, // TL-SF1006P 6포트
  hub58: 93800, // TL-SF1005P + TL-SF1009P
  hub916: 133700, // TL-SF1005P + TL-SF1009P + 기가 SG108P
  hubSd4: 36900, // LS104P 4포트 PoE
  router: 25000, // ipTIME A604SR
  utp: 99000, // CAT5e 100M/박스
  finebox: 6500,
  shipping: 8000, // 박스당
  install: 50000, // 대당
  cable: 5000, // 회선부자재 20M 대당
  trip: 100000,
  tech1: 50000, // 8대 이하
  tech2: 100000, // 9대 이상
  fineboxOut: 10000, // 외부 파인박스 설치 대당
} as const;

export const won = (n: number) => Math.round(n).toLocaleString("ko-KR");
export const round05 = (x: number) => Math.round(x * 20) / 20;
export const fmtQty = (q: number) => (Number.isInteger(q) ? String(q) : String(round05(q)));

export type CctvLine = { label: string; spec: string; qty: number; unit: number; amount: number };

export type CctvPreset = {
  key: string;
  label: string;
  sub: string;
  nIn: number;
  nOutFix: number;
  nOutPtz: number;
  storage: Storage;
  price: string;
  /** 공급가(VAT 별도) 고정 견적. 직접 구성·범위 견적은 null */
  supply: number | null;
  /** VAT 포함 합계 고정 견적 */
  gross: number | null;
};

export const PRESETS: CctvPreset[] = [
  { key: "ch4-sd", label: "4채널 SD형", sub: "실내 2 · 실외 2", nIn: 2, nOutFix: 2, nOutPtz: 0, storage: "sd", price: "849,900원", supply: 849900, gross: 934890 },
  { key: "ch4", label: "4채널 기본", sub: "실내 2 · 실외 2", nIn: 2, nOutFix: 2, nOutPtz: 0, storage: "hdd", price: "999,900원", supply: 999900, gross: 1099890 },
  { key: "ch8", label: "8채널 기본", sub: "실내 4 · 실외 4", nIn: 4, nOutFix: 4, nOutPtz: 0, storage: "hdd", price: "1,649,700원", supply: 1649700, gross: 1814670 },
  { key: "ch16", label: "16채널 기본", sub: "실내 8 · 실외 8", nIn: 8, nOutFix: 8, nOutPtz: 0, storage: "hdd", price: "약 295만~305만 원", supply: null, gross: null },
];

export const CCTV_PACKAGES = [
  {
    key: "4S",
    title: "4채널 SD카드형",
    config: "실내 C440 2대 · 실외 C340 2대",
    storage: "MicroSD 32GB × 4 (녹화기·HDD·공유기 제외)",
    price: "849,900원",
    gross: "934,890원",
    note: "가장 경제적인 구성",
  },
  {
    key: "4",
    title: "4채널 기본형",
    config: "실내 C440 2대 · 실외 C340 2대",
    storage: "NVR 4채널 + HDD 1TB",
    price: "999,900원",
    gross: "1,099,890원",
    note: "주택·소형 펜션 한 동",
  },
  {
    key: "8",
    title: "8채널 기본형",
    config: "실내 C440 4대 · 실외 C340 4대",
    storage: "NVR 8채널 + HDD 1TB",
    price: "1,649,700원",
    gross: "1,814,670원",
    note: "건물 여러 동·주차장 포함",
  },
  {
    key: "16",
    title: "16채널 기본형",
    config: "실내 C440 8대 · 실외 C340 8대",
    storage: "NVR 16채널 + HDD 2TB",
    price: "약 295만~305만 원",
    gross: "약 324만~336만 원",
    note: "여러 동·큰 사업장",
  },
];

export const CCTV_UNIT_PRICES = [
  { group: "카메라 (VIGI 400만 화소)", value: "실내 C440 60,000원 · 실외 C340 62,000원 · 실외 회전 C540 90,000원 (대당)" },
  { group: "녹화기 NVR", value: "4채널 70,000원 · 8채널 100,000원 · 16채널 144,000원" },
  { group: "저장장치", value: "HDD 1TB 130,000원 · 2TB 195,000원 / MicroSD 32GB 22,000원" },
  { group: "네트워크", value: "PoE 허브 43,900원~ · 공유기 25,000원 · UTP 99,000원/100M 박스" },
  { group: "시공·출장·기술료", value: "설치 50,000원/대 · 출장 100,000원 · 기술료 50,000원(9대 이상 100,000원)" },
];

export const CCTV_POINTS = [
  "휴대폰으로 현장·출입·주차를 실시간 확인",
  "이상 징후 발견 시 긴급점검·수리까지 연결",
  "기본 A/S 3년 · 방수 파인박스 포함",
  "출장·설치·기술료 포함 견적",
];

export function compute(nIn: number, nOutFix: number, nOutPtz: number, storage: Storage) {
  const nOut = nOutFix + nOutPtz;
  const n = nIn + nOut;
  const hdd = storage === "hdd";

  const mat: CctvLine[] = [
    { label: "실내 카메라", spec: "VIGI C440 4MP 터렛", qty: nIn, unit: UNIT.c440, amount: nIn * UNIT.c440 },
    { label: "실외 카메라", spec: "VIGI C340 4MP 불렛", qty: nOutFix, unit: UNIT.c340, amount: nOutFix * UNIT.c340 },
    { label: "실외 회전 카메라", spec: "VIGI C540 4MP 팬틸트", qty: nOutPtz, unit: UNIT.c540, amount: nOutPtz * UNIT.c540 },
  ];

  // 녹화기
  let nvrSpec = "대수 없음";
  let nvrQty = 0;
  let nvrUnit = 0;
  if (hdd && n > 0) {
    if (n <= 4) {
      nvrSpec = "NVR1004H-4P (4채널)";
      nvrQty = 1;
      nvrUnit = UNIT.nvr4;
    } else if (n <= 8) {
      nvrSpec = "NVR1008H-8P (8채널)";
      nvrQty = 1;
      nvrUnit = UNIT.nvr8;
    } else {
      const sets = Math.ceil(n / 16);
      nvrSpec = sets > 1 ? `NVR10016H-16P (16채널) ×${sets}세트` : "NVR10016H-16P (16채널)";
      nvrQty = sets;
      nvrUnit = UNIT.nvr16;
    }
  } else if (!hdd) {
    nvrSpec = n > 0 ? "MicroSD 카드형 — 녹화기 없음" : "대수 없음";
  }
  mat.push({ label: "녹화기 NVR", spec: nvrSpec, qty: nvrQty, unit: nvrUnit, amount: nvrQty * nvrUnit });

  // HDD
  let hddSpec = hdd ? "대수 없음" : "MicroSD 카드형 — HDD 없음";
  let hddUnit = 0;
  if (hdd && n > 0) {
    if (n <= 8) {
      hddSpec = "1TB (WD 퍼플라벨 · 3년 A/S)";
      hddUnit = UNIT.hdd1;
    } else {
      hddSpec = "2TB (WD 퍼플라벨 · 3년 A/S)";
      hddUnit = UNIT.hdd2;
    }
  }
  mat.push({ label: "HDD", spec: hddSpec, qty: hddUnit ? 1 : 0, unit: hddUnit, amount: hddUnit });

  // MicroSD
  const sdQty = !hdd && n > 0 ? n : 0;
  mat.push({
    label: "MicroSD 32GB",
    spec: hdd ? "HDD형 — 사용 안 함" : "카메라 1대당 1장",
    qty: sdQty,
    unit: UNIT.sd32,
    amount: sdQty * UNIT.sd32,
  });

  // PoE 허브
  let hubSpec = "대수 없음";
  let hubQty = 0;
  let hubUnit = 0;
  if (hdd && n > 0) {
    if (n <= 4) {
      hubSpec = "TL-SF1006P (6포트/4PoE)";
      hubUnit = UNIT.hub6;
    } else if (n <= 8) {
      hubSpec = "TL-SF1005P + TL-SF1009P";
      hubUnit = UNIT.hub58;
    } else {
      hubSpec = "TL-SF1005P + TL-SF1009P + 기가 SG108P";
      hubUnit = UNIT.hub916;
    }
    hubQty = 1;
  } else if (!hdd && n > 0) {
    hubQty = Math.ceil(n / 4);
    hubSpec = `LS104P (4포트 PoE) ×${hubQty}세트`;
    hubUnit = UNIT.hubSd4;
  }
  mat.push({ label: "PoE 허브", spec: hubSpec, qty: hubQty, unit: hubUnit, amount: hubQty * hubUnit });

  // 공유기 — HDD형 1대 · SD형 없음
  const routerQty = hdd && n > 0 ? 1 : 0;
  mat.push({
    label: "공유기",
    spec: routerQty ? "ipTIME A604SR" : "현장 공유기 사용",
    qty: routerQty,
    unit: UNIT.router,
    amount: routerQty * UNIT.router,
  });

  // UTP — 실내 0.2박스 · 실외 0.3박스, 0.05박스 단위
  const utpBoxes = round05(nIn * 0.2 + nOut * 0.3);
  mat.push({
    label: "UTP 케이블",
    spec: "CAT5e 100M/박스 · 실내 0.2 · 실외 0.3박스",
    qty: utpBoxes,
    unit: UNIT.utp,
    amount: utpBoxes * UNIT.utp,
  });

  // 파인박스
  mat.push({
    label: "PVC 파인박스",
    spec: "실외 카메라 1대당 1개",
    qty: nOut,
    unit: UNIT.finebox,
    amount: nOut * UNIT.finebox,
  });

  // 택배비
  const boxes = n === 0 ? 0 : n <= 8 ? 2 : 3;
  mat.push({
    label: "택배비",
    spec: boxes ? `박스 ${boxes}개 × 8,000원` : "대수 없음",
    qty: boxes,
    unit: UNIT.shipping,
    amount: boxes * UNIT.shipping,
  });

  const lab: CctvLine[] = [
    { label: "기본 출장비", spec: "현장·일수에 따라 20만 원까지", qty: n > 0 ? 1 : 0, unit: UNIT.trip, amount: n > 0 ? UNIT.trip : 0 },
    { label: "카메라 설치비", spec: "대당 50,000원 · 회전형 포함", qty: n, unit: UNIT.install, amount: n * UNIT.install },
    { label: "회선 부자재 20M", spec: "대당 5,000원", qty: n, unit: UNIT.cable, amount: n * UNIT.cable },
    {
      label: "네트워크 기술료",
      spec: n === 0 ? "대수 없음" : n <= 8 ? "8대 이하 1세트" : "9대 이상 대형",
      qty: n === 0 ? 0 : 1,
      unit: n === 0 ? 0 : n <= 8 ? UNIT.tech1 : UNIT.tech2,
      amount: n === 0 ? 0 : n <= 8 ? UNIT.tech1 : UNIT.tech2,
    },
    { label: "외부 파인박스 설치", spec: "실외 1대당 10,000원", qty: nOut, unit: UNIT.fineboxOut, amount: nOut * UNIT.fineboxOut },
  ];

  const matSum = mat.reduce((s, r) => s + r.amount, 0);
  const labSum = lab.reduce((s, r) => s + r.amount, 0);
  const supply = Math.round(matSum + labSum);
  const vat = Math.round(supply * 0.1);

  return {
    n,
    nOut,
    mat,
    lab,
    matSum,
    labSum,
    supply,
    vat,
    total: supply + vat,
    perUnit: n > 0 ? Math.round(supply / n) : 0,
  };
}

export type CctvTotals = { supply: number; vat: number; total: number; n: number; preset: string; presetLabel: string };
