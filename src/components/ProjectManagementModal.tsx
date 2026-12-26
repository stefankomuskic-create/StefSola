import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  FolderKanban,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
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
import {
  enumerateDatesInRange,
  formatCompactDatesList,
  formatDateDDMM,
  formatDateRangeDDMM,
} from '../utils/dateFormat';
import { findInstructorLocationConflicts } from '../utils/projectRules';

interface ProjectManagementModalProps {
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  instructors: UserAccount[];
  childrenList: ChildRecord[];
  lang: Language;
  initialProjectId?: string;
  onClose: () => void;
  onCreateProject: (project: Omit<SkiProject, 'id'>) => void;
  onUpdateProject: (project: SkiProject) => void;
  onDeleteProject: (projectId: string) => void;
  onSaveInstructorProjectDates: (
    instructorId: string,
    project: SkiProject,
    dates: string[],
  ) => void;
}

const RESORT_SUGGESTIONS = [
  'Kranjska Gora',
  'Golte',
  'Krvavec',
  'Rogla',
  'Vogel',
  'Mariborsko Pohorje',
  'Cerkno',
  'Kope',
];

export const ProjectManagementModal: React.FC<ProjectManagementModalProps> = ({
  projects,
  assignments,
  instructors,
  childrenList,
  lang,
  initialProjectId,
  onClose,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onSaveInstructorProjectDates,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjectId && initialProjectId !== 'ALL'
      ? initialProjectId
      : projects[0]?.id || '',
  );
  const [showNewForm, setShowNewForm] = useState(false);

  // New project form state
  const [newName, setNewName] = useState('');
  const [newLocation, setNewLocation] = useState('Krvavec');
  const [newStart, setNewStart] = useState('2026-12-06');
  const [newEnd, setNewEnd] = useState('2026-12-10');
  const [newNotes, setNewNotes] = useState('');

  // Edit / Delete existing project state
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [conflictAlert, setConflictAlert] = useState<string | null>(null);

  const activeInstructors = useMemo(
    () => instructors.filter((u) => u.active && u.role === 'UCITELJ'),
    [instructors],
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId],
  );

  const projectDates = useMemo(() => {
    if (!selectedProject) return [];
    return enumerateDatesInRange(selectedProject.startDate, selectedProject.endDate);
  }, [selectedProject]);

  const overlappingProjects = useMemo(() => {
    if (!selectedProject) return [];
    return projects.filter(
      (p) =>
        p.id !== selectedProject.id &&
        p.startDate <= selectedProject.endDate &&
        p.endDate >= selectedProject.startDate,
    );
  }, [projects, selectedProject]);

  const getAssignedDates = (instructorId: string, projectId: string): string[] => {
    const found = assignments.find(
      (a) => a.instructorId === instructorId && a.projectId === projectId,
    );
    return found ? found.dates : [];
  };

  const handleToggleDay = (instructor: UserAccount, dateIso: string) => {
    if (!selectedProject) return;
    setConflictAlert(null);
    const currentDates = getAssignedDates(instructor.id, selectedProject.id);
    const isAlreadyAssigned = currentDates.includes(dateIso);

    if (isAlreadyAssigned) {
      const next = currentDates.filter((d) => d !== dateIso);
      onSaveInstructorProjectDates(instructor.id, selectedProject, next);
      return;
    }

    // Strict check: block if instructor works at another location on dateIso
    const conflicts = findInstructorLocationConflicts(
      instructor.id,
      selectedProject,
      [dateIso],
      assignments,
      projects,
    );
    if (conflicts.length > 0) {
      const c = conflicts[0];
      setConflictAlert(
        lang === 'sl'
          ? `Blokirano: ${instructor.fullName} je ${formatDateDDMM(c.date, lang)} že dodeljen/a na lokacijo ${c.location} (${c.projectName}). Učitelj ne more delati na dveh lokacijah hkrati.`
          : `Blocked: ${instructor.fullName} is already assigned to ${c.location} (${c.projectName}) on ${formatDateDDMM(c.date, lang)}. Instructors cannot work at two locations simultaneously.`,
      );
      return;
    }

    const next = [...currentDates, dateIso].sort();
    onSaveInstructorProjectDates(instructor.id, selectedProject, next);
  };

  const handleAssignAllFreeDays = (instructor: UserAccount) => {
    if (!selectedProject) return;
    setConflictAlert(null);
    const conflicts = findInstructorLocationConflicts(
      instructor.id,
      selectedProject,
      projectDates,
      assignments,
      projects,
    );
    const blockedSet = new Set(conflicts.map((c) => c.date));
    const freeDates = projectDates.filter((d) => !blockedSet.has(d));

    if (freeDates.length === 0) {
      setConflictAlert(
        lang === 'sl'
          ? `${instructor.fullName} nima prostih dni v terminu ${formatDateRangeDDMM(selectedProject.startDate, selectedProject.endDate, lang)} — vse dni je že na drugi lokaciji.`
          : `${instructor.fullName} has no free days in ${formatDateRangeDDMM(selectedProject.startDate, selectedProject.endDate, lang)} — already booked at another location.`,
      );
      return;
    }

    onSaveInstructorProjectDates(instructor.id, selectedProject, freeDates);
  };

  const handleClearInstructorFromProject = (instructor: UserAccount) => {
    if (!selectedProject) return;
    setConflictAlert(null);
    onSaveInstructorProjectDates(instructor.id, selectedProject, []);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newLocation.trim()) return;
    const safeEnd = newEnd < newStart ? newStart : newEnd;
    onCreateProject({
      name: newName.trim(),
      location: newLocation.trim(),
      startDate: newStart,
      endDate: safeEnd,
      notes: newNotes.trim(),
    });
    setNewName('');
    setNewNotes('');
    setShowNewForm(false);
  };

  const handleStartEdit = (proj: SkiProject) => {
    setEditingProjectId(proj.id);
    setEditName(proj.name);
    setEditLocation(proj.location);
    setEditStart(proj.startDate);
    setEditEnd(proj.endDate);
    setEditNotes(proj.notes || '');
    setConfirmDeleteId(null);
    setConflictAlert(null);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !editName.trim() || !editLocation.trim()) return;
    const safeEnd = editEnd < editStart ? editStart : editEnd;
    onUpdateProject({
      ...selectedProject,
      name: editName.trim(),
      location: editLocation.trim(),
      startDate: editStart,
      endDate: safeEnd,
      notes: editNotes.trim(),
    });
    setEditingProjectId(null);
  };

  const handleConfirmDelete = (projectId: string) => {
    const remaining = projects.filter((p) => p.id !== projectId);
    if (remaining.length === 0) return;
    onDeleteProject(projectId);
    setConfirmDeleteId(null);
    setEditingProjectId(null);
    setSelectedProjectId(remaining[0].id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]"
    >
      <div className="w-full sm:max-w-4xl max-h-[93vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-[#EA580C] shrink-0" />
              <span>
                {lang === 'sl'
                  ? 'Projekti, lokacije in razpored učiteljev'
                  : 'Projects, Locations & Instructor Allocation'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'sl'
                ? 'Datumi projektov se lahko prekrivajo, sistem pa samodejno prepreči, da bi bil učitelj dodeljen na dve lokaciji na isti dan.'
                : 'Project dates can overlap, while the system blocks assigning any instructor to two locations on the same day.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Project Tabs + Add Project Button */}
          <div className="flex flex-wrap items-center gap-2">
            {projects.map((proj) => {
              const active = selectedProject?.id === proj.id && !showNewForm;
              const instCount = assignments.filter(
                (a) => a.projectId === proj.id && a.dates.length > 0,
              ).length;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(proj.id);
                    setShowNewForm(false);
                    setEditingProjectId(null);
                    setConfirmDeleteId(null);
                    setConflictAlert(null);
                  }}
                  className={`min-h-[46px] px-3.5 py-2 rounded-xl border text-left transition ${
                    active
                      ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                      : 'bg-slate-50 border-slate-200 text-[#0B1B2B] hover:border-slate-400'
                  }`}
                >
                  <div className="text-xs font-extrabold leading-tight">{proj.name}</div>
                  <div
                    className={`text-[11px] font-mono tabular-nums mt-0.5 flex items-center gap-1.5 ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    <span>{proj.location}</span>
                    <span>·</span>
                    <span>{formatDateRangeDDMM(proj.startDate, proj.endDate, lang)}</span>
                    <span>·</span>
                    <span>
                      {instCount} {lang === 'sl' ? 'uč.' : 'instr.'}
                    </span>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setShowNewForm((v) => !v);
                setEditingProjectId(null);
                setConfirmDeleteId(null);
                setConflictAlert(null);
              }}
              className={`min-h-[46px] px-3.5 rounded-xl border-2 border-dashed text-xs font-extrabold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                showNewForm
                  ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                  : 'border-slate-300 text-slate-600 hover:border-[#EA580C] hover:text-[#EA580C]'
              }`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{lang === 'sl' ? 'Nov projekt' : 'New Project'}</span>
            </button>
          </div>

          {/* Create New Project Form */}
          {showNewForm && (
            <form
              onSubmit={handleCreateSubmit}
              className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3"
            >
              <div className="text-sm font-extrabold text-[#0B1B2B]">
                {lang === 'sl' ? 'Ustvari nov projekt / lokacijo' : 'Create New Project / Location'}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Ime projekta' : 'Project name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={
                      lang === 'sl'
                        ? 'npr. Šola Rogla, Zimovanje marec...'
                        : 'e.g. Rogla Camp, March Holiday...'
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Lokacija smučišča' : 'Resort location'}
                  </label>
                  <input
                    type="text"
                    required
                    list="resort-suggestions-list"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="Krvavec, Golte, Kranjska Gora..."
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B]"
                  />
                  <datalist id="resort-suggestions-list">
                    {RESORT_SUGGESTIONS.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Začetek' : 'Start'} ({formatDateDDMM(newStart, lang)})
                  </label>
                  <input
                    type="date"
                    required
                    value={newStart}
                    onChange={(e) => {
                      setNewStart(e.target.value);
                      if (newEnd < e.target.value) setNewEnd(e.target.value);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white font-mono text-xs text-[#0B1B2B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Konec' : 'End'} ({formatDateDDMM(newEnd, lang)})
                  </label>
                  <input
                    type="date"
                    required
                    min={newStart}
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white font-mono text-xs text-[#0B1B2B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'sl' ? 'Opomba (opcijsko)' : 'Note (optional)'}
                </label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs text-[#0B1B2B]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                >
                  {lang === 'sl' ? 'Prekliči' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-[#EA580C] text-white text-xs font-extrabold hover:bg-[#C2410C]"
                >
                  {lang === 'sl' ? 'Ustvari projekt' : 'Create Project'}
                </button>
              </div>
            </form>
          )}

          {/* Conflict Alert Banner */}
          {conflictAlert && (
            <div className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs font-bold text-red-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{conflictAlert}</span>
            </div>
          )}

          {/* Selected Project Instructor Day-by-Day Allocation */}
          {selectedProject && !showNewForm && (
            <div className="space-y-4">
              {editingProjectId === selectedProject.id ? (
                <form
                  onSubmit={handleEditSubmit}
                  className="rounded-2xl bg-orange-50/50 border border-orange-200 p-4 space-y-3"
                >
                  <div className="text-sm font-extrabold text-[#0B1B2B]">
                    {lang === 'sl' ? 'Uredi projekt / lokacijo' : 'Edit Project / Location'}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {lang === 'sl' ? 'Ime projekta' : 'Project name'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {lang === 'sl' ? 'Lokacija smučišča' : 'Resort location'}
                      </label>
                      <input
                        type="text"
                        required
                        list="resort-suggestions-edit-list"
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B]"
                      />
                      <datalist id="resort-suggestions-edit-list">
                        {RESORT_SUGGESTIONS.map((r) => (
                          <option key={r} value={r} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {lang === 'sl' ? 'Začetek' : 'Start'} ({formatDateDDMM(editStart, lang)})
                      </label>
                      <input
                        type="date"
                        required
                        value={editStart}
                        onChange={(e) => {
                          setEditStart(e.target.value);
                          if (editEnd < e.target.value) setEditEnd(e.target.value);
                        }}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white font-mono text-xs text-[#0B1B2B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {lang === 'sl' ? 'Konec' : 'End'} ({formatDateDDMM(editEnd, lang)})
                      </label>
                      <input
                        type="date"
                        required
                        min={editStart}
                        value={editEnd}
                        onChange={(e) => setEditEnd(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white font-mono text-xs text-[#0B1B2B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'sl' ? 'Opomba (opcijsko)' : 'Note (optional)'}
                    </label>
                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs text-[#0B1B2B]"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingProjectId(null)}
                      className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                    >
                      {lang === 'sl' ? 'Prekliči' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-4 rounded-xl bg-[#EA580C] text-white text-xs font-extrabold hover:bg-[#C2410C]"
                    >
                      {lang === 'sl' ? 'Shrani spremembe' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-extrabold text-[#0B1B2B]">
                          {selectedProject.name}
                        </span>
                        <span className="text-xs font-extrabold text-[#EA580C] inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {selectedProject.location}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-600 inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateRangeDDMM(selectedProject.startDate, selectedProject.endDate, lang)}
                        </span>
                      </div>
                      {selectedProject.notes && (
                        <div className="mt-1 text-xs text-slate-600">{selectedProject.notes}</div>
                      )}
                      {overlappingProjects.length > 0 && (
                        <div className="mt-1 text-[11px] font-semibold text-amber-800">
                          {lang === 'sl'
                            ? `Prekrivanje datumov z: ${overlappingProjects.map((p) => `${p.name} (${p.location})`).join(', ')} — zasedeni dnevi učiteljev so zaklenjeni.`
                            : `Overlaps in dates with: ${overlappingProjects.map((p) => `${p.name} (${p.location})`).join(', ')} — busy instructor days are locked.`}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(selectedProject)}
                        className="min-h-[38px] px-3 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-100 whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{lang === 'sl' ? 'Uredi' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={projects.length <= 1}
                        onClick={() =>
                          setConfirmDeleteId(
                            confirmDeleteId === selectedProject.id ? null : selectedProject.id,
                          )
                        }
                        title={
                          projects.length <= 1
                            ? lang === 'sl'
                              ? 'Vsaj en projekt mora ostati aktiven.'
                              : 'At least one project must remain active.'
                            : undefined
                        }
                        className="min-h-[38px] px-3 rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-red-50 disabled:opacity-40 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{lang === 'sl' ? 'Izbriši' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>

                  {confirmDeleteId === selectedProject.id && projects.length > 1 && (() => {
                    const affectedChildren = childrenList.filter(
                      (c) => c.projectId === selectedProject.id,
                    ).length;
                    const fallbackProject = projects.find((p) => p.id !== selectedProject.id);
                    return (
                      <div className="rounded-xl bg-red-50 border border-red-300 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-red-950 space-y-0.5">
                          <div className="font-extrabold">
                            {lang === 'sl'
                              ? `Potrdi izbris projekta "${selectedProject.name}"?`
                              : `Confirm deleting project "${selectedProject.name}"?`}
                          </div>
                          <div className="text-red-900">
                            {affectedChildren > 0 && fallbackProject
                              ? lang === 'sl'
                                ? `${affectedChildren} otrok bo samodejno prestavljenih v projekt "${fallbackProject.name}". Razpored učiteljev za ta projekt bo odstranjen.`
                                : `${affectedChildren} children will be moved to "${fallbackProject.name}". Instructor day assignments for this project will be removed.`
                              : lang === 'sl'
                                ? 'Projekt in pripadajoči razpored učiteljev bosta odstranjena.'
                                : 'This project and its instructor day assignments will be removed.'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700"
                          >
                            {lang === 'sl' ? 'Prekliči' : 'Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(selectedProject.id)}
                            className="min-h-[38px] px-3.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-extrabold whitespace-nowrap"
                          >
                            {lang === 'sl' ? 'Izbriši projekt' : 'Delete Project'}
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#EA580C]" />
                  <span>
                    {lang === 'sl'
                      ? `Dodeljevanje učiteljev na lokacijo ${selectedProject.location} (kliknite posamezne dni):`
                      : `Assign instructors to ${selectedProject.location} (tap individual days):`}
                  </span>
                </div>

                {activeInstructors.map((inst) => {
                  const assignedHere = getAssignedDates(inst.id, selectedProject.id);
                  const allConflicts = findInstructorLocationConflicts(
                    inst.id,
                    selectedProject,
                    projectDates,
                    assignments,
                    projects,
                  );
                  const conflictByDate = new Map(allConflicts.map((c) => [c.date, c]));
                  const freeCount = projectDates.length - conflictByDate.size;

                  return (
                    <div
                      key={inst.id}
                      className={`rounded-xl border p-3 space-y-2.5 ${
                        assignedHere.length > 0
                          ? 'bg-white border-emerald-300'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-[#0B1B2B]">
                              {inst.fullName}
                            </span>
                            {inst.groupLevel && (
                              <span className="text-xs font-bold text-[#EA580C]">
                                {translateSkillLevel(inst.groupLevel, lang)} · {inst.groupName}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {assignedHere.length > 0 ? (
                              <span className="font-bold text-[#15803D]">
                                {lang === 'sl' ? 'Dodeljen tukaj:' : 'Assigned here:'}{' '}
                                <span className="font-mono">{formatCompactDatesList(assignedHere, lang)}</span>
                              </span>
                            ) : (
                              <span>
                                {lang === 'sl'
                                  ? 'Ni dodeljen na ta projekt'
                                  : 'Not assigned to this project'}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {freeCount > 0 && assignedHere.length < freeCount && (
                            <button
                              type="button"
                              onClick={() => handleAssignAllFreeDays(inst)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-emerald-50 border border-emerald-300 text-[#15803D] text-[11px] font-extrabold hover:bg-emerald-100 whitespace-nowrap"
                            >
                              {lang === 'sl'
                                ? `Vsi prosti dni (${freeCount})`
                                : `All free days (${freeCount})`}
                            </button>
                          )}
                          {assignedHere.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleClearInstructorFromProject(inst)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold hover:bg-slate-200 whitespace-nowrap"
                            >
                              {lang === 'sl' ? 'Odstrani' : 'Clear'}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Day-by-Day Toggle Buttons with Hard Conflict Locking */}
                      <div className="flex flex-wrap gap-1.5">
                        {projectDates.map((d) => {
                          const isHere = assignedHere.includes(d);
                          const conflict = conflictByDate.get(d);

                          if (conflict) {
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() => handleToggleDay(inst, d)}
                                title={`${conflict.location} (${conflict.projectName})`}
                                className="min-h-[38px] px-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] font-mono font-bold inline-flex items-center gap-1 cursor-not-allowed opacity-85"
                              >
                                <Lock className="w-3 h-3 shrink-0" />
                                <span>{formatDateDDMM(d, lang)}</span>
                                <span className="font-sans text-[10px] font-semibold">
                                  ({conflict.location})
                                </span>
                              </button>
                            );
                          }

                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => handleToggleDay(inst, d)}
                              className={`min-h-[38px] px-2.5 rounded-lg border text-[11px] font-mono font-extrabold inline-flex items-center gap-1 transition ${
                                isHere
                                  ? 'bg-[#15803D] border-[#15803D] text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#EA580C]'
                              }`}
                            >
                              {isHere && <Check className="w-3 h-3 stroke-[3]" />}
                              <span>{formatDateDDMM(d, lang)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
