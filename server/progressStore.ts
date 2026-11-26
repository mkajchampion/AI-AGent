import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, 'progress-store.json');
const FIREBASE_CONFIG_PATH = path.resolve(__dirname, '..', 'firebase-applet-config.json');

export const ADMIN_EMAIL = 'karan9685747@gmail.com';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

export interface StoredUserProfile {
  uid: string;
  displayName: string;
  email: string;
  examDate: string;
  streakDays: number;
  lastActiveDate: string;
  diagnosticDone: boolean;
  planDone: number[];
  drillsDone: string[];
  weakAreas: string[];
  bestMock: number;
  sessionRight: number;
  sessionTotal: number;
  readinessScore: number;
  weekStartReadiness: number;
  weekStartDate: string;
  areaStats: Record<string, { right: number; total: number }>;
  areaLastPracticed: Record<string, string>;
  loopSteps: {
    diagnose: boolean;
    plan: boolean;
    practise: boolean;
    rehearse: boolean;
    marked: boolean;
  };
  updatedAtIso: string;
}

export interface StoredStudyAttempt {
  id: string;
  uid: string;
  kind: 'diagnostic' | 'quiz' | 'mock' | 'ai_marked';
  title: string;
  area: string;
  earned: number;
  max: number;
  pct: number;
  readinessAfter: number;
  trapMissed: string;
  createdAtIso: string;
}

interface ProgressDiskStore {
  users: Record<string, StoredUserProfile>;
  attemptsByUid: Record<string, StoredStudyAttempt[]>;
}

let cachedApiKey: string | null = null;
function getFirebaseApiKey(): string {
  if (cachedApiKey !== null) return cachedApiKey;
  try {
    const parsed = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8')) as {
      apiKey?: string;
    };
    cachedApiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    cachedApiKey = '';
  }
  return cachedApiKey;
}

// Short-lived in-memory cache of verified Firebase ID tokens (max 2 minutes)
const tokenVerifyCache = new Map<string, { user: VerifiedFirebaseUser; expiresAt: number }>();

export async function verifyFirebaseIdToken(
  authHeader: string | undefined
): Promise<VerifiedFirebaseUser> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('UNAUTHORIZED: Missing Firebase authentication token.');
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    throw new Error('UNAUTHORIZED: Invalid Firebase authentication token.');
  }

  const now = Date.now();
  const cached = tokenVerifyCache.get(idToken);
  if (cached && cached.expiresAt > now) {
    return cached.user;
  }

  const apiKey = getFirebaseApiKey();
  if (!apiKey) {
    throw new Error('UNAUTHORIZED: Firebase Auth configuration unavailable.');
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!res.ok) {
    throw new Error('UNAUTHORIZED: Firebase session expired or invalid.');
  }

  const data = (await res.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      displayName?: string;
      emailVerified?: boolean;
    }>;
  };
  const account = data.users?.[0];
  if (!account?.localId) {
    throw new Error('UNAUTHORIZED: Unable to resolve authenticated user.');
  }

  const verified: VerifiedFirebaseUser = {
    uid: account.localId.slice(0, 128),
    email: (account.email || '').slice(0, 200),
    displayName: (
      account.displayName ||
      account.email?.split('@')[0] ||
      'ACCA Student'
    ).slice(0, 100),
    emailVerified: Boolean(account.emailVerified),
  };

  if (tokenVerifyCache.size > 200) {
    tokenVerifyCache.clear();
  }
  tokenVerifyCache.set(idToken, { user: verified, expiresAt: now + 120_000 });
  return verified;
}

let memoryStore: ProgressDiskStore | null = null;

function readStore(): ProgressDiskStore {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<ProgressDiskStore>;
      memoryStore = {
        users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
        attemptsByUid:
          parsed.attemptsByUid && typeof parsed.attemptsByUid === 'object'
            ? parsed.attemptsByUid
            : {},
      };
      return memoryStore;
    }
  } catch (err) {
    console.error('Progress store read error:', err);
  }
  memoryStore = { users: {}, attemptsByUid: {} };
  return memoryStore;
}

function writeStore(store: ProgressDiskStore): void {
  memoryStore = store;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.error('Progress store write error:', err);
  }
}

const AREAS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const VALID_KINDS = new Set(['diagnostic', 'quiz', 'mock', 'ai_marked']);

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function getStoredUserProfile(uid: string): StoredUserProfile | null {
  const store = readStore();
  return store.users[uid] ?? null;
}

