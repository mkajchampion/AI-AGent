import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Flag,
  Table2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { EXAM_KIT_BANK, SECTION_B_MTQ_BANK } from '../data/accaData';
import type { AreaStatsMap, QuizQuestion, SyllabusArea } from '../types/acca';
import { createEmptyAreaStats } from '../utils/progressMetrics';

interface MockItem extends QuizQuestion {
  section: string;
  scenario: string;
  marks: number;
  area: SyllabusArea;
}

interface MockExamViewProps {
  onOpenFormulae: () => void;
  onCompleteMock: (
    pct: number,
    missedAreas: SyllabusArea[],
    earned: number,
    total: number,
    areaDeltas: AreaStatsMap
  ) => void;
  onCoachWeakAreas: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function buildMockPaper(): MockItem[] {
  const secAIds = ['kA1', 'kA3', 'kB2', 'kB3', 'kC2', 'kC5', 'kD1', 'kD2', 'kE1', 'kF1'];
  const pickedSecA = secAIds
    .map((id) => EXAM_KIT_BANK.find((q) => q.id === id))
    .filter((q): q is QuizQuestion => Boolean(q));
  const secA: MockItem[] = (pickedSecA.length === 10 ? pickedSecA : EXAM_KIT_BANK.slice(0, 10)).map(
    (q) => ({
      ...q,
      section: 'Section A · Objective Test (2 Marks)',
      marks: 2,
      area: q.area || 'A',
      scenario: '',
    })
  );

  const mtqKeys = ['horizon', 'apex', 'nfs'] as const;
  const secB: MockItem[] = [];
  mtqKeys.forEach((key, idx) => {
    const mtq = SECTION_B_MTQ_BANK[key];
    mtq.tasks.forEach((task) => {
      secB.push({
        ...task,
        section: `Section B · MTQ ${idx + 1} (${mtq.title.split('—')[0].trim()})`,
        marks: task.marks ?? 2,
        area: task.area || mtq.area,
        scenario: mtq.scenario,
      });
    });
  });

  return [...secA, ...secB];
}

export function MockExamView({
  onOpenFormulae,
  onCompleteMock,
  onCoachWeakAreas,
}: MockExamViewProps) {
  const [phase, setPhase] = useState<'intro' | 'active' | 'results'>('intro');
  const [questions, setQuestions] = useState<MockItem[]>([]);
  const [answers, setAnswers] = useState<number[][]>([]);
  const [flags, setFlags] = useState<number[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60 * 60);

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          finishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, questions, answers]);

  const startExam = () => {
    const paper = buildMockPaper();
    setQuestions(paper);
    setAnswers(paper.map(() => []));
    setFlags([]);
    setCurrentIdx(0);
    setSecondsLeft(60 * 60);
    setPhase('active');
  };

  const results = useMemo(() => {
    if (phase !== 'results') return null;
    let earned = 0;
    let total = 0;
    const areaStats: Record<SyllabusArea, [number, number]> = {
      A: [0, 0],
      B: [0, 0],
      C: [0, 0],
      D: [0, 0],
      E: [0, 0],
      F: [0, 0],
    };
    const missedAreas: SyllabusArea[] = [];

    const rows = questions.map((q, i) => {
      total += q.marks;
      areaStats[q.area][1] += q.marks;
      const uArr = [...(answers[i] || [])].sort((a, b) => a - b).join(',');
      const aArr = [...q.ans].sort((a, b) => a - b).join(',');
      const ok = uArr === aArr;
      if (ok) {
        earned += q.marks;
        areaStats[q.area][0] += q.marks;
      } else if (!missedAreas.includes(q.area)) {
        missedAreas.push(q.area);
      }
      return { q, i, ok, userSel: answers[i] || [] };
    });

    const pct = total > 0 ? Math.round((earned / total) * 100) : 0;
    return { earned, total, pct, areaStats, missedAreas, rows };
  }, [phase, questions, answers]);

  const finishExam = () => {
    let earned = 0;
    let total = 0;
    const missed: SyllabusArea[] = [];
    const areaDeltas = createEmptyAreaStats();
    questions.forEach((q, i) => {
      total += q.marks;
      areaDeltas[q.area].total += q.marks;
      const uArr = [...(answers[i] || [])].sort((a, b) => a - b).join(',');
      const aArr = [...q.ans].sort((a, b) => a - b).join(',');
      if (uArr === aArr) {
        earned += q.marks;
        areaDeltas[q.area].right += q.marks;
      } else if (!missed.includes(q.area)) {
        missed.push(q.area);
      }
    });
    const pct = total > 0 ? Math.round((earned / Math.max(1, total)) * 100) : 0;
    onCompleteMock(pct, missed, earned, total, areaDeltas);
    setPhase('results');
  };

  const toggleAnswer = (optIdx: number) => {
    const q = questions[currentIdx];
    const required = q.ans.length;
    const isMulti = q.type === 'multi' || required > 1;
    setAnswers((prev) =>
      prev.map((curr, idx) => {
        if (idx !== currentIdx) return curr;
        if (isMulti) {
          if (curr.includes(optIdx)) return curr.filter((x) => x !== optIdx);
          if (curr.length >= required) return curr;
          return [...curr, optIdx];
        }
        return [optIdx];
      })
    );
  };

  const toggleFlag = () => {
    setFlags((prev) =>
      prev.includes(currentIdx)
        ? prev.filter((x) => x !== currentIdx)
        : [...prev, currentIdx]
    );
  };

  if (phase === 'intro') {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#C8102E]">
              Computer-Based Examination Simulator
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              ACCA MA (F2) 50-Mark Timed Mock Exam
            </h2>
            <p className="text-sm text-slate-600">
              60 Minutes (1.2 minutes per mark) · Official Pass Mark: 50% · Zero Partial Marking enforced on multi-response items.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-display font-bold text-sm text-slate-900">
                Section A · 10 Objective Tests
              </div>
              <div className="text-xs font-mono text-slate-500">20 Marks (2 marks each)</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Covers Syllabus Areas A through F with single-choice and select-two response formats.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-display font-bold text-sm text-slate-900">
                Section B · 3 Compulsory MTQs
              </div>
              <div className="text-xs font-mono text-slate-500">30 Marks (10 marks each)</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Budgeting (Horizon Mfg), Standard Costing (Apex Precision Works), and Not-for-Profit Performance (NFS Hospital).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onOpenFormulae}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 hover:border-slate-400 text-xs font-semibold text-slate-800 transition-colors"
            >
              <Table2 className="w-4 h-4 text-[#C8102E]" />
              Preview Official Formulae Sheet
            </button>

            <button
              type="button"
              onClick={startExam}
              className="px-6 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-sm font-semibold transition-colors"
            >
              Start Timed 50-Mark Mock
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'active' && questions[currentIdx]) {
    const q = questions[currentIdx];
    const isMulti = q.type === 'multi' || q.ans.length > 1;
    const sel = answers[currentIdx] || [];
    const answeredCount = answers.filter((a) => a.length > 0).length;
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    const isLowTime = secondsLeft < 300;

    return (
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Exam Top Control Bar */}
        <div className="bg-slate-900 text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-display font-bold text-sm tabular-nums">
              Question {currentIdx + 1} of {questions.length}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-300">{q.section}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenFormulae}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap"
            >
              <Table2 className="w-3.5 h-3.5 text-[#E11D48]" />
              Formulae Sheet
            </button>

            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 font-mono text-sm font-bold tabular-nums ${
                isLowTime ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {mins}:{secs}
            </div>

            <button
              type="button"
              onClick={finishExam}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Submit Exam
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-4 items-start">
          {/* Question Workspace */}
          <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
            {q.scenario && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-[13px] text-slate-700 leading-relaxed space-y-1">
                <div className="text-xs font-semibold text-slate-900">Case Study Scenario</div>
                <p>{q.scenario}</p>
              </div>
            )}

            <div className="space-y-1">
              <div className="text-xs text-slate-500">
                Area {q.area} · {q.marks} marks · {isMulti ? 'Select TWO options' : 'Select ONE option'}
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 leading-snug">
                {q.q}
              </h3>
            </div>

            <div className="space-y-2">
              {q.opts.map((opt, oi) => {
                const chosen = sel.includes(oi);
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() => toggleAnswer(oi)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium flex items-center gap-3 transition-colors ${
                      chosen
                        ? 'border-[#C8102E] bg-[#FEF2F2] text-[#881337]'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                        chosen ? 'bg-[#C8102E] text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {LETTERS[oi]}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={toggleFlag}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                  flags.includes(currentIdx)
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {flags.includes(currentIdx) ? 'Flagged for Review' : 'Flag for Review'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-800 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={currentIdx === questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-[#C8102E] disabled:opacity-40 text-white text-xs font-semibold transition-colors"
                >
                  Next
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Navigator Panel */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display font-bold text-slate-900">Navigator</span>
              <span className="font-mono text-slate-500 tabular-nums">
                {answeredCount}/{questions.length} done
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((_, i) => {
                const isCurr = i === currentIdx;
                const isFlagged = flags.includes(i);
                const isAnswered = (answers[i] || []).length > 0;

                let cls = 'bg-slate-100 text-slate-700 hover:bg-slate-200';
                if (isCurr) cls = 'bg-[#C8102E] text-white ring-2 ring-[#C8102E]/30';
                else if (isFlagged) cls = 'bg-amber-400 text-slate-950';
                else if (isAnswered) cls = 'bg-slate-900 text-white';

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentIdx(i)}
                    className={`h-8 rounded-lg font-mono text-xs font-semibold tabular-nums transition-colors ${cls}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-1.5 text-[11px] text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-slate-900 inline-block" />
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-amber-400 inline-block" />
                <span>Flagged ({flags.length})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300 inline-block" />
                <span>Unanswered ({questions.length - answeredCount})</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Results Screen
  if (!results) return null;
  const passed = results.pct >= 50;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-slate-500">CBE Mock Exam Diagnostic</div>
          <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
            {results.earned} / {results.total} Marks ({results.pct}%)
          </div>
          <div
            className={`text-sm font-semibold ${
              passed ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {passed
              ? 'Pass Standard Achieved (≥ 50% CBE benchmark)'
              : 'Below 50% Pass Standard · Focus on weak areas below'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {results.missedAreas.length > 0 && (
            <button
              type="button"
              onClick={onCoachWeakAreas}
              className="px-4 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-xs font-semibold transition-colors"
            >
              Coach Weak Areas in AI Tutor
            </button>
          )}
          <button
            type="button"
            onClick={startExam}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retake Mock
          </button>
        </div>
      </div>

      {/* Area A-F Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {(Object.entries(results.areaStats) as [SyllabusArea, [number, number]][]).map(
          ([area, [got, max]]) => {
            const ap = max > 0 ? Math.round((got / max) * 100) : 0;
            return (
              <div
                key={area}
                className="bg-white rounded-xl border border-slate-200 p-3.5 text-center space-y-1"
              >
                <div className="text-xs font-medium text-slate-500">Area {area}</div>
                <div
                  className={`font-display text-xl font-extrabold tabular-nums ${
                    max === 0
                      ? 'text-slate-400'
                      : ap >= 50
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                  }`}
                >
                  {max > 0 ? `${ap}%` : '—'}
                </div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {got}/{max} marks
                </div>
              </div>
            );
          }
        )}
      </div>

      {/* Full Question-by-Question Review */}
      <div className="space-y-3">
        {results.rows.map(({ q, i, ok }) => (
          <div
            key={i}
            className={`bg-white rounded-xl border p-4 space-y-2 ${
              ok ? 'border-emerald-200' : 'border-rose-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold">
                {ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600" />
                )}
                <span className="text-slate-900">
                  Q{i + 1} · {q.section}
                </span>
              </div>
              <span
                className={`font-mono font-bold tabular-nums ${
                  ok ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {ok ? `+${q.marks}/${q.marks}` : `0/${q.marks}`}
              </span>
            </div>
            <p className="text-sm font-medium text-slate-900">{q.q}</p>
            <p className="text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">Worked Solution: </span>
              {q.exp}
            </p>
            {q.trap && (
              <p className="text-xs text-amber-950 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <span className="font-semibold">Examiner Trap: </span>
                  {q.trap}
                </span>
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
