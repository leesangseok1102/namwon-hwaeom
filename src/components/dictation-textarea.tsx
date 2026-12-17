"use client";

import { useEffect, useRef, useState } from "react";
import { recognitionConstructor, speechErrorMessage, type SpeechRecognitionLike } from "@/lib/speech";

type Tone = "info" | "warn";

type Props = {
  id: string;
  name: string;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  className?: string;
  /** 마이크 버튼 글자. 예: ‘말로 문의하기’, ‘말로 입력’ */
  buttonLabel?: string;
  /** 마이크를 누르기 전에 보여 줄 한 줄 안내 */
  hint?: string;
  /** 값이 있으면 제어 컴포넌트로 동작한다(관리자 답변 입력 등). */
  value?: string;
  onChange?: (value: string) => void;
};

function joinText(base: string, chunk: string, max: number): string {
  const clean = chunk.replace(/\s+/g, " ").trim();
  if (!clean) return base;
  const needsSpace = base.length > 0 && !/[\s\n]$/.test(base);
  return `${base}${needsSpace ? " " : ""}${clean}`.slice(0, max);
}

/**
 * 문의 내용·답변 멘트 입력칸 + 🎤 말로 입력 버튼.
 * 인식된 말은 기존 글 뒤에 자연스럽게 이어 붙인다.
 */
export default function DictationTextarea({
  id,
  name,
  rows = 4,
  maxLength = 1000,
  placeholder,
  className = "field resize-y",
  buttonLabel = "말로 입력",
  hint,
  value,
  onChange,
}: Props) {
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const keepListeningRef = useRef(false);
  const fatalRef = useRef(false);
  const valueRef = useRef(value);

  // 제어 컴포넌트일 때 인식 콜백이 최신 값을 보도록 매 렌더마다 갱신한다.
  valueRef.current = value;

  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [supported, setSupported] = useState<boolean | null>(null);
  const [notice, setNotice] = useState<{ tone: Tone; text: string } | null>(null);

  useEffect(() => {
    setSupported(recognitionConstructor() !== null);
  }, []);

  useEffect(
    () => () => {
      keepListeningRef.current = false;
      try {
        recognitionRef.current?.abort();
      } catch {
        // 이미 끝난 인식기는 그냥 둔다.
      }
    },
    [],
  );

  function applyFinal(chunk: string) {
    const clean = chunk.replace(/\s+/g, " ").trim();
    if (!clean) return;

    if (onChange) {
      onChange(joinText(valueRef.current ?? "", clean, maxLength));
      return;
    }

    const area = areaRef.current;
    if (!area) return;
    const next = joinText(area.value, clean, maxLength);
    area.value = next;
    area.selectionStart = area.selectionEnd = next.length;
    // 부모가 input 이벤트로 값을 읽는 경우를 위해 알린다.
    area.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function start() {
    const Ctor = recognitionConstructor();
    if (!Ctor) {
      setNotice({
        tone: "warn",
        text: "이 브라우저는 음성 입력을 지원하지 않습니다. 크롬·사파리에서 열거나 아래 칸에 직접 적어 주세요.",
      });
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = "ko-KR";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setListening(true);
        setNotice({ tone: "info", text: "듣고 있어요… 그만 말하려면 다시 눌러 주세요." });
      };

      recognition.onresult = (event) => {
        let finalText = "";
        let draft = "";
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          const transcript = result?.[0]?.transcript ?? "";
          if (result?.isFinal) finalText += transcript;
          else draft += transcript;
        }
        if (finalText) applyFinal(finalText);
        setInterim(draft.replace(/\s+/g, " ").trim());
      };

      recognition.onerror = (event) => {
        const code = event?.error ?? "unknown";
        if (code === "aborted") return;
        if (code === "no-speech") {
          // 말이 없었을 뿐이므로 계속 듣는다.
          setInterim("");
          return;
        }
        if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture" || code === "language-not-supported") {
          fatalRef.current = true;
          keepListeningRef.current = false;
        }
        setNotice({ tone: "warn", text: speechErrorMessage(code) });
      };

      recognition.onend = () => {
        setInterim("");
        // 말이 잠깐 끊겨 저절로 끝난 경우에는 다시 듣는다(사용자가 멈춘 경우는 제외).
        if (keepListeningRef.current && !fatalRef.current) {
          try {
            recognition.start();
            return;
          } catch {
            // 다시 시작할 수 없으면 아래에서 정리한다.
          }
        }
        setListening(false);
      };

      recognitionRef.current = recognition;
      keepListeningRef.current = true;
      fatalRef.current = false;
      recognition.start();
    } catch {
      keepListeningRef.current = false;
      setListening(false);
      setNotice({ tone: "warn", text: "음성 입력을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요." });
    }
  }

  function stop() {
    keepListeningRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {
      // 이미 끝났으면 무시한다.
    }
    setListening(false);
    setInterim("");
    setNotice({ tone: "info", text: "음성 입력을 멈췄습니다. 내용을 확인해 고쳐 주세요." });
  }

  function toggle() {
    if (listening) stop();
    else start();
  }

  const unsupported = supported === false;
  const statusText = listening
    ? interim
      ? `듣는 중: “${interim}”`
      : "듣고 있어요… 다시 누르면 멈춥니다."
    : unsupported
      ? "음성 입력은 크롬·사파리에서 됩니다. 카톡 등 인앱 브라우저에서는 직접 입력해 주세요."
      : (hint ?? "마이크를 눌러 말하면 글로 바뀝니다. 여러 번 나눠 말해도 이어서 붙습니다.");

  return (
    <div>
      <textarea
        ref={areaRef}
        id={id}
        name={name}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        className={className}
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={listening}
          aria-label={listening ? "음성 입력 멈추기" : buttonLabel}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
            listening
              ? "border-clay-500 bg-clay-500 text-white shadow-sm"
              : "border-forest-300 bg-white text-forest-700 hover:bg-forest-50"
          }`}
        >
          {listening ? (
            <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-sm bg-white" aria-hidden="true" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                d="M12 15.5a3.5 3.5 0 0 0 3.5-3.5V7a3.5 3.5 0 0 0-7 0v5a3.5 3.5 0 0 0 3.5 3.5Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path d="M6 11.5a6 6 0 0 0 12 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          )}
          {listening ? "멈추기" : buttonLabel}
        </button>

        <span
          aria-live="polite"
          className={`text-[11px] leading-relaxed ${listening ? "font-medium text-clay-600" : "text-forest-400"}`}
        >
          {statusText}
        </span>
      </div>

      {notice && (
        <p
          role="status"
          className={`mt-1.5 rounded-lg px-3 py-2 text-[11px] leading-relaxed ${
            notice.tone === "warn" ? "bg-amber-50 text-amber-900" : "bg-cream-100 text-forest-500"
          }`}
        >
          {notice.text}
        </p>
      )}
    </div>
  );
}
