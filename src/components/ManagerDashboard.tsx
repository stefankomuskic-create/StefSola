import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  MapPin,
  Phone,
  Search,
  Ticket,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  DICTIONARY,
  SKILL_LEVELS,
  translateScheduleSlot,
  translateSkillLevel,
  translateStatus,
} from '../data/i18n';
import type { ChildRecord, Language, SkillLevel, UserAccount } from '../types/skiSchool';
import { formatDateDDMM, formatDateRangeDDMM } from '../utils/dateFormat';
import { ChildCard } from './ChildCard';

interface ManagerDashboardProps {
  users: UserAccount[];
  childrenList: ChildRecord[];
  lang: Language;
  onCheckIn: (child: ChildRecord) => void;
  onCheckOut: (child: ChildRecord) => void;
  onOpenHandover: (children: ChildRecord[]) => void;
  onOpenProgress: (child: ChildRecord) => void;
  onOpenSchedule: (child: ChildRecord) => void;
  onOpenChildDetail: (child: ChildRecord) => void;
  onOpenAddChild: () => void;
  onOpenImportChildren: () => void;
  onOpenAddInstructor: () => void;
  onQuickSetLevel: (child: ChildRecord, level: SkillLevel) => void;
}

type ManagerQuickFilter = 'ALL' | 'ONSNOW' | 'UNASSIGNED' | 'UNPAID' | 'NOPASS' | 'RENTAL' | 'SOS';

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  users,
  childrenList,
  lang,
  onCheckIn,
  onCheckOut,
  onOpenHandover,
  onOpenProgress,
  onOpenSchedule,
  onOpenChildDetail,
  onOpenAddChild,
  onOpenImportChildren,
  onOpenAddInstructor,
  onQuickSetLevel,
}) => {
  const t = DICTIONARY[lang];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInstructorFilter, setSelectedInstructorFilter] = useState<string>('ALL');
  const [quickFilter, setQuickFilter] = useState<ManagerQuickFilter>('ALL');
  const [unassignedLevelFilter, setUnassignedLevelFilter] = useState<'ALL' | SkillLevel>('ALL');
  const [selectedUnassignedIds, setSelectedUnassignedIds] = useState<string[]>([]);

  const instructors = useMemo(
    () => users.filter((u) => u.active && u.role === 'UCITELJ'),
    [users],
  );

  const unassignedChildren = useMemo(
    () => childrenList.filter((c) => !c.currentInstructorId),
    [childrenList],
  );

  const filteredUnassigned = useMemo(() => {
    if (unassignedLevelFilter === 'ALL') return unassignedChildren;
    return unassignedChildren.filter((c) => c.skillLevel === unassignedLevelFilter);
  }, [unassignedChildren, unassignedLevelFilter]);

  const onSnowChildren = useMemo(
    () => childrenList.filter((c) => c.status === 'Na snegu'),
    [childrenList],
  );

  const checkedOutCount = childrenList.filter((c) => c.status === 'Predan staršem').length;
  const unpaidCount = childrenList.filter((c) => !c.paid).length;
  const noPassCount = childrenList.filter((c) => !c.hasSkiPass).length;
  const rentalCount = childrenList.filter((c) => c.rentalEquipment).length;
  const medicalCount = childrenList.filter(
    (c) => c.medicalNote.trim().length > 0 || c.chairliftEscort,
  ).length;

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return childrenList.filter(
      (c) =>
        c.fullName.toLowerCase().includes(trimmedQuery) ||
        c.groupName.toLowerCase().includes(trimmedQuery) ||
        c.parentName.toLowerCase().includes(trimmedQuery) ||
        c.slopeLocation.toLowerCase().includes(trimmedQuery) ||
        c.currentInstructorName.toLowerCase().includes(trimmedQuery) ||
        c.skillLevel.toLowerCase().includes(trimmedQuery) ||
        c.id.toLowerCase().includes(trimmedQuery),
    );
  }, [childrenList, trimmedQuery]);

  const filteredChildrenByMode = useMemo(() => {
    return childrenList.filter((c) => {
      if (quickFilter === 'ONSNOW') return c.status === 'Na snegu';
      if (quickFilter === 'UNASSIGNED') return !c.currentInstructorId;
      if (quickFilter === 'UNPAID') return !c.paid;
      if (quickFilter === 'NOPASS') return !c.hasSkiPass;
      if (quickFilter === 'RENTAL') return c.rentalEquipment;
      if (quickFilter === 'SOS') return c.medicalNote.trim().length > 0 || c.chairliftEscort;
      return true;
    });
  }, [childrenList, quickFilter]);

  const visibleInstructors = useMemo(() => {
    if (selectedInstructorFilter === 'ALL') return instructors;
    return instructors.filter((i) => i.id === selectedInstructorFilter);
  }, [instructors, selectedInstructorFilter]);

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
      'ID', 'Ime_Priimek', 'Starost', 'Skupina', 'Ucitelj', 'Proga', 'Status',
      'Zacetek_Datum', 'Konec_Datum', 'Termin', 'Ura_Od', 'Ura_Do',
      'Placano', 'Smucarska_Karta', 'Izposoja', 'SOS_Opomba', 'Sedeznica',
      'Stopnja', 'Diploma_Opomba', 'Stars', 'Telefon_Starsa', 'Prevzem', 'Oddaja',
    ];
    const escape = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = childrenList.map((c) => [
      c.id, c.fullName, c.age, c.groupName, c.currentInstructorName || 'Nerazporejeno', c.slopeLocation, c.status,
      formatDateDDMM(c.startDate), formatDateDDMM(c.endDate), c.scheduleSlot, c.startTime, c.endTime,
      c.paid ? 'DA' : 'NE', c.hasSkiPass ? 'DA' : 'NE', c.rentalEquipment ? 'DA' : 'NE',
      c.medicalNote, c.chairliftEscort ? 'DA' : 'NE', c.skillLevel, c.diplomaNote,
      c.parentName, c.parentPhone, c.checkInTime, c.checkOutTime,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StefSola_Porocilo_${formatDateDDMM(new Date().toISOString().slice(0, 10)).replace(' ', '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header & Manager Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1B2B] tracking-tight">
            {t.officeOverview}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {lang === 'sl'
              ? 'Nadzor skupin po nivojih, uvoz in razporejanje otrok, plačila, smučarske karte in urniki.'
              : 'Live groups by level, bulk import & assignment, payments, ski passes, and schedules.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenImportChildren}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#C2410C] whitespace-nowrap"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{lang === 'sl' ? 'Uvoz otrok' : 'Import Students'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddChild}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-800 whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{t.addChild}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddInstructor}
            className="min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
          >
            <Users className="w-4 h-4 shrink-0 text-[#EA580C]" />
            <span>{lang === 'sl' ? 'Dodaj učitelja' : 'Add Instructor'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0 text-slate-600" />
            <span>{lang === 'sl' ? 'CSV' : 'CSV'}</span>
          </button>
        </div>
      </div>

      {/* Unassigned Children Pool by Level (Ready for Manager Assignment!) */}
      {unassignedChildren.length > 0 && (
        <section className="rounded-2xl bg-white border-2 border-[#EA580C]/40 overflow-hidden">
          <div className="px-4 py-3 bg-orange-50/70 border-b border-orange-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#0B1B2B]">
                {lang === 'sl'
                  ? `Nerazporejeni otroci po nivojih (${unassignedChildren.length})`
                  : `Unassigned Students by Level (${unassignedChildren.length})`}
              </h2>
              <p className="text-xs text-slate-600">
                {lang === 'sl'
                  ? 'Izberite enega ali več otrok istega nivoja in jih dodelite ustreznemu učitelju.'
                  : 'Select one or more students by level and assign them to an instructor.'}
              </p>
            </div>

            {selectedUnassignedIds.length > 0 && (
              <button
                type="button"
                onClick={handleAssignSelected}
                className="min-h-[42px] px-4 rounded-xl bg-[#EA580C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#C2410C] shrink-0 whitespace-nowrap"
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

          {/* Level Filter Strip for Unassigned Pool */}
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setUnassignedLevelFilter('ALL')}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                unassignedLevelFilter === 'ALL'
                  ? 'bg-[#0B1B2B] text-white'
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
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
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

          <div className="divide-y divide-slate-100">
            {filteredUnassigned.map((child) => {
              const isSelected = selectedUnassignedIds.includes(child.id);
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
                      className={`min-h-[40px] min-w-[40px] rounded-xl border-2 flex items-center justify-center shrink-0 transition ${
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
                        <span className="font-mono text-xs text-slate-400">{child.age}l</span>
                        <span className="font-mono text-xs font-bold text-[#EA580C]">
                          {child.startTime}–{child.endTime} ({translateScheduleSlot(child.scheduleSlot, lang)})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center flex-wrap gap-x-2">
                        <span className="font-mono tabular-nums font-semibold text-[#0B1B2B]">
                          {formatDateRangeDDMM(child.startDate, child.endDate)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{child.parentName}</span>
                        {!child.paid && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-amber-700">
                              {lang === 'sl' ? `Neplačano (${child.priceEur} €)` : `Unpaid (${child.priceEur} €)`}
                            </span>
                          </>
                        )}
                        {child.medicalNote && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-red-700">{child.medicalNote}</span>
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
                      className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-bold ${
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
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold hover:bg-slate-800 whitespace-nowrap"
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

      {/* End-of-Day Checkout Safety Alert */}
      {onSnowChildren.length > 0 && (
        <section className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 sm:p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-extrabold text-amber-950">
                {t.endOfDayAlertTitle} ({onSnowChildren.length})
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {onSnowChildren.map((child) => (
                  <div
                    key={child.id}
                    className="min-h-[40px] rounded-xl bg-white border border-amber-300 inline-flex items-center overflow-hidden text-xs font-bold text-[#0B1B2B]"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenChildDetail(child)}
                      className="px-3 py-2 hover:bg-slate-50 text-left"
                    >
                      {child.fullName} · {child.startTime}–{child.endTime} ({child.slopeLocation})
                    </button>
                    <button
                      type="button"
                      onClick={() => onCheckOut(child)}
                      className="px-2.5 py-2 border-l border-amber-200 text-[#15803D] hover:bg-emerald-50 inline-flex items-center gap-1 whitespace-nowrap"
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

      {/* Manager 6-Metric Operational Strip (Clickable Filters) */}
      <section className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
        {(
          [
            ['ALL', t.totalChildren, childrenList.length, 'text-[#0B1B2B]'],
            ['ONSNOW', t.onSnowNow, onSnowChildren.length, 'text-[#15803D]'],
            ['SOS', t.medicalAlertsCount, medicalCount, 'text-red-600'],
            ['UNPAID', lang === 'sl' ? 'Neplačano' : 'Unpaid', unpaidCount, unpaidCount > 0 ? 'text-amber-700' : 'text-slate-600'],
            ['NOPASS', lang === 'sl' ? 'Brez karte' : 'No Pass', noPassCount, noPassCount > 0 ? 'text-red-700' : 'text-slate-600'],
            ['RENTAL', lang === 'sl' ? 'Izposoja' : 'Rentals', rentalCount, 'text-[#0B1B2B]'],
          ] as const
        ).map(([key, label, count, colorClass]) => {
          const active = quickFilter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setQuickFilter(active && key !== 'ALL' ? 'ALL' : key)}
              className={`rounded-2xl p-3 sm:p-3.5 text-left border transition ${
                active
                  ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className={`text-[11px] font-bold truncate ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {label}
              </div>
              <div className={`mt-1 text-2xl font-extrabold font-mono tabular-nums ${active ? 'text-white' : colorClass}`}>
                {count}
              </div>
            </button>
          );
        })}
      </section>

      {/* Instructor Workload, Group Level & PIN Capacity Strip */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="text-xs font-extrabold text-slate-500">
            {lang === 'sl' ? 'Učitelji, nivoji skupin in obremenitev' : 'Instructors, Group Levels & Load'}
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {checkedOutCount}/{childrenList.length} {t.handedToParents.toLowerCase()}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {instructors.map((inst) => {
            const assigned = childrenList.filter((c) => c.currentInstructorId === inst.id);
            const onSnow = assigned.filter((c) => c.status === 'Na snegu').length;
            const overloaded = assigned.length > 6;
            const active = selectedInstructorFilter === inst.id;
            return (
              <button
                key={inst.id}
                type="button"
                onClick={() => setSelectedInstructorFilter(active ? 'ALL' : inst.id)}
                className={`rounded-xl p-3 border text-left transition ${
                  active
                    ? 'border-[#EA580C] bg-orange-50/60'
                    : overloaded
                      ? 'border-red-300 bg-red-50/40'
                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#0B1B2B] truncate">
                    {inst.fullName}
                  </span>
                  <span className={`font-mono text-xs font-extrabold tabular-nums ${overloaded ? 'text-red-700' : 'text-[#EA580C]'}`}>
                    {onSnow}/{assigned.length}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-bold text-[#EA580C] truncate">
                  {inst.groupLevel ? translateSkillLevel(inst.groupLevel, lang) : '—'} · {inst.groupName || ''}
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="truncate">{inst.currentSlope}</span>
                  <span className="font-mono tabular-nums shrink-0">PIN {inst.pin}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Child Locator Search Bar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-[#0B1B2B] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
          />
        </div>

        {trimmedQuery && (
          <div className="mt-3">
            {searchResults.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">{t.noChildrenFound}</p>
            ) : (
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {searchResults.map((child) => (
                  <div
                    key={child.id}
                    className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenChildDetail(child)}
                      className="min-w-0 text-left group"
                    >
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-[#0B1B2B] group-hover:text-[#EA580C] group-hover:underline">
                          {child.fullName}
                        </span>
                        <span className="font-mono text-xs text-[#EA580C] font-bold">
                          {formatDateRangeDDMM(child.startDate, child.endDate)} · {child.startTime}–{child.endTime} ({translateScheduleSlot(child.scheduleSlot, lang)})
                        </span>
                        <span className="text-xs font-bold text-[#15803D]">
                          · {translateStatus(child.status, lang)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center flex-wrap gap-x-2 text-xs text-slate-600">
                        <span className="font-bold text-[#0B1B2B]">
                          {child.currentInstructorName || (lang === 'sl' ? 'Nerazporejeno' : 'Unassigned')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#EA580C]">
                          <MapPin className="w-3.5 h-3.5" />
                          {child.slopeLocation}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{translateSkillLevel(child.skillLevel, lang)}</span>
                        {!child.paid && (
                          <span className="font-bold text-amber-700 inline-flex items-center gap-0.5">
                            · <CreditCard className="w-3 h-3" /> {lang === 'sl' ? `Neplačano (${child.priceEur} €)` : `Unpaid (${child.priceEur} €)`}
                          </span>
                        )}
                        {!child.hasSkiPass && (
                          <span className="font-bold text-red-700 inline-flex items-center gap-0.5">
                            · <Ticket className="w-3 h-3" /> {lang === 'sl' ? 'Brez karte' : 'No pass'}
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenSchedule(child)}
                        className="min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{lang === 'sl' ? 'Urnik' : 'Schedule'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenHandover([child])}
                        className="min-h-[42px] px-3.5 rounded-xl bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#C2410C] whitespace-nowrap"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>{t.reassignChild}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Instructor-Grouped Live Roster */}
      <div className="space-y-6">
        {visibleInstructors.map((inst) => {
          const instChildren = filteredChildrenByMode.filter(
            (c) => c.currentInstructorId === inst.id,
          );
          if (quickFilter !== 'ALL' && instChildren.length === 0) return null;
          const instOnSnow = instChildren.filter((c) => c.status === 'Na snegu').length;

          return (
            <section key={inst.id} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0B1B2B]">
                    {inst.fullName}
                  </h2>
                  {inst.groupLevel && (
                    <span className="text-xs sm:text-sm font-extrabold text-[#0B1B2B]">
                      · {lang === 'sl' ? 'Nivo' : 'Level'}: {translateSkillLevel(inst.groupLevel, lang)}
                    </span>
                  )}
                  <span className="text-xs sm:text-sm font-semibold text-[#EA580C] inline-flex items-center gap-1">
                    <MapPin className="w-4 h-4 shrink-0" />
                    {inst.currentSlope}
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 font-mono tabular-nums">
                    · {instOnSnow}/{instChildren.length} {t.onSnowNow.toLowerCase()}
                  </span>
                </div>

                <a
                  href={`tel:${inst.phone}`}
                  className="text-xs font-mono tabular-nums font-semibold text-slate-600 hover:text-[#0B1B2B] inline-flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{inst.phone}</span>
                </a>
              </div>

              {instChildren.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-5 text-sm text-slate-500 flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-slate-400" />
                  <span>
                    {lang === 'sl'
                      ? 'Trenutno brez dodeljenih otrok.'
                      : 'No children currently assigned.'}
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {instChildren.map((child) => (
                    <ChildCard
                      key={child.id}
                      child={child}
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
        })}
      </div>
    </div>
  );
};
