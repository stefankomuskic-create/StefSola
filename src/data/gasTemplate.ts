export interface SheetColumnSpec {
  column: string;
  example: string;
  descriptionSl: string;
  descriptionEn: string;
}

export interface SheetTabSpec {
  tabName: string;
  purposeSl: string;
  purposeEn: string;
  columns: SheetColumnSpec[];
}

export const GOOGLE_SHEETS_SCHEMA: SheetTabSpec[] = [
  {
    tabName: 'Otroci',
    purposeSl: 'Matični podatki otrok, kontakti staršev, zdravstvene/SOS opombe, stopnja znanja, urnik in plačila.',
    purposeEn: 'Master child records, parent contacts, medical/SOS notes, skill level, schedule, and payments.',
    columns: [
      { column: 'ID_Otroka', example: 'OTR-101', descriptionSl: 'Enolični ID otroka', descriptionEn: 'Unique child ID' },
      { column: 'Ime_Priimek', example: 'Luka Novak', descriptionSl: 'Polno ime otroka', descriptionEn: 'Child full name' },
      { column: 'Starost', example: '7', descriptionSl: 'Starost v letih', descriptionEn: 'Age in years' },
      { column: 'Ime_Starsa', example: 'Maja Novak', descriptionSl: 'Ime starša ali skrbnika', descriptionEn: 'Parent or guardian name' },
      { column: 'Telefon_Starsa', example: '+38641234567', descriptionSl: 'Glavna številka (E.164 za tel:)', descriptionEn: 'Primary phone (E.164 for tel:)' },
      { column: 'Sekundarni_Telefon', example: '+38640987654', descriptionSl: 'Rezervna kontaktna številka', descriptionEn: 'Secondary emergency phone' },
      { column: 'Stopnja_Znanja', example: 'Plug', descriptionSl: 'Začetnik | Plug | Vzporedno | Napredno', descriptionEn: 'Beginner | Snowplow | Parallel | Advanced' },
      { column: 'Izposojena_Oprema', example: 'DA', descriptionSl: 'DA / NE — izposoja opreme šole', descriptionEn: 'YES / NO — school rental gear' },
      { column: 'Zdravstvena_Opomba', example: 'Alergija na arašide (EpiPen)', descriptionSl: 'Rdeča SOS opomba (prazno če ni)', descriptionEn: 'Red SOS medical alert (blank if none)' },
      { column: 'Spremstvo_Sedeznica', example: 'DA', descriptionSl: 'DA / NE — obvezno spremstvo na sedežnici', descriptionEn: 'YES / NO — requires chairlift escort' },
      { column: 'Opomba_Diploma', example: 'Odlični zavoji na levo', descriptionSl: 'Kratka dnevna opomba za diplomo', descriptionEn: 'Daily note for end-of-course diploma' },
      { column: 'Skupina', example: 'Medvedki A', descriptionSl: 'Naziv tečajne skupine', descriptionEn: 'Course group label' },
      { column: 'Zacetek_Datum', example: '2026-12-05', descriptionSl: 'Začetni datum tečaja (LLLL-MM-DD, shranjeno kot besedilo)', descriptionEn: 'Course start date (YYYY-MM-DD, stored as plain text)' },
      { column: 'Konec_Datum', example: '2026-12-09', descriptionSl: 'Končni datum tečaja (LLLL-MM-DD, shranjeno kot besedilo)', descriptionEn: 'Course end date (YYYY-MM-DD, stored as plain text)' },
      { column: 'Termin_Tip', example: 'CEL_DAN', descriptionSl: 'CEL_DAN | DOPOLDAN | POPOLDAN | PO_URAH', descriptionEn: 'Full day | Morning | Afternoon | Hourly' },
      { column: 'Ura_Od', example: '09:00', descriptionSl: 'Ura prihoda v šolo (HH:mm, shranjeno kot besedilo)', descriptionEn: 'Start time (HH:mm, stored as plain text)' },
      { column: 'Ura_Do', example: '15:00', descriptionSl: 'Ura zaključka šole (HH:mm, shranjeno kot besedilo)', descriptionEn: 'End time (HH:mm, stored as plain text)' },
      { column: 'Placano', example: 'DA', descriptionSl: 'DA / NE — status plačila tečaja', descriptionEn: 'YES / NO — course payment status' },
      { column: 'Smucarska_Karta', example: 'DA', descriptionSl: 'DA / NE — otrok ima veljavno smučarsko karto', descriptionEn: 'YES / NO — child has valid lift pass' },
      { column: 'Cena_EUR', example: '180', descriptionSl: 'Znesek tečaja v EUR', descriptionEn: 'Course price in EUR' },
      { column: 'Nacin_Placila', example: 'GOTOVINA', descriptionSl: 'GOTOVINA | KARTICA | NAKAZILO | NEPLACANO', descriptionEn: 'Cash | Card | Transfer | Unpaid' },
      { column: 'Pobral_Ucitelj', example: 'Marko Kovač', descriptionSl: 'Učitelj, ki je prejel gotovino (za obračun)', descriptionEn: 'Instructor who collected cash (for payroll)' },
      { column: 'Cas_Placila', example: '05 12 · 08:51', descriptionSl: 'Časovni žig poračuna v gotovini', descriptionEn: 'Cash settlement timestamp' },
      { column: 'Opomba_Placilo', example: 'Plačala mama', descriptionSl: 'Opomba ob plačilu', descriptionEn: 'Payment note' },
      { column: 'ID_Projekta', example: 'PRJ-KG', descriptionSl: 'ID projekta / lokacije (zaklepanje učiteljev na smučišče)', descriptionEn: 'Project / resort ID (enforces resort instructor locking)' },
      { column: 'Datum_Rojstva', example: '2019-04-12', descriptionSl: 'Datum rojstva otroka (LLLL-MM-DD, shranjeno kot besedilo)', descriptionEn: 'Child date of birth (YYYY-MM-DD, stored as plain text)' },
    ],
  },
  {
    tabName: 'Uporabniki',
    purposeSl: 'Računi učiteljev in administratorjev (šifrirana gesla in PIN kode, vloga, nivo skupine in urna postavka).',
    purposeEn: 'Instructor and administrator accounts (salted SHA-256 passwords & PINs, role, group level, and hourly rate).',
    columns: [
      { column: 'ID_Uporabnika', example: 'USR-01', descriptionSl: 'Enolični ID uporabnika', descriptionEn: 'Unique user ID' },
      { column: 'Uporabnisko_Ime', example: 'marko', descriptionSl: 'Uporabniško ime za prijavo', descriptionEn: 'Login username' },
      { column: 'Geslo', example: 'sha256$...', descriptionSl: 'Šifrirano geslo (preverja Apps Script)', descriptionEn: 'Hashed password (verified in Apps Script)' },
      { column: 'PIN', example: 'sha256$...', descriptionSl: 'Šifrirana 4–6-mestna PIN koda', descriptionEn: 'Hashed 4–6 digit PIN' },
      { column: 'Ime_Priimek', example: 'Marko Kovač', descriptionSl: 'Ime in priimek učitelja/managerja', descriptionEn: 'Instructor/manager full name' },
      { column: 'Vloga', example: 'UCITELJ', descriptionSl: 'MANAGER ali UCITELJ', descriptionEn: 'MANAGER or UCITELJ (Instructor)' },
      { column: 'Telefon', example: '+38641555101', descriptionSl: 'Službena telefonska številka', descriptionEn: 'Work phone number' },
      { column: 'Trenutna_Proga', example: 'Mojca 1 (Otroški poligon)', descriptionSl: 'Aktivni del smučišča/proga', descriptionEn: 'Current slope or resort zone' },
      { column: 'Skupina', example: 'Medvedki A', descriptionSl: 'Naziv skupine učitelja', descriptionEn: 'Instructor group name' },
      { column: 'Nivo_Skupine', example: 'Plug', descriptionSl: 'Neznan | Začetnik | Plug | Vzporedno | Napredno', descriptionEn: 'Group skill level' },
      { column: 'Urna_Postavka', example: '26', descriptionSl: 'Urna postavka v EUR za obračun', descriptionEn: 'Hourly rate in EUR for payroll' },
      { column: 'Aktiven', example: 'DA', descriptionSl: 'DA / NE — ali se lahko prijavi', descriptionEn: 'YES / NO — account active flag' },
    ],
  },
  {
    tabName: 'Trenutno_Stanje',
    purposeSl: 'Pogled v živo: pri katerem učitelju je vsak otrok, status prisotnosti, proga ter čas prevzema in oddaje.',
    purposeEn: 'Real-time state: current instructor per child, attendance status, slope location, and check-in/out timestamps.',
    columns: [
      { column: 'ID_Otroka', example: 'OTR-101', descriptionSl: 'Povezava na zavihek Otroci', descriptionEn: 'Foreign key to Otroci tab' },
      { column: 'Ime_Otroka', example: 'Luka Novak', descriptionSl: 'Ime otroka za hitro berljivost', descriptionEn: 'Child name for quick scanning' },
      { column: 'Trenutni_Ucitelj_ID', example: 'USR-02', descriptionSl: 'ID trenutnega odgovornega učitelja', descriptionEn: 'Current responsible instructor ID' },
      { column: 'Trenutni_Ucitelj_Ime', example: 'Marko Kovač', descriptionSl: 'Ime trenutnega učitelja', descriptionEn: 'Current instructor name' },
      { column: 'Status', example: 'Na snegu', descriptionSl: 'Prijavljen | Na snegu | Predan staršem', descriptionEn: 'Registered | On Snow | Handed to Parents' },
      { column: 'Proga_Lokacija', example: 'Mojca 1', descriptionSl: 'Trenutna proga / sektor smučišča', descriptionEn: 'Current slope / resort sector' },
      { column: 'Cas_Prevzema', example: '2026-12-05 08:52:10', descriptionSl: 'Čas jutranjega prevzema (Check-in)', descriptionEn: 'Morning check-in timestamp' },
      { column: 'Cas_Oddaje', example: '2026-12-05 13:05:44', descriptionSl: 'Čas popoldanske oddaje (Check-out)', descriptionEn: 'Afternoon check-out timestamp' },
      { column: 'Zadnja_Sprememba', example: '2026-12-05 10:15:02', descriptionSl: 'Čas zadnje spremembe zapisa', descriptionEn: 'Last updated timestamp' },
    ],
  },
  {
    tabName: 'Zgodovina_Dogodkov',
    purposeSl: 'Nespremenljiva revizijska sled (append-only) vseh predaj otrok na snegu, prevzemov, oddaj in plačil.',
    purposeEn: 'Immutable append-only audit trail of every handover, morning check-in, parent check-out, and payment.',
    columns: [
      { column: 'Casovni_Zig', example: '2026-12-05 10:15:02', descriptionSl: 'Natančen časovni žig dogodka', descriptionEn: 'Exact event timestamp' },
      { column: 'ID_Otroka', example: 'OTR-101', descriptionSl: 'ID otroka', descriptionEn: 'Child ID' },
      { column: 'Ime_Otroka', example: 'Luka Novak', descriptionSl: 'Ime in priimek otroka', descriptionEn: 'Child full name' },
      { column: 'Od_Ucitelja', example: 'Marko Kovač', descriptionSl: 'Prejšnji učitelj ali "Starši"', descriptionEn: 'Previous instructor or "Parents"' },
      { column: 'K_Ucitelju', example: 'Ana Vidmar', descriptionSl: 'Ciljni učitelj ali "Starši"', descriptionEn: 'Target instructor or "Parents"' },
      { column: 'Sprozil_Uporabnik', example: 'Marko Kovač', descriptionSl: 'Uporabnik, ki je potrdil akcijo', descriptionEn: 'User who triggered the action' },
      { column: 'Opomba', example: 'Gre v hitrejšo skupino', descriptionSl: 'Razlog ali terenska opomba', descriptionEn: 'Reason or field note' },
      { column: 'Tip_Dogodka', example: 'PREDAJA', descriptionSl: 'PREDAJA | PREVZEM | ODDAJA | PLACILO | POSODOBITEV', descriptionEn: 'HANDOVER | CHECKIN | CHECKOUT | PAYMENT | UPDATE' },
      { column: 'Client_Event_ID', example: 'evt_179646...', descriptionSl: 'Idempotentni ključ proti podvajanju offline sinhronizacije', descriptionEn: 'Idempotency key preventing duplicate offline syncs' },
    ],
  },
  {
    tabName: 'Projekti',
    purposeSl: 'Projekti / lokacije smučarske šole ter razporedi učiteljev po posameznih dnevih.',
    purposeEn: 'Ski school projects / resorts and instructor day assignments stored as JSON.',
    columns: [
      { column: 'ID_Projekta', example: 'PRJ-KG', descriptionSl: 'Enolični ID projekta', descriptionEn: 'Unique project ID' },
      { column: 'Ime_Projekta', example: 'Kranjska Gora — Zimski tečaj', descriptionSl: 'Naziv projekta', descriptionEn: 'Project name' },
      { column: 'Lokacija', example: 'Kranjska Gora', descriptionSl: 'Smučišče / lokacija', descriptionEn: 'Ski resort / location' },
      { column: 'Zacetek_Datum', example: '2026-12-05', descriptionSl: 'Začetek projekta (LLLL-MM-DD)', descriptionEn: 'Project start date (YYYY-MM-DD)' },
      { column: 'Konec_Datum', example: '2026-12-12', descriptionSl: 'Konec projekta (LLLL-MM-DD)', descriptionEn: 'Project end date (YYYY-MM-DD)' },
      { column: 'Opombe', example: 'Glavna baza', descriptionSl: 'Opombe projekta', descriptionEn: 'Project notes' },
      { column: 'Razpored_JSON', example: '[{"instructorId":"USR-02","dates":["2026-12-05"]}]', descriptionSl: 'JSON razpored dni učiteljev na projektu', descriptionEn: 'JSON instructor day assignments' },
      { column: 'Zadnja_Sprememba', example: '2026-12-05 08:30:00', descriptionSl: 'Čas zadnje spremembe', descriptionEn: 'Last updated timestamp' },
    ],
  },
];

