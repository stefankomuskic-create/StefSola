import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Calculator,
  Calendar,
  CloudOff,
  Database,
  FlaskConical,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  MoreVertical,
  Mountain,
  RefreshCw,
  RotateCcw,
  Siren,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { AcceptChildModal } from './components/AcceptChildModal';
import { AddEditChildModal } from './components/AddEditChildModal';
import { AddInstructorModal } from './components/AddInstructorModal';
import { AuditHistoryView } from './components/AuditHistoryView';
import { BulkCheckoutConfirmModal } from './components/BulkCheckoutConfirmModal';
import { CalendarView } from './components/CalendarView';
import { CashPaymentModal } from './components/CashPaymentModal';
import { ChildDetailModal } from './components/ChildDetailModal';
import { ChildProgressModal } from './components/ChildProgressModal';
import { ChildScheduleModal } from './components/ChildScheduleModal';
import { GroupSwapModal, type GroupSwapPayload } from './components/GroupSwapModal';
import { HandoverModal } from './components/HandoverModal';
import { ImportChildrenModal, type ImportSubmission } from './components/ImportChildrenModal';
import { InstructorView } from './components/InstructorView';
import { LoginScreen } from './components/LoginScreen';
import {
  ManagerDashboard,
  type ManagerExternalNavigation,
} from './components/ManagerDashboard';
import {
  buildManagerAlerts,
  ManagerNotificationsModal,
} from './components/ManagerNotificationsModal';
import {
  ManagerShortcutsModal,
  type ManagerShortcutActions,
} from './components/ManagerShortcutsModal';
import { PayrollView } from './components/PayrollView';
import { ProjectManagementModal } from './components/ProjectManagementModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RemoveInstructorModal } from './components/RemoveInstructorModal';
import { SheetsAndApkHub } from './components/SheetsAndApkHub';
import { SosModal } from './components/SosModal';
import { TeamContactsModal } from './components/TeamContactsModal';
import type { ProductionInitPayload } from './components/ProductionUsersTab';
import { DICTIONARY } from './data/i18n';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  authenticateWithGoogleSheets,
  fetchFromGoogleSheets,
  formatSlovenianTimestamp,
  getTodayIsoDate,
  initGoogleSheetsTabs,
  loadDemoDatabase,
  loadDemoModeFlag,
  loadDemoSession,
  loadLocalDatabase,
  loadSavedSession,
  loadSavedSessionToken,
  loadSchoolConfig,
  logoutFromGoogleSheets,
  pushQueueToGoogleSheets,
  resetDemoDatabase,
  saveDemoDatabase,
  saveDemoModeFlag,
  saveDemoSession,
  saveLocalDatabase,
  saveSchoolConfig,
  saveSession,
  saveSessionToken,
} from './services/offlineStore';
import type {
  AuditEvent,
  ChildRecord,
  DailyGroupSubstitution,
  InstructorProjectAssignment,
  Language,
  OfflineQueueItem,
  ScheduleSlot,
  SchoolConfig,
  SkillLevel,
  SkiProject,
  SkiSchoolDatabase,
  UserAccount,
  UserRole,
} from './types/skiSchool';
import {
  hashCredential,
  secureUserAccount,
  stripUserSecretsForSession,
} from './utils/credentialCrypto';
import { formatBirthDate, formatDateDDMM } from './utils/dateFormat';
import {
  checkBatchEligibility,
  checkChildInstructorEligibility,
  checkGroupSwapEligibility,
  findInstructorLocationConflicts,
  formatConflictSummary,
} from './utils/projectRules';

