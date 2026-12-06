import React, { useState } from 'react';
import {
  Delete,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mountain,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { DICTIONARY, translateSkillLevel } from '../data/i18n';
import type { Language, SchoolConfig, UserAccount } from '../types/skiSchool';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  users: UserAccount[];
  config: SchoolConfig;
  isOnline: boolean;
  isSyncing: boolean;
  lang: Language;
  onToggleLang: () => void;
  onLogin: (user: UserAccount) => void;
  onSyncUsers: () => Promise<void>;
  onCloudAuthenticate: (creds: {
    pin?: string;
    username?: string;
    password?: string;
  }) => Promise<{ ok: boolean; user?: UserAccount; error?: string }>;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  config,
  isOnline,
  isSyncing,
  lang,
  onToggleLang,
  onLogin,
  onSyncUsers,
  onCloudAuthenticate,
}) => {
  const t = DICTIONARY[lang];
  const [mode, setMode] = useState<'pin' | 'password'>('pin');
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const hasCloud = Boolean(config.gasWebAppUrl.trim());
  const isProduction = Boolean(config.productionMode || hasCloud);

  const attemptPinLogin = async (nextPin: string) => {
    const localMatch = users.find((u) => u.active && u.pin === nextPin);
    if (localMatch) {
      setError('');
      onLogin(localMatch);
      return;
    }

    if (hasCloud && isOnline) {
      setSubmitting(true);
      try {
        const res = await onCloudAuthenticate({ pin: nextPin });
        if (res.ok && res.user) {
          setError('');
          onLogin(res.user);
          return;
        }
        setError(res.error || t.invalidCredentials);
      } finally {
        setSubmitting(false);
        setTimeout(() => setPin(''), 350);
      }
      return;
    }

    setError(t.invalidCredentials);
    setTimeout(() => setPin(''), 350);
  };

  const handleDigit = (digit: string) => {
    if (submitting) return;
    setError('');
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      void attemptPinLogin(next);
    }
  };

  const handleBackspace = () => {
    if (submitting) return;
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    const cleanedUser = username.trim().toLowerCase();
    const cleanedPass = password.trim();

    // 1. If connected to Google Sheets and online, verify password directly on Apps Script
    // (because GET sync never downloads plaintext passwords to the client)
    if (hasCloud && isOnline) {
      setSubmitting(true);
      try {
        const cloudRes = await onCloudAuthenticate({
          username: cleanedUser,
          password: cleanedPass,
        });
        if (cloudRes.ok && cloudRes.user) {
          onLogin(cloudRes.user);
          return;
        }
        // Fallback check against locally created users (not yet pushed to Sheets)
        const localFallback = users.find(
          (u) =>
            u.active &&
            u.username.toLowerCase() === cleanedUser &&
            ((u.password && u.password === cleanedPass) || (u.pin && u.pin === cleanedPass)),
        );
        if (localFallback) {
          onLogin(localFallback);
          return;
        }
        setError(cloudRes.error || t.invalidCredentials);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // 2. Local / offline verification
    const match = users.find(
      (u) =>
        u.active &&
        u.username.toLowerCase() === cleanedUser &&
        ((u.password && u.password === cleanedPass) || (u.pin && u.pin === cleanedPass)),
    );
    if (match) {
      onLogin(match);
    } else {
      setError(t.invalidCredentials);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col lg:grid lg:grid-cols-12 items-stretch">
      {/* Left Visual Alpine Context Panel */}
      <div className="relative lg:col-span-6 xl:col-span-7 bg-[#0B1B2B] text-white flex flex-col justify-between overflow-hidden min-h-[76px] sm:min-h-[160px] lg:min-h-screen">
        {!imgFailed ? (
          <img
            src="/src/assets/images/alpine_login_banner_1796465961425.jpg"
            alt={lang === 'sl' ? 'Urejeno smučišče v Julijskih Alpah' : 'Groomed alpine ski slopes in the Julian Alps'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0B1B2B] via-[#12304D] to-[#1E4B75]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1B2B]/95 via-[#0B1B2B]/55 to-[#0B1B2B]/35" />

        <div className="relative z-10 flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 lg:px-10 lg:py-7">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#EA580C] flex items-center justify-center shrink-0">
              <Mountain className="w-4 h-4 text-white" />
            </div>
            <span className="text-base sm:text-lg font-extrabold tracking-tight font-display whitespace-nowrap">
              {t.appName}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            className="min-h-[42px] px-3 sm:px-4 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Globe className="w-4 h-4" />
            <span>{lang === 'sl' ? 'SL' : 'EN'}</span>
            <span className="hidden sm:inline">{lang === 'sl' ? '· Slovenščina' : '· English'}</span>
          </button>
        </div>

        <div className="relative z-10 hidden sm:block px-6 pb-6 pt-4 lg:px-10 lg:pb-12 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white">
            {lang === 'sl'
              ? 'Varno vodenje skupin na snegu, tudi brez mobilnega signala.'
              : 'Safe ski school group control on the mountain, even with zero signal.'}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
            {lang === 'sl'
              ? 'Hitra predaja otrok med učitelji, jutranji prevzem in oddaja staršem, SOS zdravstvene kartice ter samodejna sinhronizacija v Google Preglednico.'
              : 'Instant child handovers between instructors, morning check-in and parent check-out, SOS medical cards, and automatic Google Sheets sync.'}
          </p>

          {!isProduction ? (
            <div className="mt-6 hidden lg:block border-t border-white/20 pt-5">
              <p className="text-xs font-semibold text-slate-300 mb-3">{t.quickDemoAccounts}</p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {users.filter((u) => u.active).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => onLogin(u)}
                    className="text-left rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-3.5 py-2.5 transition flex items-center justify-between gap-2 min-h-[48px]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{u.fullName}</div>
                      <div className="text-xs text-slate-300 truncate">
                        {u.role === 'MANAGER'
                          ? t.roleManager
                          : u.groupLevel
                            ? `${translateSkillLevel(u.groupLevel, lang)} · ${u.currentSlope}`
                            : `${t.roleInstructor} · ${u.currentSlope}`}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold text-[#FDBA74] shrink-0">
                      PIN {u.pin}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6 hidden lg:flex items-center gap-3 border-t border-white/20 pt-5 text-sm text-slate-200">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>
                {lang === 'sl'
                  ? `Produkcijski način (${config.resortName}) — prijavite se s svojim osebnim PIN-om ali uporabniškim imenom in geslom.`
                  : `Production Mode (${config.resortName}) — sign in with your personal PIN or username and password.`}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-4 py-4 sm:px-10 sm:py-7 lg:px-12 bg-[#F4F7FA]">
        <div className="w-full max-w-md mx-auto">
          <div className="mb-3.5 sm:mb-6 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B1B2B] tracking-tight">
                {t.loginTitle}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed hidden sm:block">
                {t.loginSubtitle}
              </p>
            </div>

            {hasCloud && isOnline && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void onSyncUsers()}
                title={
                  lang === 'sl'
                    ? 'Osveži seznam uporabnikov iz Google Sheets'
                    : 'Refresh users from Google Sheets'
                }
                className="min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">
                  {lang === 'sl' ? 'Osveži' : 'Sync'}
                </span>
              </button>
            )}
          </div>

          {/* Auth Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-200/80 mb-4 sm:mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('pin');
                setError('');
              }}
              className={`min-h-[48px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition whitespace-nowrap ${
                mode === 'pin'
                  ? 'bg-white text-[#0B1B2B] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1B2B]'
              }`}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>{t.pinTab}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('password');
                setError('');
              }}
              className={`min-h-[48px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition whitespace-nowrap ${
                mode === 'password'
                  ? 'bg-white text-[#0B1B2B] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1B2B]'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span>{t.passwordTab}</span>
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-800">
              {error}
            </div>
          )}

          {mode === 'pin' ? (
            <div>
              {/* 4-digit PIN slots */}
              <div className="grid grid-cols-4 gap-3 mb-5">
                {[0, 1, 2, 3].map((idx) => {
                  const filled = idx < pin.length;
                  return (
                    <div
                      key={idx}
                      className={`h-14 rounded-2xl border-2 flex items-center justify-center font-mono text-2xl font-bold transition ${
                        filled
                          ? 'border-[#0B1B2B] bg-white text-[#0B1B2B]'
                          : 'border-slate-300 bg-white/70 text-slate-300'
                      }`}
                    >
                      {filled ? '•' : ''}
                    </div>
                  );
                })}
              </div>

              {/* Glove-friendly large keypad (56px height per key) */}
              <div className="grid grid-cols-3 gap-3">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDigit(digit)}
                    className="h-14 sm:h-16 rounded-2xl bg-white border border-slate-300 text-2xl font-bold font-mono tabular-nums text-[#0B1B2B] hover:bg-slate-50 active:scale-[0.97] active:bg-slate-100 transition shadow-xs disabled:opacity-50"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setPin('');
                    setError('');
                  }}
                  className="h-14 sm:h-16 rounded-2xl bg-slate-200/80 text-sm font-bold text-slate-700 hover:bg-slate-200 active:scale-[0.97] transition"
                >
                  {t.clear}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDigit('0')}
                  className="h-14 sm:h-16 rounded-2xl bg-white border border-slate-300 text-2xl font-bold font-mono tabular-nums text-[#0B1B2B] hover:bg-slate-50 active:scale-[0.97] active:bg-slate-100 transition shadow-xs disabled:opacity-50"
                >
                  0
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="h-14 sm:h-16 rounded-2xl bg-slate-200/80 text-[#0B1B2B] hover:bg-slate-200 active:scale-[0.97] transition flex items-center justify-center"
                >
                  <Delete className="w-6 h-6" />
                </button>
              </div>

              {submitting && (
                <div className="mt-4 flex items-center justify-center gap-2 text-xs font-bold text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                  <span>
                    {lang === 'sl' ? 'Preverjam PIN v Google Sheets...' : 'Verifying PIN with Google Sheets...'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={(e) => void handlePasswordSubmit(e)} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#0B1B2B] mb-1.5">
                  {t.usernameLabel}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={isProduction ? 'admin' : 'marko'}
                  autoComplete="username"
                  required
                  className="w-full min-h-[52px] px-4 rounded-xl border border-slate-300 bg-white text-base text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-[#EA580C]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#0B1B2B] mb-1.5">
                  {t.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    autoComplete="current-password"
                    required
                    className="w-full min-h-[52px] px-4 rounded-xl border border-slate-300 bg-white text-base text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-[#EA580C]"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[54px] rounded-xl bg-[#0B1B2B] text-white text-base font-bold hover:bg-slate-800 active:scale-[0.98] transition inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.loginButton}</span>
              </button>
            </form>
          )}

          {/* Mobile quick demo accounts — hidden in Production Mode */}
          {!isProduction && (
            <div className="mt-7 pt-5 border-t border-slate-200 lg:hidden">
              <p className="text-xs font-semibold text-slate-500 mb-3">{t.quickDemoAccounts}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {users.filter((u) => u.active).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => onLogin(u)}
                    className="min-h-[48px] text-left rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 hover:border-slate-400 transition"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0B1B2B] truncate">{u.fullName}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {u.role === 'MANAGER'
                          ? t.roleManager
                          : u.groupLevel
                            ? `${t.roleInstructor} · ${translateSkillLevel(u.groupLevel, lang)}`
                            : t.roleInstructor}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold text-[#EA580C] shrink-0">
                      PIN {u.pin}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3">
            <PWAInstallButton lang={lang} />
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                {lang === 'sl'
                  ? 'Seja se shrani lokalno na napravo za delo brez signala.'
                  : 'Session is stored locally on-device for zero-signal field use.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