export const GAS_CODE_SOURCE = `/**
 * ŠtefŠola — Google Apps Script Web App API (Code.gs)
 * Kopirajte celotno kodo v Razširitve -> Apps Script v vaši Google Preglednici.
 * Obvezno nastavite APP_SECRET v Project Settings -> Script Properties.
 * Objavite kot Web App (Execute as: Me | Who has access: Anyone).
 */

const SHEET_NAMES = {
  OTROCI: 'Otroci',
  UPORABNIKI: 'Uporabniki',
  TRENUTNO_STANJE: 'Trenutno_Stanje',
  ZGODOVINA: 'Zgodovina_Dogodkov',
  PROJEKTI: 'Projekti',
};

// Opcijsko: če skripto ustvarite samostojno (na script.google.com namesto iz Google Preglednice),
// lahko sem prilepite ID preglednice (del URL-ja med /d/ in /edit), ali pustite prazno, da jo skripta ustvari sama.
const SPREADSHEET_ID = '';

const SESSION_TTL_SECONDS = 21600; // 6 ur (največ za Apps Script CacheService)
const MAX_DEDUPE_SCAN_ROWS = 25000;

const ADMIN_ONLY_ACTIONS = {
  upsert_user: true,
  remove_user: true,
  upsert_project: true,
  delete_project: true,
  upsert_assignment: true,
  import_children: true,
  swap_group_instructor: true,
};

function getAppSecret_() {
  return (PropertiesService.getScriptProperties().getProperty('APP_SECRET') || '').trim();
}

function isInsecureDevAllowed_() {
  return PropertiesService.getScriptProperties().getProperty('ALLOW_INSECURE_DEV') === 'true';
}

function validateSecret_(provided) {
  const expected = getAppSecret_();
  if (!expected) {
    if (isInsecureDevAllowed_()) return { ok: true };
    return {
      ok: false,
      errorCode: 'SECRET_NOT_CONFIGURED',
      error:
        'APP_SECRET ni nastavljen v Apps Script (Project Settings → Script Properties). Za varno produkcijsko uporabo nastavite APP_SECRET in ga vnesite v aplikacijo.',
    };
  }
  if (!timingSafeEqualGas_(String(provided || ''), expected)) {
    return {
      ok: false,
      errorCode: 'INVALID_SECRET',
      error: 'Neveljaven APP_SECRET.',
    };
  }
  return { ok: true };
}

function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  const props = PropertiesService.getScriptProperties();
  const configuredId = (SPREADSHEET_ID || props.getProperty('SPREADSHEET_ID') || '').trim();
  if (configuredId) {
    return SpreadsheetApp.openById(configuredId);
  }

  const created = SpreadsheetApp.create('ŠtefŠola — Baza smučarske šole');
  props.setProperty('SPREADSHEET_ID', created.getId());
  return created;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function nowSl_() {
  return Utilities.formatDate(new Date(), 'Europe/Ljubljana', 'yyyy-MM-dd HH:mm:ss');
}

function sha256HexGas_(text) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(text || ''),
    Utilities.Charset.UTF_8,
  );
  return digest
    .map(function (b) {
      const v = b < 0 ? b + 256 : b;
      return ('0' + v.toString(16)).slice(-2);
    })
    .join('');
}

function timingSafeEqualGas_(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  let diff = sa.length ^ sb.length;
  const maxLen = Math.max(sa.length, sb.length);
  for (let i = 0; i < maxLen; i++) {
    const ca = i < sa.length ? sa.charCodeAt(i) : 0;
    const cb = i < sb.length ? sb.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

function verifyStoredSecretGas_(input, stored) {
  const cleanIn = String(input || '').trim();
  const cleanStored = String(stored || '').trim();
  if (!cleanIn || !cleanStored) return false;
  if (cleanStored.indexOf('sha256$') === 0) {
    const parts = cleanStored.split('$');
    if (parts.length !== 3) return false;
    const salt = parts[1];
    const expectedHash = parts[2];
    const actualHash = sha256HexGas_(salt + ':' + cleanIn);
    return timingSafeEqualGas_(actualHash, expectedHash);
  }
  return timingSafeEqualGas_(cleanIn, cleanStored);
}

function hashSecretGas_(plain) {
  const clean = String(plain || '').trim();
  if (!clean) return '';
  if (clean.indexOf('sha256$') === 0) return clean;
  const salt = Utilities.getUuid().replace(/-/g, '').slice(0, 24);
  return 'sha256$' + salt + '$' + sha256HexGas_(salt + ':' + clean);
}

function createSessionToken_(user) {
  const rawToken =
    Utilities.getUuid() +
    '-' +
    sha256HexGas_(Utilities.getUuid() + ':' + Date.now() + ':' + String(user.id || ''));
  const cacheKey = 'sess_' + sha256HexGas_(rawToken);
  const sessionData = {
    userId: String(user.id || ''),
    username: String(user.username || ''),
    role: String(user.role || 'UCITELJ'),
    fullName: String(user.fullName || ''),
    issuedAt: Date.now(),
  };
  CacheService.getScriptCache().put(cacheKey, JSON.stringify(sessionData), SESSION_TTL_SECONDS);
  return rawToken;
}

function revokeSessionToken_(rawToken) {
  if (!rawToken) return;
  const cacheKey = 'sess_' + sha256HexGas_(String(rawToken));
  CacheService.getScriptCache().remove(cacheKey);
}

function resolveSession_(ss, rawToken) {
  const token = String(rawToken || '').trim();
  if (!token) return null;
  const cacheKey = 'sess_' + sha256HexGas_(token);
  const raw = CacheService.getScriptCache().get(cacheKey);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.userId) return null;
    // Preveri, da uporabnik v preglednici Uporabniki še vedno obstaja in je aktiven
    const users = sheetToObjects_(ss.getSheetByName(SHEET_NAMES.UPORABNIKI));
    const current = users.find(function (u) {
      return String(u.ID_Uporabnika || '').trim() === String(parsed.userId).trim();
    });
    if (!current || String(current.Aktiven || 'DA').toUpperCase() === 'NE') {
      CacheService.getScriptCache().remove(cacheKey);
      return null;
    }
    const freshRole = String(current.Vloga || 'UCITELJ').toUpperCase() === 'MANAGER' ? 'MANAGER' : 'UCITELJ';
    return {
      userId: String(current.ID_Uporabnika),
      username: String(current.Uporabnisko_Ime || parsed.username || ''),
      role: freshRole,
      fullName: String(current.Ime_Priimek || parsed.fullName || ''),
    };
  } catch (_err) {
    return null;
  }
}

function getActiveUsersStats_(ss) {
  const users = sheetToObjects_(ss.getSheetByName(SHEET_NAMES.UPORABNIKI));
  let activeCount = 0;
  let activeManagers = 0;
  for (let i = 0; i < users.length; i++) {
    const u = users[i];
    if (!String(u.ID_Uporabnika || '').trim()) continue;
    const active = String(u.Aktiven || 'DA').toUpperCase() !== 'NE';
    if (active) {
      activeCount++;
      if (String(u.Vloga || '').toUpperCase() === 'MANAGER') {
        activeManagers++;
      }
    }
  }
  return { activeCount: activeCount, activeManagers: activeManagers };
}

function authorizeAction_(ss, action, payload, session) {
  const stats = getActiveUsersStats_(ss);

  // Dovolimo prvi produkcijski vpis prvega administratorja v prazno tabelo Uporabniki
  if (
    action === 'upsert_user' &&
    stats.activeManagers === 0 &&
    payload &&
    payload.user &&
    String(payload.user.role || '').toUpperCase() === 'MANAGER'
  ) {
    return { ok: true, bootstrap: true };
  }

  if (ADMIN_ONLY_ACTIONS[action]) {
    if (!session) {
      return {
        ok: false,
        errorCode: 'UNAUTHORIZED',
        error: 'Seja je potekla ali manjka. Prijavite se znova kot administrator.',
      };
    }
    if (session.role !== 'MANAGER') {
      return {
        ok: false,
        errorCode: 'FORBIDDEN',
        error: 'Dovoljenje zavrnjeno: to dejanje lahko izvede samo administrator (MANAGER).',
      };
    }
    return { ok: true };
  }

  // Običajna terenska dejanja zahtevajo veljavno sejo (razen če v bazi še ni nobenega uporabnika)
  if (!session && stats.activeCount > 0) {
    return {
      ok: false,
      errorCode: 'UNAUTHORIZED',
      error: 'Seja je potekla ali manjka. Prosimo, ponovno se prijavite v aplikacijo.',
    };
  }

  return { ok: true };
}

function cleanSheetError_(val) {
  if (val === null || val === undefined) return '';
  let str = String(val);
  if (str.length > 0 && str.charAt(0) === "'") {
    str = str.slice(1);
  }
  const trimmed = str.trim();
  if (/^#(ERROR!|NAME\\?|VALUE!|REF!|N\\/A|DIV\\/0!|NUM!)$/i.test(trimmed)) {
    return '';
  }
  return str;
}

function safeSheetText_(val, forcePlainText) {
  const str = cleanSheetError_(val);
  if (!str) return '';
  if (forcePlainText || /^\\s*[=+\\-@\\t\\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function formatDateCell_(val, tz) {
  const zone = tz || 'Europe/Ljubljana';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, zone, 'yyyy-MM-dd');
  }
  const str = cleanSheetError_(val).trim();
  if (!str) return '';
  const isoMatch = str.match(/^(\\d{4}-\\d{2}-\\d{2})/);
  if (isoMatch) return isoMatch[1];
  return str;
}

function formatTimeCell_(val, tz) {
  const zone = tz || 'Europe/Ljubljana';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, zone, 'HH:mm');
  }
  const str = cleanSheetError_(val).trim();
  if (!str) return '';
  const timeMatch = str.match(/(?:^|[ T])(\\d{1,2}):(\\d{2})/);
  if (timeMatch) {
    const hh = timeMatch[1].length === 1 ? '0' + timeMatch[1] : timeMatch[1];
    return hh + ':' + timeMatch[2];
  }
  return str;
}

function formatTimestampCell_(val, tz) {
  const zone = tz || 'Europe/Ljubljana';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, zone, 'yyyy-MM-dd HH:mm:ss');
  }
  return cleanSheetError_(val).trim();
}

function safeDateText_(val, tz) {
  const formatted = formatDateCell_(val, tz);
  return formatted ? "'" + formatted : '';
}

function safeTimeText_(val, tz) {
  const formatted = formatTimeCell_(val, tz);
  return formatted ? "'" + formatted : '';
}

function formatPlainTextCols_(sheet, colIndices) {
  if (!sheet || !colIndices || colIndices.length === 0) return;
  const maxRows = Math.max(sheet.getMaxRows(), 2);
  const numRows = maxRows - 1;
  for (let i = 0; i < colIndices.length; i++) {
    const col = colIndices[i];
    if (col <= sheet.getMaxColumns()) {
      sheet.getRange(2, col, numRows, 1).setNumberFormat('@');
    }
  }
}

function ensureSchema_(ss) {
  const specs = {};
  specs[SHEET_NAMES.OTROCI] = [
    'ID_Otroka', 'Ime_Priimek', 'Starost', 'Ime_Starsa', 'Telefon_Starsa',
    'Sekundarni_Telefon', 'Stopnja_Znanja', 'Izposojena_Oprema',
    'Zdravstvena_Opomba', 'Spremstvo_Sedeznica', 'Opomba_Diploma', 'Skupina',
    'Zacetek_Datum', 'Konec_Datum', 'Termin_Tip', 'Ura_Od', 'Ura_Do',
    'Placano', 'Smucarska_Karta', 'Cena_EUR', 'Nacin_Placila',
    'Pobral_Ucitelj', 'Cas_Placila', 'Opomba_Placilo',
    'ID_Projekta', 'Datum_Rojstva',
  ];
  specs[SHEET_NAMES.UPORABNIKI] = [
    'ID_Uporabnika', 'Uporabnisko_Ime', 'Geslo', 'PIN', 'Ime_Priimek',
    'Vloga', 'Telefon', 'Trenutna_Proga', 'Skupina', 'Nivo_Skupine',
    'Urna_Postavka', 'Aktiven',
  ];
  specs[SHEET_NAMES.TRENUTNO_STANJE] = [
    'ID_Otroka', 'Ime_Otroka', 'Trenutni_Ucitelj_ID', 'Trenutni_Ucitelj_Ime',
    'Status', 'Proga_Lokacija', 'Cas_Prevzema', 'Cas_Oddaje', 'Zadnja_Sprememba',
  ];
  specs[SHEET_NAMES.ZGODOVINA] = [
    'Casovni_Zig', 'ID_Otroka', 'Ime_Otroka', 'Od_Ucitelja', 'K_Ucitelju',
    'Sprozil_Uporabnik', 'Opomba', 'Tip_Dogodka', 'Client_Event_ID',
  ];
  specs[SHEET_NAMES.PROJEKTI] = [
    'ID_Projekta', 'Ime_Projekta', 'Lokacija', 'Zacetek_Datum', 'Konec_Datum',
    'Opombe', 'Razpored_JSON', 'Zadnja_Sprememba',
  ];

  const plainTextColsBySheet = {};
  plainTextColsBySheet[SHEET_NAMES.OTROCI] = [5, 6, 13, 14, 16, 17, 25, 26];
  plainTextColsBySheet[SHEET_NAMES.UPORABNIKI] = [7];
  plainTextColsBySheet[SHEET_NAMES.PROJEKTI] = [4, 5];

  Object.keys(specs).forEach(function (name) {
    let sheet = ss.getSheetByName(name);
    const headers = specs[name];
    let schemaChanged = false;
    if (!sheet) {
      sheet = ss.insertSheet(name);
      schemaChanged = true;
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet
        .getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#0B1B2B')
        .setFontColor('#FFFFFF');
      sheet.setFrozenRows(1);
      schemaChanged = true;
    } else if (sheet.getLastColumn() < headers.length) {
      // Nedestruktivno dopolni manjkajoče glave (npr. prehod iz 24 na 26 stolpcev v Otroci brez izgube vrstic)
      const existingCols = sheet.getLastColumn();
      const missing = headers.slice(existingCols);
      if (missing.length > 0) {
        sheet
          .getRange(1, existingCols + 1, 1, missing.length)
          .setValues([missing])
          .setFontWeight('bold')
          .setBackground('#0B1B2B')
          .setFontColor('#FFFFFF');
        schemaChanged = true;
      }
    }
    if (schemaChanged && plainTextColsBySheet[name]) {
      formatPlainTextCols_(sheet, plainTextColsBySheet[name]);
    }
  });
}

const DATE_COL_NAMES_ = {
  Zacetek_Datum: true,
  Konec_Datum: true,
  Datum_Rojstva: true,
};
const TIME_COL_NAMES_ = {
  Ura_Od: true,
  Ura_Do: true,
};
const TIMESTAMP_COL_NAMES_ = {
  Cas_Prevzema: true,
  Cas_Oddaje: true,
  Zadnja_Sprememba: true,
  Casovni_Zig: true,
  Cas_Placila: true,
};
const NUMERIC_COL_NAMES_ = {
  Starost: true,
  Cena_EUR: true,
  Urna_Postavka: true,
};

function sheetToObjects_(sheet, tz) {
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const zone = tz || (sheet.getParent && sheet.getParent().getSpreadsheetTimeZone()) || 'Europe/Ljubljana';
  const headers = data[0].map(function (h) {
    return String(h || '').trim();
  });
  const rows = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (
      row.every(function (cell) {
        return cell === '' || cell === null;
      })
    ) {
      continue;
    }
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      const header = headers[j];
      if (!header) continue;
      const cell = row[j];
      if (DATE_COL_NAMES_[header]) {
        obj[header] = formatDateCell_(cell, zone);
      } else if (TIME_COL_NAMES_[header]) {
        obj[header] = formatTimeCell_(cell, zone);
      } else if (TIMESTAMP_COL_NAMES_[header]) {
        obj[header] = formatTimestampCell_(cell, zone);
      } else if (NUMERIC_COL_NAMES_[header]) {
        if (cell === '' || cell === null || cell === undefined) {
          obj[header] = '';
        } else {
          const num = Number(cell);
          obj[header] = isNaN(num) ? '' : num;
        }
      } else {
        // Vsako besedilno/telefonsko/ID polje strogo vrnemo kot niz (nikoli številko ali #ERROR!)
        obj[header] = cleanSheetError_(cell);
      }
    }
    rows.push(obj);
  }
  return rows;
}

function findRowIndexByFirstCol_(sheet, idValue) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const col = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const target = String(idValue || '').trim();
  for (let i = 0; i < col.length; i++) {
    if (String(col[i][0]).trim() === target) {
      return i + 2;
    }
  }
  return -1;
}

function loadDedupeSet_(historySheet) {
  const seen = {};
  if (!historySheet) return seen;
  const lastRow = historySheet.getLastRow();
  if (lastRow < 2) return seen;
  const totalDataRows = lastRow - 1;
  const rowsToRead = Math.min(totalDataRows, MAX_DEDUPE_SCAN_ROWS);
  const startRow = lastRow - rowsToRead + 1;
  const ids = historySheet.getRange(startRow, 9, rowsToRead, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    const val = String(ids[i][0] || '').trim();
    if (val) seen[val] = true;
  }
  return seen;
}

function isDuplicateEvent_(historySheet, clientEventId, dedupeSet) {
  const key = String(clientEventId || '').trim();
  if (!key) return false;
  if (dedupeSet) {
    return Boolean(dedupeSet[key]);
  }
  const set = loadDedupeSet_(historySheet);
  return Boolean(set[key]);
}

function appendHistoryRow_(historySheet, rowValues, dedupeSet) {
  const eventId = String(rowValues[8] || '').trim();
  if (eventId && isDuplicateEvent_(historySheet, eventId, dedupeSet)) {
    return false;
  }
  historySheet.appendRow(rowValues);
  if (dedupeSet && eventId) {
    dedupeSet[eventId] = true;
  }
  return true;
}

function toDaNe_(val, fallback) {
  if (val === undefined || val === null || val === '') {
    return fallback !== undefined ? fallback : 'NE';
  }
  if (typeof val === 'boolean') return val ? 'DA' : 'NE';
  const s = String(val).trim().toUpperCase();
  if (s === 'DA' || s === 'YES' || s === 'TRUE' || s === '1') return 'DA';
  return 'NE';
}

function buildChildRow26_(c, existingRow, tz) {
  const ex = existingRow || [];
  const has = function (k) {
    return c && c[k] !== undefined && c[k] !== null;
  };
  const pickStr = function (k, idx, defVal) {
    if (has(k)) return cleanSheetError_(c[k]);
    return ex[idx] !== undefined && ex[idx] !== '' ? cleanSheetError_(ex[idx]) : defVal;
  };
  const pickDate = function (k, idx, defVal) {
    if (has(k)) return safeDateText_(c[k], tz);
    return ex[idx] !== undefined && ex[idx] !== '' ? safeDateText_(ex[idx], tz) : defVal;
  };
  const pickTime = function (k, idx, defVal) {
    if (has(k)) return safeTimeText_(c[k], tz);
    return ex[idx] !== undefined && ex[idx] !== '' ? safeTimeText_(ex[idx], tz) : safeTimeText_(defVal, tz);
  };
  const pickNum = function (k, idx, defVal) {
    if (has(k) && c[k] !== '') {
      const n = Number(c[k]);
      return isNaN(n) ? defVal : n;
    }
    if (ex[idx] !== undefined && ex[idx] !== '') {
      const n = Number(ex[idx]);
      return isNaN(n) ? defVal : n;
    }
    return defVal;
  };
  const pickDaNe = function (k, idx, defVal) {
    if (has(k)) return toDaNe_(c[k], defVal);
    return ex[idx] !== undefined && ex[idx] !== '' ? cleanSheetError_(ex[idx]) : defVal;
  };

  const paidStr = pickDaNe('paid', 17, 'NE');
  const existingPayMethod = ex[20] !== undefined && ex[20] !== '' ? cleanSheetError_(ex[20]) : '';
  const payMethod = has('paymentMethod')
    ? cleanSheetError_(c.paymentMethod)
    : existingPayMethod || (paidStr === 'DA' ? 'NAKAZILO' : 'NEPLACANO');

  return [
    safeSheetText_(c.id || ex[0] || '', false),
    safeSheetText_(pickStr('fullName', 1, ''), false),
    pickNum('age', 2, 7),
    safeSheetText_(pickStr('parentName', 3, ''), false),
    safeSheetText_(pickStr('parentPhone', 4, ''), true),
    safeSheetText_(pickStr('secondaryPhone', 5, ''), true),
    safeSheetText_(pickStr('skillLevel', 6, 'Neznan'), false),
    paidOrBool_(pickDaNe('rentalEquipment', 7, 'NE')),
    safeSheetText_(pickStr('medicalNote', 8, ''), false),
    paidOrBool_(pickDaNe('chairliftEscort', 9, 'NE')),
    safeSheetText_(pickStr('diplomaNote', 10, ''), false),
    safeSheetText_(pickStr('groupName', 11, ''), false),
    pickDate('startDate', 12, ''),
    pickDate('endDate', 13, ''),
    safeSheetText_(pickStr('scheduleSlot', 14, 'CEL_DAN'), false),
    pickTime('startTime', 15, '09:00'),
    pickTime('endTime', 16, '15:00'),
    paidStr,
    paidOrBool_(pickDaNe('hasSkiPass', 18, 'NE')),
    pickNum('priceEur', 19, 0),
    safeSheetText_(payMethod, false),
    safeSheetText_(pickStr('paidByInstructorName', 21, ''), false),
    safeSheetText_(pickStr('paidAt', 22, ''), false),
    safeSheetText_(pickStr('paymentNote', 23, ''), false),
    safeSheetText_(pickStr('projectId', 24, ''), false),
    pickDate('birthDate', 25, ''),
  ];
}

function paidOrBool_(val) {
  return String(val || 'NE').toUpperCase() === 'DA' ? 'DA' : 'NE';
}

function syncChildStateRow_(stateSheet, childId, opts, timestamp) {
  const sRow = findRowIndexByFirstCol_(stateSheet, childId);
  const instId = opts.instructorId !== undefined ? String(opts.instructorId || '') : undefined;
  const instName = opts.instructorName !== undefined ? String(opts.instructorName || '') : undefined;
  const slope = opts.slope !== undefined ? String(opts.slope || '') : undefined;
  const fullName = opts.fullName !== undefined ? String(opts.fullName || '') : undefined;
  const status = opts.status !== undefined ? String(opts.status || '') : undefined;

  if (sRow > 0) {
    if (fullName !== undefined && fullName !== '') {
      stateSheet.getRange(sRow, 2).setValue(fullName);
    }
    if (instId !== undefined) {
      stateSheet.getRange(sRow, 3).setValue(instId);
    }
    if (instName !== undefined) {
      stateSheet.getRange(sRow, 4).setValue(instName);
    }
    if (status !== undefined && status !== '') {
      stateSheet.getRange(sRow, 5).setValue(status);
    }
    if (slope !== undefined && slope !== '') {
      stateSheet.getRange(sRow, 6).setValue(slope);
    }
    stateSheet.getRange(sRow, 9).setValue(timestamp);
  } else {
    stateSheet.appendRow([
      String(childId),
      fullName || String(childId),
      instId || '',
      instName || '',
      status || 'Prijavljen',
      slope || 'Kranjska Gora',
      '',
      '',
      timestamp,
    ]);
  }
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const sec = validateSecret_(params.secret);
    if (!sec.ok) {
      return jsonOut_(sec);
    }

    const ss = getSpreadsheet_();
    const action = params.action || 'sync';

    if (action === 'init') {
      ensureSchema_(ss);
      formatPlainTextCols_(ss.getSheetByName(SHEET_NAMES.OTROCI), [5, 6, 13, 14, 16, 17, 25, 26]);
      formatPlainTextCols_(ss.getSheetByName(SHEET_NAMES.UPORABNIKI), [7]);
      formatPlainTextCols_(ss.getSheetByName(SHEET_NAMES.PROJEKTI), [4, 5]);
      return jsonOut_({
        ok: true,
        message: 'Vsi 5 zavihkov (Otroci [26 stolpcev], Uporabniki, Trenutno_Stanje, Zgodovina_Dogodkov, Projekti) so pripravljeni.',
        spreadsheetUrl: ss.getUrl(),
        tabs: Object.keys(SHEET_NAMES).map(function (k) {
          return SHEET_NAMES[k];
        }),
      });
    }

    ensureSchema_(ss);
    const tz = ss.getSpreadsheetTimeZone() || 'Europe/Ljubljana';

    // Nikoli ne vračamo gesel ali PIN kod v odzivu za sinhronizacijo!
    const safeUsers = sheetToObjects_(ss.getSheetByName(SHEET_NAMES.UPORABNIKI), tz).map(function (u) {
      return {
        ID_Uporabnika: cleanSheetError_(u.ID_Uporabnika),
        Uporabnisko_Ime: cleanSheetError_(u.Uporabnisko_Ime),
        Ime_Priimek: cleanSheetError_(u.Ime_Priimek),
        Vloga: cleanSheetError_(u.Vloga),
        Telefon: cleanSheetError_(u.Telefon),
        Trenutna_Proga: cleanSheetError_(u.Trenutna_Proga),
        Skupina: cleanSheetError_(u.Skupina),
        Nivo_Skupine: cleanSheetError_(u.Nivo_Skupine),
        Urna_Postavka: u.Urna_Postavka,
        Aktiven: cleanSheetError_(u.Aktiven),
      };
    });

    const otrociRows = sheetToObjects_(ss.getSheetByName(SHEET_NAMES.OTROCI), tz);
    const stanjeRows = sheetToObjects_(ss.getSheetByName(SHEET_NAMES.TRENUTNO_STANJE), tz);
    const zgodovinaRows = sheetToObjects_(ss.getSheetByName(SHEET_NAMES.ZGODOVINA), tz).slice(-400).reverse();
    const projektiRows = sheetToObjects_(ss.getSheetByName(SHEET_NAMES.PROJEKTI), tz);

    return jsonOut_({
      ok: true,
      syncedAt: nowSl_(),
      data: {
        Otroci: otrociRows,
        Uporabniki: safeUsers,
        Trenutno_Stanje: stanjeRows,
        Zgodovina_Dogodkov: zgodovinaRows,
        Projekti: projektiRows,
      },
      otroci: otrociRows,
      uporabniki: safeUsers,
      trenutnoStanje: stanjeRows,
      zgodovina: zgodovinaRows,
      projekti: projektiRows,
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  let lock = null;
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);

    const sec = validateSecret_(body.secret);
    if (!sec.ok) {
      return jsonOut_(sec);
    }

    const ss = getSpreadsheet_();
    ensureSchema_(ss);

    // Odjava (razveljavi žeton seje v predpomnilniku)
    if (body.action === 'logout') {
      revokeSessionToken_(body.sessionToken);
      return jsonOut_({ ok: true });
    }

    // Prijava uporabnika (preveri geslo ali PIN v zavihku Uporabniki in izda žeton seje)
    const tz = ss.getSpreadsheetTimeZone() || 'Europe/Ljubljana';
    if (body.action === 'login') {
      const users = sheetToObjects_(ss.getSheetByName(SHEET_NAMES.UPORABNIKI), tz);
      const pin = String(body.pin || '').trim();
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '').trim();

      const matched = users.find(function (u) {
        const active = String(u.Aktiven || 'DA').toUpperCase() !== 'NE';
        if (!active) return false;
        if (pin) return verifyStoredSecretGas_(pin, u.PIN);
        if (username && password) {
          return (
            String(u.Uporabnisko_Ime || '').trim().toLowerCase() === username &&
            verifyStoredSecretGas_(password, u.Geslo)
          );
        }
        return false;
      });

      if (!matched) {
        return jsonOut_({ ok: false, errorCode: 'INVALID_CREDENTIALS', error: 'Napačni prijavni podatki.' });
      }

      const userDto = {
        id: cleanSheetError_(matched.ID_Uporabnika),
        username: cleanSheetError_(matched.Uporabnisko_Ime),
        fullName: cleanSheetError_(matched.Ime_Priimek),
        role: String(matched.Vloga || 'UCITELJ').toUpperCase() === 'MANAGER' ? 'MANAGER' : 'UCITELJ',
        phone: cleanSheetError_(matched.Telefon),
        currentSlope: cleanSheetError_(matched.Trenutna_Proga) || 'Mojca 1',
        groupName: cleanSheetError_(matched.Skupina),
        groupLevel: cleanSheetError_(matched.Nivo_Skupine),
        hourlyRateEur: Number(matched.Urna_Postavka) || 25,
        active: true,
      };

      const sessionToken = createSessionToken_(userDto);

      return jsonOut_({
        ok: true,
        user: userDto,
        sessionToken: sessionToken,
      });
    }

    const session = resolveSession_(ss, body.sessionToken);

    lock = LockService.getScriptLock();
    lock.waitLock(20000);

    const historySheet = ss.getSheetByName(SHEET_NAMES.ZGODOVINA);
    const dedupeSet = loadDedupeSet_(historySheet);

    const events =
      body.action === 'batch_sync' && Array.isArray(body.events)
        ? body.events
        : [{ id: body.eventId || body.clientEventId || '', action: body.action, payload: body.payload || body }];

    // Pred obdelavo preverimo pooblastila za vse dogodke v seriji.
    // Pri prvem zagonu prazne produkcijske baze (0 aktivnih administratorjev), ko prvi dogodek v seriji ustvari
    // administratorja (bootstrap), začasno odobrimo nadaljnje dogodke v isti seriji (npr. začetni projekt).
    let effectiveSession = session;
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const evPayload = ev.payload || ev;
      const authCheck = authorizeAction_(ss, ev.action, evPayload, effectiveSession);
      if (!authCheck.ok) {
        return jsonOut_(authCheck);
      }
      if (authCheck.bootstrap && !effectiveSession) {
        const bUser = (evPayload && evPayload.user) || evPayload || {};
        effectiveSession = {
          userId: String(bUser.id || 'BOOTSTRAP'),
          username: String(bUser.username || 'admin'),
          role: 'MANAGER',
          fullName: String(bUser.fullName || 'Admin'),
          bootstrap: true,
        };
      }
    }

    const results = [];
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const evPayload = ev.payload || ev;
      const evId = ev.id || ev.clientEventId || '';
      results.push(processEvent_(ss, ev.action, evPayload, evId, dedupeSet, effectiveSession, tz));
    }

    return jsonOut_({ ok: true, processed: results.length, results: results, syncedAt: nowSl_() });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    if (lock) {
      try {
        lock.releaseLock();
      } catch (_ignore) {
        // ignore
      }
    }
  }
}

function processEvent_(ss, action, payload, clientEventId, dedupeSet, session, tz) {
  const zone = tz || ss.getSpreadsheetTimeZone() || 'Europe/Ljubljana';
  const childrenSheet = ss.getSheetByName(SHEET_NAMES.OTROCI);
  const stateSheet = ss.getSheetByName(SHEET_NAMES.TRENUTNO_STANJE);
  const historySheet = ss.getSheetByName(SHEET_NAMES.ZGODOVINA);
  const usersSheet = ss.getSheetByName(SHEET_NAMES.UPORABNIKI);
  const projectsSheet = ss.getSheetByName(SHEET_NAMES.PROJEKTI);
  const timestamp = payload.timestamp || nowSl_();
  const actorName = cleanSheetError_(payload.triggeredBy || (session && session.fullName) || 'Sistem');

  if (clientEventId && isDuplicateEvent_(historySheet, clientEventId, dedupeSet)) {
    return { skipped: true, reason: 'duplicate', clientEventId: clientEventId };
  }

  if (action === 'handover') {
    const childIds = Array.isArray(payload.childIds)
      ? payload.childIds
      : payload.childId
        ? [payload.childId]
        : [];
    const toId = safeSheetText_(payload.toInstructorId || '', false);
    const toName = safeSheetText_(payload.toInstructorName || '', false);
    const slope = safeSheetText_(payload.slope || '', false);
    const fromName = safeSheetText_(payload.fromInstructorName || 'Nerazporejeno', false);
    const note = safeSheetText_(payload.note || '', false);

    childIds.forEach(function (cid, idx) {
      const rowIdx = findRowIndexByFirstCol_(stateSheet, cid);
      let childName = cleanSheetError_(payload.childName || cid);
      if (rowIdx > 0) {
        childName = cleanSheetError_(stateSheet.getRange(rowIdx, 2).getValue()) || childName;
        stateSheet.getRange(rowIdx, 3).setValue(toId);
        stateSheet.getRange(rowIdx, 4).setValue(toName);
        if (slope) stateSheet.getRange(rowIdx, 6).setValue(slope);
        stateSheet.getRange(rowIdx, 9).setValue(timestamp);
      } else {
        stateSheet.appendRow([cid, safeSheetText_(childName, false), toId, toName, 'Prijavljen', slope, '', '', timestamp]);
      }

      const evKey = clientEventId ? clientEventId + '_' + idx : '';
      appendHistoryRow_(
        historySheet,
        [timestamp, cid, safeSheetText_(childName, false), fromName, toName, safeSheetText_(actorName, false), note, 'PREDAJA', evKey],
        dedupeSet,
      );
    });
    return { ok: true, action: 'handover', count: childIds.length };
  }

  if (action === 'checkin' || action === 'checkout') {
    const childIds = Array.isArray(payload.childIds)
      ? payload.childIds
      : payload.childId
        ? [payload.childId]
        : [];
    const newStatus = action === 'checkin' ? 'Na snegu' : 'Predan staršem';

    childIds.forEach(function (cid, idx) {
      const rowIdx = findRowIndexByFirstCol_(stateSheet, cid);
      let childName = String(payload.childName || cid);
      let instructorName = String(payload.instructorName || actorName);

      if (rowIdx > 0) {
        childName = String(stateSheet.getRange(rowIdx, 2).getValue() || childName);
        instructorName = String(stateSheet.getRange(rowIdx, 4).getValue() || instructorName);
        stateSheet.getRange(rowIdx, 5).setValue(newStatus);
        if (action === 'checkin') {
          stateSheet.getRange(rowIdx, 7).setValue(timestamp);
          stateSheet.getRange(rowIdx, 8).setValue('');
        } else {
          stateSheet.getRange(rowIdx, 8).setValue(timestamp);
        }
        stateSheet.getRange(rowIdx, 9).setValue(timestamp);
      }

      const evKey = clientEventId ? (childIds.length > 1 ? clientEventId + '_' + idx : clientEventId) : '';
      appendHistoryRow_(
        historySheet,
        [
          timestamp,
          cid,
          childName,
          action === 'checkin' ? 'Starši' : instructorName,
          action === 'checkin' ? instructorName : 'Starši',
          actorName,
          action === 'checkin' ? 'Prevzem otroka na tečaj' : 'Varna oddaja staršem',
          action === 'checkin' ? 'PREVZEM' : 'ODDAJA',
          evKey,
        ],
        dedupeSet,
      );
    });
    return { ok: true, action: action, count: childIds.length };
  }

  if (action === 'update_progress') {
    const cid = String(payload.childId || '');
    const rowIdx = findRowIndexByFirstCol_(childrenSheet, cid);
    if (rowIdx > 0) {
      if (payload.skillLevel !== undefined) {
        childrenSheet.getRange(rowIdx, 7).setValue(safeSheetText_(payload.skillLevel, false));
      }
      if (payload.rentalEquipment !== undefined) {
        childrenSheet.getRange(rowIdx, 8).setValue(toDaNe_(payload.rentalEquipment, 'NE'));
      }
      if (payload.medicalNote !== undefined) {
        childrenSheet.getRange(rowIdx, 9).setValue(safeSheetText_(payload.medicalNote, false));
      }
      if (payload.chairliftEscort !== undefined) {
        childrenSheet.getRange(rowIdx, 10).setValue(toDaNe_(payload.chairliftEscort, 'NE'));
      }
      if (payload.diplomaNote !== undefined) {
        childrenSheet.getRange(rowIdx, 11).setValue(safeSheetText_(payload.diplomaNote, false));
      }
    }
    const cName = rowIdx > 0 ? cleanSheetError_(childrenSheet.getRange(rowIdx, 2).getValue()) || cid : cid;
    appendHistoryRow_(
      historySheet,
      [
        timestamp,
        cid,
        safeSheetText_(cName, false),
        safeSheetText_(actorName, false),
        safeSheetText_(actorName, false),
        safeSheetText_(actorName, false),
        safeSheetText_(payload.note || 'Posodobitev napredka/opreme', false),
        'POSODOBITEV',
        clientEventId,
      ],
      dedupeSet,
    );
    return { ok: true, action: 'update_progress', childId: cid };
  }

  if (action === 'update_schedule') {
    const cid = String(payload.childId || '');
    const rowIdx = findRowIndexByFirstCol_(childrenSheet, cid);
    if (rowIdx > 0) {
      if (payload.startDate !== undefined) {
        childrenSheet.getRange(rowIdx, 13).setNumberFormat('@').setValue(safeDateText_(payload.startDate, zone));
      }
      if (payload.endDate !== undefined) {
        childrenSheet.getRange(rowIdx, 14).setNumberFormat('@').setValue(safeDateText_(payload.endDate, zone));
      }
      if (payload.scheduleSlot !== undefined) {
        childrenSheet.getRange(rowIdx, 15).setValue(safeSheetText_(payload.scheduleSlot || 'CEL_DAN', false));
      }
      if (payload.startTime !== undefined) {
        childrenSheet.getRange(rowIdx, 16).setNumberFormat('@').setValue(safeTimeText_(payload.startTime || '09:00', zone));
      }
      if (payload.endTime !== undefined) {
        childrenSheet.getRange(rowIdx, 17).setNumberFormat('@').setValue(safeTimeText_(payload.endTime || '15:00', zone));
      }
      if (payload.paid !== undefined) {
        const paidDaNe = toDaNe_(payload.paid, 'NE');
        childrenSheet.getRange(rowIdx, 18).setValue(paidDaNe);
        const currentMethod = cleanSheetError_(childrenSheet.getRange(rowIdx, 21).getValue());
        if (payload.paymentMethod !== undefined) {
          childrenSheet.getRange(rowIdx, 21).setValue(safeSheetText_(payload.paymentMethod, false));
        } else if (paidDaNe === 'DA') {
          if (!currentMethod || currentMethod === 'NEPLACANO') {
            childrenSheet.getRange(rowIdx, 21).setValue('NAKAZILO');
          }
          childrenSheet.getRange(rowIdx, 23).setValue(safeSheetText_(payload.paidAt || timestamp, false));
        } else {
          childrenSheet.getRange(rowIdx, 21).setValue('NEPLACANO');
          childrenSheet.getRange(rowIdx, 22).setValue('');
          childrenSheet.getRange(rowIdx, 23).setValue('');
        }
      } else if (payload.paymentMethod !== undefined) {
        childrenSheet.getRange(rowIdx, 21).setValue(safeSheetText_(payload.paymentMethod, false));
      }
      if (payload.hasSkiPass !== undefined) {
        childrenSheet.getRange(rowIdx, 19).setValue(toDaNe_(payload.hasSkiPass, 'NE'));
      }
      if (payload.priceEur !== undefined) {
        childrenSheet.getRange(rowIdx, 20).setValue(Number(payload.priceEur) || 0);
      }
      if (payload.paidByInstructorName !== undefined) {
        childrenSheet.getRange(rowIdx, 22).setValue(safeSheetText_(payload.paidByInstructorName || '', false));
      }
      if (payload.paidAt !== undefined) {
        childrenSheet.getRange(rowIdx, 23).setValue(safeSheetText_(payload.paidAt || '', false));
      }
      if (payload.paymentNote !== undefined) {
        childrenSheet.getRange(rowIdx, 24).setValue(safeSheetText_(payload.paymentNote || '', false));
      }
      if (payload.projectId !== undefined) {
        childrenSheet.getRange(rowIdx, 25).setNumberFormat('@').setValue(safeSheetText_(payload.projectId || '', false));
      }
      if (payload.birthDate !== undefined) {
        childrenSheet.getRange(rowIdx, 26).setNumberFormat('@').setValue(safeDateText_(payload.birthDate, zone));
      }

      if (payload.paid !== undefined) {
        const childName = String(childrenSheet.getRange(rowIdx, 2).getValue() || cid);
        const priceVal = Number(childrenSheet.getRange(rowIdx, 20).getValue()) || 0;
        const paidNow = toDaNe_(payload.paid, 'NE') === 'DA';
        appendHistoryRow_(
          historySheet,
          [
            timestamp,
            cid,
            childName,
            'Starši',
            actorName,
            actorName,
            paidNow
              ? 'Plačilo potrjeno (' + String(payload.paymentMethod || 'NAKAZILO') + '): ' + priceVal + ' €'
              : 'Status plačila spremenjen v Neplačano',
            'PLACILO',
            clientEventId,
          ],
          dedupeSet,
        );
      }
    }
    return { ok: true, action: 'update_schedule', childId: cid };
  }

  if (action === 'update_slope') {
    const uid = String(payload.userId || '');
    const slope = String(payload.slope || '');
    const rowIdx = findRowIndexByFirstCol_(usersSheet, uid);
    if (rowIdx > 0) {
      usersSheet.getRange(rowIdx, 8).setValue(slope);
    }
    const lastStateRow = stateSheet.getLastRow();
    if (lastStateRow >= 2) {
      const states = stateSheet.getRange(2, 1, lastStateRow - 1, 9).getValues();
      for (let i = 0; i < states.length; i++) {
        if (String(states[i][2]) === uid && String(states[i][4]) === 'Na snegu') {
          stateSheet.getRange(i + 2, 6).setValue(slope);
          stateSheet.getRange(i + 2, 9).setValue(timestamp);
        }
      }
    }
    return { ok: true, action: 'update_slope', userId: uid };
  }

  if (action === 'upsert_child') {
    const c = payload.child || payload;
    const cid = String(c.id || '');
    const rowIdx = findRowIndexByFirstCol_(childrenSheet, cid);
    const existingRow =
      rowIdx > 0 ? childrenSheet.getRange(rowIdx, 1, 1, 26).getValues()[0] : null;
    const rowValues = buildChildRow26_(c, existingRow, zone);

    let targetRow = rowIdx;
    if (rowIdx > 0) {
      childrenSheet.getRange(rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      childrenSheet.appendRow(rowValues);
      targetRow = childrenSheet.getLastRow();
    }
    if (targetRow > 1) {
      [5, 6, 13, 14, 16, 17, 25, 26].forEach(function (colIdx) {
        childrenSheet.getRange(targetRow, colIdx).setNumberFormat('@');
      });
    }

    syncChildStateRow_(
      stateSheet,
      cid,
      {
        fullName: cleanSheetError_(rowValues[1]),
        instructorId:
          c.currentInstructorId !== undefined
            ? c.currentInstructorId
            : c.instructorId !== undefined
              ? c.instructorId
              : undefined,
        instructorName:
          c.currentInstructorName !== undefined
            ? c.currentInstructorName
            : c.instructorName !== undefined
              ? c.instructorName
              : undefined,
        slope:
          c.slopeLocation !== undefined
            ? c.slopeLocation
            : c.slope !== undefined
              ? c.slope
              : undefined,
        status: c.status !== undefined ? c.status : rowIdx > 0 ? undefined : 'Prijavljen',
      },
      timestamp,
    );

    return { ok: true, action: 'upsert_child', childId: cid };
  }

  if (action === 'import_children') {
    const toCreate = Array.isArray(payload.toCreate) ? payload.toCreate : [];
    const toMerge = Array.isArray(payload.toMerge) ? payload.toMerge : [];
    let createdCount = 0;
    let mergedCount = 0;

    toCreate.forEach(function (c, idx) {
      const cid = String(c.id || ('OTR-' + (Date.now() + idx).toString().slice(-5)));
      const childObj = Object.assign({}, c, { id: cid });
      const rowValues = buildChildRow26_(childObj, null, zone);
      childrenSheet.appendRow(rowValues);
      const newRow = childrenSheet.getLastRow();
      [5, 6, 13, 14, 16, 17, 25, 26].forEach(function (colIdx) {
        childrenSheet.getRange(newRow, colIdx).setNumberFormat('@');
      });
      syncChildStateRow_(
        stateSheet,
        cid,
        {
          fullName: cleanSheetError_(rowValues[1]),
          instructorId: c.currentInstructorId || '',
          instructorName: c.currentInstructorName || '',
          slope: c.slopeLocation || 'Kranjska Gora',
          status: 'Prijavljen',
        },
        timestamp,
      );
      createdCount++;
    });

    toMerge.forEach(function (item, idx) {
      const cid = String(item.existingChildId || '');
      const inc = item.incoming || {};
      const rowIdx = findRowIndexByFirstCol_(childrenSheet, cid);
      if (rowIdx > 0) {
        const existingRow = childrenSheet.getRange(rowIdx, 1, 1, 26).getValues()[0];
        const mergedObj = {
          id: cid,
          fullName: cleanSheetError_(existingRow[1]),
          age: inc.age || existingRow[2],
          parentName: inc.parentName || cleanSheetError_(existingRow[3]),
          parentPhone: inc.parentPhone || cleanSheetError_(existingRow[4]),
          secondaryPhone: inc.secondaryPhone || cleanSheetError_(existingRow[5]),
          skillLevel: inc.skillLevel && inc.skillLevel !== 'Neznan' ? inc.skillLevel : cleanSheetError_(existingRow[6]),
          rentalEquipment: cleanSheetError_(existingRow[7]) === 'DA' || Boolean(inc.rentalEquipment),
          medicalNote: inc.medicalNote || cleanSheetError_(existingRow[8]),
          chairliftEscort: cleanSheetError_(existingRow[9]) === 'DA' || Boolean(inc.chairliftEscort),
          diplomaNote: inc.diplomaNote || cleanSheetError_(existingRow[10]),
          groupName: cleanSheetError_(existingRow[11]) || inc.groupName || '',
          startDate: inc.startDate || formatDateCell_(existingRow[12], zone),
          endDate: inc.endDate || formatDateCell_(existingRow[13], zone),
          scheduleSlot: inc.scheduleSlot || cleanSheetError_(existingRow[14]),
          startTime: inc.startTime || formatTimeCell_(existingRow[15], zone),
          endTime: inc.endTime || formatTimeCell_(existingRow[16], zone),
          paid: cleanSheetError_(existingRow[17]) === 'DA' || Boolean(inc.paid),
          hasSkiPass: cleanSheetError_(existingRow[18]) === 'DA' || Boolean(inc.hasSkiPass),
          priceEur: inc.priceEur || existingRow[19],
          paymentMethod:
            cleanSheetError_(existingRow[17]) === 'DA'
              ? cleanSheetError_(existingRow[20])
              : inc.paid
                ? inc.paymentMethod || 'NAKAZILO'
                : 'NEPLACANO',
          paidByInstructorName: cleanSheetError_(existingRow[21]),
          paidAt: cleanSheetError_(existingRow[22]),
          paymentNote: cleanSheetError_(existingRow[23]),
          projectId: inc.projectId || cleanSheetError_(existingRow[24]),
          birthDate: inc.birthDate || formatDateCell_(existingRow[25], zone),
        };
        const rowValues = buildChildRow26_(mergedObj, existingRow, zone);
        childrenSheet.getRange(rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
        appendHistoryRow_(
          historySheet,
          [
            timestamp,
            cid,
            cleanSheetError_(existingRow[1]) || cid,
            actorName,
            actorName,
            actorName,
            'Združitev iz uvoza (merge)',
            'POSODOBITEV',
            clientEventId ? clientEventId + '_m_' + idx : '',
          ],
          dedupeSet,
        );
        mergedCount++;
      }
    });

    return { ok: true, action: 'import_children', created: createdCount, merged: mergedCount };
  }

  if (action === 'upsert_project') {
    const p = payload.project || payload;
    const pid = String(p.id || '');
    if (!pid) return { ok: false, error: 'Manjka ID projekta.' };
    const rowIdx = findRowIndexByFirstCol_(projectsSheet, pid);
    const existingAssignmentsJson =
      rowIdx > 0 ? cleanSheetError_(projectsSheet.getRange(rowIdx, 7).getValue()) || '[]' : '[]';
    const rowValues = [
      safeSheetText_(pid, false),
      safeSheetText_(p.name || '', false),
      safeSheetText_(p.location || '', false),
      safeDateText_(p.startDate || '', zone),
      safeDateText_(p.endDate || '', zone),
      safeSheetText_(p.notes || '', false),
      p.assignmentsJson !== undefined ? String(p.assignmentsJson) : existingAssignmentsJson,
      timestamp,
    ];
    let targetRow = rowIdx;
    if (rowIdx > 0) {
      projectsSheet.getRange(rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      projectsSheet.appendRow(rowValues);
      targetRow = projectsSheet.getLastRow();
    }
    if (targetRow > 1) {
      projectsSheet.getRange(targetRow, 4, 1, 2).setNumberFormat('@');
    }
    return { ok: true, action: 'upsert_project', projectId: pid };
  }

  if (action === 'delete_project') {
    const pid = String(payload.projectId || '');
    if (!pid) return { ok: false, error: 'Manjka ID projekta.' };
    const rowIdx = findRowIndexByFirstCol_(projectsSheet, pid);
    if (rowIdx > 0) {
      projectsSheet.deleteRow(rowIdx);
    }
    return { ok: true, action: 'delete_project', projectId: pid };
  }

  if (action === 'upsert_assignment') {
    const pid = String(payload.projectId || '');
    const instructorId = String(payload.instructorId || '');
    const dates = Array.isArray(payload.dates) ? payload.dates : [];
    const rowIdx = findRowIndexByFirstCol_(projectsSheet, pid);
    if (rowIdx > 0) {
      const location = String(projectsSheet.getRange(rowIdx, 3).getValue() || '');
      let list = [];
      try {
        const rawJson = String(projectsSheet.getRange(rowIdx, 7).getValue() || '[]');
        const parsed = JSON.parse(rawJson);
        if (Array.isArray(parsed)) list = parsed;
      } catch (_e) {
        list = [];
      }
      list = list.filter(function (a) {
        return String(a.instructorId || '') !== instructorId;
      });
      if (dates.length > 0) {
        list.push({
          id: 'ASN-' + instructorId + '-' + pid,
          instructorId: instructorId,
          projectId: pid,
          location: location,
          dates: dates.slice().sort(),
        });
      }
      projectsSheet.getRange(rowIdx, 7).setValue(JSON.stringify(list));
      projectsSheet.getRange(rowIdx, 8).setValue(timestamp);
    }
    return { ok: true, action: 'upsert_assignment', projectId: pid, instructorId: instructorId };
  }

  if (action === 'swap_group_instructor') {
    const mode = String(payload.mode || '');
    const fromId = String(payload.fromInstructorId || '');
    const toId = String(payload.toInstructorId || '');
    const reason = String(payload.reason || '');

    if (mode === 'FULL_COURSE' && fromId && toId) {
      const uRow = findRowIndexByFirstCol_(usersSheet, toId);
      const toName = uRow > 0 ? String(usersSheet.getRange(uRow, 5).getValue() || toId) : toId;
      const toSlope = uRow > 0 ? String(usersSheet.getRange(uRow, 8).getValue() || '') : '';
      const fromRow = findRowIndexByFirstCol_(usersSheet, fromId);
      const fromName = fromRow > 0 ? String(usersSheet.getRange(fromRow, 5).getValue() || fromId) : fromId;

      const lastStateRow = stateSheet.getLastRow();
      if (lastStateRow >= 2) {
        const states = stateSheet.getRange(2, 1, lastStateRow - 1, 9).getValues();
        for (let i = 0; i < states.length; i++) {
          if (String(states[i][2]) === fromId) {
            stateSheet.getRange(i + 2, 3).setValue(toId);
            stateSheet.getRange(i + 2, 4).setValue(toName);
            if (toSlope) stateSheet.getRange(i + 2, 6).setValue(toSlope);
            stateSheet.getRange(i + 2, 9).setValue(timestamp);
            appendHistoryRow_(
              historySheet,
              [
                timestamp,
                String(states[i][0]),
                String(states[i][1]),
                fromName,
                toName,
                actorName,
                'Menjava učitelja za celoten tečaj' + (reason ? ' (' + reason + ')' : ''),
                'PREDAJA',
                clientEventId ? clientEventId + '_' + i : '',
              ],
              dedupeSet,
            );
          }
        }
      }
    } else {
      appendHistoryRow_(
        historySheet,
        [
          timestamp,
          '',
          String(payload.cancelSubId ? 'Preklic nadomeščanja' : 'Dnevno nadomeščanje'),
          fromId || actorName,
          toId || actorName,
          actorName,
          reason || (payload.cancelSubId ? 'Preklicano dnevno nadomeščanje' : 'Dnevno nadomeščanje'),
          payload.cancelSubId ? 'POSODOBITEV' : 'PREDAJA',
          clientEventId,
        ],
        dedupeSet,
      );
    }
    return { ok: true, action: 'swap_group_instructor' };
  }

  if (action === 'upsert_user') {
    const u = payload.user || payload;
    const uid = String(u.id || '');
    const rowIdx = findRowIndexByFirstCol_(usersSheet, uid);
    const existingPass = rowIdx > 0 ? cleanSheetError_(usersSheet.getRange(rowIdx, 3).getValue()) : '';
    const existingPin = rowIdx > 0 ? cleanSheetError_(usersSheet.getRange(rowIdx, 4).getValue()) : '';
    const storedPass = u.passwordHash
      ? String(u.passwordHash)
      : u.password
        ? hashSecretGas_(u.password)
        : existingPass;
    const storedPin = u.pinHash
      ? String(u.pinHash)
      : u.pin
        ? hashSecretGas_(u.pin)
        : existingPin;

    const rowValues = [
      safeSheetText_(uid, false),
      safeSheetText_(u.username || '', false),
      storedPass,
      storedPin,
      safeSheetText_(u.fullName || '', false),
      safeSheetText_(u.role || 'UCITELJ', false),
      safeSheetText_(u.phone || '', true),
      safeSheetText_(u.currentSlope || 'Mojca 1', false),
      safeSheetText_(u.groupName || '', false),
      safeSheetText_(u.groupLevel || '', false),
      Number(u.hourlyRateEur) || 25,
      u.active === false ? 'NE' : 'DA',
    ];
    let targetRow = rowIdx;
    if (rowIdx > 0) {
      usersSheet.getRange(rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      usersSheet.appendRow(rowValues);
      targetRow = usersSheet.getLastRow();
    }
    if (targetRow > 1) {
      usersSheet.getRange(targetRow, 7).setNumberFormat('@');
    }
    return { ok: true, action: 'upsert_user', userId: uid };
  }

  if (action === 'remove_user') {
    const uid = String(payload.instructorId || payload.userId || '');
    const targetId = payload.transferToInstructorId ? String(payload.transferToInstructorId) : '';
    const unassignOnSnowStatus = String(payload.unassignOnSnowStatus || 'Predan staršem');
    const rowIdx = findRowIndexByFirstCol_(usersSheet, uid);
    if (rowIdx > 0) {
      usersSheet.getRange(rowIdx, 12).setValue('NE');
    }
    let targetName = '';
    let targetSlope = '';
    if (targetId) {
      const tRow = findRowIndexByFirstCol_(usersSheet, targetId);
      if (tRow > 0) {
        targetName = String(usersSheet.getRange(tRow, 5).getValue() || '');
        targetSlope = String(usersSheet.getRange(tRow, 8).getValue() || '');
      }
    }
    const lastStateRow = stateSheet.getLastRow();
    if (lastStateRow >= 2) {
      const states = stateSheet.getRange(2, 1, lastStateRow - 1, 9).getValues();
      for (let i = 0; i < states.length; i++) {
        if (String(states[i][2]) === uid) {
          stateSheet.getRange(i + 2, 3).setValue(targetId);
          stateSheet.getRange(i + 2, 4).setValue(targetName);
          if (targetSlope) {
            stateSheet.getRange(i + 2, 6).setValue(targetSlope);
          }
          // Varnostno pravilo: če otroka premaknemo med nerazporejene, nikoli ne sme ostati v statusu "Na snegu"
          if (!targetId && String(states[i][4]) === 'Na snegu') {
            stateSheet.getRange(i + 2, 5).setValue(unassignOnSnowStatus);
            if (unassignOnSnowStatus === 'Predan staršem') {
              stateSheet.getRange(i + 2, 8).setValue(timestamp);
            }
          }
          stateSheet.getRange(i + 2, 9).setValue(timestamp);
        }
      }
    }
    return { ok: true, action: 'remove_user', userId: uid };
  }

  if (action === 'cash_payment') {
    const cid = String(payload.childId || '');
    const amountEur = Number(payload.amountEur) || 0;
    const collector = cleanSheetError_(payload.collectedByName || actorName || 'Učitelj');
    const note = cleanSheetError_(payload.note || '');
    const rowIdx = findRowIndexByFirstCol_(childrenSheet, cid);
    if (rowIdx > 0) {
      childrenSheet.getRange(rowIdx, 18).setValue('DA');
      childrenSheet.getRange(rowIdx, 20).setValue(amountEur);
      childrenSheet.getRange(rowIdx, 21).setValue('GOTOVINA');
      childrenSheet.getRange(rowIdx, 22).setValue(safeSheetText_(collector, false));
      childrenSheet.getRange(rowIdx, 23).setValue(safeSheetText_(timestamp, false));
      childrenSheet.getRange(rowIdx, 24).setValue(safeSheetText_(note, false));
    }
    appendHistoryRow_(
      historySheet,
      [
        timestamp,
        cid,
        safeSheetText_(payload.childName || cid, false),
        'Starši',
        safeSheetText_(collector, false),
        safeSheetText_(collector, false),
        safeSheetText_('Plačilo v gotovini: ' + amountEur + ' €' + (note ? ' — ' + note : ''), false),
        'PLACILO',
        clientEventId,
      ],
      dedupeSet,
    );
    return { ok: true, action: 'cash_payment', childId: cid, amountEur: amountEur };
  }

  return { ok: false, error: 'Neznana akcija: ' + action };
}
`;
