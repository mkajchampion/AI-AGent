import { useCallback, useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  SearchCheck,
  RotateCcw,
  Shuffle,
  Loader2,
  Fingerprint,
} from 'lucide-react';
import { BASELINE_DIAGNOSTIC_BANK, SYLLABUS_AREA_NAMES } from '../data/accaData';
import type { AreaStatsMap, QuizQuestion, SyllabusArea } from '../types/acca';
import { createEmptyAreaStats, SYLLABUS_AREAS } from '../utils/progressMetrics';

interface PersonalizedDiagnosticQuestion extends QuizQuestion {
  id: string;
  area: SyllabusArea;
  templateId?: string;
  source?: 'parametric' | 'sqlite_bank' | 'acca_conceptual';
}

interface DiagnosticApiResponse {
  setCode: string;
  attempt: number;
  generatedFor: string;
  generatedAtIso: string;
  uniqueSeedHash: string;
  questions: PersonalizedDiagnosticQuestion[];
}

interface DiagnosticModalProps {
  open: boolean;
  userKey: string;
  studentName?: string;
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

function getAttemptStorageKey(userKey: string): string {
  return `acca_ma_diag_attempt_${userKey}`;
}

function getSeenStorageKey(userKey: string): string {
  return `acca_ma_diag_seen_${userKey}`;
}

function readStoredAttempt(userKey: string): number {
  try {
    const raw = localStorage.getItem(getAttemptStorageKey(userKey));
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  } catch {
    return 1;
  }
}

function saveStoredAttempt(userKey: string, attempt: number): void {
  try {
    localStorage.setItem(getAttemptStorageKey(userKey), String(attempt));
  } catch {
    // ignore storage quota issues
  }
}

function readSeenTemplateIds(userKey: string): string[] {
  try {
    const raw = localStorage.getItem(getSeenStorageKey(userKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(-36)
      : [];
  } catch {
    return [];
  }
}

function appendSeenTemplateIds(userKey: string, ids: string[]): void {
  try {
    const existing = readSeenTemplateIds(userKey);
    const merged = [...existing, ...ids.filter(Boolean)].slice(-36);
    localStorage.setItem(getSeenStorageKey(userKey), JSON.stringify(merged));
  } catch {
    // ignore storage quota issues
  }
}

export function DiagnosticModal({
  open,
  userKey,
  studentName,
  onClose,
  onComplete,
  onPracticeArea,
}: DiagnosticModalProps) {
  const [questions, setQuestions] = useState<PersonalizedDiagnosticQuestion[]>([]);
  const [setCode, setSetCode] = useState<string>('');
  const [attemptNum, setAttemptNum] = useState<number>(() => readStoredAttempt(userKey));
  const [loadedForKey, setLoadedForKey] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[][]>([]);
  const [finished, setFinished] = useState(false);
  const [confirmIncomplete, setConfirmIncomplete] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed'>('all');

  const fetchPersonalizedSet = useCallback(
    async (targetAttempt: number, extraExcludeIds: string[] = []) => {
      setLoading(true);
      try {
        const seen = readSeenTemplateIds(userKey);
        const excludeIds = Array.from(new Set([...seen, ...extraExcludeIds])).slice(-48);
        const resp = await fetch('/api/diagnostic/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userKey,
            studentName: studentName || 'ACCA Candidate',
            attempt: targetAttempt,
            excludeIds,
          }),
        });
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const data = (await resp.json()) as DiagnosticApiResponse;
        if (!Array.isArray(data.questions) || data.questions.length === 0) {
          throw new Error('Empty question set');
        }
        setQuestions(data.questions);
        setSetCode(data.setCode);
        setAttemptNum(data.attempt);
        setLoadedForKey(`${userKey}::${data.attempt}`);
        saveStoredAttempt(userKey, data.attempt);
        setAnswers(data.questions.map(() => []));
        setIdx(0);
        setConfirmIncomplete(false);
        setReviewFilter('all');
        setFinished(false);
      } catch {
        // Resilient offline fallback so the diagnostic always works
        const fallback = BASELINE_DIAGNOSTIC_BANK.map((q, i) => ({
          ...q,
          id: q.id || `fallback_${i}`,
        }));
        setQuestions(fallback);
        setSetCode(`DIAG-LOCAL-${String(targetAttempt).padStart(2, '0')}`);
        setAttemptNum(targetAttempt);
        setLoadedForKey(`${userKey}::${targetAttempt}`);
        setAnswers(fallback.map(() => []));
        setIdx(0);
        setConfirmIncomplete(false);
        setReviewFilter('all');
        setFinished(false);
      } finally {
        setLoading(false);
      }
    },
    [studentName, userKey]
  );

