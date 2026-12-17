-- ============================================================
-- 남원읍 여행 · 화음휴양펜션 — Supabase 적용본 (전용 스키마 `namwon`)
--
-- 무료 플랜의 '활성 프로젝트 2개' 한도 때문에 새 프로젝트를 만들지 못해,
-- 기존 프로젝트(bongmyeong-travel) 안에 전용 스키마 namwon을 만들어 데이터를 분리했다.
-- 앱은 supabase-js의 db.schema 옵션으로 이 스키마만 본다(src/lib/supabase.ts).
-- 적용: Supabase SQL Editor 또는 Management API(SQL)에서 이 파일 전체 실행(여러 번 실행해도 안전).
-- PostgREST 노출 스키마에 namwon이 포함되어 있어야 한다(Project Settings → API → Exposed schemas).
-- ============================================================

create schema if not exists namwon;

-- ===== schema.sql =====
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
create or replace function namwon.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- 펜션(숙소) ----------
create table if not exists namwon.pensions (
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

drop trigger if exists trg_pensions_updated_at on namwon.pensions;
create trigger trg_pensions_updated_at
  before update on namwon.pensions
  for each row execute function namwon.set_updated_at();

comment on column namwon.pensions.commission_rate is '위탁 수수료율(%). 풀 위탁 25~30%, 부분 위탁 12~15% 기준. 숙소별 계약 조건에 따라 조정';

-- ---------- 예약·숙박 문의 ----------
create table if not exists namwon.inquiries (
  id uuid primary key default gen_random_uuid(),
  pension_id uuid references namwon.pensions (id) on delete set null,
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

drop trigger if exists trg_inquiries_updated_at on namwon.inquiries;
create trigger trg_inquiries_updated_at
  before update on namwon.inquiries
  for each row execute function namwon.set_updated_at();

create index if not exists idx_inquiries_created_at on namwon.inquiries (created_at desc);
create index if not exists idx_inquiries_status on namwon.inquiries (status);
create index if not exists idx_inquiries_channel on namwon.inquiries (channel);
create index if not exists idx_inquiries_pension on namwon.inquiries (pension_id);
create index if not exists idx_inquiries_ip_hash on namwon.inquiries (ip_hash, created_at desc);

-- ---------- 방문 로그 (SNS 유입 추적) ----------
create table if not exists namwon.visits (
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

create index if not exists idx_visits_created_at on namwon.visits (created_at desc);
create index if not exists idx_visits_channel on namwon.visits (channel);

-- ---------- 관리자 로그인 시도 (무차별 대입 방지) ----------
create table if not exists namwon.admin_login_attempts (
  id bigserial primary key,
  ip text not null,
  success boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_login_attempts_ip on namwon.admin_login_attempts (ip, created_at desc);

-- ---------- RLS: 공개 역할 전면 차단 ----------
alter table namwon.pensions enable row level security;
alter table namwon.inquiries enable row level security;
alter table namwon.visits enable row level security;
alter table namwon.admin_login_attempts enable row level security;

revoke all on namwon.pensions from anon, authenticated;
revoke all on namwon.inquiries from anon, authenticated;
revoke all on namwon.visits from anon, authenticated;
revoke all on namwon.admin_login_attempts from anon, authenticated;
revoke all on sequence namwon.visits_id_seq from anon, authenticated;
revoke all on sequence namwon.admin_login_attempts_id_seq from anon, authenticated;

-- ---------- 시드 데이터: 화음휴양펜션 (1호점) ----------
insert into namwon.pensions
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

-- ===== 2026-12-16-expansion.sql =====
-- ============================================================
-- 남원읍 여행 — 2026-12-16 2차 확장
--  1) 숙소 유형(stay_type) · 운영 단계(stage) · 카드 메모(memo)
--  2) 객실·사이트(units) 다중 가격 옵션
--  3) 시범 데모 숙소·객실 시드
--  4) 파트너(펜션 사업자·주택 집주인) 상담 접수 테이블
-- 적용: Supabase SQL Editor에서 이 파일 전체 실행 (여러 번 실행해도 안전)
-- ============================================================

