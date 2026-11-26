import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Content, Part } from '@google/genai';
import { LruTtlCache } from './cache.ts';

export type TutorMode = 'explain' | 'quiz' | 'solver' | 'mtq' | 'diagnostic' | 'mark' | 'forge';
export type SyllabusArea = 'ALL' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface HistoryTurn {
  role: 'user' | 'model';
  text: string;
}

export interface TutorImageInput {
  mimeType: string;
  base64Data: string;
}

export interface TutorRequestPayload {
  message: string;
  mode: TutorMode;
  area: SyllabusArea;
  history: HistoryTurn[];
  image?: TutorImageInput | null;
}

const VALID_MODES = new Set<TutorMode>(['explain', 'quiz', 'solver', 'mtq', 'diagnostic', 'mark', 'forge']);
const VALID_AREAS = new Set<SyllabusArea>(['ALL', 'A', 'B', 'C', 'D', 'E', 'F']);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_MESSAGE_CHARS = 4000;
const MAX_HISTORY_TURNS = 6;
const MAX_IMAGE_BASE64_BYTES = 5 * 1024 * 1024; // ~3.7MB raw image

const MODEL_NAME = 'gemini-4-hydrogen';

// Shared singleton client + LRU cache for instant drill responses
let cachedClient: GoogleGenAI | null = null;
const tutorCache = new LruTtlCache<string>(250, 30 * 60 * 1000);

function getAiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export function validateTutorRequest(body: unknown): TutorRequestPayload {
  if (!body || typeof body !== 'object') {
    throw new Error('INVALID_PAYLOAD: Request body must be a JSON object.');
  }

  const raw = body as Record<string, unknown>;
  const rawMessage = typeof raw.message === 'string' ? raw.message.trim() : '';
  const mode: TutorMode = VALID_MODES.has(raw.mode as TutorMode) ? (raw.mode as TutorMode) : 'explain';
  const area: SyllabusArea = VALID_AREAS.has(raw.area as SyllabusArea) ? (raw.area as SyllabusArea) : 'ALL';

  let image: TutorImageInput | null = null;
  if (raw.image && typeof raw.image === 'object') {
    const imgRaw = raw.image as Record<string, unknown>;
    const mimeType = typeof imgRaw.mimeType === 'string' ? imgRaw.mimeType.trim().toLowerCase() : '';
    const base64Data = typeof imgRaw.base64Data === 'string' ? imgRaw.base64Data.trim() : '';

    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      throw new Error('INVALID_PAYLOAD: Unsupported image format. Use PNG, JPEG, or WebP.');
    }
    if (!base64Data || base64Data.length > MAX_IMAGE_BASE64_BYTES) {
      throw new Error('INVALID_PAYLOAD: Image exceeds maximum size limit (3.5 MB).');
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
      throw new Error('INVALID_PAYLOAD: Malformed image payload.');
    }
    image = { mimeType, base64Data };
  }

  if (!rawMessage && !image) {
    throw new Error('INVALID_PAYLOAD: Provide a question or attach a screenshot.');
  }
  if (rawMessage.length > MAX_MESSAGE_CHARS) {
    throw new Error(`INVALID_PAYLOAD: Question exceeds ${MAX_MESSAGE_CHARS} characters.`);
  }

  const history: HistoryTurn[] = [];
  if (Array.isArray(raw.history)) {
    const trimmed = raw.history.slice(-MAX_HISTORY_TURNS);
    for (const item of trimmed) {
      if (item && typeof item === 'object') {
        const turn = item as Record<string, unknown>;
        const role = turn.role === 'model' ? 'model' : turn.role === 'user' ? 'user' : null;
        const text = typeof turn.text === 'string' ? turn.text.trim().slice(0, 2000) : '';
        if (role && text) {
          history.push({ role, text });
        }
      }
    }
  }

  return {
    message: rawMessage || 'Solve this ACCA MA question screenshot step-by-step and highlight any examiner trap.',
    mode,
    area,
    history,
    image,
  };
}

