import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  FileSpreadsheet,
  FolderKanban,
  GitMerge,
  HelpCircle,
  Link2,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  DICTIONARY,
  SCHEDULE_SLOT_PRESETS,
  SKILL_LEVELS,
  translateScheduleSlot,
  translateSkillLevel,
} from '../data/i18n';
import {
  estimateDefaultPriceEur,
  fetchGoogleTextViaProxy,
  getTodayIsoDate,
} from '../services/offlineStore';
import type {
  ChildRecord,
  Language,
  ScheduleSlot,
  SkillLevel,
  SkiProject,
} from '../types/skiSchool';
import { formatDateRangeDDMM, parseFlexibleDateToIso } from '../utils/dateFormat';

export type ImportedChildInput = Omit<
  ChildRecord,
  'id' | 'checkInTime' | 'checkOutTime' | 'lastUpdated' | 'status'
>;

export interface MergeChildProposal {
  existingChildId: string;
  incoming: ImportedChildInput;
}

export interface ImportSubmission {
  toCreate: ImportedChildInput[];
  toMerge: MergeChildProposal[];
}

interface ImportChildrenModalProps {
  existingChildren: ChildRecord[];
  projects: SkiProject[];
  lang: Language;
  onClose: () => void;
  onImport: (submission: ImportSubmission) => void;
}

type DuplicateDecision = 'merge' | 'create' | 'skip';

// Sample includes 2 intentional duplicates (Luka Novak & Eva Hočevar) to showcase merge proposals
const SAMPLE_SHEETS_LINES = `Tine Kovačič\t6\tNeznan\tPetra Kovačič\t+38641331201\tCel dan\t06dec\t10dec\tPrvič na tečaju\t190\tDA
Luka Novak\t7\tPlug\tMaja Novak\t+38641234567\tCel dan\t05dec\t11dec\tPodaljšan tečaj do petka\t240\tDA
Eva Hočevar\t8\tPlug\tSimon Hočevar\t+38631800223\tDopoldan\t06dec\t09dec\tDoločen nivo po predhodnem testu\t130\tDA
Julija Horvat\t7\tZačetnik\tMarko Horvat\t+38631442202\tDopoldan\t06dec\t08dec\tIzposoja smuči\t110\tNE
Brina Kos\t9\tVzporedno\tGregor Kos\t+38651664204\tPopoldan\t06dec\t09dec\t\t120\tDA
Maja Vidmar\t6\t\tAna Vidmar\t+38670775205\tPo urah\t06dec\t07dec\tNeznan nivo - ocena na snegu\t75\tNE`;

function normalizeName(str: unknown): string {
  return String(str ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizePhoneDigits(phone: unknown): string {
  return String(phone ?? '')
    .replace(/\D/g, '')
    .slice(-8);
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((c) => c.replace(/^"|"$/g, '').trim());
  }
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseSkillLevel(raw: string, fallback: SkillLevel): SkillLevel {
  const s = raw.trim().toLowerCase();
  if (!s || s === 'neznan' || s === 'unknown' || s === '?') return fallback;
  if (s.startsWith('zač') || s.startsWith('zac') || s.startsWith('beg')) return 'Začetnik';
  if (s.startsWith('plug') || s.startsWith('snow')) return 'Plug';
  if (s.startsWith('vzpor') || s.startsWith('para')) return 'Vzporedno';
  if (s.startsWith('napred') || s.startsWith('adv')) return 'Napredno';
  return fallback;
}

function parseSlot(raw: string, fallback: ScheduleSlot): ScheduleSlot {
  const s = raw.trim().toLowerCase();
  if (!s) return fallback;
  if (s.includes('cel') || s.includes('full')) return 'CEL_DAN';
  if (s.includes('dopol') || s.includes('morn') || s === 'am') return 'DOPOLDAN';
  if (s.includes('popol') || s.includes('after') || s === 'pm') return 'POPOLDAN';
  if (s.includes('ur') || s.includes('hour')) return 'PO_URAH';
  return fallback;
}

function parsePaidFlag(raw: string): boolean {
  const s = raw.trim().toUpperCase();
  if (!s) return false;
  if (s === 'DA' || s === 'YES' || s === 'TRUE' || s === '1' || s === 'PLACANO' || s === 'PLAČANO' || s === 'PAID') {
    return true;
  }
  return false;
}

/**
 * Converts a standard Google Sheets URL into a direct CSV export endpoint.
 * Supports:
 * - https://docs.google.com/spreadsheets/d/SHEET_ID/edit#gid=123
 * - https://docs.google.com/spreadsheets/d/e/2PACX-.../pubhtml
 * - Already-formatted CSV export URLs
 */
function buildGoogleSheetsCsvUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname.includes('google.com')) return null;

    if (trimmed.includes('output=csv') || trimmed.includes('format=csv') || trimmed.includes('tqx=out:csv')) {
      return trimmed;
    }

    // Published link: /spreadsheets/d/e/2PACX-.../pubhtml
    if (parsed.pathname.includes('/d/e/')) {
      const base = trimmed.split('?')[0].replace(/\/pubhtml$/, '/pub');
      return `${base}?output=csv`;
    }

    // Standard link: /spreadsheets/d/{ID}/edit#gid={GID}
    const idMatch = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!idMatch) return null;
    const sheetId = idMatch[1];

    let gid = parsed.searchParams.get('gid') || '';
    if (!gid && parsed.hash) {
      const hashMatch = parsed.hash.match(/gid=(\d+)/);
      if (hashMatch) gid = hashMatch[1];
    }

    const exportUrl = new URL(`https://docs.google.com/spreadsheets/d/${sheetId}/export`);
    exportUrl.searchParams.set('format', 'csv');
    if (gid) exportUrl.searchParams.set('gid', gid);
    return exportUrl.toString();
  } catch {
    return null;
  }
}

