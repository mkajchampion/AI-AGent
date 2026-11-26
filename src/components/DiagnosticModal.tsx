import { useMemo, useState } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  SearchCheck,
} from 'lucide-react';
import { EXAM_KIT_BANK, SYLLABUS_AREA_NAMES } from '../data/accaData';
import type { AreaStatsMap, QuizQuestion, SyllabusArea } from '../types/acca';
import { createEmptyAreaStats, SYLLABUS_AREAS } from '../utils/progressMetrics';

interface DiagnosticModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: (result: {
    earned: number;
    max: number;
    areaDeltas: AreaStatsMap;
    missedAreas: SyllabusArea[];
  }) => void;
  onPracticeArea: (area: SyllabusArea) => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function buildDiagnosticQuestions(): Array<QuizQuestion & { area: SyllabusArea }> {
  const picked: Array<QuizQuestion & { area: SyllabusArea }> = [];
  for (const area of SYLLABUS_AREAS) {
    const pool = EXAM_KIT_BANK.filter((q) => q.area === area);
    for (const q of pool.slice(0, 2)) {
      picked.push({ ...q, area });
    }
  }
  return picked;
}

export function DiagnosticModal({
  open,
  onClose,
  onComplete,
  onPracticeArea,
}: DiagnosticModalProps) {
  const questions = useMemo(() => buildDiagnosticQuestions(), []);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[][]>(() => questions.map(() => []));
  const [finished, setFinished] = useState(false);

  if (!open) return null;

  const current = questions[idx];
  const isMulti = current && (current.type === 'multi' || current.ans.length > 1);
  const selected = answers[idx] || [];
  const answeredCount = answers.filter((a) => a.length > 0).length;

  const toggleOpt = (optIndex: number) => {
    setAnswers((prev) =>
      prev.map((curr, qIdx) => {
        if (qIdx !== idx) return curr;
        if (isMulti) {
          return curr.includes(optIndex)
            ? curr.filter((x) => x !== optIndex)
            : [...curr, optIndex];
        }
        return [optIndex];
      })
    );
  };

  const computeOutcome = () => {
    const areaDeltas = createEmptyAreaStats();
    let earned = 0;
    let max = 0;
    const missedSet = new Set<SyllabusArea>();

    questions.forEach((q, qi) => {
      const m = q.marks ?? 2;
      max += m;
      areaDeltas[q.area].total += m;
      const u = [...(answers[qi] || [])].sort((a, b) => a - b).join(',');
      const a = [...q.ans].sort((x, y) => x - y).join(',');
      if (u === a) {
        earned += m;
        areaDeltas[q.area].right += m;
      } else {
        missedSet.add(q.area);
      }
    });

    return {
      earned,
      max,
      areaDeltas,
      missedAreas: Array.from(missedSet),
    };
  };

  const handleSubmit = () => {
    const outcome = computeOutcome();
    onComplete(outcome);
    setFinished(true);
  };

  const handleRestart = () => {
    setIdx(0);
    setAnswers(questions.map(() => []));
    setFinished(false);
  };

  const summary = finished ? computeOutcome() : null;
  const pct = summary ? Math.round((summary.earned / Math.max(1, summary.max)) * 100) : 0;
  const weakestArea = summary
    ? [...SYLLABUS_AREAS].sort(
        (a, b) =>
          summary.areaDeltas[a].right / Math.max(1, summary.areaDeltas[a].total) -
          summary.areaDeltas[b].right / Math.max(1, summary.areaDeltas[b].total)
      )[0]
    : 'C';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <SearchCheck className="w-5 h-5 text-[#FB7185] shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-bold text-sm truncate">
                ACCA MA (F2) 12-Question Baseline Diagnostic
              </div>
              <div className="text-[11px] text-slate-300">
                2 questions per Syllabus Area A–F · Updates your Readiness Gauge &amp; Study Plan
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close diagnostic"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6">
          {!finished && current ? (
            <div className="space-y-5">
              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-semibold text-slate-900">
                    Question {idx + 1} of {questions.length} · Area {current.area}
                  </span>
                  <span className="text-slate-500">
                    {answeredCount}/{questions.length} answered
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#C8102E] transition-all duration-200"
                    style={{ width: `${((idx + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Question */}
              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  {SYLLABUS_AREA_NAMES[current.area]} · {isMulti ? 'Select TWO' : 'Select ONE'}
                </div>
                <h4 className="font-display font-bold text-base text-slate-900 leading-snug">
                  {current.q}
                </h4>
              </div>

              {/* Options */}
              <div className="space-y-2">
                {current.opts.map((opt, oi) => {
                  const chosen = selected.includes(oi);
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => toggleOpt(oi)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border text-sm font-medium flex items-center gap-3 transition-colors ${
                        chosen
                          ? 'border-[#C8102E] bg-[#FEF2F2] text-[#881337]'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                          chosen ? 'bg-[#C8102E] text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {LETTERS[oi]}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : summary ? (
            <div className="space-y-5 tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">Diagnostic Baseline Score</div>
                  <div className="font-display text-3xl font-extrabold text-slate-900">
                    {pct}%{' '}
                    <span className="text-sm font-mono font-semibold text-slate-500">
                      ({summary.earned}/{summary.max} marks)
                    </span>
                  </div>
                </div>
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                    pct >= 50
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-900 border border-amber-200'
                  }`}
                >
                  {pct >= 50 ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Above 50% Pass Line
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Priority Gaps Identified
                    </>
                  )}
                </div>
              </div>

              {/* Per-Area Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SYLLABUS_AREAS.map((area) => {
                  const stat = summary.areaDeltas[area];
                  const areaPct = Math.round((stat.right / Math.max(1, stat.total)) * 100);
                  const ok = areaPct >= 50;
                  return (
                    <div
                      key={area}
                      className={`p-3 rounded-xl border ${
                        ok
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : 'bg-amber-50/60 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">Area {area}</span>
                        {ok ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-amber-600" />
                        )}
                      </div>
                      <div
                        className={`font-mono text-xl font-extrabold mt-1 ${
                          ok ? 'text-emerald-700' : 'text-amber-800'
                        }`}
                      >
                        {areaPct}%
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {stat.right}/{stat.total} marks
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Retake Diagnostic
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800"
                  >
                    View Readiness Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPracticeArea(weakestArea);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-xs font-semibold"
                  >
                    <span>Start Area {weakestArea} Drill</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Navigation (only during quiz) */}
        {!finished && (
          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-xs font-semibold text-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            {idx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors"
              >
                Next Question
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Grade Baseline Diagnostic
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
