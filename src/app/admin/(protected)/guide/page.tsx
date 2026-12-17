import type { Metadata } from "next";
import Link from "next/link";
import GuideTabs from "@/components/admin/guide-tabs";
import MarketingScenarios from "@/components/marketing-scenarios";
import { STATUS_UPDATED_AT } from "@/content/service-status";
import { siteUrl } from "@/lib/ota";

export const metadata: Metadata = {
  title: "업데이트 공지 · 사용 안내",
  robots: { index: false, follow: false },
};

export default function AdminGuidePage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">Guide</p>
        <h1 className="mt-1.5 font-serif text-2xl text-forest-900 sm:text-3xl">업데이트 공지 · 사용 안내</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-forest-500">
          이번에 무엇이 바뀌었고, 지금 어떤 기능이 되며, 어떻게 쓰는지 한 화면에 모았습니다. 마지막 정리 {STATUS_UPDATED_AT}.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/calendar"
          className="rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-[12px] font-semibold text-forest-600 hover:bg-cream-100"
        >
          통합 달력 열기 →
        </Link>
        <Link
          href="/admin/pensions"
          className="rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-[12px] font-semibold text-forest-600 hover:bg-cream-100"
        >
          숙소·요금 열기 →
        </Link>
        <Link
          href="/partner"
          target="_blank"
          rel="noreferrer"
          className="rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-[12px] font-semibold text-forest-600 hover:bg-cream-100"
        >
          파트너 안내 페이지 보기 ↗
        </Link>
      </div>

      <GuideTabs />

      <div className="rounded-2xl border border-cream-200 bg-cream-50 px-5 py-4 text-[12px] leading-relaxed text-forest-600">
        <strong className="font-semibold text-forest-800">숙소 사진</strong>은 지금 공개 자료를 쓴 참고 이미지입니다(사진마다 ‘참고
        이미지 · 정식 오픈 시 실사 교체’ 표시). 실제 촬영본이 나오면 사진 폴더(`public/images/stays`)의 파일만 같은 이름으로
        바꾸면 홈·숙소 상세·파트너 화면에 함께 반영됩니다. 사진 출처와 사용 조건은 그 폴더의 출처표에 정리해 두었습니다.
      </div>

      <MarketingScenarios baseUrl={siteUrl()} compact />
    </div>
  );
}
