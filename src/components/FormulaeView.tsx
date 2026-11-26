import { useEffect, useMemo, useState } from 'react';
import { Copy, Check, Timer, X, RotateCcw } from 'lucide-react';
import { FORMULA_SPEED_DRILL } from '../data/accaData';
import { annuityFactor, normCdfHalf, pvFactor } from '../utils/accaMath';

type FormulaPage = '1' | '2' | '3' | '4' | 'drill';

const RATES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20];
const PERIODS = Array.from({ length: 15 }, (_, i) => i + 1);
const Z_ROWS = Array.from({ length: 31 }, (_, i) => i / 10);
const Z_COLS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

interface FormulaTablesContentProps {
  page: FormulaPage;
  onToast: (msg: string) => void;
}

function FormulaTablesContent({ page, onToast }: FormulaTablesContentProps) {
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zLookup, setZLookup] = useState('1.50');

  // 60-Second Drill state
  const [drillActive, setDrillActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [idx, setIdx] = useState(0);
  const [lastResult, setLastResult] = useState<'right' | 'wrong' | null>(null);

  useEffect(() => {
    if (!drillActive || page !== 'drill') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setDrillActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [drillActive, page]);

  const startDrill = () => {
    setScore(0);
    setAttempts(0);
    setIdx(0);
    setTimeLeft(60);
    setLastResult(null);
    setDrillActive(true);
  };

  const answerDrill = (choice: 0 | 1) => {
    const item = FORMULA_SPEED_DRILL[idx % FORMULA_SPEED_DRILL.length];
    const ok = choice === item.ans;
    setAttempts((a) => a + 1);
    if (ok) setScore((s) => s + 1);
    setLastResult(ok ? 'right' : 'wrong');
    setIdx((i) => i + 1);
  };

  const copyValue = (val: string, key: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    onToast(`Copied ${val}`);
    window.setTimeout(() => setCopiedKey(null), 1200);
  };

  const pvMatrix = useMemo(
    () => PERIODS.map((n) => RATES.map((r) => pvFactor(r, n).toFixed(3))),
    []
  );
  const annuityMatrix = useMemo(
    () => PERIODS.map((n) => RATES.map((r) => annuityFactor(r, n).toFixed(3))),
    []
  );
  const zMatrix = useMemo(
    () => Z_ROWS.map((base) => Z_COLS.map((c) => normCdfHalf(base + c / 100).toFixed(4))),
    []
  );

  const zHighlight = useMemo(() => {
    const num = Math.abs(parseFloat(zLookup));
    if (Number.isNaN(num) || num > 3.09) return null;
    const rounded = Math.round(num * 100);
    return { r: Math.floor(rounded / 10), c: rounded % 10, val: normCdfHalf(rounded / 100).toFixed(4) };
  }, [zLookup]);

  if (page === '1') {
    const cards = [
      {
        title: 'Regression Analysis (y = a + bx)',
        formula: 'a = (Σy ÷ n) − b(Σx ÷ n)   |   b = (nΣxy − ΣxΣy) ÷ (nΣx² − (Σx)²)',
        note: 'Finds fixed cost (a) and variable cost per unit (b) from n data pairs.',
      },
      {
        title: 'Correlation Coefficient (r)',
        formula: 'r = (nΣxy − ΣxΣy) ÷ √[(nΣx² − (Σx)²)(nΣy² − (Σy)²)]',
        note: 'Measures linear strength (−1 to +1). Square r to get r² (% explained).',
      },
      {
        title: 'Economic Order Quantity (EOQ)',
        formula: 'EOQ = √(2 × Co × D ÷ Ch)',
        note: 'Co = cost per order, D = annual demand, Ch = annual holding cost per unit.',
      },
      {
        title: 'Economic Batch Quantity (EBQ)',
        formula: 'EBQ = √[ (2 × Co × D) ÷ (Ch × (1 − D/R)) ]',
        note: 'Used when items are produced gradually at rate R (> D) instead of instant delivery.',
      },
    ];

    return (
      <div className="space-y-4">
        <div className="text-xs text-slate-600">
          Page 1 lists the four formulas provided in the official ACCA MA examination sheet. All other formulas (High-Low, IRR, Variances, ROI/RI, Z-score) must be memorised.
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {cards.map((c) => (
            <div key={c.title} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm text-slate-900">{c.title}</h3>
                <button
                  type="button"
                  onClick={() => copyValue(c.formula, c.title)}
                  className="text-slate-400 hover:text-slate-800 p-1 transition-colors"
                  title="Copy formula"
                >
                  {copiedKey === c.title ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="font-mono text-xs font-semibold text-[#9F1239] bg-white border border-slate-200 rounded-lg px-3 py-2.5">
                {c.formula}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{c.note}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === '2' || page === '3') {
    const isAnnuity = page === '3';
    const matrix = isAnnuity ? annuityMatrix : pvMatrix;
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-semibold text-slate-900">
            {isAnnuity
              ? 'Page 3: Cumulative Present Value (Annuity) Table · [1 − (1+r)⁻ⁿ] ÷ r'
              : 'Page 2: Present Value Table · (1+r)⁻ⁿ'}
          </div>
          <span className="text-slate-500">Click any cell to copy its 3 d.p. factor</span>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-[11px] font-mono tabular-nums border-collapse text-center">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="py-2 px-2 border-r border-slate-700 sticky left-0 bg-slate-900">n \ r</th>
                {RATES.map((r, ci) => (
                  <th
                    key={r}
                    className={`py-2 px-2 border-r border-slate-800 last:border-r-0 ${
                      hoverCell?.c === ci ? 'bg-[#C8102E] text-white' : ''
                    }`}
                  >
                    {r}%
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((n, ri) => (
                <tr key={n} className="border-t border-slate-200">
                  <td
                    className={`py-1.5 px-2 font-bold border-r border-slate-200 sticky left-0 ${
                      hoverCell?.r === ri ? 'bg-[#FEF2F2] text-[#9F1239]' : 'bg-slate-50 text-slate-800'
                    }`}
                  >
                    {n}
                  </td>
                  {matrix[ri].map((val, ci) => {
                    const isExact = hoverCell?.r === ri && hoverCell?.c === ci;
                    const isCross = hoverCell?.r === ri || hoverCell?.c === ci;
                    return (
                      <td
                        key={ci}
                        onMouseEnter={() => setHoverCell({ r: ri, c: ci })}
                        onMouseLeave={() => setHoverCell(null)}
                        onClick={() => copyValue(val, `${ri}-${ci}`)}
                        className={`py-1.5 px-1.5 border-r border-slate-100 last:border-r-0 cursor-pointer transition-colors ${
                          isExact
                            ? 'bg-[#C8102E] text-white font-bold'
                            : isCross
                              ? 'bg-slate-100 text-slate-900'
                              : 'bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (page === '4') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-slate-900">
            Page 4: Standard Normal Distribution Table · Area between Mean (0) and Z
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="z-finder" className="text-slate-600 font-medium">
              Highlight Z:
            </label>
            <input
              id="z-finder"
              type="number"
              step="0.01"
              min="0"
              max="3.09"
              value={zLookup}
              onChange={(e) => setZLookup(e.target.value)}
              className="w-20 px-2.5 py-1 rounded-lg border border-slate-300 font-mono text-xs text-right tabular-nums focus:outline-none focus:border-[#C8102E]"
            />
            {zHighlight && (
              <span className="font-mono font-semibold text-[#C8102E] tabular-nums">
                Area = {zHighlight.val}
              </span>
            )}
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-[11px] font-mono tabular-nums border-collapse text-center">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="py-2 px-2 border-r border-slate-700">Z</th>
                {Z_COLS.map((d) => (
                  <th key={d} className="py-2 px-2 border-r border-slate-800 last:border-r-0">
                    .0{d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Z_ROWS.map((base, ri) => (
                <tr key={ri} className="border-t border-slate-200">
                  <td className="py-1 px-2 font-bold bg-slate-50 border-r border-slate-200 text-slate-800">
                    {base.toFixed(1)}
                  </td>
                  {zMatrix[ri].map((val, ci) => {
                    const highlighted = zHighlight?.r === ri && zHighlight?.c === ci;
                    return (
                      <td
                        key={ci}
                        onClick={() => copyValue(val, `z-${ri}-${ci}`)}
                        className={`py-1 px-1.5 border-r border-slate-100 last:border-r-0 cursor-pointer transition-colors ${
                          highlighted
                            ? 'bg-[#C8102E] text-white font-bold'
                            : 'bg-white text-slate-700 hover:bg-amber-50'
                        }`}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 60-Second Formula Speed Drill
  const currentItem = FORMULA_SPEED_DRILL[idx % FORMULA_SPEED_DRILL.length];
  return (
    <div className="max-w-xl mx-auto py-6 text-center space-y-5">
      {!drillActive && timeLeft === 60 ? (
        <>
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-bold text-slate-900">
              60-Second Formula Sheet Speed Drill
            </h3>
            <p className="text-sm text-slate-600">
              Decide rapidly whether each ACCA MA formula is provided on the Official Exam Sheet or must be memorised before exam day.
            </p>
          </div>
          <button
            type="button"
            onClick={startDrill}
            className="px-5 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-sm font-semibold transition-colors"
          >
            Start 60-Second Drill
          </button>
        </>
      ) : !drillActive && timeLeft === 0 ? (
        <div className="space-y-4">
          <div className="text-xs font-medium text-slate-500">Drill Complete</div>
          <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
            {score} / {attempts} Correct
          </div>
          <p className="text-sm text-slate-600">
            Accuracy: {attempts > 0 ? Math.round((score / attempts) * 100) : 0}%
          </p>
          <button
            type="button"
            onClick={startDrill}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs font-mono font-semibold border-b border-slate-200 pb-3 tabular-nums">
            <span className="text-[#C8102E] flex items-center gap-1.5">
              <Timer className="w-4 h-4" />
              {timeLeft}s remaining
            </span>
            <span className="text-emerald-700">
              Score: {score} / {attempts}
            </span>
          </div>
          <div className="py-4">
            <div className="text-xs text-slate-500 mb-1">Is this provided on the official exam sheet?</div>
            <div className="font-display text-xl font-bold text-slate-900">{currentItem.q}</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => answerDrill(0)}
              className="py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors"
            >
              {currentItem.opt0}
            </button>
            <button
              type="button"
              onClick={() => answerDrill(1)}
              className="py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-colors"
            >
              {currentItem.opt1}
            </button>
          </div>
          {lastResult && (
            <div
              className={`text-xs font-semibold ${
                lastResult === 'right' ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {lastResult === 'right' ? 'Correct (+1)' : 'Check Page 1 — know what is given vs memorised.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FormulaeView({ onToast }: { onToast: (msg: string) => void }) {
  const [page, setPage] = useState<FormulaPage>('1');

  const tabs: Array<{ id: FormulaPage; label: string }> = [
    { id: '1', label: 'Page 1 · Formulae' },
    { id: '2', label: 'Page 2 · PV Table' },
    { id: '3', label: 'Page 3 · Annuity' },
    { id: '4', label: 'Page 4 · Z-Table' },
    { id: 'drill', label: '60s Speed Drill' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Official 4-Page Formulae &amp; Tables
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Exact ACCA MA exam tables with crosshair lookup, click-to-copy values, and a 60-second formula recall drill.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPage(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                page === t.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <FormulaTablesContent page={page} onToast={onToast} />
      </div>
    </div>
  );
}

export function FormulaeDrawer({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const [page, setPage] = useState<FormulaPage>('1');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
      <div
        className="w-full max-w-4xl bg-white h-full flex flex-col shadow-2xl animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-label="Official ACCA MA Formulae and Tables"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Official ACCA MA Formulae &amp; Tables
            </h3>
            <p className="text-xs text-slate-500">Quick reference sheet · Click any table cell to copy</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Close formulae sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
          {(['1', '2', '3', '4'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                page === p
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              {p === '1'
                ? 'Page 1 · Formulae'
                : p === '2'
                  ? 'Page 2 · PV'
                  : p === '3'
                    ? 'Page 3 · Annuity'
                    : 'Page 4 · Z-Table'}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll p-5">
          <FormulaTablesContent page={page} onToast={onToast} />
        </div>
      </div>
    </div>
  );
}
