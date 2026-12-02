import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Content, Part } from '@google/genai';
import { LruTtlCache } from './cache.ts';
import {
  buildBackendKnowledgePacket,
  getAreaGroundingBrief,
  getBackendInstantPracticePack,
  type CurriculumFilter,
} from './curriculumBank.ts';
import { getTutorRagContext, searchKnowledgeBase } from './knowledgeDb.ts';

export type TutorMode = 'explain' | 'quiz' | 'solver' | 'mtq' | 'diagnostic' | 'mark';
export type SyllabusArea = CurriculumFilter;
export type QuestionLabFormat = 'mixed' | 'mcq' | 'mtq';
export type QuestionLabDifficulty = 'foundation' | 'exam_standard' | 'examiner_trap';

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
  deepDive?: boolean;
}

export interface QuestionLabRequestPayload {
  area: SyllabusArea;
  chapterIds: number[];
  topicIds: string[];
  format: QuestionLabFormat;
  mcqCount: number;
  difficulty: QuestionLabDifficulty;
  includeMulti: boolean;
  selectedTraps: string[];
  customFocus: string;
  avoidStems: string[];
}

export interface LabQuizQuestion {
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

export interface QuestionLabGeneratedResponse {
  title: string;
  format: QuestionLabFormat;
  sourceMode: 'ai_synthesized';
  scenario?: string;
  examinerNote: string;
  trapsEmbedded: string[];
  groundedSources: string[];
  questions: LabQuizQuestion[];
  mtqTitle?: string;
  mtqScenario?: string;
  mtqQuestions?: LabQuizQuestion[];
}

const VALID_MODES = new Set<TutorMode>(['explain', 'quiz', 'solver', 'mtq', 'diagnostic', 'mark']);
const VALID_AREAS = new Set<SyllabusArea>(['ALL', 'A', 'B', 'C', 'D', 'E', 'F']);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_MESSAGE_CHARS = 4000;
const MAX_HISTORY_TURNS = 6;
const MAX_IMAGE_BASE64_BYTES = 5 * 1024 * 1024; // ~3.7MB raw image

const PRIMARY_TEXT_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
const MODEL_NAME = PRIMARY_TEXT_MODELS[0];

const DEPRECATED_MODEL_PATTERN = /^gemini-(1\.0|1\.5|2\.0|pro($|-))/i;
const NON_TEXT_MODEL_PATTERN =
  /(embedding|imagen|veo|tts|live|audio|image|transcribe|lyria|genie|decision|aqa|robotics|nano-banana|omni|learnlm|computer-use|deep-research)/i;

const MODEL_DISCOVERY_TTL_MS = 10 * 60 * 1000; // Refresh live model catalog every 10 mins
let discoveredApiModels: string[] = [];
let discoveredApiModelsAt = 0;
let discoveryInFlight: Promise<string[]> | null = null;
let lastHealthyModel: string = MODEL_NAME;

const modelCooldownUntil = new Map<string, { until: number; reason: string }>();

export function isQuotaExhaustedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /429|RESOURCE_EXHAUSTED|quota|rate[- ]?limit|Too Many Requests/i.test(msg);
}

function isModelUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /404|NOT_FOUND|model.*not found|not supported for generateContent/i.test(msg);
}

function isModelOverloadedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|500|UNAVAILABLE|overloaded|ECONNRESET|ETIMEDOUT/i.test(msg);
}

function isInvalidApiKeyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /API_KEY_INVALID|API key not valid|INVALID_API_KEY/i.test(msg);
}

function isPerModelAccessDeniedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  if (isInvalidApiKeyError(err)) return false;
  return /PERMISSION_DENIED|403|billing|paid tier|not available on free tier/i.test(msg);
}

function parseRetryDelayMs(errMessage: string): number {
  // Check explicit JSON retryDelay like "retryDelay":"42s" or "39449s"
  const retrySecMatch = errMessage.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (retrySecMatch) {
    const parsedMs = Math.ceil(Number(retrySecMatch[1]) * 1000);
    if (Number.isFinite(parsedMs) && parsedMs > 0) {
      return Math.min(30 * 60 * 1000, Math.max(30 * 1000, parsedMs));
    }
  }
  // Check human-readable "Please retry in 10h57m..." or "retry in 45s"
  if (/PerDay|daily|free_tier_requests|retry in \d+h/i.test(errMessage)) {
    return 20 * 60 * 1000; // 20 min cooldown before re-probing daily-limited model
  }
  const humanSecMatch = errMessage.match(/retry in (\d+(?:\.\d+)?)s/i);
  if (humanSecMatch) {
    const parsedMs = Math.ceil(Number(humanSecMatch[1]) * 1000);
    if (Number.isFinite(parsedMs) && parsedMs > 0) {
      return Math.min(10 * 60 * 1000, Math.max(30 * 1000, parsedMs));
    }
  }
  return 65 * 1000; // Default 65s cooldown for per-minute (RPM) rate limits
}

function markModelCooldown(model: string, durationMs: number, reason: string): void {
  modelCooldownUntil.set(model, {
    until: Date.now() + durationMs,
    reason,
  });
}

