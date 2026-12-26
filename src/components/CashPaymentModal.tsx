import React, { useState } from 'react';
import { Banknote, CheckCircle2, X } from 'lucide-react';
import { DICTIONARY, translateScheduleSlot } from '../data/i18n';
import type { ChildRecord, Language } from '../types/skiSchool';
import { formatDateRangeDDMM, formatTimestampDDMM } from '../utils/dateFormat';

interface CashPaymentModalProps {
  child: ChildRecord;
  collectorName: string;
  lang: Language;
  onClose: () => void;
  onConfirmCashPayment: (amountEur: number, note: string) => void;
}

const QUICK_AMOUNTS = [50, 75, 95, 120, 150, 180, 220];

export const CashPaymentModal: React.FC<CashPaymentModalProps> = ({
  child,
  collectorName,
  lang,
  onClose,
  onConfirmCashPayment,
}) => {
  const t = DICTIONARY[lang];
  const [amount, setAmount] = useState(String(child.priceEur || 110));
  const [note, setNote] = useState(child.paymentNote || '');

  const parsedAmount = Math.max(0, Number(amount) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount <= 0) return;
    onConfirmCashPayment(parsedAmount, note.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'sl' ? 'Poračun v gotovini' : 'Cash Payment Settlement'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <Banknote className="w-5 h-5 text-[#15803D] shrink-0" />
              <span>
                {lang === 'sl' ? 'Poračun v gotovini' : 'Cash Payment Settlement'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {child.fullName} · {formatDateRangeDDMM(child.startDate, child.endDate, lang)} ·{' '}
              {translateScheduleSlot(child.scheduleSlot, lang)}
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
          {child.paid && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-950 space-y-1">
              <div className="font-extrabold flex items-center gap-1.5 text-[#15803D]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'sl'
                    ? `Že označeno kot plačano (${child.priceEur} € · ${child.paymentMethod})`
                    : `Already marked paid (${child.priceEur} € · ${child.paymentMethod})`}
                </span>
              </div>
              {child.paidByInstructorName && (
                <div>
                  {lang === 'sl' ? 'Pobral učitelj:' : 'Collected by:'}{' '}
                  <strong>{child.paidByInstructorName}</strong>
                  {child.paidAt ? ` (${formatTimestampDDMM(child.paidAt, lang)})` : ''}
                </div>
              )}
              <div className="text-slate-600">
                {lang === 'sl'
                  ? 'Spodaj lahko popravite znesek ali ponovno potrdite gotovinsko plačilo.'
                  : 'You can update the amount or reconfirm cash payment below.'}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="cash-amount" className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'sl' ? 'Prejeti znesek v gotovini (EUR)' : 'Cash amount received (EUR)'}
            </label>
            <div className="relative">
              <input
                id="cash-amount"
                type="number"
                min={1}
                step="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[54px] px-4 pr-12 rounded-xl border-2 border-slate-300 font-mono text-2xl font-extrabold tabular-nums text-[#0B1B2B] focus:outline-none focus:border-[#15803D]"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-lg font-extrabold text-slate-400">
                €
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(String(val))}
                  className={`min-h-[38px] px-3 rounded-xl font-mono text-xs font-bold border transition ${
                    Number(amount) === val
                      ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                      : 'bg-slate-50 border-slate-200 text-[#0B1B2B] hover:border-slate-400'
                  }`}
                >
                  {val} €
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="cash-note" className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'sl' ? 'Opomba plačila (neobvezno)' : 'Payment note (optional)'}
            </label>
            <input
              id="cash-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                lang === 'sl'
                  ? 'npr. Plačala mama v gotovini na poligonu'
                  : 'e.g. Paid in cash by mother at meeting point'
              }
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
            />
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600">
            {lang === 'sl' ? 'Gotovino prevzame:' : 'Cash collected by:'}{' '}
            <strong className="text-[#0B1B2B]">{collectorName}</strong>{' '}
            {lang === 'sl'
              ? '(zabeleži se za obračun pri managerju)'
              : '(tracked for manager settlement)'}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={parsedAmount <= 0}
              className="min-h-[50px] px-3 rounded-xl bg-[#15803D] text-white text-sm font-extrabold hover:bg-[#166534] disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
            >
              <Banknote className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'sl'
                  ? `Plačano (${parsedAmount} €)`
                  : `Mark Paid (${parsedAmount} €)`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
