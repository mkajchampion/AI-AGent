import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  TrendingUp,
  SearchCheck,
} from 'lucide-react';
import { SYLLABUS_AREA_NAMES } from '../data/accaData';
import type { StudyProgressState, SyllabusArea } from '../types/acca';
import {
  computeReadinessScore,
  findPriorityArea,
  getAreaPercentage,
  getDaysUntilExam,
  SYLLABUS_AREAS,
} from '../utils/progressMetrics';

interface ReadinessOverviewProps {
  progress: StudyProgressState;
  studentName: string;
  onPracticeArea: (area: SyllabusArea) => void;
  onStartDiagnostic: () => void;
  onUpdateExamDate: (isoDate: string) => void;
  compact?: boolean;
}

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 18) return 'Good afternoon';
  return 'Good evening';
}

export function ReadinessOverview({
  progress,
  studentName,
  onPracticeArea,
  onStartDiagnostic,
  onUpdateExamDate,
  compact = false,
}: ReadinessOverviewProps) {
  const [editingDate, setEditingDate] = useState(false);
  const readiness = computeReadinessScore(progress);
  const weeklyDelta = readiness - progress.weekStartReadiness;
  const priority = findPriorityArea(progress);
  const daysLeft = getDaysUntilExam(progress.examDate);
  const abovePass = readiness >= 50;

  // SVG semi-open circular gauge geometry (260° sweep centered so 50% sits cleanly at 12 o'clock)
  const radius = 68;
  const cx = 90;
  const cy = 90;
  const totalSweep = 260;

  const polarToCartesian = (angleDeg: number, r = radius) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const describeArc = (fromDeg: number, toDeg: number) => {
    const start = polarToCartesian(fromDeg);
    const end = polarToCartesian(toDeg);
    const largeArc = toDeg - fromDeg > 180 ? 1 : 0;
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  const centeredStart = -130;
  const centeredTrack = describeArc(centeredStart, centeredStart + totalSweep);
  const centeredValEnd = centeredStart + (Math.max(2, readiness) / 100) * totalSweep;
  const centeredValPath = describeArc(centeredStart, centeredValEnd);
  const passOuter = polarToCartesian(0, radius + 9);
  const passInner = polarToCartesian(0, radius - 9);

  const gaugeColor = abovePass ? '#059669' : readiness >= 30 ? '#D97706' : '#C8102E';

  if (compact) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 min-w-0">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-mono text-xs font-extrabold tabular-nums ${
                abovePass
                  ? 'border-emerald-600 text-emerald-700 bg-emerald-50/70'
                  : 'border-[#C8102E] text-[#C8102E] bg-rose-50/70'
              }`}
            >
              {readiness}%
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900">
                {abovePass ? 'Above 50% Pass Line' : 'Exam Readiness'}
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-2 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3 h-3 text-amber-500" />
                  {progress.streakDays}d streak
                </span>
                {weeklyDelta !== 0 && (
                  <span className={weeklyDelta > 0 ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                    {weeklyDelta > 0 ? `+${weeklyDelta}` : weeklyDelta} pts/wk
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Mini A-F Bar Strip */}
          <div className="hidden md:flex items-end gap-1.5 h-9 px-3 border-l border-slate-200">
            {SYLLABUS_AREAS.map((area) => {
              const pct = getAreaPercentage(progress.areaStats, area);
              const heightPct = pct !== null ? Math.max(18, pct) : 14;
              const isFocus = priority.area === area;
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => onPracticeArea(area)}
                  title={`${SYLLABUS_AREA_NAMES[area]}: ${pct !== null ? `${pct}%` : 'Not tested yet'}`}
                  className="group flex flex-col items-center gap-0.5"
                >
                  <div className="w-5 h-6 bg-slate-100 rounded-sm flex items-end overflow-hidden relative">
                    <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-400/70 pointer-events-none" />
                    <div
                      className={`w-full rounded-t-sm transition-all ${
                        pct === null
                          ? 'bg-slate-300'
                          : pct >= 50
                            ? 'bg-emerald-500 group-hover:bg-emerald-600'
                            : 'bg-amber-500 group-hover:bg-amber-600'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold leading-none ${
                      isFocus ? 'text-[#C8102E]' : 'text-slate-500'
                    }`}
                  >
                    {area}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!progress.diagnosticDone ? (
            <button
              type="button"
              onClick={onStartDiagnostic}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <SearchCheck className="w-3.5 h-3.5" />
              Take Diagnostic
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onPracticeArea(priority.area)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>
                Focus: Area {priority.area}
                {priority.pct !== null ? ` (${priority.pct}%)` : ''}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
      {/* Top Greeting + Streak + Exam Countdown Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-display text-xl font-bold text-slate-900 tracking-tight">
            {getGreeting()}, {studentName}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            One readiness score, one 50% ACCA pass line, and your highest-impact next action.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-800 tabular-nums">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>{progress.streakDays}-day streak</span>
          </div>

          {editingDate ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-300">
              <input
                type="date"
                value={progress.examDate}
                onChange={(e) => {
                  onUpdateExamDate(e.target.value);
                  setEditingDate(false);
                }}
                onBlur={() => setEditingDate(false)}
                autoFocus
                className="font-mono text-xs text-slate-900 focus:outline-none"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingDate(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 font-semibold text-slate-700 transition-colors tabular-nums"
              title="Click to change your target ACCA MA sitting date"
            >
              <Calendar className="w-3.5 h-3.5 text-[#C8102E]" />
              <span>
                MA Sitting ·{' '}
                {daysLeft !== null
                  ? daysLeft >= 0
                    ? `${daysLeft} days`
                    : 'Exam passed'
                  : 'Set date'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Readiness Gauge (Left) + Sections A-F Pass-Line Bar Chart (Right) */}
      <div className="grid lg:grid-cols-12 gap-6 items-center">
        {/* Left: Circular Readiness Gauge */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center py-2 space-y-3">
          <div className="relative w-48 h-44 flex items-center justify-center">
            <svg viewBox="0 0 180 175" className="w-full h-full overflow-visible">
              {/* Background Track */}
              <path
                d={centeredTrack}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* Progress Arc */}
              <path
                d={centeredValPath}
                fill="none"
                stroke={gaugeColor}
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* 50% Pass Line Tick */}
              <line
                x1={passOuter.x}
                y1={passOuter.y}
                x2={passInner.x}
                y2={passInner.y}
                stroke="#0F172A"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <text
                x="90"
                y="8"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="#475569"
                letterSpacing="0.06em"
              >
                PASS 50%
              </text>
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center pt-3">
              <div className="font-display text-4xl font-extrabold text-slate-900 tabular-nums tracking-tight leading-none">
                {readiness}
                <span className="text-xl font-bold text-slate-500">%</span>
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-1">
                {abovePass ? 'Ready to Pass' : 'Exam Readiness'}
              </div>
              <div
                className={`mt-1.5 inline-flex items-center gap-1 text-xs font-semibold ${
                  abovePass ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {abovePass && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{abovePass ? 'Above the pass line' : 'Target: 50% CBE pass'}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
            <span
              className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums ${
                weeklyDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              {weeklyDelta >= 0 ? `+${weeklyDelta}` : weeklyDelta} pts this week
            </span>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={onStartDiagnostic}
              className="font-semibold text-[#C8102E] hover:text-[#9F1239] transition-colors"
            >
              {progress.diagnosticDone ? 'Retake 12-Q Diagnostic' : 'Take 12-Q Diagnostic →'}
            </button>
          </div>
        </div>

        {/* Right: Sections A-F Pass-Line Chart */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold uppercase tracking-wider text-slate-500">
              Sections A–F · Latest Mastery Check
            </span>
            <span className="font-mono text-slate-500">— — pass line 50%</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 pt-5">
            <div className="relative h-44 flex items-end justify-between gap-2 sm:gap-4 px-1 sm:px-3">
              {/* 50% Dashed Pass Line */}
              <div
                className="absolute inset-x-0 border-t border-dashed border-slate-400 pointer-events-none z-10"
                style={{ bottom: '50%' }}
              />

              {SYLLABUS_AREAS.map((area) => {
                const pct = getAreaPercentage(progress.areaStats, area);
                const isPriority = priority.area === area;
                const barHeight = pct !== null ? Math.max(10, pct) : 8;
                const barColor =
                  pct === null
                    ? 'bg-slate-200'
                    : pct >= 50
                      ? 'bg-emerald-500 group-hover:bg-emerald-600'
                      : 'bg-amber-500 group-hover:bg-amber-600';

                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => onPracticeArea(area)}
                    className="group flex-1 h-full flex flex-col items-center justify-end gap-1.5 focus:outline-none"
                    title={`${SYLLABUS_AREA_NAMES[area]} — Click to practice`}
                  >
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        pct === null
                          ? 'text-slate-400'
                          : pct >= 50
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {pct !== null ? `${pct}%` : '—'}
                    </span>

                    <div className="w-full max-w-[44px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-md transition-all duration-300 ${barColor} ${
                          isPriority ? 'ring-2 ring-offset-2 ring-amber-500/80' : ''
                        }`}
                        style={{ height: `${barHeight}%` }}
                      />
                    </div>

                    <span
                      className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center transition-colors ${
                        isPriority
                          ? 'bg-amber-500 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 group-hover:border-slate-400'
                      }`}
                    >
                      {area}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority Focus Action Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5 text-xs min-w-0">
              <span className="font-mono font-bold px-2.5 py-1 rounded-md bg-amber-100 text-amber-950 shrink-0 tabular-nums">
                Area {priority.area}
                {priority.pct !== null ? ` · ${priority.pct}%` : ''}
              </span>
              <span className="text-slate-700 font-medium truncate">{priority.reason}</span>
            </div>

            <button
              type="button"
              onClick={() =>
                !progress.diagnosticDone
                  ? onStartDiagnostic()
                  : onPracticeArea(priority.area)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <span>
                {!progress.diagnosticDone
                  ? 'Start Baseline Diagnostic'
                  : `Drill Area ${priority.area}`}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
