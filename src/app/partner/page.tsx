import Link from "next/link";
import type { Metadata } from "next";
import LandscapeBackdrop from "@/components/landscape-backdrop";
import PartnerInquiryForm from "@/components/partner-inquiry-form";
import CopyButton from "@/components/copy-button";
import MarketingScenarios from "@/components/marketing-scenarios";
import ServiceBuilder from "@/components/service-builder";
import { REFERENCE_CAPTION, REFERENCE_CREDIT, stayImages } from "@/content/stay-images";
import { siteUrl } from "@/lib/ota";

export const metadata: Metadata = {
  title: "파트너 안내 | 펜션·주택 운영 위탁",
  description:
    "남원읍 여행의 펜션 위탁 운영과 주말주택·세컨하우스 관리 서비스. 예약·마케팅·청소·시설관리·부재 중 긴급 점검까지 담당자가 직접 맡습니다.",
};

const TARGETS = [
  {
    title: "펜션 사업자",
    body: "예약 응대와 채널 관리, 청소·시설 점검까지 한 사람이 감당하기 버거운 일을 맡습니다. 사장님은 현장과 단골에 집중하세요.",
    points: ["예약·문의·CS 대행", "SNS·채널 마케팅", "청소·린넨·정비", "월 정산 리포트"],
  },
  {
    title: "개인 주택 · 세컨하우스 집주인",
    body: "멀리 사는 집, 주말에만 내려오는 집. 전등을 켜 두고 온 것 같을 때 확인부터 데크 보수까지 담당자가 직접 가 봅니다.",
    points: ["부재 중 긴급 확인", "목공·전기·설비 수리", "단건·정기 청소", "안 쓸 때 임대 운영"],
  },
];

const SERVICES = [
  {
    name: "전체(풀) 위탁 운영 대행",
    desc: "예약·응대·청소·현장관리까지 올인원",
    pension: "매출의 25~30%",
    house: "빈 기간 대리운영 시 매출 25~30%",
  },
  {
    name: "부분 위탁 운영",
    desc: "예약·CS·채널관리만 맡기고 청소는 직접",
    pension: "매출의 12~15%",
    house: "숙박 임대 예약·CS만 매출 12~15%",
  },
  {
    name: "SNS · 예약 마케팅 대행",
    desc: "채널 등록, 유튜브·인스타·틱톡·스레드 콘텐츠와 유입 관리",
    pension: "월 25만 원~ 또는 매출 8~12%",
    house: "월 25만 원~ (숙박 임대를 시작할 때)",
  },
  {
    name: "청소 · 입퇴실 정비",
    desc: "퇴실 청소, 침구·수건 세탁, 소모품 보충 — 유형별 단가",
    pension: "객실 3.2만~5만 원 · 독채 6만~10만 원",
    house: "건당 5만 원~ · 정기 월 12만 원~",
  },
  {
    name: "시설관리 · 유지보수",
    desc: "목공·전기·설비 원스톱 집수리, 데크·마당 정비",
    pension: "출장 점검 3만 원 (수리 시 무료) + 사전 견적",
    house: "출장 점검 3만 원 (수리 시 무료) + 사전 견적",
  },
  {
    name: "부재 중 긴급 확인 · 점검",
    desc: "동파·누수·문단속·택배 확인, 사진 보고",
    pension: "건당 3만 원~ / 정기 순찰 월 10만 원~",
    house: "건당 3만 원~ / 정기 순찰 월 10만 원~",
  },
];

const COMMISSION = [
  {
    title: "전체(풀) 위탁 운영",
    scope: "예약·응대·청소·현장관리 올인원",
    rate: "매출의 25~30%",
    note: "숙소 규모와 비품 포함 여부에 따라 협의합니다. 업계 30% 이상 기준보다 낮게 시작합니다.",
  },
  {
    title: "부분 위탁 운영",
    scope: "예약·CS·채널관리만 (청소는 사장님 직접)",
    rate: "매출의 12~15%",
    note: "업계 15% 수준과 비교해 부담을 낮춘 조건입니다.",
  },
  {
    title: "SNS · 예약 마케팅 대행",
    scope: "유튜브·인스타그램·틱톡·스레드 콘텐츠와 유입 관리",
    rate: "월 25만 원~ 또는 매출 8~12%",
    note: "숙소는 직접 관리하고 예약·홍보만 맡기는 형태입니다.",
  },
  {
    title: "세컨하우스 빈 기간 대리운영",
    scope: "개인 주택·세컨하우스가 비어 있는 기간의 임대 운영",
    rate: "매출의 25~30%",
    note: "집주인은 매달 정산 내역만 확인하시면 됩니다.",
  },
];

