import type { ChildRecord, UserAccount } from '../types/skiSchool';

/**
 * Formats an ISO date ("YYYY-MM-DD") or timestamp ("YYYY-MM-DD HH:mm:ss") as "DD MM".
 */
export function formatDateDDMM(input: string | undefined | null): string {
  if (!input) return '—';
  const trimmed = input.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]} ${isoMatch[2]}`;
  }
  const dotMatch = trimmed.match(/^(\d{1,2})[.\s/-](\d{1,2})/);
  if (dotMatch) {
    return `${dotMatch[1].padStart(2, '0')} ${dotMatch[2].padStart(2, '0')}`;
  }
  return trimmed;
}

/**
 * Formats a date range ("YYYY-MM-DD", "YYYY-MM-DD") as "DD MM – DD MM" (or single "DD MM" if same day).
 */
export function formatDateRangeDDMM(startIso: string, endIso: string): string {
  const s = formatDateDDMM(startIso);
  const e = formatDateDDMM(endIso);
  if (!endIso || startIso === endIso) return s;
  return `${s} – ${e}`;
}

/**
 * Formats a timestamp ("YYYY-MM-DD HH:mm:ss") as "DD MM · HH:mm".
 */
export function formatTimestampDDMM(ts: string | undefined | null): string {
  if (!ts) return '—';
  const trimmed = ts.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/);
  if (match) {
    return `${match[3]} ${match[2]} · ${match[4]}`;
  }
  return formatDateDDMM(trimmed);
}

/**
 * Parses flexible date strings ("YYYY-MM-DD", "DD MM", "DD.MM.", "DD.MM.YYYY", "DD/MM/YYYY")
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
): InstructorPayrollSummary[] {
  const periodDates = enumerateDatesInRange(startIso, endIso);

  return instructors.map((instructor) => {
    const assigned = childrenList.filter((c) => c.currentInstructorId === instructor.id);
    const days: InstructorDayTeaching[] = [];
    const uniqueStudentIds = new Set<string>();
    let totalMinutes = 0;
    let hourlySlotMinutes = 0;
    let studentDays = 0;

    for (const dateIso of periodDates) {
      const activeToday = assigned.filter(
        (c) => c.startDate <= dateIso && dateIso <= c.endDate,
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

    // Cash collected by this instructor (within period by paidAt date, or if paidAt missing then startDate overlap)
    const cashPayments = childrenList.filter((c) => {
      if (!c.paid || c.paymentMethod !== 'GOTOVINA') return false;
      if (c.paidByInstructorId !== instructor.id) return false;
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
