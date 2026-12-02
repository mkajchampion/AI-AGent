import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Send,
  ImagePlus,
  X,
  Trash2,
  Play,
  SkipForward,
  BookOpen,
  Zap,
  Target,
  Copy,
  SquareFunction,
  Lightbulb,
  SlidersHorizontal,
  Loader2,
  AlertCircle,
  PenTool,
  CheckCircle2,
  AlertTriangle,
  Sigma,
} from 'lucide-react';
import {
  ESSENTIAL_READING_BANK,
  EXAM_KIT_BANK,
  SECTION_B_MTQ_BANK,
  SYLLABUS_AREA_NAMES,
  TOPIC_DRILLS,
} from '../data/accaData';
import type {
  AiMarkResult,
  AreaStatsMap,
  ChatImageAttachment,
  ChatMessage,
  StudyProgressState,
  SyllabusArea,
  SyllabusFilter,
  TutorMode,
} from '../types/acca';
import { parseTutorReply } from '../utils/accaMath';
import { FormattedTutorText } from './FormattedTutorText';
import { inferDiagramKey } from './TopicDiagrams';
import { QuizCardBlock } from './QuizCardBlock';
import { ReadinessOverview } from './ReadinessOverview';

interface TutorViewProps {
  progress: StudyProgressState;
  studentName: string;
  selectedArea: SyllabusFilter;
  onChangeArea: (area: SyllabusFilter) => void;
  onMarkDrillDone: (drillId: string) => void;
  onRecordQuizScore: (
    earned: number,
    max: number,
    missedAreas: SyllabusArea[],
    areaDeltas: AreaStatsMap,
    title: string
  ) => void;
  onRecordAiMark: (result: AiMarkResult, title: string) => void;
  onStartDiagnostic: () => void;
  onUpdateExamDate: (isoDate: string) => void;
  onToast: (msg: string) => void;
  pendingAction: { type: 'kit' | 'weakness' | 'mark'; area?: SyllabusArea; nonce: number } | null;
}

const MODES: Array<{ id: TutorMode; label: string }> = [
  { id: 'explain', label: 'Explain + Trap' },
  { id: 'quiz', label: 'Exam Quiz' },
  { id: 'solver', label: 'Step Solver' },
  { id: 'mtq', label: 'MTQ Coach' },
  { id: 'mark', label: 'AI Marking' },
];

const WELCOME_MSG: ChatMessage = {
  id: 'welcome',
  role: 'ai',
  text: 'Welcome to your ACCA MA (F2) Exam Tutor.\n\nChoose any of the 29 syllabus topics in the Study Controls panel, launch an instant BPP/Kaplan Kit Drill or 10-mark Section B MTQ, upload a question screenshot, or ask any Management Accounting question below.',
};

