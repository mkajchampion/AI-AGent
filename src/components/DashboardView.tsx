import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Coffee,
  ArrowRight,
  CheckCircle2,
  History,
  PenTool,
  SearchCheck,
} from 'lucide-react';
import { PLAN_14, SYLLABUS_AREA_NAMES, TOPIC_DRILLS } from '../data/accaData';
import type {
  NavTab,
  StudyAttemptRecord,
  StudyProgressState,
  SyllabusArea,
} from '../types/acca';
import { ReadinessOverview } from './ReadinessOverview';
import { AdaptiveStudyLoop } from './AdaptiveStudyLoop';
import { getAreaPercentage, SYLLABUS_AREAS } from '../utils/progressMetrics';
import { evaluateWeakAreas, formatHoursAgo } from '../utils/weakAreaReminders';

interface DashboardViewProps {
  progress: StudyProgressState;
  studentName: string;
  recentAttempts: StudyAttemptRecord[];
  onTogglePlanDay: (day: number) => void;
  onResetPlan: () => void;
  onNavigate: (tab: NavTab) => void;
  onPracticeArea: (area: SyllabusArea) => void;
  onStartDiagnostic: () => void;
  onStartAiMarking: (area: SyllabusArea) => void;
  onUpdateExamDate: (isoDate: string) => void;
  onToast: (msg: string) => void;
}

const ATTEMPT_LABELS: Record<StudyAttemptRecord['kind'], string> = {
  diagnostic: 'Diagnostic',
  quiz: 'Kit Drill',
  mock: 'CBE Mock',
  ai_marked: 'AI Marked',
};

const AREA_WEIGHTS_PCT: Record<SyllabusArea, number> = {
  A: 10,
  B: 15,
  C: 25,
  D: 20,
  E: 15,
  F: 15,
};

