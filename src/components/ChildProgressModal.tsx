import React, { useState } from 'react';
import { Award, ShieldAlert, X } from 'lucide-react';
import { DICTIONARY, SKILL_LEVELS, translateSkillLevel } from '../data/i18n';
import type { ChildRecord, Language, SkillLevel } from '../types/skiSchool';

interface ChildProgressModalProps {
  child: ChildRecord;
  lang: Language;
  onClose: () => void;
  onSave: (updates: {
    skillLevel: SkillLevel;
    rentalEquipment: boolean;
    medicalNote: string;
    chairliftEscort: boolean;
    diplomaNote: string;
  }) => void;
}

export const ChildProgressModal: React.FC<ChildProgressModalProps> = ({
  child,
  lang,
  onClose,
  onSave,
}) => {
  const t = DICTIONARY[lang];
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(child.skillLevel);
  const [rentalEquipment, setRentalEquipment] = useState(child.rentalEquipment);
  const [chairliftEscort, setChairliftEscort] = useState(child.chairliftEscort);
  const [medicalNote, setMedicalNote] = useState(child.medicalNote);
  const [diplomaNote, setDiplomaNote] = useState(child.diplomaNote);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      skillLevel,
      rentalEquipment,
      medicalNote: medicalNote.trim(),
      chairliftEscort,
      diplomaNote: diplomaNote.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#EA580C] shrink-0" />
              <span>{child.fullName}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.progressAndGear} · {child.groupName}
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

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Skill Level Selector */}
          <div>
            <label className="block text-sm font-bold text-[#0B1B2B] mb-2">
              {t.skillLevel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SKILL_LEVELS.map((lvl) => {
                const active = skillLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSkillLevel(lvl)}
                    className={`min-h-[48px] px-3 rounded-xl border-2 text-sm font-bold transition ${
                      active
                        ? 'border-[#0B1B2B] bg-[#0B1B2B] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {translateSkillLevel(lvl, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Equipment & Chairlift Escort Large Toggles */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setRentalEquipment((v) => !v)}
              className={`w-full min-h-[52px] px-4 rounded-xl border-2 flex items-center justify-between text-left transition ${
                rentalEquipment
                  ? 'border-[#0B1B2B] bg-slate-50 text-[#0B1B2B]'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <span className="text-sm font-bold">{t.childFormRental}</span>
              <span className="font-mono text-xs font-extrabold">
                {rentalEquipment ? (lang === 'sl' ? 'DA' : 'YES') : lang === 'sl' ? 'NE' : 'NO'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setChairliftEscort((v) => !v)}
              className={`w-full min-h-[52px] px-4 rounded-xl border-2 flex items-center justify-between text-left transition ${
                chairliftEscort
                  ? 'border-red-500 bg-red-50 text-red-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <span className="text-sm font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                <span>{t.childFormEscort}</span>
              </span>
              <span className="font-mono text-xs font-extrabold">
                {chairliftEscort ? (lang === 'sl' ? 'DA' : 'YES') : lang === 'sl' ? 'NE' : 'NO'}
              </span>
            </button>
          </div>

          {/* Medical Note */}
          <div>
            <label className="block text-sm font-bold text-[#0B1B2B] mb-1.5">
              {t.childFormMedical}
            </label>
            <input
              type="text"
              value={medicalNote}
              onChange={(e) => setMedicalNote(e.target.value)}
              placeholder={lang === 'sl' ? 'npr. Alergija na arašide, astma...' : 'e.g. Peanut allergy, asthma...'}
              className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          {/* Diploma Note */}
          <div>
            <label className="block text-sm font-bold text-[#0B1B2B] mb-1.5">
              {t.diplomaNote}
            </label>
            <textarea
              rows={3}
              value={diplomaNote}
              onChange={(e) => setDiplomaNote(e.target.value)}
              placeholder={
                lang === 'sl'
                  ? 'Kratek zapis napredka za zaključno diplomo...'
                  : 'Short daily progress note for final diploma...'
              }
              className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[52px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[52px] rounded-xl bg-[#0B1B2B] text-white text-sm font-bold hover:bg-slate-800"
            >
              {t.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
