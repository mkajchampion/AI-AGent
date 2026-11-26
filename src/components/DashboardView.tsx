import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Coffee,
  ArrowRight,
  CheckCircle2,
  History,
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

  const weakStatusByArea = new Map(
    evaluateWeakAreas(progress, recentAttempts).map((item) => [item.area, item])
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header & Pomodoro Sprint Widget */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Exam Readiness &amp; 14-Day Sprint Plan
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Track your live pass-line readiness across Areas A–F, adaptive study loop, and graded history.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex items-center gap-4">
          <div>
            <div className="text-[11px] font-semibold text-[#C8102E]">
              {pomoBreak ? '5-Min Recovery Break' : '25-Min Focus Sprint'}
            </div>
            <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums leading-tight">
              {mins}:{secs}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPomoRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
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
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
              title="Reset timer"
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
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Coffee className="w-3.5 h-3.5" />
              {pomoBreak ? 'Focus' : 'Break'}
            </button>
          </div>
        </div>
      </div>

      {/* Feature 1: Readiness Gauge + Section A-F Pass-Line Chart */}
      <ReadinessOverview
        progress={progress}
        studentName={studentName}
        onPracticeArea={onPracticeArea}
        onStartDiagnostic={onStartDiagnostic}
        onUpdateExamDate={onUpdateExamDate}
      />

      {/* Feature 2: 5-Step Adaptive Study Loop */}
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

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500">14-Day Plan Progress</div>
          <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {progress.planDone.length} / 14 Days
          </div>
          <div className="text-xs text-slate-500">
            {Math.round((progress.planDone.length / 14) * 100)}% syllabus schedule complete
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500">Topic Drills Completed</div>
          <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {progress.drillsDone.length} / {TOPIC_DRILLS.length}
          </div>
          <div className="text-xs text-slate-500">Across Syllabus Areas A to F</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500">Graded Accuracy</div>
          <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {quizAccuracy !== null ? `${quizAccuracy}%` : '—'}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {progress.sessionRight} / {progress.sessionTotal} CBE marks earned
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500">Best CBE Mock Score</div>
          <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {progress.bestMock !== null ? `${progress.bestMock}%` : '—'}
          </div>
          <div className="text-xs text-slate-500">Pass target: 50% (25 / 50 marks)</div>
        </div>
      </div>

      {/* Recent Graded Attempts Log */}
      {recentAttempts.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#C8102E]" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Recent Marked Attempts
              </h3>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              Latest {recentAttempts.length} records
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {recentAttempts.slice(0, 6).map((att) => (
              <div
                key={att.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{att.title}</div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-2">
                    <span>{ATTEMPT_LABELS[att.kind]}</span>
                    <span>·</span>
                    <span>{att.area === 'ALL' ? 'Areas A–F' : `Area ${att.area}`}</span>
                    {att.trapMissed && (
                      <>
                        <span>·</span>
                        <span className="text-amber-700 truncate max-w-xs">
                          Trap: {att.trapMissed}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono">
                  <span
                    className={`font-bold ${
                      att.pct >= 50 ? 'text-emerald-700' : 'text-amber-700'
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
        </div>
      )}

      {/* Syllabus Area Coverage Grid */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Syllabus Area Coverage (A–F)
            </h3>
            <p className="text-xs text-slate-500">
              Jump straight into targeted kit drills or AI marking for any syllabus area.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mock')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] hover:text-[#9F1239] transition-colors"
          >
            Take Timed 50-Mark CBE Mock
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SYLLABUS_AREAS.map((area) => {
            const areaDrills = TOPIC_DRILLS.filter((d) => d.area === area);
            const completed = areaDrills.filter((d) => progress.drillsDone.includes(d.id)).length;
            const drillPct = Math.round((completed / Math.max(1, areaDrills.length)) * 100);
            const accPct = getAreaPercentage(progress.areaStats, area);
            const isBelowPass = accPct !== null ? accPct < 50 : progress.weakAreas.includes(area);
            const weakStatus = weakStatusByArea.get(area);
            const isOverdueWeak = Boolean(weakStatus?.isOverdue);

            return (
              <div
                key={area}
                className={`p-3.5 rounded-lg border flex flex-col justify-between gap-3 transition-colors ${
                  isOverdueWeak
                    ? 'border-amber-300 bg-amber-50/30 hover:border-amber-400'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 truncate">
                      {SYLLABUS_AREA_NAMES[area]}
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums shrink-0 ${
                        accPct === null
                          ? 'text-slate-500'
                          : accPct >= 50
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {accPct !== null ? `${accPct}%` : `${completed}/${areaDrills.length}`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isBelowPass ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${accPct ?? drillPct}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`truncate tabular-nums ${
                      isOverdueWeak
                        ? 'text-rose-700 font-semibold'
                        : isBelowPass
                          ? 'text-amber-700 font-medium'
                          : 'text-slate-500'
                    }`}
                  >
                    {isOverdueWeak && weakStatus
                      ? `Overdue >48h · ${formatHoursAgo(weakStatus.hoursSincePractice)}`
                      : accPct !== null
                        ? accPct >= 50
                          ? 'Above 50% pass'
                          : 'Below 50% pass'
                        : `${drillPct}% drilled`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPracticeArea(area)}
                    className="font-semibold text-slate-900 hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0"
                  >
                    Practice Area {area} →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 14-Day Checklist */}
      <div
        ref={planSectionRef}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              14-Day ACCA MA High-Yield Execution Checklist
            </h3>
            <p className="text-xs text-slate-500">
              Check off each day as you complete readings, sandbox simulations, and exam kit questions.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetPlan}
            className="text-xs font-semibold text-slate-500 hover:text-rose-700 transition-colors"
          >
            Reset Checklist
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PLAN_14.map((item) => {
            const done = progress.planDone.includes(item.d);
            return (
              <label
                key={item.d}
                className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                  done
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-white border-slate-200 hover:border-slate-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => onTogglePlanDay(item.d)}
                  className="mt-0.5 w-4 h-4 rounded accent-emerald-600 cursor-pointer shrink-0"
                />
                <div className="text-xs space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <span>Day {item.d}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600">Area {item.a}</span>
                    {done && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-auto shrink-0" />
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
      </div>
    </div>
  );
}
