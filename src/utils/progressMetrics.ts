import { TOPIC_DRILLS } from '../data/accaData';
import type {
  AreaLastPracticedMap,
  AreaStatsMap,
  StudyLoopSteps,
  StudyProgressState,
  SyllabusArea,
} from '../types/acca';

export const SYLLABUS_AREAS: SyllabusArea[] = ['A', 'B', 'C', 'D', 'E', 'F'];

// ACCA MA (F2) exam weighting emphasizes Areas C, D, E, and F
const AREA_WEIGHTS: Record<SyllabusArea, number> = {
  A: 0.1,
  B: 0.15,
  C: 0.25,
  D: 0.2,
  E: 0.15,
  F: 0.15,
};

export function getLocalIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultExamDate(): string {
  const target = new Date();
  target.setDate(target.getDate() + 42);
  return getLocalIsoDate(target);
}

export function createEmptyAreaStats(): AreaStatsMap {
  return {
    A: { right: 0, total: 0 },
    B: { right: 0, total: 0 },
    C: { right: 0, total: 0 },
    D: { right: 0, total: 0 },
    E: { right: 0, total: 0 },
    F: { right: 0, total: 0 },
  };
}

export function createEmptyAreaLastPracticed(): AreaLastPracticedMap {
  return {
    A: '',
    B: '',
    C: '',
    D: '',
    E: '',
    F: '',
  };
}

export function stampAreasPracticed(
  prev: AreaLastPracticedMap,
  areas: SyllabusArea[],
  isoNow = new Date().toISOString()
): AreaLastPracticedMap {
  if (areas.length === 0) return prev;
  const safeIso = isoNow.slice(0, 40);
  const next = { ...prev };
  for (const area of areas) {
    if (SYLLABUS_AREAS.includes(area)) {
      next[area] = safeIso;
    }
  }
  return next;
}

export function createDefaultLoopSteps(): StudyLoopSteps {
  return {
    diagnose: false,
    plan: false,
    practise: false,
    rehearse: false,
    marked: false,
  };
}

export function createDefaultProgress(): StudyProgressState {
  const today = getLocalIsoDate();
  return {
    planDone: [],
    drillsDone: [],
    weakAreas: [],
    bestMock: null,
    sessionRight: 0,
    sessionTotal: 0,
    examDate: getDefaultExamDate(),
    streakDays: 1,
    lastActiveDate: today,
    diagnosticDone: false,
    weekStartReadiness: 0,
    weekStartDate: today,
    areaStats: createEmptyAreaStats(),
    areaLastPracticed: createEmptyAreaLastPracticed(),
    loopSteps: createDefaultLoopSteps(),
  };
}

export function getAreaPercentage(stats: AreaStatsMap, area: SyllabusArea): number | null {
  const entry = stats[area];
  if (!entry || entry.total <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((entry.right / entry.total) * 100)));
}

export function computeReadinessScore(progress: StudyProgressState): number {
  const testedAreas = SYLLABUS_AREAS.filter((a) => progress.areaStats[a].total > 0);
  const planFraction = Math.min(1, progress.planDone.length / 14);
  const drillsFraction = Math.min(1, progress.drillsDone.length / Math.max(1, TOPIC_DRILLS.length));

  if (testedAreas.length === 0) {
    // Before completing any graded diagnostic, quiz, or mock, show honest early study progress
    const fallbackQuiz =
      progress.sessionTotal > 0 ? progress.sessionRight / progress.sessionTotal : 0;
    const mockPart = progress.bestMock !== null ? progress.bestMock / 100 : fallbackQuiz;
    return Math.min(
      100,
      Math.round(planFraction * 20 + drillsFraction * 20 + mockPart * 60)
    );
  }

  // Weighted score across Areas A-F: tested areas contribute real accuracy, untested get conservative drill credit
  let weightedSum = 0;
  let totalWeight = 0;

  for (const area of SYLLABUS_AREAS) {
    const w = AREA_WEIGHTS[area];
    const stat = progress.areaStats[area];
    if (stat.total > 0) {
      const acc = Math.min(1, stat.right / stat.total);
      weightedSum += acc * w;
      totalWeight += w;
    } else {
      const areaDrills = TOPIC_DRILLS.filter((d) => d.area === area);
      const done = areaDrills.filter((d) => progress.drillsDone.includes(d.id)).length;
      const drillCredit = areaDrills.length > 0 ? (done / areaDrills.length) * 0.35 : 0;
      weightedSum += drillCredit * w;
      totalWeight += w;
    }
  }

  const areaMasteryPct = totalWeight > 0 ? (weightedSum / totalWeight) * 100 : 0;
  const mockBoost = progress.bestMock !== null ? progress.bestMock : areaMasteryPct;

  const rawScore =
    areaMasteryPct * 0.6 +
    mockBoost * 0.15 +
    drillsFraction * 15 +
    planFraction * 10;

  return Math.min(100, Math.max(0, Math.round(rawScore)));
}

