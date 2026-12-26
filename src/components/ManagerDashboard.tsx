import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Backpack,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  Filter,
  FolderKanban,
  MapPin,
  MoreHorizontal,
  Phone,
  PlayCircle,
  Radio,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  Undo2,
  Upload,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  DICTIONARY,
  SKILL_LEVELS,
  translateScheduleSlot,
  translateSkillLevel,
} from '../data/i18n';
import { getTodayIsoDate } from '../services/offlineStore';
import type {
  ChildRecord,
  DailyGroupSubstitution,
  InstructorProjectAssignment,
  Language,
  ScheduleSlot,
  SkillLevel,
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
import { ChildCard } from './ChildCard';
import {
  EquipmentAndPaymentsPanel,
  InstructorCoveragePanel,
  type OperationsSubTab,
} from './ManagerOperationsPanels';

export type ManagerViewTab = 'roster' | 'coverage' | 'operations';
export type ManagerScopeMode = 'live' | 'day' | 'project';

export interface ManagerExternalNavigation {
  nonce: number;
  tab?: ManagerViewTab;
  scopeMode?: ManagerScopeMode;
  operationsSubTab?: OperationsSubTab;
  quickFilter?: ManagerQuickFilter;
  projectId?: string;
  dayIso?: string;
}

interface ManagerDashboardProps {
  users: UserAccount[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  substitutions: DailyGroupSubstitution[];
  childrenList: ChildRecord[];
  alertCount: number;
  externalNav?: ManagerExternalNavigation | null;
  lang: Language;
  onCheckIn: (child: ChildRecord) => void;
  onCheckOut: (child: ChildRecord) => void;
  onBulkCheckIn: (children: ChildRecord[]) => void;
  onBulkCheckOut: (children: ChildRecord[]) => void;
  onOpenHandover: (children: ChildRecord[]) => void;
  onOpenProgress: (child: ChildRecord) => void;
  onOpenSchedule: (child: ChildRecord) => void;
  onOpenChildDetail: (child: ChildRecord) => void;
  onOpenCashPayment: (child: ChildRecord) => void;
  onQuickTogglePaidTransfer: (child: ChildRecord) => void;
  onQuickToggleSkiPass: (child: ChildRecord) => void;
  onQuickToggleRental: (child: ChildRecord) => void;
  onOpenAddChild: () => void;
  onOpenImportChildren: () => void;
  onOpenAddInstructor: () => void;
  onOpenGroupSwap: (
    instructor?: UserAccount,
    opts?: { dateIso?: string; projectId?: string },
  ) => void;
  onOpenRemoveInstructor: (instructor: UserAccount) => void;
  onCancelSubstitution: (subId: string) => void;
  onOpenProjectManager: (initialProjectId?: string) => void;
  onOpenShortcuts: () => void;
  onOpenNotifications: () => void;
  onQuickSetLevel: (child: ChildRecord, level: SkillLevel) => void;
}

export type ManagerQuickFilter =
  | 'ALL'
  | 'ONSNOW'
  | 'UNASSIGNED'
  | 'UNPAID'
  | 'NOPASS'
  | 'RENTAL'
  | 'SOS';

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  users,
  projects,
  assignments,
  substitutions,
  childrenList,
  alertCount,
  externalNav,
  lang,
  onCheckIn,
  onCheckOut,
  onBulkCheckIn,
  onBulkCheckOut,
  onOpenHandover,
  onOpenProgress,
  onOpenSchedule,
  onOpenChildDetail,
  onOpenCashPayment,
  onQuickTogglePaidTransfer,
  onQuickToggleSkiPass,
  onQuickToggleRental,
  onOpenAddChild,
  onOpenImportChildren,
  onOpenAddInstructor,
  onOpenGroupSwap,
  onOpenRemoveInstructor,
  onCancelSubstitution,
  onOpenProjectManager,
  onOpenShortcuts,
  onOpenNotifications,
  onQuickSetLevel,
}) => {
  const t = DICTIONARY[lang];
  const todayIso = getTodayIsoDate();

  const [activeTab, setActiveTab] = useState<ManagerViewTab>('roster');
  const [operationsSubTab, setOperationsSubTab] = useState<OperationsSubTab>('payments');
  const [scopeMode, setScopeMode] = useState<ManagerScopeMode>('project');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('ALL');
  const [selectedDayIso, setSelectedDayIso] = useState<string>('ALL');
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<'ALL' | SkillLevel>('ALL');
  const [selectedSlotFilter, setSelectedSlotFilter] = useState<'ALL' | ScheduleSlot>('ALL');
  const [selectedInstructorFilter, setSelectedInstructorFilter] = useState<string>('ALL');
  const [quickFilter, setQuickFilter] = useState<ManagerQuickFilter>('ALL');
  const [unassignedLevelFilter, setUnassignedLevelFilter] = useState<'ALL' | SkillLevel>('ALL');
  const [selectedUnassignedIds, setSelectedUnassignedIds] = useState<string[]>([]);
  const [showMoreActionsMenu, setShowMoreActionsMenu] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const moreActionsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showMoreActionsMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (moreActionsRef.current && !moreActionsRef.current.contains(e.target as Node)) {
        setShowMoreActionsMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMoreActionsMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showMoreActionsMenu]);

  // Respond to shortcut / notification jumps from App
  useEffect(() => {
    if (!externalNav) return;
    if (externalNav.tab) setActiveTab(externalNav.tab);
    if (externalNav.operationsSubTab) setOperationsSubTab(externalNav.operationsSubTab);
    if (externalNav.scopeMode) {
      setScopeMode(externalNav.scopeMode);
      if (externalNav.scopeMode === 'day' && selectedDayIso === 'ALL') {
        setSelectedDayIso(todayIso);
      }
    }
    if (externalNav.quickFilter) setQuickFilter(externalNav.quickFilter);
    if (externalNav.projectId !== undefined) setSelectedProjectId(externalNav.projectId);
    if (externalNav.dayIso !== undefined) setSelectedDayIso(externalNav.dayIso);
  }, [externalNav, todayIso]);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const selectedProject = useMemo(
    () => (selectedProjectId === 'ALL' ? null : projectMap.get(selectedProjectId) || null),
    [selectedProjectId, projectMap],
  );

  const availableDays = useMemo(() => {
    if (selectedProject) {
      return enumerateDatesInRange(selectedProject.startDate, selectedProject.endDate);
    }
    const daySet = new Set<string>();
    projects.forEach((p) => {
      enumerateDatesInRange(p.startDate, p.endDate).forEach((d) => daySet.add(d));
    });
    return Array.from(daySet).sort();
  }, [selectedProject, projects]);

  const instructors = useMemo(
    () => users.filter((u) => u.active && u.role === 'UCITELJ'),
    [users],
  );

  // Switch between Live ("Trenutno"), Day ("Po dnevu"), and Project ("Po projektu")
  const handleChangeScopeMode = (mode: ManagerScopeMode) => {
    setScopeMode(mode);
    if (mode === 'live') {
      setSelectedDayIso('ALL');
      setQuickFilter('ALL');
    } else if (mode === 'day') {
      if (selectedDayIso === 'ALL') {
        setSelectedDayIso(availableDays.includes(todayIso) ? todayIso : availableDays[0] || todayIso);
      }
      setQuickFilter('ALL');
    } else {
      setSelectedDayIso('ALL');
    }
  };

  // Base filtered roster by ScopeMode (Live / Day / Project) + Project + Day + Level + Slot
  const scopedChildren = useMemo(() => {
    return childrenList.filter((c) => {
      if (selectedProjectId !== 'ALL' && c.projectId !== selectedProjectId) return false;

      if (scopeMode === 'live') {
        if (c.status !== 'Na snegu') return false;
      } else if (selectedDayIso !== 'ALL') {
        if (!(c.startDate <= selectedDayIso && selectedDayIso <= c.endDate)) return false;
      }

      if (selectedLevelFilter !== 'ALL' && c.skillLevel !== selectedLevelFilter) return false;
      if (selectedSlotFilter !== 'ALL' && c.scheduleSlot !== selectedSlotFilter) return false;
      return true;
    });
  }, [
    childrenList,
    scopeMode,
    selectedProjectId,
    selectedDayIso,
    selectedLevelFilter,
    selectedSlotFilter,
  ]);

  // For equipment/payments & day-level operations, keep full Project+Day scope even if user was viewing 'live'
  const operationalScopeChildren = useMemo(() => {
    return childrenList.filter((c) => {
      if (selectedProjectId !== 'ALL' && c.projectId !== selectedProjectId) return false;
      if (selectedDayIso !== 'ALL') {
        if (!(c.startDate <= selectedDayIso && selectedDayIso <= c.endDate)) return false;
      }
      if (selectedLevelFilter !== 'ALL' && c.skillLevel !== selectedLevelFilter) return false;
      if (selectedSlotFilter !== 'ALL' && c.scheduleSlot !== selectedSlotFilter) return false;
      return true;
    });
  }, [
    childrenList,
    selectedProjectId,
    selectedDayIso,
    selectedLevelFilter,
    selectedSlotFilter,
  ]);

  const unassignedChildren = useMemo(
    () => operationalScopeChildren.filter((c) => !c.currentInstructorId),
    [operationalScopeChildren],
  );

  const filteredUnassigned = useMemo(() => {
    if (unassignedLevelFilter === 'ALL') return unassignedChildren;
    return unassignedChildren.filter((c) => c.skillLevel === unassignedLevelFilter);
  }, [unassignedChildren, unassignedLevelFilter]);

  const onSnowChildren = useMemo(
    () => operationalScopeChildren.filter((c) => c.status === 'Na snegu'),
    [operationalScopeChildren],
  );

  const scheduledReadyForCheckIn = useMemo(
    () =>
      operationalScopeChildren.filter(
        (c) =>
          c.status === 'Prijavljen' &&
          Boolean(c.currentInstructorId) &&
          (selectedDayIso !== 'ALL'
            ? c.startDate <= selectedDayIso && selectedDayIso <= c.endDate
            : c.startDate <= todayIso && todayIso <= c.endDate),
      ),
    [operationalScopeChildren, selectedDayIso, todayIso],
  );

  const checkedOutCount = operationalScopeChildren.filter(
    (c) => c.status === 'Predan staršem',
  ).length;
  const unpaidCount = operationalScopeChildren.filter((c) => !c.paid).length;
  const noPassCount = operationalScopeChildren.filter((c) => !c.hasSkiPass).length;
  const rentalCount = operationalScopeChildren.filter((c) => c.rentalEquipment).length;
  const medicalCount = operationalScopeChildren.filter(
    (c) => c.medicalNote.trim().length > 0 || c.chairliftEscort,
  ).length;

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const matchesSearchQuery = useCallback(
    (c: ChildRecord) => {
      if (!trimmedQuery) return true;
      const proj = projectMap.get(c.projectId);
      return (
        c.fullName.toLowerCase().includes(trimmedQuery) ||
        c.groupName.toLowerCase().includes(trimmedQuery) ||
        c.parentName.toLowerCase().includes(trimmedQuery) ||
        c.parentPhone.toLowerCase().includes(trimmedQuery) ||
        c.slopeLocation.toLowerCase().includes(trimmedQuery) ||
        c.currentInstructorName.toLowerCase().includes(trimmedQuery) ||
        c.skillLevel.toLowerCase().includes(trimmedQuery) ||
        c.medicalNote.toLowerCase().includes(trimmedQuery) ||
        c.diplomaNote.toLowerCase().includes(trimmedQuery) ||
        c.paymentNote.toLowerCase().includes(trimmedQuery) ||
        c.id.toLowerCase().includes(trimmedQuery) ||
        (proj?.name.toLowerCase().includes(trimmedQuery) ?? false) ||
        (proj?.location.toLowerCase().includes(trimmedQuery) ?? false)
      );
    },
    [trimmedQuery, projectMap],
  );

  const filteredChildrenByMode = useMemo(() => {
    return scopedChildren.filter((c) => {
      if (quickFilter === 'ONSNOW' && c.status !== 'Na snegu') return false;
      if (quickFilter === 'UNASSIGNED' && Boolean(c.currentInstructorId)) return false;
      if (quickFilter === 'UNPAID' && c.paid) return false;
      if (quickFilter === 'NOPASS' && c.hasSkiPass) return false;
      if (quickFilter === 'RENTAL' && !c.rentalEquipment) return false;
      if (quickFilter === 'SOS' && !(c.medicalNote.trim().length > 0 || c.chairliftEscort)) {
        return false;
      }
      return matchesSearchQuery(c);
    });
  }, [scopedChildren, quickFilter, matchesSearchQuery]);

  const displayedUnassigned = useMemo(() => {
    return filteredUnassigned.filter((c) => {
      if (quickFilter === 'ONSNOW' && c.status !== 'Na snegu') return false;
      if (quickFilter === 'UNPAID' && c.paid) return false;
      if (quickFilter === 'NOPASS' && c.hasSkiPass) return false;
      if (quickFilter === 'RENTAL' && !c.rentalEquipment) return false;
      if (quickFilter === 'SOS' && !(c.medicalNote.trim().length > 0 || c.chairliftEscort)) {
        return false;
      }
      return matchesSearchQuery(c);
    });
  }, [filteredUnassigned, quickFilter, matchesSearchQuery]);

  // Effective date for single-day substitutions (in 'live' -> todayIso, in 'day' -> selectedDayIso)
  const effectiveSubDateIso =
    scopeMode === 'live'
      ? todayIso
      : selectedDayIso !== 'ALL'
        ? selectedDayIso
        : '';

  const getEffectiveInstructorId = (child: ChildRecord): string => {
    if (!effectiveSubDateIso) return child.currentInstructorId;
    return getEffectiveInstructorForChildOnDate(child, effectiveSubDateIso, substitutions)
      .instructorId;
  };

  const activeScopeSubstitutions = useMemo(() => {
    return substitutions
      .filter((s) => {
        if (effectiveSubDateIso && s.dateIso !== effectiveSubDateIso) return false;
        if (selectedProjectId !== 'ALL' && s.projectId !== 'ALL' && s.projectId !== selectedProjectId) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  }, [substitutions, effectiveSubDateIso, selectedProjectId]);

  const scopedInstructors = useMemo(() => {
    return instructors.filter((inst) => {
      if (scopeMode === 'live') {
        return scopedChildren.some((c) => getEffectiveInstructorId(c) === inst.id);
      }
      if (selectedProjectId === 'ALL' && selectedDayIso === 'ALL') return true;
      const instAsg = assignments.filter((a) => a.instructorId === inst.id && a.dates.length > 0);
      const hasChildrenHere = scopedChildren.some((c) => getEffectiveInstructorId(c) === inst.id);
      if (hasChildrenHere) return true;

      if (selectedProjectId !== 'ALL') {
        const matchProj = instAsg.find((a) => a.projectId === selectedProjectId);
        if (!matchProj) return false;
        if (selectedDayIso !== 'ALL') return matchProj.dates.includes(selectedDayIso);
        return true;
      }

      if (selectedDayIso !== 'ALL') {
        return instAsg.some((a) => a.dates.includes(selectedDayIso));
      }
      return true;
    });
  }, [
    instructors,
    scopeMode,
    selectedProjectId,
    selectedDayIso,
    assignments,
    scopedChildren,
    substitutions,
    effectiveSubDateIso,
  ]);

  const visibleInstructors = useMemo(() => {
    if (selectedInstructorFilter === 'ALL') return scopedInstructors;
    return scopedInstructors.filter((i) => i.id === selectedInstructorFilter);
  }, [scopedInstructors, selectedInstructorFilter]);

  const toggleUnassignedSelect = (id: string) => {
    setSelectedUnassignedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAssignSelected = () => {
    const targets = unassignedChildren.filter((c) => selectedUnassignedIds.includes(c.id));
    if (targets.length === 0) return;
    onOpenHandover(targets);
    setSelectedUnassignedIds([]);
  };

  const handleExportCsv = () => {
    const headers = [
      'ID', 'Ime_Priimek', 'Datum_Rojstva', 'Starost', 'Projekt', 'Lokacija', 'Skupina', 'Ucitelj',
      'Proga', 'Status', 'Zacetek_Datum', 'Konec_Datum', 'Termin', 'Ura_Od', 'Ura_Do',
      'Placano', 'Smucarska_Karta', 'Izposoja', 'SOS_Opomba', 'Sedeznica',
      'Stopnja', 'Diploma_Opomba', 'Stars', 'Telefon_Starsa', 'Prevzem', 'Oddaja',
    ];
    const escape = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = scopedChildren.map((c) => {
      const proj = projectMap.get(c.projectId);
      return [
        c.id, c.fullName, formatBirthDate(c.birthDate), c.age,
        proj?.name || '', proj?.location || '',
        c.groupName, c.currentInstructorName || 'Nerazporejeno', c.slopeLocation, c.status,
        formatDateDDMM(c.startDate), formatDateDDMM(c.endDate), c.scheduleSlot, c.startTime, c.endTime,
        c.paid ? 'DA' : 'NE', c.hasSkiPass ? 'DA' : 'NE', c.rentalEquipment ? 'DA' : 'NE',
        c.medicalNote, c.chairliftEscort ? 'DA' : 'NE', c.skillLevel, c.diplomaNote,
        c.parentName, c.parentPhone, c.checkInTime, c.checkOutTime,
      ];
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StefSola_Porocilo_${formatDateDDMM(new Date().toISOString().slice(0, 10))}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters =
    scopeMode !== 'project' ||
    selectedProjectId !== 'ALL' ||
    selectedDayIso !== 'ALL' ||
    selectedLevelFilter !== 'ALL' ||
    selectedSlotFilter !== 'ALL' ||
    selectedInstructorFilter !== 'ALL' ||
    quickFilter !== 'ALL' ||
    trimmedQuery.length > 0;

  const secondaryFilterCount =
    (selectedProjectId !== 'ALL' ? 1 : 0) +
    (selectedDayIso !== 'ALL' ? 1 : 0) +
    (selectedLevelFilter !== 'ALL' ? 1 : 0) +
    (selectedSlotFilter !== 'ALL' ? 1 : 0);

  const renderedInstructorGroups = useMemo(() => {
    return visibleInstructors
      .map((inst) => ({
        inst,
        children: filteredChildrenByMode.filter((c) => getEffectiveInstructorId(c) === inst.id),
      }))
      .filter(({ children }) => {
        if (trimmedQuery || quickFilter !== 'ALL' || scopeMode === 'live') {
          return children.length > 0;
        }
        return true;
      });
  }, [visibleInstructors, filteredChildrenByMode, trimmedQuery, quickFilter, scopeMode, effectiveSubDateIso, substitutions]);

  const totalMatchingRenderedStudents =
    renderedInstructorGroups.reduce((sum, g) => sum + g.children.length, 0) +
    (scopeMode !== 'live' ? displayedUnassigned.length : 0);

  const handleInspectInstructorRoster = (
    instructorId: string,
    dayIso?: string,
    projectId?: string,
  ) => {
    setActiveTab('roster');
    setSelectedInstructorFilter(instructorId);
    if (projectId) setSelectedProjectId(projectId);
    if (dayIso) {
      setScopeMode('day');
      setSelectedDayIso(dayIso);
    } else {
      setScopeMode('project');
    }
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header & Primary Manager Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl font-extrabold text-[#0B1B2B] tracking-tight">
            {t.officeOverview}
          </h1>
          <p className="hidden sm:block text-xs sm:text-sm text-slate-600 mt-0.5">
            {lang === 'sl'
              ? 'Pregled po dnevu, trenutno na snegu in po projektih · razpored učiteljev, oprema, plačila in obvestila.'
              : 'Inspect live on-snow groups, by day or project · instructor coverage, gear, payments & alerts.'}
          </p>
        </div>

        {/* Mobile Compact Action Bar (Primary actions + "Več" dropdown — fits 375px cleanly) */}
        <div className="flex sm:hidden flex-wrap items-center gap-1.5 w-full">
          <button
            type="button"
            onClick={onOpenAddChild}
            className="flex-1 min-w-0 min-h-[42px] px-2.5 rounded-xl bg-[#0B1B2B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 hover:bg-slate-800 whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.addChild}</span>
          </button>

          {onSnowChildren.length > 0 ? (
            <button
              type="button"
              onClick={() => onBulkCheckOut(onSnowChildren)}
              className="flex-1 min-w-0 min-h-[42px] px-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-extrabold inline-flex items-center justify-center gap-1 hover:bg-amber-100 whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
              <span className="truncate">
                {lang === 'sl'
                  ? `Zaključi dan (${onSnowChildren.length})`
                  : `Check-out (${onSnowChildren.length})`}
              </span>
            </button>
          ) : scheduledReadyForCheckIn.length > 0 ? (
            <button
              type="button"
              onClick={() => onBulkCheckIn(scheduledReadyForCheckIn)}
              className="flex-1 min-w-0 min-h-[42px] px-2 rounded-xl bg-emerald-50 border border-emerald-300 text-[#15803D] text-xs font-extrabold inline-flex items-center justify-center gap-1 hover:bg-emerald-100 whitespace-nowrap"
            >
              <PlayCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {lang === 'sl'
                  ? `Prevzem (${scheduledReadyForCheckIn.length})`
                  : `Check-in (${scheduledReadyForCheckIn.length})`}
              </span>
            </button>
          ) : null}

          <div className="relative shrink-0" ref={moreActionsRef}>
            <button
              type="button"
              onClick={() => setShowMoreActionsMenu((v) => !v)}
              aria-expanded={showMoreActionsMenu}
              aria-label={lang === 'sl' ? 'Več akcij' : 'More actions'}
              className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1 hover:bg-slate-50 whitespace-nowrap"
            >
              <MoreHorizontal className="w-4 h-4 shrink-0" />
              <span>{lang === 'sl' ? 'Več' : 'More'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

            {showMoreActionsMenu && (
              <div className="absolute right-0 mt-1.5 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-40">
                {onSnowChildren.length > 0 && scheduledReadyForCheckIn.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreActionsMenu(false);
                        onBulkCheckIn(scheduledReadyForCheckIn);
                      }}
                      className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#15803D] hover:bg-emerald-50 flex items-center gap-2"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>
                        {lang === 'sl'
                          ? `Prevzem vseh (${scheduledReadyForCheckIn.length})`
                          : `Check-in all (${scheduledReadyForCheckIn.length})`}
                      </span>
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreActionsMenu(false);
                    onOpenImportChildren();
                  }}
                  className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#0B1B2B] hover:bg-slate-50 flex items-center gap-2"
                >
                  <Upload className="w-4 h-4 text-[#15803D]" />
                  <span>{lang === 'sl' ? 'Uvoz otrok' : 'Import Students'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreActionsMenu(false);
                    onOpenProjectManager(selectedProjectId);
                  }}
                  className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#0B1B2B] hover:bg-slate-50 flex items-center gap-2"
                >
                  <FolderKanban className="w-4 h-4 text-[#EA580C]" />
                  <span>{lang === 'sl' ? 'Projekti' : 'Projects'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreActionsMenu(false);
                    onOpenAddInstructor();
                  }}
                  className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#0B1B2B] hover:bg-slate-50 flex items-center gap-2"
                >
                  <Users className="w-4 h-4 text-slate-600" />
                  <span>{lang === 'sl' ? '+ Dodaj učitelja' : '+ Add Instructor'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreActionsMenu(false);
                    handleExportCsv();
                  }}
                  className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#0B1B2B] hover:bg-slate-50 flex items-center gap-2"
                >
                  <Download className="w-4 h-4 text-slate-600" />
                  <span>{lang === 'sl' ? 'Izvozi CSV' : 'Export CSV'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Desktop / Tablet Action Bar */}
        <div className="hidden sm:flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#EA580C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#C2410C] whitespace-nowrap"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>{lang === 'sl' ? 'Bližnjice' : 'Shortcuts'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            className={`min-h-[42px] px-3 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
              alertCount > 0
                ? 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100'
                : 'bg-white border-slate-300 text-[#0B1B2B] hover:bg-slate-50'
            }`}
          >
            <Bell className={`w-4 h-4 shrink-0 ${alertCount > 0 ? 'text-[#EA580C]' : 'text-slate-500'}`} />
            <span>{lang === 'sl' ? 'Obvestila' : 'Alerts'}</span>
            {alertCount > 0 && (
              <span className="font-mono tabular-nums font-extrabold text-[#EA580C]">
                ({alertCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenProjectManager(selectedProjectId)}
            className="min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
          >
            <FolderKanban className="w-4 h-4 shrink-0 text-[#EA580C]" />
            <span>{lang === 'sl' ? 'Projekti' : 'Projects'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenImportChildren}
            className="min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="w-4 h-4 shrink-0 text-[#15803D]" />
            <span>{lang === 'sl' ? 'Uvoz' : 'Import'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddChild}
            className="min-h-[42px] px-3 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-800 whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{t.addChild}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddInstructor}
            className="min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
          >
            <Users className="w-4 h-4 shrink-0 text-slate-600" />
            <span>{lang === 'sl' ? '+ Učitelj' : '+ Instr.'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0 text-slate-600" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Manager Workspace Tabs (Skupine & Otroci | Pregled učiteljev | Oprema, karte & plačila) */}
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-200 pb-2.5">
        <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-full sm:w-auto">
          {(
            [
              [
                'roster',
                lang === 'sl' ? 'Skupine' : 'Groups',
                lang === 'sl' ? 'Skupine & otroci' : 'Groups & Students',
                Users,
              ],
              [
                'coverage',
                lang === 'sl' ? 'Učitelji' : 'Staff',
                lang === 'sl' ? 'Pregled učiteljev (dan/lokacija)' : 'Instructor Coverage',
                ClipboardList,
              ],
              [
                'operations',
                lang === 'sl' ? 'Oprema & €' : 'Gear & Pay',
                lang === 'sl' ? 'Oprema, karte & plačila' : 'Gear, Passes & Payments',
                Backpack,
              ],
            ] as const
          ).map(([tabKey, mobileLabel, fullLabel, Icon]) => {
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`min-w-0 min-h-[38px] px-2 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0B1B2B] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1B2B]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${active ? 'text-[#EA580C]' : 'text-slate-500'}`} />
                <span className="sm:hidden truncate">{mobileLabel}</span>
                <span className="hidden sm:inline">{fullLabel}</span>
              </button>
            );
          })}
        </div>

        {/* One-Click Bulk Operational Actions (Desktop/Tablet — already in mobile primary bar above) */}
        <div className="hidden sm:flex items-center gap-1.5">
          {scheduledReadyForCheckIn.length > 0 && (
            <button
              type="button"
              onClick={() => onBulkCheckIn(scheduledReadyForCheckIn)}
              className="min-h-[38px] px-3 rounded-xl bg-emerald-50 border border-emerald-300 text-[#15803D] text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-emerald-100 whitespace-nowrap"
            >
              <PlayCircle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'sl'
                  ? `Prevzem vseh (${scheduledReadyForCheckIn.length})`
                  : `Check-in all (${scheduledReadyForCheckIn.length})`}
              </span>
            </button>
          )}
          {onSnowChildren.length > 0 && (
            <button
              type="button"
              onClick={() => onBulkCheckOut(onSnowChildren)}
              className="min-h-[38px] px-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-amber-100 whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
              <span>
                {lang === 'sl'
                  ? `Zaključi dan (${onSnowChildren.length})`
                  : `Check-out all (${onSnowChildren.length})`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* UNIFIED SCOPE BAR: Trenutno | Po dnevu | Po projektu + Project Tabs & Day Chips */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3 sm:p-4 space-y-2.5 sm:space-y-3 overflow-hidden">
        {/* Top Row: View Mode Switcher (Guaranteed zero overflow at 375px) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-fit">
            <button
              type="button"
              onClick={() => handleChangeScopeMode('live')}
              className={`min-w-0 min-h-[36px] px-1.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition whitespace-nowrap ${
                scopeMode === 'live'
                  ? 'bg-[#15803D] text-white'
                  : 'text-slate-700 hover:text-[#0B1B2B]'
              }`}
            >
              <Radio className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="sm:hidden truncate">
                {lang === 'sl'
                  ? `Na snegu (${onSnowChildren.length})`
                  : `Live (${onSnowChildren.length})`}
              </span>
              <span className="hidden sm:inline">
                {lang === 'sl'
                  ? `Trenutno na snegu (${onSnowChildren.length})`
                  : `Live On Snow (${onSnowChildren.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleChangeScopeMode('day')}
              className={`min-w-0 min-h-[36px] px-1.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition whitespace-nowrap ${
                scopeMode === 'day'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-700 hover:text-[#0B1B2B]'
              }`}
            >
              <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="truncate">{lang === 'sl' ? 'Po dnevu' : 'By Day'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleChangeScopeMode('project')}
              className={`min-w-0 min-h-[36px] px-1.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition whitespace-nowrap ${
                scopeMode === 'project'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:text-[#0B1B2B]'
              }`}
            >
              <FolderKanban className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="truncate">{lang === 'sl' ? 'Po projektu' : 'By Project'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              aria-expanded={showMobileFilters}
              className={`sm:hidden min-h-[36px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition ${
                showMobileFilters || secondaryFilterCount > 0
                  ? 'bg-orange-50 border-orange-300 text-[#EA580C]'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'sl' ? 'Projekti in filtri' : 'Projects & Filters'}
                {secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showMobileFilters ? 'rotate-180' : ''}`}
              />
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setScopeMode('project');
                  setSelectedProjectId('ALL');
                  setSelectedDayIso('ALL');
                  setSelectedLevelFilter('ALL');
                  setSelectedSlotFilter('ALL');
                  setSelectedInstructorFilter('ALL');
                  setQuickFilter('ALL');
                  setSearchQuery('');
                }}
                className="text-xs font-extrabold text-[#EA580C] hover:underline whitespace-nowrap"
              >
                {lang === 'sl' ? 'Ponastavi filtre' : 'Reset filters'}
              </button>
            )}
          </div>
        </div>

        {/* Collapsible on mobile (< sm) to bring student cards much higher above the fold; always visible on sm+ */}
        <div className={`${showMobileFilters ? 'block' : 'hidden'} sm:block space-y-3`}>

        {/* Project Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedProjectId('ALL');
              if (scopeMode !== 'day') setSelectedDayIso('ALL');
              setSelectedInstructorFilter('ALL');
            }}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-xl border text-left shrink-0 transition ${
              selectedProjectId === 'ALL'
                ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                : 'bg-slate-50 border-slate-200 text-[#0B1B2B] hover:border-slate-400'
            }`}
          >
            <div className="text-xs font-extrabold whitespace-nowrap">
              {lang === 'sl' ? 'Vsi projekti' : 'All Projects'} ({childrenList.length})
            </div>
            <div
              className={`text-[11px] whitespace-nowrap ${
                selectedProjectId === 'ALL' ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {projects.length} {lang === 'sl' ? 'lokacij' : 'locations'}
            </div>
          </button>

          {projects.map((proj) => {
            const active = selectedProjectId === proj.id;
            const projKidsCount = childrenList.filter((c) => c.projectId === proj.id).length;
            const projInstCount = assignments.filter(
              (a) => a.projectId === proj.id && a.dates.length > 0,
            ).length;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => {
                  setSelectedProjectId(proj.id);
                  if (scopeMode === 'day') {
                    setSelectedDayIso(proj.startDate);
                  } else {
                    setSelectedDayIso('ALL');
                  }
                  setSelectedInstructorFilter('ALL');
                }}
                className={`min-h-[44px] px-3.5 py-1.5 rounded-xl border text-left shrink-0 transition ${
                  active
                    ? 'bg-[#EA580C] border-[#EA580C] text-white'
                    : 'bg-slate-50 border-slate-200 text-[#0B1B2B] hover:border-slate-400'
                }`}
              >
                <div className="text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5">
                  <span>{proj.name}</span>
                  <span className={`font-mono ${active ? 'text-orange-100' : 'text-slate-400'}`}>
                    ({projKidsCount})
                  </span>
                </div>
                <div
                  className={`text-[11px] font-mono tabular-nums flex items-center gap-1.5 whitespace-nowrap ${
                    active ? 'text-orange-100' : 'text-slate-500'
                  }`}
                >
                  <span>{proj.location}</span>
                  <span>·</span>
                  <span>{formatDateRangeDDMM(proj.startDate, proj.endDate, lang)}</span>
                  <span>·</span>
                  <span>
                    {projInstCount} {lang === 'sl' ? 'uč.' : 'instr.'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Day Filter Strip + Level & Slot Filters (always visible except day chips dimmed in pure live mode) */}
        <div className="pt-2.5 border-t border-slate-100 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <Filter className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mr-0.5" />
            <button
              type="button"
              onClick={() => {
                setSelectedDayIso('ALL');
                if (scopeMode === 'day') setScopeMode('project');
              }}
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition ${
                selectedDayIso === 'ALL'
                  ? 'bg-[#0B1B2B] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {lang === 'sl' ? 'Vsi dnevi' : 'All days'}
            </button>
            {availableDays.map((iso) => {
              const active = selectedDayIso === iso;
              const dayCount = childrenList.filter(
                (c) =>
                  (selectedProjectId === 'ALL' || c.projectId === selectedProjectId) &&
                  c.startDate <= iso &&
                  iso <= c.endDate,
              ).length;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    if (active) {
                      setSelectedDayIso('ALL');
                      if (scopeMode === 'day') setScopeMode('project');
                    } else {
                      setSelectedDayIso(iso);
                      setScopeMode('day');
                    }
                  }}
                  className={`min-h-[34px] px-2.5 rounded-lg font-mono text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition ${
                    active
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-100 text-[#0B1B2B] hover:bg-slate-200'
                  }`}
                >
                  <span>{formatDateDDMM(iso, lang)}</span>
                  <span className={`text-[10px] ${active ? 'text-orange-100' : 'text-slate-500'}`}>
                    ({dayCount})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <select
              aria-label={t.skillLevel}
              value={selectedLevelFilter}
              onChange={(e) => setSelectedLevelFilter(e.target.value as 'ALL' | SkillLevel)}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
            >
              <option value="ALL">
                {lang === 'sl' ? 'Vsi nivoji znanja' : 'All skill levels'}
              </option>
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {translateSkillLevel(lvl, lang)}
                </option>
              ))}
            </select>

            <select
              aria-label="Termin"
              value={selectedSlotFilter}
              onChange={(e) => setSelectedSlotFilter(e.target.value as 'ALL' | ScheduleSlot)}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
            >
              <option value="ALL">
                {lang === 'sl' ? 'Vsi termini (dan/ure)' : 'All session types'}
              </option>
              {(['CEL_DAN', 'DOPOLDAN', 'POPOLDAN', 'PO_URAH'] as ScheduleSlot[]).map((slot) => (
                <option key={slot} value={slot}>
                  {translateScheduleSlot(slot, lang)}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label={lang === 'sl' ? 'Poljuben datum' : 'Custom date'}
              value={selectedDayIso === 'ALL' ? '' : selectedDayIso}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedDayIso(val || 'ALL');
                setScopeMode(val ? 'day' : 'project');
              }}
              className="col-span-2 sm:col-span-1 w-full min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-[#0B1B2B]"
            />
          </div>
        </div>
        </div>
      </section>

      {/* SUB-VIEW 2: INSTRUCTOR COVERAGE BY DAY / LOCATION / PROJECT */}
      {activeTab === 'coverage' && (
        <InstructorCoveragePanel
          instructors={instructors}
          projects={projects}
          assignments={assignments}
          substitutions={substitutions}
          childrenList={childrenList}
          selectedProjectId={selectedProjectId}
          selectedDayIso={selectedDayIso}
          lang={lang}
          onOpenProjectManager={onOpenProjectManager}
          onInspectInstructorRoster={handleInspectInstructorRoster}
          onOpenGroupSwap={(inst, opts) => onOpenGroupSwap(inst, opts)}
          onOpenRemoveInstructor={onOpenRemoveInstructor}
          onCancelSubstitution={onCancelSubstitution}
        />
      )}

      {/* SUB-VIEW 3: EQUIPMENT, SKI PASSES, SAFETY & PAYMENTS */}
      {activeTab === 'operations' && (
        <EquipmentAndPaymentsPanel
          childrenList={operationalScopeChildren}
          projects={projects}
          initialSubTab={operationsSubTab}
          lang={lang}
          onOpenChildDetail={onOpenChildDetail}
          onOpenCashPayment={onOpenCashPayment}
          onQuickTogglePaidTransfer={onQuickTogglePaidTransfer}
          onQuickToggleSkiPass={onQuickToggleSkiPass}
          onQuickToggleRental={onQuickToggleRental}
        />
      )}

      {/* SUB-VIEW 1: LIVE / DAY / PROJECT ROSTER */}
      {activeTab === 'roster' && (
        <div className="space-y-3.5 sm:space-y-4">
          {/* Unassigned Children Pool (respects active search & quick filters) */}
          {displayedUnassigned.length > 0 && scopeMode !== 'live' && (
            <section className="rounded-2xl bg-white border border-orange-300 overflow-hidden">
              <div className="px-4 py-3 bg-orange-50/70 border-b border-orange-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#0B1B2B]">
                    {lang === 'sl'
                      ? `Nerazporejeni otroci (${displayedUnassigned.length})`
                      : `Unassigned Students (${displayedUnassigned.length})`}
                    {selectedDayIso !== 'ALL' && (
                      <span className="ml-2 font-mono text-xs text-[#EA580C]">
                        · {formatDateDDMM(selectedDayIso)}
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {lang === 'sl'
                      ? 'Izberite otroke in jih dodelite učitelju na isti lokaciji (napačne lokacije so zaklenjene).'
                      : 'Select students and assign them to an instructor at the same location.'}
                  </p>
                </div>

                {selectedUnassignedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAssignSelected}
                    className="min-h-[40px] px-4 rounded-xl bg-[#EA580C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#C2410C] shrink-0 whitespace-nowrap"
                  >
                    <ArrowRightLeft className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'sl'
                        ? `Razporedi izbrane (${selectedUnassignedIds.length})`
                        : `Assign Selected (${selectedUnassignedIds.length})`}
                    </span>
                  </button>
                )}
              </div>

              {!trimmedQuery && (
                <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setUnassignedLevelFilter('ALL')}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                      unassignedLevelFilter === 'ALL'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {lang === 'sl' ? 'Vsi' : 'All'} ({unassignedChildren.length})
                  </button>
                  {SKILL_LEVELS.map((lvl) => {
                    const count = unassignedChildren.filter((c) => c.skillLevel === lvl).length;
                    if (count === 0) return null;
                    const active = unassignedLevelFilter === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setUnassignedLevelFilter(lvl)}
                        className={`min-h-[34px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                          active
                            ? 'bg-[#EA580C] text-white'
                            : lvl === 'Neznan'
                              ? 'bg-amber-50 border border-amber-200 text-amber-900'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {translateSkillLevel(lvl, lang)} ({count})
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="divide-y divide-slate-100">
                {displayedUnassigned.map((child) => {
                  const isSelected = selectedUnassignedIds.includes(child.id);
                  const proj = projectMap.get(child.projectId);
                  return (
                    <div
                      key={child.id}
                      className={`px-3.5 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                        isSelected ? 'bg-orange-50/50' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleUnassignedSelect(child.id)}
                          aria-pressed={isSelected}
                          aria-label={child.fullName}
                          className={`min-h-[38px] min-w-[38px] rounded-xl border-2 flex items-center justify-center shrink-0 transition ${
                            isSelected
                              ? 'bg-[#EA580C] border-[#EA580C] text-white'
                              : 'bg-slate-50 border-slate-300 text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenChildDetail(child)}
                          className="min-w-0 text-left group"
                        >
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-[#0B1B2B] group-hover:text-[#EA580C] group-hover:underline truncate">
                              {child.fullName}
                            </span>
                            <span className="font-mono text-xs text-slate-400">
                              {child.age}{lang === 'sl' ? 'l' : 'y'} · {formatBirthDate(child.birthDate, lang)}
                            </span>
                            {proj && (
                              <span className="text-xs font-extrabold text-[#EA580C] inline-flex items-center gap-0.5">
                                <MapPin className="w-3 h-3" />
                                {proj.name} ({proj.location})
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center flex-wrap gap-x-2">
                            <span className="font-mono tabular-nums font-semibold text-[#0B1B2B]">
                              {formatDateRangeDDMM(child.startDate, child.endDate, lang)} · {child.startTime}–{child.endTime}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{child.parentName}</span>
                            {!child.paid && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-bold text-amber-700">
                                  {lang === 'sl'
                                    ? `Neplačano (${child.priceEur} €)`
                                    : `Unpaid (${child.priceEur} €)`}
                                </span>
                              </>
                            )}
                          </div>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
                        <select
                          aria-label={t.skillLevel}
                          value={child.skillLevel}
                          onChange={(e) => onQuickSetLevel(child, e.target.value as SkillLevel)}
                          className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold ${
                            child.skillLevel === 'Neznan'
                              ? 'bg-amber-50 border-amber-300 text-amber-900'
                              : 'bg-slate-50 border-slate-200 text-[#0B1B2B]'
                          }`}
                        >
                          {SKILL_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {translateSkillLevel(lvl, lang)}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => onOpenHandover([child])}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold hover:bg-slate-800 whitespace-nowrap"
                        >
                          {lang === 'sl' ? 'Dodeli učitelju' : 'Assign'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* End-of-Day Checkout Safety Alert (hidden during active search so empty search shows zero student chips) */}
          {onSnowChildren.length > 0 && !trimmedQuery && (
            <section className="rounded-2xl bg-amber-50 border border-amber-300 p-3 sm:p-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2 className="text-xs sm:text-sm font-extrabold text-amber-950">
                      {t.endOfDayAlertTitle} ({onSnowChildren.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => onBulkCheckOut(onSnowChildren)}
                      className="text-xs font-extrabold text-[#15803D] hover:underline"
                    >
                      {lang === 'sl' ? 'Odjavi vse naenkrat' : 'Check out all'}
                    </button>
                  </div>
                  <div className="mt-2 hidden sm:flex flex-wrap gap-1.5">
                    {onSnowChildren.map((child) => (
                      <div
                        key={child.id}
                        className="min-h-[36px] rounded-xl bg-white border border-amber-300 inline-flex items-center overflow-hidden text-xs font-bold text-[#0B1B2B]"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenChildDetail(child)}
                          className="px-2.5 py-1 hover:bg-slate-50 text-left"
                        >
                          {child.fullName} · {child.slopeLocation}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCheckOut(child)}
                          className="px-2.5 py-1 border-l border-amber-200 text-[#15803D] hover:bg-emerald-50 inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {lang === 'sl' ? 'Odjavi' : 'Out'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 6-Metric Operational Strip (WCAG AA/AAA high contrast in both default and active states) */}
          <section className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
            {(
              [
                {
                  key: 'ALL' as const,
                  label: t.totalChildren,
                  count: scopedChildren.length,
                  inactiveCountClass: 'text-slate-900',
                  activeCardClass: 'bg-slate-900 border-slate-900 text-white ring-2 ring-[#EA580C]/50',
                  activeLabelClass: 'text-slate-100',
                  activeCountClass: 'text-white',
                },
                {
                  key: 'ONSNOW' as const,
                  label: t.onSnowNow,
                  count: onSnowChildren.length,
                  inactiveCountClass: 'text-emerald-700',
                  activeCardClass: 'bg-emerald-800 border-emerald-900 text-white ring-2 ring-emerald-300',
                  activeLabelClass: 'text-emerald-50',
                  activeCountClass: 'text-white',
                },
                {
                  key: 'SOS' as const,
                  label: t.medicalAlertsCount,
                  count: medicalCount,
                  inactiveCountClass: 'text-red-700',
                  activeCardClass: 'bg-red-700 border-red-800 text-white ring-2 ring-red-300',
                  activeLabelClass: 'text-red-50',
                  activeCountClass: 'text-white',
                },
                {
                  key: 'UNPAID' as const,
                  label: lang === 'sl' ? 'Neplačano' : 'Unpaid',
                  count: unpaidCount,
                  inactiveCountClass: unpaidCount > 0 ? 'text-amber-800' : 'text-slate-700',
                  activeCardClass: 'bg-amber-800 border-amber-900 text-white ring-2 ring-amber-300',
                  activeLabelClass: 'text-amber-50',
                  activeCountClass: 'text-white',
                },
                {
                  key: 'NOPASS' as const,
                  label: lang === 'sl' ? 'Brez karte' : 'No Pass',
                  count: noPassCount,
                  inactiveCountClass: noPassCount > 0 ? 'text-red-700' : 'text-slate-700',
                  activeCardClass: 'bg-slate-900 border-slate-900 text-white ring-2 ring-red-400',
                  activeLabelClass: 'text-slate-100',
                  activeCountClass: 'text-white',
                },
                {
                  key: 'RENTAL' as const,
                  label: lang === 'sl' ? 'Izposoja' : 'Rentals',
                  count: rentalCount,
                  inactiveCountClass: 'text-slate-900',
                  activeCardClass: 'bg-slate-900 border-slate-900 text-white ring-2 ring-[#EA580C]/50',
                  activeLabelClass: 'text-slate-100',
                  activeCountClass: 'text-white',
                },
              ]
            ).map((card) => {
              const active = quickFilter === card.key;
              return (
                <button
                  key={card.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setQuickFilter(active && card.key !== 'ALL' ? 'ALL' : card.key)}
                  className={`rounded-2xl p-2.5 sm:p-3 text-left border transition shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
                    active
                      ? card.activeCardClass
                      : 'bg-white border-slate-200 text-slate-900 hover:border-slate-400'
                  }`}
                >
                  <div
                    className={`text-[11px] font-bold truncate ${
                      active ? card.activeLabelClass : 'text-slate-600'
                    }`}
                  >
                    {card.label}
                  </div>
                  <div
                    className={`mt-0.5 sm:mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums ${
                      active ? card.activeCountClass : card.inactiveCountClass
                    }`}
                  >
                    {card.count}
                  </div>
                </button>
              );
            })}
          </section>

          {/* Instructor Filter Cards Strip (compact horizontal strip on mobile, full grid on sm+) */}
          {!trimmedQuery && (
            <section className="rounded-2xl bg-white border border-slate-200 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <h2 className="text-xs font-extrabold text-slate-600">
                  {scopeMode === 'live'
                    ? lang === 'sl'
                      ? 'Učitelji trenutno na snegu'
                      : 'Instructors Live on Snow'
                    : selectedDayIso !== 'ALL'
                      ? lang === 'sl'
                        ? `Učitelji in skupine na dan ${formatDateDDMM(selectedDayIso)}`
                        : `Instructors & Groups on ${formatDateDDMM(selectedDayIso)}`
                      : lang === 'sl'
                        ? 'Učitelji in skupine'
                        : 'Instructors & Groups'}
                </h2>
                <div className="flex items-center gap-3 text-xs">
                  <span className="hidden sm:inline font-mono tabular-nums text-slate-500">
                    {checkedOutCount}/{operationalScopeChildren.length} {t.handedToParents.toLowerCase()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('coverage')}
                    className="font-extrabold text-[#EA580C] hover:underline"
                  >
                    {lang === 'sl' ? 'Matrika učiteljev' : 'Coverage matrix'}
                  </button>
                </div>
              </div>
              <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-2 overflow-x-auto pb-0.5 sm:pb-0">
                {scopedInstructors.map((inst) => {
                  const assigned = scopedChildren.filter((c) => getEffectiveInstructorId(c) === inst.id);
                  const onSnow = assigned.filter((c) => c.status === 'Na snegu').length;
                  const overloaded = assigned.length > 6;
                  const active = selectedInstructorFilter === inst.id;
                  const scheduleEntries = getInstructorSchedule(inst.id, projects, assignments);
                  return (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => setSelectedInstructorFilter(active ? 'ALL' : inst.id)}
                      className={`min-w-[168px] sm:min-w-0 shrink-0 sm:shrink rounded-xl p-2.5 sm:p-3 border text-left transition ${
                        active
                          ? 'border-[#EA580C] bg-orange-50/70'
                          : overloaded
                            ? 'border-red-300 bg-red-50/40'
                            : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-[#0B1B2B] truncate">
                          {inst.fullName}
                        </span>
                        <span
                          className={`font-mono text-xs font-extrabold tabular-nums ${
                            overloaded ? 'text-red-700' : 'text-[#EA580C]'
                          }`}
                        >
                          {onSnow}/{assigned.length}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] sm:text-xs font-bold text-[#EA580C] truncate">
                        {inst.groupLevel ? translateSkillLevel(inst.groupLevel, lang) : '—'} ·{' '}
                        {inst.groupName || ''}
                      </div>
                      <div className="hidden sm:block mt-1 space-y-0.5 text-[10px] text-slate-600">
                        {scheduleEntries.length === 0 ? (
                          <span className="text-amber-700 font-bold">
                            {lang === 'sl' ? 'Brez dodeljene lokacije' : 'No location assigned'}
                          </span>
                        ) : (
                          scheduleEntries.map((e) => (
                            <div key={e.assignmentId} className="truncate font-mono">
                              <strong className="font-sans text-[#0B1B2B]">{e.project.location}:</strong>{' '}
                              {e.compactDates}
                            </div>
                          ))
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Live Child Locator Search Bar (Directly filters rendered groups and student cards below) */}
          <section className="rounded-2xl bg-white border border-slate-200 p-3 sm:p-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label={t.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-[#0B1B2B] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={lang === 'sl' ? 'Počisti iskanje' : 'Clear search'}
                  title={lang === 'sl' ? 'Počisti iskanje' : 'Clear search'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/70"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {trimmedQuery && totalMatchingRenderedStudents > 0 && (
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  {lang === 'sl'
                    ? `Prikazanih otrok za »${searchQuery.trim()}«:`
                    : `Showing students matching "${searchQuery.trim()}":`}{' '}
                  <strong className="font-mono text-[#0B1B2B]">{totalMatchingRenderedStudents}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="font-bold text-[#EA580C] hover:underline"
                >
                  {lang === 'sl' ? 'Počisti iskanje' : 'Clear search'}
                </button>
              </div>
            )}
          </section>

          {/* Active Daily Substitutions Banner */}
          {activeScopeSubstitutions.length > 0 && !trimmedQuery && (
            <section className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    {lang === 'sl'
                      ? `Aktivna dnevna nadomeščanja (${activeScopeSubstitutions.length})`
                      : `Active Daily Substitutions (${activeScopeSubstitutions.length})`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenGroupSwap(undefined, {
                    dateIso: selectedDayIso !== 'ALL' ? selectedDayIso : todayIso,
                    projectId: selectedProjectId !== 'ALL' ? selectedProjectId : undefined,
                  })}
                  className="text-xs font-extrabold text-[#EA580C] hover:underline"
                >
                  {lang === 'sl' ? '+ Novo nadomeščanje' : '+ New cover'}
                </button>
              </div>
              <div className="space-y-1.5">
                {activeScopeSubstitutions.map((sub) => {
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
                        <span className="font-semibold text-slate-500 line-through">
                          {sub.fromInstructorName}
                        </span>
                        <span className="font-extrabold text-[#0B1B2B]">
                          → {sub.toInstructorName}
                        </span>
                        {proj && (
                          <span className="text-slate-500">({proj.location})</span>
                        )}
                        <span className="font-semibold text-amber-800">· {sub.reason}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCancelSubstitution(sub.id)}
                        className="min-h-[30px] px-2.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <Undo2 className="w-3 h-3" />
                        <span>{lang === 'sl' ? 'Prekliči' : 'Revert'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Instructor-Grouped Live / Day / Project Roster */}
          <div className="space-y-6">
            {(trimmedQuery || quickFilter !== 'ALL') && totalMatchingRenderedStudents === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
                <p className="text-sm font-bold text-[#0B1B2B]">{t.noChildrenFound}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setQuickFilter('ALL');
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-slate-900 text-white text-xs font-extrabold hover:bg-slate-800 transition"
                >
                  {lang === 'sl' ? 'Počisti iskanje in filtre' : 'Clear search & filters'}
                </button>
              </div>
            ) : renderedInstructorGroups.length === 0 && displayedUnassigned.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                {scopeMode === 'live'
                  ? lang === 'sl'
                    ? 'Trenutno na snegu ni aktivnih skupin za izbrane filtre.'
                    : 'No active on-snow groups match the selected filters.'
                  : lang === 'sl'
                    ? 'Za izbrani projekt/dan ni dodeljenih učiteljev ali otrok.'
                    : 'No instructors or children match this day/project.'}
              </div>
            ) : (
              renderedInstructorGroups.map(({ inst, children: instChildren }) => {
                const instOnSnow = instChildren.filter((c) => c.status === 'Na snegu').length;
                const instSchedule = getInstructorSchedule(inst.id, projects, assignments);
                const subCovering = effectiveSubDateIso
                  ? substitutions.find(
                      (s) => s.dateIso === effectiveSubDateIso && s.toInstructorId === inst.id,
                    )
                  : undefined;
                const subCoveredBy = effectiveSubDateIso
                  ? substitutions.find(
                      (s) => s.dateIso === effectiveSubDateIso && s.fromInstructorId === inst.id,
                    )
                  : undefined;

                return (
                  <section key={inst.id} className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base sm:text-lg font-extrabold text-[#0B1B2B]">
                          {inst.fullName}
                        </h2>
                        {inst.groupLevel && (
                          <span className="text-xs sm:text-sm font-extrabold text-[#0B1B2B]">
                            · {translateSkillLevel(inst.groupLevel, lang)}
                          </span>
                        )}
                        <span className="text-xs sm:text-sm font-semibold text-[#EA580C] inline-flex items-center gap-1">
                          <MapPin className="w-4 h-4 shrink-0" />
                          {inst.currentSlope}
                        </span>
                        <span className="text-xs sm:text-sm text-slate-500 font-mono tabular-nums">
                          · {instOnSnow}/{instChildren.length} {t.onSnowNow.toLowerCase()}
                        </span>
                        {instSchedule.length > 0 && (
                          <span className="text-xs text-slate-500 font-mono">
                            ·{' '}
                            {instSchedule
                              .map((e) => `${e.project.location} (${e.compactDates})`)
                              .join(' / ')}
                          </span>
                        )}
                        {subCovering && (
                          <span className="text-xs font-extrabold text-amber-800 inline-flex items-center gap-1">
                            · <Stethoscope className="w-3.5 h-3.5" />
                            {lang === 'sl'
                              ? `Nadomešča: ${subCovering.fromInstructorName} (${subCovering.reason})`
                              : `Covering: ${subCovering.fromInstructorName} (${subCovering.reason})`}
                          </span>
                        )}
                        {subCoveredBy && (
                          <span className="text-xs font-extrabold text-red-700 inline-flex items-center gap-1">
                            · <Stethoscope className="w-3.5 h-3.5" />
                            {lang === 'sl'
                              ? `Nadomešča ga/jo: ${subCoveredBy.toInstructorName}`
                              : `Covered by: ${subCoveredBy.toInstructorName}`}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={`tel:${inst.phone}`}
                          className="text-xs font-mono tabular-nums font-semibold text-slate-600 hover:text-[#0B1B2B] inline-flex items-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{inst.phone}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenGroupSwap(inst, {
                              dateIso: selectedDayIso !== 'ALL' ? selectedDayIso : todayIso,
                              projectId: selectedProjectId !== 'ALL' ? selectedProjectId : undefined,
                            })
                          }
                          className="min-h-[34px] px-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>{lang === 'sl' ? 'Zamenjaj učitelja' : 'Swap instructor'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenRemoveInstructor(inst)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{lang === 'sl' ? 'Odstrani' : 'Remove'}</span>
                        </button>
                      </div>
                    </div>

                    {instChildren.length === 0 ? (
                      <div className="rounded-2xl bg-white border border-slate-200 p-5 text-sm text-slate-500 flex items-center gap-2.5">
                        <Users className="w-4 h-4 text-slate-400" />
                        <span>
                          {lang === 'sl'
                            ? 'Za izbrani projekt/dan ni dodeljenih otrok.'
                            : 'No children assigned for this project/day.'}
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                        {instChildren.map((child) => (
                          <ChildCard
                            key={child.id}
                            child={child}
                            project={projectMap.get(child.projectId)}
                            lang={lang}
                            onCheckIn={onCheckIn}
                            onCheckOut={onCheckOut}
                            onOpenHandover={(c) => onOpenHandover([c])}
                            onOpenProgress={onOpenProgress}
                            onOpenSchedule={onOpenSchedule}
                            onOpenDetail={onOpenChildDetail}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
