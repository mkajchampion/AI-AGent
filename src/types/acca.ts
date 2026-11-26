export type SyllabusArea = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type SyllabusFilter = 'ALL' | SyllabusArea;
export type TutorMode = 'explain' | 'quiz' | 'solver' | 'mtq' | 'diagnostic' | 'mark' | 'forge';
export type NavTab = 'tutor' | 'dashboard' | 'revision' | 'mock' | 'sandbox' | 'formulae';

export interface PlanDay {
  d: number;
  a: SyllabusArea;
  t: string;
}

export interface RevisionCard {
  a: SyllabusArea;
  tag: 'MUST MEMORISE' | 'GIVEN (PAGE 1)' | 'GIVEN (PAGE 4)';
  title: string;
  formula: string;
  plain: string;
  example: string;
}

export interface ExaminerTrap {
  title: string;
  detail: string;
  area: SyllabusArea;
}

export interface EssentialReading {
  title: string;
  checklist: string[];
  formulas: [string, string, string][];
}

export interface TopicDrill {
  id: string;
  area: SyllabusArea;
  label: string;
  prompt: string;
}

export interface QuizQuestion {
  id?: string;
  area?: SyllabusArea;
  ref?: string;
  marks?: number;
  type: 'single' | 'multi';
  q: string;
  opts: string[];
  ans: number[];
  exp: string;
  trap?: string;
}

export interface QuizSet {
  title: string;
  questions: QuizQuestion[];
}

export interface SectionBMTQ {
  key: string;
  area: SyllabusArea;
  shortTitle: string;
  title: string;
  scenario: string;
  tasks: QuizQuestion[];
}

export interface AreaStat {
  right: number;
  total: number;
}

export type AreaStatsMap = Record<SyllabusArea, AreaStat>;
export type AreaLastPracticedMap = Record<SyllabusArea, string>;

export interface StudyLoopSteps {
  diagnose: boolean;
  plan: boolean;
  practise: boolean;
  rehearse: boolean;
  marked: boolean;
}

export type StudyAttemptKind = 'diagnostic' | 'quiz' | 'mock' | 'ai_marked';

export interface StudyAttemptRecord {
  id: string;
  uid: string;
  kind: StudyAttemptKind;
  title: string;
  area: SyllabusFilter;
  earned: number;
  max: number;
  pct: number;
  readinessAfter: number;
  trapMissed: string;
  createdAtIso: string;
}

export interface StudyProgressState {
  planDone: number[];
  drillsDone: string[];
  weakAreas: SyllabusArea[];
  bestMock: number | null;
  sessionRight: number;
  sessionTotal: number;
  examDate: string;
  streakDays: number;
  lastActiveDate: string;
  diagnosticDone: boolean;
  weekStartReadiness: number;
  weekStartDate: string;
  areaStats: AreaStatsMap;
  areaLastPracticed: AreaLastPracticedMap;
  loopSteps: StudyLoopSteps;
}

export interface AiMarkResult {
  area: SyllabusArea;
  marksAwarded: number;
  maxMarks: number;
  verdict: 'Pass Standard' | 'Borderline' | 'Needs Review';
  stepFeedback: string[];
  trapMissed: string;
  nextStep: string;
  workedSolution: string;
}

export interface StudentSummaryRow {
  uid: string;
  displayName: string;
  email: string;
  readinessScore: number;
  streakDays: number;
  diagnosticDone: boolean;
  bestMock: number | null;
  examDate: string;
  areaStats: AreaStatsMap;
  loopSteps: StudyLoopSteps;
  lastActiveDate: string;
}

export interface QuestionGeneratorFile {
  mimeType: string;
  base64Data: string;
  fileName: string;
  sizeBytes: number;
}

export interface QuestionGeneratorConfig {
  sourceText: string;
  format: 'section_a' | 'section_b_mtq';
  questionCount: number;
  difficulty: 'foundation' | 'exam_standard' | 'examiner_trap';
  area: SyllabusFilter;
  includeMulti: boolean;
  selectedTraps: string[];
  file: QuestionGeneratorFile | null;
}

export interface ChatImageAttachment {
  mimeType: string;
  base64Data: string;
  previewUrl: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  imagePreview?: string;
  quizSet?: QuizSet | null;
  aiMark?: AiMarkResult | null;
  scenarioCallout?: string;
  generatedFromCustomData?: boolean;
  trapsEmbedded?: string[];
  showCostBehaviourDiagram?: boolean;
  isStreaming?: boolean;
  isError?: boolean;
}
