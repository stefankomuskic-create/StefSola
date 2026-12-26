import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Award,
  Backpack,
  Banknote,
  CableCar,
  Cake,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  HeartPulse,
  Info,
  Layers,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { DICTIONARY, SKILL_LEVELS, translateSkillLevel, translateStatus } from '../data/i18n';
import type { ChildRecord, Language, SkillLevel, SkiProject, UserAccount } from '../types/skiSchool';
import { formatBirthDate, formatDateRangeDDMM } from '../utils/dateFormat';

interface CompactChildRowProps {
  child: ChildRecord;
  project?: SkiProject;
  sameLocationInstructors: UserAccount[];
  lang: Language;
  expanded: boolean;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleExpand: (childId: string) => void;
  onToggleSelect?: (childId: string) => void;
  onCheckIn: (child: ChildRecord) => void;
  onCheckOut: (child: ChildRecord) => void;
  onOpenHandover: (child: ChildRecord) => void;
  onQuickSwitchGroup: (child: ChildRecord, targetInstructor: UserAccount) => void;
  onQuickSetLevel: (child: ChildRecord, level: SkillLevel) => void;
  onOpenProgress: (child: ChildRecord) => void;
  onOpenCashPayment: (child: ChildRecord) => void;
  onOpenDetail: (child: ChildRecord) => void;
}

