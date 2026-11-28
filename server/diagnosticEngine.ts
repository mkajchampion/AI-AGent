import { getKnowledgeDb } from './knowledgeDb.ts';
import type { QuizQuestion, SyllabusArea } from '../src/types/acca.ts';

export interface DiagnosticQuestionItem extends QuizQuestion {
  id: string;
  templateId: string;
  area: SyllabusArea;
  ref: string;
  marks: number;
  type: 'single' | 'multi';
  source: 'parametric' | 'sqlite_bank' | 'acca_conceptual';
}

export interface DiagnosticGenerateRequest {
  userKey: string;
  studentName?: string;
  attempt?: number;
  excludeIds?: string[];
}

export interface DiagnosticGenerateResponse {
  setCode: string;
  attempt: number;
  generatedFor: string;
  generatedAtIso: string;
  uniqueSeedHash: string;
  questions: DiagnosticQuestionItem[];
}

const SYLLABUS_AREAS: SyllabusArea[] = ['A', 'B', 'C', 'D', 'E', 'F'];

// ─── Seeded Deterministic PRNG (FNV-1a + Mulberry32) ──────────────────────────
function fnv1a32(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function fmtMoney(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(Math.round(n));
  return `${neg ? '−' : ''}$${abs.toLocaleString('en-US')}`;
}

function fmtMoney2(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  return `${neg ? '−' : ''}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function fmtNum(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

function fmtPct2(n: number): string {
  return `${n.toFixed(2)}%`;
}

function buildShuffledSingleOptions(
  correct: string,
  distractors: string[],
  rng: () => number,
  extraCandidates: string[] = []
): { opts: string[]; ans: number[] } {
  const unique: string[] = [correct];
  for (const d of [...distractors, ...extraCandidates]) {
    if (d && !unique.includes(d)) {
      unique.push(d);
    }
    if (unique.length === 4) break;
  }
  const tagged = unique.map((text, idx) => ({ text, isCorrect: idx === 0 }));
  const shuffled = shuffleWithRng(tagged, rng);
  const correctIdx = shuffled.findIndex((item) => item.isCorrect);
  return {
    opts: shuffled.map((item) => item.text),
    ans: [correctIdx],
  };
}

function shuffleConceptualQuestion(
  item: Omit<DiagnosticQuestionItem, 'id'>,
  id: string,
  rng: () => number
): DiagnosticQuestionItem {
  const hasPositionalText = item.opts.some((o) =>
    /\b(all of the above|none of the above|both a and b|neither a nor b)\b/i.test(o)
  );
  if (hasPositionalText) {
    return { ...item, id };
  }
  const tagged = item.opts.map((text, idx) => ({
    text,
    isCorrect: item.ans.includes(idx),
  }));
  const shuffled = shuffleWithRng(tagged, rng);
  const remappedAns: number[] = [];
  shuffled.forEach((entry, idx) => {
    if (entry.isCorrect) remappedAns.push(idx);
  });
  return {
    ...item,
    id,
    opts: shuffled.map((entry) => entry.text),
    ans: remappedAns,
  };
}

const COMPANY_NAMES = [
  'Kestrel Manufacturing Co',
  'Vanguard Precision Ltd',
  'Meridian Components plc',
  'Solstice Engineering Co',
  'Alderney Products Ltd',
  'Northstar Fabrication Co',
  'Bramwell Industries Ltd',
  'Crestline Dynamics plc',
  'Harbourview Textiles Co',
  'Redwood Plastics Ltd',
  'Caledonia Systems plc',
  'Oakridge Assemblies Co',
  'Pennine Tools Ltd',
  'Marlow Electronics Co',
  'Veridian Packaging plc',
  'Thamescraft Goods Ltd',
] as const;

// Official ACCA MA Page 4 Normal Distribution Table exact values: Area(0 to Z)
const ACCA_Z_TABLE: ReadonlyArray<{ z: number; area: number }> = [
  { z: 0.5, area: 0.1915 },
  { z: 0.75, area: 0.2734 },
  { z: 1.0, area: 0.3413 },
  { z: 1.25, area: 0.3944 },
  { z: 1.5, area: 0.4332 },
  { z: 1.75, area: 0.4599 },
  { z: 2.0, area: 0.4772 },
];

type ParametricGenerator = {
  templateId: string;
  area: SyllabusArea;
  generate: (rng: () => number, uidSuffix: string) => DiagnosticQuestionItem;
};

// ─── 20 Mathematically Verified Parametric ACCA MA Calculation Generators ─────
const PARAMETRIC_GENERATORS: ParametricGenerator[] = [
  // ======================== AREA A ========================
  {
    templateId: 'param_A_prime_cost',
    area: 'A',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const dm = pick([36000, 42000, 48000, 54000, 62000, 75000], rng);
      const dl = pick([24000, 28000, 32000, 38000, 44000], rng);
      const royalty = pick([3000, 4500, 6000, 7500, 9000], rng);
      const factorySup = pick([11000, 14000, 16000, 18500, 22000], rng);
      const sellingAdmin = pick([9500, 12500, 15000, 19000], rng);

      const primeCost = dm + dl + royalty;
      const dNoRoyalty = dm + dl;
      const dProdCost = primeCost + factorySup;
      const dAllCosts = dProdCost + sellingAdmin;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtMoney(primeCost),
        [fmtMoney(dNoRoyalty), fmtMoney(dProdCost), fmtMoney(dAllCosts)],
        rng
      );

      return {
        id: `param_A_prime_cost_${uidSuffix}`,
        templateId: 'param_A_prime_cost',
        area: 'A',
        ref: 'Area A · Cost Classification (Prime Cost)',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} incurred the following costs last month: Direct materials ${fmtMoney(dm)}, Direct labour ${fmtMoney(dl)}, Production royalty paid per unit ${fmtMoney(royalty)}, Factory supervisor salaries ${fmtMoney(factorySup)}, and Selling & administration costs ${fmtMoney(sellingAdmin)}. What was the PRIME COST for the month?`,
        opts,
        ans,
        exp: `Prime Cost = Direct Materials (${fmtMoney(dm)}) + Direct Labour (${fmtMoney(dl)}) + Direct Expenses/Royalty (${fmtMoney(royalty)}) = ${fmtMoney(primeCost)}. Factory supervisor salaries (${fmtMoney(factorySup)}) are indirect production overhead, and selling & administration (${fmtMoney(sellingAdmin)}) are non-production overheads — both are excluded from Prime Cost.`,
        trap: 'Never omit direct expenses (such as unit royalties or special patent fees) from Prime Cost, and never include factory supervisor salaries (which are production overhead).',
      };
    },
  },
  {
    templateId: 'param_A_production_cost',
    area: 'A',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const dm = pick([40000, 52000, 64000, 72000], rng);
      const dl = pick([26000, 34000, 41000, 48000], rng);
      const facOh = pick([18000, 22000, 27000, 31000], rng);
      const distOh = pick([8000, 11000, 14000, 16500], rng);
      const adminOh = pick([10000, 13000, 15500, 19000], rng);

      const prodCost = dm + dl + facOh;
      const dPrime = dm + dl;
      const dWithDist = prodCost + distOh;
      const dTotalAll = prodCost + distOh + adminOh;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtMoney(prodCost),
        [fmtMoney(dPrime), fmtMoney(dWithDist), fmtMoney(dTotalAll)],
        rng
      );

      return {
        id: `param_A_production_cost_${uidSuffix}`,
        templateId: 'param_A_production_cost',
        area: 'A',
        ref: 'Area A · Production vs Non-Production Cost',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} recorded: Direct materials ${fmtMoney(dm)}, Direct wages ${fmtMoney(dl)}, Factory rent & power ${fmtMoney(facOh)}, Delivery van costs ${fmtMoney(distOh)}, and Head office admin ${fmtMoney(adminOh)}. What is the TOTAL PRODUCTION COST?`,
        opts,
        ans,
        exp: `Total Production Cost = Direct Materials (${fmtMoney(dm)}) + Direct Wages (${fmtMoney(dl)}) + Production Overhead (${fmtMoney(facOh)}) = ${fmtMoney(prodCost)}. Delivery van costs and head office admin are non-production (period) costs.`,
        trap: 'Non-production costs (distribution, selling, and administration) are never included in Total Production Cost or inventory valuation.',
      };
    },
  },
  {
    templateId: 'param_A_cost_behaviour_unit',
    area: 'A',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const fixed = pick([24000, 30000, 36000, 42000, 48000], rng);
      const vcPerUnit = pick([6, 8, 9, 12, 15], rng);
      const q1 = pick([2000, 3000, 4000], rng);
      const q2 = q1 * 2;

      const totalAtQ1 = fixed + vcPerUnit * q1;
      const totalAtQ2 = fixed + vcPerUnit * q2;
      const unitCostAtQ2 = totalAtQ2 / q2; // exact: fixed/q2 + vcPerUnit
      const unitCostAtQ1 = totalAtQ1 / q1;

      const dWrongLinear = unitCostAtQ1; // assuming total unit cost stays constant!
      const dVcOnly = vcPerUnit;
      const dFixedHalfTrap = fixed / q1 + vcPerUnit / 2;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtMoney2(unitCostAtQ2),
        [fmtMoney2(dWrongLinear), fmtMoney2(dVcOnly), fmtMoney2(dFixedHalfTrap)],
        rng,
        [fmtMoney2(unitCostAtQ2 + 1.5), fmtMoney2(unitCostAtQ2 + 3.0), fmtMoney2(fixed / q2)]
      );

      return {
        id: `param_A_cost_behaviour_unit_${uidSuffix}`,
        templateId: 'param_A_cost_behaviour_unit',
        area: 'A',
        ref: 'Area A · Cost Behaviour (Unit Cost Dilution)',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} has monthly fixed production costs of ${fmtMoney(fixed)} and variable costs of ${fmtMoney2(vcPerUnit)} per unit. At ${fmtNum(q1)} units, total cost is ${fmtMoney(totalAtQ1)} (${fmtMoney2(unitCostAtQ1)}/unit). Within the relevant range, what is the total cost PER UNIT when output doubles to ${fmtNum(q2)} units?`,
        opts,
        ans,
        exp: `At ${fmtNum(q2)} units: Total Fixed Cost stays ${fmtMoney(fixed)} → Fixed cost per unit = ${fmtMoney(fixed)} ÷ ${fmtNum(q2)} = ${fmtMoney2(fixed / q2)}. Variable cost per unit remains ${fmtMoney2(vcPerUnit)}. Total cost per unit = ${fmtMoney2(fixed / q2)} + ${fmtMoney2(vcPerUnit)} = ${fmtMoney2(unitCostAtQ2)}.`,
        trap: 'When output doubles within the relevant range, fixed cost PER UNIT halves while variable cost per unit remains constant — total unit cost falls, it does not stay constant!',
      };
    },
  },

  // ======================== AREA B ========================
  {
    templateId: 'param_B_high_low',
    area: 'B',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const vc = pick([4, 5, 6, 7, 8, 9, 12], rng);
      const fc = pick([12000, 15000, 18000, 22000, 25000, 30000], rng);
      const lowQ = pick([1500, 2000, 2500, 3000], rng);
      const span = pick([2000, 2500, 3000, 4000], rng);
      const highQ = lowQ + span;
      const mid1Q = lowQ + Math.round(span * 0.35);
      const mid2Q = lowQ + Math.round(span * 0.7);
      const targetQ = lowQ + Math.round(span * 0.5) + pick([500, 1000], rng);

      const lowC = fc + vc * lowQ;
      const highC = fc + vc * highQ;
      const mid1C = fc + vc * mid1Q + pick([400, 600, -300], rng);
      const mid2C = fc + vc * mid2Q + pick([-500, 350, 700], rng);

      const targetTotal = fc + vc * targetQ;
      const dVarOnly = vc * targetQ;
      const dProportionalFromHigh = Math.round((highC / highQ) * targetQ);
      const dWrongFc = fc + vc * (targetQ + 500);

      const { opts, ans } = buildShuffledSingleOptions(
        fmtMoney(targetTotal),
        [fmtMoney(dVarOnly), fmtMoney(dProportionalFromHigh), fmtMoney(dWrongFc)],
        rng,
        [fmtMoney(targetTotal + fc / 2), fmtMoney(targetTotal - vc * 250), fmtMoney(highC)]
      );

      return {
        id: `param_B_high_low_${uidSuffix}`,
        templateId: 'param_B_high_low',
        area: 'B',
        ref: 'Area B · High-Low Cost Estimation',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} recorded four months of output and total semi-variable cost: Jan (${fmtNum(mid1Q)} units, ${fmtMoney(mid1C)}), Feb (${fmtNum(highQ)} units, ${fmtMoney(highC)}), Mar (${fmtNum(lowQ)} units, ${fmtMoney(lowC)}), Apr (${fmtNum(mid2Q)} units, ${fmtMoney(mid2C)}). Using the High-Low method, what is the estimated total cost for ${fmtNum(targetQ)} units?`,
        opts,
        ans,
        exp: `Step 1: Select highest activity (${fmtNum(highQ)} units, ${fmtMoney(highC)}) and lowest activity (${fmtNum(lowQ)} units, ${fmtMoney(lowC)}). Step 2: Variable cost per unit = (${fmtMoney(highC)} − ${fmtMoney(lowC)}) ÷ (${fmtNum(highQ)} − ${fmtNum(lowQ)}) = ${fmtMoney(highC - lowC)} ÷ ${fmtNum(span)} = ${fmtMoney2(vc)}/unit. Step 3: Fixed cost = ${fmtMoney(highC)} − (${fmtNum(highQ)} × ${fmtMoney2(vc)}) = ${fmtMoney(fc)}. Step 4: Total cost at ${fmtNum(targetQ)} units = ${fmtMoney(fc)} + (${fmtNum(targetQ)} × ${fmtMoney2(vc)}) = ${fmtMoney(targetTotal)}.`,
        trap: 'Always pick the highest and lowest ACTIVITY levels (units), separate variable and fixed elements, and never scale total cost proportionally!',
      };
    },
  },
  {
    templateId: 'param_B_normal_dist',
    area: 'B',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const mu = pick([100, 120, 150, 200, 250, 300], rng);
      const sigma = pick([4, 8, 12, 16, 20], rng);
      const variance = sigma * sigma;
      const zEntry = pick(ACCA_Z_TABLE, rng);
      const x = mu + zEntry.z * sigma; // exact integer because sigma is divisible by 4 and z is a multiple of 0.25!
      const rightTailPct = (0.5 - zEntry.area) * 100;
      const tableOnlyPct = zEntry.area * 100;
      const leftTailPct = (0.5 + zEntry.area) * 100;
      const wrongSub1Pct = (1 - zEntry.area) * 100;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtPct2(rightTailPct),
        [fmtPct2(tableOnlyPct), fmtPct2(leftTailPct), fmtPct2(wrongSub1Pct)],
        rng
      );

      return {
        id: `param_B_normal_dist_${uidSuffix}`,
        templateId: 'param_B_normal_dist',
        area: 'B',
        ref: 'Area B · Normal Distribution (Variance Trap)',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `Daily demand at ${co} is normally distributed with a mean (μ) of ${fmtNum(mu)} units and a VARIANCE (σ²) of ${fmtNum(variance)}. Given ACCA Page 4 Normal Table Area(0 to ${zEntry.z.toFixed(2)}) = ${zEntry.area.toFixed(4)}, what is the probability that demand EXCEEDS ${fmtNum(x)} units?`,
        opts,
        ans,
        exp: `Step 1: Convert Variance to Standard Deviation: σ = √${fmtNum(variance)} = ${sigma}. Step 2: Z = (x − μ) ÷ σ = (${fmtNum(x)} − ${fmtNum(mu)}) ÷ ${sigma} = ${zEntry.z.toFixed(2)}. Step 3: ACCA Page 4 gives the area between the mean and Z = ${zEntry.area.toFixed(4)}. Right-tail P(X > ${fmtNum(x)}) = 0.5000 − ${zEntry.area.toFixed(4)} = ${(0.5 - zEntry.area).toFixed(4)} = ${fmtPct2(rightTailPct)}.`,
        trap: 'Two classic ACCA traps in one: (1) Take √Variance to get σ before computing Z, and (2) Subtract the Page 4 table value from 0.5000 for the upper tail!',
      };
    },
  },
  {
    templateId: 'param_B_corr_r2',
    area: 'B',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const rChoice = pick([-0.8, -0.7, -0.6, -0.85, -0.9, 0.75, 0.8, 0.6], rng);
      const r2Pct = Number((rChoice * rChoice * 100).toFixed(2));
      const unexplainedPct = Number((100 - r2Pct).toFixed(2));
      const absRPct = Number((Math.abs(rChoice) * 100).toFixed(2));
      const doubleTrapPct = Number(
        (rChoice < 0 ? Math.abs(rChoice) * 50 : Math.min(99, r2Pct + 12)).toFixed(2)
      );

      const fmtCleanPct = (v: number) => (Number.isInteger(v) ? `${v}%` : `${v.toFixed(2)}%`);
      const signStr = rChoice < 0 ? `−${Math.abs(rChoice).toFixed(2)}` : `+${rChoice.toFixed(2)}`;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtCleanPct(r2Pct),
        [fmtCleanPct(absRPct), fmtCleanPct(unexplainedPct), fmtCleanPct(doubleTrapPct)],
        rng,
        [fmtCleanPct(Number((r2Pct + 8).toFixed(2))), fmtCleanPct(Number(Math.max(4, r2Pct - 10).toFixed(2)))]
      );

      return {
        id: `param_B_corr_r2_${uidSuffix}`,
        templateId: 'param_B_corr_r2',
        area: 'B',
        ref: 'Area B · Coefficient of Determination (r²)',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} calculated the correlation coefficient (r) between unit selling price and monthly sales volume as ${signStr}. What percentage of the variation in monthly sales volume is explained by changes in selling price?`,
        opts,
        ans,
        exp: `Coefficient of Determination r² = (${signStr})² = ${(rChoice * rChoice).toFixed(4)} = ${fmtCleanPct(r2Pct)}. Squaring a negative correlation always produces a positive percentage explained (${fmtCleanPct(unexplainedPct)} is due to other factors).`,
        trap: 'Never use |r| directly as the percentage explained — you must SQUARE r to get r², and r² is ALWAYS positive even when r is negative.',
      };
    },
  },
  {
    templateId: 'param_B_time_series',
    area: 'B',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const baseT = pick([4000, 5000, 6200, 7500, 8000], rng);
      const slope = pick([150, 200, 250, 300, 400], rng);
      const targetPeriod = pick([5, 6, 7, 8], rng);
      const seasonal = pick([-450, -320, -280, -600, 380, 520], rng);

      const trendAtTarget = baseT + slope * targetPeriod;
      const forecast = trendAtTarget + seasonal;
      const dWrongSign = trendAtTarget - seasonal;
      const dTrendOnly = trendAtTarget;
      const dOffByOnePeriod = baseT + slope * (targetPeriod - 1) + seasonal;

      const sLabel = seasonal < 0 ? `−${fmtNum(Math.abs(seasonal))} units` : `+${fmtNum(seasonal)} units`;
      const { opts, ans } = buildShuffledSingleOptions(
        `${fmtNum(forecast)} units`,
        [`${fmtNum(dWrongSign)} units`, `${fmtNum(dTrendOnly)} units`, `${fmtNum(dOffByOnePeriod)} units`],
        rng
      );

      return {
        id: `param_B_time_series_${uidSuffix}`,
        templateId: 'param_B_time_series',
        area: 'B',
        ref: 'Area B · Time Series Additive Forecast',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} forecasts quarterly demand using the additive time-series model Y = T + S, where the trend equation is T = ${fmtNum(baseT)} + ${fmtNum(slope)}t. For quarter t = ${targetPeriod}, the seasonal variation S is ${sLabel}. What is the forecast demand for quarter t = ${targetPeriod}?`,
        opts,
        ans,
        exp: `Step 1: Trend T at t = ${targetPeriod} is ${fmtNum(baseT)} + (${fmtNum(slope)} × ${targetPeriod}) = ${fmtNum(trendAtTarget)} units. Step 2: Additive forecast Y = T + S = ${fmtNum(trendAtTarget)} + (${seasonal < 0 ? '−' : '+'}${fmtNum(Math.abs(seasonal))}) = ${fmtNum(forecast)} units.`,
        trap: 'Respect the sign of seasonal variation S: adding a negative seasonal variation reduces the forecast below the trend line.',
      };
    },
  },

  // ======================== AREA C ========================
  {
    templateId: 'param_C_ac_vs_mc',
    area: 'C',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const mcProfit = pick([42000, 55000, 68000, 74000, 86000], rng);
      const foar = pick([5, 6, 8, 10, 12], rng);
      const invIncreases = rng() >= 0.5;
      const openInv = pick([600, 800, 1000, 1200], rng);
      const deltaUnits = pick([300, 400, 500, 700], rng);
      const closeInv = invIncreases ? openInv + deltaUnits : Math.max(100, openInv - deltaUnits);
      const changeUnits = closeInv - openInv;
      const diffProfit = changeUnits * foar;
      const acProfit = mcProfit + diffProfit;

      const dReversedSign = mcProfit - diffProfit;
      const dCloseOnly = mcProfit + closeInv * foar;
      const dOpenOnly = mcProfit - openInv * foar;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtMoney(acProfit),
        [fmtMoney(dReversedSign), fmtMoney(dCloseOnly), fmtMoney(dOpenOnly)],
        rng,
        [fmtMoney(mcProfit), fmtMoney(acProfit + foar * 200), fmtMoney(acProfit - foar * 200)]
      );

      return {
        id: `param_C_ac_vs_mc_${uidSuffix}`,
        templateId: 'param_C_ac_vs_mc',
        area: 'C',
        ref: 'Area C · Absorption vs Marginal Profit Reconciliation',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} reported a Marginal Costing profit of ${fmtMoney(mcProfit)} last month. Opening inventory was ${fmtNum(openInv)} units and closing inventory was ${fmtNum(closeInv)} units. Fixed production overhead is absorbed at ${fmtMoney2(foar)} per unit. What is the Absorption Costing profit?`,
        opts,
        ans,
        exp: `Inventory ${changeUnits > 0 ? 'increased' : 'decreased'} by ${fmtNum(Math.abs(changeUnits))} units (${fmtNum(closeInv)} − ${fmtNum(openInv)} = ${changeUnits > 0 ? '+' : '−'}${fmtNum(Math.abs(changeUnits))}). Profit difference = ${changeUnits > 0 ? '+' : '−'}${fmtNum(Math.abs(changeUnits))} × ${fmtMoney2(foar)} = ${diffProfit >= 0 ? '+' : '−'}${fmtMoney(Math.abs(diffProfit))}. Absorption Costing Profit = ${fmtMoney(mcProfit)} ${diffProfit >= 0 ? '+' : '−'} ${fmtMoney(Math.abs(diffProfit))} = ${fmtMoney(acProfit)}.`,
        trap: 'Remember the golden rule: when Closing Inventory > Opening Inventory, Absorption profit is HIGHER; when Closing Inventory < Opening Inventory, Absorption profit is LOWER.',
      };
    },
  },
  {
    templateId: 'param_C_job_markup',
    area: 'C',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const oar = pick([5, 6, 8, 10, 12], rng);
      const budHrs = pick([40000, 50000, 60000, 80000], rng);
      const budOh = oar * budHrs;
      const jobHrs = pick([120, 140, 150, 160, 180, 200], rng);
      const absorbedOh = jobHrs * oar;
      // Pick prime cost so total cost is divisible by 20 (gives clean integer for 20% or 25% mark-up OR margin!)
      const totalCostTarget = pick([6400, 7200, 8000, 9600, 11200, 12000], rng);
      const primeCost = totalCostTarget - absorbedOh;
      const useMargin = rng() >= 0.5;
      const pct = pick([20, 25], rng);

      const sellingPrice = useMargin
        ? Math.round(totalCostTarget / (1 - pct / 100))
        : Math.round(totalCostTarget * (1 + pct / 100));

      const dWrongMethod = useMargin
        ? Math.round(totalCostTarget * (1 + pct / 100))
        : Math.round(totalCostTarget / (1 - pct / 100));
      const dTotalCostOnly = totalCostTarget;
      const dPrimeMarkupOnly = useMargin
        ? Math.round(primeCost / (1 - pct / 100))
        : Math.round(primeCost * (1 + pct / 100));

      const { opts, ans } = buildShuffledSingleOptions(
        fmtMoney(sellingPrice),
        [fmtMoney(dWrongMethod), fmtMoney(dTotalCostOnly), fmtMoney(dPrimeMarkupOnly)],
        rng,
        [
          fmtMoney(Math.round(totalCostTarget * 1.1)),
          fmtMoney(Math.round(totalCostTarget * 1.35)),
          fmtMoney(primeCost + Math.round(absorbedOh * 1.2)),
        ]
      );

      const pricingPhrase = useMargin
        ? `a ${pct}% profit MARGIN on selling price`
        : `a ${pct}% MARK-UP on total job cost`;

      const step3Exp = useMargin
        ? `Selling price with ${pct}% profit margin = ${fmtMoney(totalCostTarget)} ÷ ${(1 - pct / 100).toFixed(2)} = ${fmtMoney(sellingPrice)}.`
        : `Selling price with ${pct}% mark-up on cost = ${fmtMoney(totalCostTarget)} × ${(1 + pct / 100).toFixed(2)} = ${fmtMoney(sellingPrice)}.`;

      return {
        id: `param_C_job_markup_${uidSuffix}`,
        templateId: 'param_C_job_markup',
        area: 'C',
        ref: 'Area C · Job Costing & Mark-Up vs Margin',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `A custom job at ${co} has prime cost ${fmtMoney(primeCost)} and uses ${fmtNum(jobHrs)} direct labour hours. Budgeted fixed production overhead is ${fmtMoney(budOh)} for ${fmtNum(budHrs)} budgeted labour hours. The company sets prices to achieve ${pricingPhrase}. What is the job's selling price?`,
        opts,
        ans,
        exp: `Step 1: OAR = ${fmtMoney(budOh)} ÷ ${fmtNum(budHrs)} hrs = ${fmtMoney2(oar)}/hr. Step 2: Total job cost = Prime cost ${fmtMoney(primeCost)} + Absorbed OH (${fmtNum(jobHrs)} × ${fmtMoney2(oar)} = ${fmtMoney(absorbedOh)}) = ${fmtMoney(totalCostTarget)}. Step 3: ${step3Exp}`,
        trap: useMargin
          ? `Profit MARGIN is % of selling price: divide total cost by ${(1 - pct / 100).toFixed(2)}, do NOT multiply by ${(1 + pct / 100).toFixed(2)}!`
          : `MARK-UP is % of cost: multiply total cost by ${(1 + pct / 100).toFixed(2)}, do NOT divide by ${(1 - pct / 100).toFixed(2)}!`,
      };
    },
  },
  {
    templateId: 'param_C_over_under_oar',
    area: 'C',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const oar = pick([6, 8, 10, 12, 15], rng);
      const budHrs = pick([20000, 25000, 30000, 40000], rng);
      const budOh = oar * budHrs;
      const actHrs = budHrs + pick([-2500, -1500, 1500, 2000, 3000], rng);
      const absorbedOh = actHrs * oar;
      const deltaAbs = pick([-18000, -12000, -7500, 8500, 14000, 19500], rng);
      const actOh = absorbedOh - deltaAbs; // so absorbed - actual = deltaAbs
      const isOver = deltaAbs > 0;
      const absDiff = Math.abs(deltaAbs);

      const correctText = `${fmtMoney(absDiff)} ${isOver ? 'over-absorbed' : 'under-absorbed'}`;
      const dWrongDir = `${fmtMoney(absDiff)} ${isOver ? 'under-absorbed' : 'over-absorbed'}`;
      const expDiff = Math.abs(budOh - actOh);
      const dExpTrap = `${fmtMoney(expDiff === absDiff ? expDiff + 2000 : expDiff)} ${budOh >= actOh ? 'over-absorbed' : 'under-absorbed'}`;
      const volDiff = Math.abs(absorbedOh - budOh);
      const dVolTrap = `${fmtMoney(volDiff === absDiff || volDiff === expDiff ? volDiff + 3500 : volDiff)} ${absorbedOh >= budOh ? 'over-absorbed' : 'under-absorbed'}`;

      const { opts, ans } = buildShuffledSingleOptions(
        correctText,
        [dWrongDir, dExpTrap, dVolTrap],
        rng,
        [
          `${fmtMoney(absDiff + oar * 500)} ${isOver ? 'over-absorbed' : 'under-absorbed'}`,
          `${fmtMoney(absDiff + oar * 500)} ${isOver ? 'under-absorbed' : 'over-absorbed'}`,
        ]
      );

      return {
        id: `param_C_over_under_oar_${uidSuffix}`,
        templateId: 'param_C_over_under_oar',
        area: 'C',
        ref: 'Area C · Over / Under Absorption of Overheads',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} budgeted fixed production overhead of ${fmtMoney(budOh)} and ${fmtNum(budHrs)} machine hours. Actual fixed production overhead incurred was ${fmtMoney(actOh)} and actual machine hours worked were ${fmtNum(actHrs)}. What was the over- or under-absorption of fixed production overhead?`,
        opts,
        ans,
        exp: `Step 1: Predetermined OAR = ${fmtMoney(budOh)} ÷ ${fmtNum(budHrs)} = ${fmtMoney2(oar)}/machine hr. Step 2: Overhead absorbed = ${fmtNum(actHrs)} actual hrs × ${fmtMoney2(oar)} = ${fmtMoney(absorbedOh)}. Step 3: Compare Absorbed (${fmtMoney(absorbedOh)}) vs Actual incurred (${fmtMoney(actOh)}) = ${fmtMoney(absDiff)} ${isOver ? 'over-absorbed' : 'under-absorbed'}.`,
        trap: 'Always absorb using ACTUAL hours × PREDETERMINED OAR, then compare Absorbed OH against ACTUAL OH incurred (not Budgeted OH)!',
      };
    },
  },
  {
    templateId: 'param_C_eoq',
    area: 'C',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      // 100% mathematically exact integer EOQ parameter sets:
      // EOQ = sqrt(2 * Co * (monthlyD * 12) / Ch)
      const exactEoqSets = [
        { monthlyD: 1500, coCost: 50, ch: 5, eoq: 600 },       // D=18,000; 2*50*18000/5 = 360,000 = 600^2
        { monthlyD: 1000, coCost: 120, ch: 8, eoq: 600 },      // D=12,000; 2*120*12000/8 = 360,000 = 600^2
        { monthlyD: 2000, coCost: 40, ch: 3, eoq: 800 },       // D=24,000; 2*40*24000/3 = 640,000 = 800^2
        { monthlyD: 4000, coCost: 75, ch: 5, eoq: 1200 },      // D=48,000; 2*75*48000/5 = 1,440,000 = 1200^2
        { monthlyD: 1200, coCost: 25, ch: 4.5, eoq: 400 },     // D=14,400; 2*25*14400/4.5 = 160,000 = 400^2
        { monthlyD: 3000, coCost: 100, ch: 5, eoq: 1200 },     // D=36,000; 2*100*36000/5 = 1,440,000 = 1200^2
        { monthlyD: 2500, coCost: 75, ch: 4.5, eoq: 1000 },    // D=30,000; 2*75*30000/4.5 = 1,000,000 = 1000^2
        { monthlyD: 2000, coCost: 150, ch: 7.2, eoq: 1000 },   // D=24,000; 2*150*24000/7.2 = 1,000,000 = 1000^2
      ];

      const s = pick(exactEoqSets, rng);
      const annualD = s.monthlyD * 12;
      const dMonthlyTrap = Math.round(Math.sqrt((2 * s.coCost * s.monthlyD) / s.ch));
      const dNoTwoTrap = Math.round(Math.sqrt((s.coCost * annualD) / s.ch));
      const dHalfTrap = Math.round(s.eoq / 2);

      const { opts, ans } = buildShuffledSingleOptions(
        `${fmtNum(s.eoq)} units`,
        [`${fmtNum(dMonthlyTrap)} units`, `${fmtNum(dNoTwoTrap)} units`, `${fmtNum(dHalfTrap)} units`],
        rng,
        [`${fmtNum(s.eoq * 2)} units`, `${fmtNum(Math.round(s.eoq * 1.5))} units`]
      );

      return {
        id: `param_C_eoq_${uidSuffix}`,
        templateId: 'param_C_eoq',
        area: 'C',
        ref: 'Area C · Economic Order Quantity (EOQ)',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} uses ${fmtNum(s.monthlyD)} units of Component Z EVERY MONTH. Each purchase order costs ${fmtMoney(s.coCost)} to place, and the annual holding cost is ${fmtMoney2(s.ch)} per unit per year. What is the Economic Order Quantity (EOQ)?`,
        opts,
        ans,
        exp: `Step 1: Annualise demand D = ${fmtNum(s.monthlyD)} × 12 months = ${fmtNum(annualD)} units/year. Step 2: EOQ = √(2 × Co × D ÷ Ch) = √(2 × ${s.coCost} × ${fmtNum(annualD)} ÷ ${s.ch}) = √${fmtNum((2 * s.coCost * annualD) / s.ch)} = ${fmtNum(s.eoq)} units.`,
        trap: 'Examiner Trap: Demand was given MONTHLY — you MUST multiply by 12 to get annual demand D so it matches the annual holding cost Ch!',
      };
    },
  },

  // ======================== AREA D ========================
  {
    templateId: 'param_D_flex_budget',
    area: 'D',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const maxCap = pick([10000, 12000, 15000, 20000], rng);
      const vc = pick([1.2, 1.5, 2.4, 3.0, 4.5], rng);
      const fc = pick([6000, 8400, 9600, 12000, 15000], rng);
      const lowPct = 60;
      const highPct = 100;
      const targetPct = pick([75, 80, 85, 90], rng);

      const qLow = (maxCap * lowPct) / 100;
      const qHigh = (maxCap * highPct) / 100;
      const qTarget = (maxCap * targetPct) / 100;

      const cLow = fc + vc * qLow;
      const cHigh = fc + vc * qHigh;
      const cTarget = fc + vc * qTarget;

      const dFlexAllFromHigh = Math.round((cHigh * targetPct) / highPct);
      const dFlexAllFromLow = Math.round((cLow * targetPct) / lowPct);
      const dVarOnly = Math.round(vc * qTarget);

      const { opts, ans } = buildShuffledSingleOptions(
        fmtMoney(cTarget),
        [fmtMoney(dFlexAllFromHigh), fmtMoney(dFlexAllFromLow), fmtMoney(dVarOnly)],
        rng,
        [fmtMoney(cTarget + 1200), fmtMoney(Math.max(1000, cTarget - 1200))]
      );

      return {
        id: `param_D_flex_budget_${uidSuffix}`,
        templateId: 'param_D_flex_budget',
        area: 'D',
        ref: 'Area D · Flexible Budget Separation',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} has a maximum capacity of ${fmtNum(maxCap)} units. Budgeted total production cost is ${fmtMoney(cLow)} at ${lowPct}% capacity and ${fmtMoney(cHigh)} at ${highPct}% capacity. What is the flexed budget total production cost at ${targetPct}% capacity?`,
        opts,
        ans,
        exp: `Step 1: Variable cost/unit = (${fmtMoney(cHigh)} − ${fmtMoney(cLow)}) ÷ (${fmtNum(qHigh)} − ${fmtNum(qLow)}) = ${fmtMoney2(vc)}/unit. Step 2: Fixed cost = ${fmtMoney(cHigh)} − (${fmtNum(qHigh)} × ${fmtMoney2(vc)}) = ${fmtMoney(fc)}. Step 3: At ${targetPct}% (${fmtNum(qTarget)} units), Flexed Budget = ${fmtMoney(fc)} + (${fmtNum(qTarget)} × ${fmtMoney2(vc)}) = ${fmtMoney(cTarget)}.`,
        trap: 'Never multiply total cost at 100% by 85% — fixed costs DO NOT flex with activity level!',
      };
    },
  },
  {
    templateId: 'param_D_ear',
    area: 'D',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const isMonthly = rng() >= 0.45;
      const rPeriodPct = isMonthly
        ? pick([1, 1.25, 1.5, 2, 2.5], rng)
        : pick([2, 2.5, 3, 3.5, 4], rng);
      const n = isMonthly ? 12 : 4;
      const periodLabel = isMonthly ? 'per month' : 'per quarter';

      const earPct = (Math.pow(1 + rPeriodPct / 100, n) - 1) * 100;
      const dNominal = rPeriodPct * n;
      const dUnderCompound = (Math.pow(1 + rPeriodPct / 100, n - 1) - 1) * 100;
      const dOverShift = earPct + (isMonthly ? 1.15 : 0.85);

      const { opts, ans } = buildShuffledSingleOptions(
        fmtPct2(earPct),
        [fmtPct2(dNominal), fmtPct2(dUnderCompound), fmtPct2(dOverShift)],
        rng,
        [fmtPct2(earPct + 0.5), fmtPct2(Math.max(0.5, earPct - 0.75))]
      );

      return {
        id: `param_D_ear_${uidSuffix}`,
        templateId: 'param_D_ear',
        area: 'D',
        ref: 'Area D · Effective Annual Rate (EAR)',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} takes a short-term facility charging compound interest at ${rPeriodPct}% ${periodLabel}. What is the Effective Annual Rate (EAR) of interest (to 2 decimal places)?`,
        opts,
        ans,
        exp: `EAR = (1 + r)^n − 1 = (1 + ${(rPeriodPct / 100).toFixed(4)})^${n} − 1 = ${Math.pow(1 + rPeriodPct / 100, n).toFixed(6)} − 1 = ${fmtPct2(earPct)}.`,
        trap: `Simple multiplication (${rPeriodPct}% × ${n} = ${fmtPct2(dNominal)}) gives the nominal rate, NOT the Effective Annual Rate — you must compound over ${n} periods!`,
      };
    },
  },
  {
    templateId: 'param_D_irr',
    area: 'D',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const lowR = pick([8, 10, 12], rng);
      const span = pick([5, 6, 8, 10], rng);
      const highR = lowR + span;
      const npvLow = pick([18000, 24000, 30000, 36000, 42000], rng);
      const npvHighAbs = pick([6000, 9000, 12000, 15000], rng);
      const npvHigh = -npvHighAbs;

      // Exact IRR = lowR + [npvLow / (npvLow - npvHigh)] * (highR - lowR)
      const irr = lowR + (npvLow / (npvLow - npvHigh)) * span;
      // Classic ACCA double-negative trap: denominator = npvLow - npvHighAbs
      const denomTrap = npvLow - npvHighAbs;
      const dDoubleNeg = denomTrap > 0 ? lowR + (npvLow / denomTrap) * span : highR + 2.5;
      const dFlippedNum = lowR + (npvHighAbs / (npvLow + npvHighAbs)) * span;
      const dMidpoint = (lowR + highR) / 2;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtPct2(irr),
        [fmtPct2(dDoubleNeg), fmtPct2(dFlippedNum), fmtPct2(dMidpoint)],
        rng,
        [fmtPct2(irr + 1.25), fmtPct2(Math.max(1, irr - 1.25))]
      );

      return {
        id: `param_D_irr_${uidSuffix}`,
        templateId: 'param_D_irr',
        area: 'D',
        ref: 'Area D · IRR Linear Interpolation',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `A capital project at ${co} has an NPV of +${fmtMoney(npvLow)} at a ${lowR}% discount rate and an NPV of ${fmtMoney(npvHigh)} at a ${highR}% discount rate. Using linear interpolation, what is the project's Internal Rate of Return (IRR) to 2 decimal places?`,
        opts,
        ans,
        exp: `IRR = a + [NPVa ÷ (NPVa − NPVb)] × (b − a) = ${lowR}% + [${fmtNum(npvLow)} ÷ (${fmtNum(npvLow)} − (−${fmtNum(npvHighAbs)}))] × (${highR} − ${lowR})% = ${lowR}% + [${fmtNum(npvLow)} ÷ ${fmtNum(npvLow + npvHighAbs)}] × ${span}% = ${fmtPct2(irr)}.`,
        trap: 'Double-negative trap: subtracting a negative NPVb means ADDING the magnitudes in the denominator (NPVa + |NPVb|)!',
      };
    },
  },
  {
    templateId: 'param_D_material_budget',
    area: 'D',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const salesU = pick([3000, 4000, 5000, 6000], rng);
      const openFg = pick([300, 400, 500], rng);
      const closeFg = openFg + pick([200, 300, 400], rng);
      const prodU = salesU + closeFg - openFg;
      const kgPerU = pick([2, 3, 4], rng);
      const usageKg = prodU * kgPerU;
      const openRm = pick([800, 1000, 1200, 1500], rng);
      const closeRm = openRm + pick([400, 600, 900], rng);
      const purchKg = usageKg + closeRm - openRm;

      const dSalesOnly = salesU * kgPerU + closeRm - openRm;
      const dUsageOnly = usageKg;
      const dReversedRm = usageKg + openRm - closeRm;

      const { opts, ans } = buildShuffledSingleOptions(
        `${fmtNum(purchKg)} kg`,
        [`${fmtNum(dSalesOnly)} kg`, `${fmtNum(dUsageOnly)} kg`, `${fmtNum(dReversedRm)} kg`],
        rng,
        [
          `${fmtNum(purchKg + openRm)} kg`,
          `${fmtNum(Math.max(100, purchKg - closeRm))} kg`,
          `${fmtNum(salesU * kgPerU)} kg`,
        ]
      );

      return {
        id: `param_D_material_budget_${uidSuffix}`,
        templateId: 'param_D_material_budget',
        area: 'D',
        ref: 'Area D · Production & Material Purchases Budget',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} budgets sales of ${fmtNum(salesU)} units next quarter. Opening finished goods inventory is ${fmtNum(openFg)} units and closing inventory must be ${fmtNum(closeFg)} units. Each unit uses ${kgPerU} kg of Material M (opening raw material ${fmtNum(openRm)} kg; required closing raw material ${fmtNum(closeRm)} kg). How many kg of Material M must be purchased?`,
        opts,
        ans,
        exp: `Step 1: Budgeted production = Sales (${fmtNum(salesU)}) + Closing FG (${fmtNum(closeFg)}) − Opening FG (${fmtNum(openFg)}) = ${fmtNum(prodU)} units. Step 2: Material usage = ${fmtNum(prodU)} × ${kgPerU} kg = ${fmtNum(usageKg)} kg. Step 3: Material purchases = ${fmtNum(usageKg)} + ${fmtNum(closeRm)} closing − ${fmtNum(openRm)} opening = ${fmtNum(purchKg)} kg.`,
        trap: 'Always apply "+ Closing − Opening" TWICE: first in units for Finished Goods production, then in kg for Raw Material purchases.',
      };
    },
  },

  // ======================== AREA E ========================
  {
    templateId: 'param_E_labour_eff',
    area: 'E',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const budUnits = pick([1000, 1200, 1500, 2000], rng);
      const actUnits = budUnits + pick([100, 200, 250, -100], rng);
      const hrsPerUnit = pick([2, 3, 4], rng);
      const stdRate = pick([10, 12, 15, 18], rng);
      const effDiffHrs = pick([-250, -180, -150, 150, 200, 300], rng); // positive = favourable (worked fewer than std)
      const stdHrsActual = actUnits * hrsPerUnit;
      const actHrsWorked = stdHrsActual - effDiffHrs;
      const actRate = stdRate + pick([1, 2], rng);
      const actWages = actHrsWorked * actRate;

      const effVar = Math.abs(effDiffHrs) * stdRate;
      const isFav = effDiffHrs > 0;
      const correctText = `${fmtMoney(effVar)} ${isFav ? 'Favourable' : 'Adverse'}`;
      const dWrongDir = `${fmtMoney(effVar)} ${isFav ? 'Adverse' : 'Favourable'}`;
      const dAtActRate = `${fmtMoney(Math.abs(effDiffHrs) * actRate)} ${isFav ? 'Favourable' : 'Adverse'}`;
      const unflexedDiffHrs = budUnits * hrsPerUnit - actHrsWorked;
      const dUnflexed = `${fmtMoney(Math.abs(unflexedDiffHrs) === Math.abs(effDiffHrs) ? effVar + stdRate * 100 : Math.abs(unflexedDiffHrs) * stdRate)} ${unflexedDiffHrs >= 0 ? 'Favourable' : 'Adverse'}`;

      const { opts, ans } = buildShuffledSingleOptions(
        correctText,
        [dWrongDir, dAtActRate, dUnflexed],
        rng,
        [
          `${fmtMoney(effVar + stdRate * 50)} ${isFav ? 'Favourable' : 'Adverse'}`,
          `${fmtMoney(effVar + stdRate * 100)} ${isFav ? 'Adverse' : 'Favourable'}`,
        ]
      );

      return {
        id: `param_E_labour_eff_${uidSuffix}`,
        templateId: 'param_E_labour_eff',
        area: 'E',
        ref: 'Area E · Direct Labour Efficiency Variance',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} budgets ${hrsPerUnit} direct labour hours per unit at a standard rate of ${fmtMoney(stdRate)}/hour for budgeted output of ${fmtNum(budUnits)} units. Actual output was ${fmtNum(actUnits)} units, taking ${fmtNum(actHrsWorked)} actual hours worked at a total wage cost of ${fmtMoney(actWages)}. What is the Direct Labour Efficiency Variance?`,
        opts,
        ans,
        exp: `Step 1: Flex standard hours to ACTUAL output: ${fmtNum(actUnits)} units × ${hrsPerUnit} hrs = ${fmtNum(stdHrsActual)} standard hours. Step 2: Compare vs actual hours worked (${fmtNum(actHrsWorked)} hrs) = ${fmtNum(Math.abs(effDiffHrs))} hrs ${isFav ? 'Favourable' : 'Adverse'}. Step 3: Value at STANDARD rate (${fmtMoney(stdRate)}/hr) = ${fmtMoney(effVar)} ${isFav ? 'Favourable' : 'Adverse'}.`,
        trap: 'Always flex standard hours to ACTUAL production (not budgeted units) and value the hour difference at the STANDARD rate (never the actual wage rate)!',
      };
    },
  },
  {
    templateId: 'param_E_foh_capacity',
    area: 'E',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const foarHr = pick([4, 5, 6, 8, 10], rng);
      const budHrs = pick([4000, 5000, 6000, 8000], rng);
      const budFoh = budHrs * foarHr;
      const capDiffHrs = pick([-400, -300, -250, 250, 350, 500], rng); // actual - budgeted
      const actHrs = budHrs + capDiffHrs;
      const stdHrsForActOutput = actHrs + pick([-200, 150, 250], rng);

      const capVar = Math.abs(capDiffHrs) * foarHr;
      const isFav = capDiffHrs > 0;
      const correctText = `${fmtMoney(capVar)} ${isFav ? 'Favourable' : 'Adverse'}`;
      const dWrongDir = `${fmtMoney(capVar)} ${isFav ? 'Adverse' : 'Favourable'}`;
      const volDiff = stdHrsForActOutput - budHrs;
      const dVolTrap = `${fmtMoney(Math.abs(volDiff) === Math.abs(capDiffHrs) ? capVar + foarHr * 100 : Math.abs(volDiff) * foarHr)} ${volDiff >= 0 ? 'Favourable' : 'Adverse'}`;
      const effDiff = stdHrsForActOutput - actHrs;
      const dEffTrap = `${fmtMoney(Math.abs(effDiff) === Math.abs(capDiffHrs) ? capVar + foarHr * 150 : Math.abs(effDiff) * foarHr)} ${effDiff >= 0 ? 'Favourable' : 'Adverse'}`;

      const { opts, ans } = buildShuffledSingleOptions(
        correctText,
        [dWrongDir, dVolTrap, dEffTrap],
        rng,
        [
          `${fmtMoney(capVar + foarHr * 100)} ${isFav ? 'Favourable' : 'Adverse'}`,
          `${fmtMoney(capVar + foarHr * 200)} ${isFav ? 'Adverse' : 'Favourable'}`,
        ]
      );

      return {
        id: `param_E_foh_capacity_${uidSuffix}`,
        templateId: 'param_E_foh_capacity',
        area: 'E',
        ref: 'Area E · Fixed Overhead Capacity Variance',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} operates standard absorption costing. Budgeted fixed production overhead was ${fmtMoney(budFoh)} for ${fmtNum(budHrs)} budgeted labour hours. Actual hours worked were ${fmtNum(actHrs)} hours, and standard hours produced for actual output were ${fmtNum(stdHrsForActOutput)} hours. What is the Fixed Overhead CAPACITY Variance?`,
        opts,
        ans,
        exp: `Step 1: FOAR per hour = ${fmtMoney(budFoh)} ÷ ${fmtNum(budHrs)} hrs = ${fmtMoney2(foarHr)}/hr. Step 2: Fixed OH Capacity Variance = (Actual hours worked − Budgeted hours) × FOAR = (${fmtNum(actHrs)} − ${fmtNum(budHrs)}) × ${fmtMoney2(foarHr)} = ${fmtMoney(capVar)} ${isFav ? 'Favourable' : 'Adverse'}.`,
        trap: 'Working MORE hours than budgeted increases overhead absorption → FAVOURABLE Capacity Variance (opposite intuition to a variable cost variance!).',
      };
    },
  },
  {
    templateId: 'param_E_profit_bridge',
    area: 'E',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const stdProfitActualSales = pick([95000, 110000, 125000, 140000, 160000], rng);
      const salesVolAmt = pick([8000, 12000, 15000, 18000], rng);
      const salesVolAdv = rng() >= 0.4;
      const salesPriceFav = pick([4000, 6000, 7500], rng);
      const totalCostAdv = pick([9000, 11000, 14000], rng);

      // Fixed Budget Profit + SalesVol(F) or - SalesVol(A) = Standard Profit on Actual Sales
      const fixedBudgetProfit = salesVolAdv
        ? stdProfitActualSales + salesVolAmt
        : stdProfitActualSales - salesVolAmt;

      const dWrongSign = salesVolAdv
        ? stdProfitActualSales - salesVolAmt
        : stdProfitActualSales + salesVolAmt;
      const actualProfit = stdProfitActualSales + salesPriceFav - totalCostAdv;
      const dIncludedAll = fixedBudgetProfit + totalCostAdv - salesPriceFav;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtMoney(fixedBudgetProfit),
        [fmtMoney(dWrongSign), fmtMoney(actualProfit), fmtMoney(dIncludedAll)],
        rng,
        [
          fmtMoney(stdProfitActualSales + totalCostAdv),
          fmtMoney(stdProfitActualSales - salesPriceFav),
          fmtMoney(fixedBudgetProfit + salesPriceFav),
        ]
      );

      return {
        id: `param_E_profit_bridge_${uidSuffix}`,
        templateId: 'param_E_profit_bridge',
        area: 'E',
        ref: 'Area E · Operating Statement Backwards Bridge',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} reported the following variances: Sales Volume Variance ${fmtMoney(salesVolAmt)} (${salesVolAdv ? 'Adverse' : 'Favourable'}), Sales Price Variance ${fmtMoney(salesPriceFav)} (Favourable), and Total Cost Variance ${fmtMoney(totalCostAdv)} (Adverse). Standard profit on actual sales was ${fmtMoney(stdProfitActualSales)}. What was the original FIXED BUDGET profit?`,
        opts,
        ans,
        exp: `Operating Statement Bridge: Fixed Budget Profit ${salesVolAdv ? '−' : '+'} Sales Volume Variance (${fmtMoney(salesVolAmt)} ${salesVolAdv ? 'A' : 'F'}) = Standard Profit on Actual Sales (${fmtMoney(stdProfitActualSales)}). Working backwards: Fixed Budget Profit = ${fmtMoney(stdProfitActualSales)} ${salesVolAdv ? '+' : '−'} ${fmtMoney(salesVolAmt)} = ${fmtMoney(fixedBudgetProfit)}.`,
        trap: 'Sales Price and Cost variances sit BELOW Standard Profit on Actual Sales (leading down to Actual Profit) — ignore them completely when working back to Fixed Budget Profit!',
      };
    },
  },

  // ======================== AREA F ========================
  {
    templateId: 'param_F_roi_from_ri',
    area: 'F',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const capEmp = pick([200000, 250000, 300000, 400000, 500000], rng);
      const cocPct = pick([10, 12, 14, 15], rng);
      const extraRoiPct = pick([6, 8, 10, 12, 15], rng); // RI as % of CE
      const ri = Math.round((capEmp * extraRoiPct) / 100);
      const notional = Math.round((capEmp * cocPct) / 100);
      const profit = ri + notional;
      const roiPct = cocPct + extraRoiPct;

      const dRiDivCe = extraRoiPct;
      const dCocOnly = cocPct;
      const dSubTrap = Math.abs(extraRoiPct - cocPct) || roiPct + 4;

      const { opts, ans } = buildShuffledSingleOptions(
        `${roiPct}%`,
        [`${dRiDivCe}%`, `${dCocOnly}%`, `${dSubTrap}%`],
        rng,
        [`${roiPct + 4}%`, `${Math.max(2, roiPct - 5)}%`, `${roiPct + 6}%`]
      );

      return {
        id: `param_F_roi_from_ri_${uidSuffix}`,
        templateId: 'param_F_roi_from_ri',
        area: 'F',
        ref: 'Area F · Deriving ROI from Residual Income',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `An investment centre at ${co} has capital employed of ${fmtMoney(capEmp)}, a company cost of capital of ${cocPct}% per year, and a Residual Income (RI) of ${fmtMoney(ri)}. What is the investment centre's Return on Investment (ROI)?`,
        opts,
        ans,
        exp: `Step 1: Notional interest = ${fmtMoney(capEmp)} × ${cocPct}% = ${fmtMoney(notional)}. Step 2: Controllable Profit = RI (${fmtMoney(ri)}) + Notional interest (${fmtMoney(notional)}) = ${fmtMoney(profit)}. Step 3: ROI = (${fmtMoney(profit)} ÷ ${fmtMoney(capEmp)}) × 100% = ${roiPct}%.`,
        trap: `Do not divide Residual Income (${fmtMoney(ri)}) directly by Capital Employed (${dRiDivCe}%) — you must ADD back the ${cocPct}% notional interest first!`,
      };
    },
  },
  {
    templateId: 'param_F_roi_vs_ri_project',
    area: 'F',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const cases = [
        { profit: 180000, ce: 900000, coc: 12, pProfit: 30000, pCe: 200000 }, // 20% -> 19.09%, RI 72k -> 78k
        { profit: 160000, ce: 800000, coc: 10, pProfit: 28000, pCe: 200000 }, // 20% -> 18.80%, RI 80k -> 88k
        { profit: 240000, ce: 1000000, coc: 12, pProfit: 45000, pCe: 250000 }, // 24% -> 22.80%, RI 120k -> 135k
        { profit: 150000, ce: 600000, coc: 12, pProfit: 36000, pCe: 200000 }, // 25% -> 23.25%, RI 78k -> 90k
        { profit: 210000, ce: 1000000, coc: 11, pProfit: 30000, pCe: 200000 }, // 21% -> 20.00%, RI 100k -> 108k
      ];
      const c = pick(cases, rng);
      const oldRoi = (c.profit / c.ce) * 100;
      const projRoi = (c.pProfit / c.pCe) * 100;
      const newProfit = c.profit + c.pProfit;
      const newCe = c.ce + c.pCe;
      const newRoi = (newProfit / newCe) * 100;
      const newRi = newProfit - (newCe * c.coc) / 100;
      const oldRi = c.profit - (c.ce * c.coc) / 100;

      const dAvgRoi = (oldRoi + projRoi) / 2;
      const { opts, ans } = buildShuffledSingleOptions(
        `ROI falls to ${fmtPct2(newRoi)}, while RI rises to ${fmtMoney(newRi)}`,
        [
          `ROI rises to ${fmtPct2(oldRoi + 1.2)}, while RI rises to ${fmtMoney(newRi)}`,
          `ROI falls to ${fmtPct2(dAvgRoi)}, while RI falls to ${fmtMoney(oldRi - 6000)}`,
          `Both ROI (${fmtPct2(projRoi)}) and RI (${fmtMoney(oldRi)}) fall`,
        ],
        rng
      );

      return {
        id: `param_F_roi_vs_ri_project_${uidSuffix}`,
        templateId: 'param_F_roi_vs_ri_project',
        area: 'F',
        ref: 'Area F · Goal Congruence (ROI vs Residual Income)',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `A division of ${co} currently earns controllable profit of ${fmtMoney(c.profit)} on capital employed of ${fmtMoney(c.ce)} (ROI ${fmtPct2(oldRoi)}; RI ${fmtMoney(oldRi)} at ${c.coc}% cost of capital). It is offered a new project costing ${fmtMoney(c.pCe)} that generates ${fmtMoney(c.pProfit)} annual profit (project ROI ${fmtPct2(projRoi)}). If accepted, what happens to the division's ROI and RI?`,
        opts,
        ans,
        exp: `New Profit = ${fmtMoney(newProfit)}; New Capital Employed = ${fmtMoney(newCe)}. New ROI = ${fmtMoney(newProfit)} ÷ ${fmtMoney(newCe)} = ${fmtPct2(newRoi)} (falls from ${fmtPct2(oldRoi)}). New RI = ${fmtMoney(newProfit)} − (${fmtMoney(newCe)} × ${c.coc}%) = ${fmtMoney(newRi)} (rises by +${fmtMoney(newRi - oldRi)}).`,
        trap: `Because the project's ROI (${fmtPct2(projRoi)}) is ABOVE the ${c.coc}% cost of capital yet BELOW the division's current ${fmtPct2(oldRoi)} ROI, ROI causes dysfunctional rejection whereas RI promotes goal congruence.`,
      };
    },
  },
  {
    templateId: 'param_F_roce_dupont',
    area: 'F',
    generate: (rng, uidSuffix) => {
      const co = pick(COMPANY_NAMES, rng);
      const marginPct = pick([8, 10, 12, 15, 16], rng);
      const turnover = pick([1.5, 2.0, 2.5, 3.0], rng);
      const roce = marginPct * turnover;
      const dDiv = Number((marginPct / turnover).toFixed(2));
      const dSum = marginPct + turnover;
      const dWrongMult = roce + marginPct;

      const { opts, ans } = buildShuffledSingleOptions(
        fmtPct2(roce),
        [fmtPct2(dDiv), fmtPct2(dSum), fmtPct2(dWrongMult)],
        rng,
        [fmtPct2(roce + 4), fmtPct2(Math.max(2, roce - 4))]
      );

      return {
        id: `param_F_roce_dupont_${uidSuffix}`,
        templateId: 'param_F_roce_dupont',
        area: 'F',
        ref: 'Area F · Secondary Ratios (ROCE Decomposition)',
        type: 'single',
        marks: 2,
        source: 'parametric',
        q: `${co} achieved an Operating Profit Margin of ${marginPct}% and an Asset Turnover of ${turnover.toFixed(1)} times. What is ${co}'s Return on Capital Employed (ROCE)?`,
        opts,
        ans,
        exp: `ROCE = Operating Profit Margin × Asset Turnover = ${marginPct}% × ${turnover.toFixed(1)} = ${fmtPct2(roce)}. (Since PBIT/Sales × Sales/Capital Employed = PBIT/Capital Employed.)`,
        trap: 'Multiply Operating Profit Margin by Asset Turnover — never divide or add the two ratios!',
      };
    },
  },
];

