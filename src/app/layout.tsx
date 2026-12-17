import type { Metadata, Viewport } from "next";
import "./globals.css";
import ChannelTracker from "@/components/channel-tracker";
import { siteUrl } from "@/lib/ota";

const SITE_NAME = "남원읍 여행 · 화음휴양펜션";
const TITLE = "남원읍 여행 · 화음휴양펜션 — 제주 서귀포 남원읍 숙박";
const DESCRIPTION =
  "제주 서귀포시 남원읍 태흥리, 해안도로변 화음휴양펜션. 복층 객실과 바다·별이 보이는 지붕창, 개별 바비큐. 남원읍 숙소를 한곳에서 비교하고 숙박 문의를 남겨 주세요.";

export const metadata: Metadata = {
  // metadataBase가 있어야 og:url·og:image가 절대 주소로 나간다(카톡 미리보기 필수).
  metadataBase: new URL(siteUrl()),
  title: {
    default: TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  keywords: [
    "화음휴양펜션",
    "남원읍 펜션",
    "제주 남원읍 숙박",
    "태흥리 펜션",
    "서귀포 펜션",
    "올레길 숙소",
    "감귤 체험",
    "남원읍 여행",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    url: "/",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#1F3A2E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap"
        />
      </head>
      <body className="min-h-screen">
        <ChannelTracker />
        {children}
      </body>
    </html>
  );
}
