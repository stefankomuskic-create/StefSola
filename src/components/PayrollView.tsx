import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Euro,
  Users,
} from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import { getTodayIsoDate } from '../services/offlineStore';
import type { ChildRecord, Language, UserAccount } from '../types/skiSchool';
import {
  addDaysIso,
  computeInstructorPayroll,
  formatDateDDMM,
  formatDateRangeDDMM,
  formatTimestampDDMM,
} from '../utils/dateFormat';

interface PayrollViewProps {
  users: UserAccount[];
  childrenList: ChildRecord[];
  lang: Language;
  onUpdateHourlyRate: (userId: string, rateEur: number) => void;
  onOpenChildDetail: (child: ChildRecord) => void;
}

export const PayrollView: React.FC<PayrollViewProps> = ({
  users,
  childrenList,
  lang,
  onUpdateHourlyRate,
  onOpenChildDetail,
}) => {
  const todayIso = getTodayIsoDate();
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(addDaysIso(todayIso, 6));
  const [expandedInstructorId, setExpandedInstructorId] = useState<string | null>(null);

  const instructors = useMemo(
    () => users.filter((u) => u.active && u.role === 'UCITELJ'),
    [users],
  );

  const summaries = useMemo(
    () => computeInstructorPayroll(instructors, childrenList, startDate, endDate),
    [instructors, childrenList, startDate, endDate],
  );

  const totals = useMemo(() => {
    let hours = 0;
    let payout = 0;
    let cash = 0;
    let studentDays = 0;
    for (const s of summaries) {
      const rate = s.instructor.hourlyRateEur ?? 25;
      hours += s.totalHours;
      payout += s.totalHours * rate;
      cash += s.cashCollectedEur;
      studentDays += s.studentDays;
    }
    return {
      hours: Math.round(hours * 10) / 10,
      payout: Math.round(payout * 100) / 100,
      cash: Math.round(cash * 100) / 100,
      netPayout: Math.round((payout - cash) * 100) / 100,
      studentDays,
    };
  }, [summaries]);

  const applyPreset = (preset: 'today' | 'week7' | 'month' | 'prev7') => {
    if (preset === 'today') {
      setStartDate(todayIso);
      setEndDate(todayIso);
    } else if (preset === 'week7') {
      setStartDate(todayIso);
      setEndDate(addDaysIso(todayIso, 6));
    } else if (preset === 'prev7') {
      setStartDate(addDaysIso(todayIso, -6));
      setEndDate(todayIso);
    } else {
      const [y, m] = todayIso.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      const pad = (n: number) => String(n).padStart(2, '0');
      setStartDate(`${y}-${pad(m)}-01`);
      setEndDate(`${y}-${pad(m)}-${pad(lastDay)}`);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Ucitelj',
      'Nivo_Skupine',
      'Obdobje_DD_MM',
      'Aktivni_Dni',
      'Skupaj_Ur',
      'Ure_Po_Urah',
      'Otrok_Dni',
      'Urna_Postavka_EUR',
      'Bruto_Izplacilo_EUR',
      'Pobrana_Gotovina_EUR',
      'Neto_Razlika_EUR',
    ];
    const periodLabel = formatDateRangeDDMM(startDate, endDate);
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = summaries.map((s) => {
      const rate = s.instructor.hourlyRateEur ?? 25;
      const gross = Math.round(s.totalHours * rate * 100) / 100;
      const net = Math.round((gross - s.cashCollectedEur) * 100) / 100;
      return [
        s.instructor.fullName,
        s.instructor.groupLevel || '',
        periodLabel,
        s.activeDays,
        s.totalHours,
        s.hourlySlotHours,
        s.studentDays,
        rate,
        gross,
        s.cashCollectedEur,
        net,
      ];
    });
    const csv =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StefSola_Obracun_${formatDateDDMM(startDate).replace(' ', '-')}_${formatDateDDMM(endDate).replace(' ', '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1B2B] tracking-tight">
            {lang === 'sl'
              ? 'Obračun ur učiteljev in gotovine'
              : 'Instructor Hours & Cash Settlement'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {lang === 'sl'
              ? 'Suma opravljenih ur poučevanja po učitelju v izbranem obdobju, izračun izplačila in pregled pobrane gotovine na snegu.'
              : 'Total teaching hours per instructor in the selected period, payout calculation, and on-snow cash collected.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[44px] px-4 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{lang === 'sl' ? 'Izvozi obračun (CSV)' : 'Export Payroll (CSV)'}</span>
        </button>
      </div>

      {/* Period Selector */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="grid grid-cols-2 gap-3 flex-1 max-w-md">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'sl' ? 'Od datuma' : 'From'} ({formatDateDDMM(startDate)})
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-xs text-[#0B1B2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'sl' ? 'Do datuma' : 'To'} ({formatDateDDMM(endDate)})
              </label>
              <input
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-xs text-[#0B1B2B]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['today', lang === 'sl' ? 'Danes' : 'Today'],
                ['week7', lang === 'sl' ? '7 dni naprej' : 'Next 7 days'],
                ['prev7', lang === 'sl' ? 'Zadnjih 7 dni' : 'Last 7 days'],
                ['month', lang === 'sl' ? 'Ta mesec' : 'This month'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1B2B] whitespace-nowrap"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
          <span>
            {lang === 'sl' ? 'Izbrano obdobje:' : 'Selected period:'}{' '}
            <strong className="font-mono text-[#0B1B2B]">
              {formatDateRangeDDMM(startDate, endDate)}
            </strong>{' '}
            ·{' '}
            {lang === 'sl'
              ? 'Prekrivajoči termini otrok pri istem učitelju se združijo (npr. 5 otrok 09:00–15:00 = 6,0 h).'
              : 'Overlapping child sessions per instructor merge automatically (e.g. 5 kids 09:00–15:00 = 6.0 h).'}
          </span>
        </div>
      </section>

      {/* Top 4 Summary KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>{lang === 'sl' ? 'Skupaj ur poučevanja' : 'Total Teaching Hours'}</span>
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B1B2B]">
            {totals.hours.toFixed(1)} h
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Euro className="w-3.5 h-3.5 text-[#0B1B2B]" />
            <span>{lang === 'sl' ? 'Obračun učiteljem' : 'Instructor Payout'}</span>
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B1B2B]">
            {totals.payout.toFixed(0)} €
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Banknote className="w-3.5 h-3.5 text-[#15803D]" />
            <span>{lang === 'sl' ? 'Pobrana gotovina' : 'Cash Collected'}</span>
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#15803D]">
            {totals.cash.toFixed(0)} €
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>{lang === 'sl' ? 'Neto izplačilo (po gotovini)' : 'Net Payout (after cash)'}</span>
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#EA580C]">
            {totals.netPayout.toFixed(0)} €
          </div>
        </div>
      </section>

      {/* Per-Instructor Breakdown with Drill-Down */}
      <section className="space-y-3">
        {summaries.map((item) => {
          const rate = item.instructor.hourlyRateEur ?? 25;
          const gross = Math.round(item.totalHours * rate * 100) / 100;
          const net = Math.round((gross - item.cashCollectedEur) * 100) / 100;
          const isExpanded = expandedInstructorId === item.instructor.id;

          return (
            <div
              key={item.instructor.id}
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
            >
              <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                {/* Instructor Identity & Key Hours */}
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
                    <div className="mt-1 flex items-center flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-600 font-mono tabular-nums">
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
                      {item.hourlySlotHours > 0 && (
                        <>
                          <span>·</span>
                          <span>
                            {lang === 'sl' ? 'Po urah:' : 'Hourly:'}{' '}
                            <strong>{item.hourlySlotHours.toFixed(1)} h</strong>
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

                {/* Right Financial & Rate Strip */}
                <div className="flex flex-wrap items-center gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  <div className="rounded-xl bg-orange-50 border border-orange-200 px-3 py-1.5 text-center min-w-[78px]">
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
                      value={rate}
                      onChange={(e) =>
                        onUpdateHourlyRate(item.instructor.id, Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-16 min-h-[42px] px-2 rounded-xl border border-slate-300 font-mono text-xs font-extrabold tabular-nums text-center text-[#0B1B2B]"
                    />
                    <span className="text-xs font-bold text-slate-500">€/h</span>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5 text-right min-w-[84px]">
                    <div className="text-[10px] font-bold text-slate-500">
                      {lang === 'sl' ? 'Izplačilo' : 'Payout'}
                    </div>
                    <div className="font-mono text-sm font-extrabold tabular-nums text-[#0B1B2B]">
                      {gross.toFixed(0)} €
                    </div>
                  </div>

                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-right min-w-[84px]">
                    <div className="text-[10px] font-bold text-[#15803D]">
                      {lang === 'sl' ? 'Gotovina' : 'Cash'}
                    </div>
                    <div className="font-mono text-sm font-extrabold tabular-nums text-[#15803D]">
                      {item.cashCollectedEur.toFixed(0)} €
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#0B1B2B] text-white px-3 py-1.5 text-right min-w-[84px]">
                    <div className="text-[10px] font-semibold text-slate-300">
                      {lang === 'sl' ? 'Neto' : 'Net'}
                    </div>
                    <div className="font-mono text-sm font-extrabold tabular-nums">
                      {net.toFixed(0)} €
                    </div>
                  </div>
                </div>
              </div>

              {/* Drill-Down Daily Teaching & Cash List */}
              {isExpanded && (
                <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-4">
                  {/* Daily Hours Table */}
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
                                {formatDateDDMM(day.dateIso)}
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

                  {/* Cash Collected Drill-Down */}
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
                                · {formatTimestampDDMM(c.paidAt)}
                                {c.paymentNote ? ` · ${c.paymentNote}` : ''}
                              </span>
                            </div>
                            <span className="font-mono font-extrabold text-[#15803D] shrink-0">
                              +{c.priceEur} €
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
      </section>
    </div>
  );
};
