import React, { useMemo, useState } from 'react';
import {
  Backpack,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Edit3,
  Filter,
  HeartPulse,
  MapPin,
  RotateCcw,
  Search,
  Ticket,
  Users,
} from 'lucide-react';
import { SKILL_LEVELS, translateScheduleSlot, translateSkillLevel } from '../data/i18n';
import { getTodayIsoDate } from '../services/offlineStore';
import type {
  ChildRecord,
  DailyGroupSubstitution,
  Language,
  ScheduleSlot,
  SkillLevel,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import { formatBirthDate, formatDateDDMM, formatDateRangeDDMM } from '../utils/dateFormat';
import { getEffectiveInstructorForChildOnDate } from '../utils/projectRules';

interface CalendarViewProps {
  childrenList: ChildRecord[];
  projects: SkiProject[];
  users: UserAccount[];
  substitutions: DailyGroupSubstitution[];
  lang: Language;
  canEdit: boolean;
  onEditSchedule: (child: ChildRecord) => void;
  onOpenChildDetail: (child: ChildRecord) => void;
}

type SpecialCalendarFilter = 'ALL' | 'ONSNOW' | 'UNPAID' | 'RENTAL' | 'NOPASS' | 'SOS';

const WEEKDAYS = {
  sl: ['Po', 'To', 'Sr', 'Če', 'Pe', 'So', 'Ne'],
  en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
};

const MONTHS = {
  sl: [
    'Januar', 'Februar', 'Marec', 'April', 'Maj', 'Junij',
    'Julij', 'Avgust', 'September', 'Oktober', 'November', 'December',
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
};

function isChildScheduledOnDate(child: ChildRecord, isoDate: string): boolean {
  return child.startDate <= isoDate && isoDate <= child.endDate;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  childrenList,
  projects,
  users,
  substitutions,
  lang,
  canEdit,
  onEditSchedule,
  onOpenChildDetail,
}) => {
  const todayIso = getTodayIsoDate();
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [slotFilter, setSlotFilter] = useState<'ALL' | ScheduleSlot>('ALL');
  const [showAllRoster, setShowAllRoster] = useState(false);

  // Calendar Filters
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const [instructorFilter, setInstructorFilter] = useState<string>('ALL');
  const [levelFilter, setLevelFilter] = useState<'ALL' | SkillLevel>('ALL');
  const [specialFilter, setSpecialFilter] = useState<SpecialCalendarFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const instructors = useMemo(
    () => users.filter((u) => u.active && u.role === 'UCITELJ'),
    [users],
  );

  const uniqueLocations = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => {
      if (p.location) set.add(p.location);
    });
    return Array.from(set).sort();
  }, [projects]);

  // Non-instructor base filters (instructor filter is evaluated per-day when substitutions exist)
  const baseNonInstructorPool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return childrenList.filter((c) => {
      if (projectFilter !== 'ALL' && c.projectId !== projectFilter) return false;
      if (locationFilter !== 'ALL') {
        const proj = projectMap.get(c.projectId);
        if (proj?.location !== locationFilter) return false;
      }
      if (levelFilter !== 'ALL' && c.skillLevel !== levelFilter) return false;

      if (specialFilter === 'ONSNOW' && c.status !== 'Na snegu') return false;
      if (specialFilter === 'UNPAID' && c.paid) return false;
      if (specialFilter === 'RENTAL' && !c.rentalEquipment) return false;
      if (specialFilter === 'NOPASS' && c.hasSkiPass) return false;
      if (specialFilter === 'SOS' && !(c.medicalNote.trim().length > 0 || c.chairliftEscort)) {
        return false;
      }

      if (q) {
        const proj = projectMap.get(c.projectId);
        const match =
          c.fullName.toLowerCase().includes(q) ||
          c.parentName.toLowerCase().includes(q) ||
          c.currentInstructorName.toLowerCase().includes(q) ||
          c.groupName.toLowerCase().includes(q) ||
          (proj?.name.toLowerCase().includes(q) ?? false);
        if (!match) return false;
      }
      return true;
    });
  }, [
    childrenList,
    projectFilter,
    locationFilter,
    levelFilter,
    specialFilter,
    searchQuery,
    projectMap,
  ]);

  const matchesInstructorOnDate = (child: ChildRecord, isoDate?: string): boolean => {
    if (instructorFilter === 'ALL') return true;
    const effId = isoDate
      ? getEffectiveInstructorForChildOnDate(child, isoDate, substitutions).instructorId
      : child.currentInstructorId;
    if (instructorFilter === 'UNASSIGNED') return !effId;
    return effId === instructorFilter;
  };

  // Base children matching all non-date calendar filters (used for "All filtered" roster view)
  const filteredPool = useMemo(() => {
    return baseNonInstructorPool.filter((c) => matchesInstructorOnDate(c));
  }, [baseNonInstructorPool, instructorFilter, substitutions]);

  const hasFilters =
    projectFilter !== 'ALL' ||
    locationFilter !== 'ALL' ||
    instructorFilter !== 'ALL' ||
    levelFilter !== 'ALL' ||
    specialFilter !== 'ALL' ||
    slotFilter !== 'ALL' ||
    searchQuery.trim().length > 0;

  const resetAllFilters = () => {
    setProjectFilter('ALL');
    setLocationFilter('ALL');
    setInstructorFilter('ALL');
    setLevelFilter('ALL');
    setSpecialFilter('ALL');
    setSlotFilter('ALL');
    setSearchQuery('');
  };

  const [viewYear, viewMonth] = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    return [y || 2026, (m || 12) - 1];
  }, [selectedDate]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    const pad = (n: number) => String(n).padStart(2, '0');
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${viewYear}-${pad(viewMonth + 1)}-${pad(d)}`);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const changeMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    const pad = (n: number) => String(n).padStart(2, '0');
    setSelectedDate(`${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-01`);
  };

  const dayChildren = useMemo(() => {
    return baseNonInstructorPool
      .filter((c) => isChildScheduledOnDate(c, selectedDate) && matchesInstructorOnDate(c, selectedDate))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [baseNonInstructorPool, selectedDate, instructorFilter, substitutions]);

  const displayedChildren = useMemo(() => {
    const base = showAllRoster ? filteredPool : dayChildren;
    if (slotFilter === 'ALL') return base;
    return base.filter((c) => c.scheduleSlot === slotFilter);
  }, [filteredPool, dayChildren, showAllRoster, slotFilter]);

  const counts = useMemo(() => {
    const list = showAllRoster ? filteredPool : dayChildren;
    return {
      all: list.length,
      CEL_DAN: list.filter((c) => c.scheduleSlot === 'CEL_DAN').length,
      DOPOLDAN: list.filter((c) => c.scheduleSlot === 'DOPOLDAN').length,
      POPOLDAN: list.filter((c) => c.scheduleSlot === 'POPOLDAN').length,
      PO_URAH: list.filter((c) => c.scheduleSlot === 'PO_URAH').length,
    };
  }, [filteredPool, dayChildren, showAllRoster]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1B2B] tracking-tight">
            {lang === 'sl' ? 'Koledar in urniki otrok' : 'Calendar & Student Schedules'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {lang === 'sl'
              ? 'Filtrirajte koledar po projektu, lokaciji, učitelju, nivoju, opremi in plačilih.'
              : 'Filter schedules by project, location, instructor, skill level, gear, and payments.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAllRoster((v) => !v)}
          className={`min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-bold whitespace-nowrap transition ${
            showAllRoster
              ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
              : 'bg-white border-slate-300 text-[#0B1B2B] hover:bg-slate-50'
          }`}
        >
          {showAllRoster
            ? lang === 'sl'
              ? `Prikaži samo ${formatDateDDMM(selectedDate)}`
              : `Show only ${formatDateDDMM(selectedDate)}`
            : lang === 'sl'
              ? `Vsi filtrirani (${filteredPool.length})`
              : `All filtered (${filteredPool.length})`}
        </button>
      </div>

      {/* Comprehensive Calendar Filter Bar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>{lang === 'sl' ? 'Filtri koledarja' : 'Calendar Filters'}</span>
            <span className="font-mono text-slate-400">
              ({filteredPool.length}/{childrenList.length})
            </span>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-extrabold text-[#EA580C] hover:underline inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'sl' ? 'Ponastavi filtre' : 'Reset filters'}</span>
            </button>
          )}
        </div>

        {/* Selectors Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'sl' ? 'Išči otroka / starša...' : 'Search child / parent...'}
              className="w-full min-h-[38px] pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-[#0B1B2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

          <select
            aria-label={lang === 'sl' ? 'Projekt' : 'Project'}
            value={projectFilter}
            onChange={(e) => {
              const pid = e.target.value;
              setProjectFilter(pid);
              const proj = projectMap.get(pid);
              if (proj) {
                setSelectedDate(proj.startDate);
                setShowAllRoster(false);
              }
            }}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
          >
            <option value="ALL">{lang === 'sl' ? 'Vsi projekti' : 'All projects'}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({formatDateRangeDDMM(p.startDate, p.endDate)})
              </option>
            ))}
          </select>

          <select
            aria-label={lang === 'sl' ? 'Lokacija' : 'Location'}
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
          >
            <option value="ALL">{lang === 'sl' ? 'Vse lokacije' : 'All locations'}</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            aria-label={lang === 'sl' ? 'Učitelj' : 'Instructor'}
            value={instructorFilter}
            onChange={(e) => setInstructorFilter(e.target.value)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
          >
            <option value="ALL">{lang === 'sl' ? 'Vsi učitelji' : 'All instructors'}</option>
            <option value="UNASSIGNED">{lang === 'sl' ? 'Nerazporejeni otroci' : 'Unassigned only'}</option>
            {instructors.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.fullName}
              </option>
            ))}
          </select>

          <select
            aria-label={lang === 'sl' ? 'Nivo' : 'Level'}
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as 'ALL' | SkillLevel)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
          >
            <option value="ALL">{lang === 'sl' ? 'Vsi nivoji znanja' : 'All skill levels'}</option>
            {SKILL_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {translateSkillLevel(lvl, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Special Quick Toggles */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              ['ALL', lang === 'sl' ? 'Vse posebnosti' : 'All flags'],
              ['ONSNOW', lang === 'sl' ? 'Na snegu' : 'On snow'],
              ['UNPAID', lang === 'sl' ? 'Neplačano' : 'Unpaid'],
              ['RENTAL', lang === 'sl' ? 'Izposoja opreme' : 'Rental gear'],
              ['NOPASS', lang === 'sl' ? 'Brez karte' : 'No ski pass'],
              ['SOS', lang === 'sl' ? 'SOS / Sedežnica' : 'SOS / Lift'],
            ] as const
          ).map(([key, label]) => {
            const active = specialFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSpecialFilter(active && key !== 'ALL' ? 'ALL' : key)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-[#EA580C] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Interactive Month Calendar */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-[#0B1B2B]"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="text-center">
              <div className="text-base font-extrabold text-[#0B1B2B]">
                {MONTHS[lang][viewMonth]} {viewYear}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayIso);
                  setShowAllRoster(false);
                }}
                className="text-[11px] font-bold text-[#EA580C] hover:underline"
              >
                {lang === 'sl' ? 'Skoči na danes' : 'Jump to today'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-[#0B1B2B]"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400 mb-1.5">
            {WEEKDAYS[lang].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((iso, idx) => {
              if (!iso) return <div key={`empty-${idx}`} className="h-12" />;
              const count = baseNonInstructorPool.filter(
                (c) => isChildScheduledOnDate(c, iso) && matchesInstructorOnDate(c, iso),
              ).length;
              const isSelected = iso === selectedDate && !showAllRoster;
              const isToday = iso === todayIso;
              const dayNum = Number(iso.slice(8, 10));

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(iso);
                    setShowAllRoster(false);
                  }}
                  className={`h-12 rounded-xl flex flex-col items-center justify-center transition border ${
                    isSelected
                      ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                      : isToday
                        ? 'bg-orange-50 border-[#EA580C] text-[#0B1B2B]'
                        : count > 0
                          ? 'bg-slate-50 border-slate-200 text-[#0B1B2B] hover:border-slate-400'
                          : 'bg-white border-transparent text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-extrabold font-mono tabular-nums leading-none">
                    {dayNum}
                  </span>
                  {count > 0 && (
                    <span
                      className={`mt-1 text-[10px] font-mono font-bold tabular-nums leading-none ${
                        isSelected ? 'text-[#FDBA74]' : 'text-[#EA580C]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily Schedule Breakdown & Child Rows */}
        <section className="lg:col-span-7 space-y-3">
          {/* Slot Filter Strip */}
          <div className="grid grid-cols-5 gap-1.5">
            {(
              [
                ['ALL', lang === 'sl' ? 'Vsi' : 'All', counts.all],
                ['CEL_DAN', lang === 'sl' ? 'Cel dan' : 'Full', counts.CEL_DAN],
                ['DOPOLDAN', lang === 'sl' ? 'Dop.' : 'AM', counts.DOPOLDAN],
                ['POPOLDAN', lang === 'sl' ? 'Pop.' : 'PM', counts.POPOLDAN],
                ['PO_URAH', lang === 'sl' ? 'Ure' : 'Hr', counts.PO_URAH],
              ] as const
            ).map(([key, label, count]) => {
              const active = slotFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSlotFilter(key)}
                  className={`min-h-[42px] px-1.5 rounded-xl text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition ${
                    active
                      ? 'bg-[#0B1B2B] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      active ? 'text-[#FDBA74]' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-[#0B1B2B] flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#EA580C]" />
                <span>
                  {showAllRoster
                    ? lang === 'sl'
                      ? 'Vsi filtrirani otroci'
                      : 'All filtered children'
                    : `${lang === 'sl' ? 'Razpored za' : 'Schedule for'} ${formatDateDDMM(selectedDate)}`}
                </span>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-slate-500">
                {displayedChildren.length} {lang === 'sl' ? 'otrok' : 'students'}
              </span>
            </div>

            {displayedChildren.length === 0 ? (
              <div className="p-8 text-center">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-[#0B1B2B]">
                  {lang === 'sl'
                    ? 'Za izbrani dan in filter ni vpisanih otrok.'
                    : 'No children scheduled for this date and filter.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {displayedChildren.map((child) => {
                  const proj = projectMap.get(child.projectId);
                  const eff = !showAllRoster
                    ? getEffectiveInstructorForChildOnDate(child, selectedDate, substitutions)
                    : {
                        instructorId: child.currentInstructorId,
                        instructorName: child.currentInstructorName,
                        substitution: null,
                      };
                  return (
                    <div
                      key={child.id}
                      className="px-3.5 sm:px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenChildDetail(child)}
                        className="min-w-0 flex-1 text-left group"
                      >
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-mono text-xs font-extrabold tabular-nums text-[#EA580C] inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            {child.startTime}–{child.endTime}
                          </span>
                          <span className="text-sm sm:text-base font-extrabold text-[#0B1B2B] group-hover:text-[#EA580C] group-hover:underline truncate">
                            {child.fullName}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {child.age}{lang === 'sl' ? 'l' : 'y'} · {formatBirthDate(child.birthDate, lang)}
                          </span>
                        </div>

                        <div className="mt-0.5 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-600">
                          <span className="font-semibold text-[#0B1B2B]">
                            {translateScheduleSlot(child.scheduleSlot, lang)}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-mono tabular-nums font-semibold text-[#0B1B2B]">
                            {formatDateRangeDDMM(child.startDate, child.endDate, lang)}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span
                            className={
                              eff.substitution
                                ? 'font-extrabold text-amber-800'
                                : eff.instructorId
                                  ? ''
                                  : 'font-bold text-[#EA580C]'
                            }
                          >
                            {eff.substitution
                              ? lang === 'sl'
                                ? `${eff.instructorName} (nadomešča ${eff.substitution.fromInstructorName})`
                                : `${eff.instructorName} (covering ${eff.substitution.fromInstructorName})`
                              : eff.instructorName ||
                                (lang === 'sl' ? 'Nerazporejeno' : 'Unassigned')}
                          </span>
                          {proj && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="inline-flex items-center gap-0.5 font-semibold text-[#0B1B2B]">
                                <MapPin className="w-3 h-3 text-[#EA580C]" />
                                {proj.location}
                              </span>
                            </>
                          )}
                          {child.rentalEquipment && (
                            <span className="font-bold text-sky-700 inline-flex items-center gap-0.5">
                              · <Backpack className="w-3 h-3" /> {lang === 'sl' ? 'Izposoja' : 'Rental'}
                            </span>
                          )}
                          {!child.paid && (
                            <span className="font-bold text-amber-700 inline-flex items-center gap-0.5">
                              · <CreditCard className="w-3 h-3" />{' '}
                              {lang === 'sl' ? `Neplačano (${child.priceEur} €)` : `Unpaid (${child.priceEur} €)`}
                            </span>
                          )}
                          {!child.hasSkiPass && (
                            <span className="font-bold text-red-700 inline-flex items-center gap-0.5">
                              · <Ticket className="w-3 h-3" /> {lang === 'sl' ? 'Brez karte' : 'No pass'}
                            </span>
                          )}
                          {child.medicalNote && (
                            <span className="font-bold text-red-700 inline-flex items-center gap-0.5">
                              · <HeartPulse className="w-3 h-3" /> SOS
                            </span>
                          )}
                        </div>
                      </button>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditSchedule(child)}
                          className="min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-[#0B1B2B] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>{lang === 'sl' ? 'Uredi' : 'Edit'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
