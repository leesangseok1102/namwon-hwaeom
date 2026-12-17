import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { logoutAction } from "@/app/admin/actions";
import AdminNav from "@/components/admin/admin-nav";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col lg:flex-row">
      <aside className="border-b border-cream-200 bg-white/70 lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-5 py-4 lg:block lg:px-6 lg:py-7">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-cream-50">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M4 20V10.8L12 4l8 6.8V20h-5.4v-5.6H9.4V20H4Z" fill="currentColor" opacity="0.92" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block font-serif text-[15px] font-bold text-forest-800">남원읍 여행</span>
              <span className="block text-[10px] tracking-[0.16em] text-forest-400">OPERATIONS</span>
            </span>
          </Link>
          <Link href="/" target="_blank" rel="noreferrer" className="text-[12px] font-medium text-forest-500 hover:text-forest-800 lg:hidden">
            사이트 보기 ↗
          </Link>
        </div>

        <div className="px-3 pb-4 lg:px-4">
          <AdminNav />
        </div>

        <div className="hidden px-5 pb-8 lg:block">
          <div className="rounded-2xl bg-cream-100/80 p-4">
            <p className="text-[12px] font-semibold text-forest-700">운영자 모드</p>
            <p className="mt-1 text-[11px] leading-relaxed text-forest-400">
              문의 확인 → 연락 → 상태 변경 → 견적 입력 순서로 관리하시면 수익 탭에 바로 반영됩니다.
            </p>
          </div>
          <Link href="/" target="_blank" rel="noreferrer" className="mt-4 block text-[12px] font-medium text-forest-500 hover:text-forest-800">
            공개 사이트 보기 ↗
          </Link>
          <form action={logoutAction} className="mt-2">
            <button type="submit" className="text-[12px] font-medium text-forest-400 hover:text-clay-600">
              로그아웃
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-9">
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <form action={logoutAction}>
            <button type="submit" className="text-[12px] font-medium text-forest-400 hover:text-clay-600">
              로그아웃
            </button>
          </form>
          <Link href="/admin/inquiries" className="text-[12px] font-semibold text-forest-600">
            새 문의 확인 →
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