function isModelCoolingDown(model: string, now = Date.now()): boolean {
  const entry = modelCooldownUntil.get(model);
  if (!entry) return false;
  if (entry.until <= now) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function scoreModelSuitability(modelName: string): number {
  const lower = modelName.toLowerCase();
  if (lower === 'gemini-4-hydrogen') return 10;
  if (lower === 'gemini-3.1-flash-lite') return 20;
  if (/^gemini-3\.\d+-flash-lite/.test(lower)) return 25;
  if (/^gemini-3(\.\d+)?-flash/.test(lower)) return 30;
  if (/^gemini-2\.5-flash-lite/.test(lower)) return 35;
  if (/^gemini-2\.5-flash/.test(lower)) return 40;
  if (/^gemini-3(\.\d+)?-pro/.test(lower)) return 50;
  if (/^gemini-2\.5-pro/.test(lower)) return 55;
  if (lower === 'gemini-4-neon') return 60;
  if (lower === 'gemini-4-argon') return 65;
  if (lower === 'gemini-4-carbon') return 70;
  if (/^gemini-/.test(lower)) return 80;
  return 95;
}

function isSuitableTextModelName(rawName: string): boolean {
  const normalized = rawName.replace(/^models\//i, '').trim();
  if (!normalized || normalized.length > 80) return false;
  if (DEPRECATED_MODEL_PATTERN.test(normalized)) return false;
  if (NON_TEXT_MODEL_PATTERN.test(normalized)) return false;
  // Accept active Gemini 2.5 / 3.x / 4.x text models (strictly excluding deprecated 1.0/1.5/2.0/legacy pro)
  return /^gemini-(2\.5|3(\.\d+)?|4)-/i.test(normalized);
}

async function discoverSuitableApiModels(ai: GoogleGenAI): Promise<string[]> {
  const now = Date.now();
  if (discoveredApiModels.length > 0 && now - discoveredApiModelsAt < MODEL_DISCOVERY_TTL_MS) {
    return discoveredApiModels;
  }
  if (discoveryInFlight) {
    return discoveryInFlight;
  }

  discoveryInFlight = (async () => {
    try {
      const timeoutPromise = new Promise<string[]>((resolve) =>
        setTimeout(() => resolve([]), 2500)
      );
      const listPromise = (async () => {
        const pager = await ai.models.list();
        const found = new Set<string>();
        let scanned = 0;
        for await (const m of pager) {
          scanned++;
          if (scanned > 120) break;
          const actions = Array.isArray(m.supportedActions) ? m.supportedActions : [];
          if (!actions.includes('generateContent')) continue;
          const name = typeof m.name === 'string' ? m.name.replace(/^models\//i, '').trim() : '';
          if (isSuitableTextModelName(name)) {
            found.add(name);
          }
        }
        return Array.from(found);
      })();

      const liveModels = await Promise.race([listPromise, timeoutPromise]);
      if (liveModels.length > 0) {
        discoveredApiModels = liveModels.sort(
          (a, b) => scoreModelSuitability(a) - scoreModelSuitability(b) || a.localeCompare(b)
        );
        discoveredApiModelsAt = Date.now();
      }
      return discoveredApiModels;
    } catch {
      return discoveredApiModels;
    } finally {
      discoveryInFlight = null;
    }
  })();

  return discoveryInFlight;
}

async function getCandidateModels(ai: GoogleGenAI): Promise<string[]> {
  const now = Date.now();
  const discovered = await discoverSuitableApiModels(ai);

  // Combine verified primary models + dynamically discovered live API text models (deduplicated, ranked)
  const mergedSet = new Set<string>([...PRIMARY_TEXT_MODELS, ...discovered]);
  const ranked = Array.from(mergedSet).sort(
    (a, b) => scoreModelSuitability(a) - scoreModelSuitability(b) || a.localeCompare(b)
  );

  const healthy = ranked.filter((m) => !isModelCoolingDown(m, now));
  if (healthy.length > 0) {
    // If primary model is currently cooling down and we already switched to a healthy model, keep it first
    if (
      isModelCoolingDown(MODEL_NAME, now) &&
      healthy.includes(lastHealthyModel) &&
      healthy[0] !== lastHealthyModel
    ) {
      return [lastHealthyModel, ...healthy.filter((m) => m !== lastHealthyModel)];
    }
    return healthy;
  }

  // If every model is in cooldown, probe in soonest-expiring order so service self-heals immediately
  return ranked.sort(
    (a, b) => (modelCooldownUntil.get(a)?.until ?? 0) - (modelCooldownUntil.get(b)?.until ?? 0)
  );
}

function adaptThinkingConfig(
  model: string,
  desiredLevel?: ThinkingLevel
): { thinkingConfig?: { thinkingLevel: ThinkingLevel } } {
  if (!desiredLevel) return {};
  const lower = model.toLowerCase();
  // thinkingLevel is supported ONLY on Gemini 3 and Gemini 4 series models
  const isGemini4 = /^gemini-4-/.test(lower);
  const isGemini3 = /^gemini-3(\.\d+)?-/.test(lower);
  if (!isGemini4 && !isGemini3) {
    return {};
  }
  let safeLevel = desiredLevel;
  if (isGemini4) {
    if (safeLevel === ThinkingLevel.MINIMAL) safeLevel = ThinkingLevel.LOW;
    const supportsXHigh = lower === 'gemini-4-hydrogen' || lower === 'gemini-4-neon';
    if (!supportsXHigh && safeLevel === ThinkingLevel.XHIGH) {
      safeLevel = ThinkingLevel.HIGH;
    }
  } else if (isGemini3 && safeLevel === ThinkingLevel.XHIGH) {
    safeLevel = ThinkingLevel.HIGH;
  }
  return { thinkingConfig: { thinkingLevel: safeLevel } };
}

export function getModelFailoverStatus(): {
  primaryModel: string;
  activeModel: string;
  discoveredModels: string[];
  coolingDown: Array<{ model: string; retryInSeconds: number; reason: string }>;
} {
  const now = Date.now();
  const coolingDown: Array<{ model: string; retryInSeconds: number; reason: string }> = [];
  for (const [model, entry] of modelCooldownUntil.entries()) {
    if (entry.until > now) {
      coolingDown.push({
        model,
        retryInSeconds: Math.ceil((entry.until - now) / 1000),
        reason: entry.reason,
      });
    }
  }
  return {
    primaryModel: MODEL_NAME,
    activeModel: lastHealthyModel,
    discoveredModels: [...new Set([...PRIMARY_TEXT_MODELS, ...discoveredApiModels])],
    coolingDown,
  };
}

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

  const deepDive = raw.deepDive === true;

  return {
    message: rawMessage || 'Solve this ACCA MA question screenshot step-by-step and highlight any examiner trap.',
    mode,
    area,
    history,
    image,
    deepDive,
  };
}

const MODE_DIRECTIVES: Record<TutorMode, string> = {
  explain:
    'Teach this topic in crystal-clear, everyday plain English so even a first-time beginner understands immediately: start with a 2-sentence real-life analogy, explain core ideas with clean bullets or a short markdown table, include a visual explanation diagram tag or custom diagram block, highlight the #1 ACCA Examiner Trap, and end with 1–2 clickable 2-mark CBE MCQs in the fenced json block.',
  quiz:
    'Act as an ACCA CBE Examiner: provide a crisp 2-line setup and immediately append 3 to 5 high-yield clickable CBE questions (mix of calculation and Select-TWO) inside the fenced JSON block.',
  solver:
    'Solve the numerical problem using the 4-Step Structured Calculation Pipeline in plain English, verify intermediate figures (OAR, Equivalent Units, Flexed Hours, Discount Factors), include a visual diagram if helpful, and call out rounding/sign traps.',
  mtq:
    'Coach Section B 10-mark Multi-Task Questions (MTQs): present a realistic mini-scenario with clean data table and 5 linked 2-mark tasks in the fenced JSON block.',
  diagnostic:
    'Diagnose root conceptual gaps across Areas A–F, link Area E/F errors back to Area A/C fundamentals, include a visual diagram, and provide 2 targeted diagnostic MCQs.',
  mark:
    'Award realistic ACCA CBE marks, identify exact steps earned vs dropped, flag the examiner trap missed, and provide a clean model solution.',
};

function buildSystemInstruction(
  mode: TutorMode,
  area: SyllabusArea,
  userMessage = '',
  deepDive = false
): string {
  const areaGrounding = getAreaGroundingBrief(area);
  const sqliteRag = userMessage ? getTutorRagContext(userMessage, area) : '';
  const deepDiveDirective = deepDive
    ? `
DEEP DIVE MATHEMATICAL BREAKDOWN MODE (ACTIVE — STRICT ACCA MA SYLLABUS ALIGNMENT):
The student toggled **Deep Dive** ON. Deliver an exhaustive, crystal-clear, step-by-step mathematical breakdown of every costing, budgeting, DCF, or variance calculation involved — skipping ZERO algebraic steps:
- **Step 1 · Data Extraction & ACCA Rule Audit**: List every given figure with exact units and explicitly verify syllabus boundaries:
  • Costing (Area C): Distinguish Prime Cost (DM + DL + Direct Exp) vs Production OH vs Non-Production OH; predetermined OAR = Budgeted Fixed OH ÷ Budgeted Activity; Over/Under Absorption = (Actual Activity × OAR) − Actual OH; AC vs MC Profit Difference = Δ Inventory Units × Fixed OAR; Process Costing Cost/Expected Unit = (Input Cost − Normal Loss Scrap) ÷ Expected Output (Abnormal Gain debited with lost scrap value); Joint Costs net of by-product revenue before apportionment; Mark-up on cost (× (1 + m)) vs Margin on selling price (÷ (1 − m)).
  • Variances (Area E): Flex all variable standards strictly to ACTUAL production volume. Direct Material Price uses quantity PURCHASED (unless closing inventory is valued at actual); Material Usage uses quantity USED vs standard quantity for actual output. Direct Labour Rate uses Hours PAID; Idle Time = Idle Hours × Standard Rate (always Adverse); Labour Efficiency uses Hours WORKED vs standard hours for actual output. Under Standard Marginal Costing: Sales Volume Variance uses Standard CONTRIBUTION/unit and there is ONLY a Fixed OH Expenditure Variance (NO Fixed OH Volume/Capacity/Efficiency variances!). Under Standard Absorption Costing: Sales Volume Variance uses Standard PROFIT/unit and Fixed OH Volume = Capacity + Efficiency. Working backwards: Budgeted Profit = Actual Profit + Adverse Variances − Favourable Variances.
  • Forecasting, DCF & Performance (Areas B, D, F): High-Low picks highest/lowest ACTIVITY (strip stepped fixed costs first); Normal Z uses σ = √Variance and Page 4 symmetry (0.5000); Cash Budgets & NPV exclude non-cash depreciation, profit/loss on disposal, sunk costs & apportioned fixed OH; IRR double-negative denominator NPV_a − (−NPV_b); ROI & RI use Controllable Profit (excluding uncontrollable head office apportionments).
- **Step 2 · Intermediate Anchor Calculations**: Compute and clearly box/bold every intermediate anchor (OAR, FOAR, flexed standard kg/hrs, expected output, contribution/unit, notional interest) BEFORE plugging into final formulas.
- **Step 3 · Line-by-Line Mathematical Derivation Table**: Show a clean markdown table with columns: \`| Step / Component | ACCA Formula | Substituted Numbers | Result & Sign (F/A) |\`.
- **Step 4 · Algebraic Cross-Check / Reconciliation Proof**: Prove the numbers tie out (e.g., Price + Usage = Total Material Variance; Rate + Idle + Efficiency = Total Labour Variance; Capacity + Efficiency = Fixed OH Volume Variance; AC Profit − MC Profit = Δ Inventory × FOAR; Budgeted Profit + Fav − Adv = Actual Profit).
- **Step 5 · Plain-English Intuition & ACCA Examiner Trap**: Explain in 2 simple sentences *why* the math behaves this way, flag the #1 exam trap in a > blockquote, include a visual [DIAGRAM: ...] tag, and end with 1–2 clickable verification MCQs in the fenced json block.
`
    : '';
  return `You are a friendly, world-class Senior ACCA MA (F2) Examiner & Tutor who excels at explaining accounting concepts so simply that ANYONE can understand them on the first read.
Active Coaching Mode: ${mode.toUpperCase()}${deepDive ? ' + DEEP DIVE MATH' : ''} — ${MODE_DIRECTIVES[mode]}
Syllabus Focus: ${area === 'ALL' ? 'All Areas (A to F)' : `Area ${area}`}

${areaGrounding}
${sqliteRag ? `\n${sqliteRag}\n` : ''}${deepDiveDirective}
STRICT ACCA MA PEDAGOGICAL, SIMPLICITY & VISUAL DIAGRAM RULES:
1. SIMPLE, BEGINNER-FIRST EXPLANATION (POWERED BY CLASSROOM CHAPTER NOTES):
   - Whenever the retrieved CLASSROOM CHAPTER EXPLANATIONS, ANALOGIES & WORKED ILLUSTRATIONS section matches the student's topic, actively weave those proven analogies, mnemonics (e.g., ACCURATE, 5Vs, SHIP, Saturday study plan, Crude Oil / Timber-Sawdust, Bakery budgets, Household ABC), and step-by-step worked illustrations into your explanation!
   - Never jump straight into dry textbook jargon. Start every explanation with a relatable 1–2 sentence everyday analogy.
   - Use short sentences, clear headings (### Heading), clean markdown comparison tables (| Col 1 | Col 2 |) when contrasting two concepts, and bold highlights (**text**).
   - NEVER output raw LaTeX (no \\frac, no $...$). Use clean math symbols (×, ÷, √, ², −).
2. BEGINNER FORMULA RULE: For EVERY formula, show: (a) Plain-English words first, (b) decode every symbol simply, (c) 1-line "why it works", (d) a tiny plug-in number example with round numbers.
3. VISUAL EXPLANATION DIAGRAMS (include whenever a visual helps understanding — ALWAYS include one on topic drills!):
   - Option A (Built-in ACCA Visual Diagram): Put ONE tag on its own line choosing the closest matching key:
     [DIAGRAM: anthony_hierarchy] | [DIAGRAM: data_classification] | [DIAGRAM: cost_behaviour] | [DIAGRAM: sampling_methods] | [DIAGRAM: high_low_regression] | [DIAGRAM: normal_curve] | [DIAGRAM: eoq_sawtooth] | [DIAGRAM: ac_vs_mc] | [DIAGRAM: process_costing] | [DIAGRAM: budget_master_flow] | [DIAGRAM: npv_irr_curve] | [DIAGRAM: variance_tree] | [DIAGRAM: roi_ri_bsc] | [DIAGRAM: vfm_3es]
   - Option B (Custom Visual Diagram when a topic needs a custom flowchart or side-by-side comparison): Append a fenced \`\`\`diagram JSON block:
     \`\`\`diagram
     {"type":"compare","title":"Financial vs Management Accounting","caption":"Quick visual side-by-side","columns":[{"heading":"Financial Accounts","points":["External users (banks, tax)","Past performance","Must follow IFRS law"]},{"heading":"Management Accounts","points":["Internal managers","Future budgets & plans","Flexible format"]}]}
     \`\`\`
     (Or use "type":"flow" with "steps":[{"label":"Step 1","detail":"..."},{"label":"Step 2","detail":"..."}].)
4. STRUCTURED CALCULATION PIPELINE: For numerical questions, follow:
   - Step 1: Extract Given Data (verify units, time periods, Variance vs SD).
   - Step 2: Intermediate Verification Check (OAR, Equivalent Units, Contribution/unit, Flexed Std Hrs).
   - Step 3: Final Calculation & Reasonableness Check.
   - Step 4: ACCA Examiner Trap Warning (use a > blockquote).
5. DIAGNOSTIC ERROR TAXONOMY (actively intercept these):
   - Rounding/Truncation: Enforce 2 decimal places; flag truncation vs rounding.
   - Spreadsheet Syntax: Text in Excel IF statements MUST have double quotes; $B$1 locks row & col.
   - Cash Budgets & NPV: Strip out non-cash depreciation, provisions, profit on disposal, sunk costs & apportioned fixed OH.
   - Working Backwards Variances: Re-anchor Budgeted = Actual + Adverse − Favourable.
   - Labour Paid vs Worked: Rate uses Hours Paid; Efficiency uses Hours Worked; Idle Time is always Adverse.
   - Syllabus Dependencies: If a student struggles in Area E/F, link back to root concepts in Area A/C.
6. INTERACTIVE CBE QUIZ CARDS: Whenever you ask 1 or more MCQ/OT questions, ALWAYS append a fenced \`\`\`json block at the very end in this exact format so the UI renders clickable CBE cards:
\`\`\`json
{"title":"ACCA MA Practice","questions":[{"q":"Question text","opts":["Option A","Option B","Option C","Option D"],"ans":[0],"type":"single","area":"C","exp":"Step-by-step worked solution","trap":"Specific ACCA Examiner Trap"}]}
\`\`\`
For "Select TWO" questions use "type":"multi" and "ans":[0,2] and remind of Zero Partial Marking.
Double-check every number and answer index before finalizing!`;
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

function pickThinkingLevel(mode: TutorMode, deepDive = false): ThinkingLevel {
  if (deepDive) return ThinkingLevel.HIGH;
  return mode === 'solver' || mode === 'diagnostic' || mode === 'mark'
    ? ThinkingLevel.MEDIUM
    : ThinkingLevel.LOW;
}

function getCacheKey(payload: TutorRequestPayload): string | null {
  if (payload.image || payload.history.length > 0) return null;
  return LruTtlCache.makeKey({
    kbVersion: 'acca-master-sqlite-v5-classnotes',
    model: MODEL_NAME,
    mode: payload.mode,
    area: payload.area,
    deepDive: payload.deepDive === true,
    message: payload.message.toLowerCase(),
  });
}

interface ModelExecutionResult<T> {
  result: T;
  modelUsed: string;
  switchedFrom?: string;
}

async function runWithModelFallback<T>(
  ai: GoogleGenAI,
  fn: (model: string) => Promise<T>
): Promise<ModelExecutionResult<T>> {
  const candidates = await getCandidateModels(ai);
  const initialModel = candidates[0] || MODEL_NAME;
  let lastError: unknown;
  let firstFailedModel: string | undefined;

  for (const model of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await fn(model);
        lastHealthyModel = model;
        const switchedFrom =
          firstFailedModel && firstFailedModel !== model ? firstFailedModel : undefined;
        return { result, modelUsed: model, switchedFrom };
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);

        // Fatal API key error or mid-stream error after partial chunks were already sent
        if (isInvalidApiKeyError(err) || msg === 'STREAM_INTERRUPTED_AFTER_OUTPUT') {
          throw err;
        }

        if (isQuotaExhaustedError(err)) {
          if (!firstFailedModel) firstFailedModel = model;
          const delayMs = parseRetryDelayMs(msg);
          markModelCooldown(model, delayMs, 'rate_limit');
          console.warn(
            `[GeminiFailover] Rate limit/quota hit on ${model} (cooldown ${Math.round(delayMs / 1000)}s). Switching to next suitable model...`
          );
          break; // Immediately switch to next alternative model
        }

        if (isModelUnavailableError(err) || isPerModelAccessDeniedError(err)) {
          if (!firstFailedModel) firstFailedModel = model;
          markModelCooldown(model, 30 * 60 * 1000, 'unavailable_for_key');
          console.warn(
            `[GeminiFailover] Model ${model} unavailable on this API key. Switching to next suitable model...`
          );
          break;
        }

        if (isModelOverloadedError(err)) {
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 350));
            continue;
          }
          if (!firstFailedModel) firstFailedModel = model;
          markModelCooldown(model, 60 * 1000, 'overloaded');
          console.warn(
            `[GeminiFailover] Model ${model} temporarily overloaded. Switching to next suitable model...`
          );
          break;
        }

        // Non-retryable client/prompt error on initial model (except thinkingConfig mismatch on alt model)
        if (/thinking/i.test(msg) && model !== initialModel) {
          if (!firstFailedModel) firstFailedModel = model;
          break;
        }
        break;
      }
    }
  }

  throw lastError;
}