function buildSystemInstruction(mode: TutorMode, area: SyllabusArea): string {
  return `You are a Senior ACCA MA (F2) Examiner & Diagnostic Tutor.
Active Coaching Mode: ${mode.toUpperCase()}
Syllabus Focus: ${area === 'ALL' ? 'All Areas (A to F)' : `Area ${area}`}

STRICT ACCA MA PEDAGOGICAL & DIAGNOSTIC RULES:
1. CLEAN FORMATTING: NEVER output raw LaTeX (no \\frac, no $...$). Use clean math symbols (×, ÷, √, ², −) and clear headings (### Heading), bullet points, and bold highlights (**text**).
2. BEGINNER FORMULA RULE: For EVERY formula, show: (a) Plain-English words first, (b) decode every symbol, (c) 1-line "why it works", (d) a tiny plug-in number example.
3. STRUCTURED CALCULATION PIPELINE: For numerical questions, follow:
   - Step 1: Extract Given Data (verify units, time periods, Variance vs SD).
   - Step 2: Intermediate Verification Check (OAR, Equivalent Units, Contribution/unit, Flexed Std Hrs).
   - Step 3: Final Calculation & Reasonableness Check.
   - Step 4: ACCA Examiner Trap Warning.
4. DIAGNOSTIC ERROR TAXONOMY (actively intercept these):
   - Rounding/Truncation: Enforce 2 decimal places; flag truncation vs rounding.
   - Spreadsheet Syntax: Text in Excel IF statements MUST have double quotes; $B$1 locks row & col.
   - Cash Budgets & NPV: Strip out non-cash depreciation, provisions, sunk costs & apportioned fixed OH.
   - Working Backwards Variances: Re-anchor Budgeted = Actual + Adverse − Favourable.
   - Labour Paid vs Worked: Rate uses Hours Paid; Efficiency uses Hours Worked; Idle Time is always Adverse.
   - Syllabus Dependencies: If a student struggles in Area E/F, link back to root concepts in Area A/C.
5. INTERACTIVE CBE QUIZ CARDS: Whenever you ask 1 or more MCQ/OT questions, ALWAYS append a fenced \`\`\`json block at the very end in this exact format so the UI renders clickable CBE cards:
\`\`\`json
{"title":"ACCA MA Practice","questions":[{"q":"Question text","opts":["Option A","Option B","Option C","Option D"],"ans":[0],"type":"single","area":"C","exp":"Step-by-step worked solution","trap":"Specific ACCA Examiner Trap"}]}
\`\`\`
For "Select TWO" questions use "type":"multi" and "ans":[0,2] and remind of Zero Partial Marking.
Keep explanations concise, well-structured, and high-yield.`;
}

function buildContents(payload: TutorRequestPayload): Content[] {
  const contents: Content[] = payload.history.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));

  const userParts: Part[] = [{ text: payload.message }];
  if (payload.image) {
    userParts.push({
      inlineData: {
        mimeType: payload.image.mimeType,
        data: payload.image.base64Data,
      },
    });
  }

  contents.push({ role: 'user', parts: userParts });
  return contents;
}

function pickThinkingLevel(mode: TutorMode): ThinkingLevel {
  return mode === 'solver' || mode === 'diagnostic' || mode === 'mark'
    ? ThinkingLevel.MEDIUM
    : ThinkingLevel.LOW;
}

function getCacheKey(payload: TutorRequestPayload): string | null {
  // Only cache clean single-turn text prompts (like 29 Topic Drills & formula decoders)
  if (payload.image || payload.history.length > 0) return null;
  return LruTtlCache.makeKey({
    model: MODEL_NAME,
    mode: payload.mode,
    area: payload.area,
    message: payload.message.toLowerCase(),
  });
}

