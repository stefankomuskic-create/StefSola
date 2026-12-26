import {
  DEFAULT_CONFIG,
  INITIAL_ASSIGNMENTS,
  INITIAL_DATABASE,
  INITIAL_PROJECTS,
} from '../data/seedData';
import type {
  AttendanceStatus,
  AuditEvent,
  ChildRecord,
  InstructorProjectAssignment,
  OfflineQueueItem,
  ScheduleSlot,
  SchoolConfig,
  SkillLevel,
  SkiProject,
  SkiSchoolDatabase,
  UserAccount,
  UserRole,
} from '../types/skiSchool';
import {
  hashCredential,
  isHashedCredential,
  stripUserSecretsForSession,
} from '../utils/credentialCrypto';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12-hour field shift session expiry

const STORAGE_KEYS = {
  DB: 'stefsola_db_v4',
  DEMO_DB: 'stefsola_demo_db_v1',
  DEMO_MODE: 'stefsola_demo_mode_v1',
  SESSION: 'alpinsola_session_v1',
  DEMO_SESSION: 'stefsola_demo_session_v1',
  CONFIG: 'alpinsola_config_v1',
  LANG: 'alpinsola_lang_v1',
};

export function formatSlovenianTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function getTodayIsoDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function normalizeScheduleSlot(value: unknown): ScheduleSlot {
  const s = String(value || '').trim().toUpperCase();
  if (s === 'CEL_DAN' || s === 'DOPOLDAN' || s === 'POPOLDAN' || s === 'PO_URAH') return s;
  return 'CEL_DAN';
}

export function estimateDefaultPriceEur(slot: ScheduleSlot): number {
  if (slot === 'CEL_DAN') return 180;
  if (slot === 'DOPOLDAN' || slot === 'POPOLDAN') return 110;
  return 65;
}

function estimateBirthDateFromAge(age: number): string {
  const yr = Math.max(2005, new Date().getFullYear() - (age || 7));
  return `${yr}-05-15`;
}

function migrateChild(child: Partial<ChildRecord>, defaultProjectId = 'PRJ-KG'): ChildRecord {
  const fallbackDate = getTodayIsoDate();
  const slot = normalizeScheduleSlot(child.scheduleSlot);
  const defaultTimes: Record<ScheduleSlot, [string, string]> = {
    CEL_DAN: ['09:00', '15:00'],
    DOPOLDAN: ['09:00', '12:00'],
    POPOLDAN: ['13:00', '16:00'],
    PO_URAH: ['10:00', '12:00'],
  };
  const [defStart, defEnd] = defaultTimes[slot];
  const isPaid = child.paid !== undefined ? Boolean(child.paid) : true;
  const priceEur =
    typeof child.priceEur === 'number' && Number.isFinite(child.priceEur)
      ? child.priceEur
      : estimateDefaultPriceEur(slot);
  const age = Number(child.age) || 6;
  return {
    id: child.id || `OTR-${Date.now()}`,
    fullName: child.fullName || '',
    age,
    birthDate: child.birthDate || estimateBirthDateFromAge(age),
    projectId: child.projectId || defaultProjectId,
    parentName: child.parentName || '',
    parentPhone: child.parentPhone || '',
    secondaryPhone: child.secondaryPhone || '',
    skillLevel: child.skillLevel || 'Začetnik',
    rentalEquipment: Boolean(child.rentalEquipment),
    medicalNote: child.medicalNote || '',
    chairliftEscort: Boolean(child.chairliftEscort),
    diplomaNote: child.diplomaNote || '',
    groupName: child.groupName || '',
    currentInstructorId: child.currentInstructorId || '',
    currentInstructorName: child.currentInstructorName || '',
    status: child.status || 'Prijavljen',
    slopeLocation: child.slopeLocation || 'Otroški poligon',
    checkInTime: child.checkInTime || '',
    checkOutTime: child.checkOutTime || '',
    lastUpdated: child.lastUpdated || '',
    startDate: child.startDate || fallbackDate,
    endDate: child.endDate || child.startDate || fallbackDate,
    scheduleSlot: slot,
    startTime: child.startTime || defStart,
    endTime: child.endTime || defEnd,
    paid: isPaid,
    hasSkiPass: child.hasSkiPass !== undefined ? Boolean(child.hasSkiPass) : true,
    priceEur,
    paymentMethod: child.paymentMethod || (isPaid ? 'NAKAZILO' : 'NEPLACANO'),
    paidAt: child.paidAt || '',
    paidByInstructorId: child.paidByInstructorId || '',
    paidByInstructorName: child.paidByInstructorName || '',
    paymentNote: child.paymentNote || '',
  };
}

