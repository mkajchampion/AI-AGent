import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Bot,
  FlaskConical,
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  Sliders,
  Table2,
  Menu,
  X,
  LogIn,
  LogOut,
  Users,
  SearchCheck,
} from 'lucide-react';
import { PLAN_14, SYLLABUS_AREA_NAMES, TOPIC_DRILLS } from './data/accaData';
import { ADMIN_EMAIL, auth, googleProvider } from './firebase';
import {
  ensureAndLoadUserProfile,
  logStudyAttempt,
  saveUserProgress,
  subscribeRecentAttempts,
} from './services/progressStore';
import type {
  AiMarkResult,
  AreaStatsMap,
  NavTab,
  StudyAttemptRecord,
  StudyProgressState,
  SyllabusArea,
  SyllabusFilter,
} from './types/acca';
import {
  computeReadinessScore,
  createDefaultProgress,
  getAreaPercentage,
  normalizeProgress,
  stampAreasPracticed,
  SYLLABUS_AREAS,
  touchStudyStreak,
} from './utils/progressMetrics';
import {
  dispatchWeakAreaDesktopNotification,
  evaluateWeakAreas,
  getDesktopPermission,
  getUnnotifiedOverdueAreas,
  loadReminderPreferences,
  requestDesktopPermission,
  saveReminderPreferences,
  type DesktopPermissionState,
  type ReminderPreferences,
  type WeakAreaStatus,
} from './utils/weakAreaReminders';
import { TutorView } from './components/TutorView';
import { QuestionLabView } from './components/QuestionLabView';
import { DashboardView } from './components/DashboardView';
import { RevisionView } from './components/RevisionView';
import { MockExamView } from './components/MockExamView';
import { SandboxView } from './components/SandboxView';
import { FormulaeDrawer, FormulaeView } from './components/FormulaeView';
import { DiagnosticModal } from './components/DiagnosticModal';
import { CohortTrackerModal } from './components/CohortTrackerModal';
import {
  WeakAreaAlertsMenu,
  WeakAreaPersistentToast,
} from './components/WeakAreaReminderCenter';

const STORAGE_KEY = 'acca_ma_cmd_v6';
const GUEST_UID_KEY = 'acca_ma_guest_uid_v1';