async function withBackoffRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /429|503|500|UNAVAILABLE|RESOURCE_EXHAUSTED|ECONNRESET|ETIMEDOUT/i.test(msg);
      if (!isTransient || attempt === maxAttempts - 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 450 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

export async function generateTutorReply(
  payload: TutorRequestPayload
): Promise<{ text: string; cached: boolean; model: string }> {
  const cacheKey = getCacheKey(payload);
  const execute = async (): Promise<string> => {
    const ai = getAiClient();
    const response = await withBackoffRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: buildContents(payload),
        config: {
          systemInstruction: buildSystemInstruction(payload.mode, payload.area),
          thinkingConfig: { thinkingLevel: pickThinkingLevel(payload.mode) },
        },
      })
    );
    const text = response.text?.trim();
    if (!text) {
      throw new Error('EMPTY_MODEL_RESPONSE');
    }
    return text;
  };

  if (cacheKey) {
    const { value, hit } = await tutorCache.getOrCompute(cacheKey, execute);
    return { text: value, cached: hit, model: MODEL_NAME };
  }

  const text = await execute();
  return { text, cached: false, model: MODEL_NAME };
}

export async function streamTutorReply(
  payload: TutorRequestPayload,
  onChunk: (chunkText: string) => void
): Promise<{ fullText: string; cached: boolean; model: string }> {
  const cacheKey = getCacheKey(payload);
  if (cacheKey) {
    const cached = tutorCache.get(cacheKey);
    if (cached) {
      onChunk(cached);
      return { fullText: cached, cached: true, model: MODEL_NAME };
    }
  }

  const ai = getAiClient();
  const stream = await withBackoffRetry(() =>
    ai.models.generateContentStream({
      model: MODEL_NAME,
      contents: buildContents(payload),
      config: {
        systemInstruction: buildSystemInstruction(payload.mode, payload.area),
        thinkingConfig: { thinkingLevel: pickThinkingLevel(payload.mode) },
      },
    })
  );

  let fullText = '';
  for await (const chunk of stream) {
    const piece = chunk.text ?? '';
    if (piece) {
      fullText += piece;
      onChunk(piece);
    }
  }

  if (!fullText.trim()) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  if (cacheKey) {
    tutorCache.set(cacheKey, fullText);
  }

  return { fullText, cached: false, model: MODEL_NAME };
}

export interface MarkedWorkingResponse {
  area: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  marksAwarded: number;
  maxMarks: number;
  verdict: 'Pass Standard' | 'Borderline' | 'Needs Review';
  stepFeedback: string[];
  trapMissed: string;
  nextStep: string;
  workedSolution: string;
}

export async function markStudentWorking(
  payload: TutorRequestPayload
): Promise<MarkedWorkingResponse> {
  const ai = getAiClient();
  const areaHint =
    payload.area === 'ALL'
      ? 'Infer the single best ACCA MA syllabus area (A, B, C, D, E, or F) from the student submission.'
      : `The student selected Syllabus Area ${payload.area}; use Area ${payload.area} unless the question clearly belongs to another Area A-F.`;

  const systemInstruction = `You are a Senior ACCA MA (F2) Examiner marking a student's calculation, written answer, or uploaded working screenshot.
${areaHint}
Award realistic ACCA marks (typically out of 2 for an OT item, 4 for a calculation, or up to 10 for a multi-part MTQ working).
NEVER use raw LaTeX. Use clean math symbols (×, ÷, √, ², −).
Be encouraging, precise, and highlight the exact ACCA examiner trap if marks were dropped.`;

  const response = await withBackoffRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: buildContents(payload),
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            area: {
              type: Type.STRING,
              enum: ['A', 'B', 'C', 'D', 'E', 'F'],
            },
            marksAwarded: { type: Type.INTEGER },
            maxMarks: { type: Type.INTEGER },
            verdict: {
              type: Type.STRING,
              enum: ['Pass Standard', 'Borderline', 'Needs Review'],
            },
            stepFeedback: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            trapMissed: { type: Type.STRING },
            nextStep: { type: Type.STRING },
            workedSolution: { type: Type.STRING },
          },
          required: [
            'area',
            'marksAwarded',
            'maxMarks',
            'verdict',
            'stepFeedback',
            'trapMissed',
            'nextStep',
            'workedSolution',
          ],
        },
      },
    })
  );

  const raw = response.text?.trim();
  if (!raw) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  const parsed = JSON.parse(raw) as Partial<MarkedWorkingResponse>;
  const validAreas = new Set(['A', 'B', 'C', 'D', 'E', 'F']);
  const area = (
    parsed.area && validAreas.has(parsed.area)
      ? parsed.area
      : payload.area !== 'ALL'
        ? payload.area
        : 'C'
  ) as MarkedWorkingResponse['area'];

  const maxMarks = Math.max(2, Math.min(10, Math.round(Number(parsed.maxMarks) || 4)));
  const marksAwarded = Math.max(0, Math.min(maxMarks, Math.round(Number(parsed.marksAwarded) || 0)));
  const pct = (marksAwarded / maxMarks) * 100;
  const verdict: MarkedWorkingResponse['verdict'] =
    parsed.verdict === 'Pass Standard' || parsed.verdict === 'Borderline' || parsed.verdict === 'Needs Review'
      ? parsed.verdict
      : pct >= 70
        ? 'Pass Standard'
        : pct >= 50
          ? 'Borderline'
          : 'Needs Review';

  return {
    area,
    marksAwarded,
    maxMarks,
    verdict,
    stepFeedback: Array.isArray(parsed.stepFeedback)
      ? parsed.stepFeedback.filter((s): s is string => typeof s === 'string').slice(0, 6)
      : [],
    trapMissed: typeof parsed.trapMissed === 'string' ? parsed.trapMissed.slice(0, 280) : '',
    nextStep: typeof parsed.nextStep === 'string' ? parsed.nextStep.slice(0, 260) : '',
    workedSolution:
      typeof parsed.workedSolution === 'string' ? parsed.workedSolution.slice(0, 2500) : '',
  };
}