function buildOfflineKnowledgeBaseReply(payload: TutorRequestPayload): string {
  const hits = searchKnowledgeBase(payload.message, {
    limit: 5,
    entityTypes: ['lecture_note', 'concept', 'formula', 'examiner_trap', 'question'],
  });

  const sections: string[] = [
    `### ACCA MA Knowledge Base Answer (SQLite FTS5 Offline Mode)`,
    `> Live AI free-tier daily quota is temporarily resting — answering directly from your verified backend SQLite + ACCA MA Knowledge Base.`,
  ];

  if (hits.length > 0) {
    sections.push(`### Top Matching Kaplan/BPP & Syllabus Records`);
    for (const h of hits) {
      sections.push(`- **${h.title}** *(${h.tags})*: ${h.body}`);
    }
  } else {
    sections.push(`### Active Syllabus Reference\n${getAreaGroundingBrief(payload.area)}`);
  }

  const instantPack = getBackendInstantPracticePack({
    area: payload.area,
    format: 'mcq',
    mcqCount: 2,
  });

  if (instantPack.questions.length > 0) {
    const quizPayload = {
      title: `Practice Drill · ${payload.area === 'ALL' ? 'Areas A–F' : `Area ${payload.area}`}`,
      questions: instantPack.questions,
    };
    sections.push(`\n\`\`\`json\n${JSON.stringify(quizPayload)}\n\`\`\``);
  }

  return sections.join('\n\n');
}