export function TutorView({
  progress,
  studentName,
  selectedArea,
  onChangeArea,
  onMarkDrillDone,
  onRecordQuizScore,
  onRecordAiMark,
  onStartDiagnostic,
  onUpdateExamDate,
  onToast,
  pendingAction,
}: TutorViewProps) {
  const [mode, setMode] = useState<TutorMode>('explain');
  const [deepDive, setDeepDive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MSG]);
  const [inputValue, setInputValue] = useState('');
  const [attachment, setAttachment] = useState<ChatImageAttachment | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [selectedDrillId, setSelectedDrillId] = useState<string>('A1');
  const [selectedMtqKey, setSelectedMtqKey] = useState<string>('horizon');
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const feedRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const filteredDrills = useMemo(
    () =>
      selectedArea === 'ALL'
        ? TOPIC_DRILLS
        : TOPIC_DRILLS.filter((d) => d.area === selectedArea),
    [selectedArea]
  );

  useEffect(() => {
    if (!filteredDrills.some((d) => d.id === selectedDrillId) && filteredDrills.length > 0) {
      setSelectedDrillId(filteredDrills[0].id);
    }
  }, [filteredDrills, selectedDrillId]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages]);

  // Handle cross-tab triggers (e.g. "Practice Area C Kit Drill", "Coach Weak Areas", "AI Marking")
  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.type === 'kit') {
      launchInstantKitDrill(pendingAction.area || selectedArea);
    } else if (pendingAction.type === 'weakness') {
      launchWeaknessCoaching();
    } else if (pendingAction.type === 'mark') {
      setMode('mark');
      setMessages((prev) => [
        ...prev,
        {
          id: `mark-intro-${Date.now()}`,
          role: 'ai',
          text: `### AI Examiner Marking Mode Active (${pendingAction.area ? `Area ${pendingAction.area}` : 'All Areas'})\n\nPaste your calculation working, written answer, or upload a photo of your notebook below. I will award ACCA-style marks, flag any examiner trap you missed, and automatically update your **Readiness Gauge** and **Area A–F Pass-Line Chart**.`,
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAction?.nonce]);

  const handleImageFile = (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      onToast('Please attach a PNG, JPEG, or WebP screenshot.');
      return;
    }
    if (file.size > 3.5 * 1024 * 1024) {
      onToast('Image must be under 3.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64Data = dataUrl.split(',')[1] || '';
      setAttachment({
        mimeType: file.type,
        base64Data,
        previewUrl: dataUrl,
      });
    };
    reader.readAsDataURL(file);
  };

  const launchInstantKitDrill = (areaOverride?: SyllabusFilter) => {
    const targetArea = areaOverride ?? selectedArea;
    const pool =
      targetArea === 'ALL'
        ? EXAM_KIT_BANK
        : EXAM_KIT_BANK.filter((q) => q.area === targetArea);
    const chosen = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
    const title = `BPP & Kaplan Kit Drill · ${
      targetArea === 'ALL' ? 'Mixed Areas A–F' : `Area ${targetArea}`
    }`;

    setMessages((prev) => [
      ...prev,
      {
        id: `kit-${Date.now()}`,
        role: 'ai',
        text: 'Select your answer(s) directly below and click **Submit All & Grade** for instant CBE marking with Examiner Trap callouts.',
        quizSet: { title, questions: chosen },
      },
    ]);
    setMobileControlsOpen(false);
  };

  const launchEssentialReading = () => {
    const area: SyllabusArea = selectedArea === 'ALL' ? 'A' : selectedArea;
    const reading = ESSENTIAL_READING_BANK[area];
    const tyuQs = EXAM_KIT_BANK.filter((q) => q.area === area).slice(0, 2);
    const checklistMd = reading.checklist.map((item) => `- ${item}`).join('\n');
    const formulaMd = reading.formulas
      .map(([name, expr, status]) => `- **${name}**: \`${expr}\` (${status})`)
      .join('\n');

    setMessages((prev) => [
      ...prev,
      {
        id: `er-${Date.now()}`,
        role: 'ai',
        text: `### ${reading.title}\n\n${checklistMd}\n\n### High-Yield Formula Summary\n\n${formulaMd}`,
        quizSet: {
          title: `Essential Reading TYU Check · Area ${area}`,
          questions: tyuQs,
        },
      },
    ]);
    setMobileControlsOpen(false);
  };

  const launchSectionBMTQ = (keyOverride?: string) => {
    const keys = Object.keys(SECTION_B_MTQ_BANK);
    const target = keyOverride || selectedMtqKey;
    const chosenKey =
      target === 'random' ? keys[Math.floor(Math.random() * keys.length)] : target;
    const mtq = SECTION_B_MTQ_BANK[chosenKey] || SECTION_B_MTQ_BANK.horizon;

    setMessages((prev) => [
      ...prev,
      {
        id: `mtq-${Date.now()}`,
        role: 'ai',
        text: `Work through all 5 tasks below using the Section B case scenario. Each task carries 2 marks (10 marks total).`,
        scenarioCallout: mtq.scenario,
        quizSet: {
          title: mtq.title,
          questions: mtq.tasks,
        },
      },
    ]);
    setMobileControlsOpen(false);
  };

  const launchWeaknessCoaching = () => {
    const uniqueWeak = [...new Set(progress.weakAreas)];
    const prompt =
      uniqueWeak.length > 0
        ? `Coach me on my weak ACCA MA areas from recent mocks and quizzes (${uniqueWeak
            .map((a) => `Area ${a}`)
            .join(', ')}) with simple formula breakdowns and 2 clickable trap MCQs.`
        : 'Give me a diagnostic check across the hardest ACCA MA exam traps (High-Low, Normal Z-Table, Absorption vs Marginal, IRR, Labour Idle Time, ROI vs RI) with 2 clickable MCQs.';
    void sendPrompt(prompt);
    setMobileControlsOpen(false);
  };

  const runTopicDrill = (stepNext: boolean) => {
    if (filteredDrills.length === 0) return;
    let idx = filteredDrills.findIndex((d) => d.id === selectedDrillId);
    if (idx < 0) idx = 0;
    if (stepNext) idx = (idx + 1) % filteredDrills.length;
    const chosen = filteredDrills[idx];
    setSelectedDrillId(chosen.id);
    onMarkDrillDone(chosen.id);
    setMobileControlsOpen(false);
    void sendPrompt(chosen.prompt, {
      areaOverride: chosen.area,
      modeOverride: 'explain',
      drillId: chosen.id,
    });
  };

  const sendPrompt = async (
    customText?: string,
    options?: {
      areaOverride?: SyllabusArea;
      modeOverride?: TutorMode;
      drillId?: string;
      deepDiveOverride?: boolean;
    }
  ) => {
    const text = (customText ?? inputValue).trim();
    const imgCopy = customText ? null : attachment;
    if ((!text && !imgCopy) || isSending) return;

    if (!customText) {
      setInputValue('');
      setAttachment(null);
    }

    const effectiveArea: SyllabusFilter = options?.areaOverride ?? selectedArea;
    const effectiveMode: TutorMode = options?.modeOverride ?? mode;
    const effectiveDeepDive: boolean = options?.deepDiveOverride ?? deepDive;
    const userMsgId = `u-${Date.now()}`;
    const aiMsgId = `a-${Date.now() + 1}`;
    const inferredDiagram = inferDiagramKey(text, options?.drillId);

    // Compact sliding conversation history (last 6 non-error text turns)
    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.isError && m.text.trim().length > 0)
      .slice(-6)
      .map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        text: m.text.slice(0, 1400),
      }));

    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: 'user',
        text: text || 'Solve this uploaded question screenshot step-by-step.',
        imagePreview: imgCopy?.previewUrl,
      },
      {
        id: aiMsgId,
        role: 'ai',
        text: '',
        isStreaming: true,
        isDeepDive: effectiveDeepDive,
        diagramKey: inferredDiagram,
      },
    ]);

    setIsSending(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';

    try {
      // Structured AI Examiner Marking flow ("Get Marked" step of the Adaptive Study Loop)
      if (mode === 'mark' && !customText) {
        const markRes = await fetch('/api/tutor/mark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: text,
            mode: 'mark',
            area: selectedArea,
            deepDive: effectiveDeepDive,
            history: historyPayload,
            image: imgCopy
              ? { mimeType: imgCopy.mimeType, base64Data: imgCopy.base64Data }
              : null,
          }),
        });

        if (!markRes.ok) {
          const errBody = await markRes.json().catch(() => ({}));
          throw new Error(errBody.error || `Marking failed (${markRes.status})`);
        }

        const markResult = (await markRes.json()) as AiMarkResult;
        const shortTitle = text
          ? `AI Marked: ${text.slice(0, 72)}`
          : `AI Marked Working (Area ${markResult.area})`;

        onRecordAiMark(markResult, shortTitle);

        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  text: markResult.workedSolution || 'Marking complete. Review your marksheet below.',
                  aiMark: markResult,
                  isStreaming: false,
                }
              : m
          )
        );
        return;
      }

      const requestBody = {
        message: text,
        mode: effectiveMode,
        area: effectiveArea,
        deepDive: effectiveDeepDive,
        history: historyPayload,
        image: imgCopy
          ? { mimeType: imgCopy.mimeType, base64Data: imgCopy.base64Data }
          : null,
      };

      const response = await fetch('/api/tutor/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `Request failed (${response.status})`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';

        for (const frame of frames) {
          const eventMatch = frame.match(/^event:\s*(.+)$/m);
          const dataMatch = frame.match(/^data:\s*(.+)$/m);
          if (!dataMatch) continue;
          const eventName = eventMatch ? eventMatch[1].trim() : 'message';
          const parsedData = JSON.parse(dataMatch[1]);

          if (eventName === 'chunk' && typeof parsedData.text === 'string') {
            accumulated += parsedData.text;
            const { cleanText, diagramKey, customDiagram } = parseTutorReply(accumulated);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId
                  ? {
                      ...m,
                      text: cleanText,
                      diagramKey: diagramKey ?? inferredDiagram,
                      customDiagram,
                      isStreaming: true,
                    }
                  : m
              )
            );
          } else if (eventName === 'done') {
            if (
              typeof parsedData.switchedFrom === 'string' &&
              typeof parsedData.model === 'string' &&
              parsedData.switchedFrom !== parsedData.model
            ) {
              const targetLabel =
                parsedData.model === 'sqlite-fts5-kb'
                  ? 'offline ACCA SQLite Knowledge Base'
                  : parsedData.model;
              onToast(`Rate limit reached — switched automatically to ${targetLabel}`);
            }
          } else if (eventName === 'error') {
            throw new Error(parsedData.message || 'AI Tutor error.');
          }
        }
      }

      // Automatic non-streaming fallback if SSE stream ever completed without payload
      if (!accumulated.trim()) {
        const fallbackRes = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(requestBody),
        });
        if (!fallbackRes.ok) {
          const errBody = await fallbackRes.json().catch(() => ({}));
          throw new Error(errBody.error || `Tutor request failed (${fallbackRes.status})`);
        }
        const fallbackJson = (await fallbackRes.json()) as {
          reply?: string;
          model?: string;
          switchedFrom?: string;
        };
        accumulated = fallbackJson.reply || '';
        if (
          fallbackJson.switchedFrom &&
          fallbackJson.model &&
          fallbackJson.switchedFrom !== fallbackJson.model
        ) {
          const targetLabel =
            fallbackJson.model === 'sqlite-fts5-kb'
              ? 'offline ACCA SQLite Knowledge Base'
              : fallbackJson.model;
          onToast(`Rate limit reached — switched automatically to ${targetLabel}`);
        }
      }

      const { cleanText, quizSet, diagramKey, customDiagram } = parseTutorReply(accumulated);
      if (!cleanText && !quizSet) {
        throw new Error('The AI tutor returned an empty response. Please try again.');
      }

      const resolvedDiagram =
        diagramKey ?? inferredDiagram ?? inferDiagramKey(cleanText);

      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? {
                ...m,
                text: cleanText || 'Here is your practice check:',
                quizSet,
                diagramKey: resolvedDiagram,
                customDiagram,
                isStreaming: false,
              }
            : m
        )
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const errMsg =
        err instanceof Error ? err.message : 'Unable to reach the AI exam tutor right now.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? {
                ...m,
                text: errMsg,
                isStreaming: false,
                isError: true,
              }
            : m
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt();
  };

  const completedInArea = filteredDrills.filter((d) => progress.drillsDone.includes(d.id)).length;

  const controlsPanel = (
    <div className="space-y-5">
      {/* Mode Selector */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-900">Coaching Mode</div>
        <div className="grid grid-cols-2 gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold text-left transition-colors whitespace-nowrap ${
                mode === m.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Deep Dive Mathematical Breakdown Toggle */}
      <div className="pt-4 border-t border-slate-200">
        <div
          className={`p-3 rounded-xl border transition-colors ${
            deepDive
              ? 'bg-[#FEF2F2] border-[#C8102E]/40'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sigma
                className={`w-4 h-4 shrink-0 ${
                  deepDive ? 'text-[#C8102E]' : 'text-slate-600'
                }`}
              />
              <span className="text-xs font-bold text-slate-900">Deep Dive Math</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={deepDive}
              aria-label="Toggle Deep Dive mathematical breakdowns"
              onClick={() => {
                const next = !deepDive;
                setDeepDive(next);
                onToast(
                  next
                    ? 'Deep Dive ON — step-by-step costing & variance algebra enabled'
                    : 'Deep Dive OFF — standard concise tutoring'
                );
              }}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#C8102E]/30 ${
                deepDive ? 'bg-[#C8102E]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                  deepDive ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-slate-600">
            Step-by-step costing &amp; variance formulas, intermediate anchor checks, and ACCA reconciliation proofs.
          </p>
        </div>
      </div>

      {/* Syllabus Focus */}
      <div className="space-y-2 pt-4 border-t border-slate-200">
        <label htmlFor="tutor-area" className="block text-xs font-semibold text-slate-900">
          Syllabus Area Focus
        </label>
        <select
          id="tutor-area"
          value={selectedArea}
          onChange={(e) => onChangeArea(e.target.value as SyllabusFilter)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#C8102E]"
        >
          <option value="ALL">All Areas (A–F)</option>
          <option value="A">Area A · Management Info</option>
          <option value="B">Area B · Data &amp; Forecasting</option>
          <option value="C">Area C · Cost Accounting</option>
          <option value="D">Area D · Budgeting &amp; NPV</option>
          <option value="E">Area E · Standard Costing</option>
          <option value="F">Area F · Performance</option>
        </select>
      </div>

      {/* 29-Topic Structured Drill */}
      <div className="space-y-2.5 pt-4 border-t border-slate-200">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900">29-Topic Guided Drills</span>
          <span className="font-mono text-slate-500 tabular-nums">
            {completedInArea}/{filteredDrills.length}
          </span>
        </div>
        <select
          value={selectedDrillId}
          onChange={(e) => setSelectedDrillId(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#C8102E]"
        >
          {(['A', 'B', 'C', 'D', 'E', 'F'] as SyllabusArea[])
            .filter((a) => selectedArea === 'ALL' || selectedArea === a)
            .map((area) => (
              <optgroup key={area} label={SYLLABUS_AREA_NAMES[area]}>
                {TOPIC_DRILLS.filter((d) => d.area === area).map((item) => (
                  <option key={item.id} value={item.id}>
                    {progress.drillsDone.includes(item.id) ? '✓ ' : ''}
                    {item.label}
                  </option>
                ))}
              </optgroup>
            ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isSending}
            onClick={() => runTopicDrill(false)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Start Drill
          </button>
          <button
            type="button"
            disabled={isSending}
            onClick={() => runTopicDrill(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-slate-400 disabled:opacity-50 bg-white text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Next Topic
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Section B MTQ Launcher */}
      <div className="space-y-2.5 pt-4 border-t border-slate-200">
        <div className="text-xs font-semibold text-slate-900">Section B MTQ Scenarios (10m)</div>
        <select
          value={selectedMtqKey}
          onChange={(e) => setSelectedMtqKey(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#C8102E]"
        >
          {Object.values(SECTION_B_MTQ_BANK).map((mtq) => (
            <option key={mtq.key} value={mtq.key}>
              {mtq.shortTitle}
            </option>
          ))}
          <option value="random">Random Section B MTQ</option>
        </select>
        <button
          type="button"
          onClick={() => launchSectionBMTQ()}
          className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
        >
          Launch 10-Mark MTQ
        </button>
      </div>

      {/* Instant Practice Actions */}
      <div className="space-y-2 pt-4 border-t border-slate-200">
        <div className="text-xs font-semibold text-slate-900">Instant Practice</div>
        <button
          type="button"
          onClick={() => launchInstantKitDrill()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:border-[#C8102E] bg-white text-xs font-semibold text-slate-800 transition-colors"
        >
          <Zap className="w-3.5 h-3.5 text-[#C8102E]" />
          Instant BPP / Kaplan Kit Drill
        </button>
        <button
          type="button"
          onClick={launchEssentialReading}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:border-slate-400 bg-white text-xs font-semibold text-slate-800 transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5 text-slate-600" />
          Essential Reading + TYU
        </button>
        <button
          type="button"
          disabled={isSending}
          onClick={launchWeaknessCoaching}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:border-amber-500 bg-white text-xs font-semibold text-slate-800 transition-colors disabled:opacity-50"
        >
          <Target className="w-3.5 h-3.5 text-amber-600" />
          Coach Weak Areas
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-5.75rem)] flex flex-col gap-3 min-h-[560px]">
      {/* Compact Live Readiness & Area A-F Strip */}
      <div className="shrink-0">
        <ReadinessOverview
          compact
          progress={progress}
          studentName={studentName}
          onPracticeArea={(area) => {
            onChangeArea(area);
            launchInstantKitDrill(area);
          }}
          onStartDiagnostic={onStartDiagnostic}
          onUpdateExamDate={onUpdateExamDate}
        />
      </div>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4">
      {/* Left Main Chat Column */}
      <div className="flex-1 min-w-0 bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Clean Minimal Tutor Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base text-slate-900 truncate">
              AI ACCA MA (F2) Exam Tutor
            </h2>
            <div className="text-xs text-slate-500 flex items-center gap-2 tabular-nums">
              <span>Session Marks: {progress.sessionRight}/{progress.sessionTotal}</span>
              <span aria-hidden="true">·</span>
              <span>Mode: {MODES.find((m) => m.id === mode)?.label}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedArea === 'ALL' ? 'All Areas' : `Area ${selectedArea}`}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={deepDive}
              onClick={() => {
                const next = !deepDive;
                setDeepDive(next);
                onToast(
                  next
                    ? 'Deep Dive ON — step-by-step costing & variance algebra enabled'
                    : 'Deep Dive OFF — standard concise tutoring'
                );
              }}
              title="Toggle step-by-step ACCA MA costing & variance mathematical breakdowns"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                deepDive
                  ? 'bg-[#C8102E] border-[#C8102E] text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              <Sigma className="w-3.5 h-3.5" />
              <span>Deep Dive</span>
              <span
                className={`text-[10px] font-mono uppercase px-1 py-0.5 rounded ${
                  deepDive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {deepDive ? 'ON' : 'OFF'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileControlsOpen((o) => !o)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Drills
            </button>
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                setIsSending(false);
                setMessages([WELCOME_MSG]);
                onToast('Conversation cleared');
              }}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              title="Clear conversation"
              aria-label="Clear conversation"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Controls */}
        {mobileControlsOpen && (
          <div className="lg:hidden p-4 bg-slate-50 border-b border-slate-200 overflow-y-auto max-h-80">
            {controlsPanel}
          </div>
        )}

        {/* Chat Messages Feed */}
        <div
          ref={feedRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) handleImageFile(file);
          }}
          className="flex-1 overflow-y-auto custom-scroll p-5 space-y-5 bg-[#FAFBFD]"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
            >
              {msg.role === 'user' ? (
                <div className="max-w-[82%] bg-slate-900 text-white rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed space-y-2">
                  {msg.imagePreview && (
                    <img
                      src={msg.imagePreview}
                      alt="Uploaded exam question"
                      className="max-h-44 rounded-lg border border-slate-700 object-contain"
                    />
                  )}
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              ) : (
                <div className="max-w-[94%] w-full bg-white border border-slate-200 rounded-2xl rounded-tl-sm p-4 sm:p-5 space-y-3">
                  {msg.isDeepDive && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FEF2F2] border border-[#C8102E]/25 text-[#9F1239] text-[11px] font-semibold">
                      <Sigma className="w-3.5 h-3.5" />
                      <span>Deep Dive · Step-by-Step ACCA MA Mathematical Breakdown</span>
                    </div>
                  )}

                  {msg.scenarioCallout && (
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-1">
                      <div className="font-semibold text-slate-900">Section B Case Scenario (10 Marks)</div>
                      <p>{msg.scenarioCallout}</p>
                    </div>
                  )}

                  {msg.isError ? (
                    <div className="space-y-3">
                      <div className="flex items-start gap-2.5 text-sm text-rose-800">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <span>{msg.text}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => launchInstantKitDrill()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Launch Instant Built-In Kit Drill Instead
                      </button>
                    </div>
                  ) : msg.isStreaming && !msg.text ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#C8102E]" />
                      <span>
                        {msg.isDeepDive
                          ? 'Computing step-by-step ACCA MA mathematical breakdown & reconciliation proof...'
                          : 'Preparing ACCA MA Examiner explanation...'}
                      </span>
                    </div>
                  ) : (
                    <>
                      <FormattedTutorText
                        text={msg.text}
                        showCostBehaviourDiagram={msg.showCostBehaviourDiagram}
                        diagramKey={msg.diagramKey}
                        customDiagram={msg.customDiagram}
                      />
                      {msg.isStreaming && (
                        <span className="inline-block w-2 h-4 bg-[#C8102E] align-middle animate-pulse ml-0.5" />
                      )}
                    </>
                  )}

                  {msg.aiMark && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 overflow-hidden text-xs space-y-0">
                      <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-display font-bold">
                          <PenTool className="w-3.5 h-3.5 text-[#FB7185]" />
                          <span>ACCA Examiner Marksheet · Area {msg.aiMark.area}</span>
                        </div>
                        <div className="flex items-center gap-2.5 font-mono tabular-nums">
                          <span className="font-extrabold text-sm text-emerald-400">
                            {msg.aiMark.marksAwarded} / {msg.aiMark.maxMarks} marks
                          </span>
                          <span className="text-[11px] text-slate-300">
                            ({Math.round((msg.aiMark.marksAwarded / Math.max(1, msg.aiMark.maxMarks)) * 100)}% · {msg.aiMark.verdict})
                          </span>
                        </div>
                      </div>
                      <div className="p-4 space-y-3 bg-white">
                        {msg.aiMark.stepFeedback.length > 0 && (
                          <ul className="space-y-1.5 text-slate-700">
                            {msg.aiMark.stepFeedback.map((line, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {msg.aiMark.trapMissed && (
                          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                            <span>
                              <strong>Examiner Trap: </strong>
                              {msg.aiMark.trapMissed}
                            </span>
                          </div>
                        )}
                        {msg.aiMark.nextStep && (
                          <div className="text-slate-600">
                            <strong className="text-slate-900">Next Focus: </strong>
                            {msg.aiMark.nextStep}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {msg.quizSet && (
                    <QuizCardBlock
                      quizSet={msg.quizSet}
                      onGraded={(earned, max, missed, areaDeltas, title) =>
                        onRecordQuizScore(earned, max, missed, areaDeltas, title)
                      }
                    />
                  )}

                  {!msg.isStreaming && !msg.isError && msg.id !== 'welcome' && (
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(msg.text).catch(() => {});
                          onToast('Copied explanation');
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </button>
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() =>
                          void sendPrompt(
                            'Break down every formula and symbol from your last reply in simple plain-English words with a tiny plug-in number example for a first-time learner.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <SquareFunction className="w-3.5 h-3.5" />
                        Decode formulas
                      </button>
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() =>
                          void sendPrompt(
                            'Give me 2 clickable 2-mark ACCA CBE MCQs based on your previous explanation.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-[#C8102E] hover:bg-rose-50 transition-colors"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Quiz me on this
                      </button>
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() => {
                          setDeepDive(true);
                          void sendPrompt(
                            'Give me a full Deep Dive step-by-step mathematical breakdown of the costing or variance calculations in your previous reply, showing every formula, intermediate anchor figure, calculation table, and reconciliation proof aligned strictly to the ACCA MA syllabus.',
                            { deepDiveOverride: true, modeOverride: 'solver' }
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#9F1239] hover:bg-rose-50 transition-colors"
                      >
                        <Sigma className="w-3.5 h-3.5" />
                        Deep dive math
                      </button>
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() =>
                          void sendPrompt(
                            'Give me an even simpler real-life beginner example of that concept.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        Simpler example
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Pending Screenshot Attachment Preview */}
        {attachment && (
          <div className="px-4 py-2.5 bg-amber-50 border-t border-amber-200 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={attachment.previewUrl}
                alt="Question attachment preview"
                className="w-10 h-10 rounded-md border border-amber-300 object-cover shrink-0"
              />
              <span className="font-medium text-amber-950 truncate">
                Question screenshot attached · add instructions or press Send to solve step-by-step
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="p-1 text-amber-800 hover:text-rose-700"
              aria-label="Remove screenshot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleFormSubmit}
          className="p-3.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImageFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-10 h-10 rounded-xl border border-slate-200 hover:border-slate-400 text-slate-600 flex items-center justify-center shrink-0 transition-colors"
            title="Upload question screenshot"
            aria-label="Upload question screenshot"
          >
            <ImagePlus className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={
              mode === 'mark'
                ? 'Paste your calculation working or upload a photo to get ACCA-style marks & update your readiness...'
                : 'Ask any ACCA MA topic, paste a question, or request 5 MCQs on variances...'
            }
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#C8102E]"
          />

          <button
            type="submit"
            disabled={isSending || (!inputValue.trim() && !attachment)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#9F1239] disabled:opacity-45 text-white text-sm font-semibold transition-colors shrink-0"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {mode === 'mark' ? 'Mark Working' : 'Send'}
            </span>
          </button>
        </form>
      </div>

      {/* Right Desktop Study Controls Rail */}
      <aside className="hidden lg:block w-80 shrink-0 bg-white rounded-xl border border-slate-200 p-4 overflow-y-auto custom-scroll">
        {controlsPanel}
      </aside>
      </div>
    </div>
  );
}
