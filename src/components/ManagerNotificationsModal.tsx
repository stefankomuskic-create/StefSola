import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Bell,
  CheckCheck,
  CheckCircle2,
  CloudOff,
  CreditCard,
  HeartPulse,
  MapPin,
  RefreshCw,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import type {
  AuditEvent,
  ChildRecord,
  InstructorProjectAssignment,
  Language,
  OfflineQueueItem,
  SkiProject,
  UserAccount,
} from '../types/skiSchool';
import { formatTimestampDDMM } from '../utils/dateFormat';

export interface ManagerAlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'safety' | 'assignment' | 'finance' | 'gear' | 'sync' | 'handover';
  title: string;
  description: string;
  count?: number;
  actionLabel?: string;
  onAction?: () => void;
}

export function buildManagerAlerts(params: {
  childrenList: ChildRecord[];
  users: UserAccount[];
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  history: AuditEvent[];
  queue: OfflineQueueItem[];
  lang: Language;
  actions?: {
    onJumpLiveOnSnow?: () => void;
    onBulkCheckOutAll?: (targets: ChildRecord[]) => void;
    onJumpUnassigned?: () => void;
    onJumpPayments?: () => void;
    onJumpPasses?: () => void;
    onJumpSafety?: () => void;
    onOpenProjectManager?: () => void;
    onSyncNow?: () => void;
    onOpenHistory?: () => void;
  };
}): ManagerAlertItem[] {
  const { childrenList, users, assignments, history, queue, lang, actions } = params;
  const alerts: ManagerAlertItem[] = [];

  const onSnow = childrenList.filter((c) => c.status === 'Na snegu');
  if (onSnow.length > 0) {
    alerts.push({
      id: 'alert-onsnow',
      severity: 'warning',
      category: 'safety',
      title:
        lang === 'sl'
          ? `${onSnow.length} otrok je trenutno na snegu (še niso odjavljeni)`
          : `${onSnow.length} students currently on snow (not checked out)`,
      description:
        lang === 'sl'
          ? 'Ob koncu tečaja preverite varno predajo staršem za vse otroke.'
          : 'Confirm safe handover to parents for all active students at end of day.',
      count: onSnow.length,
      actionLabel: lang === 'sl' ? 'Poglej na snegu' : 'View on snow',
      onAction: actions?.onJumpLiveOnSnow,
    });
  }

  const unassigned = childrenList.filter((c) => !c.currentInstructorId);
  if (unassigned.length > 0) {
    alerts.push({
      id: 'alert-unassigned',
      severity: 'critical',
      category: 'assignment',
      title:
        lang === 'sl'
          ? `${unassigned.length} nerazporejenih otrok čaka na učitelja`
          : `${unassigned.length} unassigned students awaiting instructor`,
      description:
        lang === 'sl'
          ? `Otroci brez učitelja: ${unassigned.slice(0, 3).map((c) => c.fullName).join(', ')}${unassigned.length > 3 ? ' …' : ''}`
          : `Waiting: ${unassigned.slice(0, 3).map((c) => c.fullName).join(', ')}${unassigned.length > 3 ? ' …' : ''}`,
      count: unassigned.length,
      actionLabel: lang === 'sl' ? 'Razporedi zdaj' : 'Assign now',
      onAction: actions?.onJumpUnassigned,
    });
  }

  const instructors = users.filter((u) => u.active && u.role === 'UCITELJ');
  const overloaded = instructors.filter(
    (inst) => childrenList.filter((c) => c.currentInstructorId === inst.id).length > 6,
  );
  if (overloaded.length > 0) {
    alerts.push({
      id: 'alert-overloaded',
      severity: 'warning',
      category: 'assignment',
      title:
        lang === 'sl'
          ? `Preobremenjene skupine (${overloaded.length} uč.)`
          : `Overloaded groups (${overloaded.length} instr.)`,
      description: overloaded
        .map(
          (i) =>
            `${i.fullName} (${childrenList.filter((c) => c.currentInstructorId === i.id).length} otrok)`,
        )
        .join(', '),
      count: overloaded.length,
      actionLabel: lang === 'sl' ? 'Odpri pregled' : 'Open overview',
      onAction: actions?.onJumpLiveOnSnow,
    });
  }

  const unallocatedInstructors = instructors.filter(
    (inst) => !assignments.some((a) => a.instructorId === inst.id && a.dates.length > 0),
  );
  if (unallocatedInstructors.length > 0) {
    alerts.push({
      id: 'alert-inst-noloc',
      severity: 'warning',
      category: 'assignment',
      title:
        lang === 'sl'
          ? `${unallocatedInstructors.length} učitelj/ev brez dodeljene lokacije`
          : `${unallocatedInstructors.length} instructor(s) without assigned location`,
      description: unallocatedInstructors.map((i) => i.fullName).join(', '),
      count: unallocatedInstructors.length,
      actionLabel: lang === 'sl' ? 'Dodeli lokacijo' : 'Assign location',
      onAction: actions?.onOpenProjectManager,
    });
  }

  const unpaid = childrenList.filter((c) => !c.paid);
  if (unpaid.length > 0) {
    const unpaidSum = unpaid.reduce((sum, c) => sum + (c.priceEur || 0), 0);
    alerts.push({
      id: 'alert-unpaid',
      severity: 'warning',
      category: 'finance',
      title:
        lang === 'sl'
          ? `${unpaid.length} neplačanih tečajev (${unpaidSum} €)`
          : `${unpaid.length} unpaid enrollments (${unpaidSum} €)`,
      description:
        lang === 'sl'
          ? 'Preverite plačila ali označite poravnavo z gotovino / nakazilom.'
          : 'Review unpaid fees or record cash / transfer settlement.',
      count: unpaid.length,
      actionLabel: lang === 'sl' ? 'Odpri plačila' : 'Open payments',
      onAction: actions?.onJumpPayments,
    });
  }

  const noPass = childrenList.filter((c) => !c.hasSkiPass);
  if (noPass.length > 0) {
    alerts.push({
      id: 'alert-nopass',
      severity: 'critical',
      category: 'gear',
      title:
        lang === 'sl'
          ? `${noPass.length} otrok nima smučarske karte`
          : `${noPass.length} students missing ski pass`,
      description: noPass.map((c) => c.fullName).join(', '),
      count: noPass.length,
      actionLabel: lang === 'sl' ? 'Uredi karte' : 'Manage passes',
      onAction: actions?.onJumpPasses,
    });
  }

  const sosKids = childrenList.filter((c) => c.medicalNote.trim().length > 0);
  if (sosKids.length > 0) {
    alerts.push({
      id: 'alert-sos',
      severity: 'info',
      category: 'safety',
      title:
        lang === 'sl'
          ? `${sosKids.length} otrok z zdravstvenimi opombami / alergijami`
          : `${sosKids.length} students with medical/allergy notes`,
      description: sosKids.map((c) => `${c.fullName} (${c.medicalNote})`).slice(0, 3).join(' · '),
      count: sosKids.length,
      actionLabel: lang === 'sl' ? 'Pregled varnosti' : 'Safety review',
      onAction: actions?.onJumpSafety,
    });
  }

  if (queue.length > 0) {
    alerts.push({
      id: 'alert-sync',
      severity: 'warning',
      category: 'sync',
      title:
        lang === 'sl'
          ? `${queue.length} nesinhroniziranih zapisov v čakalni vrsti`
          : `${queue.length} unsynced items in offline queue`,
      description:
        lang === 'sl'
          ? 'Sinhronizirajte z Google Preglednico, ko je povezava na voljo.'
          : 'Sync with Google Sheets once connectivity is active.',
      count: queue.length,
      actionLabel: lang === 'sl' ? 'Sinhroniziraj' : 'Sync now',
      onAction: actions?.onSyncNow,
    });
  }

  const recentHandovers = history.filter((h) => h.eventType === 'PREDAJA').slice(0, 2);
  if (recentHandovers.length > 0) {
    const latest = recentHandovers[0];
    alerts.push({
      id: `alert-handover-${latest.id}`,
      severity: 'info',
      category: 'handover',
      title:
        lang === 'sl'
          ? `Zadnja predaja: ${latest.childName} → ${latest.toInstructor}`
          : `Latest handover: ${latest.childName} → ${latest.toInstructor}`,
      description: `${formatTimestampDDMM(latest.timestamp)} · ${latest.fromInstructor} → ${latest.toInstructor}${latest.note ? ` · ${latest.note}` : ''}`,
      actionLabel: lang === 'sl' ? 'Zgodovina' : 'History',
      onAction: actions?.onOpenHistory,
    });
  }

  return alerts;
}

