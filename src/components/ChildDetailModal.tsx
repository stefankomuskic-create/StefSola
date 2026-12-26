import React from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Award,
  Backpack,
  Banknote,
  CableCar,
  Cake,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  History,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  Ticket,
  User,
  X,
} from 'lucide-react';
import {
  DICTIONARY,
  SKILL_LEVELS,
  translateScheduleSlot,
  translateSkillLevel,
  translateStatus,
} from '../data/i18n';
import type {
  AuditEvent,
  ChildRecord,
  Language,
  PaymentMethod,
  SkillLevel,
  SkiProject,
} from '../types/skiSchool';
import { formatBirthDate, formatDateRangeDDMM, formatTimestampDDMM } from '../utils/dateFormat';

interface ChildDetailModalProps {
  child: ChildRecord;
  project?: SkiProject;
  history: AuditEvent[];
  lang: Language;
  isManager: boolean;
  onClose: () => void;
  onCheckIn: (child: ChildRecord) => void;
  onCheckOut: (child: ChildRecord) => void;
  onOpenHandover: (child: ChildRecord) => void;
  onOpenProgress: (child: ChildRecord) => void;
  onOpenSchedule?: (child: ChildRecord) => void;
  onOpenCashPayment: (child: ChildRecord) => void;
  onQuickSetLevel?: (child: ChildRecord, level: SkillLevel) => void;
}

function translatePaymentMethod(method: PaymentMethod, lang: Language): string {
  if (method === 'GOTOVINA') return lang === 'sl' ? 'Gotovina' : 'Cash';
  if (method === 'KARTICA') return lang === 'sl' ? 'Kartica' : 'Card';
  if (method === 'NAKAZILO') return lang === 'sl' ? 'Nakazilo / TRR' : 'Bank transfer';
  return lang === 'sl' ? 'Neplačano' : 'Unpaid';
}

