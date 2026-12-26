import React from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  MessageSquare,
  Phone,
  ShieldAlert,
  Ticket,
} from 'lucide-react';
import { DICTIONARY, translateScheduleSlot, translateSkillLevel, translateStatus } from '../data/i18n';
import type { ChildRecord, Language, SkiProject } from '../types/skiSchool';
import { formatBirthDate, formatDateRangeDDMM } from '../utils/dateFormat';

interface ChildCardProps {
  child: ChildRecord;
  project?: SkiProject;
  lang: Language;
  selectionMode?: boolean;
  isSelected?: boolean;
  showInstructorName?: boolean;
  onToggleSelect?: (childId: string) => void;
  onCheckIn: (child: ChildRecord) => void;
  onCheckOut: (child: ChildRecord) => void;
  onOpenHandover: (child: ChildRecord) => void;
  onOpenProgress: (child: ChildRecord) => void;
  onOpenSchedule?: (child: ChildRecord) => void;
  onOpenDetail?: (child: ChildRecord) => void;
}

export const ChildCard: React.FC<ChildCardProps> = ({
  child,
  project,
  lang,
  selectionMode = false,
  isSelected = false,
  showInstructorName = false,
  onToggleSelect,
  onCheckIn,
  onCheckOut,
  onOpenHandover,
  onOpenProgress,
  onOpenSchedule,
  onOpenDetail,
}) => {
  const t = DICTIONARY[lang];
  const hasMedical = child.medicalNote.trim().length > 0;
  const hasSafety = hasMedical || child.chairliftEscort;

  const statusTextColor =
    child.status === 'Na snegu'
      ? 'text-[#15803D]'
      : child.status === 'Predan staršem'
        ? 'text-[#0B1B2B]'
        : 'text-amber-700';

  const smsBody = encodeURIComponent(
    lang === 'sl'
      ? `Pozdravljeni ${child.parentName}, obvestilo smučarske šole ŠtefŠola glede ${child.fullName} (proga: ${child.slopeLocation}).`
      : `Hello ${child.parentName}, ŠtefŠola ski school update regarding ${child.fullName} (slope: ${child.slopeLocation}).`,
  );

  return (
    <article
      className={`rounded-2xl bg-white border transition ${
        isSelected
          ? 'border-[#EA580C] ring-2 ring-[#EA580C]/25'
          : 'border-slate-200/90 hover:border-slate-300'
      }`}
    >
      <div className="p-4 sm:p-5">
        {/* Top Row: Selection + Identity + Unboxed Status */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {selectionMode && onToggleSelect && (
              <button
                type="button"
                onClick={() => onToggleSelect(child.id)}
                aria-pressed={isSelected}
                aria-label={child.fullName}
                className={`mt-0.5 min-h-[44px] min-w-[44px] rounded-xl border-2 flex items-center justify-center shrink-0 transition ${
                  isSelected
                    ? 'bg-[#EA580C] border-[#EA580C] text-white'
                    : 'bg-slate-50 border-slate-300 text-transparent hover:border-slate-400'
                }`}
              >
                <Check className="w-5 h-5 stroke-[3]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenDetail?.(child)}
              className="min-w-0 text-left group"
            >
              <div className="flex items-baseline gap-2 flex-wrap">
                <h3 className="text-lg font-extrabold text-[#0B1B2B] group-hover:text-[#EA580C] transition leading-snug underline-offset-2 group-hover:underline">
                  {child.fullName}
                </h3>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {child.id}
                </span>
                {project && (
                  <span className="text-xs font-extrabold text-[#EA580C]">
                    · {project.name} ({project.location})
                  </span>
                )}
              </div>

              {/* Unboxed Metadata Line with Birth Details */}
              <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-sm text-slate-600">
                <span className="tabular-nums font-medium">
                  {child.age} {t.ageYears} ({formatBirthDate(child.birthDate, lang)})
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{child.groupName}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-semibold text-[#0B1B2B]">{child.slopeLocation}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{translateSkillLevel(child.skillLevel, lang)}</span>
                {child.rentalEquipment && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-700 font-medium">{t.rentalGear}</span>
                  </>
                )}
              </div>

              {/* Schedule + Admin Payment/Pass Line (DD MM) */}
              <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-mono font-bold tabular-nums text-[#EA580C]">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {child.startTime}–{child.endTime}
                </span>
                <span className="font-semibold text-[#0B1B2B]">
                  ({translateScheduleSlot(child.scheduleSlot, lang)})
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono tabular-nums font-semibold text-[#0B1B2B]">
                  {formatDateRangeDDMM(child.startDate, child.endDate, lang)}
                </span>
                {!child.paid ? (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-bold text-amber-700 inline-flex items-center gap-1 whitespace-nowrap">
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      {lang === 'sl'
                        ? `Neplačano (${child.priceEur}\u00A0€)`
                        : `Unpaid (${child.priceEur}\u00A0€)`}
                    </span>
                  </>
                ) : child.paymentMethod === 'GOTOVINA' ? (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-bold text-[#15803D] whitespace-nowrap">
                      {lang === 'sl'
                        ? `Gotovina ${child.priceEur}\u00A0€`
                        : `Cash ${child.priceEur}\u00A0€`}
                    </span>
                  </>
                ) : null}
                {!child.hasSkiPass && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-bold text-red-700 inline-flex items-center gap-1">
                      <Ticket className="w-3.5 h-3.5" />
                      {lang === 'sl' ? 'Brez karte' : 'No pass'}
                    </span>
                  </>
                )}
              </div>

              {showInstructorName && (
                <div className="mt-1 text-xs font-semibold text-slate-500">
                  {lang === 'sl' ? 'Učitelj:' : 'Instructor:'}{' '}
                  <span className="text-[#0B1B2B]">{child.currentInstructorName}</span>
                </div>
              )}
            </button>
          </div>

          {/* Explicit Status Text + Timestamp */}
          <div className="text-right shrink-0">
            <div className={`text-sm font-bold whitespace-nowrap ${statusTextColor}`}>
              {translateStatus(child.status, lang)}
            </div>
            {child.status === 'Na snegu' && child.checkInTime && (
              <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                {t.checkedInAt} {child.checkInTime.slice(11, 16)}
              </div>
            )}
            {child.status === 'Predan staršem' && child.checkOutTime && (
              <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                {t.checkedOutAt} {child.checkOutTime.slice(11, 16)}
              </div>
            )}
          </div>
        </div>

        {/* High-Contrast SOS Medical & Chairlift Escort Alert */}
        {hasSafety && (
          <div className="mt-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-red-950">
            {hasMedical && (
              <div className="flex items-start gap-2.5 text-sm font-bold">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  {t.medicalAlert}: {child.medicalNote}
                </span>
              </div>
            )}
            {child.chairliftEscort && (
              <div className={`flex items-center gap-2.5 text-sm font-semibold text-red-900 ${hasMedical ? 'mt-1.5 pt-1.5 border-t border-red-200/70' : ''}`}>
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{t.chairliftEscort}</span>
              </div>
            )}
          </div>
        )}

        {/* Parent Contact + One-Tap Call / SMS */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-500">
              {t.parentLabel}: <span className="text-[#0B1B2B] font-bold">{child.parentName}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-mono tabular-nums text-slate-600">
              <a
                href={`tel:${child.parentPhone}`}
                className="underline decoration-slate-300 hover:text-[#0B1B2B]"
              >
                {child.parentPhone}
              </a>
              {child.secondaryPhone && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <a
                    href={`tel:${child.secondaryPhone}`}
                    className="underline decoration-slate-300 hover:text-[#0B1B2B]"
                  >
                    {t.secondaryContact}: {child.secondaryPhone}
                  </a>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
            <a
              href={`tel:${child.parentPhone}`}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-800 active:scale-[0.98] transition whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>{t.callParent}</span>
            </a>
            <a
              href={`sms:${child.parentPhone}?body=${smsBody}`}
              className="min-h-[44px] px-3 rounded-xl bg-slate-100 border border-slate-200 text-[#0B1B2B] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-200/70 active:scale-[0.98] transition whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>{t.smsParent}</span>
            </a>
          </div>
        </div>

        {/* Operations Strip: Check-in/out + Handover + Schedule + Progress */}
        <div
          className={`mt-3 pt-3 border-t border-slate-100 ${
            onOpenSchedule
              ? 'grid grid-cols-2 gap-2'
              : 'flex flex-wrap gap-2'
          }`}
        >
          {child.status === 'Prijavljen' && (
            <button
              type="button"
              onClick={() => onCheckIn(child)}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#166534] active:scale-[0.98] transition text-center leading-tight min-w-0 ${
                onOpenSchedule ? '' : 'flex-1 min-w-[130px]'
              }`}
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.checkInAction}</span>
            </button>
          )}

          {child.status === 'Na snegu' && (
            <button
              type="button"
              onClick={() => onCheckOut(child)}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-emerald-50 border border-emerald-300 text-[#15803D] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-100 active:scale-[0.98] transition text-center leading-tight min-w-0 ${
                onOpenSchedule ? '' : 'flex-1 min-w-[130px]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.checkOutAction}</span>
            </button>
          )}

          {child.status === 'Predan staršem' && (
            <button
              type="button"
              onClick={() => onCheckIn(child)}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-slate-200/70 active:scale-[0.98] transition text-center leading-tight min-w-0 ${
                onOpenSchedule ? '' : 'flex-1 min-w-[130px]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803D]" />
              <span className="truncate">{t.checkedOutDone}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenHandover(child)}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-[#EA580C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#C2410C] active:scale-[0.98] transition text-center leading-tight min-w-0 ${
              onOpenSchedule ? '' : 'flex-1 min-w-[130px]'
            }`}
          >
            <ArrowRightLeft className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.handoverSingle}</span>
          </button>

          {onOpenSchedule && (
            <button
              type="button"
              onClick={() => onOpenSchedule(child)}
              className="min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 active:scale-[0.98] transition text-center leading-tight min-w-0"
            >
              <Calendar className="w-4 h-4 shrink-0 text-[#EA580C]" />
              <span className="truncate">{lang === 'sl' ? 'Urnik' : 'Schedule'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenProgress(child)}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 active:scale-[0.98] transition text-center leading-tight min-w-0 ${
              onOpenSchedule ? '' : 'flex-1 min-w-[140px]'
            }`}
          >
            <Award className="w-4 h-4 shrink-0 text-slate-600" />
            <span className="truncate">{t.progressAndGear}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
