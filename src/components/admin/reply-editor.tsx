"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { saveInquiryReply } from "@/app/admin/actions";
import DictationTextarea from "@/components/dictation-textarea";
import SpeakButton from "@/components/speak-button";
import { formatDateTime } from "@/lib/format";

type Props = {
  inquiryId: string;
  guestName: string;
  defaultReply: string;
  repliedAt: string | null;
};

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-forest-700 px-4 py-2.5 text-[12px] font-semibold text-cream-50 disabled:opacity-60"
    >
      {pending ? "저장 중..." : "답변 저장"}
    </button>
  );
}

/**
 * 관리자 답변 작성 칸 — 🎤 말로 입력 + 🔊 답변 듣기 + 저장.
 * 저장한 답변은 손님이 ‘문의 확인’(접수번호 + 연락처 뒷자리) 화면에서 글·소리로 확인한다.
 */
export default function ReplyEditor({ inquiryId, guestName, defaultReply, repliedAt }: Props) {
  const [reply, setReply] = useState(defaultReply);

  return (
    <form action={saveInquiryReply} className="rounded-2xl border border-cream-200 bg-white p-4">
      <input type="hidden" name="id" value={inquiryId} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="label !mb-0" htmlFor={`reply-${inquiryId}`}>
          답변 멘트
        </label>
        <span className={`text-[11px] ${repliedAt ? "font-medium text-emerald-700" : "text-forest-400"}`}>
          {repliedAt ? `답변 등록 ${formatDateTime(repliedAt)}` : "아직 답변 없음"}
        </span>
      </div>

      <div className="mt-2">
        <DictationTextarea
          id={`reply-${inquiryId}`}
          name="replyMessage"
          rows={4}
          maxLength={2000}
          value={reply}
          onChange={setReply}
          buttonLabel="말로 입력"
          hint={`${guestName} 님에게 보여 줄 답변을 적습니다. 말로 하면 글로 바뀝니다.`}
          placeholder="예: 문의 주셔서 고맙습니다. 12월 20일 1박 가능하고, 2인 기준 금액은 …입니다."
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <SaveButton />
        <SpeakButton text={reply} label="답변 듣기" />
        {reply.length > 0 && (
          <button
            type="button"
            onClick={() => setReply("")}
            className="rounded-xl border border-stone-300 px-3.5 py-2 text-[12px] font-semibold text-stone-600 hover:bg-stone-50"
          >
            입력 비우기
          </button>
        )}
        <span className="text-[11px] text-forest-400">{reply.trim().length}자 / 2000자</span>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-forest-400">
        저장한 답변은 손님이 사이트 ‘문의 확인’에서 접수번호와 연락처 뒷자리를 넣으면 글과 🔊 소리로 확인합니다. 답변을
        비우고 저장하면 손님 화면에서 답변이 사라집니다.
      </p>
    </form>
  );
}
