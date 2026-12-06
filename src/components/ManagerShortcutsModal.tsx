import React from 'react';
import {
  Backpack,
  Bell,
  Calculator,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Database,
  Download,
  FolderKanban,
  History,
  Phone,
  PlayCircle,
  RefreshCw,
  Siren,
  Upload,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { Language } from '../types/skiSchool';

export interface ManagerShortcutActions {
  onAddChild: () => void;
  onImportSheets: () => void;
  onOpenProjects: () => void;
  onAddInstructor: () => void;
  onOpenGroupSwap: () => void;
  onOpenCoverage: () => void;
  onOpenEquipmentPayments: (focus?: 'payments' | 'equipment' | 'passes' | 'safety') => void;
  onOpenCalendar: () => void;
  onOpenReports: () => void;
  onOpenHistory: () => void;
  onOpenSheetsHub: () => void;
  onOpenTeamContacts: () => void;
  onOpenNotifications: () => void;
  onOpenSos: () => void;
  onBulkCheckInScheduled: () => void;
  onBulkCheckOutOnSnow: () => void;
  onExportCsv: () => void;
}

interface ManagerShortcutsModalProps {
  lang: Language;
  alertCount: number;
  unpaidCount: number;
  onSnowCount: number;
  scheduledTodayCount: number;
  actions: ManagerShortcutActions;
  onClose: () => void;
}

export const ManagerShortcutsModal: React.FC<ManagerShortcutsModalProps> = ({
  lang,
  alertCount,
  unpaidCount,
  onSnowCount,
  scheduledTodayCount,
  actions,
  onClose,
}) => {
  const run = (fn: () => void) => {
    onClose();
    fn();
  };

  const groups: {
    title: string;
    items: {
      id: string;
      label: string;
      sublabel: string;
      icon: React.ComponentType<{ className?: string }>;
      accent?: 'orange' | 'green' | 'red' | 'navy';
      onClick: () => void;
    }[];
  }[] = [
    {
      title: lang === 'sl' ? 'Vpis, uvoz in razporeditev' : 'Enrollment, Import & Scheduling',
      items: [
        {
          id: 'add-child',
          label: lang === 'sl' ? 'Dodaj otroka' : 'Add Student',
          sublabel: lang === 'sl' ? 'Nov vpis v projekt in skupino' : 'New student enrollment',
          icon: UserPlus,
          accent: 'navy',
          onClick: () => run(actions.onAddChild),
        },
        {
          id: 'import-sheets',
          label: lang === 'sl' ? 'Uvoz iz Google Sheets' : 'Import Google Sheets',
          sublabel: lang === 'sl' ? 'CSV / link + zaznava duplikatov' : 'CSV / URL + duplicate merge',
          icon: Upload,
          accent: 'green',
          onClick: () => run(actions.onImportSheets),
        },
        {
          id: 'projects',
          label: lang === 'sl' ? 'Projekti & lokacije' : 'Projects & Locations',
          sublabel: lang === 'sl' ? 'Dodeljevanje učiteljev po dnevih' : 'Assign instructors by day',
          icon: FolderKanban,
          accent: 'orange',
          onClick: () => run(actions.onOpenProjects),
        },
        {
          id: 'add-instructor',
          label: lang === 'sl' ? 'Dodaj učitelja' : 'Add Instructor',
          sublabel: lang === 'sl' ? 'Nov račun, PIN in nivo skupine' : 'New account, PIN & group level',
          icon: Users,
          onClick: () => run(actions.onAddInstructor),
        },
        {
          id: 'swap-instructor',
          label: lang === 'sl' ? 'Menjava učitelja (bolniška)' : 'Swap Instructor (Sick Leave)',
          sublabel: lang === 'sl' ? 'Nadomeščanje za dan ali celoten tečaj' : 'Single-day cover or full course',
          icon: RefreshCw,
          accent: 'orange',
          onClick: () => run(actions.onOpenGroupSwap),
        },
      ],
    },
    {
      title: lang === 'sl' ? 'Pregledi in poročila' : 'Overviews & Reports',
      items: [
        {
          id: 'coverage',
          label: lang === 'sl' ? 'Pregled učiteljev (dan/lokacija)' : 'Instructor Coverage Matrix',
          sublabel: lang === 'sl' ? 'Matrika po dnevih, lokacijah in projektih' : 'Day, location & project grid',
          icon: ClipboardList,
          accent: 'orange',
          onClick: () => run(actions.onOpenCoverage),
        },
        {
          id: 'payments',
          label: lang === 'sl' ? `Plačila in poravnave (${unpaidCount})` : `Payments & Unpaid (${unpaidCount})`,
          sublabel: lang === 'sl' ? 'Gotovina, nakazila, neplačniki' : 'Cash, transfers, unpaid list',
          icon: CreditCard,
          onClick: () => run(() => actions.onOpenEquipmentPayments('payments')),
        },
        {
          id: 'equipment',
          label: lang === 'sl' ? 'Oprema, izposoja in karte' : 'Equipment, Rentals & Passes',
          sublabel: lang === 'sl' ? 'Izposoja smuči, karte, sedežnice' : 'Rental list, ski passes, lifts',
          icon: Backpack,
          onClick: () => run(() => actions.onOpenEquipmentPayments('equipment')),
        },
        {
          id: 'calendar',
          label: lang === 'sl' ? 'Koledar s filtri' : 'Filtered Calendar',
          sublabel: lang === 'sl' ? 'Filtri po projektu, učitelju, nivoju' : 'Filter by project, instructor, level',
          icon: Calendar,
          onClick: () => run(actions.onOpenCalendar),
        },
        {
          id: 'reports',
          label: lang === 'sl' ? 'Poročila dela učiteljev' : 'Instructor Work Reports',
          sublabel: lang === 'sl' ? 'Ure, obračun, predaje, PDF/CSV' : 'Hours, payroll, handovers, CSV',
          icon: Calculator,
          accent: 'navy',
          onClick: () => run(actions.onOpenReports),
        },
        {
          id: 'history',
          label: lang === 'sl' ? 'Zgodovina predaj in dogodkov' : 'Audit & Handover Log',
          sublabel: lang === 'sl' ? 'Revizijska sled vseh premikov' : 'Immutable movement history',
          icon: History,
          onClick: () => run(actions.onOpenHistory),
        },
      ],
    },
    {
      title: lang === 'sl' ? 'Hitre terenske in dnevne akcije' : 'Daily Operations & Quick Actions',
      items: [
        {
          id: 'bulk-checkin',
          label:
            lang === 'sl'
              ? `Jutranji prevzem vseh (${scheduledTodayCount})`
              : `Morning Check-In All (${scheduledTodayCount})`,
          sublabel: lang === 'sl' ? 'Označi vse prijavljene kot Na snegu' : 'Mark scheduled students On Snow',
          icon: PlayCircle,
          accent: 'green',
          onClick: () => run(actions.onBulkCheckInScheduled),
        },
        {
          id: 'bulk-checkout',
          label:
            lang === 'sl'
              ? `Zaključek dneva — odjavi vse (${onSnowCount})`
              : `End-of-Day Check-Out All (${onSnowCount})`,
          sublabel: lang === 'sl' ? 'Predaj vse aktivne otroke staršem' : 'Mark all on-snow kids handed over',
          icon: CheckCircle2,
          accent: 'orange',
          onClick: () => run(actions.onBulkCheckOutOnSnow),
        },
        {
          id: 'notifications',
          label: lang === 'sl' ? `Obvestila vodje (${alertCount})` : `Director Alerts (${alertCount})`,
          sublabel: lang === 'sl' ? 'Varnostna, finančna in razporedna opozorila' : 'Safety, unpaid & staffing alerts',
          icon: Bell,
          onClick: () => run(actions.onOpenNotifications),
        },
        {
          id: 'team',
          label: lang === 'sl' ? 'Imenik učiteljev' : 'Instructor Directory',
          sublabel: lang === 'sl' ? 'Telefonske številke in trenutne proge' : 'Phone numbers & active slopes',
          icon: Phone,
          onClick: () => run(actions.onOpenTeamContacts),
        },
        {
          id: 'export-csv',
          label: lang === 'sl' ? 'Izvozi seznam (CSV)' : 'Export Roster (CSV)',
          sublabel: lang === 'sl' ? 'Prenos trenutnega seznama v preglednico' : 'Download filtered spreadsheet',
          icon: Download,
          onClick: () => run(actions.onExportCsv),
        },
        {
          id: 'sheets-hub',
          label: lang === 'sl' ? 'Google Sheets & APK namestitev' : 'Google Sheets & APK Hub',
          sublabel: lang === 'sl' ? 'Sinhronizacija, Apps Script in QR' : 'Sync config, Apps Script & QR',
          icon: Database,
          onClick: () => run(actions.onOpenSheetsHub),
        },
        {
          id: 'sos',
          label: lang === 'sl' ? 'SOS klic / Reševalci' : 'SOS / Ski Patrol',
          sublabel: lang === 'sl' ? 'Nujna pomoč na smučišču' : 'Emergency slope dispatch',
          icon: Siren,
          accent: 'red',
          onClick: () => run(actions.onOpenSos),
        },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-3xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B1B2B] leading-tight">
                {lang === 'sl' ? 'Meni bližnjic za vodjo šole' : 'Director Shortcut Menu'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'sl'
                  ? 'Hiter dostop do vseh ključnih pregledov, poročil in akcij.'
                  : 'Instant access to every overview, report, and daily action.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1">
          {groups.map((group) => (
            <div key={group.title} className="space-y-2">
              <div className="text-xs font-extrabold text-slate-500">{group.title}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const iconBoxClass =
                    item.accent === 'orange'
                      ? 'bg-orange-50 text-[#EA580C]'
                      : item.accent === 'green'
                        ? 'bg-emerald-50 text-[#15803D]'
                        : item.accent === 'red'
                          ? 'bg-red-50 text-red-600'
                          : item.accent === 'navy'
                            ? 'bg-[#0B1B2B] text-white'
                            : 'bg-slate-100 text-[#0B1B2B]';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className="min-h-[58px] p-3 rounded-xl border border-slate-200 bg-white hover:border-[#EA580C] hover:bg-orange-50/30 text-left flex items-center gap-3 transition"
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-extrabold text-[#0B1B2B] truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {item.sublabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