interface ManagerNotificationsModalProps {
  alerts: ManagerAlertItem[];
  dismissedIds: string[];
  onSnowChildren: ChildRecord[];
  lang: Language;
  onDismiss: (id: string) => void;
  onResetDismissed: () => void;
  onBulkCheckOutAll: (targets: ChildRecord[]) => void;
  onClose: () => void;
}

export const ManagerNotificationsModal: React.FC<ManagerNotificationsModalProps> = ({
  alerts,
  dismissedIds,
  onSnowChildren,
  lang,
  onDismiss,
  onResetDismissed,
  onBulkCheckOutAll,
  onClose,
}) => {
  const visibleAlerts = useMemo(
    () => alerts.filter((a) => !dismissedIds.includes(a.id)),
    [alerts, dismissedIds],
  );

  const iconForCategory = (cat: ManagerAlertItem['category']) => {
    switch (cat) {
      case 'safety':
        return <HeartPulse className="w-4 h-4 shrink-0" />;
      case 'assignment':
        return <Users className="w-4 h-4 shrink-0" />;
      case 'finance':
        return <CreditCard className="w-4 h-4 shrink-0" />;
      case 'gear':
        return <Ticket className="w-4 h-4 shrink-0" />;
      case 'sync':
        return <CloudOff className="w-4 h-4 shrink-0" />;
      case 'handover':
        return <ArrowRightLeft className="w-4 h-4 shrink-0" />;
      default:
        return <MapPin className="w-4 h-4 shrink-0" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-lg font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#EA580C] shrink-0" />
              <span>{lang === 'sl' ? 'Obvestila in opozorila vodje' : 'Director Alerts & Notifications'}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'sl'
                ? 'Aktivna varnostna, razporeditvena in finančna obvestila v realnem času.'
                : 'Live safety, scheduling, gear, and financial alerts requiring attention.'}
            </p>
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

        <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
          {/* Quick End-of-Day Bulk Checkout Action */}
          {onSnowChildren.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-extrabold text-amber-950">
                    {lang === 'sl'
                      ? `Hiter zaključek dneva (${onSnowChildren.length} na snegu)`
                      : `Quick End-of-Day Checkout (${onSnowChildren.length} on snow)`}
                  </div>
                  <div className="text-amber-900">
                    {lang === 'sl'
                      ? 'Označi vse otroke, ki so trenutno na snegu, kot varno predane staršem.'
                      : 'Mark all children currently on snow as safely checked out to parents.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onBulkCheckOutAll(onSnowChildren);
                  onClose();
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-[#166534] whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{lang === 'sl' ? 'Odjavi vse' : 'Check out all'}</span>
              </button>
            </div>
          )}

          {visibleAlerts.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-8 text-center space-y-2">
              <CheckCheck className="w-8 h-8 text-[#15803D] mx-auto" />
              <div className="text-sm font-extrabold text-[#0B1B2B]">
                {lang === 'sl' ? 'Vsa obvestila so urejena' : 'All caught up'}
              </div>
              <p className="text-xs text-slate-500">
                {lang === 'sl'
                  ? 'Trenutno ni odprtih opozoril za vodjo šole.'
                  : 'There are currently no unresolved manager notifications.'}
              </p>
            </div>
          ) : (
            visibleAlerts.map((alert) => {
              const toneClass =
                alert.severity === 'critical'
                  ? 'bg-red-50/70 border-red-200 text-red-950'
                  : alert.severity === 'warning'
                    ? 'bg-amber-50/60 border-amber-200 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-[#0B1B2B]';
              const iconTone =
                alert.severity === 'critical'
                  ? 'text-red-600'
                  : alert.severity === 'warning'
                    ? 'text-amber-700'
                    : 'text-[#EA580C]';

              return (
                <div
                  key={alert.id}
                  className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${toneClass}`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className={`mt-0.5 ${iconTone}`}>{iconForCategory(alert.category)}</div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold leading-snug">
                        {alert.title}
                      </div>
                      <div className="text-xs opacity-80 mt-0.5 leading-relaxed">
                        {alert.description}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pl-6 sm:pl-0">
                    {alert.onAction && alert.actionLabel && (
                      <button
                        type="button"
                        onClick={() => {
                          alert.onAction?.();
                          onClose();
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-slate-800 whitespace-nowrap"
                      >
                        <span>{alert.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDismiss(alert.id)}
                      title={lang === 'sl' ? 'Označi kot prebrano' : 'Dismiss'}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-white/80 border border-slate-200 text-slate-500 hover:text-[#0B1B2B] flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2 shrink-0 pb-safe">
          {dismissedIds.length > 0 ? (
            <button
              type="button"
              onClick={onResetDismissed}
              className="text-xs font-bold text-[#EA580C] hover:underline inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                {lang === 'sl'
                  ? `Prikaži skrita (${dismissedIds.length})`
                  : `Restore dismissed (${dismissedIds.length})`}
              </span>
            </button>
          ) : (
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {visibleAlerts.length} {lang === 'sl' ? 'aktivnih obvestil' : 'active alerts'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold hover:bg-slate-800"
          >
            {lang === 'sl' ? 'Zapri' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
