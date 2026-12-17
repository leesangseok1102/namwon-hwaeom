-- ============================================================
-- 남원읍 여행 — 2026-12-17 음성 문의 · 관리자 답변 듣기
--  1) inquiries: 관리자 답변 멘트(reply_message) · 답변 등록 시각(replied_at)
--  2) 답변 길이 제한(2000자)
-- 적용: Supabase SQL Editor에서 이 파일 전체 실행 (여러 번 실행해도 안전)
--   실제 적용: 2026-12-17 Supabase SQL Editor에서 아래 ALTER 2문장 실행, 'Success. No rows returned' 확인.
-- ============================================================

alter table public.inquiries
  add column if not exists reply_message text,
  add column if not exists replied_at timestamptz;

comment on column public.inquiries.reply_message is '관리자가 작성한 답변 멘트. 손님이 ‘문의 확인’(접수번호+연락처 뒷자리) 화면에서 글·소리로 확인한다.';
comment on column public.inquiries.replied_at is '답변 멘트를 저장한 시각. 답변을 지우면 null로 돌아간다.';

-- 답변 멘트 길이 제한(빈 문자열은 null로 저장한다)
alter table public.inquiries drop constraint if exists reply_len;
alter table public.inquiries
  add constraint reply_len check (reply_message is null or length(reply_message) <= 2000);