-- ---------- 1) 숙소 유형 · 운영 단계 ----------
alter table namwon.pensions
  add column if not exists stay_type text not null default 'pension',
  add column if not exists stage text not null default 'open',
  add column if not exists memo text;

comment on column namwon.pensions.stay_type is '숙소 유형: experience(체험숙박) | pension(펜션·독채) | camping(캠핑·글램핑) | guesthouse(민박)';
comment on column namwon.pensions.stage is '운영 단계: open(운영 중) | preparing(오픈 준비 중) | demo(시범 데모)';

-- ---------- 2) 객실·사이트(Unit) ----------
create table if not exists namwon.units (
  id uuid primary key default gen_random_uuid(),
  pension_id uuid not null references namwon.pensions (id) on delete cascade,
  name text not null,
  unit_type text not null default 'room',
  capacity text,
  base_price integer,
  weekend_price integer,
  description text,
  includes text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'hidden')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint units_price_positive check (
    (base_price is null or base_price >= 0) and (weekend_price is null or weekend_price >= 0)
  )
);

comment on table namwon.units is '숙소별 객실·캠핑 사이트 등 개별 판매 단위와 가격';
comment on column namwon.units.unit_type is 'room(객실) | house(독채) | site(캠핑 사이트) | deck(데크) | glamping(글램핑)';

drop trigger if exists trg_units_updated_at on namwon.units;
create trigger trg_units_updated_at
  before update on namwon.units
  for each row execute function namwon.set_updated_at();

create index if not exists idx_units_pension on namwon.units (pension_id, sort_order);

alter table namwon.units enable row level security;
revoke all on namwon.units from anon, authenticated;

-- ---------- 3) 문의에 선택 옵션 기록 ----------
alter table namwon.inquiries
  add column if not exists unit_id uuid references namwon.units (id) on delete set null,
  add column if not exists unit_name text,
  add column if not exists unit_price integer;

create index if not exists idx_inquiries_unit on namwon.inquiries (unit_id);

-- ---------- 4) 기본 숙소 정보 정리 ----------
update namwon.pensions
   set stay_type = 'pension',
       stage = 'open',
       memo = '해안도로변 · 객실 5실 · 복층 A·E동(지붕창 바다·별)'
 where slug = 'hwaeum';

-- 2호점·3호점은 운영 방식을 보여 주는 '시범 데모' 숙소다(실제 운영 정보 아님).
-- 요금은 남원읍 태흥리 인근 펜션 시세(2026-12 기준 객실 10~13만 원대)를 참고한 예시다.
insert into namwon.pensions
  (slug, name, region, address, summary, description, amenities, rooms, base_price, commission_rate, status, is_flagship, sort_order, stay_type, stage, memo)
