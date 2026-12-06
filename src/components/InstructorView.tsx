import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Backpack,
  CableCar,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  MapPin,
  Phone,
  Siren,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DICTIONARY, SKI_SLOPES, SKILL_LEVELS, translateSkillLevel } from '../data/i18n';
import { getTodayIsoDate } from '../services/offlineStore';
import type {
  ChildRecord,
  DailyGroupSubstitution,
  InstructorProjectAssignment,
  Language,
  SkillLevel,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import { formatDateDDMM } from '../utils/dateFormat';
import {
  checkChildInstructorEligibility,
  getEffectiveInstructorForChildOnDate,
  getInstructorSchedule,
} from '../utils/projectRules';
import { CompactChildRow } from './CompactChildRow';

interface InstructorViewProps {
  currentUser: UserAccount;
  users: UserAccount[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  substitutions: DailyGroupSubstitution[];
  childrenList: ChildRecord[];
  lang: Language;
  onChangeSlope: (slope: string) => void;
  onChangeGroupLevel: (level: SkillLevel) => void;
  onCheckIn: (child: ChildRecord) => void;
  onCheckOut: (child: ChildRecord) => void;
  onOpenHandover: (children: ChildRecord[]) => void;
  onOpenAcceptChild: () => void;
  onQuickSwitchGroup: (child: ChildRecord, targetInstructor: UserAccount) => void;
  onQuickSetLevel: (child: ChildRecord, level: SkillLevel) => void;
  onOpenProgress: (child: ChildRecord) => void;
  onOpenCashPayment: (child: ChildRecord) => void;
  onOpenChildDetail: (child: ChildRecord) => void;
  onOpenTeamContacts: () => void;
  onOpenSos: () => void;
}

type FilterKey = 'all' | 'onsnow' | 'registered' | 'medical';

function formatChildrenWordSl(count: number): string {
  const mod100 = count % 100;
  if (mod100 === 1) return 'otrok';
  if (mod100 === 2) return 'otroka';
  if (mod100 === 3 || mod100 === 4) return 'otroci';
  return 'otrok';
}

export const InstructorView: React.FC<InstructorViewProps> = ({
  currentUser,
  users,
  projects,
  assignments,
  substitutions,
  childrenList,
  lang,
  onChangeSlope,
  onChangeGroupLevel,
  onCheckIn,
  onCheckOut,
  onOpenHandover,
  onOpenAcceptChild,
  onQuickSwitchGroup,
  onQuickSetLevel,
  onOpenProgress,
  onOpenCashPayment,
  onOpenChildDetail,
  onOpenTeamContacts,
  onOpenSos,
}) => {
  const t = DICTIONARY[lang];
  const todayIso = getTodayIsoDate();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedProjectFilter, setSelectedProjectFilter] = useState<string>('ALL');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showSlopePicker, setShowSlopePicker] = useState(false);
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const [showFullSchedule, setShowFullSchedule] = useState(false);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const mySchedule = useMemo(
    () => getInstructorSchedule(currentUser.id, projects, assignments),
    [currentUser.id, projects, assignments],
  );

  const activeInstructors = useMemo(
    () => users.filter((u) => u.active && u.role === 'UCITELJ'),
    [users],
  );

  const todaySubstitutionsCovering = useMemo(
    () =>
      substitutions.filter(
        (s) => s.dateIso === todayIso && s.toInstructorId === currentUser.id,
      ),
    [substitutions, todayIso, currentUser.id],
  );

  const todaySubstitutionsCoveredBy = useMemo(
    () =>
      substitutions.filter(
        (s) => s.dateIso === todayIso && s.fromInstructorId === currentUser.id,
      ),
    [substitutions, todayIso, currentUser.id],
  );

  const myChildrenAll = useMemo(
    () =>
      childrenList.filter((c) => {
        const eff = getEffectiveInstructorForChildOnDate(c, todayIso, substitutions);
        return eff.instructorId === currentUser.id;
      }),
    [childrenList, currentUser.id, todayIso, substitutions],
  );

  const myChildren = useMemo(() => {
    if (selectedProjectFilter === 'ALL') return myChildrenAll;
    return myChildrenAll.filter((c) => c.projectId === selectedProjectFilter);
  }, [myChildrenAll, selectedProjectFilter]);

  const filteredChildren = useMemo(() => {
    return myChildren.filter((c) => {
      if (filter === 'onsnow') return c.status === 'Na snegu';
      if (filter === 'registered') return c.status === 'Prijavljen';
      if (filter === 'medical') return c.medicalNote.trim().length > 0 || c.chairliftEscort;
      return true;
    });
  }, [myChildren, filter]);

  const onSnowCount = myChildren.filter((c) => c.status === 'Na snegu').length;
  const awaitingCount = myChildren.filter((c) => c.status === 'Prijavljen').length;
  const medicalCount = myChildren.filter(
    (c) => c.medicalNote.trim().length > 0 || c.chairliftEscort,
  ).length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleBulkHandover = () => {
    const selectedChildren = myChildren.filter((c) => selectedIds.includes(c.id));
    if (selectedChildren.length === 0) return;
    onOpenHandover(selectedChildren);
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const activeLevel: SkillLevel = currentUser.groupLevel || 'Neznan';

  return (
    <div className="space-y-2 sm:space-y-3">
      {/* Compact Zero-Scroll Top Bar: Count + Group Level + Fast Actions (Sprejmi, Predaj, Učitelji, Proga) */}
      <section className="rounded-2xl bg-white border border-slate-200 px-3 py-2.5 sm:px-4 sm:py-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B1B2B] leading-none">
              {myChildren.length}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[#0B1B2B] leading-tight truncate">
                {lang === 'sl'
                  ? formatChildrenWordSl(myChildren.length)
                  : myChildren.length === 1
                    ? 'child'
                    : 'children'}
                <span className="font-normal text-slate-400"> · </span>
                <span className="text-[#15803D] font-mono tabular-nums">{onSnowCount}</span>{' '}
                <span className="text-[11px] font-semibold text-slate-600">
                  {lang === 'sl' ? 'na snegu' : 'on snow'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate">
                <span className="truncate">{currentUser.groupName || currentUser.fullName}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowLevelPicker((v) => !v);
                    setShowSlopePicker(false);
                  }}
                  className="font-extrabold text-[#EA580C] hover:underline whitespace-nowrap"
                >
                  {translateSkillLevel(activeLevel, lang)}
                </button>
              </div>
            </div>
          </div>

          {/* Compact Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAcceptChild}
              className="min-h-[38px] px-2.5 rounded-xl bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center gap-1 hover:bg-[#166534] transition whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'sl' ? 'Sprejmi' : 'Accept'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectionMode((prev) => !prev);
                setSelectedIds([]);
                setExpandedId(null);
              }}
              aria-label={selectionMode ? t.cancelSelection : t.selectMultiple}
              className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 transition whitespace-nowrap ${
                selectionMode
                  ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                  : 'bg-white border-slate-300 text-[#0B1B2B] hover:bg-slate-50'
              }`}
            >
              {selectionMode ? (
                <X className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CheckSquare className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{selectionMode ? t.cancel : lang === 'sl' ? 'Predaj več' : 'Multi'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenTeamContacts}
              aria-label={lang === 'sl' ? 'Številke učiteljev' : 'Team phones'}
              title={lang === 'sl' ? 'Številke učiteljev' : 'Team phones'}
              className="min-h-[38px] min-w-[38px] px-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-[#0B1B2B] inline-flex items-center justify-center gap-1 hover:bg-slate-200/70"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{lang === 'sl' ? 'Učitelji' : 'Team'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSlopePicker((v) => !v);
                setShowLevelPicker(false);
              }}
              className="min-h-[38px] px-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-[#0B1B2B] inline-flex items-center gap-1 hover:bg-slate-200/70 max-w-[96px] sm:max-w-none"
            >
              <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
              <span className="truncate">{currentUser.currentSlope}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSos}
              className="hidden sm:inline-flex min-h-[38px] px-2.5 rounded-xl bg-red-600 text-white text-xs font-extrabold items-center gap-1 hover:bg-red-700 whitespace-nowrap"
            >
              <Siren className="w-3.5 h-3.5 shrink-0" />
              <span>SOS</span>
            </button>
          </div>
        </div>

        {/* Daily Substitution Notice (Covering / Covered) */}
        {(todaySubstitutionsCovering.length > 0 || todaySubstitutionsCoveredBy.length > 0) && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-950 space-y-1">
            {todaySubstitutionsCovering.map((sub) => (
              <div key={sub.id} className="flex items-center gap-1.5 font-bold">
                <Stethoscope className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>
                  {lang === 'sl'
                    ? `Danes (${formatDateDDMM(todayIso)}) nadomeščaš skupino: ${sub.fromInstructorName} (${sub.reason})`
                    : `Today (${formatDateDDMM(todayIso)}) covering group: ${sub.fromInstructorName} (${sub.reason})`}
                </span>
              </div>
            ))}
            {todaySubstitutionsCoveredBy.map((sub) => (
              <div key={sub.id} className="flex items-center gap-1.5 font-bold">
                <Stethoscope className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>
                  {lang === 'sl'
                    ? `Tvojo skupino danes (${formatDateDDMM(todayIso)}) nadomešča: ${sub.toInstructorName} (${sub.reason})`
                    : `Your group today (${formatDateDDMM(todayIso)}) is covered by: ${sub.toInstructorName} (${sub.reason})`}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Instructor Personal Project & Days Schedule Strip (Always Visible, Expandable to Exact Days) */}
        {mySchedule.length > 0 && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-2 space-y-1.5">
            <button
              type="button"
              onClick={() => setShowFullSchedule((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left"
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap text-[11px]">
                <CalendarDays className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span className="font-extrabold text-[#0B1B2B] shrink-0">
                  {lang === 'sl' ? 'Moji projekti:' : 'My projects:'}
                </span>
                {mySchedule.map((entry, idx) => (
                  <span key={entry.assignmentId} className="inline-flex items-center gap-1 text-slate-700">
                    {idx > 0 && <span className="text-slate-300">·</span>}
                    <strong className="text-[#0B1B2B]">{entry.project.name}</strong>
                    <span className="text-slate-500">({entry.project.location})</span>
                    <span className="font-mono font-bold text-[#EA580C]">
                      {entry.compactDates}
                    </span>
                  </span>
                ))}
              </div>
              {showFullSchedule ? (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>

            {showFullSchedule && (
              <div className="pt-1.5 border-t border-slate-200 space-y-2">
                {mySchedule.map((entry) => (
                  <div
                    key={entry.assignmentId}
                    className="rounded-lg bg-white border border-slate-200 px-2.5 py-2 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold text-[#0B1B2B]">
                        {entry.project.name}{' '}
                        <span className="text-[#EA580C] font-bold">
                          · {entry.project.location}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] font-bold text-slate-500">
                        {entry.dates.length} {lang === 'sl' ? 'dni' : 'days'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {entry.dates.map((d) => (
                        <span
                          key={d}
                          className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono text-[10px] font-extrabold text-[#15803D]"
                        >
                          {formatDateDDMM(d)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Project Filter Bar (when instructor has kids across multiple projects) */}
        {mySchedule.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedProjectFilter('ALL')}
              className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition ${
                selectedProjectFilter === 'ALL'
                  ? 'bg-[#0B1B2B] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {lang === 'sl' ? 'Vsi moji projekti' : 'All my projects'} ({myChildrenAll.length})
            </button>
            {mySchedule.map((entry) => {
              const cnt = myChildrenAll.filter((c) => c.projectId === entry.project.id).length;
              const active = selectedProjectFilter === entry.project.id;
              return (
                <button
                  key={entry.project.id}
                  type="button"
                  onClick={() => setSelectedProjectFilter(entry.project.id)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition ${
                    active
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {entry.project.name} ({cnt})
                </button>
              );
            })}
          </div>
        )}

        {/* Expandable Group Level Picker */}
        {showLevelPicker && (
          <div className="pt-2 border-t border-slate-100">
            <div className="text-[11px] font-bold text-slate-500 mb-1.5">
              {lang === 'sl' ? 'Izberite nivo svoje skupine:' : 'Select your group skill level:'}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {SKILL_LEVELS.map((lvl) => {
                const active = activeLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      onChangeGroupLevel(lvl);
                      setShowLevelPicker(false);
                    }}
                    className={`min-h-[38px] px-2 rounded-xl text-xs font-bold border transition ${
                      active
                        ? 'bg-[#EA580C] border-[#EA580C] text-white'
                        : 'bg-slate-50 border-slate-200 text-[#0B1B2B] hover:border-slate-400'
                    }`}
                  >
                    {translateSkillLevel(lvl, lang)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Inline Expandable Slope Picker */}
        {showSlopePicker && (
          <div className="pt-2 border-t border-slate-100">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
              {SKI_SLOPES.map((slope) => {
                const active = currentUser.currentSlope === slope;
                return (
                  <button
                    key={slope}
                    type="button"
                    onClick={() => {
                      onChangeSlope(slope);
                      setShowSlopePicker(false);
                    }}
                    className={`min-h-[40px] px-2.5 rounded-xl text-xs font-bold border transition truncate ${
                      active
                        ? 'bg-[#EA580C] border-[#EA580C] text-white'
                        : 'bg-slate-50 border-slate-200 text-[#0B1B2B] hover:border-slate-400'
                    }`}
                  >
                    {slope}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Single-Row Combined Count & Filter Bar */}
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ['all', lang === 'sl' ? 'Vsi' : 'All', myChildren.length, false],
              ['onsnow', lang === 'sl' ? 'Na snegu' : 'On snow', onSnowCount, false],
              ['registered', lang === 'sl' ? 'Čakajo' : 'Waiting', awaitingCount, false],
              ['medical', 'SOS', medicalCount, true],
            ] as const
          ).map(([key, label, count, isAlert]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[36px] px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition whitespace-nowrap ${
                  active
                    ? isAlert
                      ? 'bg-red-600 text-white'
                      : 'bg-[#0B1B2B] text-white'
                    : isAlert && count > 0
                      ? 'bg-red-50 border border-red-200 text-red-700'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <span className="truncate">{label}</span>
                <span
                  className={`font-mono tabular-nums ${
                    active ? 'text-white/85' : isAlert && count > 0 ? 'text-red-700' : 'text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Multi-Select Bulk Handover Bar */}
      {selectionMode && (
        <div className="rounded-2xl bg-[#0B1B2B] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-bold whitespace-nowrap">
            {t.selectedCount}:{' '}
            <span className="font-mono tabular-nums text-[#FDBA74]">{selectedIds.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds(myChildren.map((c) => c.id))}
              className="min-h-[40px] px-3 rounded-xl bg-white/15 text-xs font-bold hover:bg-white/25 whitespace-nowrap"
            >
              {lang === 'sl' ? 'Vsi' : 'All'}
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleBulkHandover}
              className="min-h-[40px] px-4 rounded-xl bg-[#EA580C] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 hover:bg-[#C2410C] disabled:opacity-40 whitespace-nowrap"
            >
              <ArrowRightLeft className="w-4 h-4 shrink-0" />
              <span>{lang === 'sl' ? 'Predaj zdaj' : 'Hand Over'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Tiny 1-Line Compact Icon Legend */}
      <div className="px-1 flex items-center flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1">
          <HeartPulse className="w-3 h-3 text-red-600 shrink-0" />
          <span>SOS</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <CableCar className="w-3 h-3 text-amber-800 shrink-0" />
          <span>{lang === 'sl' ? 'Sedežnica' : 'Chairlift'}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Backpack className="w-3 h-3 text-[#0B1B2B] shrink-0" />
          <span>{lang === 'sl' ? 'Izposoja' : 'Rental'}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="font-mono font-extrabold text-amber-800">€</span>
          <span>{lang === 'sl' ? 'Rumeno = neplačano (klik za gotovino)' : 'Amber = unpaid (tap for cash)'}</span>
        </span>
      </div>

      {/* Compact Glanceable Child Roster */}
      {filteredChildren.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <Users className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#0B1B2B]">{t.noChildrenFound}</p>
          <button
            type="button"
            onClick={onOpenAcceptChild}
            className="min-h-[42px] px-4 rounded-xl bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>{lang === 'sl' ? 'Sprejmi otroka na moji lokaciji' : 'Accept child at my location'}</span>
          </button>
        </div>
      ) : (
        <section className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {filteredChildren.map((child) => {
            const sameLocInstructors = activeInstructors.filter(
              (inst) =>
                checkChildInstructorEligibility(child, inst, projects, assignments).allowed,
            );
            return (
              <CompactChildRow
                key={child.id}
                child={child}
                project={projectMap.get(child.projectId)}
                sameLocationInstructors={sameLocInstructors}
                lang={lang}
                expanded={expandedId === child.id}
                selectionMode={selectionMode}
                isSelected={selectedIds.includes(child.id)}
                onToggleExpand={toggleExpand}
                onToggleSelect={toggleSelect}
                onCheckIn={onCheckIn}
                onCheckOut={onCheckOut}
                onOpenHandover={(c) => onOpenHandover([c])}
                onQuickSwitchGroup={onQuickSwitchGroup}
                onQuickSetLevel={onQuickSetLevel}
                onOpenProgress={onOpenProgress}
                onOpenCashPayment={onOpenCashPayment}
                onOpenDetail={onOpenChildDetail}
              />
            );
          })}
        </section>
      )}
    </div>
  );
};