export function loadLocalDatabase(): SkiSchoolDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DB);
    if (!raw) return structuredClone(INITIAL_DATABASE);
    const parsed = JSON.parse(raw) as Partial<SkiSchoolDatabase>;
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.children)) {
      return structuredClone(INITIAL_DATABASE);
    }
    const projects =
      Array.isArray(parsed.projects) && parsed.projects.length > 0
        ? parsed.projects
        : structuredClone(INITIAL_PROJECTS);
    const assignments = Array.isArray(parsed.assignments)
      ? parsed.assignments
      : structuredClone(INITIAL_ASSIGNMENTS);
    const defaultProjId = projects[0]?.id || 'PRJ-KG';

    return {
      projects,
      assignments,
      substitutions: Array.isArray(parsed.substitutions) ? parsed.substitutions : [],
      users: parsed.users,
      children: parsed.children.map((c) => migrateChild(c, defaultProjId)),
      history: Array.isArray(parsed.history) ? parsed.history : [],
      queue: Array.isArray(parsed.queue) ? parsed.queue : [],
      lastSyncedAt: parsed.lastSyncedAt ?? null,
    };
  } catch {
    return structuredClone(INITIAL_DATABASE);
  }
}

export function saveLocalDatabase(db: SkiSchoolDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(db));
  } catch {
    // Ignore quota errors
  }
}

interface StoredSessionEnvelope {
  user: UserAccount;
  expiresAt: number;
}

export function loadSavedSession(): UserAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSessionEnvelope | UserAccount;
    if ('expiresAt' in parsed && 'user' in parsed) {
      if (Date.now() > Number(parsed.expiresAt)) {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
        return null;
      }
      return stripUserSecretsForSession(parsed.user);
    }
    // Migrate legacy raw UserAccount session safely by stripping secrets
    const sanitized = stripUserSecretsForSession(parsed as UserAccount);
    saveSession(sanitized);
    return sanitized;
  } catch {
    return null;
  }
}

export function saveSession(user: UserAccount | null): void {
  try {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    } else {
      const envelope: StoredSessionEnvelope = {
        user: stripUserSecretsForSession(user),
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(envelope));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadDemoModeFlag(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.DEMO_MODE) === '1';
  } catch {
    return false;
  }
}

export function saveDemoModeFlag(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(STORAGE_KEYS.DEMO_MODE, '1');
    } else {
      localStorage.removeItem(STORAGE_KEYS.DEMO_MODE);
    }
  } catch {
    // Ignore storage errors
  }
}

export function createFreshDemoDatabase(): SkiSchoolDatabase {
  return structuredClone(INITIAL_DATABASE);
}

export function loadDemoDatabase(): SkiSchoolDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_DB);
    if (!raw) return createFreshDemoDatabase();
    const parsed = JSON.parse(raw) as Partial<SkiSchoolDatabase>;
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.children)) {
      return createFreshDemoDatabase();
    }
    const projects =
      Array.isArray(parsed.projects) && parsed.projects.length > 0
        ? parsed.projects
        : structuredClone(INITIAL_PROJECTS);
    const assignments = Array.isArray(parsed.assignments)
      ? parsed.assignments
      : structuredClone(INITIAL_ASSIGNMENTS);
    const defaultProjId = projects[0]?.id || 'PRJ-KG';

    return {
      projects,
      assignments,
      substitutions: Array.isArray(parsed.substitutions) ? parsed.substitutions : [],
      users: parsed.users,
      children: parsed.children.map((c) => migrateChild(c, defaultProjId)),
      history: Array.isArray(parsed.history) ? parsed.history : [],
      queue: [],
      lastSyncedAt: parsed.lastSyncedAt ?? null,
    };
  } catch {
    return createFreshDemoDatabase();
  }
}

export function saveDemoDatabase(db: SkiSchoolDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DEMO_DB, JSON.stringify(db));
  } catch {
    // Ignore quota errors
  }
}

export function resetDemoDatabase(): SkiSchoolDatabase {
  const fresh = createFreshDemoDatabase();
  saveDemoDatabase(fresh);
  return fresh;
}

export function loadDemoSession(): UserAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_SESSION);
    return raw ? stripUserSecretsForSession(JSON.parse(raw) as UserAccount) : null;
  } catch {
    return null;
  }
}

