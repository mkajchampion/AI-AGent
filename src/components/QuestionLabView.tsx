import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  FlaskConical,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  AreaStatsMap,
  KbSearchHit,
  QuestionLabCatalog,
  QuestionLabDifficulty,
  QuestionLabFormat,
  QuestionLabPack,
  SyllabusArea,
  SyllabusFilter,
} from '../types/acca';
import { QuizCardBlock } from './QuizCardBlock';

interface QuestionLabViewProps {
  initialArea?: SyllabusFilter;
  onRecordQuizScore: (
    earned: number,
    max: number,
    missedAreas: SyllabusArea[],
    areaDeltas: AreaStatsMap,
    title: string
  ) => void;
  onToast: (msg: string) => void;
}

export function QuestionLabView({
  initialArea = 'ALL',
  onRecordQuizScore,
  onToast,
}: QuestionLabViewProps) {
  const [catalog, setCatalog] = useState<QuestionLabCatalog | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Builder controls
  const [area, setArea] = useState<SyllabusFilter>(initialArea);
  const [selectedChapterIds, setSelectedChapterIds] = useState<number[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [format, setFormat] = useState<QuestionLabFormat>('mixed');
  const [mcqCount, setMcqCount] = useState<number>(4);
  const [difficulty, setDifficulty] = useState<QuestionLabDifficulty>('examiner_trap');
  const [includeMulti, setIncludeMulti] = useState<boolean>(true);
  const [selectedTraps, setSelectedTraps] = useState<string[]>([]);
  const [customFocus, setCustomFocus] = useState<string>('');
  const [showChapterPicker, setShowChapterPicker] = useState<boolean>(true);
  const [showTopicPicker, setShowTopicPicker] = useState<boolean>(false);
  const [showTrapPicker, setShowTrapPicker] = useState<boolean>(false);
  const [showFormulaPreview, setShowFormulaPreview] = useState<boolean>(false);
  const [showKbSearch, setShowKbSearch] = useState<boolean>(false);
  const [kbQuery, setKbQuery] = useState<string>('');
  const [kbHits, setKbHits] = useState<KbSearchHit[]>([]);
  const [kbSearching, setKbSearching] = useState<boolean>(false);
  const [kbSearchedOnce, setKbSearchedOnce] = useState<boolean>(false);

  // Generation & solving arena state
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingInstant, setIsLoadingInstant] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [activePack, setActivePack] = useState<QuestionLabPack | null>(null);
  const [packNonce, setPackNonce] = useState(0);
  const [generatedStems, setGeneratedStems] = useState<string[]>([]);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const res = await fetch('/api/question-lab/catalog');
      if (!res.ok) {
        throw new Error(`Could not load backend knowledge catalog (${res.status})`);
      }
      const data = (await res.json()) as QuestionLabCatalog;
      setCatalog(data);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : 'Unable to fetch backend curriculum data.'
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const visibleChapters = useMemo(() => {
    if (!catalog?.chapters) return [];
    return area === 'ALL'
      ? catalog.chapters
      : catalog.chapters.filter((c) => c.area === area);
  }, [catalog, area]);

  const visibleTopics = useMemo(() => {
    if (!catalog) return [];
    return area === 'ALL'
      ? catalog.topics
      : catalog.topics.filter((t) => t.area === area);
  }, [catalog, area]);

  const visibleFormulas = useMemo(() => {
    if (!catalog) return [];
    return area === 'ALL'
      ? catalog.formulas
      : catalog.formulas.filter((f) => f.area === area);
  }, [catalog, area]);

  const visibleTraps = useMemo(() => {
    if (!catalog) return [];
    return area === 'ALL'
      ? catalog.traps
      : catalog.traps.filter((t) => t.area === area);
  }, [catalog, area]);

  const activeAreaMeta = useMemo(() => {
    if (!catalog || area === 'ALL') return null;
    return catalog.areas.find((a) => a.id === area) || null;
  }, [catalog, area]);

  const handleSelectArea = (nextArea: SyllabusFilter) => {
    setArea(nextArea);
    setSelectedChapterIds([]);
    setSelectedTopicIds([]);
    setSelectedTraps([]);
  };

  const toggleChapter = (conceptId: number) => {
    setSelectedChapterIds((prev) => {
      if (prev.includes(conceptId)) return prev.filter((x) => x !== conceptId);
      if (prev.length >= 6) return prev;
      return [...prev, conceptId];
    });
  };

  const toggleTopic = (id: string) => {
    setSelectedTopicIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 8) return prev;
      return [...prev, id];
    });
  };

  const toggleTrap = (cleanTitle: string) => {
    setSelectedTraps((prev) => {
      if (prev.includes(cleanTitle)) return prev.filter((x) => x !== cleanTitle);
      if (prev.length >= 6) return prev;
      return [...prev, cleanTitle];
    });
  };

  const handleSearchKb = async (queryOverride?: string) => {
    const q = (queryOverride ?? kbQuery).trim();
    if (!q) {
      setKbHits([]);
      setKbSearchedOnce(false);
      return;
    }
    setKbSearching(true);
    try {
      const res = await fetch(`/api/kb/search?q=${encodeURIComponent(q)}&limit=8`);
      if (res.ok) {
        const data = (await res.json()) as { hits?: KbSearchHit[] };
        setKbHits(Array.isArray(data.hits) ? data.hits : []);
        setKbSearchedOnce(true);
      }
    } finally {
      setKbSearching(false);
    }
  };

  const handleGenerateWithAI = async () => {
    if (isGenerating || isLoadingInstant) return;
    setIsGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/question-lab/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          area,
          chapterIds: selectedChapterIds,
          topicIds: selectedTopicIds,
          format,
          mcqCount: format === 'mtq' ? 5 : mcqCount,
          difficulty,
          includeMulti,
          selectedTraps,
          customFocus: customFocus.trim(),
          avoidStems: generatedStems.slice(-24),
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `AI question generation failed (${res.status})`);
      }

      const pack = (await res.json()) as QuestionLabPack;
      const newStems = [
        ...pack.questions.map((q) => q.q.slice(0, 180)),
        ...(pack.mtqQuestions ?? []).map((q) => q.q.slice(0, 180)),
      ];
      setGeneratedStems((prev) => [...prev, ...newStems].slice(-40));
      setActivePack(pack);
      setPackNonce((n) => n + 1);

      const totalQ = pack.questions.length + (pack.mtqQuestions?.length ?? 0);
      onToast(`AI Question Lab authored ${totalQ} brand-new ACCA CBE questions`);
    } catch (err) {
      setGenError(
        err instanceof Error
          ? err.message
          : 'Unable to generate questions right now. Try again or use Instant Backend Set.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadInstantBackendPack = async () => {
    if (isGenerating || isLoadingInstant) return;
    setIsLoadingInstant(true);
    setGenError(null);
    try {
      const res = await fetch('/api/question-lab/instant-bank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          area,
          chapterIds: selectedChapterIds,
          format,
          mcqCount: format === 'mtq' ? 5 : mcqCount,
          avoidStems: generatedStems.slice(-24),
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Could not load backend bank (${res.status})`);
      }
      const pack = (await res.json()) as QuestionLabPack;
      setActivePack(pack);
      setPackNonce((n) => n + 1);
      onToast('Loaded curated ACCA MA practice set from backend bank');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to fetch backend question bank.');
    } finally {
      setIsLoadingInstant(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 tracking-tight">
            ACCA MA Question Lab
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
            Powered by the Master ACCA MA (F2) SQLite 3 + FTS5 database (14 syllabus chapters, 25 official formulas, 13 Examiner Trap codes, 910 official PV/Annuity/Normal Z table values, and Kaplan/BPP/Specimen verified questions) paired with Gemini AI to check chapters learned via fresh Section A MCQs and 10-mark Section B MTQs.
          </p>
        </div>

        {catalog && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums shrink-0">
            <Database className="w-3.5 h-3.5 text-[#C8102E]" />
            <span className="font-semibold text-slate-900">
              {catalog.knowledgeBase?.chaptersCount ?? 14} chapters
            </span>
            <span aria-hidden="true">·</span>
            <span>{catalog.summary.formulaCount} formulas</span>
            <span aria-hidden="true">·</span>
            <span>{catalog.summary.trapCount} trap codes</span>
            <span aria-hidden="true">·</span>
            <span>{catalog.summary.kitQuestionCount} Qs</span>
            {catalog.knowledgeBase?.mathTableRowsCount ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{catalog.knowledgeBase.mathTableRowsCount} math table rows</span>
              </>
            ) : null}
          </div>
        )}
      </div>

      {catalogError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{catalogError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-800 font-semibold hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main 2-Column Workbench */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (5 cols): Backend Data Selector + AI Blueprint Builder */}
        <div className="lg:col-span-5 space-y-4">
          {/* Card 1: Backend Knowledge Grounding */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#C8102E]" />
                <h3 className="font-display font-bold text-sm text-slate-900">
                  1. Backend Knowledge Source
                </h3>
              </div>
              {loadingCatalog && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
            </div>

            <div className="p-4 space-y-4">
              {/* Syllabus Area Grid */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                  <span>Syllabus Area (A–F)</span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {activeAreaMeta
                      ? `${activeAreaMeta.topicCount} topics · ${activeAreaMeta.formulaCount} formulas`
                      : catalog
                        ? `All ${catalog.summary.topicCount} topics`
                        : ''}
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                  {(['ALL', 'A', 'B', 'C', 'D', 'E', 'F'] as SyllabusFilter[]).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => handleSelectArea(a)}
                      className={`py-2 rounded-lg border text-xs font-bold transition-colors ${
                        area === a
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {a === 'ALL' ? 'All' : a}
                    </button>
                  ))}
                </div>
                {activeAreaMeta && (
                  <p className="text-[11px] text-slate-500 pt-0.5">{activeAreaMeta.name}</p>
                )}
              </div>

              {/* Selectable Master Chapters Learned (14 Chapters) */}
              {visibleChapters.length > 0 && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowChapterPicker((o) => !o)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-[#C8102E]"
                    >
                      <BookOpenCheck className="w-3.5 h-3.5 text-[#C8102E]" />
                      <span>
                        Chapters Learned to Check{' '}
                        <span className="font-normal text-slate-500">
                          ({selectedChapterIds.length === 0 ? `All ${visibleChapters.length}` : `${selectedChapterIds.length}/6 selected`})
                        </span>
                      </span>
                      {showChapterPicker ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                    {selectedChapterIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedChapterIds([])}
                        className="text-[11px] font-semibold text-slate-500 hover:text-rose-700"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {showChapterPicker && (
                    <div className="max-h-52 overflow-y-auto custom-scroll space-y-1.5 pr-1">
                      {visibleChapters.map((ch) => {
                        const active = selectedChapterIds.includes(ch.conceptId);
                        return (
                          <button
                            key={ch.conceptId}
                            type="button"
                            onClick={() => toggleChapter(ch.conceptId)}
                            title={`${ch.summary}\nRules: ${ch.keyRules}`}
                            className={`w-full px-2.5 py-2 rounded-lg border text-left transition-colors flex items-start gap-2 ${
                              active
                                ? 'bg-slate-900 border-slate-900 text-white'
                                : 'bg-slate-50/70 border-slate-200 text-slate-800 hover:border-slate-400'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 text-[10px] font-mono font-bold ${
                                active
                                  ? 'bg-[#C8102E] text-white'
                                  : 'bg-white border border-slate-200 text-slate-600'
                              }`}
                            >
                              {active ? <Check className="w-3 h-3" /> : `${ch.area}${ch.conceptId}`}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold truncate">
                                  Ch.{ch.conceptId} · {ch.topic}
                                </span>
                                <span
                                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                                    active
                                      ? 'bg-white/15 text-slate-100'
                                      : 'bg-slate-200/70 text-slate-600'
                                  }`}
                                >
                                  {ch.cognitiveLevel}
                                </span>
                              </div>
                              <div
                                className={`text-[10px] truncate mt-0.5 ${
                                  active ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {ch.subtopic}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Selectable Backend Topics */}
              <div className="border-t border-slate-100 pt-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTopicPicker((o) => !o)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-[#C8102E]"
                  >
                    <span>
                      Target Backend Topics{' '}
                      <span className="font-normal text-slate-500">
                        ({selectedTopicIds.length === 0 ? 'All in area' : `${selectedTopicIds.length}/8`})
                      </span>
                    </span>
                    {showTopicPicker ? (
                      <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>
                  {selectedTopicIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTopicIds([])}
                      className="text-[11px] font-semibold text-slate-500 hover:text-rose-700"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {showTopicPicker && (
                  <div className="max-h-48 overflow-y-auto custom-scroll space-y-1 pr-1">
                    {visibleTopics.map((topic) => {
                      const active = selectedTopicIds.includes(topic.id);
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => toggleTopic(topic.id)}
                          className={`w-full px-2.5 py-2 rounded-lg border text-left text-[11px] font-semibold flex items-center gap-2 transition-colors ${
                            active
                              ? 'bg-slate-900 border-slate-900 text-white'
                              : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px] font-mono ${
                              active ? 'bg-[#C8102E] text-white' : 'bg-white border border-slate-200 text-slate-500'
                            }`}
                          >
                            {active ? <Check className="w-2.5 h-2.5" /> : topic.id}
                          </span>
                          <span className="truncate">{topic.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Collapsible Backend Formula Grounding Preview */}
              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowFormulaPreview((o) => !o)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-slate-900"
                >
                  <span>
                    Inspect Backend Formulas Grounding AI ({visibleFormulas.length})
                  </span>
                  {showFormulaPreview ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
                {showFormulaPreview && (
                  <div className="mt-2 max-h-44 overflow-y-auto custom-scroll space-y-1.5 pr-1">
                    {visibleFormulas.map((f) => (
                      <div
                        key={`${f.area}-${f.title}`}
                        className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-0.5"
                      >
                        <div className="font-semibold text-slate-900">
                          Area {f.area} · {f.title}
                        </div>
                        <div className="font-mono text-[10px] text-slate-600 break-words">
                          {f.formula}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Collapsible Live SQLite FTS5 Knowledge Base Explorer */}
              {catalog?.knowledgeBase && (
                <div className="border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowKbSearch((o) => !o)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-slate-900"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-[#C8102E]" />
                      <span>
                        Search Master SQLite DB ({catalog.knowledgeBase.ftsIndexedDocs} FTS5 docs ·{' '}
                        {catalog.knowledgeBase.verifiedQuestionsCount} verified Qs)
                      </span>
                    </span>
                    {showKbSearch ? (
                      <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>

                  {showKbSearch && (
                    <div className="mt-2.5 space-y-2">
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={kbQuery}
                          onChange={(e) => setKbQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleSearchKb();
                            }
                          }}
                          placeholder="Search e.g. spreadsheet, big data, Ring Ring, primary..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#C8102E]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSearchKb()}
                          disabled={kbSearching}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-[11px] font-semibold transition-colors disabled:opacity-50"
                        >
                          {kbSearching ? '...' : 'Search'}
                        </button>
                      </div>

                      {kbSearchedOnce && kbHits.length === 0 && (
                        <p className="text-[11px] text-slate-500">
                          No FTS5 matches found for &ldquo;{kbQuery}&rdquo;.
                        </p>
                      )}

                      {kbHits.length > 0 && (
                        <div className="max-h-48 overflow-y-auto custom-scroll space-y-1.5 pr-1">
                          {kbHits.map((hit) => (
                            <div
                              key={`${hit.entityType}-${hit.refId}`}
                              className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-1"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="font-semibold text-slate-900 leading-snug">
                                  <span className="uppercase text-[9px] font-mono text-[#C8102E] mr-1.5">
                                    {hit.entityType}
                                  </span>
                                  {hit.title}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setArea(hit.area);
                                    setCustomFocus(`${hit.title} (${hit.tags})`);
                                    onToast(`Loaded "${hit.title}" into Question Lab focus`);
                                  }}
                                  className="shrink-0 text-[10px] font-semibold text-[#C8102E] hover:underline"
                                >
                                  Use Focus
                                </button>
                              </div>
                              <p className="text-[10px] text-slate-600 line-clamp-2 leading-relaxed">
                                {hit.body}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Card 2: AI Exam Blueprint & Generate Controls */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#C8102E]" />
              <h3 className="font-display font-bold text-sm text-slate-900">
                2. AI Exam Set Configuration
              </h3>
            </div>

            {/* Format Picker: Both MCQs + MTQ, MCQs Only, MTQ Only */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-600">
                Exam Format (MCQ &amp; MTQ)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['mixed', 'Both', `${mcqCount} MCQs + 10m MTQ`],
                    ['mcq', 'MCQs Only', 'Section A (2m OTs)'],
                    ['mtq', 'MTQ Only', 'Section B (10m Case)'],
                  ] as const
                ).map(([val, title, sub]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setFormat(val)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      format === val
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-xs font-bold">{title}</div>
                    <div className="text-[10px] opacity-75 mt-0.5 leading-tight">{sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Rigour & MCQ Count */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  Examiner Rigour
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['foundation', 'Base'],
                      ['exam_standard', 'Exam'],
                      ['examiner_trap', 'Trap+'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDifficulty(val)}
                      className={`py-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                        difficulty === val
                          ? 'bg-[#C8102E] border-[#C8102E] text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  {format === 'mtq' ? 'MTQ Case Tasks' : 'Section A MCQs'}
                </label>
                {format === 'mtq' ? (
                  <div className="px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs font-mono font-semibold text-slate-700">
                    5 × 2m (10 marks)
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1">
                    {[3, 4, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setMcqCount(n)}
                        className={`py-2 rounded-lg border font-mono text-xs font-bold transition-colors ${
                          mcqCount === n
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Select-TWO & Specific Traps */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMulti}
                  onChange={(e) => setIncludeMulti(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#C8102E]"
                />
                <span className="font-semibold">Include Select-TWO (Zero Partial Marking)</span>
              </label>

              <div>
                <button
                  type="button"
                  onClick={() => setShowTrapPicker((o) => !o)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-950"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>
                    Target ACCA Examiner Traps (
                    {selectedTraps.length === 0 ? 'Auto from Area' : `${selectedTraps.length}/6`})
                  </span>
                  {showTrapPicker ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {showTrapPicker && (
                  <div className="mt-2 grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto custom-scroll pr-1">
                    {visibleTraps.map((trap) => {
                      const active = selectedTraps.includes(trap.cleanTitle);
                      return (
                        <button
                          key={trap.title}
                          type="button"
                          onClick={() => toggleTrap(trap.cleanTitle)}
                          title={trap.detail}
                          className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-semibold flex items-center gap-2 transition-colors ${
                            active
                              ? 'bg-amber-50 border-amber-500 text-amber-950'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px] ${
                              active ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {active ? <Check className="w-2.5 h-2.5" /> : trap.area}
                          </span>
                          <span className="truncate">{trap.cleanTitle}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Optional Custom Focus */}
            <div className="space-y-1.5">
              <label htmlFor="qlab-focus" className="block text-[11px] font-semibold text-slate-600">
                Optional Scenario Focus / Twist
              </label>
              <input
                id="qlab-focus"
                type="text"
                maxLength={500}
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                placeholder="e.g. Working backwards variances, step fixed costs + inflation..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#C8102E]"
              />
            </div>

            {genError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{genError}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={isGenerating || isLoadingInstant}
                onClick={() => void handleGenerateWithAI()}
                className="w-full py-2.5 px-4 rounded-xl bg-[#C8102E] hover:bg-[#9F1239] disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Synthesizing Fresh MCQs &amp; MTQ with AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Brand-New Set (Backend + AI)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isGenerating || isLoadingInstant}
                onClick={() => void handleLoadInstantBackendPack()}
                className="w-full py-2 px-4 rounded-xl border border-slate-200 hover:border-slate-400 bg-slate-50 hover:bg-white disabled:opacity-45 text-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {isLoadingInstant ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading Backend Kit...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 text-amber-600" />
                    <span>Load Instant Set from Backend Bank</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Interactive CBE Solving Arena */}
        <div className="lg:col-span-7 space-y-4">
          {!activePack ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-[#C8102E] flex items-center justify-center mx-auto">
                <FlaskConical className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display font-bold text-base text-slate-900">
                  Backend-Grounded ACCA CBE Question Lab
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Select any Syllabus Area (A–F), pick specific backend topics or examiner traps on the left, and click <strong>Generate Brand-New Set</strong> to author fresh <strong>Section A MCQs</strong> and a <strong>10-mark Section B MTQ case</strong> with worked solutions and automatic Readiness tracking.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isGenerating || isLoadingInstant}
                  onClick={() => void handleGenerateWithAI()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Quick Generate: Both MCQs + 10m MTQ</span>
                </button>
                <button
                  type="button"
                  disabled={isGenerating || isLoadingInstant}
                  onClick={() => void handleLoadInstantBackendPack()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:border-slate-400 bg-white text-slate-800 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-600" />
                  <span>Try Instant Backend Pack</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Practice Pack Header & Grounding Strip */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E]">
                      {activePack.sourceMode === 'ai_synthesized'
                        ? 'AI-Synthesized from Backend Knowledge Bank'
                        : 'Curated Backend ACCA Kit Bank'}
                    </div>
                    <h3 className="font-display font-bold text-base sm:text-lg text-slate-900">
                      {activePack.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    disabled={isGenerating || isLoadingInstant}
                    onClick={() => void handleGenerateWithAI()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-[#C8102E] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                    <span>Generate Another Unique Set</span>
                  </button>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900">ACCA Examiner Brief: </strong>
                  {activePack.examinerNote}
                </p>

                {activePack.groundedSources.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-800">Backend Data Used: </span>
                    {activePack.groundedSources.join(' · ')}
                  </div>
                )}

                {activePack.trapsEmbedded.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-1">
                    <span className="font-semibold text-amber-900">Examiner Traps Tested:</span>
                    {activePack.trapsEmbedded.map((trap, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-950 font-medium"
                      >
                        {trap}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Standalone Section B MTQ Scenario (when format === 'mtq') */}
              {activePack.format === 'mtq' && activePack.scenario && (
                <div className="bg-slate-900 text-slate-100 rounded-xl p-4 sm:p-5 space-y-2">
                  <div className="text-xs font-bold text-[#FB7185] uppercase tracking-wider">
                    Section B · 10-Mark MTQ Case Scenario &amp; Data Exhibit
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap text-slate-200">
                    {activePack.scenario}
                  </p>
                </div>
              )}

              {/* Primary Quiz Block (Section A MCQs or Standalone Section B MTQ Tasks) */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
                <QuizCardBlock
                  key={`primary-${packNonce}`}
                  quizSet={{
                    title:
                      activePack.format === 'mixed'
                        ? `Part 1 · Section A Objective Tests (${activePack.questions.length} × 2 Marks)`
                        : activePack.title,
                    questions: activePack.questions,
                  }}
                  onGraded={(earned, max, missed, areaDeltas, title) =>
                    onRecordQuizScore(earned, max, missed, areaDeltas, title)
                  }
                />
              </div>

              {/* Combined Part 2: 10-Mark Section B MTQ Case (when format === 'mixed') */}
              {activePack.format === 'mixed' &&
                activePack.mtqQuestions &&
                activePack.mtqQuestions.length > 0 && (
                  <div className="space-y-3">
                    {activePack.mtqScenario && (
                      <div className="bg-slate-900 text-slate-100 rounded-xl p-4 sm:p-5 space-y-2">
                        <div className="text-xs font-bold text-[#FB7185] uppercase tracking-wider">
                          Part 2 · Section B 10-Mark MTQ Case Scenario
                        </div>
                        <div className="font-display font-bold text-sm text-white">
                          {activePack.mtqTitle || 'Section B Multi-Task Question'}
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap text-slate-200">
                          {activePack.mtqScenario}
                        </p>
                      </div>
                    )}

                    <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
                      <QuizCardBlock
                        key={`mtq-${packNonce}`}
                        quizSet={{
                          title:
                            activePack.mtqTitle ||
                            `Part 2 · Section B MTQ (${activePack.mtqQuestions.length} × 2 Marks)`,
                          questions: activePack.mtqQuestions,
                        }}
                        onGraded={(earned, max, missed, areaDeltas, title) =>
                          onRecordQuizScore(earned, max, missed, areaDeltas, title)
                        }
                      />
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
