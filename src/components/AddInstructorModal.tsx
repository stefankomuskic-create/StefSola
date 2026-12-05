import React, { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { DICTIONARY, SKI_SLOPES, SKILL_LEVELS, translateSkillLevel } from '../data/i18n';
import type { Language, SkillLevel, UserAccount } from '../types/skiSchool';

interface AddInstructorModalProps {
  lang: Language;
  onClose: () => void;
  onSave: (user: Omit<UserAccount, 'id' | 'active'>) => void;
}

export const AddInstructorModal: React.FC<AddInstructorModalProps> = ({
  lang,
  onClose,
  onSave,
}) => {
  const t = DICTIONARY[lang];
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('smuci2026');
  const [pin, setPin] = useState('');
  const [phone, setPhone] = useState('+38641');
  const [currentSlope, setCurrentSlope] = useState<string>(SKI_SLOPES[0]);
  const [groupName, setGroupName] = useState('Skupina F');
  const [groupLevel, setGroupLevel] = useState<SkillLevel>('Začetnik');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim() || pin.trim().length !== 4) return;
    onSave({
      fullName: fullName.trim(),
      username: username.trim().toLowerCase(),
      password: password.trim() || 'smuci2026',
      pin: pin.trim(),
      role: 'UCITELJ',
      phone: phone.trim(),
      currentSlope,
      groupName: groupName.trim() || 'Skupina',
      groupLevel,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#EA580C]" />
            <span>{lang === 'sl' ? 'Dodaj učitelja smučanja' : 'Add Ski Instructor'}</span>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'sl' ? 'Ime in priimek učitelja' : 'Instructor full name'}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nejc Kovač"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'sl' ? 'Nivo skupine' : 'Group level'}
              </label>
              <select
                value={groupLevel}
                onChange={(e) => setGroupLevel(e.target.value as SkillLevel)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1B2B]"
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {translateSkillLevel(lvl, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'sl' ? 'Ime skupine' : 'Group name'}
              </label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.usernameLabel}
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="nejc"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                4-mestni PIN
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="6666"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 font-mono text-base font-bold text-[#0B1B2B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.passwordLabel}
              </label>
              <input
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'sl' ? 'Telefon' : 'Phone'}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t.currentSlope}
            </label>
            <select
              value={currentSlope}
              onChange={(e) => setCurrentSlope(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1B2B]"
            >
              {SKI_SLOPES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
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
              className="min-h-[50px] rounded-xl bg-[#0B1B2B] text-white text-sm font-bold hover:bg-slate-800"
            >
              {t.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
