/**
 * 브라우저 표준 음성 기능(Web Speech API) 얇은 래퍼.
 *
 * - 음성 인식(말 → 글): SpeechRecognition / webkitSpeechRecognition.
 *   크롬·엣지·사파리(일부)에서 되고, 카톡·네이버·인스타그램 같은 인앱 브라우저에서는
 *   대개 없어서 호출부가 안내 문구를 보여 준다.
 * - 음성 합성(글 → 말): speechSynthesis. 기기에 설치된 한국어 음성을 쓴다.
 *
 * 이 파일은 브라우저에서만 실행되는 코드에서 import 한다(서버 렌더링 중에는 아무 것도 하지 않는다).
 */

type SpeechRecognitionAlternative = { transcript: string; confidence: number };
type SpeechRecognitionResult = { isFinal: boolean; length: number; [index: number]: SpeechRecognitionAlternative };
type SpeechRecognitionResultList = { length: number; [index: number]: SpeechRecognitionResult };
export type SpeechRecognitionEventLike = { resultIndex: number; results: SpeechRecognitionResultList };

export type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type RecognitionConstructor = new () => SpeechRecognitionLike;

export function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return recognitionConstructor() !== null;
}

/** 브라우저가 돌려주는 오류 코드를 손님이 읽을 수 있는 말로 바꾼다. */
export function speechErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "마이크 사용이 막혀 있습니다. 주소창 옆 자물쇠(설정)에서 마이크를 ‘허용’으로 바꾼 뒤 다시 눌러 주세요.";
    case "audio-capture":
      return "마이크를 찾지 못했습니다. 마이크가 연결돼 있는지 확인해 주세요.";
    case "network":
      return "음성 인식 서버에 연결하지 못했습니다. 잠시 후 다시 시도하거나 직접 입력해 주세요.";
    case "language-not-supported":
      return "이 브라우저에서는 한국어 음성 인식을 쓸 수 없습니다. 직접 입력해 주세요.";
    case "no-speech":
      return "말소리를 듣지 못했습니다. 마이크에 조금 가까이 대고 다시 말해 주세요.";
    default:
      return "음성 입력이 잠시 멈췄습니다. 다시 눌러 시작하거나 직접 입력해 주세요.";
  }
}

/* ------------------------------ 글 → 말 ------------------------------ */

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** 기기에 설치된 한국어 음성. 없으면 null(브라우저 기본 음성 + lang=ko-KR로 읽는다). */
export function koreanVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  return (
    voices.find((voice) => voice.lang?.toLowerCase() === "ko-kr") ??
    voices.find((voice) => voice.lang?.toLowerCase().startsWith("ko")) ??
    null
  );
}

/**
 * 긴 답변을 한 번에 읽으면 일부 브라우저에서 중간에 끊긴다.
 * 문장 단위로 180자 안팎으로 나눠 차례로 읽는다.
 */
export function splitForSpeech(text: string, max = 180): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  if (normalized.length <= max) return [normalized];

  const sentences = normalized.split(/(?<=[.!?。！？])\s+/);
  const chunks: string[] = [];
  let buffer = "";

  const pushBuffer = () => {
    if (buffer.trim()) chunks.push(buffer.trim());
    buffer = "";
  };

  for (const sentence of sentences) {
    if (sentence.length > max) {
      pushBuffer();
      for (let start = 0; start < sentence.length; start += max) {
        chunks.push(sentence.slice(start, start + max).trim());
      }
      continue;
    }
    if (`${buffer} ${sentence}`.trim().length > max) pushBuffer();
    buffer = `${buffer} ${sentence}`.trim();
  }
  pushBuffer();

  return chunks.filter(Boolean);
}
