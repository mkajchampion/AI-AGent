export type SyllabusArea = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type SyllabusFilter = 'ALL' | SyllabusArea;
export type TutorMode = 'explain' | 'quiz' | 'solver' | 'mtq' | 'diagnostic' | 'mark';
export type NavTab =
  | 'tutor'
  | 'question_lab'
  | 'dashboard'
  | 'revision'
  | 'mock'
  | 'sandbox'
  | 'formulae';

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

export interface ChatImageAttachment {
  mimeType: string;
  base64Data: string;
  previewUrl: string;
}

export type DiagramKey =
  | 'anthony_hierarchy'
  | 'data_classification'
  | 'cost_behaviour'
  | 'sampling_methods'
  | 'high_low_regression'
  | 'normal_curve'
  | 'eoq_sawtooth'
  | 'ac_vs_mc'
  | 'process_costing'
  | 'budget_master_flow'
  | 'npv_irr_curve'
  | 'variance_tree'
  | 'roi_ri_bsc'
  | 'vfm_3es';

export interface CustomDiagramSpec {
  type: 'flow' | 'compare';
  title: string;
  caption?: string;
  steps?: Array<{ label: string; detail: string }>;
  columns?: Array<{ heading: string; points: string[] }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  imagePreview?: string;
  quizSet?: QuizSet | null;
  aiMark?: AiMarkResult | null;
  scenarioCallout?: string;
  showCostBehaviourDiagram?: boolean;
  diagramKey?: DiagramKey | null;
  customDiagram?: CustomDiagramSpec | null;
  isDeepDive?: boolean;
  isStreaming?: boolean;
  isError?: boolean;
}

export type QuestionLabFormat = 'mixed' | 'mcq' | 'mtq';
export type QuestionLabDifficulty = 'foundation' | 'exam_standard' | 'examiner_trap';

export interface MasterChapterItem {
  conceptId: number;
  area: SyllabusArea;
  topic: string;
  subtopic: string;
  cognitiveLevel: string;
  summary: string;
  keyRules: string;
  sourceRef: string;
}

export interface KnowledgeBaseStats {
  engine: string;
  areasCount?: number;
  sourcesCount: number;
  chaptersCount?: number;
  conceptsCount: number;
  formulasCount?: number;
  trapsCount?: number;
  practiceQuestionsCount: number;
  verifiedQuestionsCount: number;
  mathTableRowsCount?: number;
  revisionPlanDays?: number;
  syllabusIndexCount: number;
  architectureRulesCount: number;
  ftsIndexedDocs: number;
  publishers: string[];
}

export interface KbSearchHit {
  entityType: string;
  refId: number;
  title: string;
  body: string;
  tags: string;
  area: SyllabusArea;
}

export interface QuestionLabCatalog {
  summary: {
    areaCount: number;
    chapterCount?: number;
    topicCount: number;
    formulaCount: number;
    trapCount: number;
    kitQuestionCount: number;
    mtqCaseCount: number;
  };
  knowledgeBase?: KnowledgeBaseStats;
  chapters?: MasterChapterItem[];
  areas: Array<{
    id: SyllabusArea;
    name: string;
    topicCount: number;
    formulaCount: number;
    trapCount: number;
    kitQuestionCount: number;
    mtqCaseCount: number;
    checklistCount: number;
  }>;
  topics: Array<{
    id: string;
    area: SyllabusArea;
    label: string;
  }>;
  formulas: Array<{
    area: SyllabusArea;
    tag: string;
    title: string;
    formula: string;
  }>;
  traps: Array<{
    area: SyllabusArea;
    errorCode?: string;
    title: string;
    cleanTitle: string;
    detail: string;
  }>;
  mtqBenchmarks: Array<{
    key: string;
    area: SyllabusArea;
    shortTitle: string;
    title: string;
  }>;
}

export interface QuestionLabPack {
  title: string;
  format: QuestionLabFormat;
  sourceMode: 'ai_synthesized' | 'backend_bank';
  scenario?: string;
  examinerNote: string;
  trapsEmbedded: string[];
  groundedSources: string[];
  questions: QuizQuestion[];
  mtqTitle?: string;
  mtqScenario?: string;
  mtqQuestions?: QuizQuestion[];
}
