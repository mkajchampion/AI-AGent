import { SYLLABUS_AREA_NAMES } from '../data/accaData';
import type {
  StudyAttemptRecord,
  StudyProgressState,
  SyllabusArea,
} from '../types/acca';
import { getAreaPercentage, SYLLABUS_AREAS } from './progressMetrics';

export const WEAK_AREA_STALE_HOURS = 48;
export const WEAK_AREA_STALE_MS = WEAK_AREA_STALE_HOURS * 60 * 60 * 1000;
const DESKTOP_COOLDOWN_MS = 12 * 60 * 60 * 1000;
const PREFS_STORAGE_KEY = 'acca_ma_weak_reminders_v1';

export type DesktopPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface WeakAreaStatus {
  area: SyllabusArea;
  areaName: string;
  accuracyPct: number | null;
  lastPracticedIso: string | null;
  hoursSincePractice: number | null;
  isOverdue: boolean;
  remainingHours: number;
}

export interface ReminderPreferences {
  persistentToastEnabled: boolean;
  desktopNotificationsEnabled: boolean;
  snoozedUntilMs: number;
  lastDesktopNotifiedByArea: Partial<Record<SyllabusArea, number>>;
}

export function getDesktopPermission(): DesktopPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  const p = Notification.permission;
  if (p === 'granted' || p === 'denied' || p === 'default') return p;
  return 'unsupported';
}

export async function requestDesktopPermission(): Promise<DesktopPermissionState> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    if (result === 'granted' || result === 'denied' || result === 'default') {
      return result;
    }
    return 'unsupported';
  } catch {
    return getDesktopPermission();
  }
}

export function loadReminderPreferences(): ReminderPreferences {
  const defaults: ReminderPreferences = {
    persistentToastEnabled: true,
    desktopNotificationsEnabled: getDesktopPermission() === 'granted',
    snoozedUntilMs: 0,
    lastDesktopNotifiedByArea: {},
  };

  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ReminderPreferences>;
    return {
      persistentToastEnabled:
        typeof parsed.persistentToastEnabled === 'boolean'
          ? parsed.persistentToastEnabled
          : defaults.persistentToastEnabled,
      desktopNotificationsEnabled:
        typeof parsed.desktopNotificationsEnabled === 'boolean'
          ? parsed.desktopNotificationsEnabled
          : defaults.desktopNotificationsEnabled,
      snoozedUntilMs:
        typeof parsed.snoozedUntilMs === 'number' && Number.isFinite(parsed.snoozedUntilMs)
          ? parsed.snoozedUntilMs
          : 0,
      lastDesktopNotifiedByArea:
        parsed.lastDesktopNotifiedByArea && typeof parsed.lastDesktopNotifiedByArea === 'object'
          ? parsed.lastDesktopNotifiedByArea
          : {},
    };
  } catch {
    return defaults;
  }
}

