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
    purposeSl: 'Matični podatki otrok, kontakti staršev, zdravstvene/SOS opombe, stopnja znanja in oprema.',
    purposeEn: 'Master child records, parent contacts, medical/SOS notes, skill level, and rental equipment.',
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
      { column: 'Zacetek_Datum', example: '05 12', descriptionSl: 'Začetni datum tečaja (DD MM ali LLLL-MM-DD)', descriptionEn: 'Course start date (DD MM or YYYY-MM-DD)' },
      { column: 'Konec_Datum', example: '09 12', descriptionSl: 'Končni datum tečaja (DD MM ali LLLL-MM-DD)', descriptionEn: 'Course end date (DD MM or YYYY-MM-DD)' },
      { column: 'Termin_Tip', example: 'CEL_DAN', descriptionSl: 'CEL_DAN | DOPOLDAN | POPOLDAN | PO_URAH', descriptionEn: 'Full day | Morning | Afternoon | Hourly' },
      { column: 'Ura_Od', example: '09:00', descriptionSl: 'Ura prihoda v šolo', descriptionEn: 'Start time (HH:mm)' },
      { column: 'Ura_Do', example: '15:00', descriptionSl: 'Ura zaključka šole', descriptionEn: 'End time (HH:mm)' },
      { column: 'Placano', example: 'DA', descriptionSl: 'DA / NE — status plačila tečaja', descriptionEn: 'YES / NO — course payment status' },
      { column: 'Smucarska_Karta', example: 'DA', descriptionSl: 'DA / NE — otrok ima veljavno smučarsko karto', descriptionEn: 'YES / NO — child has valid lift pass' },
      { column: 'Cena_EUR', example: '180', descriptionSl: 'Znesek tečaja v EUR', descriptionEn: 'Course price in EUR' },
      { column: 'Nacin_Placila', example: 'GOTOVINA', descriptionSl: 'GOTOVINA | KARTICA | NAKAZILO | NEPLACANO', descriptionEn: 'Cash | Card | Transfer | Unpaid' },
      { column: 'Pobral_Ucitelj', example: 'Marko Kovač', descriptionSl: 'Učitelj, ki je prejel gotovino (za obračun)', descriptionEn: 'Instructor who collected cash (for payroll)' },
      { column: 'Cas_Placila', example: '05 12 · 08:51', descriptionSl: 'Časovni žig poračuna v gotovini', descriptionEn: 'Cash settlement timestamp' },
      { column: 'Opomba_Placilo', example: 'Plačala mama', descriptionSl: 'Opomba ob plačilu', descriptionEn: 'Payment note' },
    ],
  },
  {
    tabName: 'Uporabniki',
    purposeSl: 'Lokalni računi učiteljev in managerjev (uporabniško ime, geslo, 4-mestni PIN, vloga, nivo skupine in urna postavka).',
    purposeEn: 'Local instructor and manager accounts (username, password, 4-digit PIN, role, group level, and hourly rate).',
    columns: [
      { column: 'ID_Uporabnika', example: 'USR-01', descriptionSl: 'Enolični ID uporabnika', descriptionEn: 'Unique user ID' },
      { column: 'Uporabnisko_Ime', example: 'marko', descriptionSl: 'Uporabniško ime za prijavo', descriptionEn: 'Login username' },
      { column: 'Geslo', example: 'smuci2026', descriptionSl: 'Lokalno geslo (preverja Apps Script)', descriptionEn: 'Local password (verified in Apps Script)' },
      { column: 'PIN', example: '1111', descriptionSl: '4-mestni PIN za hiter vpis v rokavicah', descriptionEn: '4-digit glove-friendly PIN' },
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
    purposeSl: 'Nespremenljiva revizijska sled (append-only) vseh predaj otrok na snegu, prevzemov in oddaj staršem.',
    purposeEn: 'Immutable append-only audit trail of every handover, morning check-in, and parent check-out.',
    columns: [
      { column: 'Casovni_Zig', example: '2026-12-05 10:15:02', descriptionSl: 'Natančen časovni žig dogodka', descriptionEn: 'Exact event timestamp' },
      { column: 'ID_Otroka', example: 'OTR-101', descriptionSl: 'ID otroka', descriptionEn: 'Child ID' },
      { column: 'Ime_Otroka', example: 'Luka Novak', descriptionSl: 'Ime in priimek otroka', descriptionEn: 'Child full name' },
      { column: 'Od_Ucitelja', example: 'Marko Kovač', descriptionSl: 'Prejšnji učitelj ali "Starši"', descriptionEn: 'Previous instructor or "Parents"' },
      { column: 'K_Ucitelju', example: 'Ana Vidmar', descriptionSl: 'Ciljni učitelj ali "Starši"', descriptionEn: 'Target instructor or "Parents"' },
      { column: 'Sprozil_Uporabnik', example: 'Marko Kovač', descriptionSl: 'Uporabnik, ki je potrdil akcijo', descriptionEn: 'User who triggered the action' },
      { column: 'Opomba', example: 'Gre v hitrejšo skupino', descriptionSl: 'Razlog ali terenska opomba', descriptionEn: 'Reason or field note' },
      { column: 'Tip_Dogodka', example: 'PREDAJA', descriptionSl: 'PREDAJA | PREVZEM | ODDAJA', descriptionEn: 'HANDOVER | CHECKIN | CHECKOUT' },
      { column: 'Client_Event_ID', example: 'evt_179646...', descriptionSl: 'Idempotentni ključ proti podvajanju offline sinhronizacije', descriptionEn: 'Idempotency key preventing duplicate offline syncs' },
    ],
  },
];

