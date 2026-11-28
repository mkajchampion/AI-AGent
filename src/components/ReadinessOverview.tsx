import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  TrendingUp,
  SearchCheck,
  AlertTriangle,
  PenTool,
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
  onStartAiMarking?: (area: SyllabusArea) => void;
  compact?: boolean;
}

const AREA_SHORT_LABELS: Record<SyllabusArea, string> = {
  A: 'Costing',
  B: 'Stats',
  C: 'Techniques',
  D: 'Budgeting',
  E: 'Variances',
  F: 'Performance',
};

const AREA_EXAM_WEIGHTS: Record<SyllabusArea, number> = {
  A: 10,
  B: 15,
  C: 25,
  D: 20,
  E: 15,
  F: 15,
};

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
  onStartAiMarking,
  compact = false,
}: ReadinessOverviewProps) {
  const [editingDate, setEditingDate] = useState(false);
  const readiness = computeReadinessScore(progress);
  const weeklyDelta = readiness - progress.weekStartReadiness;
  const priority = findPriorityArea(progress);
  const [inspectedArea, setInspectedArea] = useState<SyllabusArea | null>(null);
  const daysLeft = getDaysUntilExam(progress.examDate);
  const abovePass = readiness >= 50;
  const ptsToPass = Math.max(0, 50 - readiness);

  const activeArea = inspectedArea ?? priority.area;
  const activePct = getAreaPercentage(progress.areaStats, activeArea);
  const activeStat = progress.areaStats[activeArea];

  // Precision 220° arc gauge centered cleanly with zero text-to-arc overlap
  // Angle 0° = 12 o'clock (exact 50% pass line); sweep from -110° (0%) to +110° (100%)
  const cx = 110;
  const cy = 108;
  const radius = 76;
  const startAngle = -110;
  const totalSweep = 220;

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

  const trackPath = describeArc(startAngle, startAngle + totalSweep);
  const valAngleEnd = startAngle + (Math.max(1.5, readiness) / 100) * totalSweep;
  const valuePath = describeArc(startAngle, valAngleEnd);
  const passOuter = polarToCartesian(0, radius + 10);
  const passInner = polarToCartesian(0, radius - 10);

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

          {/* Truthful Mini A-F Bar Strip */}
          <div className="hidden md:flex items-end gap-1.5 h-9 px-3 border-l border-slate-200">
            {SYLLABUS_AREAS.map((area) => {
              const pct = getAreaPercentage(progress.areaStats, area);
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
                            : pct > 0
                              ? 'bg-amber-500 group-hover:bg-amber-600'
                              : 'bg-rose-500'
                      }`}
                      style={{ height: pct === null ? '2px' : pct === 0 ? '3px' : `${pct}%` }}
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors whitespace-nowrap"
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
    <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* Top Identity & Metadata Header Bar (Clean unboxed typography, zero pills) */}
      <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            {getGreeting()}, {studentName}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
              <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              {progress.streakDays}-day streak
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span
              className={`inline-flex items-center gap-1 font-mono font-medium ${
                weeklyDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              {weeklyDelta >= 0 ? `+${weeklyDelta}` : weeklyDelta} pts this week
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            {editingDate ? (
              <input
                type="date"
                value={progress.examDate}
                onChange={(e) => {
                  onUpdateExamDate(e.target.value);
                  setEditingDate(false);
                }}
                onBlur={() => setEditingDate(false)}
                autoFocus
                className="font-mono text-xs text-slate-900 border border-slate-300 rounded px-1.5 py-0.5 focus:outline-none focus:border-[#C8102E]"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingDate(true)}
                className="inline-flex items-center gap-1 text-slate-700 hover:text-[#C8102E] font-medium transition-colors"
                title="Click to update your target ACCA MA sitting date"
              >
                <Calendar className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                <span>
                  MA Sitting:{' '}
                  {daysLeft !== null
                    ? daysLeft >= 0
                      ? `${daysLeft} days left`
                      : 'Sitting passed'
                    : 'Set target date'}
                </span>
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onStartDiagnostic}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 hover:border-slate-900 bg-white text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <SearchCheck className="w-3.5 h-3.5 text-[#C8102E]" />
          <span>{progress.diagnosticDone ? 'Retake Unique 12-Q Diagnostic' : 'Take Unique 12-Q Diagnostic'}</span>
        </button>
      </div>

      {/* Main Split Analytics Canvas */}
      <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
        {/* Left 5 cols: Precision Readiness Gauge */}
        <div className="lg:col-span-5 p-6 flex flex-col items-center justify-between gap-4">
          <div className="w-full flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">Overall Readiness</span>
            <span className="text-slate-500 tabular-nums">Pass mark: 50%</span>
          </div>

          <div className="flex flex-col items-center w-full max-w-[260px]">
            {/* Gauge SVG — strictly arc + center percentage + top pass tick (ZERO lower-arc text collision) */}
            <svg
              viewBox="0 0 220 154"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={`Exam readiness ${readiness} percent against 50 percent ACCA pass line`}
            >
              {/* Track */}
              <path
                d={trackPath}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* Progress Arc */}
              {readiness > 0 && (
                <path
                  d={valuePath}
                  fill="none"
                  stroke={gaugeColor}
                  strokeWidth="14"
                  strokeLinecap="round"
                />
              )}
              {/* Exact 50% Pass Line Tick */}
              <line
                x1={passOuter.x}
                y1={passOuter.y}
                x2={passInner.x}
                y2={passInner.y}
                stroke="#0F172A"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <text
                x={cx}
                y="14"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fill="#475569"
              >
                50% Pass
              </text>

              {/* Center Readout — safely positioned inside r=76 cavity */}
              <text
                x={cx}
                y="102"
                textAnchor="middle"
                fontSize="40"
                fontWeight="800"
                fill="#0F172A"
                className="font-display tabular-nums"
              >
                {readiness}%
              </text>
              <text
                x={cx}
                y="122"
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#64748B"
              >
                {abovePass ? 'Pass-ready pace' : 'Exam readiness'}
              </text>

              {/* 0% and 100% Scale Anchors */}
              <text x="26" y="148" textAnchor="middle" fontSize="10" fill="#94A3B8" className="font-mono">
                0%
              </text>
              <text x="194" y="148" textAnchor="middle" fontSize="10" fill="#94A3B8" className="font-mono">
                100%
              </text>
            </svg>

            {/* Explicit Semantic Status Line cleanly BELOW the arc */}
            <div
              className={`mt-2 inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                abovePass ? 'text-emerald-700' : 'text-amber-800'
              }`}
            >
              {abovePass ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>+{readiness - 50} pts above ACCA pass mark</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{ptsToPass} pts needed to reach 50% pass line</span>
                </>
              )}
            </div>
          </div>

          {/* Transparent Readiness Formula Breakdown */}
          <div className="w-full pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
            <div>
              <div className="text-slate-400">Tested Areas</div>
              <div className="font-mono font-bold text-slate-900 mt-0.5">
                {SYLLABUS_AREAS.filter((a) => progress.areaStats[a].total > 0).length} / 6
              </div>
            </div>
            <div>
              <div className="text-slate-400">Passing Areas</div>
              <div className="font-mono font-bold text-emerald-700 mt-0.5">
                {SYLLABUS_AREAS.filter((a) => {
                  const p = getAreaPercentage(progress.areaStats, a);
                  return p !== null && p >= 50;
                }).length}{' '}
                / 6
              </div>
            </div>
            <div>
              <div className="text-slate-400">CBE Marks</div>
              <div className="font-mono font-bold text-slate-900 mt-0.5">
                {progress.sessionRight}/{progress.sessionTotal}
              </div>
            </div>
          </div>
        </div>

        {/* Right 7 cols: Mathematically-Exact Sections A-F Pass-Line Bar Chart */}
        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-slate-900">Syllabus Mastery (Sections A–F)</span>
              <span className="text-slate-400 mx-2">·</span>
              <span className="text-slate-500">Click any section to inspect</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t border-dashed border-slate-600" />
                50% pass line
              </span>
            </div>
          </div>

          {/* Plot Canvas: Strict 0%–100% coordinate box separated from X-axis labels */}
          <div className="pt-4">
            <div className="flex items-stretch gap-3">
              {/* Y-Axis Scale */}
              <div className="w-8 h-44 flex flex-col justify-between items-end pr-1 font-mono text-[10px] text-slate-400 tabular-nums select-none shrink-0">
                <span className="-mt-1.5">100%</span>
                <span className="font-bold text-slate-700">50%</span>
                <span className="-mb-1.5">0%</span>
              </div>

              {/* Dedicated 0–100% Plotting Field */}
              <div className="relative flex-1 h-44 border-b border-slate-300">
                {/* Subtle Pass-Zone Tint (50% to 100%) */}
                <div
                  className="absolute inset-x-0 top-0 bg-emerald-50/40 pointer-events-none"
                  style={{ height: '50%' }}
                />

                {/* Gridlines at 100%, 75%, 25% */}
                <div className="absolute inset-x-0 top-0 border-t border-slate-200/70 pointer-events-none" />
                <div className="absolute inset-x-0 top-1/4 border-t border-slate-200/50 pointer-events-none" />
                <div className="absolute inset-x-0 top-3/4 border-t border-slate-200/50 pointer-events-none" />

                {/* Exact 50% Pass Line */}
                <div
                  className="absolute inset-x-0 border-t border-dashed border-slate-500 pointer-events-none z-10"
                  style={{ bottom: '50%' }}
                />

                {/* 6 Interactive Bar Columns */}
                <div className="relative z-20 h-full grid grid-cols-6 gap-2 sm:gap-4 px-1 sm:px-3">
                  {SYLLABUS_AREAS.map((area) => {
                    const pct = getAreaPercentage(progress.areaStats, area);
                    const isSelected = activeArea === area;
                    const isPriority = priority.area === area;
                    const isPass = pct !== null && pct >= 50;
                    const isZero = pct === 0;
                    const isUntested = pct === null;

                    const barBg = isUntested
                      ? 'bg-slate-300'
                      : isPass
                        ? 'bg-emerald-600 group-hover:bg-emerald-700'
                        : pct >= 30
                          ? 'bg-amber-500 group-hover:bg-amber-600'
                          : 'bg-[#C8102E] group-hover:bg-[#9F1239]';

                    const labelColor = isUntested
                      ? 'text-slate-400'
                      : isPass
                        ? 'text-emerald-700'
                        : pct >= 30
                          ? 'text-amber-700'
                          : 'text-[#C8102E]';

                    // Sit cleanly just above the top of each bar (overflow-visible lets 100% sit above the 100% line)
                    const labelBottomStyle =
                      isUntested || isZero ? '6px' : `calc(${pct}% + 5px)`;

                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => setInspectedArea(area)}
                        title={`${SYLLABUS_AREA_NAMES[area]} (${AREA_EXAM_WEIGHTS[area]}% exam weight) — ${pct !== null ? `${pct}%` : 'Not tested yet'}`}
                        className={`group relative h-full flex flex-col items-center justify-end rounded-t-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#C8102E] ${
                          isSelected ? 'bg-slate-900/[0.04]' : 'hover:bg-slate-900/[0.025]'
                        }`}
                      >
                        {/* Exact Percentage Readout perched directly above bar */}
                        <span
                          className={`absolute left-1/2 -translate-x-1/2 font-mono text-[11px] font-bold tabular-nums whitespace-nowrap px-1 rounded bg-white/85 ${labelColor}`}
                          style={{ bottom: labelBottomStyle }}
                        >
                          {pct !== null ? `${pct}%` : '—'}
                        </span>

                        {/* Proportional Bar (Truthful Height!) */}
                        {isUntested ? (
                          <div className="w-full max-w-[38px] border-t-2 border-dashed border-slate-300 mb-[1px]" />
                        ) : isZero ? (
                          <div className="w-full max-w-[38px] h-[3px] rounded-t-sm bg-[#C8102E]" />
                        ) : (
                          <div
                            className={`w-full max-w-[38px] rounded-t-md transition-all duration-300 ${barBg}`}
                            style={{ height: `${pct}%`, minHeight: '4px' }}
                          />
                        )}

                        {/* Subtle focus indicator dot ONLY under selected/priority baseline */}
                        {isPriority && (
                          <span className="sr-only">Priority focus area</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Separate X-Axis Row cleanly below the 0% baseline */}
            <div className="flex items-start gap-3 mt-2.5">
              <div className="w-8 shrink-0" aria-hidden="true" />
              <div className="flex-1 grid grid-cols-6 gap-2 sm:gap-4 px-1 sm:px-3">
                {SYLLABUS_AREAS.map((area) => {
                  const isSelected = activeArea === area;
                  const isPriority = priority.area === area;
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => setInspectedArea(area)}
                      className="flex flex-col items-center text-center group focus:outline-none"
                    >
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded transition-colors ${
                          isSelected
                            ? 'bg-slate-900 text-white'
                            : isPriority
                              ? 'text-[#C8102E]'
                              : 'text-slate-700 group-hover:text-slate-900'
                        }`}
                      >
                        {area}
                      </span>
                      <span className="text-[11px] text-slate-500 mt-0.5 truncate max-w-full">
                        {AREA_SHORT_LABELS[area]}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {AREA_EXAM_WEIGHTS[area]}% wt
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Inline Inspected / Priority Action Footer (Hairline separated, no nested card) */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-display font-bold text-slate-900">
                  {SYLLABUS_AREA_NAMES[activeArea]}
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    activePct === null
                      ? 'text-slate-500'
                      : activePct >= 50
                        ? 'text-emerald-700'
                        : 'text-[#C8102E]'
                  }`}
                >
                  {activePct !== null
                    ? `${activePct}% (${activeStat.right}/${activeStat.total} marks)`
                    : 'Not tested yet'}
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-500 tabular-nums">
                  {AREA_EXAM_WEIGHTS[activeArea]}% exam weight
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {activeArea === priority.area
                  ? priority.reason
                  : activePct === null
                    ? 'Take the diagnostic or start a drill to benchmark this section.'
                    : activePct >= 50
                      ? 'Above the 50% pass line — keep fresh with timed mock questions.'
                      : 'Below the 50% ACCA pass line — drill key concepts and exam traps.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onStartAiMarking && (
                <button
                  type="button"
                  onClick={() => onStartAiMarking(activeArea)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-slate-400 text-slate-700 hover:text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>AI Mark</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  !progress.diagnosticDone && activePct === null
                    ? onStartDiagnostic()
                    : onPracticeArea(activeArea)
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <span>
                  {!progress.diagnosticDone && activePct === null
                    ? 'Start Baseline Diagnostic'
                    : `Drill Area ${activeArea}`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