export function DashboardView({
  progress,
  studentName,
  recentAttempts,
  onTogglePlanDay,
  onResetPlan,
  onNavigate,
  onPracticeArea,
  onStartDiagnostic,
  onStartAiMarking,
  onUpdateExamDate,
  onToast,
}: DashboardViewProps) {
  const planSectionRef = useRef<HTMLDivElement>(null);

  // Interactive filters
  const [attemptFilter, setAttemptFilter] = useState<'all' | StudyAttemptRecord['kind']>('all');
  const [planFilter, setPlanFilter] = useState<'all' | 'remaining' | 'completed'>('all');

  // Pomodoro Focus Sprint timer
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoBreak, setPomoBreak] = useState(false);

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSec((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          const nextBreak = !pomoBreak;
          setPomoBreak(nextBreak);
          onToast(
            nextBreak
              ? 'Focus sprint complete. Take a 5-minute recovery break.'
              : 'Break finished. Ready for your next 25-minute sprint.'
          );
          return (nextBreak ? 5 : 25) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning, pomoBreak, onToast]);

  const mins = String(Math.floor(pomoSec / 60)).padStart(2, '0');
  const secs = String(pomoSec % 60).padStart(2, '0');

  const quizAccuracy =
    progress.sessionTotal > 0
      ? Math.round((progress.sessionRight / progress.sessionTotal) * 100)
      : null;

  const planPct = Math.round((progress.planDone.length / 14) * 100);
  const drillsPct = Math.round(
    (progress.drillsDone.length / Math.max(1, TOPIC_DRILLS.length)) * 100
  );

  const weakStatusByArea = useMemo(
    () => new Map(evaluateWeakAreas(progress, recentAttempts).map((item) => [item.area, item])),
    [progress, recentAttempts]
  );

  const filteredAttempts = useMemo(() => {
    if (attemptFilter === 'all') return recentAttempts;
    return recentAttempts.filter((a) => a.kind === attemptFilter);
  }, [recentAttempts, attemptFilter]);

  const filteredPlanDays = useMemo(() => {
    if (planFilter === 'completed') {
      return PLAN_14.filter((item) => progress.planDone.includes(item.d));
    }
    if (planFilter === 'remaining') {
      return PLAN_14.filter((item) => !progress.planDone.includes(item.d));
    }
    return PLAN_14;
  }, [planFilter, progress.planDone]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Top Title Row & Sleek Inline Focus Sprint Timer */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Exam Readiness &amp; Study Command
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Live pass-line analytics across ACCA MA Areas A–F, adaptive study workflow, and execution schedule.
          </p>
        </div>

        {/* Compact Single-Row Focus Sprint Control */}
        <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 flex items-center gap-3 shrink-0">
          <div className="flex items-baseline gap-2 pr-1 border-r border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
              {pomoBreak ? 'Break' : 'Focus'}
            </span>
            <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {mins}:{secs}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPomoRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              {pomoRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {pomoRunning ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPomoRunning(false);
                setPomoSec((pomoBreak ? 5 : 25) * 60);
              }}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
              title="Reset timer"
              aria-label="Reset focus timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPomoRunning(false);
                const next = !pomoBreak;
                setPomoBreak(next);
                setPomoSec((next ? 5 : 25) * 60);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Coffee className="w-3.5 h-3.5" />
              {pomoBreak ? '25m Focus' : '5m Break'}
            </button>
          </div>
        </div>
      </div>

      {/* Primary Hero: Precision Readiness Gauge + Mathematically-Exact Sections A-F Chart */}
      <ReadinessOverview
        progress={progress}
        studentName={studentName}
        onPracticeArea={onPracticeArea}
        onStartDiagnostic={onStartDiagnostic}
        onUpdateExamDate={onUpdateExamDate}
        onStartAiMarking={onStartAiMarking}
      />

      {/* Unified 4-Column Hairline-Divided KPI Strip (Single Surface, Zero Floating Box Clutter) */}
      <section className="bg-white rounded-2xl border border-slate-200 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 overflow-hidden">
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>14-Day Schedule</span>
            <span className="font-mono font-semibold text-slate-700 tabular-nums">{planPct}%</span>
          </div>
          <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {progress.planDone.length}{' '}
            <span className="text-sm font-medium text-slate-400">/ 14 days</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-slate-900 transition-all duration-300"
              style={{ width: `${planPct}%` }}
            />
          </div>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Topic Drills</span>
            <span className="font-mono font-semibold text-slate-700 tabular-nums">{drillsPct}%</span>
          </div>
          <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {progress.drillsDone.length}{' '}
            <span className="text-sm font-medium text-slate-400">/ {TOPIC_DRILLS.length}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${drillsPct}%` }}
            />
          </div>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Graded Accuracy</span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">Pass 50%</span>
          </div>
          <div
            className={`font-display text-2xl font-extrabold tabular-nums ${
              quizAccuracy === null
                ? 'text-slate-900'
                : quizAccuracy >= 50
                  ? 'text-emerald-700'
                  : 'text-[#C8102E]'
            }`}
          >
            {quizAccuracy !== null ? `${quizAccuracy}%` : '—'}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {progress.sessionRight} / {progress.sessionTotal} CBE marks earned
          </div>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Best CBE Mock</span>
            <button
              type="button"
              onClick={() => onNavigate('mock')}
              className="text-xs font-semibold text-[#C8102E] hover:text-[#9F1239] whitespace-nowrap"
            >
              Start Mock →
            </button>
          </div>
          <div
            className={`font-display text-2xl font-extrabold tabular-nums ${
              progress.bestMock === null
                ? 'text-slate-900'
                : progress.bestMock >= 50
                  ? 'text-emerald-700'
                  : 'text-amber-700'
            }`}
          >
            {progress.bestMock !== null ? `${progress.bestMock}%` : 'Not sat'}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            Pass target: 50% (25 / 50 marks)
          </div>
        </div>
      </section>

      {/* Compact Horizontal 5-Step Adaptive Study Pipeline */}
      <AdaptiveStudyLoop
        progress={progress}
        onStartDiagnostic={onStartDiagnostic}
        onFocusPlan={() =>
          planSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
        onPracticeArea={onPracticeArea}
        onStartMock={() => onNavigate('mock')}
        onStartAiMarking={onStartAiMarking}
      />

      {/* High-Density Syllabus Area Mastery Matrix (Tabular Precision) */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Syllabus Mastery Breakdown (Areas A–F)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare graded accuracy against the 50% CBE pass mark and launch targeted drills or AI marking.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mock')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] hover:text-[#9F1239] transition-colors whitespace-nowrap"
          >
            Take Timed 50-Mark CBE Mock
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 pl-6 pr-3">Syllabus Section</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Exam Wt</th>
                <th className="py-2.5 px-3 min-w-[180px]">Accuracy vs 50% Pass</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Marks</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Drills</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 pl-3 pr-6 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
              {SYLLABUS_AREAS.map((area) => {
                const areaDrills = TOPIC_DRILLS.filter((d) => d.area === area);
                const completed = areaDrills.filter((d) => progress.drillsDone.includes(d.id)).length;
                const stat = progress.areaStats[area];
                const accPct = getAreaPercentage(progress.areaStats, area);
                const weakStatus = weakStatusByArea.get(area);
                const isOverdueWeak = Boolean(weakStatus?.isOverdue);

                let statusLabel = 'Not tested';
                let statusCls = 'text-slate-500';
                if (isOverdueWeak && weakStatus) {
                  statusLabel = `Overdue >48h (${formatHoursAgo(weakStatus.hoursSincePractice)})`;
                  statusCls = 'text-rose-700 font-semibold';
                } else if (accPct !== null) {
                  if (accPct >= 50) {
                    statusLabel = 'Passing';
                    statusCls = 'text-emerald-700 font-semibold';
                  } else {
                    statusLabel = 'Below 50% pass';
                    statusCls = 'text-amber-800 font-semibold';
                  }
                }

                return (
                  <tr
                    key={area}
                    className={`transition-colors hover:bg-slate-50/80 ${
                      isOverdueWeak ? 'bg-amber-50/25' : ''
                    }`}
                  >
                    <td className="py-3 pl-6 pr-3">
                      <div className="font-semibold text-slate-900 whitespace-nowrap">
                        {SYLLABUS_AREA_NAMES[area]}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-500 whitespace-nowrap">
                      {AREA_WEIGHTS_PCT[area]}%
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <div className="relative flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          {/* Exact 50% Vertical Pass Marker */}
                          <div
                            className="absolute inset-y-0 left-1/2 w-[1.5px] bg-slate-400/90 z-10"
                            title="50% ACCA pass mark"
                          />
                          {accPct !== null && accPct > 0 && (
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                accPct >= 50
                                  ? 'bg-emerald-600'
                                  : accPct >= 30
                                    ? 'bg-amber-500'
                                    : 'bg-[#C8102E]'
                              }`}
                              style={{ width: `${accPct}%` }}
                            />
                          )}
                        </div>
                        <span
                          className={`w-10 text-right font-mono font-bold ${
                            accPct === null
                              ? 'text-slate-400'
                              : accPct >= 50
                                ? 'text-emerald-700'
                                : 'text-[#C8102E]'
                          }`}
                        >
                          {accPct !== null ? `${accPct}%` : '—'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 whitespace-nowrap">
                      {stat.total > 0 ? `${stat.right}/${stat.total}` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600 whitespace-nowrap">
                      {completed}/{areaDrills.length}
                    </td>
                    <td className={`py-3 px-3 whitespace-nowrap ${statusCls}`}>{statusLabel}</td>
                    <td className="py-3 pl-3 pr-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onStartAiMarking(area)}
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-medium transition-colors"
                          title={`AI mark working for Area ${area}`}
                        >
                          <PenTool className="w-3 h-3" />
                          <span>Mark</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onPracticeArea(area)}
                          className="font-semibold text-slate-900 hover:text-[#C8102E] transition-colors"
                        >
                          Drill {area} →
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Graded Attempts Log (Filterable + Purposeful Empty State) */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#C8102E] shrink-0" />
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">
                Graded Attempt History
              </h3>
              <p className="text-xs text-slate-500">
                Every diagnostic, drill, mock exam, and AI-marked submission updates your readiness score.
              </p>
            </div>
          </div>

          {recentAttempts.length > 0 && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'diagnostic', 'quiz', 'mock', 'ai_marked'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setAttemptFilter(kind)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    attemptFilter === kind
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {kind === 'all' ? 'All' : ATTEMPT_LABELS[kind]}
                </button>
              ))}
            </div>
          )}
        </div>

        {recentAttempts.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-3">
            <div className="text-sm font-semibold text-slate-900">No graded attempts logged yet</div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Complete your personalized 12-question Baseline Diagnostic or a timed CBE Mock to populate your score history and pinpoint priority syllabus gaps.
            </p>
            <button
              type="button"
              onClick={onStartDiagnostic}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-xs font-semibold transition-colors"
            >
              <SearchCheck className="w-3.5 h-3.5" />
              Take Unique 12-Q Diagnostic
            </button>
          </div>
        ) : filteredAttempts.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-slate-500">
            No {ATTEMPT_LABELS[attemptFilter as StudyAttemptRecord['kind']]} attempts recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredAttempts.slice(0, 8).map((att) => (
              <div
                key={att.id}
                className="px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{att.title}</div>
                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                    <span>{ATTEMPT_LABELS[att.kind]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{att.area === 'ALL' ? 'Areas A–F' : `Area ${att.area}`}</span>
                    {att.trapMissed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-800 truncate max-w-sm">
                          Trap: {att.trapMissed}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0 font-mono">
                  <span
                    className={`font-bold ${
                      att.pct >= 50 ? 'text-emerald-700' : 'text-[#C8102E]'
                    }`}
                  >
                    {att.earned}/{att.max} ({att.pct}%)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Readiness {att.readinessAfter}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Filterable 14-Day High-Yield Execution Checklist */}
      <section
        ref={planSectionRef}
        className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              14-Day ACCA MA Execution Schedule
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Check off each study block as you complete concepts, sandbox simulations, and exam kit questions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: `All (${PLAN_14.length})` },
                  { id: 'remaining', label: `Remaining (${PLAN_14.length - progress.planDone.length})` },
                  { id: 'completed', label: `Done (${progress.planDone.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPlanFilter(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    planFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onResetPlan}
              className="text-xs font-semibold text-slate-500 hover:text-[#C8102E] transition-colors whitespace-nowrap"
            >
              Reset
            </button>
          </div>
        </div>

        {filteredPlanDays.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-slate-500">
            {planFilter === 'completed'
              ? 'No days checked off yet — check your first day to start tracking your 14-day sprint.'
              : 'All 14 study days are completed! Sit a timed 50-mark CBE mock to verify exam readiness.'}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 divide-slate-100 p-4 gap-3">
            {filteredPlanDays.map((item) => {
              const done = progress.planDone.includes(item.d);
              return (
                <label
                  key={item.d}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    done
                      ? 'bg-emerald-50/40 border-emerald-200/80'
                      : 'bg-white border-slate-200/80 hover:border-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => onTogglePlanDay(item.d)}
                    className="mt-0.5 w-4 h-4 rounded accent-emerald-600 cursor-pointer shrink-0"
                  />
                  <div className="text-xs space-y-1 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900 tabular-nums">
                        <span>Day {item.d}</span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-600">Area {item.a}</span>
                      </div>
                      {done && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <div
                      className={`text-slate-600 leading-snug ${
                        done ? 'line-through opacity-70' : ''
                      }`}
                    >
                      {item.t}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
