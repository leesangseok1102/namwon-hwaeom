"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "대시보드", exact: true },
  { href: "/admin/inquiries", label: "예약·문의" },
  { href: "/admin/calendar", label: "통합 달력" },
  { href: "/admin/pensions", label: "숙소·요금" },
  { href: "/admin/partners", label: "파트너 상담" },
  { href: "/admin/revenue", label: "수익·수수료" },
  { href: "/admin/guide", label: "사용 안내" },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-1.5" aria-label="관리자 메뉴">
      {ITEMS.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition ${
              active
                ? "bg-forest-700 text-cream-50"
                : "text-forest-600 hover:bg-forest-50 hover:text-forest-800"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
