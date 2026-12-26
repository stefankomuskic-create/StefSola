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
const SESSION_TOKEN_TTL_MS = 6 * 60 * 60 * 1000; // Matches 6-hour Apps Script CacheService TTL

const STORAGE_KEYS = {
  DB: 'stefsola_db_v4',
  DEMO_DB: 'stefsola_demo_db_v1',
  DEMO_MODE: 'stefsola_demo_mode_v1',
  SESSION: 'alpinsola_session_v1',
  SESSION_TOKEN: 'stefsola_session_token_v1',
  DEMO_SESSION: 'stefsola_demo_session_v1',
  CONFIG: 'alpinsola_config_v1',
  LANG: 'alpinsola_lang_v1',
};

const SHEET_ERROR_RE = /^#(ERROR!|NAME\?|VALUE!|REF!|N\/A|DIV\/0!|NUM!)$/i;

/**
 * Defensively coerces any value coming from Google Sheets (which may be a number like 386,
 * null, boolean, or a Sheets formula error like #ERROR!) into a clean JS string.
 */
export function safeStr(val: unknown, fallback = ''): string {
  if (val === null || val === undefined) return fallback;
  let str = String(val);
  if (str.startsWith("'")) {
    str = str.slice(1);
  }
  const trimmed = str.trim();
  if (!trimmed || SHEET_ERROR_RE.test(trimmed)) return fallback;
  return trimmed;
}

/**
 * Extracts a calendar YYYY-MM-DD date string without timezone shifts.
 * Handles 'YYYY-MM-DD', 'YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DDTHH:mm:ss...', and 'DD.MM.YYYY'.
 */
export function normalizeDateIso(val: unknown, fallback: string): string {
  const str = safeStr(val);
  if (!str) return fallback;
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }
  const euMatch = str.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/);
  if (euMatch) {
    const dd = euMatch[1].padStart(2, '0');
    const mm = euMatch[2].padStart(2, '0');
    return `${euMatch[3]}-${mm}-${dd}`;
  }
  return fallback;
}

/**
 * Extracts a clean HH:mm time string from Sheets values like '1899-12-30 09:00:00',
 * '1899-12-30T09:00:00.000Z', '09:00:00', '9:00', or '09:00'.
 */
