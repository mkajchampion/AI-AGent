import type { QuizSet, SyllabusArea } from '../types/acca';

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

/**
 * Safely extracts an optional interactive quiz JSON block from an AI response
 * and strips raw fenced JSON from the visible markdown text.
 */
export function parseTutorReply(rawText: string): { cleanText: string; quizSet: QuizSet | null } {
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

  return { cleanText, quizSet };
}
