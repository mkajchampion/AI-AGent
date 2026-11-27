import type { CustomDiagramSpec, DiagramKey, QuizSet, SyllabusArea } from '../types/acca';

export function normCdfHalf(z: number): number {
  const az = Math.abs(z);
  const t = 1 / (1 + 0.2316419 * az);
  const d = 0.3989422804 * Math.exp((-az * az) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t *
        (-0.356563782 +
          t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return Math.max(0, 0.5 - p);
}

export function fmtMoney(n: number): string {
  const sign = n < 0 ? '−' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString()}`;
}

export function fmtDec(n: number): string {
  const sign = n < 0 ? '−' : '';
  return `${sign}$${Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function pvFactor(ratePct: number, n: number): number {
  return Math.pow(1 + ratePct / 100, -n);
}

export function annuityFactor(ratePct: number, n: number): number {
  const r = ratePct / 100;
  if (r <= 0) return n;
  return (1 - Math.pow(1 + r, -n)) / r;
}

const VALID_DIAGRAM_KEYS = new Set<DiagramKey>([
  'anthony_hierarchy',
  'data_classification',
  'cost_behaviour',
  'sampling_methods',
  'high_low_regression',
  'normal_curve',
  'eoq_sawtooth',
  'ac_vs_mc',
  'process_costing',
  'budget_master_flow',
  'npv_irr_curve',
  'variance_tree',
  'roi_ri_bsc',
  'vfm_3es',
]);

/**
 * Safely extracts an optional interactive quiz JSON block, a built-in [DIAGRAM: key]
 * directive, and/or a custom ```diagram JSON visual block from an AI response.
 */
export function parseTutorReply(rawText: string): {
  cleanText: string;
  quizSet: QuizSet | null;
  diagramKey: DiagramKey | null;
  customDiagram: CustomDiagramSpec | null;
} {
  let diagramKey: DiagramKey | null = null;
  const tagMatch = rawText.match(/\[DIAGRAM:\s*([a-z0-9_-]+)\]/i);
  if (tagMatch) {
    const candidate = tagMatch[1].trim().toLowerCase() as DiagramKey;
    if (VALID_DIAGRAM_KEYS.has(candidate)) {
      diagramKey = candidate;
    }
  }

  let customDiagram: CustomDiagramSpec | null = null;
  const diagramBlockMatch = rawText.match(/```diagram\s*([\s\S]*?)```/i);
  if (diagramBlockMatch) {
    try {
      const parsed = JSON.parse(diagramBlockMatch[1].trim()) as Record<string, unknown>;
      if (parsed && typeof parsed.title === 'string') {
        const type = parsed.type === 'compare' ? 'compare' : 'flow';
        const steps = Array.isArray(parsed.steps)
          ? parsed.steps
              .filter(
                (s): s is Record<string, unknown> =>
                  Boolean(s) && typeof s === 'object' && typeof (s as Record<string, unknown>).label === 'string'
              )
              .map((s) => ({
                label: String(s.label).trim().slice(0, 80),
                detail: typeof s.detail === 'string' ? s.detail.trim().slice(0, 220) : '',
              }))
              .slice(0, 6)
          : undefined;
        const columns = Array.isArray(parsed.columns)
          ? parsed.columns
              .filter(
                (c): c is Record<string, unknown> =>
                  Boolean(c) &&
                  typeof c === 'object' &&
                  typeof (c as Record<string, unknown>).heading === 'string' &&
                  Array.isArray((c as Record<string, unknown>).points)
              )
              .map((c) => ({
                heading: String(c.heading).trim().slice(0, 80),
                points: (c.points as unknown[])
                  .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
                  .map((p) => p.trim().slice(0, 180))
                  .slice(0, 6),
              }))
              .slice(0, 3)
          : undefined;
        if ((steps && steps.length > 0) || (columns && columns.length >= 2)) {
          customDiagram = {
            type,
            title: parsed.title.trim().slice(0, 120),
            caption: typeof parsed.caption === 'string' ? parsed.caption.trim().slice(0, 120) : undefined,
            steps,
            columns,
          };
        }
      }
    } catch {
      customDiagram = null;
    }
  }

  const jsonMatch = rawText.match(/```json\s*([\s\S]*?)```/i);
  let quizSet: QuizSet | null = null;

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[1].trim());
      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        const validQuestions = parsed.questions
          .filter(
            (q: unknown): q is Record<string, unknown> =>
              Boolean(q) &&
              typeof q === 'object' &&
              typeof (q as Record<string, unknown>).q === 'string' &&
              Array.isArray((q as Record<string, unknown>).opts)
          )
          .map((q: Record<string, unknown>) => ({
            q: String(q.q),
            opts: (q.opts as unknown[]).map((o) => String(o)),
            ans: Array.isArray(q.ans) ? (q.ans as unknown[]).map((a) => Number(a)) : [0],
            type: (q.type === 'multi' || (Array.isArray(q.ans) && q.ans.length > 1) ? 'multi' : 'single') as
              | 'single'
              | 'multi',
            area: (['A', 'B', 'C', 'D', 'E', 'F'].includes(String(q.area))
              ? String(q.area)
              : undefined) as SyllabusArea | undefined,
            exp: typeof q.exp === 'string' ? q.exp : '',
            trap: typeof q.trap === 'string' ? q.trap : undefined,
            marks: 2,
          }));
        if (validQuestions.length > 0) {
          quizSet = {
            title: typeof parsed.title === 'string' ? parsed.title : 'Interactive ACCA CBE Check',
            questions: validQuestions,
          };
        }
      }
    } catch {
      quizSet = null;
    }
  }

  let cleanText = rawText
    .replace(/\[DIAGRAM:\s*[a-z0-9_-]+\]/gi, '')
    .replace(/```diagram[\s\S]*?```/gi, '')
    .replace(/```diagram[\s\S]*$/i, '')
    .replace(/```json[\s\S]*?```/gi, '')
    .replace(/```json[\s\S]*$/i, '') // Hide incomplete trailing JSON block while streaming
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1) ÷ ($2)')
    .replace(/\$\$([^$]+)\$\$/g, '$1')
    .replace(/\$([^$\n]+)\$/g, '$1')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\sqrt/g, '√')
    .trim();

  // Strip any accidental raw SVG tags so we never inject untrusted markup
  cleanText = cleanText.replace(/<svg[\s\S]*?<\/svg>/gi, '').trim();

  return { cleanText, quizSet, diagramKey, customDiagram };
}
