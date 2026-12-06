import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Lock,
  MapPin,
  RefreshCw,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import type {
  ChildRecord,
  InstructorProjectAssignment,
  Language,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import {
  enumerateDatesInRange,
  formatCompactDatesList,
  formatDateDDMM,
  formatDateRangeDDMM,
} from '../utils/dateFormat';
import { checkGroupSwapEligibility, getInstructorSchedule } from '../utils/projectRules';

export type GroupSwapMode = 'SINGLE_DAY' | 'FULL_COURSE';

export interface GroupSwapPayload {
  mode: GroupSwapMode;
  fromInstructor: UserAccount;
  toInstructor: UserAccount;
  projectId: string;
  dateIso: string;
  targetDates: string[];
  affectedChildIds: string[];
  reason: string;
}

interface GroupSwapModalProps {
  initialInstructor?: UserAccount | null;
  initialProjectId?: string;
  initialDateIso?: string;
  todayIso: string;
  instructors: UserAccount[];
  childrenList: ChildRecord[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  lang: Language;
  onClose: () => void;
  onConfirmSwap: (payload: GroupSwapPayload) => void;
}

const REASON_PRESETS_SL = ['Bolniška', 'Poškodba', 'Odsotnost', 'Prerazporeditev'];
const REASON_PRESETS_EN = ['Sick leave', 'Injury', 'Absence', 'Reassignment'];

export const GroupSwapModal: React.FC<GroupSwapModalProps> = ({
  initialInstructor,
  initialProjectId,
  initialDateIso,
  todayIso,
  instructors,
  childrenList,
  projects,
  assignments,
  lang,
  onClose,
  onConfirmSwap,
}) => {
  const activeInstructors = useMemo(
    () => instructors.filter((u) => u.role === 'UCITELJ' && u.active),
    [instructors],
  );

  const [fromInstructorId, setFromInstructorId] = useState<string>(
    initialInstructor?.id || activeInstructors[0]?.id || '',
  );
  const [mode, setMode] = useState<GroupSwapMode>('SINGLE_DAY');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId || '');
  const [dateIso, setDateIso] = useState<string>(initialDateIso || todayIso);
  const [toInstructorId, setToInstructorId] = useState<string>('');
  const [reasonPreset, setReasonPreset] = useState<string>(
    lang === 'sl' ? REASON_PRESETS_SL[0] : REASON_PRESETS_EN[0],
  );
  const [customNote, setCustomNote] = useState<string>('');

  const fromInstructor = useMemo(
    () => activeInstructors.find((u) => u.id === fromInstructorId) || null,
    [activeInstructors, fromInstructorId],
  );

  // Projects relevant to fromInstructor (via children or assignments)
  const relevantProjects = useMemo(() => {
    if (!fromInstructor) return projects;
    const childProjIds = new Set(
      childrenList
        .filter((c) => c.currentInstructorId === fromInstructor.id)
        .map((c) => c.projectId),
    );
    const assignProjIds = new Set(
      assignments
        .filter((a) => a.instructorId === fromInstructor.id && a.dates.length > 0)
        .map((a) => a.projectId),
    );
    const combined = projects.filter((p) => childProjIds.has(p.id) || assignProjIds.has(p.id));
    return combined.length > 0 ? combined : projects;
  }, [fromInstructor, childrenList, assignments, projects]);

  // Keep selectedProjectId synced when source instructor changes
  useEffect(() => {
    if (
      selectedProjectId &&
      relevantProjects.some((p) => p.id === selectedProjectId)
    ) {
      return;
    }
    setSelectedProjectId(relevantProjects[0]?.id || '');
  }, [relevantProjects, selectedProjectId]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId],
  );

  // Available dates for the active project (from instructor's assignment or project range)
  const projectDates = useMemo(() => {
    if (!activeProject) return [todayIso];
    const fromAssign = assignments.find(
      (a) => a.instructorId === fromInstructorId && a.projectId === activeProject.id,
    );
    const range = enumerateDatesInRange(activeProject.startDate, activeProject.endDate);
    if (fromAssign && fromAssign.dates.length > 0) {
      return [...new Set([...fromAssign.dates, ...range])].sort();
    }
    return range.length > 0 ? range : [todayIso];
  }, [activeProject, assignments, fromInstructorId, todayIso]);

  // Ensure dateIso stays sensible when project changes
  useEffect(() => {
    if (!activeProject) return;
    if (dateIso >= activeProject.startDate && dateIso <= activeProject.endDate) return;
    if (todayIso >= activeProject.startDate && todayIso <= activeProject.endDate) {
      setDateIso(todayIso);
    } else if (projectDates.length > 0) {
      setDateIso(projectDates[0]);
    }
  }, [activeProject, projectDates, dateIso, todayIso]);

  // Target dates that the replacement instructor must cover without location conflicts
  const targetDates = useMemo(() => {
    if (mode === 'SINGLE_DAY') {
      return dateIso ? [dateIso] : [];
    }
    if (!activeProject || !fromInstructor) return [];
    const fromAssign = assignments.find(
      (a) => a.instructorId === fromInstructor.id && a.projectId === activeProject.id,
    );
    if (fromAssign && fromAssign.dates.length > 0) {
      // Transfer from today forward if project is currently active, otherwise all assigned dates
      const futureOrToday = fromAssign.dates.filter((d) => d >= todayIso).sort();
      return futureOrToday.length > 0 ? futureOrToday : [...fromAssign.dates].sort();
    }
    // Fallback to union of children dates in that project
    const childDates = new Set<string>();
    childrenList
      .filter(
        (c) => c.currentInstructorId === fromInstructor.id && c.projectId === activeProject.id,
      )
      .forEach((c) => {
        enumerateDatesInRange(c.startDate, c.endDate).forEach((d) => childDates.add(d));
      });
    const sorted = [...childDates].sort();
    return sorted.length > 0
      ? sorted
      : enumerateDatesInRange(activeProject.startDate, activeProject.endDate);
  }, [mode, dateIso, activeProject, fromInstructor, assignments, childrenList, todayIso]);

  // Affected children for preview & submission
  const affectedChildren = useMemo(() => {
    if (!fromInstructor) return [];
    return childrenList.filter((c) => {
      if (c.currentInstructorId !== fromInstructor.id) return false;
      if (activeProject && c.projectId !== activeProject.id) return false;
      if (mode === 'SINGLE_DAY' && dateIso) {
        return c.startDate <= dateIso && dateIso <= c.endDate;
      }
      return true;
    });
  }, [fromInstructor, childrenList, activeProject, mode, dateIso]);

  // Candidate replacement instructors with strict location-conflict check
  const candidates = useMemo(() => {
    return activeInstructors
      .filter((u) => u.id !== fromInstructorId)
      .map((candidate) => {
        const eligibility = checkGroupSwapEligibility(
          candidate,
          activeProject,
          targetDates,
          assignments,
          projects,
        );
        const childCount = childrenList.filter(
          (c) =>
            c.currentInstructorId === candidate.id &&
            (!activeProject || c.projectId === activeProject.id),
        ).length;
        return { candidate, eligibility, childCount };
      })
      .sort((a, b) => {
        // Allowed same-location first, then free, then conflicted
        const rank = (s: 'SAME_LOCATION' | 'FREE' | 'CONFLICT') =>
          s === 'SAME_LOCATION' ? 0 : s === 'FREE' ? 1 : 2;
        return rank(a.eligibility.status) - rank(b.eligibility.status);
      });
  }, [activeInstructors, fromInstructorId, activeProject, targetDates, assignments, projects, childrenList]);

  // Clear invalid selection if mode/date changed and made previously selected target conflicted
  useEffect(() => {
    if (!toInstructorId) return;
    const chosen = candidates.find((c) => c.candidate.id === toInstructorId);
    if (!chosen || !chosen.eligibility.allowed) {
      setToInstructorId('');
    }
  }, [candidates, toInstructorId]);

  const selectedCandidate = candidates.find((c) => c.candidate.id === toInstructorId) || null;
  const fromSchedule = useMemo(
    () => (fromInstructor ? getInstructorSchedule(fromInstructor.id, projects, assignments) : []),
    [fromInstructor, projects, assignments],
  );

  const canSubmit = Boolean(
    fromInstructor &&
      selectedCandidate &&
      selectedCandidate.eligibility.allowed &&
      (mode === 'FULL_COURSE' || Boolean(dateIso)),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !fromInstructor || !selectedCandidate) return;
    const combinedReason = [reasonPreset, customNote.trim()].filter(Boolean).join(' — ');
    onConfirmSwap({
      mode,
      fromInstructor,
      toInstructor: selectedCandidate.candidate,
      projectId: activeProject?.id || 'ALL',
      dateIso,
      targetDates,
      affectedChildIds: affectedChildren.map((c) => c.id),
      reason: combinedReason || (lang === 'sl' ? 'Bolniška' : 'Sick leave'),
    });
  };

  const presets = lang === 'sl' ? REASON_PRESETS_SL : REASON_PRESETS_EN;

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1B2B]/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-[#F8FAFC]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B1B2B] truncate">
                {lang === 'sl'
                  ? 'Menjava učitelja za skupino'
                  : 'Swap / Substitute Group Instructor'}
              </h2>
              <p className="text-xs text-slate-600 truncate">
                {lang === 'sl'
                  ? 'Bolniška ali odsotnost — za en dan ali celoten tečaj'
                  : 'Sick leave or absence — single day cover or full course'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* 1. Outgoing Instructor & Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                {lang === 'sl' ? 'Odsoten / bolan učitelj' : 'Absent / sick instructor'}
              </label>
              <select
                value={fromInstructorId}
                onChange={(e) => {
                  setFromInstructorId(e.target.value);
                  setToInstructorId('');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#0B1B2B]"
              >
                {activeInstructors.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.fullName} {inst.groupName ? `(${inst.groupName})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                {lang === 'sl' ? 'Projekt / lokacija' : 'Project / location'}
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => {
                  setSelectedProjectId(e.target.value);
                  setToInstructorId('');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#0B1B2B]"
              >
                {relevantProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.location} · {formatDateRangeDDMM(p.startDate, p.endDate)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. Mode selector: Single Day vs Full Course */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              {lang === 'sl' ? 'Trajanje menjave' : 'Swap duration'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('SINGLE_DAY')}
                className={`text-left p-3 rounded-xl border-2 transition ${
                  mode === 'SINGLE_DAY'
                    ? 'border-[#EA580C] bg-orange-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#0B1B2B]">
                    {lang === 'sl' ? 'Samo za izbrani dan' : 'Single day cover'}
                  </span>
                  <Calendar
                    className={`w-4 h-4 ${
                      mode === 'SINGLE_DAY' ? 'text-[#EA580C]' : 'text-slate-400'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  {lang === 'sl'
                    ? 'Začasno nadomeščanje (npr. enodnevna bolniška). Ostale dni tečaja obdrži prvotni učitelj.'
                    : 'Temporary cover (e.g. 1-day sick leave). Original instructor keeps remaining course days.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('FULL_COURSE')}
                className={`text-left p-3 rounded-xl border-2 transition ${
                  mode === 'FULL_COURSE'
                    ? 'border-[#0B1B2B] bg-slate-100/90'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#0B1B2B]">
                    {lang === 'sl' ? 'Za celoten tečaj' : 'For entire course'}
                  </span>
                  <Users
                    className={`w-4 h-4 ${
                      mode === 'FULL_COURSE' ? 'text-[#0B1B2B]' : 'text-slate-400'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  {lang === 'sl'
                    ? 'Trajni prevzem celotne skupine in preostalih dni projekta na nadomestnega učitelja.'
                    : 'Permanent transfer of the entire group and remaining project days to replacement.'}
                </p>
              </button>
            </div>
          </div>

          {/* 3. Date selector (Single Day) OR Target Days Summary (Full Course) */}
          {mode === 'SINGLE_DAY' ? (
            <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0B1B2B]">
                  {lang === 'sl'
                    ? `Dan nadomeščanja: ${formatDateDDMM(dateIso)}`
                    : `Substitution date: ${formatDateDDMM(dateIso)}`}
                </span>
                <input
                  type="date"
                  value={dateIso}
                  onChange={(e) => setDateIso(e.target.value)}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1B2B]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {projectDates.slice(0, 10).map((d) => {
                  const selected = d === dateIso;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDateIso(d)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-xs font-mono font-bold border transition ${
                        selected
                          ? 'bg-[#EA580C] text-white border-[#EA580C]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {formatDateDDMM(d)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#0B1B2B]">
                {lang === 'sl' ? 'Dnevi prenosa:' : 'Dates transferred:'}{' '}
                <span className="font-mono text-sky-900">
                  {formatCompactDatesList(targetDates)}
                </span>
              </span>
              {activeProject && (
                <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                  {activeProject.location}
                </span>
              )}
            </div>
          )}

          {/* 4. Affected Group Preview */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-extrabold text-[#0B1B2B] inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#EA580C]" />
                {lang === 'sl'
                  ? `Zajeti otroci v skupini (${affectedChildren.length})`
                  : `Affected group children (${affectedChildren.length})`}
              </span>
              {fromSchedule.length > 0 && (
                <span className="text-[11px] font-mono text-slate-500">
                  {fromInstructor?.groupName || ''}
                </span>
              )}
            </div>
            {affectedChildren.length === 0 ? (
              <p className="text-xs text-slate-500">
                {lang === 'sl'
                  ? 'Na izbrani termin učitelj nima aktivnih otrok v tem projektu — zamenjan bo samo razpored lokacije.'
                  : 'Instructor has no active children in this project on the chosen date(s) — only location schedule will transfer.'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {affectedChildren.map((child) => (
                  <span
                    key={child.id}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1B2B] bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5"
                  >
                    <span>{child.fullName}</span>
                    <span className="text-[10px] text-slate-500">
                      ({translateSkillLevel(child.skillLevel, lang)})
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 5. Reason */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              {lang === 'sl' ? 'Razlog menjave' : 'Reason for swap'}
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReasonPreset(preset)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 transition ${
                    reasonPreset === preset
                      ? 'bg-amber-100 text-amber-950 border-amber-400'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {preset === presets[0] && <Stethoscope className="w-3.5 h-3.5" />}
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder={
                lang === 'sl'
                  ? 'Dodatna opomba za nadomestnega učitelja (npr. zbirno mesto, posebnosti)...'
                  : 'Optional note for replacement instructor...'
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs text-[#0B1B2B]"
            />
          </div>

          {/* 6. Replacement Instructor List with Strict Location Guards */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {lang === 'sl' ? 'Izberi nadomestnega učitelja' : 'Select replacement instructor'}
              </label>
              <span className="text-[11px] font-semibold text-slate-500">
                {lang === 'sl'
                  ? 'Konflikti drugih lokacij so zaklenjeni'
                  : 'Other-location conflicts are locked'}
              </span>
            </div>

            {candidates.length === 0 ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                {lang === 'sl'
                  ? 'Ni drugih aktivnih učiteljev. Najprej dodaj novega učitelja.'
                  : 'No other active instructors available. Add a new instructor first.'}
              </div>
            ) : (
              <div className="space-y-2">
                {candidates.map(({ candidate, eligibility, childCount }) => {
                  const selected = candidate.id === toInstructorId;
                  const disabled = !eligibility.allowed;
                  return (
                    <button
                      key={candidate.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setToInstructorId(candidate.id)}
                      className={`w-full text-left p-3 rounded-xl border-2 transition flex items-center justify-between gap-3 ${
                        disabled
                          ? 'bg-red-50/40 border-red-200/80 opacity-75 cursor-not-allowed'
                          : selected
                            ? 'bg-emerald-50 border-emerald-600'
                            : 'bg-white border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-[#0B1B2B]">
                            {candidate.fullName}
                          </span>
                          {candidate.groupLevel && (
                            <span className="text-[11px] font-semibold text-slate-600">
                              · {translateSkillLevel(candidate.groupLevel, lang)}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-slate-500">
                            · {childCount}{' '}
                            {lang === 'sl' ? 'otrok v projektu' : 'children in project'}
                          </span>
                        </div>
                        <div
                          className={`text-xs font-semibold mt-0.5 flex items-center gap-1.5 ${
                            eligibility.status === 'CONFLICT'
                              ? 'text-red-700'
                              : eligibility.status === 'SAME_LOCATION'
                                ? 'text-emerald-700'
                                : 'text-sky-700'
                          }`}
                        >
                          {eligibility.status === 'CONFLICT' ? (
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{lang === 'sl' ? eligibility.labelSl : eligibility.labelEn}</span>
                        </div>
                      </div>

                      {selected && (
                        <span className="text-xs font-extrabold text-emerald-800 shrink-0">
                          {lang === 'sl' ? 'IZBRAN' : 'SELECTED'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {candidates.every((c) => !c.eligibility.allowed) && candidates.length > 0 && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-900">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>
                {lang === 'sl'
                  ? 'Vsi ostali učitelji so na te dni že razporejeni na drugih lokacijah. Za nadomeščanje sprosti dan pri učitelju ali dodaj novega učitelja.'
                  : 'All other instructors are booked at other locations on these dates. Free up a day or add a new instructor.'}
              </span>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            {lang === 'sl' ? 'Prekliči' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-sm font-extrabold inline-flex items-center gap-2 transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>
              {mode === 'SINGLE_DAY'
                ? lang === 'sl'
                  ? `Potrdi nadomeščanje (${formatDateDDMM(dateIso)})`
                  : `Confirm Cover (${formatDateDDMM(dateIso)})`
                : lang === 'sl'
                  ? 'Potrdi menjavo za celoten tečaj'
                  : 'Confirm Full Course Swap'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
