"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app] 화면 표시 중 오류", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream-50 px-6 py-20">
      <div className="w-full max-w-lg text-center">
        <h1 className="font-serif text-3xl text-forest-900 sm:text-4xl">잠시 문제가 생겼습니다</h1>
        <p className="mt-4 text-[14px] leading-relaxed text-forest-600">
          화면을 불러오지 못했습니다. 다시 시도해 주세요. 계속 같은 화면이 나오면 숙소 보기로 돌아가 문의를 남겨 주시면
          담당자가 확인해 연락드립니다.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            다시 시도
          </button>
          <Link href="/#stay" className="btn-ghost">
            숙소 둘러보기
          </Link>
        </div>
      </div>
    </main>
  );
}