export interface PriorityFocus {
  area: SyllabusArea;
  pct: number | null;
  reason: string;
}

export function findPriorityArea(progress: StudyProgressState): PriorityFocus {
  const tested = SYLLABUS_AREAS.map((area) => ({
    area,
    pct: getAreaPercentage(progress.areaStats, area),
  })).filter((x): x is { area: SyllabusArea; pct: number } => x.pct !== null);

  if (tested.length > 0) {
    const belowPass = tested.filter((x) => x.pct < 50).sort((a, b) => a.pct - b.pct);
    if (belowPass.length > 0) {
      return {
        area: belowPass[0].area,
        pct: belowPass[0].pct,
        reason: "Below 50% pass line — today's plan starts here",
      };
    }
    const lowest = [...tested].sort((a, b) => a.pct - b.pct)[0];
    return {
      area: lowest.area,
      pct: lowest.pct,
      reason: 'Lowest passing section — push for safety margin',
    };
  }

  if (progress.weakAreas.length > 0) {
    return {
      area: progress.weakAreas[0],
      pct: null,
      reason: 'Flagged from recent practice — drill this next',
    };
  }

  return {
    area: 'C',
    pct: null,
    reason: 'Take the 12-question diagnostic to map your Areas A–F',
  };
}

export function getDaysUntilExam(examDate: string): number | null {
  if (!examDate) return null;
  const parsed = new Date(`${examDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date(`${getLocalIsoDate()}T00:00:00`);
  const diffDays = Math.round((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays;
}

export function touchStudyStreak(
  progress: StudyProgressState,
  nextReadiness: number
): Pick<StudyProgressState, 'streakDays' | 'lastActiveDate' | 'weekStartReadiness' | 'weekStartDate'> {
  const todayStr = getLocalIsoDate();
  const todayMs = new Date(`${todayStr}T00:00:00`).getTime();

  let streakDays = Math.max(1, progress.streakDays || 1);
  if (progress.lastActiveDate && progress.lastActiveDate !== todayStr) {
    const prevMs = new Date(`${progress.lastActiveDate}T00:00:00`).getTime();
    if (!Number.isNaN(prevMs)) {
      const diffDays = Math.round((todayMs - prevMs) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        streakDays = Math.min(1000, streakDays + 1);
      } else if (diffDays > 1) {
        streakDays = 1;
      }
    }
  }

  let weekStartDate = progress.weekStartDate || todayStr;
  let weekStartReadiness = progress.weekStartReadiness ?? nextReadiness;
  const weekMs = new Date(`${weekStartDate}T00:00:00`).getTime();
  if (Number.isNaN(weekMs) || Math.round((todayMs - weekMs) / (1000 * 60 * 60 * 24)) >= 7) {
    weekStartDate = todayStr;
    weekStartReadiness = nextReadiness;
  }

  return {
    streakDays,
    lastActiveDate: todayStr,
    weekStartReadiness,
    weekStartDate,
  };
}

export function normalizeProgress(raw: Partial<StudyProgressState> | null | undefined): StudyProgressState {
  const base = createDefaultProgress();
  if (!raw || typeof raw !== 'object') return base;

  const areaStats = createEmptyAreaStats();
  if (raw.areaStats && typeof raw.areaStats === 'object') {
    for (const area of SYLLABUS_AREAS) {
      const entry = raw.areaStats[area];
      if (entry && typeof entry === 'object') {
        const total = Math.max(0, Math.min(100000, Math.round(Number(entry.total) || 0)));
        const right = Math.max(0, Math.min(total, Math.round(Number(entry.right) || 0)));
        areaStats[area] = { right, total };
      }
    }
  }

  const loopSteps: StudyLoopSteps = {
    diagnose: Boolean(raw.loopSteps?.diagnose ?? raw.diagnosticDone),
    plan: Boolean(raw.loopSteps?.plan ?? (Array.isArray(raw.planDone) && raw.planDone.length > 0)),
    practise: Boolean(raw.loopSteps?.practise ?? (Array.isArray(raw.drillsDone) && raw.drillsDone.length > 0)),
    rehearse: Boolean(raw.loopSteps?.rehearse ?? (typeof raw.bestMock === 'number' && raw.bestMock >= 0)),
    marked: Boolean(raw.loopSteps?.marked),
  };

  const sessionTotal = Math.max(0, Math.min(100000, Math.round(Number(raw.sessionTotal) || 0)));
  const sessionRight = Math.max(0, Math.min(sessionTotal, Math.round(Number(raw.sessionRight) || 0)));

  const planDone = Array.isArray(raw.planDone)
    ? Array.from(new Set(raw.planDone.map((n) => Number(n)).filter((n) => n >= 1 && n <= 14))).slice(0, 14)
    : [];

  const drillsDone = Array.isArray(raw.drillsDone)
    ? Array.from(new Set(raw.drillsDone.filter((d): d is string => typeof d === 'string' && d.length <= 20))).slice(0, 40)
    : [];

  const weakAreas = Array.isArray(raw.weakAreas)
    ? Array.from(
        new Set(
          raw.weakAreas.filter((a): a is SyllabusArea =>
            SYLLABUS_AREAS.includes(a as SyllabusArea)
          )
        )
      ).slice(0, 6)
    : [];

  const bestMock =
    typeof raw.bestMock === 'number' && raw.bestMock >= 0 && raw.bestMock <= 100
      ? Math.round(raw.bestMock)
      : null;

  const areaLastPracticed = createEmptyAreaLastPracticed();
  if (raw.areaLastPracticed && typeof raw.areaLastPracticed === 'object') {
    for (const area of SYLLABUS_AREAS) {
      const val = raw.areaLastPracticed[area];
      if (typeof val === 'string' && val.trim().length > 0) {
        const parsed = Date.parse(val);
        areaLastPracticed[area] = Number.isNaN(parsed) ? '' : val.trim().slice(0, 40);
      }
    }
  }

  return {
    planDone,
    drillsDone,
    weakAreas,
    bestMock,
    sessionRight,
    sessionTotal,
    examDate: typeof raw.examDate === 'string' ? raw.examDate.slice(0, 20) : base.examDate,
    streakDays: Math.max(1, Math.min(1000, Math.round(Number(raw.streakDays) || 1))),
    lastActiveDate: typeof raw.lastActiveDate === 'string' ? raw.lastActiveDate.slice(0, 20) : base.lastActiveDate,
    diagnosticDone: Boolean(raw.diagnosticDone),
    weekStartReadiness: Math.max(0, Math.min(100, Math.round(Number(raw.weekStartReadiness) || 0))),
    weekStartDate: typeof raw.weekStartDate === 'string' ? raw.weekStartDate.slice(0, 20) : base.weekStartDate,
    areaStats,
    areaLastPracticed,
    loopSteps,
  };
}
