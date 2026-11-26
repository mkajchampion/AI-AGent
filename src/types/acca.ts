export type SyllabusArea = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type SyllabusFilter = 'ALL' | SyllabusArea;
export type TutorMode = 'explain' | 'quiz' | 'solver' | 'mtq' | 'diagnostic';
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

export interface StudyProgressState {
  planDone: number[];
  drillsDone: string[];
  weakAreas: SyllabusArea[];
  bestMock: number | null;
  sessionRight: number;
  sessionTotal: number;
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
  scenarioCallout?: string;
  showCostBehaviourDiagram?: boolean;
  isStreaming?: boolean;
  isError?: boolean;
}