  // Load a personalized set when the modal opens or when the signed-in user changes
  useEffect(() => {
    if (!open) return;
    const savedAttempt = readStoredAttempt(userKey);
    const expectedKey = `${userKey}::${savedAttempt}`;
    if (loadedForKey !== expectedKey || questions.length === 0) {
      void fetchPersonalizedSet(savedAttempt);
    }
  }, [open, userKey, loadedForKey, questions.length, fetchPersonalizedSet]);

  if (!open) return null;

  const current = questions[idx];
  const requiredCount = current ? current.ans.length : 1;
  const isMulti = Boolean(current && (current.type === 'multi' || requiredCount > 1));
  const selected = answers[idx] || [];

  const completedCount = questions.filter(
    (q, qi) => (answers[qi] || []).length === q.ans.length
  ).length;
  const incompleteCount = questions.length - completedCount;

  const toggleOpt = (optIndex: number) => {
    setConfirmIncomplete(false);
    setAnswers((prev) =>
      prev.map((curr, qIdx) => {
        if (qIdx !== idx) return curr;
        if (isMulti) {
          if (curr.includes(optIndex)) {
            return curr.filter((x) => x !== optIndex);
          }
          if (curr.length >= requiredCount) {
            return curr;
          }
          return [...curr, optIndex];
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

    const items = questions.map((q, qi) => {
      const m = q.marks ?? 2;
      max += m;
      areaDeltas[q.area].total += m;
      const userSorted = [...(answers[qi] || [])].sort((a, b) => a - b);
      const ansSorted = [...q.ans].sort((x, y) => x - y);
      const isCorrect =
        userSorted.length === ansSorted.length &&
        userSorted.every((val, i) => val === ansSorted[i]);
      if (isCorrect) {
        earned += m;
        areaDeltas[q.area].right += m;
      } else {
        missedSet.add(q.area);
      }
      return { q, qi, userSorted, ansSorted, isCorrect, marks: m };
    });

    return {
      earned,
      max,
      areaDeltas,
      missedAreas: Array.from(missedSet),
      items,
    };
  };

  const handleSubmit = (force = false) => {
    if (!force && incompleteCount > 0) {
      setConfirmIncomplete(true);
      return;
    }
    const outcome = computeOutcome();
    // Remember seen template IDs so the student's next retake receives unseen questions
    const completedTemplateIds = questions
      .map((q) => q.templateId || q.id)
      .filter((id): id is string => Boolean(id));
    appendSeenTemplateIds(userKey, completedTemplateIds);

    onComplete({
      earned: outcome.earned,
      max: outcome.max,
      areaDeltas: outcome.areaDeltas,
      missedAreas: outcome.missedAreas,
    });
    setConfirmIncomplete(false);
    setReviewFilter('all');
    setFinished(true);
  };

  const handleGenerateFreshSet = () => {
    const currentTemplateIds = questions
      .map((q) => q.templateId || q.id)
      .filter((id): id is string => Boolean(id));
    appendSeenTemplateIds(userKey, currentTemplateIds);
    const nextAttempt = attemptNum + 1;
    void fetchPersonalizedSet(nextAttempt, currentTemplateIds);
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

  const missedItemsCount = summary ? summary.items.filter((it) => !it.isCorrect).length : 0;
  const reviewItems = summary
    ? reviewFilter === 'missed'
      ? summary.items.filter((it) => !it.isCorrect)
      : summary.items
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <SearchCheck className="w-5 h-5 text-[#FB7185] shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-sm truncate">
                  ACCA MA (F2) 12-Question Baseline Diagnostic
                </span>
                {setCode && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] font-semibold text-rose-200"
                    title="Unique personalized question set generated for your profile"
                  >
                    <Fingerprint className="w-3 h-3 text-[#FB7185]" />
                    {setCode}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                Unique set for {studentName || 'Candidate'} · 2 syllabus-verified questions per Area A–F
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!finished && !loading && (
              <button
                type="button"
                onClick={handleGenerateFreshSet}
                title="Generate a fresh unique set of 12 ACCA MA questions"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-[11px] font-semibold transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Set</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Close diagnostic"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-600">
              <Loader2 className="w-6 h-6 animate-spin text-[#C8102E]" />
              <div className="text-sm font-semibold text-slate-800">
                Building your personalized 12-question ACCA MA diagnostic...
              </div>
              <p className="text-xs text-slate-500">
                Generating unique scenarios, numbers, and verified syllabus checks for Areas A–F.
              </p>
            </div>
          ) : !finished && current ? (
            <div className="space-y-5">
              {/* Progress Bar & Question Navigator */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-semibold text-slate-900">
                    Question {idx + 1} of {questions.length} · Area {current.area}
                  </span>
                  <span className="text-slate-500 font-mono">
                    {completedCount}/{questions.length} complete
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#C8102E] transition-all duration-200"
                    style={{ width: `${((idx + 1) / questions.length) * 100}%` }}
                  />
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 pt-0.5">
                  {questions.map((q, qi) => {
                    const ansLen = (answers[qi] || []).length;
                    const isCurr = qi === idx;
                    const isDone = ansLen === q.ans.length;
                    const isPartial = ansLen > 0 && ansLen < q.ans.length;
                    let pillCls =
                      'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200';
                    if (isCurr) {
                      pillCls = 'bg-[#C8102E] text-white border-[#C8102E] ring-2 ring-[#C8102E]/25';
                    } else if (isDone) {
                      pillCls = 'bg-slate-900 text-white border-slate-900';
                    } else if (isPartial) {
                      pillCls = 'bg-amber-100 text-amber-900 border-amber-300';
                    }
                    return (
                      <button
                        key={q.id ?? qi}
                        type="button"
                        onClick={() => {
                          setIdx(qi);
                          setConfirmIncomplete(false);
                        }}
                        title={`Q${qi + 1} · Area ${q.area}${isDone ? ' (Answered)' : isPartial ? ' (Select 2)' : ' (Unanswered)'}`}
                        className={`h-7 rounded-md border font-mono text-[11px] font-bold tabular-nums transition-colors ${pillCls}`}
                      >
                        {qi + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Question Header */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 font-medium">
                    {SYLLABUS_AREA_NAMES[current.area]}
                    {current.ref ? ` · ${current.ref}` : ''}
                  </span>
                  <span
                    className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                      isMulti
                        ? 'bg-amber-50 text-amber-900 border border-amber-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isMulti
                      ? `Select TWO · ${selected.length}/${requiredCount} selected · Zero Partial Marking`
                      : 'Select ONE · 2 marks'}
                  </span>
                </div>
                <h4 className="font-display font-bold text-base text-slate-900 leading-snug">
                  {current.q}
                </h4>
              </div>

              {/* Options */}
              <div className="space-y-2">
                {current.opts.map((opt, oi) => {
                  const chosen = selected.includes(oi);
                  const limitReached = isMulti && !chosen && selected.length >= requiredCount;
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => toggleOpt(oi)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border text-sm font-medium flex items-center gap-3 transition-colors ${
                        chosen
                          ? 'border-[#C8102E] bg-[#FEF2F2] text-[#881337]'
                          : limitReached
                            ? 'border-slate-200 bg-slate-50/70 text-slate-400 cursor-not-allowed'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                          chosen
                            ? 'bg-[#C8102E] text-white'
                            : limitReached
                              ? 'bg-slate-100 text-slate-400'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {LETTERS[oi]}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {isMulti && selected.length >= requiredCount && (
                <p className="text-[11px] text-slate-500">
                  2 options selected. Deselect an option first if you want to choose a different one.
                </p>
              )}

              {/* Unanswered Guard Banner */}
              {confirmIncomplete && incompleteCount > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      You still have{' '}
                      <strong className="font-bold">
                        {incompleteCount} unanswered or incomplete question{incompleteCount > 1 ? 's' : ''}
                      </strong>
                      . Use the question numbers above to complete them, or grade now (unanswered items score 0).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSubmit(true)}
                    className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold shrink-0"
                  >
                    Grade Anyway
                  </button>
                </div>
              )}
            </div>
          ) : summary ? (
            <div className="space-y-5 tabular-nums">
              {/* Overall Score Summary */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">
                    Diagnostic Baseline Score {setCode ? `· ${setCode}` : ''}
                  </div>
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

              {/* Question-by-Question Answer Review */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display font-bold text-sm text-slate-900">
                      Full Answer Review &amp; Worked Solutions
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Verify every calculation and ACCA Examiner Trap below.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReviewFilter('all')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                        reviewFilter === 'all'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      All ({summary.items.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewFilter('missed')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                        reviewFilter === 'missed'
                          ? 'bg-[#C8102E] text-white border-[#C8102E]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Missed ({missedItemsCount})
                    </button>
                  </div>
                </div>

                {reviewItems.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Perfect 12/12 score — zero missed questions!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reviewItems.map(({ q, qi, userSorted, ansSorted, isCorrect, marks }) => (
                      <div
                        key={q.id ?? qi}
                        className={`rounded-xl border p-4 space-y-2 ${
                          isCorrect
                            ? 'border-emerald-200 bg-emerald-50/20'
                            : 'border-rose-200 bg-rose-50/20'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                            {isCorrect ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            )}
                            <span>
                              Q{qi + 1} · Area {q.area}
                              {q.ref ? ` · ${q.ref}` : ''}
                            </span>
                          </div>
                          <span
                            className={`font-mono font-bold ${
                              isCorrect ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {isCorrect ? `+${marks}/${marks}` : `0/${marks}`}
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-slate-900 leading-snug">{q.q}</p>

                        <div className="grid sm:grid-cols-2 gap-2 text-xs">
                          <div
                            className={`px-3 py-2 rounded-lg border ${
                              isCorrect
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-rose-50 border-rose-200 text-rose-900'
                            }`}
                          >
                            <span className="font-semibold">Your answer: </span>
                            {userSorted.length > 0
                              ? userSorted
                                  .map((o) => `${LETTERS[o]} (${q.opts[o]})`)
                                  .join(' & ')
                              : 'No answer selected'}
                          </div>
                          <div className="px-3 py-2 rounded-lg border bg-emerald-50 border-emerald-200 text-emerald-950">
                            <span className="font-semibold">Correct answer: </span>
                            {ansSorted.map((o) => `${LETTERS[o]} (${q.opts[o]})`).join(' & ')}
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 leading-relaxed">
                          <span className="font-semibold text-slate-900">Worked Solution: </span>
                          {q.exp}
                        </p>

                        {q.trap && (
                          <div className="text-xs text-amber-950 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2 flex items-start gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                            <span>
                              <span className="font-semibold">ACCA Examiner Trap: </span>
                              {q.trap}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleGenerateFreshSet}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake with Fresh Questions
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
        {!finished && !loading && questions.length > 0 && (
          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => {
                setIdx((i) => Math.max(0, i - 1));
                setConfirmIncomplete(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-xs font-semibold text-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            <div className="flex items-center gap-2">
              {idx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setIdx((i) => Math.min(questions.length - 1, i + 1));
                    setConfirmIncomplete(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors"
                >
                  Next Question
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubmit(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Grade Baseline Diagnostic
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
