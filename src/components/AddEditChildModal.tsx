import React, { useMemo, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import {
  DICTIONARY,
  SCHEDULE_SLOT_PRESETS,
  SKILL_LEVELS,
  translateScheduleSlot,
  translateSkillLevel,
} from '../data/i18n';
import { estimateDefaultPriceEur, getTodayIsoDate } from '../services/offlineStore';
import type {
  ChildRecord,
  InstructorProjectAssignment,
  Language,
  ScheduleSlot,
  SkillLevel,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import {
  calculateAgeFromBirthDate,
  formatBirthDate,
  formatDateDDMM,
  formatDateRangeDDMM,
} from '../utils/dateFormat';
import { checkChildInstructorEligibility } from '../utils/projectRules';

interface AddEditChildModalProps {
  instructors: UserAccount[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  lang: Language;
  onClose: () => void;
  onSave: (child: Omit<ChildRecord, 'id' | 'checkInTime' | 'checkOutTime' | 'lastUpdated' | 'status'>) => void;
}

export const AddEditChildModal: React.FC<AddEditChildModalProps> = ({
  instructors,
  projects,
  assignments,
  lang,
  onClose,
  onSave,
}) => {
  const t = DICTIONARY[lang];
  const activeInstructors = useMemo(
    () => instructors.filter((u) => u.active && u.role === 'UCITELJ'),
    [instructors],
  );
  const defaultProject = projects[0];
  const today = defaultProject?.startDate || getTodayIsoDate();

  const [projectId, setProjectId] = useState(defaultProject?.id || 'PRJ-KG');
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('2019-04-15');
  const [age, setAge] = useState(() => String(calculateAgeFromBirthDate('2019-04-15', 7)));
  const [groupName, setGroupName] = useState('Medvedki A');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('+386');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [instructorId, setInstructorId] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('Začetnik');
  const [medicalNote, setMedicalNote] = useState('');
  const [chairliftEscort, setChairliftEscort] = useState(false);
  const [rentalEquipment, setRentalEquipment] = useState(false);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(defaultProject?.endDate || today);
  const [scheduleSlot, setScheduleSlot] = useState<ScheduleSlot>('CEL_DAN');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('15:00');
  const [paid, setPaid] = useState(true);
  const [hasSkiPass, setHasSkiPass] = useState(true);
  const [priceEur, setPriceEur] = useState('180');

  const selectedProject = projects.find((p) => p.id === projectId);

  // Location-aware instructor eligibility preview
  const evaluatedInstructors = useMemo(() => {
    const mockChild = {
      projectId,
      startDate,
      endDate: endDate < startDate ? startDate : endDate,
    } as ChildRecord;
    return activeInstructors.map((inst) => ({
      inst,
      eligibility: checkChildInstructorEligibility(mockChild, inst, projects, assignments),
    }));
  }, [activeInstructors, projectId, startDate, endDate, projects, assignments]);

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    const proj = projects.find((p) => p.id === nextProjectId);
    if (proj) {
      setStartDate(proj.startDate);
      setEndDate(proj.endDate);
    }
    setInstructorId(''); // Reset instructor so we never keep a wrong-location instructor!
  };

  const handleBirthDateChange = (val: string) => {
    setBirthDate(val);
    if (val) {
      setAge(String(calculateAgeFromBirthDate(val, Number(age) || 7)));
    }
  };

  const handleSelectSlot = (slot: ScheduleSlot) => {
    setScheduleSlot(slot);
    setStartTime(SCHEDULE_SLOT_PRESETS[slot].startTime);
    setEndTime(SCHEDULE_SLOT_PRESETS[slot].endTime);
    setPriceEur(String(estimateDefaultPriceEur(slot)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const validEntry = evaluatedInstructors.find(
      (item) => item.inst.id === instructorId && item.eligibility.allowed,
    );
    const inst = validEntry?.inst;

    onSave({
      fullName: fullName.trim(),
      age: Number(age) || 6,
      birthDate: birthDate || '2019-05-15',
      projectId,
      groupName:
        inst?.groupName || groupName.trim() || (lang === 'sl' ? 'Čaka razporeditev' : 'Unassigned'),
      parentName: parentName.trim(),
      parentPhone: parentPhone.trim(),
      secondaryPhone: secondaryPhone.trim(),
      skillLevel,
      rentalEquipment,
      medicalNote: medicalNote.trim(),
      chairliftEscort,
      diplomaNote: '',
      currentInstructorId: inst?.id || '',
      currentInstructorName: inst?.fullName || '',
      slopeLocation:
        inst?.currentSlope ||
        `Recepcija (${selectedProject?.location || 'Kranjska Gora'})`,
      startDate,
      endDate: endDate < startDate ? startDate : endDate,
      scheduleSlot,
      startTime,
      endTime,
      paid,
      hasSkiPass,
      priceEur: Math.max(0, Number(priceEur) || 0),
      paymentMethod: paid ? 'NAKAZILO' : 'NEPLACANO',
      paidAt: '',
      paidByInstructorId: '',
      paidByInstructorName: '',
      paymentNote: '',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <h3 className="text-xl font-extrabold text-[#0B1B2B] flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#EA580C]" />
            <span>{t.addChild}</span>
          </h3>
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
          {/* Project Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'sl' ? 'Projekt in lokacija' : 'Project & Location'}
            </label>
            <select
              value={projectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-orange-50/40 text-sm font-bold text-[#0B1B2B]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.location} ({formatDateRangeDDMM(p.startDate, p.endDate)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.childFormFullName}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nika Vidic"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'sl' ? 'Datum rojstva' : 'Birth Date'} ({formatBirthDate(birthDate)})
              </label>
              <input
                type="date"
                required
                value={birthDate}
                onChange={(e) => handleBirthDateChange(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 font-mono text-xs text-[#0B1B2B]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.childFormAge}
              </label>
              <input
                type="number"
                min={3}
                max={17}
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-[#0B1B2B]"
              />
            </div>
          </div>

          {/* Schedule: Dates + Slot + Hours */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-3">
            <div className="text-xs font-extrabold text-[#0B1B2B]">
              {lang === 'sl' ? 'Koledar in urnik otroka' : 'Student Schedule'}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'sl' ? 'Od' : 'From'} ({formatDateDDMM(startDate)})
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (endDate < e.target.value) setEndDate(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-2.5 rounded-xl border border-slate-300 bg-white font-mono text-xs text-[#0B1B2B]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'sl' ? 'Do' : 'To'} ({formatDateDDMM(endDate)})
                </label>
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-h-[44px] px-2.5 rounded-xl border border-slate-300 bg-white font-mono text-xs text-[#0B1B2B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(['CEL_DAN', 'DOPOLDAN', 'POPOLDAN', 'PO_URAH'] as ScheduleSlot[]).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => handleSelectSlot(slot)}
                  className={`min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold border transition ${
                    scheduleSlot === slot
                      ? 'bg-[#EA580C] border-[#EA580C] text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  {translateScheduleSlot(slot, lang)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'sl' ? 'Od ure' : 'Start time'}
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white font-mono text-sm font-bold text-[#0B1B2B]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'sl' ? 'Do ure' : 'End time'}
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white font-mono text-sm font-bold text-[#0B1B2B]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.childFormInstructor} ({selectedProject?.location || ''})
              </label>
              <select
                value={instructorId}
                onChange={(e) => setInstructorId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1B2B]"
              >
                <option value="">
                  {lang === 'sl' ? '— Nerazporejen (kasneje) —' : '— Unassigned (later) —'}
                </option>
                {evaluatedInstructors.map(({ inst, eligibility }) => (
                  <option key={inst.id} value={inst.id} disabled={!eligibility.allowed}>
                    {eligibility.allowed
                      ? `${inst.fullName} (${inst.groupLevel || '—'})`
                      : `🔒 ${inst.fullName} — ${lang === 'sl' ? 'napačna lokacija' : 'wrong location'}`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.childFormGroup}
              </label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.childFormParentName}
              </label>
              <input
                type="text"
                required
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="Andreja Vidic"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.skillLevel}
              </label>
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1B2B]"
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {translateSkillLevel(lvl, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.childFormParentPhone}
              </label>
              <input
                type="tel"
                required
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-[#0B1B2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.childFormSecondaryPhone}
              </label>
              <input
                type="tel"
                value={secondaryPhone}
                onChange={(e) => setSecondaryPhone(e.target.value)}
                placeholder="+38640..."
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-[#0B1B2B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t.childFormMedical}
            </label>
            <input
              type="text"
              value={medicalNote}
              onChange={(e) => setMedicalNote(e.target.value)}
              placeholder={lang === 'sl' ? 'Pustite prazno, če ni posebnosti' : 'Leave blank if none'}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
            />
          </div>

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

          <div className="grid grid-cols-2 gap-2">
            <label className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 cursor-pointer text-xs font-bold text-[#0B1B2B]">
              <input
                type="checkbox"
                checked={rentalEquipment}
                onChange={(e) => setRentalEquipment(e.target.checked)}
                className="w-4 h-4 accent-[#0B1B2B]"
              />
              <span>{lang === 'sl' ? 'Izposoja opreme' : 'Rental gear'}</span>
            </label>
            <label className="min-h-[44px] px-3 rounded-xl border border-red-200 bg-red-50/70 flex items-center gap-2 cursor-pointer text-xs font-bold text-red-900">
              <input
                type="checkbox"
                checked={chairliftEscort}
                onChange={(e) => setChairliftEscort(e.target.checked)}
                className="w-4 h-4 accent-red-600"
              />
              <span>{lang === 'sl' ? 'Sedežnica' : 'Chairlift escort'}</span>
            </label>
            <label className="min-h-[44px] px-3 rounded-xl border border-emerald-200 bg-emerald-50/60 flex items-center gap-2 cursor-pointer text-xs font-bold text-[#15803D]">
              <input
                type="checkbox"
                checked={paid}
                onChange={(e) => setPaid(e.target.checked)}
                className="w-4 h-4 accent-[#15803D]"
              />
              <span>{lang === 'sl' ? 'Plačano' : 'Paid'}</span>
            </label>
            <label className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 cursor-pointer text-xs font-bold text-[#0B1B2B]">
              <input
                type="checkbox"
                checked={hasSkiPass}
                onChange={(e) => setHasSkiPass(e.target.checked)}
                className="w-4 h-4 accent-[#0B1B2B]"
              />
              <span>{lang === 'sl' ? 'Smučarska karta' : 'Has ski pass'}</span>
            </label>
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
