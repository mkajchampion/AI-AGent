import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  LayoutGrid,
  Maximize2,
  RotateCcw,
} from 'lucide-react';
import { fmtDec, fmtMoney, normCdfHalf } from '../utils/accaMath';

type LabId = 'sb1' | 'sb2' | 'sb3' | 'sb4' | 'sb5' | 'sb6' | 'sb7' | 'sb8' | 'sb9';
type LabAreaGroup = 'ALL' | 'AB' | 'C' | 'D' | 'E' | 'F';

interface LabMeta {
  id: LabId;
  num: string;
  area: Exclude<LabAreaGroup, 'ALL'>;
  areaLabel: string;
  title: string;
  shortTitle: string;
}

const LABS: LabMeta[] = [
  { id: 'sb1', num: '01', area: 'AB', areaLabel: 'Area A & B', title: 'Cost Behaviour & High-Low (Step + Inflation)', shortTitle: 'High-Low & Step Cost' },
  { id: 'sb2', num: '02', area: 'AB', areaLabel: 'Area B', title: 'Normal Distribution & Page 4 Z-Table', shortTitle: 'Normal Dist. Z-Table' },
  { id: 'sb3', num: '03', area: 'C', areaLabel: 'Area C', title: 'EOQ, Bulk Discounts & EBQ Optimizer', shortTitle: 'EOQ, Discounts & EBQ' },
  { id: 'sb4', num: '04', area: 'C', areaLabel: 'Area C', title: 'Absorption vs Marginal & OAR Check', shortTitle: 'AC vs MC & OAR' },
  { id: 'sb5', num: '05', area: 'D', areaLabel: 'Area D', title: 'Time Value of Money: Compounding, Discounting & EAR', shortTitle: 'TVM & EAR Trap' },
  { id: 'sb6', num: '06', area: 'D', areaLabel: 'Area D', title: 'DCF, Discounted Payback, IRR & Annuity Shortcut', shortTitle: 'DCF, Payback & IRR' },
  { id: 'sb7', num: '07', area: 'D', areaLabel: 'Area D', title: 'Flexible vs Fixed Budget Control Statement', shortTitle: 'Flexible Budget Lab' },
  { id: 'sb8', num: '08', area: 'E', areaLabel: 'Area E', title: 'Standard Costing Variance Detective (Labour & Material)', shortTitle: 'Variance Detective' },
  { id: 'sb9', num: '09', area: 'F', areaLabel: 'Area F', title: 'Divisional ROI vs Residual Income (Goal Congruence)', shortTitle: 'ROI vs Residual Income' },
];

interface DualControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  hint?: string;
  onChange: (val: number) => void;
}

function formatCompactBound(val: number, unit?: string): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '−' : '';
  const numStr =
    abs >= 1_000_000
      ? `${(abs / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: 1 })}M`
      : abs >= 10_000
        ? `${(abs / 1_000).toLocaleString('en-US', { maximumFractionDigits: 0 })}k`
        : abs.toLocaleString('en-US', { maximumFractionDigits: 2 });

  if (unit === '$') return `${sign}$${numStr}`;
  if (unit?.startsWith('$/')) return `${sign}$${numStr}${unit.slice(1)}`;
  if (unit === '%' || unit?.startsWith('%')) return `${sign}${numStr}%`;
  return `${sign}${numStr}`;
}

function DualControl({ label, value, min, max, step, unit, hint, onChange }: DualControlProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 1;
  const clampedSlider = Math.min(safeMax, Math.max(safeMin, Number.isFinite(value) ? value : safeMin));

  const prefix = unit === '$' || unit?.startsWith('$/') ? '$' : null;
  const suffix =
    unit === '$'
      ? null
      : unit?.startsWith('$/')
        ? unit.slice(1)
        : unit ?? null;

  const formattedDisplay = Number.isFinite(value)
    ? value.toLocaleString('en-US', { maximumFractionDigits: 4 })
    : '0';

  const commitDraft = (raw: string) => {
    const cleaned = raw.replace(/,/g, '').trim();
    if (cleaned === '' || cleaned === '-' || cleaned === '.') return;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      onChange(parsed);
    }
  };

  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-slate-700 leading-snug truncate" title={label}>
          {label}
        </label>
        {hint && <span className="text-[10px] font-mono text-slate-400 shrink-0">{hint}</span>}
      </div>

      <div className="flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden transition-colors focus-within:border-[#C8102E] focus-within:ring-2 focus-within:ring-[#C8102E]/15">
        {prefix && (
          <span className="px-2.5 py-2 text-xs font-mono font-semibold text-slate-500 bg-slate-50 border-r border-slate-200 select-none shrink-0">
            {prefix}
          </span>
        )}
        <input
          type="text"
          inputMode="decimal"
          aria-label={label}
          value={isFocused ? draft : formattedDisplay}
          onFocus={() => {
            setIsFocused(true);
            setDraft(Number.isFinite(value) ? String(value) : '0');
          }}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            commitDraft(next);
          }}
          onBlur={() => {
            const cleaned = draft.replace(/,/g, '').trim();
            if (cleaned === '') {
              onChange(0);
            } else {
              commitDraft(draft);
            }
            setIsFocused(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              const nextVal = Number((value + step).toFixed(4));
              onChange(nextVal);
              setDraft(String(nextVal));
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              const nextVal = Number((value - step).toFixed(4));
              onChange(nextVal);
              setDraft(String(nextVal));
            }
          }}
          className="w-full min-w-0 px-2.5 py-1.5 text-right font-mono text-sm font-bold tabular-nums text-slate-900 bg-transparent focus:outline-none"
        />
        {suffix && (
          <span className="px-2.5 py-2 text-[11px] font-mono font-medium text-slate-500 bg-slate-50 border-l border-slate-200 select-none shrink-0 whitespace-nowrap">
            {suffix}
          </span>
        )}
      </div>

      <div className="space-y-1 pt-0.5">
        <input
          type="range"
          min={safeMin}
          max={safeMax}
          step={step}
          value={clampedSlider}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="acca-slider"
        />
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
          <span>{formatCompactBound(safeMin, unit)}</span>
          <span>{formatCompactBound(safeMax, unit)}</span>
        </div>
      </div>
    </div>
  );
}

interface SyllabusGuideBoxProps {
  examSheetStatus: 'GIVEN ON FORMULA SHEET' | 'MUST MEMORISE' | 'MIXED (SHEET + MEMORISE)';
  ruleSummary: string;
  trapCode: string;
  trapWarning: string;
}

