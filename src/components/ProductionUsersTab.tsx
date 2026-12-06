import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Rocket,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import type { Language, SchoolConfig, UserAccount, UserRole } from '../types/skiSchool';

export interface ProductionInitPayload {
  adminFullName: string;
  adminUsername: string;
  adminPassword: string;
  adminPin: string;
  adminPhone: string;
  projectName: string;
  projectLocation: string;
}

interface ProductionUsersTabProps {
  users: UserAccount[];
  currentUserId: string;
  config: SchoolConfig;
  lang: Language;
  onToggleProductionMode: (enabled: boolean) => void;
  onOpenAddUser: (role: UserRole) => void;
  onToggleUserActive: (user: UserAccount) => void;
  onInitializeProduction: (payload: ProductionInitPayload) => void;
}

export const ProductionUsersTab: React.FC<ProductionUsersTabProps> = ({
  users,
  currentUserId,
  config,
  lang,
  onToggleProductionMode,
  onOpenAddUser,
  onToggleUserActive,
  onInitializeProduction,
}) => {
  const [revealPins, setRevealPins] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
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

  const activeManagersCount = users.filter((u) => u.active && u.role === 'MANAGER').length;
  const isProdMode = Boolean(config.productionMode);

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
    if (adminPassword.trim().length < 4) {
      setWizardError(
        lang === 'sl'
          ? 'Geslo naj ima vsaj 4 znake.'
          : 'Password must be at least 4 characters.',
      );
      return;
    }
    if (!/^\d{4}$/.test(adminPin.trim())) {
      setWizardError(
        lang === 'sl'
          ? 'PIN koda mora vsebovati točno 4 števke.'
          : 'PIN must be exactly 4 digits.',
      );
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
  };

  return (
    <div className="space-y-6">
      {/* Production Mode & Clean Start Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2">
                <Rocket className="w-5 h-5 text-[#EA580C]" />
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    4-mestni PIN
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="2580"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-mono text-sm font-bold text-[#0B1B2B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'sl' ? 'Geslo' : 'Password'}
                  </label>
                  <input
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                  />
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
                ? 'Upravljajte administratorje (Vodje) in učitelje. Spremembe se sinhronizirajo v Google Sheets zavihek "Uporabniki".'
                : 'Manage administrators (Managers) and instructors. Changes sync to the "Uporabniki" tab in Google Sheets.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealPins((prev) => !prev)}
              className="min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
            >
              {revealPins ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{revealPins ? (lang === 'sl' ? 'Skrij PIN' : 'Hide PINs') : (lang === 'sl' ? 'Prikaži PIN' : 'Show PINs')}</span>
            </button>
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
                <th className="py-3 px-4">PIN</th>
                <th className="py-3 px-4">{lang === 'sl' ? 'Telefon' : 'Phone'}</th>
                <th className="py-3 px-4">{lang === 'sl' ? 'Skupina / urna' : 'Group / rate'}</th>
                <th className="py-3 px-4 text-right">{lang === 'sl' ? 'Status' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = u.id === currentUserId;
                const isLastManager = u.active && u.role === 'MANAGER' && activeManagersCount <= 1;
                const canToggle = !isSelf && !isLastManager;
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
                    <td className="py-3 px-4 font-mono text-xs font-bold text-[#0B1B2B] whitespace-nowrap">
                      {revealPins ? u.pin || '—' : u.pin ? '••••' : '—'}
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
