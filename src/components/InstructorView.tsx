import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Backpack,
  CableCar,
  CheckSquare,
  HeartPulse,
  MapPin,
  Phone,
  Siren,
  Users,
  X,
} from 'lucide-react';
import { DICTIONARY, SKI_SLOPES, SKILL_LEVELS, translateSkillLevel } from '../data/i18n';
import type { ChildRecord, Language, SkillLevel, UserAccount } from '../types/skiSchool';
import { CompactChildRow } from './CompactChildRow';

interface InstructorViewProps {
  currentUser: UserAccount;
  childrenList: ChildRecord[];
  lang: Language;
  onChangeSlope: (slope: string) => void;
  onChangeGroupLevel: (level: SkillLevel) => void;
  onCheckIn: (child: ChildRecord) => void;
  onCheckOut: (child: ChildRecord) => void;
  onOpenHandover: (children: ChildRecord[]) => void;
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
  childrenList,
  lang,
  onChangeSlope,
  onChangeGroupLevel,
  onCheckIn,
  onCheckOut,
  onOpenHandover,
  onOpenProgress,
  onOpenCashPayment,
  onOpenChildDetail,
  onOpenTeamContacts,
  onOpenSos,
}) => {
  const t = DICTIONARY[lang];
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showSlopePicker, setShowSlopePicker] = useState(false);
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  const myChildren = useMemo(
    () => childrenList.filter((c) => c.currentInstructorId === currentUser.id),
    [childrenList, currentUser.id],
  );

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
    <div className="space-y-2.5 sm:space-y-4">
      {/* Zero-Scroll Top Summary Strip: Child Count + Group Level + Slope + Team Phones + Multi-Handover */}
      <section className="rounded-2xl bg-white border border-slate-200 px-3.5 py-2.5 sm:px-5 sm:py-4">
        <div className="flex items-center justify-between gap-2">
          {/* Dominant Instant Count Metric + Group Level */}
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B1B2B] leading-none">
              {myChildren.length}
            </span>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-extrabold text-[#0B1B2B] leading-tight truncate">
                {lang === 'sl'
                  ? formatChildrenWordSl(myChildren.length)
                  : myChildren.length === 1
                    ? 'child'
                    : 'children'}
                <span className="font-normal text-slate-400"> · </span>
                <span className="text-[#15803D] font-mono tabular-nums">
                  {onSnowCount}
                </span>{' '}
                <span className="text-xs font-semibold text-slate-600">
                  {lang === 'sl' ? 'na snegu' : 'on snow'}
                </span>
              </div>
              <div className="text-[11px] sm:text-xs text-slate-500 flex items-center gap-1.5 truncate">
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
                  {lang === 'sl' ? 'Nivo' : 'Level'}: {translateSkillLevel(activeLevel, lang)}
                </button>
              </div>
            </div>
          </div>

          {/* Right Compact Glove-Friendly Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenTeamContacts}
              aria-label={lang === 'sl' ? 'Številke učiteljev' : 'Instructor phones'}
              title={lang === 'sl' ? 'Številke učiteljev' : 'Instructor phones'}
              className="min-h-[42px] px-2.5 sm:px-3 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-[#0B1B2B] inline-flex items-center gap-1.5 hover:bg-slate-200/70 transition whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-[#0B1B2B] shrink-0" />
              <span className="hidden sm:inline">{lang === 'sl' ? 'Učitelji' : 'Team'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSlopePicker((v) => !v);
                setShowLevelPicker(false);
              }}
              className="min-h-[42px] px-2.5 sm:px-3 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-[#0B1B2B] inline-flex items-center gap-1 hover:bg-slate-200/70 transition max-w-[116px] sm:max-w-none"
            >
              <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
              <span className="truncate">{currentUser.currentSlope}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectionMode((prev) => !prev);
                setSelectedIds([]);
                setExpandedId(null);
              }}
              aria-label={selectionMode ? t.cancelSelection : t.selectMultiple}
              className={`min-h-[42px] px-2.5 sm:px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                selectionMode
                  ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                  : 'bg-white border-slate-300 text-[#0B1B2B] hover:bg-slate-50'
              }`}
            >
              {selectionMode ? (
                <X className="w-4 h-4 shrink-0" />
              ) : (
                <CheckSquare className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {selectionMode ? t.cancelSelection : t.selectMultiple}
              </span>
              <span className="sm:hidden">
                {selectionMode ? t.cancel : lang === 'sl' ? 'Predaj' : 'Pass'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSos}
              className="hidden sm:inline-flex min-h-[42px] px-3 rounded-xl bg-red-600 text-white text-xs font-extrabold items-center gap-1.5 hover:bg-red-700 transition whitespace-nowrap"
            >
              <Siren className="w-4 h-4 shrink-0" />
              <span>SOS</span>
            </button>
          </div>
        </div>

        {/* Expandable Group Level Picker */}
        {showLevelPicker && (
          <div className="mt-2.5 pt-2.5 border-t border-slate-100">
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
                    className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border transition ${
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
          <div className="mt-2.5 pt-2.5 border-t border-slate-100">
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
                    className={`min-h-[44px] px-2.5 rounded-xl text-xs font-bold border transition truncate ${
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

        {/* Single-Row Combined Count & Filter Bar (42px) */}
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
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
                className={`min-h-[42px] px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition whitespace-nowrap ${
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
              className="min-h-[44px] px-3 rounded-xl bg-white/15 text-xs font-bold hover:bg-white/25 whitespace-nowrap"
            >
              {lang === 'sl' ? 'Vsi' : 'All'}
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleBulkHandover}
              className="min-h-[44px] px-4 rounded-xl bg-[#EA580C] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 hover:bg-[#C2410C] disabled:opacity-40 whitespace-nowrap"
            >
              <ArrowRightLeft className="w-4 h-4 shrink-0" />
              <span>{lang === 'sl' ? 'Predaj zdaj' : 'Hand Over'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact 1-Line Special-Needs Logo Legend */}
      <div className="px-1 flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1">
          <HeartPulse className="w-3.5 h-3.5 text-red-600 shrink-0" />
          <span>{lang === 'sl' ? 'Zdravje / SOS' : 'Medical / SOS'}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <CableCar className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>{lang === 'sl' ? 'Sedežnica' : 'Chairlift escort'}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Backpack className="w-3.5 h-3.5 text-[#0B1B2B] shrink-0" />
          <span>{lang === 'sl' ? 'Izposoja opreme' : 'Rental gear'}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="font-mono font-extrabold text-amber-800">€</span>
          <span>{lang === 'sl' ? 'Neplačano (klik za gotovino)' : 'Unpaid (tap for cash)'}</span>
        </span>
      </div>

      {/* Compact Glanceable Child Roster */}
      {filteredChildren.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center">
          <Users className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-[#0B1B2B]">{t.noChildrenFound}</p>
        </div>
      ) : (
        <section className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {filteredChildren.map((child) => (
            <CompactChildRow
              key={child.id}
              child={child}
              lang={lang}
              expanded={expandedId === child.id}
              selectionMode={selectionMode}
              isSelected={selectedIds.includes(child.id)}
              onToggleExpand={toggleExpand}
              onToggleSelect={toggleSelect}
              onCheckIn={onCheckIn}
              onCheckOut={onCheckOut}
              onOpenHandover={(c) => onOpenHandover([c])}
              onOpenProgress={onOpenProgress}
              onOpenCashPayment={onOpenCashPayment}
              onOpenDetail={onOpenChildDetail}
            />
          ))}
        </section>
      )}
    </div>
  );
};