type ActiveSection = 'field' | 'manager' | 'calendar' | 'payroll' | 'history' | 'sheets';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('alpinsola_lang_v1');
    return saved === 'en' ? 'en' : 'sl';
  });
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => loadDemoModeFlag());
  const [db, setDb] = useState<SkiSchoolDatabase>(() =>
    loadDemoModeFlag() ? loadDemoDatabase() : loadLocalDatabase(),
  );
  const [config, setConfig] = useState<SchoolConfig>(() => loadSchoolConfig());
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() =>
    loadDemoModeFlag() ? loadDemoSession() : loadSavedSession(),
  );
  // Server-issued Apps Script session token persisted with 6h TTL so page reload (F5) preserves write access
  const [sessionToken, setSessionToken] = useState<string | null>(() => {
    if (loadDemoModeFlag()) return null;
    return loadSavedSession() ? loadSavedSessionToken() : null;
  });
  const [activeSection, setActiveSection] = useState<ActiveSection>(() => {
    const session = loadDemoModeFlag() ? loadDemoSession() : loadSavedSession();
    return session?.role === 'MANAGER' ? 'manager' : 'field';
  });

  const browserOnline = useOnlineStatus();
  const [simulateOffline, setSimulateOffline] = useState(false);
  const isEffectivelyOnline = browserOnline && !simulateOffline;
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    tone: 'ok' | 'warning' | 'error';
    message: string;
    at: string;
  } | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'offline' | 'error' } | null>(null);

  // Modals
  const [handoverTargets, setHandoverTargets] = useState<ChildRecord[] | null>(null);
  const [bulkCheckoutTargets, setBulkCheckoutTargets] = useState<ChildRecord[] | null>(null);
  const [progressTarget, setProgressTarget] = useState<ChildRecord | null>(null);
  const [scheduleTarget, setScheduleTarget] = useState<ChildRecord | null>(null);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);
  const [cashPaymentTarget, setCashPaymentTarget] = useState<ChildRecord | null>(null);
  const [showSosModal, setShowSosModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showAddChildModal, setShowAddChildModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAddInstructorModal, setShowAddInstructorModal] = useState(false);
  const [addUserDefaultRole, setAddUserDefaultRole] = useState<UserRole>('UCITELJ');
  const [groupSwapContext, setGroupSwapContext] = useState<{
    instructor?: UserAccount;
    dateIso?: string;
    projectId?: string;
  } | null>(null);
  const [removeInstructorTarget, setRemoveInstructorTarget] = useState<UserAccount | null>(null);
  const [showAcceptChildModal, setShowAcceptChildModal] = useState(false);
  const [projectManagerInitialId, setProjectManagerInitialId] = useState<string | null>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const [managerExtNav, setManagerExtNav] = useState<ManagerExternalNavigation | null>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);

  const t = DICTIONARY[lang];

  const showToast = useCallback((text: string, tone: 'ok' | 'offline' | 'error' = 'ok') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Close mobile header menu on outside click
  useEffect(() => {
    if (!showMobileMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setShowMobileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showMobileMenu]);

  // Global Escape key handler to close the topmost open modal or mobile header menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showMobileMenu) {
        setShowMobileMenu(false);
        return;
      }
      if (bulkCheckoutTargets) {
        setBulkCheckoutTargets(null);
        return;
      }
      if (cashPaymentTarget) {
        setCashPaymentTarget(null);
        return;
      }
      if (handoverTargets) {
        setHandoverTargets(null);
        return;
      }
      if (progressTarget) {
        setProgressTarget(null);
        return;
      }
      if (scheduleTarget) {
        setScheduleTarget(null);
        return;
      }
      if (detailTargetId) {
        setDetailTargetId(null);
        return;
      }
      if (showAddChildModal) {
        setShowAddChildModal(false);
        return;
      }
      if (showAcceptChildModal) {
        setShowAcceptChildModal(false);
        return;
      }
      if (projectManagerInitialId !== null) {
        setProjectManagerInitialId(null);
        return;
      }
      if (showSosModal) {
        setShowSosModal(false);
        return;
      }
      if (showTeamModal) {
        setShowTeamModal(false);
        return;
      }
      if (showImportModal) {
        setShowImportModal(false);
        return;
      }
      if (showAddInstructorModal) {
        setShowAddInstructorModal(false);
        setAddUserDefaultRole('UCITELJ');
        return;
      }
      if (groupSwapContext) {
        setGroupSwapContext(null);
        return;
      }
      if (removeInstructorTarget) {
        setRemoveInstructorTarget(null);
        return;
      }
      if (showShortcutsModal) {
        setShowShortcutsModal(false);
        return;
      }
      if (showNotificationsModal) {
        setShowNotificationsModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    showMobileMenu,
    bulkCheckoutTargets,
    cashPaymentTarget,
    handoverTargets,
    progressTarget,
    scheduleTarget,
    detailTargetId,
    showAddChildModal,
    showAcceptChildModal,
    projectManagerInitialId,
    showSosModal,
    showTeamModal,
    showImportModal,
    showAddInstructorModal,
    groupSwapContext,
    removeInstructorTarget,
    showShortcutsModal,
    showNotificationsModal,
  ]);

  // Persist DB & language locally (Demo DB is strictly isolated from real/production DB)
  useEffect(() => {
    if (isDemoMode) {
      saveDemoDatabase(db);
    } else {
      saveLocalDatabase(db);
    }
  }, [db, isDemoMode]);

  // Auto-migrate any pre-existing non-demo local users from plaintext password/PIN to salted SHA-256 hashes
  useEffect(() => {
    if (isDemoMode) return;
    const needsMigration = db.users.some(
      (u) => Boolean(u.password && u.password.trim()) || Boolean(u.pin && u.pin.trim()),
    );
    if (!needsMigration) return;
    let active = true;
    void Promise.all(db.users.map((u) => secureUserAccount(u))).then((securedUsers) => {
      if (!active) return;
      setDb((prev) => ({ ...prev, users: securedUsers }));
    });
    return () => {
      active = false;
    };
  }, [isDemoMode, db.users]);

  useEffect(() => {
    localStorage.setItem('alpinsola_lang_v1', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // Keep currentUser synced with updated DB user slope
  const activeUserRecord = currentUser
    ? db.users.find((u) => u.id === currentUser.id) || currentUser
    : null;

  const isSyncingRef = useRef(false);
  const lastAutoSyncKeyRef = useRef('');
  // Monotonic counter incremented on every local mutation so an in-flight GET sync never overwrites newer local edits
  const localMutationVersionRef = useRef(0);

  const handleSessionExpiredError = useCallback(
    (fallbackMsg: string) => {
      setSessionToken(null);
      saveSessionToken(null);
      const reLoginMsg =
        lang === 'sl'
          ? 'Seja je potekla ali ni veljavna. Odjavite se in se ponovno prijavite za nadaljevanje shranjevanja v Google Sheets.'
          : 'Your session expired or is invalid. Please sign out and sign in again to continue syncing to Google Sheets.';
      setSyncStatus({ tone: 'error', message: reLoginMsg || fallbackMsg, at: formatSlovenianTimestamp() });
      showToast(reLoginMsg, 'error');
    },
    [lang, showToast],
  );

  const syncWithCloud = useCallback(
    async (silent = false, configOverride?: SchoolConfig) => {
      if (isDemoMode) {
        if (!silent) {
          showToast(
            lang === 'sl'
              ? 'Demo način — testni podatki ostanejo lokalno in se ne pošiljajo v Google Sheets.'
              : 'Demo mode — mock data stays local and is never pushed to Google Sheets.',
            'offline',
          );
        }
        return;
      }
      if (!isEffectivelyOnline || isSyncingRef.current) return;
      const activeConfig = configOverride ?? config;
      isSyncingRef.current = true;
      setIsSyncing(true);
      const mutationVersionAtStart = localMutationVersionRef.current;
      try {
        const nowTs = formatSlovenianTimestamp();
        const queueSnapshot = db.queue;
        const pushRes = await pushQueueToGoogleSheets(activeConfig, queueSnapshot, sessionToken);
        if (!pushRes.ok) {
          if (pushRes.errorCode === 'UNAUTHORIZED' || pushRes.errorCode === 'SESSION_EXPIRED') {
            handleSessionExpiredError(pushRes.error || 'Seja je potekla.');
            return;
          }
          const errMsg = pushRes.error || 'Napaka sinhronizacije';
          setSyncStatus({ tone: 'error', message: errMsg, at: nowTs });
          showToast(errMsg, 'error');
          return;
        }

        if (activeConfig.gasWebAppUrl.trim()) {
          const pullRes = await fetchFromGoogleSheets(activeConfig);
          if (pullRes.ok && pullRes.children && pullRes.users && pullRes.history) {
            const pushedIds = new Set(queueSnapshot.map((q) => q.id));
            setDb((prev) => {
              const remainingQueue =
                pushRes.skippedReadOnly || pullRes.readOnlyMode
                  ? prev.queue
                  : prev.queue.filter((q) => !pushedIds.has(q.id));

              // Guard against sync race condition: if newer local edits happened while this GET was in flight
              // or unsynced writes remain in the queue, do NOT clobber local state with a stale GET snapshot!
              if (
                localMutationVersionRef.current !== mutationVersionAtStart ||
                remainingQueue.length > 0
              ) {
                return {
                  ...prev,
                  queue: remainingQueue,
                  lastSyncedAt: nowTs,
                };
              }

              const prevUsersById = new Map(prev.users.map((u) => [u.id, u]));
              const mergedUsers =
                pullRes.users!.length > 0
                  ? pullRes.users!.map((remoteUser) => {
                      const localUser = prevUsersById.get(remoteUser.id);
                      return {
                        ...remoteUser,
                        passwordHash: remoteUser.passwordHash || localUser?.passwordHash,
                        pinHash: remoteUser.pinHash || localUser?.pinHash,
                      };
                    })
                  : prev.users;
              return {
                ...prev,
                users: mergedUsers,
                children: pullRes.children!.length > 0 ? pullRes.children! : prev.children,
                history:
                  pullRes.history!.length > 0
                    ? pullRes.history!
                    : pullRes.readOnlyMode
                      ? prev.history
                      : prev.history.map((h) => ({ ...h, synced: true })),
                projects:
                  pullRes.projects && pullRes.projects.length > 0
                    ? pullRes.projects
                    : prev.projects,
                assignments:
                  pullRes.assignments && pullRes.assignments.length > 0
                    ? pullRes.assignments
                    : prev.assignments,
                substitutions: prev.substitutions,
                queue: remainingQueue,
                lastSyncedAt: nowTs,
              };
            });

            if (pullRes.readOnlyMode && pullRes.warning) {
              setSyncStatus({ tone: 'warning', message: pullRes.warning, at: nowTs });
              if (!silent) showToast(pullRes.warning, 'offline');
            } else {
              const okMsg =
                lang === 'sl'
                  ? `Povezava uspešna (${pullRes.children.length} otrok, ${pullRes.users.length} uporabnikov v Google Sheets).`
                  : `Sync successful (${pullRes.children.length} children, ${pullRes.users.length} users in Google Sheets).`;
              setSyncStatus({ tone: 'ok', message: okMsg, at: nowTs });
              if (!silent) showToast(t.syncedSuccessToast, 'ok');
            }
            return;
          }
          const errMsg = pullRes.error || 'Sinhronizacija z Google Sheets ni uspela.';
          setSyncStatus({ tone: 'error', message: errMsg, at: nowTs });
          if (!silent) {
            showToast(errMsg, 'error');
          }
        } else {
          // Local offline-first mode: flush queue cleanly
          setDb((prev) => ({
            ...prev,
            history: prev.history.map((h) => ({ ...h, synced: true })),
            queue: [],
            lastSyncedAt: nowTs,
          }));
          setSyncStatus({
            tone: 'ok',
            message:
              lang === 'sl'
                ? 'Lokalna čakalna vrsta je shranjena (demo/offline način).'
                : 'Local queue flushed (local offline-first mode).',
            at: nowTs,
          });
          if (!silent) showToast(t.syncedSuccessToast, 'ok');
        }
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
      }
    },
    [
      config,
      db.queue,
      handleSessionExpiredError,
      isDemoMode,
      isEffectivelyOnline,
      lang,
      sessionToken,
      showToast,
      t.syncedSuccessToast,
    ],
  );

  // Auto-flush offline queue once per unique batch when online (prevents infinite error retry loop)
  useEffect(() => {
    if (isDemoMode || !isEffectivelyOnline) {
      lastAutoSyncKeyRef.current = '';
      return;
    }
    if (db.queue.length === 0) {
      lastAutoSyncKeyRef.current = '';
      return;
    }
    const queueKey = db.queue.map((q) => q.id).join(',');
    if (queueKey === lastAutoSyncKeyRef.current) return;
    lastAutoSyncKeyRef.current = queueKey;
    void syncWithCloud(true);
  }, [isDemoMode, isEffectivelyOnline, db.queue, syncWithCloud]);

  const enqueueAndSync = useCallback(
    (
      updater: (prev: SkiSchoolDatabase, eventId: string, ts: string) => SkiSchoolDatabase,
      queueItemFactory: (eventId: string, ts: string) => OfflineQueueItem,
      onlineSuccessMsg: string,
    ) => {
      localMutationVersionRef.current += 1;
      const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const ts = formatSlovenianTimestamp();
      const qItem = queueItemFactory(eventId, ts);

      setDb((prev) => {
        const updated = updater(prev, eventId, ts);
        if (isDemoMode || (isEffectivelyOnline && !config.gasWebAppUrl.trim())) {
          // Demo or local mode: immediately synced locally, never queued for real Google Sheets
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

      if (!isDemoMode && !isEffectivelyOnline) {
        showToast(t.savedOfflineToast, 'offline');
      } else {
        showToast(onlineSuccessMsg, 'ok');
      }
    },
    [config.gasWebAppUrl, isDemoMode, isEffectivelyOnline, showToast, t.savedOfflineToast],
  );

  const handleLogin = (user: UserAccount) => {
    setCurrentUser(user);
    if (isDemoMode) {
      saveDemoSession(user);
    } else {
      saveSession(user);
    }
    setActiveSection(user.role === 'MANAGER' ? 'manager' : 'field');
  };

  const handleLogout = () => {
    if (!isDemoMode && sessionToken) {
      void logoutFromGoogleSheets(config, sessionToken);
    }
    setSessionToken(null);
    if (!isDemoMode) {
      saveSessionToken(null);
    }
    setCurrentUser(null);
    if (isDemoMode) {
      saveDemoSession(null);
    } else {
      saveSession(null);
    }
  };

  const handleEnterDemoMode = useCallback(
    (autoLoginManager = true) => {
      const demoDb = loadDemoDatabase();
      saveDemoModeFlag(true);
      setIsDemoMode(true);
      setSessionToken(null);
      setDb(demoDb);
      setSyncStatus(null);
      lastAutoSyncKeyRef.current = '';

      if (autoLoginManager) {
        const demoManager =
          demoDb.users.find((u) => u.active && u.role === 'MANAGER') ||
          demoDb.users.find((u) => u.active) ||
          null;
        setCurrentUser(demoManager);
        saveDemoSession(demoManager);
        setActiveSection(demoManager?.role === 'MANAGER' ? 'manager' : 'field');
      } else {
        setCurrentUser(null);
        saveDemoSession(null);
      }

      showToast(
        lang === 'sl'
          ? 'Demo način vklopljen — testirate z namišljenimi podatki (vaši pravi podatki in Google Sheets so zaščiteni).'
          : 'Demo mode enabled — testing with mock data (your real data and Google Sheets are safely isolated).',
        'ok',
      );
    },
    [lang, showToast],
  );

  const handleExitDemoMode = useCallback(() => {
    saveDemoModeFlag(false);
    setIsDemoMode(false);
    const realDb = loadLocalDatabase();
    const realSession = loadSavedSession();
    setDb(realDb);
    setCurrentUser(realSession);
    setSessionToken(realSession ? loadSavedSessionToken() : null);
    setSyncStatus(null);
    lastAutoSyncKeyRef.current = '';
    setActiveSection(realSession?.role === 'MANAGER' ? 'manager' : 'field');
    showToast(
      lang === 'sl'
        ? 'Demo način izklopljen — povrnjeni so vaši pravi podatki.'
        : 'Exited Demo mode — your real data has been restored.',
      'ok',
    );
  }, [lang, showToast]);

  const handleResetDemoData = useCallback(() => {
    const fresh = resetDemoDatabase();
    setDb(fresh);
    setCurrentUser((prev) => {
      const nextUser =
        (prev && fresh.users.find((u) => u.id === prev.id)) ||
        fresh.users.find((u) => u.active && u.role === 'MANAGER') ||
        fresh.users[0] ||
        null;
      saveDemoSession(nextUser);
      return nextUser;
    });
    showToast(
      lang === 'sl'
        ? 'Demo podatki so ponastavljeni na začetno stanje.'
        : 'Demo mock data has been reset to defaults.',
      'ok',
    );
  }, [lang, showToast]);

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

    const eligibility = checkBatchEligibility(
      handoverTargets,
      targetInstructor,
      db.projects,
      db.assignments,
    );
    if (!eligibility.allowed) {
      showToast(lang === 'sl' ? eligibility.reasonSl : eligibility.reasonEn, 'error');
      return;
    }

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

  const handleQuickSwitchGroup = (child: ChildRecord, targetInstructor: UserAccount) => {
    if (!activeUserRecord) return;
    const check = checkChildInstructorEligibility(
      child,
      targetInstructor,
      db.projects,
      db.assignments,
    );
    if (!check.allowed) {
      showToast(lang === 'sl' ? check.reasonSl : check.reasonEn, 'error');
      return;
    }

    enqueueAndSync(
      (prev, eventId, ts) => {
        const audit: AuditEvent = {
          id: eventId,
          timestamp: ts,
          childId: child.id,
          childName: child.fullName,
          fromInstructor: child.currentInstructorName || 'Nerazporejeno',
          toInstructor: targetInstructor.fullName,
          triggeredBy: activeUserRecord.fullName,
          note:
            lang === 'sl'
              ? `Menjava skupine → ${targetInstructor.groupName || targetInstructor.fullName}`
              : `Group switch → ${targetInstructor.groupName || targetInstructor.fullName}`,
          eventType: 'PREDAJA',
          synced: false,
        };
        return {
          ...prev,
          children: prev.children.map((c) =>
            c.id === child.id
              ? {
                  ...c,
                  currentInstructorId: targetInstructor.id,
                  currentInstructorName: targetInstructor.fullName,
                  groupName: targetInstructor.groupName || c.groupName,
                  slopeLocation: targetInstructor.currentSlope,
                  skillLevel:
                    c.skillLevel === 'Neznan' && targetInstructor.groupLevel
                      ? targetInstructor.groupLevel
                      : c.skillLevel,
                  lastUpdated: ts,
                }
              : c,
          ),
          history: [audit, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'handover',
        createdAt: ts,
        summarySl: `Menjava skupine: ${child.fullName} → ${targetInstructor.fullName}`,
        summaryEn: `Group switch: ${child.fullName} → ${targetInstructor.fullName}`,
        payload: {
          childIds: [child.id],
          fromInstructorName: child.currentInstructorName || activeUserRecord.fullName,
          toInstructorId: targetInstructor.id,
          toInstructorName: targetInstructor.fullName,
          slope: targetInstructor.currentSlope,
          triggeredBy: activeUserRecord.fullName,
          note: `Menjava skupine → ${targetInstructor.groupName || targetInstructor.fullName}`,
          timestamp: ts,
        },
      }),
      lang === 'sl'
        ? `${child.fullName} premeščen/a v skupino ${targetInstructor.groupName || targetInstructor.fullName}.`
        : `${child.fullName} moved to ${targetInstructor.groupName || targetInstructor.fullName}.`,
    );
  };

  const handleAcceptChildren = (childrenToAccept: ChildRecord[], note: string) => {
    if (!activeUserRecord || childrenToAccept.length === 0) return;

    const validTargets = childrenToAccept.filter(
      (c) =>
        checkChildInstructorEligibility(c, activeUserRecord, db.projects, db.assignments).allowed,
    );
    if (validTargets.length === 0) {
      showToast(
        lang === 'sl'
          ? 'Otroka ni mogoče sprejeti — napačna lokacija.'
          : 'Cannot accept student — wrong location.',
        'error',
      );
      return;
    }

    setShowAcceptChildModal(false);

    enqueueAndSync(
      (prev, eventId, ts) => {
        const targetIds = new Set(validTargets.map((c) => c.id));
        const newEvents: AuditEvent[] = validTargets.map((c, idx) => ({
          id: idx === 0 ? eventId : `${eventId}_${idx}`,
          timestamp: ts,
          childId: c.id,
          childName: c.fullName,
          fromInstructor: c.currentInstructorName || 'Nerazporejeno',
          toInstructor: activeUserRecord.fullName,
          triggeredBy: activeUserRecord.fullName,
          note:
            note ||
            (lang === 'sl'
              ? `Sprejem otroka (${activeUserRecord.groupName || activeUserRecord.fullName})`
              : `Accepted student (${activeUserRecord.groupName || activeUserRecord.fullName})`),
          eventType: 'PREDAJA',
          synced: false,
        }));

        return {
          ...prev,
          children: prev.children.map((c) =>
            targetIds.has(c.id)
              ? {
                  ...c,
                  currentInstructorId: activeUserRecord.id,
                  currentInstructorName: activeUserRecord.fullName,
                  groupName: activeUserRecord.groupName || c.groupName,
                  slopeLocation: activeUserRecord.currentSlope,
                  lastUpdated: ts,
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
        summarySl: `Sprejem (${validTargets.length}) → ${activeUserRecord.fullName}`,
        summaryEn: `Accept (${validTargets.length}) → ${activeUserRecord.fullName}`,
        payload: {
          childIds: validTargets.map((c) => c.id),
          fromInstructorName: validTargets[0]?.currentInstructorName || 'Nerazporejeno',
          toInstructorId: activeUserRecord.id,
          toInstructorName: activeUserRecord.fullName,
          slope: activeUserRecord.currentSlope,
          triggeredBy: activeUserRecord.fullName,
          note,
          timestamp: ts,
        },
      }),
      lang === 'sl'
        ? `Sprejeto v skupino: ${validTargets.length} ${validTargets.length === 1 ? 'otrok' : 'otrok'}.`
        : `Accepted ${validTargets.length} student(s) into your group.`,
    );
  };

  const handleCreateProject = (proj: Omit<SkiProject, 'id'>) => {
    const newId = `PRJ-${Date.now().toString().slice(-4)}`;
    const fullProject: SkiProject = { ...proj, id: newId };
    enqueueAndSync(
      (prev) => ({
        ...prev,
        projects: [...prev.projects, fullProject],
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'upsert_project',
        createdAt: ts,
        summarySl: `Nov projekt: ${fullProject.name} (${fullProject.location})`,
        summaryEn: `New project: ${fullProject.name} (${fullProject.location})`,
        payload: { project: fullProject, timestamp: ts },
      }),
      lang === 'sl'
        ? `Projekt "${fullProject.name}" (${fullProject.location}) je ustvarjen.`
        : `Project "${fullProject.name}" (${fullProject.location}) created.`,
    );
  };

  const handleUpdateProject = (updated: SkiProject) => {
    enqueueAndSync(
      (prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === updated.id ? updated : p)),
        assignments: prev.assignments.map((a) =>
          a.projectId === updated.id ? { ...a, location: updated.location } : a,
        ),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'upsert_project',
        createdAt: ts,
        summarySl: `Posodobljen projekt: ${updated.name} (${updated.location})`,
        summaryEn: `Updated project: ${updated.name} (${updated.location})`,
        payload: { project: updated, timestamp: ts },
      }),
      lang === 'sl'
        ? `Projekt "${updated.name}" je posodobljen.`
        : `Project "${updated.name}" updated.`,
    );
  };

  const handleDeleteProject = (projectId: string) => {
    const target = db.projects.find((p) => p.id === projectId);
    if (!target) return;
    const fallbackProject = db.projects.find((p) => p.id !== projectId);

    enqueueAndSync(
      (prev, _eventId, ts) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
        assignments: prev.assignments.filter((a) => a.projectId !== projectId),
        substitutions: prev.substitutions.filter((s) => s.projectId !== projectId),
        children: prev.children.map((c) =>
          c.projectId === projectId
            ? {
                ...c,
                projectId: fallbackProject ? fallbackProject.id : '',
                lastUpdated: ts,
              }
            : c,
        ),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'delete_project',
        createdAt: ts,
        summarySl: `Izbrisan projekt: ${target.name}`,
        summaryEn: `Deleted project: ${target.name}`,
        payload: { projectId, timestamp: ts },
      }),
      lang === 'sl'
        ? `Projekt "${target.name}" je izbrisan.`
        : `Project "${target.name}" deleted.`,
    );
  };

  const handleSaveInstructorProjectDates = (
    instructorId: string,
    project: SkiProject,
    dates: string[],
  ) => {
    const conflicts = findInstructorLocationConflicts(
      instructorId,
      project,
      dates,
      db.assignments,
      db.projects,
    );
    if (conflicts.length > 0) {
      showToast(formatConflictSummary(conflicts, lang), 'error');
      return;
    }

    const instructor = db.users.find((u) => u.id === instructorId);
    const sortedDates = [...dates].sort();

    enqueueAndSync(
      (prev) => {
        const remaining = prev.assignments.filter(
          (a) => !(a.instructorId === instructorId && a.projectId === project.id),
        );
        const nextAssignments =
          sortedDates.length > 0
            ? [
                ...remaining,
                {
                  id: `ASN-${instructorId}-${project.id}`,
                  instructorId,
                  projectId: project.id,
                  location: project.location,
                  dates: sortedDates,
                },
              ]
            : remaining;
        return {
          ...prev,
          assignments: nextAssignments,
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'upsert_assignment',
        createdAt: ts,
        summarySl: `Razpored učitelja: ${instructor?.fullName || instructorId} → ${project.name} (${sortedDates.length} dni)`,
        summaryEn: `Instructor schedule: ${instructor?.fullName || instructorId} → ${project.name} (${sortedDates.length}d)`,
        payload: {
          instructorId,
          projectId: project.id,
          dates: sortedDates,
          timestamp: ts,
        },
      }),
      lang === 'sl'
        ? `Razpored za ${instructor?.fullName || instructorId} (${project.location}) posodobljen.`
        : `Schedule for ${instructor?.fullName || instructorId} (${project.location}) updated.`,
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
            birthDate: existing.birthDate || inc.birthDate,
            projectId: existing.projectId || inc.projectId,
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

    const nextPaymentMethod = updates.paid
      ? target.paymentMethod === 'NEPLACANO'
        ? 'NAKAZILO'
        : target.paymentMethod
      : 'NEPLACANO';

    enqueueAndSync(
      (prev, _eventId, ts) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === target.id
            ? {
                ...c,
                ...updates,
                paymentMethod: nextPaymentMethod,
                paidAt: updates.paid ? c.paidAt || ts : '',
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
        payload: {
          childId: target.id,
          ...updates,
          paymentMethod: nextPaymentMethod,
          triggeredBy: activeUserRecord?.fullName || 'Vodja',
          timestamp: ts,
        },
      }),
      lang === 'sl' ? 'Urnik otroka je shranjen.' : 'Student schedule saved.',
    );
  };

  const handleAddInstructor = async (newUser: Omit<UserAccount, 'id' | 'active'>) => {
    setShowAddInstructorModal(false);
    const userId = `USR-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    const isAdmin = newUser.role === 'MANAGER';
    const baseUser: UserAccount = { ...newUser, id: userId, active: true };
    const storedUser = isDemoMode ? baseUser : await secureUserAccount(baseUser);

    enqueueAndSync(
      (prev) => ({
        ...prev,
        users: [...prev.users, storedUser],
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'upsert_user',
        createdAt: ts,
        summarySl: isAdmin
          ? `Nov administrator: ${storedUser.fullName}`
          : `Nov učitelj: ${storedUser.fullName}`,
        summaryEn: isAdmin
          ? `New administrator: ${storedUser.fullName}`
          : `New instructor: ${storedUser.fullName}`,
        payload: { user: storedUser, timestamp: ts },
      }),
      isAdmin
        ? lang === 'sl'
          ? 'Administrator uspešno dodan (prijavni podatki so šifrirani).'
          : 'Administrator added with encrypted credentials.'
        : lang === 'sl'
          ? 'Učitelj uspešno dodan (prijavni podatki so šifrirani).'
          : 'Instructor added with encrypted credentials.',
    );
  };

  const handleResetUserCredentials = async (
    userId: string,
    nextCreds: { password?: string; pin?: string },
  ) => {
    const target = db.users.find((u) => u.id === userId);
    if (!target) return;

    const nextPasswordHash = nextCreds.password
      ? await hashCredential(nextCreds.password)
      : target.passwordHash;
    const nextPinHash = nextCreds.pin
      ? await hashCredential(nextCreds.pin)
      : target.pinHash;

    const updatedUser: UserAccount = isDemoMode
      ? {
          ...target,
          password: nextCreds.password || target.password,
          pin: nextCreds.pin || target.pin,
          passwordHash: nextPasswordHash,
          pinHash: nextPinHash,
        }
      : {
          ...target,
          password: '',
          pin: '',
          passwordHash: nextPasswordHash,
          pinHash: nextPinHash,
        };

    enqueueAndSync(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? updatedUser : u)),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: 'upsert_user',
        createdAt: ts,
        summarySl: `Ponastavitev prijave: ${target.fullName}`,
        summaryEn: `Reset credentials: ${target.fullName}`,
        payload: { user: updatedUser, timestamp: ts },
      }),
      lang === 'sl'
        ? `Prijavni podatki za ${target.fullName} so varno posodobljeni in šifrirani.`
        : `Credentials for ${target.fullName} securely updated and encrypted.`,
    );
  };

  const handleToggleUserActive = (user: UserAccount) => {
    if (!activeUserRecord) return;
    if (user.id === activeUserRecord.id) return;
    const nextActive = !user.active;

    if (!nextActive && user.role === 'UCITELJ') {
      // For deactivating instructors who may have children assigned, open RemoveInstructorModal for safe child reassignment
      const hasChildren = db.children.some((c) => c.currentInstructorId === user.id);
      if (hasChildren) {
        setRemoveInstructorTarget(user);
        return;
      }
    }

    enqueueAndSync(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === user.id ? { ...u, active: nextActive } : u)),
      }),
      (eventId, ts) => ({
        id: eventId,
        action: nextActive ? 'upsert_user' : 'remove_user',
        createdAt: ts,
        summarySl: nextActive
          ? `Aktiviran uporabnik: ${user.fullName}`
          : `Deaktiviran uporabnik: ${user.fullName}`,
        summaryEn: nextActive
          ? `Reactivated user: ${user.fullName}`
          : `Deactivated user: ${user.fullName}`,
        payload: nextActive
          ? { user: { ...user, active: true }, timestamp: ts }
          : { instructorId: user.id, userId: user.id, timestamp: ts },
      }),
      nextActive
        ? lang === 'sl'
          ? `Račun ${user.fullName} je ponovno aktiven.`
          : `${user.fullName} reactivated.`
        : lang === 'sl'
          ? `Račun ${user.fullName} je deaktiviran.`
          : `${user.fullName} deactivated.`,
    );
  };

  const handlePushAllUsersToSheets = useCallback(async () => {
    if (isDemoMode) {
      showToast(
        lang === 'sl'
          ? 'Ste v Demo načinu. Najprej zapustite Demo način, da v Google Sheets ne zapišete testnih podatkov.'
          : 'You are in Demo Mode. Exit Demo Mode first before pushing real users to Google Sheets.',
        'offline',
      );
      return;
    }
    if (!config.gasWebAppUrl.trim()) {
      const msg =
        lang === 'sl'
          ? 'Najprej nastavite Google Apps Script URL (/exec) v zavihku "Povezava in čakalna vrsta".'
          : 'Configure the Google Apps Script URL (/exec) in "Connection & Queue" first.';
      setSyncStatus({ tone: 'warning', message: msg, at: formatSlovenianTimestamp() });
      showToast(msg, 'error');
      return;
    }
    if (!isEffectivelyOnline) {
      const msg =
        lang === 'sl'
          ? 'Naprava je brez povezave. Za zapis v Google Sheets vklopite internet.'
          : 'Device is offline. Go online to push users to Google Sheets.';
      setSyncStatus({ tone: 'error', message: msg, at: formatSlovenianTimestamp() });
      showToast(msg, 'error');
      return;
    }
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    setIsSyncing(true);
    try {
      const nowTs = formatSlovenianTimestamp();
      const securedUsers = await Promise.all(db.users.map((u) => secureUserAccount(u)));
      const userEvents: OfflineQueueItem[] = securedUsers.map((u, idx) => ({
        id: `evt_push_usr_${Date.now()}_${idx}`,
        action: 'upsert_user',
        createdAt: nowTs,
        summarySl: `Zapis uporabnika: ${u.fullName}`,
        summaryEn: `Upsert user: ${u.fullName}`,
        payload: { user: u, timestamp: nowTs },
      }));

      const pushRes = await pushQueueToGoogleSheets(config, userEvents, sessionToken);
      if (!pushRes.ok) {
        if (pushRes.errorCode === 'UNAUTHORIZED' || pushRes.errorCode === 'SESSION_EXPIRED') {
          handleSessionExpiredError(pushRes.error || 'Seja je potekla.');
          return;
        }
        const errMsg = pushRes.error || 'Zapis uporabnikov v Google Sheets ni uspel.';
        setSyncStatus({ tone: 'error', message: errMsg, at: nowTs });
        showToast(errMsg, 'error');
        return;
      }
      if (pushRes.skippedReadOnly) {
        const warnMsg =
          lang === 'sl'
            ? 'Povezava je v načinu samo branje (URL Google Preglednice). Za zapisovanje uporabnikov potrebujete Apps Script Web App URL (/exec).'
            : 'Connection is read-only (Google Sheet URL). Use an Apps Script Web App URL (/exec) to write users.';
        setSyncStatus({ tone: 'warning', message: warnMsg, at: nowTs });
        showToast(warnMsg, 'offline');
        return;
      }

      const okMsg =
        lang === 'sl'
          ? `Uspešno zapisanih ${db.users.length} uporabnikov v Google Sheets zavihek "Uporabniki".`
          : `Successfully saved ${db.users.length} users to the Google Sheets "Uporabniki" tab.`;
      setSyncStatus({ tone: 'ok', message: okMsg, at: nowTs });
      setDb((prev) => ({
        ...prev,
        queue: prev.queue.filter((q) => q.action !== 'upsert_user'),
        lastSyncedAt: nowTs,
      }));
      showToast(okMsg, 'ok');
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [config, db.users, handleSessionExpiredError, isDemoMode, isEffectivelyOnline, lang, sessionToken, showToast]);

  const handleToggleProductionMode = (enabled: boolean) => {
    const nextConfig: SchoolConfig = { ...config, productionMode: enabled };
    setConfig(nextConfig);
    saveSchoolConfig(nextConfig);
    showToast(
      enabled
        ? lang === 'sl'
          ? 'Produkcijski način vklopljen — demo računi so skriti na prijavi.'
          : 'Production mode enabled — demo accounts hidden on login.'
        : lang === 'sl'
          ? 'Demo prijava ponovno vidna.'
          : 'Demo quick login shown again.',
      'ok',
    );
  };

  const handleInitializeProduction = async (payload: ProductionInitPayload) => {
    if (isDemoMode) {
      saveDemoModeFlag(false);
      setIsDemoMode(false);
    }
    const today = getTodayIsoDate();
    const endDateObj = new Date();
    endDateObj.setDate(endDateObj.getDate() + 30);
    const pad = (n: number) => String(n).padStart(2, '0');
    const endIso = `${endDateObj.getFullYear()}-${pad(endDateObj.getMonth() + 1)}-${pad(endDateObj.getDate())}`;
    const ts = formatSlovenianTimestamp();
    const adminId = `USR-ADM-${Date.now().toString(36).toUpperCase().slice(-4)}`;
    const projectId = `PRJ-${Date.now().toString(36).toUpperCase().slice(-4)}`;

    const adminUser = await secureUserAccount({
      id: adminId,
      username: payload.adminUsername,
      password: payload.adminPassword,
      pin: payload.adminPin,
      fullName: payload.adminFullName,
      role: 'MANAGER',
      phone: payload.adminPhone,
      currentSlope: 'Pisarna / Baza',
      hourlyRateEur: 30,
      active: true,
    });

    const initialProject: SkiProject = {
      id: projectId,
      name: payload.projectName,
      location: payload.projectLocation,
      startDate: today,
      endDate: endIso,
      notes: lang === 'sl' ? 'Produkcijski projekt smučarske šole' : 'Production ski school project',
    };

    const nextConfig: SchoolConfig = {
      ...config,
      productionMode: true,
      managerPhone: payload.adminPhone || config.managerPhone,
      resortName: payload.projectLocation || config.resortName,
    };
    setConfig(nextConfig);
    saveSchoolConfig(nextConfig);

    const queueItem: OfflineQueueItem = {
      id: `evt_prod_${Date.now()}`,
      action: 'upsert_user',
      createdAt: ts,
      summarySl: `Produkcijski administrator: ${adminUser.fullName}`,
      summaryEn: `Production administrator: ${adminUser.fullName}`,
      payload: { user: adminUser, timestamp: ts },
    };

    const projectQueueItem: OfflineQueueItem = {
      id: `evt_prod_prj_${Date.now()}`,
      action: 'upsert_project',
      createdAt: ts,
      summarySl: `Začetni projekt: ${initialProject.name}`,
      summaryEn: `Initial project: ${initialProject.name}`,
      payload: { project: initialProject, timestamp: ts },
    };

    localMutationVersionRef.current += 1;
    // Prevent the auto-sync effect from racing with our direct push below
    if (nextConfig.gasWebAppUrl.trim() && isEffectivelyOnline) {
      lastAutoSyncKeyRef.current = `${queueItem.id},${projectQueueItem.id}`;
    }

    setDb({
      projects: [initialProject],
      assignments: [],
      substitutions: [],
      users: [adminUser],
      children: [],
      history: [],
      queue: nextConfig.gasWebAppUrl.trim() ? [queueItem, projectQueueItem] : [],
      lastSyncedAt: null,
    });

    const cleanSessionUser = stripUserSecretsForSession(adminUser);
    setCurrentUser(cleanSessionUser);
    saveSession(cleanSessionUser);

    if (nextConfig.gasWebAppUrl.trim() && isEffectivelyOnline) {
      isSyncingRef.current = true;
      setIsSyncing(true);
      try {
        // Push bootstrap admin + initial project together in one atomic batch_sync (supported by Code.gs bootstrap mode)
        const pushRes = await pushQueueToGoogleSheets(
          nextConfig,
          [queueItem, projectQueueItem],
          sessionToken,
        );
        if (pushRes.ok && !pushRes.skippedReadOnly) {
          // Immediately obtain and persist a server-side session token for the newly bootstrapped admin
          const authRes = await authenticateWithGoogleSheets(nextConfig, {
            username: payload.adminUsername,
            password: payload.adminPassword,
          });
          if (authRes.ok && authRes.sessionToken) {
            setSessionToken(authRes.sessionToken);
            saveSessionToken(authRes.sessionToken);
          }
          const syncedIds = new Set([queueItem.id, projectQueueItem.id]);
          const okMsg =
            lang === 'sl'
              ? `Produkcijska baza pripravljena in administrator ${adminUser.fullName} varno zapisan v Google Sheets!`
              : `Production database ready and administrator ${adminUser.fullName} securely saved to Google Sheets!`;
          setDb((prev) => ({
            ...prev,
            queue: prev.queue.filter((q) => !syncedIds.has(q.id)),
            lastSyncedAt: ts,
          }));
          setSyncStatus({ tone: 'ok', message: okMsg, at: ts });
          showToast(okMsg, 'ok');
        } else {
          const errMsg =
            pushRes.error ||
            (lang === 'sl'
              ? 'Lokalni administrator je ustvarjen, zapis v Google Sheets pa ni uspel.'
              : 'Local admin created, but saving to Google Sheets failed.');
          setSyncStatus({ tone: 'error', message: errMsg, at: ts });
          showToast(errMsg, 'error');
        }
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
      }
    } else {
      showToast(
        lang === 'sl'
          ? `Produkcijska baza pripravljena! Prijavljeni ste kot ${adminUser.fullName} (prijavni podatki so šifrirani).`
          : `Production database initialized! Signed in as ${adminUser.fullName} with encrypted credentials.`,
        'ok',
      );
    }
  };

  const handleCloudAuthenticate = useCallback(
    async (creds: { pin?: string; username?: string; password?: string }) => {
      const res = await authenticateWithGoogleSheets(config, creds);
      if (res.ok && res.user) {
        if (res.sessionToken) {
          setSessionToken(res.sessionToken);
          saveSessionToken(res.sessionToken);
        }
        setDb((prev) => {
          const exists = prev.users.some((u) => u.id === res.user!.id);
          const sanitizedCloudUser: UserAccount = {
            ...res.user!,
            password: '',
            pin: '',
          };
          return {
            ...prev,
            users: exists
              ? prev.users.map((u) =>
                  u.id === sanitizedCloudUser.id
                    ? {
                        ...u,
                        ...sanitizedCloudUser,
                        passwordHash: sanitizedCloudUser.passwordHash || u.passwordHash,
                        pinHash: sanitizedCloudUser.pinHash || u.pinHash,
                        password: '',
                        pin: '',
                      }
                    : u,
                )
              : [...prev.users, sanitizedCloudUser],
          };
        });
      }
      return res;
    },
    [config],
  );

  const handleRemoveInstructor = (
    instructor: UserAccount,
    transferToInstructorId: string | null,
    unassignOnSnowStatus?: 'Predan staršem' | 'Prijavljen',
  ) => {
    if (!activeUserRecord) return;
    const transferTarget = transferToInstructorId
      ? db.users.find((u) => u.id === transferToInstructorId && u.active) || null
      : null;
    const offSnowStatus: 'Predan staršem' | 'Prijavljen' =
      unassignOnSnowStatus || 'Predan staršem';
    setRemoveInstructorTarget(null);

    enqueueAndSync(
      (prev, eventId, ts) => {
        const affectedChildren = prev.children.filter(
          (c) => c.currentInstructorId === instructor.id,
        );

        let nextAssignments: InstructorProjectAssignment[] = prev.assignments.filter(
          (a) => a.instructorId !== instructor.id,
        );

        if (transferTarget) {
          const outgoingAssignments = prev.assignments.filter(
            (a) => a.instructorId === instructor.id && a.dates.length > 0,
          );
          for (const outAsg of outgoingAssignments) {
            const proj = prev.projects.find((p) => p.id === outAsg.projectId);
            if (!proj) continue;
            const conflicts = findInstructorLocationConflicts(
              transferTarget.id,
              proj,
              outAsg.dates,
              nextAssignments,
              prev.projects,
            );
            const conflictDates = new Set(conflicts.map((c) => c.date));
            const safeDates = outAsg.dates.filter((d) => !conflictDates.has(d));
            if (safeDates.length === 0) continue;

            const existingTargetAsg = nextAssignments.find(
              (a) => a.instructorId === transferTarget.id && a.projectId === proj.id,
            );
            if (existingTargetAsg) {
              nextAssignments = nextAssignments.map((a) =>
                a.id === existingTargetAsg.id
                  ? { ...a, dates: [...new Set([...a.dates, ...safeDates])].sort() }
                  : a,
              );
            } else {
              nextAssignments = [
                ...nextAssignments,
                {
                  id: `ASN-${transferTarget.id}-${proj.id}`,
                  instructorId: transferTarget.id,
                  projectId: proj.id,
                  location: proj.location,
                  dates: [...new Set(safeDates)].sort(),
                },
              ];
            }
          }
        }

        const nextChildren = prev.children.map((c) => {
          if (c.currentInstructorId !== instructor.id) return c;
          if (transferTarget) {
            return {
              ...c,
              currentInstructorId: transferTarget.id,
              currentInstructorName: transferTarget.fullName,
              groupName: transferTarget.groupName || c.groupName,
              slopeLocation: transferTarget.currentSlope,
              lastUpdated: ts,
            };
          }
          // Varnostno pravilo: otrok brez učitelja nikoli ne sme ostati v statusu "Na snegu"
          const wasOnSnow = c.status === 'Na snegu';
          return {
            ...c,
            currentInstructorId: '',
            currentInstructorName: '',
            status: wasOnSnow ? offSnowStatus : c.status,
            checkOutTime: wasOnSnow && offSnowStatus === 'Predan staršem' ? ts : c.checkOutTime,
            groupName: lang === 'sl' ? 'Čaka razporeditev' : 'Awaiting assignment',
            lastUpdated: ts,
          };
        });

        const onSnowCount = affectedChildren.filter((c) => c.status === 'Na snegu').length;

        const auditEvents: AuditEvent[] = [
          {
            id: eventId,
            timestamp: ts,
            childId: '',
            childName: instructor.fullName,
            fromInstructor: instructor.fullName,
            toInstructor: transferTarget ? transferTarget.fullName : 'Nerazporejeno',
            triggeredBy: activeUserRecord.fullName,
            note: transferTarget
              ? `Učitelj odstranjen; ${affectedChildren.length} otrok prenesenih k ${transferTarget.fullName}`
              : onSnowCount > 0
                ? `Učitelj odstranjen; ${affectedChildren.length} otrok premaknjenih med nerazporejene (${onSnowCount} umaknjenih s snega → ${offSnowStatus})`
                : `Učitelj odstranjen; ${affectedChildren.length} otrok premaknjenih med nerazporejene`,
            eventType: 'POSODOBITEV',
            synced: false,
          },
          ...affectedChildren.map((c, idx) => {
            const wasOnSnowUnassigned = !transferTarget && c.status === 'Na snegu';
            return {
              id: `${eventId}_rm_${idx}`,
              timestamp: ts,
              childId: c.id,
              childName: c.fullName,
              fromInstructor: instructor.fullName,
              toInstructor: transferTarget
                ? transferTarget.fullName
                : wasOnSnowUnassigned && offSnowStatus === 'Predan staršem'
                  ? 'Starši'
                  : 'Nerazporejeno',
              triggeredBy: activeUserRecord.fullName,
              note: transferTarget
                ? `Prenos ob odstranitvi učitelja (${instructor.fullName})`
                : wasOnSnowUnassigned
                  ? `Umik s snega (${offSnowStatus}) in premik v nerazporejene ob odstranitvi učitelja (${instructor.fullName})`
                  : `Premik v nerazporejene ob odstranitvi učitelja (${instructor.fullName})`,
              eventType: (wasOnSnowUnassigned && offSnowStatus === 'Predan staršem'
                ? 'ODDAJA'
                : 'PREDAJA') as AuditEvent['eventType'],
              synced: false,
            };
          }),
        ];

        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === instructor.id ? { ...u, active: false } : u,
          ),
          assignments: nextAssignments,
          substitutions: prev.substitutions.filter(
            (s) => s.fromInstructorId !== instructor.id && s.toInstructorId !== instructor.id,
          ),
          children: nextChildren,
          history: [...auditEvents, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'remove_user',
        createdAt: ts,
        summarySl: `Odstranjen učitelj: ${instructor.fullName}`,
        summaryEn: `Removed instructor: ${instructor.fullName}`,
        payload: {
          instructorId: instructor.id,
          instructorName: instructor.fullName,
          transferToInstructorId: transferTarget?.id || null,
          unassignOnSnowStatus: transferTarget ? undefined : offSnowStatus,
          timestamp: ts,
        },
      }),
      transferTarget
        ? lang === 'sl'
          ? `Učitelj ${instructor.fullName} odstranjen, otroci preneseni k ${transferTarget.fullName}.`
          : `Instructor ${instructor.fullName} removed; students transferred to ${transferTarget.fullName}.`
        : lang === 'sl'
          ? `Učitelj ${instructor.fullName} je odstranjen (otroci niso ostali na snegu brez učitelja).`
          : `Instructor ${instructor.fullName} removed (no students left on snow unassigned).`,
    );
  };

  const handleConfirmGroupSwap = (payload: GroupSwapPayload) => {
    if (!activeUserRecord) return;
    const project = db.projects.find((p) => p.id === payload.projectId) || null;
    const eligibility = checkGroupSwapEligibility(
      payload.toInstructor,
      project,
      payload.targetDates,
      db.assignments,
      db.projects,
    );
    if (!eligibility.allowed) {
      showToast(lang === 'sl' ? eligibility.labelSl : eligibility.labelEn, 'error');
      return;
    }

    setGroupSwapContext(null);

    enqueueAndSync(
      (prev, eventId, ts) => {
        // Helper: move `datesToMove` in assignments from fromInstructor to toInstructor for `project`
        let nextAssignments = [...prev.assignments];
        if (project && payload.targetDates.length > 0) {
          const moveSet = new Set(payload.targetDates);
          nextAssignments = nextAssignments
            .map((a) => {
              if (a.instructorId === payload.fromInstructor.id && a.projectId === project.id) {
                return { ...a, dates: a.dates.filter((d) => !moveSet.has(d)) };
              }
              return a;
            })
            .filter((a) => a.dates.length > 0);

          const targetAsg = nextAssignments.find(
            (a) => a.instructorId === payload.toInstructor.id && a.projectId === project.id,
          );
          if (targetAsg) {
            nextAssignments = nextAssignments.map((a) =>
              a.id === targetAsg.id
                ? { ...a, dates: [...new Set([...a.dates, ...payload.targetDates])].sort() }
                : a,
            );
          } else {
            nextAssignments.push({
              id: `ASN-${payload.toInstructor.id}-${project.id}`,
              instructorId: payload.toInstructor.id,
              projectId: project.id,
              location: project.location,
              dates: [...new Set(payload.targetDates)].sort(),
            });
          }
        }

        const affectedIdSet = new Set(payload.affectedChildIds);
        const affectedChildren = prev.children.filter((c) => affectedIdSet.has(c.id));

        if (payload.mode === 'FULL_COURSE') {
          const nextChildren = prev.children.map((c) =>
            affectedIdSet.has(c.id)
              ? {
                  ...c,
                  currentInstructorId: payload.toInstructor.id,
                  currentInstructorName: payload.toInstructor.fullName,
                  groupName: payload.toInstructor.groupName || c.groupName,
                  slopeLocation: payload.toInstructor.currentSlope,
                  lastUpdated: ts,
                }
              : c,
          );

          const nextSubstitutions = prev.substitutions.filter(
            (s) =>
              !(
                s.fromInstructorId === payload.fromInstructor.id &&
                (payload.projectId === 'ALL' || s.projectId === payload.projectId)
              ),
          );

          const auditEvents: AuditEvent[] =
            affectedChildren.length > 0
              ? affectedChildren.map((c, idx) => ({
                  id: idx === 0 ? eventId : `${eventId}_fc_${idx}`,
                  timestamp: ts,
                  childId: c.id,
                  childName: c.fullName,
                  fromInstructor: payload.fromInstructor.fullName,
                  toInstructor: payload.toInstructor.fullName,
                  triggeredBy: activeUserRecord.fullName,
                  note: `Menjava učitelja za celoten tečaj (${payload.reason})`,
                  eventType: 'PREDAJA',
                  synced: false,
                }))
              : [
                  {
                    id: eventId,
                    timestamp: ts,
                    childId: '',
                    childName: payload.fromInstructor.groupName || payload.fromInstructor.fullName,
                    fromInstructor: payload.fromInstructor.fullName,
                    toInstructor: payload.toInstructor.fullName,
                    triggeredBy: activeUserRecord.fullName,
                    note: `Menjava učitelja za celoten tečaj (${payload.reason})`,
                    eventType: 'PREDAJA',
                    synced: false,
                  },
                ];

          return {
            ...prev,
            assignments: nextAssignments,
            substitutions: nextSubstitutions,
            children: nextChildren,
            history: [...auditEvents, ...prev.history],
          };
        }

        // SINGLE_DAY mode: keep permanent children ownership intact; store daily substitution
        const newSub: DailyGroupSubstitution = {
          id: `SUB-${Date.now().toString(36)}`,
          dateIso: payload.dateIso,
          projectId: payload.projectId,
          fromInstructorId: payload.fromInstructor.id,
          fromInstructorName: payload.fromInstructor.fullName,
          toInstructorId: payload.toInstructor.id,
          toInstructorName: payload.toInstructor.fullName,
          childIds: [],
          reason: payload.reason,
          createdAt: ts,
          createdBy: activeUserRecord.fullName,
        };

        const filteredSubs = prev.substitutions.filter(
          (s) =>
            !(
              s.dateIso === payload.dateIso &&
              s.fromInstructorId === payload.fromInstructor.id &&
              s.projectId === payload.projectId
            ),
        );

        const dateLabel = formatDateDDMM(payload.dateIso);
        const auditEvents: AuditEvent[] =
          affectedChildren.length > 0
            ? affectedChildren.map((c, idx) => ({
                id: idx === 0 ? eventId : `${eventId}_sd_${idx}`,
                timestamp: ts,
                childId: c.id,
                childName: c.fullName,
                fromInstructor: payload.fromInstructor.fullName,
                toInstructor: payload.toInstructor.fullName,
                triggeredBy: activeUserRecord.fullName,
                note: `Dnevno nadomeščanje ${dateLabel} (${payload.reason})`,
                eventType: 'PREDAJA',
                synced: false,
              }))
            : [
                {
                  id: eventId,
                  timestamp: ts,
                  childId: '',
                  childName: payload.fromInstructor.groupName || payload.fromInstructor.fullName,
                  fromInstructor: payload.fromInstructor.fullName,
                  toInstructor: payload.toInstructor.fullName,
                  triggeredBy: activeUserRecord.fullName,
                  note: `Dnevno nadomeščanje ${dateLabel} (${payload.reason})`,
                  eventType: 'PREDAJA',
                  synced: false,
                },
              ];

        return {
          ...prev,
          assignments: nextAssignments,
          substitutions: [newSub, ...filteredSubs],
          history: [...auditEvents, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'swap_group_instructor',
        createdAt: ts,
        summarySl:
          payload.mode === 'SINGLE_DAY'
            ? `Nadomeščanje ${formatDateDDMM(payload.dateIso)}: ${payload.fromInstructor.fullName} → ${payload.toInstructor.fullName}`
            : `Menjava tečaja: ${payload.fromInstructor.fullName} → ${payload.toInstructor.fullName}`,
        summaryEn:
          payload.mode === 'SINGLE_DAY'
            ? `Cover ${formatDateDDMM(payload.dateIso)}: ${payload.fromInstructor.fullName} → ${payload.toInstructor.fullName}`
            : `Course swap: ${payload.fromInstructor.fullName} → ${payload.toInstructor.fullName}`,
        payload: {
          mode: payload.mode,
          fromInstructorId: payload.fromInstructor.id,
          toInstructorId: payload.toInstructor.id,
          projectId: payload.projectId,
          dateIso: payload.dateIso,
          reason: payload.reason,
          timestamp: ts,
        },
      }),
      payload.mode === 'SINGLE_DAY'
        ? lang === 'sl'
          ? `Nadomeščanje za ${formatDateDDMM(payload.dateIso)}: ${payload.toInstructor.fullName} prevzema skupino od ${payload.fromInstructor.fullName}.`
          : `Single-day cover on ${formatDateDDMM(payload.dateIso)}: ${payload.toInstructor.fullName} covers for ${payload.fromInstructor.fullName}.`
        : lang === 'sl'
          ? `Celotna skupina prenesena: ${payload.fromInstructor.fullName} → ${payload.toInstructor.fullName}.`
          : `Full course swapped: ${payload.fromInstructor.fullName} → ${payload.toInstructor.fullName}.`,
    );
  };

  const handleCancelSubstitution = (subId: string) => {
    if (!activeUserRecord) return;
    const sub = db.substitutions.find((s) => s.id === subId);
    if (!sub) return;

    enqueueAndSync(
      (prev, eventId, ts) => {
        let nextAssignments = [...prev.assignments];
        const proj = prev.projects.find((p) => p.id === sub.projectId);

        if (proj) {
          // Restore dateIso back to original instructor if conflict-free
          const conflicts = findInstructorLocationConflicts(
            sub.fromInstructorId,
            proj,
            [sub.dateIso],
            nextAssignments,
            prev.projects,
          );
          if (conflicts.length === 0) {
            const origAsg = nextAssignments.find(
              (a) => a.instructorId === sub.fromInstructorId && a.projectId === proj.id,
            );
            if (origAsg) {
              nextAssignments = nextAssignments.map((a) =>
                a.id === origAsg.id
                  ? { ...a, dates: [...new Set([...a.dates, sub.dateIso])].sort() }
                  : a,
              );
            } else {
              nextAssignments.push({
                id: `ASN-${sub.fromInstructorId}-${proj.id}`,
                instructorId: sub.fromInstructorId,
                projectId: proj.id,
                location: proj.location,
                dates: [sub.dateIso],
              });
            }
          }

          // Remove dateIso from covering instructor only if they don't have their own permanent children in that project on that day
          const coverHasOwnKids = prev.children.some(
            (c) =>
              c.currentInstructorId === sub.toInstructorId &&
              c.projectId === proj.id &&
              c.startDate <= sub.dateIso &&
              sub.dateIso <= c.endDate,
          );
          if (!coverHasOwnKids) {
            nextAssignments = nextAssignments
              .map((a) =>
                a.instructorId === sub.toInstructorId && a.projectId === proj.id
                  ? { ...a, dates: a.dates.filter((d) => d !== sub.dateIso) }
                  : a,
              )
              .filter((a) => a.dates.length > 0);
          }
        }

        const audit: AuditEvent = {
          id: eventId,
          timestamp: ts,
          childId: '',
          childName: sub.fromInstructorName,
          fromInstructor: sub.toInstructorName,
          toInstructor: sub.fromInstructorName,
          triggeredBy: activeUserRecord.fullName,
          note: `Preklicano dnevno nadomeščanje ${formatDateDDMM(sub.dateIso)} (${sub.reason})`,
          eventType: 'POSODOBITEV',
          synced: false,
        };

        return {
          ...prev,
          assignments: nextAssignments,
          substitutions: prev.substitutions.filter((s) => s.id !== subId),
          history: [audit, ...prev.history],
        };
      },
      (eventId, ts) => ({
        id: eventId,
        action: 'swap_group_instructor',
        createdAt: ts,
        summarySl: `Preklicano nadomeščanje ${formatDateDDMM(sub.dateIso)}: ${sub.fromInstructorName}`,
        summaryEn: `Reverted cover ${formatDateDDMM(sub.dateIso)}: ${sub.fromInstructorName}`,
        payload: { cancelSubId: subId, timestamp: ts },
      }),
      lang === 'sl'
        ? `Nadomeščanje za ${formatDateDDMM(sub.dateIso)} je preklicano.`
        : `Daily substitution for ${formatDateDDMM(sub.dateIso)} reverted.`,
    );
  };

  const handleSaveAndTestConfig = (next: SchoolConfig) => {
    setConfig(next);
    saveSchoolConfig(next);
    if (!isEffectivelyOnline) {
      const msg =
        lang === 'sl'
          ? 'Nastavitve shranjene. Za preizkus povezave izklopite offline način.'
          : 'Settings saved. Disable offline mode to test connection.';
      setSyncStatus({ tone: 'warning', message: msg, at: formatSlovenianTimestamp() });
      showToast(msg, 'offline');
      return;
    }
    void syncWithCloud(false, next);
  };

  const handleClearQueue = useCallback(() => {
    localMutationVersionRef.current += 1;
    lastAutoSyncKeyRef.current = '';
    setDb((prev) => ({ ...prev, queue: [] }));
    const msg =
      lang === 'sl'
        ? 'Lokalna čakalna vrsta je bila počiščena.'
        : 'Local sync queue has been cleared.';
    setSyncStatus({ tone: 'ok', message: msg, at: formatSlovenianTimestamp() });
    showToast(msg, 'ok');
  }, [lang, showToast]);

  const handleSaveLoginConnectionConfig = useCallback(
    async (nextConn: { gasWebAppUrl: string; appSecret: string }) => {
      const nextConfig: SchoolConfig = {
        ...config,
        gasWebAppUrl: nextConn.gasWebAppUrl.trim(),
        appSecret: nextConn.appSecret.trim(),
        productionMode: nextConn.gasWebAppUrl.trim() ? true : config.productionMode,
      };
      setConfig(nextConfig);
      saveSchoolConfig(nextConfig);

      if (!nextConfig.gasWebAppUrl) {
        return {
          ok: true,
          message:
            lang === 'sl'
              ? 'Povezava z Google Sheets je odstranjena (lokalni način).'
              : 'Google Sheets connection cleared (local mode).',
        };
      }

      if (!isEffectivelyOnline) {
        return {
          ok: true,
          message:
            lang === 'sl'
              ? 'Nastavitve so shranjene. Naprava je brez povezave — ko bo signal, kliknite Osveži uporabnike.'
              : 'Settings saved. Device is offline — tap Refresh users once back online.',
        };
      }

      const pullRes = await fetchFromGoogleSheets(nextConfig);
      if (pullRes.ok && pullRes.users && pullRes.children && pullRes.history) {
        const nowTs = formatSlovenianTimestamp();
        setDb((prev) => ({
          ...prev,
          users: pullRes.users!.length > 0 ? pullRes.users! : prev.users,
          children: pullRes.children!.length > 0 ? pullRes.children! : prev.children,
          history: pullRes.history!.length > 0 ? pullRes.history! : prev.history,
          projects:
            pullRes.projects && pullRes.projects.length > 0 ? pullRes.projects : prev.projects,
          assignments:
            pullRes.assignments && pullRes.assignments.length > 0
              ? pullRes.assignments
              : prev.assignments,
          lastSyncedAt: nowTs,
        }));
        const okMsg =
          lang === 'sl'
            ? `Povezano! Naloženih ${pullRes.users.length} uporabnikov. Zdaj se lahko prijavite.`
            : `Connected! Loaded ${pullRes.users.length} user(s). You can sign in now.`;
        setSyncStatus({ tone: 'ok', message: okMsg, at: nowTs });
        return { ok: true, message: okMsg };
      }

      return {
        ok: false,
        message:
          pullRes.error ||
          (lang === 'sl'
            ? 'Povezava ni uspela. Preverite URL (/exec) in APP_SECRET.'
            : 'Connection failed. Check your /exec URL and APP_SECRET.'),
      };
    },
    [config, isEffectivelyOnline, lang],
  );

  const handleInitSheetTabs = async (next: SchoolConfig) => {
    setConfig(next);
    saveSchoolConfig(next);
    if (!isEffectivelyOnline) {
      const msg =
        lang === 'sl'
          ? 'Naprava je brez povezave. Izklopite offline način za ustvarjanje zavihkov.'
          : 'Device is offline. Go online to initialize sheet tabs.';
      setSyncStatus({ tone: 'error', message: msg, at: formatSlovenianTimestamp() });
      showToast(msg, 'error');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await initGoogleSheetsTabs(next);
      const nowTs = formatSlovenianTimestamp();
      if (res.ok) {
        const msg =
          res.message ||
          (lang === 'sl'
            ? 'Vsi 4 zavihki Google Preglednice so pripravljeni.'
            : 'All 4 Google Sheet tabs are initialized.');
        setSyncStatus({ tone: 'ok', message: msg, at: nowTs });
        showToast(msg, 'ok');
      } else {
        const errMsg =
          res.error || (lang === 'sl' ? 'Inicializacija ni uspela.' : 'Initialization failed.');
        setSyncStatus({ tone: 'error', message: errMsg, at: nowTs });
        showToast(errMsg, 'error');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleBulkCheckIn = useCallback(
    (targets: ChildRecord[]) => {
      if (!activeUserRecord || targets.length === 0) return;
      enqueueAndSync(
        (prev, eventId, ts) => {
          const targetIds = new Set(targets.map((c) => c.id));
          const events: AuditEvent[] = targets.map((c, idx) => ({
            id: idx === 0 ? eventId : `${eventId}_bi_${idx}`,
            timestamp: ts,
            childId: c.id,
            childName: c.fullName,
            fromInstructor: 'Starši',
            toInstructor: c.currentInstructorName || activeUserRecord.fullName,
            triggeredBy: activeUserRecord.fullName,
            note: 'Skupinski jutranji prevzem (Vodja)',
            eventType: 'PREVZEM',
            synced: false,
          }));
          return {
            ...prev,
            children: prev.children.map((c) =>
              targetIds.has(c.id)
                ? { ...c, status: 'Na snegu', checkInTime: ts, checkOutTime: '', lastUpdated: ts }
                : c,
            ),
            history: [...events, ...prev.history],
          };
        },
        (eventId, ts) => ({
          id: eventId,
          action: 'checkin',
          createdAt: ts,
          summarySl: `Skupinski prevzem (${targets.length} otrok)`,
          summaryEn: `Bulk check-in (${targets.length} students)`,
          payload: { childIds: targets.map((c) => c.id), triggeredBy: activeUserRecord.fullName, timestamp: ts },
        }),
        lang === 'sl'
          ? `Skupinski prevzem opravljen za ${targets.length} otrok.`
          : `Checked in ${targets.length} students.`,
      );
    },
    [activeUserRecord, enqueueAndSync, lang],
  );

  const executeBulkCheckOut = useCallback(
    (targets: ChildRecord[]) => {
      if (!activeUserRecord || targets.length === 0) return;
      enqueueAndSync(
        (prev, eventId, ts) => {
          const targetIds = new Set(targets.map((c) => c.id));
          const events: AuditEvent[] = targets.map((c, idx) => ({
            id: idx === 0 ? eventId : `${eventId}_bo_${idx}`,
            timestamp: ts,
            childId: c.id,
            childName: c.fullName,
            fromInstructor: c.currentInstructorName || activeUserRecord.fullName,
            toInstructor: 'Starši',
            triggeredBy: activeUserRecord.fullName,
            note: 'Zaključek dneva — skupinska oddaja staršem (Vodja)',
            eventType: 'ODDAJA',
            synced: false,
          }));
          return {
            ...prev,
            children: prev.children.map((c) =>
              targetIds.has(c.id)
                ? { ...c, status: 'Predan staršem', checkOutTime: ts, lastUpdated: ts }
                : c,
            ),
            history: [...events, ...prev.history],
          };
        },
        (eventId, ts) => ({
          id: eventId,
          action: 'checkout',
          createdAt: ts,
          summarySl: `Zaključek dneva — oddaja (${targets.length} otrok)`,
          summaryEn: `Bulk check-out (${targets.length} students)`,
          payload: { childIds: targets.map((c) => c.id), triggeredBy: activeUserRecord.fullName, timestamp: ts },
        }),
        lang === 'sl'
          ? `Zaključek dneva: ${targets.length} otrok označenih kot predani staršem.`
          : `End of day: ${targets.length} students checked out to parents.`,
      );
    },
    [activeUserRecord, enqueueAndSync, lang],
  );

  // Always show a confirmation modal before executing End-of-Day Bulk Checkout
  const handleBulkCheckOut = useCallback((targets: ChildRecord[]) => {
    if (targets.length === 0) return;
    setBulkCheckoutTargets(targets);
  }, []);

  const handleQuickTogglePaidTransfer = useCallback(
    (child: ChildRecord) => {
      if (!activeUserRecord) return;
      const nextPaid = !child.paid;
      enqueueAndSync(
        (prev, eventId, ts) => {
          const audit: AuditEvent = {
            id: eventId,
            timestamp: ts,
            childId: child.id,
            childName: child.fullName,
            fromInstructor: 'Starši',
            toInstructor: activeUserRecord.fullName,
            triggeredBy: activeUserRecord.fullName,
            note: nextPaid
              ? `Plačilo potrjeno (Nakazilo): ${child.priceEur} €`
              : 'Status plačila spremenjen v Neplačano',
            eventType: 'PLACILO',
            synced: false,
          };
          return {
            ...prev,
            children: prev.children.map((c) =>
              c.id === child.id
                ? {
                    ...c,
                    paid: nextPaid,
                    paymentMethod: nextPaid ? 'NAKAZILO' : 'NEPLACANO',
                    paidAt: nextPaid ? ts : '',
                    lastUpdated: ts,
                  }
                : c,
            ),
            history: [audit, ...prev.history],
          };
        },
        (eventId, ts) => ({
          id: eventId,
          action: 'update_schedule',
          createdAt: ts,
          summarySl: nextPaid
            ? `Plačano (Nakazilo): ${child.fullName}`
            : `Neplačano: ${child.fullName}`,
          summaryEn: nextPaid
            ? `Paid (Transfer): ${child.fullName}`
            : `Unpaid: ${child.fullName}`,
          payload: {
            childId: child.id,
            paid: nextPaid,
            paymentMethod: nextPaid ? 'NAKAZILO' : 'NEPLACANO',
            paidAt: nextPaid ? ts : '',
            triggeredBy: activeUserRecord.fullName,
            timestamp: ts,
          },
        }),
        nextPaid
          ? lang === 'sl'
            ? `Plačilo (nakazilo) za ${child.fullName} potrjeno.`
            : `Transfer payment confirmed for ${child.fullName}.`
          : lang === 'sl'
            ? `${child.fullName} označen/a kot neplačano.`
            : `${child.fullName} marked unpaid.`,
      );
    },
    [activeUserRecord, enqueueAndSync, lang],
  );

  const handleQuickToggleSkiPass = useCallback(
    (child: ChildRecord) => {
      const nextPass = !child.hasSkiPass;
      enqueueAndSync(
        (prev, _eventId, ts) => ({
          ...prev,
          children: prev.children.map((c) =>
            c.id === child.id ? { ...c, hasSkiPass: nextPass, lastUpdated: ts } : c,
          ),
        }),
        (eventId, ts) => ({
          id: eventId,
          action: 'update_schedule',
          createdAt: ts,
          summarySl: `Smučarska karta (${nextPass ? 'DA' : 'NE'}): ${child.fullName}`,
          summaryEn: `Ski pass (${nextPass ? 'YES' : 'NO'}): ${child.fullName}`,
          payload: { childId: child.id, hasSkiPass: nextPass, timestamp: ts },
        }),
        nextPass
          ? lang === 'sl'
            ? `Smučarska karta urejena za ${child.fullName}.`
            : `Ski pass confirmed for ${child.fullName}.`
          : lang === 'sl'
            ? `${child.fullName} označen/a brez smučarske karte.`
            : `${child.fullName} marked missing ski pass.`,
      );
    },
    [enqueueAndSync, lang],
  );

  const handleQuickToggleRental = useCallback(
    (child: ChildRecord) => {
      const nextRental = !child.rentalEquipment;
      enqueueAndSync(
        (prev, _eventId, ts) => ({
          ...prev,
          children: prev.children.map((c) =>
            c.id === child.id ? { ...c, rentalEquipment: nextRental, lastUpdated: ts } : c,
          ),
        }),
        (eventId, ts) => ({
          id: eventId,
          action: 'update_progress',
          createdAt: ts,
          summarySl: `Izposoja opreme (${nextRental ? 'DA' : 'NE'}): ${child.fullName}`,
          summaryEn: `Rental equipment (${nextRental ? 'YES' : 'NO'}): ${child.fullName}`,
          payload: { childId: child.id, rentalEquipment: nextRental, timestamp: ts },
        }),
        nextRental
          ? lang === 'sl'
            ? `${child.fullName}: označena izposoja opreme.`
            : `${child.fullName}: marked as rental gear.`
          : lang === 'sl'
            ? `${child.fullName}: označena lastna oprema.`
            : `${child.fullName}: marked as own gear.`,
      );
    },
    [enqueueAndSync, lang],
  );

  const handleExportAllRosterCsv = useCallback(() => {
    const projectMap = new Map(db.projects.map((p) => [p.id, p]));
    const headers = [
      'ID', 'Ime_Priimek', 'Datum_Rojstva', 'Starost', 'Projekt', 'Lokacija', 'Skupina', 'Ucitelj',
      'Proga', 'Status', 'Zacetek_Datum', 'Konec_Datum', 'Termin', 'Ura_Od', 'Ura_Do',
      'Placano', 'Smucarska_Karta', 'Izposoja', 'SOS_Opomba', 'Sedeznica',
      'Stopnja', 'Stars', 'Telefon_Starsa',
    ];
    const escape = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = db.children.map((c) => {
      const p = projectMap.get(c.projectId);
      return [
        c.id, c.fullName, formatBirthDate(c.birthDate), c.age,
        p?.name || '', p?.location || '', c.groupName, c.currentInstructorName || 'Nerazporejeno',
        c.slopeLocation, c.status, formatDateDDMM(c.startDate), formatDateDDMM(c.endDate),
        c.scheduleSlot, c.startTime, c.endTime, c.paid ? 'DA' : 'NE', c.hasSkiPass ? 'DA' : 'NE',
        c.rentalEquipment ? 'DA' : 'NE', c.medicalNote, c.chairliftEscort ? 'DA' : 'NE',
        c.skillLevel, c.parentName, c.parentPhone,
      ];
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StefSola_Vsi_Otroci_${formatDateDDMM(getTodayIsoDate())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [db.children, db.projects]);

  const jumpManager = useCallback((patch: Omit<ManagerExternalNavigation, 'nonce'>) => {
    setActiveSection('manager');
    setManagerExtNav({ nonce: Date.now(), ...patch });
  }, []);

  const isManager = activeUserRecord?.role === 'MANAGER';

  // Keyboard shortcut Ctrl+K / Cmd+K for Manager Shortcuts Menu
  useEffect(() => {
    if (!isManager) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowShortcutsModal((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isManager]);

  const managerAlerts = useMemo(
    () =>
      buildManagerAlerts({
        childrenList: db.children,
        users: db.users,
        projects: db.projects,
        assignments: db.assignments,
        history: db.history,
        queue: db.queue,
        lang,
        actions: {
          onJumpLiveOnSnow: () => jumpManager({ tab: 'roster', scopeMode: 'live' }),
          onBulkCheckOutAll: handleBulkCheckOut,
          onJumpUnassigned: () =>
            jumpManager({ tab: 'roster', scopeMode: 'project', quickFilter: 'UNASSIGNED' }),
          onJumpPayments: () =>
            jumpManager({ tab: 'operations', operationsSubTab: 'payments' }),
          onJumpPasses: () =>
            jumpManager({ tab: 'operations', operationsSubTab: 'passes' }),
          onJumpSafety: () =>
            jumpManager({ tab: 'operations', operationsSubTab: 'safety' }),
          onOpenProjectManager: () => setProjectManagerInitialId('ALL'),
          onSyncNow: () => syncWithCloud(false),
          onOpenHistory: () => setActiveSection('history'),
        },
      }),
    [db, lang, jumpManager, handleBulkCheckOut, syncWithCloud],
  );

  const activeAlertCount = useMemo(
    () => managerAlerts.filter((a) => !dismissedAlertIds.includes(a.id)).length,
    [managerAlerts, dismissedAlertIds],
  );

  const todayIso = getTodayIsoDate();
  const onSnowAll = useMemo(
    () => db.children.filter((c) => c.status === 'Na snegu'),
    [db.children],
  );
  const scheduledTodayReady = useMemo(
    () =>
      db.children.filter(
        (c) =>
          c.status === 'Prijavljen' &&
          Boolean(c.currentInstructorId) &&
          c.startDate <= todayIso &&
          todayIso <= c.endDate,
      ),
    [db.children, todayIso],
  );
  const totalUnpaidCount = useMemo(
    () => db.children.filter((c) => !c.paid).length,
    [db.children],
  );

  const managerShortcutActions: ManagerShortcutActions = useMemo(
    () => ({
      onAddChild: () => setShowAddChildModal(true),
      onImportSheets: () => setShowImportModal(true),
      onOpenProjects: () => setProjectManagerInitialId('ALL'),
      onAddInstructor: () => setShowAddInstructorModal(true),
      onOpenGroupSwap: () => setGroupSwapContext({ dateIso: todayIso }),
      onOpenCoverage: () => jumpManager({ tab: 'coverage' }),
      onOpenEquipmentPayments: (focus) =>
        jumpManager({ tab: 'operations', operationsSubTab: focus || 'payments' }),
      onOpenCalendar: () => setActiveSection('calendar'),
      onOpenReports: () => setActiveSection('payroll'),
      onOpenHistory: () => setActiveSection('history'),
      onOpenSheetsHub: () => setActiveSection('sheets'),
      onOpenTeamContacts: () => setShowTeamModal(true),
      onOpenNotifications: () => setShowNotificationsModal(true),
      onOpenSos: () => setShowSosModal(true),
      onBulkCheckInScheduled: () => handleBulkCheckIn(scheduledTodayReady),
      onBulkCheckOutOnSnow: () => handleBulkCheckOut(onSnowAll),
      onExportCsv: handleExportAllRosterCsv,
    }),
    [
      jumpManager,
      handleBulkCheckIn,
      handleBulkCheckOut,
      handleExportAllRosterCsv,
      scheduledTodayReady,
      onSnowAll,
    ],
  );

  if (!activeUserRecord) {
    return (
      <LoginScreen
        users={db.users}
        config={config}
        isDemoMode={isDemoMode}
        isOnline={isEffectivelyOnline}
        isSyncing={isSyncing}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'sl' ? 'en' : 'sl'))}
        onLogin={handleLogin}
        onSyncUsers={() => syncWithCloud(false)}
        onSaveConnectionConfig={handleSaveLoginConnectionConfig}
        onCloudAuthenticate={handleCloudAuthenticate}
        onEnterDemoMode={() => handleEnterDemoMode(true)}
        onExitDemoMode={handleExitDemoMode}
      />
    );
  }

  const navItems: {
    id: ActiveSection;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = isManager
    ? [
        {
          id: 'manager',
          label: t.officeOverview,
          mobileLabel: lang === 'sl' ? 'Pregled' : 'Overview',
          icon: LayoutDashboard,
        },
        {
          id: 'calendar',
          label: lang === 'sl' ? 'Koledar' : 'Calendar',
          mobileLabel: lang === 'sl' ? 'Koledar' : 'Calendar',
          icon: Calendar,
        },
        {
          id: 'payroll',
          label: lang === 'sl' ? 'Poročila' : 'Reports',
          mobileLabel: lang === 'sl' ? 'Poročila' : 'Reports',
          icon: Calculator,
        },
        {
          id: 'history',
          label: t.auditHistory,
          mobileLabel: lang === 'sl' ? 'Dnevnik' : 'History',
          icon: History,
        },
        {
          id: 'sheets',
          label: t.sheetsAndApk,
          mobileLabel: 'Sheets',
          icon: Database,
        },
      ]
    : [
        {
          id: 'field',
          label: t.myGroup,
          mobileLabel: lang === 'sl' ? 'Skupina' : 'Group',
          icon: Users,
        },
        {
          id: 'calendar',
          label: lang === 'sl' ? 'Koledar' : 'Calendar',
          mobileLabel: lang === 'sl' ? 'Koledar' : 'Calendar',
          icon: Calendar,
        },
        {
          id: 'history',
          label: t.auditHistory,
          mobileLabel: lang === 'sl' ? 'Dnevnik' : 'History',
          icon: History,
        },
      ];

  const activeDetailChild = detailTargetId
    ? db.children.find((c) => c.id === detailTargetId) || null
    : null;

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F4F7FA] text-[#0B1B2B] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 bg-[#0B1B2B] text-white shrink-0 sticky top-0 h-screen max-h-screen overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#EA580C] flex items-center justify-center shrink-0">
              <Mountain className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-extrabold font-display tracking-tight whitespace-nowrap truncate">
              {t.appName}
            </span>
          </div>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full min-h-[40px] px-3 rounded-xl text-sm font-bold flex items-center gap-2.5 transition whitespace-nowrap ${
                  active
                    ? 'bg-[#EA580C] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-white/10 space-y-1.5 shrink-0">
          {isManager && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setShowShortcutsModal(true)}
                className="min-h-[34px] px-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 text-[#FDBA74] shrink-0" />
                <span>{lang === 'sl' ? 'Bližnjice' : 'Shortcuts'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNotificationsModal(true)}
                className="min-h-[34px] px-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5 text-[#FDBA74] shrink-0" />
                <span>
                  {lang === 'sl' ? 'Obvestila' : 'Alerts'}
                  {activeAlertCount > 0 ? ` (${activeAlertCount})` : ''}
                </span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => (isDemoMode ? handleExitDemoMode() : handleEnterDemoMode(true))}
            className={`w-full min-h-[34px] px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 transition ${
              isDemoMode
                ? 'bg-violet-500 hover:bg-violet-600 text-white'
                : 'bg-white/10 hover:bg-white/15 text-violet-200 border border-white/10'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isDemoMode
                ? lang === 'sl'
                  ? 'Zapusti Demo način'
                  : 'Exit Demo Mode'
                : lang === 'sl'
                  ? 'Demo način (test)'
                  : 'Demo Mode (Test)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowSosModal(true)}
            className="w-full min-h-[36px] px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition"
          >
            <Siren className="w-4 h-4 shrink-0" />
            <span>{t.sosTitle}</span>
          </button>

          <div className="rounded-xl bg-white/8 border border-white/10 px-2.5 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {activeUserRecord.fullName}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {isManager ? t.roleManager : t.roleInstructor}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title={t.logout}
              className="min-h-[34px] px-2.5 rounded-lg bg-red-500/20 hover:bg-red-600 border border-red-400/30 text-[11px] font-extrabold text-red-100 hover:text-white inline-flex items-center gap-1.5 transition shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{t.logout}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Non-Overflowing Top Bar (Zero horizontal overflow on 375px + clear Logout on Mobile & Desktop) */}
        <header className="sticky top-0 z-30 min-h-12 lg:min-h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-4 lg:px-6 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="lg:hidden w-7 h-7 rounded-lg bg-[#EA580C] flex items-center justify-center shrink-0">
              <Mountain className="w-4 h-4 text-white" />
            </div>
            <span className="lg:hidden font-display font-extrabold text-sm sm:text-base text-[#0B1B2B] whitespace-nowrap shrink-0">
              {t.appName}
            </span>
            <div className="hidden lg:flex items-center gap-2 min-w-0">
              <span className="text-sm font-extrabold text-[#0B1B2B] truncate">
                {activeUserRecord.fullName}
              </span>
              <span className="text-xs font-bold text-slate-500 truncate hidden xl:inline">
                · {isManager ? t.roleManager : t.roleInstructor}
              </span>
            </div>
          </div>

          {/* Mobile Compact Header Controls (< 640px): Connection indicator + Logout + Overflow Menu */}
          <div className="flex sm:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSimulateOffline((v) => !v)}
              aria-label={isEffectivelyOnline ? t.simulateOffline : t.goOnline}
              title={isEffectivelyOnline ? t.simulateOffline : t.goOnline}
              className={`min-h-[38px] min-w-[38px] px-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 transition whitespace-nowrap ${
                isEffectivelyOnline
                  ? 'bg-slate-50 border-slate-200 text-slate-700'
                  : 'bg-amber-100 border-amber-400 text-amber-950'
              }`}
            >
              {isEffectivelyOnline ? (
                <Wifi className="w-4 h-4 text-[#15803D] shrink-0" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-800 shrink-0" />
              )}
              {db.queue.length > 0 && (
                <span className="font-mono tabular-nums font-extrabold text-[#EA580C]">
                  {db.queue.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label={t.logout}
              title={t.logout}
              className="min-h-[38px] px-2.5 rounded-xl border border-red-200 bg-red-50 text-xs font-extrabold text-red-700 hover:bg-red-600 hover:border-red-600 hover:text-white inline-flex items-center justify-center gap-1 transition whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>{t.logout}</span>
            </button>

            <div className="relative" ref={mobileMenuRef}>
              <button
                type="button"
                onClick={() => setShowMobileMenu((v) => !v)}
                aria-expanded={showMobileMenu}
                aria-label={lang === 'sl' ? 'Več možnosti' : 'More options'}
                title={lang === 'sl' ? 'Več možnosti' : 'More options'}
                className="relative min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white text-[#0B1B2B] inline-flex items-center justify-center hover:bg-slate-50 transition"
              >
                <MoreVertical className="w-4 h-4 shrink-0" />
                {isManager && activeAlertCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EA580C]"
                  />
                )}
              </button>

              {showMobileMenu && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-50">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <div className="text-xs font-extrabold text-[#0B1B2B] truncate">
                      {activeUserRecord.fullName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isManager ? t.roleManager : t.roleInstructor}
                    </div>
                  </div>

                  {isManager && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileMenu(false);
                          setShowNotificationsModal(true);
                        }}
                        className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#0B1B2B] hover:bg-slate-50 flex items-center justify-between gap-2"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Bell className={`w-4 h-4 ${activeAlertCount > 0 ? 'text-[#EA580C]' : 'text-slate-500'}`} />
                          <span>{lang === 'sl' ? 'Obvestila' : 'Alerts'}</span>
                        </span>
                        {activeAlertCount > 0 && (
                          <span className="font-mono font-extrabold text-[#EA580C]">
                            ({activeAlertCount})
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileMenu(false);
                          setShowShortcutsModal(true);
                        }}
                        className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#0B1B2B] hover:bg-slate-50 flex items-center gap-2"
                      >
                        <Zap className="w-4 h-4 text-[#EA580C]" />
                        <span>{lang === 'sl' ? 'Bližnjice' : 'Shortcuts'}</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={!isEffectivelyOnline || isSyncing}
                    onClick={() => {
                      setShowMobileMenu(false);
                      void syncWithCloud(false);
                    }}
                    className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#0B1B2B] hover:bg-slate-50 disabled:opacity-40 flex items-center gap-2"
                  >
                    <RefreshCw className={`w-4 h-4 text-slate-600 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? t.syncing : t.syncNow}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLang((l) => (l === 'sl' ? 'en' : 'sl'));
                      setShowMobileMenu(false);
                    }}
                    className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-[#0B1B2B] hover:bg-slate-50 flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Globe className="w-4 h-4 text-slate-500" />
                      <span>{lang === 'sl' ? 'Jezik vmesnika' : 'Language'}</span>
                    </span>
                    <span className="font-mono font-extrabold text-[#EA580C]">
                      {lang === 'sl' ? 'SL → EN' : 'EN → SL'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileMenu(false);
                      if (isDemoMode) {
                        handleExitDemoMode();
                      } else {
                        handleEnterDemoMode(true);
                      }
                    }}
                    className="w-full min-h-[42px] px-3.5 text-left text-xs font-bold text-violet-800 hover:bg-violet-50 flex items-center gap-2"
                  >
                    <FlaskConical className="w-4 h-4 text-violet-600" />
                    <span>
                      {isDemoMode
                        ? lang === 'sl'
                          ? 'Zapusti Demo način'
                          : 'Exit Demo Mode'
                        : lang === 'sl'
                          ? 'Vklopi Demo način'
                          : 'Enter Demo Mode'}
                    </span>
                  </button>

                  <PWAInstallButton lang={lang} variant="menu" />

                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileMenu(false);
                      handleLogout();
                    }}
                    className="w-full min-h-[42px] px-3.5 text-left text-xs font-extrabold text-red-700 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.logout}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Tablet & Desktop Header Controls (>= 640px) */}
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            {isManager && (
              <>
                <button
                  type="button"
                  onClick={() => setShowShortcutsModal(true)}
                  aria-label={lang === 'sl' ? 'Bližnjice' : 'Shortcuts'}
                  title={lang === 'sl' ? 'Bližnjice' : 'Shortcuts'}
                  className="min-h-[36px] px-2 rounded-xl bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-extrabold inline-flex items-center gap-1 hover:bg-orange-100 whitespace-nowrap"
                >
                  <Zap className="w-4 h-4 shrink-0" />
                  <span className="hidden 2xl:inline">
                    {lang === 'sl' ? 'Bližnjice' : 'Shortcuts'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotificationsModal(true)}
                  aria-label={lang === 'sl' ? 'Obvestila' : 'Alerts'}
                  title={lang === 'sl' ? 'Obvestila' : 'Alerts'}
                  className={`min-h-[36px] px-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap transition ${
                    activeAlertCount > 0
                      ? 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bell className={`w-4 h-4 shrink-0 ${activeAlertCount > 0 ? 'text-[#EA580C]' : 'text-slate-500'}`} />
                  {activeAlertCount > 0 && (
                    <span className="font-mono tabular-nums text-[#EA580C]">
                      {activeAlertCount}
                    </span>
                  )}
                </button>
              </>
            )}

            <PWAInstallButton lang={lang} variant="subtle" />

            {/* Demo Mode Quick Launcher (Hidden when Demo banner with Exit button is already active to avoid duplicates) */}
            {!isDemoMode && (
              <button
                type="button"
                onClick={() => handleEnterDemoMode(true)}
                aria-label={
                  lang === 'sl'
                    ? 'Preizkusi aplikacijo z namišljenimi demo podatki'
                    : 'Test the app with mock demo data'
                }
                title={
                  lang === 'sl'
                    ? 'Preizkusi aplikacijo z namišljenimi demo podatki'
                    : 'Test the app with mock demo data'
                }
                className="min-h-[36px] px-2.5 rounded-xl border bg-violet-50 border-violet-200 text-violet-800 hover:bg-violet-100 text-xs font-extrabold inline-flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                <span>Demo</span>
              </button>
            )}

            {/* Offline Simulator / Connectivity Toggle */}
            <button
              type="button"
              onClick={() => setSimulateOffline((v) => !v)}
              aria-label={isEffectivelyOnline ? t.simulateOffline : t.goOnline}
              title={isEffectivelyOnline ? t.simulateOffline : t.goOnline}
              className={`min-h-[36px] px-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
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
              <span className="hidden 2xl:inline">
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
              title={t.syncNow}
              className="min-h-[36px] px-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-[#0B1B2B] inline-flex items-center gap-1.5 hover:bg-slate-200/70 disabled:opacity-40 whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden xl:inline">{isSyncing ? t.syncing : t.syncNow}</span>
            </button>

            {/* SL / EN Language Switch */}
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'sl' ? 'en' : 'sl'))}
              aria-label={lang === 'sl' ? 'Preklopi jezik v angleščino' : 'Switch language to Slovenian'}
              title={lang === 'sl' ? 'Preklopi jezik (SL / EN)' : 'Switch language (SL / EN)'}
              className="min-h-[36px] px-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-[#0B1B2B] inline-flex items-center gap-1 hover:bg-slate-50 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{lang.toUpperCase()}</span>
            </button>

            {/* Always-Visible High-Contrast Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              aria-label={t.logout}
              title={t.logout}
              className="min-h-[36px] px-3 rounded-xl border border-red-200 bg-red-50 text-xs font-extrabold text-red-700 hover:bg-red-600 hover:border-red-600 hover:text-white inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>{t.logout}</span>
            </button>
          </div>
        </header>

        {/* Active Demo Mode Banner (Single compact bar on mobile, full description on sm+) */}
        {isDemoMode && (
          <div className="bg-violet-700 text-white px-3 sm:px-4 lg:px-8 py-1.5 sm:py-2 text-xs font-bold flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0">
              <FlaskConical className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-violet-200" />
              <span className="sm:hidden truncate">
                {lang === 'sl' ? 'DEMO NAČIN (testni podatki)' : 'DEMO MODE (mock data)'}
              </span>
              <span className="hidden sm:inline">
                {lang === 'sl'
                  ? 'DEMO NAČIN — testirate z namišljenimi podatki. Vaši pravi podatki in Google Sheets so varno zaščiteni.'
                  : 'DEMO MODE — testing with mock data. Your real database and Google Sheets are safely isolated.'}
              </span>
            </span>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetDemoData}
                aria-label={lang === 'sl' ? 'Ponastavi demo podatke' : 'Reset Demo data'}
                title={lang === 'sl' ? 'Ponastavi demo podatke' : 'Reset Demo data'}
                className="px-2 sm:px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {lang === 'sl' ? 'Ponastavi demo' : 'Reset Demo'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleExitDemoMode}
                className="px-2.5 py-1 rounded-lg bg-white text-violet-900 hover:bg-violet-50 text-[11px] font-extrabold transition whitespace-nowrap"
              >
                {lang === 'sl' ? 'Zapusti Demo' : 'Exit Demo'}
              </button>
            </div>
          </div>
        )}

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
              users={db.users}
              childrenList={db.children}
              projects={db.projects}
              assignments={db.assignments}
              substitutions={db.substitutions}
              lang={lang}
              onChangeSlope={handleChangeSlope}
              onChangeGroupLevel={handleChangeGroupLevel}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onOpenHandover={(children) => setHandoverTargets(children)}
              onOpenAcceptChild={() => setShowAcceptChildModal(true)}
              onQuickSwitchGroup={handleQuickSwitchGroup}
              onQuickSetLevel={handleQuickSetChildLevel}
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
              projects={db.projects}
              assignments={db.assignments}
              substitutions={db.substitutions}
              alertCount={activeAlertCount}
              externalNav={managerExtNav}
              lang={lang}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onBulkCheckIn={handleBulkCheckIn}
              onBulkCheckOut={handleBulkCheckOut}
              onOpenHandover={(children) => setHandoverTargets(children)}
              onOpenProgress={(child) => setProgressTarget(child)}
              onOpenSchedule={(child) => setScheduleTarget(child)}
              onOpenChildDetail={(child) => setDetailTargetId(child.id)}
              onOpenCashPayment={(child) => setCashPaymentTarget(child)}
              onQuickTogglePaidTransfer={handleQuickTogglePaidTransfer}
              onQuickToggleSkiPass={handleQuickToggleSkiPass}
              onQuickToggleRental={handleQuickToggleRental}
              onOpenAddChild={() => setShowAddChildModal(true)}
              onOpenImportChildren={() => setShowImportModal(true)}
              onOpenAddInstructor={() => setShowAddInstructorModal(true)}
              onOpenGroupSwap={(instructor, opts) =>
                setGroupSwapContext({
                  instructor,
                  dateIso: opts?.dateIso,
                  projectId: opts?.projectId,
                })
              }
              onOpenRemoveInstructor={(instructor) => setRemoveInstructorTarget(instructor)}
              onCancelSubstitution={handleCancelSubstitution}
              onOpenProjectManager={(pid) => setProjectManagerInitialId(pid || 'ALL')}
              onOpenShortcuts={() => setShowShortcutsModal(true)}
              onOpenNotifications={() => setShowNotificationsModal(true)}
              onQuickSetLevel={handleQuickSetChildLevel}
            />
          )}

          {activeSection === 'calendar' && (
            <CalendarView
              childrenList={
                isManager
                  ? db.children
                  : db.children.filter(
                      (c) =>
                        c.currentInstructorId === activeUserRecord.id ||
                        db.substitutions.some(
                          (s) =>
                            s.toInstructorId === activeUserRecord.id &&
                            s.fromInstructorId === c.currentInstructorId &&
                            (s.projectId === 'ALL' || s.projectId === c.projectId),
                        ),
                    )
              }
              projects={db.projects}
              users={db.users}
              substitutions={db.substitutions}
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
              projects={db.projects}
              assignments={db.assignments}
              substitutions={db.substitutions}
              history={db.history}
              lang={lang}
              onUpdateHourlyRate={handleUpdateHourlyRate}
              onOpenChildDetail={(child) => setDetailTargetId(child.id)}
            />
          )}

          {activeSection === 'history' && (
            <AuditHistoryView
              history={db.history}
              lang={lang}
              isDemoMode={isDemoMode}
              queueCount={db.queue.length}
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
              isDemoMode={isDemoMode}
              users={db.users}
              currentUserId={activeUserRecord.id}
              queue={db.queue}
              isSyncing={isSyncing}
              isEffectivelyOnline={isEffectivelyOnline}
              lastSyncedAt={db.lastSyncedAt}
              syncStatus={syncStatus}
              lang={lang}
              onSaveAndTestConfig={handleSaveAndTestConfig}
              onInitSheetTabs={handleInitSheetTabs}
              onSyncNow={() => syncWithCloud(false)}
              onClearQueue={handleClearQueue}
              onToggleProductionMode={handleToggleProductionMode}
              onOpenAddUser={(role) => {
                setAddUserDefaultRole(role);
                setShowAddInstructorModal(true);
              }}
              onToggleUserActive={handleToggleUserActive}
              onInitializeProduction={(payload) => void handleInitializeProduction(payload)}
              onPushAllUsersToSheets={() => void handlePushAllUsersToSheets()}
              onEnterDemoMode={() => handleEnterDemoMode(true)}
              onExitDemoMode={handleExitDemoMode}
              onResetDemoData={handleResetDemoData}
              onResetUserCredentials={handleResetUserCredentials}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (56px height, concise non-truncating labels at 375px) */}
      <nav
        aria-label={lang === 'sl' ? 'Mobilna navigacija' : 'Mobile navigation'}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className={`grid ${isManager ? 'grid-cols-6' : 'grid-cols-4'} h-14`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveSection(item.id)}
                className={`min-w-0 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] leading-tight font-bold transition ${
                  active ? 'text-[#EA580C]' : 'text-slate-600'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">{item.mobileLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowSosModal(true)}
            className="min-w-0 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] leading-tight font-extrabold text-red-600"
          >
            <Siren className="w-5 h-5 shrink-0" />
            <span className="whitespace-nowrap">SOS</span>
          </button>
        </div>
      </nav>

      {/* Toast Feedback (Elevated cleanly above mobile bottom navigation & safe area) */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 right-3 left-3 sm:left-auto sm:right-4 sm:max-w-md z-50 rounded-2xl px-4 py-3.5 text-sm font-bold shadow-xl border ${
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
          projects={db.projects}
          assignments={db.assignments}
          currentUser={activeUserRecord}
          lang={lang}
          onClose={() => setHandoverTargets(null)}
          onConfirm={handleConfirmHandover}
        />
      )}

      {showAcceptChildModal && (
        <AcceptChildModal
          currentUser={activeUserRecord}
          allChildren={db.children}
          projects={db.projects}
          assignments={db.assignments}
          lang={lang}
          onClose={() => setShowAcceptChildModal(false)}
          onConfirmAccept={handleAcceptChildren}
        />
      )}

      {bulkCheckoutTargets && (
        <BulkCheckoutConfirmModal
          targets={bulkCheckoutTargets}
          lang={lang}
          onClose={() => setBulkCheckoutTargets(null)}
          onConfirm={(targets) => {
            setBulkCheckoutTargets(null);
            executeBulkCheckOut(targets);
          }}
        />
      )}

      {projectManagerInitialId !== null && (
        <ProjectManagementModal
          projects={db.projects}
          assignments={db.assignments}
          instructors={db.users}
          childrenList={db.children}
          lang={lang}
          initialProjectId={projectManagerInitialId}
          onClose={() => setProjectManagerInitialId(null)}
          onCreateProject={handleCreateProject}
          onUpdateProject={handleUpdateProject}
          onDeleteProject={handleDeleteProject}
          onSaveInstructorProjectDates={handleSaveInstructorProjectDates}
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
          projects={db.projects}
          assignments={db.assignments}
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
          projects={db.projects}
          lang={lang}
          onClose={() => setShowImportModal(false)}
          onImport={handleImportChildren}
        />
      )}

      {activeDetailChild && (
        <ChildDetailModal
          child={activeDetailChild}
          project={db.projects.find((p) => p.id === activeDetailChild.projectId)}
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
          existingUsers={db.users}
          defaultRole={addUserDefaultRole}
          onClose={() => {
            setShowAddInstructorModal(false);
            setAddUserDefaultRole('UCITELJ');
          }}
          onSave={(u) => void handleAddInstructor(u)}
        />
      )}

      {groupSwapContext && isManager && (
        <GroupSwapModal
          initialInstructor={groupSwapContext.instructor}
          initialProjectId={groupSwapContext.projectId}
          initialDateIso={groupSwapContext.dateIso}
          todayIso={todayIso}
          instructors={db.users}
          childrenList={db.children}
          projects={db.projects}
          assignments={db.assignments}
          lang={lang}
          onClose={() => setGroupSwapContext(null)}
          onConfirmSwap={handleConfirmGroupSwap}
        />
      )}

      {removeInstructorTarget && isManager && (
        <RemoveInstructorModal
          instructor={removeInstructorTarget}
          instructors={db.users}
          childrenList={db.children}
          projects={db.projects}
          assignments={db.assignments}
          lang={lang}
          onClose={() => setRemoveInstructorTarget(null)}
          onConfirmRemove={handleRemoveInstructor}
        />
      )}

      {showShortcutsModal && isManager && (
        <ManagerShortcutsModal
          lang={lang}
          alertCount={activeAlertCount}
          unpaidCount={totalUnpaidCount}
          onSnowCount={onSnowAll.length}
          scheduledTodayCount={scheduledTodayReady.length}
          actions={managerShortcutActions}
          onClose={() => setShowShortcutsModal(false)}
        />
      )}

      {showNotificationsModal && isManager && (
        <ManagerNotificationsModal
          alerts={managerAlerts}
          dismissedIds={dismissedAlertIds}
          onSnowChildren={onSnowAll}
          lang={lang}
          onDismiss={(id) => setDismissedAlertIds((prev) => [...prev, id])}
          onResetDismissed={() => setDismissedAlertIds([])}
          onBulkCheckOutAll={handleBulkCheckOut}
          onClose={() => setShowNotificationsModal(false)}
        />
      )}
    </div>
  );
}
