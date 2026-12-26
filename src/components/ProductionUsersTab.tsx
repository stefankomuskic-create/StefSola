import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Eye,
  EyeOff,
  FlaskConical,
  KeyRound,
  Lock,
  RefreshCw,
  Rocket,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import type { Language, SchoolConfig, UserAccount, UserRole } from '../types/skiSchool';
import {
  evaluatePasswordStrength,
  generateSafePin,
  generateStrongPassword,
  isHashedCredential,
  validateSafePin,
  validateStrongPassword,
  verifyCredential,
} from '../utils/credentialCrypto';
import { formatTimestampDDMM } from '../utils/dateFormat';

export interface ProductionInitPayload {
  adminFullName: string;
  adminUsername: string;
  adminPassword: string;
  adminPin: string;
  adminPhone: string;
  projectName: string;
  projectLocation: string;
}

interface SyncStatusBanner {
  tone: 'ok' | 'warning' | 'error';
  message: string;
  at: string;
}

interface ProductionUsersTabProps {
  users: UserAccount[];
  currentUserId: string;
  config: SchoolConfig;
  isDemoMode: boolean;
  syncStatus: SyncStatusBanner | null;
  isSyncing: boolean;
  isEffectivelyOnline: boolean;
  lang: Language;
  onToggleProductionMode: (enabled: boolean) => void;
  onOpenAddUser: (role: UserRole) => void;
  onToggleUserActive: (user: UserAccount) => void;
  onInitializeProduction: (payload: ProductionInitPayload) => void;
  onPushAllUsersToSheets: () => void;
  onEnterDemoMode: () => void;
  onExitDemoMode: () => void;
  onResetDemoData: () => void;
  onResetUserCredentials: (userId: string, nextCreds: { password?: string; pin?: string }) => Promise<void>;
}