values
  (
    'taeheung-sea',
    '태흥 바다뷰 펜션 (2호점 · 시범)',
    '제주특별자치도 서귀포시 남원읍',
    '제주특별자치도 서귀포시 남원읍 태흥리 일대',
    '바다가 보이는 데크와 마당이 있는 6객실 펜션. 위탁 운영으로 관리하는 제휴 2호점 시범.',
    E'남원읍 태흥리 해안도로 안쪽, 바다가 보이는 데크와 마당을 가진 소형 펜션을 제휴 2호점으로 소개하는 시범 구성입니다.\n\n예약·응대·청소·시설 점검을 남원읍 여행이 맡고, 사장님은 수익과 정산 내역을 관리자 화면에서 확인하는 구조입니다. 현재는 시범 데모로, 실제 운영 정보가 아닙니다.\n\n표시 요금은 인근 펜션 시세를 참고한 예시입니다.',
    array['객실 6실', '바다뷰 데크', '개별 바비큐', '주차', '취사 가능', '무료 와이파이'],
    '[{"name":"1F-A","capacity":"2~3인","note":"예시 100,000원~"},{"name":"2F-A","capacity":"2~3인","note":"예시 110,000원~"},{"name":"3F-B","capacity":"2~3인","note":"예시 120,000원~"}]'::jsonb,
    100000,
    30.00,
    'published',
    false,
    20,
    'pension',
    'demo',
    '시범 데모 · 실제 운영 정보 아님'
  ),
  (
    'wimi-orchard',
    '위미 감귤밭 독채 (3호점 · 시범)',
    '제주특별자치도 서귀포시 남원읍',
    '제주특별자치도 서귀포시 남원읍 위미리 일대',
    '감귤밭에 둘러싸인 독채 한 채. 한 팀만 머무는 조용한 하룻밤.',
    E'남원읍 위미리 감귤밭 사이의 독채를 제휴 3호점으로 소개하는 시범 구성입니다.\n\n한 팀만 머무는 구조로, 반려동물 동반과 바비큐를 협의로 안내합니다. 겨울에는 감귤 수확 철 풍경을 걸어서 볼 수 있습니다. 현재는 시범 데모로, 실제 운영 정보가 아닙니다.',
    array['독채 한 채', '감귤밭 산책', '개별 바비큐', '주차', '반려동물 협의', '취사 가능'],
    '[{"name":"감귤밭 독채 (한 팀)","capacity":"2~6인","note":"예시 140,000원~"}]'::jsonb,
    140000,
    30.00,
    'published',
    false,
    30,
    'pension',
    'demo',
    '시범 데모 · 실제 운영 정보 아님'
  )
on conflict (slug) do nothing;

-- ---------- 5) 객실·사이트 시드 ----------
insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, 'A동 · 18평 복층 (지붕창 바다전망)', 'room', '2~4인', null, null, '복층 구조에 지붕창이 있는 객실. 낮에는 바다, 밤에는 별이 보입니다.', array['지붕창', '복층', '주방', '화장실', '개별 바비큐'], 10
  from namwon.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = 'A동 · 18평 복층 (지붕창 바다전망)');

insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, 'E동 · 18평 복층 (지붕창 별전망)', 'room', '2~4인', null, null, '복층 A동과 같은 구조의 E동. 밤하늘 별이 잘 보이는 쪽입니다.', array['지붕창', '복층', '주방', '화장실', '개별 바비큐'], 20
  from namwon.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = 'E동 · 18평 복층 (지붕창 별전망)');

insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '18평형', 'room', '4인', null, null, '복층이 아닌 18평 단층 객실. 가족 단위에 맞습니다.', array['주방', '화장실', '개별 바비큐'], 30
  from namwon.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = '18평형');

insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '13평형', 'room', '2인', null, null, '둘이 머무르기 좋은 13평 객실. 짧은 여행에 맞습니다.', array['주방', '화장실', '개별 바비큐'], 40
  from namwon.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = '13평형');

insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '13평형 (온돌 겸용)', 'room', '2~3인', null, null, '아이와 함께 쓰기 좋은 온돌 겸용 13평 객실.', array['온돌', '주방', '화장실', '개별 바비큐'], 50
  from namwon.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = '13평형 (온돌 겸용)');

insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '1F-A (시범)', 'room', '2~3인', 100000, 120000, '시범 예시 요금입니다. 실제 운영 정보가 아닙니다.', array['주방', '화장실', '바비큐'], 10
  from namwon.pensions p
 where p.slug = 'taeheung-sea'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = '1F-A (시범)');

insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '2F-A (시범)', 'room', '2~3인', 110000, 130000, '시범 예시 요금입니다. 실제 운영 정보가 아닙니다.', array['주방', '화장실', '바다뷰'], 20
  from namwon.pensions p
 where p.slug = 'taeheung-sea'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = '2F-A (시범)');

insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '3F-B (시범)', 'room', '2~3인', 120000, 140000, '시범 예시 요금입니다. 실제 운영 정보가 아닙니다.', array['주방', '화장실', '바다뷰', '테라스'], 30
  from namwon.pensions p
 where p.slug = 'taeheung-sea'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = '3F-B (시범)');

