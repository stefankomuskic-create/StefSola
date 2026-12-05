import React from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Award,
  Backpack,
  Banknote,
  CableCar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  HeartPulse,
  Info,
  MessageSquare,
  Phone,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { DICTIONARY, translateSkillLevel, translateStatus } from '../data/i18n';
import type { ChildRecord, Language } from '../types/skiSchool';
import { formatDateRangeDDMM } from '../utils/dateFormat';

interface CompactChildRowProps {
  child: ChildRecord;
  lang: Language;
  expanded: boolean;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleExpand: (childId: string) => void;
  onToggleSelect?: (childId: string) => void;
  onCheckIn: (child: ChildRecord) => void;
  onCheckOut: (child: ChildRecord) => void;
  onOpenHandover: (child: ChildRecord) => void;
  onOpenProgress: (child: ChildRecord) => void;
  onOpenCashPayment: (child: ChildRecord) => void;
  onOpenDetail: (child: ChildRecord) => void;
}

export const CompactChildRow: React.FC<CompactChildRowProps> = ({
  child,
  lang,
  expanded,
  selectionMode = false,
  isSelected = false,
  onToggleExpand,
  onToggleSelect,
  onCheckIn,
  onCheckOut,
  onOpenHandover,
  onOpenProgress,
  onOpenCashPayment,
  onOpenDetail,
}) => {
  const t = DICTIONARY[lang];
  const hasMedical = child.medicalNote.trim().length > 0;
  const hasSafety = hasMedical || child.chairliftEscort;

  const shortStatus =
    child.status === 'Na snegu'
      ? lang === 'sl'
        ? 'Na snegu'
        : 'On snow'
      : child.status === 'Predan staršem'
        ? lang === 'sl'
          ? 'Oddan'
          : 'Checked out'
        : lang === 'sl'
          ? 'Čaka prevzem'
          : 'Waiting';

  const statusColor =
    child.status === 'Na snegu'
      ? 'text-[#15803D]'
      : child.status === 'Predan staršem'
        ? 'text-slate-500'
        : 'text-amber-700';

  const smsBody = encodeURIComponent(
    lang === 'sl'
      ? `Pozdravljeni ${child.parentName}, obvestilo smučarske šole glede ${child.fullName} (proga: ${child.slopeLocation}).`
      : `Hello ${child.parentName}, ski school update regarding ${child.fullName} (slope: ${child.slopeLocation}).`,
  );

  return (
    <div
      className={`transition-colors ${
        isSelected ? 'bg-orange-50/70' : expanded ? 'bg-slate-50/60' : 'bg-white'
      }`}
    >
      {/* Compact Zero-Scroll Row (58px high, glove-friendly) */}
      <div className="min-h-[58px] px-3 sm:px-4 py-2 flex items-center gap-2">
        {selectionMode && onToggleSelect ? (
          <button
            type="button"
            onClick={() => onToggleSelect(child.id)}
            aria-pressed={isSelected}
            aria-label={child.fullName}
            className={`min-h-[44px] min-w-[44px] rounded-xl border-2 flex items-center justify-center shrink-0 transition ${
              isSelected
                ? 'bg-[#EA580C] border-[#EA580C] text-white'
                : 'bg-slate-50 border-slate-300 text-transparent'
            }`}
          >
            <Check className="w-5 h-5 stroke-[3]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onToggleExpand(child.id)}
            aria-label={translateStatus(child.status, lang)}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              child.status === 'Na snegu'
                ? 'bg-emerald-50 text-[#15803D]'
                : child.status === 'Predan staršem'
                  ? 'bg-slate-100 text-slate-500'
                  : 'bg-amber-50 text-amber-700'
            }`}
          >
            {child.status === 'Na snegu' ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : child.status === 'Predan staršem' ? (
              <UserCheck className="w-5 h-5" />
            ) : (
              <Clock className="w-5 h-5" />
            )}
          </button>
        )}

        {/* Main clickable identity & compact metadata */}
        <button
          type="button"
          onClick={() =>
            selectionMode && onToggleSelect
              ? onToggleSelect(child.id)
              : onToggleExpand(child.id)
          }
          className="flex-1 min-w-0 text-left py-0.5"
        >
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-[15px] sm:text-base font-extrabold text-[#0B1B2B] truncate">
              {child.fullName}
            </span>
            <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums shrink-0">
              {child.age}l
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs truncate">
            <span className={`font-bold ${statusColor}`}>{shortStatus}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums text-slate-700 font-semibold shrink-0">
              {child.startTime}–{child.endTime}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-500 truncate">
              {translateSkillLevel(child.skillLevel, lang)}
            </span>
          </div>
        </button>

        {/* Special-Needs Logos (Medical SOS / Chairlift Escort / Rental Gear) */}
        <div className="flex items-center gap-1 shrink-0">
          {hasMedical && (
            <button
              type="button"
              onClick={() => onToggleExpand(child.id)}
              title={`${t.medicalAlert}: ${child.medicalNote}`}
              aria-label={`${t.medicalAlert}: ${child.medicalNote}`}
              className="w-8 h-8 rounded-lg bg-red-100 border border-red-300 text-red-700 flex items-center justify-center shrink-0"
            >
              <HeartPulse className="w-4 h-4 stroke-[2.5]" />
            </button>
          )}
          {child.chairliftEscort && (
            <button
              type="button"
              onClick={() => onToggleExpand(child.id)}
              title={t.chairliftEscort}
              aria-label={t.chairliftEscort}
              className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 flex items-center justify-center shrink-0"
            >
              <CableCar className="w-4 h-4 stroke-[2.25]" />
            </button>
          )}
          {child.rentalEquipment && (
            <button
              type="button"
              onClick={() => onToggleExpand(child.id)}
              title={t.rentalGear}
              aria-label={t.rentalGear}
              className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-300 text-[#0B1B2B] flex items-center justify-center shrink-0"
            >
              <Backpack className="w-4 h-4 stroke-[2.25]" />
            </button>
          )}
          {!child.paid && (
            <button
              type="button"
              onClick={() => onOpenCashPayment(child)}
              title={
                lang === 'sl'
                  ? `Neplačano (${child.priceEur} €) — klik za gotovino`
                  : `Unpaid (${child.priceEur} €) — tap for cash`
              }
              aria-label={lang === 'sl' ? 'Poračunaj v gotovini' : 'Settle in cash'}
              className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-400 text-amber-950 flex items-center justify-center shrink-0 font-mono text-xs font-extrabold"
            >
              €
            </button>
          )}
        </div>

        {/* 1-Tap Direct Call Parent + Expand Toggle */}
        <div className="flex items-center gap-1 shrink-0">
          <a
            href={`tel:${child.parentPhone}`}
            aria-label={`${t.callParent}: ${child.parentName}`}
            title={`${child.parentName} (${child.parentPhone})`}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0B1B2B] text-white flex items-center justify-center hover:bg-slate-800 active:scale-[0.96] transition"
          >
            <Phone className="w-4 h-4" />
          </a>

          <button
            type="button"
            onClick={() => onToggleExpand(child.id)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse' : 'Expand'}
            className="min-h-[44px] min-w-[34px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
          >
            {expanded ? (
              <ChevronUp className="w-5 h-5 text-[#0B1B2B]" />
            ) : (
              <ChevronDown className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Expanded Inline Action & Detail Panel */}
      {expanded && (
        <div className="px-3 sm:px-4 pb-3.5 pt-1 space-y-3 border-t border-slate-100">
          {/* Full SOS Medical / Chairlift Details */}
          {hasSafety && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 text-red-950 space-y-1.5">
              {hasMedical && (
                <div className="flex items-start gap-2 text-xs sm:text-sm font-bold">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>
                    {t.medicalAlert}: {child.medicalNote}
                  </span>
                </div>
              )}
              {child.chairliftEscort && (
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-red-900">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{t.chairliftEscort}</span>
                </div>
              )}
            </div>
          )}

          {/* Parent Info + Quick SMS */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5">
              <div className="text-slate-600">
                {t.parentLabel}:{' '}
                <strong className="text-[#0B1B2B]">{child.parentName}</strong>
              </div>
              <div className="font-mono tabular-nums text-slate-600 flex flex-wrap items-center gap-x-2">
                <a href={`tel:${child.parentPhone}`} className="underline">
                  {child.parentPhone}
                </a>
                {child.secondaryPhone && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a href={`tel:${child.secondaryPhone}`} className="underline">
                      {t.secondaryContact}: {child.secondaryPhone}
                    </a>
                  </>
                )}
              </div>
            </div>

            <a
              href={`sms:${child.parentPhone}?body=${smsBody}`}
              className="min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-100 whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>{t.smsParent}</span>
            </a>
          </div>

          {/* Schedule & Payment Status Strip (DD MM) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white border border-slate-200 rounded-xl px-3 py-2">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
              <span className="font-mono font-bold text-[#0B1B2B]">
                {formatDateRangeDDMM(child.startDate, child.endDate)}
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
            <button
              type="button"
              onClick={() => onOpenDetail(child)}
              className="text-xs font-extrabold text-[#EA580C] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Info className="w-3.5 h-3.5" />
              <span>{lang === 'sl' ? 'Vsi podatki' : 'All details'}</span>
            </button>
          </div>

          {child.diplomaNote && (
            <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
              <span className="font-bold text-[#0B1B2B]">{t.diplomaNote}:</span>{' '}
              {child.diplomaNote}
            </div>
          )}

          {/* Glove-Friendly 48px Field Actions (including 1-tap Cash Payment!) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {child.status === 'Prijavljen' ? (
              <button
                type="button"
                onClick={() => onCheckIn(child)}
                className="min-h-[48px] px-3 rounded-xl bg-[#15803D] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#166534] active:scale-[0.98] transition whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                <span>{t.checkInAction}</span>
              </button>
            ) : child.status === 'Na snegu' ? (
              <button
                type="button"
                onClick={() => onCheckOut(child)}
                className="min-h-[48px] px-3 rounded-xl bg-emerald-50 border border-emerald-300 text-[#15803D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-100 active:scale-[0.98] transition whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t.checkOutAction}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onCheckIn(child)}
                className="min-h-[48px] px-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803D]" />
                <span>{t.checkedOutDone}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenHandover(child)}
              className="min-h-[48px] px-3 rounded-xl bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#C2410C] active:scale-[0.98] transition whitespace-nowrap"
            >
              <ArrowRightLeft className="w-4 h-4 shrink-0" />
              <span>{t.handoverSingle}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCashPayment(child)}
              className={`min-h-[48px] px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition whitespace-nowrap ${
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
              className="min-h-[48px] px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 active:scale-[0.98] transition whitespace-nowrap"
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
