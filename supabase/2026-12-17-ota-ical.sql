-- ============================================================
-- 남원읍 여행 — 2026-12-17 OTA(에어비앤비·네이버 예약) 연동
--  1) units: 에어비앤비 iCal URL · 기타 iCal URL · 네이버 예약 URL · 동기화 상태
--  2) pensions: 숙소 공통 네이버 예약 URL
--  3) external_blocks: 외부 iCal 예약 · 네이버 예약 · 관리자 날짜 차단
-- 적용: Supabase SQL Editor에서 이 파일 전체 실행 (여러 번 실행해도 안전)
-- ============================================================

-- ---------- 1) 객실·사이트(Unit)별 OTA 연동 설정 ----------
alter table public.units
  add column if not exists airbnb_ical_url text,
  add column if not exists other_ical_url text,
  add column if not exists naver_booking_url text,
  add column if not exists ical_synced_at timestamptz,
  add column if not exists ical_sync_result text;

comment on column public.units.airbnb_ical_url is '에어비앤비 호스트 달력 iCal 내보내기 URL (에어비앤비 → 가져오기)';
comment on column public.units.other_ical_url is '그 외 OTA(야놀자·네이버 등) iCal URL';
comment on column public.units.naver_booking_url is '네이버 예약 페이지 URL (이 옵션 전용 · 비우면 숙소 공통 URL 사용)';
comment on column public.units.ical_synced_at is '마지막 외부 iCal 동기화 시각';
comment on column public.units.ical_sync_result is '마지막 외부 iCal 동기화 결과 요약';

-- ---------- 2) 숙소 공통 네이버 예약 URL ----------
alter table public.pensions
  add column if not exists naver_booking_url text;

comment on column public.pensions.naver_booking_url is '네이버 예약 페이지 URL (숙소 공통 · 옵션별 URL이 있으면 옵션 우선)';

-- ---------- 3) 외부 예약 · 날짜 차단 ----------
create table if not exists public.external_blocks (
  id uuid primary key default gen_random_uuid(),
  pension_id uuid not null references public.pensions (id) on delete cascade,
  unit_id uuid not null references public.units (id) on delete cascade,
  source text not null default 'airbnb' check (source in ('airbnb', 'other', 'naver', 'block')),
  external_uid text not null,
  summary text,
  guest_name text,
  phone text,
  check_in date not null,
  check_out date not null,
  guests integer,
  amount integer,
  memo text,
  status text not null default 'active' check (status in ('active', 'cancelled')),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint external_blocks_amount_positive check (amount is null or amount >= 0),
  constraint external_blocks_period_order check (check_out > check_in)
);

comment on table public.external_blocks is '에어비앤비 iCal 동기화 예약 · 네이버 예약 · 관리자 날짜 차단';
comment on column public.external_blocks.source is 'airbnb(iCal 동기화) | other(기타 iCal) | naver(네이버 예약) | block(관리자 직접 차단)';
comment on column public.external_blocks.external_uid is 'iCal UID 또는 네이버 예약/차단 고유 키 (중복 방지)';

create unique index if not exists uq_external_blocks_uid on public.external_blocks (unit_id, source, external_uid);
create index if not exists idx_external_blocks_unit_dates on public.external_blocks (unit_id, check_in, check_out);
create index if not exists idx_external_blocks_pension on public.external_blocks (pension_id, check_in);

drop trigger if exists trg_external_blocks_updated_at on public.external_blocks;
create trigger trg_external_blocks_updated_at
  before update on public.external_blocks
  for each row execute function public.set_updated_at();

alter table public.external_blocks enable row level security;
revoke all on public.external_blocks from anon, authenticated;
