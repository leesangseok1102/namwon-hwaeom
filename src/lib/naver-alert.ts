/**
 * 네이버 예약 확정 알림(문자·메일 본문) 텍스트에서
 * 예약자 · 체크인/아웃 · 인원 · 금액을 추출한다.
 * 네이버 예약은 공개 API가 없어, 알림 텍스트를 붙여넣어 등록하는 방식으로 연동한다.
 */
import { addDays, dateDiffDays, isDateString } from "./ical";

export type ParsedNaverAlert = {
  guestName: string | null;
  phone: string | null;
  checkIn: string | null;
  checkOut: string | null;
  guests: number | null;
  amount: number | null;
  nights: number | null;
};

type DateToken = { index: number; date: string; hasYear: boolean };

function todaySeoul(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function withYear(month: number, day: number, baseYear: number, reference: string): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  let candidate = `${baseYear}-${pad2(month)}-${pad2(day)}`;
  if (!isDateString(candidate)) return null;
  // 연도 없는 날짜가 이미 오래전이면 내년 예약으로 본다.
  if (candidate < addDays(reference, -45)) {
    const next = `${baseYear + 1}-${pad2(month)}-${pad2(day)}`;
    if (isDateString(next)) candidate = next;
  }
  return candidate;
}

function extractDateTokens(text: string, reference: string): DateToken[] {
  const tokens: DateToken[] = [];
  const baseYear = Number(reference.slice(0, 4));

  const full = /(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?/g;
  let m: RegExpExecArray | null;
  while ((m = full.exec(text))) {
    const date = `${m[1]}-${pad2(Number(m[2]))}-${pad2(Number(m[3]))}`;
    if (isDateString(date)) tokens.push({ index: m.index, date, hasYear: true });
  }
  if (tokens.length > 0) return tokens;

  // 연도 없는 표기(12월 25일, 12. 25., 12/25)
  const short = /(\d{1,2})\s*(?:월\s*(\d{1,2})\s*일|([./])\s*(\d{1,2}))|(?:^|[^\d.])(\d{1,2})\s*[/.]\s*(\d{1,2})(?!\d)/g;
  while ((m = short.exec(text))) {
    const month = Number(m[1] ?? m[5]);
    const day = Number(m[2] ?? m[4] ?? m[6]);
    const date = withYear(month, day, baseYear, reference);
    if (date) tokens.push({ index: m.index, date, hasYear: false });
  }
  return tokens;
}

function dateNearLabel(text: string, tokens: DateToken[], label: RegExp): string | null {
  const lines = text.split("\n");
  let offset = 0;
  for (const line of lines) {
    label.lastIndex = 0;
    const match = label.exec(line);
    if (match) {
      const lineStart = offset;
      const labelPos = lineStart + match.index + match[0].length;
      // 같은 줄에서 라벨 뒤에 오는 첫 날짜
      const inLine = tokens
        .filter((token) => token.index >= labelPos && token.index <= offset + line.length)
        .sort((a, b) => a.index - b.index);
      if (inLine.length > 0) return inLine[0].date;
      // 라벨만 있는 줄이면 다음 줄의 첫 날짜
      const next = tokens
        .filter((token) => token.index > offset + line.length)
        .sort((a, b) => a.index - b.index);
      if (next.length > 0 && next[0].index - (offset + line.length) < 40) return next[0].date;
    }
    offset += line.length + 1;
  }
  return null;
}

function cleanName(raw: string): string | null {
  let name = raw
    .replace(/[|/\\()[\],·:：]/g, " ")
    .replace(/\s*(고객님|예약자|고객)\s*$/g, "")
    .trim();
  // "홍길동 님"처럼 띄어 쓴 경우와 2~3자 이름 뒤의 '님'만 떼어 낸다.
  // "테스트손님"처럼 '손님'이 이름의 일부인 경우는 그대로 둔다.
  name = name.replace(/\s+님\s*$/g, "").trim();
  if (!/^[가-힣]{4,}님$/.test(name)) name = name.replace(/님$/g, "").trim();
  if (!name) return null;
  const first = name.split(/\s+/)[0];
  if (first.length < 2 || first.length > 20) return null;
  return first;
}

export function parseNaverAlert(input: string): ParsedNaverAlert {
  const text = (input ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/：/g, ":")
    .replace(/\u00a0/g, " ");
  const reference = todaySeoul();
  const tokens = extractDateTokens(text, reference).sort((a, b) => a.index - b.index);

  let checkIn = dateNearLabel(text, tokens, /(체크\s*인|입실\s*일?|입실|시작일|check\s*-?\s*in)/i);
  let checkOut = dateNearLabel(text, tokens, /(체크\s*아웃|퇴실\s*일?|퇴실|종료일|check\s*-?\s*out)/i);

  if (!checkIn && !checkOut && tokens.length >= 2) {
    checkIn = tokens[0].date;
    checkOut = tokens[1].date;
  }
  if (checkIn && !checkOut) {
    const currentIn = checkIn;
    const after = tokens.find((token) => token.date > currentIn);
    if (after) checkOut = after.date;
  }
  if (!checkIn && checkOut) {
    const currentOut = checkOut;
    const before = [...tokens].reverse().find((token) => token.date < currentOut);
    if (before) checkIn = before.date;
  }
  if (checkIn && checkOut && checkOut <= checkIn) checkOut = null;

  let guests: number | null = null;
  const splitGuests = text.match(/(?:성인|어른)\s*(\d+)\s*(?:명|인)?[^\n]{0,16}?(?:아동|어린이|소아)\s*(\d+)/);
  if (splitGuests) {
    guests = Number(splitGuests[1]) + Number(splitGuests[2]);
  }
  if (!guests) {
    const labeled = text.match(/(?:총\s*인원|인원\s*수?|투숙객|게스트|방문객|인원)[^\d\n]{0,10}(\d+)\s*(?:명|인)?/);
    if (labeled) guests = Number(labeled[1]);
  }
  if (!guests) {
    const plain = text.match(/(\d+)\s*명/);
    if (plain) guests = Number(plain[1]);
  }
  if (guests !== null && (guests <= 0 || guests > 80)) guests = null;

  let amount: number | null = null;
  const amountLine = text.match(
    /(?:총\s*결제\s*금액|결제\s*금액|총\s*금액|총액|합계\s*금액|금액|요금|결제액)[^\d\n]{0,12}([0-9][0-9,]{2,})\s*원?/,
  );
  if (amountLine) {
    const parsed = Number(amountLine[1].replace(/,/g, ""));
    if (Number.isFinite(parsed) && parsed > 0) amount = parsed;
  }
  if (!amount) {
    const wonMatches = [...text.matchAll(/([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,})\s*원/g)]
      .map((match) => Number(match[1].replace(/,/g, "")))
      .filter((value) => Number.isFinite(value) && value > 0);
    if (wonMatches.length > 0) amount = Math.max(...wonMatches);
  }

  let guestName: string | null = null;
  const nameMatch =
    text.match(/(?:예약자\s*성함|예약자\s*명|예약자|예약자명|고객명|투숙객명|예약\s*자|성함|이름)\s*[:]?\s*([^\n]{1,30})/) ??
    text.match(/([가-힣]{2,8})\s*(?:님|고객님)/);
  if (nameMatch) guestName = cleanName(nameMatch[1]);
  if (!guestName) {
    const dm = text.match(/([가-힣]{2,6})\s*(?:님|고객님)/);
    if (dm) guestName = cleanName(dm[1]);
  }

  let phone: string | null = null;
  const phoneMatch = text.match(/(01[016789])[-.\s]?(\d{3,4})[-.\s]?(\d{4})/);
  if (phoneMatch) phone = `${phoneMatch[1]}-${phoneMatch[2]}-${phoneMatch[3]}`;

  const nights = checkIn && checkOut ? dateDiffDays(checkIn, checkOut) : null;

  return { guestName, phone, checkIn, checkOut, guests, amount, nights };
}