export const GAS_CODE_SOURCE = `/**
 * ŠtefŠola — Google Apps Script Web App API (Code.gs)
 * Kopirajte celotno kodo v Razširitve -> Apps Script v vaši Google Preglednici.
 * Objavite kot Web App (Execute as: Me | Who has access: Anyone).
 */

const SHEET_NAMES = {
  OTROCI: 'Otroci',
  UPORABNIKI: 'Uporabniki',
  TRENUTNO_STANJE: 'Trenutno_Stanje',
  ZGODOVINA: 'Zgodovina_Dogodkov',
};

// Opcijsko: če skripto ustvarite samostojno (na script.google.com namesto iz Google Preglednice),
// lahko sem prilepite ID preglednice (del URL-ja med /d/ in /edit), ali pustite prazno, da jo skripta ustvari sama.
const SPREADSHEET_ID = '';

function getAppSecret_() {
  return PropertiesService.getScriptProperties().getProperty('APP_SECRET') || '';
}

function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  const props = PropertiesService.getScriptProperties();
  const configuredId = (SPREADSHEET_ID || props.getProperty('SPREADSHEET_ID') || '').trim();
  if (configuredId) {
    return SpreadsheetApp.openById(configuredId);
  }

  // Samostojna skripta brez povezane preglednice -> samodejno ustvari novo in shrani njen ID
  const created = SpreadsheetApp.create('ŠtefŠola — Baza smučarske šole');
  props.setProperty('SPREADSHEET_ID', created.getId());
  return created;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function nowIso_() {
  return new Date().toISOString();
}

function nowSlovenianTimestamp_() {
  return Utilities.formatDate(new Date(), 'Europe/Ljubljana', 'yyyy-MM-dd HH:mm:ss');
}

function getOrCreateSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#0B1B2B')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0 || sheet.getLastColumn() < headers.length) {
    // Samodejno dopolni manjkajoče stolpce glave na obstoječem zavihku
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#0B1B2B')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSchema_() {
  const ss = getSpreadsheet_();
  getOrCreateSheet_(ss, SHEET_NAMES.OTROCI, [
    'ID_Otroka', 'Ime_Priimek', 'Starost', 'Ime_Starsa', 'Telefon_Starsa',
    'Sekundarni_Telefon', 'Stopnja_Znanja', 'Izposojena_Oprema',
    'Zdravstvena_Opomba', 'Spremstvo_Sedeznica', 'Opomba_Diploma', 'Skupina',
    'Zacetek_Datum', 'Konec_Datum', 'Termin_Tip', 'Ura_Od', 'Ura_Do',
    'Placano', 'Smucarska_Karta', 'Cena_EUR', 'Nacin_Placila',
    'Pobral_Ucitelj', 'Cas_Placila', 'Opomba_Placilo'
  ]);
  getOrCreateSheet_(ss, SHEET_NAMES.UPORABNIKI, [
    'ID_Uporabnika', 'Uporabnisko_Ime', 'Geslo', 'PIN', 'Ime_Priimek',
    'Vloga', 'Telefon', 'Trenutna_Proga', 'Skupina', 'Nivo_Skupine',
    'Urna_Postavka', 'Aktiven'
  ]);
  getOrCreateSheet_(ss, SHEET_NAMES.TRENUTNO_STANJE, [
    'ID_Otroka', 'Ime_Otroka', 'Trenutni_Ucitelj_ID', 'Trenutni_Ucitelj_Ime',
    'Status', 'Proga_Lokacija', 'Cas_Prevzema', 'Cas_Oddaje', 'Zadnja_Sprememba'
  ]);
  getOrCreateSheet_(ss, SHEET_NAMES.ZGODOVINA, [
    'Casovni_Zig', 'ID_Otroka', 'Ime_Otroka', 'Od_Ucitelja',
    'K_Ucitelju', 'Sprozil_Uporabnik', 'Opomba', 'Tip_Dogodka', 'Client_Event_ID'
  ]);
  return ss;
}

function readSheetObjects_(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every(function (cell) { return cell === '' || cell === null; })) continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j] instanceof Date
        ? Utilities.formatDate(row[j], 'Europe/Ljubljana', 'yyyy-MM-dd HH:mm:ss')
        : String(row[j] === undefined || row[j] === null ? '' : row[j]);
    }
    rows.push(obj);
  }
  return rows;
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const secret = getAppSecret_();
    if (secret && params.secret !== secret) {
      return jsonResponse_({ ok: false, error: 'Neveljaven varnostni žeton.' });
    }
    const action = params.action || 'sync';
    const ss = ensureSchema_();
    if (action === 'init') {
      return jsonResponse_({
        ok: true,
        message: 'Zavihki inicializirani.',
        spreadsheetUrl: ss.getUrl(),
        serverTime: nowIso_()
      });
    }
    if (action === 'sync') {
      const otroci = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.OTROCI));
      const uporabniki = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.UPORABNIKI)).map(function (u) {
        // Nikoli ne pošiljamo gesel ali PIN kod pri splošnem branju
        return {
          ID_Uporabnika: u.ID_Uporabnika, Uporabnisko_Ime: u.Uporabnisko_Ime,
          Ime_Priimek: u.Ime_Priimek, Vloga: u.Vloga,
          Telefon: u.Telefon, Trenutna_Proga: u.Trenutna_Proga,
          Skupina: u.Skupina || '', Nivo_Skupine: u.Nivo_Skupine || '',
          Urna_Postavka: u.Urna_Postavka || '25', Aktiven: u.Aktiven
        };
      });
      const trenutnoStanje = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.TRENUTNO_STANJE));
      const zgodovina = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.ZGODOVINA));
      return jsonResponse_({
        ok: true,
        serverTime: nowIso_(),
        data: {
          Otroci: otroci,
          Uporabniki: uporabniki,
          Trenutno_Stanje: trenutnoStanje,
          Zgodovina_Dogodkov: zgodovina.slice(-300).reverse()
        }
      });
    }
    return jsonResponse_({ ok: false, error: 'Neznana GET akcija: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const secret = getAppSecret_();
    if (secret && body.secret !== secret) {
      return jsonResponse_({ ok: false, error: 'Neveljaven varnostni žeton.' });
    }
    const ss = ensureSchema_();
    if (body.action === 'login') return jsonResponse_(handleLogin_(ss, body));
    if (body.action === 'batch_sync') {
      const events = Array.isArray(body.events) ? body.events : [];
      const results = events.map(function (ev) { return processEvent_(ss, ev); });
      const failed = results.filter(function (r) { return r && r.ok === false; });
      if (failed.length > 0) {
        return jsonResponse_({
          ok: false,
          error: failed.map(function (f) { return f.error || 'Napaka dogodka'; }).join(' | '),
          processed: results.length,
          results: results,
          serverTime: nowIso_()
        });
      }
      return jsonResponse_({ ok: true, processed: results.length, results: results, serverTime: nowIso_() });
    }
    return jsonResponse_(processEvent_(ss, body));
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

const HASH_PREFIX_ = 's256v1$';
const HASH_ITERATIONS_ = 1000;

function sha256HexGas_(str) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str), Utilities.Charset.UTF_8);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    const v = bytes[i] < 0 ? bytes[i] + 256 : bytes[i];
    hex += (v < 16 ? '0' : '') + v.toString(16);
  }
  return hex;
}

function timingSafeEqualGas_(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function isHashedGas_(val) {
  return typeof val === 'string' && val.indexOf(HASH_PREFIX_) === 0;
}

function hashCredentialGas_(secret, saltHex, iterations) {
  const clean = String(secret || '').trim();
  if (!clean) return '';
  if (isHashedGas_(clean)) return clean;
  const iters = Math.min(Math.max(Number(iterations) || HASH_ITERATIONS_, 1), 20000);
  const salt = saltHex || sha256HexGas_(Utilities.getUuid() + ':' + Date.now() + ':' + Math.random()).slice(0, 32);
  let current = sha256HexGas_(salt + ':' + clean);
  for (let i = 1; i < iters; i++) {
    current = sha256HexGas_(current + ':' + salt);
  }
  return HASH_PREFIX_ + iters + '$' + salt + '$' + current;
}

function verifyCredentialGas_(candidate, stored) {
  const cleanCandidate = String(candidate || '').trim();
  const cleanStored = String(stored || '').trim();
  if (!cleanCandidate || !cleanStored) return false;
  if (isHashedGas_(cleanStored)) {
    const parts = cleanStored.split('$');
    if (parts.length !== 4) return false;
    const iters = Math.min(Math.max(Number(parts[1]) || HASH_ITERATIONS_, 1), 20000);
    const salt = parts[2];
    const expected = parts[3];
    const computed = hashCredentialGas_(cleanCandidate, salt, iters).split('$')[3] || '';
    return timingSafeEqualGas_(computed, expected);
  }
  return timingSafeEqualGas_(cleanCandidate, cleanStored);
}

function handleLogin_(ss, body) {
  const pin = String(body.pin || '').trim();
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '').trim();

  // Zaščita pred ugibanjem (največ 5 napačnih poskusov v 5 minutah)
  const cache = CacheService.getScriptCache();
  const rateKey = 'login_fail_' + (username ? sha256HexGas_(username).slice(0, 16) : 'pin_pad');
  const failCount = Number(cache.get(rateKey) || '0');
  if (failCount >= 5) {
    return { ok: false, error: 'Preveč napačnih poskusov prijave. Počakajte 5 minut in poskusite znova.' };
  }

  const usersSheet = ss.getSheetByName(SHEET_NAMES.UPORABNIKI);
  const users = readSheetObjects_(usersSheet);
  let matchIndex = -1;
  let match = null;

  for (let i = 0; i < users.length; i++) {
    const u = users[i];
    if (String(u.Aktiven).toUpperCase() === 'NE') continue;
    if (pin) {
      if (verifyCredentialGas_(pin, u.PIN)) { match = u; matchIndex = i; break; }
    } else if (username && password) {
      if (String(u.Uporabnisko_Ime).trim().toLowerCase() === username && verifyCredentialGas_(password, u.Geslo)) {
        match = u; matchIndex = i; break;
      }
    }
  }

  if (!match) {
    cache.put(rateKey, String(failCount + 1), 300);
    return { ok: false, error: 'Napačni prijavni podatki ali PIN.' };
  }

  cache.remove(rateKey);

  // Samodejna nadgradnja starih nešifriranih gesel/PIN-ov v varno zgoščeno obliko
  let pinHashForDevice = String(match.PIN || '').trim();
  if (matchIndex >= 0) {
    const sheetRow = matchIndex + 2;
    if (match.Geslo && !isHashedGas_(match.Geslo)) {
      usersSheet.getRange(sheetRow, 3).setValue(hashCredentialGas_(match.Geslo));
    }
    if (match.PIN && !isHashedGas_(match.PIN)) {
      pinHashForDevice = hashCredentialGas_(match.PIN);
      usersSheet.getRange(sheetRow, 4).setValue(pinHashForDevice);
    }
  }

  return {
    ok: true,
    user: {
      ID_Uporabnika: match.ID_Uporabnika, Uporabnisko_Ime: match.Uporabnisko_Ime,
      PIN_Hash: isHashedGas_(pinHashForDevice) ? pinHashForDevice : '',
      Ime_Priimek: match.Ime_Priimek, Vloga: match.Vloga,
      Telefon: match.Telefon, Trenutna_Proga: match.Trenutna_Proga,
      Skupina: match.Skupina || '', Nivo_Skupine: match.Nivo_Skupine || '',
      Urna_Postavka: match.Urna_Postavka || '25', Aktiven: match.Aktiven
    }
  };
}

function isDuplicateEvent_(historySheet, clientEventId) {
  if (!clientEventId) return false;
  const lastRow = historySheet.getLastRow();
  if (lastRow < 2) return false;
  const startRow = Math.max(2, lastRow - 200);
  const ids = historySheet.getRange(startRow, 9, lastRow - startRow + 1, 1).getValues();
  return ids.some(function (row) { return String(row[0]) === String(clientEventId); });
}

function processEvent_(ss, payload) {
  const action = payload.action;
  const timestamp = payload.timestamp || nowSlovenianTimestamp_();
  const clientEventId = payload.clientEventId || '';
  const historySheet = ss.getSheetByName(SHEET_NAMES.ZGODOVINA);
  if (clientEventId && isDuplicateEvent_(historySheet, clientEventId)) {
    return { ok: true, skipped: true, clientEventId: clientEventId };
  }
  const stateSheet = ss.getSheetByName(SHEET_NAMES.TRENUTNO_STANJE);
  const childrenSheet = ss.getSheetByName(SHEET_NAMES.OTROCI);
  const usersSheet = ss.getSheetByName(SHEET_NAMES.UPORABNIKI);

  if (action === 'handover') {
    const childIds = Array.isArray(payload.childIds) ? payload.childIds : [payload.childId];
    const stateData = stateSheet.getDataRange().getValues();
    childIds.forEach(function (cidRaw) {
      const cid = String(cidRaw);
      let fromName = String(payload.fromInstructorName || 'Neznano');
      let childName = String(payload.childName || cid);
      for (let r = 1; r < stateData.length; r++) {
        if (String(stateData[r][0]) === cid) {
          childName = String(stateData[r][1]);
          fromName = String(stateData[r][3] || fromName);
          stateSheet.getRange(r + 1, 3).setValue(String(payload.toInstructorId || ''));
          stateSheet.getRange(r + 1, 4).setValue(String(payload.toInstructorName || ''));
          if (payload.slope) stateSheet.getRange(r + 1, 6).setValue(String(payload.slope));
          stateSheet.getRange(r + 1, 9).setValue(timestamp);
          break;
        }
      }
      historySheet.appendRow([
        timestamp, cid, childName, fromName, String(payload.toInstructorName || ''),
        String(payload.triggeredBy || ''), String(payload.note || ''), 'PREDAJA', clientEventId
      ]);
    });
    return { ok: true, action: 'handover', count: childIds.length };
  }

  if (action === 'checkin' || action === 'checkout') {
    const cid = String(payload.childId || '');
    const newStatus = action === 'checkin' ? 'Na snegu' : 'Predan staršem';
    const stateData = stateSheet.getDataRange().getValues();
    let childName = String(payload.childName || cid);
    let instructorName = String(payload.instructorName || payload.triggeredBy || '');
    for (let r = 1; r < stateData.length; r++) {
      if (String(stateData[r][0]) === cid) {
        childName = String(stateData[r][1]);
        instructorName = String(stateData[r][3] || instructorName);
        stateSheet.getRange(r + 1, 5).setValue(newStatus);
        stateSheet.getRange(r + 1, action === 'checkin' ? 7 : 8).setValue(timestamp);
        stateSheet.getRange(r + 1, 9).setValue(timestamp);
        break;
      }
    }
    historySheet.appendRow([
      timestamp, cid, childName,
      action === 'checkin' ? 'Starši' : instructorName,
      action === 'checkin' ? instructorName : 'Starši',
      String(payload.triggeredBy || ''),
      String(payload.note || (action === 'checkin' ? 'Jutranji prevzem' : 'Popoldanska oddaja staršem')),
      action === 'checkin' ? 'PREVZEM' : 'ODDAJA', clientEventId
    ]);
    return { ok: true, action: action, childId: cid, status: newStatus };
  }

  if (action === 'update_progress') {
    const cid = String(payload.childId || '');
    const rows = childrenSheet.getDataRange().getValues();
    for (let r = 1; r < rows.length; r++) {
      if (String(rows[r][0]) === cid) {
        if (payload.skillLevel !== undefined) childrenSheet.getRange(r + 1, 7).setValue(payload.skillLevel);
        if (payload.rentalEquipment !== undefined) childrenSheet.getRange(r + 1, 8).setValue(payload.rentalEquipment ? 'DA' : 'NE');
        if (payload.medicalNote !== undefined) childrenSheet.getRange(r + 1, 9).setValue(payload.medicalNote);
        if (payload.chairliftEscort !== undefined) childrenSheet.getRange(r + 1, 10).setValue(payload.chairliftEscort ? 'DA' : 'NE');
        if (payload.diplomaNote !== undefined) childrenSheet.getRange(r + 1, 11).setValue(payload.diplomaNote);
        break;
      }
    }
    return { ok: true, action: 'update_progress', childId: cid };
  }

  if (action === 'update_zone') {
    const iid = String(payload.instructorId || '');
    const slope = String(payload.slope || '');
    const uRows = usersSheet.getDataRange().getValues();
    for (let r = 1; r < uRows.length; r++) {
      if (String(uRows[r][0]) === iid) { usersSheet.getRange(r + 1, 8).setValue(slope); break; }
    }
    const sRows = stateSheet.getDataRange().getValues();
    for (let r = 1; r < sRows.length; r++) {
      if (String(sRows[r][2]) === iid) {
        stateSheet.getRange(r + 1, 6).setValue(slope);
        stateSheet.getRange(r + 1, 9).setValue(timestamp);
      }
    }
    return { ok: true, action: 'update_zone', instructorId: iid, slope: slope };
  }

  if (action === 'upsert_child') {
    const child = payload.child || {};
    const cid = String(child.id || ('OTR-' + Date.now()));
    const rows = childrenSheet.getDataRange().getValues();
    let foundRow = -1;
    for (let r = 1; r < rows.length; r++) {
      if (String(rows[r][0]) === cid) { foundRow = r + 1; break; }
    }
    const rowData = [
      cid, child.fullName || '', child.age || '', child.parentName || '',
      child.parentPhone || '', child.secondaryPhone || '', child.skillLevel || 'Začetnik',
      child.rentalEquipment ? 'DA' : 'NE', child.medicalNote || '',
      child.chairliftEscort ? 'DA' : 'NE', child.diplomaNote || '', child.groupName || ''
    ];
    if (foundRow > 0) {
      childrenSheet.getRange(foundRow, 1, 1, rowData.length).setValues([rowData]);
    } else {
      childrenSheet.appendRow(rowData);
      stateSheet.appendRow([
        cid, child.fullName || '', child.instructorId || '', child.instructorName || '',
        'Prijavljen', child.slope || 'Otroški poligon', '', '', timestamp
      ]);
    }
    return { ok: true, action: 'upsert_child', childId: cid };
  }

  if (action === 'upsert_user') {
    const user = payload.user || {};
    const uid = String(user.id || ('USR-' + Date.now()));
    const uname = String(user.username || '').trim().toLowerCase();
    const rows = usersSheet.getDataRange().getValues();
    let foundRow = -1;
    let existingPassword = '';
    let existingPin = '';
    for (let r = 1; r < rows.length; r++) {
      const rowId = String(rows[r][0] || '').trim();
      const rowUser = String(rows[r][1] || '').trim().toLowerCase();
      if (rowId === uid || (uname && rowUser === uname)) {
        foundRow = r + 1;
        existingPassword = String(rows[r][2] || '').trim();
        existingPin = String(rows[r][3] || '').trim();
        break;
      }
    }
    const rawPassInput = String(user.passwordHash || user.password || '').trim();
    const rawPinInput = String(user.pinHash || user.pin || '').trim();
    const finalPassword = rawPassInput
      ? hashCredentialGas_(rawPassInput)
      : (existingPassword ? hashCredentialGas_(existingPassword) : '');
    const finalPin = rawPinInput
      ? hashCredentialGas_(rawPinInput)
      : (existingPin ? hashCredentialGas_(existingPin) : '');

    const rowData = [
      uid,
      uname,
      finalPassword,
      finalPin,
      String(user.fullName || '').trim(),
      String(user.role || 'UCITELJ').toUpperCase() === 'MANAGER' ? 'MANAGER' : 'UCITELJ',
      String(user.phone || '').trim(),
      String(user.currentSlope || 'Otroški poligon').trim(),
      String(user.groupName || '').trim(),
      String(user.groupLevel || '').trim(),
      Number(user.hourlyRateEur) || 25,
      user.active === false ? 'NE' : 'DA'
    ];
    if (foundRow > 0) {
      usersSheet.getRange(foundRow, 1, 1, rowData.length).setValues([rowData]);
    } else {
      usersSheet.appendRow(rowData);
    }
    return { ok: true, action: 'upsert_user', userId: uid };
  }

  if (action === 'remove_user') {
    const uid = String(payload.instructorId || payload.userId || '');
    const rows = usersSheet.getDataRange().getValues();
    for (let r = 1; r < rows.length; r++) {
      if (String(rows[r][0]) === uid) {
        usersSheet.getRange(r + 1, 12).setValue('NE');
        break;
      }
    }
    return { ok: true, action: 'remove_user', userId: uid };
  }

  if (action === 'cash_payment') {
    const cid = String(payload.childId || '');
    const rows = childrenSheet.getDataRange().getValues();
    for (let r = 1; r < rows.length; r++) {
      if (String(rows[r][0]) === cid) {
        childrenSheet.getRange(r + 1, 18).setValue('DA');
        childrenSheet.getRange(r + 1, 20).setValue(Number(payload.amountEur) || 0);
        childrenSheet.getRange(r + 1, 21).setValue('GOTOVINA');
        childrenSheet.getRange(r + 1, 22).setValue(String(payload.collectedByName || ''));
        childrenSheet.getRange(r + 1, 23).setValue(timestamp);
        childrenSheet.getRange(r + 1, 24).setValue(String(payload.note || ''));
        break;
      }
    }
    historySheet.appendRow([
      timestamp, cid, String(payload.childName || cid), 'Starši',
      String(payload.collectedByName || ''), String(payload.collectedByName || ''),
      'Plačilo v gotovini: ' + (payload.amountEur || 0) + ' €' + (payload.note ? ' — ' + payload.note : ''),
      'PLACILO', clientEventId
    ]);
    return { ok: true, action: 'cash_payment', childId: cid };
  }

  return { ok: false, error: 'Neznana POST akcija: ' + action };
}`;
