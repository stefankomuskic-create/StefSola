import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRightLeft, Clock, Lock, MapPin, UserCheck, X } from 'lucide-react';
import { DICTIONARY, QUICK_HANDOVER_NOTES, translateSkillLevel } from '../data/i18n';
import type {
  ChildRecord,
  InstructorProjectAssignment,
  Language,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import { checkBatchEligibility } from '../utils/projectRules';

interface HandoverModalProps {
  childrenToTransfer: ChildRecord[];
  instructors: UserAccount[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  currentUser: UserAccount;
  lang: Language;
  onClose: () => void;
  onConfirm: (targetInstructor: UserAccount, handoverTime: string, note: string) => void;
}

export const HandoverModal: React.FC<HandoverModalProps> = ({
  childrenToTransfer,
  instructors,
  projects,
  assignments,
  currentUser,
  lang,
  onClose,
  onConfirm,
}) => {
  const t = DICTIONARY[lang];
  const now = new Date();
  const defaultTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const distinctLocations = useMemo(() => {
    return Array.from(
      new Set(
        childrenToTransfer
          .map((c) => projectMap.get(c.projectId)?.location || '')
          .filter(Boolean),
      ),
    );
  }, [childrenToTransfer, projectMap]);

  const mixedLocations = distinctLocations.length > 1;
  const primaryProject = childrenToTransfer[0]
    ? projectMap.get(childrenToTransfer[0].projectId) || null
    : null;

  const activeInstructors = useMemo(
    () => instructors.filter((u) => u.active && u.role === 'UCITELJ'),
    [instructors],
  );

  const evaluatedInstructors = useMemo(() => {
    return activeInstructors
      .map((inst) => ({
        inst,
        eligibility: checkBatchEligibility(childrenToTransfer, inst, projects, assignments),
      }))
      .sort((a, b) => {
        if (a.eligibility.allowed !== b.eligibility.allowed) {
          return a.eligibility.allowed ? -1 : 1;
        }
        return a.inst.fullName.localeCompare(b.inst.fullName);
      });
  }, [activeInstructors, childrenToTransfer, projects, assignments]);

  const firstAllowed =
    evaluatedInstructors.find(
      (item) => item.eligibility.allowed && item.inst.id !== currentUser.id,
    ) || evaluatedInstructors.find((item) => item.eligibility.allowed);

  const [selectedInstructorId, setSelectedInstructorId] = useState(firstAllowed?.inst.id || '');
  const [handoverTime, setHandoverTime] = useState(defaultTime);
  const [note, setNote] = useState('');

  const selectedEntry = evaluatedInstructors.find((e) => e.inst.id === selectedInstructorId);
  const canConfirm = Boolean(
    !mixedLocations && selectedEntry && selectedEntry.eligibility.allowed,
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm || !selectedEntry) return;
    onConfirm(selectedEntry.inst, handoverTime, note.trim());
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Selected Children & Required Location Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
              <span>
                {t.selectedCount} ({childrenToTransfer.length})
              </span>
              {primaryProject && !mixedLocations && (
                <span className="font-extrabold text-[#EA580C] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {primaryProject.name} ({primaryProject.location})
                </span>
              )}
            </div>
            <div className="text-sm font-bold text-[#0B1B2B] leading-relaxed">
              {childrenToTransfer.map((c) => c.fullName).join(' · ')}
            </div>
          </div>

          {mixedLocations && (
            <div className="rounded-xl bg-red-50 border border-red-300 p-3 text-xs font-bold text-red-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>
                {lang === 'sl'
                  ? `Izbrani otroci so na različnih lokacijah (${distinctLocations.join(', ')}). Otrok z različnih lokacij ni mogoče hkrati dodeliti istemu učitelju.`
                  : `Selected children belong to different locations (${distinctLocations.join(', ')}). Assign each location separately.`}
              </span>
            </div>
          )}

          {/* Target Instructor Large Tap List (Strictly Location-Validated) */}
          <div>
            <label className="block text-sm font-bold text-[#0B1B2B] mb-2">
              {t.selectTargetInstructor}
              {primaryProject && !mixedLocations && (
                <span className="ml-1.5 text-xs font-semibold text-slate-500">
                  ({lang === 'sl' ? 'dovoljena lokacija:' : 'required location:'}{' '}
                  {primaryProject.location})
                </span>
              )}
            </label>
            <div className="space-y-2">
              {evaluatedInstructors.map(({ inst, eligibility }) => {
                const selected = inst.id === selectedInstructorId && eligibility.allowed;
                const disabled = !eligibility.allowed || mixedLocations;

                return (
                  <button
                    key={inst.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedInstructorId(inst.id)}
                    className={`w-full min-h-[56px] px-3.5 py-2.5 rounded-xl border-2 text-left flex items-center justify-between gap-3 transition ${
                      disabled
                        ? 'border-slate-200 bg-slate-50/80 text-slate-400 cursor-not-allowed opacity-75'
                        : selected
                          ? 'border-[#EA580C] bg-orange-50/70 text-[#0B1B2B]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span
                          className={`font-bold text-sm sm:text-base truncate ${
                            disabled ? 'text-slate-500' : 'text-[#0B1B2B]'
                          }`}
                        >
                          {inst.fullName}
                        </span>
                        {inst.groupLevel && (
                          <span
                            className={`text-xs font-extrabold ${
                              disabled ? 'text-slate-400' : 'text-[#EA580C]'
                            }`}
                          >
                            · {translateSkillLevel(inst.groupLevel, lang)}
                            {inst.groupName ? ` (${inst.groupName})` : ''}
                          </span>
                        )}
                      </div>

                      {disabled ? (
                        <div className="text-[11px] font-bold text-red-700 flex items-center gap-1 mt-0.5">
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>{lang === 'sl' ? eligibility.reasonSl : eligibility.reasonEn}</span>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                          <span className="font-semibold text-[#15803D]">
                            {lang === 'sl' ? eligibility.reasonSl : eligibility.reasonEn}
                          </span>
                          <span>·</span>
                          <span>{inst.currentSlope}</span>
                        </div>
                      )}
                    </div>
                    {selected && <UserCheck className="w-5 h-5 text-[#EA580C] shrink-0" />}
                    {disabled && <Lock className="w-4 h-4 text-red-400 shrink-0" />}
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
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white font-mono tabular-nums text-base font-bold text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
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
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold text-left transition ${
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
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={!canConfirm}
              className="min-h-[50px] rounded-xl bg-[#EA580C] text-white text-sm font-bold hover:bg-[#C2410C] active:scale-[0.98] transition disabled:opacity-40"
            >
              {t.confirmHandover}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
