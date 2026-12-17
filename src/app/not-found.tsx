import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream-50 px-6 py-20">
      <div className="w-full max-w-lg text-center">
        <p className="font-serif text-[13px] tracking-[0.22em] text-clay-500">404</p>
        <h1 className="mt-3 font-serif text-3xl text-forest-900 sm:text-4xl">페이지를 찾을 수 없습니다</h1>
        <p className="mt-4 text-[14px] leading-relaxed text-forest-600">
          주소가 바뀌었거나 지금은 없는 페이지입니다. 아래에서 숙소를 다시 골라 보시거나, 원하시는 날짜를 남겨 주시면
          담당자가 확인해 연락드립니다.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/#stay" className="btn-primary">
            숙소 둘러보기
          </Link>
          <Link href="/#inquiry" className="btn-ghost">
            숙박 문의하기
          </Link>
        </div>
        <p className="mt-8 text-[12px] text-forest-400">
          남원읍 여행 · 제주 서귀포시 남원읍 ·{" "}
          <Link href="/" className="underline decoration-forest-300 underline-offset-4">
            홈으로
          </Link>
        </p>
      </div>
    </main>
  );
}
