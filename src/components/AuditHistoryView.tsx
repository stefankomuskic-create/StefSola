import React, { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import { DICTIONARY } from '../data/i18n';
import type { AuditEvent, AuditEventType, Language } from '../types/skiSchool';
import { formatTimestampDDMM } from '../utils/dateFormat';

interface AuditHistoryViewProps {
  history: AuditEvent[];
  lang: Language;
  isDemoMode?: boolean;
  queueCount?: number;
  onOpenChildById?: (childId: string) => void;
}

export const AuditHistoryView: React.FC<AuditHistoryViewProps> = ({
  history,
  lang,
  isDemoMode = false,
  queueCount = 0,
  onOpenChildById,
}) => {
  const t = DICTIONARY[lang];
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | AuditEventType>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((ev) => {
      if (typeFilter !== 'ALL' && ev.eventType !== typeFilter) return false;
      if (!q) return true;
      return (
        ev.childName.toLowerCase().includes(q) ||
        ev.childId.toLowerCase().includes(q) ||
        ev.fromInstructor.toLowerCase().includes(q) ||
        ev.toInstructor.toLowerCase().includes(q) ||
        ev.note.toLowerCase().includes(q)
      );
    });
  }, [history, query, typeFilter]);

  const formatEventLabel = (type: AuditEventType) => {
    if (lang === 'sl') return type;
    const map: Record<AuditEventType, string> = {
      PREDAJA: 'HANDOVER',
      PREVZEM: 'CHECK-IN',
      ODDAJA: 'CHECK-OUT',
      POSODOBITEV: 'UPDATE',
      PLACILO: 'PAYMENT',
    };
    return map[type] || type;
  };

  const formatPartyLabel = (raw: string): string => {
    if (lang === 'sl') return raw;
    const trimmed = (raw || '').trim();
    if (trimmed === 'Starši') return 'Parents';
    if (trimmed === 'Nerazporejeno') return 'Unassigned';
    if (trimmed === 'Recepcija') return 'Reception';
    if (trimmed === 'Pisarna / Baza') return 'Office / Base';
    return trimmed;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1B2B] tracking-tight">
          {t.auditHistory}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {lang === 'sl'
            ? 'Nespremenljiva revizijska sled (zavihek Zgodovina_Dogodkov) vseh predaj, prevzemov in oddaj.'
            : 'Immutable audit trail (Zgodovina_Dogodkov tab) of every handover, check-in, and parent check-out.'}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={
              lang === 'sl'
                ? 'Išči po zgodovini dogodkov'
                : 'Search event history'
            }
            placeholder={
              lang === 'sl'
                ? 'Išči po otroku, učitelju ali opombi...'
                : 'Search by child, instructor, or note...'
            }
            className="w-full min-h-[48px] pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1B2B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['ALL', 'PREDAJA', 'PREVZEM', 'ODDAJA', 'PLACILO', 'POSODOBITEV'] as const).map((key) => {
            const active = typeFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                className={`min-h-[48px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-[#0B1B2B] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                {key === 'ALL' ? t.filterAll : formatEventLabel(key)}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <History className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-[#0B1B2B]">
            {history.length === 0
              ? t.noHistoryYet
              : lang === 'sl'
                ? 'Ni najdenih dogodkov za izbrani filter.'
                : 'No events match the selected filter.'}
          </p>
          {history.length > 0 && (query.trim() || typeFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setTypeFilter('ALL');
              }}
              className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0B1B2B] transition"
            >
              {lang === 'sl' ? 'Počisti filter' : 'Clear filter'}
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                  <th className="py-3.5 px-4 whitespace-nowrap">{t.auditTime}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{t.auditType}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{t.auditChild}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{t.auditFrom}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{t.auditTo}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{t.auditBy}</th>
                  <th className="py-3.5 px-4">{t.auditNote}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      <div>{formatTimestampDDMM(ev.timestamp, lang)}</div>
                      {!ev.synced && !(isDemoMode && queueCount === 0) && (
                        <div className="text-[11px] font-sans font-bold text-amber-700 mt-0.5">
                          {t.pendingQueue}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-extrabold ${
                          ev.eventType === 'PREDAJA'
                            ? 'text-[#EA580C]'
                            : ev.eventType === 'PREVZEM' || ev.eventType === 'PLACILO'
                              ? 'text-[#15803D]'
                              : 'text-[#0B1B2B]'
                        }`}
                      >
                        {formatEventLabel(ev.eventType)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {onOpenChildById ? (
                        <button
                          type="button"
                          onClick={() => onOpenChildById(ev.childId)}
                          className="text-left group"
                        >
                          <div className="font-bold text-[#0B1B2B] group-hover:text-[#EA580C] group-hover:underline">
                            {ev.childName}
                          </div>
                          <div className="font-mono text-xs text-slate-400">{ev.childId}</div>
                        </button>
                      ) : (
                        <>
                          <div className="font-bold text-[#0B1B2B]">{ev.childName}</div>
                          <div className="font-mono text-xs text-slate-400">{ev.childId}</div>
                        </>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {formatPartyLabel(ev.fromInstructor)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#0B1B2B] whitespace-nowrap">
                      {formatPartyLabel(ev.toInstructor)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {ev.triggeredBy}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 min-w-[200px]">
                      {ev.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