function SyllabusGuideBox({
  examSheetStatus,
  ruleSummary,
  trapCode,
  trapWarning,
}: SyllabusGuideBoxProps) {
  const isGiven = examSheetStatus === 'GIVEN ON FORMULA SHEET';
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
          <BookOpen className="w-3.5 h-3.5 text-[#C8102E]" />
          <span>ACCA MA (F2) Syllabus Rule &amp; Formula Sheet Status</span>
        </div>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
            isGiven
              ? 'bg-emerald-100 text-emerald-900'
              : 'bg-amber-100 text-amber-950'
          }`}
        >
          {examSheetStatus}
        </span>
      </div>
      <p className="text-slate-700 leading-relaxed">{ruleSummary}</p>
      <div className="pt-1.5 border-t border-slate-200/80 flex items-start gap-2 text-rose-900">
        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-mono text-[11px]">{trapCode}:</strong> {trapWarning}
        </p>
      </div>
    </div>
  );
}

function formatPaybackYears(fullYears: number, fraction: number): string {
  const totalYears = fullYears + fraction;
  let yrs = fullYears;
  let months = Math.round(fraction * 12);
  if (months >= 12) {
    yrs += 1;
    months = 0;
  }
  return `${totalYears.toFixed(2)} yrs (${yrs}y ${months}m)`;
}

/* ==================== LAB 01: HIGH-LOW & COST BEHAVIOUR ==================== */
function Lab01HighLow({ onToast }: { onToast: (m: string) => void }) {
  const [fc, setFc] = useState(4000);
  const [vc, setVc] = useState(12);
  const [step, setStep] = useState(1500);
  const [infPct, setInfPct] = useState(0);

  const infMult = 1 + infPct / 100;
  const qLow = 200;
  const qHigh = 800;
  // Earlier low-activity period occurred before inflation; inflate to current price level before High-Low
  const cLowRaw = (fc + vc * qLow) / infMult;
  const cLowAdj = cLowRaw * infMult;
  const cHigh = fc + step + vc * qHigh;
  const naiveB = (cHigh - cLowRaw) / (qHigh - qLow);
  const trueB = (cHigh - step - cLowAdj) / (qHigh - qLow);
  const trueBaseA = cLowAdj - trueB * qLow;
  const truePostStepA = trueBaseA + step;
  const fcPerUnitLow = trueBaseA / qLow;
  const fcPerUnitHigh = truePostStepA / qHigh;

  const maxY = Math.max(1000, fc + step + vc * 1000);
  const mapX = (u: number) => 46 + (u / 1000) * 320;
  const mapY = (c: number) => 136 - (c / maxY) * 108;
  const p1 = `${mapX(0)},${mapY(fc)} ${mapX(500)},${mapY(fc + vc * 500)}`;
  const p2 = `${mapX(500)},${mapY(fc + step + vc * 500)} ${mapX(1000)},${mapY(fc + step + vc * 1000)}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-sky-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          y = a + bx &nbsp;|&nbsp; b = (High Cost − Step − Inflated Low Cost) ÷ (High Units − Low Units)
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFc(8500);
              setVc(2.25);
              setStep(0);
              setInfPct(0);
              onToast('Loaded Mock S20 Q21 Cost Function (a=$8,500, b=$2.25/u)');
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:border-slate-500 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Mock S20 Q21
          </button>
          <button
            type="button"
            onClick={() => {
              setFc(4740);
              setVc(4.13);
              setStep(0);
              setInfPct(28);
              onToast('Loaded BPP 4a.29 Inflation-Adjusted High-Low Preset');
            }}
            className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            BPP 4a.29 (Inflation)
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-4 items-start">
        <div className="lg:col-span-3 space-y-3">
          <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
            <svg viewBox="0 0 390 160" className="w-full h-auto">
              <line x1="46" y1="28" x2="366" y2="28" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="46" y1="82" x2="366" y2="82" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="46" y1="136" x2="372" y2="136" stroke="#475569" />
              <line x1="46" y1="18" x2="46" y2="136" stroke="#475569" />
              <polyline points={p1} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
              <line
                x1={mapX(500)}
                y1={mapY(fc + vc * 500)}
                x2={mapX(500)}
                y2={mapY(fc + step + vc * 500)}
                stroke="#fbbf24"
                strokeWidth="2.2"
                strokeDasharray="4 3"
              />
              <polyline points={p2} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
              <circle cx={mapX(qLow)} cy={mapY(cLowAdj)} r="4.5" fill="#34d399" stroke="#020617" strokeWidth="1.5" />
              <circle cx={mapX(qHigh)} cy={mapY(cHigh)} r="4.5" fill="#f43f5e" stroke="#020617" strokeWidth="1.5" />
              <text x="52" y="20" fontSize="10" fill="#cbd5e1">Total Cost at Current Price Level</text>
              <text x="4" y="32" fontSize="9" fill="#94a3b8">{fmtMoney(maxY)}</text>
              <text x="20" y="138" fontSize="9" fill="#94a3b8">$0</text>
              <text x={mapX(500) - 18} y="152" fontSize="9" fill="#fbbf24">500u Step</text>
              <text x="330" y="152" fontSize="9" fill="#94a3b8">1,000u</text>
            </svg>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-2 tabular-nums">
            <div className="text-slate-700">
              Earlier Low ({qLow}u):{' '}
              {infPct > 0 && (
                <span className="text-amber-700 font-mono">
                  {fmtDec(cLowRaw)} × {infMult.toFixed(2)} ={' '}
                </span>
              )}
              <strong className="font-mono text-slate-900">{fmtDec(cLowAdj)}</strong>
              <span className="mx-2 text-slate-400">|</span>
              Current High ({qHigh}u, post-step): <strong className="font-mono text-slate-900">{fmtDec(cHigh)}</strong>
            </div>
            <div className="text-emerald-800 font-mono font-semibold">
              True VC b = ({fmtDec(cHigh)} − {fmtDec(step)} − {fmtDec(cLowAdj)}) ÷ 600 = {fmtDec(trueB)}/u
            </div>
            <div className="grid sm:grid-cols-2 gap-2 pt-1">
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Fixed Cost (≤500u vs &gt;500u)</div>
                <div className="font-mono font-bold text-slate-900">
                  {fmtDec(trueBaseA)} → {fmtDec(truePostStepA)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Fixed Cost / Unit (@200u → @800u)</div>
                <div className="font-mono font-bold text-sky-800">
                  {fmtDec(fcPerUnitLow)}/u → {fmtDec(fcPerUnitHigh)}/u
                </div>
              </div>
            </div>
            {(step > 0 || infPct > 0) && (
              <div className="text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Naive Trap:</strong> Skipping step-cost stripping or inflation adjustment yields{' '}
                  <span className="font-mono font-bold">{fmtDec(naiveB)}/u</span> instead of true{' '}
                  <span className="font-mono font-bold">{fmtDec(trueB)}/u</span>.
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 grid sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
          <DualControl label="Base Fixed Cost a (≤500u)" unit="$" value={fc} min={0} max={15000} step={250} onChange={setFc} />
          <DualControl label="Variable Cost b" unit="$/u" value={vc} min={0} max={50} step={0.25} onChange={setVc} />
          <DualControl label="Step Increase @ 500u" unit="$" value={step} min={0} max={8000} step={250} onChange={setStep} />
          <DualControl label="Inflation (Low → High Period)" unit="%" value={infPct} min={0} max={40} step={1} onChange={setInfPct} />
        </div>
      </div>

      <SyllabusGuideBox
        examSheetStatus="MUST MEMORISE"
        ruleSummary="High-Low selects the HIGHEST and LOWEST activity levels (never highest/lowest cost if different!), adjusts both periods to a common price level for inflation, and strips any stepped fixed cost before dividing ΔCost ÷ ΔUnits. Remember: fixed cost is constant in TOTAL within the relevant range, so fixed cost PER UNIT falls as output rises."
        trapCode="ERR_FIXED_PER_UNIT & ERR_UNITS_SCALE"
        trapWarning="Always align scales ($'000 vs $, thousands of units vs single units) before dividing, and remember to re-add the step increase when forecasting total cost above the step threshold."
      />
    </div>
  );
}

/* ==================== LAB 02: NORMAL DISTRIBUTION & Z-TABLE ==================== */
function Lab02NormalDist({ onToast }: { onToast: (m: string) => void }) {
  const [mu, setMu] = useState(800);
  const [spread, setSpread] = useState(12);
  const [xVal, setXVal] = useState(823);
  const [isVariance, setIsVariance] = useState(false);
  const [shadeMode, setShadeMode] = useState<'right' | 'between' | 'left'>('right');

  const safeSpread = Math.max(0.01, spread);
  const sd = isVariance ? Math.sqrt(safeSpread) : safeSpread;
  const variance = sd * sd;
  const zExact = (xVal - mu) / sd;
  const z2 = Math.round(zExact * 100) / 100;
  const az2 = Math.abs(z2);
  const beyondTable = az2 > 3.09;

  // Official ACCA Page 4 Table covers Z = 0.00 to 3.09 (max entry = 0.4990).
  // Use exact table value inside [0.00, 3.09], and exact Gaussian CDF beyond 3.09 (never fake 0.4999!).
  const tableArea = beyondTable ? null : Number(normCdfHalf(az2).toFixed(4));
  const halfAreaExact = beyondTable ? normCdfHalf(Math.abs(zExact)) : tableArea!;
  const pLess = zExact >= 0 ? Math.min(1, 0.5 + halfAreaExact) : Math.max(0, 0.5 - halfAreaExact);
  const pMore = Math.max(0, 1 - pLess);
  const cv = mu > 0 ? (sd / mu) * 100 : null;

  // Dynamic Target Value (x) slider range centered around [μ - 3.5σ, μ + 3.5σ]
  const xMin = Number((mu - 3.5 * sd).toFixed(2));
  const xMax = Number((mu + 3.5 * sd).toFixed(2));
  const xStep = sd >= 500 ? 50 : sd >= 50 ? 5 : sd >= 5 ? 1 : 0.1;

  // Bell curve SVG geometry (-3.4σ to +3.4σ)
  const clampedZ = Math.max(-3.4, Math.min(3.4, zExact));
  const zToX = (z: number) => 35 + ((z + 3.4) / 6.8) * 320;
  const zToY = (z: number) => 128 - Math.exp(-0.5 * z * z) * 94;
  const zx = zToX(clampedZ);
  const centerX = zToX(0);

  let curve = '';
  const curvePts: Array<{ zv: number; px: number; py: number }> = [];
  for (let i = 0; i <= 100; i++) {
    const zv = -3.4 + (i / 100) * 6.8;
    const px = zToX(zv);
    const py = zToY(zv);
    curvePts.push({ zv, px, py });
    curve += `${px.toFixed(1)},${py.toFixed(1)} `;
  }

  let shadePath = '';
  if (shadeMode === 'right') {
    const startX = zx;
    const startY = zToY(clampedZ);
    shadePath = `M ${startX.toFixed(1)} 128 L ${startX.toFixed(1)} ${startY.toFixed(1)} `;
    for (const pt of curvePts) {
      if (pt.zv > clampedZ) shadePath += `L ${pt.px.toFixed(1)} ${pt.py.toFixed(1)} `;
    }
    shadePath += 'L 355 128 Z';
  } else if (shadeMode === 'left') {
    const endX = zx;
    const endY = zToY(clampedZ);
    shadePath = 'M 35 128 ';
    for (const pt of curvePts) {
      if (pt.zv < clampedZ) shadePath += `L ${pt.px.toFixed(1)} ${pt.py.toFixed(1)} `;
    }
    shadePath += `L ${endX.toFixed(1)} ${endY.toFixed(1)} L ${endX.toFixed(1)} 128 Z`;
  } else {
    const loZ = Math.min(0, clampedZ);
    const hiZ = Math.max(0, clampedZ);
    shadePath = `M ${zToX(loZ).toFixed(1)} 128 L ${zToX(loZ).toFixed(1)} ${zToY(loZ).toFixed(1)} `;
    for (const pt of curvePts) {
      if (pt.zv > loZ && pt.zv < hiZ) shadePath += `L ${pt.px.toFixed(1)} ${pt.py.toFixed(1)} `;
    }
    shadePath += `L ${zToX(hiZ).toFixed(1)} ${zToY(hiZ).toFixed(1)} L ${zToX(hiZ).toFixed(1)} 128 Z`;
  }

  const formatProbPct = (prob: number) => {
    if (beyondTable && prob < 0.00005) return '< 0.01% (≈ 0%)';
    if (beyondTable && prob > 0.99995) return '> 99.99% (≈ 100%)';
    return `${(prob * 100).toFixed(2)}%`;
  };

  const handleMeanChange = (nextMu: number) => {
    // Preserve relative Z-offset if user drags mean far away so bell curve stays meaningful
    const delta = nextMu - mu;
    setMu(nextMu);
    setXVal((prevX) => Number((prevX + delta).toFixed(2)));
  };

  const rightSymmetryText = beyondTable
    ? zExact > 0
      ? 'Extreme upper tail (Z > +3.09)'
      : 'Nearly entire curve (Z < −3.09)'
    : z2 >= 0
      ? `0.5000 − ${tableArea!.toFixed(4)}`
      : `0.5000 + ${tableArea!.toFixed(4)}`;

  const leftSymmetryText = beyondTable
    ? zExact > 0
      ? 'Nearly entire curve (Z > +3.09)'
      : 'Extreme lower tail (Z < −3.09)'
    : z2 >= 0
      ? `0.5000 + ${tableArea!.toFixed(4)}`
      : `0.5000 − ${tableArea!.toFixed(4)}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-sky-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          Z = (x − μ) ÷ σ &nbsp;|&nbsp; σ = √Variance &nbsp;|&nbsp; Page 4 = Area(μ to x) for 0 ≤ |Z| ≤ 3.09
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = !isVariance;
              setIsVariance(next);
              if (next) {
                setMu(200);
                setSpread(100);
                setXVal(215);
                onToast('Switched to Variance (σ²=100 → σ=10) to test ERR_Z_VARIANCE');
              } else {
                setMu(800);
                setSpread(12);
                setXVal(823);
              }
            }}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              isVariance
                ? 'border-[#C8102E] bg-rose-50 text-[#C8102E]'
                : 'border-slate-300 bg-white hover:border-slate-500 text-slate-800'
            }`}
          >
            Input: {isVariance ? 'Variance (σ²)' : 'Std Dev (σ)'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsVariance(false);
              setMu(800);
              setSpread(12);
              setXVal(823);
              setShadeMode('right');
              onToast('Loaded Kaplan Q128 (μ=800g, σ=12g, x=823g → Z=1.92 → 2.74%)');
            }}
            className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Kaplan Q128
          </button>
          <button
            type="button"
            onClick={() => {
              setIsVariance(false);
              setMu(14000);
              setSpread(2700);
              setXVal(12000);
              setShadeMode('between');
              onToast('Loaded Master DB RevNotes Q15 (μ=14,000, σ=2,700, x=12,000 → Z=−0.74 → 27.04%)');
            }}
            className="px-3 py-2 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            RevNotes Q15
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-4 items-start">
        <div className="lg:col-span-3 space-y-3">
          <div className="rounded-xl bg-slate-950 p-3 border border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-semibold text-slate-300">Shaded Probability Region:</span>
              <div className="inline-flex p-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px]">
                {(
                  [
                    ['between', 'Page 4: μ to x'],
                    ['left', 'Left P(X < x)'],
                    ['right', 'Right P(X > x)'],
                  ] as const
                ).map(([m, lbl]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setShadeMode(m)}
                    className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                      shadeMode === m ? 'bg-[#C8102E] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <svg viewBox="0 0 390 162" className="w-full h-auto">
              <line x1="35" y1="128" x2="355" y2="128" stroke="#475569" />
              <path
                d={shadePath}
                fill={
                  shadeMode === 'between'
                    ? 'rgba(56,189,248,0.36)'
                    : shadeMode === 'left'
                      ? 'rgba(16,185,129,0.34)'
                      : 'rgba(244,63,94,0.38)'
                }
              />
              <polyline points={curve} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
              <line x1={centerX} y1="26" x2={centerX} y2="128" stroke="#64748b" strokeDasharray="3 3" />
              <line x1={zx} y1="26" x2={zx} y2="128" stroke="#f43f5e" strokeWidth="2.2" />
              {beyondTable && (
                <text x="195" y="16" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fbbf24">
                  |Z| = {Math.abs(zExact).toFixed(2)} exceeds Page 4 Table limit (max Z = 3.09 → 0.4990)
                </text>
              )}
              <text x="195" y="143" textAnchor="middle" fontSize="10" fill="#e2e8f0">
                μ = {mu.toLocaleString()}
              </text>
              <text x="38" y="143" fontSize="9" fill="#94a3b8">
                −3σ ({Math.round(mu - 3 * sd).toLocaleString()})
              </text>
              <text x="352" y="143" textAnchor="end" fontSize="9" fill="#94a3b8">
                +3σ ({Math.round(mu + 3 * sd).toLocaleString()})
              </text>
              <text x={Math.min(312, Math.max(42, zx - 22))} y="36" fontSize="10" fontWeight="bold" fill="#fda4af">
                Z = {z2 >= 0 ? `+${z2.toFixed(2)}` : z2.toFixed(2)}
              </text>
            </svg>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-2.5 tabular-nums">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-slate-800 leading-relaxed">
                σ = <strong>{sd.toFixed(2)}</strong>{' '}
                {isVariance ? `(√${safeSpread})` : `(σ² = ${variance.toLocaleString(undefined, { maximumFractionDigits: 1 })})`}{' '}
                &nbsp;|&nbsp; Z = ({xVal.toLocaleString()} − {mu.toLocaleString()}) ÷ {sd.toFixed(2)} ={' '}
                <strong className="text-[#C8102E]">{z2 >= 0 ? `+${z2.toFixed(2)}` : z2.toFixed(2)}</strong>
              </div>
              {beyondTable && (
                <button
                  type="button"
                  onClick={() => setXVal(Number((mu + 1.5 * sd).toFixed(2)))}
                  className="px-2.5 py-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-950 font-semibold text-[11px]"
                >
                  Snap x inside ±3σ
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <div className="p-2.5 rounded-lg bg-sky-50/70 border border-sky-200">
                <div className="text-[11px] text-sky-900 font-semibold">Page 4: P(μ to x)</div>
                <div className="font-mono text-sm font-bold text-sky-950 mt-0.5">
                  {beyondTable ? '> 49.90%' : `${(tableArea! * 100).toFixed(2)}%`}
                </div>
                <div className="font-mono text-[10px] text-sky-700 mt-0.5">
                  {beyondTable ? 'Table max 0.4990' : `Table = ${tableArea!.toFixed(4)}`}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200">
                <div className="text-[11px] text-emerald-900 font-semibold">Left P(X &lt; {xVal.toLocaleString()})</div>
                <div className="font-mono text-sm font-bold text-emerald-800 mt-0.5">{formatProbPct(pLess)}</div>
                <div className="font-mono text-[10px] text-emerald-700 mt-0.5">{leftSymmetryText}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-200">
                <div className="text-[11px] text-rose-900 font-semibold">Right P(X &gt; {xVal.toLocaleString()})</div>
                <div className="font-mono text-sm font-bold text-rose-800 mt-0.5">{formatProbPct(pMore)}</div>
                <div className="font-mono text-[10px] text-rose-700 mt-0.5">{rightSymmetryText}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-600 font-semibold">Coeff. of Variation</div>
                <div className="font-mono text-sm font-bold text-slate-900 mt-0.5">
                  {cv !== null ? `${cv.toFixed(2)}%` : 'N/A (μ ≤ 0)'}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">CV = σ ÷ μ (lower = steadier)</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-2.5">
          <DualControl
            label="Mean (μ)"
            value={mu}
            min={20}
            max={20000}
            step={mu >= 1000 ? 100 : 10}
            hint="Shifts curve"
            onChange={handleMeanChange}
          />
          <DualControl
            label={isVariance ? 'Variance (σ²)' : 'Standard Deviation (σ)'}
            value={spread}
            min={1}
            max={isVariance ? 10000 : 4000}
            step={spread >= 100 ? 10 : 1}
            hint={isVariance ? `σ = ${sd.toFixed(2)}` : undefined}
            onChange={setSpread}
          />
          <DualControl
            label="Target Value (x)"
            value={xVal}
            min={xMin}
            max={xMax}
            step={xStep}
            hint="Slider: ±3.5σ"
            onChange={setXVal}
          />
        </div>
      </div>

      <SyllabusGuideBox
        examSheetStatus="GIVEN ON FORMULA SHEET"
        ruleSummary="The Normal Distribution is symmetric around μ (total area = 1.0000, with 0.5000 on each side). Official ACCA Page 4 gives the area between the mean (Z = 0) and |Z| up to Z = 3.09 (0.4990). Negative Z simply means x is below μ — look up |Z| by symmetry, then add or subtract from 0.5000 for tail areas."
        trapCode="ERR_Z_VARIANCE"
        trapWarning="If an exam question gives Variance (σ²) instead of Standard Deviation (σ), ALWAYS take √Variance first before dividing in Z = (x − μ) ÷ σ! Also never confuse the Page 4 area (mean to x) with the tail probability."
      />
    </div>
  );
}

/* ==================== LAB 03: EOQ, BULK DISCOUNTS & EBQ ==================== */
function Lab03EoqEbq({ onToast }: { onToast: (m: string) => void }) {
  const [mode, setMode] = useState<'eoq' | 'ebq'>('eoq');
  const [D, setD] = useState(40000);
  const [Co, setCo] = useState(20);
  const [P, setP] = useState(25);
  const [chPct, setChPct] = useState(10);
  const [R, setR] = useState(80000);

  const safeD = Math.max(1, D);
  const safeCo = Math.max(1, Co);
  const safeP = Math.max(0.1, P);
  const safeChPct = Math.max(0.1, chPct) / 100;
  const Ch = safeP * safeChPct;

  const eoq = Math.max(1, Math.round(Math.sqrt((2 * safeCo * safeD) / Ch)));
  const tiers = [
    { lbl: `EOQ (${eoq.toLocaleString()}u · 0%)`, minQty: 1, disc: 0 },
    { lbl: 'Bulk ≥ 5,000u (1% off)', minQty: 5000, disc: 0.01 },
    { lbl: 'Bulk ≥ 10,000u (1.5% off)', minQty: 10000, disc: 0.015 },
  ].map((t) => {
    const pNet = safeP * (1 - t.disc);
    const chNet = pNet * safeChPct;
    const eoqAtTier = Math.max(1, Math.round(Math.sqrt((2 * safeCo * safeD) / chNet)));
    // Textbook ACCA rule: test discounted EOQ if it already qualifies for the tier; otherwise test tier minimum order qty
    const q = t.disc === 0 ? eoq : Math.max(t.minQty, eoqAtTier);
    const purch = safeD * pNet;
    const ord = (safeD / q) * safeCo;
    const hold = (q / 2) * chNet;
    return { ...t, q, chNet, purch, ord, hold, tot: purch + ord + hold };
  });
  const bestTier = tiers.reduce((a, b) => (a.tot < b.tot ? a : b));

  const validEbq = R > safeD;
  const ebqFactor = validEbq ? 1 - safeD / R : 0;
  const ebq = validEbq ? Math.round(Math.sqrt((2 * safeCo * safeD) / (Ch * ebqFactor))) : 0;
  const maxInv = ebq * ebqFactor;
  const avgInvEbq = maxInv / 2;
  const setupCost = ebq > 0 ? (safeD / ebq) * safeCo : 0;
  const holdCost = avgInvEbq * Ch;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-emerald-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          {mode === 'ebq'
            ? 'EBQ = √[ (2×Co×D) ÷ (Ch×(1 − D/R)) ]  |  Avg Inv = (Q/2)×(1 − D/R)'
            : 'EOQ = √(2×Co×D ÷ Ch)  |  Total Annual Cost = (D×P) + (D/Q × Co) + (Q/2 × Ch)'}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('eoq');
              setD(80000);
              setCo(20);
              setP(25);
              setChPct(6);
              onToast('Loaded Specimen Q34 (D=80,000/yr [20k/qtr], Co=$20, Ch=6%×$25=$1.50 → EOQ=1,461u)');
            }}
            className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Specimen Q34
          </button>
          <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setMode('eoq')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                mode === 'eoq' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              EOQ + Discounts
            </button>
            <button
              type="button"
              onClick={() => setMode('ebq')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                mode === 'ebq' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              EBQ (Gradual Prod.)
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <DualControl label="Annual Demand (D)" unit="u" value={D} min={2000} max={100000} step={1000} onChange={setD} />
        <DualControl label="Order / Batch Setup Co" unit="$" value={Co} min={5} max={300} step={5} onChange={setCo} />
        <DualControl label="Unit Purchase Price (P)" unit="$" value={P} min={2} max={120} step={1} onChange={setP} />
        <DualControl label="Annual Holding Cost Ch" unit="% of P" value={chPct} min={2} max={30} step={1} hint={`$${Ch.toFixed(2)}/u/yr`} onChange={setChPct} />
      </div>

      {mode === 'ebq' && (
        <DualControl label="Annual Production Rate R (must exceed D)" unit="u/yr" value={R} min={10000} max={200000} step={5000} onChange={setR} />
      )}

      {mode === 'ebq' ? (
        !validEbq ? (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Production Rate R ({R.toLocaleString()}) must be strictly greater than Annual Demand D ({safeD.toLocaleString()}) for inventory to accumulate.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs text-emerald-800">Optimal Batch (EBQ)</div>
              <div className="font-display text-lg font-extrabold text-emerald-950">{ebq.toLocaleString()} units</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-600">Max Inventory Q(1−D/R)</div>
              <div className="font-display text-lg font-extrabold text-slate-900">{Math.round(maxInv).toLocaleString()} units</div>
            </div>
            <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
              <div className="text-xs text-sky-800">Avg Inventory (Q/2)(1−D/R)</div>
              <div className="font-display text-lg font-extrabold text-sky-950">{Math.round(avgInvEbq).toLocaleString()} units</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-600">Setup + Hold (Equal!)</div>
              <div className="font-display text-lg font-extrabold text-slate-900">{fmtDec(setupCost + holdCost)}</div>
              <div className="font-mono text-[10px] text-slate-500">{fmtDec(setupCost)} + {fmtDec(holdCost)}</div>
            </div>
          </div>
        )
      ) : (
        <div className="space-y-3 tabular-nums">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>Optimal Policy: {bestTier.lbl} (Order {bestTier.q.toLocaleString()}u) → Lowest Total Cost {fmtDec(bestTier.tot)}</span>
            <span className="font-mono">EOQ Orders/yr: {(safeD / eoq).toFixed(1)} · Avg Stock: {Math.round(eoq / 2)}u</span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2 px-3 text-left">Policy</th>
                  <th className="py-2 px-3 text-right">Order Q</th>
                  <th className="py-2 px-3 text-right">Ch/u</th>
                  <th className="py-2 px-3 text-right">Purchase</th>
                  <th className="py-2 px-3 text-right">Ordering</th>
                  <th className="py-2 px-3 text-right">Holding</th>
                  <th className="py-2 px-3 text-right">Total Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {tiers.map((r) => (
                  <tr key={r.lbl} className={r === bestTier ? 'bg-emerald-50/60 font-bold text-emerald-950' : 'text-slate-800'}>
                    <td className="py-2 px-3 font-sans">{r.lbl}</td>
                    <td className="py-2 px-3 text-right">{r.q.toLocaleString()}</td>
                    <td className="py-2 px-3 text-right">{fmtDec(r.chNet)}</td>
                    <td className="py-2 px-3 text-right">{fmtMoney(r.purch)}</td>
                    <td className="py-2 px-3 text-right">{fmtDec(r.ord)}</td>
                    <td className="py-2 px-3 text-right">{fmtDec(r.hold)}</td>
                    <td className="py-2 px-3 text-right">{fmtDec(r.tot)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <SyllabusGuideBox
        examSheetStatus="GIVEN ON FORMULA SHEET"
        ruleSummary="At exact EOQ (or EBQ), Annual Ordering/Setup Cost equals Annual Holding Cost. With bulk discounts, you MUST compare TOTAL annual cost (Purchase + Ordering + Holding) across EOQ and each discount threshold. When Ch is a % of purchase price, a bulk discount lowers BOTH purchase price and Ch."
        trapCode="EOQ / EBQ TIME-PERIOD & BUFFER STOCK TRAP"
        trapWarning="Always convert quarterly/monthly demand to ANNUAL Demand (D) to match annual holding cost (Ch) — e.g. Specimen Q34 gives 20,000/quarter → D = 80,000/yr! Buffer (safety) stock increases holding cost by (Buffer × Ch) but does NOT change EOQ."
      />
    </div>
  );
}

/* ==================== LAB 04: ABSORPTION VS MARGINAL & OAR ==================== */
function Lab04AcMcOar({ onToast }: { onToast: (m: string) => void }) {
  const [op, setOp] = useState(500);
  const [cl, setCl] = useState(1200);
  const [foar, setFoar] = useState(6);
  const [mcp, setMcp] = useState(45000);
  const [ap, setAp] = useState(5200);
  const [aoh, setAoh] = useState(30000);

  const invChg = cl - op;
  const diff = invChg * foar;
  const acp = mcp + diff;
  const absorbed = ap * foar;
  const overUnder = absorbed - aoh;
  const maxP = Math.max(1000, Math.abs(mcp), Math.abs(acp));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-emerald-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          AC Profit − MC Profit = (Closing Inv − Opening Inv) × Fixed OAR/unit &nbsp;|&nbsp; Absorbed = Actual Activity × OAR
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setOp(0);
              setCl(5000);
              setFoar(4.5);
              setMcp(67500);
              setAp(10000);
              setAoh(45000);
              onToast('Loaded RevNotes Q29 (MC=$67,500, Inv +5,000u @ $4.50 → AC=$90,000)');
            }}
            className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            RevNotes Q29
          </button>
          <button
            type="button"
            onClick={() => {
              setOp(400);
              setCl(400);
              setFoar(8);
              setMcp(52000);
              setAp(4800);
              setAoh(40000);
              onToast('Loaded RevNotes Q27 (4,800u × $8 = $38,400 vs $40,000 → $1,600 Under-absorbed)');
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-slate-500 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            RevNotes Q27 (OAR)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        <DualControl label="Opening Inventory" unit="u" value={op} min={0} max={6000} step={100} onChange={setOp} />
        <DualControl label="Closing Inventory" unit="u" value={cl} min={0} max={6000} step={100} onChange={setCl} />
        <DualControl label="Fixed OAR" unit="$/u" value={foar} min={1} max={30} step={0.5} onChange={setFoar} />
        <DualControl label="Marginal Costing Profit" unit="$" value={mcp} min={5000} max={120000} step={1000} onChange={setMcp} />
        <DualControl label="Actual Production" unit="u" value={ap} min={1000} max={15000} step={100} onChange={setAp} />
        <DualControl label="Actual Fixed OH" unit="$" value={aoh} min={5000} max={100000} step={1000} onChange={setAoh} />
      </div>

      <div className="grid sm:grid-cols-2 gap-3 tabular-nums">
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
          <div className="text-xs text-slate-600">Marginal Costing Profit (Period Cost Lump Sum)</div>
          <div className="font-display text-2xl font-extrabold text-slate-900">{fmtMoney(mcp)}</div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-sky-600 rounded-full" style={{ width: `${Math.max(8, (Math.abs(mcp) / maxP) * 100)}%` }} />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
          <div className="text-xs text-slate-600">Absorption Costing Profit (Inventory Absorbs Fixed OH)</div>
          <div className="font-display text-2xl font-extrabold text-slate-900">{fmtMoney(acp)}</div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-[#C8102E] rounded-full" style={{ width: `${Math.max(8, (Math.abs(acp) / maxP) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="p-3.5 rounded-xl border border-slate-200 bg-white text-xs space-y-1.5 tabular-nums">
        <div>
          <strong>Profit Reconciliation:</strong> ({cl.toLocaleString()} − {op.toLocaleString()}) × {fmtDec(foar)} ={' '}
          <strong className="font-mono text-slate-900">{diff >= 0 ? '+' : ''}{fmtMoney(diff)}</strong>{' '}
          ({invChg > 0 ? 'Inventory rose → AC profit is HIGHER (fixed OH deferred in closing stock)' : invChg < 0 ? 'Inventory fell → MC profit is HIGHER (prior fixed OH released to P&L)' : 'No inventory change → AC and MC profits are EQUAL'})
        </div>
        <div>
          <strong>AC Over / Under Absorption:</strong> Absorbed ({ap.toLocaleString()}u × {fmtDec(foar)} = {fmtMoney(absorbed)}) − Actual ({fmtMoney(aoh)}) ={' '}
          <strong className={overUnder >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
            {fmtMoney(Math.abs(overUnder))} {overUnder >= 0 ? 'Over-absorbed (Credit P&L / Profit UP)' : 'Under-absorbed (Debit P&L / Profit DOWN)'}
          </strong>
        </div>
        <div className="text-[11px] text-slate-500">
          Note: Over/under-absorption ONLY applies under Absorption Costing. Under Marginal Costing, fixed production overhead is never absorbed into inventory — the full actual lump sum is expensed directly as a period cost.
        </div>
      </div>

      <SyllabusGuideBox
        examSheetStatus="MUST MEMORISE"
        ruleSummary="OAR = Budgeted Production Overheads ÷ Budgeted Activity Level. Inventory UP → AC Profit > MC Profit; Inventory DOWN → MC Profit > AC Profit. Positive (Absorbed − Actual) = Over-absorbed (Credit P&L); Negative = Under-absorbed (Debit P&L)."
        trapCode="ERR_MC_LUMP_SUM (Examiner Report 25/26 Ex. 5)"
        trapWarning="NEVER unitise fixed overheads under Marginal Costing! For example, if budgeted fixed OH is $60,000 ($5/u × 12,000 budgeted units) and actual sales rise to 15,000 units, Marginal Costing STILL deducts the $60,000 budgeted lump sum — NEVER 15,000 × $5 = $75,000!"
      />
    </div>
  );
}

/* ==================== LAB 05: TIME VALUE OF MONEY & EAR ==================== */
function Lab05TvmEar() {
  const [mode, setMode] = useState<'compound' | 'discount' | 'ear'>('compound');
  const [amt, setAmt] = useState(1000);
  const [ratePct, setRatePct] = useState(10);
  const [years, setYears] = useState(5);
  const [periodicRate, setPeriodicRate] = useState(2);
  const [periodsPerYr, setPeriodsPerYr] = useState(12);

  const safeAmt = Math.max(1, amt);
  const r = Math.max(0.1, ratePct) / 100;
  const n = Math.max(1, Math.min(30, Math.round(years)));

  const nom = periodicRate * periodsPerYr;
  const ear = (Math.pow(1 + periodicRate / 100, periodsPerYr) - 1) * 100;

  let ptsC = '';
  let ptsS = '';
  const maxV = mode === 'compound' ? safeAmt * Math.pow(1 + r, n) : safeAmt;
  for (let t = 0; t <= n; t++) {
    const px = 42 + (t / n) * 336;
    const valC = mode === 'compound' ? safeAmt * Math.pow(1 + r, t) : safeAmt / Math.pow(1 + r, t);
    const valS = mode === 'compound' ? safeAmt * (1 + r * t) : safeAmt;
    ptsC += `${px.toFixed(1)},${(142 - (valC / maxV) * 110).toFixed(1)} `;
    ptsS += `${px.toFixed(1)},${(142 - (valS / maxV) * 110).toFixed(1)} `;
  }

  const fv = safeAmt * Math.pow(1 + r, n);
  const simp = safeAmt * (1 + r * n);
  const onPage2Table = Number.isInteger(ratePct) && ratePct >= 1 && ratePct <= 20 && n >= 1 && n <= 15;
  const dfExact = Math.pow(1 + r, -n);
  const dfTable = Number(dfExact.toFixed(3));
  const pvExact = safeAmt * dfExact;
  const pvTable = safeAmt * dfTable;
  const perpPv = safeAmt / r;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-amber-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          {mode === 'ear'
            ? 'EAR = [ (1 + periodic rate)^m − 1 ] × 100%  |  Periodic Rate = Nominal ÷ m'
            : mode === 'compound'
              ? 'Compound: FV = PV × (1 + r)ⁿ  |  Simple: FV = PV × (1 + r × n)'
              : 'Discount: PV = FV × (1 + r)⁻ⁿ  |  Perpetuity: PV = CF ÷ r'}
        </div>
        <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200">
          {(
            [
              ['compound', 'Compounding'],
              ['discount', 'Discounting'],
              ['ear', 'Nominal vs EAR'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === id ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {mode === 'ear' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <DualControl label="Periodic Rate (r_p)" unit="% / period" value={periodicRate} min={0.25} max={10} step={0.25} hint={`Nominal ${nom.toFixed(2)}% p.a.`} onChange={setPeriodicRate} />
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 flex flex-col justify-between gap-2.5">
            <label className="text-xs font-semibold text-slate-700">Compounding Periods / Year (m)</label>
            <select
              value={periodsPerYr}
              onChange={(e) => setPeriodsPerYr(Number(e.target.value))}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm font-bold text-slate-900 focus:outline-none focus:border-[#C8102E]"
            >
              <option value={12}>12 (Monthly)</option>
              <option value={4}>4 (Quarterly)</option>
              <option value={2}>2 (Half-Yearly)</option>
              <option value={52}>52 (Weekly)</option>
            </select>
            <span className="text-[10px] font-mono text-slate-400">If given Nominal Annual %, divide by m first!</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <DualControl
            label={mode === 'compound' ? 'Present Value P' : 'Future Cash Flow FV'}
            unit="$"
            value={amt}
            min={100}
            max={20000}
            step={100}
            onChange={setAmt}
          />
          <DualControl label="Interest Rate r" unit="% p.a." value={ratePct} min={1} max={25} step={0.5} hint={onPage2Table ? 'On Page 2' : 'Formula only'} onChange={setRatePct} />
          <DualControl label="Years (n)" unit="yrs" value={years} min={1} max={15} step={1} onChange={setYears} />
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4 items-center">
        <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
          {mode === 'ear' ? (
            <svg viewBox="0 0 400 165" className="w-full h-auto">
              <line x1="40" y1="138" x2="360" y2="138" stroke="#475569" />
              <rect
                x="85"
                y={138 - Math.min(108, (nom / Math.max(nom, ear, 1)) * 102)}
                width="85"
                height={Math.min(108, (nom / Math.max(nom, ear, 1)) * 102)}
                rx="6"
                fill="#64748b"
              />
              <rect
                x="230"
                y={138 - Math.min(108, (ear / Math.max(nom, ear, 1)) * 102)}
                width="85"
                height={Math.min(108, (ear / Math.max(nom, ear, 1)) * 102)}
                rx="6"
                fill="#e11d48"
              />
              <text x="127" y={132 - Math.min(108, (nom / Math.max(nom, ear, 1)) * 102)} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#cbd5e1">
                {nom.toFixed(2)}%
              </text>
              <text x="272" y={132 - Math.min(108, (ear / Math.max(nom, ear, 1)) * 102)} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#fda4af">
                {ear.toFixed(2)}%
              </text>
              <text x="127" y="155" textAnchor="middle" fontSize="10" fill="#94a3b8">Nominal Annual Rate</text>
              <text x="272" y="155" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fb7185">Effective Annual Rate</text>
            </svg>
          ) : (
            <svg viewBox="0 0 400 165" className="w-full h-auto">
              <line x1="42" y1="142" x2="380" y2="142" stroke="#475569" />
              <line x1="42" y1="24" x2="42" y2="142" stroke="#475569" />
              <polyline points={ptsS} fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="5 4" />
              <polyline points={ptsC} fill="none" stroke={mode === 'compound' ? '#34d399' : '#f43f5e'} strokeWidth="3" />
              <text x="48" y="18" fontSize="10" fontWeight="bold" fill="#e2e8f0">
                {mode === 'compound' ? 'Green: Compound P(1+r)ⁿ vs Dashed: Simple P(1+rn)' : 'Red: Present Value Decay FV(1+r)⁻ⁿ'}
              </text>
              <text x="42" y="156" fontSize="9" fill="#94a3b8">T0</text>
              <text x="364" y="156" fontSize="9" fill="#94a3b8">T{n}</text>
            </svg>
          )}
        </div>

        <div className="space-y-2.5 text-xs tabular-nums">
          {mode === 'ear' ? (
            <>
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-rose-800 font-semibold">Effective Annual Rate (EAR)</div>
                <div className="font-display text-2xl font-extrabold text-rose-950">{ear.toFixed(2)}%</div>
                <div className="font-mono text-rose-800 mt-1">
                  (1 + {(periodicRate / 100).toFixed(4)})^{periodsPerYr} − 1 = {(ear / 100).toFixed(4)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950">
                <strong>Nominal vs EAR Trap:</strong> {periodicRate.toFixed(2)}% × {periodsPerYr} = {nom.toFixed(2)}% is only the Nominal rate. Interest-on-interest adds <strong>+{(ear - nom).toFixed(2)}%</strong>.
              </div>
            </>
          ) : mode === 'compound' ? (
            <>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-emerald-800 font-semibold">Compound Future Value (FV)</div>
                <div className="font-display text-2xl font-extrabold text-emerald-950">{fmtDec(fv)}</div>
                <div className="font-mono text-emerald-800 mt-1">
                  {fmtDec(safeAmt)} × (1 + {r.toFixed(3)})^{n}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                Simple Interest FV: <strong className="font-mono text-slate-900">{fmtDec(simp)}</strong> &nbsp;|&nbsp; Compounding Bonus:{' '}
                <strong className="font-mono text-emerald-700">+{fmtDec(fv - simp)}</strong>
              </div>
            </>
          ) : (
            <>
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-rose-800 font-semibold">
                  {onPage2Table
                    ? 'Present Value (Official Page 2 3-d.p. Table)'
                    : 'Present Value (Exact Formula — Outside Page 2 Table)'}
                </div>
                <div className="font-display text-2xl font-extrabold text-rose-950">
                  {fmtDec(onPage2Table ? pvTable : pvExact)}
                </div>
                <div className="font-mono text-rose-800 mt-1">
                  {onPage2Table
                    ? `${fmtDec(safeAmt)} × Page 2 DF ${dfTable.toFixed(3)} (Exact formula: ${fmtDec(pvExact)})`
                    : `${fmtDec(safeAmt)} × (1 + ${r.toFixed(3)})⁻${n} = ${fmtDec(pvExact)}`}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 space-y-1">
                <div>
                  Value Retained: <strong className="font-mono text-slate-900">{(dfExact * 100).toFixed(2)}%</strong> &nbsp;|&nbsp; Discount Erosion:{' '}
                  <strong className="font-mono text-rose-700">−{fmtDec(safeAmt - (onPage2Table ? pvTable : pvExact))}</strong>
                </div>
                <div className="text-[11px] text-slate-500">
                  Perpetuity check: {fmtMoney(safeAmt)}/yr forever @ {ratePct}% → PV = CF ÷ r = <strong className="font-mono text-slate-800">{fmtDec(perpPv)}</strong>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <SyllabusGuideBox
        examSheetStatus="MIXED (SHEET + MEMORISE)"
        ruleSummary="Official ACCA Page 2 Present Value Table covers integer discount rates 1%–20% and periods n = 1–15 rounded to 3 d.p. For fractional rates (e.g., 10.5%) or rates above 20%, use (1 + r)⁻ⁿ directly. For a perpetuity starting in Year 1, PV = CF ÷ r; if delayed to Year t, discount by the DF for Year (t − 1)."
        trapCode="NOMINAL VS EFFECTIVE ANNUAL RATE (EAR)"
        trapWarning="Never divide/multiply nominal rates blindly without compounding! If told '12% nominal compounded quarterly', first find the periodic rate (12% ÷ 4 = 3%), then compute (1.03)⁴ − 1 = 12.55% EAR."
      />
    </div>
  );
}

/* ==================== LAB 06: DCF, DISCOUNTED PAYBACK, IRR & ANNUITY ==================== */
function Lab06DcfIrr({ onToast }: { onToast: (m: string) => void }) {
  const [subTab, setSubTab] = useState<'schedule' | 'irr' | 'annuity'>('schedule');
  const [t0, setT0] = useState(100000);
  const [rateL, setRateL] = useState(10);
  const [rateH, setRateH] = useState(18);
  const [c1, setC1] = useState(35000);
  const [c2, setC2] = useState(40000);
  const [c3, setC3] = useState(35000);
  const [c4, setC4] = useState(25000);

  const safeT0 = Math.abs(t0);
  const L = Math.max(0.5, rateL);
  const H = Math.max(L + 1, rateH);
  const cfs = [c1, c2, c3, c4];
  const rateLOnTable = Number.isInteger(L) && L >= 1 && L <= 20;

  const getDf = (rate: number, yr: number) => {
    const exact = Math.pow(1 + rate / 100, -yr);
    return Number.isInteger(rate) && rate >= 1 && rate <= 20 ? Number(exact.toFixed(3)) : exact;
  };

  const calcNpvTable = (rate: number) =>
    cfs.reduce((acc, c, i) => acc + c * getDf(rate, i + 1), -safeT0);
  const calcNpvExact = (rate: number) =>
    cfs.reduce((acc, c, i) => acc + c / Math.pow(1 + rate / 100, i + 1), -safeT0);

  let cum = -safeT0;
  let cumPv = -safeT0;
  let pb = 'Never';
  let dpb = 'Never';

  const scheduleRows = cfs.map((c, i) => {
    const prevC = cum;
    const prevP = cumPv;
    const df = getDf(L, i + 1);
    const pv = c * df;
    cum += c;
    cumPv += pv;
    if (pb === 'Never' && cum >= 0 && c > 0) {
      pb = formatPaybackYears(i, -prevC / c);
    }
    if (dpb === 'Never' && cumPv >= 0 && pv > 0) {
      dpb = formatPaybackYears(i, -prevP / pv);
    }
    return { yr: i + 1, c, cum, df, pv, cumPv };
  });

  const nL = calcNpvTable(L);
  const nH = calcNpvTable(H);
  const irrInterp = nL - nH !== 0 ? L + (nL / (nL - nH)) * (H - L) : 0;

  // Accurate bisection across [-90%, +300%] (handles negative IRR cleanly!)
  const totalInflows = cfs.reduce((a, b) => a + b, 0);
  let exactIrr: number | null = null;
  if (totalInflows > 0 && safeT0 > 0) {
    let lo = -90;
    let hi = 300;
    if (calcNpvExact(lo) > 0 && calcNpvExact(hi) < 0) {
      for (let k = 0; k < 50; k++) {
        const mid = (lo + hi) / 2;
        if (calcNpvExact(mid) > 0) lo = mid;
        else hi = mid;
      }
      exactIrr = (lo + hi) / 2;
    }
  }
  const bracketed = (nL > 0 && nH < 0) || (nL < 0 && nH > 0);

  const profilePts: Array<[number, number]> = [];
  let minV = 0;
  let maxV = 0;
  for (let rt = 0; rt <= 30; rt += 2) {
    const v = calcNpvExact(rt);
    profilePts.push([rt, v]);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  const span = Math.max(1000, maxV - minV);
  const yZero = 112 - ((0 - minV) / span) * 88;
  const poly = profilePts
    .map(([rt, v]) => `${(32 + (rt / 30) * 340).toFixed(1)},${(112 - ((v - minV) / span) * 88).toFixed(1)}`)
    .join(' ');

  const isEven = cfs.every((c) => c === cfs[0]);
  const avgCf = totalInflows / 4;
  const reqAf = safeT0 / Math.max(1, avgCf);
  let bestAnnuityRate = 1;
  let bestAnnuityFactor = 0;
  let bestDiff = 999;
  for (let rt = 1; rt <= 20; rt++) {
    const af = Number(((1 - Math.pow(1 + rt / 100, -4)) / (rt / 100)).toFixed(3));
    if (Math.abs(af - reqAf) < bestDiff) {
      bestDiff = Math.abs(af - reqAf);
      bestAnnuityRate = rt;
      bestAnnuityFactor = af;
    }
  }
  const annuityBeyondPage3 = reqAf < Number(((1 - Math.pow(1.2, -4)) / 0.2).toFixed(3));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-amber-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          NPV = Σ[CF<sub>t</sub> × DF(r, t)] − T<sub>0</sub> &nbsp;|&nbsp; IRR ≈ L + [NPV<sub>L</sub> ÷ (NPV<sub>L</sub> − NPV<sub>H</sub>)] × (H − L)
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setT0(100000);
              setRateL(10);
              setRateH(15);
              setC1(30000);
              setC2(30000);
              setC3(30000);
              setC4(50000);
              setSubTab('schedule');
              onToast('Loaded Master DB InvApp Ex3 (Payback = 3.20 yrs; Discounted Payback = 3.79 yrs)');
            }}
            className="px-2.5 py-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            InvApp Ex3 (Payback)
          </button>
          <button
            type="button"
            onClick={() => {
              setT0(100000);
              setRateL(10);
              setRateH(20);
              setC1(35000);
              setC2(35000);
              setC3(35000);
              setC4(35000);
              setSubTab('annuity');
              onToast('Loaded Even Cash Flow Annuity Preset ($35k × 4 yrs → AF 2.857 → ≈15% IRR)');
            }}
            className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Even CF Preset
          </button>
          <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200">
            {(
              [
                ['schedule', 'DCF & Payback'],
                ['irr', 'IRR Curve'],
                ['annuity', 'Annuity IRR'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  subTab === id ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        <DualControl label="Initial Investment (T0)" unit="$" value={t0} min={20000} max={250000} step={5000} onChange={setT0} />
        <DualControl label="Cost of Capital (Rate L)" unit="%" value={rateL} min={1} max={25} step={1} hint={rateLOnTable ? 'Page 2 Table' : 'Formula'} onChange={setRateL} />
        <DualControl label="Year 1 Cash Flow" unit="$" value={c1} min={0} max={100000} step={2500} onChange={setC1} />
        <DualControl label="Year 2 Cash Flow" unit="$" value={c2} min={0} max={100000} step={2500} onChange={setC2} />
        <DualControl label="Year 3 Cash Flow" unit="$" value={c3} min={0} max={100000} step={2500} onChange={setC3} />
        <DualControl label="Year 4 Cash Flow" unit="$" value={c4} min={0} max={100000} step={2500} onChange={setC4} />
      </div>

      {subTab === 'irr' && (
        <div className="max-w-md">
          <DualControl label="Upper Trial Rate H" unit="%" value={rateH} min={2} max={35} step={1} hint={rateH <= 20 ? 'Page 2 Table' : 'Formula'} onChange={setRateH} />
        </div>
      )}

      {subTab === 'schedule' && (
        <div className="space-y-3 tabular-nums">
          <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
            <div
              className={`p-3 rounded-xl border font-bold ${
                cumPv >= 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              NPV @ {L}%: {fmtDec(cumPv)} ({cumPv >= 0 ? 'ACCEPT (NPV ≥ 0)' : 'REJECT (NPV < 0)'})
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800">
              Simple Payback: {pb}
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900">
              Discounted Payback: {dpb}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs border-collapse font-mono">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-sans">
                  <th className="py-2 px-3 text-left">Year</th>
                  <th className="py-2 px-3 text-right">Cash Flow</th>
                  <th className="py-2 px-3 text-right">Cumulative CF</th>
                  <th className="py-2 px-3 text-center">{rateLOnTable ? 'Page 2 DF' : 'Formula DF'}</th>
                  <th className="py-2 px-3 text-right">Present Value</th>
                  <th className="py-2 px-3 text-right">Cumulative PV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">Year 0</td>
                  <td className="py-2 px-3 text-right">−{fmtMoney(safeT0)}</td>
                  <td className="py-2 px-3 text-right">−{fmtMoney(safeT0)}</td>
                  <td className="py-2 px-3 text-center text-[#C8102E]">1.000</td>
                  <td className="py-2 px-3 text-right">−{fmtDec(safeT0)}</td>
                  <td className="py-2 px-3 text-right font-bold">−{fmtDec(safeT0)}</td>
                </tr>
                {scheduleRows.map((row) => (
                  <tr key={row.yr}>
                    <td className="py-2 px-3 font-sans font-semibold">Year {row.yr}</td>
                    <td className="py-2 px-3 text-right">{fmtMoney(row.c)}</td>
                    <td className="py-2 px-3 text-right">{fmtMoney(row.cum)}</td>
                    <td className="py-2 px-3 text-center text-[#C8102E]">{row.df.toFixed(3)}</td>
                    <td className="py-2 px-3 text-right">{fmtDec(row.pv)}</td>
                    <td className="py-2 px-3 text-right font-bold">{fmtDec(row.cumPv)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'irr' && (
        <div className="grid md:grid-cols-2 gap-4 items-center tabular-nums">
          <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
            <svg viewBox="0 0 400 135" className="w-full h-auto">
              <line x1="32" y1={yZero} x2="375" y2={yZero} stroke="#64748b" strokeDasharray="4 3" />
              <polyline points={poly} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
              <text x="36" y="16" fontSize="10" fontWeight="bold" fill="#e2e8f0">NPV Profile Curve (0%–30%)</text>
              <text x="322" y={Math.max(16, yZero - 4)} fontSize="9" fill="#94a3b8">NPV = $0</text>
            </svg>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
            <div className="font-display font-bold text-sm text-slate-900">
              IRR Linear Interpolation ({L}% vs {H}%)
            </div>
            <div className="font-mono text-slate-700">
              NPV @ {L}% = <strong>{fmtDec(nL)}</strong> &nbsp;|&nbsp; NPV @ {H}% = <strong>{fmtDec(nH)}</strong>
            </div>
            <div className="font-mono text-slate-900">
              Interpolated IRR = <strong className="text-[#C8102E] text-sm">{irrInterp.toFixed(2)}%</strong> &nbsp;|&nbsp; Exact IRR ={' '}
              <strong className="text-emerald-700">
                {exactIrr === null ? 'Undefined' : exactIrr < 0 ? `${exactIrr.toFixed(2)}% (Negative)` : `${exactIrr.toFixed(2)}%`}
              </strong>
            </div>
            <div
              className={`p-2.5 rounded-lg border flex items-start gap-2 ${
                bracketed
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {bracketed ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Properly bracketed (+NPV and −NPV). Denominator NPV_L − (−|NPV_H|) adds both magnitudes accurately.</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Both NPVs have the same sign (extrapolation is less accurate). Adjust Rate H so one NPV is positive and one is negative.</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'annuity' && (
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs tabular-nums">
          {!isEven && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
              Cash flows are uneven. The Annuity IRR Shortcut ONLY applies to equal annual cash flows — click Even CF Preset above to test.
            </div>
          )}
          <div className="font-display font-bold text-sm text-slate-900">
            Annuity IRR Shortcut (Average Annual Inflow: {fmtDec(avgCf)})
          </div>
          <div>
            1. Required 4-Year Annuity Factor = Investment ({fmtMoney(safeT0)}) ÷ Annual Inflow ({fmtDec(avgCf)}) ={' '}
            <strong className="font-mono text-[#C8102E]">{reqAf.toFixed(3)}</strong>
          </div>
          <div>
            2. Scan across <strong>n = 4</strong> on Official ACCA Page 3 Annuity Table (1%–20%) →{' '}
            {annuityBeyondPage3 ? (
              <strong className="font-mono text-amber-900">
                IRR &gt; 20% (exceeds Page 3 Table min AF 2.589; exact IRR ≈ {exactIrr ? `${exactIrr.toFixed(1)}%` : 'N/A'})
              </strong>
            ) : (
              <strong className="font-mono text-slate-900">
                closest table match is {bestAnnuityRate}% (AF = {bestAnnuityFactor.toFixed(3)})
              </strong>
            )}
          </div>
        </div>
      )}

      <SyllabusGuideBox
        examSheetStatus="MUST MEMORISE"
        ruleSummary="NPV is superior to IRR & Payback for maximising shareholder wealth (especially for mutually exclusive projects or non-conventional cash flows with sign changes after Year 0, which can cause multiple IRRs). Accept if NPV ≥ 0 or IRR > Cost of Capital. Exclude non-cash depreciation and sunk costs."
        trapCode="ERR_NPV_ZERO (Examiner Report 25/26 Ex. 1)"
        trapWarning="NPV = $0 does NOT mean the project makes zero profit! It means the project earns a return EXACTLY equal to the company's required cost of capital, so it is acceptable."
      />
    </div>
  );
}

/* ==================== LAB 07: FLEXIBLE VS FIXED BUDGET ==================== */
function Lab07FlexBudget({ onToast }: { onToast: (m: string) => void }) {
  const [bu, setBu] = useState(4000);
  const [au, setAu] = useState(4800);
  const [vc, setVc] = useState(18);
  const [fc, setFc] = useState(30000);
  const [ac, setAc] = useState(114000);

  const fixedVc = bu * vc;
  const flexVc = au * vc;
  const fixedBud = fixedVc + fc;
  const flexedBud = flexVc + fc;
  const volVar = fixedBud - flexedBud; // (bu - au) * vc -> Adverse if actual output > budget (more variable cost needed)
  const flexedVar = flexedBud - ac;
  const fixedVar = fixedBud - ac;

  const renderVar = (v: number) =>
    v >= 0 ? (
      <span className="font-mono font-bold text-emerald-700">{fmtMoney(v)} (F)</span>
    ) : (
      <span className="font-mono font-bold text-rose-700">{fmtMoney(Math.abs(v))} (A)</span>
    );

  return (
    <div className="space-y-4 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-amber-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          Flexed Budget = (Std Var Cost/u × Actual Activity) + Budgeted Fixed Cost (Never Flex Fixed Cost!)
        </div>
        <button
          type="button"
          onClick={() => {
            setBu(60);
            setAu(85);
            setVc(96);
            setFc(5520);
            setAc(13500);
            onToast('Loaded Specimen Q17 Flex Structure (60%→85% capacity, $96/1% + $5,520 fixed = $13,680)');
          }}
          className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
        >
          Specimen Q17 Preset
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        <DualControl label="Budgeted Output" unit="u" value={bu} min={50} max={10000} step={100} onChange={setBu} />
        <DualControl label="Actual Output" unit="u" value={au} min={50} max={10000} step={100} onChange={setAu} />
        <DualControl label="Std Variable Cost" unit="$/u" value={vc} min={5} max={150} step={1} onChange={setVc} />
        <DualControl label="Budgeted Fixed Cost" unit="$" value={fc} min={1000} max={80000} step={1000} onChange={setFc} />
        <DualControl label="Actual Total Cost" unit="$" value={ac} min={5000} max={250000} step={1000} onChange={setAc} />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <th className="py-2 px-3 text-left">Cost Line</th>
              <th className="py-2 px-3 text-right">Fixed ({bu.toLocaleString()}u)</th>
              <th className="py-2 px-3 text-right">Flexed ({au.toLocaleString()}u)</th>
              <th className="py-2 px-3 text-right">Actual</th>
              <th className="py-2 px-3 text-right">Flex Control Variance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-mono">
            <tr>
              <td className="py-2 px-3 font-sans">Variable Cost (${vc}/u)</td>
              <td className="py-2 px-3 text-right">{fmtMoney(fixedVc)}</td>
              <td className="py-2 px-3 text-right text-sky-700 font-semibold">{fmtMoney(flexVc)}</td>
              <td className="py-2 px-3 text-center text-slate-400">—</td>
              <td className="py-2 px-3 text-center text-slate-400">—</td>
            </tr>
            <tr>
              <td className="py-2 px-3 font-sans">Fixed Cost (Unflexed Lump Sum)</td>
              <td className="py-2 px-3 text-right">{fmtMoney(fc)}</td>
              <td className="py-2 px-3 text-right text-amber-700 font-semibold">{fmtMoney(fc)}</td>
              <td className="py-2 px-3 text-center text-slate-400">—</td>
              <td className="py-2 px-3 text-center text-slate-400">—</td>
            </tr>
            <tr className="bg-slate-50 font-bold">
              <td className="py-2 px-3 font-sans text-slate-900">Total Cost</td>
              <td className="py-2 px-3 text-right">{fmtMoney(fixedBud)}</td>
              <td className="py-2 px-3 text-right text-slate-900">{fmtMoney(flexedBud)}</td>
              <td className="py-2 px-3 text-right">{fmtMoney(ac)}</td>
              <td className="py-2 px-3 text-right">{renderVar(flexedVar)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
        <div>
          <strong>Variance Reconciliation:</strong> Misleading Fixed Budget Variance ({renderVar(fixedVar)}) ={' '}
          <strong>Volume Effect</strong> ({renderVar(volVar)}) + <strong>True Flexed Control Variance</strong> ({renderVar(flexedVar)}).
        </div>
        <div className="text-[11px] text-amber-900">
          Why flex? Producing {au.toLocaleString()}u instead of {bu.toLocaleString()}u naturally changes expected variable costs by{' '}
          <span className="font-mono font-bold">{fmtMoney(Math.abs(volVar))}</span> — only the Flexed Variance measures genuine cost control!
        </div>
      </div>

      <SyllabusGuideBox
        examSheetStatus="MUST MEMORISE"
        ruleSummary="A fixed budget is prepared at ONE planned activity level (useful for planning). A flexed budget adjusts variable costs (and the variable portion of semi-variable costs via High-Low) to ACTUAL output so control comparisons are like-for-like. Always start functional budgets with the Principal Budget Factor (usually sales)."
        trapCode="ERR_CASH_NONCASH (Cash Budgets)"
        trapWarning="When preparing Cash Budgets in Area D, include ONLY actual cash receipts and cash payments (adjusted for credit timing lags). STRICTLY strip out non-cash depreciation, provisions, and bad debts!"
      />
    </div>
  );
}

/* ==================== LAB 08: VARIANCE DETECTIVE ==================== */
function Lab08Variance({ onToast }: { onToast: (m: string) => void }) {
  const [mode, setMode] = useState<'labour' | 'mat'>('labour');
  // Labour inputs
  const [lu, setLu] = useState(1000);
  const [lsh, setLsh] = useState(2);
  const [lsr, setLsr] = useState(10);
  const [lhp, setLhp] = useState(2100);
  const [lid, setLid] = useState(150);
  const [lac, setLac] = useState(22050);
  // Material inputs (supports AQ Purchased != AQ Used per ACCA standard costing!)
  const [mu, setMu] = useState(5200);
  const [mskg, setMskg] = useState(2);
  const [msp, setMsp] = useState(6);
  const [maqp, setMaqp] = useState(10800);
  const [maqu, setMaqu] = useState(10800);
  const [mac, setMac] = useState(62640);

  const renderBadge = (v: number) =>
    v >= 0 ? (
      <span className="font-mono font-bold text-emerald-700">{fmtDec(v)} (F)</span>
    ) : (
      <span className="font-mono font-bold text-rose-700">{fmtDec(Math.abs(v))} (A)</span>
    );

  const effectiveIdle = Math.min(Math.max(0, lid), Math.max(0, lhp));
  const idleClamped = lid > lhp;
  const hw = Math.max(0, lhp - effectiveIdle);
  const stdH = lu * lsh;
  const lRate = lhp * lsr - lac;
  const lIdle = -effectiveIdle * lsr;
  const lEff = (stdH - hw) * lsr;
  const lTot = lRate + lIdle + lEff;

  const sq = mu * mskg;
  const mPrice = maqp * msp - mac;
  const mUsage = (sq - maqu) * msp;
  const stockDeltaStd = (maqp - maqu) * msp;
  const mTot = mPrice + mUsage;

  return (
    <div className="space-y-4 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-rose-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          {mode === 'labour'
            ? 'Rate = (SR−AR)×Hrs Paid  |  Idle = Idle×SR (Always A)  |  Eff = (Std Hrs−Hrs Worked)×SR'
            : 'Price = (SP−AP)×AQ Purchased  |  Usage = (SQ for Actual Output−AQ Used)×SP'}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {mode === 'labour' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setLu(8900);
                  setLsh(5);
                  setLsr(5);
                  setLhp(45400);
                  setLid(1300);
                  setLac(224515);
                  onToast('Loaded Master DB VarNotes Ex2 (Rate $2,485 F | Idle $6,500 A | Eff $2,000 F)');
                }}
                className="px-2.5 py-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                VarNotes Ex2
              </button>
              <button
                type="button"
                onClick={() => {
                  setLu(5500);
                  setLsh(3);
                  setLsr(10);
                  setLhp(14000);
                  setLid(0);
                  setLac(176000);
                  onToast('Loaded Kaplan Q347 Labour Preset (Rate $36k A | Eff $25k F)');
                }}
                className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Kaplan Q347
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMu(8900);
                setMskg(4);
                setMsp(4.5);
                setMaqp(35464);
                setMaqu(35464);
                setMac(163455);
                onToast('Loaded Master DB Material Preset (Price $3,867 A | Usage $612 F)');
              }}
              className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Master DB Material Ex
            </button>
          )}
          <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setMode('labour')}
              className={`px-3 py-1 rounded-md text-xs font-semibold ${
                mode === 'labour' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Labour
            </button>
            <button
              type="button"
              onClick={() => setMode('mat')}
              className={`px-3 py-1 rounded-md text-xs font-semibold ${
                mode === 'mat' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Material
            </button>
          </div>
        </div>
      </div>

      {mode === 'labour' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            <DualControl label="Actual Units Produced" unit="u" value={lu} min={200} max={12000} step={50} onChange={setLu} />
            <DualControl label="Std Hrs / Unit" unit="hrs" value={lsh} min={0.5} max={6} step={0.5} onChange={setLsh} />
            <DualControl label="Std Rate" unit="$/hr" value={lsr} min={4} max={35} step={1} onChange={setLsr} />
            <DualControl label="Hours Paid" unit="hrs" value={lhp} min={500} max={50000} step={100} onChange={setLhp} />
            <DualControl label="Idle Hours (Paid, Non-Productive)" unit="hrs" value={lid} min={0} max={3000} step={25} onChange={setLid} />
            <DualControl label="Actual Wages Paid" unit="$" value={lac} min={5000} max={260000} step={500} onChange={setLac} />
          </div>
          {idleClamped && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
              Idle hours ({lid.toLocaleString()}) cannot exceed Hours Paid ({lhp.toLocaleString()}) — capped at {effectiveIdle.toLocaleString()} hrs.
            </div>
          )}
          <div className="space-y-2 text-xs">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex justify-between gap-2">
              <span>Rate Variance (uses <strong>{lhp.toLocaleString()} Hrs Paid</strong> × ${lsr} vs {fmtMoney(lac)})</span>
              {renderBadge(lRate)}
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex justify-between gap-2">
              <span>Idle Time Variance ({effectiveIdle.toLocaleString()} Idle Hrs × ${lsr} — Always Adverse)</span>
              {renderBadge(lIdle)}
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex justify-between gap-2">
              <span>Efficiency Variance (Std {stdH.toLocaleString()}h vs <strong>{hw.toLocaleString()} Active Hrs Worked</strong> × ${lsr})</span>
              {renderBadge(lEff)}
            </div>
            <div className="p-3.5 rounded-lg bg-slate-900 text-white flex justify-between gap-2 font-bold">
              <span>Total Direct Labour Cost Variance (Rate + Idle + Efficiency)</span>
              <span className={lTot >= 0 ? 'text-emerald-400 font-mono' : 'text-rose-400 font-mono'}>
                {fmtDec(Math.abs(lTot))} ({lTot >= 0 ? 'F' : 'A'})
              </span>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            <DualControl label="Actual Units Produced" unit="u" value={mu} min={500} max={12000} step={100} onChange={setMu} />
            <DualControl label="Std kg / Unit" unit="kg" value={mskg} min={0.5} max={10} step={0.5} onChange={setMskg} />
            <DualControl label="Std Price" unit="$/kg" value={msp} min={1} max={30} step={0.5} onChange={setMsp} />
            <DualControl label="Actual kg Purchased" unit="kg" value={maqp} min={500} max={40000} step={100} hint="Used for Price Var" onChange={setMaqp} />
            <DualControl label="Actual kg Used in Prod." unit="kg" value={maqu} min={500} max={40000} step={100} hint="Used for Usage Var" onChange={setMaqu} />
            <DualControl label="Actual Spend on Purchases" unit="$" value={mac} min={5000} max={200000} step={500} onChange={setMac} />
          </div>
          <div className="space-y-2 text-xs">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex justify-between gap-2">
              <span>Material Price Variance (<strong>{maqp.toLocaleString()} kg Purchased</strong> × {fmtDec(msp)} vs {fmtMoney(mac)})</span>
              {renderBadge(mPrice)}
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex justify-between gap-2">
              <span>Material Usage Variance (Std {sq.toLocaleString()} kg vs <strong>{maqu.toLocaleString()} kg Used</strong> × {fmtDec(msp)})</span>
              {renderBadge(mUsage)}
            </div>
            <div className="p-3.5 rounded-lg bg-slate-900 text-white flex justify-between gap-2 font-bold">
              <span>Combined Material Price + Usage Variance</span>
              <span className={mTot >= 0 ? 'text-emerald-400 font-mono' : 'text-rose-400 font-mono'}>
                {fmtDec(Math.abs(mTot))} ({mTot >= 0 ? 'F' : 'A'})
              </span>
            </div>
            {maqp !== maqu && (
              <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-950 text-[11px]">
                <strong>Inventory Valuation at Standard Cost:</strong> Because Purchased ({maqp.toLocaleString()} kg) ≠ Used ({maqu.toLocaleString()} kg), raw material inventory changed by{' '}
                <strong className="font-mono">{(maqp - maqu).toLocaleString()} kg × {fmtDec(msp)} = {fmtDec(stockDeltaStd)}</strong>. Price variance is recognised immediately on purchase; Usage variance is recognised on production consumption.
              </div>
            )}
          </div>
        </>
      )}

      <SyllabusGuideBox
        examSheetStatus="MUST MEMORISE"
        ruleSummary="Labour Rate uses HOURS PAID; Labour Efficiency uses ACTIVE HOURS WORKED (Paid − Idle); Idle Time is ALWAYS Adverse. Material Usage is always valued at STANDARD price, and when inventory is valued at standard cost, Material Price is computed on QUANTITY PURCHASED (for timely control)."
        trapCode="ERR_VAR_RECON (Working Backwards in Operating Statements)"
        trapWarning="Never invert signs when working backwards from Actual Profit to Budgeted Profit: Budgeted Profit + Favourable − Adverse = Actual Profit  ⟹  Budgeted Profit = Actual Profit + Adverse − Favourable. Also remember variances are often interrelated (e.g., cheaper lower-grade material → Favourable Price but Adverse Usage)."
      />
    </div>
  );
}

/* ==================== LAB 09: DIVISIONAL ROI VS RESIDUAL INCOME ==================== */
function Lab09RoiRi({ onToast }: { onToast: (m: string) => void }) {
  const [p, setP] = useState(200000);
  const [ho, setHo] = useState(30000);
  const [a, setA] = useState(1000000);
  const [cPct, setCPct] = useState(12);
  const [np, setNp] = useState(32000);
  const [na, setNa] = useState(200000);

  const safeA = Math.max(1, a);
  const safeNa = Math.max(1, na);
  const c = cPct / 100;
  const curRoi = (p / safeA) * 100;
  const newRoi = ((p + np) / (safeA + safeNa)) * 100;
  const projRoi = (np / safeNa) * 100;
  const curRi = p - safeA * c;
  const newRi = p + np - (safeA + safeNa) * c;
  const projRi = np - safeNa * c;

  // Traceable Profit (after apportioned HO) — used to evaluate the DIVISION as an economic unit, NOT the manager!
  const traceableProfit = p - ho;
  const traceableRoi = (traceableProfit / safeA) * 100;

  const dysfunctionalReject = projRoi > cPct && newRoi < curRoi;
  const dysfunctionalAccept = projRoi < cPct && newRoi > curRoi;

  return (
    <div className="space-y-4 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs bg-slate-900 text-purple-200 px-3.5 py-2 rounded-lg flex-1 min-w-[240px]">
          ROI = (Controllable Profit ÷ Controllable Net Assets) × 100% &nbsp;|&nbsp; RI = Controllable Profit − (Controllable Assets × Cost of Capital)
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setP(60000);
              setHo(25000);
              setA(420000);
              setCPct(10);
              setNp(5500);
              setNa(50000);
              onToast('Loaded Mock S20 Q38 (LRC): ROI falls 14.29%→13.94%, RI rises $18,000→$18,500');
            }}
            className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Mock S20 Q38 (LRC)
          </button>
          <button
            type="button"
            onClick={() => {
              setP(82000);
              setHo(0);
              setA(750000);
              setCPct(10);
              setNp(16000);
              setNa(200000);
              onToast('Loaded Examiner Report 25/26 Ex. 3 (RI = $82k − $750k×10% = $7,000)');
            }}
            className="px-2.5 py-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            ER 25/26 Ex. 3
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        <DualControl label="Controllable Profit (Before HO)" unit="$" value={p} min={20000} max={500000} step={5000} onChange={setP} />
        <DualControl label="Apportioned Head Office Costs" unit="$" value={ho} min={0} max={100000} step={5000} hint="Excl. for manager" onChange={setHo} />
        <DualControl label="Controllable Divisional Assets" unit="$" value={a} min={100000} max={2500000} step={25000} onChange={setA} />
        <DualControl label="Notional Cost of Capital" unit="%" value={cPct} min={4} max={25} step={1} onChange={setCPct} />
        <DualControl label="New Project Controllable Profit" unit="$" value={np} min={2000} max={100000} step={1000} onChange={setNp} />
        <DualControl label="New Project Asset Outlay" unit="$" value={na} min={20000} max={600000} step={10000} onChange={setNa} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <div className="text-xs font-medium text-slate-600">Manager Controllable ROI</div>
          <div className="font-mono text-base sm:text-lg font-bold tracking-tight text-slate-900 tabular-nums">
            {curRoi.toFixed(2)}% <span className="text-slate-400 font-normal mx-0.5">→</span>{' '}
            <span className={newRoi < curRoi ? 'text-rose-700' : 'text-emerald-700'}>
              {newRoi.toFixed(2)}%
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            Traceable Div. ROI (after {fmtMoney(ho)} HO): <strong className="font-mono text-slate-700">{traceableRoi.toFixed(2)}%</strong>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <div className="text-xs font-medium text-slate-600">Residual Income (RI)</div>
          <div className="font-mono text-base sm:text-lg font-bold tracking-tight text-slate-900 tabular-nums">
            {fmtMoney(curRi)} <span className="text-slate-400 font-normal mx-0.5">→</span>{' '}
            <span className={newRi > curRi ? 'text-emerald-700' : newRi < curRi ? 'text-rose-700' : 'text-slate-700'}>
              {fmtMoney(newRi)}
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            Notional Interest Charge: <strong className="font-mono text-slate-700">{fmtMoney(safeA * c)}</strong>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <div className="text-xs font-medium text-slate-600">New Project Standalone</div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-base sm:text-lg font-bold tracking-tight text-slate-900 tabular-nums">
            <span>ROI {projRoi.toFixed(2)}%</span>
            <span className="text-slate-300 font-normal">|</span>
            <span className={projRi >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
              RI {projRi >= 0 ? '+' : ''}{fmtMoney(projRi)}
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            Company decision: <strong className={projRi >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{projRi >= 0 ? 'ACCEPT (Beats CoC)' : 'REJECT (Below CoC)'}</strong>
          </div>
        </div>
      </div>

      <div
        className={`p-3.5 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
          dysfunctionalReject || dysfunctionalAccept
            ? 'bg-rose-50 border-rose-200 text-rose-900'
            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}
      >
        {dysfunctionalReject ? (
          <>
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
            <span>
              Dysfunctional Rejection (ROI Trap): Project earns {projRoi.toFixed(2)}% (&gt; {cPct}% Cost of Capital) and adds +{fmtMoney(projRi)} RI, yet an ROI-measured manager REJECTS it because divisional ROI dips from {curRoi.toFixed(2)}% to {newRoi.toFixed(2)}%.
            </span>
          </>
        ) : dysfunctionalAccept ? (
          <>
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
            <span>
              Dysfunctional Acceptance (Low-ROI Trap): Project earns only {projRoi.toFixed(2)}% (&lt; {cPct}% Cost of Capital) and destroys {fmtMoney(Math.abs(projRi))} of RI, yet a struggling manager ACCEPTS it because divisional ROI rises from {curRoi.toFixed(2)}% to {newRoi.toFixed(2)}%!
            </span>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>
              Goal Congruence Aligned: Project ROI ({projRoi.toFixed(2)}%) vs Cost of Capital ({cPct}%) — both ROI and RI reach the same investment decision.
            </span>
          </>
        )}
      </div>

      <SyllabusGuideBox
        examSheetStatus="MUST MEMORISE"
        ruleSummary="Judge a divisional MANAGER on Controllable Profit (before apportioned Head Office costs); judge the DIVISION as an entity on Traceable Profit. RI is an absolute $ figure that promotes goal congruence, though unlike ROI (%) it cannot directly compare divisions of different sizes."
        trapCode="ERR_RI_DEPR_RATE (Examiner Report 25/26 Ex. 3)"
        trapWarning="Depreciation on controllable divisional assets is ALREADY properly deducted in controllable profit — NEVER add it back, and NEVER use the asset depreciation rate (e.g. 12%) as the notional cost of capital (e.g. 10%)!"
      />
    </div>
  );
}

/* ==================== MAIN SANDBOX WORKBENCH ==================== */
export function SandboxView({ onToast }: { onToast: (msg: string) => void }) {
  const [areaFilter, setAreaFilter] = useState<LabAreaGroup>('ALL');
  const [viewMode, setViewMode] = useState<'focus' | 'grid'>('focus');
  const [activeLab, setActiveLab] = useState<LabId>('sb1');
  const [resetKey, setResetKey] = useState(0);

  const visibleLabs = LABS.filter((l) => areaFilter === 'ALL' || l.area === areaFilter);
  const currentLabMeta = visibleLabs.find((l) => l.id === activeLab) || visibleLabs[0] || LABS[0];

  const renderLabBody = (id: LabId) => {
    switch (id) {
      case 'sb1': return <Lab01HighLow key={`sb1-${resetKey}`} onToast={onToast} />;
      case 'sb2': return <Lab02NormalDist key={`sb2-${resetKey}`} onToast={onToast} />;
      case 'sb3': return <Lab03EoqEbq key={`sb3-${resetKey}`} onToast={onToast} />;
      case 'sb4': return <Lab04AcMcOar key={`sb4-${resetKey}`} onToast={onToast} />;
      case 'sb5': return <Lab05TvmEar key={`sb5-${resetKey}`} />;
      case 'sb6': return <Lab06DcfIrr key={`sb6-${resetKey}`} onToast={onToast} />;
      case 'sb7': return <Lab07FlexBudget key={`sb7-${resetKey}`} onToast={onToast} />;
      case 'sb8': return <Lab08Variance key={`sb8-${resetKey}`} onToast={onToast} />;
      case 'sb9': return <Lab09RoiRi key={`sb9-${resetKey}`} onToast={onToast} />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Interactive ACCA MA Sandbox Lab
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            9 dual-control simulators verified against the official ACCA MA (F2) syllabus, Master Knowledge Base presets, and Page 2–4 tables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70">
            {(
              [
                ['ALL', 'All 9 Labs'],
                ['AB', 'Area A & B'],
                ['C', 'Area C'],
                ['D', 'Area D'],
                ['E', 'Area E'],
                ['F', 'Area F'],
              ] as const
            ).map(([code, lbl]) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setAreaFilter(code);
                  const firstMatch = LABS.find((l) => code === 'ALL' || l.area === code);
                  if (firstMatch) setActiveLab(firstMatch.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  areaFilter === code
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('focus')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'focus' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
              title="Focused Workbench View"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Workbench
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
              title="All Labs Overview"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              All
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'focus' ? (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Lab Picker Rail */}
          <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-2 space-y-1">
            {visibleLabs.map((lab) => {
              const selected = lab.id === currentLabMeta.id;
              return (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => setActiveLab(lab.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center gap-2.5 ${
                    selected
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-bold ${
                      selected ? 'text-[#FB7185]' : 'text-slate-400'
                    }`}
                  >
                    {lab.num}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{lab.shortTitle}</div>
                    <div
                      className={`text-[11px] truncate ${
                        selected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {lab.areaLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Workbench Stage */}
          <div className="lg:col-span-9 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <div className="text-xs text-slate-500">
                  Lab {currentLabMeta.num} · {currentLabMeta.areaLabel}
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {currentLabMeta.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResetKey((k) => k + 1);
                  onToast('Lab parameters reset to defaults');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-400 text-xs font-semibold text-slate-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
            {renderLabBody(currentLabMeta.id)}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleLabs.map((lab) => (
            <div key={lab.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                <h3 className="font-display font-bold text-base text-slate-900">
                  {lab.num}. {lab.title}
                </h3>
                <span className="text-xs text-slate-500 whitespace-nowrap">{lab.areaLabel}</span>
              </div>
              {renderLabBody(lab.id)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
