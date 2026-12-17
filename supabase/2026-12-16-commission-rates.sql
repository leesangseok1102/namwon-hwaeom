-- ============================================================
-- 남원읍 여행 — 2026-12-16 위탁 수수료율 확정치 반영
-- 기준: 전체(풀) 위탁 매출 25~30% / 부분 위탁 매출 12~15%
--   * 외부 소유 숙소(위탁 운영): 30.00 (풀 위탁 상한, 비품·청소 포함)
--   * 마을 자체 숙소(직접 운영 + 본부 마케팅·예약): 25.00
--   * 부분 위탁(예약·CS·채널관리만) 계약 시: 15.00
-- 적용: Supabase SQL Editor에서 이 파일 전체 실행 (여러 번 실행해도 안전)
-- ============================================================

alter table public.pensions
  alter column commission_rate set default 30.00;

comment on column public.pensions.commission_rate is '위탁 수수료율(%). 풀 위탁 25~30%, 부분 위탁 12~15% 기준. 숙소별 계약 조건에 따라 조정';

-- 외부 소유·위탁 운영 숙소 (화음휴양펜션 포함)
update public.pensions
   set commission_rate = 30.00
 where slug in ('hwaeum', 'taeheung-sea', 'wimi-orchard');

-- 부분 위탁(예약·CS·채널관리만) 계약 시 15.00 예시
-- update public.pensions set commission_rate = 15.00 where slug = '...';