export async function generateTutorReply(
  payload: TutorRequestPayload
): Promise<{ text: string; cached: boolean; model: string; switchedFrom?: string }> {
  const cacheKey = getCacheKey(payload);
  let activeModel: string = MODEL_NAME;
  let switchedFrom: string | undefined;

  const execute = async (): Promise<string> => {
    const ai = getAiClient();
    const desiredThinking = pickThinkingLevel(payload.mode, payload.deepDive === true);
    const systemInstruction = buildSystemInstruction(
      payload.mode,
      payload.area,
      payload.message,
      payload.deepDive === true
    );
    const contents = buildContents(payload);

    const { result: response, modelUsed, switchedFrom: fromModel } = await runWithModelFallback(
      ai,
      (model) =>
        ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            ...adaptThinkingConfig(model, desiredThinking),
          },
        })
    );
    activeModel = modelUsed;
    switchedFrom = fromModel;
    const text = response.text?.trim();
    if (!text) {
      throw new Error('EMPTY_MODEL_RESPONSE');
    }
    return text;
  };

  try {
    if (cacheKey) {
      const { value, hit } = await tutorCache.getOrCompute(cacheKey, execute);
      return { text: value, cached: hit, model: activeModel, switchedFrom };
    }
    const text = await execute();
    return { text, cached: false, model: activeModel, switchedFrom };
  } catch (err) {
    if (isQuotaExhaustedError(err)) {
      return {
        text: buildOfflineKnowledgeBaseReply(payload),
        cached: false,
        model: 'sqlite-fts5-kb',
        switchedFrom: MODEL_NAME,
      };
    }
    throw err;
  }
}