export function saveDemoSession(user: UserAccount | null): void {
  try {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.DEMO_SESSION);
    } else {
      localStorage.setItem(
        STORAGE_KEYS.DEMO_SESSION,
        JSON.stringify(stripUserSecretsForSession(user)),
      );
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadSchoolConfig(): SchoolConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (!raw) return { ...DEFAULT_CONFIG };
    return { ...DEFAULT_CONFIG, ...(JSON.parse(raw) as Partial<SchoolConfig>) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveSchoolConfig(config: SchoolConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

function parseBoolYesNo(value: unknown): boolean {
  const s = String(value || '').trim().toUpperCase();
  return s === 'DA' || s === 'YES' || s === 'TRUE' || s === '1';
}

function normalizeStatus(value: unknown): AttendanceStatus {
  const s = String(value || '').trim();
  if (s === 'Na snegu' || s === 'Predan staršem' || s === 'Prijavljen') return s;
  return 'Prijavljen';
}

function normalizeSkill(value: unknown): SkillLevel {
  const s = String(value || '').trim();
  if (
    s === 'Neznan' ||
    s === 'Začetnik' ||
    s === 'Plug' ||
    s === 'Vzporedno' ||
    s === 'Napredno'
  ) {
    return s;
  }
  return 'Neznan';
}

function normalizeRole(value: unknown): UserRole {
  return String(value || '').trim().toUpperCase() === 'MANAGER' ? 'MANAGER' : 'UCITELJ';
}

export type GoogleUrlKind =
  | 'empty'
  | 'gas_exec'
  | 'gas_dev'
  | 'gas_editor'
  | 'spreadsheet'
  | 'invalid';

export function classifyGoogleUrl(rawUrl: string): GoogleUrlKind {
  const trimmed = rawUrl.trim();
  if (!trimmed) return 'empty';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return 'invalid';
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    if (host === 'script.google.com') {
      if (path.startsWith('/home/projects/') || path.startsWith('/d/')) return 'gas_editor';
      if (/^\/(a\/macros\/[^/]+\/s|macros\/s)\/[A-Za-z0-9_-]+\/dev\/?$/.test(path)) return 'gas_dev';
      if (/^\/(a\/macros\/[^/]+\/s|macros\/s)\/[A-Za-z0-9_-]+\/exec\/?$/.test(path)) return 'gas_exec';
      return 'invalid';
    }
    if (host === 'docs.google.com' && /^\/spreadsheets\/d\/(e\/)?[A-Za-z0-9_-]+/.test(path)) {
      return 'spreadsheet';
    }
    return 'invalid';
  } catch {
    return 'invalid';
  }
}

function extractSpreadsheetId(rawUrl: string): string | null {
  const match = rawUrl.trim().match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

interface ProxyJsonResult {
  ok: boolean;
  data?: unknown;
  text?: string;
  errorCode?: string;
  error?: string;
}

async function callGoogleProxy(opts: {
  url: string;
  method: 'GET' | 'POST';
  payload?: unknown;
  expect: 'json' | 'text';
}): Promise<ProxyJsonResult> {
  // 1. Primary path: server-side allowlisted proxy (eliminates browser CORS & 302 redirect "Failed to fetch")
  try {
    const proxyRes = await fetch('/api/google-proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: opts.url,
        method: opts.method,
        payload: opts.payload,
        expect: opts.expect,
      }),
    });

    const contentType = proxyRes.headers.get('content-type') || '';
    if (proxyRes.status !== 404 && contentType.includes('application/json')) {
      const json = (await proxyRes.json()) as ProxyJsonResult;
      return json;
    }
  } catch {
    // Fall through to direct fetch when running in a static/Capacitor APK without backend server
  }

  // 2. Fallback path for standalone static / Capacitor APK environments
  try {
    const res = await fetch(opts.url, {
      method: opts.method,
      headers:
        opts.method === 'POST'
          ? { 'Content-Type': 'text/plain;charset=utf-8' }
          : undefined,
      body:
        opts.method === 'POST' && opts.payload !== undefined
          ? JSON.stringify(opts.payload)
          : undefined,
    });
    if (!res.ok) {
      return { ok: false, errorCode: 'UPSTREAM_HTTP', error: `HTTP ${res.status}` };
    }
    const text = await res.text();
    const trimmed = text.trimStart().toLowerCase();
    if (trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html')) {
      return {
        ok: false,
        errorCode: 'AUTH_REQUIRED',
        error:
          'Google zahteva prijavo. V Google Apps Script nastavite Dostop: "Kdorkoli (Anyone)", pri Google Preglednici pa Deli → "Vsakdo s povezavo (Ogledovalec)".',
      };
    }
    if (opts.expect === 'text') {
      return { ok: true, text };
    }
    try {
      return { ok: true, data: JSON.parse(text) as unknown };
    } catch {
      return {
        ok: false,
        errorCode: 'INVALID_JSON',
        error: 'Strežnik ni vrnil veljavnega JSON odgovora. Preverite Web App URL (/exec).',
      };
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Napaka omrežja';
    if (rawMsg.toLowerCase().includes('failed to fetch')) {
      return {
        ok: false,
        errorCode: 'NETWORK_ERROR',
        error:
          'Brskalnik je blokiral povezavo (CORS / preusmeritev). Preverite, da URL konča na /exec in ima v Apps Script nastavljen dostop "Kdorkoli (Anyone)".',
      };
    }
    return { ok: false, errorCode: 'NETWORK_ERROR', error: rawMsg };
  }
}

export async function fetchGoogleTextViaProxy(
  url: string,
): Promise<{ ok: boolean; text?: string; errorCode?: string; error?: string }> {
  const res = await callGoogleProxy({ url, method: 'GET', expect: 'text' });
  if (!res.ok) {
    return { ok: false, errorCode: res.errorCode, error: res.error };
  }
  return { ok: true, text: res.text || '' };
}

function parseCsvToObjects(csvText: string): Record<string, string>[] {
  const rows: string[][] = [];
  let curRow: string[] = [];
  let curCell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (ch === '"') {
      if (inQuotes && csvText[i + 1] === '"') {
        curCell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      curRow.push(curCell.trim());
      curCell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && csvText[i + 1] === '\n') i++;
      curRow.push(curCell.trim());
      if (curRow.some((c) => c !== '')) rows.push(curRow);
      curRow = [];
      curCell = '';
    } else {
      curCell += ch;
    }
  }
  if (curCell !== '' || curRow.length > 0) {
    curRow.push(curCell.trim());
    if (curRow.some((c) => c !== '')) rows.push(curRow);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  return rows.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] ?? '';
    });
    return obj;
  });
}

