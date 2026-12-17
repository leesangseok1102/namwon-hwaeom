# 남원읍 여행 · 화음휴양펜션 (Namwon Hwaeom Pension)

제주 서귀포시 남원읍 태흥리 「화음휴양펜션」을 1호점으로, 남원읍 숙박·위탁을 안내하고, 펜션 위탁 운영(예약·홍보·시설/수익 관리)을
데모로 보여 주는 공개 웹사이트입니다. Next.js(App Router) + TypeScript + Tailwind CSS,
데이터는 Supabase(무료 티어), 배포는 Vercel(Hobby) 기준입니다.

## 구성

| 경로 | 설명 |
| --- | --- |
| `/` | 공개 랜딩: 숙소 유형 필터, 숙소·객실 옵션 안내, 숙박 문의 |
| `/pensions/[slug]` | 숙소 상세: 옵션별 가격과 옵션 지정 문의 |
| `/partner` | 파트너 안내: 펜션 사업자·개인 주택 집주인 대상 서비스와 요금 |
| `/partner/login` · `/partner/portal` | 파트너 전용 로그인·포털(위탁 현황·정산) |
| `/admin/login` | 운영자 로그인 |
| `/admin` | 대시보드(문의 현황·채널별 유입) |
| `/admin/inquiries` | 예약·문의 목록, 상태 변경, 견적·메모 |
| `/admin/calendar` | **통합 예약 달력**: 자체·에어비앤비(iCal)·네이버 예약·날짜 차단, iCal 동기화, 네이버 알림 붙여넣기 등록 |
| `/admin/pensions` | 숙소 등록·수정 + 객실·사이트 옵션별 가격·OTA 연동(iCal·네이버 URL) 관리 |
| `/admin/partners` | 파트너 상담 접수 관리 |
| `/admin/revenue` | 숙소별 매출·위탁 수수료 요약, 수수료율 관리 |
| `/admin/guide` | **업데이트 공지·사용 안내**: 최신 업데이트, 관리자·파트너 사용법(에어비앤비/네이버 연동 순서), 운영 주의사항, 인쇄용 1장 |
| `/inquiry` | **문의 확인**: 접수번호 8자리 + 연락처 뒷 4자리로 내 문의·담당자 답변 조회(다른 사람 문의는 열리지 않음), 🔊 답변 듣기 |

## 숙소 구조

- `pensions`: 숙소(Property). `stay_type`(체험숙박/펜션·독채/캠핑·글램핑/민박), `stage`(운영 중/오픈 준비 중/시범 데모).
- `units`: 숙소 아래 객실·독채·캠핑 사이트·글램핑 등 **개별 판매 단위와 가격**(`base_price`, `weekend_price`).
  소비자 화면과 문의 폼은 이 옵션 단위로 가격을 보여 주고, 문의에는 선택한 옵션 이름·가격이 함께 저장됩니다.
- 시드에는 화음휴양펜션(1호점, 객실 5실)과 제휴 2호점(태흥 바다뷰)·3호점(위미 감귤밭 독채) 시범 데모가 들어 있습니다.

## OTA 연동 (에어비앤비 · 네이버 예약)

- **에어비앤비 iCal 양방향**
  - 가져오기: `/admin/pensions` 옵션에 에어비앤비 호스트 달력의 iCal 주소를 저장 → `/admin/calendar`의 **전체 동기화** 또는 옵션별 **지금 동기화** 버튼(`POST /api/sync-ical`)으로 외부 예약·차단 날짜를 `external_blocks`에 반영(중복 방지, 사라진 일정은 자동 취소).
  - 내보내기: `GET /api/ical/{unitId}` — 자체 확정 예약·네이버 예약·관리자 차단 날짜를 RFC 5545 VCALENDAR로 반환. 에어비앤비 호스트 → 캘린더 → ‘다른 캘린더 가져오기’에 이 URL을 붙여넣는다.
- **네이버 예약**
  - 숙소·옵션에 `naver_booking_url`을 저장하면 소비자 화면 버튼에 `?utm_source=naver_booking&utm_medium=ota&utm_campaign=stay`가 붙는다.
  - `/admin/calendar`에서 네이버 예약 확정 알림 본문을 붙여넣으면 예약자·체크인/아웃·인원·금액을 추출해 등록하거나, 직접 등록·날짜 차단을 추가할 수 있다.
- 소비자 예약 달력(`/` 문의 폼)과 숙소 상세는 자체 예약 + 에어비앤비 + 네이버 + 차단 날짜를 **마감**으로 표시하고, `POST /api/inquiries`도 마감 날짜와 겹치면 409로 거절한다.
- `/admin/revenue`는 채널별(자체 / 에어비앤비 / 네이버 / 기타 외부) 건수·매출·수수료를 집계한다.

