import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { TOPIC_DRILLS } from '../src/data/accaData.ts';
import { CHAPTER_LECTURE_NOTES_SEED } from './classNotesSeed.ts';
import type {
  KbSearchHit,
  KnowledgeBaseStats,
  MasterChapterItem,
  QuizQuestion,
  SyllabusArea,
  SyllabusFilter,
} from '../src/types/acca.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const MASTER_SQL_PATH = path.join(DATA_DIR, 'acca_ma_f2_master.sql');
const LEGACY_SQL_PATH = path.join(DATA_DIR, 'acca_chatbot_knowledge_base.sql');
const MASTER_DB_PATH = path.join(DATA_DIR, 'acca_ma_f2_master.db');

export interface MasterSyllabusAreaRow {
  area_code: SyllabusArea;
  area_title: string;
  section_b_core: number;
  prerequisite_area: string | null;
  subtopics_json: string;
  exam_notes: string | null;
}

export interface MasterStudyConceptRow {
  concept_id: number;
  area_code: SyllabusArea;
  topic: string;
  subtopic: string;
  cognitive_level: string;
  summary_plain_english: string;
  key_rules: string;
  source_ref: string;
}

export interface MasterFormulaRow {
  formula_id: number;
  area_code: SyllabusArea;
  topic: string;
  formula_name: string;
  exam_status: string;
  formula_expression: string;
  plain_english: string;
  symbol_decoder: string;
  worked_example: string;
  source_ref: string;
}

export interface MasterTrapRow {
  trap_id: number;
  error_code: string;
  area_code: SyllabusArea;
  topic: string;
  common_mistake: string;
  correct_rule: string;
  chatbot_intercept: string;
  source_ref: string;
}

export interface MasterPracticeQuestionRow {
  question_id: number;
  question_ref: string;
  area_code: SyllabusArea;
  topic: string;
  section: string;
  question_type: string;
  marks: number;
  question_text: string;
  options_json: string | null;
  correct_answer: string;
  worked_solution: string;
  examiner_note: string | null;
  source_ref: string;
}

export interface SupplementalConceptRow {
  concept_id: number;
  area_code: SyllabusArea;
  syllabus_area: string;
  topic: string;
  subtopic: string | null;
  content: string;
  language: string | null;
  source_title: string | null;
}

export interface SupplementalQuestionRow {
  question_id: number;
  question_ref: string;
  area_code: SyllabusArea;
  publisher: string | null;
  topic: string;
  question_type: string;
  question_text: string;
  options_json: string | null;
  correct_answer: string | null;
  explanation: string | null;
  marks: number | null;
}

export interface BppSyllabusIndexRow {
  id: number;
  area_code: SyllabusArea;
  part: string;
  topic_code: string;
  topic_name: string;
  marks: number | null;
  time_allocation_mins: number | null;
}

export interface ChapterLectureNoteRow {
  note_id: number;
  chapter_ref: string;
  area_code: SyllabusArea;
  session_date: string;
  topic: string;
  explanation_summary: string;
  analogies_and_rules: string;
  worked_examples: string;
  source_file: string;
}

export interface MathLookupResult {
  pvFactor: { ratePct: number; periodN: number; discountFactor: number } | null;
  annuityFactor: { ratePct: number; periodN: number; annuityFactor: number } | null;
  normalZ: {
    zValue: number;
    areaFromMean: number;
    cumulativeLessThanPositiveZ: number;
    upperTailPositiveZ: number;
  } | null;
  pvSchedule?: Array<{ periodN: number; discountFactor: number; annuityFactor: number }>;
}

export type QueryRouteType = 'qualitative' | 'quantitative' | 'hybrid';

let dbInstance: DatabaseSync | null = null;

function isValidArea(val: string | null | undefined): val is SyllabusArea {
  return val === 'A' || val === 'B' || val === 'C' || val === 'D' || val === 'E' || val === 'F';
}

function mapTextToArea(text: string): SyllabusArea {
  const lower = text.toLowerCase();
  if (
    lower.includes('part f') ||
    lower.includes('area f') ||
    lower.includes('performance') ||
    lower.includes('roi') ||
    lower.includes('residual income') ||
    lower.includes('balanced scorecard') ||
    lower.includes('fitzgerald') ||
    lower.includes('3es') ||
    lower.includes('tqm') ||
    lower.includes('roce')
  ) {
    return 'F';
  }
  if (
    lower.includes('part e') ||
    lower.includes('area e') ||
    lower.includes('standard costing') ||
    lower.includes('variance') ||
    lower.includes('operating statement') ||
    lower.includes('24.3') ||
    lower.includes('ring ring')
  ) {
    return 'E';
  }
  if (
    lower.includes('part d') ||
    lower.includes('area d') ||
    lower.includes('budget') ||
    lower.includes('capital expenditure') ||
    lower.includes('investment appraisal') ||
    lower.includes('project appraisal') ||
    lower.includes('npv') ||
    lower.includes('irr') ||
    lower.includes('payback') ||
    lower.includes('annuity')
  ) {
    return 'D';
  }
  if (
    lower.includes('part c') ||
    lower.includes('area c') ||
    lower.includes('material') ||
    lower.includes('labour') ||
    lower.includes('overhead') ||
    lower.includes('absorption') ||
    lower.includes('marginal') ||
    lower.includes('process costing') ||
    lower.includes('job costing') ||
    lower.includes('batch') ||
    lower.includes('service costing') ||
    lower.includes('joint product') ||
    lower.includes('eoq') ||
    lower.includes('ebq') ||
    lower.includes('inventory') ||
    lower.includes('fifo') ||
    lower.includes('lifo') ||
    lower.includes('avco')
  ) {
    return 'C';
  }
  if (
    lower.includes('part b') ||
    lower.includes('area b') ||
    lower.includes('forecast') ||
    lower.includes('summarising') ||
    lower.includes('correlation') ||
    lower.includes('regression') ||
    lower.includes('high-low') ||
    lower.includes('high low') ||
    lower.includes('index') ||
    lower.includes('time series') ||
    lower.includes('normal distribution') ||
    lower.includes('sampling') ||
    lower.includes('spreadsheet') ||
    lower.includes('expected value')
  ) {
    return 'B';
  }
  return 'A';
}

function cleanSqlDumpForRestore(rawSql: string): string {
  // Strip FTS5 shadow-table DDL/DML emitted by sqlite3 .dump because
  // CREATE VIRTUAL TABLE kb_search USING fts5(...) + INSERT INTO "kb_search"
  // automatically builds and populates the FTS5 index cleanly.
  const shadowPattern =
    /^(CREATE TABLE ['"]?kb_search_(config|content|data|docsize|idx)['"]?|INSERT INTO ["']?kb_search_(config|content|data|docsize|idx)["']?)/i;
  return rawSql
    .split('\n')
    .filter((line) => !shadowPattern.test(line.trim()))
    .join('\n');
}

