-- ============================================================
-- 남원읍 여행 (Namwon Travel) — Supabase schema
-- 적용 방법: Supabase Dashboard → SQL Editor → 이 파일 전체 실행
-- 설계 원칙
--   * 모든 DB 접근은 서버(Vercel)에서 service_role 키로만 수행한다.
--   * anon/authenticated 역할에는 어떤 정책도 주지 않고 RLS로 전면 차단한다.
--     (service_role은 RLS를 우회하므로 서버 코드는 정상 동작)
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- updated_at 자동 갱신 ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- 펜션(숙소) ----------
create table if not exists public.pensions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  region text,
  address text,
  summary text,
  description text,
  amenities text[] not null default '{}',
  rooms jsonb not null default '[]'::jsonb,
  base_price integer,
  commission_rate numeric(5,2) not null default 30.00,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_flagship boolean not null default false,
  sort_order integer not null default 0,
  contact_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pensions_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  constraint pensions_commission_range check (commission_rate >= 0 and commission_rate <= 100),
  constraint pensions_base_price_positive check (base_price is null or base_price >= 0)
);

drop trigger if exists trg_pensions_updated_at on public.pensions;
create trigger trg_pensions_updated_at
  before update on public.pensions
  for each row execute function public.set_updated_at();

comment on column public.pensions.commission_rate is '위탁 수수료율(%). 풀 위탁 25~30%, 부분 위탁 12~15% 기준. 숙소별 계약 조건에 따라 조정';

-- ---------- 예약·숙박 문의 ----------
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  pension_id uuid references public.pensions (id) on delete set null,
  guest_name text not null,
  phone text not null,
  email text,
  check_in date,
  check_out date,
  guests integer,
  message text,
  channel text not null default 'direct',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referrer text,
  landing_path text,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  admin_memo text,
  reply_message text,
  replied_at timestamptz,
  quoted_amount integer,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint inquiries_guest_name_len check (char_length(guest_name) between 1 and 80),
  constraint reply_len check (reply_message is null or length(reply_message) <= 2000),
  constraint inquiries_quoted_amount_positive check (quoted_amount is null or quoted_amount >= 0),
  constraint inquiries_period_order check (check_in is null or check_out is null or check_out > check_in)
);

drop trigger if exists trg_inquiries_updated_at on public.inquiries;
create trigger trg_inquiries_updated_at
  before update on public.inquiries
  for each row execute function public.set_updated_at();

create index if not exists idx_inquiries_created_at on public.inquiries (created_at desc);
create index if not exists idx_inquiries_status on public.inquiries (status);
create index if not exists idx_inquiries_channel on public.inquiries (channel);
create index if not exists idx_inquiries_pension on public.inquiries (pension_id);
create index if not exists idx_inquiries_ip_hash on public.inquiries (ip_hash, created_at desc);

-- ---------- 방문 로그 (SNS 유입 추적) ----------
create table if not exists public.visits (
  id bigserial primary key,
  path text,
  channel text not null default 'direct',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referrer text,
  session_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_visits_created_at on public.visits (created_at desc);
create index if not exists idx_visits_channel on public.visits (channel);

-- ---------- 관리자 로그인 시도 (무차별 대입 방지) ----------
create table if not exists public.admin_login_attempts (
  id bigserial primary key,
  ip text not null,
  success boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_login_attempts_ip on public.admin_login_attempts (ip, created_at desc);

-- ---------- RLS: 공개 역할 전면 차단 ----------
alter table public.pensions enable row level security;
alter table public.inquiries enable row level security;
alter table public.visits enable row level security;
alter table public.admin_login_attempts enable row level security;

revoke all on public.pensions from anon, authenticated;
revoke all on public.inquiries from anon, authenticated;
revoke all on public.visits from anon, authenticated;
revoke all on public.admin_login_attempts from anon, authenticated;
revoke all on sequence public.visits_id_seq from anon, authenticated;
revoke all on sequence public.admin_login_attempts_id_seq from anon, authenticated;

-- ---------- 시드 데이터: 화음휴양펜션 (1호점) ----------
insert into public.pensions
  (slug, name, region, address, summary, description, amenities, rooms, base_price, commission_rate, status, is_flagship, sort_order, contact_phone)
values (
  'hwaeum',
  '화음휴양펜션 (1호점)',
  '제주특별자치도 서귀포시 남원읍',
  '제주특별자치도 서귀포시 남원읍 태위로894번길 36',
  '해안도로변, 복층 A·E동은 지붕창으로 바다와 밤하늘의 별을 봅니다. 태흥리 감귤밭 사이 휴양펜션.',
  E'화음휴양펜션은 제주 서귀포시 남원읍 태흥리, 해안도로변에 2013년부터 자리한 휴양펜션입니다. 객실 5실(13평형·18평형, 복층 A·E동), 개별 바비큐를 갖추고 있으며 걸어서 태흥리 해안과 올레길에 닿습니다.\n\n복층 A·E동은 지붕창으로 바다 전경과 밤하늘의 별을 방 안에서 볼 수 있습니다. 차로 십 분 안쪽에 위미동백수목원·남원큰엉해안경승지가 있습니다.\n\n객실 구성과 요금은 시기·인원에 따라 달라집니다. 문의를 남겨 주시면 확인 후 안내드립니다.',
  array['개별 바비큐', '주차', '복층 지붕창(바다·별 전망)', '취사 가능', '와이파이', '올레길·해안 도보'],
  '[{"name":"13평형","capacity":"2~3인","note":"상담 후 안내"},{"name":"18평형","capacity":"4인","note":"상담 후 안내"},{"name":"복층 A·E동","capacity":"4인","note":"지붕창 바다·별 전망 · 상담 후 안내"}]'::jsonb,
  null,
  30.00,
  'published',
  true,
  0,
  '064-764-7004'
)
on conflict (slug) do nothing;