export function normalizeTimeHHMM(val: unknown, fallback: string): string {
  const str = safeStr(val);
  if (!str) return fallback;
  const match = str.match(/(?:^|[ T])(\d{1,2}):(\d{2})/);
  if (match) {
    const hh = Number(match[1]);
    const mm = Number(match[2]);
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }
  }
  return fallback;
}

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
  const s = safeStr(value).toUpperCase();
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
  const startDate = normalizeDateIso(child.startDate, fallbackDate);
  const endDate = normalizeDateIso(child.endDate, startDate);
  const normalizedBirthDate = normalizeDateIso(child.birthDate, '');
  return {
    id: safeStr(child.id, `OTR-${Date.now()}`),
    fullName: safeStr(child.fullName),
    age,
    birthDate: normalizedBirthDate || estimateBirthDateFromAge(age),
    projectId: safeStr(child.projectId, defaultProjectId),
    parentName: safeStr(child.parentName),
    parentPhone: safeStr(child.parentPhone),
    secondaryPhone: safeStr(child.secondaryPhone),
    skillLevel: (safeStr(child.skillLevel) as SkillLevel) || 'Začetnik',
    rentalEquipment: Boolean(child.rentalEquipment),
    medicalNote: safeStr(child.medicalNote),
    chairliftEscort: Boolean(child.chairliftEscort),
    diplomaNote: safeStr(child.diplomaNote),
    groupName: safeStr(child.groupName),
    currentInstructorId: safeStr(child.currentInstructorId),
    currentInstructorName: safeStr(child.currentInstructorName),
    status: (safeStr(child.status) as AttendanceStatus) || 'Prijavljen',
    slopeLocation: safeStr(child.slopeLocation, 'Otroški poligon'),
    checkInTime: safeStr(child.checkInTime),
    checkOutTime: safeStr(child.checkOutTime),
    lastUpdated: safeStr(child.lastUpdated),
    startDate,
    endDate,
    scheduleSlot: slot,
    startTime: normalizeTimeHHMM(child.startTime, defStart),
    endTime: normalizeTimeHHMM(child.endTime, defEnd),
    paid: isPaid,
    hasSkiPass: child.hasSkiPass !== undefined ? Boolean(child.hasSkiPass) : true,
    priceEur,
    paymentMethod: child.paymentMethod || (isPaid ? 'NAKAZILO' : 'NEPLACANO'),
    paidAt: safeStr(child.paidAt),
    paidByInstructorId: safeStr(child.paidByInstructorId),
    paidByInstructorName: safeStr(child.paidByInstructorName),
    paymentNote: safeStr(child.paymentNote),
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
    const today = getTodayIsoDate();
    const projects =
      Array.isArray(parsed.projects) && parsed.projects.length > 0
        ? parsed.projects.map((p) => {
            const start = normalizeDateIso(p.startDate, today);
            return {
              ...p,
              id: safeStr(p.id, 'PRJ-KG'),
              name: safeStr(p.name, 'Projekt'),
              location: safeStr(p.location, 'Kranjska Gora'),
              startDate: start,
              endDate: normalizeDateIso(p.endDate, start),
              notes: safeStr(p.notes),
            };
          })
        : structuredClone(INITIAL_PROJECTS);
    const assignments = Array.isArray(parsed.assignments)
      ? parsed.assignments
      : structuredClone(INITIAL_ASSIGNMENTS);
    const defaultProjId = projects[0]?.id || 'PRJ-KG';

    const sanitizedUsers: UserAccount[] = parsed.users.map((u) => ({
      ...u,
      id: safeStr(u.id),
      username: safeStr(u.username),
      fullName: safeStr(u.fullName),
      phone: safeStr(u.phone),
      currentSlope: safeStr(u.currentSlope, 'Otroški poligon'),
      groupName: safeStr(u.groupName),
    }));

    return {
      projects,
      assignments,
      substitutions: Array.isArray(parsed.substitutions) ? parsed.substitutions : [],
      users: sanitizedUsers,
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

interface StoredSessionTokenEnvelope {
  token: string;
  issuedAt: number;
  expiresAt: number;
}

export function loadSavedSessionToken(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION_TOKEN);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSessionTokenEnvelope>;
    if (!parsed.token || typeof parsed.token !== 'string') {
      localStorage.removeItem(STORAGE_KEYS.SESSION_TOKEN);
      return null;
    }
    if (parsed.expiresAt && Date.now() > Number(parsed.expiresAt)) {
      localStorage.removeItem(STORAGE_KEYS.SESSION_TOKEN);
      return null;
    }
    return parsed.token;
  } catch {
    return null;
  }
}

export function saveSessionToken(token: string | null): void {
  try {
    if (!token) {
      localStorage.removeItem(STORAGE_KEYS.SESSION_TOKEN);
    } else {
      const now = Date.now();
      const envelope: StoredSessionTokenEnvelope = {
        token,
        issuedAt: now,
        expiresAt: now + SESSION_TOKEN_TTL_MS,
      };
      localStorage.setItem(STORAGE_KEYS.SESSION_TOKEN, JSON.stringify(envelope));
    }
  } catch {
    // Ignore storage errors
  }
}

