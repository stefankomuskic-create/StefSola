import type { ChildRecord, DailyGroupSubstitution, Language, UserAccount } from '../types/skiSchool';

const MONTHS_SL_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'maj',
  'jun',
  'jul',
  'avg',
  'sep',
  'okt',
  'nov',
  'dec',
] as const;

const MONTHS_EN_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
] as const;

function getMonthAbbr(monthIdx: number, lang: Language = 'sl'): string | undefined {
  return lang === 'en' ? MONTHS_EN_SHORT[monthIdx] : MONTHS_SL_SHORT[monthIdx];
}

const MONTH_NAME_TO_NUM: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  maj: 5,
  may: 5,
  jun: 6,
  jul: 7,
  avg: 8,
  aug: 8,
  sep: 9,
  okt: 10,
  oct: 10,
  nov: 11,
  dec: 12,
  dev: 12,
};

/**
 * Formats an ISO date ("YYYY-MM-DD") or timestamp ("YYYY-MM-DD HH:mm:ss") as "DDdec", "DDjan", etc.
 */
export function formatDateDDMM(input: string | undefined | null, lang: Language = 'sl'): string {
  if (!input) return '—';
  const trimmed = input.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const monthIdx = Number(isoMatch[2]) - 1;
    const monthAbbr = getMonthAbbr(monthIdx, lang) || isoMatch[2];
    return `${isoMatch[3]}${monthAbbr}`;
  }
  const dotMatch = trimmed.match(/^(\d{1,2})[.\s/-](\d{1,2})/);
  if (dotMatch) {
    const monthIdx = Number(dotMatch[2]) - 1;
    const monthAbbr = getMonthAbbr(monthIdx, lang) || dotMatch[2].padStart(2, '0');
    return `${dotMatch[1].padStart(2, '0')}${monthAbbr}`;
  }
  return trimmed;
}

/**
 * Formats a birth date ("YYYY-MM-DD") as "14mar 2019".
 */
export function formatBirthDate(input: string | undefined | null, lang: Language = 'sl'): string {
  if (!input) return '—';
  const trimmed = input.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const monthIdx = Number(isoMatch[2]) - 1;
    const monthAbbr = getMonthAbbr(monthIdx, lang) || isoMatch[2];
    return `${isoMatch[3]}${monthAbbr} ${isoMatch[1]}`;
  }
  return trimmed;
}

/**
 * Computes age in years from an ISO birthDate ("YYYY-MM-DD").
 */
export function calculateAgeFromBirthDate(birthDateIso: string, fallbackAge = 7): number {
  const match = birthDateIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return fallbackAge;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const now = new Date();
  let age = now.getFullYear() - year;
  if (now.getMonth() < month || (now.getMonth() === month && now.getDate() < day)) {
    age -= 1;
  }
  return Math.max(2, Math.min(25, age));
}

/**
 * Formats a date range ("YYYY-MM-DD", "YYYY-MM-DD") as "05dec – 09dec" (or single "05dec" if same day).
 */
export function formatDateRangeDDMM(
  startIso: string,
  endIso: string,
  lang: Language = 'sl',
): string {
  const s = formatDateDDMM(startIso, lang);
  const e = formatDateDDMM(endIso, lang);
  if (!endIso || startIso === endIso) return s;
  return `${s} – ${e}`;
}

/**
 * Formats a list of sorted ISO dates compactly, e.g. ["2026-12-05","2026-12-06","2026-12-07"] -> "05dec–07dec"
 * or non-contiguous dates -> "05dec, 07dec–09dec".
 */
export function formatCompactDatesList(dates: string[], lang: Language = 'sl'): string {
  if (!dates || dates.length === 0) return '—';
  const sorted = [...new Set(dates)].sort();
  const segments: [string, string][] = [];
  let segStart = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i];
    if (addDaysIso(prev, 1) === curr) {
      prev = curr;
    } else {
      segments.push([segStart, prev]);
      segStart = curr;
      prev = curr;
    }
  }
  segments.push([segStart, prev]);

  return segments
    .map(([s, e]) =>
      s === e ? formatDateDDMM(s, lang) : `${formatDateDDMM(s, lang)}–${formatDateDDMM(e, lang)}`,
    )
    .join(', ');
}

