import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import InquiryLookup from "@/components/inquiry-lookup";

export const metadata: Metadata = {
  title: "문의 확인 · 남원읍 여행",
  description: "접수번호와 연락처 뒷자리로 남긴 문의와 담당자 답변을 확인하고, 답변을 소리로 들을 수 있습니다.",
  robots: { index: false, follow: false },
};

export default async function InquiryLookupPage({
  searchParams,
}: {
  searchParams: Promise<{ receipt?: string }>;
}) {
  const params = await searchParams;

  return (
    <>
      <SiteHeader />
      <main className="wrap py-12 sm:py-16">
        <header className="max-w-xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-clay-500">My inquiry</p>
          <h1 className="mt-2 font-serif text-3xl text-forest-900 sm:text-4xl">문의 확인</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-forest-600">
            문의를 남길 때 나온 <strong className="font-semibold text-forest-800">접수번호 8자리</strong>와 연락처{" "}
            <strong className="font-semibold text-forest-800">뒷 4자리</strong>를 넣으면, 남긴 문의와 담당자 답변을 볼 수
            있습니다. 답변은 🔊 버튼으로 소리로도 들을 수 있습니다.
          </p>
        </header>

        <div className="mt-8 max-w-xl">
          <InquiryLookup defaultReceipt={params.receipt ?? ""} />
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4 text-[13px] text-forest-500">
          <Link href="/#inquiry" className="font-semibold text-forest-700 hover:underline">
            새 문의 남기기 →
          </Link>
          <Link href="/" className="hover:text-forest-800">
            홈으로
          </Link>
        </div>

        <p className="mt-8 max-w-xl rounded-2xl border border-cream-200 bg-cream-50 px-5 py-4 text-[12px] leading-relaxed text-forest-500">
          다른 사람의 문의는 접수번호와 연락처가 맞아야만 열립니다. 접수번호를 잊으셨다면 문의할 때 적은 이름·연락처로
          담당자에게 다시 여쭤 주세요.
        </p>
      </main>
    </>
  );
}
