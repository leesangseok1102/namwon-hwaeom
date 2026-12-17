"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isSpeechSynthesisSupported, koreanVoice, splitForSpeech } from "@/lib/speech";

type Props = {
  text: string;
  /** 버튼 글자. 기본 ‘답변 듣기’ */
  label?: string;
  className?: string;
  /** 작은 화면·좁은 칸에서 쓰는 축소형 */
  compact?: boolean;
};

/**
 * 🔊 글을 소리로 읽어 주는 버튼(재생 / 정지 토글).
 * 기기에 설치된 한국어 음성(speechSynthesis)을 쓰고, 음성이 없으면 기본 음성으로 읽는다.
 */
export default function SpeakButton({ text, label = "답변 듣기", className = "", compact = false }: Props) {
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState("");
  const textRef = useRef(text);
  // 사용자가 직접 멈춘 경우에는 ‘읽기 오류’ 안내를 띄우지 않는다.
  const stopRequestedRef = useRef(false);
  textRef.current = text;

  const stop = useCallback(() => {
    stopRequestedRef.current = true;
    if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  // 내용이 바뀌면 읽던 소리를 멈춘다(고친 답변을 다시 읽도록).
  useEffect(() => stop, [text, stop]);

  useEffect(
    () => () => {
      if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
    },
    [],
  );

  function speak() {
    if (speaking) {
      stop();
      setNotice("읽기를 멈췄습니다.");
      return;
    }

    const clean = textRef.current.trim();
    if (!clean) {
      setNotice("아직 읽어 줄 내용이 없습니다.");
      return;
    }

    if (!isSpeechSynthesisSupported() || typeof SpeechSynthesisUtterance === "undefined") {
      setNotice("이 브라우저는 소리로 읽어 주기를 지원하지 않습니다. 글로 확인해 주세요.");
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();
    setNotice("");
    stopRequestedRef.current = false;

    const chunks = splitForSpeech(clean);
    if (chunks.length === 0) {
      setNotice("아직 읽어 줄 내용이 없습니다.");
      return;
    }

    const speakChunks = () => {
      const voice = koreanVoice();
      let index = 0;

      const speakNext = () => {
        if (stopRequestedRef.current) {
          setSpeaking(false);
          return;
        }
        if (index >= chunks.length) {
          setSpeaking(false);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        utterance.lang = "ko-KR";
        if (voice) utterance.voice = voice;
        utterance.rate = 0.95;
        utterance.pitch = 1;
        utterance.onend = () => {
          if (stopRequestedRef.current) return;
          index += 1;
          speakNext();
        };
        utterance.onerror = (event) => {
          const reason = (event as SpeechSynthesisErrorEvent)?.error ?? "";
          setSpeaking(false);
          if (stopRequestedRef.current || reason === "interrupted" || reason === "canceled") return;
          setNotice("읽는 중 문제가 생겼습니다. 다시 눌러 주세요.");
        };
        synth.speak(utterance);
      };

      setSpeaking(true);
      // 크롬은 일시정지 상태로 남아 있으면 첫 문장을 건너뛰기도 한다.
      synth.resume();
      speakNext();
    };

    // 음성 목록은 첫 호출 뒤에 늦게 채워진다. 비어 있으면 한 번만 잠깐 기다린다.
    if (synth.getVoices().length === 0) {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        synth.removeEventListener?.("voiceschanged", finish);
        speakChunks();
      };
      synth.addEventListener?.("voiceschanged", finish);
      window.setTimeout(finish, 600);
      return;
    }

    speakChunks();
  }

  return (
    <span className={`inline-flex flex-col ${className}`}>
      <button
        type="button"
        onClick={speak}
        aria-pressed={speaking}
        aria-label={speaking ? "읽기 멈추기" : label}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full border font-semibold transition ${
          compact ? "px-3 py-1.5 text-[11px]" : "px-3.5 py-2 text-[12px]"
        } ${
          speaking
            ? "border-forest-700 bg-forest-700 text-cream-50"
            : "border-forest-300 bg-white text-forest-700 hover:bg-forest-50"
        }`}
      >
        <span aria-hidden="true">{speaking ? "⏹" : "🔊"}</span>
        {speaking ? "멈추기" : label}
      </button>
      {notice && (
        <span role="status" className="mt-1 text-[11px] leading-relaxed text-forest-400">
          {notice}
        </span>
      )}
    </span>
  );
}