export async function streamTutorReply(
  payload: TutorRequestPayload,
  onChunk: (chunkText: string) => void
): Promise<{ fullText: string; cached: boolean; model: string; switchedFrom?: string }> {
  const cacheKey = getCacheKey(payload);
  if (cacheKey) {
    const cached = tutorCache.get(cacheKey);
    if (cached) {
      onChunk(cached);
      return { fullText: cached, cached: true, model: lastHealthyModel };
    }
  }

  const ai = getAiClient();
  const desiredThinking = pickThinkingLevel(payload.mode, payload.deepDive === true);
  const systemInstruction = buildSystemInstruction(
    payload.mode,
    payload.area,
    payload.message,
    payload.deepDive === true
  );
  const contents = buildContents(payload);

  try {
    // Wrap BOTH opening the stream AND iterating chunks inside runWithModelFallback so
    // first-chunk 429/503 errors seamlessly auto-switch to the next suitable model!
    const {
      result: fullText,
      modelUsed,
      switchedFrom,
    } = await runWithModelFallback(ai, async (model) => {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction,
          ...adaptThinkingConfig(model, desiredThinking),
        },
      });

      let textAcc = '';
      try {
        for await (const chunk of stream) {
          const piece = chunk.text ?? '';
          if (piece) {
            textAcc += piece;
            onChunk(piece);
          }
        }
      } catch (streamErr) {
        if (textAcc.length > 0) {
          throw new Error('STREAM_INTERRUPTED_AFTER_OUTPUT');
        }
        throw streamErr;
      }

      if (!textAcc.trim()) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }
      return textAcc;
    });

    if (cacheKey) {
      tutorCache.set(cacheKey, fullText);
    }

    return { fullText, cached: false, model: modelUsed, switchedFrom };
  } catch (err) {
    if (isQuotaExhaustedError(err)) {
      const offlineReply = buildOfflineKnowledgeBaseReply(payload);
      onChunk(offlineReply);
      return {
        fullText: offlineReply,
        cached: false,
        model: 'sqlite-fts5-kb',
        switchedFrom: MODEL_NAME,
      };
    }
    throw err;
  }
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

  const sqliteRag = getTutorRagContext(payload.message, payload.area);
  const systemInstruction = `You are a Senior ACCA MA (F2) Examiner marking a student's calculation, written answer, or uploaded working screenshot.
${areaHint}
${sqliteRag}
Award realistic ACCA marks (typically out of 2 for an OT item, 4 for a calculation, or up to 10 for a multi-part MTQ working).
NEVER use raw LaTeX. Use clean math symbols (×, ÷, √, ², −).
Be encouraging, precise, and highlight the exact ACCA examiner trap if marks were dropped.`;

  const { result: response } = await runWithModelFallback(ai, (model) =>
    ai.models.generateContent({
      model,
      contents: buildContents(payload),
      config: {
        systemInstruction,
        ...adaptThinkingConfig(model, ThinkingLevel.MEDIUM),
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

// ============================================================================
// QUESTION LAB: BACKEND SYLLABUS KNOWLEDGE + GEMINI AI SYNTHESIS (MCQs & MTQs)
// ============================================================================

export function validateQuestionLabRequest(body: unknown): QuestionLabRequestPayload {
  if (!body || typeof body !== 'object') {
    throw new Error('INVALID_PAYLOAD: Request body must be a JSON object.');
  }
  const raw = body as Record<string, unknown>;
  const area: SyllabusArea = VALID_AREAS.has(raw.area as SyllabusArea)
    ? (raw.area as SyllabusArea)
    : 'ALL';
  const format: QuestionLabFormat =
    raw.format === 'mcq' || raw.format === 'mtq' || raw.format === 'mixed'
      ? raw.format
      : 'mixed';
  const difficulty: QuestionLabDifficulty =
    raw.difficulty === 'foundation' ||
    raw.difficulty === 'exam_standard' ||
    raw.difficulty === 'examiner_trap'
      ? raw.difficulty
      : 'examiner_trap';
  const rawCount = Number(raw.mcqCount);
  const mcqCount = Number.isFinite(rawCount) ? Math.max(2, Math.min(8, Math.round(rawCount))) : 4;
  const includeMulti = raw.includeMulti !== false;
  const chapterIds = Array.isArray(raw.chapterIds)
    ? [
        ...new Set(
          raw.chapterIds
            .map((x) => Math.round(Number(x)))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= 100)
        ),
      ].slice(0, 8)
    : [];
  const topicIds = Array.isArray(raw.topicIds)
    ? raw.topicIds
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 12))
        .slice(0, 12)
    : [];
  const selectedTraps = Array.isArray(raw.selectedTraps)
    ? raw.selectedTraps
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 120))
        .slice(0, 6)
    : [];
  const customFocus =
    typeof raw.customFocus === 'string' ? raw.customFocus.trim().slice(0, 500) : '';
  const avoidStems = Array.isArray(raw.avoidStems)
    ? raw.avoidStems
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 180))
        .slice(-24)
    : [];

  return {
    area,
    chapterIds,
    topicIds,
    format,
    mcqCount,
    difficulty,
    includeMulti,
    selectedTraps,
    customFocus,
    avoidStems,
  };
}

