import {
  ESSENTIAL_READING_BANK,
  EXAM_KIT_BANK,
  PLAN_14,
  SECTION_B_MTQ_BANK,
  SYLLABUS_AREA_NAMES,
  TOPIC_DRILLS,
} from '../src/data/accaData.ts';
import type {
  KnowledgeBaseStats,
  MasterChapterItem,
  QuizQuestion,
  SyllabusArea,
} from '../src/types/acca.ts';
import {
  getKnowledgeBaseStats,
  getMasterChapters,
  getMasterFormulas,
  getMasterSyllabusAreas,
  getMasterTraps,
  getPlayableSqlPracticeQuestions,
  getQuestionLabDbGrounding,
} from './knowledgeDb.ts';

export type CurriculumFilter = 'ALL' | SyllabusArea;

const ALL_AREAS: SyllabusArea[] = ['A', 'B', 'C', 'D', 'E', 'F'];

export interface QuestionLabCatalogResponse {
  summary: {
    areaCount: number;
    chapterCount: number;
    topicCount: number;
    formulaCount: number;
    trapCount: number;
    kitQuestionCount: number;
    mtqCaseCount: number;
  };
  knowledgeBase: KnowledgeBaseStats;
  chapters: MasterChapterItem[];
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
    errorCode: string;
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

export interface CompiledBackendPacket {
  groundingText: string;
  groundedSources: string[];
  resolvedAreas: SyllabusArea[];
  selectedChapterTitles: string[];
}

export function getQuestionLabCatalog(): QuestionLabCatalogResponse {
  const mtqList = Object.values(SECTION_B_MTQ_BANK);
  const knowledgeBase = getKnowledgeBaseStats();
  const chapters = getMasterChapters();
  const masterFormulas = getMasterFormulas();
  const masterTraps = getMasterTraps();

  return {
    summary: {
      areaCount: ALL_AREAS.length,
      chapterCount: chapters.length,
      topicCount: TOPIC_DRILLS.length,
      formulaCount: masterFormulas.length,
      trapCount: masterTraps.length,
      kitQuestionCount: EXAM_KIT_BANK.length + knowledgeBase.practiceQuestionsCount,
      mtqCaseCount: mtqList.length,
    },
    knowledgeBase,
    chapters,
    areas: ALL_AREAS.map((area) => ({
      id: area,
      name: SYLLABUS_AREA_NAMES[area],
      topicCount: TOPIC_DRILLS.filter((d) => d.area === area).length,
      formulaCount: masterFormulas.filter((f) => f.area_code === area).length,
      trapCount: masterTraps.filter((t) => t.area_code === area).length,
      kitQuestionCount: EXAM_KIT_BANK.filter((q) => q.area === area).length,
      mtqCaseCount: mtqList.filter((m) => m.area === area).length,
      checklistCount: ESSENTIAL_READING_BANK[area]?.checklist.length ?? 0,
    })),
    topics: TOPIC_DRILLS.map((d) => ({
      id: d.id,
      area: d.area,
      label: d.label,
    })),
    formulas: masterFormulas.map((f) => ({
      area: f.area_code,
      tag: f.exam_status === 'GIVEN_ON_SHEET' ? 'GIVEN ON SHEET' : 'MUST MEMORISE',
      title: f.formula_name,
      formula: f.formula_expression,
    })),
    traps: masterTraps.map((t) => ({
      area: t.area_code,
      errorCode: t.error_code,
      title: `[${t.error_code}] ${t.topic}`,
      cleanTitle: `${t.error_code}: ${t.topic}`,
      detail: `${t.common_mistake} Rule: ${t.correct_rule}`,
    })),
    mtqBenchmarks: mtqList.map((m) => ({
      key: m.key,
      area: m.area,
      shortTitle: m.shortTitle,
      title: m.title,
    })),
  };
}

export function getAreaGroundingBrief(area: CurriculumFilter): string {
  const masterTraps = getMasterTraps();
  const masterFormulas = getMasterFormulas();

  if (area === 'ALL') {
    const trapsLine = masterTraps
      .slice(0, 8)
      .map((t) => `${t.error_code} (Area ${t.area_code}: ${t.topic})`)
      .join(' | ');
    return `Syllabus Scope: Areas A–F (14 Master Chapters, 29 syllabus drills, ${masterFormulas.length} official formulas, ${masterTraps.length} structured examiner traps, 910 PV/Annuity/Normal Z table values). Priority Traps: ${trapsLine}.`;
  }

  const reading = ESSENTIAL_READING_BANK[area];
  const areaMeta = getMasterSyllabusAreas().find((a) => a.area_code === area);
  const areaTraps = masterTraps
    .filter((t) => t.area_code === area)
    .map(
      (t) =>
        `- [${t.error_code}] ${t.topic}: ${t.common_mistake} -> RULE: ${t.correct_rule} (Intercept: ${t.chatbot_intercept})`
    )
    .join('\n');
  const areaFormulas = masterFormulas
    .filter((f) => f.area_code === area)
    .map((f) => `- ${f.formula_name} [${f.exam_status}]: ${f.formula_expression}`)
    .join('\n');

  return `ACTIVE SYLLABUS BACKEND REFERENCE (${SYLLABUS_AREA_NAMES[area]}):${
    areaMeta?.prerequisite_area
      ? `\nPrerequisite Chain: Builds on Area ${areaMeta.prerequisite_area}${areaMeta.section_b_core ? ' · GUARANTEED SECTION B 10-MARK MTQ AREA' : ''}`
      : ''
  }
Key Checkpoints:
${reading.checklist.map((item) => `- ${item}`).join('\n')}
Official Formulas:
${areaFormulas}
Examiner Traps to Intercept:
${areaTraps}`;
}

export function buildBackendKnowledgePacket(params: {
  area: CurriculumFilter;
  chapterIds?: number[];
  topicIds: string[];
  selectedTraps: string[];
  customFocus?: string;
}): CompiledBackendPacket {
  const chosenTopics =
    params.topicIds.length > 0
      ? TOPIC_DRILLS.filter((d) => params.topicIds.includes(d.id))
      : params.area === 'ALL'
        ? TOPIC_DRILLS
        : TOPIC_DRILLS.filter((d) => d.area === params.area);

  // 1. Master SQLite 3 + FTS5 Grounding (14 Chapters, 25 Formulas, 13 Traps, 44 Verified Qs, PV/Annuity/Z tables)
  const dbGrounding = getQuestionLabDbGrounding({
    area: params.area,
    chapterIds: params.chapterIds,
    customFocus: params.customFocus,
  });

  const resolvedAreasSet = new Set<SyllabusArea>();
  if (params.area !== 'ALL') resolvedAreasSet.add(params.area);
  for (const a of dbGrounding.resolvedChapterAreas) resolvedAreasSet.add(a);
  for (const t of chosenTopics) resolvedAreasSet.add(t.area);
  const resolvedAreas: SyllabusArea[] =
    resolvedAreasSet.size > 0 ? Array.from(resolvedAreasSet) : [...ALL_AREAS];

  const groundedSources: string[] = [];
  const sections: string[] = [];

  if (dbGrounding.text.trim()) {
    groundedSources.push(...dbGrounding.sourceLabels);
    sections.push(dbGrounding.text);
  }

  // 2. Specifically Requested Examiner Traps (when student picked explicit trap codes)
  if (params.selectedTraps.length > 0) {
    const masterTraps = getMasterTraps();
    const picked = masterTraps.filter((t) =>
      params.selectedTraps.some(
        (sel) =>
          sel.includes(t.error_code) ||
          sel.toLowerCase().includes(t.topic.toLowerCase())
      )
    );
    if (picked.length > 0) {
      groundedSources.push(`${picked.length} Student-Targeted Trap Codes`);
      sections.push(
        `=== PRIORITY STUDENT-TARGETED EXAMINER TRAPS (MUST EMBED IN DISTRACTORS) ===\n${picked
          .map(
            (t) =>
              `- [${t.error_code}] ${t.topic}: ${t.common_mistake} | Correct Rule: ${t.correct_rule} | Intercept: ${t.chatbot_intercept}`
          )
          .join('\n')}`
      );
    }
  }

  // 3. Targeted 29-Topic Drill Specs
  const topicSlice = (
    params.topicIds.length > 0
      ? chosenTopics
      : chosenTopics.filter((t) => resolvedAreas.includes(t.area))
  ).slice(0, 8);
  if (topicSlice.length > 0) {
    groundedSources.push(`${topicSlice.length} Syllabus Topic${topicSlice.length === 1 ? '' : 's'}`);
    sections.push(
      `=== TARGETED SYLLABUS DRILL SPECS ===\n${topicSlice
        .map((t) => `- [${t.id} · Area ${t.area}] ${t.label}: ${t.prompt}`)
        .join('\n')}`
    );
  }

  // 4. Essential Reading Checkpoints & Section B MTQ Calibration Sample
  const readingBlocks = resolvedAreas.slice(0, 3).map((a) => {
    const reading = ESSENTIAL_READING_BANK[a];
    const planItems = PLAN_14.filter((p) => p.a === a)
      .map((p) => `Day ${p.d}: ${p.t}`)
      .join('; ');
    return `### ${reading.title} (${planItems})\n${reading.checklist
      .slice(0, 5)
      .map((c) => `- ${c}`)
      .join('\n')}`;
  });
  if (readingBlocks.length > 0) {
    sections.push(`=== SYLLABUS CHECKPOINTS ===\n${readingBlocks.join('\n\n')}`);
  }

  const mtqRefs = Object.values(SECTION_B_MTQ_BANK)
    .filter((m) => resolvedAreas.includes(m.area))
    .slice(0, 1);
  if (mtqRefs.length > 0) {
    const m = mtqRefs[0];
    groundedSources.push(`Section B Blueprint (${m.shortTitle})`);
    sections.push(
      `=== SECTION B MTQ STYLE SAMPLE (INVENT 100% NEW COMPANY & NUMBERS) ===\n- [${m.title}]: ${m.scenario.slice(0, 260)}... (${m.tasks.length} linked 2-mark tasks)`
    );
  }

  return {
    groundingText: sections.join('\n\n').slice(0, 16_000),
    groundedSources,
    resolvedAreas,
    selectedChapterTitles: dbGrounding.selectedChapterTitles,
  };
}

export function getBackendInstantPracticePack(params: {
  area: CurriculumFilter;
  chapterIds?: number[];
  format: 'mixed' | 'mcq' | 'mtq';
  mcqCount: number;
  avoidStems?: string[];
  quotaFallbackNote?: string;
}): {
  title: string;
  format: 'mixed' | 'mcq' | 'mtq';
  sourceMode: 'backend_bank';
  examinerNote: string;
  trapsEmbedded: string[];
  groundedSources: string[];
  questions: QuizQuestion[];
  scenario?: string;
  mtqTitle?: string;
  mtqScenario?: string;
  mtqQuestions?: QuizQuestion[];
} {
  const avoidSet = new Set(
    (params.avoidStems ?? []).map((s) => s.trim().toLowerCase().slice(0, 80))
  );
  const sqlQuestions = getPlayableSqlPracticeQuestions(params.area, params.chapterIds);
  const combinedBank = [...sqlQuestions, ...EXAM_KIT_BANK];
  const pool =
    params.area === 'ALL' && (!params.chapterIds || params.chapterIds.length === 0)
      ? combinedBank
      : sqlQuestions.length > 0
        ? [...sqlQuestions, ...EXAM_KIT_BANK.filter((q) => params.area === 'ALL' || q.area === params.area)]
        : combinedBank.filter((q) => params.area === 'ALL' || q.area === params.area);
  const basePool = pool.length > 0 ? pool : combinedBank;

  // Deduplicate by stem prefix so unseen sorting is clean
  const dedupedPool: QuizQuestion[] = [];
  const seenKey = new Set<string>();
  for (const q of basePool) {
    const k = q.q.trim().toLowerCase().slice(0, 80);
    if (!seenKey.has(k)) {
      seenKey.add(k);
      dedupedPool.push(q);
    }
  }

  const unseen = dedupedPool.filter((q) => !avoidSet.has(q.q.trim().toLowerCase().slice(0, 80)));
  const seen = dedupedPool.filter((q) => avoidSet.has(q.q.trim().toLowerCase().slice(0, 80)));
  const shuffledMcqs = [
    ...[...unseen].sort(() => Math.random() - 0.5),
    ...[...seen].sort(() => Math.random() - 0.5),
  ];
  const pickedMcqs = shuffledMcqs.slice(0, Math.min(params.mcqCount, shuffledMcqs.length));

  const allMtqs = Object.values(SECTION_B_MTQ_BANK);
  const matchingMtqs =
    params.area === 'ALL'
      ? allMtqs
      : allMtqs.filter((m) => m.area === params.area);
  const mtqPool = matchingMtqs.length > 0 ? matchingMtqs : allMtqs;
  const unseenMtqs = mtqPool.filter(
    (m) => !m.tasks.some((t) => avoidSet.has(t.q.trim().toLowerCase().slice(0, 80)))
  );
  const effectiveMtqPool = unseenMtqs.length > 0 ? unseenMtqs : mtqPool;
  const pickedMtq = effectiveMtqPool[Math.floor(Math.random() * effectiveMtqPool.length)];

  const areaLabel =
    params.area === 'ALL' ? 'Areas A–F' : SYLLABUS_AREA_NAMES[params.area];

  if (params.format === 'mtq') {
    const traps = [...new Set(pickedMtq.tasks.map((t) => t.trap).filter(Boolean) as string[])].slice(
      0,
      5
    );
    return {
      title: pickedMtq.title,
      format: 'mtq',
      sourceMode: 'backend_bank',
      scenario: pickedMtq.scenario,
      examinerNote: `Curated backend Section B 10-mark MTQ (${pickedMtq.shortTitle}). Complete all 5 linked tasks (2 marks each) using official ACCA CBE rules.`,
      trapsEmbedded: traps,
      groundedSources: [`Backend Section B Bank · ${pickedMtq.shortTitle}`],
      questions: pickedMtq.tasks,
    };
  }

  if (params.format === 'mcq') {
    const traps = [...new Set(pickedMcqs.map((q) => q.trap).filter(Boolean) as string[])].slice(
      0,
      5
    );
    return {
      title: `Verified Master DB & Kit Drill · ${areaLabel}`,
      format: 'mcq',
      sourceMode: 'backend_bank',
      examinerNote: `Verified Section A Objective Tests fetched directly from the ACCA MA Master SQLite Database & Exam Kit bank for ${areaLabel}.`,
      trapsEmbedded: traps,
      groundedSources: [`Master SQLite DB + Exam Kit (${pickedMcqs.length} OTs)`],
      questions: pickedMcqs,
    };
  }

  const traps = [
    ...new Set(
      [...pickedMcqs, ...pickedMtq.tasks].map((q) => q.trap).filter(Boolean) as string[]
    ),
  ].slice(0, 6);

  return {
    title: `Master DB Exam Pack · ${areaLabel}`,
    format: 'mixed',
    sourceMode: 'backend_bank',
    examinerNote: `Combined verified backend practice pack: ${pickedMcqs.length} Section A Objective Tests from the Master SQLite DB plus a full 10-mark Section B MTQ case (${pickedMtq.shortTitle}).`,
    trapsEmbedded: traps,
    groundedSources: [
      `Master SQLite DB + Exam Kit (${pickedMcqs.length} MCQs)`,
      `Section B Case (${pickedMtq.shortTitle})`,
    ],
    questions: pickedMcqs,
    mtqTitle: pickedMtq.title,
    mtqScenario: pickedMtq.scenario,
    mtqQuestions: pickedMtq.tasks,
  };
}