const CLEANING = [
  {
    type: "캠핑 데크 · 사이트 정비",
    detail: "데크·화장실·샤워장 정리, 쓰레기 수거",
    price: "건당 1.5만 ~ 2.5만 원",
    extra: "풀세팅·글램핑 3.5만 ~ 4.5만 원",
  },
  {
    type: "일반 펜션 · 민박 객실 (소·중형)",
    detail: "퇴실 청소, 침구·수건 교체, 소모품 보충",
    price: "건당 3.2만 ~ 5만 원",
    extra: "정기 계약 시 할인",
  },
  {
    type: "독채 펜션 · 대형 객실 (60㎡ 이상)",
    detail: "세탁·어메니티 포함 입퇴실 정비",
    price: "건당 6만 ~ 10만 원",
    extra: "면적·세탁 범위에 따라 조정",
  },
  {
    type: "개인 주택 · 세컨하우스",
    detail: "단건 방문 청소부터 정기 관리까지",
    price: "건당 5만 원~",
    extra: "정기 월 2~4회 월 12만 원~",
  },
];

const HOMEOWNER_SERVICES = [
  {
    no: "01",
    title: "부재 중 긴급 확인·점검",
    body: "“전등 켜 놓고 온 것 같아요”, “보일러가 멈춘 것 같아요” 같은 순간에 바로 가서 확인합니다. 동파 방지, 문단속, 누수, 택배 보관까지 사진으로 보고드립니다.",
    price: "건당 3만 원~ · 정기 순찰 월 10만 원~",
  },
  {
    no: "02",
    title: "목공·전기·설비 원스톱 집수리",
    body: "간단한 수리부터 목공 보수, 전기·조명 교체, 데크와 마당 정비까지 현장 협력 인력이 직접 해결합니다. 여러 업체를 부르지 않아도 됩니다.",
    price: "출장 점검 3만 원 · 수리 진행 시 무료 / 사전 견적",
  },
  {
    no: "03",
    title: "청소·입퇴실 정비 위탁",
    body: "단건 방문 청소부터 정기 청소, 이불·수건 린넨 관리까지. 손님이 오기 전과 간 뒤를 같은 기준으로 맞춥니다.",
    price: "건당 5만 원~ · 정기 월 2~4회 월 12만 원~",
  },
  {
    no: "04",
    title: "펜션·빈집 위탁 운영 대행",
    body: "안 쓰는 기간에는 임대·예약·SNS 홍보·CS까지 맡아 수익을 냅니다. 집주인은 정산 내역만 확인하시면 됩니다.",
    price: "빈 기간 대리운영 매출의 25~30% · 마케팅만 월 25만 원~",
  },
];

const PACKAGES = [
  {
    key: "A",
    title: "기본 위탁",
    body: "예약·응대·청소 등 꼭 필요한 운영만 맡기는 가장 단순한 형태.",
    fee: "풀 위탁 매출 25~30% · 부분 위탁 12~15%",
    items: ["예약·문의 응대", "퇴실 청소", "월 정산"],
  },
  {
    key: "B",
    title: "마케팅 중심",
    body: "숙소는 직접 관리하되 예약과 홍보만 맡기는 형태. 빈 방을 채우는 데 집중합니다.",
    fee: "월 25만 원~ 또는 매출 8~12%",
    items: ["채널 등록·관리", "SNS 콘텐츠", "유입 분석"],
  },
  {
    key: "C",
    title: "AI 5채널 마케팅 자동화",
    body: "유튜브·틱톡·인스타·스레드·블로그를 묶어 콘텐츠와 유입을 자동화하고, 세금계산서·정산까지 정리합니다.",
    fee: "월 25만 원~ 또는 매출 8~12%",
    items: ["5채널 콘텐츠", "유입·전환 리포트", "정산 서류 지원"],
  },
  {
    key: "D",
    title: "세탁·유휴공간 통합",
    body: "린넨 세탁을 공동으로 돌리고, 남는 공간을 카페·체험·창고로 활용해 수익을 더하는 형태.",
    fee: "청소 단가 + 별도 협의",
    items: ["린넨 공동 운영", "유휴공간 활용", "체험 연계"],
  },
];