export function upsertStoredUserProfile(
  verified: VerifiedFirebaseUser,
  raw: Record<string, unknown>
): StoredUserProfile {
  const store = readStore();
  const rawAreaStats = (raw.areaStats || {}) as Record<string, { right?: number; total?: number }>;
  const areaStats: Record<string, { right: number; total: number }> = {};
  for (const a of AREAS) {
    const entry = rawAreaStats[a];
    const total = clampInt(entry?.total, 0, 100000, 0);
    const right = clampInt(entry?.right, 0, total, 0);
    areaStats[a] = { right, total };
  }

  const rawLast = (raw.areaLastPracticed || {}) as Record<string, unknown>;
  const areaLastPracticed: Record<string, string> = {};
  for (const a of AREAS) {
    areaLastPracticed[a] =
      typeof rawLast[a] === 'string' ? rawLast[a].slice(0, 40) : '';
  }

  const rawLoop = (raw.loopSteps || {}) as Record<string, unknown>;
  const profile: StoredUserProfile = {
    uid: verified.uid,
    displayName: verified.displayName,
    email: verified.email,
    examDate: typeof raw.examDate === 'string' ? raw.examDate.slice(0, 20) : '',
    streakDays: clampInt(raw.streakDays, 0, 3650, 0),
    lastActiveDate: typeof raw.lastActiveDate === 'string' ? raw.lastActiveDate.slice(0, 20) : '',
    diagnosticDone: Boolean(raw.diagnosticDone),
    planDone: Array.isArray(raw.planDone)
      ? raw.planDone
          .filter((d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 1 && d <= 14)
          .slice(0, 14)
      : [],
    drillsDone: Array.isArray(raw.drillsDone)
      ? raw.drillsDone.filter((d): d is string => typeof d === 'string').slice(0, 40)
      : [],
    weakAreas: Array.isArray(raw.weakAreas)
      ? raw.weakAreas
          .filter((a): a is string => typeof a === 'string' && (AREAS as readonly string[]).includes(a))
          .slice(0, 6)
      : [],
    bestMock: clampInt(raw.bestMock, -1, 100, -1),
    sessionRight: clampInt(raw.sessionRight, 0, 100000, 0),
    sessionTotal: clampInt(raw.sessionTotal, 0, 100000, 0),
    readinessScore: clampInt(raw.readinessScore, 0, 100, 0),
    weekStartReadiness: clampInt(raw.weekStartReadiness, 0, 100, 0),
    weekStartDate: typeof raw.weekStartDate === 'string' ? raw.weekStartDate.slice(0, 20) : '',
    areaStats,
    areaLastPracticed,
    loopSteps: {
      diagnose: Boolean(rawLoop.diagnose),
      plan: Boolean(rawLoop.plan),
      practise: Boolean(rawLoop.practise),
      rehearse: Boolean(rawLoop.rehearse),
      marked: Boolean(rawLoop.marked),
    },
    updatedAtIso: new Date().toISOString(),
  };

  store.users[verified.uid] = profile;
  writeStore(store);
  return profile;
}

export function listStoredUserAttempts(uid: string): StoredStudyAttempt[] {
  const store = readStore();
  const list = store.attemptsByUid[uid] || [];
  return [...list].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)).slice(0, 15);
}

export function addStoredUserAttempt(
  uid: string,
  raw: Record<string, unknown>
): StoredStudyAttempt {
  const store = readStore();
  const safeMax = clampInt(raw.max, 1, 500, 1);
  const safeEarned = clampInt(raw.earned, 0, safeMax, 0);
  const pct = clampInt(Math.round((safeEarned / safeMax) * 100), 0, 100, 0);
  const kind = VALID_KINDS.has(String(raw.kind))
    ? (String(raw.kind) as StoredStudyAttempt['kind'])
    : 'quiz';
  const areaStr = typeof raw.area === 'string' ? raw.area : 'ALL';
  const area = areaStr === 'ALL' || (AREAS as readonly string[]).includes(areaStr) ? areaStr : 'ALL';

  const attempt: StoredStudyAttempt = {
    id: `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    uid,
    kind,
    title: (typeof raw.title === 'string' ? raw.title : 'ACCA MA Practice').trim().slice(0, 140),
    area,
    earned: safeEarned,
    max: safeMax,
    pct,
    readinessAfter: clampInt(raw.readinessAfter, 0, 100, 0),
    trapMissed: (typeof raw.trapMissed === 'string' ? raw.trapMissed : '').trim().slice(0, 300),
    createdAtIso: new Date().toISOString(),
  };

  const existing = store.attemptsByUid[uid] || [];
  store.attemptsByUid[uid] = [attempt, ...existing].slice(0, 50);
  writeStore(store);
  return attempt;
}

export function listAllStoredStudents(): StoredUserProfile[] {
  const store = readStore();
  return Object.values(store.users)
    .sort((a, b) => b.readinessScore - a.readinessScore)
    .slice(0, 100);
}