// ─── Curated Audited Conceptual & Select-TWO Questions (Zero Partial Marking) ─
const CURATED_CONCEPTUAL_POOL: Array<Omit<DiagnosticQuestionItem, 'id'>> = [
  // Area A
  {
    templateId: 'conc_A_mgmt_vs_fin_multi',
    area: 'A',
    ref: 'Area A · Financial vs Management Accounting (Select TWO)',
    type: 'multi',
    marks: 2,
    source: 'acca_conceptual',
    q: 'Which TWO of the following are characteristics of MANAGEMENT accounting rather than financial accounting? (Select TWO — Zero Partial Marking)',
    opts: [
      'Must strictly follow IFRS Accounting Standards and company law',
      'Includes forward-looking budgets and forecasts alongside historical data',
      'Prepared primarily for internal managers to aid planning, control, and decision-making',
      'Must be audited annually by an independent external auditor',
    ],
    ans: [1, 2],
    exp: 'Management accounting is for internal managers, has no statutory format, and combines historical data with forward-looking budgets and forecasts. IFRS compliance and statutory external audits apply to Financial Accounting.',
    trap: 'Select TWO carries Zero Partial Marking in ACCA MA — both options must be exact.',
  },
  {
    templateId: 'conc_A_anthony_hierarchy',
    area: 'A',
    ref: 'Area A · Anthony’s Management Hierarchy',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'According to Anthony’s hierarchy of management activity, which type of information is predominantly external, summarised, ad-hoc, and long-term?',
    opts: [
      'Strategic planning information',
      'Tactical (management control) information',
      'Operational control information',
      'Transaction processing information',
    ],
    ans: [0],
    exp: 'Strategic planning (top-level senior management) uses predominantly external, highly summarised, qualitative & quantitative, ad-hoc, long-term information. Operational control uses detailed, frequent, internal historical data.',
    trap: 'Do not confuse Operational (detailed, daily, internal) with Strategic (summarised, external, long-term).',
  },
  {
    templateId: 'conc_A_big_data_3vs_multi',
    area: 'A',
    ref: 'Area A · Big Data Characteristics (Select TWO)',
    type: 'multi',
    marks: 2,
    source: 'acca_conceptual',
    q: 'Which TWO of the following are core characteristics of Big Data in the ACCA MA syllabus? (Select TWO — Zero Partial Marking)',
    opts: [
      'Velocity — the high speed at which data streams in and must be processed',
      'Variety — data arrives in structured, semi-structured, and unstructured formats',
      'Uniformity — all source records must fit a rigid relational SQL table before capture',
      'Low volume — datasets are always sampled down to small spreadsheets before storage',
    ],
    ans: [0, 1],
    exp: 'The classic 3Vs of Big Data (plus Veracity and Value) are Volume, Velocity (streaming speed), and Variety (structured and unstructured data such as video, social feeds, IoT logs).',
    trap: 'Big Data explicitly includes UNSTRUCTURED data — it does NOT need to be pre-structured in a rigid table.',
  },

  // Area B
  {
    templateId: 'conc_B_sampling_multi',
    area: 'B',
    ref: 'Area B · Sampling Techniques (Select TWO)',
    type: 'multi',
    marks: 2,
    source: 'acca_conceptual',
    q: 'Which TWO of the following are PROBABILITY (random) sampling methods where every item in the population has a known, non-zero chance of selection? (Select TWO — Zero Partial Marking)',
    opts: [
      'Stratified random sampling',
      'Quota sampling',
      'Cluster sampling',
      'Judgemental (convenience) sampling',
    ],
    ans: [0, 2],
    exp: 'Stratified random sampling and Cluster sampling are probability sampling methods. Quota sampling and Judgemental/Convenience sampling are non-probability methods (biased by interviewer discretion).',
    trap: 'Quota sampling sounds similar to Stratified sampling, but Quota is NON-RANDOM (interviewer picks whoever fits the quota)!',
  },
  {
    templateId: 'conc_B_linear_reg_limits',
    area: 'B',
    ref: 'Area B · Linear Regression Limitations',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'Why is forecasting cost using linear regression (y = a + bx) for an output level far outside the historical data range considered unreliable?',
    opts: [
      'Because extrapolation assumes the linear cost relationship holds beyond the relevant range',
      'Because the correlation coefficient r becomes greater than +1.00',
      'Because fixed costs become negative at high output',
      'Because the least-squares method only works when r = 0',
    ],
    ans: [0],
    exp: 'Extrapolation beyond the observed data range assumes linearity continues indefinitely, ignoring stepped fixed costs, bulk discounts, or capacity limits outside the relevant range.',
    trap: 'Interpolation (within observed range) is far more reliable than extrapolation (outside observed range).',
  },

  // Area C
  {
    templateId: 'conc_C_process_normal_loss',
    area: 'C',
    ref: 'Area C · Process Costing (Normal vs Abnormal Loss)',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'In Process Costing, how is the scrap value of NORMAL LOSS treated when calculating the cost per expected unit of output?',
    opts: [
      'Deducted from total process input costs in the numerator',
      'Credited directly to the Statement of Profit or Loss as other income',
      'Added to the cost of abnormal loss',
      'Ignored until all finished units are sold',
    ],
    ans: [0],
    exp: 'Cost per expected unit = (Total Input Costs − Scrap Value of Normal Loss) ÷ Expected Output Units. Normal loss itself carries zero cost per unit beyond its scrap value; only Abnormal Loss/Gain goes to Profit or Loss.',
    trap: 'Only the scrap value of NORMAL loss reduces the numerator — never deduct abnormal loss scrap from input costs!',
  },
  {
    templateId: 'conc_C_lifo_fifo_inflation',
    area: 'C',
    ref: 'Area C · Inventory Valuation in Rising Prices',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'During a period of consistently RISING raw material prices (inflation), how does FIFO compare with LIFO for closing inventory valuation and reported profit?',
    opts: [
      'FIFO gives a HIGHER closing inventory value and a HIGHER reported profit',
      'FIFO gives a LOWER closing inventory value and a LOWER reported profit',
      'FIFO gives a HIGHER closing inventory value and a LOWER reported profit',
      'Both FIFO and LIFO produce identical closing inventory values',
    ],
    ans: [0],
    exp: 'Under FIFO in rising prices, the oldest (cheapest) items are issued to cost of sales first, leaving the newest (most expensive) items in closing inventory → lower cost of sales → higher closing inventory and higher profit.',
    trap: 'Higher closing inventory reduces Cost of Sales (Opening + Purchases − Closing), which INCREASES profit.',
  },
  {
    templateId: 'conc_C_abc_vs_trad_multi',
    area: 'C',
    ref: 'Area C · Modern Costing (ABC & Target Costing · Select TWO)',
    type: 'multi',
    marks: 2,
    source: 'acca_conceptual',
    q: 'Which TWO of the following statements about Activity-Based Costing (ABC) and Life-Cycle Costing are TRUE? (Select TWO — Zero Partial Marking)',
    opts: [
      'ABC groups overheads into cost pools and absorbs them using cause-and-effect cost drivers',
      'Life-cycle costing tracks a product’s costs from R&D and design right through to retirement/decommissioning',
      'ABC always absorbs all overheads using a single factory-wide direct labour hour rate',
      'Target costing starts with production cost and adds a standard mark-up to find selling price',
    ],
    ans: [0, 1],
    exp: 'ABC uses multiple activity cost pools and cost drivers (not a single labour-hour rate), and Life-cycle costing captures all cradle-to-grave costs (including pre-production R&D and end-of-life disposal). Target costing works backwards from competitive market price minus desired margin.',
    trap: 'Cost-plus pricing adds a mark-up to cost; Target costing subtracts target profit from market price!',
  },

  // Area D
  {
    templateId: 'conc_D_budget_types_multi',
    area: 'D',
    ref: 'Area D · ZBB & Beyond Budgeting (Select TWO)',
    type: 'multi',
    marks: 2,
    source: 'acca_conceptual',
    q: 'Which TWO of the following statements about budgeting approaches are TRUE? (Select TWO — Zero Partial Marking)',
    opts: [
      'Zero-Based Budgeting (ZBB) requires every activity to be justified from scratch rather than rolling forward last year’s figures',
      'Rolling budgets continuously add a new future period as each current period expires',
      'Incremental budgeting eliminates all historic budgetary slack automatically',
      'Cash budgets include annual depreciation charges as a monthly cash outflow',
    ],
    ans: [0, 1],
    exp: 'ZBB justifies every cost from a zero base using decision packages, and rolling budgets update continuously (e.g., adding a new quarter as each quarter ends). Incremental budgeting perpetuates slack, and depreciation is a non-cash expense excluded from cash budgets.',
    trap: 'Depreciation NEVER appears in a Cash Budget, and Incremental budgeting perpetuates (not eliminates) slack.',
  },
  {
    templateId: 'conc_D_principal_budget_factor',
    area: 'D',
    ref: 'Area D · Principal Budget Factor',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'What is the FIRST step in preparing a master budget once the Principal Budget Factor (limiting factor) has been identified?',
    opts: [
      'Prepare the budget for the limiting factor first (usually the sales budget)',
      'Prepare the budgeted Statement of Financial Position first',
      'Prepare the cash budget before any functional budgets',
      'Set fixed overhead budgets without reference to sales demand',
    ],
    ans: [0],
    exp: 'The Principal Budget Factor restricts total organisational activity (most commonly sales demand, or occasionally scarce skilled labour/machine capacity). Its budget MUST be prepared first so all other functional budgets align with it.',
    trap: 'The Cash Budget is prepared NEAR THE END of the functional budgeting sequence, never first!',
  },
  {
    templateId: 'conc_D_npv_relevant_costs',
    area: 'D',
    ref: 'Area D · Relevant Cash Flows for NPV',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'When appraising a new capital project using Net Present Value (NPV), which of the following cash flows SHOULD BE INCLUDED?',
    opts: [
      'The net incremental cash inflows and opportunity costs arising directly from accepting the project',
      'Market research expenditure already paid last year',
      'Annual accounting depreciation on the new machinery',
      'Existing head office fixed overheads apportioned to the project',
    ],
    ans: [0],
    exp: 'Only future, incremental cash flows (including opportunity costs and working capital changes) are relevant to NPV. Sunk costs, depreciation (non-cash), and existing apportioned overheads are excluded.',
    trap: 'Always exclude sunk costs, depreciation, and apportioned existing overheads from NPV cash flows.',
  },

  // Area E
  {
    templateId: 'conc_E_variance_interdependence',
    area: 'E',
    ref: 'Area E · Interdependence of Variances',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'A purchasing manager bought cheaper, lower-grade raw materials than specified in the standard cost card. Which combination of variances is MOST likely to result?',
    opts: [
      'Favourable Material Price Variance and Adverse Material Usage Variance',
      'Adverse Material Price Variance and Favourable Material Usage Variance',
      'Favourable Material Price Variance and Favourable Labour Efficiency Variance',
      'Adverse Sales Price Variance and Favourable Fixed Overhead Expenditure Variance',
    ],
    ans: [0],
    exp: 'Paying less per kg creates a Favourable Material Price Variance, but lower-grade material causes higher scrap/wastage (Adverse Material Usage Variance) and often slower production (Adverse Labour Efficiency Variance).',
    trap: 'Examiners love testing variance interdependence — never evaluate a favourable price variance in isolation!',
  },
  {
    templateId: 'conc_E_standard_types_multi',
    area: 'E',
    ref: 'Area E · Types of Performance Standards (Select TWO)',
    type: 'multi',
    marks: 2,
    source: 'acca_conceptual',
    q: 'Which TWO of the following statements about types of standards in standard costing are TRUE? (Select TWO — Zero Partial Marking)',
    opts: [
      'Attainable standards include allowances for normal wastage and machine downtime and are best for motivating staff',
      'Ideal standards assume perfect operating conditions with zero wastage and zero idle time',
      'Basic standards are revised every single month to reflect current market prices',
      'Current standards are unchanged for many years and ignore temporary working conditions',
    ],
    ans: [0, 1],
    exp: 'Attainable standards are realistic yet challenging (best for motivation and budgeting). Ideal standards assume perfection (often demotivating). Basic standards are left unchanged for long periods, while Current standards reflect today’s operating conditions.',
    trap: 'Do not swap Basic standards (long-term unchanged) with Current standards (based on current conditions).',
  },

  // Area F
  {
    templateId: 'conc_F_bsc_non_fin_multi',
    area: 'F',
    ref: 'Area F · Balanced Scorecard Perspectives (Select TWO)',
    type: 'multi',
    marks: 2,
    source: 'acca_conceptual',
    q: 'Select TWO non-financial perspectives from Kaplan & Norton’s Balanced Scorecard (Select TWO — Zero Partial Marking):',
    opts: [
      'Financial perspective',
      'Customer perspective',
      'Internal business processes perspective',
      'Shareholder wealth perspective',
    ],
    ans: [1, 2],
    exp: 'Kaplan & Norton’s 4 perspectives are Financial (financial) plus Customer, Internal Business Processes, and Innovation & Learning (3 non-financial perspectives).',
    trap: 'Read carefully: the question asks for TWO NON-FINANCIAL perspectives, so Financial perspective must be excluded.',
  },
  {
    templateId: 'conc_F_fitzgerald_moon',
    area: 'F',
    ref: 'Area F · Fitzgerald & Moon Building Block Model',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'In Fitzgerald & Moon’s performance measurement framework for service businesses, which of the following is classified as a RESULTS dimension (rather than a determinant)?',
    opts: [
      'Competitive performance',
      'Quality of service',
      'Resource utilisation',
      'Flexibility',
    ],
    ans: [0],
    exp: 'Fitzgerald & Moon separates 6 dimensions into 2 RESULTS (Financial performance & Competitive performance) and 4 DETERMINANTS (Quality of service, Flexibility, Resource utilisation, Innovation).',
    trap: 'Memorise the split: 2 Results (Financial, Competitive) vs 4 Determinants (Quality, Flexibility, Resource utilisation, Innovation).',
  },
  {
    templateId: 'conc_F_vfm_3es_efficiency',
    area: 'F',
    ref: 'Area F · Not-for-Profit Value for Money (3Es)',
    type: 'single',
    marks: 2,
    source: 'acca_conceptual',
    q: 'A public hospital reduces the average cost of surgical gloves purchased while maintaining required clinical quality. Which of the 3Es of Value for Money has improved?',
    opts: [
      'Economy',
      'Efficiency',
      'Effectiveness',
      'Equity',
    ],
    ans: [0],
    exp: 'Economy = acquiring inputs of appropriate quality at the lowest possible cost. Efficiency = maximising outputs per unit of input. Effectiveness = achieving stated strategic outcomes/targets.',
    trap: 'Input purchase price = Economy; Output ÷ Input = Efficiency; Strategic goal achieved = Effectiveness.',
  },
];

