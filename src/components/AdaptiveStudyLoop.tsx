import { useState } from 'react';
import {
  SearchCheck,
  CalendarRange,
  Layers,
  Timer,
  PenTool,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import type { StudyProgressState, SyllabusArea } from '../types/acca';
import { computeReadinessScore, findPriorityArea } from '../utils/progressMetrics';

type LoopStepKey = 'diagnose' | 'plan' | 'practise' | 'rehearse' | 'marked';

interface AdaptiveStudyLoopProps {
  progress: StudyProgressState;
  onStartDiagnostic: () => void;
  onFocusPlan: () => void;
  onPracticeArea: (area: SyllabusArea) => void;
  onStartMock: () => void;
  onStartAiMarking: (area: SyllabusArea) => void;
}

interface LoopNodeMeta {
  key: LoopStepKey;
  label: string;
  shortDesc: string;
  detail: string;
  cta: string;
  icon: typeof SearchCheck;
  angleDeg: number; // Position around orbit (0 = top)
}

const LOOP_NODES: LoopNodeMeta[] = [
  {
    key: 'diagnose',
    label: 'Diagnose',
    shortDesc: 'Map your Areas A–F',
    detail:
      'Take a quick 12-question baseline across all 6 ACCA MA syllabus areas so your readiness score comes from real answers, not guesswork.',
    cta: 'Take 12-Q Diagnostic',
    icon: SearchCheck,
    angleDeg: 0,
  },
  {
    key: 'plan',
    label: 'Plan',
    shortDesc: 'Daily plan around gaps',
    detail:
      'Automatically target your lowest-scoring section below the 50% pass line and check off high-yield daily study blocks.',
    cta: 'View Today’s Plan',
    icon: CalendarRange,
    angleDeg: 72,
  },
  {
    key: 'practise',
    label: 'Practise',
    shortDesc: 'Targeted kit drills',
    detail:
      'Drill BPP & Kaplan style Objective Tests and interactive sandbox labs specifically on your weakest syllabus area.',
    cta: 'Launch Targeted Drill',
    icon: Layers,
    angleDeg: 144,
  },
  {
    key: 'rehearse',
    label: 'Rehearse',
    shortDesc: 'Timed CBE mock',
    detail:
      'Sit a 60-minute 50-mark CBE mock with Section A Objective Tests and 3 compulsory Section B MTQs under strict Zero Partial Marking.',
    cta: 'Start Timed Mock',
    icon: Timer,
    angleDeg: 216,
  },
  {
    key: 'marked',
    label: 'Get marked',
    shortDesc: 'AI examiner feedback',
    detail:
      'Submit your calculation or working photo to the AI Examiner for instant step-by-step marks, trap detection, and live readiness updates.',
    cta: 'Open AI Marking Mode',
    icon: PenTool,
    angleDeg: 288,
  },
];

export function AdaptiveStudyLoop({
  progress,
  onStartDiagnostic,
  onFocusPlan,
  onPracticeArea,
  onStartMock,
  onStartAiMarking,
}: AdaptiveStudyLoopProps) {
  const readiness = computeReadinessScore(progress);
  const priority = findPriorityArea(progress);

  // Recommend first incomplete step as initial selection
  const defaultKey =
    LOOP_NODES.find((n) => !progress.loopSteps[n.key])?.key ?? 'marked';
  const [selectedKey, setSelectedKey] = useState<LoopStepKey>(defaultKey);

  const activeNode = LOOP_NODES.find((n) => n.key === selectedKey) || LOOP_NODES[0];
  const completedCount = LOOP_NODES.filter((n) => progress.loopSteps[n.key]).length;

  const triggerStepAction = (key: LoopStepKey) => {
    switch (key) {
      case 'diagnose':
        onStartDiagnostic();
        break;
      case 'plan':
        onFocusPlan();
        break;
      case 'practise':
        onPracticeArea(priority.area);
        break;
      case 'rehearse':
        onStartMock();
        break;
      case 'marked':
        onStartAiMarking(priority.area);
        break;
    }
  };

  // Ring progress around center readout
  const ringR = 54;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - Math.max(0.03, readiness / 100));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
      <div className="grid lg:grid-cols-12 gap-6 items-center">
        {/* Left: Step Context & Direct Action */}
        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E]">
              5-Step Adaptive Study Loop · {completedCount}/5 Active
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 tracking-tight">
              Turn every practice session into measurable exam readiness
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Instead of passive reading and hoping on results day, cycle through all five checkpoints so your score updates from real marked answers.
            </p>
          </div>

          {/* Active Step Card */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#C8102E] text-white flex items-center justify-center shrink-0">
                  <activeNode.icon className="w-4 h-4" />
                </span>
                <div>
                  <div className="font-display font-bold text-sm text-slate-900">
                    {activeNode.label}
                  </div>
                  <div className="text-[11px] text-slate-500">{activeNode.shortDesc}</div>
                </div>
              </div>
              {progress.loopSteps[activeNode.key] ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-amber-700">Next Up</span>
              )}
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{activeNode.detail}</p>

            <button
              type="button"
              onClick={() => triggerStepAction(activeNode.key)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-xs font-semibold transition-colors"
            >
              <span>
                {activeNode.key === 'practise'
                  ? `Drill Area ${priority.area} Now`
                  : activeNode.cta}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Radial 5-Step Loop Around Live Exam Readiness Ring */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center py-2">
          <div className="relative w-[310px] h-[310px] sm:w-[340px] sm:h-[340px]">
            {/* Dashed Orbit Circle */}
            <svg
              viewBox="0 0 340 340"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <circle
                cx="170"
                cy="170"
                r="128"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.5"
                strokeDasharray="4 6"
              />
            </svg>

            {/* Center Exam Readiness Ring */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
                  <circle
                    cx="65"
                    cy="65"
                    r={ringR}
                    fill="white"
                    stroke="#E2E8F0"
                    strokeWidth="9"
                  />
                  <circle
                    cx="65"
                    cy="65"
                    r={ringR}
                    fill="none"
                    stroke={readiness >= 50 ? '#059669' : '#C8102E'}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-display text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
                    {readiness}%
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mt-1">
                    Exam Readiness
                  </span>
                </div>
              </div>
            </div>

            {/* 5 Interactive Orbit Nodes */}
            {LOOP_NODES.map((node) => {
              const rad = ((node.angleDeg - 90) * Math.PI) / 180;
              // Percentage coords relative to 340x340 box, orbit radius = 128/340 = 37.65%
              const leftPct = 50 + 37.65 * Math.cos(rad);
              const topPct = 50 + 37.65 * Math.sin(rad);
              const isSelected = node.key === selectedKey;
              const isDone = progress.loopSteps[node.key];
              const Icon = node.icon;

              return (
                <button
                  key={node.key}
                  type="button"
                  onClick={() => setSelectedKey(node.key)}
                  onDoubleClick={() => triggerStepAction(node.key)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group focus:outline-none"
                >
                  <div
                    className={`relative w-12 h-12 rounded-xl flex items-center justify-center border transition-all duration-150 ${
                      isSelected
                        ? 'bg-[#C8102E] border-[#C8102E] text-white shadow-md scale-105'
                        : isDone
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:border-emerald-500'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400 shadow-xs'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {isDone && !isSelected && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                        <CheckCircle2 className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-bold whitespace-nowrap px-1.5 py-0.5 rounded bg-white/95 ${
                      isSelected ? 'text-[#C8102E]' : 'text-slate-800'
                    }`}
                  >
                    {node.label}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] font-mono text-slate-400 text-center mt-1">
            LIVE LEARNER SCORE · UPDATES AUTOMATICALLY FROM YOUR OWN ANSWERS
          </p>
        </div>
      </div>
    </div>
  );
}
