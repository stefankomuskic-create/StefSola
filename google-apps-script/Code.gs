/**
 * ŠtefŠola — Google Apps Script Web App API (Code.gs)
 * ====================================================
 * Varen REST vmesnik med mobilno aplikacijo (Android APK / PWA) in Google Preglednico.
 * Podpira:
 *  - GET  ?action=sync          -> Branje vseh 4 zavihkov za offline-first predpomnjenje
 *  - GET  ?action=init          -> Samodejna inicializacija zavihkov in glave stolpcev
 *  - POST action=login          -> Lokalna prijava (uporabniško ime + geslo ali 4-mestni PIN)
 *  - POST action=handover       -> Predaja enega ali več otrok + nespremenljiv zapis v Zgodovina_Dogodkov
 *  - POST action=checkin        -> Jutranji prevzem otroka ("Na snegu")
 *  - POST action=checkout       -> Popoldanska oddaja staršem ("Predan staršem")
 *  - POST action=update_progress-> Posodobitev stopnje znanja, opreme in opombe za diplomo
 *  - POST action=update_schedule-> Posodobitev koledarja (cel dan / dopoldan / popoldan / po urah)
 *  - POST action=update_zone    -> Posodobitev trenutne proge/lokacije na smučišču
 *  - POST action=upsert_child   -> Dodajanje ali urejanje otroka (samo MANAGER)
 *  - POST action=batch_sync     -> Idempotentna obdelava offline čakalne vrste (LockService)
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

// Opcijski skrivni žeton aplikacije (nastavite ga v Script Properties -> APP_SECRET ali pustite prazno za razvoj)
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
    'Zacetek_Datum', 'Konec_Datum', 'Termin_Tip', 'Ura_Od', 'Ura_Do', 'Placano', 'Smucarska_Karta'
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
      return jsonResponse_({ ok: false, error: 'Neveljaven varnostni žeton (APP_SECRET).' });
    }

    const action = params.action || 'sync';
    const ss = ensureSchema_();

    if (action === 'init') {
      return jsonResponse_({
        ok: true,
        message: 'Vsi 4 zavihki so uspešno inicializirani.',
        spreadsheetUrl: ss.getUrl(),
        serverTime: nowIso_(),
      });
    }

    if (action === 'sync') {
      const otroci = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.OTROCI));
      const uporabnikiRaw = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.UPORABNIKI));
      const trenutnoStanje = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.TRENUTNO_STANJE));
      const zgodovina = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.ZGODOVINA));

      // Nikoli ne pošiljamo gesel ali PIN kod pri splošnem branju
      const uporabniki = uporabnikiRaw.map(function (u) {
        return {
          ID_Uporabnika: u.ID_Uporabnika,
          Uporabnisko_Ime: u.Uporabnisko_Ime,
          Ime_Priimek: u.Ime_Priimek,
          Vloga: u.Vloga,
          Telefon: u.Telefon,
          Trenutna_Proga: u.Trenutna_Proga,
          Skupina: u.Skupina || '',
          Nivo_Skupine: u.Nivo_Skupine || '',
          Urna_Postavka: u.Urna_Postavka || '25',
          Aktiven: u.Aktiven,
        };
      });

      return jsonResponse_({
        ok: true,
        serverTime: nowIso_(),
        data: {
          Otroci: otroci,
          Uporabniki: uporabniki,
          Trenutno_Stanje: trenutnoStanje,
          Zgodovina_Dogodkov: zgodovina.slice(-300).reverse(),
        },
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
      return jsonResponse_({ ok: false, error: 'Neveljaven varnostni žeton (APP_SECRET).' });
    }

    const ss = ensureSchema_();
    const action = body.action;

    if (action === 'login') {
      return jsonResponse_(handleLogin_(ss, body));
    }

    if (action === 'batch_sync') {
      const events = Array.isArray(body.events) ? body.events : [];
      const results = [];
      for (let i = 0; i < events.length; i++) {
        results.push(processEvent_(ss, events[i]));
      }
      const failed = results.filter(function (r) { return r && r.ok === false; });
      if (failed.length > 0) {
        return jsonResponse_({
          ok: false,
          error: failed.map(function (f) { return f.error || 'Napaka dogodka'; }).join(' | '),
          processed: results.length,
          results: results,
          serverTime: nowIso_(),
        });
      }
      return jsonResponse_({
        ok: true,
        processed: results.length,
        results: results,
        serverTime: nowIso_(),
      });
    }

    const singleResult = processEvent_(ss, body);
    return jsonResponse_(singleResult);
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
    return { ok: false, error: 'Napačni prijavni podatki ali PIN koda.' };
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
      ID_Uporabnika: match.ID_Uporabnika,
      Uporabnisko_Ime: match.Uporabnisko_Ime,
      PIN_Hash: isHashedGas_(pinHashForDevice) ? pinHashForDevice : '',
      Ime_Priimek: match.Ime_Priimek,
      Vloga: match.Vloga,
      Telefon: match.Telefon,
      Trenutna_Proga: match.Trenutna_Proga,
      Skupina: match.Skupina || '',
      Nivo_Skupine: match.Nivo_Skupine || '',
      Urna_Postavka: match.Urna_Postavka || '25',
      Aktiven: match.Aktiven,
    },
  };
}

function isDuplicateEvent_(historySheet, clientEventId) {
  if (!clientEventId) return false;
  const lastRow = historySheet.getLastRow();
  if (lastRow < 2) return false;
  const startRow = Math.max(2, lastRow - 200);
  const ids = historySheet.getRange(startRow, 9, lastRow - startRow + 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(clientEventId)) return true;
  }
  return false;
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
    const toInstructorId = String(payload.toInstructorId || '');
    const toInstructorName = String(payload.toInstructorName || '');
    const triggeredBy = String(payload.triggeredBy || '');
    const note = String(payload.note || '');
    const slope = String(payload.slope || '');
    const stateData = stateSheet.getDataRange().getValues();

    for (let c = 0; c < childIds.length; c++) {
      const cid = String(childIds[c]);
      let fromName = String(payload.fromInstructorName || 'Neznano');
      let childName = String(payload.childName || cid);

      for (let r = 1; r < stateData.length; r++) {
        if (String(stateData[r][0]) === cid) {
          childName = String(stateData[r][1]);
          fromName = String(stateData[r][3] || fromName);
          stateSheet.getRange(r + 1, 3).setValue(toInstructorId);
          stateSheet.getRange(r + 1, 4).setValue(toInstructorName);
          if (slope) stateSheet.getRange(r + 1, 6).setValue(slope);
          stateSheet.getRange(r + 1, 9).setValue(timestamp);
          break;
        }
      }

      // Nespremenljiv revizijski zapis
      historySheet.appendRow([
        timestamp, cid, childName, fromName, toInstructorName,
        triggeredBy, note, 'PREDAJA', clientEventId
      ]);
    }
    return { ok: true, action: 'handover', count: childIds.length };
  }

  if (action === 'checkin' || action === 'checkout') {
    const cid = String(payload.childId || '');
    const triggeredBy = String(payload.triggeredBy || '');
    const note = String(payload.note || '');
    const newStatus = action === 'checkin' ? 'Na snegu' : 'Predan staršem';
    const stateData = stateSheet.getDataRange().getValues();
    let childName = String(payload.childName || cid);
    let instructorName = String(payload.instructorName || triggeredBy);

    for (let r = 1; r < stateData.length; r++) {
      if (String(stateData[r][0]) === cid) {
        childName = String(stateData[r][1]);
        instructorName = String(stateData[r][3] || instructorName);
        stateSheet.getRange(r + 1, 5).setValue(newStatus);
        if (action === 'checkin') {
          stateSheet.getRange(r + 1, 7).setValue(timestamp);
        } else {
          stateSheet.getRange(r + 1, 8).setValue(timestamp);
        }
        stateSheet.getRange(r + 1, 9).setValue(timestamp);
        break;
      }
    }

    historySheet.appendRow([
      timestamp, cid, childName,
      action === 'checkin' ? 'Starši' : instructorName,
      action === 'checkin' ? instructorName : 'Starši',
      triggeredBy,
      note || (action === 'checkin' ? 'Jutranji prevzem na tečaj' : 'Popoldanska varna oddaja staršem'),
      action === 'checkin' ? 'PREVZEM' : 'ODDAJA',
      clientEventId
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
    const instructorId = String(payload.instructorId || '');
    const slope = String(payload.slope || '');
    const uRows = usersSheet.getDataRange().getValues();
    for (let r = 1; r < uRows.length; r++) {
      if (String(uRows[r][0]) === instructorId) {
        usersSheet.getRange(r + 1, 8).setValue(slope);
        break;
      }
    }
    const sRows = stateSheet.getDataRange().getValues();
    for (let r = 1; r < sRows.length; r++) {
      if (String(sRows[r][2]) === instructorId) {
        stateSheet.getRange(r + 1, 6).setValue(slope);
        stateSheet.getRange(r + 1, 9).setValue(timestamp);
      }
    }
    return { ok: true, action: 'update_zone', instructorId: instructorId, slope: slope };
  }

  if (action === 'update_schedule') {
    const cid = String(payload.childId || '');
    const rows = childrenSheet.getDataRange().getValues();
    for (let r = 1; r < rows.length; r++) {
      if (String(rows[r][0]) === cid) {
        if (payload.startDate !== undefined) childrenSheet.getRange(r + 1, 13).setValue(payload.startDate);
        if (payload.endDate !== undefined) childrenSheet.getRange(r + 1, 14).setValue(payload.endDate);
        if (payload.scheduleSlot !== undefined) childrenSheet.getRange(r + 1, 15).setValue(payload.scheduleSlot);
        if (payload.startTime !== undefined) childrenSheet.getRange(r + 1, 16).setValue(payload.startTime);
        if (payload.endTime !== undefined) childrenSheet.getRange(r + 1, 17).setValue(payload.endTime);
        if (payload.paid !== undefined) childrenSheet.getRange(r + 1, 18).setValue(payload.paid ? 'DA' : 'NE');
        if (payload.hasSkiPass !== undefined) childrenSheet.getRange(r + 1, 19).setValue(payload.hasSkiPass ? 'DA' : 'NE');
        break;
      }
    }
    return { ok: true, action: 'update_schedule', childId: cid };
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

  if (action === 'upsert_child') {
    const child = payload.child || {};
    const cid = String(child.id || ('OTR-' + Date.now()));
    const rows = childrenSheet.getDataRange().getValues();
    let foundRow = -1;
    for (let r = 1; r < rows.length; r++) {
      if (String(rows[r][0]) === cid) {
        foundRow = r + 1;
        break;
      }
    }
    const rowData = [
      cid, child.fullName || '', child.age || '', child.parentName || '',
      child.parentPhone || '', child.secondaryPhone || '', child.skillLevel || 'Začetnik',
      child.rentalEquipment ? 'DA' : 'NE', child.medicalNote || '',
      child.chairliftEscort ? 'DA' : 'NE', child.diplomaNote || '', child.groupName || '',
      child.startDate || '', child.endDate || '', child.scheduleSlot || 'CEL_DAN',
      child.startTime || '09:00', child.endTime || '15:00',
      child.paid === false ? 'NE' : 'DA', child.hasSkiPass === false ? 'NE' : 'DA'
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

  return { ok: false, error: 'Neznana POST akcija: ' + action };
}
