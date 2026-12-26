import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, Sparkles, UserPlus, Users, X } from 'lucide-react';
import { DICTIONARY, SKI_SLOPES, SKILL_LEVELS, translateSkillLevel } from '../data/i18n';
import type { Language, SkillLevel, UserAccount, UserRole } from '../types/skiSchool';
import {
  evaluatePasswordStrength,
  generateSafePin,
  generateStrongPassword,
  validateSafePin,
  validateStrongPassword,
  verifyCredential,
} from '../utils/credentialCrypto';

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
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const passStrength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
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
    const pinErr = validateSafePin(cleanPin, lang);
    if (pinErr) {
      setError(pinErr);
      return;
    }
    const passErr = validateStrongPassword(cleanPassword, lang);
    if (passErr) {
      setError(passErr);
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

    setChecking(true);
    try {
      for (const u of existingUsers) {
        if (!u.active) continue;
        const matchesHashed = u.pinHash ? await verifyCredential(cleanPin, u.pinHash) : false;
        const matchesLegacy = u.pin ? await verifyCredential(cleanPin, u.pin) : false;
        if (matchesHashed || matchesLegacy) {
          setError(
            lang === 'sl'
              ? 'Ta PIN koda je že dodeljena drugemu aktivnemu uporabniku.'
              : 'This PIN is already assigned to another active user.',
          );
          return;
        }
      }
    } finally {
      setChecking(false);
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
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="shrink-0 bg-white px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2 min-w-0">
            <UserPlus className="w-5 h-5 text-[#EA580C] shrink-0" />
            <span className="truncate">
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
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3.5">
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
              <div className="flex items-center justify-between gap-1 mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  {lang === 'sl' ? 'Varen PIN (4–6 števk)' : 'Secure PIN (4–6 digits)'}
                </label>
                <button
                  type="button"
                  onClick={() => setPin(generateSafePin(6))}
                  className="text-[11px] font-bold text-[#EA580C] hover:underline inline-flex items-center gap-0.5"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{lang === 'sl' ? 'Generiraj' : 'Generate'}</span>
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="739482"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 font-mono text-base font-bold text-[#0B1B2B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  {t.passwordLabel}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generateStrongPassword(12));
                    setShowPassword(true);
                  }}
                  className="text-[11px] font-bold text-[#EA580C] hover:underline inline-flex items-center gap-0.5"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{lang === 'sl' ? 'Močno geslo' : 'Generate'}</span>
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={lang === 'sl' ? 'Vsaj 8 znakov (črke + št.)' : 'Min 8 chars (letters + nums)'}
                  className="w-full min-h-[46px] pl-3.5 pr-10 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        passStrength === 'strong'
                          ? 'w-full bg-emerald-600'
                          : passStrength === 'medium'
                            ? 'w-2/3 bg-amber-500'
                            : 'w-1/3 bg-red-500'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-extrabold ${
                      passStrength === 'strong'
                        ? 'text-emerald-700'
                        : passStrength === 'medium'
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {passStrength === 'strong'
                      ? lang === 'sl'
                        ? 'Močno'
                        : 'Strong'
                      : passStrength === 'medium'
                        ? lang === 'sl'
                          ? 'Srednje'
                          : 'Medium'
                        : lang === 'sl'
                          ? 'Šibko'
                          : 'Weak'}
                  </span>
                </div>
              )}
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

          <p className="text-[11px] text-slate-500 leading-relaxed">
            {lang === 'sl'
              ? 'Geslo in PIN se pred shranjevanjem kriptografsko zgoščujeta (SHA-256 s soljo) in nikoli nista shranjena v berljivi obliki.'
              : 'Password and PIN are cryptographically hashed (salted SHA-256) before saving and never stored in plaintext.'}
          </p>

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
                  <label htmlFor="instructor-slope-input" className="block text-xs font-bold text-slate-700 mb-1">
                    {t.currentSlope}
                  </label>
                  <input
                    id="instructor-slope-input"
                    type="text"
                    list="instructor-slope-suggestions"
                    value={currentSlope}
                    onChange={(e) => setCurrentSlope(e.target.value)}
                    placeholder={lang === 'sl' ? 'Izberite ali vpišite progo...' : 'Pick or type a slope...'}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1B2B]"
                  />
                  <datalist id="instructor-slope-suggestions">
                    {SKI_SLOPES.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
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

          </div>

          <div className="shrink-0 px-5 py-3.5 border-t border-slate-100 bg-white grid grid-cols-2 gap-3 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={checking}
              className="min-h-[48px] rounded-xl bg-[#0B1B2B] text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50"
            >
              {t.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