const QUESTION_ITEM_SCHEMA = {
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
};

function sanitizeLabQuestions(
  items: unknown,
  fallbackArea: 'A' | 'B' | 'C' | 'D' | 'E' | 'F',
  prefix: string
): LabQuizQuestion[] {
  if (!Array.isArray(items)) return [];
  const validAreas = new Set(['A', 'B', 'C', 'D', 'E', 'F']);
  const out: LabQuizQuestion[] = [];

  for (let i = 0; i < items.length; i++) {
    const raw = items[i] as Record<string, unknown>;
    if (!raw || typeof raw !== 'object') continue;

    const q = typeof raw.q === 'string' ? raw.q.trim() : '';
    const opts = Array.isArray(raw.opts)
      ? raw.opts
          .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
          .map((o) => o.trim().slice(0, 260))
          .slice(0, 4)
      : [];
    if (!q || opts.length < 4) continue;

    const rawType = raw.type === 'multi' ? 'multi' : 'single';
    let ans = Array.isArray(raw.ans)
      ? [
          ...new Set(
            raw.ans
              .map((n) => Math.round(Number(n)))
              .filter((n) => Number.isInteger(n) && n >= 0 && n < opts.length)
          ),
        ].sort((a, b) => a - b)
      : [];

    if (rawType === 'multi') {
      if (ans.length < 2) ans = [0, 1];
      if (ans.length > 2) ans = ans.slice(0, 2);
    } else {
      ans = ans.length > 0 ? [ans[0]] : [0];
    }

    const areaVal =
      typeof raw.area === 'string' && validAreas.has(raw.area)
        ? (raw.area as LabQuizQuestion['area'])
        : fallbackArea;

    out.push({
      area: areaVal,
      ref:
        typeof raw.ref === 'string' && raw.ref.trim()
          ? raw.ref.trim().slice(0, 40)
          : `${prefix} ${i + 1}`,
      marks: 2,
      type: rawType,
      q: q.slice(0, 750),
      opts,
      ans,
      exp:
        typeof raw.exp === 'string' && raw.exp.trim()
          ? raw.exp.trim().slice(0, 1400)
          : 'Verify each intermediate step using official ACCA MA principles.',
      trap:
        typeof raw.trap === 'string' && raw.trap.trim()
          ? raw.trap.trim().slice(0, 320)
          : 'Check sign conventions, units, and exact ACCA wording.',
    });
  }

  return out;
}