const STEPS = [
  { step: "01", title: "상담 신청", body: "아래 폼으로 상황을 남겨 주시면 연락드립니다." },
  { step: "02", title: "현장 확인 · 견적", body: "숙소·주택을 보고 가능한 서비스와 비용을 정리합니다." },
  { step: "03", title: "계약", body: "위탁 범위와 수수료, 정산 방식을 문서로 확정합니다." },
  { step: "04", title: "운영 · 월 정산", body: "매달 문의·매출·수수료를 리포트로 보내 드립니다." },
];

// 정산 예시 — 12-16에 확정한 수수료율 범위 안에서만 계산한다(요금은 예시값).
const SETTLEMENT_EXAMPLES = [
  {
    title: "풀 위탁 (예약·응대·청소·현장관리)",
    rate: "매출의 30% 기준",
    rows: [
      { label: "1박 15만 원 × 8박", value: "1,200,000원" },
      { label: "수수료 30%", value: "-360,000원" },
      { label: "집주인 지급액", value: "840,000원" },
    ],
  },
  {
    title: "부분 위탁 (예약·CS·채널관리만)",
    rate: "매출의 15% 기준",
    rows: [
      { label: "1박 15만 원 × 8박", value: "1,200,000원" },
      { label: "수수료 15%", value: "-180,000원" },
      { label: "집주인 지급액", value: "1,020,000원" },
    ],
  },
];

const FAQ = [
  {
    q: "수수료에 청소비가 포함되나요?",
    a: "풀 위탁 수수료(매출 25~30%)에 퇴실 청소와 입퇴실 정비가 포함됩니다. 부분 위탁(12~15%)은 예약·응대·채널관리만 포함하고, 청소는 건별 단가(객실 3.2만~5만 원)로 따로 계산합니다.",
  },
  {
    q: "상담만 받아도 비용이 있나요?",
    a: "없습니다. 상담과 현장 확인까지 무료이고, 상담 후 진행하지 않으셔도 됩니다. 계약서에 서명하기 전에는 어떤 비용도 발생하지 않습니다.",
  },
  {
    q: "예약은 어디로 들어오나요?",
    a: "자체 사이트 문의, 에어비앤비, 네이버 예약을 한 달력에서 관리합니다. 예약이 들어오면 채널과 상관없이 마감 처리하고, 매달 채널별 매출·수수료를 정리해 보내 드립니다.",
  },
  {
    q: "집이 멀리 있는데 괜찮을까요?",
    a: "담당자가 직접 가서 확인합니다. 동파·누수·문단속 같은 긴급 상황은 사진으로 보고드리고, 수리는 사전 견적 후 진행합니다.",
  },
  {
    q: "CCTV 설치도 맡길 수 있나요?",
    a: "네. 시설·출입·주차를 휴대폰으로 보는 CCTV를 진솔루션 기준 견적으로 함께 설치합니다. 4채널(카메라 4대) 기준 849,900~999,900원(VAT 별도)이고 기본 A/S는 3년입니다. 위 간편 견적 계산기로 대수별 금액을 먼저 확인하실 수 있습니다.",
  },
];

const OWNER_MESSAGE = `안녕하세요, 남원읍 여행입니다.
보내주신 집(펜션) 위탁 상담 가능 여부 확인했습니다.
가능하시면 이번 주 중 15분 통화로 맡길 범위만 정하고, 방문 확인 후 견적 드리겠습니다.
상담은 무료이고, 진행하지 않으셔도 됩니다.`;


