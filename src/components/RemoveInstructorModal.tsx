import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Trash2,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import type {
  ChildRecord,
  InstructorProjectAssignment,
  Language,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import { checkGroupSwapEligibility, getInstructorSchedule } from '../utils/projectRules';

interface RemoveInstructorModalProps {
  instructor: UserAccount;
  instructors: UserAccount[];
  childrenList: ChildRecord[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  lang: Language;
  onClose: () => void;
  onConfirmRemove: (
    instructor: UserAccount,
    transferToInstructorId: string | null,
    unassignOnSnowStatus?: 'Predan staršem' | 'Prijavljen',
  ) => void;
}

export const RemoveInstructorModal: React.FC<RemoveInstructorModalProps> = ({
  instructor,
  instructors,
  childrenList,
  projects,
  assignments,
  lang,
  onClose,
  onConfirmRemove,
}) => {
  const assignedChildren = useMemo(
    () => childrenList.filter((c) => c.currentInstructorId === instructor.id),
    [childrenList, instructor.id],
  );

  const onSnowChildren = useMemo(
    () => assignedChildren.filter((c) => c.status === 'Na snegu'),
    [assignedChildren],
  );

  const schedule = useMemo(
    () => getInstructorSchedule(instructor.id, projects, assignments),
    [instructor.id, projects, assignments],
  );

  // Evaluate which active instructors can cleanly receive ALL of this instructor's groups without location conflicts
  const replacementOptions = useMemo(() => {
    const others = instructors.filter(
      (u) => u.role === 'UCITELJ' && u.active && u.id !== instructor.id,
    );

    return others.map((candidate) => {
      let blockedReasonSl = '';
      let blockedReasonEn = '';
      let allowed = true;

      for (const entry of schedule) {
        const res = checkGroupSwapEligibility(
          candidate,
          entry.project,
          entry.dates,
          assignments,
          projects,
        );
        if (!res.allowed) {
          allowed = false;
          blockedReasonSl = res.labelSl;
          blockedReasonEn = res.labelEn;
          break;
        }
      }

      return {
        candidate,
        allowed,
        reasonSl: allowed
          ? candidate.groupName || candidate.currentSlope
          : blockedReasonSl,
        reasonEn: allowed
          ? candidate.groupName || candidate.currentSlope
          : blockedReasonEn,
      };
    });
  }, [instructors, instructor.id, schedule, assignments, projects]);

  const firstAllowed = replacementOptions.find((o) => o.allowed);
  const [childAction, setChildAction] = useState<'transfer' | 'unassign'>(
    assignedChildren.length > 0 && firstAllowed ? 'transfer' : 'unassign',
  );
  const [targetInstructorId, setTargetInstructorId] = useState<string>(
    firstAllowed?.candidate.id || '',
  );
  const [unassignOnSnowStatus, setUnassignOnSnowStatus] = useState<'Predan staršem' | 'Prijavljen'>(
    'Predan staršem',
  );
  const [confirmOffSnow, setConfirmOffSnow] = useState(false);

  const canConfirm =
    assignedChildren.length === 0 ||
    (childAction === 'unassign' && (onSnowChildren.length === 0 || confirmOffSnow)) ||
    (childAction === 'transfer' &&
      Boolean(targetInstructorId) &&
      replacementOptions.some(
        (o) => o.candidate.id === targetInstructorId && o.allowed,
      ));

  const handleConfirm = () => {
    if (!canConfirm) return;
    const transferTo =
      assignedChildren.length > 0 && childAction === 'transfer'
        ? targetInstructorId
        : null;
    onConfirmRemove(
      instructor,
      transferTo,
      transferTo === null && onSnowChildren.length > 0 ? unassignOnSnowStatus : undefined,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1B2B]/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'sl' ? 'Odstrani učitelja' : 'Remove Instructor'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-red-200 bg-red-50/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <UserMinus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-red-950 truncate">
                {lang === 'sl' ? 'Odstrani učitelja' : 'Remove Instructor'}
              </h2>
              <p className="text-xs text-red-800 truncate">{instructor.fullName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white border border-red-200 hover:bg-red-50 flex items-center justify-center text-red-700 shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-sm text-[#0B1B2B]">
                {instructor.fullName}
              </span>
              {instructor.groupLevel && (
                <span className="font-semibold text-slate-600">
                  {translateSkillLevel(instructor.groupLevel, lang)}
                </span>
              )}
            </div>
            <div className="text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
              <span>
                {lang === 'sl' ? 'Skupina:' : 'Group:'}{' '}
                <strong className="text-[#0B1B2B]">{instructor.groupName || '—'}</strong>
              </span>
              <span>
                {lang === 'sl' ? 'Dodeljeni otroci:' : 'Assigned children:'}{' '}
                <strong className="text-[#0B1B2B]">{assignedChildren.length}</strong>
              </span>
              {onSnowChildren.length > 0 && (
                <span className="text-red-700 font-extrabold">
                  {lang === 'sl' ? 'Trenutno na snegu:' : 'Currently on snow:'}{' '}
                  {onSnowChildren.length}
                </span>
              )}
              <span>
                {lang === 'sl' ? 'Aktivni projekti:' : 'Active projects:'}{' '}
                <strong className="text-[#0B1B2B]">{schedule.length}</strong>
              </span>
            </div>
            {schedule.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {schedule.map((entry) => (
                  <span
                    key={entry.assignmentId}
                    className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                  >
                    <span>{entry.project.location}</span>
                    <span className="font-mono text-slate-500">({entry.compactDates})</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {lang === 'sl'
                ? 'Učitelj bo deaktiviran (prijava s PIN/geslom bo onemogočena, razpored bo pobrisan). Zgodovina dogodkov in obračun preteklih ur se ohranita.'
                : 'Instructor will be deactivated (PIN/password login disabled, active schedule cleared). Audit history and past teaching logs are preserved.'}
            </span>
          </div>

          {assignedChildren.length > 0 ? (
            <div className="space-y-3">
              <div className="text-xs font-extrabold text-[#0B1B2B] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#EA580C]" />
                <span>
                  {lang === 'sl'
                    ? `Kaj naj se zgodi s ${assignedChildren.length} dodeljenimi otroki?`
                    : `What should happen to the ${assignedChildren.length} assigned children?`}
                </span>
              </div>

              {/* Option 1: Transfer */}
              <div
                onClick={() => setChildAction('transfer')}
                className={`rounded-xl border-2 p-3.5 cursor-pointer transition ${
                  childAction === 'transfer'
                    ? 'border-[#0B1B2B] bg-slate-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="removeChildAction"
                    checked={childAction === 'transfer'}
                    onChange={() => setChildAction('transfer')}
                    className="w-4 h-4 accent-[#0B1B2B]"
                  />
                  <span className="text-sm font-bold text-[#0B1B2B]">
                    {lang === 'sl'
                      ? 'Prenesi otroke k drugemu učitelju'
                      : 'Transfer children to another instructor'}
                  </span>
                </div>

                {childAction === 'transfer' && (
                  <div className="mt-3 space-y-1.5 pl-6">
                    {replacementOptions.map((opt) => {
                      const selected = targetInstructorId === opt.candidate.id;
                      return (
                        <button
                          key={opt.candidate.id}
                          type="button"
                          disabled={!opt.allowed}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTargetInstructorId(opt.candidate.id);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition ${
                            !opt.allowed
                              ? 'bg-red-50/50 border-red-200 text-red-800 opacity-75 cursor-not-allowed'
                              : selected
                                ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-bold'
                                : 'bg-white border-slate-200 hover:border-slate-400 text-[#0B1B2B]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">{opt.candidate.fullName}</div>
                            <div className="text-[11px] opacity-80 truncate">
                              {lang === 'sl' ? opt.reasonSl : opt.reasonEn}
                            </div>
                          </div>
                          {!opt.allowed ? (
                            <Lock className="w-3.5 h-3.5 text-red-600 shrink-0" />
                          ) : selected ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                    {replacementOptions.every((o) => !o.allowed) && (
                      <p className="text-[11px] text-red-700 font-semibold">
                        {lang === 'sl'
                          ? 'Noben drug učitelj ni prost za vse termine — izberi premik v nerazporejene spodaj.'
                          : 'No other instructor is conflict-free for all dates — choose Unassigned below.'}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Option 2: Unassign (with mandatory On-Snow safety guard) */}
              <div
                onClick={() => setChildAction('unassign')}
                className={`rounded-xl border-2 p-3.5 cursor-pointer transition ${
                  childAction === 'unassign'
                    ? 'border-[#EA580C] bg-orange-50/50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="removeChildAction"
                    checked={childAction === 'unassign'}
                    onChange={() => setChildAction('unassign')}
                    className="w-4 h-4 accent-[#EA580C]"
                  />
                  <span className="text-sm font-bold text-[#0B1B2B]">
                    {lang === 'sl'
                      ? 'Premakni otroke med nerazporejene'
                      : 'Move children to Unassigned pool'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 pl-6">
                  {lang === 'sl'
                    ? 'Otroci ostanejo v istem projektu in jih lahko kasneje razporediš po skupinah.'
                    : 'Children stay in their project and can be reassigned to groups later.'}
                </p>

                {childAction === 'unassign' && onSnowChildren.length > 0 && (
                  <div
                    className="mt-3 ml-6 rounded-xl bg-red-50 border border-red-300 p-3 space-y-2.5 text-xs text-red-950"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start gap-2 font-extrabold text-red-900">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>
                        {lang === 'sl'
                          ? `Varnostna zaščita: ${onSnowChildren.length} ${onSnowChildren.length === 1 ? 'otrok je trenutno NA SNEGU' : 'otroci so trenutno NA SNEGU'}!`
                          : `Safety guard: ${onSnowChildren.length} ${onSnowChildren.length === 1 ? 'child is' : 'children are'} currently ON SNOW!`}
                      </span>
                    </div>
                    <p className="text-[11px] text-red-900 leading-relaxed">
                      {lang === 'sl'
                        ? `Otrok ne sme ostati v statusu "Na snegu" brez odgovornega učitelja (${onSnowChildren.map((c) => c.fullName).join(', ')}). Prenesite jih k drugemu učitelju zgoraj ali potrdite umik s snega:`
                        : `No child may stay "On Snow" without an assigned instructor (${onSnowChildren.map((c) => c.fullName).join(', ')}). Reassign them above or confirm moving them off snow:`}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setUnassignOnSnowStatus('Predan staršem')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                          unassignOnSnowStatus === 'Predan staršem'
                            ? 'bg-red-700 border-red-700 text-white'
                            : 'bg-white border-red-200 text-red-900 hover:bg-red-100'
                        }`}
                      >
                        {lang === 'sl' ? 'Status: Predan staršem' : 'Status: Handed to Parents'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setUnassignOnSnowStatus('Prijavljen')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                          unassignOnSnowStatus === 'Prijavljen'
                            ? 'bg-red-700 border-red-700 text-white'
                            : 'bg-white border-red-200 text-red-900 hover:bg-red-100'
                        }`}
                      >
                        {lang === 'sl' ? 'Status: Prijavljen (baza)' : 'Status: Registered (base)'}
                      </button>
                    </div>

                    <label className="flex items-start gap-2 cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        checked={confirmOffSnow}
                        onChange={(e) => setConfirmOffSnow(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-red-600 shrink-0"
                      />
                      <span className="font-bold text-red-950">
                        {lang === 'sl'
                          ? `Potrjujem, da se teh ${onSnowChildren.length} otrok umakne s snega (${unassignOnSnowStatus === 'Predan staršem' ? 'Predan staršem' : 'Prijavljen'}) in zabeleži v zgodovino.`
                          : `I confirm moving these ${onSnowChildren.length} student(s) off snow (${unassignOnSnowStatus === 'Predan staršem' ? 'Handed to Parents' : 'Registered'}) and logging the event.`}
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
              {lang === 'sl'
                ? 'Učitelj trenutno nima dodeljenih otrok — odstranitev ne vpliva na aktivne skupine.'
                : 'Instructor currently has 0 assigned children — removal does not affect active groups.'}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-end gap-2 shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            {lang === 'sl' ? 'Prekliči' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="min-h-[42px] px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-sm font-extrabold inline-flex items-center gap-1.5 transition"
          >
            <Trash2 className="w-4 h-4" />
            <span>{lang === 'sl' ? 'Odstrani učitelja' : 'Remove Instructor'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
