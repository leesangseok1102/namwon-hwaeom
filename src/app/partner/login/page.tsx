import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { partnerLoginAction } from "@/app/partner/actions";
import { isPartner } from "@/lib/partner-auth";

export const metadata: Metadata = {
  title: "파트너 로그인",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  invalid: "아이디 또는 비밀번호가 올바르지 않습니다.",
  locked: "로그인 시도가 너무 많습니다. 15분 후 다시 시도해 주세요.",
  server: "일시적인 오류로 로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
};

export default async function PartnerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isPartner()) redirect("/partner/portal");
  const params = await searchParams;
  const errorMessage = params.error ? ERRORS[params.error] ?? "로그인하지 못했습니다." : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream-50 px-5 py-12">
      <div className="w-full max-w-md">
        <Link href="/partner" className="flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-700 text-cream-50">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d="M4 20V10.8L12 4l8 6.8V20h-5.4v-5.6H9.4V20H4Z" fill="currentColor" opacity="0.92" />
            </svg>
          </span>
          <span className="font-serif text-lg font-bold text-forest-800">남원읍 여행 · 파트너</span>
        </Link>

        <div className="card mt-6 p-7 sm:p-8">
          <h1 className="font-serif text-2xl font-bold text-forest-800">파트너 로그인</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-forest-500">
            위탁·관리 계약을 맺은 펜션·주택 사장님 전용 화면입니다. 이번 달 문의와 정산 내역을 확인하실 수 있습니다.
          </p>

          <form action={partnerLoginAction} className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="username">
                아이디
              </label>
              <input id="username" name="username" className="field" defaultValue="partner" placeholder="partner" autoComplete="username" maxLength={60} required />
            </div>
            <div>
              <label className="label" htmlFor="password">
                비밀번호
              </label>
              <input id="password" name="password" type="password" className="field" inputMode="numeric" autoComplete="current-password" required />
            </div>

            {errorMessage && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
                {errorMessage}
              </p>
            )}

            <button type="submit" className="btn-primary w-full !py-3.5">
              로그인
            </button>
          </form>

          <p className="mt-5 text-[12px] leading-relaxed text-forest-400">
            한 번 로그인하면 30일 동안 유지됩니다. 아이디를 바꾸실 때만 입력하시면 됩니다.
          </p>
        </div>

        <p className="mt-6 flex items-center justify-center gap-4 text-[12px] text-forest-400">
          <Link href="/partner" className="hover:text-forest-700">
            ← 파트너 안내
          </Link>
          <Link href="/" className="hover:text-forest-700">
            숙박 사이트
          </Link>
        </p>
      </div>
    </main>
  );
}
