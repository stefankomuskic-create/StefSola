import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  CloudUpload,
  Code2,
  Copy,
  Database,
  Download,
  RefreshCw,
  Rocket,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { GAS_CODE_SOURCE, GOOGLE_SHEETS_SCHEMA } from '../data/gasTemplate';
import { DICTIONARY } from '../data/i18n';
import { classifyGoogleUrl } from '../services/offlineStore';
import type {
  Language,
  OfflineQueueItem,
  SchoolConfig,
  UserAccount,
  UserRole,
} from '../types/skiSchool';
import { formatTimestampDDMM } from '../utils/dateFormat';
import {
  ProductionUsersTab,
  type ProductionInitPayload,
} from './ProductionUsersTab';

interface SyncStatusBanner {
  tone: 'ok' | 'warning' | 'error';
  message: string;
  at: string;
}

interface SheetsAndApkHubProps {
  config: SchoolConfig;
  isDemoMode: boolean;
  users: UserAccount[];
  currentUserId: string;
  queue: OfflineQueueItem[];
  isSyncing: boolean;
  isEffectivelyOnline: boolean;
  lastSyncedAt: string | null;
  syncStatus: SyncStatusBanner | null;
  lang: Language;
  onSaveAndTestConfig: (next: SchoolConfig) => void;
  onInitSheetTabs: (next: SchoolConfig) => Promise<void>;
  onSyncNow: () => void;
  onClearQueue: () => void;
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

export const SheetsAndApkHub: React.FC<SheetsAndApkHubProps> = ({
  config,
  isDemoMode,
  users,
  currentUserId,
  queue,
  isSyncing,
  isEffectivelyOnline,
  lastSyncedAt,
  syncStatus,
  lang,
  onSaveAndTestConfig,
  onInitSheetTabs,
  onSyncNow,
  onClearQueue,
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
  const t = DICTIONARY[lang];
  const [gasUrl, setGasUrl] = useState(config.gasWebAppUrl);
  const [secret, setSecret] = useState(config.appSecret);
  const [managerPhone, setManagerPhone] = useState(config.managerPhone);
  const [rescuePhone, setRescuePhone] = useState(config.rescuePhone);
  const [resortName, setResortName] = useState(config.resortName);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmClearQueue, setConfirmClearQueue] = useState(false);
  const [activeTab, setActiveTab] = useState<'production' | 'connect' | 'guide' | 'schema' | 'code' | 'apk'>('production');

  const urlKind = useMemo(() => classifyGoogleUrl(gasUrl), [gasUrl]);

  const buildNextConfig = (): SchoolConfig => ({
    ...config,
    gasWebAppUrl: gasUrl.trim(),
    appSecret: secret.trim(),
    managerPhone: managerPhone.trim(),
    rescuePhone: rescuePhone.trim(),
    resortName: resortName.trim() || 'Kranjska Gora',
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAndTestConfig(buildNextConfig());
  };

  const handleInitClick = () => {
    void onInitSheetTabs(buildNextConfig());
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(GAS_CODE_SOURCE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([GAS_CODE_SOURCE], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1B2B] tracking-tight">
          {t.sheetsAndApk}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {config.gasWebAppUrl.trim() ? t.connectedModeNotice : t.demoModeNotice}
        </p>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['production', lang === 'sl' ? 'Produkcija in uporabniki' : 'Production & Users', Rocket],
            ['connect', lang === 'sl' ? 'Povezava in čakalna vrsta' : 'Connection & Queue', CloudUpload],
            ['guide', lang === 'sl' ? 'Navodila Google Sheets' : 'Google Sheets Guide', BookOpen],
            ['schema', lang === 'sl' ? 'Struktura stolpcev' : 'Sheet Columns', Database],
            ['code', 'Google Apps Script (Code.gs)', Code2],
            ['apk', lang === 'sl' ? 'Android .APK' : 'Android .APK', Smartphone],
          ] as const
        ).map(([key, label, Icon]) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`min-h-[46px] px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#0B1B2B] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'production' && (
        <ProductionUsersTab
          users={users}
          currentUserId={currentUserId}
          config={config}
          isDemoMode={isDemoMode}
          syncStatus={syncStatus}
          isSyncing={isSyncing}
          isEffectivelyOnline={isEffectivelyOnline}
          lang={lang}
          onToggleProductionMode={onToggleProductionMode}
          onOpenAddUser={onOpenAddUser}
          onToggleUserActive={onToggleUserActive}
          onInitializeProduction={onInitializeProduction}
          onPushAllUsersToSheets={onPushAllUsersToSheets}
          onEnterDemoMode={onEnterDemoMode}
          onExitDemoMode={onExitDemoMode}
          onResetDemoData={onResetDemoData}
          onResetUserCredentials={onResetUserCredentials}
        />
      )}

      {activeTab === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#0B1B2B]">
              {lang === 'sl'
                ? 'Način 1: Hiter uvoz učencev iz Google Sheets (brez skripte)'
                : 'Method 1: Quick Student Import from Google Sheets (No Script)'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {lang === 'sl'
                ? 'Idealno za dnevni ali tedenski uvoz prijav iz vaše obstoječe Google Preglednice v seznam nerazporejenih otrok.'
                : 'Ideal for daily or weekly imports from an existing Google Sheet into the unassigned student pool.'}
            </p>
            <ol className="space-y-2.5 text-sm text-slate-700 list-decimal pl-5 leading-relaxed">
              <li>
                {lang === 'sl'
                  ? 'V Google Preglednici pripravite stolpce v vrstnem redu: Ime_Priimek | Starost | Nivo | Ime_Starsa | Telefon | Termin | Od (DD MM) | Do (DD MM) | Opomba | Cena € | Plačano (DA/NE). Če nivoja še ne poznate, pustite prazno ali vpišite "Neznan".'
                  : 'Prepare columns in Google Sheets: Full_Name | Age | Level | Parent | Phone | Slot | Start (DD MM) | End (DD MM) | Note | Price € | Paid (YES/NO). Leave Level blank or "Unknown" if not yet assessed.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Možnost A (povezava): V Google Sheets kliknite Deli (Share) → Splošni dostop: "Vsakdo s povezavo (Ogledovalec)", kopirajte URL preglednice, v Pregledu pisarne kliknite "Uvoz otrok" in prilepite povezavo.'
                  : 'Option A (URL): Click Share → General access: "Anyone with the link (Viewer)", copy the URL, click "Import Students" in Manager Overview, and paste the link.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Možnost B (brez javnega deljenja): V Google Sheets samo označite vrstice otrok, pritisnite Ctrl+C in v oknu "Uvoz otrok" prilepite neposredno (Ctrl+V).'
                  : 'Option B (private sheet): Select rows in Google Sheets, press Ctrl+C, and paste directly (Ctrl+V) in the "Import Students" modal.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'ŠtefŠola samodejno preveri duplikate po imenu ali telefonu starša in predlaga Združitev (Merge), ki ohrani učitelja in zgodovino ter dopolni nove datume ali nivo.'
                  : 'ŠtefŠola automatically checks for duplicates by name or parent phone and suggests Merge to preserve instructor/history while updating dates or level.'}
              </li>
            </ol>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#0B1B2B]">
              {lang === 'sl'
                ? 'Način 2: Dvosmerna sinhronizacija v realnem času (Apps Script)'
                : 'Method 2: Real-Time 2-Way Sync (Apps Script Web App)'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {lang === 'sl'
                ? 'Vse predaje otrok, prevzemi, oddaje, urniki, projekti, gotovinska plačila in uporabniki se samodejno zapisujejo v 5 zavihkov Google Preglednice (tudi po vrnitvi iz offline načina).'
                : 'All handovers, check-ins/outs, schedules, projects, cash payments, and users automatically sync into 5 Google Sheet tabs (including offline queue flush).'}
            </p>
            <ol className="space-y-2.5 text-sm text-slate-700 list-decimal pl-5 leading-relaxed">
              <li>
                {lang === 'sl'
                  ? 'Ustvarite novo Google Preglednico in odprite Razširitve → Apps Script.'
                  : 'Create a new Google Sheet and open Extensions → Apps Script.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Iz zavihka "Google Apps Script (Code.gs)" kopirajte celotno kodo v Code.gs in shranite. V Nastavitvah projekta → Lastnosti skripte (Script Properties) dodajte varnostni ključ APP_SECRET.'
                  : 'Copy the entire script from the "Google Apps Script (Code.gs)" tab into Code.gs and save. In Project Settings → Script Properties, add your APP_SECRET key.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Kliknite Uvedi (Deploy) → Nova uvedba → Spletna aplikacija (Web App): Izvedi kot "Jaz (Me)", Dostop "Kdorkoli (Anyone)".'
                  : 'Click Deploy → New deployment → Web app: Execute as "Me", Who has access "Anyone".'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Kopirajte pridobljeni Web App URL (konča se na /exec) in isti APP_SECRET v zavihek "Povezava in čakalna vrsta", nato kliknite "Ustvari 5 zavihkov" in "Shrani in preizkusi povezavo".'
                  : 'Paste the Web App URL (ending in /exec) and the same APP_SECRET into "Connection & Queue", click "Initialize 5 Tabs", then "Save & Test Connection".'}
              </li>
            </ol>
          </section>
        </div>
      )}

      {activeTab === 'connect' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[#0B1B2B]">
              {t.gasConnectionTitle}
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.gasUrlLabel}
              </label>
              <input
                type="url"
                value={gasUrl}
                onChange={(e) => setGasUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 font-mono text-xs text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />

              {/* Live URL format feedback */}
              {urlKind === 'gas_exec' && (
                <p className="mt-1.5 text-xs font-semibold text-emerald-700 flex items-start gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'sl'
                      ? 'Pravilen Google Apps Script Web App naslov (/exec) — podprta je polna 2-smerna sinhronizacija.'
                      : 'Valid Google Apps Script Web App URL (/exec) — full 2-way sync supported.'}
                  </span>
                </p>
              )}
              {urlKind === 'spreadsheet' && (
                <p className="mt-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    {lang === 'sl'
                      ? 'Prilepili ste povezavo do Google Preglednice (samo branje zavihkov ŠtefŠole). Za zapisovanje predaj nazaj v preglednico uporabite Google Apps Script Web App URL (/exec) iz zavihka "Code.gs". Za enkraten uvoz seznama otrok pa kliknite "Uvoz otrok" na Nadzorni plošči.'
                      : 'You pasted a direct Google Sheet URL (read-only). For 2-way write-back, deploy Code.gs and paste the Apps Script /exec URL. For one-time student import, use "Import Students" on the Dashboard.'}
                  </span>
                </p>
              )}
              {urlKind === 'gas_dev' && (
                <p className="mt-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5 flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'sl'
                      ? 'Testni /dev URL zahteva Google prijavo in ne deluje za sinhronizacijo. V Apps Script kliknite Uvedi → Nova uvedba → Spletna aplikacija in kopirajte URL, ki se konča na /exec.'
                      : 'Test /dev URLs require Google sign-in. In Apps Script click Deploy → New deployment → Web app and copy the /exec URL.'}
                  </span>
                </p>
              )}
              {urlKind === 'gas_editor' && (
                <p className="mt-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5 flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'sl'
                      ? 'To je naslov urejevalnika skripte, ne Web App URL. Kliknite Uvedi (Deploy) → Nova uvedba → Spletna aplikacija (Dostop: Kdorkoli) in prilepite naslov s končnico /exec.'
                      : 'This is the script editor URL, not the Web App URL. Click Deploy → New deployment → Web app (Access: Anyone) and paste the /exec URL.'}
                  </span>
                </p>
              )}
              {urlKind === 'invalid' && (
                <p className="mt-1.5 text-xs font-semibold text-red-700 flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'sl'
                      ? 'Naslov mora biti varna HTTPS povezava oblike https://script.google.com/macros/s/.../exec'
                      : 'URL must be a secure HTTPS link formatted as https://script.google.com/macros/s/.../exec'}
                  </span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.gasSecretLabel}
                </label>
                <input
                  type="password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="APP_SECRET"
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {lang === 'sl' ? 'Smučišče / baza' : 'Ski Resort Name'}
                </label>
                <input
                  type="text"
                  value={resortName}
                  onChange={(e) => setResortName(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#0B1B2B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.callManager} (SOS)
                </label>
                <input
                  type="tel"
                  value={managerPhone}
                  onChange={(e) => setManagerPhone(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.callRescue} (SOS)
                </label>
                <input
                  type="tel"
                  value={rescuePhone}
                  onChange={(e) => setRescuePhone(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1B2B]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isSyncing}
                className="w-full sm:w-auto min-h-[50px] px-6 rounded-xl bg-[#EA580C] text-white text-sm font-bold hover:bg-[#C2410C] inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{t.saveAndTestConnection}</span>
              </button>

              {urlKind === 'gas_exec' && (
                <button
                  type="button"
                  onClick={handleInitClick}
                  disabled={isSyncing || !isEffectivelyOnline}
                  className="w-full sm:w-auto min-h-[50px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B1B2B] text-sm font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-[#EA580C]" />
                  <span>
                    {lang === 'sl' ? 'Ustvari 5 zavihkov (?action=init)' : 'Initialize 5 Tabs (?action=init)'}
                  </span>
                </button>
              )}
            </div>

            {/* Live Connection Status Banner */}
            {syncStatus && (
              <div
                className={`rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed ${
                  syncStatus.tone === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : syncStatus.tone === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-950'
                      : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-start gap-2">
                  {syncStatus.tone === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  ) : syncStatus.tone === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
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
          </form>

          {/* Offline Queue Card */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-[#0B1B2B]">
                  {t.queueSectionTitle}
                </h2>
                <span className="font-mono tabular-nums text-sm font-bold text-[#EA580C]">
                  {queue.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'sl' ? 'Zadnja sinhronizacija:' : 'Last synced:'}{' '}
                <span className="font-mono tabular-nums text-slate-700">
                  {lastSyncedAt ? formatTimestampDDMM(lastSyncedAt, lang) : '—'}
                </span>
              </p>

              {queue.length === 0 ? (
                <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600">
                  {lang === 'sl'
                    ? 'Vse lokalne akcije so sinhronizirane. Preizkusite gumb "Simuliraj brez signala" v zgornji vrstici za test offline predaje.'
                    : 'All local actions are synced. Use "Simulate No Signal" in the top bar to test offline handovers.'}
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100 max-h-64 overflow-y-auto">
                  {queue.map((item) => (
                    <li key={item.id} className="py-2.5 text-sm">
                      <div className="font-semibold text-[#0B1B2B]">
                        {lang === 'sl' ? item.summarySl : item.summaryEn}
                      </div>
                      <div className="font-mono text-xs text-slate-400 mt-0.5 tabular-nums">
                        {formatTimestampDDMM(item.createdAt, lang)} · {item.action}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onSyncNow}
                disabled={!isEffectivelyOnline || isSyncing}
                className="w-full min-h-[48px] rounded-xl bg-[#0B1B2B] text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-40 transition"
              >
                {isSyncing ? t.syncing : t.flushQueueNow}
              </button>

              {queue.length > 0 && !confirmClearQueue && (
                <button
                  type="button"
                  onClick={() => setConfirmClearQueue(true)}
                  disabled={isSyncing}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'sl' ? 'Počisti čakalno vrsto' : 'Clear queue'} ({queue.length})
                  </span>
                </button>
              )}

              {queue.length > 0 && confirmClearQueue && (
                <div className="rounded-xl border border-red-300 bg-red-50 p-3 space-y-2">
                  <p className="text-xs font-semibold text-red-900 leading-relaxed">
                    {lang === 'sl'
                      ? `Ali ste prepričani? Odstranjenih bo ${queue.length} nesinhroniziranih zapisov iz lokalne čakalne vrste (uporabite le za zataknjene ali neveljavne dogodke).`
                      : `Are you sure? This removes ${queue.length} unsynced item(s) from the local queue (use only for stuck or invalid events).`}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClearQueue(false)}
                      className="min-h-[38px] rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearQueue(false);
                        onClearQueue();
                      }}
                      className="min-h-[38px] rounded-lg bg-red-700 hover:bg-red-800 text-xs font-extrabold text-white"
                    >
                      {lang === 'sl' ? 'Potrdi čiščenje' : 'Confirm clear'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'schema' && (
        <div className="space-y-6">
          {GOOGLE_SHEETS_SCHEMA.map((tab) => (
            <section
              key={tab.tabName}
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-base font-extrabold font-mono text-[#0B1B2B]">
                  {tab.tabName}
                </h2>
                <p className="text-xs text-slate-600">
                  {lang === 'sl' ? tab.purposeSl : tab.purposeEn}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-bold text-slate-500">
                      <th className="py-2.5 px-4">
                        {lang === 'sl' ? 'Stolpec (1. vrstica)' : 'Column Header (Row 1)'}
                      </th>
                      <th className="py-2.5 px-4">
                        {lang === 'sl' ? 'Primer zapisa' : 'Example Value'}
                      </th>
                      <th className="py-2.5 px-4">
                        {lang === 'sl' ? 'Opis' : 'Description'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tab.columns.map((col) => (
                      <tr key={col.column}>
                        <td className="py-2.5 px-4 font-mono text-xs font-bold text-[#0B1B2B] whitespace-nowrap">
                          {col.column}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#EA580C] whitespace-nowrap">
                          {col.example}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600">
                          {lang === 'sl' ? col.descriptionSl : col.descriptionEn}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {activeTab === 'code' && (
        <div className="rounded-2xl bg-[#0B1B2B] text-slate-100 border border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-sm font-bold text-white">
                google-apps-script/Code.gs
              </div>
              <div className="text-xs text-slate-400">
                {lang === 'sl'
                  ? 'GET (?action=sync, ?action=init) + POST (handover, checkin, checkout, batch_sync z LockService)'
                  : 'GET (?action=sync, ?action=init) + POST (handover, checkin, checkout, batch_sync with LockService)'}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white inline-flex items-center gap-2"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? t.copied : t.copyCode}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCode}
                className="min-h-[44px] px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-xs font-bold text-white inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{t.downloadCodeGs}</span>
              </button>
            </div>
          </div>

          <pre className="p-5 text-xs font-mono leading-relaxed overflow-x-auto max-h-[540px] text-slate-200">
            <code>{GAS_CODE_SOURCE}</code>
          </pre>
        </div>
      )}

      {activeTab === 'apk' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#0B1B2B]">
              {lang === 'sl'
                ? '1. Objava Google Apps Script kot Web App'
                : '1. Publish Google Apps Script as Web App'}
            </h2>
            <ol className="space-y-3 text-sm text-slate-700 list-decimal pl-5 leading-relaxed">
              <li>
                {lang === 'sl'
                  ? 'Odprite novo Google Preglednico in kliknite Razširitve → Apps Script.'
                  : 'Open a new Google Sheet and navigate to Extensions → Apps Script.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Zamenjajte vsebino datoteke Code.gs s kodo iz zavihka "Google Apps Script (Code.gs)" in shranite.'
                  : 'Replace Code.gs contents with the script from the Code.gs tab and save.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Opcijsko v Nastavitve projekta → Lastnosti skripta dodajte ključ APP_SECRET za dodatno zaščito API-ja.'
                  : 'Optionally add APP_SECRET in Project Settings → Script Properties for API protection.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Kliknite Uvedi (Deploy) → Nova uvedba → Spletna aplikacija (Web App). Nastavite: Izvedi kot: Jaz (Me) in Dostop: Kdorkoli (Anyone).'
                  : 'Click Deploy → New deployment → Web app. Set Execute as: Me and Who has access: Anyone.'}
              </li>
              <li>
                {lang === 'sl'
                  ? 'Odprite pridobljeni URL s pripono ?action=init, da skript samodejno ustvari vse 4 zavihke z oblikovanimi glavami, nato URL prilepite v zavihek Povezava.'
                  : 'Visit the URL with ?action=init once to auto-create all 4 formatted tabs, then paste the URL into the Connection tab.'}
              </li>
            </ol>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#0B1B2B]">
              {lang === 'sl'
                ? '2. Prevajanje projekta v Android .APK (Capacitor)'
                : '2. Build Android .APK Package (Capacitor)'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'sl'
                ? 'Projekt že vsebuje capacitor.config.ts (si.stefsola.app) in deluje tudi neposredno kot namestljiva offline PWA aplikacija na Androidu.'
                : 'This repository already includes capacitor.config.ts (si.stefsola.app) and works immediately as an installable offline Android PWA.'}
            </p>
            <pre className="rounded-xl bg-[#0B1B2B] text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
{`# 1. Namestitev Capacitor za Android
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. Produkcijski build spletne aplikacije
npm run build

# 3. Dodajanje Android projekta in sinhronizacija
npx cap add android
npx cap sync android

# 4. Prevajanje končne .apk datoteke (Debug ali Release)
cd android && ./gradlew assembleDebug
# APK lokacija: android/app/build/outputs/apk/debug/app-debug.apk`}
            </pre>
            <p className="text-xs text-slate-500">
              {lang === 'sl'
                ? 'Za podpisani produkcijski .apk odprite projekt z "npx cap open android" v Android Studio → Build → Generate Signed App Bundle / APK.'
                : 'For a signed release .apk, open in Android Studio via "npx cap open android" → Build → Generate Signed APK.'}
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