export type QuestionGenFormat = 'section_a' | 'section_b_mtq';
export type QuestionGenDifficulty = 'foundation' | 'exam_standard' | 'examiner_trap';

export interface QuestionGenAttachment {
  mimeType: string;
  base64Data: string;
  fileName?: string;
}

export interface QuestionGenRequestPayload {
  sourceText: string;
  format: QuestionGenFormat;
  questionCount: number;
  difficulty: QuestionGenDifficulty;
  area: SyllabusArea;
  includeMulti: boolean;
  selectedTraps: string[];
  avoidQuestions: string[];
  file?: QuestionGenAttachment | null;
}

export interface GeneratedQuestionItem {
  area: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  ref: string;
  marks: number;
  type: 'single' | 'multi';
  q: string;
  opts: string[];
  ans: number[];
  exp: string;
  trap: string;
}

export interface GeneratedQuestionSetResponse {
  title: string;
  format: QuestionGenFormat;
  scenario?: string;
  examinerNote: string;
  trapsEmbedded: string[];
  questions: GeneratedQuestionItem[];
}

const ALLOWED_SOURCE_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);
const MAX_SOURCE_TEXT_CHARS = 20_000;
const MAX_SOURCE_FILE_BASE64_BYTES = 8_500_000; // ~6MB raw PDF or image

