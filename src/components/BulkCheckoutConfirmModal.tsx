import React from 'react';
import { AlertTriangle, CheckCircle2, MapPin, User, X } from 'lucide-react';
import type { ChildRecord, Language } from '../types/skiSchool';

interface BulkCheckoutConfirmModalProps {
  targets: ChildRecord[];
  lang: Language;
  onClose: () => void;
  onConfirm: (targets: ChildRecord[]) => void;
}

export const BulkCheckoutConfirmModal: React.FC<BulkCheckoutConfirmModalProps> = ({
  targets,
  lang,
  onClose,
  onConfirm,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1B2B]/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'sl' ? 'Potrditev zaključka dneva' : 'Confirm End-of-Day Check-out'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Fixed Header */}
        <div className="px-5 py-4 border-b border-amber-200 bg-amber-50/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#0B1B2B] truncate">
                {lang === 'sl' ? 'Zaključi dan — potrditev' : 'End of Day — Confirm Check-out'}
              </h2>
              <p className="text-xs text-amber-900 font-semibold">
                {lang === 'sl'
                  ? `${targets.length} ${targets.length === 1 ? 'otrok je še' : 'otrok je še'} na snegu`
                  : `${targets.length} ${targets.length === 1 ? 'student is' : 'students are'} still on snow`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'sl' ? 'Zapri' : 'Close'}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white border border-amber-200 hover:bg-amber-50 flex items-center justify-center text-slate-600 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            {lang === 'sl'
              ? `Ali ste prepričani, da so bili vsi spodnji otroci (${targets.length}) varno oddani staršem? Njihov status se bo spremenil v "Predan staršem" in zabeležil v zgodovino dogodkov.`
              : `Are you sure all ${targets.length} students below have been safely handed back to their parents? Their status will change to "Handed to Parents" and be recorded in the audit trail.`}
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
            <div className="px-3.5 py-2 border-b border-slate-200 bg-slate-100/80 text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
              {lang === 'sl'
                ? `Otroci še na snegu (${targets.length})`
                : `Students still on snow (${targets.length})`}
            </div>
            <ul className="divide-y divide-slate-200/80 max-h-60 overflow-y-auto">
              {targets.map((child) => (
                <li
                  key={child.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs bg-white"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#0B1B2B] truncate">
                      {child.fullName}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3 text-[#EA580C]" />
                        {child.currentInstructorName ||
                          (lang === 'sl' ? 'Nerazporejen' : 'Unassigned')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {child.slopeLocation}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">
                    {child.id}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-end gap-2.5 shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            {lang === 'sl' ? 'Prekliči' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(targets)}
            className="min-h-[44px] px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-extrabold inline-flex items-center gap-1.5 transition"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'sl'
                ? `Oddaj vse staršem (${targets.length})`
                : `Check out all (${targets.length})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