## SNS 유입 추적

공유 링크에 파라미터를 붙이면 방문과 문의에 채널이 함께 저장됩니다.

- `https://<도메인>/?utm_source=youtube`
- `https://<도메인>/?utm_source=instagram&utm_campaign=겨울`
- `https://<도메인>/?from=tiktok`, `/?from=threads`

지원 별칭: youtube/yt, instagram/insta/ig, tiktok, threads, naver, kakao, google 등.
파라미터가 없으면 리퍼러로 추정하고, 그것도 없으면 `direct`로 기록합니다.

## 환경변수

| 이름 | 설명 |
| --- | --- |
| `SUPABASE_URL` | Supabase 프로젝트 URL (`https://xxxx.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role 키 (서버 전용, 절대 공개 금지) |
| `ADMIN_USERNAME` | 관리자 아이디 (기본 `admin`) |
| `ADMIN_PASSWORD_HASH` | `scrypt$<saltHex>$<hashHex>` 형식의 비밀번호 해시 (비우면 코드 기본값 = 비밀번호 `12345`) |
| `ADMIN_SESSION_SECRET` | 세션 쿠키 서명 키 (32자 이상 랜덤) |
| `PARTNER_USERNAME` | 파트너 포털 아이디 (기본 `partner`) |
| `PARTNER_PASSWORD_HASH` | 파트너 비밀번호 해시 (같은 형식, 비우면 기본값 `12345`) |
| `PARTNER_SESSION_SECRET` | 파트너 세션 서명 키 (비우면 `ADMIN_SESSION_SECRET` 사용) |
| `NEXT_PUBLIC_SITE_URL` | (선택) iCal 내보내기 주소의 도메인. 비우면 `https://namwon-hwaeom.vercel.app` |
| `SYNC_API_SECRET` | (선택) `POST /api/sync-ical`을 `x-sync-secret` 헤더로 호출할 때 쓸 비밀값 |

비밀번호 해시 생성:

```bash
node scripts/hash-password.mjs "사용할-비밀번호"
```

## 데이터베이스

`supabase/schema.sql` 실행 후 `supabase/2026-12-16-expansion.sql`, `supabase/2026-12-16-commission-rates.sql`,
`supabase/2026-12-17-ota-ical.sql`, `supabase/2026-12-17-voice-reply.sql` 순서로 실행합니다. 테이블·인덱스·트리거와
RLS(공개 역할 전면 차단)가 함께 적용되고, 숙소·옵션 시드가 들어갑니다. 네 파일(합쳐 다섯) 모두 여러 번 실행해도 안전합니다.

### 위탁 수수료율 기준

| 구분 | 기준 |
| --- | --- |
| 전체(풀) 위탁 (예약·응대·청소·현장관리) | 매출 **25~30%** |
| 부분 위탁 (예약·CS·채널관리만) | 매출 **12~15%** |
| SNS·예약 마케팅 대행 | 월 **25만 원~** 또는 매출 **8~12%** |
| 세컨하우스 빈 기간 대리운영 | 매출 **25~30%** |

`pensions.commission_rate` 기본값은 30.00(풀 위탁 상한)이고, 화음휴양펜션을 포함한 외부 소유 위탁 숙소는 30%로
시드되어 있습니다. 부분 위탁 계약은 15%로 관리자 화면에서 조정합니다. 청소·정비 단가와 긴급 점검 단가는
`/partner` 화면의 표를 기준으로 합니다.

## 파트너 서비스 조합 · 원격 CCTV 견적 (2026-12-17)

- `/partner`의 **‘필요한 서비스만 골라 맡기세요’**에서 위탁 운영(전체·부분)·마케팅·객실 청소·집수리·긴급점검·
  스마트폰 원격 CCTV를 체크하면 예상 견적이 옆에 정리되고, ‘이 구성으로 상담 신청’을 누르면 아래 상담 폼의
  서비스 체크박스와 요청사항이 자동으로 채워집니다(같은 화면 안에서만 쓰는 `src/lib/partner-plan.ts` 저장소).
- CCTV는 진솔루션 기준 견적입니다(VAT 별도, 기본 A/S 3년, 견적 유효 5일). 패키지는 4채널 SD형 849,900원 ·
  4채널 기본 999,900원 · 8채널 1,649,700원 · 16채널 약 295~305만 원이고, 간편 견적 계산기가 실내(C440)·
  실외(C340)·회전(C540) 대수와 저장 방식(HDD·MicroSD)으로 공급가·부가세·합계를 계산합니다.
  단가와 산출 로직은 `src/lib/cctv.ts`, 화면은 `src/components/cctv-quote.tsx`·`service-builder.tsx`.
  상담 접수 서비스 값에 `partial`(부분 위탁)·`cctv`(원격 CCTV)를 추가했습니다(`src/app/api/partner-inquiries/route.ts`).
- CCTV는 파트너 화면에만 두고 숙박 고객 홈(`/`)에는 노출하지 않습니다.

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run dev                  # http://localhost:3000
npm run build                # 배포 전 빌드 검증
```

## 음성 문의 · 답변 듣기 (2026-12-17)

- **말로 문의하기(🎤)**: 숙박 문의(`/` · `/pensions/[slug]`에서 이어짐)와 파트너 상담(`/partner`)의 요청사항 칸에
  브라우저 표준 `SpeechRecognition`/`webkitSpeechRecognition`(`lang: ko-KR`) 버튼을 붙였습니다. 인식된 말은 기존 글 뒤에
  이어 붙고, 녹음 중에는 ‘듣고 있어요… 다시 누르면 멈춥니다’, 미지원(카톡·네이버 등 인앱 브라우저)에서는 직접 입력 안내가 나옵니다.
  구성 요소는 `src/components/dictation-textarea.tsx`, 음성 공통 래퍼는 `src/lib/speech.ts`.
- **관리자 답변 멘트**: `/admin/inquiries` 문의마다 ‘답변 멘트’를 저장합니다(`inquiries.reply_message`, `replied_at`).
  답변 칸에도 🎤 말로 입력과 🔊, 답변 듣기(`speechSynthesis` · `ko-KR` 음성 · 재생/정지 토글)가 붙습니다.
  저장 동작은 서버 액션 `saveInquiryReply`(`src/app/admin/actions.ts`).
- **손님 확인**: 접수 화면의 ‘내 문의 확인하기’ → `/inquiry`에서 접수번호(UUID 앞 8자, `src/lib/inquiry.ts`)와
  연락처 뒷 4자리가 모두 맞을 때만 그 문의 한 건을 돌려줍니다(`POST /api/inquiry-lookup`). 이름은 가려서 보여 주고,
  답변이 있으면 글과 🔊 버튼으로 읽어 줍니다. 조회는 IP당 10분 12회로 제한합니다.
- **마이크 허용 헤더**: `next.config.ts`의 `Permissions-Policy`를 `microphone=(self)`로 바꿨습니다(그 전에는 `()`로 전면 차단).

## 캐시·공유 설정

- 홈(`/`)과 숙소 상세는 `revalidate = 300`(5분 캐시)로 동작합니다. 관리자 화면·문의 API는 `force-dynamic`이라 항상 최신입니다.
- 공유 미리보기 이미지는 `src/app/opengraph-image.png`(1200×630), 파비콘은 `src/app/icon.png`. 다시 만들려면 `python3 scripts/make-brand-assets.py`.
- `robots.ts`(관리자·파트너 경로 색인 제외), `sitemap.ts`, 한국어 `not-found.tsx`·`error.tsx`, 기본 보안 헤더 + CSP(`next.config.ts`).
- 사이트 기준 주소는 `NEXT_PUBLIC_SITE_URL` → 없으면 Vercel 프로덕션 도메인 → 마지막으로 `https://namwon-hwaeom.vercel.app`.

## 문서

- 운영자가 보는 사용법·업데이트 내역·주의사항은 **`/admin/guide`** 한 곳에 모았습니다(관리자 로그인 필요). 코드 위치는 `src/content/admin-guide.ts`.
- 기능별 가능/준비 중 상태는 `src/content/service-status.ts`에서 고칩니다(바꾼 뒤 `STATUS_UPDATED_AT` 갱신).

## 보안 메모
- DB 접근은 모두 서버 컴포넌트·서버 액션·라우트 핸들러에서 service_role 키로만 수행합니다.
  브라우저에는 Supabase 키가 전혀 내려가지 않습니다.
- 관리자 세션은 HMAC 서명된 httpOnly 쿠키(30일 유지)이며, 비밀번호는 scrypt 해시로만 보관합니다.
- 2026-12-17 대표님 지시로 관리자·파트너 기본 비밀번호를 `12345`로 단순화했습니다(폰에서 숫자만 입력).
  로그인 화면 아이디(`admin` / `partner`)는 미리 채워져 있고, 한 번 로그인하면 30일간 유지되어
  고객용 페이지(`/`) 하단·모바일 메뉴의 **관리자**를 누르면 바로 관리자 화면이 열립니다.
  보안을 강화하려면 `node scripts/hash-password.mjs "새비밀번호"`로 해시를 만들어
  Vercel 환경변수 `ADMIN_PASSWORD_HASH`·`PARTNER_PASSWORD_HASH`에 넣으면 됩니다.
- 로그인은 IP 기준 15분에 5회 실패 시 잠깁니다.
- 문의 폼은 허니팟 + IP 해시 기준 시간당 8건 제한으로 스팸을 줄입니다.