export function validateQuestionGenRequest(body: unknown): QuestionGenRequestPayload {
  if (!body || typeof body !== 'object') {
    throw new Error('INVALID_PAYLOAD: Request body must be a JSON object.');
  }

  const raw = body as Record<string, unknown>;
  const sourceText = typeof raw.sourceText === 'string' ? raw.sourceText.trim() : '';
  const format: QuestionGenFormat =
    raw.format === 'section_b_mtq' ? 'section_b_mtq' : 'section_a';
  const difficulty: QuestionGenDifficulty =
    raw.difficulty === 'foundation' || raw.difficulty === 'examiner_trap'
      ? raw.difficulty
      : 'exam_standard';
  const area: SyllabusArea = VALID_AREAS.has(raw.area as SyllabusArea)
    ? (raw.area as SyllabusArea)
    : 'ALL';
  const includeMulti = raw.includeMulti !== false;

  const rawCount = Math.round(Number(raw.questionCount) || 5);
  const questionCount =
    format === 'section_b_mtq' ? 5 : Math.max(2, Math.min(8, rawCount));

  let file: QuestionGenAttachment | null = null;
  if (raw.file && typeof raw.file === 'object') {
    const f = raw.file as Record<string, unknown>;
    const mimeType = typeof f.mimeType === 'string' ? f.mimeType.trim().toLowerCase() : '';
    const base64Data = typeof f.base64Data === 'string' ? f.base64Data.trim() : '';
    const fileName = typeof f.fileName === 'string' ? f.fileName.trim().slice(0, 120) : undefined;

    if (!ALLOWED_SOURCE_MIMES.has(mimeType)) {
      throw new Error(
        'INVALID_PAYLOAD: Unsupported file type. Upload PDF, PNG, JPEG, WebP, or paste text/TXT/MD/CSV notes.'
      );
    }
    if (!base64Data || base64Data.length > MAX_SOURCE_FILE_BASE64_BYTES) {
      throw new Error('INVALID_PAYLOAD: Uploaded file exceeds the 6 MB limit.');
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
      throw new Error('INVALID_PAYLOAD: Malformed file attachment.');
    }
    file = { mimeType, base64Data, fileName };
  }

  if (!sourceText && !file) {
    throw new Error(
      'INVALID_PAYLOAD: Paste study notes/data or upload a PDF/image before generating questions.'
    );
  }
  if (sourceText.length > MAX_SOURCE_TEXT_CHARS) {
    throw new Error(
      `INVALID_PAYLOAD: Source notes exceed ${MAX_SOURCE_TEXT_CHARS.toLocaleString()} characters.`
    );
  }

  const selectedTraps = Array.isArray(raw.selectedTraps)
    ? raw.selectedTraps
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 120))
        .slice(0, 6)
    : [];

  const avoidQuestions = Array.isArray(raw.avoidQuestions)
    ? raw.avoidQuestions
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 220))
        .slice(-24)
    : [];

  return {
    sourceText,
    format,
    questionCount,
    difficulty,
    area,
    includeMulti,
    selectedTraps,
    avoidQuestions,
    file,
  };
}