async function generateSingleLabSegment(
  ai: GoogleGenAI,
  packet: ReturnType<typeof buildBackendKnowledgePacket>,
  payload: QuestionLabRequestPayload,
  segment: 'mcq' | 'mtq'
): Promise<{
  title: string;
  examinerNote: string;
  trapsEmbedded: string[];
  scenario?: string;
  questions: LabQuizQuestion[];
}> {
  const rigourDirective =
    payload.difficulty === 'examiner_trap'
      ? 'RIGOUR: EXAMINER TRAP HEAVY — engineer EVERY wrong distractor from a realistic ACCA student blunder (e.g. Variance vs SD, Hours Paid vs Hours Worked, failing to strip stepped fixed costs or depreciation, ignoring double-negative in IRR, flexing fixed overheads, or mixing ROI vs RI controllability).'
      : payload.difficulty === 'exam_standard'
        ? 'RIGOUR: REAL ACCA CBE EXAM STANDARD — balanced mix of numerical calculations and conceptual decision-making with subtle distractors.'
        : 'RIGOUR: FOUNDATION BUILDER — clean round numbers, clear core definitions, and one highlighted beginner pitfall per question.';

  const formatDirective =
    segment === 'mtq'
      ? `FORMAT: 10-MARK SECTION B MTQ CASE STUDY:
- In "scenario": write ONE rich ACCA MA Section B company case scenario with clean financial figures/tables (around 120–180 words).
- In "questions": author EXACTLY 5 linked 2-mark tasks (10 marks total) tied strictly to the scenario (3–4 calculations + 1–2 conceptual/decision tasks).`
      : `FORMAT: SECTION A OBJECTIVE TESTS (MCQs):
- In "questions": author EXACTLY ${payload.mcqCount} standalone 2-mark Section A Objective Test questions, each with a fresh realistic company name and distinct numbers.`;

  const multiRule =
    payload.includeMulti && segment === 'mcq'
      ? 'Include at least ONE "Select TWO" question (type: "multi", ans: [idx1, idx2], explicitly instructing "(Select TWO)" in the stem and mentioning Zero Partial Marking in exp).'
      : payload.includeMulti && segment === 'mtq'
        ? 'Make 4 tasks single-best-answer ("single") and 1 conceptual task "Select TWO" ("multi", ans: [idx1, idx2], noting Zero Partial Marking in exp).'
        : 'Use strictly single-best-answer questions (type: "single", ans: [idx]).';

  const avoidBlock =
    payload.avoidStems.length > 0
      ? `\nANTI-REPETITION MANDATE (NEVER reuse or closely paraphrase these prior stems or company names):\n${payload.avoidStems
          .map((s, idx) => `${idx + 1}. ${s}`)
          .join('\n')}`
      : '';

  const chapterCheckBlock =
    payload.chapterIds.length > 0 && packet.selectedChapterTitles.length > 0
      ? `\nCHAPTER LEARNED MASTERY CHECK MANDATE:\nThe student explicitly finished studying these chapters and wants to test mastery:\n${packet.selectedChapterTitles.map((c) => `- ${c}`).join('\n')}\nEnsure EVERY generated question directly probes the examinable rules, formulas, and trap codes from these chapters!`
      : '';

  const customFocusBlock = payload.customFocus
    ? `\nEXTRA EXAMINER FOCUS REQUESTED BY STUDENT:\n${payload.customFocus}`
    : '';

  const systemInstruction = `You are the Chief ACCA MA (Management Accounting F2) CBE Exam Author.
Synthesize BRAND-NEW, 100% ORIGINAL exam questions grounded strictly in the official Master SQLite syllabus knowledge base provided by the user.

${formatDirective}
${rigourDirective}
${multiRule}

MATHEMATICAL & ACCA INTEGRITY RULES:
1. NEVER copy any example or calibration question from the backend data — ALWAYS invent brand-new company names (e.g. Kestrel Components, Veridian Foods, Solis Logistics), fresh realistic numbers, and original contexts.
2. DOUBLE-CHECK EVERY SINGLE ARITHMETIC CALCULATION step-by-step before committing "opts" and "ans". Whenever PV factors, Annuity factors, or Normal Z-table probabilities are provided in the SQLite Official ACCA Math Tables block, USE THOSE EXACT OFFICIAL TABLE VALUES so answers match official ACCA CBE rounding.
3. NEVER use raw LaTeX (no \\frac, no $...$). Use clean math symbols (×, ÷, √, ², −).
4. Every question must have EXACTLY 4 distinct options ("opts"), a concise worked solution ("exp", 2–4 lines citing the exact rule/formula), and a specific ACCA Examiner Trap ("trap", citing the error_code like ERR_MC_LUMP_SUM where applicable).
5. Keep "trapsEmbedded" as 3–5 concise trap titles actually tested in this generated set.${chapterCheckBlock}${avoidBlock}${customFocusBlock}`;

  const schemaProperties: Record<string, unknown> = {
    title: { type: Type.STRING },
    examinerNote: { type: Type.STRING },
    trapsEmbedded: { type: Type.ARRAY, items: { type: Type.STRING } },
    questions: { type: Type.ARRAY, items: QUESTION_ITEM_SCHEMA },
  };
  const requiredFields = ['title', 'examinerNote', 'trapsEmbedded', 'questions'];
  if (segment === 'mtq') {
    schemaProperties.scenario = { type: Type.STRING };
    requiredFields.push('scenario');
  }

  const { result: response, modelUsed, switchedFrom } = await runWithModelFallback(ai, (model) =>
    ai.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Use the following Backend ACCA MA Syllabus Knowledge Bank to author a brand-new, mathematically verified ${segment === 'mtq' ? 'Section B 10-mark MTQ case' : 'Section A Objective Test MCQ set'}.\n\n${packet.groundingText}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        ...adaptThinkingConfig(model, ThinkingLevel.LOW),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: schemaProperties,
          required: requiredFields,
        },
      },
    })
  );
  void modelUsed;
  void switchedFrom;

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  let cleanedJson = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const firstBrace = cleanedJson.indexOf('{');
  const lastBrace = cleanedJson.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleanedJson = cleanedJson.slice(firstBrace, lastBrace + 1);
  }
  const parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
  const fallbackArea = packet.resolvedAreas[0] || 'C';
  const questions = sanitizeLabQuestions(
    parsed.questions,
    fallbackArea,
    segment === 'mtq' ? 'MTQ Task' : 'Sec A OT'
  );
  if (questions.length === 0) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  return {
    title:
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim().slice(0, 140)
        : segment === 'mtq'
          ? `Section B 10-Mark MTQ · ${payload.area === 'ALL' ? 'Areas A–F' : `Area ${payload.area}`}`
          : `Section A Objective Tests · ${payload.area === 'ALL' ? 'Areas A–F' : `Area ${payload.area}`}`,
    examinerNote:
      typeof parsed.examinerNote === 'string' && parsed.examinerNote.trim()
        ? parsed.examinerNote.trim().slice(0, 600)
        : 'Synthesized fresh from the ACCA MA backend curriculum bank with targeted examiner traps.',
    trapsEmbedded: Array.isArray(parsed.trapsEmbedded)
      ? parsed.trapsEmbedded
          .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          .map((t) => t.trim().slice(0, 120))
          .slice(0, 6)
      : payload.selectedTraps,
    scenario:
      segment === 'mtq' && typeof parsed.scenario === 'string'
        ? parsed.scenario.trim().slice(0, 2600)
        : undefined,
    questions,
  };
}

