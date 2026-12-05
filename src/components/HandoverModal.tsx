import React, { useState } from 'react';
import { ArrowRightLeft, Clock, MapPin, UserCheck, X } from 'lucide-react';
import { DICTIONARY, QUICK_HANDOVER_NOTES } from '../data/i18n';
import type { ChildRecord, Language, UserAccount } from '../types/skiSchool';

interface HandoverModalProps {
  childrenToTransfer: ChildRecord[];
  instructors: UserAccount[];
  currentUser: UserAccount;
  lang: Language;
  onClose: () => void;
  onConfirm: (targetInstructor: UserAccount, handoverTime: string, note: string) => void;
}

export const HandoverModal: React.FC<HandoverModalProps> = ({
  childrenToTransfer,
  instructors,
  currentUser,
  lang,
  onClose,
  onConfirm,
}) => {
  const t = DICTIONARY[lang];
  const now = new Date();
  const defaultTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const activeInstructors = instructors.filter((u) => u.active && u.role === 'UCITELJ');
  const defaultTarget =
    activeInstructors.find((u) => u.id !== currentUser.id) || activeInstructors[0];

  const [selectedInstructorId, setSelectedInstructorId] = useState(defaultTarget?.id || '');
  const [handoverTime, setHandoverTime] = useState(defaultTime);
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = activeInstructors.find((u) => u.id === selectedInstructorId);
    if (!target) return;
    onConfirm(target, handoverTime, note.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-[#EA580C] shrink-0" />
              <span>{t.handoverTitle}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">{t.handoverSubtitle}</p>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Selected Children Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs font-semibold text-slate-500 mb-1.5">
              {t.selectedCount} ({childrenToTransfer.length})
            </div>
            <div className="text-sm font-bold text-[#0B1B2B] leading-relaxed">
              {childrenToTransfer.map((c) => c.fullName).join(' · ')}
            </div>
          </div>

          {/* Target Instructor Large Tap List */}
          <div>
            <label className="block text-sm font-bold text-[#0B1B2B] mb-2">
              {t.selectTargetInstructor}
            </label>
            <div className="space-y-2">
              {activeInstructors.map((inst) => {
                const selected = inst.id === selectedInstructorId;
                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => setSelectedInstructorId(inst.id)}
                    className={`w-full min-h-[56px] px-4 py-3 rounded-xl border-2 text-left flex items-center justify-between gap-3 transition ${
                      selected
                        ? 'border-[#EA580C] bg-orange-50/70 text-[#0B1B2B]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="font-bold text-base text-[#0B1B2B] truncate">
                          {inst.fullName}
                        </span>
                        {inst.groupLevel && (
                          <span className="text-xs font-extrabold text-[#EA580C]">
                            · {lang === 'sl' ? 'Nivo' : 'Level'}: {inst.groupLevel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {inst.currentSlope}
                          {inst.groupName ? ` · ${inst.groupName}` : ''}
                        </span>
                      </div>
                    </div>
                    {selected && <UserCheck className="w-5 h-5 text-[#EA580C] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Input */}
          <div>
            <label className="block text-sm font-bold text-[#0B1B2B] mb-1.5">
              {t.handoverTime}
            </label>
            <div className="relative">
              <input
                type="time"
                value={handoverTime}
                onChange={(e) => setHandoverTime(e.target.value)}
                required
                className="w-full min-h-[52px] px-4 rounded-xl border border-slate-300 bg-white font-mono tabular-nums text-base font-bold text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />
              <Clock className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Quick Glove-Friendly Note Presets + Optional Input */}
          <div>
            <label className="block text-sm font-bold text-[#0B1B2B] mb-2">
              {t.handoverNote}
            </label>
            <div className="grid grid-cols-2 gap-2 mb-2.5">
              {QUICK_HANDOVER_NOTES[lang].map((preset) => {
                const active = note === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNote(active ? '' : preset)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold text-left transition ${
                      active
                        ? 'border-[#0B1B2B] bg-[#0B1B2B] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.handoverNotePlaceholder}
              className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[52px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={!selectedInstructorId}
              className="min-h-[52px] rounded-xl bg-[#EA580C] text-white text-sm font-bold hover:bg-[#C2410C] active:scale-[0.98] transition disabled:opacity-50"
            >
              {t.confirmHandover}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