export const ChildDetailModal: React.FC<ChildDetailModalProps> = ({
  child,
  project,
  history,
  lang,
  isManager,
  onClose,
  onCheckIn,
  onCheckOut,
  onOpenHandover,
  onOpenProgress,
  onOpenSchedule,
  onOpenCashPayment,
  onQuickSetLevel,
}) => {
  const t = DICTIONARY[lang];
  const childHistory = history.filter((h) => h.childId === child.id).slice(0, 12);
  const hasMedical = child.medicalNote.trim().length > 0;
  const hasSafety = hasMedical || child.chairliftEscort;

  const smsBody = encodeURIComponent(
    lang === 'sl'
      ? `Pozdravljeni ${child.parentName}, obvestilo smučarske šole ŠtefŠola glede ${child.fullName} (proga: ${child.slopeLocation}).`
      : `Hello ${child.parentName}, ŠtefŠola ski school update regarding ${child.fullName} (slope: ${child.slopeLocation}).`,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={child.fullName}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Fixed Header */}
        <div className="shrink-0 bg-white px-5 pt-3 pb-3.5 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B1B2B] truncate">
                {child.fullName}
              </h2>
              <span className="font-mono text-xs font-bold text-slate-400">{child.id}</span>
            </div>
            <div className="mt-0.5 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs sm:text-sm text-slate-600">
              <span className="font-semibold tabular-nums inline-flex items-center gap-1">
                <Cake className="w-3.5 h-3.5 text-[#EA580C]" />
                {formatBirthDate(child.birthDate, lang)} ({child.age} {t.ageYears})
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span
                className={`font-extrabold ${
                  child.status === 'Na snegu'
                    ? 'text-[#15803D]'
                    : child.status === 'Predan staršem'
                      ? 'text-slate-600'
                      : 'text-amber-700'
                }`}
              >
                {translateStatus(child.status, lang)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-semibold text-[#0B1B2B]">
                {child.groupName || (lang === 'sl' ? 'Brez skupine' : 'No group')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'sl' ? 'Zapri' : 'Close'}
            title={lang === 'sl' ? 'Zapri (Esc)' : 'Close (Esc)'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {/* SOS / Medical / Chairlift Alert */}
          {hasSafety && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-red-950 space-y-1.5">
              {hasMedical && (
                <div className="flex items-start gap-2.5 text-sm font-bold">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>
                    {t.medicalAlert}: {child.medicalNote}
                  </span>
                </div>
              )}
              {child.chairliftEscort && (
                <div className="flex items-center gap-2.5 text-sm font-semibold text-red-900">
                  <CableCar className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{t.chairliftEscort}</span>
                </div>
              )}
            </div>
          )}

          {/* Key Structured Grid: Instructor/Location + Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
              <div className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                {lang === 'sl' ? 'Projekt, učitelj in proga' : 'Project, Instructor & Slope'}
              </div>
              {project && (
                <div className="text-xs font-extrabold text-[#EA580C]">
                  {project.name} · {project.location}
                </div>
              )}
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B1B2B]">
                <User className="w-4 h-4 text-[#EA580C] shrink-0" />
                <span>
                  {child.currentInstructorName ||
                    (lang === 'sl' ? 'Nerazporejen' : 'Unassigned')}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span>{child.slopeLocation}</span>
              </div>
              <div className="pt-1 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">{t.skillLevel}:</span>
                {onQuickSetLevel ? (
                  <select
                    aria-label={t.skillLevel}
                    value={child.skillLevel}
                    onChange={(e) => onQuickSetLevel(child, e.target.value as SkillLevel)}
                    className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-bold ${
                      child.skillLevel === 'Neznan'
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-white border-slate-300 text-[#0B1B2B]'
                    }`}
                  >
                    {SKILL_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {translateSkillLevel(lvl, lang)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs font-extrabold text-[#0B1B2B]">
                    {translateSkillLevel(child.skillLevel, lang)}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
              <div className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                {lang === 'sl' ? 'Urnik in prisotnost' : 'Schedule & Attendance'}
              </div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B1B2B] font-mono tabular-nums">
                <Calendar className="w-4 h-4 text-[#EA580C] shrink-0" />
                <span>{formatDateRangeDDMM(child.startDate, child.endDate, lang)}</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#EA580C] font-mono tabular-nums">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {child.startTime}–{child.endTime} ({translateScheduleSlot(child.scheduleSlot, lang)})
                </span>
              </div>
              <div className="text-[11px] text-slate-600 space-y-0.5 pt-0.5 font-mono tabular-nums">
                <div>
                  {lang === 'sl' ? 'Prevzem:' : 'Check-in:'}{' '}
                  <strong className="text-[#0B1B2B]">
                    {child.checkInTime ? formatTimestampDDMM(child.checkInTime, lang) : '—'}
                  </strong>
                </div>
                <div>
                  {lang === 'sl' ? 'Oddaja:' : 'Check-out:'}{' '}
                  <strong className="text-[#0B1B2B]">
                    {child.checkOutTime ? formatTimestampDDMM(child.checkOutTime, lang) : '—'}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Payment & Cash Settlement Card */}
          <div
            className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              child.paid
                ? 'bg-emerald-50/50 border-emerald-200'
                : 'bg-amber-50 border-amber-300'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                {child.paid ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                )}
                <span
                  className={`text-sm font-extrabold ${
                    child.paid ? 'text-[#15803D]' : 'text-amber-950'
                  }`}
                >
                  {child.paid
                    ? lang === 'sl'
                      ? `Plačano · ${child.priceEur} €`
                      : `Paid · ${child.priceEur} €`
                    : lang === 'sl'
                      ? `Neplačano · ${child.priceEur} €`
                      : `Unpaid · ${child.priceEur} €`}
                </span>
                <span className="text-xs font-bold text-slate-600">
                  ({translatePaymentMethod(child.paymentMethod, lang)})
                </span>
              </div>

              {child.paid && child.paidByInstructorName && (
                <div className="text-xs text-slate-700">
                  {lang === 'sl' ? 'Pobral v gotovini:' : 'Collected in cash by:'}{' '}
                  <strong>{child.paidByInstructorName}</strong>
                  {child.paidAt ? ` · ${formatTimestampDDMM(child.paidAt, lang)}` : ''}
                </div>
              )}

              {child.paymentNote && (
                <div className="text-xs text-slate-600">{child.paymentNote}</div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenCashPayment(child)}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition ${
                child.paid
                  ? 'bg-white border border-emerald-300 text-[#15803D] hover:bg-emerald-50'
                  : 'bg-[#15803D] text-white hover:bg-[#166534]'
              }`}
            >
              <Banknote className="w-4 h-4 shrink-0" />
              <span>
                {child.paid
                  ? lang === 'sl'
                    ? 'Uredi gotovino'
                    : 'Edit Cash'
                  : lang === 'sl'
                    ? 'Poračunaj gotovino'
                    : 'Collect Cash'}
              </span>
            </button>
          </div>

          {/* Equipment, Ski Pass & Diploma Note */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-2">
              <Ticket className={`w-4 h-4 shrink-0 ${child.hasSkiPass ? 'text-[#15803D]' : 'text-red-600'}`} />
              <div>
                <div className="text-slate-500 font-semibold">
                  {lang === 'sl' ? 'Smučarska karta' : 'Ski Pass'}
                </div>
                <div className={`font-extrabold ${child.hasSkiPass ? 'text-[#0B1B2B]' : 'text-red-700'}`}>
                  {child.hasSkiPass
                    ? lang === 'sl'
                      ? 'Ima karto'
                      : 'Valid pass'
                    : lang === 'sl'
                      ? 'BREZ KARTE'
                      : 'NO PASS'}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-2">
              <Backpack className="w-4 h-4 shrink-0 text-[#0B1B2B]" />
              <div>
                <div className="text-slate-500 font-semibold">
                  {lang === 'sl' ? 'Oprema' : 'Equipment'}
                </div>
                <div className="font-extrabold text-[#0B1B2B]">
                  {child.rentalEquipment
                    ? lang === 'sl'
                      ? 'Izposoja šole'
                      : 'School rental'
                    : lang === 'sl'
                      ? 'Lastna oprema'
                      : 'Own gear'}
                </div>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-2">
              <CreditCard className="w-4 h-4 shrink-0 text-slate-600" />
              <div>
                <div className="text-slate-500 font-semibold">
                  {lang === 'sl' ? 'Zadnja sprememba' : 'Last updated'}
                </div>
                <div className="font-mono font-bold text-[#0B1B2B] tabular-nums">
                  {formatTimestampDDMM(child.lastUpdated, lang)}
                </div>
              </div>
            </div>
          </div>

          {child.diplomaNote && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs sm:text-sm text-slate-700">
              <div className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                {t.diplomaNote}
              </div>
              {child.diplomaNote}
            </div>
          )}

          {/* Parent Contacts */}
          <div className="rounded-xl bg-white border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                {t.parentLabel}
              </div>
              <div className="text-sm font-extrabold text-[#0B1B2B] mt-0.5">
                {child.parentName || '—'}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs font-mono tabular-nums text-slate-600">
                {child.parentPhone && (
                  <a href={`tel:${child.parentPhone}`} className="underline">
                    {child.parentPhone}
                  </a>
                )}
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

            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
              <a
                href={`tel:${child.parentPhone}`}
                className="min-h-[44px] px-4 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-800 whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>{t.callParent}</span>
              </a>
              <a
                href={`sms:${child.parentPhone}?body=${smsBody}`}
                className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 border border-slate-200 text-[#0B1B2B] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-200/70 whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>{t.smsParent}</span>
              </a>
            </div>
          </div>

          {/* Child Audit Trail (Drill-down History) */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-extrabold text-[#0B1B2B]">
              <span className="inline-flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>
                  {lang === 'sl' ? 'Zgodovina dogodkov otroka' : 'Child Event History'} ({childHistory.length})
                </span>
              </span>
            </div>
            {childHistory.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 text-center">
                {lang === 'sl' ? 'Za tega otroka še ni zabeleženih dogodkov.' : 'No recorded events for this child yet.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto text-xs">
                {childHistory.map((ev) => {
                  const evLabel =
                    lang === 'sl'
                      ? ev.eventType
                      : (
                          {
                            PREDAJA: 'HANDOVER',
                            PREVZEM: 'CHECK-IN',
                            ODDAJA: 'CHECK-OUT',
                            POSODOBITEV: 'UPDATE',
                            PLACILO: 'PAYMENT',
                          } as Record<string, string>
                        )[ev.eventType] || ev.eventType;
                  const fmtParty = (v: string) =>
                    lang === 'sl'
                      ? v
                      : v === 'Starši'
                        ? 'Parents'
                        : v === 'Nerazporejeno'
                          ? 'Unassigned'
                          : v;
                  return (
                    <div key={ev.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-[#0B1B2B]">{evLabel}</span>
                          <span className="text-slate-600">
                            {fmtParty(ev.fromInstructor)} → <strong>{fmtParty(ev.toInstructor)}</strong>
                          </span>
                        </div>
                        {ev.note && <div className="text-slate-600 mt-0.5">{ev.note}</div>}
                      </div>
                      <div className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
                        {formatTimestampDDMM(ev.timestamp, lang)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer Action Bar — always visible without scrolling */}
        <div className="shrink-0 bg-white/95 backdrop-blur-sm border-t border-slate-200 px-4 sm:px-5 py-3 pb-safe">
          <div className={`grid grid-cols-2 ${isManager && onOpenSchedule ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-2`}>
            {child.status === 'Prijavljen' ? (
              <button
                type="button"
                onClick={() => onCheckIn(child)}
                className="min-h-[46px] px-3 rounded-xl bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#166534] whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                <span>{t.checkInAction}</span>
              </button>
            ) : child.status === 'Na snegu' ? (
              <button
                type="button"
                onClick={() => onCheckOut(child)}
                className="min-h-[46px] px-3 rounded-xl bg-emerald-50 border border-emerald-300 text-[#15803D] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-100 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t.checkOutAction}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onCheckIn(child)}
                className="min-h-[46px] px-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803D]" />
                <span>{t.checkedOutDone}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenHandover(child);
              }}
              className="min-h-[46px] px-3 rounded-xl bg-[#EA580C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#C2410C] whitespace-nowrap"
            >
              <ArrowRightLeft className="w-4 h-4 shrink-0" />
              <span>{child.currentInstructorId ? t.handoverSingle : lang === 'sl' ? 'Dodeli učitelju' : 'Assign'}</span>
            </button>

            {isManager && onOpenSchedule && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSchedule(child);
                }}
                className="min-h-[46px] px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 shrink-0 text-[#EA580C]" />
                <span>{lang === 'sl' ? 'Urnik / plačilo' : 'Schedule / Pay'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProgress(child);
              }}
              className="min-h-[46px] px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
            >
              <Award className="w-4 h-4 shrink-0 text-slate-600" />
              <span>{t.progressAndGear}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