insert into namwon.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '감귤밭 독채 (한 팀, 시범)', 'house', '2~6인', 140000, 170000, '시범 예시 요금입니다. 실제 운영 정보가 아닙니다.', array['주방', '화장실', '마당', '바비큐'], 10
  from namwon.pensions p
 where p.slug = 'wimi-orchard'
   and not exists (select 1 from namwon.units u where u.pension_id = p.id and u.name = '감귤밭 독채 (한 팀, 시범)');


-- ---------- 6) 파트너(위탁·제휴) 상담 접수 ----------
create table if not exists namwon.partner_inquiries (
  id uuid primary key default gen_random_uuid(),
  partner_type text not null default 'pension',
  business_name text,
  location text,
  rooms integer,
  contact_name text not null,
  phone text not null,
  email text,
  services text[] not null default '{}',
  message text,
  channel text not null default 'direct',
  status text not null default 'new' check (status in ('new', 'contacted', 'proposal', 'contracted', 'closed')),
  admin_memo text,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_partner_inquiries_updated_at on namwon.partner_inquiries;
create trigger trg_partner_inquiries_updated_at
  before update on namwon.partner_inquiries
  for each row execute function namwon.set_updated_at();

create index if not exists idx_partner_inquiries_created_at on namwon.partner_inquiries (created_at desc);
create index if not exists idx_partner_inquiries_status on namwon.partner_inquiries (status);

alter table namwon.partner_inquiries enable row level security;
revoke all on namwon.partner_inquiries from anon, authenticated;

-- ===== 2026-12-16-commission-rates.sql =====
-- ============================================================
-- 남원읍 여행 — 2026-12-16 위탁 수수료율 확정치 반영
-- 기준: 전체(풀) 위탁 매출 25~30% / 부분 위탁 매출 12~15%
--   * 외부 소유 숙소(위탁 운영): 30.00 (풀 위탁 상한, 비품·청소 포함)
--   * 마을 자체 숙소(직접 운영 + 본부 마케팅·예약): 25.00
--   * 부분 위탁(예약·CS·채널관리만) 계약 시: 15.00
-- 적용: Supabase SQL Editor에서 이 파일 전체 실행 (여러 번 실행해도 안전)
-- ============================================================

alter table namwon.pensions
  alter column commission_rate set default 30.00;

comment on column namwon.pensions.commission_rate is '위탁 수수료율(%). 풀 위탁 25~30%, 부분 위탁 12~15% 기준. 숙소별 계약 조건에 따라 조정';

-- 외부 소유·위탁 운영 숙소 (화음휴양펜션 포함)
update namwon.pensions
   set commission_rate = 30.00
 where slug in ('hwaeum', 'taeheung-sea', 'wimi-orchard');

-- 부분 위탁(예약·CS·채널관리만) 계약 시 15.00 예시
-- update namwon.pensions set commission_rate = 15.00 where slug = '...';

-- ===== 2026-12-17-ota-ical.sql =====
-- ============================================================
-- 남원읍 여행 — 2026-12-17 OTA(에어비앤비·네이버 예약) 연동
--  1) units: 에어비앤비 iCal URL · 기타 iCal URL · 네이버 예약 URL · 동기화 상태
--  2) pensions: 숙소 공통 네이버 예약 URL
--  3) external_blocks: 외부 iCal 예약 · 네이버 예약 · 관리자 날짜 차단
-- 적용: Supabase SQL Editor에서 이 파일 전체 실행 (여러 번 실행해도 안전)
-- ============================================================

-- ---------- 1) 객실·사이트(Unit)별 OTA 연동 설정 ----------
alter table namwon.units
  add column if not exists airbnb_ical_url text,
  add column if not exists other_ical_url text,
  add column if not exists naver_booking_url text,
  add column if not exists ical_synced_at timestamptz,
  add column if not exists ical_sync_result text;

