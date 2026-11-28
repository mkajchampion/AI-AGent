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
import { findPriorityArea } from '../utils/progressMetrics';

type LoopStepKey = 'diagnose' | 'plan' | 'practise' | 'rehearse' | 'marked';

interface AdaptiveStudyLoopProps {
  progress: StudyProgressState;
  onStartDiagnostic: () => void;
  onFocusPlan: () => void;
  onPracticeArea: (area: SyllabusArea) => void;
  onStartMock: () => void;
  onStartAiMarking: (area: SyllabusArea) => void;
}

interface LoopStepMeta {
  key: LoopStepKey;
  index: string;
  label: string;
  shortDesc: string;
  detail: string;
  cta: string;
  icon: typeof SearchCheck;
}

const LOOP_STEPS: LoopStepMeta[] = [
  {
    key: 'diagnose',
    index: '01',
    label: 'Diagnose',
    shortDesc: 'Benchmark A–F',
    detail:
      'Complete a personalized 12-question baseline across Areas A–F so your readiness score reflects graded exam performance.',
    cta: 'Take Unique 12-Q Diagnostic',
    icon: SearchCheck,
  },
  {
    key: 'plan',
    index: '02',
    label: 'Plan',
    shortDesc: 'Target gaps',
    detail:
      'Prioritise sections below the 50% pass line and check off daily high-yield study blocks on your 14-day schedule.',
    cta: 'Jump to 14-Day Checklist',
    icon: CalendarRange,
  },
  {
    key: 'practise',
    index: '03',
    label: 'Practise',
    shortDesc: 'Targeted drills',
    detail:
      'Drill BPP & Kaplan style Objective Tests, step-by-step Deep Dive math, and interactive labs on your weakest area.',
    cta: 'Launch Targeted Drill',
    icon: Layers,
  },
  {
    key: 'rehearse',
    index: '04',
    label: 'Rehearse',
    shortDesc: 'Timed CBE mock',
    detail:
      'Sit a timed 50-mark CBE mock combining Section A Objective Tests with 3 compulsory 10-mark Section B MTQs.',
    cta: 'Start Timed CBE Mock',
    icon: Timer,
  },
  {
    key: 'marked',
    index: '05',
    label: 'Get marked',
    shortDesc: 'AI examiner feedback',
    detail:
      'Submit your written workings or a photo of calculations for instant ACCA step-by-step marking and trap detection.',
    cta: 'Open AI Marking Mode',
    icon: PenTool,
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
  const priority = findPriorityArea(progress);
  const defaultKey = LOOP_STEPS.find((s) => !progress.loopSteps[s.key])?.key ?? 'marked';
  const [selectedKey, setSelectedKey] = useState<LoopStepKey>(defaultKey);

  const activeStep = LOOP_STEPS.find((s) => s.key === selectedKey) || LOOP_STEPS[0];
  const completedCount = LOOP_STEPS.filter((s) => progress.loopSteps[s.key]).length;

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

  return (
    <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-base text-slate-900">
            5-Step Adaptive Study Workflow
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Select any checkpoint to launch your next highest-impact study action.
          </p>
        </div>
        <div className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
          {completedCount} / 5 completed
        </div>
      </div>

      {/* Horizontal 5-Stage Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
        {LOOP_STEPS.map((step) => {
          const isDone = progress.loopSteps[step.key];
          const isSelected = step.key === selectedKey;
          const Icon = step.icon;

          return (
            <button
              key={step.key}
              type="button"
              onClick={() => setSelectedKey(step.key)}
              onDoubleClick={() => triggerStepAction(step.key)}
              className={`text-left px-4 py-4 transition-colors focus-visible:outline-2 focus-visible:outline-[#C8102E] ${
                isSelected
                  ? 'bg-slate-900 text-white'
                  : 'bg-white hover:bg-slate-50 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums ${
                    isSelected ? 'text-rose-300' : isDone ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {step.index}
                </span>
                {isDone ? (
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-emerald-400' : 'text-emerald-600'
                    }`}
                  />
                ) : (
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                )}
              </div>
              <div className="font-display font-bold text-sm mt-2 truncate">{step.label}</div>
              <div
                className={`text-xs mt-0.5 truncate ${
                  isSelected ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {step.shortDesc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Contextual Action Bar for Selected Step */}
      <div className="px-6 py-3.5 bg-slate-50/80 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-900">
              {activeStep.index}. {activeStep.label}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span
              className={`font-medium ${
                progress.loopSteps[activeStep.key] ? 'text-emerald-700' : 'text-amber-800'
              }`}
            >
              {progress.loopSteps[activeStep.key] ? 'Completed' : 'Next recommended step'}
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">{activeStep.detail}</p>
        </div>

        <button
          type="button"
          onClick={() => triggerStepAction(activeStep.key)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>
            {activeStep.key === 'practise'
              ? `Drill Area ${priority.area} Now`
              : activeStep.cta}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