function mapSheetsTablesToRecords(data: {
  Otroci: Record<string, string>[];
  Uporabniki: Record<string, string>[];
  Trenutno_Stanje: Record<string, string>[];
  Zgodovina_Dogodkov: Record<string, string>[];
  Projekti?: Record<string, string>[];
}): {
  users: UserAccount[];
  children: ChildRecord[];
  history: AuditEvent[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
} {
  const users: UserAccount[] = (data.Uporabniki || [])
    .filter((u) => u.ID_Uporabnika || u.Ime_Priimek)
    .map((u) => {
      const rawPin = (u.PIN_Hash || u.PIN || '').trim();
      const rawPass = (u.Geslo_Hash || '').trim();
      return {
        id: u.ID_Uporabnika || '',
        username: u.Uporabnisko_Ime || '',
        password: '',
        pin: '',
        passwordHash: isHashedCredential(rawPass) ? rawPass : undefined,
        pinHash: isHashedCredential(rawPin) ? rawPin : undefined,
        fullName: u.Ime_Priimek || '',
        role: normalizeRole(u.Vloga),
        phone: u.Telefon || '',
        currentSlope: u.Trenutna_Proga || 'Otroški poligon',
        groupName: u.Skupina || '',
        groupLevel: u.Nivo_Skupine ? normalizeSkill(u.Nivo_Skupine) : undefined,
        hourlyRateEur: u.Urna_Postavka ? Number(u.Urna_Postavka) || 25 : 25,
        active: u.Aktiven ? parseBoolYesNo(u.Aktiven) : true,
      };
    });

  const stateById = new Map<string, Record<string, string>>();
  (data.Trenutno_Stanje || []).forEach((st) => {
    if (st.ID_Otroka) stateById.set(st.ID_Otroka, st);
  });

  const today = getTodayIsoDate();
  const children: ChildRecord[] = (data.Otroci || [])
    .filter((c) => c.ID_Otroka || c.Ime_Priimek)
    .map((c) => {
      const st = stateById.get(c.ID_Otroka) || {};
      const slot = normalizeScheduleSlot(c.Termin_Tip);
      const isPaid = c.Placano ? parseBoolYesNo(c.Placano) : true;
      return migrateChild({
        id: c.ID_Otroka || '',
        fullName: c.Ime_Priimek || '',
        age: Number(c.Starost) || 6,
        birthDate: c.Datum_Rojstva || '',
        projectId: c.Projekt_ID || 'PRJ-KG',
        parentName: c.Ime_Starsa || '',
        parentPhone: c.Telefon_Starsa || '',
        secondaryPhone: c.Sekundarni_Telefon || '',
        skillLevel: normalizeSkill(c.Stopnja_Znanja),
        rentalEquipment: parseBoolYesNo(c.Izposojena_Oprema),
        medicalNote: c.Zdravstvena_Opomba || '',
        chairliftEscort: parseBoolYesNo(c.Spremstvo_Sedeznica),
        diplomaNote: c.Opomba_Diploma || '',
        groupName: c.Skupina || '',
        currentInstructorId: st.Trenutni_Ucitelj_ID || '',
        currentInstructorName: st.Trenutni_Ucitelj_Ime || '',
        status: normalizeStatus(st.Status),
        slopeLocation: st.Proga_Lokacija || 'Otroški poligon',
        checkInTime: st.Cas_Prevzema || '',
        checkOutTime: st.Cas_Oddaje || '',
        lastUpdated: st.Zadnja_Sprememba || '',
        startDate: c.Zacetek_Datum || today,
        endDate: c.Konec_Datum || c.Zacetek_Datum || today,
        scheduleSlot: slot,
        startTime: c.Ura_Od || '',
        endTime: c.Ura_Do || '',
        paid: isPaid,
        hasSkiPass: c.Smucarska_Karta ? parseBoolYesNo(c.Smucarska_Karta) : true,
        priceEur: c.Cena_EUR ? Number(c.Cena_EUR) : estimateDefaultPriceEur(slot),
        paymentMethod:
          c.Nacin_Placila === 'GOTOVINA' ||
          c.Nacin_Placila === 'KARTICA' ||
          c.Nacin_Placila === 'NAKAZILO' ||
          c.Nacin_Placila === 'NEPLACANO'
            ? c.Nacin_Placila
            : isPaid
              ? 'NAKAZILO'
              : 'NEPLACANO',
        paidAt: c.Cas_Placila || '',
        paidByInstructorName: c.Pobral_Ucitelj || '',
        paymentNote: c.Opomba_Placilo || '',
      });
    });

  const history: AuditEvent[] = (data.Zgodovina_Dogodkov || [])
    .filter((h) => h.Casovni_Zig || h.ID_Otroka)
    .map((h, idx) => ({
      id: h.Client_Event_ID || `GS-${idx}-${h.Casovni_Zig}`,
      timestamp: h.Casovni_Zig || '',
      childId: h.ID_Otroka || '',
      childName: h.Ime_Otroka || '',
      fromInstructor: h.Od_Ucitelja || '',
      toInstructor: h.K_Ucitelju || '',
      triggeredBy: h.Sprozil_Uporabnik || '',
      note: h.Opomba || '',
      eventType: (h.Tip_Dogodka as AuditEvent['eventType']) || 'PREDAJA',
      synced: true,
    }));

  const projects: SkiProject[] = [];
  const assignments: InstructorProjectAssignment[] = [];
  (data.Projekti || [])
    .filter((p) => p.ID_Projekta || p.Ime_Projekta)
    .forEach((p) => {
      const pid = String(p.ID_Projekta || '').trim();
      const loc = String(p.Lokacija || '').trim();
      if (!pid) return;
      projects.push({
        id: pid,
        name: String(p.Ime_Projekta || pid).trim(),
        location: loc || 'Kranjska Gora',
        startDate: String(p.Zacetek_Datum || today).slice(0, 10),
        endDate: String(p.Konec_Datum || p.Zacetek_Datum || today).slice(0, 10),
        notes: String(p.Opombe || '').trim(),
      });
      if (p.Razpored_JSON) {
        try {
          const parsed = JSON.parse(String(p.Razpored_JSON));
          if (Array.isArray(parsed)) {
            parsed.forEach((a: Record<string, unknown>) => {
              const instId = String(a.instructorId || '').trim();
              const dates = Array.isArray(a.dates)
                ? a.dates.map((d) => String(d).slice(0, 10)).filter(Boolean)
                : [];
              if (instId && dates.length > 0) {
                assignments.push({
                  id: String(a.id || `ASN-${instId}-${pid}`),
                  instructorId: instId,
                  projectId: pid,
                  location: String(a.location || loc || 'Kranjska Gora'),
                  dates: [...new Set(dates)].sort(),
                });
              }
            });
          }
        } catch {
          // Ignore malformed assignment JSON
        }
      }
    });

  return { users, children, history, projects, assignments };
}

function formatGasError(rawError?: string, errorCode?: string): string {
  if (errorCode === 'SECRET_NOT_CONFIGURED') {
    return 'V Google Apps Script še ni nastavljen APP_SECRET (Project Settings → Script Properties). Za varno produkcijsko sinhronizacijo nastavite APP_SECRET v Apps Script in v zavihku Povezava.';
  }
  if (errorCode === 'INVALID_SECRET') {
    return 'Napačen varnostni ključ (APP_SECRET). Preverite, da se ključ ujema s ključem v Google Apps Script (Project Settings → Script Properties).';
  }
  if (errorCode === 'UNAUTHORIZED') {
    return 'Seja je potekla ali manjka. Odjavite se in se ponovno prijavite za nadaljevanje zapisovanja v Google Sheets.';
  }
  if (errorCode === 'FORBIDDEN') {
    return 'To dejanje zahteva administratorske pravice (MANAGER).';
  }
  if (!rawError) return 'Neveljaven odgovor Google Apps Script strežnika.';
  const lower = rawError.toLowerCase();
  if (lower.includes('app_secret ni nastavljen')) {
    return rawError;
  }
  if (lower.includes('unauthorized') || lower.includes('varnostni žeton') || lower.includes('neveljaven app_secret')) {
    return 'Napačen varnostni ključ (APP_SECRET) ali potekla seja. Preverite ključ v Apps Script ali se ponovno prijavite.';
  }
  if (lower.includes('getsheetbyname') || lower.includes('getactivespreadsheet')) {
    return 'Apps Script ni povezan z Google Preglednico (skripta je bila ustvarjena samostojno namesto iz Preglednice). Rešitev: kopirajte posodobljeno kodo iz zavihka "Google Apps Script (Code.gs)" (vpišite SPREADSHEET_ID vaše preglednice ali pustite prazno, da jo ustvari sama), shranite in kliknite Uvedi → Upravljaj uvedbe → Uredi → Nova različica.';
  }
  if (lower.includes('neznana post akcija') || lower.includes('neznana akcija')) {
    return 'Vaš Google Apps Script uporablja starejšo verzijo Code.gs. Kopirajte posodobljeno kodo iz zavihka "Google Apps Script (Code.gs)" v Apps Script, shranite in kliknite Uvedi → Upravljaj uvedbe → Uredi (svinčnik) → Različica: Nova različica → Uvedi.';
  }
  return rawError;
}

export async function initGoogleSheetsTabs(
  config: SchoolConfig,
): Promise<{ ok: boolean; message?: string; error?: string }> {
  const kind = classifyGoogleUrl(config.gasWebAppUrl);
  if (kind === 'empty') {
    return { ok: false, error: 'Najprej vnesite Google Apps Script Web App URL (/exec).' };
  }
  if (kind === 'spreadsheet') {
    return {
      ok: false,
      error:
        'Prilepili ste povezavo do Google Preglednice. Za ustvarjanje zavihkov in dvosmerno sinhronizacijo potrebujete Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec).',
    };
  }
  if (kind === 'gas_dev') {
    return {
      ok: false,
      error:
        'Uporabili ste testni /dev URL. V Apps Script kliknite Uvedi → Nova uvedba → Spletna aplikacija in kopirajte naslov, ki se konča na /exec.',
    };
  }
  if (kind === 'gas_editor') {
    return {
      ok: false,
      error:
        'Prilepili ste naslov urejevalnika skripte. Kliknite Uvedi → Nova uvedba → Spletna aplikacija in kopirajte Web App URL (/exec).',
    };
  }
  if (kind !== 'gas_exec') {
    return {
      ok: false,
      error:
        'Neveljaven URL. Naslov mora biti oblike https://script.google.com/macros/s/.../exec.',
    };
  }

  const url = new URL(config.gasWebAppUrl.trim());
  url.searchParams.set('action', 'init');
  if (config.appSecret.trim()) {
    url.searchParams.set('secret', config.appSecret.trim());
  }

  const proxyRes = await callGoogleProxy({
    url: url.toString(),
    method: 'GET',
    expect: 'json',
  });

  if (!proxyRes.ok) {
    return { ok: false, error: proxyRes.error || 'Inicializacija zavihkov ni uspela.' };
  }

  const json = proxyRes.data as {
    ok?: boolean;
    message?: string;
    error?: string;
    errorCode?: string;
  } | undefined;
  if (!json?.ok) {
    return { ok: false, error: formatGasError(json?.error, json?.errorCode) };
  }
  return {
    ok: true,
    message: json.message || 'Vsi 5 zavihkov Google Preglednice so pripravljeni.',
  };
}

export async function fetchFromGoogleSheets(config: SchoolConfig): Promise<{
  ok: boolean;
  users?: UserAccount[];
  children?: ChildRecord[];
  history?: AuditEvent[];
  projects?: SkiProject[];
  assignments?: InstructorProjectAssignment[];
  readOnlyMode?: boolean;
  warning?: string;
  error?: string;
}> {
  const trimmedUrl = config.gasWebAppUrl.trim();
  if (!trimmedUrl) {
    return { ok: false, error: 'URL Google Apps Script ni nastavljen.' };
  }

  const kind = classifyGoogleUrl(trimmedUrl);

  if (kind === 'gas_editor') {
    return {
      ok: false,
      error:
        'Prilepili ste URL urejevalnika skripte. V Apps Script kliknite Uvedi (Deploy) → Nova uvedba → Spletna aplikacija in prilepite Web App URL, ki se konča na /exec.',
    };
  }

  if (kind === 'gas_dev') {
    return {
      ok: false,
      error:
        'Uporabili ste testni /dev URL, ki ne deluje brez prijave. Kliknite Uvedi (Deploy) → Nova uvedba → Spletna aplikacija in uporabite URL s končnico /exec.',
    };
  }

  if (kind === 'spreadsheet') {
    const sheetId = extractSpreadsheetId(trimmedUrl);
    if (!sheetId) {
      return {
        ok: false,
        error:
          'Neveljavna povezava Google Preglednice. Za dvosmerno sinhronizacijo uporabite Apps Script URL (/exec).',
      };
    }

    const fetchTab = async (tabName: string) => {
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`;
      const res = await fetchGoogleTextViaProxy(csvUrl);
      if (!res.ok) return { ok: false as const, error: res.error, errorCode: res.errorCode };
      return { ok: true as const, rows: parseCsvToObjects(res.text || '') };
    };

    const [otrociRes, uporabnikiRes, stanjeRes, zgodovinaRes, projektiRes] = await Promise.all([
      fetchTab('Otroci'),
      fetchTab('Uporabniki'),
      fetchTab('Trenutno_Stanje'),
      fetchTab('Zgodovina_Dogodkov'),
      fetchTab('Projekti'),
    ]);

    if (!otrociRes.ok) {
      return {
        ok: false,
        error:
          otrociRes.errorCode === 'AUTH_REQUIRED'
            ? 'Prilepili ste povezavo do zasebne Google Preglednice. Za polno 2-smerno sinhronizacijo objavite Apps Script (zavihek Code.gs) in prilepite /exec URL — ali pa za branje v Google Sheets nastavite Deli → "Vsakdo s povezavo (Ogledovalec)".'
            : otrociRes.error ||
              'Branje Google Preglednice ni uspelo. Za polno sinhronizacijo uporabite Apps Script URL (/exec).',
      };
    }

    const otrociRows = otrociRes.rows;
    const hasExpectedSchema =
      otrociRows.length === 0 ||
      'ID_Otroka' in otrociRows[0] ||
      'Ime_Priimek' in otrociRows[0];

    if (!hasExpectedSchema) {
      return {
        ok: false,
        error:
          'V tej Google Preglednici ni zavihkov ŠtefŠole (Otroci, Uporabniki, Trenutno_Stanje, Zgodovina_Dogodkov, Projekti). Če želite uvoziti svoj seznam otrok, uporabite gumb "Uvoz otrok" na Nadzorni plošči; za sinhronizacijo pa namestite Code.gs (Apps Script /exec).',
      };
    }

    const mapped = mapSheetsTablesToRecords({
      Otroci: otrociRows,
      Uporabniki: uporabnikiRes.ok ? uporabnikiRes.rows : [],
      Trenutno_Stanje: stanjeRes.ok ? stanjeRes.rows : [],
      Zgodovina_Dogodkov: zgodovinaRes.ok ? zgodovinaRes.rows : [],
      Projekti: projektiRes.ok ? projektiRes.rows : [],
    });

    return {
      ok: true,
      ...mapped,
      readOnlyMode: true,
      warning:
        'Povezano v načinu SAMO BRANJE (neposredna Google Preglednica). Za zapisovanje predaj in plačil nazaj v preglednico uporabite Apps Script Web App URL (/exec).',
    };
  }

  if (kind !== 'gas_exec') {
    return {
      ok: false,
      error:
        'Neveljaven URL. Prilepite Google Apps Script Web App URL oblike https://script.google.com/macros/s/.../exec.',
    };
  }

  try {
    const url = new URL(trimmedUrl);
    url.searchParams.set('action', 'sync');
    if (config.appSecret.trim()) {
      url.searchParams.set('secret', config.appSecret.trim());
    }

    const proxyRes = await callGoogleProxy({
      url: url.toString(),
      method: 'GET',
      expect: 'json',
    });

    if (!proxyRes.ok) {
      return { ok: false, error: proxyRes.error || 'Napaka sinhronizacije.' };
    }

    const json = proxyRes.data as {
      ok: boolean;
      error?: string;
      errorCode?: string;
      data?: {
        Otroci: Record<string, string>[];
        Uporabniki: Record<string, string>[];
        Trenutno_Stanje: Record<string, string>[];
        Zgodovina_Dogodkov: Record<string, string>[];
        Projekti?: Record<string, string>[];
      };
      otroci?: Record<string, string>[];
      uporabniki?: Record<string, string>[];
      trenutnoStanje?: Record<string, string>[];
      zgodovina?: Record<string, string>[];
      projekti?: Record<string, string>[];
    };

    if (!json?.ok) {
      return { ok: false, error: formatGasError(json?.error, json?.errorCode) };
    }

    const tables = json.data || {
      Otroci: json.otroci || [],
      Uporabniki: json.uporabniki || [],
      Trenutno_Stanje: json.trenutnoStanje || [],
      Zgodovina_Dogodkov: json.zgodovina || [],
      Projekti: json.projekti || [],
    };

    const mapped = mapSheetsTablesToRecords(tables);
    return { ok: true, ...mapped };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Napaka omrežja' };
  }
}

export async function pushQueueToGoogleSheets(
  config: SchoolConfig,
  queue: OfflineQueueItem[],
  sessionToken?: string | null,
): Promise<{ ok: boolean; skippedReadOnly?: boolean; error?: string; errorCode?: string }> {
  const trimmedUrl = config.gasWebAppUrl.trim();
  if (!trimmedUrl || queue.length === 0) {
    return { ok: true };
  }

  const kind = classifyGoogleUrl(trimmedUrl);
  if (kind === 'spreadsheet') {
    return { ok: true, skippedReadOnly: true };
  }
  if (kind === 'gas_editor') {
    return {
      ok: false,
      error:
        'Prilepili ste URL urejevalnika skripte. Objavite skripto kot Web App (Uvedi → Nova uvedba) in prilepite URL s končnico /exec.',
    };
  }
  if (kind === 'gas_dev') {
    return {
      ok: false,
      error:
        'Testni /dev URL ne podpira sinhronizacije brez prijave. Uporabite produkcijski Web App URL (/exec).',
    };
  }
  if (kind !== 'gas_exec') {
    return {
      ok: false,
      error:
        'Neveljaven Google Apps Script URL. Naslov se mora končati na /exec.',
    };
  }

  const proxyRes = await callGoogleProxy({
    url: trimmedUrl,
    method: 'POST',
    expect: 'json',
    payload: {
      action: 'batch_sync',
      secret: config.appSecret.trim(),
      sessionToken: sessionToken || '',
      events: queue.map((item) => ({
        ...item.payload,
        id: item.id,
        clientEventId: item.id,
        action: item.action,
        payload: item.payload,
      })),
    },
  });

  if (!proxyRes.ok) {
    return { ok: false, error: proxyRes.error || 'Zapisovanje v Google Sheets ni uspelo.' };
  }

  const json = proxyRes.data as {
    ok?: boolean;
    error?: string;
    errorCode?: string;
    results?: Array<{ ok?: boolean; error?: string; errorCode?: string; action?: string }>;
  } | undefined;

  if (!json?.ok) {
    return {
      ok: false,
      errorCode: json?.errorCode,
      error: formatGasError(json?.error, json?.errorCode),
    };
  }

  if (Array.isArray(json.results)) {
    const failedEvent = json.results.find((r) => r && r.ok === false);
    if (failedEvent) {
      return {
        ok: false,
        errorCode: failedEvent.errorCode,
        error: formatGasError(
          failedEvent.error || 'Zapis dogodka v Google Sheets ni uspel.',
          failedEvent.errorCode,
        ),
      };
    }
  }

  return { ok: true };
}

export async function authenticateWithGoogleSheets(
  config: SchoolConfig,
  credentials: { pin?: string; username?: string; password?: string },
): Promise<{ ok: boolean; user?: UserAccount; sessionToken?: string; error?: string }> {
  const trimmedUrl = config.gasWebAppUrl.trim();
  if (!trimmedUrl || classifyGoogleUrl(trimmedUrl) !== 'gas_exec') {
    return { ok: false, error: 'Google Apps Script URL (/exec) ni nastavljen.' };
  }

  const proxyRes = await callGoogleProxy({
    url: trimmedUrl,
    method: 'POST',
    expect: 'json',
    payload: {
      action: 'login',
      secret: config.appSecret.trim(),
      pin: credentials.pin?.trim() || '',
      username: credentials.username?.trim().toLowerCase() || '',
      password: credentials.password?.trim() || '',
    },
  });

  if (!proxyRes.ok) {
    return { ok: false, error: proxyRes.error || 'Prijava na strežnik ni uspela.' };
  }

  const json = proxyRes.data as {
    ok?: boolean;
    error?: string;
    errorCode?: string;
    sessionToken?: string;
    user?: Record<string, string | number | boolean>;
  } | undefined;

  if (!json?.ok || !json.user) {
    return {
      ok: false,
      error: formatGasError(json?.error || 'Napačni prijavni podatki ali PIN.', json?.errorCode),
    };
  }

  const u = json.user;
  const str = (v: unknown, fb = '') => (v !== undefined && v !== null ? String(v) : fb);
  const serverPinHash = str(u.PIN_Hash).trim();
  const offlinePinHash = isHashedCredential(serverPinHash)
    ? serverPinHash
    : credentials.pin?.trim()
      ? await hashCredential(credentials.pin.trim())
      : undefined;
  const offlinePasswordHash = credentials.password?.trim()
    ? await hashCredential(credentials.password.trim())
    : undefined;

  const account: UserAccount = {
    id: str(u.id || u.ID_Uporabnika) || `USR-${Date.now()}`,
    username: str(u.username || u.Uporabnisko_Ime) || credentials.username?.trim().toLowerCase() || '',
    password: '',
    pin: '',
    passwordHash: offlinePasswordHash,
    pinHash: offlinePinHash,
    fullName: str(u.fullName || u.Ime_Priimek || u.username || u.Uporabnisko_Ime) || 'Uporabnik',
    role: normalizeRole(str(u.role || u.Vloga)),
    phone: str(u.phone || u.Telefon),
    currentSlope: str(u.currentSlope || u.Trenutna_Proga) || 'Otroški poligon',
    groupName: str(u.groupName || u.Skupina),
    groupLevel: str(u.groupLevel || u.Nivo_Skupine)
      ? normalizeSkill(str(u.groupLevel || u.Nivo_Skupine))
      : undefined,
    hourlyRateEur: Number(u.hourlyRateEur ?? u.Urna_Postavka) || 25,
    active:
      typeof u.active === 'boolean'
        ? u.active
        : u.Aktiven
          ? parseBoolYesNo(str(u.Aktiven))
          : true,
  };

  return { ok: true, user: account, sessionToken: json.sessionToken };
}

export async function logoutFromGoogleSheets(
  config: SchoolConfig,
  sessionToken?: string | null,
): Promise<void> {
  const trimmedUrl = config.gasWebAppUrl.trim();
  if (!trimmedUrl || !sessionToken || classifyGoogleUrl(trimmedUrl) !== 'gas_exec') return;
  try {
    await callGoogleProxy({
      url: trimmedUrl,
      method: 'POST',
      expect: 'json',
      payload: {
        action: 'logout',
        secret: config.appSecret.trim(),
        sessionToken,
      },
    });
  } catch {
    // Best-effort token revocation
  }
}