export function saveSession(user: UserAccount | null): void {
  try {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      localStorage.removeItem(STORAGE_KEYS.SESSION_TOKEN);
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
  // 1. Optional server-side proxy path — only used when explicitly enabled via VITE_USE_GOOGLE_PROXY=true.
  // Static hosts (Netlify, GitHub Pages, Capacitor APK) call Apps Script /exec directly to avoid noisy 404s.
  const useServerProxy = import.meta.env.VITE_USE_GOOGLE_PROXY === 'true';
  if (useServerProxy) {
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
      // Fall through to direct fetch
    }
  }

  // 2. Direct fetch to Google Apps Script / Google Sheets endpoint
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
  Otroci: Record<string, unknown>[];
  Uporabniki: Record<string, unknown>[];
  Trenutno_Stanje: Record<string, unknown>[];
  Zgodovina_Dogodkov: Record<string, unknown>[];
  Projekti?: Record<string, unknown>[];
}): {
  users: UserAccount[];
  children: ChildRecord[];
  history: AuditEvent[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
} {
  const today = getTodayIsoDate();

  const projects: SkiProject[] = [];
  const assignments: InstructorProjectAssignment[] = [];
  (data.Projekti || [])
    .filter((p) => safeStr(p.ID_Projekta) || safeStr(p.Ime_Projekta))
    .forEach((p) => {
      const pid = safeStr(p.ID_Projekta);
      const loc = safeStr(p.Lokacija);
      if (!pid) return;
      const startDate = normalizeDateIso(p.Zacetek_Datum, today);
      const endDate = normalizeDateIso(p.Konec_Datum, startDate);
      projects.push({
        id: pid,
        name: safeStr(p.Ime_Projekta, pid),
        location: loc || 'Kranjska Gora',
        startDate,
        endDate,
        notes: safeStr(p.Opombe),
      });
      const rawJson = safeStr(p.Razpored_JSON);
      if (rawJson) {
        try {
          const parsed = JSON.parse(rawJson);
          if (Array.isArray(parsed)) {
            parsed.forEach((a: Record<string, unknown>) => {
              const instId = safeStr(a.instructorId);
              const dates = Array.isArray(a.dates)
                ? a.dates
                    .map((d) => normalizeDateIso(d, ''))
                    .filter(Boolean)
                : [];
              if (instId && dates.length > 0) {
                assignments.push({
                  id: safeStr(a.id, `ASN-${instId}-${pid}`),
                  instructorId: instId,
                  projectId: pid,
                  location: safeStr(a.location, loc || 'Kranjska Gora'),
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

  const defaultProjectId = projects[0]?.id || 'PRJ-KG';

  const users: UserAccount[] = (data.Uporabniki || [])
    .filter((u) => safeStr(u.ID_Uporabnika) || safeStr(u.Ime_Priimek))
    .map((u) => {
      const rawPin = safeStr(u.PIN_Hash || u.PIN);
      const rawPass = safeStr(u.Geslo_Hash);
      const groupLevelStr = safeStr(u.Nivo_Skupine);
      const activeStr = safeStr(u.Aktiven);
      return {
        id: safeStr(u.ID_Uporabnika),
        username: safeStr(u.Uporabnisko_Ime),
        password: '',
        pin: '',
        passwordHash: isHashedCredential(rawPass) ? rawPass : undefined,
        pinHash: isHashedCredential(rawPin) ? rawPin : undefined,
        fullName: safeStr(u.Ime_Priimek),
        role: normalizeRole(safeStr(u.Vloga)),
        phone: safeStr(u.Telefon),
        currentSlope: safeStr(u.Trenutna_Proga, 'Otroški poligon'),
        groupName: safeStr(u.Skupina),
        groupLevel: groupLevelStr ? normalizeSkill(groupLevelStr) : undefined,
        hourlyRateEur: u.Urna_Postavka !== '' && u.Urna_Postavka !== undefined ? Number(u.Urna_Postavka) || 25 : 25,
        active: activeStr ? parseBoolYesNo(activeStr) : true,
      };
    });

  const stateById = new Map<string, Record<string, unknown>>();
  (data.Trenutno_Stanje || []).forEach((st) => {
    const cid = safeStr(st.ID_Otroka);
    if (cid) stateById.set(cid, st);
  });

  const children: ChildRecord[] = (data.Otroci || [])
    .filter((c) => safeStr(c.ID_Otroka) || safeStr(c.Ime_Priimek))
    .map((c) => {
      const cid = safeStr(c.ID_Otroka);
      const st = stateById.get(cid) || {};
      const slot = normalizeScheduleSlot(c.Termin_Tip);
      const paidRaw = safeStr(c.Placano);
      const isPaid = paidRaw ? parseBoolYesNo(paidRaw) : true;
      const skiPassRaw = safeStr(c.Smucarska_Karta);
      const payMethodRaw = safeStr(c.Nacin_Placila).toUpperCase();
      const startDate = normalizeDateIso(c.Zacetek_Datum, today);
      const endDate = normalizeDateIso(c.Konec_Datum, startDate);
      return migrateChild(
        {
          id: cid,
          fullName: safeStr(c.Ime_Priimek),
          age: Number(c.Starost) || 6,
          birthDate: normalizeDateIso(c.Datum_Rojstva, ''),
          projectId: safeStr(c.ID_Projekta || c.Projekt_ID, defaultProjectId),
          parentName: safeStr(c.Ime_Starsa),
          parentPhone: safeStr(c.Telefon_Starsa),
          secondaryPhone: safeStr(c.Sekundarni_Telefon),
          skillLevel: normalizeSkill(safeStr(c.Stopnja_Znanja)),
          rentalEquipment: parseBoolYesNo(safeStr(c.Izposojena_Oprema)),
          medicalNote: safeStr(c.Zdravstvena_Opomba),
          chairliftEscort: parseBoolYesNo(safeStr(c.Spremstvo_Sedeznica)),
          diplomaNote: safeStr(c.Opomba_Diploma),
          groupName: safeStr(c.Skupina),
          currentInstructorId: safeStr(st.Trenutni_Ucitelj_ID),
          currentInstructorName: safeStr(st.Trenutni_Ucitelj_Ime),
          status: normalizeStatus(safeStr(st.Status)),
          slopeLocation: safeStr(st.Proga_Lokacija, 'Otroški poligon'),
          checkInTime: safeStr(st.Cas_Prevzema),
          checkOutTime: safeStr(st.Cas_Oddaje),
          lastUpdated: safeStr(st.Zadnja_Sprememba),
          startDate,
          endDate,
          scheduleSlot: slot,
          startTime: normalizeTimeHHMM(c.Ura_Od, ''),
          endTime: normalizeTimeHHMM(c.Ura_Do, ''),
          paid: isPaid,
          hasSkiPass: skiPassRaw ? parseBoolYesNo(skiPassRaw) : true,
          priceEur:
            c.Cena_EUR !== '' && c.Cena_EUR !== undefined && Number.isFinite(Number(c.Cena_EUR))
              ? Number(c.Cena_EUR)
              : estimateDefaultPriceEur(slot),
          paymentMethod:
            payMethodRaw === 'GOTOVINA' ||
            payMethodRaw === 'KARTICA' ||
            payMethodRaw === 'NAKAZILO' ||
            payMethodRaw === 'NEPLACANO'
              ? payMethodRaw
              : isPaid
                ? 'NAKAZILO'
                : 'NEPLACANO',
          paidAt: safeStr(c.Cas_Placila),
          paidByInstructorName: safeStr(c.Pobral_Ucitelj),
          paymentNote: safeStr(c.Opomba_Placilo),
        },
        defaultProjectId,
      );
    });

  const history: AuditEvent[] = (data.Zgodovina_Dogodkov || [])
    .filter((h) => safeStr(h.Casovni_Zig) || safeStr(h.ID_Otroka))
    .map((h, idx) => {
      const ts = safeStr(h.Casovni_Zig);
      return {
        id: safeStr(h.Client_Event_ID, `GS-${idx}-${ts}`),
        timestamp: ts,
        childId: safeStr(h.ID_Otroka),
        childName: safeStr(h.Ime_Otroka),
        fromInstructor: safeStr(h.Od_Ucitelja),
        toInstructor: safeStr(h.K_Ucitelju),
        triggeredBy: safeStr(h.Sprozil_Uporabnik),
        note: safeStr(h.Opomba),
        eventType: (safeStr(h.Tip_Dogodka) as AuditEvent['eventType']) || 'PREDAJA',
        synced: true,
      };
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
  if (errorCode === 'UNAUTHORIZED' || errorCode === 'SESSION_EXPIRED') {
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
  const serverPinHash = safeStr(u.PIN_Hash);
  const offlinePinHash = isHashedCredential(serverPinHash)
    ? serverPinHash
    : credentials.pin?.trim()
      ? await hashCredential(credentials.pin.trim())
      : undefined;
  const offlinePasswordHash = credentials.password?.trim()
    ? await hashCredential(credentials.password.trim())
    : undefined;

  const account: UserAccount = {
    id: safeStr(u.id || u.ID_Uporabnika, `USR-${Date.now()}`),
    username: safeStr(u.username || u.Uporabnisko_Ime, credentials.username?.trim().toLowerCase() || ''),
    password: '',
    pin: '',
    passwordHash: offlinePasswordHash,
    pinHash: offlinePinHash,
    fullName: safeStr(u.fullName || u.Ime_Priimek || u.username || u.Uporabnisko_Ime, 'Uporabnik'),
    role: normalizeRole(safeStr(u.role || u.Vloga)),
    phone: safeStr(u.phone || u.Telefon),
    currentSlope: safeStr(u.currentSlope || u.Trenutna_Proga, 'Otroški poligon'),
    groupName: safeStr(u.groupName || u.Skupina),
    groupLevel: safeStr(u.groupLevel || u.Nivo_Skupine)
      ? normalizeSkill(safeStr(u.groupLevel || u.Nivo_Skupine))
      : undefined,
    hourlyRateEur: Number(u.hourlyRateEur ?? u.Urna_Postavka) || 25,
    active:
      typeof u.active === 'boolean'
        ? u.active
        : safeStr(u.Aktiven)
          ? parseBoolYesNo(safeStr(u.Aktiven))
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



