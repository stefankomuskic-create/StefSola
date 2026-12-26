import React, { useMemo, useState } from 'react';
import {
  Backpack,
  Banknote,
  CableCar,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  FolderKanban,
  HeartPulse,
  MapPin,
  Phone,
  RefreshCw,
  Stethoscope,
  Ticket,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import type {
  ChildRecord,
  DailyGroupSubstitution,
  InstructorProjectAssignment,
  Language,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import {
  enumerateDatesInRange,
  formatBirthDate,
  formatDateDDMM,
  formatDateRangeDDMM,
} from '../utils/dateFormat';
import {
  getEffectiveInstructorForChildOnDate,
  getInstructorSchedule,
} from '../utils/projectRules';

export type OperationsSubTab = 'payments' | 'equipment' | 'passes' | 'safety';

interface InstructorCoveragePanelProps {
  instructors: UserAccount[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  substitutions: DailyGroupSubstitution[];
  childrenList: ChildRecord[];
  selectedProjectId: string;
  selectedDayIso: string;
  lang: Language;
  onOpenProjectManager: (projectId?: string) => void;
  onInspectInstructorRoster: (instructorId: string, dayIso?: string, projectId?: string) => void;
  onOpenGroupSwap: (
    instructor: UserAccount,
    opts?: { dateIso?: string; projectId?: string },
  ) => void;
  onOpenRemoveInstructor: (instructor: UserAccount) => void;
  onCancelSubstitution: (subId: string) => void;
}

export const InstructorCoveragePanel: React.FC<InstructorCoveragePanelProps> = ({
  instructors,
  projects,
  assignments,
  substitutions,
  childrenList,
  selectedProjectId,
  selectedDayIso,
  lang,
  onOpenProjectManager,
  onInspectInstructorRoster,
  onOpenGroupSwap,
  onOpenRemoveInstructor,
  onCancelSubstitution,
}) => {
  const [locationFilter, setLocationFilter] = useState<string>('ALL');

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const uniqueLocations = useMemo(() => {
    const locs = new Set<string>();
    projects.forEach((p) => {
      if (p.location) locs.add(p.location);
    });
    return Array.from(locs).sort();
  }, [projects]);

  const matrixDates = useMemo(() => {
    if (selectedDayIso !== 'ALL') return [selectedDayIso];
    const activeProjects = projects.filter((p) => {
      if (selectedProjectId !== 'ALL' && p.id !== selectedProjectId) return false;
      if (locationFilter !== 'ALL' && p.location !== locationFilter) return false;
      return true;
    });
    const set = new Set<string>();
    activeProjects.forEach((p) => {
      enumerateDatesInRange(p.startDate, p.endDate).forEach((d) => set.add(d));
    });
    return Array.from(set).sort().slice(0, 14);
  }, [projects, selectedProjectId, selectedDayIso, locationFilter]);

  const filteredInstructors = useMemo(() => {
    return instructors.filter((inst) => {
      if (selectedProjectId === 'ALL' && locationFilter === 'ALL' && selectedDayIso === 'ALL') {
        return true;
      }
      const instAssignments = assignments.filter(
        (a) => a.instructorId === inst.id && a.dates.length > 0,
      );
      return instAssignments.some((a) => {
        const proj = projectMap.get(a.projectId);
        if (!proj) return false;
        if (selectedProjectId !== 'ALL' && proj.id !== selectedProjectId) return false;
        if (locationFilter !== 'ALL' && proj.location !== locationFilter) return false;
        if (selectedDayIso !== 'ALL' && !a.dates.includes(selectedDayIso)) return false;
        return true;
      });
    });
  }, [instructors, assignments, projectMap, selectedProjectId, locationFilter, selectedDayIso]);

  const getCellInfo = (instructorId: string, dateIso: string) => {
    const matchingAsg = assignments.find(
      (a) => a.instructorId === instructorId && a.dates.includes(dateIso),
    );
    const proj = matchingAsg ? projectMap.get(matchingAsg.projectId) : undefined;
    const subOut = substitutions.find(
      (s) => s.dateIso === dateIso && s.fromInstructorId === instructorId,
    );
    const subIn = substitutions.find(
      (s) => s.dateIso === dateIso && s.toInstructorId === instructorId,
    );
    const kidsOnDay = childrenList.filter((c) => {
      if (!(c.startDate <= dateIso && dateIso <= c.endDate)) return false;
      const eff = getEffectiveInstructorForChildOnDate(c, dateIso, substitutions);
      if (eff.instructorId !== instructorId) return false;
      if (proj && c.projectId !== proj.id) return false;
      return true;
    });
    return { proj, kidsCount: kidsOnDay.length, subOut, subIn };
  };

  const visibleSubstitutions = useMemo(() => {
    return substitutions
      .filter((s) => {
        if (selectedDayIso !== 'ALL' && s.dateIso !== selectedDayIso) return false;
        if (selectedProjectId !== 'ALL' && s.projectId !== 'ALL' && s.projectId !== selectedProjectId) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  }, [substitutions, selectedDayIso, selectedProjectId]);

  return (
    <div className="space-y-4">
      {/* Location filter + Header bar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#0B1B2B]">
            {lang === 'sl'
              ? 'Pregled učiteljev po dnevu, lokaciji in projektu'
              : 'Instructor Coverage by Day, Location & Project'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'sl'
              ? 'Kliknite na celico dneva za vpogled v razporejene otroke ali na gumb za urejanje razporeda lokacij.'
              : 'Click any day cell to inspect assigned students or open the location allocator.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setLocationFilter('ALL')}
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                locationFilter === 'ALL'
                  ? 'bg-white text-[#0B1B2B] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1B2B]'
              }`}
            >
              {lang === 'sl' ? 'Vse lokacije' : 'All locations'}
            </button>
            {uniqueLocations.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocationFilter(loc)}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  locationFilter === loc
                    ? 'bg-white text-[#EA580C] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1B2B]'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpenProjectManager(selectedProjectId)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#EA580C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#C2410C] whitespace-nowrap"
          >
            <FolderKanban className="w-4 h-4 shrink-0" />
            <span>{lang === 'sl' ? 'Uredi lokacije' : 'Edit locations'}</span>
          </button>
        </div>
      </div>

      {/* Active Daily Substitutions Strip */}
      {visibleSubstitutions.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 space-y-2">
          <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
            <Stethoscope className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {lang === 'sl'
                ? `Aktivna dnevna nadomeščanja (${visibleSubstitutions.length})`
                : `Active Daily Substitutions (${visibleSubstitutions.length})`}
            </span>
          </div>
          <div className="space-y-1.5">
            {visibleSubstitutions.map((sub) => {
              const proj = projectMap.get(sub.projectId);
              return (
                <div
                  key={sub.id}
                  className="rounded-xl bg-white border border-amber-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-extrabold text-[#EA580C]">
                      {formatDateDDMM(sub.dateIso)}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-bold text-slate-600 line-through">
                      {sub.fromInstructorName}
                    </span>
                    <span className="font-extrabold text-[#0B1B2B]">→ {sub.toInstructorName}</span>
                    {proj && (
                      <span className="text-slate-500">({proj.location})</span>
                    )}
                    <span className="text-amber-800 font-semibold">· {sub.reason}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCancelSubstitution(sub.id)}
                    className="min-h-[30px] px-2.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Undo2 className="w-3 h-3" />
                    <span>{lang === 'sl' ? 'Prekliči' : 'Revert'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day × Instructor Allocation Matrix */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#0B1B2B]">
            {lang === 'sl' ? 'Matrika razporeda učiteljev po dnevih' : 'Daily Instructor Allocation Matrix'}
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {filteredInstructors.length} {lang === 'sl' ? 'učiteljev' : 'instructors'} · {matrixDates.length}{' '}
            {lang === 'sl' ? 'dni' : 'days'}
          </span>
        </div>

        {filteredInstructors.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {lang === 'sl'
              ? 'Za izbran filter dneva, lokacije in projekta ni dodeljenih učiteljev.'
              : 'No instructors assigned for the selected day, location, and project.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
                  <th className="py-2.5 px-3.5 font-extrabold sticky left-0 bg-slate-50 z-10 min-w-[170px]">
                    {lang === 'sl' ? 'Učitelj / Skupina' : 'Instructor / Group'}
                  </th>
                  {matrixDates.map((d) => (
                    <th
                      key={d}
                      className="py-2.5 px-2.5 font-mono font-extrabold text-center whitespace-nowrap min-w-[96px]"
                    >
                      {formatDateDDMM(d)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInstructors.map((inst) => (
                  <tr key={inst.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3.5 sticky left-0 bg-white z-10 border-r border-slate-100">
                      <div className="font-extrabold text-[#0B1B2B] truncate">{inst.fullName}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {inst.groupLevel ? translateSkillLevel(inst.groupLevel, lang) : '—'} ·{' '}
                        {inst.groupName || '—'}
                      </div>
                    </td>
                    {matrixDates.map((d) => {
                      const { proj, kidsCount, subOut, subIn } = getCellInfo(inst.id, d);
                      const matchesLoc =
                        locationFilter === 'ALL' || (proj && proj.location === locationFilter);
                      const matchesProj =
                        selectedProjectId === 'ALL' || (proj && proj.id === selectedProjectId);

                      if (subOut) {
                        return (
                          <td key={d} className="py-2 px-1.5 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenGroupSwap(inst, {
                                  dateIso: d,
                                  projectId: subOut.projectId !== 'ALL' ? subOut.projectId : undefined,
                                })
                              }
                              className="w-full py-1.5 px-2 rounded-lg border border-amber-300 bg-amber-50 text-left hover:border-amber-500 transition"
                            >
                              <div className="text-[10px] font-extrabold text-amber-900 truncate">
                                {lang === 'sl' ? 'Nadom.' : 'Cover'} → {subOut.toInstructorName.split(' ')[0]}
                              </div>
                              <div className="text-[10px] font-semibold text-amber-700 truncate">
                                {subOut.reason}
                              </div>
                            </button>
                          </td>
                        );
                      }

                      if (!proj) {
                        return (
                          <td key={d} className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => onOpenProjectManager(selectedProjectId)}
                              className="w-full py-1.5 px-2 rounded-lg text-[11px] text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                            >
                              {lang === 'sl' ? 'Prost' : 'Free'}
                            </button>
                          </td>
                        );
                      }

                      const dimmed = !matchesLoc || !matchesProj;
                      return (
                        <td key={d} className="py-2 px-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => onInspectInstructorRoster(inst.id, d, proj.id)}
                            className={`w-full py-1.5 px-2 rounded-lg border text-left transition ${
                              dimmed
                                ? 'bg-slate-50 border-slate-200 opacity-45'
                                : subIn
                                  ? 'bg-orange-50/80 border-orange-300 hover:border-[#EA580C]'
                                  : 'bg-emerald-50/70 border-emerald-200 hover:border-[#EA580C]'
                            }`}
                          >
                            <div className="text-[11px] font-extrabold text-[#0B1B2B] truncate">
                              {proj.location}
                            </div>
                            <div className="text-[10px] font-mono tabular-nums text-[#15803D] font-bold truncate">
                              {kidsCount} {lang === 'sl' ? 'otrok' : 'kids'}
                              {subIn ? (lang === 'sl' ? ' · +nad.' : ' · +cov') : ''}
                            </div>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detailed Instructor Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredInstructors.map((inst) => {
          const schedule = getInstructorSchedule(inst.id, projects, assignments);
          const matchingKids = childrenList.filter((c) => {
            if (c.currentInstructorId !== inst.id) return false;
            if (selectedProjectId !== 'ALL' && c.projectId !== selectedProjectId) return false;
            if (selectedDayIso !== 'ALL' && !(c.startDate <= selectedDayIso && selectedDayIso <= c.endDate)) {
              return false;
            }
            if (locationFilter !== 'ALL') {
              const p = projectMap.get(c.projectId);
              if (p?.location !== locationFilter) return false;
            }
            return true;
          });
          const onSnowCount = matchingKids.filter((c) => c.status === 'Na snegu').length;

          return (
            <div
              key={inst.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm sm:text-base font-extrabold text-[#0B1B2B]">
                      {inst.fullName}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5 flex items-center flex-wrap gap-x-1.5">
                      <span className="font-bold text-[#EA580C]">
                        {inst.groupLevel ? translateSkillLevel(inst.groupLevel, lang) : '—'}
                      </span>
                      <span>·</span>
                      <span>{inst.groupName || '—'}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {inst.currentSlope}
                      </span>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-base font-extrabold text-[#0B1B2B]">
                      {onSnowCount}/{matchingKids.length}
                    </div>
                    <div className="text-[10px] font-bold text-slate-500">
                      {lang === 'sl' ? 'na snegu' : 'on snow'}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1 text-xs">
                  {schedule.length === 0 ? (
                    <div className="text-amber-700 font-bold">
                      {lang === 'sl' ? 'Ni dodeljen na noben projekt' : 'No project assigned'}
                    </div>
                  ) : (
                    schedule.map((entry) => (
                      <div
                        key={entry.assignmentId}
                        className="flex items-center justify-between gap-2 text-slate-700"
                      >
                        <span className="font-bold text-[#0B1B2B] truncate">
                          {entry.project.name} ({entry.project.location})
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#15803D] shrink-0">
                          {entry.compactDates} ({entry.dates.length}d)
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <a
                  href={`tel:${inst.phone}`}
                  className="text-xs font-mono font-bold text-slate-600 hover:text-[#0B1B2B] inline-flex items-center gap-1"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{inst.phone}</span>
                </a>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenGroupSwap(inst, {
                        dateIso: selectedDayIso !== 'ALL' ? selectedDayIso : undefined,
                        projectId: selectedProjectId !== 'ALL' ? selectedProjectId : undefined,
                      })
                    }
                    className="min-h-[36px] px-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-extrabold text-amber-950 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>{lang === 'sl' ? 'Zamenjaj' : 'Swap'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProjectManager(selectedProjectId)}
                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0B1B2B] whitespace-nowrap"
                  >
                    {lang === 'sl' ? 'Dnevi' : 'Days'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onInspectInstructorRoster(
                        inst.id,
                        selectedDayIso !== 'ALL' ? selectedDayIso : undefined,
                        selectedProjectId !== 'ALL' ? selectedProjectId : undefined,
                      )
                    }
                    className="min-h-[36px] px-2.5 rounded-lg bg-[#0B1B2B] text-white text-xs font-bold hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{lang === 'sl' ? 'Otroci' : 'Students'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRemoveInstructor(inst)}
                    title={lang === 'sl' ? 'Odstrani učitelja' : 'Remove instructor'}
                    aria-label={lang === 'sl' ? 'Odstrani učitelja' : 'Remove instructor'}
                    className="min-h-[36px] min-w-[36px] px-2 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 inline-flex items-center justify-center transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface EquipmentAndPaymentsPanelProps {
  childrenList: ChildRecord[];
  projects: SkiProject[];
  initialSubTab?: OperationsSubTab;
  lang: Language;
  onOpenChildDetail: (child: ChildRecord) => void;
  onOpenCashPayment: (child: ChildRecord) => void;
  onQuickTogglePaidTransfer: (child: ChildRecord) => void;
  onQuickToggleSkiPass: (child: ChildRecord) => void;
  onQuickToggleRental: (child: ChildRecord) => void;
}

export const EquipmentAndPaymentsPanel: React.FC<EquipmentAndPaymentsPanelProps> = ({
  childrenList,
  projects,
  initialSubTab = 'payments',
  lang,
  onOpenChildDetail,
  onOpenCashPayment,
  onQuickTogglePaidTransfer,
  onQuickToggleSkiPass,
  onQuickToggleRental,
}) => {
  const [subTab, setSubTab] = useState<OperationsSubTab>(initialSubTab);
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'UNPAID' | 'PAID' | 'CASH'>('ALL');
  const [gearFilter, setGearFilter] = useState<'RENTAL' | 'OWN' | 'ALL'>('RENTAL');
  const [passFilter, setPassFilter] = useState<'MISSING' | 'HAS' | 'ALL'>('MISSING');

  // Sync external focus change (e.g. clicking shortcut to Equipment or Passes)
  React.useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const financeStats = useMemo(() => {
    let totalEur = 0;
    let paidEur = 0;
    let unpaidEur = 0;
    let cashEur = 0;
    let transferEur = 0;
    let unpaidCount = 0;

    for (const c of childrenList) {
      const price = c.priceEur || 0;
      totalEur += price;
      if (c.paid) {
        paidEur += price;
        if (c.paymentMethod === 'GOTOVINA') cashEur += price;
        else transferEur += price;
      } else {
        unpaidEur += price;
        unpaidCount += 1;
      }
    }
    return { totalEur, paidEur, unpaidEur, cashEur, transferEur, unpaidCount };
  }, [childrenList]);

  const rentalList = useMemo(
    () =>
      childrenList.filter((c) => {
        if (gearFilter === 'RENTAL') return c.rentalEquipment;
        if (gearFilter === 'OWN') return !c.rentalEquipment;
        return true;
      }),
    [childrenList, gearFilter],
  );

  const passList = useMemo(
    () =>
      childrenList.filter((c) => {
        if (passFilter === 'MISSING') return !c.hasSkiPass;
        if (passFilter === 'HAS') return c.hasSkiPass;
        return true;
      }),
    [childrenList, passFilter],
  );

  const paymentList = useMemo(
    () =>
      childrenList.filter((c) => {
        if (paymentFilter === 'UNPAID') return !c.paid;
        if (paymentFilter === 'PAID') return c.paid;
        if (paymentFilter === 'CASH') return c.paid && c.paymentMethod === 'GOTOVINA';
        return true;
      }),
    [childrenList, paymentFilter],
  );

  const safetyList = useMemo(
    () =>
      childrenList.filter(
        (c) => c.medicalNote.trim().length > 0 || c.chairliftEscort,
      ),
    [childrenList],
  );

  const rentalCount = childrenList.filter((c) => c.rentalEquipment).length;
  const noPassCount = childrenList.filter((c) => !c.hasSkiPass).length;

  const exportRentalCsv = () => {
    const headers = [
      'ID',
      'Ime_Priimek',
      'Starost',
      'Datum_Rojstva',
      'Projekt',
      'Lokacija',
      'Ucitelj',
      'Termin',
      'Izposoja',
      'Stars',
      'Telefon',
    ];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = childrenList
      .filter((c) => c.rentalEquipment)
      .map((c) => {
        const p = projectMap.get(c.projectId);
        return [
          c.id,
          c.fullName,
          c.age,
          formatBirthDate(c.birthDate),
          p?.name || '',
          p?.location || '',
          c.currentInstructorName || 'Nerazporejeno',
          formatDateRangeDDMM(c.startDate, c.endDate),
          'DA',
          c.parentName,
          c.parentPhone,
        ];
      });
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StefSola_Izposoja_Opreme_${formatDateDDMM(new Date().toISOString().slice(0, 10))}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-full sm:w-fit">
        {(
          [
            [
              'payments',
              lang === 'sl' ? `Plačila (${financeStats.unpaidCount} neplač.)` : `Payments (${financeStats.unpaidCount} unpaid)`,
              CreditCard,
            ],
            [
              'equipment',
              lang === 'sl' ? `Oprema & izposoja (${rentalCount})` : `Equipment (${rentalCount})`,
              Backpack,
            ],
            [
              'passes',
              lang === 'sl' ? `Smučarske karte (${noPassCount} manjka)` : `Ski Passes (${noPassCount})`,
              Ticket,
            ],
            [
              'safety',
              lang === 'sl' ? `Varnost & sedežnica (${safetyList.length})` : `Safety & Lifts (${safetyList.length})`,
              HeartPulse,
            ],
          ] as const
        ).map(([key, label, Icon]) => {
          const active = subTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                active
                  ? 'bg-white text-[#0B1B2B] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1B2B]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#EA580C]' : 'text-slate-500'}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* PAYMENTS TAB */}
      {subTab === 'payments' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-bold text-slate-500">
                {lang === 'sl' ? 'Skupaj tečaji' : 'Total Fees'}
              </div>
              <div className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-[#0B1B2B]">
                {financeStats.totalEur} €
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-bold text-[#15803D]">
                {lang === 'sl' ? 'Plačano skupaj' : 'Total Paid'}
              </div>
              <div className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-[#15803D]">
                {financeStats.paidEur} €
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                {lang === 'sl' ? 'Nakazilo' : 'Transfer'}: {financeStats.transferEur} € ·{' '}
                {lang === 'sl' ? 'Gotovina' : 'Cash'}: {financeStats.cashEur} €
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-bold text-amber-700">
                {lang === 'sl' ? 'Odprto / Neplačano' : 'Outstanding Unpaid'}
              </div>
              <div className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-amber-700">
                {financeStats.unpaidEur} €
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                {financeStats.unpaidCount} {lang === 'sl' ? 'otrok' : 'students'}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-bold text-slate-500">
                {lang === 'sl' ? 'Pobrana gotovina na snegu' : 'Cash Collected On Snow'}
              </div>
              <div className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-[#0B1B2B]">
                {financeStats.cashEur} €
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    ['ALL', lang === 'sl' ? 'Vsi' : 'All'],
                    ['UNPAID', lang === 'sl' ? 'Neplačano' : 'Unpaid'],
                    ['PAID', lang === 'sl' ? 'Plačano' : 'Paid'],
                    ['CASH', lang === 'sl' ? 'Gotovina' : 'Cash'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPaymentFilter(k)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition ${
                      paymentFilter === k
                        ? 'bg-[#0B1B2B] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {paymentList.length} {lang === 'sl' ? 'zapisov' : 'records'}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {paymentList.map((child) => {
                const proj = projectMap.get(child.projectId);
                return (
                  <div
                    key={child.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenChildDetail(child)}
                      className="text-left min-w-0 flex-1 group"
                    >
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-[#0B1B2B] group-hover:text-[#EA580C] group-hover:underline">
                          {child.fullName}
                        </span>
                        <span className="font-mono text-xs font-extrabold tabular-nums text-[#0B1B2B]">
                          {child.priceEur} €
                        </span>
                        <span
                          className={`text-xs font-extrabold ${
                            child.paid ? 'text-[#15803D]' : 'text-amber-700'
                          }`}
                        >
                          ·{' '}
                          {child.paid
                            ? child.paymentMethod === 'GOTOVINA'
                              ? `${lang === 'sl' ? 'Gotovina' : 'Cash'} (${child.paidByInstructorName || '—'})`
                              : lang === 'sl'
                                ? 'Plačano (Nakazilo)'
                                : 'Paid (Transfer)'
                            : lang === 'sl'
                              ? 'NEPLAČANO'
                              : 'UNPAID'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center flex-wrap gap-x-2">
                        <span>{child.currentInstructorName || (lang === 'sl' ? 'Nerazporejen' : 'Unassigned')}</span>
                        {proj && (
                          <>
                            <span>·</span>
                            <span>
                              {proj.name} ({proj.location})
                            </span>
                          </>
                        )}
                        <span>·</span>
                        <span className="font-mono">{formatDateRangeDDMM(child.startDate, child.endDate)}</span>
                        <span>·</span>
                        <span>{child.parentName}</span>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!child.paid ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenCashPayment(child)}
                            className="min-h-[38px] px-3 rounded-xl bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center gap-1 hover:bg-[#166534] whitespace-nowrap"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>{lang === 'sl' ? 'Gotovina' : 'Cash'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickTogglePaidTransfer(child)}
                            className="min-h-[38px] px-3 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{lang === 'sl' ? 'Nakazilo' : 'Transfer'}</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onQuickTogglePaidTransfer(child)}
                          className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 whitespace-nowrap"
                        >
                          {lang === 'sl' ? 'Označi neplačano' : 'Mark unpaid'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {paymentList.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500">
                  {lang === 'sl' ? 'Ni zapisov za izbran filter plačil.' : 'No payment records match.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* EQUIPMENT & RENTALS TAB */}
      {subTab === 'equipment' && (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  ['RENTAL', lang === 'sl' ? `Izposoja (${rentalCount})` : `Rental (${rentalCount})`],
                  ['OWN', lang === 'sl' ? `Lastna oprema (${childrenList.length - rentalCount})` : `Own gear (${childrenList.length - rentalCount})`],
                  ['ALL', lang === 'sl' ? 'Vsi' : 'All'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setGearFilter(k)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition ${
                    gearFilter === k
                      ? 'bg-[#0B1B2B] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={exportRentalCsv}
              className="min-h-[36px] px-3 rounded-lg bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'sl' ? 'Izvozi seznam za izposojo (CSV)' : 'Export Rental List (CSV)'}</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {rentalList.map((child) => {
              const proj = projectMap.get(child.projectId);
              return (
                <div
                  key={child.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70"
                >
                  <button
                    type="button"
                    onClick={() => onOpenChildDetail(child)}
                    className="text-left min-w-0 flex-1 group"
                  >
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-[#0B1B2B] group-hover:text-[#EA580C] group-hover:underline">
                        {child.fullName}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {child.age}{lang === 'sl' ? 'l' : 'y'} · {formatBirthDate(child.birthDate, lang)}
                      </span>
                      <span
                        className={`text-xs font-extrabold ${
                          child.rentalEquipment ? 'text-sky-700' : 'text-slate-500'
                        }`}
                      >
                        · {child.rentalEquipment ? (lang === 'sl' ? 'IZPOSOJA OPREME' : 'RENTAL GEAR') : lang === 'sl' ? 'Lastna oprema' : 'Own gear'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center flex-wrap gap-x-2">
                      <span>{child.currentInstructorName || (lang === 'sl' ? 'Nerazporejen' : 'Unassigned')}</span>
                      {proj && (
                        <>
                          <span>·</span>
                          <span>{proj.name} ({proj.location})</span>
                        </>
                      )}
                      <span>·</span>
                      <span className="font-mono">{formatDateRangeDDMM(child.startDate, child.endDate, lang)}</span>
                      {child.diplomaNote && (
                        <>
                          <span>·</span>
                          <span className="text-slate-600">{child.diplomaNote}</span>
                        </>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onQuickToggleRental(child)}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                      child.rentalEquipment
                        ? 'bg-sky-50 border border-sky-200 text-sky-900 hover:bg-sky-100'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {child.rentalEquipment
                      ? lang === 'sl'
                        ? 'Preklopi na lastno'
                        : 'Set own gear'
                      : lang === 'sl'
                        ? 'Označi izposojo'
                        : 'Mark rental'}
                  </button>
                </div>
              );
            })}
            {rentalList.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                {lang === 'sl' ? 'Ni otrok za izbran filter opreme.' : 'No students match this equipment filter.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SKI PASSES TAB */}
      {subTab === 'passes' && (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  ['MISSING', lang === 'sl' ? `Brez karte (${noPassCount})` : `Missing pass (${noPassCount})`],
                  ['HAS', lang === 'sl' ? `Ima karto (${childrenList.length - noPassCount})` : `Has pass (${childrenList.length - noPassCount})`],
                  ['ALL', lang === 'sl' ? 'Vsi' : 'All'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPassFilter(k)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition ${
                    passFilter === k
                      ? 'bg-[#0B1B2B] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {passList.map((child) => {
              const proj = projectMap.get(child.projectId);
              return (
                <div
                  key={child.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70"
                >
                  <button
                    type="button"
                    onClick={() => onOpenChildDetail(child)}
                    className="text-left min-w-0 flex-1 group"
                  >
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-[#0B1B2B] group-hover:text-[#EA580C] group-hover:underline">
                        {child.fullName}
                      </span>
                      <span
                        className={`text-xs font-extrabold ${
                          child.hasSkiPass ? 'text-[#15803D]' : 'text-red-700'
                        }`}
                      >
                        · {child.hasSkiPass ? (lang === 'sl' ? 'Karta urejena' : 'Pass active') : lang === 'sl' ? 'MANJKA SM. KARTA' : 'NO SKI PASS'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center flex-wrap gap-x-2">
                      <span>{child.currentInstructorName || (lang === 'sl' ? 'Nerazporejen' : 'Unassigned')}</span>
                      {proj && (
                        <>
                          <span>·</span>
                          <span>{proj.name} ({proj.location})</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{child.parentName} ({child.parentPhone})</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onQuickToggleSkiPass(child)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                      child.hasSkiPass
                        ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        : 'bg-[#15803D] text-white hover:bg-[#166534]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {child.hasSkiPass
                        ? lang === 'sl'
                          ? 'Označi brez karte'
                          : 'Mark missing'
                        : lang === 'sl'
                          ? 'Karta urejena'
                          : 'Mark pass OK'}
                    </span>
                  </button>
                </div>
              );
            })}
            {passList.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                {lang === 'sl' ? 'Vsi otroci imajo urejeno smučarsko karto.' : 'All students have active ski passes.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SAFETY & CHAIRLIFT ESCORT TAB */}
      {subTab === 'safety' && (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#0B1B2B]">
              {lang === 'sl'
                ? 'Zdravstvena opozorila (SOS) in obvezno spremstvo na sedežnici'
                : 'Medical Alerts (SOS) & Mandatory Chairlift Escort'}
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {safetyList.length} {lang === 'sl' ? 'otrok' : 'students'}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {safetyList.map((child) => {
              const proj = projectMap.get(child.projectId);
              return (
                <div
                  key={child.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70"
                >
                  <button
                    type="button"
                    onClick={() => onOpenChildDetail(child)}
                    className="text-left min-w-0 flex-1 group"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-[#0B1B2B] group-hover:text-[#EA580C] group-hover:underline">
                        {child.fullName}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {child.age}{lang === 'sl' ? 'l' : 'y'} · {formatBirthDate(child.birthDate, lang)}
                      </span>
                      {child.chairliftEscort && (
                        <span className="text-xs font-extrabold text-amber-800 inline-flex items-center gap-1">
                          <CableCar className="w-3.5 h-3.5" />
                          {lang === 'sl' ? 'Spremstvo na sedežnici' : 'Chairlift escort'}
                        </span>
                      )}
                    </div>
                    {child.medicalNote && (
                      <div className="text-xs font-extrabold text-red-700 mt-0.5 flex items-center gap-1">
                        <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                        <span>{child.medicalNote}</span>
                      </div>
                    )}
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center flex-wrap gap-x-2">
                      <span className="font-bold text-[#0B1B2B]">
                        {child.currentInstructorName || (lang === 'sl' ? 'Nerazporejen' : 'Unassigned')}
                      </span>
                      {proj && (
                        <>
                          <span>·</span>
                          <span>{proj.name} ({proj.location})</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{child.slopeLocation}</span>
                    </div>
                  </button>

                  <a
                    href={`tel:${child.parentPhone}`}
                    className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B1B2B] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>{child.parentName}</span>
                  </a>
                </div>
              );
            })}
            {safetyList.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                {lang === 'sl' ? 'V tem izboru ni posebnih zdravstvenih opozoril.' : 'No medical or chairlift flags in this scope.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