comment on column namwon.units.airbnb_ical_url is '에어비앤비 호스트 달력 iCal 내보내기 URL (에어비앤비 → 가져오기)';
comment on column namwon.units.other_ical_url is '그 외 OTA(야놀자·네이버 등) iCal URL';
comment on column namwon.units.naver_booking_url is '네이버 예약 페이지 URL (이 옵션 전용 · 비우면 숙소 공통 URL 사용)';
comment on column namwon.units.ical_synced_at is '마지막 외부 iCal 동기화 시각';
comment on column namwon.units.ical_sync_result is '마지막 외부 iCal 동기화 결과 요약';

-- ---------- 2) 숙소 공통 네이버 예약 URL ----------
alter table namwon.pensions
  add column if not exists naver_booking_url text;

comment on column namwon.pensions.naver_booking_url is '네이버 예약 페이지 URL (숙소 공통 · 옵션별 URL이 있으면 옵션 우선)';

-- ---------- 3) 외부 예약 · 날짜 차단 ----------
create table if not exists namwon.external_blocks (
  id uuid primary key default gen_random_uuid(),
  pension_id uuid not null references namwon.pensions (id) on delete cascade,
  unit_id uuid not null references namwon.units (id) on delete cascade,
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

comment on table namwon.external_blocks is '에어비앤비 iCal 동기화 예약 · 네이버 예약 · 관리자 날짜 차단';
comment on column namwon.external_blocks.source is 'airbnb(iCal 동기화) | other(기타 iCal) | naver(네이버 예약) | block(관리자 직접 차단)';
comment on column namwon.external_blocks.external_uid is 'iCal UID 또는 네이버 예약/차단 고유 키 (중복 방지)';

create unique index if not exists uq_external_blocks_uid on namwon.external_blocks (unit_id, source, external_uid);
create index if not exists idx_external_blocks_unit_dates on namwon.external_blocks (unit_id, check_in, check_out);
create index if not exists idx_external_blocks_pension on namwon.external_blocks (pension_id, check_in);

drop trigger if exists trg_external_blocks_updated_at on namwon.external_blocks;
create trigger trg_external_blocks_updated_at
  before update on namwon.external_blocks
  for each row execute function namwon.set_updated_at();

alter table namwon.external_blocks enable row level security;
revoke all on namwon.external_blocks from anon, authenticated;

-- ===== 2026-12-17-voice-reply.sql =====
-- ============================================================
-- 남원읍 여행 — 2026-12-17 음성 문의 · 관리자 답변 듣기
--  1) inquiries: 관리자 답변 멘트(reply_message) · 답변 등록 시각(replied_at)
--  2) 답변 길이 제한(2000자)
-- 적용: Supabase SQL Editor에서 이 파일 전체 실행 (여러 번 실행해도 안전)
--   실제 적용: 2026-12-17 Supabase SQL Editor에서 아래 ALTER 2문장 실행, 'Success. No rows returned' 확인.
-- ============================================================

alter table namwon.inquiries
  add column if not exists reply_message text,
  add column if not exists replied_at timestamptz;

comment on column namwon.inquiries.reply_message is '관리자가 작성한 답변 멘트. 손님이 ‘문의 확인’(접수번호+연락처 뒷자리) 화면에서 글·소리로 확인한다.';
comment on column namwon.inquiries.replied_at is '답변 멘트를 저장한 시각. 답변을 지우면 null로 돌아간다.';

-- 답변 멘트 길이 제한(빈 문자열은 null로 저장한다)
alter table namwon.inquiries drop constraint if exists reply_len;
alter table namwon.inquiries
  add constraint reply_len check (reply_message is null or length(reply_message) <= 2000);

-- ---------- service_role 권한 (서버에서만 접근) ----------
grant usage on schema namwon to service_role;
grant all on all tables in schema namwon to service_role;
grant all on all sequences in schema namwon to service_role;
grant all on all functions in schema namwon to service_role;
alter default privileges in schema namwon grant all on tables to service_role;
alter default privileges in schema namwon grant all on sequences to service_role;
alter default privileges in schema namwon grant all on functions to service_role;
revoke all on schema namwon from anon, authenticated;
