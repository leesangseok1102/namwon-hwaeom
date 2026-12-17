-- ============================================================
-- 남원읍 여행 — 2026-12-16 2차 확장
--  1) 숙소 유형(stay_type) · 운영 단계(stage) · 카드 메모(memo)
--  2) 객실·사이트(units) 다중 가격 옵션
--  3) 시범 데모 숙소·객실 시드
--  4) 파트너(펜션 사업자·주택 집주인) 상담 접수 테이블
-- 적용: Supabase SQL Editor에서 이 파일 전체 실행 (여러 번 실행해도 안전)
-- ============================================================

-- ---------- 1) 숙소 유형 · 운영 단계 ----------
alter table public.pensions
  add column if not exists stay_type text not null default 'pension',
  add column if not exists stage text not null default 'open',
  add column if not exists memo text;

comment on column public.pensions.stay_type is '숙소 유형: experience(체험숙박) | pension(펜션·독채) | camping(캠핑·글램핑) | guesthouse(민박)';
comment on column public.pensions.stage is '운영 단계: open(운영 중) | preparing(오픈 준비 중) | demo(시범 데모)';

-- ---------- 2) 객실·사이트(Unit) ----------
create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  pension_id uuid not null references public.pensions (id) on delete cascade,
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

comment on table public.units is '숙소별 객실·캠핑 사이트 등 개별 판매 단위와 가격';
comment on column public.units.unit_type is 'room(객실) | house(독채) | site(캠핑 사이트) | deck(데크) | glamping(글램핑)';

drop trigger if exists trg_units_updated_at on public.units;
create trigger trg_units_updated_at
  before update on public.units
  for each row execute function public.set_updated_at();

create index if not exists idx_units_pension on public.units (pension_id, sort_order);

alter table public.units enable row level security;
revoke all on public.units from anon, authenticated;

-- ---------- 3) 문의에 선택 옵션 기록 ----------
alter table public.inquiries
  add column if not exists unit_id uuid references public.units (id) on delete set null,
  add column if not exists unit_name text,
  add column if not exists unit_price integer;

create index if not exists idx_inquiries_unit on public.inquiries (unit_id);

-- ---------- 4) 기본 숙소 정보 정리 ----------
update public.pensions
   set stay_type = 'pension',
       stage = 'open',
       memo = '해안도로변 · 객실 5실 · 복층 A·E동(지붕창 바다·별)'
 where slug = 'hwaeum';

-- 2호점·3호점은 운영 방식을 보여 주는 '시범 데모' 숙소다(실제 운영 정보 아님).
-- 요금은 남원읍 태흥리 인근 펜션 시세(2026-12 기준 객실 10~13만 원대)를 참고한 예시다.
insert into public.pensions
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
insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, 'A동 · 18평 복층 (지붕창 바다전망)', 'room', '2~4인', null, null, '복층 구조에 지붕창이 있는 객실. 낮에는 바다, 밤에는 별이 보입니다.', array['지붕창', '복층', '주방', '화장실', '개별 바비큐'], 10
  from public.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = 'A동 · 18평 복층 (지붕창 바다전망)');

insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, 'E동 · 18평 복층 (지붕창 별전망)', 'room', '2~4인', null, null, '복층 A동과 같은 구조의 E동. 밤하늘 별이 잘 보이는 쪽입니다.', array['지붕창', '복층', '주방', '화장실', '개별 바비큐'], 20
  from public.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = 'E동 · 18평 복층 (지붕창 별전망)');

insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '18평형', 'room', '4인', null, null, '복층이 아닌 18평 단층 객실. 가족 단위에 맞습니다.', array['주방', '화장실', '개별 바비큐'], 30
  from public.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = '18평형');

insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '13평형', 'room', '2인', null, null, '둘이 머무르기 좋은 13평 객실. 짧은 여행에 맞습니다.', array['주방', '화장실', '개별 바비큐'], 40
  from public.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = '13평형');

insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '13평형 (온돌 겸용)', 'room', '2~3인', null, null, '아이와 함께 쓰기 좋은 온돌 겸용 13평 객실.', array['온돌', '주방', '화장실', '개별 바비큐'], 50
  from public.pensions p
 where p.slug = 'hwaeum'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = '13평형 (온돌 겸용)');

insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '1F-A (시범)', 'room', '2~3인', 100000, 120000, '시범 예시 요금입니다. 실제 운영 정보가 아닙니다.', array['주방', '화장실', '바비큐'], 10
  from public.pensions p
 where p.slug = 'taeheung-sea'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = '1F-A (시범)');

insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '2F-A (시범)', 'room', '2~3인', 110000, 130000, '시범 예시 요금입니다. 실제 운영 정보가 아닙니다.', array['주방', '화장실', '바다뷰'], 20
  from public.pensions p
 where p.slug = 'taeheung-sea'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = '2F-A (시범)');

insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '3F-B (시범)', 'room', '2~3인', 120000, 140000, '시범 예시 요금입니다. 실제 운영 정보가 아닙니다.', array['주방', '화장실', '바다뷰', '테라스'], 30
  from public.pensions p
 where p.slug = 'taeheung-sea'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = '3F-B (시범)');

insert into public.units (pension_id, name, unit_type, capacity, base_price, weekend_price, description, includes, sort_order)
select p.id, '감귤밭 독채 (한 팀, 시범)', 'house', '2~6인', 140000, 170000, '시범 예시 요금입니다. 실제 운영 정보가 아닙니다.', array['주방', '화장실', '마당', '바비큐'], 10
  from public.pensions p
 where p.slug = 'wimi-orchard'
   and not exists (select 1 from public.units u where u.pension_id = p.id and u.name = '감귤밭 독채 (한 팀, 시범)');


-- ---------- 6) 파트너(위탁·제휴) 상담 접수 ----------
create table if not exists public.partner_inquiries (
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

drop trigger if exists trg_partner_inquiries_updated_at on public.partner_inquiries;
create trigger trg_partner_inquiries_updated_at
  before update on public.partner_inquiries
  for each row execute function public.set_updated_at();

create index if not exists idx_partner_inquiries_created_at on public.partner_inquiries (created_at desc);
create index if not exists idx_partner_inquiries_status on public.partner_inquiries (status);

alter table public.partner_inquiries enable row level security;
revoke all on public.partner_inquiries from anon, authenticated;