interface AnalyzedRow {
  rowKey: string;
  lineNumber: number;
  rawLine: string;
  incoming: ImportedChildInput;
  duplicateOf: ChildRecord | null;
  duplicateReason: string;
  isBatchDuplicate: boolean;
  isInvalid: boolean;
  validationErrors: string[];
}

export const ImportChildrenModal: React.FC<ImportChildrenModalProps> = ({
  existingChildren,
  projects,
  lang,
  onClose,
  onImport,
}) => {
  const t = DICTIONARY[lang];
  const today = getTodayIsoDate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sheetsUrl, setSheetsUrl] = useState('');
  const [fetchingSheet, setFetchingSheet] = useState(false);
  const [sheetError, setSheetError] = useState('');
  const [sheetSuccess, setSheetSuccess] = useState('');
  const [showSheetsHelp, setShowSheetsHelp] = useState(false);

  const [rawText, setRawText] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || 'PRJ-KG');
  const [defaultLevel, setDefaultLevel] = useState<SkillLevel>('Neznan');
  const [defaultSlot, setDefaultSlot] = useState<ScheduleSlot>('CEL_DAN');
  const [defaultStartDate, setDefaultStartDate] = useState(projects[0]?.startDate || today);
  const [defaultEndDate, setDefaultEndDate] = useState(projects[0]?.endDate || today);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId],
  );

  // Decision per duplicate rowKey (defaults to 'merge')
  const [decisions, setDecisions] = useState<Record<string, DuplicateDecision>>({});

  const handleFetchGoogleSheet = async () => {
    setSheetError('');
    setSheetSuccess('');
    const csvUrl = buildGoogleSheetsCsvUrl(sheetsUrl);
    if (!csvUrl) {
      setSheetError(
        lang === 'sl'
          ? 'Neveljaven Google Sheets URL. Kopirajte celotno povezavo iz brskalnika (https://docs.google.com/spreadsheets/d/...).'
          : 'Invalid Google Sheets URL. Paste the full link from your browser (https://docs.google.com/spreadsheets/d/...).',
      );
      return;
    }

    setFetchingSheet(true);
    try {
      const proxyRes = await fetchGoogleTextViaProxy(csvUrl);
      if (!proxyRes.ok) {
        setSheetError(
          proxyRes.errorCode === 'AUTH_REQUIRED'
            ? lang === 'sl'
              ? 'Google Preglednica ni javno berljiva. V Google Sheets kliknite Deli (Share) → "Vsakdo s povezavo (Ogledovalec)" ali Datoteka → Objavi v spletu (CSV).'
              : 'Sheet is private. In Google Sheets click Share → "Anyone with the link (Viewer)" or File → Publish to web (CSV).'
            : proxyRes.error ||
                (lang === 'sl'
                  ? 'Prenos iz Google Sheets ni uspel (preverite, da ima preglednica dostop "Vsakdo s povezavo" ali uporabite Copy-Paste iz celic).'
                  : 'Could not fetch Google Sheet (ensure link sharing is "Anyone with link" or copy-paste cells directly).'),
        );
        return;
      }
      const text = proxyRes.text || '';
      if (!text.trim()) {
        setSheetError(
          lang === 'sl'
            ? 'Google Preglednica je prazna ali nima berljivih vrstic.'
            : 'Google Sheet appears to be empty.',
        );
        return;
      }
      setRawText(text);
      setSheetSuccess(
        lang === 'sl'
          ? 'Podatki uspešno preneseni iz Google Sheets! Spodaj preverite predogled in morebitne duplikate.'
          : 'Loaded data from Google Sheets! Review preview and duplicate merge suggestions below.',
      );
    } finally {
      setFetchingSheet(false);
    }
  };

  const analyzedRows = useMemo<AnalyzedRow[]>(() => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const results: AnalyzedRow[] = [];
    const seenBatchNames = new Set<string>();

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      const hasDelimiter = line.includes('\t') || line.includes(';') || line.includes(',');
      // Skip header row if present
      if (/^(ime|id_otroka|full\s*name|name)/i.test(line) && hasDelimiter) {
        continue;
      }

      const delimiter = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
      const cols = hasDelimiter ? splitDelimitedLine(line, delimiter) : [line.trim()];

      // Support both 9-11 column import format and full Google Sheets "Otroci" export (where col[0] starts with OTR-)
      const isOtrociTabFormat = /^OTR-/i.test(cols[0] || '');
      const fullName = (isOtrociTabFormat ? cols[1] || '' : cols[0] || '').trim();
      const validationErrors: string[] = [];

      if (!hasDelimiter || cols.length < 2) {
        validationErrors.push(
          lang === 'sl'
            ? 'Manjkajo stolpci — ločite podatke s tabulatorjem, vejico ali podpičjem'
            : 'Missing columns — separate fields with tab, comma, or semicolon',
        );
      }
      if (!fullName || fullName.length < 2) {
        validationErrors.push(
          lang === 'sl' ? 'Manjka ime in priimek otroka' : 'Missing child full name',
        );
      }

      const rawAge = (isOtrociTabFormat ? cols[2] : cols[1])?.trim() || '';
      const rawSkill = (isOtrociTabFormat ? cols[6] : cols[2])?.trim() || '';
      const rawParentName = (isOtrociTabFormat ? cols[3] : cols[3])?.trim() || '';
      const rawParentPhone = (isOtrociTabFormat ? cols[4] : cols[4])?.trim() || '';
      const rawSlot = (isOtrociTabFormat ? cols[14] : cols[5])?.trim() || '';
      const rawStart = (isOtrociTabFormat ? cols[12] : cols[6])?.trim() || '';
      const rawEnd = (isOtrociTabFormat ? cols[13] : cols[7])?.trim() || '';
      const rawNote = isOtrociTabFormat
        ? (cols[8] || cols[10] || '').trim()
        : (cols[8] || '').trim();
      const rawPrice = (isOtrociTabFormat ? cols[19] : cols[9])?.trim() || '';
      const rawPaid = (isOtrociTabFormat ? cols[17] : cols[10])?.trim() || '';

      const parsedAge = rawAge !== '' ? Number(rawAge) : NaN;
      const ageValid = Number.isInteger(parsedAge) && parsedAge >= 2 && parsedAge <= 25;
      if (!ageValid) {
        validationErrors.push(
          lang === 'sl'
            ? 'Manjka ali neveljavna starost (2–25)'
            : 'Missing or invalid age (2–25)',
        );
      }

      const phoneDigits = rawParentPhone.replace(/\D/g, '');
      const hasValidPhone = phoneDigits.length >= 6;
      const hasParentName = rawParentName.length >= 2;

      if (!hasParentName && !hasValidPhone) {
        validationErrors.push(
          lang === 'sl'
            ? 'Manjka ime starša ali veljavna telefonska številka'
            : 'Missing parent name or valid phone number',
        );
      } else if (rawParentPhone && !hasValidPhone) {
        validationErrors.push(
          lang === 'sl'
            ? 'Neveljavna telefonska številka starša'
            : 'Invalid parent phone number',
        );
      }

      const slot: ScheduleSlot = parseSlot(rawSlot, defaultSlot);
      const skillLevel: SkillLevel = parseSkillLevel(rawSkill, defaultLevel);
      let startDate = parseFlexibleDateToIso(rawStart, defaultStartDate);
      let endDate = parseFlexibleDateToIso(rawEnd, defaultEndDate);
      if (endDate < startDate) endDate = startDate;

      let priceEur = 0;
      if (rawPrice !== '') {
        const cleanedPrice = Number(rawPrice.replace(',', '.').replace(/[^\d.-]/g, ''));
        if (!Number.isFinite(cleanedPrice) || cleanedPrice < 0) {
          validationErrors.push(
            lang === 'sl' ? 'Neveljavna cena (€)' : 'Invalid price (€)',
          );
        } else {
          priceEur = cleanedPrice;
        }
      } else if (validationErrors.length === 0) {
        priceEur = estimateDefaultPriceEur(slot);
      }

      const paid = rawPaid !== '' ? parsePaidFlag(rawPaid) : false;
      const isInvalid = validationErrors.length > 0;
      const age = ageValid ? parsedAge : 0;
      const preset = SCHEDULE_SLOT_PRESETS[slot];
      const estimatedBirthYear = ageValid ? new Date().getFullYear() - age : new Date().getFullYear();
      const birthDate = ageValid ? `${estimatedBirthYear}-05-15` : '';

      const incoming: ImportedChildInput = {
        fullName: fullName || line,
        age,
        birthDate,
        projectId: selectedProjectId,
        parentName: rawParentName,
        parentPhone: rawParentPhone,
        secondaryPhone: '',
        skillLevel,
        rentalEquipment: /izposoj|rental/i.test(rawNote),
        medicalNote: /alerg|astm|epipen|sladkor|očal/i.test(rawNote) ? rawNote : '',
        chairliftEscort: ageValid && age <= 6,
        diplomaNote: rawNote,
        groupName: lang === 'sl' ? 'Čaka razporeditev' : 'Awaiting assignment',
        currentInstructorId: '',
        currentInstructorName: '',
        slopeLocation: selectedProject
          ? `Recepcija (${selectedProject.location})`
          : 'Recepcija',
        startDate,
        endDate,
        scheduleSlot: slot,
        startTime: preset.startTime,
        endTime: preset.endTime,
        paid,
        hasSkiPass: true,
        priceEur,
        paymentMethod: paid ? 'NAKAZILO' : 'NEPLACANO',
        paidAt: '',
        paidByInstructorId: '',
        paidByInstructorName: '',
        paymentNote: '',
      };

      // Detect duplicate against existing roster (only for valid rows)
      const normName = normalizeName(fullName || line);
      const normFirst = normName.split(' ')[0] || '';
      const normPhone = normalizePhoneDigits(rawParentPhone);

      let duplicateOf: ChildRecord | null = null;
      let duplicateReason = '';
      let isBatchDuplicate = false;

      if (!isInvalid) {
        for (const existing of existingChildren) {
          const exName = normalizeName(existing.fullName);
          const exFirst = exName.split(' ')[0] || '';
          const exPhone = normalizePhoneDigits(existing.parentPhone);

          if (exName === normName) {
            duplicateOf = existing;
            duplicateReason =
              lang === 'sl' ? 'Enako ime in priimek' : 'Exact name match';
            break;
          }
          if (normPhone.length >= 7 && exPhone === normPhone && exFirst === normFirst) {
            duplicateOf = existing;
            duplicateReason =
              lang === 'sl' ? 'Enak telefon starša in ime' : 'Same parent phone & first name';
            break;
          }
        }

        isBatchDuplicate = !duplicateOf && seenBatchNames.has(normName);
        seenBatchNames.add(normName);
      }

      results.push({
        rowKey: `${idx}-${normName}`,
        lineNumber: idx + 1,
        rawLine: line,
        incoming,
        duplicateOf,
        duplicateReason: isBatchDuplicate
          ? lang === 'sl'
            ? 'Podvojen znotraj uvozne datoteke'
            : 'Duplicate within import list'
          : duplicateReason,
        isBatchDuplicate,
        isInvalid,
        validationErrors,
      });
    }

    return results;
  }, [
    rawText,
    selectedProjectId,
    selectedProject,
    defaultLevel,
    defaultSlot,
    defaultStartDate,
    defaultEndDate,
    existingChildren,
    lang,
  ]);

  const getDecision = (row: AnalyzedRow): DuplicateDecision => {
    if (row.isInvalid) return 'skip';
    if (decisions[row.rowKey]) return decisions[row.rowKey];
    if (row.duplicateOf) return 'merge';
    if (row.isBatchDuplicate) return 'skip';
    return 'create';
  };

  const setDecision = (rowKey: string, decision: DuplicateDecision) => {
    setDecisions((prev) => ({ ...prev, [rowKey]: decision }));
  };

  const invalidRows = analyzedRows.filter((r) => r.isInvalid);
  const duplicateRows = analyzedRows.filter((r) => !r.isInvalid && (r.duplicateOf || r.isBatchDuplicate));

  const summary = useMemo(() => {
    let toCreate = 0;
    let toMerge = 0;
    let toSkip = 0;
    let invalidCount = 0;
    for (const row of analyzedRows) {
      if (row.isInvalid) {
        invalidCount += 1;
        continue;
      }
      const d = getDecision(row);
      if (d === 'merge' && row.duplicateOf) toMerge += 1;
      else if (d === 'skip') toSkip += 1;
      else toCreate += 1;
    }
    return { toCreate, toMerge, toSkip, invalidCount };
  }, [analyzedRows, decisions]);

  const handleSetAllDuplicatesMerge = () => {
    const next: Record<string, DuplicateDecision> = { ...decisions };
    for (const row of analyzedRows) {
      if (row.isInvalid) continue;
      if (row.duplicateOf) next[row.rowKey] = 'merge';
      else if (row.isBatchDuplicate) next[row.rowKey] = 'skip';
    }
    setDecisions(next);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleDownloadTemplate = () => {
    const header =
      'Ime_Priimek,Starost,Nivo,Ime_Starsa,Telefon,Termin,Od_DD_MM,Do_DD_MM,Opomba,Cena_EUR,Placano\n';
    const csvBody = SAMPLE_SHEETS_LINES.replace(/\t/g, ',');
    const blob = new Blob(['\uFEFF' + header + csvBody], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'StefSola_Google_Sheets_Predloga.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirm = () => {
    const toCreate: ImportedChildInput[] = [];
    const toMerge: MergeChildProposal[] = [];

    for (const row of analyzedRows) {
      if (row.isInvalid) continue;
      const d = getDecision(row);
      if (d === 'skip') continue;
      if (d === 'merge' && row.duplicateOf) {
        toMerge.push({
          existingChildId: row.duplicateOf.id,
          incoming: row.incoming,
        });
      } else {
        toCreate.push(row.incoming);
      }
    }

    if (toCreate.length === 0 && toMerge.length === 0) return;
    onImport({ toCreate, toMerge });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]"
    >
      <div className="w-full sm:max-w-3xl max-h-[93vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#15803D] shrink-0" />
              <span>
                {lang === 'sl'
                  ? 'Uvoz učencev (Google Sheets / CSV) & Združevanje'
                  : 'Import Students (Google Sheets / CSV) & Merge'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'sl'
                ? 'Neposreden uvoz iz Google Sheets povezave, Copy-Paste iz preglednice ali CSV. Sistem samodejno zazna duplikate in predlaga merge.'
                : 'Import directly from a Google Sheets link, copy-paste from spreadsheet cells, or upload CSV. Duplicates are automatically detected with merge proposals.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Direct Google Sheets Link Importer */}
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-[#0B1B2B] flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#15803D] shrink-0" />
                <span>
                  {lang === 'sl'
                    ? 'Uvoz neposredno iz Google Sheets povezave'
                    : 'Import directly from Google Sheets URL'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowSheetsHelp((v) => !v)}
                className="text-xs font-bold text-[#15803D] hover:underline inline-flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{lang === 'sl' ? 'Navodila' : 'How-to'}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={sheetsUrl}
                onChange={(e) => setSheetsUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/.../edit#gid=0"
                className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-emerald-300 bg-white font-mono text-xs text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
              />
              <button
                type="button"
                disabled={fetchingSheet || !sheetsUrl.trim()}
                onClick={handleFetchGoogleSheet}
                className="min-h-[46px] px-4 rounded-xl bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 hover:bg-[#166534] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                {fetchingSheet ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4" />
                )}
                <span>
                  {lang === 'sl' ? 'Prenesi iz Google Sheets' : 'Fetch Google Sheet'}
                </span>
              </button>
            </div>

            {sheetError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-800">
                {sheetError}
              </div>
            )}
            {sheetSuccess && (
              <div className="rounded-xl bg-white border border-emerald-300 px-3 py-2 text-xs font-semibold text-[#15803D]">
                {sheetSuccess}
              </div>
            )}

            {showSheetsHelp && (
              <ol className="rounded-xl bg-white border border-emerald-200 p-3 text-xs text-slate-700 list-decimal pl-5 space-y-1 leading-relaxed">
                <li>
                  {lang === 'sl'
                    ? 'V Google Preglednici pripravite stolpce v vrstnem redu: Ime_Priimek | Starost | Nivo | Ime_Starsa | Telefon | Termin | Od (06dec) | Do (10dec) | Opomba | Cena € | Plačano (DA/NE).'
                    : 'In Google Sheets prepare columns: Full_Name | Age | Level | Parent | Phone | Slot | Start (06dec) | End (10dec) | Note | Price € | Paid (YES/NO).'}
                </li>
                <li>
                  {lang === 'sl'
                    ? 'Kliknite Deli (Share) → Splošni dostop: "Vsakdo s povezavo" (Ogledovalec) in prilepite povezavo zgoraj.'
                    : 'Click Share → General access: "Anyone with the link" (Viewer) and paste the link above.'}
                </li>
                <li>
                  {lang === 'sl'
                    ? 'Ali še hitreje brez deljenja: v Google Sheets označite celice (Ctrl+C) in jih neposredno prilepite (Ctrl+V) v spodnje polje!'
                    : 'Or even faster without sharing: select rows in Google Sheets (Ctrl+C) and paste directly (Ctrl+V) below!'}
                </li>
              </ol>
            )}
          </div>

          {/* Defaults */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#0B1B2B]">
                {lang === 'sl'
                  ? 'Ciljni projekt in privzete vrednosti'
                  : 'Target project & defaults'}
              </div>
              <div className="flex items-center gap-1.5">
                <FolderKanban className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <select
                  value={selectedProjectId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setSelectedProjectId(pid);
                    const p = projects.find((item) => item.id === pid);
                    if (p) {
                      setDefaultStartDate(p.startDate);
                      setDefaultEndDate(p.endDate);
                    }
                  }}
                  className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-extrabold text-[#0B1B2B]"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.location} · {formatDateRangeDDMM(p.startDate, p.endDate, lang)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'sl' ? 'Privzeti nivo' : 'Default level'}
                </label>
                <select
                  value={defaultLevel}
                  onChange={(e) => setDefaultLevel(e.target.value as SkillLevel)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#0B1B2B]"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {translateSkillLevel(lvl, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'sl' ? 'Privzeti termin' : 'Default slot'}
                </label>
                <select
                  value={defaultSlot}
                  onChange={(e) => setDefaultSlot(e.target.value as ScheduleSlot)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#0B1B2B]"
                >
                  {(['CEL_DAN', 'DOPOLDAN', 'POPOLDAN', 'PO_URAH'] as ScheduleSlot[]).map((slot) => (
                    <option key={slot} value={slot}>
                      {translateScheduleSlot(slot, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'sl' ? 'Od' : 'Start'} ({formatDateRangeDDMM(defaultStartDate, defaultStartDate, lang)})
                </label>
                <input
                  type="date"
                  value={defaultStartDate}
                  onChange={(e) => {
                    setDefaultStartDate(e.target.value);
                    if (defaultEndDate < e.target.value) setDefaultEndDate(e.target.value);
                  }}
                  className="w-full min-h-[40px] px-2 rounded-xl border border-slate-300 bg-white font-mono text-xs text-[#0B1B2B]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'sl' ? 'Do' : 'End'} ({formatDateRangeDDMM(defaultEndDate, defaultEndDate, lang)})
                </label>
                <input
                  type="date"
                  min={defaultStartDate}
                  value={defaultEndDate}
                  onChange={(e) => setDefaultEndDate(e.target.value)}
                  className="w-full min-h-[40px] px-2 rounded-xl border border-slate-300 bg-white font-mono text-xs text-[#0B1B2B]"
                />
              </div>
            </div>
          </div>

          {/* Quick CSV / Paste / Sample Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-800"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>{lang === 'sl' ? 'Naloži CSV / TSV' : 'Upload CSV / TSV'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRawText(SAMPLE_SHEETS_LINES);
                setDecisions({});
              }}
              className="min-h-[42px] px-3.5 rounded-xl bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-orange-100"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'sl'
                  ? 'Primer iz Google Sheets (z duplikati)'
                  : 'Load Sample (with duplicates)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{lang === 'sl' ? 'Predloga za Google Sheets' : 'Sheets Template'}</span>
            </button>
          </div>

          {/* Paste directly from Google Sheets (Tab / Comma / Semicolon) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'sl'
                ? 'Ali prilepite celice neposredno iz Google Sheets (Ctrl+V):'
                : 'Or copy-paste rows directly from Google Sheets (Ctrl+V):'}
            </label>
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                lang === 'sl'
                  ? 'Tine Kovačič\t6\tNeznan\tPetra Kovačič\t+38641331201\tCel dan\t06dec\t10dec\tOpomba\t190\tDA'
                  : 'Tine Kovačič\t6\tUnknown\tPetra Kovačič\t+38641331201\tFull day\t06dec\t10dec\tNote\t190\tYES'
              }
              className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

          {/* INVALID ROWS WARNING BANNER */}
          {invalidRows.length > 0 && (
            <div className="rounded-2xl bg-red-50 border-2 border-red-300 p-3.5 space-y-1">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-extrabold text-red-950">
                    {lang === 'sl'
                      ? `Zaznane neveljavne ali nepopolne vrstice (${invalidRows.length}) — izključene iz uvoza`
                      : `Invalid or incomplete rows detected (${invalidRows.length}) — excluded from import`}
                  </div>
                  <p className="text-xs text-red-900">
                    {lang === 'sl'
                      ? 'Sistem ne izmišlja manjkajoče starosti, kontaktov staršev ali plačil. Popravite vrstice z napako ali uvozite samo veljavne zapise.'
                      : 'The system never invents missing ages, parent contacts, or payment flags. Fix invalid rows above or import only the valid rows.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* DUPLICATE DETECTION & MERGE PROPOSAL BANNER */}
          {duplicateRows.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-3.5 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-extrabold text-amber-950">
                      {lang === 'sl'
                        ? `Zaznani možni duplikati (${duplicateRows.length}) — predlagan MERGE`
                        : `Possible duplicates detected (${duplicateRows.length}) — MERGE suggested`}
                    </div>
                    <p className="text-xs text-amber-900">
                      {lang === 'sl'
                        ? 'Združitev (Merge) ohrani obstoječega učitelja, status prisotnosti in zgodovino otroka ter dopolni nove datume, nivo, telefon in opombe.'
                        : 'Merge preserves existing instructor, attendance status, and history while updating schedule dates, skill level, phone, and notes.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSetAllDuplicatesMerge}
                  className="min-h-[38px] px-3.5 rounded-xl bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-amber-800 shrink-0 whitespace-nowrap"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  <span>{lang === 'sl' ? 'Združi vse' : 'Merge all'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Live Analyzed Preview with Per-Row Merge & Validation Controls */}
          {analyzedRows.length > 0 && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#0B1B2B]">
                <span>
                  {lang === 'sl' ? 'Predogled uvoza' : 'Import Preview'} ({analyzedRows.length})
                </span>
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                  <span className="text-[#15803D]">+{summary.toCreate} {lang === 'sl' ? 'novih' : 'new'}</span>
                  {summary.toMerge > 0 && (
                    <span className="text-[#EA580C]">⇄ {summary.toMerge} merge</span>
                  )}
                  {summary.toSkip > 0 && (
                    <span className="text-slate-400">× {summary.toSkip} {lang === 'sl' ? 'preskoč.' : 'skip'}</span>
                  )}
                  {summary.invalidCount > 0 && (
                    <span className="text-red-700 font-extrabold">
                      ! {summary.invalidCount} {lang === 'sl' ? 'neveljavnih' : 'invalid'}
                    </span>
                  )}
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
                {analyzedRows.map((row) => {
                  if (row.isInvalid) {
                    return (
                      <div key={row.rowKey} className="p-3 bg-red-50/75 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0 flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] font-bold text-red-700">
                              #{row.lineNumber}
                            </span>
                            <span className="font-mono font-bold text-red-950 break-all">
                              {row.rawLine}
                            </span>
                          </div>
                          <span className="text-[11px] font-extrabold text-red-700 bg-red-100 border border-red-300 px-2 py-0.5 rounded-md inline-flex items-center gap-1 shrink-0">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {lang === 'sl' ? 'Neveljavna vrstica (izključena)' : 'Invalid row (excluded)'}
                          </span>
                        </div>
                        <ul className="list-disc pl-5 text-[11px] font-semibold text-red-800 space-y-0.5">
                          {row.validationErrors.map((errMsg, errIdx) => (
                            <li key={errIdx}>{errMsg}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  }

                  const decision = getDecision(row);
                  const isDup = Boolean(row.duplicateOf || row.isBatchDuplicate);

                  return (
                    <div
                      key={row.rowKey}
                      className={`p-3 space-y-2 ${
                        decision === 'skip'
                          ? 'bg-slate-50/70 opacity-60'
                          : isDup
                            ? 'bg-amber-50/50'
                            : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-[#0B1B2B] text-sm">
                              {row.incoming.fullName}
                            </span>
                            <span className="font-mono text-slate-500">
                              {row.incoming.age}{lang === 'sl' ? 'l' : 'y'}
                            </span>
                            <span
                              className={`font-bold ${
                                row.incoming.skillLevel === 'Neznan'
                                  ? 'text-amber-700'
                                  : 'text-[#EA580C]'
                              }`}
                            >
                              {translateSkillLevel(row.incoming.skillLevel, lang)}
                            </span>
                            <span className="font-mono text-slate-600">
                              {formatDateRangeDDMM(row.incoming.startDate, row.incoming.endDate, lang)} ·{' '}
                              {translateScheduleSlot(row.incoming.scheduleSlot, lang)}
                            </span>
                            <span className="font-mono font-bold text-[#0B1B2B] whitespace-nowrap">
                              {row.incoming.priceEur}&nbsp;€ ({row.incoming.paid ? (lang === 'sl' ? 'Plačano' : 'Paid') : lang === 'sl' ? 'Neplačano' : 'Unpaid'})
                            </span>
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            {row.incoming.parentName || (lang === 'sl' ? 'Brez imena starša' : 'No parent name')}
                            {row.incoming.parentPhone ? ` · ${row.incoming.parentPhone}` : ''}
                            {row.incoming.diplomaNote ? ` · ${row.incoming.diplomaNote}` : ''}
                          </div>
                        </div>

                        {!isDup && (
                          <span className="text-[11px] font-extrabold text-[#15803D] inline-flex items-center gap-1 shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            {lang === 'sl' ? 'Nov zapis' : 'New record'}
                          </span>
                        )}
                      </div>

                      {/* Duplicate Side-by-Side Comparison + Decision Controls */}
                      {isDup && (
                        <div className="rounded-xl bg-white border border-amber-300 p-2.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-amber-900 inline-flex items-center gap-1.5">
                              <GitMerge className="w-3.5 h-3.5 text-[#EA580C]" />
                              <span>
                                {lang === 'sl' ? 'Duplikat:' : 'Duplicate:'} {row.duplicateReason}
                              </span>
                            </span>

                            <div className="flex items-center gap-1">
                              {row.duplicateOf && (
                                <button
                                  type="button"
                                  onClick={() => setDecision(row.rowKey, 'merge')}
                                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-extrabold transition ${
                                    decision === 'merge'
                                      ? 'bg-[#EA580C] text-white'
                                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  }`}
                                >
                                  {lang === 'sl' ? 'Združi (Merge)' : 'Merge'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDecision(row.rowKey, 'create')}
                                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold transition ${
                                  decision === 'create'
                                    ? 'bg-[#0B1B2B] text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                {lang === 'sl' ? 'Kot nov' : 'Add new'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDecision(row.rowKey, 'skip')}
                                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold transition ${
                                  decision === 'skip'
                                    ? 'bg-slate-700 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                {lang === 'sl' ? 'Preskoči' : 'Skip'}
                              </button>
                            </div>
                          </div>

                          {row.duplicateOf && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1 border-t border-amber-100">
                              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
                                <div className="font-bold text-slate-500">
                                  {lang === 'sl' ? 'Obstoječi zapis' : 'Existing'} ({row.duplicateOf.id})
                                </div>
                                <div className="text-[#0B1B2B] font-semibold">
                                  {translateSkillLevel(row.duplicateOf.skillLevel, lang)} ·{' '}
                                  {formatDateRangeDDMM(row.duplicateOf.startDate, row.duplicateOf.endDate, lang)} ·{' '}
                                  {row.duplicateOf.currentInstructorName ||
                                    (lang === 'sl' ? 'Nerazporejen' : 'Unassigned')}
                                </div>
                              </div>
                              <div className="rounded-lg bg-orange-50/70 px-2.5 py-1.5">
                                <div className="font-bold text-[#EA580C]">
                                  {lang === 'sl' ? 'Po združitvi (Merge)' : 'After Merge'}
                                </div>
                                <div className="text-[#0B1B2B] font-semibold">
                                  {translateSkillLevel(
                                    row.incoming.skillLevel !== 'Neznan'
                                      ? row.incoming.skillLevel
                                      : row.duplicateOf.skillLevel,
                                    lang,
                                  )}{' '}
                                  · {formatDateRangeDDMM(row.incoming.startDate, row.incoming.endDate, lang)} ·{' '}
                                  {row.duplicateOf.currentInstructorName ||
                                    (lang === 'sl' ? 'Ohrani status' : 'Keeps status')}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              disabled={summary.toCreate === 0 && summary.toMerge === 0}
              onClick={handleConfirm}
              className="min-h-[50px] rounded-xl bg-[#EA580C] text-white text-sm font-extrabold hover:bg-[#C2410C] disabled:opacity-40"
            >
              {lang === 'sl'
                ? `Izvedi uvoz (${summary.toCreate} novih${summary.toMerge > 0 ? ` · ${summary.toMerge} merge` : ''})`
                : `Confirm Import (${summary.toCreate} new${summary.toMerge > 0 ? ` · ${summary.toMerge} merge` : ''})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
