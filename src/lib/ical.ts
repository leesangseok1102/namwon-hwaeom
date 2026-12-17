/**
 * 표준 iCalendar(RFC 5545) 파서·생성기.
 * - 외부(에어비앤비 등) .ics 읽기: parseIcal
 * - 우리 사이트 예약/차단 내보내기: buildIcalFeed
 * 외부 라이브러리 없이 VEVENT의 날짜·UID·요약만 다룬다.
 */

export type ParsedIcalEvent = {
  uid: string;
  /** 체크인(첫 박) 날짜 YYYY-MM-DD */
  start: string;
  /** 체크아웃(마지막 박 다음 날) 날짜 YYYY-MM-DD (exclusive) */
  end: string;
  summary: string | null;
  description: string | null;
  status: string | null;
};

export type IcalFeedEvent = {
  uid: string;
  start: string;
  end: string;
  summary: string;
  description?: string | null;
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateString(value: unknown): value is string {
  return typeof value === "string" && DAY_RE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dateDiffDays(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

function unfold(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawLines = normalized.split("\n");
  const lines: string[] = [];
  for (const line of rawLines) {
    if (/^[ \t]/.test(line) && lines.length > 0) {
      lines[lines.length - 1] += line.slice(1);
    } else {
      lines.push(line);
    }
  }
  return lines;
}

function splitProperty(line: string): { name: string; params: string; value: string } | null {
  const colon = line.indexOf(":");
  if (colon <= 0) return null;
  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const semi = head.indexOf(";");
  const name = (semi >= 0 ? head.slice(0, semi) : head).trim().toUpperCase();
  const params = semi >= 0 ? head.slice(semi + 1) : "";
  return { name, params, value };
}

function unescapeText(value: string): string {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

function parseDateValue(value: string, params: string): string | null {
  const v = value.trim();
  if (/^\d{8}$/.test(v)) {
    return `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;
  }
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!m) return null;
  if (m[7] === "Z") {
    // UTC 시각을 한국 시간(KST, +9)으로 옮겨 날짜를 정한다.
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])));
    d.setUTCHours(d.getUTCHours() + 9);
    return d.toISOString().slice(0, 10);
  }
  // TZID가 붙은 현지 시각은 표기된 날짜를 그대로 쓴다.
  void params;
  return `${m[1]}-${m[2]}-${m[3]}`;
}

export function parseIcal(text: string): ParsedIcalEvent[] {
  if (!/BEGIN:VCALENDAR/i.test(text)) return [];
  const lines = unfold(text);
  const events: ParsedIcalEvent[] = [];

  let current: Record<string, { value: string; params: string }> | null = null;
  let depth = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^BEGIN:VEVENT$/i.test(trimmed)) {
      current = {};
      depth = 1;
      continue;
    }
    if (/^END:VEVENT$/i.test(trimmed)) {
      if (current) {
        const uidValue = current.UID?.value?.trim() || "";
        const startRaw = current.DTSTART?.value ?? "";
        const start = startRaw ? parseDateValue(startRaw, current.DTSTART?.params ?? "") : null;
        const endRaw = current.DTEND?.value ?? "";
        const endParsed = endRaw ? parseDateValue(endRaw, current.DTEND?.params ?? "") : null;
        const status = current.STATUS?.value?.trim().toUpperCase() ?? null;
        if (start && status !== "CANCELLED") {
          let end = endParsed ?? addDays(start, 1);
          if (end <= start) end = addDays(start, 1);
          const summary = current.SUMMARY ? unescapeText(current.SUMMARY.value).trim() || null : null;
          const description = current.DESCRIPTION ? unescapeText(current.DESCRIPTION.value).trim() || null : null;
          const uid = uidValue || `noid-${start}-${end}-${(summary ?? "").slice(0, 24)}`;
          events.push({ uid, start, end, summary, description, status });
        }
      }
      current = null;
      depth = 0;
      continue;
    }
    if (!current || depth !== 1) continue;

    const prop = splitProperty(line);
    if (!prop) continue;
    // 같은 이름이 여러 번 나오면(예: DESCRIPTION) 첫 값을 유지한다.
    if (!(prop.name in current)) current[prop.name] = { value: prop.value, params: prop.params };
  }

  return events;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/** RFC 5545: 한 줄은 75옥텟을 넘지 않게 접는다(CRLF + 공백). */
function foldLine(line: string): string {
  if (Buffer.byteLength(line, "utf8") <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;
  let first = true;
  for (const ch of line) {
    const size = Buffer.byteLength(ch, "utf8");
    const limit = first ? 75 : 74;
    if (currentBytes + size > limit) {
      parts.push((first ? "" : " ") + current);
      first = false;
      current = "";
      currentBytes = 0;
    }
    current += ch;
    currentBytes += size;
  }
  if (current) parts.push((first ? "" : " ") + current);
  return parts.join("\r\n");
}

function compactDate(date: string): string {
  return date.replace(/-/g, "");
}

export function buildIcalFeed(options: {
  calendarName: string;
  events: IcalFeedEvent[];
  now?: Date;
  timezone?: string;
}): string {
  const now = options.now ?? new Date();
  const dtstamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bongmyeong Travel//Bongmyeong Travel Booking Calendar//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(options.calendarName)}`,
    `X-WR-TIMEZONE:${options.timezone ?? "Asia/Seoul"}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];

  for (const event of options.events) {
    const start = event.start;
    let end = event.end;
    if (end <= start) end = addDays(start, 1);
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${escapeIcsText(event.uid)}`);
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART;VALUE=DATE:${compactDate(start)}`);
    lines.push(`DTEND;VALUE=DATE:${compactDate(end)}`);
    lines.push(`SUMMARY:${escapeIcsText(event.summary)}`);
    if (event.description) lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
    lines.push("TRANSP:OPAQUE");
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
