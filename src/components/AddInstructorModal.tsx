import React, { useState } from 'react';
import { ShieldCheck, UserPlus, Users, X } from 'lucide-react';
import { DICTIONARY, SKI_SLOPES, SKILL_LEVELS, translateSkillLevel } from '../data/i18n';
import type { Language, SkillLevel, UserAccount, UserRole } from '../types/skiSchool';

interface AddInstructorModalProps {
  lang: Language;
  existingUsers?: UserAccount[];
  defaultRole?: UserRole;
  onClose: () => void;
  onSave: (user: Omit<UserAccount, 'id' | 'active'>) => void;
}

export const AddInstructorModal: React.FC<AddInstructorModalProps> = ({
  lang,
  existingUsers = [],
  defaultRole = 'UCITELJ',
  onClose,
  onSave,
}) => {
  const t = DICTIONARY[lang];
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [phone, setPhone] = useState('+386');
  const [currentSlope, setCurrentSlope] = useState<string>(SKI_SLOPES[0]);
  const [groupName, setGroupName] = useState('');
  const [groupLevel, setGroupLevel] = useState<SkillLevel>('Začetnik');
  const [hourlyRateEur, setHourlyRateEur] = useState('25');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanName = fullName.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanPin = pin.trim();

    if (!cleanName || !cleanUsername) {
      setError(
        lang === 'sl'
          ? 'Vnesite ime, priimek in uporabniško ime.'
          : 'Please enter full name and username.',
      );
      return;
    }
    if (cleanPin.length !== 4) {
      setError(
        lang === 'sl'
          ? 'PIN koda mora vsebovati točno 4 števke.'
          : 'PIN must be exactly 4 digits.',
      );
      return;
    }
    if (cleanPassword.length < 4) {
      setError(
        lang === 'sl'
          ? 'Geslo naj ima vsaj 4 znake.'
          : 'Password must be at least 4 characters.',
      );
      return;
    }

    const duplicateUsername = existingUsers.some(
      (u) => u.active && u.username.toLowerCase() === cleanUsername,
    );
    if (duplicateUsername) {
      setError(
        lang === 'sl'
          ? `Uporabniško ime "${cleanUsername}" je že zasedeno.`
          : `Username "${cleanUsername}" is already in use.`,
      );
      return;
    }

    const duplicatePin = existingUsers.some((u) => u.active && u.pin === cleanPin);
    if (duplicatePin) {
      setError(
        lang === 'sl'
          ? `PIN koda ${cleanPin} je že dodeljena drugemu aktivnemu uporabniku.`
          : `PIN ${cleanPin} is already assigned to another active user.`,
      );
      return;
    }

    onSave({
      fullName: cleanName,
      username: cleanUsername,
      password: cleanPassword,
      pin: cleanPin,
      role,
      phone: phone.trim(),
      currentSlope: role === 'MANAGER' ? 'Pisarna / Baza' : currentSlope,
      groupName: role === 'MANAGER' ? '' : groupName.trim() || 'Nova skupina',
      groupLevel: role === 'MANAGER' ? undefined : groupLevel,
      hourlyRateEur: Number(hourlyRateEur) || 25,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#EA580C]" />
            <span>
              {role === 'MANAGER'
                ? lang === 'sl'
                  ? 'Dodaj administratorja (Vodja)'
                  : 'Add Administrator (Manager)'
                : lang === 'sl'
                  ? 'Dodaj učitelja smučanja'
                  : 'Add Ski Instructor'}
            </span>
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
          {/* Role Switcher */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'sl' ? 'Vloga uporabnika' : 'User role'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('UCITELJ')}
                className={`min-h-[46px] px-3 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  role === 'UCITELJ'
                    ? 'bg-[#0B1B2B] border-[#0B1B2B] text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>{lang === 'sl' ? 'Učitelj (na snegu)' : 'Instructor'}</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('MANAGER')}
                className={`min-h-[46px] px-3 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  role === 'MANAGER'
                    ? 'bg-[#EA580C] border-[#EA580C] text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{lang === 'sl' ? 'Admin / Vodja' : 'Admin / Manager'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'sl' ? 'Ime in priimek' : 'Full name'}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={role === 'MANAGER' ? 'Janez Novak' : 'Nejc Kovač'}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
            />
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
                placeholder={role === 'MANAGER' ? 'vodja' : 'nejc'}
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
                placeholder="4821"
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
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Najmanj 4 znaki"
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

          {role === 'UCITELJ' && (
            <>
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
                    placeholder={lang === 'sl' ? 'npr. Medvedki A' : 'e.g. Bears A'}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.currentSlope}
                  </label>
                  <select
                    value={currentSlope}
                    onChange={(e) => setCurrentSlope(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1B2B]"
                  >
                    {SKI_SLOPES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Urna postavka (€)' : 'Hourly rate (€)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={hourlyRateEur}
                    onChange={(e) => setHourlyRateEur(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B]"
                  />
                </div>
              </div>
            </>
          )}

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