// SQLite practice_questions IDs that are purely conceptual / non-duplicative with our parametric calc generators
// (Excludes ID 24 True/False and calc IDs 23, 26, 28, 34, 39 which are covered by fresh parametric generators!)
const SQLITE_CONCEPTUAL_IDS = new Set<number>([
  1, 2, 3, 4, 5, 6,     // Area A (6 verified conceptual MCQs)
  8, 11, 14, 15,        // Area B (4 verified conceptual/spreadsheet MCQs)
  18, 25,               // Area C (2 verified conceptual MCQs)
  33, 35,               // Area E (2 verified conceptual MCQs)
  40, 41, 42,           // Area F (3 verified conceptual MCQs)
]);

const LETTER_TO_IDX: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

function loadVerifiedSqliteConceptualPool(): Array<Omit<DiagnosticQuestionItem, 'id'>> {
  try {
    const db = getKnowledgeDb();
    const rows = db
      .prepare(
        `SELECT question_id, question_ref, area_code, topic, question_text, options_json, correct_answer, worked_solution, examiner_note
         FROM practice_questions
         WHERE options_json IS NOT NULL`
      )
      .all() as Array<{
      question_id: number;
      question_ref: string;
      area_code: SyllabusArea;
      topic: string;
      question_text: string;
      options_json: string;
      correct_answer: string;
      worked_solution: string;
      examiner_note: string | null;
    }>;

    const results: Array<Omit<DiagnosticQuestionItem, 'id'>> = [];
    for (const r of rows) {
      if (!SQLITE_CONCEPTUAL_IDS.has(r.question_id)) continue;
      const ansLetter = (r.correct_answer || '').trim().toUpperCase();
      if (!(ansLetter in LETTER_TO_IDX)) continue;

      let parsed: Record<string, string>;
      try {
        parsed = JSON.parse(r.options_json);
      } catch {
        continue;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      const opts = [parsed.A, parsed.B, parsed.C, parsed.D].map((s) =>
        typeof s === 'string' ? s.trim() : ''
      );
      if (opts.some((o) => !o)) continue;

      results.push({
        templateId: `sqlite_pq_${r.question_id}`,
        area: r.area_code,
        ref: `${r.question_ref} · Area ${r.area_code}`,
        type: 'single',
        marks: 2,
        source: 'sqlite_bank',
        q: r.question_text.trim(),
        opts,
        ans: [LETTER_TO_IDX[ansLetter]],
        exp: r.worked_solution.trim(),
        trap: (r.examiner_note || '').trim() || undefined,
      });
    }
    return results;
  } catch (err) {
    console.warn('[DiagnosticEngine] SQLite load fallback:', err instanceof Error ? err.message : err);
    return [];
  }
}

function chooseUnseen<T extends { templateId: string }>(
  pool: T[],
  excludeSet: Set<string>,
  rng: () => number
): T {
  const unseen = pool.filter((item) => !excludeSet.has(item.templateId));
  const candidates = unseen.length > 0 ? unseen : pool;
  return pick(candidates, rng);
}

export function generatePersonalizedDiagnostic(
  req: DiagnosticGenerateRequest
): DiagnosticGenerateResponse {
  const rawUserKey = (req.userKey || 'anonymous').trim().slice(0, 128) || 'anonymous';
  const attempt = Number.isFinite(req.attempt) && (req.attempt as number) >= 1
    ? Math.floor(req.attempt as number)
    : 1;
  const studentName = (req.studentName || '').trim().slice(0, 60) || 'ACCA Candidate';
  const excludeSet = new Set(
    Array.isArray(req.excludeIds)
      ? req.excludeIds.filter((s): s is string => typeof s === 'string').slice(0, 80)
      : []
  );

  const seedInput = `ACCA-MA-DIAG-V1::${rawUserKey}::ATTEMPT-${attempt}`;
  const seedHash = fnv1a32(seedInput);
  const rng = createRng(seedHash);

  const hashBase36 = seedHash.toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  const setCode = `DIAG-${hashBase36}-${String(attempt).padStart(2, '0')}`;

  const sqliteConceptual = loadVerifiedSqliteConceptualPool();
  const allConceptual = [...CURATED_CONCEPTUAL_POOL, ...sqliteConceptual];

  // Guarantee 1–2 Select-TWO (Zero Partial Marking) areas per diagnostic (picked deterministically per user!)
  const multiCapableAreas = SYLLABUS_AREAS.filter((area) =>
    allConceptual.some((q) => q.area === area && q.type === 'multi')
  );
  const chosenMultiAreas = new Set(
    shuffleWithRng(multiCapableAreas, rng).slice(0, Math.min(2, multiCapableAreas.length))
  );

  const questions: DiagnosticQuestionItem[] = [];

  for (const area of SYLLABUS_AREAS) {
    const areaConceptualPool = allConceptual.filter((q) => q.area === area);
    const areaCalcPool = PARAMETRIC_GENERATORS.filter((g) => g.area === area);

    // Pick conceptual (prefer Select-TWO if this area was selected for multi-response)
    let pickedConcept: Omit<DiagnosticQuestionItem, 'id'>;
    if (chosenMultiAreas.has(area)) {
      const multiPool = areaConceptualPool.filter((q) => q.type === 'multi');
      pickedConcept = chooseUnseen(multiPool, excludeSet, rng);
    } else {
      const singlePool = areaConceptualPool.filter((q) => q.type === 'single');
      pickedConcept = chooseUnseen(
        singlePool.length > 0 ? singlePool : areaConceptualPool,
        excludeSet,
        rng
      );
    }

    const conceptQ = shuffleConceptualQuestion(
      pickedConcept,
      `${pickedConcept.templateId}_${hashBase36}_a${attempt}`,
      rng
    );

    // Pick parametric calculation generator
    const pickedGen = chooseUnseen(areaCalcPool, excludeSet, rng);
    const calcQ = pickedGen.generate(rng, `${hashBase36}_a${attempt}`);

    // Alternate or vary order within each Area pair so Q1/Q2 pattern isn't predictable
    if (rng() >= 0.5) {
      questions.push(conceptQ, calcQ);
    } else {
      questions.push(calcQ, conceptQ);
    }
  }

  return {
    setCode,
    attempt,
    generatedFor: studentName,
    generatedAtIso: new Date().toISOString(),
    uniqueSeedHash: hashBase36,
    questions,
  };
}
