import React, { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  Calendar,
  CloudOff,
  Database,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Mountain,
  RefreshCw,
  Siren,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AddEditChildModal } from './components/AddEditChildModal';
import { AddInstructorModal } from './components/AddInstructorModal';
import { AuditHistoryView } from './components/AuditHistoryView';
import { CalendarView } from './components/CalendarView';
import { CashPaymentModal } from './components/CashPaymentModal';
import { ChildDetailModal } from './components/ChildDetailModal';
import { ChildProgressModal } from './components/ChildProgressModal';
import { ChildScheduleModal } from './components/ChildScheduleModal';
import { HandoverModal } from './components/HandoverModal';
import { ImportChildrenModal, type ImportSubmission } from './components/ImportChildrenModal';
import { InstructorView } from './components/InstructorView';
import { LoginScreen } from './components/LoginScreen';
import { ManagerDashboard } from './components/ManagerDashboard';
import { PayrollView } from './components/PayrollView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SheetsAndApkHub } from './components/SheetsAndApkHub';
import { SosModal } from './components/SosModal';
import { TeamContactsModal } from './components/TeamContactsModal';
import { DICTIONARY } from './data/i18n';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  fetchFromGoogleSheets,
  formatSlovenianTimestamp,
  loadLocalDatabase,
  loadSavedSession,
  loadSchoolConfig,
  pushQueueToGoogleSheets,
  saveLocalDatabase,
  saveSchoolConfig,
  saveSession,
} from './services/offlineStore';
import type {
  AuditEvent,
  ChildRecord,
  Language,
  OfflineQueueItem,
  ScheduleSlot,
  SchoolConfig,
  SkillLevel,
  SkiSchoolDatabase,
  UserAccount,
} from './types/skiSchool';

