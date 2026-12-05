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
  OfflineQueueItem,
  ScheduleSlot,
  SchoolConfig,
  SkillLevel,
  SkiSchoolDatabase,
  UserAccount,
  UserRole,
} from '../types/skiSchool';

const STORAGE_KEYS = {
  DB: 'stefsola_db_v4',
  SESSION: 'alpinsola_session_v1',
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

export function loadSavedSession(): UserAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    return raw ? (JSON.parse(raw) as UserAccount) : null;
  } catch {
    return null;
  }
}

export function saveSession(user: UserAccount | null): void {
  try {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    } else {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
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

export async function fetchFromGoogleSheets(config: SchoolConfig): Promise<{
  ok: boolean;
  users?: UserAccount[];
  children?: ChildRecord[];
  history?: AuditEvent[];
  error?: string;
}> {
  if (!config.gasWebAppUrl.trim()) {
    return { ok: false, error: 'URL Google Apps Script ni nastavljen.' };
  }

  try {
    const url = new URL(config.gasWebAppUrl.trim());
    url.searchParams.set('action', 'sync');
    if (config.appSecret.trim()) {
      url.searchParams.set('secret', config.appSecret.trim());
    }

    const res = await fetch(url.toString(), { method: 'GET' });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as {
      ok: boolean;
      error?: string;
      data?: {
        Otroci: Record<string, string>[];
        Uporabniki: Record<string, string>[];
        Trenutno_Stanje: Record<string, string>[];
        Zgodovina_Dogodkov: Record<string, string>[];
      };
    };

    if (!json.ok || !json.data) {
      return { ok: false, error: json.error || 'Neveljaven odgovor strežnika.' };
    }

    const users: UserAccount[] = (json.data.Uporabniki || []).map((u) => ({
      id: u.ID_Uporabnika || '',
      username: u.Uporabnisko_Ime || '',
      password: '',
      pin: u.PIN || '',
      fullName: u.Ime_Priimek || '',
      role: normalizeRole(u.Vloga),
      phone: u.Telefon || '',
      currentSlope: u.Trenutna_Proga || 'Otroški poligon',
      groupName: u.Skupina || '',
      groupLevel: u.Nivo_Skupine ? normalizeSkill(u.Nivo_Skupine) : undefined,
      hourlyRateEur: u.Urna_Postavka ? Number(u.Urna_Postavka) || 25 : 25,
      active: u.Aktiven ? parseBoolYesNo(u.Aktiven) : true,
    }));

    const stateById = new Map<string, Record<string, string>>();
    (json.data.Trenutno_Stanje || []).forEach((st) => {
      if (st.ID_Otroka) stateById.set(st.ID_Otroka, st);
    });

    const today = getTodayIsoDate();
    const children: ChildRecord[] = (json.data.Otroci || []).map((c) => {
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

    const history: AuditEvent[] = (json.data.Zgodovina_Dogodkov || []).map((h, idx) => ({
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

    return { ok: true, users, children, history };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Napaka omrežja' };
  }
}

export async function pushQueueToGoogleSheets(
  config: SchoolConfig,
  queue: OfflineQueueItem[],
): Promise<{ ok: boolean; error?: string }> {
  if (!config.gasWebAppUrl.trim()) {
    return { ok: true };
  }
  if (queue.length === 0) return { ok: true };

  try {
    const res = await fetch(config.gasWebAppUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'batch_sync',
        secret: config.appSecret.trim(),
        events: queue.map((item) => ({
          ...item.payload,
          action: item.action,
          clientEventId: item.id,
        })),
      }),
    });

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as { ok: boolean; error?: string };
    return json.ok ? { ok: true } : { ok: false, error: json.error || 'Sync failed' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Napaka omrežja' };
  }
}