export const ProductionUsersTab: React.FC<ProductionUsersTabProps> = ({
  users,
  currentUserId,
  config,
  isDemoMode,
  syncStatus,
  isSyncing,
  isEffectivelyOnline,
  lang,
  onToggleProductionMode,
  onOpenAddUser,
  onToggleUserActive,
  onInitializeProduction,
  onPushAllUsersToSheets,
  onEnterDemoMode,
  onExitDemoMode,
  onResetDemoData,
  onResetUserCredentials,
}) => {
  const [showWizard, setShowWizard] = useState(false);
  const [showWizardPass, setShowWizardPass] = useState(false);
  const [adminFullName, setAdminFullName] = useState('');
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [adminPhone, setAdminPhone] = useState(config.managerPhone || '+38641');
  const [projectName, setProjectName] = useState(
    lang === 'sl' ? `Šola ${config.resortName || 'Kranjska Gora'}` : `${config.resortName || 'Kranjska Gora'} School`,
  );
  const [projectLocation, setProjectLocation] = useState(config.resortName || 'Kranjska Gora');
  const [wizardError, setWizardError] = useState('');

  // Secure Credential Reset Modal State
  const [resetTarget, setResetTarget] = useState<UserAccount | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetPin, setResetPin] = useState('');
  const [showResetPass, setShowResetPass] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSaving, setResetSaving] = useState(false);

  useEffect(() => {
    if (!resetTarget) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setResetTarget(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [resetTarget]);

  const activeManagersCount = users.filter((u) => u.active && u.role === 'MANAGER').length;
  const isProdMode = Boolean(config.productionMode);
  const wizardPassStrength = evaluatePasswordStrength(adminPassword);
  const resetPassStrength = evaluatePasswordStrength(resetPassword);

  const handleWizardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWizardError('');
    if (!adminFullName.trim() || !adminUsername.trim()) {
      setWizardError(
        lang === 'sl'
          ? 'Vnesite ime, priimek in uporabniško ime administratorja.'
          : 'Enter administrator full name and username.',
      );
      return;
    }
    const passErr = validateStrongPassword(adminPassword, lang);
    if (passErr) {
      setWizardError(passErr);
      return;
    }
    const pinErr = validateSafePin(adminPin, lang);
    if (pinErr) {
      setWizardError(pinErr);
      return;
    }

    onInitializeProduction({
      adminFullName: adminFullName.trim(),
      adminUsername: adminUsername.trim().toLowerCase(),
      adminPassword: adminPassword.trim(),
      adminPin: adminPin.trim(),
      adminPhone: adminPhone.trim(),
      projectName: projectName.trim() || 'Smučarska šola',
      projectLocation: projectLocation.trim() || 'Kranjska Gora',
    });
    setShowWizard(false);
    setAdminPassword('');
    setAdminPin('');
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError('');
    const nextPass = resetPassword.trim();
    const nextPin = resetPin.trim();

    if (!nextPass && !nextPin) {
      setResetError(
        lang === 'sl'
          ? 'Vnesite vsaj novo geslo ali novo PIN kodo.'
          : 'Enter at least a new password or new PIN.',
      );
      return;
    }
    if (nextPass) {
      const passErr = validateStrongPassword(nextPass, lang);
      if (passErr) {
        setResetError(passErr);
        return;
      }
    }
    if (nextPin) {
      const pinErr = validateSafePin(nextPin, lang);
      if (pinErr) {
        setResetError(pinErr);
        return;
      }
      for (const u of users) {
        if (!u.active || u.id === resetTarget.id) continue;
        const dupHash = u.pinHash ? await verifyCredential(nextPin, u.pinHash) : false;
        const dupLegacy = u.pin ? await verifyCredential(nextPin, u.pin) : false;
        if (dupHash || dupLegacy) {
          setResetError(
            lang === 'sl'
              ? 'Ta PIN koda je že v uporabi pri drugem aktivnem uporabniku.'
              : 'This PIN is already in use by another active user.',
          );
          return;
        }
      }
    }

    setResetSaving(true);
    try {
      await onResetUserCredentials(resetTarget.id, {
        password: nextPass || undefined,
        pin: nextPin || undefined,
      });
      setResetTarget(null);
      setResetPassword('');
      setResetPin('');
      setShowResetPass(false);
    } finally {
      setResetSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Google Sheets Sync Feedback Banner */}
      {syncStatus && (
        <div
          className={`rounded-2xl border p-4 text-xs sm:text-sm leading-relaxed ${
            syncStatus.tone === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : syncStatus.tone === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-red-50 border-red-200 text-red-950'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {syncStatus.tone === 'ok' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
            ) : syncStatus.tone === 'warning' ? (
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
            )}
            <div className="min-w-0 flex-1">
              <div className="font-bold">{syncStatus.message}</div>
              <div className="font-mono text-[11px] opacity-75 mt-1">
                {formatTimestampDDMM(syncStatus.at, lang)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Production Mode & Clean Start Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2">
                <Rocket className="w-5 h-5 text-[#EA580C] shrink-0" />
                <span>
                  {lang === 'sl'
                    ? 'Produkcijski način in prijava'
                    : 'Production Mode & Real Login'}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {lang === 'sl'
                  ? 'V produkcijskem načinu aplikacija skrije hitre demo račune in PIN namige na prijavnem zaslonu. Uporabniki se prijavijo s svojim PIN-om ali uporabniškim imenom in geslom iz zavihka "Uporabniki".'
                  : 'In production mode, quick demo buttons and visible PINs are hidden on the login screen. Users sign in with their own PIN or username & password from the "Uporabniki" tab.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => onToggleProductionMode(!isProdMode)}
                className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 border transition shrink-0 ${
                  isProdMode
                    ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isProdMode
                    ? lang === 'sl'
                      ? 'Produkcija AKTIVNA'
                      : 'Production ACTIVE'
                    : lang === 'sl'
                      ? 'Vklopi produkcijski način'
                      : 'Enable Production Mode'}
                </span>
              </button>

              <button
                type="button"
                onClick={isDemoMode ? onExitDemoMode : onEnterDemoMode}
                className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 border transition shrink-0 ${
                  isDemoMode
                    ? 'bg-violet-600 border-violet-600 text-white hover:bg-violet-700'
                    : 'bg-violet-50 border-violet-200 text-violet-800 hover:bg-violet-100'
                }`}
              >
                <FlaskConical className="w-4 h-4" />
                <span>
                  {isDemoMode
                    ? lang === 'sl'
                      ? 'Zapusti Demo način'
                      : 'Exit Demo Mode'
                    : lang === 'sl'
                      ? 'Vklopi Demo način'
                      : 'Start Demo Mode'}
                </span>
              </button>

              {isDemoMode && (
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{lang === 'sl' ? 'Ponastavi demo' : 'Reset Demo'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs sm:text-sm text-slate-700">
            <div className="font-extrabold text-[#0B1B2B]">
              {lang === 'sl'
                ? 'Kako deluje prijava v produkciji na telefonih učiteljev:'
                : 'How production login works on instructor phones:'}
            </div>
            <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
              <li>
                {lang === 'sl'
                  ? 'Spodaj dodajte prave administratorje (MANAGER) in učitelje (UCITELJ) — ob sinhronizaciji se samodejno zapišejo v Google Sheets zavihek "Uporabniki" (lahko jih vpišete tudi neposredno v preglednico).'
                  : 'Add real admins (MANAGER) and instructors (UCITELJ) below — they automatically sync to the "Uporabniki" tab in Google Sheets (or add rows directly in Sheets).'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Če ste prej testirali z demo podatki, uporabite gumb "Začni s čisto produkcijsko bazo", ki počisti demo otroke in ustvari vaš pravi administratorski račun.'
                  : 'To remove sample demo data, use "Start Clean Production Database" to clear demo records and create your real admin account.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Učitelji se na terenu prijavijo s 4-mestnim PIN-om ali uporabniškim imenom in geslom (preveri se v Google Preglednici, seja pa se shrani na telefon za delo brez signala).'
                  : 'Instructors sign in with their 4-digit PIN or username & password (verified against Google Sheets, then cached on-device for offline field work).'}
              </li>
            </ol>
          </div>
        </section>

        {/* Clean Start Wizard Card */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#EA580C] font-extrabold text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'sl'
                  ? 'Čist začetek za produkcijo'
                  : 'Clean Start for Production'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {lang === 'sl'
                ? 'Odstrani vse demo otroke, demo učitelje in testno zgodovino iz lokalne naprave, ustvari vašega prvega pravega administratorja in prazen projekt ter vklopi produkcijski način.'
                : 'Clears all demo children, demo instructors, and test history locally, creates your real administrator account and first project, and enables production mode.'}
            </p>
          </div>

          {!showWizard ? (
            <button
              type="button"
              onClick={() => setShowWizard(true)}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#0B1B2B] text-white text-sm font-bold hover:bg-slate-800 transition"
            >
              {lang === 'sl'
                ? 'Začni s čisto produkcijsko bazo'
                : 'Start Clean Production Database'}
            </button>
          ) : (
            <form onSubmit={handleWizardSubmit} className="space-y-3 border-t border-slate-200 pt-3">
              {wizardError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-800">
                  {wizardError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'sl' ? 'Ime in priimek administratorja' : 'Admin full name'}
                </label>
                <input
                  type="text"
                  required
                  value={adminFullName}
                  onChange={(e) => setAdminFullName(e.target.value)}
                  placeholder="Štefan Kovač"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Uporabniško ime' : 'Username'}
                  </label>
                  <input
                    type="text"
                    required
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    placeholder="admin"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      {lang === 'sl' ? 'PIN (4–6 števk)' : 'PIN (4–6 digits)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setAdminPin(generateSafePin(6))}
                      className="text-[11px] font-bold text-[#EA580C] hover:underline"
                    >
                      {lang === 'sl' ? 'Generiraj' : 'Gen'}
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="739482"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-mono text-sm font-bold text-[#0B1B2B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      {lang === 'sl' ? 'Močno geslo (8+)' : 'Strong password (8+)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminPassword(generateStrongPassword(12));
                        setShowWizardPass(true);
                      }}
                      className="text-[11px] font-bold text-[#EA580C] hover:underline"
                    >
                      {lang === 'sl' ? 'Generiraj' : 'Gen'}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showWizardPass ? 'text' : 'password'}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[42px] pl-3 pr-9 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWizardPass((v) => !v)}
                      aria-label="Toggle password"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500"
                    >
                      {showWizardPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {adminPassword.length > 0 && (
                    <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          wizardPassStrength === 'strong'
                            ? 'w-full bg-emerald-600'
                            : wizardPassStrength === 'medium'
                              ? 'w-2/3 bg-amber-500'
                              : 'w-1/3 bg-red-500'
                        }`}
                      />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Telefon (SOS)' : 'Phone (SOS)'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Prvi projekt' : 'First project'}
                  </label>
                  <input
                    type="text"
                    required
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Lokacija / smučišče' : 'Location / resort'}
                  </label>
                  <input
                    type="text"
                    required
                    value={projectLocation}
                    onChange={(e) => setProjectLocation(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowWizard(false);
                    setWizardError('');
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                >
                  {lang === 'sl' ? 'Prekliči' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold transition"
                >
                  {lang === 'sl' ? 'Počisti demo & ustvari' : 'Clear demo & create'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Security Safeguards Strip */}
      <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 px-4 py-3.5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-emerald-950">
        <span className="inline-flex items-center gap-1.5 font-extrabold">
          <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            {lang === 'sl'
              ? 'Gesla in PIN kode se shranjujejo izključno šifrirano (SHA-256 s soljo)'
              : 'Passwords & PINs stored exclusively hashed (salted SHA-256)'}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            {lang === 'sl'
              ? 'Zaklep po 5 napačnih poskusih · 12-urna veljavnost seje'
              : '5-attempt brute-force lockout · 12-hour shift session expiry'}
          </span>
        </span>
      </div>

      {/* User Directory (Admins + Instructors) */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#EA580C]" />
              <span>
                {lang === 'sl'
                  ? `Uporabniki (${users.filter((u) => u.active).length} aktivnih)`
                  : `Users (${users.filter((u) => u.active).length} active)`}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'sl'
                ? 'Upravljajte administratorje (Vodje) in učitelje. Gesla in PIN kode se nikoli ne prikazujejo v berljivi obliki.'
                : 'Manage administrators (Managers) and instructors. Passwords and PINs are never displayed in plaintext.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {config.gasWebAppUrl.trim() && (
              <button
                type="button"
                disabled={isSyncing || !isEffectivelyOnline}
                onClick={onPushAllUsersToSheets}
                className="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
              >
                {isSyncing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CloudUpload className="w-4 h-4" />
                )}
                <span>
                  {lang === 'sl' ? 'Zapiši v Google Sheets' : 'Push to Google Sheets'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenAddUser('MANAGER')}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{lang === 'sl' ? '+ Dodaj admina' : '+ Add Admin'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAddUser('UCITELJ')}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#0B1B2B] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>{lang === 'sl' ? '+ Dodaj učitelja' : '+ Add Instructor'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-500">
                <th className="py-3 px-4">{lang === 'sl' ? 'Ime in priimek' : 'Full name'}</th>
                <th className="py-3 px-4">{lang === 'sl' ? 'Vloga' : 'Role'}</th>
                <th className="py-3 px-4">{lang === 'sl' ? 'Uporabniško ime' : 'Username'}</th>
                <th className="py-3 px-4">{lang === 'sl' ? 'Zaščita prijave' : 'Credential Security'}</th>
                <th className="py-3 px-4">{lang === 'sl' ? 'Telefon' : 'Phone'}</th>
                <th className="py-3 px-4">{lang === 'sl' ? 'Skupina / urna' : 'Group / rate'}</th>
                <th className="py-3 px-4 text-right">{lang === 'sl' ? 'Dejanja' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = u.id === currentUserId;
                const isLastManager = u.active && u.role === 'MANAGER' && activeManagersCount <= 1;
                const canToggle = !isSelf && !isLastManager;
                const hasHashedCreds =
                  isHashedCredential(u.passwordHash) || isHashedCredential(u.pinHash);
                return (
                  <tr key={u.id} className={u.active ? 'bg-white' : 'bg-slate-50/80 opacity-65'}>
                    <td className="py-3 px-4 font-bold text-[#0B1B2B] whitespace-nowrap">
                      {u.fullName}
                      {isSelf && (
                        <span className="ml-2 text-[11px] font-bold text-emerald-700">
                          ({lang === 'sl' ? 'Vi' : 'You'})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold ${
                          u.role === 'MANAGER'
                            ? 'bg-orange-100 text-orange-900'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {u.role === 'MANAGER'
                          ? lang === 'sl'
                            ? 'ADMIN / VODJA'
                            : 'ADMIN'
                          : lang === 'sl'
                            ? 'UČITELJ'
                            : 'INSTRUCTOR'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {u.username || '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {hasHashedCreds ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <Lock className="w-3.5 h-3.5" />
                          <span>{lang === 'sl' ? 'Šifrirano' : 'Hashed'}</span>
                        </span>
                      ) : isDemoMode ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700">
                          <FlaskConical className="w-3.5 h-3.5" />
                          <span>Demo</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{lang === 'sl' ? 'Strežniško (Sheets)' : 'Server (Sheets)'}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {u.phone || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {u.role === 'MANAGER'
                        ? lang === 'sl'
                          ? 'Pisarna / poln dostop'
                          : 'Office / full access'
                        : `${u.groupName || '—'}${u.groupLevel ? ` (${translateSkillLevel(u.groupLevel, lang)})` : ''} · ${u.hourlyRateEur || 25} €/h`}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setResetPassword('');
                            setResetPin('');
                            setResetError('');
                            setShowResetPass(false);
                          }}
                          className="min-h-[36px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>{lang === 'sl' ? 'Geslo / PIN' : 'Reset'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canToggle}
                          onClick={() => onToggleUserActive(u)}
                          title={
                            isSelf
                              ? lang === 'sl'
                                ? 'Ne morete deaktivirati lastnega računa.'
                                : 'Cannot deactivate your own account.'
                              : isLastManager
                                ? lang === 'sl'
                                  ? 'Vsaj en administrator mora ostati aktiven.'
                                  : 'At least one admin must stay active.'
                                : undefined
                          }
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition disabled:opacity-40 ${
                            u.active
                              ? 'border-slate-200 text-slate-700 hover:border-red-300 hover:text-red-700 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                          }`}
                        >
                          {u.active ? (
                            <>
                              <UserMinus className="w-3.5 h-3.5" />
                              <span>{lang === 'sl' ? 'Deaktiviraj' : 'Deactivate'}</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{lang === 'sl' ? 'Aktiviraj' : 'Activate'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Secure Password / PIN Reset Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetTarget(null);
          }}
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-[#0B1B2B] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#EA580C] shrink-0" />
                  <span className="truncate">
                    {lang === 'sl'
                      ? `Ponastavitev prijave — ${resetTarget.fullName}`
                      : `Reset Credentials — ${resetTarget.fullName}`}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'sl'
                    ? 'Pustite polje prazno, če ga ne želite spremeniti.'
                    : 'Leave a field blank to keep the existing value.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                aria-label="Close"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleResetSubmit(e)} className="p-5 space-y-4">
              {resetError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-800">
                  {resetError}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="reset-password" className="text-xs font-bold text-slate-700">
                    {lang === 'sl' ? 'Novo močno geslo (vsaj 8 znakov)' : 'New strong password (min 8 chars)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetPassword(generateStrongPassword(12));
                      setShowResetPass(true);
                    }}
                    className="text-xs font-bold text-[#EA580C] hover:underline inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{lang === 'sl' ? 'Generiraj' : 'Generate'}</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="reset-password"
                    type={showResetPass ? 'text' : 'password'}
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    placeholder={lang === 'sl' ? 'Pustite prazno za ohranitev' : 'Leave blank to keep'}
                    className="w-full min-h-[46px] pl-3.5 pr-10 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPass((v) => !v)}
                    aria-label="Toggle password"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500"
                  >
                    {showResetPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {resetPassword.length > 0 && (
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        resetPassStrength === 'strong'
                          ? 'w-full bg-emerald-600'
                          : resetPassStrength === 'medium'
                            ? 'w-2/3 bg-amber-500'
                            : 'w-1/3 bg-red-500'
                      }`}
                    />
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="reset-pin" className="text-xs font-bold text-slate-700">
                    {lang === 'sl' ? 'Nova PIN koda (4–6 števk)' : 'New PIN (4–6 digits)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setResetPin(generateSafePin(6))}
                    className="text-xs font-bold text-[#EA580C] hover:underline inline-flex items-center gap-1"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{lang === 'sl' ? 'Varen PIN' : 'Safe PIN'}</span>
                  </button>
                </div>
                <input
                  id="reset-pin"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={resetPin}
                  onChange={(e) => setResetPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={lang === 'sl' ? 'Pustite prazno za ohranitev' : 'Leave blank to keep'}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 font-mono text-base font-bold text-[#0B1B2B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="min-h-[46px] rounded-xl border border-slate-300 text-sm font-bold text-slate-700"
                >
                  {lang === 'sl' ? 'Prekliči' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={resetSaving}
                  className="min-h-[46px] rounded-xl bg-[#0B1B2B] hover:bg-slate-800 text-white text-sm font-bold disabled:opacity-50"
                >
                  {lang === 'sl' ? 'Shrani šifrirano' : 'Save Encrypted'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