type ActiveSection = 'field' | 'manager' | 'calendar' | 'payroll' | 'history' | 'sheets';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('alpinsola_lang_v1');
    return saved === 'en' ? 'en' : 'sl';
  });
  const [db, setDb] = useState<SkiSchoolDatabase>(() => loadLocalDatabase());
  const [config, setConfig] = useState<SchoolConfig>(() => loadSchoolConfig());
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => loadSavedSession());
  const [activeSection, setActiveSection] = useState<ActiveSection>(() => {
    const session = loadSavedSession();
    return session?.role === 'MANAGER' ? 'manager' : 'field';
  });

  const browserOnline = useOnlineStatus();
  const [simulateOffline, setSimulateOffline] = useState(false);
  const isEffectivelyOnline = browserOnline && !simulateOffline;
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'offline' | 'error' } | null>(null);

  // Modals
  const [handoverTargets, setHandoverTargets] = useState<ChildRecord[] | null>(null);
  const [progressTarget, setProgressTarget] = useState<ChildRecord | null>(null);
  const [scheduleTarget, setScheduleTarget] = useState<ChildRecord | null>(null);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);
  const [cashPaymentTarget, setCashPaymentTarget] = useState<ChildRecord | null>(null);
  const [showSosModal, setShowSosModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showAddChildModal, setShowAddChildModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAddInstructorModal, setShowAddInstructorModal] = useState(false);

  const t = DICTIONARY[lang];

  const showToast = useCallback((text: string, tone: 'ok' | 'offline' | 'error' = 'ok') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Persist DB & language locally (Offline-First)
  useEffect(() => {
    saveLocalDatabase(db);
  }, [db]);

  useEffect(() => {
    localStorage.setItem('alpinsola_lang_v1', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // Keep currentUser synced with updated DB user slope
  const activeUserRecord = currentUser
    ? db.users.find((u) => u.id === currentUser.id) || currentUser
    : null;

  const syncWithCloud = useCallback(
    async (silent = false) => {
      if (!isEffectivelyOnline || isSyncing) return;
      setIsSyncing(true);
      try {
        const pushRes = await pushQueueToGoogleSheets(config, db.queue);
        if (!pushRes.ok) {
          if (!silent) showToast(pushRes.error || 'Napaka sinhronizacije', 'error');
          return;
        }

        const nowTs = formatSlovenianTimestamp();

        if (config.gasWebAppUrl.trim()) {
          const pullRes = await fetchFromGoogleSheets(config);
          if (pullRes.ok && pullRes.children && pullRes.users && pullRes.history) {
            setDb((prev) => ({
              users: pullRes.users!.length > 0 ? pullRes.users! : prev.users,
              children: pullRes.children!.length > 0 ? pullRes.children! : prev.children,
              history: pullRes.history!.length > 0 ? pullRes.history! : prev.history.map((h) => ({ ...h, synced: true })),
              queue: [],
              lastSyncedAt: nowTs,
            }));
            if (!silent) showToast(t.syncedSuccessToast, 'ok');
            return;
          }
          if (!silent && pullRes.error) {
            showToast(pullRes.error, 'error');
          }
        } else {
          // Local offline-first mode: flush queue cleanly
          setDb((prev) => ({
            ...prev,
            history: prev.history.map((h) => ({ ...h, synced: true })),
            queue: [],
            lastSyncedAt: nowTs,
          }));
          if (!silent) showToast(t.syncedSuccessToast, 'ok');
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [config, db.queue, isEffectivelyOnline, isSyncing, showToast, t.syncedSuccessToast],
  );

  // Auto-flush offline queue when connection is restored
  useEffect(() => {
    if (isEffectivelyOnline && db.queue.length > 0) {
      syncWithCloud(true);
    }
  }, [isEffectivelyOnline, db.queue.length, syncWithCloud]);

  const enqueueAndSync = useCallback(
    (
      updater: (prev: SkiSchoolDatabase, eventId: string, ts: string) => SkiSchoolDatabase,
      queueItemFactory: (eventId: string, ts: string) => OfflineQueueItem,
      onlineSuccessMsg: string,
    ) => {
      const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const ts = formatSlovenianTimestamp();
      const qItem = queueItemFactory(eventId, ts);

      setDb((prev) => {
        const updated = updater(prev, eventId, ts);
        if (isEffectivelyOnline && !config.gasWebAppUrl.trim()) {
          // Online local mode: immediately synced
          return {
            ...updated,
            history: updated.history.map((h) => (h.id === eventId ? { ...h, synced: true } : h)),
            lastSyncedAt: ts,
          };
        }
        return {
          ...updated,
          queue: [...updated.queue, qItem],
        };
      });

      if (!isEffectivelyOnline) {
        showToast(t.savedOfflineToast, 'offline');
      } else {
        showToast(onlineSuccessMsg, 'ok');
      }
    },
    [config.gasWebAppUrl, isEffectivelyOnline, showToast, t.savedOfflineToast],
  );

  const handleLogin = (user: UserAccount) => {
    setCurrentUser(user);
    saveSession(user);
    setActiveSection(user.role === 'MANAGER' ? 'manager' : 'field');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    saveSession(null);
  };

  const handleCheckIn = (child: ChildRecord) => {
    if (!activeUserRecord) return;
    enqueueAndSync(
      (prev, eventId, ts) => {
        const audit: AuditEvent = {
          id: eventId,
          timestamp: ts,
          childId: child.id,
          childName: child.fullName,
          fromInstructor: 'Starši',
          toInstructor: child.currentInstructorName,
          triggeredBy: activeUserRecord.fullName,
          note: 'Jutranji prevzem na tečaj',
          eventType: 'PREVZEM',
          synced: false,
        };
        return {
          ...prev,
          children: prev.children.map((c) =>
            c.id === child.id
              ? { ...c, status: 'Na snegu', checkInTime: ts, checkOutTime: '', lastUpdated: ts }
              : c,
          ),
          history: [audit, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'checkin',
        createdAt: ts,
        summarySl: `Prevzem (Na snegu): ${child.fullName}`,
        summaryEn: `Check-in (On Snow): ${child.fullName}`,
        payload: {
          childId: child.id,
          childName: child.fullName,
          instructorName: child.currentInstructorName,
          triggeredBy: activeUserRecord.fullName,
          timestamp: ts,
        },
      }),
      t.checkInSuccessToast,
    );
  };

  const handleCheckOut = (child: ChildRecord) => {
    if (!activeUserRecord) return;
    enqueueAndSync(
      (prev, eventId, ts) => {
        const audit: AuditEvent = {
          id: eventId,
          timestamp: ts,
          childId: child.id,
          childName: child.fullName,
          fromInstructor: child.currentInstructorName,
          toInstructor: 'Starši',
          triggeredBy: activeUserRecord.fullName,
          note: 'Popoldanska varna oddaja staršem',
          eventType: 'ODDAJA',
          synced: false,
        };
        return {
          ...prev,
          children: prev.children.map((c) =>
            c.id === child.id
              ? { ...c, status: 'Predan staršem', checkOutTime: ts, lastUpdated: ts }
              : c,
          ),
          history: [audit, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'checkout',
        createdAt: ts,
        summarySl: `Oddaja staršem: ${child.fullName}`,
        summaryEn: `Check-out to parents: ${child.fullName}`,
        payload: {
          childId: child.id,
          childName: child.fullName,
          instructorName: child.currentInstructorName,
          triggeredBy: activeUserRecord.fullName,
          timestamp: ts,
        },
      }),
      t.checkOutSuccessToast,
    );
  };

  const handleConfirmHandover = (
    targetInstructor: UserAccount,
    handoverTime: string,
    note: string,
  ) => {
    if (!activeUserRecord || !handoverTargets || handoverTargets.length === 0) return;
    const targets = handoverTargets;
    setHandoverTargets(null);

    enqueueAndSync(
      (prev, eventId, ts) => {
        const customTs = `${ts.slice(0, 11)}${handoverTime}:00`;
        const targetIds = new Set(targets.map((c) => c.id));
        const newEvents: AuditEvent[] = targets.map((c, idx) => ({
          id: idx === 0 ? eventId : `${eventId}_${idx}`,
          timestamp: customTs,
          childId: c.id,
          childName: c.fullName,
          fromInstructor: c.currentInstructorName || 'Nerazporejeno',
          toInstructor: targetInstructor.fullName,
          triggeredBy: activeUserRecord.fullName,
          note:
            note ||
            (!c.currentInstructorId
              ? lang === 'sl'
                ? 'Razporeditev v skupino'
                : 'Group assignment'
              : lang === 'sl'
                ? 'Predaja na snegu'
                : 'On-snow handover'),
          eventType: 'PREDAJA',
          synced: false,
        }));

        return {
          ...prev,
          children: prev.children.map((c) =>
            targetIds.has(c.id)
              ? {
                  ...c,
                  currentInstructorId: targetInstructor.id,
                  currentInstructorName: targetInstructor.fullName,
                  groupName: targetInstructor.groupName || c.groupName,
                  slopeLocation: targetInstructor.currentSlope,
                  lastUpdated: customTs,
                }
              : c,
          ),
          history: [...newEvents, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'handover',
        createdAt: ts,
        summarySl: `Predaja (${targets.length}) → ${targetInstructor.fullName}`,
        summaryEn: `Handover (${targets.length}) → ${targetInstructor.fullName}`,
        payload: {
          childIds: targets.map((c) => c.id),
          fromInstructorName: targets[0]?.currentInstructorName || activeUserRecord.fullName,
          toInstructorId: targetInstructor.id,
          toInstructorName: targetInstructor.fullName,
          slope: targetInstructor.currentSlope,
          triggeredBy: activeUserRecord.fullName,
          note,
          timestamp: `${ts.slice(0, 11)}${handoverTime}:00`,
        },
      }),
      t.handoverSuccessToast,
    );
  };

  const handleSaveProgress = (updates: {
    skillLevel: SkillLevel;
    rentalEquipment: boolean;
    medicalNote: string;
    chairliftEscort: boolean;
    diplomaNote: string;
  }) => {
    if (!progressTarget) return;
    const target = progressTarget;
    setProgressTarget(null);

    enqueueAndSync(
      (prev, _eventId, ts) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === target.id ? { ...c, ...updates, lastUpdated: ts } : c,
        ),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'update_progress',
        createdAt: ts,
        summarySl: `Napredek/oprema: ${target.fullName}`,
        summaryEn: `Progress/gear: ${target.fullName}`,
        payload: { childId: target.id, ...updates, timestamp: ts },
      }),
      lang === 'sl' ? 'Napredek in oprema shranjena.' : 'Progress and gear saved.',
    );
  };

  const handleChangeSlope = (slope: string) => {
    if (!activeUserRecord) return;
    enqueueAndSync(
      (prev, _eventId, ts) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === activeUserRecord.id ? { ...u, currentSlope: slope } : u,
        ),
        children: prev.children.map((c) =>
          c.currentInstructorId === activeUserRecord.id
            ? { ...c, slopeLocation: slope, lastUpdated: ts }
            : c,
        ),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'update_zone',
        createdAt: ts,
        summarySl: `Proga posodobljena: ${slope}`,
        summaryEn: `Slope updated: ${slope}`,
        payload: { instructorId: activeUserRecord.id, slope, timestamp: ts },
      }),
      `${t.currentSlope}: ${slope}`,
    );
  };

  const handleChangeGroupLevel = (level: SkillLevel) => {
    if (!activeUserRecord) return;
    enqueueAndSync(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === activeUserRecord.id ? { ...u, groupLevel: level } : u,
        ),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'upsert_user',
        createdAt: ts,
        summarySl: `Nivo skupine: ${activeUserRecord.fullName} → ${level}`,
        summaryEn: `Group level: ${activeUserRecord.fullName} → ${level}`,
        payload: { userId: activeUserRecord.id, groupLevel: level, timestamp: ts },
      }),
      `${lang === 'sl' ? 'Nivo skupine' : 'Group level'}: ${level}`,
    );
  };

  const handleQuickSetChildLevel = (child: ChildRecord, level: SkillLevel) => {
    enqueueAndSync(
      (prev, _eventId, ts) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === child.id ? { ...c, skillLevel: level, lastUpdated: ts } : c,
        ),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'update_progress',
        createdAt: ts,
        summarySl: `Nivo otroka: ${child.fullName} → ${level}`,
        summaryEn: `Child level: ${child.fullName} → ${level}`,
        payload: { childId: child.id, skillLevel: level, timestamp: ts },
      }),
      `${child.fullName} → ${level}`,
    );
  };

  const handleImportChildren = (submission: ImportSubmission) => {
    setShowImportModal(false);
    const { toCreate, toMerge } = submission;
    if (toCreate.length === 0 && toMerge.length === 0) return;

    enqueueAndSync(
      (prev, eventId, ts) => {
        const startIdx = 101 + prev.children.length;
        const created: ChildRecord[] = toCreate.map((item, idx) => ({
          ...item,
          id: `OTR-${startIdx + idx}`,
          status: 'Prijavljen',
          checkInTime: '',
          checkOutTime: '',
          lastUpdated: ts,
        }));

        const mergeMap = new Map(toMerge.map((m) => [m.existingChildId, m.incoming]));
        const mergeEvents: AuditEvent[] = [];

        const updatedExisting = prev.children.map((existing) => {
          const inc = mergeMap.get(existing.id);
          if (!inc) return existing;

          const mergedLevel: SkillLevel =
            inc.skillLevel !== 'Neznan' ? inc.skillLevel : existing.skillLevel;
          const mergedNote = [existing.diplomaNote, inc.diplomaNote]
            .filter((part, i, arr) => part && arr.indexOf(part) === i)
            .join(' · ');
          const mergedMedical = [existing.medicalNote, inc.medicalNote]
            .filter((part, i, arr) => part && arr.indexOf(part) === i)
            .join(' · ');

          mergeEvents.push({
            id: `${eventId}_m_${existing.id}`,
            timestamp: ts,
            childId: existing.id,
            childName: existing.fullName,
            fromInstructor: existing.currentInstructorName || 'Nerazporejeno',
            toInstructor: existing.currentInstructorName || 'Nerazporejeno',
            triggeredBy: activeUserRecord?.fullName || 'Manager',
            note: `Merge iz uvoza (Google Sheets): nivo ${mergedLevel}, urnik ${inc.startTime}–${inc.endTime}`,
            eventType: 'POSODOBITEV',
            synced: false,
          });

          return {
            ...existing,
            age: inc.age || existing.age,
            parentName: inc.parentName && !inc.parentName.includes('(uvoz)') ? inc.parentName : existing.parentName,
            parentPhone:
              inc.parentPhone && inc.parentPhone !== '+38641000000'
                ? inc.parentPhone
                : existing.parentPhone,
            skillLevel: mergedLevel,
            startDate: inc.startDate || existing.startDate,
            endDate: inc.endDate || existing.endDate,
            scheduleSlot: inc.scheduleSlot || existing.scheduleSlot,
            startTime: inc.startTime || existing.startTime,
            endTime: inc.endTime || existing.endTime,
            rentalEquipment: existing.rentalEquipment || inc.rentalEquipment,
            medicalNote: mergedMedical,
            diplomaNote: mergedNote,
            priceEur: inc.priceEur || existing.priceEur,
            paid: existing.paid || inc.paid,
            paymentMethod: existing.paid
              ? existing.paymentMethod
              : inc.paid
                ? inc.paymentMethod
                : 'NEPLACANO',
            lastUpdated: ts,
          };
        });

        return {
          ...prev,
          children: [...created, ...updatedExisting],
          history: [...mergeEvents, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'import_children',
        createdAt: ts,
        summarySl: `Uvoz otrok (+${toCreate.length} novih, ${toMerge.length} merge)`,
        summaryEn: `Imported students (+${toCreate.length} new, ${toMerge.length} merged)`,
        payload: { toCreate, toMerge, timestamp: ts },
      }),
      lang === 'sl'
        ? `Uvoz končan: ${toCreate.length} novih otrok${toMerge.length > 0 ? ` in ${toMerge.length} združenih (merge)` : ''}.`
        : `Import complete: ${toCreate.length} new${toMerge.length > 0 ? ` and ${toMerge.length} merged` : ''}.`,
    );
  };

  const handleConfirmCashPayment = (amountEur: number, note: string) => {
    if (!activeUserRecord || !cashPaymentTarget) return;
    const target = cashPaymentTarget;
    setCashPaymentTarget(null);

    enqueueAndSync(
      (prev, eventId, ts) => {
        const audit: AuditEvent = {
          id: eventId,
          timestamp: ts,
          childId: target.id,
          childName: target.fullName,
          fromInstructor: 'Starši',
          toInstructor: activeUserRecord.fullName,
          triggeredBy: activeUserRecord.fullName,
          note: `Plačilo v gotovini: ${amountEur} €${note ? ` — ${note}` : ''}`,
          eventType: 'PLACILO',
          synced: false,
        };
        return {
          ...prev,
          children: prev.children.map((c) =>
            c.id === target.id
              ? {
                  ...c,
                  paid: true,
                  priceEur: amountEur,
                  paymentMethod: 'GOTOVINA',
                  paidAt: ts,
                  paidByInstructorId: activeUserRecord.id,
                  paidByInstructorName: activeUserRecord.fullName,
                  paymentNote: note,
                  lastUpdated: ts,
                }
              : c,
          ),
          history: [audit, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'cash_payment',
        createdAt: ts,
        summarySl: `Gotovina (${amountEur} €): ${target.fullName}`,
        summaryEn: `Cash (${amountEur} €): ${target.fullName}`,
        payload: {
          childId: target.id,
          childName: target.fullName,
          amountEur,
          note,
          collectedById: activeUserRecord.id,
          collectedByName: activeUserRecord.fullName,
          timestamp: ts,
        },
      }),
      lang === 'sl'
        ? `Poračun v gotovini (${amountEur} €) za ${target.fullName} je označen kot plačano.`
        : `Cash payment (${amountEur} €) for ${target.fullName} marked as paid.`,
    );
  };

  const handleUpdateHourlyRate = (userId: string, rateEur: number) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, hourlyRateEur: rateEur } : u)),
    }));
  };

  const handleAddChild = (
    newChildData: Omit<ChildRecord, 'id' | 'checkInTime' | 'checkOutTime' | 'lastUpdated' | 'status'>,
  ) => {
    setShowAddChildModal(false);
    const nextNum = 101 + db.children.length;
    const childId = `OTR-${nextNum}`;

    enqueueAndSync(
      (prev, _eventId, ts) => ({
        ...prev,
        children: [
          {
            ...newChildData,
            id: childId,
            status: 'Prijavljen',
            checkInTime: '',
            checkOutTime: '',
            lastUpdated: ts,
          },
          ...prev.children,
        ],
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'upsert_child',
        createdAt: ts,
        summarySl: `Nov otrok: ${newChildData.fullName}`,
        summaryEn: `New child: ${newChildData.fullName}`,
        payload: {
          child: {
            id: childId,
            ...newChildData,
            instructorId: newChildData.currentInstructorId,
            instructorName: newChildData.currentInstructorName,
            slope: newChildData.slopeLocation,
          },
          timestamp: ts,
        },
      }),
      lang === 'sl' ? 'Otrok dodan na seznam.' : 'Child added to roster.',
    );
  };

  const handleSaveSchedule = (updates: {
    startDate: string;
    endDate: string;
    scheduleSlot: ScheduleSlot;
    startTime: string;
    endTime: string;
    paid: boolean;
    hasSkiPass: boolean;
    priceEur: number;
  }) => {
    if (!scheduleTarget) return;
    const target = scheduleTarget;
    setScheduleTarget(null);

    enqueueAndSync(
      (prev, _eventId, ts) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === target.id
            ? {
                ...c,
                ...updates,
                paymentMethod: updates.paid
                  ? c.paymentMethod === 'NEPLACANO'
                    ? 'NAKAZILO'
                    : c.paymentMethod
                  : 'NEPLACANO',
                lastUpdated: ts,
              }
            : c,
        ),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'update_schedule',
        createdAt: ts,
        summarySl: `Urnik: ${target.fullName} (${updates.startTime}–${updates.endTime})`,
        summaryEn: `Schedule: ${target.fullName} (${updates.startTime}–${updates.endTime})`,
        payload: { childId: target.id, ...updates, timestamp: ts },
      }),
      lang === 'sl' ? 'Urnik otroka je shranjen.' : 'Student schedule saved.',
    );
  };

  const handleAddInstructor = (newUser: Omit<UserAccount, 'id' | 'active'>) => {
    setShowAddInstructorModal(false);
    const nextNum = db.users.length + 1;
    const userId = `USR-${String(nextNum).padStart(2, '0')}`;

    enqueueAndSync(
      (prev) => ({
        ...prev,
        users: [...prev.users, { ...newUser, id: userId, active: true }],
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'upsert_user',
        createdAt: ts,
        summarySl: `Nov učitelj: ${newUser.fullName} (PIN ${newUser.pin})`,
        summaryEn: `New instructor: ${newUser.fullName} (PIN ${newUser.pin})`,
        payload: { user: { ...newUser, id: userId, active: true }, timestamp: ts },
      }),
      lang === 'sl' ? 'Učitelj uspešno dodan.' : 'Instructor added.',
    );
  };

  const handleSaveConfig = (next: SchoolConfig) => {
    setConfig(next);
    saveSchoolConfig(next);
  };

  if (!activeUserRecord) {
    return (
      <LoginScreen
        users={db.users}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'sl' ? 'en' : 'sl'))}
        onLogin={handleLogin}
      />
    );
  }

  const isManager = activeUserRecord.role === 'MANAGER';

  const navItems: { id: ActiveSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = isManager
    ? [
        { id: 'manager', label: t.officeOverview, icon: LayoutDashboard },
        { id: 'calendar', label: lang === 'sl' ? 'Koledar' : 'Calendar', icon: Calendar },
        { id: 'payroll', label: lang === 'sl' ? 'Obračun' : 'Payroll', icon: Calculator },
        { id: 'history', label: t.auditHistory, icon: History },
        { id: 'sheets', label: t.sheetsAndApk, icon: Database },
      ]
    : [
        { id: 'field', label: t.myGroup, icon: Users },
        { id: 'calendar', label: lang === 'sl' ? 'Koledar' : 'Calendar', icon: Calendar },
        { id: 'history', label: t.auditHistory, icon: History },
      ];

  const activeDetailChild = detailTargetId
    ? db.children.find((c) => c.id === detailTargetId) || null
    : null;

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#0B1B2B] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 bg-[#0B1B2B] text-white shrink-0 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#EA580C] flex items-center justify-center shrink-0">
            <Mountain className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-extrabold font-display tracking-tight whitespace-nowrap">
            {t.appName}
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center gap-3 transition whitespace-nowrap ${
                  active
                    ? 'bg-[#EA580C] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <PWAInstallButton lang={lang} />

          <button
            type="button"
            onClick={() => setShowSosModal(true)}
            className="w-full min-h-[48px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 transition"
          >
            <Siren className="w-4 h-4 shrink-0" />
            <span>{t.sosTitle}</span>
          </button>

          <div className="rounded-xl bg-white/5 px-3.5 py-3">
            <div className="text-sm font-bold text-white truncate">
              {activeUserRecord.fullName}
            </div>
            <div className="text-xs text-slate-400 truncate mt-0.5">
              {isManager ? t.roleManager : t.roleInstructor} · {activeUserRecord.currentSlope}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar (48px mobile height to preserve zero-scroll space) */}
        <header className="sticky top-0 z-30 h-12 lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-4 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="lg:hidden w-6 h-6 rounded-md bg-[#EA580C] flex items-center justify-center shrink-0">
              <Mountain className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-display font-extrabold text-sm sm:text-base lg:text-lg text-[#0B1B2B] truncate">
              {t.appName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton lang={lang} variant="subtle" />

            {/* Offline Simulator / Connectivity Toggle */}
            <button
              type="button"
              onClick={() => setSimulateOffline((v) => !v)}
              title={isEffectivelyOnline ? t.simulateOffline : t.goOnline}
              className={`min-h-[38px] px-2.5 sm:px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                isEffectivelyOnline
                  ? 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                  : 'bg-amber-100 border-amber-400 text-amber-950'
              }`}
            >
              {isEffectivelyOnline ? (
                <Wifi className="w-4 h-4 text-[#15803D] shrink-0" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-800 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {isEffectivelyOnline ? t.onlineMode : t.offlineMode}
              </span>
              {db.queue.length > 0 && (
                <span className="font-mono tabular-nums font-extrabold text-[#EA580C]">
                  ({db.queue.length})
                </span>
              )}
            </button>

            {/* Manual Sync Trigger */}
            <button
              type="button"
              onClick={() => syncWithCloud(false)}
              disabled={!isEffectivelyOnline || isSyncing}
              aria-label={t.syncNow}
              className="min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-[#0B1B2B] inline-flex items-center gap-1.5 hover:bg-slate-200/70 disabled:opacity-40 whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">{isSyncing ? t.syncing : t.syncNow}</span>
            </button>

            {/* SL / EN Language Switch */}
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'sl' ? 'en' : 'sl'))}
              className="min-h-[38px] px-2.5 sm:px-3 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-[#0B1B2B] inline-flex items-center gap-1 hover:bg-slate-50 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{lang.toUpperCase()}</span>
            </button>

            {/* Mobile Logout */}
            <button
              type="button"
              onClick={handleLogout}
              aria-label={t.logout}
              className="lg:hidden min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-50"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Non-sticky Offline Queue Banner */}
        {!isEffectivelyOnline && (
          <div className="bg-amber-500 text-white px-4 lg:px-8 py-2 text-xs font-bold flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <CloudOff className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'sl'
                  ? `Delo brez signala — lokalna baza aktivna (${db.queue.length} v čakalni vrsti).`
                  : `Offline mode — local cache active (${db.queue.length} queued).`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setSimulateOffline(false)}
              className="underline font-extrabold whitespace-nowrap"
            >
              {t.goOnline}
            </button>
          </div>
        )}

        {/* Main Scrollable Workspace */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-6 pb-20 lg:pb-10">
          {activeSection === 'field' && (
            <InstructorView
              currentUser={activeUserRecord}
              childrenList={db.children}
              lang={lang}
              onChangeSlope={handleChangeSlope}
              onChangeGroupLevel={handleChangeGroupLevel}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onOpenHandover={(children) => setHandoverTargets(children)}
              onOpenProgress={(child) => setProgressTarget(child)}
              onOpenCashPayment={(child) => setCashPaymentTarget(child)}
              onOpenChildDetail={(child) => setDetailTargetId(child.id)}
              onOpenTeamContacts={() => setShowTeamModal(true)}
              onOpenSos={() => setShowSosModal(true)}
            />
          )}

          {activeSection === 'manager' && isManager && (
            <ManagerDashboard
              users={db.users}
              childrenList={db.children}
              lang={lang}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onOpenHandover={(children) => setHandoverTargets(children)}
              onOpenProgress={(child) => setProgressTarget(child)}
              onOpenSchedule={(child) => setScheduleTarget(child)}
              onOpenChildDetail={(child) => setDetailTargetId(child.id)}
              onOpenAddChild={() => setShowAddChildModal(true)}
              onOpenImportChildren={() => setShowImportModal(true)}
              onOpenAddInstructor={() => setShowAddInstructorModal(true)}
              onQuickSetLevel={handleQuickSetChildLevel}
            />
          )}

          {activeSection === 'calendar' && (
            <CalendarView
              childrenList={
                isManager
                  ? db.children
                  : db.children.filter((c) => c.currentInstructorId === activeUserRecord.id)
              }
              lang={lang}
              canEdit={isManager}
              onEditSchedule={(child) => setScheduleTarget(child)}
              onOpenChildDetail={(child) => setDetailTargetId(child.id)}
            />
          )}

          {activeSection === 'payroll' && isManager && (
            <PayrollView
              users={db.users}
              childrenList={db.children}
              lang={lang}
              onUpdateHourlyRate={handleUpdateHourlyRate}
              onOpenChildDetail={(child) => setDetailTargetId(child.id)}
            />
          )}

          {activeSection === 'history' && (
            <AuditHistoryView
              history={db.history}
              lang={lang}
              onOpenChildById={(childId) => {
                if (db.children.some((c) => c.id === childId)) {
                  setDetailTargetId(childId);
                }
              }}
            />
          )}

          {activeSection === 'sheets' && isManager && (
            <SheetsAndApkHub
              config={config}
              queue={db.queue}
              isSyncing={isSyncing}
              isEffectivelyOnline={isEffectivelyOnline}
              lastSyncedAt={db.lastSyncedAt}
              lang={lang}
              onSaveConfig={handleSaveConfig}
              onSyncNow={() => syncWithCloud(false)}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (56px height) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe">
        <div className={`grid ${isManager ? 'grid-cols-6' : 'grid-cols-4'} h-14`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
                  active ? 'text-[#EA580C]' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[74px]">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowSosModal(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold text-red-600"
          >
            <Siren className="w-5 h-5" />
            <span>SOS</span>
          </button>
        </div>
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-2xl px-4 py-3.5 text-sm font-bold shadow-xl border ${
            toast.tone === 'offline'
              ? 'bg-amber-950 text-amber-50 border-amber-700'
              : toast.tone === 'error'
                ? 'bg-red-700 text-white border-red-800'
                : 'bg-[#0B1B2B] text-white border-slate-700'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Active Modals */}
      {handoverTargets && (
        <HandoverModal
          childrenToTransfer={handoverTargets}
          instructors={db.users}
          currentUser={activeUserRecord}
          lang={lang}
          onClose={() => setHandoverTargets(null)}
          onConfirm={handleConfirmHandover}
        />
      )}

      {progressTarget && (
        <ChildProgressModal
          child={progressTarget}
          lang={lang}
          onClose={() => setProgressTarget(null)}
          onSave={handleSaveProgress}
        />
      )}

      {scheduleTarget && (
        <ChildScheduleModal
          child={scheduleTarget}
          lang={lang}
          onClose={() => setScheduleTarget(null)}
          onSave={handleSaveSchedule}
        />
      )}

      {showSosModal && (
        <SosModal
          config={config}
          currentSlope={activeUserRecord.currentSlope}
          lang={lang}
          onClose={() => setShowSosModal(false)}
        />
      )}

      {showAddChildModal && (
        <AddEditChildModal
          instructors={db.users}
          lang={lang}
          onClose={() => setShowAddChildModal(false)}
          onSave={handleAddChild}
        />
      )}

      {showTeamModal && (
        <TeamContactsModal
          users={db.users}
          childrenList={db.children}
          currentUserId={activeUserRecord.id}
          lang={lang}
          onClose={() => setShowTeamModal(false)}
        />
      )}

      {showImportModal && (
        <ImportChildrenModal
          existingChildren={db.children}
          lang={lang}
          onClose={() => setShowImportModal(false)}
          onImport={handleImportChildren}
        />
      )}

      {activeDetailChild && (
        <ChildDetailModal
          child={activeDetailChild}
          history={db.history}
          lang={lang}
          isManager={isManager}
          onClose={() => setDetailTargetId(null)}
          onCheckIn={handleCheckIn}
          onCheckOut={handleCheckOut}
          onOpenHandover={(c) => setHandoverTargets([c])}
          onOpenProgress={(c) => setProgressTarget(c)}
          onOpenSchedule={isManager ? (c) => setScheduleTarget(c) : undefined}
          onOpenCashPayment={(c) => setCashPaymentTarget(c)}
          onQuickSetLevel={handleQuickSetChildLevel}
        />
      )}

      {cashPaymentTarget && (
        <CashPaymentModal
          child={cashPaymentTarget}
          collectorName={activeUserRecord.fullName}
          lang={lang}
          onClose={() => setCashPaymentTarget(null)}
          onConfirmCashPayment={handleConfirmCashPayment}
        />
      )}

      {showAddInstructorModal && (
        <AddInstructorModal
          lang={lang}
          onClose={() => setShowAddInstructorModal(false)}
          onSave={handleAddInstructor}
        />
      )}
    </div>
  );
}
