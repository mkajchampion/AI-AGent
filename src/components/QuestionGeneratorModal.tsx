import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  FileText,
  Sparkles,
  Loader2,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  Check,
} from 'lucide-react';
import { TOP_12_TRAPS } from '../data/accaData';
import type {
  QuestionGeneratorConfig,
  QuestionGeneratorFile,
  SyllabusFilter,
} from '../types/acca';

interface QuestionGeneratorModalProps {
  open: boolean;
  initialArea: SyllabusFilter;
  initialConfig: QuestionGeneratorConfig | null;
  previousUniqueCount: number;
  isGenerating: boolean;
  onClose: () => void;
  onGenerate: (config: QuestionGeneratorConfig) => Promise<void>;
}

const SAMPLE_VARIANCE_NOTES = `Standard Direct Labour Cost per unit: 3 standard hours at $14/hr = $42/unit.
Budgeted output for May: 2,000 units. Actual output produced: 2,200 units.
Actual hours paid: 6,800 hours at total wages of $98,600.
Machine breakdown caused 350 idle hours (paid at normal rate).
Key rules: Labour Rate Variance uses Hours Paid; Idle Time Variance is always Adverse; Efficiency Variance compares Standard Hours for Actual Output against Actual Hours Worked (Paid − Idle).`;

const SAMPLE_NPV_NOTES = `Capital investment appraisal rules (ACCA MA Area D):
Only relevant incremental cash flows are included. Ignore sunk costs (past R&D), apportioned head office fixed overheads, and non-cash depreciation.
Working capital injected at T0 is recovered at the end of the project.
Cost of capital is 10%. Page 2 Discount Factors: Y1 = 0.909, Y2 = 0.826, Y3 = 0.751, Y4 = 0.683.
IRR linear interpolation uses L + [NPV_L ÷ (NPV_L − NPV_H)] × (H − L). Remember double negative when NPV_H is negative.`;

const TEXT_EXTENSIONS = ['.txt', '.md', '.csv'];
const BINARY_MIMES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
const MAX_BINARY_BYTES = 6 * 1024 * 1024;
const MAX_TEXT_CHARS = 20_000;

