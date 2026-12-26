import React, { useMemo, useState } from 'react';
import { Check, MapPin, Search, UserPlus, X } from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import type {
  ChildRecord,
  InstructorProjectAssignment,
  Language,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import { formatDateRangeDDMM } from '../utils/dateFormat';
import { checkChildInstructorEligibility } from '../utils/projectRules';

interface AcceptChildModalProps {
  currentUser: UserAccount;
  allChildren: ChildRecord[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  lang: Language;
  onClose: () => void;
  onConfirmAccept: (childrenToAccept: ChildRecord[], note: string) => void;
}

export const AcceptChildModal: React.FC<AcceptChildModalProps> = ({
  currentUser,
  allChildren,
  projects,
  assignments,
  lang,
  onClose,
  onConfirmAccept,
}) => {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [note, setNote] = useState('');

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  // Only children NOT currently with currentUser, strictly filtered to children on a location where currentUser is assigned!
  const { eligibleChildren, blockedCount } = useMemo(() => {
    const eligible: { child: ChildRecord; projectName: string; location: string }[] = [];
    let blocked = 0;

    for (const c of allChildren) {
      if (c.currentInstructorId === currentUser.id) continue;
      const check = checkChildInstructorEligibility(c, currentUser, projects, assignments);
      if (check.allowed) {
        const proj = projectMap.get(c.projectId);
        eligible.push({
          child: c,
          projectName: proj?.name || '',
          location: proj?.location || '',
        });
      } else {
        blocked += 1;
      }
    }

    // Sort unassigned first, then by name
    eligible.sort((a, b) => {
      const aUn = a.child.currentInstructorId ? 1 : 0;
      const bUn = b.child.currentInstructorId ? 1 : 0;
      if (aUn !== bUn) return aUn - bUn;
      return a.child.fullName.localeCompare(b.child.fullName);
    });

    return { eligibleChildren: eligible, blockedCount: blocked };
  }, [allChildren, currentUser, projects, assignments, projectMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return eligibleChildren;
    return eligibleChildren.filter(
      ({ child, projectName }) =>
        child.fullName.toLowerCase().includes(q) ||
        child.currentInstructorName.toLowerCase().includes(q) ||
        child.skillLevel.toLowerCase().includes(q) ||
        projectName.toLowerCase().includes(q),
    );
  }, [eligibleChildren, search]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleConfirm = () => {
    const chosen = eligibleChildren
      .filter(({ child }) => selectedIds.includes(child.id))
      .map(({ child }) => child);
    if (chosen.length === 0) return;
    onConfirmAccept(
      chosen,
      note.trim() ||
        (lang === 'sl'
          ? `Sprejem otroka v skupino ${currentUser.groupName || currentUser.fullName}`
          : `Accepted into ${currentUser.groupName || currentUser.fullName}`),
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#15803D] shrink-0" />
              <span>{lang === 'sl' ? 'Sprejmi otroka v svojo skupino' : 'Accept Child into Group'}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'sl'
                ? 'Prikazani so samo otroci na tvoji lokaciji/projektu (druge lokacije so zaklenjene).'
                : 'Showing only students at your assigned location/project (other locations locked).'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'sl' ? 'Išči otroka ali učitelja...' : 'Search child or instructor...'
              }
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-300 bg-slate-50 text-xs sm:text-sm text-[#0B1B2B]"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center text-xs font-semibold text-slate-500">
              {lang === 'sl'
                ? 'Na tvoji lokaciji trenutno ni drugih otrok za prevzem.'
                : 'No other children available to accept at your location.'}
            </div>
          ) : (
            <div className="space-y-1.5">
              {filtered.map(({ child, projectName, location }) => {
                const selected = selectedIds.includes(child.id);
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => toggleId(child.id)}
                    className={`w-full px-3 py-2.5 rounded-xl border-2 text-left flex items-center gap-2.5 transition ${
                      selected
                        ? 'border-[#15803D] bg-emerald-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-[#15803D] border-[#15803D] text-white'
                          : 'bg-slate-50 border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-sm font-extrabold text-[#0B1B2B]">
                          {child.fullName}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {child.age}{lang === 'sl' ? 'l' : 'y'}
                        </span>
                        <span className="text-[11px] font-bold text-[#EA580C]">
                          {translateSkillLevel(child.skillLevel, lang)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center flex-wrap gap-x-1.5">
                        <span className="font-semibold text-[#0B1B2B]">
                          {child.currentInstructorName ||
                            (lang === 'sl' ? 'Nerazporejen' : 'Unassigned')}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 text-[#EA580C]" />
                          {location || projectName}
                        </span>
                        <span>·</span>
                        <span className="font-mono">
                          {formatDateRangeDDMM(child.startDate, child.endDate, lang)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {blockedCount > 0 && (
            <div className="text-[11px] text-slate-500 px-1">
              {lang === 'sl'
                ? `Skritih ${blockedCount} otrok z drugih lokacij (napačna lokacija).`
                : `${blockedCount} students at other locations are hidden.`}
            </div>
          )}

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              lang === 'sl'
                ? 'Opomba sprejema (opcijsko, npr. prehod v mojo skupino)...'
                : 'Accept note (optional)...'
            }
            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs text-[#0B1B2B]"
          />
        </div>

        <div className="p-4 border-t border-slate-100 grid grid-cols-2 gap-2.5 shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-slate-700"
          >
            {lang === 'sl' ? 'Prekliči' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleConfirm}
            className="min-h-[46px] rounded-xl bg-[#15803D] text-white text-xs sm:text-sm font-extrabold hover:bg-[#166534] disabled:opacity-40"
          >
            {lang === 'sl'
              ? `Sprejmi (${selectedIds.length})`
              : `Accept (${selectedIds.length})`}
          </button>
        </div>
      </div>
    </div>
  );
};