/**
 * Formats a timestamp ("YYYY-MM-DD HH:mm:ss") as "05dec · 08:48".
 */
export function formatTimestampDDMM(ts: string | undefined | null, lang: Language = 'sl'): string {
  if (!ts) return '—';
  const trimmed = ts.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/);
  if (match) {
    const monthIdx = Number(match[2]) - 1;
    const monthAbbr = getMonthAbbr(monthIdx, lang) || match[2];
    return `${match[3]}${monthAbbr} · ${match[4]}`;
  }
  return formatDateDDMM(trimmed, lang);
}

/**
 * Parses flexible date strings ("YYYY-MM-DD", "05dec", "14jan 2019", "DD MM", "DD.MM.YYYY")
 * into canonical ISO "YYYY-MM-DD" for internal sorting & date inputs.
 */
export function parseFlexibleDateToIso(raw: string, fallbackIso: string): string {
  const s = raw.trim();
  if (!s) return fallbackIso;

  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  const fallbackYear = fallbackIso.slice(0, 4) || String(new Date().getFullYear());

  // DDmon YYYY or DDmon (e.g., "05dec", "14jan 2019", "18 feb")
  const namedMonthMatch = s.toLowerCase().match(/^(\d{1,2})\s*([a-z]{3})(?:\s+(\d{4}))?$/);
  if (namedMonthMatch) {
    const d = Number(namedMonthMatch[1]);
    const m = MONTH_NAME_TO_NUM[namedMonthMatch[2]];
    const y = namedMonthMatch[3] || fallbackYear;
    if (d >= 1 && d <= 31 && m) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // DD.MM.YYYY or DD/MM/YYYY or DD MM YYYY
  const dmyFull = s.match(/^(\d{1,2})[.\s/-](\d{1,2})[.\s/-](\d{4})\.?$/);
  if (dmyFull) {
    const d = Number(dmyFull[1]);
    const m = Number(dmyFull[2]);
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${dmyFull[3]}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // DD MM or DD.MM. or DD/MM
  const dmShort = s.match(/^(\d{1,2})[.\s/-](\d{1,2})\.?$/);
  if (dmShort) {
    const d = Number(dmShort[1]);
    const m = Number(dmShort[2]);
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${fallbackYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  return fallbackIso;
}

export function addDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function enumerateDatesInRange(startIso: string, endIso: string): string[] {
  if (!startIso || !endIso || endIso < startIso) return [];
  const dates: string[] = [];
  let cursor = startIso;
  let guard = 0;
  while (cursor <= endIso && guard < 366) {
    dates.push(cursor);
    cursor = addDaysIso(cursor, 1);
    guard += 1;
  }
  return dates;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '09:00').split(':').map(Number);
  return (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0);
}

export function minutesToTimeLabel(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Merges overlapping [startMin, endMin] teaching intervals on the same day so that
 * teaching 5 children concurrently from 09:00 to 15:00 counts as 6.0 teaching hours (not 30h).
 */
export function mergeIntervalsMinutes(intervals: [number, number][]): {
  totalMinutes: number;
  merged: [number, number][];
} {
  const valid = intervals
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);
  if (valid.length === 0) return { totalMinutes: 0, merged: [] };

  const merged: [number, number][] = [valid[0]];
  for (let i = 1; i < valid.length; i++) {
    const [s, e] = valid[i];
    const last = merged[merged.length - 1];
    if (s <= last[1]) {
      last[1] = Math.max(last[1], e);
    } else {
      merged.push([s, e]);
    }
  }

  const totalMinutes = merged.reduce((sum, [s, e]) => sum + (e - s), 0);
  return { totalMinutes, merged };
}

export interface InstructorDayTeaching {
  dateIso: string;
  hours: number;
  intervalLabels: string[];
  children: ChildRecord[];
}

export interface InstructorPayrollSummary {
  instructor: UserAccount;
  activeDays: number;
  totalHours: number;
  hourlySlotHours: number;
  studentDays: number;
  uniqueStudents: number;
  cashCollectedEur: number;
  cashPayments: ChildRecord[];
  days: InstructorDayTeaching[];
}

export function computeInstructorPayroll(
  instructors: UserAccount[],
  childrenList: ChildRecord[],
  startIso: string,
  endIso: string,
  substitutions: DailyGroupSubstitution[] = [],
): InstructorPayrollSummary[] {
  const periodDates = enumerateDatesInRange(startIso, endIso);

  const resolveEffectiveInstructorId = (child: ChildRecord, dateIso: string): string => {
    if (!child.currentInstructorId) return '';
    const sub = substitutions.find(
      (s) =>
        s.dateIso === dateIso &&
        s.fromInstructorId === child.currentInstructorId &&
        (s.projectId === 'ALL' || s.projectId === child.projectId) &&
        (s.childIds.length === 0 || s.childIds.includes(child.id)),
    );
    return sub ? sub.toInstructorId : child.currentInstructorId;
  };

  return instructors.map((instructor) => {
    const days: InstructorDayTeaching[] = [];
    const uniqueStudentIds = new Set<string>();
    let totalMinutes = 0;
    let hourlySlotMinutes = 0;
    let studentDays = 0;

    for (const dateIso of periodDates) {
      const activeToday = childrenList.filter(
        (c) =>
          c.startDate <= dateIso &&
          dateIso <= c.endDate &&
          resolveEffectiveInstructorId(c, dateIso) === instructor.id,
      );
      if (activeToday.length === 0) continue;

      const intervals: [number, number][] = activeToday.map((c) => [
        parseTimeToMinutes(c.startTime),
        parseTimeToMinutes(c.endTime),
      ]);
      const { totalMinutes: dayMins, merged } = mergeIntervalsMinutes(intervals);

      const privateIntervals: [number, number][] = activeToday
        .filter((c) => c.scheduleSlot === 'PO_URAH')
        .map((c) => [parseTimeToMinutes(c.startTime), parseTimeToMinutes(c.endTime)]);
      hourlySlotMinutes += mergeIntervalsMinutes(privateIntervals).totalMinutes;

      activeToday.forEach((c) => uniqueStudentIds.add(c.id));
      studentDays += activeToday.length;
      totalMinutes += dayMins;

      days.push({
        dateIso,
        hours: Math.round((dayMins / 60) * 10) / 10,
        intervalLabels: merged.map(
          ([s, e]) => `${minutesToTimeLabel(s)}–${minutesToTimeLabel(e)}`,
        ),
        children: activeToday,
      });
    }

    const cashPayments = childrenList.filter((c) => {
      if (!c.paid || c.paymentMethod !== 'GOTOVINA') return false;
      const matchesId = c.paidByInstructorId === instructor.id;
      const matchesNameFallback =
        !c.paidByInstructorId &&
        Boolean(c.paidByInstructorName) &&
        c.paidByInstructorName.trim().toLowerCase() === instructor.fullName.trim().toLowerCase();
      if (!matchesId && !matchesNameFallback) return false;
      const paidDateIso = c.paidAt ? c.paidAt.slice(0, 10) : c.startDate;
      return paidDateIso >= startIso && paidDateIso <= endIso;
    });

    const cashCollectedEur = cashPayments.reduce((sum, c) => sum + (c.priceEur || 0), 0);

    return {
      instructor,
      activeDays: days.length,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
      hourlySlotHours: Math.round((hourlySlotMinutes / 60) * 10) / 10,
      studentDays,
      uniqueStudents: uniqueStudentIds.size,
      cashCollectedEur,
      cashPayments,
      days,
    };
  });
}
