import type {
  ChildRecord,
  DailyGroupSubstitution,
  InstructorProjectAssignment,
  Language,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import { enumerateDatesInRange, formatCompactDatesList, formatDateDDMM } from './dateFormat';

export interface DateLocationConflict {
  date: string;
  projectId: string;
  projectName: string;
  location: string;
}

/**
 * Checks whether assigning `instructorId` to `targetProject` on `candidateDates`
 * conflicts with any existing assignment on a DIFFERENT location/project on the same day.
 * Projects can overlap in dates, but an instructor CANNOT work at two locations at the same time.
 */
export function findInstructorLocationConflicts(
  instructorId: string,
  targetProject: SkiProject,
  candidateDates: string[],
  assignments: InstructorProjectAssignment[],
  projects: SkiProject[],
): DateLocationConflict[] {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const candidateSet = new Set(candidateDates);
  const conflicts: DateLocationConflict[] = [];

  for (const a of assignments) {
    if (a.instructorId !== instructorId) continue;
    if (a.projectId === targetProject.id) continue;

    const otherProject = projectMap.get(a.projectId);
    const otherLocation = otherProject?.location || a.location;

    // Block whenever the instructor is already booked on another project/location on the same date
    for (const d of a.dates) {
      if (candidateSet.has(d)) {
        conflicts.push({
          date: d,
          projectId: a.projectId,
          projectName: otherProject?.name || a.projectId,
          location: otherLocation,
        });
      }
    }
  }

  return conflicts.sort((a, b) => a.date.localeCompare(b.date));
}

export interface ChildInstructorEligibility {
  allowed: boolean;
  reasonSl: string;
  reasonEn: string;
  instructorAssignedDatesAtLocation: string[];
  instructorOtherLocations: string[];
}

/**
 * Strict location & date guard: verifies that `instructor` is assigned to the same
 * project/location as `child` (with at least one overlapping day).
 * Prevents assigning a child to an instructor on the wrong location!
 */
export function checkChildInstructorEligibility(
  child: ChildRecord,
  instructor: UserAccount,
  projects: SkiProject[],
  assignments: InstructorProjectAssignment[],
): ChildInstructorEligibility {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const childProject = projectMap.get(child.projectId);

  if (!childProject) {
    return {
      allowed: true,
      reasonSl: '',
      reasonEn: '',
      instructorAssignedDatesAtLocation: [],
      instructorOtherLocations: [],
    };
  }

  const instAssignments = assignments.filter((a) => a.instructorId === instructor.id);
  const childDates = enumerateDatesInRange(child.startDate, child.endDate);
  const childDateSet = new Set(childDates);

  // Matching assignment: same project OR same ski resort location
  const matchingAssignments = instAssignments.filter((a) => {
    const p = projectMap.get(a.projectId);
    const loc = (p?.location || a.location || '').trim().toLowerCase();
    return a.projectId === childProject.id || loc === childProject.location.trim().toLowerCase();
  });

  const otherLocations = Array.from(
    new Set(
      instAssignments
        .filter((a) => !matchingAssignments.includes(a) && a.dates.length > 0)
        .map((a) => projectMap.get(a.projectId)?.location || a.location)
        .filter(Boolean),
    ),
  );

  const matchingDates = Array.from(
    new Set(matchingAssignments.flatMap((a) => a.dates)),
  ).sort();

  if (matchingDates.length === 0) {
    const otherLocText =
      otherLocations.length > 0 ? otherLocations.join(', ') : 'brez lokacije';
    return {
      allowed: false,
      reasonSl: `Napačna lokacija: učitelj je na ${otherLocText} (otrok je na ${childProject.location})`,
      reasonEn: `Wrong location: instructor is at ${otherLocations.join(', ') || 'no location'} (child at ${childProject.location})`,
      instructorAssignedDatesAtLocation: [],
      instructorOtherLocations: otherLocations,
    };
  }

  const overlappingDates = matchingDates.filter((d) => childDateSet.has(d));
  if (childDates.length > 0 && overlappingDates.length === 0) {
    return {
      allowed: false,
      reasonSl: `Učitelj ni na lokaciji ${childProject.location} v terminu otroka (dodeljen: ${formatCompactDatesList(matchingDates, 'sl')})`,
      reasonEn: `Instructor not at ${childProject.location} during child's dates (assigned: ${formatCompactDatesList(matchingDates, 'en')})`,
      instructorAssignedDatesAtLocation: matchingDates,
      instructorOtherLocations: otherLocations,
    };
  }

  return {
    allowed: true,
    reasonSl: `${childProject.location} (${formatCompactDatesList(overlappingDates.length > 0 ? overlappingDates : matchingDates, 'sl')})`,
    reasonEn: `${childProject.location} (${formatCompactDatesList(overlappingDates.length > 0 ? overlappingDates : matchingDates, 'en')})`,
    instructorAssignedDatesAtLocation: matchingDates,
    instructorOtherLocations: otherLocations,
  };
}

/**
 * Checks batch eligibility for handing over/assigning multiple children to one instructor.
 */
export function checkBatchEligibility(
  childrenToTransfer: ChildRecord[],
  instructor: UserAccount,
  projects: SkiProject[],
  assignments: InstructorProjectAssignment[],
): ChildInstructorEligibility {
  if (childrenToTransfer.length === 0) {
    return {
      allowed: false,
      reasonSl: 'Ni izbranih otrok',
      reasonEn: 'No children selected',
      instructorAssignedDatesAtLocation: [],
      instructorOtherLocations: [],
    };
  }

  for (const child of childrenToTransfer) {
    const res = checkChildInstructorEligibility(child, instructor, projects, assignments);
    if (!res.allowed) {
      return res;
    }
  }

  return checkChildInstructorEligibility(childrenToTransfer[0], instructor, projects, assignments);
}

/**
 * Returns all projects & exact days an instructor is assigned to, sorted chronologically.
 */
export interface InstructorScheduleEntry {
  assignmentId: string;
  project: SkiProject;
  dates: string[];
  compactDates: string;
}

export function getInstructorSchedule(
  instructorId: string,
  projects: SkiProject[],
  assignments: InstructorProjectAssignment[],
): InstructorScheduleEntry[] {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const entries: InstructorScheduleEntry[] = [];

  for (const a of assignments) {
    if (a.instructorId !== instructorId || a.dates.length === 0) continue;
    const project = projectMap.get(a.projectId);
    if (!project) continue;
    const sortedDates = [...new Set(a.dates)].sort();
    entries.push({
      assignmentId: a.id,
      project,
      dates: sortedDates,
      compactDates: formatCompactDatesList(sortedDates),
    });
  }

  return entries.sort((a, b) => (a.dates[0] || '').localeCompare(b.dates[0] || ''));
}

export function getInstructorLocationsOnDate(
  instructorId: string,
  isoDate: string,
  projects: SkiProject[],
  assignments: InstructorProjectAssignment[],
): { project: SkiProject; location: string } | null {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  for (const a of assignments) {
    if (a.instructorId !== instructorId) continue;
    if (a.dates.includes(isoDate)) {
      const p = projectMap.get(a.projectId);
      if (p) return { project: p, location: p.location };
    }
  }
  return null;
}

export function formatConflictSummary(
  conflicts: DateLocationConflict[],
  lang: Language,
): string {
  if (conflicts.length === 0) return '';
  const items = conflicts.map(
    (c) => `${formatDateDDMM(c.date)} (${c.location} · ${c.projectName})`,
  );
  return lang === 'sl'
    ? `Konflikt lokacije na dni: ${items.join(', ')}. Učitelj ne more delati na dveh lokacijah hkrati.`
    : `Location conflict on: ${items.join(', ')}. Instructors cannot work at two locations at the same time.`;
}

export interface EffectiveChildInstructor {
  instructorId: string;
  instructorName: string;
  substitution: DailyGroupSubstitution | null;
}

/**
 * Resolves who is actually teaching `child` on `dateIso`, accounting for any active
 * single-day substitution (e.g., sick leave cover) without mutating the permanent roster.
 */
export function getEffectiveInstructorForChildOnDate(
  child: ChildRecord,
  dateIso: string,
  substitutions: DailyGroupSubstitution[],
): EffectiveChildInstructor {
  if (!child.currentInstructorId || !dateIso || substitutions.length === 0) {
    return {
      instructorId: child.currentInstructorId,
      instructorName: child.currentInstructorName,
      substitution: null,
    };
  }

  const match = substitutions.find(
    (sub) =>
      sub.dateIso === dateIso &&
      sub.fromInstructorId === child.currentInstructorId &&
      (sub.projectId === 'ALL' || sub.projectId === child.projectId) &&
      (sub.childIds.length === 0 || sub.childIds.includes(child.id)),
  );

  if (!match) {
    return {
      instructorId: child.currentInstructorId,
      instructorName: child.currentInstructorName,
      substitution: null,
    };
  }

  return {
    instructorId: match.toInstructorId,
    instructorName: match.toInstructorName,
    substitution: match,
  };
}

export interface GroupSwapEligibility {
  allowed: boolean;
  status: 'SAME_LOCATION' | 'FREE' | 'CONFLICT';
  conflicts: DateLocationConflict[];
  labelSl: string;
  labelEn: string;
}

/**
 * Checks whether `targetInstructor` can substitute/take over a group in `targetProject`
 * on `targetDates`. Blocks strictly if the target instructor is assigned to a different
 * location on any of `targetDates`. Allows both instructors already on the same location
 * and instructors who are free on those dates (dates will be automatically added).
 */
export function checkGroupSwapEligibility(
  targetInstructor: UserAccount,
  targetProject: SkiProject | null,
  targetDates: string[],
  assignments: InstructorProjectAssignment[],
  projects: SkiProject[],
): GroupSwapEligibility {
  if (!targetProject || targetDates.length === 0) {
    return {
      allowed: true,
      status: 'FREE',
      conflicts: [],
      labelSl: 'Razpoložljiv učitelj',
      labelEn: 'Available instructor',
    };
  }

  const conflicts = findInstructorLocationConflicts(
    targetInstructor.id,
    targetProject,
    targetDates,
    assignments,
    projects,
  );

  if (conflicts.length > 0) {
    const conflictSummary = conflicts
      .slice(0, 3)
      .map((c) => `${formatDateDDMM(c.date)} (${c.location})`)
      .join(', ');
    const more = conflicts.length > 3 ? ` +${conflicts.length - 3}` : '';
    return {
      allowed: false,
      status: 'CONFLICT',
      conflicts,
      labelSl: `Zaseden na drugi lokaciji: ${conflictSummary}${more}`,
      labelEn: `Booked at another location: ${conflictSummary}${more}`,
    };
  }

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const dateSet = new Set(targetDates);
  const onSameLocation = assignments.some((a) => {
    if (a.instructorId !== targetInstructor.id) return false;
    const p = projectMap.get(a.projectId);
    const loc = (p?.location || a.location || '').trim().toLowerCase();
    const isSame =
      a.projectId === targetProject.id ||
      loc === targetProject.location.trim().toLowerCase();
    return isSame && a.dates.some((d) => dateSet.has(d));
  });

  if (onSameLocation) {
    return {
      allowed: true,
      status: 'SAME_LOCATION',
      conflicts: [],
      labelSl: `Že na lokaciji ${targetProject.location}`,
      labelEn: `Already at ${targetProject.location}`,
    };
  }

  return {
    allowed: true,
    status: 'FREE',
    conflicts: [],
    labelSl: `Prost (doda se na ${targetProject.location})`,
    labelEn: `Free (will be assigned to ${targetProject.location})`,
  };
}