export function QuestionGeneratorModal({
  open,
  initialArea,
  initialConfig,
  previousUniqueCount,
  isGenerating,
  onClose,
  onGenerate,
}: QuestionGeneratorModalProps) {
  const [sourceText, setSourceText] = useState(initialConfig?.sourceText ?? '');
  const [file, setFile] = useState<QuestionGeneratorFile | null>(initialConfig?.file ?? null);
  const [format, setFormat] = useState<'section_a' | 'section_b_mtq'>(
    initialConfig?.format ?? 'section_a'
  );
  const [questionCount, setQuestionCount] = useState<number>(initialConfig?.questionCount ?? 5);
  const [difficulty, setDifficulty] = useState<'foundation' | 'exam_standard' | 'examiner_trap'>(
    initialConfig?.difficulty ?? 'examiner_trap'
  );
  const [area, setArea] = useState<SyllabusFilter>(initialConfig?.area ?? initialArea);
  const [includeMulti, setIncludeMulti] = useState<boolean>(initialConfig?.includeMulti ?? true);
  const [selectedTraps, setSelectedTraps] = useState<string[]>(initialConfig?.selectedTraps ?? []);
  const [localError, setLocalError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (initialConfig) {
      setSourceText(initialConfig.sourceText);
      setFile(initialConfig.file);
      setFormat(initialConfig.format);
      setQuestionCount(initialConfig.questionCount);
      setDifficulty(initialConfig.difficulty);
      setArea(initialConfig.area);
      setIncludeMulti(initialConfig.includeMulti);
      setSelectedTraps(initialConfig.selectedTraps);
    } else {
      setArea(initialArea);
    }
    setLocalError(null);
  }, [open, initialConfig, initialArea]);

  if (!open) return null;

  const visibleTraps =
    area === 'ALL'
      ? TOP_12_TRAPS
      : TOP_12_TRAPS.filter((t) => t.area === area);

  const toggleTrap = (title: string) => {
    const clean = title.replace(/^\d+\.\s*/, '');
    setSelectedTraps((prev) => {
      if (prev.includes(clean)) return prev.filter((t) => t !== clean);
      if (prev.length >= 6) return prev;
      return [...prev, clean];
    });
  };

  const handleFilePicked = (picked: File) => {
    setLocalError(null);
    const lowerName = picked.name.toLowerCase();
    const isText =
      picked.type.startsWith('text/') ||
      TEXT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

    if (isText) {
      if (picked.size > 1.5 * 1024 * 1024) {
        setLocalError('Text file is too large (max 1.5 MB).');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const content = String(reader.result || '').trim();
        if (!content) {
          setLocalError('Selected text file appears empty.');
          return;
        }
        setSourceText((prev) => {
          const combined = prev.trim()
            ? `${prev.trim()}\n\n--- ${picked.name} ---\n${content}`
            : content;
          return combined.slice(0, MAX_TEXT_CHARS);
        });
      };
      reader.readAsText(picked);
      return;
    }

    if (BINARY_MIMES.has(picked.type)) {
      if (picked.size > MAX_BINARY_BYTES) {
        setLocalError('PDF or image must be under 6 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64Data = dataUrl.split(',')[1] || '';
        if (!base64Data) {
          setLocalError('Could not read the uploaded file.');
          return;
        }
        setFile({
          mimeType: picked.type,
          base64Data,
          fileName: picked.name,
          sizeBytes: picked.size,
        });
      };
      reader.readAsDataURL(picked);
      return;
    }

    setLocalError('Unsupported format. Upload PDF, PNG, JPEG, WebP, TXT, MD, or CSV.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!sourceText.trim() && !file) {
      setLocalError('Paste your study notes/data or upload a PDF/image first.');
      return;
    }
    await onGenerate({
      sourceText: sourceText.trim(),
      format,
      questionCount: format === 'section_b_mtq' ? 5 : questionCount,
      difficulty,
      area,
      includeMulti,
      selectedTraps,
      file,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-5 h-5 text-[#FB7185] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm truncate">
                ACCA Examiner Question Forge (From Your Own Data)
              </h3>
              <p className="text-[11px] text-slate-300">
                Creates brand-new, unique CBE questions with authentic ACCA traps &amp; Zero Partial Marking
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isGenerating}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40"
            aria-label="Close question generator"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex-1 overflow-y-auto custom-scroll p-5 space-y-5"
        >
          {/* Source Material Input */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="qgen-source"
                className="text-xs font-bold text-slate-900"
              >
                1. Provide Your Study Data, Notes, Formulas, or Financial Table
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSourceText(SAMPLE_VARIANCE_NOTES)}
                  className="text-[11px] font-semibold text-slate-600 hover:text-[#C8102E] underline underline-offset-2"
                >
                  Load Variance Sample
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => setSourceText(SAMPLE_NPV_NOTES)}
                  className="text-[11px] font-semibold text-slate-600 hover:text-[#C8102E] underline underline-offset-2"
                >
                  Load NPV Sample
                </button>
              </div>
            </div>

            <textarea
              id="qgen-source"
              rows={6}
              maxLength={MAX_TEXT_CHARS}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Paste lecture notes, textbook paragraphs, financial tables, formulas, or exam topics here... The AI Examiner will invent brand-new numbers, fresh company scenarios, and realistic ACCA distractor traps strictly from your material."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#C8102E] focus:ring-2 focus:ring-[#C8102E]/10"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                {sourceText.length.toLocaleString()} / {MAX_TEXT_CHARS.toLocaleString()} characters
              </span>
              {sourceText.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSourceText('')}
                  className="text-slate-500 hover:text-rose-700 font-semibold"
                >
                  Clear notes
                </button>
              )}
            </div>

            {/* File Drop / Upload Bar */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) handleFilePicked(dropped);
              }}
              className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 flex flex-wrap items-center justify-between gap-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,application/pdf,image/png,image/jpeg,image/webp,text/plain,text/markdown,text/csv"
                className="hidden"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  if (picked) handleFilePicked(picked);
                  e.target.value = '';
                }}
              />

              {file ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-[#C8102E] shrink-0" />
                  <div className="min-w-0 text-xs">
                    <div className="font-semibold text-slate-900 truncate">{file.fileName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {(file.sizeBytes / 1024).toFixed(0)} KB attached
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 text-xs text-slate-600">
                  <Upload className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    Or drop / upload a <strong>PDF handout, textbook photo, slide screenshot, TXT, MD, or CSV</strong> (up to 6 MB)
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 shrink-0">
                {file && (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                    title="Remove file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-slate-500 text-xs font-semibold text-slate-800 transition-colors"
                >
                  {file ? 'Replace File' : 'Upload File'}
                </button>
              </div>
            </div>
          </div>

          {/* Exam Blueprint Settings */}
          <div className="space-y-3 pt-3 border-t border-slate-200">
            <div className="text-xs font-bold text-slate-900">
              2. ACCA MA (F2) Examiner Blueprint
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {/* Exam Format */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  CBE Exam Format
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFormat('section_a')}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold text-left transition-colors ${
                      format === 'section_a'
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div>Section A · OT</div>
                    <div className="text-[10px] opacity-75 font-normal">2-mark questions</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('section_b_mtq')}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold text-left transition-colors ${
                      format === 'section_b_mtq'
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div>Section B · MTQ</div>
                    <div className="text-[10px] opacity-75 font-normal">10-mark case (5×2m)</div>
                  </button>
                </div>
              </div>

              {/* Examiner Rigour */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  Examiner Rigour &amp; Traps
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['foundation', 'Foundation'],
                      ['exam_standard', 'Exam Std'],
                      ['examiner_trap', 'Trap Heavy'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDifficulty(val)}
                      className={`px-2.5 py-2.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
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
            </div>

            <div className="grid sm:grid-cols-3 gap-3 items-end">
              {/* Question Count (Section A only) */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  {format === 'section_b_mtq' ? 'Tasks in MTQ Case' : 'Number of Questions'}
                </label>
                {format === 'section_b_mtq' ? (
                  <div className="px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs font-mono font-semibold text-slate-700">
                    5 linked tasks (10 marks)
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    {[3, 5, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setQuestionCount(n)}
                        className={`py-2 rounded-lg border font-mono text-xs font-bold transition-colors ${
                          questionCount === n
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {n} Qs
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Syllabus Area */}
              <div className="space-y-1.5">
                <label htmlFor="qgen-area" className="block text-[11px] font-semibold text-slate-600">
                  Syllabus Area Tag
                </label>
                <select
                  id="qgen-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value as SyllabusFilter)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#C8102E]"
                >
                  <option value="ALL">Auto-detect from notes</option>
                  <option value="A">Area A · Management Info</option>
                  <option value="B">Area B · Data &amp; Forecasting</option>
                  <option value="C">Area C · Cost Accounting</option>
                  <option value="D">Area D · Budgeting &amp; NPV</option>
                  <option value="E">Area E · Standard Costing</option>
                  <option value="F">Area F · Performance</option>
                </select>
              </div>

              {/* Select TWO Zero Partial Marking Toggle */}
              <label className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={includeMulti}
                  onChange={(e) => setIncludeMulti(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#C8102E] shrink-0"
                />
                <span className="font-semibold text-slate-800 leading-tight">
                  Include Select-TWO (Zero Partial Marking)
                </span>
              </label>
            </div>
          </div>

          {/* Specific ACCA Examiner Traps Selector */}
          <div className="space-y-2.5 pt-3 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900">
                3. Target Specific ACCA Examiner Traps{' '}
                <span className="font-normal text-slate-500">
                  ({selectedTraps.length === 0 ? 'Auto-select from your data' : `${selectedTraps.length}/6 selected`})
                </span>
              </div>
              {selectedTraps.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTraps([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-700"
                >
                  Reset to Auto
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto custom-scroll pr-1">
              {visibleTraps.map((trap) => {
                const cleanTitle = trap.title.replace(/^\d+\.\s*/, '');
                const active = selectedTraps.includes(cleanTitle);
                return (
                  <button
                    key={trap.title}
                    type="button"
                    onClick={() => toggleTrap(trap.title)}
                    title={trap.detail}
                    className={`px-2.5 py-2 rounded-lg border text-left text-[11px] font-semibold flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-amber-50 border-amber-500 text-amber-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                        active ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {active ? <Check className="w-3 h-3" /> : trap.area}
                    </span>
                    <span className="truncate">{cleanTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Anti-repetition & Examiner Trap Assurance */}
          <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Originality &amp; ACCA Trap Guarantee:</strong> Every generation invents fresh scenarios and clean numbers without repeating previous stems
              {previousUniqueCount > 0 ? ` (${previousUniqueCount} prior questions actively excluded)` : ''}. Distractor options are engineered from real ACCA MA candidate mistakes.
            </div>
          </div>

          {localError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{localError}</span>
            </div>
          )}

          {/* Submit Footer */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              disabled={isGenerating}
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating || (!sourceText.trim() && !file)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] disabled:opacity-45 text-white text-xs font-semibold transition-colors"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authoring Unique ACCA Questions...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Unique ACCA CBE Set</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
