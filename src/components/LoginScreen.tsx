import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Delete,
  FlaskConical,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mountain,
  RefreshCw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { DICTIONARY, translateSkillLevel } from '../data/i18n';
import { classifyGoogleUrl } from '../services/offlineStore';
import type { Language, SchoolConfig, UserAccount } from '../types/skiSchool';
import {
  clearFailedLoginAttempts,
  getLoginLockoutRemainingSec,
  recordFailedLoginAttempt,
  verifyCredential,
} from '../utils/credentialCrypto';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  users: UserAccount[];
  config: SchoolConfig;
  isDemoMode: boolean;
  isOnline: boolean;
  isSyncing: boolean;
  lang: Language;
  onToggleLang: () => void;
  onLogin: (user: UserAccount) => void;
  onSyncUsers: () => Promise<void>;
  onSaveConnectionConfig: (next: {
    gasWebAppUrl: string;
    appSecret: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onCloudAuthenticate: (creds: {
    pin?: string;
    username?: string;
    password?: string;
  }) => Promise<{ ok: boolean; user?: UserAccount; error?: string }>;
  onEnterDemoMode: () => void;
  onExitDemoMode: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  config,
  isDemoMode,
  isOnline,
  isSyncing,
  lang,
  onToggleLang,
  onLogin,
  onSyncUsers,
  onSaveConnectionConfig,
  onCloudAuthenticate,
  onEnterDemoMode,
  onExitDemoMode,
}) => {
  const t = DICTIONARY[lang];
  const [mode, setMode] = useState<'pin' | 'password'>('pin');
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [lockoutSec, setLockoutSec] = useState<number>(() => getLoginLockoutRemainingSec());

  // Connection settings modal state (allows fresh devices to configure URL + APP_SECRET before sign-in)
  const [showConnModal, setShowConnModal] = useState(false);
  const [connUrl, setConnUrl] = useState(config.gasWebAppUrl);
  const [connSecret, setConnSecret] = useState(config.appSecret);
  const [connSaving, setConnSaving] = useState(false);
  const [connFeedback, setConnFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const hasCloud = !isDemoMode && Boolean(config.gasWebAppUrl.trim());
  const isProduction = !isDemoMode && Boolean(config.productionMode || hasCloud);
  const connUrlKind = classifyGoogleUrl(connUrl);

  useEffect(() => {
    setConnUrl(config.gasWebAppUrl);
    setConnSecret(config.appSecret);
  }, [config.gasWebAppUrl, config.appSecret]);

  useEffect(() => {
    if (!showConnModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowConnModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showConnModal]);

  const handleSaveConnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnFeedback(null);
    const trimmedUrl = connUrl.trim();
    if (trimmedUrl && classifyGoogleUrl(trimmedUrl) !== 'gas_exec') {
      setConnFeedback({
        ok: false,
        message:
          lang === 'sl'
            ? 'Vnesite veljaven Google Apps Script Web App URL, ki se konča na /exec.'
            : 'Please enter a valid Google Apps Script Web App URL ending in /exec.',
      });
      return;
    }
    setConnSaving(true);
    try {
      const res = await onSaveConnectionConfig({
        gasWebAppUrl: trimmedUrl,
        appSecret: connSecret.trim(),
      });
      setConnFeedback(res);
      if (res.ok) {
        setTimeout(() => {
          setShowConnModal(false);
        }, 700);
      }
    } finally {
      setConnSaving(false);
    }
  };

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const timer = setInterval(() => {
      setLockoutSec(getLoginLockoutRemainingSec());
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSec]);

  const registerFailure = (serverError?: string) => {
    if (isDemoMode) {
      setError(serverError || t.invalidCredentials);
      return;
    }
    const status = recordFailedLoginAttempt();
    if (status.lockedSeconds > 0) {
      setLockoutSec(status.lockedSeconds);
      setError(
        lang === 'sl'
          ? `Preveč napačnih poskusov. Prijava je začasno zaklenjena (${status.lockedSeconds} s).`
          : `Too many failed attempts. Login temporarily locked (${status.lockedSeconds}s).`,
      );
    } else {
      setError(
        `${serverError || t.invalidCredentials} (${
          lang === 'sl'
            ? `še ${status.attemptsLeft} poskusov`
            : `${status.attemptsLeft} attempts left`
        })`,
      );
    }
  };

  const findLocalUserByPin = async (candidatePin: string): Promise<UserAccount | null> => {
    for (const u of users) {
      if (!u.active) continue;
      if (u.pinHash && (await verifyCredential(candidatePin, u.pinHash))) return u;
      if (u.pin && (await verifyCredential(candidatePin, u.pin))) return u;
    }
    return null;
  };

  const findLocalUserByPassword = async (
    cleanedUser: string,
    cleanedPass: string,
  ): Promise<UserAccount | null> => {
    for (const u of users) {
      if (!u.active) continue;
      if (u.username.toLowerCase() !== cleanedUser) continue;
      if (u.passwordHash && (await verifyCredential(cleanedPass, u.passwordHash))) return u;
      if (u.password && (await verifyCredential(cleanedPass, u.password))) return u;
    }
    return null;
  };

  const attemptPinLogin = async (nextPin: string) => {
    const cleanPin = nextPin.trim();
    if (cleanPin.length < 4) return;
    if (!isDemoMode && getLoginLockoutRemainingSec() > 0) {
      setLockoutSec(getLoginLockoutRemainingSec());
      return;
    }

    setSubmitting(true);
    try {
      if (hasCloud && isOnline) {
        const res = await onCloudAuthenticate({ pin: cleanPin });
        if (res.ok && res.user) {
          clearFailedLoginAttempts();
          setLockoutSec(0);
          setError('');
          onLogin(res.user);
          return;
        }
        const localFallback = await findLocalUserByPin(cleanPin);
        if (localFallback) {
          clearFailedLoginAttempts();
          setLockoutSec(0);
          setError('');
          onLogin(localFallback);
          return;
        }
        registerFailure(res.error);
        setTimeout(() => setPin(''), 350);
        return;
      }

      const localMatch = await findLocalUserByPin(cleanPin);
      if (localMatch) {
        clearFailedLoginAttempts();
        setLockoutSec(0);
        setError('');
        onLogin(localMatch);
        return;
      }

      registerFailure();
      setTimeout(() => setPin(''), 350);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDigit = (digit: string) => {
    if (submitting || (!isDemoMode && lockoutSec > 0)) return;
    setError('');
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    // In Demo mode (4-digit demo PINs) auto-submit at 4 digits; in production auto-submit at 6 digits
    if (isDemoMode && next.length === 4) {
      void attemptPinLogin(next);
    } else if (next.length === 6) {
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
    if (!isDemoMode && getLoginLockoutRemainingSec() > 0) {
      setLockoutSec(getLoginLockoutRemainingSec());
      return;
    }
    setError('');
    const cleanedUser = username.trim().toLowerCase();
    const cleanedPass = password.trim();

    const nextUserErr = !cleanedUser
      ? lang === 'sl'
        ? 'Vnesite uporabniško ime.'
        : 'Please enter your username.'
      : '';
    const nextPassErr = !cleanedPass
      ? lang === 'sl'
        ? 'Vnesite geslo.'
        : 'Please enter your password.'
      : '';

    setUsernameError(nextUserErr);
    setPasswordError(nextPassErr);

    if (nextUserErr || nextPassErr) {
      return;
    }

    setSubmitting(true);
    try {
      // 1. If connected to Google Sheets and online, verify password on Apps Script
      if (hasCloud && isOnline) {
        const cloudRes = await onCloudAuthenticate({
          username: cleanedUser,
          password: cleanedPass,
        });
        if (cloudRes.ok && cloudRes.user) {
          clearFailedLoginAttempts();
          setLockoutSec(0);
          onLogin(cloudRes.user);
          return;
        }
        // Fallback check against locally hashed accounts (never accepts PIN as password)
        const localFallback = await findLocalUserByPassword(cleanedUser, cleanedPass);
        if (localFallback) {
          clearFailedLoginAttempts();
          setLockoutSec(0);
          onLogin(localFallback);
          return;
        }
        registerFailure(cloudRes.error);
        return;
      }

      // 2. Local / offline verification (strictly checks passwordHash / password)
      const match = await findLocalUserByPassword(cleanedUser, cleanedPass);
      if (match) {
        clearFailedLoginAttempts();
        setLockoutSec(0);
        onLogin(match);
      } else {
        registerFailure();
      }
    } finally {
      setSubmitting(false);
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

          {isDemoMode ? (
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
                  ? `Varna prijava (${config.resortName}) — prijavite se s svojim osebnim PIN-om (4–6 števk) ali uporabniškim imenom in geslom.`
                  : `Secure Sign-In (${config.resortName}) — sign in with your personal PIN (4–6 digits) or username and password.`}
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

          {/* Demo Mode Status Banner or Instant Demo Launcher */}
          {isDemoMode ? (
            <div className="mb-4 rounded-xl bg-violet-50 border border-violet-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FlaskConical className="w-4 h-4 text-violet-700 shrink-0" />
                <span className="text-xs font-bold text-violet-950 truncate">
                  {lang === 'sl'
                    ? 'Demo način aktiven (namišljeni podatki)'
                    : 'Demo Mode active (mock data)'}
                </span>
              </div>
              <button
                type="button"
                onClick={onExitDemoMode}
                className="px-2.5 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-[11px] font-extrabold shrink-0 transition"
              >
                {lang === 'sl' ? 'Zapusti Demo' : 'Exit Demo'}
              </button>
            </div>
          ) : null}

          {/* Auth Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-200/80 mb-4 sm:mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('pin');
                setError('');
                setUsernameError('');
                setPasswordError('');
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
                setUsernameError('');
                setPasswordError('');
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

          {!isDemoMode && lockoutSec > 0 && (
            <div className="mb-4 rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs sm:text-sm font-bold text-amber-950 flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
              <span>
                {lang === 'sl'
                  ? `Zaradi preveč napačnih poskusov je prijava zaklenjena še ${lockoutSec} s.`
                  : `Login temporarily locked for ${lockoutSec}s due to failed attempts.`}
              </span>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-800">
              {error}
            </div>
          )}

          {mode === 'pin' ? (
            <div>
              {/* 4 to 6-digit PIN slots */}
              <div className="grid grid-cols-6 gap-2 mb-4">
                {[0, 1, 2, 3, 4, 5].map((idx) => {
                  const filled = idx < pin.length;
                  const optional = idx >= 4;
                  return (
                    <div
                      key={idx}
                      className={`h-12 sm:h-14 rounded-2xl border-2 flex items-center justify-center font-mono text-2xl font-bold transition ${
                        filled
                          ? 'border-[#0B1B2B] bg-white text-[#0B1B2B]'
                          : optional
                            ? 'border-dashed border-slate-300 bg-white/40 text-slate-300'
                            : 'border-slate-300 bg-white/70 text-slate-300'
                      }`}
                    >
                      {filled ? '•' : ''}
                    </div>
                  );
                })}
              </div>

              {/* Glove-friendly large keypad */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    disabled={submitting || (!isDemoMode && lockoutSec > 0)}
                    onClick={() => handleDigit(digit)}
                    className="h-14 sm:h-15 rounded-2xl bg-white border border-slate-300 text-2xl font-bold font-mono tabular-nums text-[#0B1B2B] hover:bg-slate-50 active:scale-[0.97] active:bg-slate-100 transition shadow-xs disabled:opacity-50"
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
                  className="h-14 sm:h-15 rounded-2xl bg-slate-200/80 text-sm font-bold text-slate-700 hover:bg-slate-200 active:scale-[0.97] transition"
                >
                  {t.clear}
                </button>
                <button
                  type="button"
                  disabled={submitting || (!isDemoMode && lockoutSec > 0)}
                  onClick={() => handleDigit('0')}
                  className="h-14 sm:h-15 rounded-2xl bg-white border border-slate-300 text-2xl font-bold font-mono tabular-nums text-[#0B1B2B] hover:bg-slate-50 active:scale-[0.97] active:bg-slate-100 transition shadow-xs disabled:opacity-50"
                >
                  0
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="h-14 sm:h-15 rounded-2xl bg-slate-200/80 text-[#0B1B2B] hover:bg-slate-200 active:scale-[0.97] transition flex items-center justify-center"
                >
                  <Delete className="w-6 h-6" />
                </button>
              </div>

              {/* Explicit PIN Confirm button (supports both 4-digit and 6-digit PINs) */}
              <button
                type="button"
                disabled={submitting || pin.length < 4 || (!isDemoMode && lockoutSec > 0)}
                onClick={() => void attemptPinLogin(pin)}
                className="mt-3 w-full min-h-[50px] rounded-xl bg-[#0B1B2B] hover:bg-slate-800 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition disabled:opacity-40"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {lang === 'sl'
                    ? 'Potrdi PIN (4–6 števk)'
                    : 'Sign In with PIN (4–6 digits)'}
                </span>
              </button>

              {submitting && (
                <div className="mt-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                  <span>
                    {lang === 'sl' ? 'Varno preverjam prijavo...' : 'Securely verifying login...'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={(e) => void handlePasswordSubmit(e)} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-username" className="block text-sm font-semibold text-[#0B1B2B] mb-1.5">
                  {t.usernameLabel}
                </label>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (usernameError) setUsernameError('');
                  }}
                  placeholder={isProduction ? 'admin' : 'marko'}
                  autoComplete="username"
                  disabled={submitting || (!isDemoMode && lockoutSec > 0)}
                  required
                  aria-invalid={Boolean(usernameError)}
                  aria-describedby={usernameError ? 'login-username-error' : undefined}
                  className={`w-full min-h-[52px] px-4 rounded-xl border bg-white text-base text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-[#EA580C] disabled:opacity-50 ${
                    usernameError ? 'border-red-500 bg-red-50/30' : 'border-slate-300'
                  }`}
                />
                {usernameError && (
                  <p id="login-username-error" role="alert" className="mt-1.5 text-xs font-semibold text-red-700">
                    {usernameError}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="login-password" className="block text-sm font-semibold text-[#0B1B2B] mb-1.5">
                  {t.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    disabled={submitting || (!isDemoMode && lockoutSec > 0)}
                    required
                    aria-invalid={Boolean(passwordError)}
                    aria-describedby={passwordError ? 'login-password-error' : undefined}
                    className={`w-full min-h-[52px] px-4 rounded-xl border bg-white text-base text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-[#EA580C] disabled:opacity-50 ${
                      passwordError ? 'border-red-500 bg-red-50/30' : 'border-slate-300'
                    }`}
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                {passwordError && (
                  <p id="login-password-error" role="alert" className="mt-1.5 text-xs font-semibold text-red-700">
                    {passwordError}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={submitting || (!isDemoMode && lockoutSec > 0)}
                className="w-full min-h-[54px] rounded-xl bg-[#0B1B2B] text-white text-base font-bold hover:bg-slate-800 active:scale-[0.98] transition inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.loginButton}</span>
              </button>
            </form>
          )}

          {/* Mobile quick demo accounts — strictly Demo Mode only */}
          {isDemoMode && (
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
            {!isDemoMode && (
              <button
                type="button"
                onClick={() => {
                  setConnFeedback(null);
                  setShowConnModal(true);
                }}
                className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1B2B] text-sm font-bold inline-flex items-center justify-center gap-2 transition"
              >
                <Settings2 className="w-4 h-4 text-[#EA580C] shrink-0" />
                <span>
                  {lang === 'sl' ? 'Nastavitve povezave (Google Sheets)' : 'Connection Settings (Google Sheets)'}
                </span>
                {hasCloud && (
                  <span
                    className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                    aria-label={lang === 'sl' ? 'Povezano' : 'Connected'}
                  />
                )}
              </button>
            )}

            {!isDemoMode ? (
              <button
                type="button"
                onClick={onEnterDemoMode}
                className="w-full min-h-[48px] px-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition shadow-xs"
              >
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'sl'
                    ? 'Preizkusi Demo način (namišljeni podatki)'
                    : 'Try Demo Mode (Mock Data)'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onExitDemoMode}
                className="w-full min-h-[46px] px-4 rounded-xl border border-violet-300 bg-white hover:bg-violet-50 text-violet-900 text-sm font-extrabold inline-flex items-center justify-center gap-2 transition"
              >
                <span>
                  {lang === 'sl'
                    ? 'Zapusti Demo način (nazaj na prave podatke)'
                    : 'Exit Demo Mode (Back to Real Data)'}
                </span>
              </button>
            )}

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

      {/* Connection Settings Modal on Login Screen */}
      {showConnModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowConnModal(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px] p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
              <h3 className="text-base sm:text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-[#EA580C] shrink-0" />
                <span>
                  {lang === 'sl' ? 'Nastavitve povezave' : 'Connection Settings'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowConnModal(false)}
                aria-label="Close"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveConnSubmit(e)} className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'sl'
                  ? 'Vnesite naslov Google Apps Script spletne aplikacije (/exec) in varnostni ključ APP_SECRET vaše smučarske šole, da se naprava poveže pred prijavo.'
                  : 'Enter your ski school Google Apps Script Web App URL (/exec) and APP_SECRET to connect this device before signing in.'}
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.gasUrlLabel}
                </label>
                <input
                  type="url"
                  value={connUrl}
                  onChange={(e) => setConnUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 font-mono text-xs text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
                {connUrl.trim() && connUrlKind === 'gas_exec' && (
                  <p className="mt-1.5 text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'sl' ? 'Veljaven /exec naslov.' : 'Valid /exec Web App URL.'}
                    </span>
                  </p>
                )}
                {connUrl.trim() && connUrlKind !== 'gas_exec' && (
                  <p className="mt-1.5 text-[11px] font-semibold text-red-700 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'sl'
                        ? 'Naslov se mora končati na /exec (https://script.google.com/macros/s/.../exec).'
                        : 'URL must end with /exec (https://script.google.com/macros/s/.../exec).'}
                    </span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.gasSecretLabel}
                </label>
                <input
                  type="password"
                  value={connSecret}
                  onChange={(e) => setConnSecret(e.target.value)}
                  placeholder="APP_SECRET"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>

              {connFeedback && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold leading-relaxed ${
                    connFeedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {connFeedback.message}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowConnModal(false)}
                  className="min-h-[46px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={connSaving}
                  className="min-h-[46px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {connSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  <span>{lang === 'sl' ? 'Shrani in poveži' : 'Save & Connect'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