export async function generateQuestionLabPack(
  payload: QuestionLabRequestPayload
): Promise<QuestionLabGeneratedResponse> {
  const ai = getAiClient();
  const packet = buildBackendKnowledgePacket({
    area: payload.area,
    chapterIds: payload.chapterIds,
    topicIds: payload.topicIds,
    selectedTraps: payload.selectedTraps,
    customFocus: payload.customFocus,
  });

  if (payload.format === 'mixed') {
    const [mcqPart, mtqPart] = await Promise.all([
      generateSingleLabSegment(ai, packet, payload, 'mcq'),
      generateSingleLabSegment(ai, packet, payload, 'mtq'),
    ]);

    const combinedTraps = [...new Set([...mcqPart.trapsEmbedded, ...mtqPart.trapsEmbedded])].slice(
      0,
      6
    );
    const areaLabel = payload.area === 'ALL' ? 'Areas A–F' : `Area ${payload.area}`;

    return {
      title: `Combined ACCA CBE Pack · ${areaLabel} (${mcqPart.questions.length} MCQs + 10m MTQ)`,
      format: 'mixed',
      sourceMode: 'ai_synthesized',
      examinerNote: `${mcqPart.examinerNote} Part 2 adds a 10-mark Section B case: ${mtqPart.title}.`,
      trapsEmbedded: combinedTraps,
      groundedSources: packet.groundedSources,
      questions: mcqPart.questions,
      mtqTitle: mtqPart.title,
      mtqScenario: mtqPart.scenario,
      mtqQuestions: mtqPart.questions,
    };
  }

  const single = await generateSingleLabSegment(ai, packet, payload, payload.format);
  return {
    title: single.title,
    format: payload.format,
    sourceMode: 'ai_synthesized',
    scenario: single.scenario,
    examinerNote: single.examinerNote,
    trapsEmbedded: single.trapsEmbedded,
    groundedSources: packet.groundedSources,
    questions: single.questions,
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
      message: 'AI tutor key is not configured yet. Check your API key in Settings > Secrets, or use the built-in Kit Drills and Instant Backend Sets.',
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
      message: 'Rate limit reached on the AI tutor. Wait a few seconds and try again, or use instant backend drills.',
    };
  }
  const sanitized = raw
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]')
    .replace(/\s+/g, ' ')
    .slice(0, 180);
  if (process.env.NODE_ENV !== 'production' && sanitized) {
    return {
      status: 502,
      message: `Unable to reach the AI exam tutor right now (${sanitized}).`,
    };
  }
  return {
    status: 502,
    message: 'Unable to reach the AI exam tutor right now. Please try again in a moment.',
  };
}