export const CompactChildRow: React.FC<CompactChildRowProps> = ({
  child,
  project,
  sameLocationInstructors,
  lang,
  expanded,
  selectionMode = false,
  isSelected = false,
  onToggleExpand,
  onToggleSelect,
  onCheckIn,
  onCheckOut,
  onOpenHandover,
  onQuickSwitchGroup,
  onQuickSetLevel,
  onOpenProgress,
  onOpenCashPayment,
  onOpenDetail,
}) => {
  const t = DICTIONARY[lang];
  const [showGroupSwitcher, setShowGroupSwitcher] = useState(false);

  const hasMedical = child.medicalNote.trim().length > 0;
  const otherGroupsHere = sameLocationInstructors.filter(
    (u) => u.id !== child.currentInstructorId,
  );

  const shortStatus =
    child.status === 'Na snegu'
      ? lang === 'sl'
        ? 'Na snegu'
        : 'On snow'
      : child.status === 'Predan staršem'
        ? lang === 'sl'
          ? 'Oddan'
          : 'Out'
        : lang === 'sl'
          ? 'Čaka'
          : 'Waiting';

  const statusColor =
    child.status === 'Na snegu'
      ? 'text-[#15803D]'
      : child.status === 'Predan staršem'
        ? 'text-slate-400'
        : 'text-amber-700';

  const smsBody = encodeURIComponent(
    lang === 'sl'
      ? `Pozdravljeni ${child.parentName}, obvestilo smučarske šole ŠtefŠola glede ${child.fullName} (proga: ${child.slopeLocation}).`
      : `Hello ${child.parentName}, ŠtefŠola ski school update regarding ${child.fullName} (slope: ${child.slopeLocation}).`,
  );

  return (
    <div
      className={`transition-colors ${
        isSelected ? 'bg-orange-50/70' : expanded ? 'bg-slate-50/70' : 'bg-white'
      }`}
    >
      {/* Ultra-Compact Glanceable Row: Unobstructed Name + Small Compact Icons + Fast 3-Action Strip */}
      <div className="px-3 sm:px-4 py-2 space-y-1.5">
        {/* Line 1: Status + Full Student Name + Expand Chevron */}
        <div className="flex items-start gap-2">
          {selectionMode && onToggleSelect ? (
            <button
              type="button"
              onClick={() => onToggleSelect(child.id)}
              aria-pressed={isSelected}
              aria-label={child.fullName}
              className={`min-h-[36px] min-w-[36px] rounded-lg border-2 flex items-center justify-center shrink-0 transition ${
                isSelected
                  ? 'bg-[#EA580C] border-[#EA580C] text-white'
                  : 'bg-slate-50 border-slate-300 text-transparent'
              }`}
            >
              <Check className="w-4 h-4 stroke-[3]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleExpand(child.id)}
              aria-label={translateStatus(child.status, lang)}
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                child.status === 'Na snegu'
                  ? 'bg-emerald-50 text-[#15803D]'
                  : child.status === 'Predan staršem'
                    ? 'bg-slate-100 text-slate-400'
                    : 'bg-amber-50 text-amber-700'
              }`}
            >
              {child.status === 'Na snegu' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : child.status === 'Predan staršem' ? (
                <UserCheck className="w-4 h-4" />
              ) : (
                <Clock className="w-4 h-4" />
              )}
            </button>
          )}

          {/* Unobstructed Name + Key Info + Tiny Compact Icons on Sub-line */}
          <button
            type="button"
            onClick={() =>
              selectionMode && onToggleSelect
                ? onToggleSelect(child.id)
                : onToggleExpand(child.id)
            }
            className="flex-1 min-w-0 text-left"
          >
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5 min-w-0 flex-wrap">
                <span className="text-[15px] font-extrabold text-[#0B1B2B] leading-tight">
                  {child.fullName}
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                  {child.age}{lang === 'sl' ? 'l' : 'y'}
                  {child.birthDate ? ` · ${formatBirthDate(child.birthDate, lang)}` : ''}
                </span>
              </div>
            </div>

            {/* Key Data Line + Tiny Compact Logos (SOS, Sedežnica, Izposoja, Plačilo) */}
            <div className="mt-0.5 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center flex-wrap gap-x-1.5 text-[11px] leading-tight">
                <span className={`font-bold ${statusColor}`}>{shortStatus}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono tabular-nums font-semibold text-slate-700">
                  {child.startTime}–{child.endTime}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-slate-500 font-semibold">
                  {translateSkillLevel(child.skillLevel, lang)}
                </span>
              </div>

              {/* Small Compact Icon Micro-Badges */}
              <div className="flex items-center gap-1 shrink-0">
                {hasMedical && (
                  <span
                    title={`SOS: ${child.medicalNote}`}
                    className="w-5 h-5 rounded-md bg-red-100 border border-red-300 text-red-700 inline-flex items-center justify-center"
                  >
                    <HeartPulse className="w-3 h-3 stroke-[2.5]" />
                  </span>
                )}
                {child.chairliftEscort && (
                  <span
                    title={t.chairliftEscort}
                    className="w-5 h-5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 inline-flex items-center justify-center"
                  >
                    <CableCar className="w-3 h-3 stroke-[2.25]" />
                  </span>
                )}
                {child.rentalEquipment && (
                  <span
                    title={t.rentalGear}
                    className="w-5 h-5 rounded-md bg-slate-100 border border-slate-200 text-[#0B1B2B] inline-flex items-center justify-center"
                  >
                    <Backpack className="w-3 h-3" />
                  </span>
                )}
                {!child.paid ? (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCashPayment(child);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        onOpenCashPayment(child);
                      }
                    }}
                    title={lang === 'sl' ? `Neplačano (${child.priceEur} €) — klik za gotovino` : `Unpaid (${child.priceEur} €)`}
                    className="h-5 px-1.5 rounded-md bg-amber-200 border border-amber-400 text-amber-950 font-mono text-[10px] font-extrabold inline-flex items-center justify-center hover:bg-amber-300"
                  >
                    €
                  </span>
                ) : (
                  <span
                    title={lang === 'sl' ? 'Plačano' : 'Paid'}
                    className="w-5 h-5 rounded-md bg-emerald-50 border border-emerald-200 text-[#15803D] font-mono text-[10px] font-extrabold inline-flex items-center justify-center"
                  >
                    €
                  </span>
                )}
              </div>
            </div>
          </button>

          {/* Compact Expand Chevron (NO Call button here) */}
          <button
            type="button"
            onClick={() => onToggleExpand(child.id)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse' : 'Expand'}
            className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center shrink-0"
          >
            {expanded ? (
              <ChevronUp className="w-4 h-4 text-[#0B1B2B]" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Line 2: Fast 3-Action Compact Strip (Prevzemi/Oddaj + Predaj + Zamenjaj skupino) */}
        {!selectionMode && (
          <div className="grid grid-cols-3 gap-1.5 pl-0 sm:pl-9">
            {child.status === 'Prijavljen' ? (
              <button
                type="button"
                onClick={() => onCheckIn(child)}
                className="min-h-[36px] px-2 rounded-lg bg-[#15803D] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 hover:bg-[#166534] active:scale-[0.98] transition whitespace-nowrap"
              >
                <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'sl' ? 'Prevzemi' : 'Check-in'}</span>
              </button>
            ) : child.status === 'Na snegu' ? (
              <button
                type="button"
                onClick={() => onCheckOut(child)}
                className="min-h-[36px] px-2 rounded-lg bg-emerald-50 border border-emerald-300 text-[#15803D] text-[11px] font-bold inline-flex items-center justify-center gap-1 hover:bg-emerald-100 active:scale-[0.98] transition whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'sl' ? 'Oddaj' : 'Hand out'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onCheckIn(child)}
                className="min-h-[36px] px-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
                <span>{lang === 'sl' ? 'Oddan' : 'Done'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenHandover(child)}
              className="min-h-[36px] px-2 rounded-lg bg-[#EA580C] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 hover:bg-[#C2410C] active:scale-[0.98] transition whitespace-nowrap"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'sl' ? 'Predaj' : 'Handover'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGroupSwitcher((v) => !v)}
              className={`min-h-[36px] px-2 rounded-lg border text-[11px] font-bold inline-flex items-center justify-center gap-1 active:scale-[0.98] transition whitespace-nowrap ${
                showGroupSwitcher
                  ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                  : 'bg-slate-50 border-slate-200 text-[#0B1B2B] hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'sl' ? 'Skupina' : 'Group'}</span>
            </button>
          </div>
        )}

        {/* Inline 1-Tap Group & Level Switcher (Location-Safe) */}
        {showGroupSwitcher && !selectionMode && (
          <div className="sm:ml-9 rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-2">
            <div>
              <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide mb-1">
                {lang === 'sl' ? 'Hitro spremeni nivo otroka:' : 'Quick set child skill level:'}
              </div>
              <div className="flex flex-wrap gap-1">
                {SKILL_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onQuickSetLevel(child, lvl)}
                    className={`min-h-[32px] px-2 rounded-lg text-[11px] font-bold border transition ${
                      child.skillLevel === lvl
                        ? 'bg-[#EA580C] border-[#EA580C] text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {translateSkillLevel(lvl, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1.5 border-t border-slate-200/80">
              <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide mb-1">
                {lang === 'sl'
                  ? `Zamenjaj skupino na lokaciji ${project?.location || ''}:`
                  : `Switch group at ${project?.location || ''}:`}
              </div>
              {otherGroupsHere.length === 0 ? (
                <div className="text-[11px] text-slate-500">
                  {lang === 'sl'
                    ? 'Na tej lokaciji trenutno ni drugih aktivnih skupin.'
                    : 'No other active groups at this location.'}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {otherGroupsHere.map((inst) => (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => {
                        onQuickSwitchGroup(child, inst);
                        setShowGroupSwitcher(false);
                      }}
                      className="min-h-[34px] px-2.5 rounded-lg bg-white border border-slate-300 hover:border-[#EA580C] hover:bg-orange-50 text-[11px] font-bold text-[#0B1B2B] inline-flex items-center gap-1 transition"
                    >
                      <span>{inst.groupName || inst.fullName}</span>
                      <span className="text-[#EA580C]">
                        ({inst.groupLevel ? translateSkillLevel(inst.groupLevel, lang) : inst.fullName})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Expanded Detail Panel: Birth Details + Full SOS + Parent Call/SMS (ONLY Inside) */}
      {expanded && (
        <div className="px-3 sm:px-4 pb-3.5 pt-2.5 space-y-2.5 border-t border-slate-200/80 bg-slate-50/90">
          {/* Birth details & Project/Location info */}
          <div className="rounded-xl bg-white border border-slate-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-slate-600">
              <span className="inline-flex items-center gap-1 font-bold text-[#0B1B2B]">
                <Cake className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span>
                  {lang === 'sl' ? 'Rojstni podatki:' : 'Birth date:'}{' '}
                  <span className="font-mono">{formatBirthDate(child.birthDate, lang)}</span> ({child.age}{' '}
                  {t.ageYears})
                </span>
              </span>
              {project && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                    {project.name} ({project.location})
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenDetail(child)}
              className="text-xs font-extrabold text-[#EA580C] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Info className="w-3.5 h-3.5" />
              <span>{lang === 'sl' ? 'Vsi podatki' : 'All details'}</span>
            </button>
          </div>

          {/* Full SOS Medical Details & Chairlift Escort */}
          {(hasMedical || child.chairliftEscort) && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-red-950 space-y-1 text-xs font-bold">
              {hasMedical && (
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>
                    {t.medicalAlert}: {child.medicalNote}
                  </span>
                </div>
              )}
              {child.chairliftEscort && (
                <div className="flex items-center gap-2 text-amber-950">
                  <CableCar className="w-4 h-4 text-amber-800 shrink-0" />
                  <span>{t.chairliftEscort}</span>
                </div>
              )}
            </div>
          )}

          {/* Parent Contact with Call & SMS strictly INSIDE expanded view */}
          <div className="rounded-xl bg-white border border-slate-200 p-2.5 space-y-2">
            <div className="text-xs space-y-0.5">
              <div className="text-slate-600">
                {t.parentLabel}:{' '}
                <strong className="text-[#0B1B2B] text-sm">{child.parentName}</strong>
              </div>
              <div className="font-mono tabular-nums text-slate-600 flex flex-wrap items-center gap-x-2">
                <span>{child.parentPhone}</span>
                {child.secondaryPhone && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.secondaryContact}: {child.secondaryPhone}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${child.parentPhone}`}
                className="min-h-[42px] px-3 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-800 active:scale-[0.98] transition whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>{t.callParent}</span>
              </a>

              <a
                href={`sms:${child.parentPhone}?body=${smsBody}`}
                className="min-h-[42px] px-3 rounded-xl bg-slate-100 border border-slate-200 text-[#0B1B2B] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-200/70 active:scale-[0.98] transition whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span>{t.smsParent}</span>
              </a>
            </div>
          </div>

          {/* Dates (DDdec) & Payment + Diploma */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white border border-slate-200 rounded-xl px-3 py-2">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
              <span className="font-mono font-bold text-[#0B1B2B]">
                {formatDateRangeDDMM(child.startDate, child.endDate, lang)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className={`font-extrabold ${child.paid ? 'text-[#15803D]' : 'text-amber-700'}`}>
                {child.paid
                  ? lang === 'sl'
                    ? `Plačano (${child.priceEur} €${child.paymentMethod === 'GOTOVINA' ? ' · Gotovina' : ''})`
                    : `Paid (${child.priceEur} €${child.paymentMethod === 'GOTOVINA' ? ' · Cash' : ''})`
                  : lang === 'sl'
                    ? `Neplačano (${child.priceEur} €)`
                    : `Unpaid (${child.priceEur} €)`}
              </span>
            </div>
          </div>

          {child.diplomaNote && (
            <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
              <span className="font-bold text-[#0B1B2B]">{t.diplomaNote}:</span>{' '}
              {child.diplomaNote}
            </div>
          )}

          {/* Secondary Inside Actions: Cash Payment & Progress/Gear */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenCashPayment(child)}
              className={`min-h-[42px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition whitespace-nowrap ${
                child.paid
                  ? 'bg-emerald-50 border border-emerald-200 text-[#15803D] hover:bg-emerald-100'
                  : 'bg-amber-500 text-white hover:bg-amber-600'
              }`}
            >
              <Banknote className="w-4 h-4 shrink-0" />
              <span>
                {child.paid
                  ? lang === 'sl'
                    ? 'Plačano'
                    : 'Paid'
                  : lang === 'sl'
                    ? `Gotovina (${child.priceEur} €)`
                    : `Cash (${child.priceEur} €)`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenProgress(child)}
              className="min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 active:scale-[0.98] transition whitespace-nowrap"
            >
              <Award className="w-4 h-4 shrink-0 text-slate-600" />
              <span>{t.progressAndGear}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