export default function PartnerPage() {
  const villagePhotos = stayImages("hwaeum");

  return (
    <div className="bg-cream-50">
      <header className="sticky top-0 z-50 border-b border-cream-200/80 bg-cream-50/90 backdrop-blur-md">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-cream-50">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M4 20V10.8L12 4l8 6.8V20h-5.4v-5.6H9.4V20H4Z" fill="currentColor" opacity="0.92" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block font-serif text-[17px] font-bold text-forest-800">남원읍 여행</span>
              <span className="block text-[10px] tracking-[0.18em] text-forest-500">PARTNER</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="hidden text-[13px] font-medium text-forest-600 hover:text-forest-900 sm:block">
              숙박 사이트
            </Link>
            <Link href="/partner/login" className="rounded-full border border-forest-300/70 px-4 py-2 text-[12px] font-semibold text-forest-700 hover:bg-forest-50">
              파트너 로그인
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden pb-16 pt-20 text-cream-100 sm:pb-20 sm:pt-24">
          <LandscapeBackdrop />
          <div className="wrap relative">
            <p className="inline-flex items-center gap-2 rounded-full border border-cream-100/25 bg-white/5 px-4 py-1.5 text-[11px] tracking-[0.16em] text-cream-100/90 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-clay-300" />
              FOR PENSION OWNERS & HOME OWNERS
            </p>
            <h1 className="mt-6 font-serif text-[2.2rem] leading-[1.28] text-cream-50 sm:text-5xl sm:leading-[1.2]">
              펜션도, 주말주택도.
              <br />
              맡기면 저희가 관리합니다.
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-cream-100/85">
              예약·응대·청소·수리·점검을 남원읍 현장에서 직접 맡습니다.
              멀리 계셔도 집 걱정 없이 지내실 수 있도록, 필요한 만큼만 골라 맡기세요.
            </p>
            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-cream-100/85">
              <li>· 상담은 무료, 계약 전 비용 없음</li>
              <li>· 맡긴 범위만큼만 수수료</li>
              <li>· 매달 정산 리포트</li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="#plan" className="btn-clay">
                서비스 골라 견적 보기
              </Link>
              <Link
                href="#apply"
                className="inline-flex items-center justify-center rounded-full border border-cream-100/35 px-6 py-3 text-sm font-semibold text-cream-50 transition hover:bg-white/10"
              >
                파트너 상담 신청
              </Link>
            </div>

            <dl className="mt-14 grid grid-cols-3 gap-4 border-t border-cream-100/15 pt-8">
              <div>
                <dt className="text-[11px] text-cream-100/60">풀 위탁 수수료</dt>
                <dd className="mt-1 font-serif text-xl text-cream-50">매출 25~30%</dd>
              </div>
              <div>
                <dt className="text-[11px] text-cream-100/60">부분 위탁</dt>
                <dd className="mt-1 font-serif text-xl text-cream-50">매출 12~15%</dd>
              </div>
              <div>
                <dt className="text-[11px] text-cream-100/60">청소·정비</dt>
                <dd className="mt-1 font-serif text-xl text-cream-50">객실 3.2만 원~</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* 현장 사진 */}
        <section className="wrap pb-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {villagePhotos.map((photo) => (
              <img
                key={photo.src}
                src={photo.src}
                alt={photo.alt}
                width={940}
                height={529}
                loading="lazy"
                className="h-36 w-full rounded-2xl object-cover sm:h-44"
              />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-forest-400">
            남원읍 현장 · {REFERENCE_CAPTION} · {REFERENCE_CREDIT}
          </p>
        </section>

        {/* 대상 */}
        <section className="wrap pb-20">
          <div className="grid gap-5 md:grid-cols-2">
            {TARGETS.map((target) => (
              <div key={target.title} className="card p-7">
                <h2 className="font-serif text-2xl font-bold text-forest-800">{target.title}</h2>
                <p className="mt-3 text-[14px] leading-relaxed text-forest-600">{target.body}</p>
                <ul className="mt-4 grid grid-cols-2 gap-2">
                  {target.points.map((point) => (
                    <li key={point} className="flex items-start gap-1.5 text-[12px] text-forest-600">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-clay-400" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* 서비스 조합 선택 — 필요한 항목만 체크해 예상 견적과 함께 상담 신청 */}
        <section id="plan" className="scroll-mt-20 bg-cream-100/60 py-20">
          <div className="wrap">
            <p className="eyebrow">Build Your Plan</p>
            <h2 className="section-title mt-2">필요한 서비스만 골라 맡기세요</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
              위탁 운영·마케팅·청소·집수리·원격 CCTV 중 지금 필요한 것만 체크하시면 예상 견적이 바로 나옵니다. 그 구성 그대로 상담을
              신청하시면 현장 확인 뒤 확정해 드립니다.
            </p>
            <ServiceBuilder />
          </div>
        </section>

        {/* 서비스 표 */}
        <section id="services" className="scroll-mt-20 py-20">
          <div className="wrap">
            <p className="eyebrow">Services</p>
            <h2 className="section-title mt-2">맡길 수 있는 일</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
              필요한 서비스만 골라 맡기실 수 있습니다. 아래 요금은 예시 기준이고, 숙소 규모·객실 수·거리에
              따라 조정합니다.
            </p>

            <div className="mt-8 hidden overflow-x-auto rounded-3xl border border-cream-200 bg-white shadow-card md:block">
              <table className="w-full min-w-[760px] text-left text-[13px]">
                <thead className="bg-forest-800 text-[12px] text-cream-100">
                  <tr>
                    <th className="px-5 py-4 font-semibold">서비스</th>
                    <th className="px-5 py-4 font-semibold">펜션 사업자</th>
                    <th className="px-5 py-4 font-semibold">개인 주택 · 세컨하우스</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {SERVICES.map((service) => (
                    <tr key={service.name} className="align-top">
                      <td className="px-5 py-4">
                        <span className="block font-semibold text-forest-800">{service.name}</span>
                        <span className="mt-1 block text-[12px] leading-relaxed text-forest-500">{service.desc}</span>
                      </td>
                      <td className="px-5 py-4 text-forest-700">{service.pension}</td>
                      <td className="px-5 py-4 text-forest-700">{service.house}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 모바일: 같은 내용을 카드 한 장씩 (3번째 열이 잘리지 않게) */}
            <div className="mt-8 space-y-3 md:hidden">
              {SERVICES.map((service) => (
                <article key={service.name} className="rounded-3xl border border-cream-200 bg-white p-5 shadow-card">
                  <h3 className="text-[15px] font-semibold text-forest-800">{service.name}</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-forest-500">{service.desc}</p>
                  <dl className="mt-3 space-y-1.5 text-[13px]">
                    <div className="flex justify-between gap-3 rounded-xl bg-cream-50 px-3 py-2">
                      <dt className="shrink-0 text-forest-500">펜션</dt>
                      <dd className="text-right font-medium text-forest-800">{service.pension}</dd>
                    </div>
                    <div className="flex justify-between gap-3 rounded-xl bg-cream-50 px-3 py-2">
                      <dt className="shrink-0 text-forest-500">집·세컨</dt>
                      <dd className="text-right font-medium text-forest-800">{service.house}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-forest-400">
              * 부가세·재료비 등은 별도이며, 계약서에 정산 기준을 명시합니다. 매출 연동 수수료는 풀 위탁
              25~30%, 부분 위탁 12~15%를 기본으로 현장 조건에 맞춰 정합니다.
            </p>
          </div>
        </section>

        {/* 위탁 수수료율 */}
        <section id="commission" className="scroll-mt-20 py-20">
          <div className="wrap">
            <p className="eyebrow">Commission</p>
            <h2 className="section-title mt-2">위탁 수수료율</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
              맡기는 범위에 따라 수수료율이 달라집니다. 아래가 기본 기준이고, 숙소 규모·객실 수·비품 포함
              여부에 따라 계약할 때 조정합니다.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {COMMISSION.map((item) => (
                <div key={item.title} className="card p-6">
                  <h3 className="font-serif text-lg font-bold text-forest-800">{item.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-forest-500">{item.scope}</p>
                  <p className="mt-4 font-serif text-2xl text-clay-600">{item.rate}</p>
                  <p className="mt-2 text-[12px] leading-relaxed text-forest-400">{item.note}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-forest-400">
              * 매출은 실제 결제된 숙박 요금 기준입니다. 정산 주기와 기준(부가세 포함 여부)은 계약서에
              같이 적습니다.
            </p>

            <div className="mt-8 rounded-3xl border border-cream-200 bg-white p-6 shadow-card sm:p-7">
              <h3 className="font-serif text-xl font-bold text-forest-800">정산은 이렇게 계산합니다</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-forest-500">
                1박 15만 원 숙소를 8박 운영했을 때를 예로 들었습니다(요금은 예시). 매달 같은 방식으로 정산 내역을
                보내 드립니다.
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {SETTLEMENT_EXAMPLES.map((example) => (
                  <div key={example.title} className="rounded-2xl border border-cream-200 bg-cream-50/60 p-5">
                    <p className="text-[13px] font-semibold text-forest-800">{example.title}</p>
                    <p className="mt-0.5 text-[11px] text-clay-600">{example.rate}</p>
                    <dl className="mt-3 space-y-1.5 text-[13px]">
                      {example.rows.map((row, index) => (
                        <div
                          key={row.label}
                          className={`flex justify-between gap-3 ${
                            index === example.rows.length - 1
                              ? "mt-2 border-t border-cream-300 pt-2 font-semibold text-forest-900"
                              : "text-forest-600"
                          }`}
                        >
                          <dt>{row.label}</dt>
                          <dd>{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[12px] leading-relaxed text-forest-400">
                * 수수료율은 숙소 규모·비품 포함 여부에 따라 25~30%(풀) · 12~15%(부분) 안에서 계약할 때 정합니다.
                청소·정비를 따로 맡기면 건별 단가가 별도로 붙습니다.
              </p>
            </div>
          </div>
        </section>

        {/* 청소 단가 */}
        <section id="cleaning" className="scroll-mt-20 bg-cream-100/60 py-20">
          <div className="wrap">
            <p className="eyebrow">Housekeeping</p>
            <h2 className="section-title mt-2">청소 · 입퇴실 정비 단가</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
              캠핑 데크부터 독채 펜션까지 유형과 규모에 따라 단가가 다릅니다. 정기 계약하시면 건마다
              할인해 드립니다.
            </p>

            <div className="mt-8 hidden overflow-x-auto rounded-3xl border border-cream-200 bg-white shadow-card md:block">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <thead className="bg-forest-800 text-[12px] text-cream-100">
                  <tr>
                    <th className="px-5 py-4 font-semibold">유형</th>
                    <th className="px-5 py-4 font-semibold">단가</th>
                    <th className="px-5 py-4 font-semibold">비고</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {CLEANING.map((row) => (
                    <tr key={row.type} className="align-top">
                      <td className="px-5 py-4">
                        <span className="block font-semibold text-forest-800">{row.type}</span>
                        <span className="mt-1 block text-[12px] leading-relaxed text-forest-500">{row.detail}</span>
                      </td>
                      <td className="px-5 py-4 text-forest-700">{row.price}</td>
                      <td className="px-5 py-4 text-forest-500">{row.extra}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-8 space-y-3 md:hidden">
              {CLEANING.map((row) => (
                <article key={row.type} className="rounded-3xl border border-cream-200 bg-white p-5 shadow-card">
                  <h3 className="text-[15px] font-semibold text-forest-800">{row.type}</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-forest-500">{row.detail}</p>
                  <dl className="mt-3 space-y-1.5 text-[13px]">
                    <div className="flex justify-between gap-3 rounded-xl bg-cream-50 px-3 py-2">
                      <dt className="shrink-0 text-forest-500">단가</dt>
                      <dd className="text-right font-medium text-forest-800">{row.price}</dd>
                    </div>
                    <div className="flex justify-between gap-3 rounded-xl bg-cream-50 px-3 py-2">
                      <dt className="shrink-0 text-forest-500">비고</dt>
                      <dd className="text-right font-medium text-forest-800">{row.extra}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-forest-400">
              * 세탁·어메니티비는 단가에 포함된 기준이며, 현장 확인 후 확정합니다.
            </p>
          </div>
        </section>

        {/* 개인 집주인 4가지 */}
        <section className="py-20">
          <div className="wrap">
            <p className="eyebrow">For Home Owners</p>
            <h2 className="section-title mt-2">
              주말주택 · 세컨하우스 집주인이라면
              <br className="hidden sm:block" />
              이런 일을 맡길 수 있습니다
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-forest-600">
              담당자가 직접 가 보고, 고치고, 청소합니다. 전화 한 통이면 되는 일을
              멀리서 걱정하지 않으셔도 됩니다.
            </p>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {HOMEOWNER_SERVICES.map((service) => (
                <article key={service.no} className="card p-7">
                  <span className="font-serif text-sm text-clay-500">{service.no}</span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-forest-800">{service.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-forest-600">{service.body}</p>
                  <p className="mt-4 rounded-xl bg-cream-100 px-4 py-2.5 text-[12px] font-semibold text-forest-700">
                    {service.price}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 패키지 A~D */}
        <section className="bg-forest-800 py-20 text-cream-100">
          <div className="wrap">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-clay-300">Packages</p>
            <h2 className="mt-3 font-serif text-3xl leading-tight text-cream-50 sm:text-4xl">
              상황에 맞춰 고르는 네 가지 방식
            </h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-cream-100/80">
              펜션을 처음 시작하는 경우부터, 이미 운영 중인데 손을 줄이고 싶은 경우까지. 위탁 범위를
              네 가지로 나눠 제안합니다.
            </p>

            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PACKAGES.map((pack) => (
                <div key={pack.key} className="rounded-3xl border border-cream-100/15 bg-white/[0.06] p-6">
                  <span className="font-serif text-2xl text-clay-300">{pack.key}</span>
                  <h3 className="mt-2 font-serif text-lg font-bold text-cream-50">{pack.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-cream-100/75">{pack.body}</p>
                  <p className="mt-3 text-[12px] font-semibold text-clay-300">{pack.fee}</p>
                  <ul className="mt-4 space-y-1.5 text-[12px] text-cream-100/70">
                    {pack.items.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-clay-300" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 절차 */}
        <section className="py-20">
          <div className="wrap">
            <p className="eyebrow">Process</p>
            <h2 className="section-title mt-2">진행 순서</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step) => (
                <div key={step.step} className="rounded-3xl border border-cream-200 bg-white p-6">
                  <span className="font-serif text-sm text-clay-500">{step.step}</span>
                  <h3 className="mt-2 font-semibold text-forest-800">{step.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-forest-600">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 자주 묻는 질문 */}
        <section id="faq" className="scroll-mt-20 py-20">
          <div className="wrap">
            <p className="eyebrow">FAQ</p>
            <h2 className="section-title mt-2">맡기기 전에 많이 묻는 것</h2>
            <div className="mt-7 space-y-3">
              {FAQ.map((item) => (
                <details key={item.q} className="group rounded-2xl border border-cream-200 bg-white p-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold text-forest-800">
                    {item.q}
                    <span className="shrink-0 text-forest-400 transition group-open:rotate-45">＋</span>
                  </summary>
                  <p className="mt-3 text-[13px] leading-relaxed text-forest-600">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* SNS 마케팅 시나리오 예시 */}
        <section className="bg-cream-100/60 py-20">
          <div className="wrap">
            <MarketingScenarios baseUrl={siteUrl()} />
          </div>
        </section>

        {/* 상담 */}
        <section id="apply" className="scroll-mt-20 bg-cream-100/60 py-20">
          <div className="wrap grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <p className="eyebrow">Apply</p>
              <h2 className="section-title mt-2">파트너 상담 신청</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-forest-600">
                지금 운영 중인 숙소·주택 상황을 간단히 남겨 주세요. 가능한 서비스와 비용을 정리해
                연락드립니다. 상담과 현장 확인까지 무료이고, 상담 후 진행하지 않으셔도 됩니다.
              </p>
              <div className="mt-5 rounded-2xl border border-cream-200 bg-white p-5">
                <p className="text-[13px] font-semibold text-forest-800">문자로 먼저 안내하실 때</p>
                <p className="mt-1 text-[12px] leading-relaxed text-forest-500">
                  집주인에게 보낼 안내 문구입니다. 이름·지역만 바꿔 보내세요.
                </p>
                <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-cream-50 px-3.5 py-3 text-[12px] leading-relaxed text-forest-700">
                  {OWNER_MESSAGE}
                </pre>
                <CopyButton value={OWNER_MESSAGE} label="안내 문구 복사" className="mt-3" />
              </div>
              <div className="mt-6 rounded-2xl border border-cream-200 bg-white p-5 text-[13px] leading-relaxed text-forest-600">
                <p className="font-semibold text-forest-800">이미 계약한 파트너는</p>
                <p className="mt-1">파트너 로그인에서 이번 달 문의·매출·정산 내역을 확인하실 수 있습니다.</p>
                <Link href="/partner/login" className="mt-3 inline-block text-[13px] font-semibold text-forest-700 underline decoration-forest-300 underline-offset-4">
                  파트너 로그인 →
                </Link>
              </div>
              <p className="mt-4 text-[12px] leading-relaxed text-forest-400">
                운영 · 화음휴양펜션 | 제주특별자치도 서귀포시 남원읍 태위로894번길 36
              </p>
            </div>

            <PartnerInquiryForm />
          </div>
        </section>
      </main>

      <footer className="border-t border-cream-200 bg-cream-50 py-10">
        <div className="wrap flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-serif text-[15px] font-bold text-forest-800">남원읍 여행 · 파트너</p>
            <p className="mt-1 text-[12px] text-forest-500">운영 · 화음휴양펜션</p>
            <p className="mt-1 text-[12px] text-forest-400">표시된 요금은 예시이며 현장 확인 후 확정됩니다.</p>
          </div>
          <div className="flex gap-4 text-[12px] text-forest-500">
            <Link href="/" className="hover:text-forest-800">
              숙박 사이트
            </Link>
            <Link href="/partner/login" className="hover:text-forest-800">
              파트너 로그인
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