export async function generateAccaQuestionsFromData(
  payload: QuestionGenRequestPayload
): Promise<GeneratedQuestionSetResponse> {
  const ai = getAiClient();
  const uniqueSeed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  const formatDirective =
    payload.format === 'section_b_mtq'
      ? `Generate an ORIGINAL ACCA MA Section B 10-Mark Multi-Task Question (MTQ):
- Write a crisp, realistic business mini-case "scenario" (120–220 words) with fresh company name, realistic numbers, and operational context derived from the student's provided data/concepts.
- Create EXACTLY 5 linked 2-mark tasks (10 marks total) that test calculation, interpretation, working backwards, and conceptual judgement from that scenario.
- Include ${payload.includeMulti ? 'at least 1 "Select TWO" (type: "multi", 2 correct indices, Zero Partial Marking) task and 4 single-choice tasks' : '5 single-choice tasks'}.`
      : `Generate EXACTLY ${payload.questionCount} ORIGINAL ACCA MA Section A Objective Test (OT) questions (2 marks each):
- Leave "scenario" as an empty string "".
- Mix computational scenarios, conceptual/statement evaluation, and working-backwards questions where appropriate to the provided data.
- ${payload.includeMulti && payload.questionCount >= 3 ? 'Include 1–2 "Select TWO" questions ("type":"multi" with exactly 2 indices in "ans" and 4–5 options) enforcing ACCA Zero Partial Marking; make the remaining questions "type":"single" with 4 options and 1 index in "ans".' : 'Make all questions "type":"single" with 4 options and 1 index in "ans".'}`;

  const difficultyDirective =
    payload.difficulty === 'foundation'
      ? 'Difficulty: FOUNDATION — clear, accessible ACCA CBE items testing core definitions, direct formula application, and fundamental logic.'
      : payload.difficulty === 'examiner_trap'
        ? 'Difficulty: EXAMINER TRAP HEAVY — engineer every wrong distractor from a realistic ACCA student blunder (e.g., forgetting to square-root variance, using hours paid instead of hours worked for efficiency, flexing fixed overheads, failing to remove depreciation/sunk costs from cash flows, mixing up ROI vs RI controllability, or truncating instead of rounding).'
        : 'Difficulty: EXAM STANDARD — authentic BPP/Kaplan & real ACCA MA CBE level balancing direct testing with subtle examiner traps.';

  const trapSelectionBlock =
    payload.selectedTraps.length > 0
      ? `\nMANDATORY SPECIFIC ACCA EXAMINER TRAPS TO ENGINEER INTO THIS SET (embed these explicitly into scenarios and distractor options wherever compatible with the provided data):\n${payload.selectedTraps
          .map((t, i) => `${i + 1}. ${t}`)
          .join('\n')}\n`
      : '\nSelect the most relevant official ACCA MA Examiner Traps for the provided study data and embed them into distractor options.\n';

  const avoidBlock =
    payload.avoidQuestions.length > 0
      ? `\nPREVIOUSLY GENERATED QUESTION STEMS (STRICTLY DO NOT REPEAT, REUSE NUMBERS FROM, OR PARAPHRASE THESE):\n${payload.avoidQuestions
          .map((q, i) => `${i + 1}. ${q}`)
          .join('\n')}\n`
      : '';

  const systemInstruction = `You are a Chief ACCA MA (F2 — Management Accounting) Examiner authoring brand-new, unique CBE exam questions strictly from a candidate's provided study material.

NON-NEGOTIABLE ACCA EXAMINER STANDARDS:
1. STRICTLY GROUNDED YET 100% ORIGINAL & UNIQUE (Variation Seed: ${uniqueSeed}):
   - Base EVERY question strictly on the topics, rules, formulas, tables, or concepts present in the student's provided notes/document.
   - NEVER copy or lightly reword an existing example or question from the provided material. Always invent fresh company names, new clean numbers, different numerical angles (e.g., working backwards, sensitivity twist, statement pair check), and fresh framing.
2. ${formatDirective}
3. ${difficultyDirective}
4. SYLLABUS AREA TAGGING: ${payload.area === 'ALL' ? 'Assign the most accurate ACCA MA Syllabus Area (A, B, C, D, E, or F) to each question.' : `Tag questions primarily under Area ${payload.area} (unless a sub-concept clearly belongs to another Area A–F).`}
5. MATHEMATICAL ACCURACY & CLEAN FORMATTING:
   - Double-check EVERY arithmetic calculation step-by-step before choosing the correct option index in "ans". Ensure the exact numerical answer appears in "opts" at the 0-based index listed in "ans".
   - NEVER output raw LaTeX (no \\frac, no $...$). Use clean math symbols (×, ÷, √, ², −).
   - For every question, populate "exp" with a clear step-by-step worked solution and "trap" with the specific ACCA Examiner Trap engineered into the distractors.
   - Populate "trapsEmbedded" with 2–5 short labels naming the exact ACCA Examiner Traps woven into this set.
   - Set "ref" to a crisp tag like "Custom OT 1" or "Custom MTQ Task 1".${trapSelectionBlock}${avoidBlock}`;

  const userParts: Part[] = [];
  if (payload.sourceText) {
    userParts.push({
      text: `STUDENT PROVIDED STUDY DATA / NOTES:\n"""\n${payload.sourceText}\n"""\n\nGenerate the unique ACCA MA Examiner-style question set now.`,
    });
  } else {
    userParts.push({
      text: 'Analyze the attached study material/document and generate the unique ACCA MA Examiner-style question set grounded in its content.',
    });
  }

  if (payload.file) {
    userParts.push({
      inlineData: {
        mimeType: payload.file.mimeType,
        data: payload.file.base64Data,
      },
    });
  }

  const response = await withBackoffRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: [{ role: 'user', parts: userParts }],
      config: {
        systemInstruction,
        temperature: 0.75,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            scenario: { type: Type.STRING },
            examinerNote: { type: Type.STRING },
            trapsEmbedded: { type: Type.ARRAY, items: { type: Type.STRING } },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  area: { type: Type.STRING, enum: ['A', 'B', 'C', 'D', 'E', 'F'] },
                  ref: { type: Type.STRING },
                  marks: { type: Type.INTEGER },
                  type: { type: Type.STRING, enum: ['single', 'multi'] },
                  q: { type: Type.STRING },
                  opts: { type: Type.ARRAY, items: { type: Type.STRING } },
                  ans: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                  exp: { type: Type.STRING },
                  trap: { type: Type.STRING },
                },
                required: ['area', 'ref', 'marks', 'type', 'q', 'opts', 'ans', 'exp', 'trap'],
              },
            },
          },
          required: ['title', 'scenario', 'examinerNote', 'trapsEmbedded', 'questions'],
        },
      },
    })
  );

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  const parsed = JSON.parse(rawText) as {
    title?: string;
    scenario?: string;
    examinerNote?: string;
    trapsEmbedded?: string[];
    questions?: Array<Partial<GeneratedQuestionItem>>;
  };

  const validAreas = new Set(['A', 'B', 'C', 'D', 'E', 'F']);
  const fallbackArea = (payload.area !== 'ALL' ? payload.area : 'C') as GeneratedQuestionItem['area'];

  const sanitizedQuestions: GeneratedQuestionItem[] = (parsed.questions || [])
    .slice(0, payload.format === 'section_b_mtq' ? 5 : payload.questionCount)
    .map((item, idx) => {
      const opts = Array.isArray(item.opts)
        ? item.opts.filter((o): o is string => typeof o === 'string' && o.trim().length > 0).slice(0, 5)
        : [];
      const validAns = Array.isArray(item.ans)
        ? Array.from(
            new Set(
              item.ans
                .map((n) => Math.round(Number(n)))
                .filter((n) => Number.isInteger(n) && n >= 0 && n < opts.length)
            )
          ).sort((a, b) => a - b)
        : [];
      const ans = validAns.length > 0 ? validAns : [0];
      const qType: 'single' | 'multi' =
        item.type === 'multi' && ans.length > 1 ? 'multi' : 'single';
      const normalizedAns = qType === 'single' ? [ans[0]] : ans;
      const qArea = (
        item.area && validAreas.has(item.area) ? item.area : fallbackArea
      ) as GeneratedQuestionItem['area'];

      return {
        area: qArea,
        ref:
          typeof item.ref === 'string' && item.ref.trim()
            ? item.ref.trim().slice(0, 32)
            : payload.format === 'section_b_mtq'
              ? `MTQ Task ${idx + 1}`
              : `Custom OT ${idx + 1}`,
        marks: 2,
        type: qType,
        q: typeof item.q === 'string' ? item.q.trim() : '',
        opts,
        ans: normalizedAns,
        exp: typeof item.exp === 'string' ? item.exp.trim() : '',
        trap: typeof item.trap === 'string' ? item.trap.trim() : '',
      };
    })
    .filter((q) => q.q.length > 0 && q.opts.length >= 2);

  if (sanitizedQuestions.length === 0) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  return {
    title:
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim().slice(0, 120)
        : payload.format === 'section_b_mtq'
          ? 'Custom ACCA MA Section B MTQ (10 Marks)'
          : 'Custom ACCA MA Objective Test Set',
    format: payload.format,
    scenario:
      payload.format === 'section_b_mtq' && typeof parsed.scenario === 'string'
        ? parsed.scenario.trim()
        : undefined,
    examinerNote:
      typeof parsed.examinerNote === 'string' && parsed.examinerNote.trim()
        ? parsed.examinerNote.trim()
        : 'Generated fresh from your study material following ACCA MA CBE standards and distractor traps.',
    trapsEmbedded: Array.isArray(parsed.trapsEmbedded)
      ? parsed.trapsEmbedded
          .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          .map((t) => t.trim().slice(0, 100))
          .slice(0, 6)
      : payload.selectedTraps,
    questions: sanitizedQuestions,
  };
}

export function mapUpstreamError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.startsWith('INVALID_PAYLOAD:')) {
    return { status: 400, message: raw.replace('INVALID_PAYLOAD:', '').trim() };
  }
  if (raw === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      message: 'AI tutor key is not configured yet. Check your API key in Settings > Secrets, or use the built-in Kit Drills and Section B MTQs.',
    };
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return {
      status: 403,
      message: 'The configured API key was rejected. Please verify your key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message: 'Rate limit reached on the AI tutor. Wait a few seconds and try again, or use instant Kit Drills.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach the AI exam tutor right now. Please try again in a moment.',
  };
}
