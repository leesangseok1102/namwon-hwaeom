import Link from "next/link";
import { redirect } from "next/navigation";
import { isPartner, getPartnerSession } from "@/lib/partner-auth";
import { partnerLogoutAction } from "@/app/partner/actions";

export const dynamic = "force-dynamic";

export default async function PartnerPortalLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPartner())) redirect("/partner/login");
  const session = await getPartnerSession();

  return (
    <div className="min-h-screen bg-[#F7F4EE]">
      <header className="border-b border-cream-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/partner" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-cream-50">
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                  <path d="M4 20V10.8L12 4l8 6.8V20h-5.4v-5.6H9.4V20H4Z" fill="currentColor" opacity="0.92" />
                </svg>
              </span>
              <span className="leading-tight">
                <span className="block font-serif text-[15px] font-bold text-forest-800">남원읍 여행</span>
                <span className="block text-[10px] tracking-[0.16em] text-forest-400">PARTNER PORTAL</span>
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-4 text-[12px]">
            <span className="hidden text-forest-400 sm:block">{session?.u ?? "partner"} 님</span>
            <Link href="/partner" className="font-medium text-forest-600 hover:text-forest-900">
              파트너 안내
            </Link>
            <form action={partnerLogoutAction}>
              <button type="submit" className="font-medium text-forest-400 hover:text-clay-600">
                로그아웃
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">{children}</main>
    </div>
  );
}
