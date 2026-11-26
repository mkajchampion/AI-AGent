import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  StudentSummaryRow,
  StudyAttemptKind,
  StudyAttemptRecord,
  StudyProgressState,
  SyllabusFilter,
} from '../types/acca';
import {
  computeReadinessScore,
  normalizeProgress,
  SYLLABUS_AREAS,
} from '../utils/progressMetrics';

function buildSanitizedProfilePayload(user: User, progress: StudyProgressState) {
  const clean = normalizeProgress(progress);
  const readinessScore = computeReadinessScore(clean);

  const areaStats = {
    A: { right: clean.areaStats.A.right, total: clean.areaStats.A.total },
    B: { right: clean.areaStats.B.right, total: clean.areaStats.B.total },
    C: { right: clean.areaStats.C.right, total: clean.areaStats.C.total },
    D: { right: clean.areaStats.D.right, total: clean.areaStats.D.total },
    E: { right: clean.areaStats.E.right, total: clean.areaStats.E.total },
    F: { right: clean.areaStats.F.right, total: clean.areaStats.F.total },
  };

  const areaLastPracticed = {
    A: (clean.areaLastPracticed.A || '').slice(0, 40),
    B: (clean.areaLastPracticed.B || '').slice(0, 40),
    C: (clean.areaLastPracticed.C || '').slice(0, 40),
    D: (clean.areaLastPracticed.D || '').slice(0, 40),
    E: (clean.areaLastPracticed.E || '').slice(0, 40),
    F: (clean.areaLastPracticed.F || '').slice(0, 40),
  };

  return {
    uid: user.uid.slice(0, 128),
    displayName: (user.displayName || user.email?.split('@')[0] || 'ACCA Student').slice(0, 100),
    email: (user.email || '').slice(0, 200),
    examDate: clean.examDate.slice(0, 20),
    streakDays: clean.streakDays,
    lastActiveDate: clean.lastActiveDate.slice(0, 20),
    diagnosticDone: clean.diagnosticDone,
    planDone: clean.planDone.slice(0, 14),
    drillsDone: clean.drillsDone.slice(0, 40),
    weakAreas: clean.weakAreas.filter((a) => SYLLABUS_AREAS.includes(a)).slice(0, 6),
    bestMock: clean.bestMock === null ? -1 : Math.min(100, Math.max(0, Math.round(clean.bestMock))),
    sessionRight: clean.sessionRight,
    sessionTotal: clean.sessionTotal,
    readinessScore,
    weekStartReadiness: clean.weekStartReadiness,
    weekStartDate: clean.weekStartDate.slice(0, 20),
    areaStats,
    areaLastPracticed,
    loopSteps: {
      diagnose: Boolean(clean.loopSteps.diagnose),
      plan: Boolean(clean.loopSteps.plan),
      practise: Boolean(clean.loopSteps.practise),
      rehearse: Boolean(clean.loopSteps.rehearse),
      marked: Boolean(clean.loopSteps.marked),
    },
  };
}

export async function ensureAndLoadUserProfile(
  user: User,
  localFallback: StudyProgressState
): Promise<StudyProgressState> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      return normalizeProgress({
        ...(data as Partial<StudyProgressState>),
        bestMock: typeof data.bestMock === 'number' && data.bestMock >= 0 ? data.bestMock : null,
      });
    }

    const basePayload = buildSanitizedProfilePayload(user, localFallback);
    await setDoc(ref, {
      ...basePayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return normalizeProgress(localFallback);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveUserProgress(user: User, progress: StudyProgressState): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const payload = buildSanitizedProfilePayload(user, progress);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: payload.displayName,
        email: payload.email,
        examDate: payload.examDate,
        streakDays: payload.streakDays,
        lastActiveDate: payload.lastActiveDate,
        diagnosticDone: payload.diagnosticDone,
        planDone: payload.planDone,
        drillsDone: payload.drillsDone,
        weakAreas: payload.weakAreas,
        bestMock: payload.bestMock,
        sessionRight: payload.sessionRight,
        sessionTotal: payload.sessionTotal,
        readinessScore: payload.readinessScore,
        weekStartReadiness: payload.weekStartReadiness,
        weekStartDate: payload.weekStartDate,
        areaStats: payload.areaStats,
        areaLastPracticed: payload.areaLastPracticed,
        loopSteps: payload.loopSteps,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function logStudyAttempt(
  user: User,
  attempt: {
    kind: StudyAttemptKind;
    title: string;
    area: SyllabusFilter;
    earned: number;
    max: number;
    readinessAfter: number;
    trapMissed?: string;
  }
): Promise<void> {
  const attemptId = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${user.uid}/attempts/${attemptId}`;
  const ref = doc(db, 'users', user.uid, 'attempts', attemptId);

  const safeMax = Math.max(1, Math.min(500, Math.round(attempt.max)));
  const safeEarned = Math.max(0, Math.min(safeMax, Math.round(attempt.earned)));
  const pct = Math.min(100, Math.max(0, Math.round((safeEarned / safeMax) * 100)));

  try {
    await setDoc(ref, {
      uid: user.uid.slice(0, 128),
      kind: attempt.kind,
      title: (attempt.title || 'ACCA MA Practice').trim().slice(0, 140),
      area: attempt.area,
      earned: safeEarned,
      max: safeMax,
      pct,
      readinessAfter: Math.min(100, Math.max(0, Math.round(attempt.readinessAfter))),
      trapMissed: (attempt.trapMissed || '').trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeRecentAttempts(
  userId: string,
  onData: (attempts: StudyAttemptRecord[]) => void
): Unsubscribe {
  const path = `users/${userId}/attempts`;
  const q = query(
    collection(db, 'users', userId, 'attempts'),
    where('uid', '==', userId),
    limit(30)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: StudyAttemptRecord[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString();
          return {
            id: d.id,
            uid: String(data.uid || userId),
            kind: (data.kind as StudyAttemptKind) || 'quiz',
            title: String(data.title || 'Practice Attempt'),
            area: (data.area as SyllabusFilter) || 'ALL',
            earned: Number(data.earned || 0),
            max: Number(data.max || 1),
            pct: Number(data.pct || 0),
            readinessAfter: Number(data.readinessAfter || 0),
            trapMissed: String(data.trapMissed || ''),
            createdAtIso: ts,
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
        .slice(0, 15);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function fetchAllStudentsForAdmin(): Promise<StudentSummaryRow[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), orderBy('readinessScore', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const norm = normalizeProgress({
        ...(data as Partial<StudyProgressState>),
        bestMock: typeof data.bestMock === 'number' && data.bestMock >= 0 ? data.bestMock : null,
      });
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'ACCA Student'),
        email: String(data.email || ''),
        readinessScore:
          typeof data.readinessScore === 'number'
            ? data.readinessScore
            : computeReadinessScore(norm),
        streakDays: norm.streakDays,
        diagnosticDone: norm.diagnosticDone,
        bestMock: norm.bestMock,
        examDate: norm.examDate,
        areaStats: norm.areaStats,
        loopSteps: norm.loopSteps,
        lastActiveDate: norm.lastActiveDate,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
