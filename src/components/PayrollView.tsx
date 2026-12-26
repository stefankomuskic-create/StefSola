import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Banknote,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Euro,
  FileBarChart2,
  Filter,
  MapPin,
  Printer,
  Users,
} from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import { getTodayIsoDate } from '../services/offlineStore';
import type {
  AuditEvent,
  ChildRecord,
  DailyGroupSubstitution,
  InstructorProjectAssignment,
  Language,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import {
  addDaysIso,
  computeInstructorPayroll,
  formatCompactDatesList,
  formatDateDDMM,
  formatDateRangeDDMM,
  formatTimestampDDMM,
} from '../utils/dateFormat';

interface PayrollViewProps {
  users: UserAccount[];
  childrenList: ChildRecord[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  substitutions: DailyGroupSubstitution[];
  history: AuditEvent[];
  lang: Language;
  onUpdateHourlyRate: (userId: string, rateEur: number) => void;
  onOpenChildDetail: (child: ChildRecord) => void;
}

type ReportTab = 'work_report' | 'payroll';

export const PayrollView: React.FC<PayrollViewProps> = ({
  users,
  childrenList,
  projects,
  assignments,
  substitutions,
  history,
  lang,
  onUpdateHourlyRate,
  onOpenChildDetail,
}) => {
  const todayIso = getTodayIsoDate();
  const [reportTab, setReportTab] = useState<ReportTab>('work_report');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(addDaysIso(todayIso, 6));
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const [instructorFilter, setInstructorFilter] = useState<string>('ALL');
  const [expandedInstructorId, setExpandedInstructorId] = useState<string | null>(null);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const uniqueLocations = useMemo(() => {
    const locs = new Set<string>();
    projects.forEach((p) => {
      if (p.location) locs.add(p.location);
    });
    return Array.from(locs).sort();
  }, [projects]);

  const allInstructors = useMemo(
    () => users.filter((u) => u.active && u.role === 'UCITELJ'),
    [users],
  );

  const filteredInstructors = useMemo(() => {
    return allInstructors.filter((inst) => {
      if (instructorFilter !== 'ALL' && inst.id !== instructorFilter) return false;
      if (projectFilter === 'ALL' && locationFilter === 'ALL') return true;
      const instAsg = assignments.filter((a) => a.instructorId === inst.id && a.dates.length > 0);
      const hasMatchingAsg = instAsg.some((a) => {
        const proj = projectMap.get(a.projectId);
        if (!proj) return false;
        if (projectFilter !== 'ALL' && proj.id !== projectFilter) return false;
        if (locationFilter !== 'ALL' && proj.location !== locationFilter) return false;
        return true;
      });
      const hasMatchingKids = childrenList.some((c) => {
        if (c.currentInstructorId !== inst.id) return false;
        const proj = projectMap.get(c.projectId);
        if (projectFilter !== 'ALL' && c.projectId !== projectFilter) return false;
        if (locationFilter !== 'ALL' && proj?.location !== locationFilter) return false;
        return true;
      });
      return hasMatchingAsg || hasMatchingKids;
    });
  }, [allInstructors, instructorFilter, projectFilter, locationFilter, assignments, projectMap, childrenList]);

  const filteredChildren = useMemo(() => {
    return childrenList.filter((c) => {
      if (projectFilter !== 'ALL' && c.projectId !== projectFilter) return false;
      if (locationFilter !== 'ALL') {
        const proj = projectMap.get(c.projectId);
        if (proj?.location !== locationFilter) return false;
      }
      return true;
    });
  }, [childrenList, projectFilter, locationFilter, projectMap]);

  const summaries = useMemo(
    () =>
      computeInstructorPayroll(
        filteredInstructors,
        filteredChildren,
        startDate,
        endDate,
        substitutions,
      ),
    [filteredInstructors, filteredChildren, startDate, endDate, substitutions],
  );

  // Enrich each instructor summary with project/location schedule & field audit metrics (handovers, check-ins, check-outs)
  const enrichedReports = useMemo(() => {
    return summaries.map((s) => {
      const instAsg = assignments
        .filter((a) => a.instructorId === s.instructor.id)
        .map((a) => {
          const proj = projectMap.get(a.projectId);
          const datesInPeriod = a.dates.filter((d) => d >= startDate && d <= endDate);
          return {
            projectName: proj?.name || a.projectId,
            location: proj?.location || a.location,
            datesInPeriod,
          };
        })
        .filter((item) => item.datesInPeriod.length > 0);

      const locationsCovered = Array.from(new Set(instAsg.map((a) => a.location)));
      const projectsCovered = Array.from(new Set(instAsg.map((a) => a.projectName)));
      const scheduledDaysCount = new Set(instAsg.flatMap((a) => a.datesInPeriod)).size;

      // Filter history events in period involving this instructor
      const instHistory = history.filter((h) => {
        const tsDate = h.timestamp.slice(0, 10);
        if (tsDate < startDate || tsDate > endDate) return false;
        return (
          h.triggeredBy === s.instructor.fullName ||
          h.fromInstructor === s.instructor.fullName ||
          h.toInstructor === s.instructor.fullName
        );
      });

      const handoversCount = instHistory.filter((h) => h.eventType === 'PREDAJA').length;
      const checkInsCount = instHistory.filter(
        (h) => h.eventType === 'PREVZEM' && h.toInstructor === s.instructor.fullName,
      ).length;
      const checkOutsCount = instHistory.filter(
        (h) => h.eventType === 'ODDAJA' && h.fromInstructor === s.instructor.fullName,
      ).length;

      const rate = s.instructor.hourlyRateEur ?? 25;
      const grossEur = Math.round(s.totalHours * rate * 100) / 100;
      const netEur = Math.round((grossEur - s.cashCollectedEur) * 100) / 100;

      return {
        ...s,
        rate,
        grossEur,
        netEur,
        locationsCovered,
        projectsCovered,
        scheduledDaysCount,
        assignmentsInPeriod: instAsg,
        handoversCount,
        checkInsCount,
        checkOutsCount,
      };
    });
  }, [summaries, assignments, projectMap, history, startDate, endDate]);

  // Reconcile cash collected by school manager / office / non-active instructor in the selected date range
  const officeCashSummary = useMemo(() => {
    if (instructorFilter !== 'ALL') {
      return { totalEur: 0, payments: [] as ChildRecord[], collectorNames: [] as string[] };
    }
    const attributedChildIds = new Set<string>();
    for (const r of enrichedReports) {
      for (const p of r.cashPayments) {
        attributedChildIds.add(p.id);
      }
    }

    const payments = filteredChildren.filter((c) => {
      if (!c.paid || c.paymentMethod !== 'GOTOVINA') return false;
      if (attributedChildIds.has(c.id)) return false;
      const paidDateIso = c.paidAt ? c.paidAt.slice(0, 10) : c.startDate;
      return paidDateIso >= startDate && paidDateIso <= endDate;
    });

    const totalEur = Math.round(payments.reduce((sum, c) => sum + (c.priceEur || 0), 0) * 100) / 100;
    const collectorNames = Array.from(
      new Set(
        payments
          .map((c) => c.paidByInstructorName.trim())
          .filter(Boolean),
      ),
    );
    return { totalEur, payments, collectorNames };
  }, [instructorFilter, enrichedReports, filteredChildren, startDate, endDate]);

  const totals = useMemo(() => {
    let hours = 0;
    let payout = 0;
    let instructorCash = 0;
    let studentDays = 0;
    let handovers = 0;
    let checkIns = 0;
    let checkOuts = 0;

    for (const r of enrichedReports) {
      hours += r.totalHours;
      payout += r.grossEur;
      instructorCash += r.cashCollectedEur;
      studentDays += r.studentDays;
      handovers += r.handoversCount;
      checkIns += r.checkInsCount;
      checkOuts += r.checkOutsCount;
    }

    const officeCash = officeCashSummary.totalEur;
    const totalCash = Math.round((instructorCash + officeCash) * 100) / 100;

    return {
      hours: Math.round(hours * 10) / 10,
      payout: Math.round(payout * 100) / 100,
      instructorCash: Math.round(instructorCash * 100) / 100,
      officeCash,
      cash: totalCash,
      netPayout: Math.round((payout - instructorCash) * 100) / 100,
      studentDays,
      handovers,
      checkIns,
      checkOuts,
    };
  }, [enrichedReports, officeCashSummary.totalEur]);

  const applyPreset = (preset: 'today' | 'week7' | 'month' | 'season') => {
    if (preset === 'today') {
      setStartDate(todayIso);
      setEndDate(todayIso);
    } else if (preset === 'week7') {
      setStartDate(todayIso);
      setEndDate(addDaysIso(todayIso, 6));
    } else if (preset === 'month') {
      const [y, m] = todayIso.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      const pad = (n: number) => String(n).padStart(2, '0');
      setStartDate(`${y}-${pad(m)}-01`);
      setEndDate(`${y}-${pad(m)}-${pad(lastDay)}`);
    } else {
      // Full season span covering all projects, today, and recorded payment dates
      const starts = [
        ...projects.map((p) => p.startDate),
        ...childrenList.filter((c) => c.paidAt).map((c) => c.paidAt.slice(0, 10)),
        todayIso,
      ]
        .filter(Boolean)
        .sort();
      const ends = [
        ...projects.map((p) => p.endDate),
        ...childrenList.filter((c) => c.paidAt).map((c) => c.paidAt.slice(0, 10)),
        todayIso,
      ]
        .filter(Boolean)
        .sort();
      if (starts[0]) setStartDate(starts[0]);
      if (ends[ends.length - 1]) setEndDate(ends[ends.length - 1]);
    }
  };

  const handleExportWorkReportCsv = () => {
    const headers = [
      'Ucitelj',
      'Nivo_Skupine',
      'Obdobje',
      'Projekti',
      'Lokacije',
      'Dodeljeni_Dni',
      'Delovni_Dni_Z_Otroki',
      'Skupaj_Ur',
      'Ure_Po_Urah',
      'Razlicni_Otroci',
      'Otrok_Dni',
      'Prevzemi',
      'Oddaje',
      'Predaje',
      'Urna_Postavka_EUR',
      'Bruto_Izplacilo_EUR',
      'Pobrana_Gotovina_EUR',
      'Neto_Izplacilo_EUR',
    ];
    const periodLabel = formatDateRangeDDMM(startDate, endDate);
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows: (string | number)[][] = enrichedReports.map((r) => [
      r.instructor.fullName,
      r.instructor.groupLevel || '',
      periodLabel,
      r.projectsCovered.join(' / '),
      r.locationsCovered.join(' / '),
      r.scheduledDaysCount,
      r.activeDays,
      r.totalHours,
      r.hourlySlotHours,
      r.uniqueStudents,
      r.studentDays,
      r.checkInsCount,
      r.checkOutsCount,
      r.handoversCount,
      r.rate,
      r.grossEur,
      r.cashCollectedEur,
      r.netEur,
    ]);
    if (officeCashSummary.payments.length > 0) {
      rows.push([
        `Vodja šole / Pisarna (${officeCashSummary.collectorNames.join(', ') || 'Pisarna'})`,
        '',
        periodLabel,
        '',
        '',
        0,
        0,
        0,
        0,
        officeCashSummary.payments.length,
        0,
        0,
        0,
        0,
        0,
        0,
        officeCashSummary.totalEur,
        0,
      ]);
    }
    const csv =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StefSola_Porocilo_Dela_${formatDateDDMM(startDate)}_${formatDateDDMM(endDate)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header & Export Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1B2B] tracking-tight">
            {lang === 'sl'
              ? 'Poročila dela učiteljev & Obračun'
              : 'Instructor Work Reports & Payroll'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {lang === 'sl'
              ? 'Celovita poročila o opravljenih urah, projektih, lokacijah, predajah otrok in finančnem obračunu.'
              : 'Comprehensive instructor reports covering hours, projects, locations, handovers, and payroll.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 text-[#0B1B2B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-4 h-4 shrink-0 text-slate-600" />
            <span>{lang === 'sl' ? 'Natisni / PDF' : 'Print / PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportWorkReportCsv}
            className="min-h-[42px] px-4 rounded-xl bg-[#0B1B2B] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{lang === 'sl' ? 'Izvozi poročilo (CSV)' : 'Export Report (CSV)'}</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher Tabs: Poročilo dela učiteljev | Obračun ur in gotovine */}
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-full sm:w-fit print:hidden">
        <button
          type="button"
          onClick={() => setReportTab('work_report')}
          className={`min-w-0 min-h-[38px] px-2 sm:px-4 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
            reportTab === 'work_report'
              ? 'bg-white text-[#0B1B2B] shadow-xs'
              : 'text-slate-600 hover:text-[#0B1B2B]'
          }`}
        >
          <FileBarChart2
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${reportTab === 'work_report' ? 'text-[#EA580C]' : 'text-slate-500'}`}
          />
          <span className="truncate">
            {lang === 'sl' ? 'Poročilo dela' : 'Work Report'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setReportTab('payroll')}
          className={`min-w-0 min-h-[38px] px-2 sm:px-4 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
            reportTab === 'payroll'
              ? 'bg-white text-[#0B1B2B] shadow-xs'
              : 'text-slate-600 hover:text-[#0B1B2B]'
          }`}
        >
          <Euro
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${reportTab === 'payroll' ? 'text-[#EA580C]' : 'text-slate-500'}`}
          />
          <span className="truncate">
            {lang === 'sl' ? 'Obračun ur in gotovine' : 'Payroll & Cash'}
          </span>
        </button>
      </div>

      {/* Period + Project + Location + Instructor Filters */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="grid grid-cols-2 gap-3 flex-1 max-w-md">
            <div>
              <label htmlFor="payroll-start-date" className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'sl' ? 'Od datuma' : 'From'} ({formatDateDDMM(startDate, lang)})
              </label>
              <input
                id="payroll-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-mono text-xs text-[#0B1B2B]"
              />
            </div>
            <div>
              <label htmlFor="payroll-end-date" className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'sl' ? 'Do datuma' : 'To'} ({formatDateDDMM(endDate, lang)})
              </label>
              <input
                id="payroll-end-date"
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-mono text-xs text-[#0B1B2B]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 print:hidden">
            {(
              [
                ['today', lang === 'sl' ? 'Danes' : 'Today'],
                ['week7', lang === 'sl' ? '7 dni' : '7 days'],
                ['month', lang === 'sl' ? 'Ta mesec' : 'This month'],
                ['season', lang === 'sl' ? 'Vsi projekti' : 'Full season'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1B2B] whitespace-nowrap"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Project / Location / Instructor Filter Selectors */}
        <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select
            aria-label={lang === 'sl' ? 'Projekt' : 'Project'}
            value={projectFilter}
            onChange={(e) => {
              const pid = e.target.value;
              setProjectFilter(pid);
              const proj = projectMap.get(pid);
              if (proj) {
                setStartDate(proj.startDate);
                setEndDate(proj.endDate);
              }
            }}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
          >
            <option value="ALL">{lang === 'sl' ? 'Vsi projekti' : 'All projects'}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.location} · {formatDateRangeDDMM(p.startDate, p.endDate, lang)})
              </option>
            ))}
          </select>

          <select
            aria-label={lang === 'sl' ? 'Lokacija' : 'Location'}
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
          >
            <option value="ALL">{lang === 'sl' ? 'Vse lokacije' : 'All locations'}</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            aria-label={lang === 'sl' ? 'Učitelj' : 'Instructor'}
            value={instructorFilter}
            onChange={(e) => setInstructorFilter(e.target.value)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#0B1B2B]"
          >
            <option value="ALL">{lang === 'sl' ? 'Vsi učitelji' : 'All instructors'}</option>
            {allInstructors.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
          <span>
            {lang === 'sl' ? 'Obdobje poročila:' : 'Report period:'}{' '}
            <strong className="font-mono text-[#0B1B2B]">
              {formatDateRangeDDMM(startDate, endDate, lang)}
            </strong>{' '}
            ·{' '}
            {lang === 'sl'
              ? 'Prekrivajoči termini otrok pri istem učitelju se združijo v dejanske delovne ure.'
              : 'Overlapping child sessions per instructor merge into actual teaching hours.'}
          </span>
        </div>
      </section>

      {/* Top 4 Summary KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>{lang === 'sl' ? 'Skupaj ur dela' : 'Total Teaching Hours'}</span>
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B1B2B]">
            {totals.hours.toFixed(1)} h
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#0B1B2B]" />
            <span>{lang === 'sl' ? 'Otrok-dni / Aktivnost' : 'Student-Days / Activity'}</span>
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B1B2B]">
            {totals.studentDays}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
            {totals.handovers} {lang === 'sl' ? 'predaj' : 'handovers'} · {totals.checkIns}/
            {totals.checkOuts} {lang === 'sl' ? 'prevz./oddaj' : 'in/out'}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Banknote className="w-3.5 h-3.5 text-[#15803D]" />
            <span>{lang === 'sl' ? 'Pobrana gotovina' : 'Cash Collected'}</span>
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#15803D] whitespace-nowrap">
            {totals.cash.toFixed(0)}&nbsp;€
          </div>
          {totals.officeCash > 0 && (
            <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="whitespace-nowrap">
                {lang === 'sl' ? 'Učitelji:' : 'Instr.:'}&nbsp;{totals.instructorCash.toFixed(0)}&nbsp;€
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {lang === 'sl' ? 'Pisarna:' : 'Office:'}&nbsp;{totals.officeCash.toFixed(0)}&nbsp;€
              </span>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Euro className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>
              {lang === 'sl' ? 'Obračun (Neto / Bruto)' : 'Payout (Net / Gross)'}
            </span>
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#EA580C] whitespace-nowrap">
            {totals.netPayout.toFixed(0)}&nbsp;€
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5 whitespace-nowrap">
            {lang === 'sl' ? 'Bruto:' : 'Gross:'}&nbsp;{totals.payout.toFixed(0)}&nbsp;€
          </div>
        </div>
      </section>

      {/* TAB 1: COMPREHENSIVE INSTRUCTOR WORK REPORT TABLE */}
      {reportTab === 'work_report' && (
        <section className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#0B1B2B] flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>
                  {lang === 'sl'
                    ? 'Zbirno poročilo dela učiteljev'
                    : 'Summary Instructor Work Report'}
                </span>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {enrichedReports.length} {lang === 'sl' ? 'učiteljev' : 'instructors'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
                    <th className="py-2.5 px-3.5 font-extrabold">
                      {lang === 'sl' ? 'Učitelj' : 'Instructor'}
                    </th>
                    <th className="py-2.5 px-3 font-extrabold">
                      {lang === 'sl' ? 'Projekti & lokacije' : 'Projects & Locations'}
                    </th>
                    <th className="py-2.5 px-3 font-extrabold text-right">
                      {lang === 'sl' ? 'Dni' : 'Days'}
                    </th>
                    <th className="py-2.5 px-3 font-extrabold text-right">
                      {lang === 'sl' ? 'Ure dela' : 'Hours'}
                    </th>
                    <th className="py-2.5 px-3 font-extrabold text-right">
                      {lang === 'sl' ? 'Otroci / Dni' : 'Kids / Days'}
                    </th>
                    <th className="py-2.5 px-3 font-extrabold text-right">
                      {lang === 'sl' ? 'Predaje / Oddaje' : 'Handovers / Out'}
                    </th>
                    <th className="py-2.5 px-3 font-extrabold text-right">
                      {lang === 'sl' ? 'Gotovina' : 'Cash'}
                    </th>
                    <th className="py-2.5 px-3.5 font-extrabold text-right">
                      {lang === 'sl' ? 'Bruto €' : 'Gross €'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrichedReports.map((r) => {
                    const isExpanded = expandedInstructorId === r.instructor.id;
                    return (
                      <React.Fragment key={r.instructor.id}>
                        <tr
                          onClick={() =>
                            setExpandedInstructorId(isExpanded ? null : r.instructor.id)
                          }
                          className="hover:bg-orange-50/30 cursor-pointer"
                        >
                          <td className="py-3 px-3.5">
                            <div className="font-extrabold text-[#0B1B2B]">
                              {r.instructor.fullName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {r.instructor.groupLevel
                                ? translateSkillLevel(r.instructor.groupLevel, lang)
                                : '—'}{' '}
                              · {r.instructor.groupName || '—'}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            {r.assignmentsInPeriod.length === 0 ? (
                              <span className="text-slate-400">—</span>
                            ) : (
                              <div className="space-y-0.5">
                                {r.assignmentsInPeriod.map((a, idx) => (
                                  <div
                                    key={`${a.projectName}-${idx}`}
                                    className="text-[11px] flex items-center gap-1"
                                  >
                                    <MapPin className="w-3 h-3 text-[#EA580C] shrink-0" />
                                    <span className="font-bold text-[#0B1B2B]">{a.location}</span>
                                    <span className="text-slate-400">·</span>
                                      <span className="font-mono text-slate-600">
                                      {formatCompactDatesList(a.datesInPeriod, lang)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#0B1B2B]">
                            {r.activeDays}
                            {r.scheduledDaysCount > 0 && (
                              <span className="text-slate-400 font-normal">
                                /{r.scheduledDaysCount}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-extrabold text-[#EA580C] whitespace-nowrap">
                            {r.totalHours.toFixed(1)}&nbsp;h
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0B1B2B] whitespace-nowrap">
                            <strong>{r.uniqueStudents}</strong>{' '}
                            <span className="text-slate-400">({r.studentDays}d)</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <ArrowRightLeft className="w-3 h-3 text-slate-400" />
                              {r.handoversCount}
                            </span>
                            <span className="text-slate-300 mx-1">/</span>
                            <span>{r.checkOutsCount}</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#15803D] whitespace-nowrap">
                            {r.cashCollectedEur.toFixed(0)}&nbsp;€
                          </td>
                          <td className="py-3 px-3.5 text-right font-mono tabular-nums font-extrabold text-[#0B1B2B] whitespace-nowrap">
                            {r.grossEur.toFixed(0)}&nbsp;€
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-slate-50/80">
                            <td colSpan={8} className="px-4 py-3">
                              <div className="space-y-2">
                                <div className="text-xs font-extrabold text-[#0B1B2B]">
                                  {lang === 'sl'
                                    ? `Dnevnik dela: ${r.instructor.fullName} (klik na otroka odpre karton)`
                                    : `Work Log: ${r.instructor.fullName} (click student for details)`}
                                </div>
                                {r.days.length === 0 ? (
                                  <div className="text-xs text-slate-500">
                                    {lang === 'sl'
                                      ? 'V tem obdobju učitelj nima razporejenih ur z otroki.'
                                      : 'No student teaching sessions in this period.'}
                                  </div>
                                ) : (
                                  <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100">
                                    {r.days.map((day) => (
                                      <div
                                        key={day.dateIso}
                                        className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                      >
                                        <div className="flex items-center gap-2.5 font-mono">
                                          <span className="font-extrabold text-[#0B1B2B]">
                                            {formatDateDDMM(day.dateIso, lang)}
                                          </span>
                                          <span className="font-bold text-[#EA580C]">
                                            {day.intervalLabels.join(', ')}
                                          </span>
                                          <span className="font-extrabold text-[#0B1B2B]">
                                            ({day.hours.toFixed(1)} h)
                                          </span>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                          {day.children.map((c) => (
                                            <button
                                              key={c.id}
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                onOpenChildDetail(c);
                                              }}
                                              className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-orange-100 hover:text-[#EA580C] text-[#0B1B2B] font-semibold transition"
                                            >
                                              {c.fullName} ({c.startTime}–{c.endTime})
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {officeCashSummary.payments.length > 0 && (
                    <React.Fragment>
                      <tr
                        onClick={() =>
                          setExpandedInstructorId(
                            expandedInstructorId === '__OFFICE_CASH__' ? null : '__OFFICE_CASH__',
                          )
                        }
                        className="bg-emerald-50/40 hover:bg-emerald-50/80 cursor-pointer"
                      >
                        <td className="py-3 px-3.5">
                          <div className="font-extrabold text-[#0B1B2B]">
                            {lang === 'sl' ? 'Vodja šole / Pisarna' : 'School Manager / Office'}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {officeCashSummary.collectorNames.join(', ') ||
                              (lang === 'sl' ? 'Pobrano v pisarni' : 'Collected in office')}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-500">
                          {lang === 'sl'
                            ? `${officeCashSummary.payments.length} gotovinskih plačil`
                            : `${officeCashSummary.payments.length} cash payments`}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-400">—</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-400">0.0 h</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-400">—</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-400">—</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-extrabold text-[#15803D] whitespace-nowrap">
                          {officeCashSummary.totalEur.toFixed(0)}&nbsp;€
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                          0&nbsp;€
                        </td>
                      </tr>
                      {expandedInstructorId === '__OFFICE_CASH__' && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={8} className="px-4 py-3">
                            <div className="rounded-xl bg-white border border-emerald-200 divide-y divide-slate-100 text-xs">
                              {officeCashSummary.payments.map((c) => (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenChildDetail(c);
                                  }}
                                  className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-emerald-50/50 transition"
                                >
                                  <div className="min-w-0">
                                    <span className="font-extrabold text-[#0B1B2B]">{c.fullName}</span>
                                    <span className="text-slate-500">
                                      {' '}
                                      · {c.paidByInstructorName || (lang === 'sl' ? 'Pisarna' : 'Office')}
                                      {' '}· {formatTimestampDDMM(c.paidAt, lang)}
                                      {c.paymentNote ? ` · ${c.paymentNote}` : ''}
                                    </span>
                                  </div>
                                  <span className="font-mono font-extrabold text-[#15803D] shrink-0 whitespace-nowrap">
                                    +{c.priceEur}&nbsp;€
                                  </span>
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: PAYROLL & CASH SETTLEMENT BREAKDOWN */}
      {reportTab === 'payroll' && (
        <section className="space-y-3">
          {enrichedReports.map((item) => {
            const isExpanded = expandedInstructorId === item.instructor.id;

            return (
              <div
                key={item.instructor.id}
                className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
              >
                <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedInstructorId(isExpanded ? null : item.instructor.id)
                    }
                    className="text-left flex-1 min-w-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <h2 className="text-base sm:text-lg font-extrabold text-[#0B1B2B]">
                          {item.instructor.fullName}
                        </h2>
                        {item.instructor.groupLevel && (
                          <span className="text-xs font-bold text-[#EA580C]">
                            {translateSkillLevel(item.instructor.groupLevel, lang)} ·{' '}
                            {item.instructor.groupName}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-slate-600 font-mono tabular-nums">
                        <span>
                          <strong className="text-[#0B1B2B]">{item.activeDays}</strong>{' '}
                          {lang === 'sl' ? 'dni' : 'days'}
                        </span>
                        <span>·</span>
                        <span>
                          <strong className="text-[#0B1B2B]">{item.uniqueStudents}</strong>{' '}
                          {lang === 'sl' ? 'otrok' : 'students'} ({item.studentDays}{' '}
                          {lang === 'sl' ? 'otrok-dni' : 'student-days'})
                        </span>
                        {item.locationsCovered.length > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-sans font-semibold text-[#0B1B2B]">
                              {item.locationsCovered.join(', ')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2 text-slate-400">
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-[#0B1B2B]" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    <div className="rounded-xl bg-orange-50 border border-orange-200 px-3 py-1.5 text-center min-w-[74px]">
                      <div className="text-[10px] font-bold text-slate-500">
                        {lang === 'sl' ? 'Skupaj ur' : 'Hours'}
                      </div>
                      <div className="font-mono text-base font-extrabold tabular-nums text-[#EA580C]">
                        {item.totalHours.toFixed(1)} h
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        step={1}
                        aria-label={`${item.instructor.fullName} €/h`}
                        value={item.rate}
                        onChange={(e) =>
                          onUpdateHourlyRate(
                            item.instructor.id,
                            Math.max(0, Number(e.target.value) || 0),
                          )
                        }
                        className="w-16 min-h-[42px] px-2 rounded-xl border border-slate-300 font-mono text-xs font-extrabold tabular-nums text-center text-[#0B1B2B]"
                      />
                      <span className="text-xs font-bold text-slate-500">€/h</span>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5 text-right min-w-[82px]">
                      <div className="text-[10px] font-bold text-slate-500">
                        {lang === 'sl' ? 'Bruto' : 'Gross'}
                      </div>
                      <div className="font-mono text-sm font-extrabold tabular-nums text-[#0B1B2B]">
                        {item.grossEur.toFixed(0)} €
                      </div>
                    </div>

                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-right min-w-[82px]">
                      <div className="text-[10px] font-bold text-[#15803D]">
                        {lang === 'sl' ? 'Gotovina' : 'Cash'}
                      </div>
                      <div className="font-mono text-sm font-extrabold tabular-nums text-[#15803D]">
                        {item.cashCollectedEur.toFixed(0)} €
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#0B1B2B] text-white px-3 py-1.5 text-right min-w-[82px]">
                      <div className="text-[10px] font-semibold text-slate-300">
                        {lang === 'sl' ? 'Neto' : 'Net'}
                      </div>
                      <div className="font-mono text-sm font-extrabold tabular-nums">
                        {item.netEur.toFixed(0)} €
                      </div>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-4">
                    <div>
                      <div className="text-xs font-extrabold text-[#0B1B2B] mb-2">
                        {lang === 'sl'
                          ? 'Dnevni razrez ur (kliknite na otroka za vse podatke)'
                          : 'Daily Teaching Breakdown (click any child for full details)'}
                      </div>
                      {item.days.length === 0 ? (
                        <div className="text-xs text-slate-500">
                          {lang === 'sl'
                            ? 'V izbranem obdobju ni razporejenih ur.'
                            : 'No scheduled teaching hours in this period.'}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100 text-xs">
                          {item.days.map((day) => (
                            <div
                              key={day.dateIso}
                              className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-3">
                                <span className="font-mono font-extrabold text-[#0B1B2B] min-w-[48px]">
                                  {formatDateDDMM(day.dateIso, lang)}
                                </span>
                                <span className="font-mono font-bold text-[#EA580C]">
                                  {day.intervalLabels.join(', ')}
                                </span>
                                <span className="font-mono font-extrabold text-[#0B1B2B]">
                                  ({day.hours.toFixed(1)} h)
                                </span>
                              </div>

                              <div className="flex flex-wrap gap-1.5">
                                {day.children.map((c) => (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => onOpenChildDetail(c)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-100 hover:text-[#EA580C] text-[#0B1B2B] font-semibold transition"
                                  >
                                    {c.fullName} ({c.startTime}–{c.endTime})
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-xs font-extrabold text-[#15803D] mb-2 flex items-center gap-1.5">
                        <Banknote className="w-4 h-4" />
                        <span>
                          {lang === 'sl'
                            ? `Pobrana gotovina v obdobju (${item.cashCollectedEur} €)`
                            : `Cash Collected in Period (${item.cashCollectedEur} €)`}
                        </span>
                      </div>
                      {item.cashPayments.length === 0 ? (
                        <div className="text-xs text-slate-500">
                          {lang === 'sl'
                            ? 'Ta učitelj v izbranem obdobju ni pobral gotovine.'
                            : 'No cash collected by this instructor in this period.'}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-white border border-emerald-200 divide-y divide-slate-100 text-xs">
                          {item.cashPayments.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => onOpenChildDetail(c)}
                              className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-emerald-50/50 transition"
                            >
                              <div className="min-w-0">
                                <span className="font-extrabold text-[#0B1B2B]">{c.fullName}</span>
                                <span className="text-slate-500">
                                  {' '}
                                  · {formatTimestampDDMM(c.paidAt, lang)}
                                  {c.paymentNote ? ` · ${c.paymentNote}` : ''}
                                </span>
                              </div>
                              <span className="font-mono font-extrabold text-[#15803D] shrink-0 whitespace-nowrap">
                                +{c.priceEur}&nbsp;€
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {officeCashSummary.payments.length > 0 && (
            <div className="rounded-2xl bg-white border border-emerald-200 overflow-hidden">
              <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedInstructorId(
                      expandedInstructorId === '__OFFICE_CASH__' ? null : '__OFFICE_CASH__',
                    )
                  }
                  className="text-left flex-1 min-w-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <h2 className="text-base sm:text-lg font-extrabold text-[#0B1B2B]">
                        {lang === 'sl' ? 'Vodja šole / Pisarna' : 'School Manager / Office'}
                      </h2>
                      {officeCashSummary.collectorNames.length > 0 && (
                        <span className="text-xs font-bold text-[#15803D]">
                          {officeCashSummary.collectorNames.join(', ')}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {lang === 'sl'
                        ? `Neposredno pobrana gotovina v pisarni (${officeCashSummary.payments.length} plačil) — vključena v skupno pobrano gotovino.`
                        : `Cash collected directly by office / manager (${officeCashSummary.payments.length} payments) — included in total cash collected.`}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2 text-slate-400">
                    {expandedInstructorId === '__OFFICE_CASH__' ? (
                      <ChevronUp className="w-5 h-5 text-[#0B1B2B]" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-[#0B1B2B]" />
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-right min-w-[96px]">
                    <div className="text-[10px] font-bold text-[#15803D]">
                      {lang === 'sl' ? 'Gotovina' : 'Cash'}
                    </div>
                    <div className="font-mono text-sm font-extrabold tabular-nums text-[#15803D] whitespace-nowrap">
                      {officeCashSummary.totalEur.toFixed(0)}&nbsp;€
                    </div>
                  </div>
                </div>
              </div>

              {expandedInstructorId === '__OFFICE_CASH__' && (
                <div className="border-t border-emerald-100 bg-emerald-50/30 p-4">
                  <div className="text-xs font-extrabold text-[#15803D] mb-2 flex items-center gap-1.5">
                    <Banknote className="w-4 h-4" />
                    <span>
                      {lang === 'sl'
                        ? `Pobrana gotovina — Vodja šole / Pisarna (${officeCashSummary.totalEur}\u00A0€)`
                        : `Cash Collected — Office / Manager (${officeCashSummary.totalEur}\u00A0€)`}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white border border-emerald-200 divide-y divide-slate-100 text-xs">
                    {officeCashSummary.payments.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onOpenChildDetail(c)}
                        className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-emerald-50/50 transition"
                      >
                        <div className="min-w-0">
                          <span className="font-extrabold text-[#0B1B2B]">{c.fullName}</span>
                          <span className="text-slate-500">
                            {' '}
                            · {c.paidByInstructorName || (lang === 'sl' ? 'Pisarna' : 'Office')}
                            {' '}· {formatTimestampDDMM(c.paidAt, lang)}
                            {c.paymentNote ? ` · ${c.paymentNote}` : ''}
                          </span>
                        </div>
                        <span className="font-mono font-extrabold text-[#15803D] shrink-0 whitespace-nowrap">
                          +{c.priceEur}&nbsp;€
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