function getOrCreateGuestUid(): string {
  try {
    const existing = localStorage.getItem(GUEST_UID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `guest-${crypto.randomUUID()}`
        : `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(GUEST_UID_KEY, generated);
    return generated;
  } catch {
    return `guest-${Date.now().toString(36)}`;
  }
}

function loadLocalProgress(): StudyProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('acca_ma_cmd_v5');
    if (!raw) return createDefaultProgress();
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return createDefaultProgress();
  }
}

function mergeAreaDeltas(base: AreaStatsMap, deltas: AreaStatsMap): AreaStatsMap {
  const next = { ...base };
  for (const area of SYLLABUS_AREAS) {
    next[area] = {
      right: Math.min(100000, base[area].right + deltas[area].right),
      total: Math.min(100000, base[area].total + deltas[area].total),
    };
  }
  return next;
}

function reconcileWeakAreas(
  existingWeak: SyllabusArea[],
  missedAreas: SyllabusArea[],
  areaStats: AreaStatsMap
): SyllabusArea[] {
  const merged = new Set<SyllabusArea>([...existingWeak, ...missedAreas]);
  for (const area of SYLLABUS_AREAS) {
    const pct = getAreaPercentage(areaStats, area);
    if (pct !== null && pct < 50) {
      merged.add(area);
    } else if (pct !== null && pct >= 50) {
      merged.delete(area);
    }
  }
  return Array.from(merged);
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; breadcrumb: string; icon: typeof Bot }> = [
  { id: 'tutor', label: 'AI Exam Tutor', breadcrumb: 'AI ACCA MA Exam Tutor', icon: Bot },
  {
    id: 'question_lab',
    label: 'Question Lab',
    breadcrumb: 'AI Question Lab (MCQs & MTQs)',
    icon: FlaskConical,
  },
  { id: 'dashboard', label: 'Dashboard & Plan', breadcrumb: 'Exam Readiness & Study Loop', icon: LayoutDashboard },
  { id: 'revision', label: 'Revision & Traps', breadcrumb: 'Revision Cards & Examiner Traps', icon: BookOpen },
  { id: 'mock', label: 'CBE Mock Exam', breadcrumb: 'Timed 50-Mark CBE Mock Exam', icon: ClipboardCheck },
  { id: 'sandbox', label: 'Sandbox Lab', breadcrumb: 'Interactive Sandbox Lab (9 Simulators)', icon: Sliders },
  { id: 'formulae', label: 'Official Tables', breadcrumb: 'Official 4-Page Formulae & Tables', icon: Table2 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('tutor');
  const [progress, setProgress] = useState<StudyProgressState>(loadLocalProgress);
  const [guestUid] = useState<string>(getOrCreateGuestUid);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [recentAttempts, setRecentAttempts] = useState<StudyAttemptRecord[]>([]);

  const [tutorArea, setTutorArea] = useState<SyllabusFilter>('ALL');
  const [pendingTutorAction, setPendingTutorAction] = useState<{
    type: 'kit' | 'weakness' | 'mark';
    area?: SyllabusArea;
    nonce: number;
  } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [formulaeOpen, setFormulaeOpen] = useState(false);
  const [diagnosticOpen, setDiagnosticOpen] = useState(false);
  const [cohortOpen, setCohortOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [reminderPrefs, setReminderPrefs] = useState<ReminderPreferences>(loadReminderPreferences);
  const [desktopPermission, setDesktopPermission] = useState<DesktopPermissionState>(
    getDesktopPermission
  );
  const [clockNowMs, setClockNowMs] = useState<number>(() => Date.now());
  const [previewAlertAreas, setPreviewAlertAreas] = useState<WeakAreaStatus[] | null>(null);

  const saveTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 2800);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  // Persist locally on every progress change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  // Firebase Auth listener + initial cloud profile sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setCloudLoaded(false);
        setRecentAttempts([]);
        return;
      }

      try {
        const loaded = await ensureAndLoadUserProfile(nextUser, loadLocalProgress());
        setProgress(loaded);
        setCloudLoaded(true);
      } catch (err) {
        console.error('Failed to load cloud profile:', err);
        setCloudLoaded(false);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to recent attempts only when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !user || !cloudLoaded) return;
    const unsub = subscribeRecentAttempts(user.uid, (items) => {
      setRecentAttempts(items);
    });
    return () => unsub();
  }, [authReady, user, cloudLoaded]);

  // Debounced Firestore profile sync when signed in
  useEffect(() => {
    if (!user || !cloudLoaded) return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      void saveUserProgress(user, progress).catch((err) => {
        console.error('Background progress sync error:', err);
      });
    }, 500);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [user, cloudLoaded, progress]);

  const handleSignIn = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email} — progress synced`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Sign-in was interrupted. Please allow popups and try again.');
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Signed out — local study mode active');
    } catch {
      showToast('Could not sign out right now.');
    }
  };

  const pushLocalOrCloudAttempt = useCallback(
    (
      attempt: {
        kind: StudyAttemptRecord['kind'];
        title: string;
        area: SyllabusFilter;
        earned: number;
        max: number;
        readinessAfter: number;
        trapMissed?: string;
      }
    ) => {
      const pct = Math.round((attempt.earned / Math.max(1, attempt.max)) * 100);
      if (user && cloudLoaded) {
        void logStudyAttempt(user, attempt).catch((err) => {
          console.error('Attempt log error:', err);
        });
      } else {
        setRecentAttempts((prev) => [
          {
            id: `local_${Date.now()}`,
            uid: 'local',
            kind: attempt.kind,
            title: attempt.title,
            area: attempt.area,
            earned: attempt.earned,
            max: attempt.max,
            pct,
            readinessAfter: attempt.readinessAfter,
            trapMissed: attempt.trapMissed || '',
            createdAtIso: new Date().toISOString(),
          },
          ...prev.slice(0, 14),
        ]);
      }
    },
    [user, cloudLoaded]
  );

  const handleTogglePlanDay = useCallback((day: number) => {
    const planItem = PLAN_14.find((p) => p.d === day);
    setProgress((prev) => {
      const markingDone = !prev.planDone.includes(day);
      const planDone = markingDone
        ? [...prev.planDone, day]
        : prev.planDone.filter((d) => d !== day);
      const nextBase: StudyProgressState = {
        ...prev,
        planDone,
        areaLastPracticed:
          markingDone && planItem
            ? stampAreasPracticed(prev.areaLastPracticed, [planItem.a])
            : prev.areaLastPracticed,
        loopSteps: { ...prev.loopSteps, plan: planDone.length > 0 || prev.loopSteps.plan },
      };
      const nextReadiness = computeReadinessScore(nextBase);
      return { ...nextBase, ...touchStudyStreak(prev, nextReadiness) };
    });
  }, []);

  const handleResetPlan = useCallback(() => {
    setProgress((prev) => ({ ...prev, planDone: [] }));
    showToast('14-Day Plan checklist reset');
  }, [showToast]);

  const handleUpdateExamDate = useCallback((isoDate: string) => {
    if (!isoDate) return;
    setProgress((prev) => ({ ...prev, examDate: isoDate.slice(0, 20) }));
    showToast('Target ACCA MA exam date updated');
  }, [showToast]);

  const handleMarkDrillDone = useCallback((drillId: string) => {
    const drillItem = TOPIC_DRILLS.find((d) => d.id === drillId);
    setProgress((prev) => {
      const alreadyDone = prev.drillsDone.includes(drillId);
      const nextAreaLastPracticed = drillItem
        ? stampAreasPracticed(prev.areaLastPracticed, [drillItem.area])
        : prev.areaLastPracticed;
      const nextBase: StudyProgressState = {
        ...prev,
        drillsDone: alreadyDone ? prev.drillsDone : [...prev.drillsDone, drillId],
        areaLastPracticed: nextAreaLastPracticed,
        loopSteps: { ...prev.loopSteps, practise: true },
      };
      const nextReadiness = computeReadinessScore(nextBase);
      return { ...nextBase, ...touchStudyStreak(prev, nextReadiness) };
    });
  }, []);

  const handleRecordQuizScore = useCallback(
    (
      earned: number,
      max: number,
      missedAreas: SyllabusArea[],
      areaDeltas: AreaStatsMap,
      title: string
    ) => {
      const testedAreas = SYLLABUS_AREAS.filter((a) => areaDeltas[a].total > 0);
      let computedNextReadiness = 0;
      setProgress((prev) => {
        const areaStats = mergeAreaDeltas(prev.areaStats, areaDeltas);
        const nextBase: StudyProgressState = {
          ...prev,
          sessionRight: prev.sessionRight + earned,
          sessionTotal: prev.sessionTotal + max,
          weakAreas: reconcileWeakAreas(prev.weakAreas, missedAreas, areaStats),
          areaStats,
          areaLastPracticed: stampAreasPracticed(prev.areaLastPracticed, testedAreas),
          loopSteps: { ...prev.loopSteps, practise: true },
        };
        computedNextReadiness = computeReadinessScore(nextBase);
        return { ...nextBase, ...touchStudyStreak(prev, computedNextReadiness) };
      });

      const area: SyllabusFilter = testedAreas.length === 1 ? testedAreas[0] : 'ALL';
      pushLocalOrCloudAttempt({
        kind: 'quiz',
        title,
        area,
        earned,
        max,
        readinessAfter: computedNextReadiness,
      });
    },
    [pushLocalOrCloudAttempt]
  );

  const handleCompleteDiagnostic = useCallback(
    (result: {
      earned: number;
      max: number;
      areaDeltas: AreaStatsMap;
      missedAreas: SyllabusArea[];
    }) => {
      const testedAreas = SYLLABUS_AREAS.filter((a) => result.areaDeltas[a].total > 0);
      let computedNextReadiness = 0;
      setProgress((prev) => {
        const areaStats = mergeAreaDeltas(prev.areaStats, result.areaDeltas);
        const nextBase: StudyProgressState = {
          ...prev,
          diagnosticDone: true,
          sessionRight: prev.sessionRight + result.earned,
          sessionTotal: prev.sessionTotal + result.max,
          weakAreas: reconcileWeakAreas(prev.weakAreas, result.missedAreas, areaStats),
          areaStats,
          areaLastPracticed: stampAreasPracticed(prev.areaLastPracticed, testedAreas),
          loopSteps: { ...prev.loopSteps, diagnose: true, plan: true },
        };
        computedNextReadiness = computeReadinessScore(nextBase);
        return { ...nextBase, ...touchStudyStreak(prev, computedNextReadiness) };
      });

      pushLocalOrCloudAttempt({
        kind: 'diagnostic',
        title: '12-Question ACCA MA Baseline Diagnostic',
        area: 'ALL',
        earned: result.earned,
        max: result.max,
        readinessAfter: computedNextReadiness,
      });
      showToast('Baseline diagnostic graded — Readiness Gauge & Areas A–F updated');
    },
    [pushLocalOrCloudAttempt, showToast]
  );

  const handleCompleteMock = useCallback(
    (
      pct: number,
      missedAreas: SyllabusArea[],
      earned: number,
      total: number,
      areaDeltas: AreaStatsMap
    ) => {
      const testedAreas = SYLLABUS_AREAS.filter((a) => areaDeltas[a].total > 0);
      let computedNextReadiness = 0;
      setProgress((prev) => {
        const areaStats = mergeAreaDeltas(prev.areaStats, areaDeltas);
        const nextBase: StudyProgressState = {
          ...prev,
          bestMock: prev.bestMock === null ? pct : Math.max(prev.bestMock, pct),
          sessionRight: prev.sessionRight + earned,
          sessionTotal: prev.sessionTotal + total,
          weakAreas: reconcileWeakAreas(prev.weakAreas, missedAreas, areaStats),
          areaStats,
          areaLastPracticed: stampAreasPracticed(prev.areaLastPracticed, testedAreas),
          loopSteps: { ...prev.loopSteps, rehearse: true },
        };
        computedNextReadiness = computeReadinessScore(nextBase);
        return { ...nextBase, ...touchStudyStreak(prev, computedNextReadiness) };
      });

      pushLocalOrCloudAttempt({
        kind: 'mock',
        title: '50-Mark Timed CBE Mock Exam',
        area: 'ALL',
        earned,
        max: total,
        readinessAfter: computedNextReadiness,
      });
    },
    [pushLocalOrCloudAttempt]
  );

  const handleRecordAiMark = useCallback(
    (result: AiMarkResult, title: string) => {
      let computedNextReadiness = 0;
      setProgress((prev) => {
        const areaStats = {
          ...prev.areaStats,
          [result.area]: {
            right: prev.areaStats[result.area].right + result.marksAwarded,
            total: prev.areaStats[result.area].total + result.maxMarks,
          },
        };
        const pct = (result.marksAwarded / Math.max(1, result.maxMarks)) * 100;
        const missedAreas: SyllabusArea[] = pct < 50 ? [result.area] : [];

        const nextBase: StudyProgressState = {
          ...prev,
          sessionRight: prev.sessionRight + result.marksAwarded,
          sessionTotal: prev.sessionTotal + result.maxMarks,
          weakAreas: reconcileWeakAreas(prev.weakAreas, missedAreas, areaStats),
          areaStats,
          areaLastPracticed: stampAreasPracticed(prev.areaLastPracticed, [result.area]),
          loopSteps: { ...prev.loopSteps, marked: true },
        };
        computedNextReadiness = computeReadinessScore(nextBase);
        return { ...nextBase, ...touchStudyStreak(prev, computedNextReadiness) };
      });

      pushLocalOrCloudAttempt({
        kind: 'ai_marked',
        title,
        area: result.area,
        earned: result.marksAwarded,
        max: result.maxMarks,
        readinessAfter: computedNextReadiness,
        trapMissed: result.trapMissed,
      });
      showToast(`AI Marked: ${result.marksAwarded}/${result.maxMarks} in Area ${result.area}`);
    },
    [pushLocalOrCloudAttempt, showToast]
  );

  const handlePracticeArea = useCallback((area: SyllabusArea) => {
    setTutorArea(area);
    setActiveTab('tutor');
    setPendingTutorAction({ type: 'kit', area, nonce: Date.now() });
  }, []);

  const handleStartAiMarking = useCallback((area: SyllabusArea) => {
    setTutorArea(area);
    setActiveTab('tutor');
    setPendingTutorAction({ type: 'mark', area, nonce: Date.now() });
  }, []);

  const handleCoachWeakAreas = useCallback(() => {
    setActiveTab('tutor');
    setPendingTutorAction({ type: 'weakness', nonce: Date.now() });
  }, []);

  // Persist reminder preferences whenever changed
  useEffect(() => {
    saveReminderPreferences(reminderPrefs);
  }, [reminderPrefs]);

  // Periodically refresh reminder clock (every 15 minutes + on tab visibility return)
  useEffect(() => {
    const refreshClock = () => {
      setClockNowMs(Date.now());
      setDesktopPermission(getDesktopPermission());
    };
    const intervalId = window.setInterval(refreshClock, 15 * 60 * 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshClock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const weakAreaStatuses = useMemo(
    () => evaluateWeakAreas(progress, recentAttempts, clockNowMs),
    [progress, recentAttempts, clockNowMs]
  );

  const overdueWeakAreas = useMemo(
    () => weakAreaStatuses.filter((item) => item.isOverdue),
    [weakAreaStatuses]
  );

  const isAlertSnoozed = reminderPrefs.snoozedUntilMs > clockNowMs;

  // Dispatch OS desktop notification automatically when weak areas exceed 48h unpracticed
  useEffect(() => {
    if (
      overdueWeakAreas.length === 0 ||
      !reminderPrefs.desktopNotificationsEnabled ||
      desktopPermission !== 'granted'
    ) {
      return;
    }

    const unnotified = getUnnotifiedOverdueAreas(overdueWeakAreas, reminderPrefs, clockNowMs);
    if (unnotified.length === 0) return;

    const sent = dispatchWeakAreaDesktopNotification(unnotified, handlePracticeArea);
    if (sent) {
      setReminderPrefs((prev) => {
        const nextMap = { ...prev.lastDesktopNotifiedByArea };
        for (const item of unnotified) {
          nextMap[item.area] = clockNowMs;
        }
        return { ...prev, lastDesktopNotifiedByArea: nextMap };
      });
    }
  }, [
    overdueWeakAreas,
    reminderPrefs,
    desktopPermission,
    clockNowMs,
    handlePracticeArea,
  ]);

  const handleTogglePersistentToast = useCallback(() => {
    setReminderPrefs((prev) => {
      const next = !prev.persistentToastEnabled;
      showToast(next ? 'Persistent weak-area toast alerts enabled' : 'Persistent toast alerts paused');
      return { ...prev, persistentToastEnabled: next };
    });
  }, [showToast]);

  const handleEnableOrToggleDesktop = useCallback(async () => {
    const current = getDesktopPermission();
    if (current === 'unsupported') {
      showToast('Desktop notifications are not supported in this browser — persistent toast stays active.');
      return;
    }
    if (current === 'denied') {
      showToast('Notifications are blocked in browser settings. Persistent toast alerts remain active.');
      return;
    }
    if (current === 'default') {
      const grantedState = await requestDesktopPermission();
      setDesktopPermission(grantedState);
      if (grantedState === 'granted') {
        setReminderPrefs((prev) => ({ ...prev, desktopNotificationsEnabled: true }));
        showToast('Desktop notifications enabled for weak areas overdue >48h');
      } else {
        showToast('Desktop permission not granted — persistent in-app alerts remain active.');
      }
      return;
    }
    // Already granted: toggle on/off
    setReminderPrefs((prev) => {
      const next = !prev.desktopNotificationsEnabled;
      showToast(next ? 'Desktop weak-area notifications resumed' : 'Desktop notifications paused');
      return { ...prev, desktopNotificationsEnabled: next };
    });
  }, [showToast]);

  const handleSnoozeAlertHours = useCallback(
    (hours: number) => {
      const until = Date.now() + hours * 60 * 60 * 1000;
      setReminderPrefs((prev) => ({ ...prev, snoozedUntilMs: until }));
      setClockNowMs(Date.now());
      showToast(`Weak-area reminder snoozed for ${hours} hours`);
    },
    [showToast]
  );

  const handleDismissAlertToday = useCallback(() => {
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 0);
    setReminderPrefs((prev) => ({ ...prev, snoozedUntilMs: tomorrow.getTime() }));
    setClockNowMs(Date.now());
    showToast('Reminder dismissed until tomorrow');
  }, [showToast]);

  const handleResumeAlert = useCallback(() => {
    setReminderPrefs((prev) => ({ ...prev, snoozedUntilMs: 0 }));
    setClockNowMs(Date.now());
  }, []);

  const handlePreviewAlert = useCallback(() => {
    const targets: WeakAreaStatus[] =
      overdueWeakAreas.length > 0
        ? overdueWeakAreas
        : weakAreaStatuses.length > 0
          ? weakAreaStatuses.map((item) => ({
              ...item,
              hoursSincePractice: Math.max(49, item.hoursSincePractice ?? 52),
              isOverdue: true,
              remainingHours: 0,
            }))
          : [
              {
                area: 'C',
                areaName: SYLLABUS_AREA_NAMES.C,
                accuracyPct: 42,
                lastPracticedIso: new Date(Date.now() - 52 * 60 * 60 * 1000).toISOString(),
                hoursSincePractice: 52,
                isOverdue: true,
                remainingHours: 0,
              },
            ];

    setPreviewAlertAreas(targets);
    if (desktopPermission === 'granted' && reminderPrefs.desktopNotificationsEnabled) {
      dispatchWeakAreaDesktopNotification(targets, handlePracticeArea, { isPreview: true });
      showToast('Sent desktop notification + opened persistent alert preview');
    } else {
      showToast('Opened persistent weak-area alert preview');
    }
  }, [
    overdueWeakAreas,
    weakAreaStatuses,
    desktopPermission,
    reminderPrefs.desktopNotificationsEnabled,
    handlePracticeArea,
    showToast,
  ]);

  const activePersistentAreas = previewAlertAreas
    ? previewAlertAreas
    : reminderPrefs.persistentToastEnabled && !isAlertSnoozed
      ? overdueWeakAreas
      : [];
  const hasVisiblePersistentAlert = activePersistentAreas.length > 0;

  const readiness = computeReadinessScore(progress);
  const studentName =
    user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Candidate';
  const isInstructor = Boolean(user?.email === ADMIN_EMAIL && user?.emailVerified);
  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="h-screen overflow-hidden flex bg-[#F6F7F9] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#0B1220] text-slate-200 flex flex-col shrink-0 transform transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-4 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#C8102E] text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0">
              MA
            </div>
            <span className="font-display font-bold text-sm text-white whitespace-nowrap truncate">
              ACCA MA (F2)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scroll">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-semibold text-left transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#C8102E] text-white'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-slate-800/80 space-y-3 shrink-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium">
              <span className="text-slate-400">Exam Readiness</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  readiness >= 50 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {readiness}%
              </span>
            </div>
            <div className="relative w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  readiness >= 50 ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{ width: `${Math.max(6, readiness)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 left-1/2 w-px bg-white/70"
                title="50% Pass Line"
              />
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              Pass target: 50% CBE · {progress.drillsDone.length}/{TOPIC_DRILLS.length} drills
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDiagnosticOpen(true)}
            className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <SearchCheck className="w-3.5 h-3.5 text-emerald-400" />
            {progress.diagnosticDone ? 'Retake Diagnostic' : 'Baseline Diagnostic'}
          </button>

          <button
            type="button"
            onClick={() => setFormulaeOpen(true)}
            className="w-full py-2 px-3 rounded-lg bg-slate-800/70 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Table2 className="w-3.5 h-3.5 text-[#FB7185]" />
            Quick Formulae Sheet
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Clean Top Bar */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Command Center</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-slate-900 truncate">
                {activeNavMeta.breadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isInstructor && (
              <button
                type="button"
                onClick={() => setCohortOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-[#C8102E] bg-white text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5 text-[#C8102E]" />
                <span className="hidden sm:inline">Student Tracker</span>
              </button>
            )}

            <WeakAreaAlertsMenu
              weakAreas={weakAreaStatuses}
              overdueAreas={overdueWeakAreas}
              prefs={reminderPrefs}
              desktopPermission={desktopPermission}
              isSnoozed={isAlertSnoozed}
              onTogglePersistentToast={handleTogglePersistentToast}
              onEnableOrToggleDesktop={() => void handleEnableOrToggleDesktop()}
              onPracticeArea={handlePracticeArea}
              onResumeAlert={handleResumeAlert}
              onPreviewAlert={handlePreviewAlert}
              onStartDiagnostic={() => setDiagnosticOpen(true)}
            />

            <button
              type="button"
              onClick={() => setFormulaeOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-slate-400 bg-white text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap"
            >
              <Table2 className="w-3.5 h-3.5 text-[#C8102E]" />
              <span className="hidden md:inline">Formulae &amp; Tables</span>
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={studentName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                    {studentName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden xl:inline text-xs font-semibold text-slate-800 max-w-[110px] truncate">
                  {studentName}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In to Sync</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Stage */}
        <main className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6">
          {activeTab === 'tutor' && (
            <TutorView
              progress={progress}
              studentName={studentName}
              selectedArea={tutorArea}
              onChangeArea={setTutorArea}
              onMarkDrillDone={handleMarkDrillDone}
              onRecordQuizScore={handleRecordQuizScore}
              onRecordAiMark={handleRecordAiMark}
              onStartDiagnostic={() => setDiagnosticOpen(true)}
              onUpdateExamDate={handleUpdateExamDate}
              onToast={showToast}
              pendingAction={pendingTutorAction}
            />
          )}

          {activeTab === 'question_lab' && (
            <QuestionLabView
              initialArea={tutorArea}
              onRecordQuizScore={handleRecordQuizScore}
              onToast={showToast}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              progress={progress}
              studentName={studentName}
              recentAttempts={recentAttempts}
              onTogglePlanDay={handleTogglePlanDay}
              onResetPlan={handleResetPlan}
              onNavigate={setActiveTab}
              onPracticeArea={handlePracticeArea}
              onStartDiagnostic={() => setDiagnosticOpen(true)}
              onStartAiMarking={handleStartAiMarking}
              onUpdateExamDate={handleUpdateExamDate}
              onToast={showToast}
            />
          )}

          {activeTab === 'revision' && <RevisionView onPracticeArea={handlePracticeArea} />}

          {activeTab === 'mock' && (
            <MockExamView
              onOpenFormulae={() => setFormulaeOpen(true)}
              onCompleteMock={handleCompleteMock}
              onCoachWeakAreas={handleCoachWeakAreas}
            />
          )}

          {activeTab === 'sandbox' && <SandboxView onToast={showToast} />}

          {activeTab === 'formulae' && <FormulaeView onToast={showToast} />}
        </main>
      </div>

      {/* Slide-Over Official Formulae & Tables Drawer */}
      <FormulaeDrawer
        open={formulaeOpen}
        onClose={() => setFormulaeOpen(false)}
        onToast={showToast}
      />

      {/* 12-Question Personalized Baseline Diagnostic Modal */}
      <DiagnosticModal
        open={diagnosticOpen}
        userKey={user?.uid || guestUid}
        studentName={studentName}
        onClose={() => setDiagnosticOpen(false)}
        onComplete={handleCompleteDiagnostic}
        onPracticeArea={handlePracticeArea}
      />

      {/* Instructor Cohort Progress Tracker Modal */}
      <CohortTrackerModal open={cohortOpen} onClose={() => setCohortOpen(false)} />

      {/* Persistent Weak Area (>48h) Toast Alert */}
      <WeakAreaPersistentToast
        overdueAreas={activePersistentAreas}
        isPreview={Boolean(previewAlertAreas)}
        desktopPermission={desktopPermission}
        onPracticeArea={handlePracticeArea}
        onSnoozeHours={handleSnoozeAlertHours}
        onDismissToday={handleDismissAlertToday}
        onClosePreview={() => setPreviewAlertAreas(null)}
        onEnableDesktop={() => void handleEnableOrToggleDesktop()}
      />

      {/* Transient Status Toast */}
      {toastMsg && (
        <div
          role="status"
          className={`fixed right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg animate-fade-in transition-all ${
            hasVisiblePersistentAlert ? 'bottom-52' : 'bottom-5'
          }`}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
