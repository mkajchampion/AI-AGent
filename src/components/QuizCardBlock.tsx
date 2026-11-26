import { useState } from 'react';
import { Check, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { AreaStatsMap, QuizSet, SyllabusArea } from '../types/acca';
import { createEmptyAreaStats } from '../utils/progressMetrics';

interface QuizCardBlockProps {
  quizSet: QuizSet;
  onGraded: (
    earned: number,
    maxPts: number,
    missedAreas: SyllabusArea[],
    areaDeltas: AreaStatsMap,
    title: string
  ) => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function QuizCardBlock({ quizSet, onGraded }: QuizCardBlockProps) {
  const [selections, setSelections] = useState<number[][]>(() =>
    quizSet.questions.map(() => [])
  );
  const [graded, setGraded] = useState(false);
  const [score, setScore] = useState<{ earned: number; max: number } | null>(null);

  const toggleOption = (qIndex: number, optIndex: number, isMulti: boolean) => {
    if (graded) return;
    setSelections((prev) =>
      prev.map((curr, idx) => {
        if (idx !== qIndex) return curr;
        if (isMulti) {
          return curr.includes(optIndex)
            ? curr.filter((x) => x !== optIndex)
            : [...curr, optIndex];
        }
        return [optIndex];
      })
    );
  };

  const handleGrade = () => {
    if (graded) return;
    let earned = 0;
    let maxPts = 0;
    const missed: SyllabusArea[] = [];
    const areaDeltas = createEmptyAreaStats();

    quizSet.questions.forEach((q, qi) => {
      const m = q.marks ?? 2;
      maxPts += m;
      if (q.area) {
        areaDeltas[q.area].total += m;
      }
      const userSorted = [...selections[qi]].sort((a, b) => a - b).join(',');
      const ansSorted = [...q.ans].sort((a, b) => a - b).join(',');
      if (userSorted === ansSorted) {
        earned += m;
        if (q.area) {
          areaDeltas[q.area].right += m;
        }
      } else if (q.area && !missed.includes(q.area)) {
        missed.push(q.area);
      }
    });

    setGraded(true);
    setScore({ earned, max: maxPts });
    onGraded(earned, maxPts, missed, areaDeltas, quizSet.title);
  };

  const answeredCount = selections.filter((s) => s.length > 0).length;

  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900 text-white">
        <div className="font-display font-semibold text-xs tracking-tight">
          {quizSet.title}
        </div>
        <div className="text-[11px] text-slate-300 tabular-nums">
          {quizSet.questions.length} {quizSet.questions.length === 1 ? 'Question' : 'Questions'} · Zero Partial Marking
        </div>
      </div>

      <div className="divide-y divide-slate-200">
        {quizSet.questions.map((q, qi) => {
          const isMulti = q.type === 'multi' || q.ans.length > 1;
          const userSel = selections[qi] || [];
          const ansSorted = [...q.ans].sort((a, b) => a - b).join(',');
          const userSorted = [...userSel].sort((a, b) => a - b).join(',');
          const isCorrect = graded && userSorted === ansSorted;
          const marks = q.marks ?? 2;

          return (
            <div key={qi} className="p-4 bg-white space-y-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-slate-900 leading-snug">
                  <span className="font-mono font-semibold text-[#C8102E] mr-1.5">
                    Q{qi + 1}.
                  </span>
                  {q.q}
                </p>
                <span className="text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                  {q.ref ? `${q.ref} · ` : ''}
                  {isMulti ? 'Select TWO' : `${marks} marks`}
                </span>
              </div>

              <div className="space-y-1.5">
                {q.opts.map((opt, oi) => {
                  const selected = userSel.includes(oi);
                  const isAnswer = q.ans.includes(oi);
                  let optionStyle =
                    'border-slate-200 bg-white text-slate-800 hover:border-slate-400';

                  if (graded) {
                    if (isAnswer) {
                      optionStyle = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                    } else if (selected && !isAnswer) {
                      optionStyle = 'border-rose-600 bg-rose-50 text-rose-950';
                    } else {
                      optionStyle = 'border-slate-200 bg-slate-50/50 text-slate-500';
                    }
                  } else if (selected) {
                    optionStyle = 'border-[#C8102E] bg-[#FEF2F2] text-[#881337]';
                  }

                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={graded}
                      onClick={() => toggleOption(qi, oi, isMulti)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg border text-[13px] font-medium flex items-center gap-3 transition-colors duration-150 ${optionStyle} ${
                        graded ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                          graded && isAnswer
                            ? 'bg-emerald-600 text-white'
                            : graded && selected && !isAnswer
                              ? 'bg-rose-600 text-white'
                              : selected
                                ? 'bg-[#C8102E] text-white'
                                : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {LETTERS[oi]}
                      </span>
                      <span className="flex-1 leading-snug">{opt}</span>
                      {graded && isAnswer && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {graded && selected && !isAnswer && (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {graded && (
                <div
                  className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                    isCorrect
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50/70 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    {isCorrect ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-700" />
                        <span>
                          Correct · +{marks}/{marks} marks
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-rose-700" />
                        <span>
                          Incorrect · 0/{marks} marks (Zero Partial Marking)
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-slate-800 leading-relaxed">
                    <span className="font-semibold">Worked Solution: </span>
                    {q.exp}
                  </p>
                  {q.trap && (
                    <p className="text-amber-950 bg-amber-50 border border-amber-200/80 rounded-md px-2.5 py-1.5 flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        <span className="font-semibold">Examiner Trap: </span>
                        {q.trap}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
        {!graded ? (
          <>
            <span className="text-xs text-slate-500 tabular-nums">
              {answeredCount} of {quizSet.questions.length} answered
            </span>
            <button
              type="button"
              onClick={handleGrade}
              className="px-4 py-2 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              {quizSet.questions.length > 1 ? 'Submit All & Grade' : 'Check Answer'}
            </button>
          </>
        ) : (
          <div className="w-full flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium">Graded against ACCA CBE standard</span>
            {score && (
              <span
                className={`font-mono font-bold tabular-nums ${
                  score.earned >= score.max / 2 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                Score: {score.earned}/{score.max} (
                {Math.round((score.earned / Math.max(1, score.max)) * 100)}%)
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