export function saveReminderPreferences(prefs: ReminderPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatHoursAgo(hours: number | null): string {
  if (hours === null) return 'Not practiced yet';
  if (hours < 1) return 'Just practiced';
  if (hours < 48) return `${Math.floor(hours)}h ago`;
  const days = Math.floor(hours / 24);
  const remHours = Math.floor(hours % 24);
  return remHours > 0 ? `${days}d ${remHours}h ago` : `${days}d ago`;
}

export function formatRemainingUntilOverdue(remainingHours: number): string {
  if (remainingHours <= 0) return 'Overdue >48h';
  if (remainingHours < 1) return 'Due in <1h';
  if (remainingHours < 24) return `Due in ${Math.ceil(remainingHours)}h`;
  const days = Math.floor(remainingHours / 24);
  const remHours = Math.ceil(remainingHours % 24);
  return remHours > 0 ? `Due in ${days}d ${remHours}h` : `Due in ${days}d`;
}

function resolveLastPracticedMs(
  area: SyllabusArea,
  progress: StudyProgressState,
  recentAttempts: StudyAttemptRecord[]
): { ms: number | null; iso: string | null } {
  let latestMs: number | null = null;
  let latestIso: string | null = null;

  const directIso = progress.areaLastPracticed?.[area];
  if (directIso) {
    const parsed = Date.parse(directIso);
    if (!Number.isNaN(parsed)) {
      latestMs = parsed;
      latestIso = directIso;
    }
  }

  for (const att of recentAttempts) {
    const coversArea =
      att.area === area ||
      (att.area === 'ALL' && (att.kind === 'diagnostic' || att.kind === 'mock'));
    if (!coversArea || !att.createdAtIso) continue;
    const parsed = Date.parse(att.createdAtIso);
    if (!Number.isNaN(parsed) && (latestMs === null || parsed > latestMs)) {
      latestMs = parsed;
      latestIso = att.createdAtIso;
    }
  }

  // Fallback for pre-existing profiles before per-area timestamps existed
  if (latestMs === null && progress.lastActiveDate) {
    const fallbackDate = new Date(`${progress.lastActiveDate}T00:00:00`);
    const fallbackMs = fallbackDate.getTime();
    if (!Number.isNaN(fallbackMs)) {
      latestMs = fallbackMs;
      latestIso = fallbackDate.toISOString();
    }
  }

  return { ms: latestMs, iso: latestIso };
}

export function evaluateWeakAreas(
  progress: StudyProgressState,
  recentAttempts: StudyAttemptRecord[],
  nowMs = Date.now()
): WeakAreaStatus[] {
  const statuses: WeakAreaStatus[] = [];

  for (const area of SYLLABUS_AREAS) {
    const accuracyPct = getAreaPercentage(progress.areaStats, area);
    const isWeak =
      accuracyPct !== null
        ? accuracyPct < 50
        : progress.weakAreas.includes(area);

    if (!isWeak) continue;

    const { ms, iso } = resolveLastPracticedMs(area, progress, recentAttempts);
    const elapsedMs = ms === null ? null : Math.max(0, nowMs - ms);
    const hoursSincePractice = elapsedMs === null ? null : elapsedMs / (1000 * 60 * 60);
    const isOverdue = elapsedMs === null || elapsedMs >= WEAK_AREA_STALE_MS;
    const remainingHours =
      hoursSincePractice === null
        ? 0
        : Math.max(0, WEAK_AREA_STALE_HOURS - hoursSincePractice);

    statuses.push({
      area,
      areaName: SYLLABUS_AREA_NAMES[area],
      accuracyPct,
      lastPracticedIso: iso,
      hoursSincePractice,
      isOverdue,
      remainingHours,
    });
  }

  // Sort: Overdue areas first (longest elapsed, then lowest accuracy), then soonest due
  return statuses.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    const aAcc = a.accuracyPct ?? 49;
    const bAcc = b.accuracyPct ?? 49;
    if (a.isOverdue && b.isOverdue) {
      const aHrs = a.hoursSincePractice ?? Number.MAX_SAFE_INTEGER;
      const bHrs = b.hoursSincePractice ?? Number.MAX_SAFE_INTEGER;
      if (Math.abs(bHrs - aHrs) > 1) return bHrs - aHrs;
      return aAcc - bAcc;
    }
    return a.remainingHours - b.remainingHours || aAcc - bAcc;
  });
}

export function getUnnotifiedOverdueAreas(
  overdueAreas: WeakAreaStatus[],
  prefs: ReminderPreferences,
  nowMs = Date.now()
): WeakAreaStatus[] {
  return overdueAreas.filter((item) => {
    const lastSent = prefs.lastDesktopNotifiedByArea[item.area] || 0;
    return nowMs - lastSent >= DESKTOP_COOLDOWN_MS;
  });
}

export function dispatchWeakAreaDesktopNotification(
  areas: WeakAreaStatus[],
  onClickArea: (area: SyllabusArea) => void,
  options?: { isPreview?: boolean }
): boolean {
  if (getDesktopPermission() !== 'granted' || areas.length === 0) {
    return false;
  }

  const primary = areas[0];
  const extraCount = areas.length - 1;
  const accuracyLabel = primary.accuracyPct !== null ? `${primary.accuracyPct}%` : 'below pass';
  const elapsedLabel = formatHoursAgo(primary.hoursSincePractice);

  const title = options?.isPreview
    ? 'ACCA MA Study Alert Preview'
    : areas.length === 1
      ? `Review Area ${primary.area} — Overdue >48h`
      : `${areas.length} ACCA MA Weak Areas Overdue (>48h)`;

  const body =
    extraCount > 0
      ? `${primary.areaName} (${accuracyLabel}, ${elapsedLabel}) and ${extraCount} other weak ${
          extraCount === 1 ? 'area need' : 'areas need'
        } review to stay above the 50% pass line.`
      : `${primary.areaName} (${accuracyLabel}, ${elapsedLabel}). Click to launch a targeted ACCA exam drill.`;

  try {
    const notification = new Notification(title, {
      body,
      tag: options?.isPreview ? `acca-ma-preview-${Date.now()}` : 'acca-ma-weak-area-reminder',
      requireInteraction: !options?.isPreview,
    });

    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore iframe focus restrictions
      }
      onClickArea(primary.area);
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
