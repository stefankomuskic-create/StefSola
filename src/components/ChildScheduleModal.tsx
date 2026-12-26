import React, { useState } from 'react';
import { Calendar, Clock, CreditCard, Ticket, X } from 'lucide-react';
import { DICTIONARY, SCHEDULE_SLOT_PRESETS, translateScheduleSlot } from '../data/i18n';
import type { ChildRecord, Language, ScheduleSlot } from '../types/skiSchool';
import { formatDateDDMM } from '../utils/dateFormat';

interface ChildScheduleModalProps {
  child: ChildRecord;
  lang: Language;
  onClose: () => void;
  onSave: (updates: {
    startDate: string;
    endDate: string;
    scheduleSlot: ScheduleSlot;
    startTime: string;
    endTime: string;
    paid: boolean;
    hasSkiPass: boolean;
    priceEur: number;
  }) => void;
}

function addDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export const ChildScheduleModal: React.FC<ChildScheduleModalProps> = ({
  child,
  lang,
  onClose,
  onSave,
}) => {
  const t = DICTIONARY[lang];
  const [startDate, setStartDate] = useState(child.startDate);
  const [endDate, setEndDate] = useState(child.endDate);
  const [scheduleSlot, setScheduleSlot] = useState<ScheduleSlot>(child.scheduleSlot);
  const [startTime, setStartTime] = useState(child.startTime);
  const [endTime, setEndTime] = useState(child.endTime);
  const [paid, setPaid] = useState(child.paid);
  const [hasSkiPass, setHasSkiPass] = useState(child.hasSkiPass);
  const [priceEur, setPriceEur] = useState(String(child.priceEur || 120));

  const handleSelectSlot = (slot: ScheduleSlot) => {
    setScheduleSlot(slot);
    const preset = SCHEDULE_SLOT_PRESETS[slot];
    setStartTime(preset.startTime);
    setEndTime(preset.endTime);
  };

  const applyDurationDays = (daysCount: number) => {
    setEndDate(addDaysIso(startDate, Math.max(0, daysCount - 1)));
  };

  const applyHourDuration = (hours: number) => {
    setScheduleSlot('PO_URAH');
    const [h, m] = startTime.split(':').map(Number);
    const endHour = Math.min(20, (h || 9) + hours);
    const pad = (n: number) => String(n).padStart(2, '0');
    setEndTime(`${pad(endHour)}:${pad(m || 0)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeEnd = endDate < startDate ? startDate : endDate;
    onSave({
      startDate,
      endDate: safeEnd,
      scheduleSlot,
      startTime,
      endTime,
      paid,
      hasSkiPass,
      priceEur: Math.max(0, Number(priceEur) || 0),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#EA580C] shrink-0" />
              <span>{child.fullName}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'sl'
                ? 'Določitev dni in ur prisotnosti v smučarski šoli'
                : 'Set attendance dates and hours in ski school'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Date Range */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'sl' ? 'Od datuma' : 'From'} ({formatDateDDMM(startDate, lang)})
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStartDate(val);
                    if (endDate < val) setEndDate(val);
                  }}
                  className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'sl' ? 'Do datuma' : 'To'} ({formatDateDDMM(endDate, lang)})
                </label>
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[
                [1, lang === 'sl' ? '1 dan' : '1 day'],
                [2, lang === 'sl' ? '2 dni' : '2 days'],
                [3, lang === 'sl' ? '3 dni' : '3 days'],
                [5, lang === 'sl' ? '5 dni' : '5 days'],
              ].map(([days, label]) => (
                <button
                  key={String(days)}
                  type="button"
                  onClick={() => applyDurationDays(Number(days))}
                  className="min-h-[38px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1B2B] transition"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Schedule Slot Type (Cel dan / Dopoldan / Popoldan / Po urah) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {lang === 'sl' ? 'Termin prisotnosti' : 'Session type'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['CEL_DAN', 'DOPOLDAN', 'POPOLDAN', 'PO_URAH'] as ScheduleSlot[]).map((slot) => {
                const active = scheduleSlot === slot;
                const preset = SCHEDULE_SLOT_PRESETS[slot];
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleSelectSlot(slot)}
                    className={`min-h-[52px] px-3.5 py-2 rounded-xl border-2 text-left transition ${
                      active
                        ? 'border-[#EA580C] bg-orange-50/70 text-[#0B1B2B]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-sm font-extrabold">
                      {translateScheduleSlot(slot, lang)}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      {slot === 'PO_URAH'
                        ? lang === 'sl'
                          ? 'Poljubne ure'
                          : 'Custom hours'
                        : `${preset.startTime} – ${preset.endTime}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exact Hours From / To */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{lang === 'sl' ? 'Od ure' : 'Start time'}</span>
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 font-mono tabular-nums text-base font-bold text-[#0B1B2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{lang === 'sl' ? 'Do ure' : 'End time'}</span>
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 font-mono tabular-nums text-base font-bold text-[#0B1B2B]"
                />
              </div>
            </div>

            {scheduleSlot === 'PO_URAH' && (
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => applyHourDuration(h)}
                    className="min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold font-mono text-[#0B1B2B]"
                  >
                    +{h} {lang === 'sl' ? (h === 1 ? 'ura' : 'uri') : 'h'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Price EUR + Manager Admin Status: Payment & Ski Pass */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'sl' ? 'Cena tečaja (EUR)' : 'Course price (EUR)'}
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={priceEur}
              onChange={(e) => setPriceEur(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 font-mono text-sm font-bold text-[#0B1B2B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPaid((v) => !v)}
              className={`min-h-[48px] px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-between gap-2 transition ${
                paid
                  ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 shrink-0" />
                <span>{lang === 'sl' ? 'Plačano' : 'Paid'}</span>
              </span>
              <span className="font-mono">{paid ? (lang === 'sl' ? 'DA' : 'YES') : lang === 'sl' ? 'NE' : 'NO'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHasSkiPass((v) => !v)}
              className={`min-h-[48px] px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-between gap-2 transition ${
                hasSkiPass
                  ? 'border-[#0B1B2B] bg-slate-50 text-[#0B1B2B]'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Ticket className="w-4 h-4 shrink-0" />
                <span>{lang === 'sl' ? 'Karta' : 'Ski Pass'}</span>
              </span>
              <span className="font-mono">{hasSkiPass ? (lang === 'sl' ? 'DA' : 'YES') : lang === 'sl' ? 'NE' : 'NO'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[50px] rounded-xl bg-[#EA580C] text-white text-sm font-bold hover:bg-[#C2410C]"
            >
              {t.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