function ensureSupplementalTables(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bpp_syllabus_index (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      area_code TEXT NOT NULL,
      part TEXT NOT NULL,
      topic_code TEXT NOT NULL,
      topic_name TEXT NOT NULL,
      marks INTEGER,
      time_allocation_mins INTEGER
    );
    CREATE TABLE IF NOT EXISTS chatbot_architecture (
      arch_id INTEGER PRIMARY KEY AUTOINCREMENT,
      domain TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      key_metrics_or_commands TEXT
    );
    CREATE TABLE IF NOT EXISTS supplemental_concepts (
      concept_id INTEGER PRIMARY KEY AUTOINCREMENT,
      area_code TEXT NOT NULL,
      syllabus_area TEXT NOT NULL,
      topic TEXT NOT NULL,
      subtopic TEXT,
      content TEXT NOT NULL,
      language TEXT,
      source_title TEXT
    );
    CREATE TABLE IF NOT EXISTS supplemental_questions (
      question_id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_ref TEXT UNIQUE NOT NULL,
      area_code TEXT NOT NULL,
      publisher TEXT,
      topic TEXT NOT NULL,
      question_type TEXT NOT NULL,
      question_text TEXT NOT NULL,
      options_json TEXT,
      correct_answer TEXT,
      explanation TEXT,
      marks INTEGER
    );
    CREATE TABLE IF NOT EXISTS chapter_lecture_notes (
      note_id INTEGER PRIMARY KEY AUTOINCREMENT,
      chapter_ref TEXT NOT NULL,
      area_code TEXT NOT NULL,
      session_date TEXT NOT NULL,
      topic TEXT NOT NULL,
      explanation_summary TEXT NOT NULL,
      analogies_and_rules TEXT NOT NULL,
      worked_examples TEXT NOT NULL,
      source_file TEXT NOT NULL
    );
  `);
}

function mergeLegacyKaplanBppDump(db: DatabaseSync): void {
  ensureSupplementalTables(db);

  const alreadyMerged = db
    .prepare('SELECT count(*) as c FROM bpp_syllabus_index')
    .get() as { c: number };
  if (alreadyMerged && alreadyMerged.c > 0) return;
  if (!fs.existsSync(LEGACY_SQL_PATH)) return;

  const legacyMem = new DatabaseSync(':memory:');
  try {
    legacyMem.exec('PRAGMA foreign_keys = OFF;');
    const rawLegacy = fs.readFileSync(LEGACY_SQL_PATH, 'utf8');
    legacyMem.exec(cleanSqlDumpForRestore(rawLegacy));

    const existingRefs = new Set(
      (
        db.prepare('SELECT lower(trim(question_ref)) as r FROM practice_questions').all() as Array<{
          r: string;
        }>
      ).map((row) => row.r)
    );

    const legacyIndexRows = legacyMem
      .prepare('SELECT part, topic_code, topic_name, marks, time_allocation_mins FROM syllabus_index')
      .all() as Array<{
      part: string;
      topic_code: string;
      topic_name: string;
      marks: number | null;
      time_allocation_mins: number | null;
    }>;

    const legacyArchRows = legacyMem
      .prepare('SELECT domain, title, content, key_metrics_or_commands FROM chatbot_architecture')
      .all() as Array<{
      domain: string;
      title: string;
      content: string;
      key_metrics_or_commands: string | null;
    }>;

    const legacyConcepts = legacyMem
      .prepare(
        `SELECT sc.syllabus_area, sc.topic, sc.subtopic, sc.content, sc.language, s.title as source_title
         FROM study_concepts sc
         LEFT JOIN sources s ON sc.source_id = s.source_id`
      )
      .all() as Array<{
      syllabus_area: string;
      topic: string;
      subtopic: string | null;
      content: string;
      language: string | null;
      source_title: string | null;
    }>;

    const legacyQuestions = legacyMem
      .prepare(
        `SELECT question_ref, publisher, topic, question_type, question_text, options_json, correct_answer, explanation, marks
         FROM practice_questions`
      )
      .all() as Array<{
      question_ref: string;
      publisher: string | null;
      topic: string;
      question_type: string;
      question_text: string;
      options_json: string | null;
      correct_answer: string | null;
      explanation: string | null;
      marks: number | null;
    }>;

    const insertIdx = db.prepare(
      'INSERT INTO bpp_syllabus_index (area_code, part, topic_code, topic_name, marks, time_allocation_mins) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insertArch = db.prepare(
      'INSERT INTO chatbot_architecture (domain, title, content, key_metrics_or_commands) VALUES (?, ?, ?, ?)'
    );
    const insertSuppConcept = db.prepare(
      'INSERT INTO supplemental_concepts (area_code, syllabus_area, topic, subtopic, content, language, source_title) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const insertSuppQ = db.prepare(
      `INSERT OR IGNORE INTO supplemental_questions
       (question_ref, area_code, publisher, topic, question_type, question_text, options_json, correct_answer, explanation, marks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertFts = db.prepare(
      'INSERT INTO kb_search (entity_type, ref_id, area_code, title, body) VALUES (?, ?, ?, ?, ?)'
    );

    db.exec('BEGIN TRANSACTION');
    try {
      let idxCounter = 0;
      for (const row of legacyIndexRows) {
        idxCounter += 1;
        const area = mapTextToArea(`${row.part} ${row.topic_name}`);
        insertIdx.run(
          area,
          row.part,
          row.topic_code,
          row.topic_name,
          row.marks,
          row.time_allocation_mins
        );
        insertFts.run(
          'syllabus_index',
          idxCounter,
          area,
          `BPP Index ${row.topic_code}: ${row.topic_name}`,
          `${row.part} — ${row.topic_name} (${row.marks ?? '?'} marks, ${row.time_allocation_mins ?? '?'} mins)`
        );
      }

      let archCounter = 0;
      for (const row of legacyArchRows) {
        archCounter += 1;
        insertArch.run(row.domain, row.title, row.content, row.key_metrics_or_commands);
        insertFts.run(
          'architecture',
          archCounter,
          'ALL',
          `${row.domain}: ${row.title}`,
          `${row.content}${row.key_metrics_or_commands ? ` | ${row.key_metrics_or_commands}` : ''}`
        );
      }

      let conceptCounter = 0;
      for (const row of legacyConcepts) {
        conceptCounter += 1;
        const area = mapTextToArea(`${row.syllabus_area} ${row.topic} ${row.subtopic || ''}`);
        insertSuppConcept.run(
          area,
          row.syllabus_area,
          row.topic,
          row.subtopic,
          row.content,
          row.language,
          row.source_title
        );
        insertFts.run(
          'supplemental_concept',
          conceptCounter,
          area,
          `${row.topic}${row.subtopic ? ` - ${row.subtopic}` : ''} (${row.source_title || row.syllabus_area})`,
          row.content
        );
      }

      let suppQCounter = 0;
      for (const row of legacyQuestions) {
        const normRef = row.question_ref.trim().toLowerCase();
        if (existingRefs.has(normRef)) continue;
        existingRefs.add(normRef);
        suppQCounter += 1;
        const area = mapTextToArea(`${row.topic} ${row.question_ref} ${row.question_text}`);
        insertSuppQ.run(
          row.question_ref,
          area,
          row.publisher,
          row.topic,
          row.question_type,
          row.question_text,
          row.options_json,
          row.correct_answer,
          row.explanation,
          row.marks
        );
        const body = `${row.question_text} ${row.correct_answer ? `Answer: ${row.correct_answer}.` : ''} ${row.explanation || ''}`.trim();
        insertFts.run(
          'supplemental_question',
          suppQCounter,
          area,
          `${row.question_ref} [${row.topic}] (${row.publisher || 'Kaplan/BPP'})`,
          body
        );
      }

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } finally {
    legacyMem.close();
  }
}

function seedTopicDrillsIntoFts(db: DatabaseSync): void {
  const existing = db
    .prepare("SELECT count(*) as c FROM kb_search WHERE entity_type = 'topic'")
    .get() as { c: number };
  if (existing && existing.c > 0) return;

  const insertStmt = db.prepare(
    'INSERT INTO kb_search (entity_type, ref_id, area_code, title, body) VALUES (?, ?, ?, ?, ?)'
  );

  db.exec('BEGIN TRANSACTION');
  try {
    TOPIC_DRILLS.forEach((topic, idx) => {
      insertStmt.run('topic', idx + 1, topic.area, `[${topic.id}] ${topic.label}`, topic.prompt);
    });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function seedChapterLectureNotes(db: DatabaseSync): void {
  ensureSupplementalTables(db);
  const existing = db
    .prepare('SELECT count(*) as c FROM chapter_lecture_notes')
    .get() as { c: number };
  if (existing && existing.c >= CHAPTER_LECTURE_NOTES_SEED.length) return;

  const insertNote = db.prepare(
    `INSERT INTO chapter_lecture_notes
      (chapter_ref, area_code, session_date, topic, explanation_summary, analogies_and_rules, worked_examples, source_file)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertFts = db.prepare(
    'INSERT INTO kb_search (entity_type, ref_id, area_code, title, body) VALUES (?, ?, ?, ?, ?)'
  );

  db.exec('BEGIN TRANSACTION');
  try {
    db.exec('DELETE FROM chapter_lecture_notes');
    db.exec("DELETE FROM kb_search WHERE entity_type = 'lecture_note'");

    CHAPTER_LECTURE_NOTES_SEED.forEach((note, idx) => {
      const refId = idx + 1;
      insertNote.run(
        note.chapterRef,
        note.areaCode,
        note.sessionDate,
        note.topic,
        note.explanationSummary,
        note.analogiesAndRules,
        note.workedExamples,
        note.sourceFile
      );
      const body = `${note.explanationSummary} ${note.analogiesAndRules} Worked Illustration: ${note.workedExamples}`;
      insertFts.run(
        'lecture_note',
        refId,
        note.areaCode,
        `[${note.chapterRef}] ${note.topic}`,
        body
      );
    });

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getKnowledgeDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(MASTER_DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = OFF;');

  const tableCheck = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'syllabus_areas'")
    .get() as { name?: string } | undefined;

  let needsSeed = !tableCheck?.name;
  if (!needsSeed) {
    const countRow = db.prepare('SELECT count(*) as c FROM syllabus_areas').get() as { c: number };
    needsSeed = !countRow || countRow.c === 0;
  }

  if (needsSeed) {
    if (!fs.existsSync(MASTER_SQL_PATH)) {
      throw new Error(`Master knowledge base seed file not found at ${MASTER_SQL_PATH}`);
    }
    const rawSql = fs.readFileSync(MASTER_SQL_PATH, 'utf8');
    db.exec(cleanSqlDumpForRestore(rawSql));
  }

  mergeLegacyKaplanBppDump(db);
  seedTopicDrillsIntoFts(db);
  seedChapterLectureNotes(db);

  dbInstance = db;
  return db;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'what', 'when',
  'where', 'which', 'about', 'explain', 'tell', 'give', 'please', 'help', 'into',
  'your', 'more', 'some', 'than', 'then', 'them', 'they', 'been', 'were', 'will',
  'would', 'could', 'should', 'does', 'doing', 'done', 'make', 'made', 'using',
  'used', 'question', 'questions', 'acca', 'answer', 'solve', 'check', 'show',
  'how', 'why', 'are', 'was', 'can', 'not', 'but', 'all', 'any', 'our', 'you',
]);

function buildSafeFtsQuery(rawQuery: string): string | null {
  const tokens = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9_\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    .slice(0, 10);

  if (tokens.length === 0) {
    const fallback = rawQuery
      .toLowerCase()
      .replace(/[^a-z0-9_\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2)
      .slice(0, 5);
    if (fallback.length === 0) return null;
    return fallback.map((t) => `"${t}"*`).join(' OR ');
  }

  return [...new Set(tokens)].map((t) => `"${t}"*`).join(' OR ');
}

export function classifyAccaQueryRoute(message: string): {
  route: QueryRouteType;
  directive: string;
} {
  const hasNumbers = /\d+(?:[.,]\d+)?/.test(message);
  const quantSignals =
    /\b(calculate|compute|find|estimate|value|cost|variance|npv|irr|eoq|ebq|oar|wip|margin|mark-?up|contribution|profit|units|hours|kg|sq\s*m|formula|cell|sum|high-?low|over-?absorb|under-?absorb|fifo|lifo|avco|roi|ri|residual income|budgeted production|average inventory|selling price|closing|discount factor|annuity|z-?score|standard deviation|payback)\b/i.test(
      message
    );
  const qualSignals =
    /\b(define|definition|explain|difference|compare|distinguish|characteristics|advantages|disadvantages|primary|secondary|internal|external|big data|structured|unstructured|semi-?structured|macro|database|spreadsheet|meaning|what is|which of the following|true or false|balanced scorecard|anthony|3es|tqm|fitzgerald)\b/i.test(
      message
    );

  if ((hasNumbers && quantSignals) || (quantSignals && !qualSignals)) {
    return {
      route: 'quantitative',
      directive:
        'QUERY ROUTE: QUANTITATIVE CALCULATION PIPELINE — Extract all given variables, verify units/scales and Variance vs SD, use exact official ACCA PV/Annuity/Z table values where provided, and execute the 4-Step Calculation Pipeline.',
    };
  }
  if (qualSignals && quantSignals) {
    return {
      route: 'hybrid',
      directive:
        'QUERY ROUTE: HYBRID (CONCEPT + CALCULATION) — Define the ACCA concept clearly from the Master Knowledge Base first, then demonstrate with extracted numerical variables and a verified calculation.',
    };
  }
  return {
    route: 'qualitative',
    directive:
      'QUERY ROUTE: QUALITATIVE CONCEPT PIPELINE — Return crisp ACCA definitions, key examinable rules, examiner trap intercepts, and cite matching Master Knowledge Base / Kaplan / BPP / Examiner Report references.',
  };
}

export function getMasterSyllabusAreas(): MasterSyllabusAreaRow[] {
  const db = getKnowledgeDb();
  return db
    .prepare('SELECT * FROM syllabus_areas ORDER BY area_code ASC')
    .all() as unknown as MasterSyllabusAreaRow[];
}

export function getMasterChapters(): MasterChapterItem[] {
  const db = getKnowledgeDb();
  const rows = db
    .prepare('SELECT * FROM study_concepts ORDER BY concept_id ASC')
    .all() as unknown as MasterStudyConceptRow[];
  return rows.map((r) => ({
    conceptId: r.concept_id,
    area: r.area_code,
    topic: r.topic,
    subtopic: r.subtopic,
    cognitiveLevel: r.cognitive_level || 'K/S',
    summary: r.summary_plain_english,
    keyRules: r.key_rules,
    sourceRef: r.source_ref,
  }));
}

export function getMasterFormulas(): MasterFormulaRow[] {
  const db = getKnowledgeDb();
  return db
    .prepare('SELECT * FROM formulas ORDER BY formula_id ASC')
    .all() as unknown as MasterFormulaRow[];
}

export function getMasterTraps(): MasterTrapRow[] {
  const db = getKnowledgeDb();
  return db
    .prepare('SELECT * FROM examiner_traps ORDER BY trap_id ASC')
    .all() as unknown as MasterTrapRow[];
}

export function getKnowledgeBaseStats(): KnowledgeBaseStats {
  const db = getKnowledgeDb();
  const areasCount = (db.prepare('SELECT count(*) as c FROM syllabus_areas').get() as { c: number }).c;
  const sourcesCount = (db.prepare('SELECT count(*) as c FROM sources').get() as { c: number }).c;
  const chaptersCount = (db.prepare('SELECT count(*) as c FROM study_concepts').get() as { c: number }).c;
  const suppConceptsCount = (
    db.prepare('SELECT count(*) as c FROM supplemental_concepts').get() as { c: number }
  ).c;
  const lectureNotesCount = (
    db.prepare('SELECT count(*) as c FROM chapter_lecture_notes').get() as { c: number }
  ).c;
  const formulasCount = (db.prepare('SELECT count(*) as c FROM formulas').get() as { c: number }).c;
  const trapsCount = (db.prepare('SELECT count(*) as c FROM examiner_traps').get() as { c: number }).c;
  const masterQuestionsCount = (
    db.prepare('SELECT count(*) as c FROM practice_questions').get() as { c: number }
  ).c;
  const suppQuestionsCount = (
    db.prepare('SELECT count(*) as c FROM supplemental_questions').get() as { c: number }
  ).c;
  const suppVerifiedCount = (
    db
      .prepare(
        "SELECT count(*) as c FROM supplemental_questions WHERE correct_answer IS NOT NULL AND trim(correct_answer) != ''"
      )
      .get() as { c: number }
  ).c;
  const pvCount = (
    db.prepare('SELECT count(*) as c FROM math_present_value_table').get() as { c: number }
  ).c;
  const annuityCount = (
    db.prepare('SELECT count(*) as c FROM math_annuity_table').get() as { c: number }
  ).c;
  const zCount = (
    db.prepare('SELECT count(*) as c FROM math_normal_z_table').get() as { c: number }
  ).c;
  const revisionPlanDays = (
    db.prepare('SELECT count(*) as c FROM revision_plan_14_day').get() as { c: number }
  ).c;
  const syllabusIndexCount = (
    db.prepare('SELECT count(*) as c FROM bpp_syllabus_index').get() as { c: number }
  ).c;
  const architectureRulesCount = (
    db.prepare('SELECT count(*) as c FROM chatbot_architecture').get() as { c: number }
  ).c;
  const ftsIndexedDocs = (db.prepare('SELECT count(*) as c FROM kb_search').get() as { c: number }).c;
  const categoryRows = db
    .prepare('SELECT DISTINCT category FROM sources ORDER BY category ASC')
    .all() as Array<{ category: string }>;

  return {
    engine: 'ACCA MA Master SQLite 3 + FTS5 (BM25)',
    areasCount,
    sourcesCount: sourcesCount + (lectureNotesCount > 0 ? 1 : 0),
    chaptersCount,
    conceptsCount: chaptersCount + suppConceptsCount + lectureNotesCount,
    formulasCount,
    trapsCount,
    practiceQuestionsCount: masterQuestionsCount + suppQuestionsCount,
    verifiedQuestionsCount: masterQuestionsCount + suppVerifiedCount,
    mathTableRowsCount: pvCount + annuityCount + zCount,
    revisionPlanDays,
    syllabusIndexCount,
    architectureRulesCount,
    ftsIndexedDocs,
    publishers: [
      ...categoryRows.map((r) => r.category),
      ...(lectureNotesCount > 0 ? ['Classroom Chapter Notes'] : []),
    ],
  };
}

export function lookupOfficialMathTables(params: {
  ratePct?: number | null;
  periodN?: number | null;
  zValue?: number | null;
}): MathLookupResult {
  const db = getKnowledgeDb();
  let pvFactor: MathLookupResult['pvFactor'] = null;
  let annuityFactor: MathLookupResult['annuityFactor'] = null;
  let pvSchedule: MathLookupResult['pvSchedule'] = undefined;
  let normalZ: MathLookupResult['normalZ'] = null;

  const rate =
    params.ratePct != null && Number.isFinite(params.ratePct)
      ? Math.round(params.ratePct)
      : null;
  const period =
    params.periodN != null && Number.isFinite(params.periodN)
      ? Math.round(params.periodN)
      : null;

  if (rate !== null && rate >= 1 && rate <= 20) {
    if (period !== null && period >= 1 && period <= 15) {
      const pvRow = db
        .prepare(
          'SELECT discount_factor FROM math_present_value_table WHERE rate_pct = ? AND period_n = ?'
        )
        .get(rate, period) as { discount_factor: number } | undefined;
      if (pvRow) {
        pvFactor = { ratePct: rate, periodN: period, discountFactor: pvRow.discount_factor };
      }

      const annRow = db
        .prepare(
          'SELECT annuity_factor FROM math_annuity_table WHERE rate_pct = ? AND period_n = ?'
        )
        .get(rate, period) as { annuity_factor: number } | undefined;
      if (annRow) {
        annuityFactor = { ratePct: rate, periodN: period, annuityFactor: annRow.annuity_factor };
      }
    }

    const maxSchedulePeriod = period !== null && period >= 1 && period <= 15 ? period : 5;
    const schedRows = db
      .prepare(
        `SELECT pv.period_n, pv.discount_factor, an.annuity_factor
         FROM math_present_value_table pv
         JOIN math_annuity_table an ON pv.period_n = an.period_n AND pv.rate_pct = an.rate_pct
         WHERE pv.rate_pct = ? AND pv.period_n BETWEEN 1 AND ?
         ORDER BY pv.period_n ASC`
      )
      .all(rate, maxSchedulePeriod) as Array<{
      period_n: number;
      discount_factor: number;
      annuity_factor: number;
    }>;

    if (schedRows.length > 0) {
      pvSchedule = schedRows.map((r) => ({
        periodN: r.period_n,
        discountFactor: r.discount_factor,
        annuityFactor: r.annuity_factor,
      }));
    }
  }

  if (params.zValue != null && Number.isFinite(params.zValue)) {
    const absZ = Math.min(3.09, Math.max(0, Math.round(Math.abs(params.zValue) * 100) / 100));
    const zRow = db
      .prepare('SELECT z_value, area_from_mean FROM math_normal_z_table WHERE abs(z_value - ?) < 0.001 LIMIT 1')
      .get(absZ) as { z_value: number; area_from_mean: number } | undefined;
    if (zRow) {
      normalZ = {
        zValue: zRow.z_value,
        areaFromMean: zRow.area_from_mean,
        cumulativeLessThanPositiveZ: Number((0.5 + zRow.area_from_mean).toFixed(4)),
        upperTailPositiveZ: Number((0.5 - zRow.area_from_mean).toFixed(4)),
      };
    }
  }

  return { pvFactor, annuityFactor, normalZ, pvSchedule };
}

export function extractMathLookupContext(text: string, area: SyllabusFilter): string {
  const db = getKnowledgeDb();
  const lines: string[] = [];

  // 1. Detect discount rate % and periods in text
  const rateMatches = [...text.matchAll(/\b([1-9]|1\d|20)\s*%/g)].map((m) => Number(m[1]));
  const periodMatches = [
    ...text.matchAll(/\b(?:year|yr|period|n)\s*=?\s*([1-9]|1[0-5])\b/gi),
    ...text.matchAll(/\b([1-9]|1[0-5])\s*(?:years?|yrs?|periods?)\b/gi),
  ].map((m) => Number(m[1]));

  const uniqueRates = [...new Set(rateMatches)].slice(0, 3);
  const maxPeriod = periodMatches.length > 0 ? Math.min(15, Math.max(...periodMatches)) : 5;

  const wantsDcfTables =
    uniqueRates.length > 0 &&
    /\b(npv|irr|pv|present value|discount|annuity|cost of capital|payback|cash flow|investment|appraisal|perpetuity)\b/i.test(
      text
    );

  if (wantsDcfTables) {
    for (const rate of uniqueRates) {
      const lookup = lookupOfficialMathTables({ ratePct: rate, periodN: maxPeriod });
      if (lookup.pvSchedule && lookup.pvSchedule.length > 0) {
        const pvStr = lookup.pvSchedule
          .map((r) => `Y${r.periodN}=${r.discountFactor.toFixed(3)}`)
          .join(', ');
        const annStr = lookup.pvSchedule
          .map((r) => `AF(n=${r.periodN})=${r.annuityFactor.toFixed(3)}`)
          .join(', ');
        lines.push(`- Official ACCA ${rate}% PV Factors: ${pvStr}`);
        lines.push(`- Official ACCA ${rate}% Annuity Factors: ${annStr}`);
      }
    }
  }

  // 2. Detect Z-score values in text
  const zMatches = [...text.matchAll(/\bz\s*(?:=|of|is)?\s*[-+]?([0-3]\.\d{1,2})\b/gi)].map((m) =>
    Number(m[1])
  );
  const uniqueZs = [...new Set(zMatches)].slice(0, 4);
  if (uniqueZs.length > 0) {
    for (const z of uniqueZs) {
      const lookup = lookupOfficialMathTables({ zValue: z });
      if (lookup.normalZ) {
        lines.push(
          `- Official ACCA Normal Table Z=${lookup.normalZ.zValue.toFixed(2)}: Area(mean to Z)=${lookup.normalZ.areaFromMean.toFixed(4)}, P(Z<+${lookup.normalZ.zValue.toFixed(2)})=${lookup.normalZ.cumulativeLessThanPositiveZ.toFixed(4)}, Tail=${lookup.normalZ.upperTailPositiveZ.toFixed(4)}`
        );
      }
    }
  } else if (/\b(normal distribution|z-?score|standard normal|bell curve)\b/i.test(text)) {
    const commonZs = [0.5, 0.74, 1.0, 1.28, 1.5, 1.64, 1.96, 2.0];
    const rows = db
      .prepare(
        `SELECT z_value, area_from_mean FROM math_normal_z_table WHERE z_value IN (${commonZs
          .map(() => '?')
          .join(',')}) ORDER BY z_value ASC`
      )
      .all(...commonZs) as Array<{ z_value: number; area_from_mean: number }>;
    if (rows.length > 0) {
      lines.push(
        `- Official ACCA Page 4 Normal Table (Area mean to Z): ${rows
          .map((r) => `Z=${r.z_value.toFixed(2)}→${r.area_from_mean.toFixed(4)}`)
          .join(' | ')}`
      );
    }
  }

  // 3. Fallback default official tables for Area D (Capital Appraisal) or Area B (Statistics)
  if (lines.length === 0 && area === 'D') {
    for (const rate of [10, 12, 15]) {
      const lookup = lookupOfficialMathTables({ ratePct: rate, periodN: 5 });
      if (lookup.pvSchedule) {
        lines.push(
          `- Official ACCA ${rate}% PV/Annuity (Y1–Y5): ${lookup.pvSchedule
            .map((r) => `Y${r.periodN} PV=${r.discountFactor.toFixed(3)} AF=${r.annuityFactor.toFixed(3)}`)
            .join('; ')}`
        );
      }
    }
  }

  if (lines.length === 0) return '';
  return `=== OFFICIAL ACCA FORMULA SHEET MATH TABLES (SQLITE EXACT LOOKUP) ===\n${lines.join('\n')}`;
}

export function searchKnowledgeBase(
  query: string,
  options?: { limit?: number; entityTypes?: string[]; area?: SyllabusFilter }
): KbSearchHit[] {
  const db = getKnowledgeDb();
  const limit = Math.max(1, Math.min(20, options?.limit ?? 8));
  const ftsQuery = buildSafeFtsQuery(query);
  if (!ftsQuery) return [];

  try {
    const allowedTypes = options?.entityTypes?.filter(Boolean);
    const clauses: string[] = ['kb_search MATCH ?'];
    const params: Array<string | number> = [ftsQuery];

    if (allowedTypes && allowedTypes.length > 0) {
      clauses.push(`entity_type IN (${allowedTypes.map(() => '?').join(', ')})`);
      params.push(...allowedTypes);
    }
    if (options?.area && options.area !== 'ALL') {
      clauses.push('area_code = ?');
      params.push(options.area);
    }
    params.push(limit);

    const rows = db
      .prepare(
        `SELECT entity_type, ref_id, area_code, title, body
         FROM kb_search
         WHERE ${clauses.join(' AND ')}
         ORDER BY bm25(kb_search)
         LIMIT ?`
      )
      .all(...params) as Array<{
      entity_type: string;
      ref_id: number;
      area_code: string;
      title: string;
      body: string;
    }>;

    return rows.map((r) => {
      const area: SyllabusArea = isValidArea(r.area_code)
        ? r.area_code
        : mapTextToArea(`${r.title} ${r.body.slice(0, 140)}`);
      return {
        entityType: r.entity_type,
        refId: Number(r.ref_id),
        title: r.title,
        body: r.body,
        tags: `Area ${area} · ${r.entity_type.replace(/_/g, ' ')}`,
        area,
      };
    });
  } catch (err) {
    console.warn('[KnowledgeDB] FTS5 search warning:', err instanceof Error ? err.message : err);
    return [];
  }
}

export function getTutorRagContext(message: string, area: SyllabusFilter): string {
  const db = getKnowledgeDb();
  const { directive } = classifyAccaQueryRoute(message);

  // 1. Search across all high-value Master, Classroom Lecture Notes & Supplemental records
  const hits = searchKnowledgeBase(message, {
    limit: 8,
    entityTypes: [
      'lecture_note',
      'concept',
      'formula',
      'examiner_trap',
      'question',
      'supplemental_concept',
      'supplemental_question',
    ],
  });

  const lectureHits = searchKnowledgeBase(message, {
    limit: 2,
    entityTypes: ['lecture_note'],
    area: area !== 'ALL' ? area : undefined,
  });

  const inferredArea: SyllabusArea =
    area !== 'ALL' ? area : hits[0]?.area || mapTextToArea(message);

  const lines: string[] = [directive];

  // 2. Syllabus Area Dependency Graph & Section B status
  const areaMeta = db
    .prepare('SELECT * FROM syllabus_areas WHERE area_code = ?')
    .get(inferredArea) as MasterSyllabusAreaRow | undefined;
  if (areaMeta) {
    lines.push(
      `=== SYLLABUS AREA DEPENDENCY GRAPH (AREA ${areaMeta.area_code}) ===\n- Title: ${areaMeta.area_title}\n- Section B Guaranteed MTQ Core: ${areaMeta.section_b_core ? 'YES (High Priority 10-Mark MTQ Area)' : 'No (Section A Objective Tests)'}${areaMeta.prerequisite_area ? `\n- Prerequisite Area: Area ${areaMeta.prerequisite_area} (if student makes a root error here, bridge back to Area ${areaMeta.prerequisite_area} fundamentals)` : ''}${areaMeta.exam_notes ? `\n- Examiner Weighting Note: ${areaMeta.exam_notes}` : ''}`
    );
  }

  // 3. Dedicated Classroom Chapter Notes (analogies, mnemonics & worked classroom illustrations)
  let lectureRows: ChapterLectureNoteRow[] = [];
  if (lectureHits.length > 0) {
    const ids = lectureHits.map((h) => h.refId).filter((id) => Number.isInteger(id) && id > 0);
    if (ids.length > 0) {
      const ph = ids.map(() => '?').join(', ');
      lectureRows = db
        .prepare(`SELECT * FROM chapter_lecture_notes WHERE note_id IN (${ph})`)
        .all(...ids) as unknown as ChapterLectureNoteRow[];
    }
  }
  if (lectureRows.length === 0) {
    lectureRows = db
      .prepare('SELECT * FROM chapter_lecture_notes WHERE area_code = ? ORDER BY note_id ASC LIMIT 2')
      .all(inferredArea) as unknown as ChapterLectureNoteRow[];
  }
  if (lectureRows.length > 0) {
    lines.push(
      `=== CLASSROOM CHAPTER EXPLANATIONS, ANALOGIES & WORKED ILLUSTRATIONS ===\n${lectureRows
        .map(
          (n) =>
            `- [${n.chapter_ref} · ${n.topic}]\n  Core Explanation: ${n.explanation_summary}\n  Classroom Analogies & Rules: ${n.analogies_and_rules}\n  Worked Illustrations: ${n.worked_examples}`
        )
        .join('\n')}`
    );
  }

  // 4. Examiner Trap Intercepts for the active area
  const traps = db
    .prepare('SELECT * FROM examiner_traps WHERE area_code = ? ORDER BY trap_id ASC')
    .all(inferredArea) as unknown as MasterTrapRow[];
  if (traps.length > 0) {
    lines.push(
      `=== ACTIVE EXAMINER TRAP INTERCEPTS (AREA ${inferredArea}) ===\n${traps
        .map(
          (t) =>
            `- [${t.error_code} · ${t.topic}] Mistake: ${t.common_mistake} | Rule: ${t.correct_rule} | INTERCEPT: ${t.chatbot_intercept}`
        )
        .join('\n')}`
    );
  }

  // 5. Official ACCA Math Tables exact SQLite lookup (PV, Annuity, Normal Z)
  const mathBlock = extractMathLookupContext(message, inferredArea);
  if (mathBlock) {
    lines.push(mathBlock);
  }

  // 6. Top BM25 FTS5 matches from Master + Supplemental SQLite DB
  const nonDuplicateHits = hits.filter(
    (h) => !(h.entityType === 'lecture_note' && lectureRows.some((r) => r.note_id === h.refId))
  );
  if (nonDuplicateHits.length > 0) {
    lines.push('=== RETRIEVED MASTER SQLITE KNOWLEDGE BASE (FTS5 BM25 MATCHES) ===');
    for (const hit of nonDuplicateHits.slice(0, 6)) {
      const snippet = hit.body.length > 560 ? `${hit.body.slice(0, 560)}...` : hit.body;
      lines.push(`- [${hit.entityType.toUpperCase()} · Area ${hit.area}] ${hit.title}: ${snippet}`);
    }
  } else if (lectureRows.length === 0) {
    const areaChapters = db
      .prepare('SELECT * FROM study_concepts WHERE area_code = ? ORDER BY concept_id ASC LIMIT 3')
      .all(inferredArea) as unknown as MasterStudyConceptRow[];
    if (areaChapters.length > 0) {
      lines.push(`=== MASTER STUDY CHAPTERS (AREA ${inferredArea}) ===`);
      for (const c of areaChapters) {
        lines.push(
          `- [Chapter ${c.concept_id} · ${c.topic} — ${c.subtopic} (${c.cognitive_level})]: ${c.summary_plain_english} KEY RULES: ${c.key_rules}`
        );
      }
    }
  }

  return lines.join('\n\n');
}

export function getQuestionLabDbGrounding(params: {
  area: SyllabusFilter;
  chapterIds?: number[];
  customFocus?: string;
}): {
  text: string;
  sourceLabels: string[];
  resolvedChapterAreas: SyllabusArea[];
  selectedChapterTitles: string[];
} {
  const db = getKnowledgeDb();
  const sourceLabels: string[] = [];
  const blocks: string[] = [];

  const cleanChapterIds = (params.chapterIds ?? [])
    .map((n) => Math.round(Number(n)))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 100);

  // 1. Selected Master Chapters (study_concepts) — primary driver for Chapter Learned Mastery Checks
  let chapters: MasterStudyConceptRow[] = [];
  if (cleanChapterIds.length > 0) {
    const placeholders = cleanChapterIds.map(() => '?').join(', ');
    chapters = db
      .prepare(`SELECT * FROM study_concepts WHERE concept_id IN (${placeholders}) ORDER BY concept_id ASC`)
      .all(...cleanChapterIds) as unknown as MasterStudyConceptRow[];
  } else if (params.area !== 'ALL') {
    chapters = db
      .prepare('SELECT * FROM study_concepts WHERE area_code = ? ORDER BY concept_id ASC')
      .all(params.area) as unknown as MasterStudyConceptRow[];
  } else {
    chapters = db
      .prepare('SELECT * FROM study_concepts ORDER BY concept_id ASC LIMIT 6')
      .all() as unknown as MasterStudyConceptRow[];
  }

  const resolvedAreasSet = new Set<SyllabusArea>();
  if (params.area !== 'ALL') resolvedAreasSet.add(params.area);
  for (const ch of chapters) {
    if (isValidArea(ch.area_code)) resolvedAreasSet.add(ch.area_code);
  }
  const targetAreas: SyllabusArea[] =
    resolvedAreasSet.size > 0 ? Array.from(resolvedAreasSet) : ['A', 'B', 'C', 'D', 'E', 'F'];
  const areaPlaceholders = targetAreas.map(() => '?').join(', ');

  if (chapters.length > 0) {
    sourceLabels.push(
      cleanChapterIds.length > 0
        ? `${chapters.length} Master Chapter${chapters.length === 1 ? '' : 's'} Checked`
        : `${chapters.length} Master Study Chapters`
    );
    blocks.push(
      `=== MASTER ACCA MA CHAPTERS TO TEST (${cleanChapterIds.length > 0 ? 'STUDENT SELECTED FOR MASTERY CHECK' : 'AREA COVERAGE'}) ===\n${chapters
        .map(
          (c) =>
            `- [Ch.${c.concept_id} · Area ${c.area_code} · ${c.cognitive_level}] ${c.topic} — ${c.subtopic}\n  Summary: ${c.summary_plain_english}\n  Examinable Rules: ${c.key_rules}`
        )
        .join('\n')}`
    );
  }

  // 2. Master Formulas (25 official formulas with symbol decoder & worked examples)
  const formulas = db
    .prepare(
      `SELECT * FROM formulas WHERE area_code IN (${areaPlaceholders}) ORDER BY formula_id ASC LIMIT 10`
    )
    .all(...targetAreas) as unknown as MasterFormulaRow[];
  if (formulas.length > 0) {
    sourceLabels.push(`${formulas.length} Master SQLite Formulas`);
    blocks.push(
      `=== MASTER SQLITE FORMULAS (WITH SYMBOL DECODER & WORKED BENCHMARKS) ===\n${formulas
        .map(
          (f) =>
            `- [Area ${f.area_code} · ${f.exam_status}] ${f.formula_name}: ${f.formula_expression}\n  Plain: ${f.plain_english} | Symbols: ${f.symbol_decoder} | Example: ${f.worked_example}`
        )
        .join('\n')}`
    );
  }

  // 3. Master Examiner Traps (13 structured traps with error_code & chatbot_intercept)
  const traps = db
    .prepare(
      `SELECT * FROM examiner_traps WHERE area_code IN (${areaPlaceholders}) ORDER BY trap_id ASC`
    )
    .all(...targetAreas) as unknown as MasterTrapRow[];
  if (traps.length > 0) {
    sourceLabels.push(`${traps.length} Examiner Trap Codes`);
    blocks.push(
      `=== MASTER EXAMINER TRAPS & INTERCEPT CODES (ENGINEER INTO DISTRACTORS) ===\n${traps
        .map(
          (t) =>
            `- [${t.error_code} · Area ${t.area_code} · ${t.topic}] Mistake: ${t.common_mistake} | Correct Rule: ${t.correct_rule} | Intercept: ${t.chatbot_intercept}`
        )
        .join('\n')}`
    );
  }

  // 4. Verified Master Practice Questions (44 100%-verified calibration patterns)
  const verifiedQuestions = db
    .prepare(
      `SELECT * FROM practice_questions WHERE area_code IN (${areaPlaceholders}) ORDER BY question_id ASC LIMIT 8`
    )
    .all(...targetAreas) as unknown as MasterPracticeQuestionRow[];
  if (verifiedQuestions.length > 0) {
    sourceLabels.push(`${verifiedQuestions.length} Verified Master Q Blueprints`);
    blocks.push(
      `=== VERIFIED MASTER PRACTICE QUESTIONS (STYLE CALIBRATION ONLY — INVENT 100% NEW COMPANIES & NUMBERS) ===\n${verifiedQuestions
        .map(
          (q) =>
            `- [${q.question_ref} · Area ${q.area_code} · ${q.section} · ${q.question_type} · ${q.marks}m] ${q.question_text.slice(0, 220)} | Verified Key: ${q.correct_answer} | Method: ${q.worked_solution.slice(0, 180)}`
        )
        .join('\n')}`
    );
  }

  // 5. Classroom Chapter Teaching Notes for the target areas
  const classNotes = db
    .prepare(
      `SELECT * FROM chapter_lecture_notes WHERE area_code IN (${areaPlaceholders}) ORDER BY note_id ASC LIMIT 4`
    )
    .all(...targetAreas) as unknown as ChapterLectureNoteRow[];
  if (classNotes.length > 0) {
    sourceLabels.push(`${classNotes.length} Classroom Chapter Notes`);
    blocks.push(
      `=== CLASSROOM CHAPTER TEACHING NOTES & WORKED PATTERNS ===\n${classNotes
        .map(
          (n) =>
            `- [${n.chapter_ref}] ${n.topic}: ${n.analogies_and_rules.slice(0, 260)} | Worked pattern: ${n.worked_examples.slice(0, 220)}`
        )
        .join('\n')}`
    );
  }

  // 6. Student Custom Focus FTS5 Retrieval
  if (params.customFocus && params.customFocus.trim().length > 2) {
    const ftsHits = searchKnowledgeBase(params.customFocus, {
      limit: 6,
      entityTypes: ['lecture_note', 'concept', 'formula', 'examiner_trap', 'question', 'supplemental_concept'],
    });
    if (ftsHits.length > 0) {
      sourceLabels.push(`${ftsHits.length} FTS5 Focus Hits`);
      blocks.push(
        `=== SQLITE FTS5 MATCHES FOR STUDENT FOCUS ===\n${ftsHits
          .map((h) => `- [${h.entityType} · Area ${h.area}] ${h.title}: ${h.body.slice(0, 320)}`)
          .join('\n')}`
      );
    }
  }

  // 6. Official Math Lookup Tables (PV / Annuity for Area D, Normal Z for Area B)
  const mathFocusText = `${params.customFocus || ''} ${chapters.map((c) => `${c.topic} ${c.subtopic}`).join(' ')}`;
  const primaryMathArea: SyllabusFilter = targetAreas.includes('D')
    ? 'D'
    : targetAreas.includes('B')
      ? 'B'
      : params.area;
  const mathBlock = extractMathLookupContext(mathFocusText, primaryMathArea);
  if (mathBlock) {
    sourceLabels.push('Official ACCA Math Tables (PV/Annuity/Z)');
    blocks.push(mathBlock);
  }

  // 7. BPP Syllabus Index Weightings
  const bppRows = db
    .prepare(
      `SELECT * FROM bpp_syllabus_index WHERE area_code IN (${areaPlaceholders}) ORDER BY id ASC LIMIT 6`
    )
    .all(...targetAreas) as unknown as BppSyllabusIndexRow[];
  if (bppRows.length > 0) {
    blocks.push(
      `=== BPP SYLLABUS INDEX & MARK ALLOCATIONS ===\n${bppRows
        .map(
          (s) =>
            `- [${s.topic_code}] ${s.topic_name} (${s.marks ?? '?'} marks, ${s.time_allocation_mins ?? '?'} mins)`
        )
        .join('\n')}`
    );
  }

  return {
    text: blocks.join('\n\n'),
    sourceLabels,
    resolvedChapterAreas: targetAreas,
    selectedChapterTitles: chapters.map((c) => `Ch.${c.concept_id}: ${c.topic} (${c.subtopic})`),
  };
}

function parseGenericSqlQuestion(row: {
  question_ref: string;
  area_code: SyllabusArea;
  topic: string;
  question_type: string;
  question_text: string;
  options_json: string | null;
  correct_answer: string | null;
  explanation: string | null;
  examiner_note?: string | null;
  marks: number | null;
  sourceTag: string;
}): QuizQuestion | null {
  if (!row.options_json || !row.correct_answer) return null;
  const typeLower = row.question_type.toLowerCase();
  if (typeLower.includes('table') || typeLower.includes('numeric') || typeLower.includes('number entry') || typeLower.includes('short answer')) {
    return null;
  }

  let opts: string[] = [];
  let ansIndices: number[] = [];

  try {
    const parsedOpts = JSON.parse(row.options_json) as unknown;
    if (Array.isArray(parsedOpts)) {
      opts = parsedOpts.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
      if (opts.length !== 4) return null;

      const lowerAns = row.correct_answer.toLowerCase();
      const parts = row.correct_answer
        .split(/\s+AND\s+/i)
        .map((p) => p.trim().toLowerCase())
        .filter(Boolean);

      for (let i = 0; i < opts.length; i++) {
        const optLower = opts[i].toLowerCase();
        if (
          optLower === lowerAns ||
          parts.some(
            (p) =>
              optLower.includes(p) ||
              p.includes(optLower) ||
              (p.length >= 12 &&
                p
                  .split(/\s+/)
                  .filter((w) => w.length > 3)
                  .every((w) => optLower.includes(w)))
          )
        ) {
          ansIndices.push(i);
        }
      }
    } else if (parsedOpts && typeof parsedOpts === 'object') {
      const obj = parsedOpts as Record<string, string>;
      const keys = ['A', 'B', 'C', 'D'].filter((k) => typeof obj[k] === 'string');
      if (keys.length !== 4) return null;
      opts = keys.map((k) => obj[k]);

      const letters = row.correct_answer.match(/\b[A-D]\b/g) || [];
      ansIndices = [
        ...new Set(
          letters
            .map((ch) => ['A', 'B', 'C', 'D'].indexOf(ch))
            .filter((idx) => idx >= 0 && idx < 4)
        ),
      ].sort((a, b) => a - b);
    }
  } catch {
    return null;
  }

  if (opts.length !== 4 || ansIndices.length === 0) return null;

  const isMulti = typeLower.includes('multi') || ansIndices.length > 1;
  if (isMulti && ansIndices.length < 2) return null;

  return {
    area: row.area_code,
    ref: `${row.question_ref} (${row.sourceTag})`,
    marks: row.marks || 2,
    type: isMulti ? 'multi' : 'single',
    q: row.question_text,
    opts,
    ans: isMulti ? ansIndices.slice(0, 2) : [ansIndices[0]],
    exp:
      row.explanation ||
      'Verified from the ACCA MA (F2) Master SQLite Knowledge Base.',
    trap:
      row.examiner_note ||
      (isMulti
        ? 'Select-TWO carries Zero Partial Marking — both selections must be exact.'
        : `Verify ${row.topic} rules and ACCA wording carefully.`),
  };
}

export function getPlayableSqlPracticeQuestions(
  area: SyllabusFilter,
  chapterIds?: number[]
): QuizQuestion[] {
  const db = getKnowledgeDb();

  const masterRows = db
    .prepare("SELECT * FROM practice_questions WHERE options_json IS NOT NULL AND trim(options_json) != ''")
    .all() as unknown as MasterPracticeQuestionRow[];

  const suppRows = db
    .prepare(
      "SELECT * FROM supplemental_questions WHERE options_json IS NOT NULL AND correct_answer IS NOT NULL AND trim(correct_answer) != ''"
    )
    .all() as unknown as SupplementalQuestionRow[];

  const allPlayable: Array<{ quiz: QuizQuestion; topic: string }> = [];

  for (const r of masterRows) {
    const q = parseGenericSqlQuestion({
      question_ref: r.question_ref,
      area_code: r.area_code,
      topic: r.topic,
      question_type: r.question_type,
      question_text: r.question_text,
      options_json: r.options_json,
      correct_answer: r.correct_answer,
      explanation: r.worked_solution,
      examiner_note: r.examiner_note,
      marks: r.marks,
      sourceTag: 'Master DB',
    });
    if (q) allPlayable.push({ quiz: q, topic: `${r.topic} ${r.question_text}`.toLowerCase() });
  }

  for (const r of suppRows) {
    const q = parseGenericSqlQuestion({
      question_ref: r.question_ref,
      area_code: r.area_code,
      topic: r.topic,
      question_type: r.question_type,
      question_text: r.question_text,
      options_json: r.options_json,
      correct_answer: r.correct_answer,
      explanation: r.explanation,
      marks: r.marks,
      sourceTag: 'Kaplan/BPP DB',
    });
    if (q) allPlayable.push({ quiz: q, topic: `${r.topic} ${r.question_text}`.toLowerCase() });
  }

  // If specific chapters were selected, boost questions matching those chapter areas/keywords
  const cleanChapterIds = (chapterIds ?? [])
    .map((n) => Math.round(Number(n)))
    .filter((n) => Number.isInteger(n) && n >= 1);

  if (cleanChapterIds.length > 0) {
    const placeholders = cleanChapterIds.map(() => '?').join(', ');
    const chapters = db
      .prepare(`SELECT area_code, topic, subtopic FROM study_concepts WHERE concept_id IN (${placeholders})`)
      .all(...cleanChapterIds) as Array<{
      area_code: SyllabusArea;
      topic: string;
      subtopic: string;
    }>;

    const chapterAreas = new Set(chapters.map((c) => c.area_code));
    const keywords = chapters
      .flatMap((c) => `${c.topic} ${c.subtopic}`.toLowerCase().split(/[^a-z0-9]+/))
      .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));

    const areaMatches = allPlayable.filter((item) => item.quiz.area && chapterAreas.has(item.quiz.area));
    const keywordMatches = areaMatches.filter((item) =>
      keywords.some((kw) => item.topic.includes(kw))
    );
    const ordered = [
      ...keywordMatches.map((x) => x.quiz),
      ...areaMatches.filter((x) => !keywordMatches.includes(x)).map((x) => x.quiz),
    ];
    if (ordered.length > 0) return ordered;
  }

  if (area === 'ALL') return allPlayable.map((x) => x.quiz);
  return allPlayable.filter((x) => x.quiz.area === area).map((x) => x.quiz);
}
