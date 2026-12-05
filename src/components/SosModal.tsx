import React from 'react';
import { Phone, ShieldAlert, Siren, X } from 'lucide-react';
import { DICTIONARY } from '../data/i18n';
import type { Language, SchoolConfig } from '../types/skiSchool';

interface SosModalProps {
  config: SchoolConfig;
  currentSlope: string;
  lang: Language;
  onClose: () => void;
}

export const SosModal: React.FC<SosModalProps> = ({
  config,
  currentSlope,
  lang,
  onClose,
}) => {
  const t = DICTIONARY[lang];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border-2 border-red-600 shadow-2xl overflow-hidden">
        <div className="bg-red-600 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Siren className="w-6 h-6 shrink-0" />
            <h3 className="text-xl font-extrabold">{t.sosTitle}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white hover:bg-red-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 pb-safe">
          <p className="text-sm text-slate-700 leading-relaxed">{t.sosSubtitle}</p>

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm">
            <span className="text-slate-500 font-medium">
              {lang === 'sl' ? 'Vaša zadnja proga:' : 'Your active slope:'}
            </span>{' '}
            <strong className="text-[#0B1B2B]">
              {config.resortName} · {currentSlope}
            </strong>
          </div>

          <a
            href={`tel:${config.managerPhone}`}
            className="w-full min-h-[60px] px-5 rounded-2xl bg-[#0B1B2B] text-white font-extrabold text-base flex items-center justify-between hover:bg-slate-800 active:scale-[0.98] transition"
          >
            <span className="flex items-center gap-3">
              <Phone className="w-5 h-5 shrink-0" />
              <span>{t.callManager}</span>
            </span>
            <span className="font-mono text-sm tabular-nums text-slate-300">
              {config.managerPhone}
            </span>
          </a>

          <a
            href={`tel:${config.rescuePhone}`}
            className="w-full min-h-[60px] px-5 rounded-2xl bg-red-600 text-white font-extrabold text-base flex items-center justify-between hover:bg-red-700 active:scale-[0.98] transition"
          >
            <span className="flex items-center gap-3">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <span>{t.callRescue}</span>
            </span>
            <span className="font-mono text-lg tabular-nums font-bold">
              {config.rescuePhone}
            </span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            {t.cancel}
          </button>
        </div>
      </div>
    </div>
  );
};
