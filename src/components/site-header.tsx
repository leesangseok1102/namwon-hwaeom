"use client";

import { useState } from "react";
import Link from "next/link";

const NAV = [
  { href: "/#course", label: "코스" },
  { href: "/#stay", label: "숙소" },
  { href: "/#places", label: "장소·먹거리" },
  { href: "/#inquiry", label: "예약 문의" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-cream-200/80 bg-cream-50/90 backdrop-blur-md">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-cream-50">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path
                d="M4 20V10.8L12 4l8 6.8V20h-5.4v-5.6H9.4V20H4Z"
                fill="currentColor"
                opacity="0.92"
              />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block font-serif text-[17px] font-bold tracking-tight text-forest-800">
              남원읍 여행
            </span>
            <span className="block text-[10px] font-medium tracking-[0.18em] text-forest-500">
              JEJU · NAMWONEUP
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="주요 메뉴">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-forest-600 transition hover:text-forest-900"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/#inquiry" className="btn-primary !px-5 !py-2.5">
            코스 문의
          </Link>
        </nav>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-cream-300 text-forest-700 md:hidden"
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      {open && (
        <div className="border-t border-cream-200 bg-cream-50 md:hidden">
          <div className="wrap flex flex-col py-3">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-3 text-[15px] font-medium text-forest-700"
              >
                {item.label}
              </Link>
            ))}
            <Link href="/#inquiry" onClick={() => setOpen(false)} className="btn-primary mt-2 mb-3">
              코스 문의하기
            </Link>
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="mb-2 border-t border-cream-200 pt-3 text-[12px] text-forest-400"
            >
              관리자
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
