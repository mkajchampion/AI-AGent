import React from 'react';
import type { CustomDiagramSpec, DiagramKey } from '../types/acca';

/**
 * Infers the best built-in ACCA MA visual explanation diagram from a topic drill ID,
 * user prompt, or AI response text when the backend didn't specify one explicitly.
 */
export function inferDiagramKey(text: string, drillId?: string): DiagramKey | null {
  if (drillId) {
    const map: Record<string, DiagramKey> = {
      A1: 'anthony_hierarchy',
      A2: 'data_classification',
      A3: 'cost_behaviour',
      B1: 'sampling_methods',
      B2a: 'high_low_regression',
      B2b: 'high_low_regression',
      B3: 'normal_curve',
      C1a: 'eoq_sawtooth',
      C1c: 'ac_vs_mc',
      C2: 'ac_vs_mc',
      C3b: 'process_costing',
      D1: 'budget_master_flow',
      D3: 'budget_master_flow',
      D4a: 'npv_irr_curve',
      D4b: 'npv_irr_curve',
      E1: 'variance_tree',
      E2a: 'variance_tree',
      E2b: 'variance_tree',
      E3: 'variance_tree',
      F1: 'roi_ri_bsc',
      F2a: 'roi_ri_bsc',
      F2b: 'vfm_3es',
    };
    if (map[drillId]) return map[drillId];
  }

  const t = text.toLowerCase();
  if (/anthony|strategic.*tactical.*operational|accurate|financial vs management/i.test(t)) {
    return 'anthony_hierarchy';
  }
  if (/primary vs secondary|big data|5vs|discrete.*continuous/i.test(t)) {
    return 'data_classification';
  }
  if (/cost behaviour|stepped.*fixed|semi-variable|prime cost/i.test(t)) {
    return 'cost_behaviour';
  }
  if (/sampling|stratified|cluster sampling|multi-stage|quota/i.test(t)) {
    return 'sampling_methods';
  }
  if (/normal dist|z-table|z score|bell curve|standard deviation.*variance/i.test(t)) {
    return 'normal_curve';
  }
  if (/high-low|high low|linear regression|correlation|time series/i.test(t)) {
    return 'high_low_regression';
  }
  if (/\beoq\b|\bebq\b|re-order level|economic order|sawtooth|bulk discount/i.test(t)) {
    return 'eoq_sawtooth';
  }
  if (/absorption.*marginal|marginal.*absorption|over\/under absorption|oar/i.test(t)) {
    return 'ac_vs_mc';
  }
  if (/process costing|abnormal loss|abnormal gain|equivalent unit|joint.*product/i.test(t)) {
    return 'process_costing';
  }
  if (/cash budget|principal budget factor|flexible budget|master budget/i.test(t)) {
    return 'budget_master_flow';
  }
  if (/\bnpv\b|\birr\b|discounting|annuity|payback|time value of money/i.test(t)) {
    return 'npv_irr_curve';
  }
  if (/variance|idle time|labour rate|material usage|operating statement|reconciliation/i.test(t)) {
    return 'variance_tree';
  }
  if (/value for money|3es|economy.*efficiency.*effectiveness|fitzgerald/i.test(t)) {
    return 'vfm_3es';
  }
  if (/\broi\b|residual income|balanced scorecard|goal congruence/i.test(t)) {
    return 'roi_ri_bsc';
  }
  return null;
}

function DiagramCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="my-3 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden">
      <div className="px-3.5 py-2 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
        <span className="font-display font-bold text-xs">{title}</span>
        <span className="text-[11px] text-slate-300">{subtitle}</span>
      </div>
      <div className="p-3.5">{children}</div>
    </div>
  );
}

export function BuiltInTopicDiagram({ diagramKey }: { diagramKey: DiagramKey }) {
  switch (diagramKey) {
    case 'anthony_hierarchy':
      return (
        <DiagramCard
          title="Visual Guide: Anthony's Hierarchy & ACCURATE Information"
          subtitle="Area A1 · Management Information"
        >
          <div className="grid md:grid-cols-2 gap-3 items-center">
            <svg
              viewBox="0 0 340 175"
              className="w-full h-auto"
              role="img"
              aria-label="Anthony's Planning Hierarchy Pyramid: Strategic at top, Tactical in middle, Operational at bottom"
            >
              {/* Strategic (Top) */}
              <polygon points="170,10 112,58 228,58" fill="#C8102E" />
              <text x="170" y="38" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                STRATEGIC
              </text>
              <text x="170" y="51" textAnchor="middle" fontSize="8.5" fill="#ffe4e6">
                Board · 3–5+ yrs · External
              </text>

              {/* Tactical (Middle) */}
              <polygon points="108,63 232,63 272,111 68,111" fill="#0f172a" />
              <text x="170" y="84" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                TACTICAL (Management)
              </text>
              <text x="170" y="99" textAnchor="middle" fontSize="8.5" fill="#cbd5e1">
                Dept Managers · Budgets (1 yr) · Mixed Data
              </text>

              {/* Operational (Base) */}
              <polygon points="64,116 276,116 320,164 20,164" fill="#0284c7" />
              <text x="170" y="138" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                OPERATIONAL
              </text>
              <text x="170" y="153" textAnchor="middle" fontSize="8.5" fill="#e0f2fe">
                Supervisors · Daily Tasks · Detailed &amp; Internal
              </text>
            </svg>

            <div className="space-y-2 text-[11.5px]">
              <div className="font-bold text-slate-900">Qualities of Good Info (ACCURATE)</div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  ['A', 'Accurate (free of error)'],
                  ['C', 'Complete (all key facts)'],
                  ['C', 'Cost-beneficial (benefit > cost)'],
                  ['U', 'User-targeted (right level)'],
                  ['R', 'Relevant (aids decision)'],
                  ['A', 'Authoritative (trusted source)'],
                  ['T', 'Timely (before decision)'],
                  ['E', 'Easy to use (clear format)'],
                ].map(([letter, desc], i) => (
                  <div
                    key={i}
                    className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-1"
                  >
                    <span className="w-4 h-4 rounded bg-[#C8102E] text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                      {letter}
                    </span>
                    <span className="text-slate-700 leading-tight">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'data_classification':
      return (
        <DiagramCard
          title="Visual Guide: Data Sources & Big Data 5Vs"
          subtitle="Area A2 · Data Types"
        >
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="font-bold text-slate-900">2 × 2 Data Source Matrix</div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="p-2 rounded bg-emerald-50 border border-emerald-200">
                  <div className="font-bold text-emerald-900">Primary + Internal</div>
                  <div className="text-emerald-800">Staff survey run today</div>
                </div>
                <div className="p-2 rounded bg-sky-50 border border-sky-200">
                  <div className="font-bold text-sky-900">Primary + External</div>
                  <div className="text-sky-800">New customer market poll</div>
                </div>
                <div className="p-2 rounded bg-amber-50 border border-amber-200">
                  <div className="font-bold text-amber-900">Secondary + Internal</div>
                  <div className="text-amber-800">Past sales ledger reused</div>
                </div>
                <div className="p-2 rounded bg-rose-50 border border-rose-200">
                  <div className="font-bold text-rose-900">Secondary + External</div>
                  <div className="text-rose-800">Govt inflation statistics</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1.5">
              <div className="font-bold text-slate-900">Big Data 5Vs + Discrete vs Continuous</div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {['Volume (size)', 'Velocity (speed)', 'Variety (formats)', 'Veracity (trust)', 'Value (insight)'].map(
                  (v) => (
                    <span
                      key={v}
                      className="px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-semibold"
                    >
                      {v}
                    </span>
                  )
                )}
              </div>
              <div className="pt-1 text-[11px] text-slate-600 space-y-0.5">
                <div>
                  <strong className="text-slate-900">Discrete:</strong> Counted exact steps (e.g. 12 cars, shoe sizes).
                </div>
                <div>
                  <strong className="text-slate-900">Continuous:</strong> Measured on a scale (e.g. 64.3 kg, 12.7 sec).
                </div>
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'cost_behaviour':
      return (
        <DiagramCard
          title="Visual Guide: Cost Behaviour & Total Cost Build-Up"
          subtitle="Area A3 · Total Cost vs Activity"
        >
          <div className="space-y-3">
            <svg
              viewBox="0 0 400 100"
              className="w-full h-auto"
              role="img"
              aria-label="Four cost behaviour graphs: Fixed, Variable, Stepped Fixed, Semi-Variable"
            >
              <g transform="translate(8,4)">
                <line x1="12" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="12" y1="12" x2="12" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="12" y1="38" x2="84" y2="38" stroke="#c8102e" strokeWidth="2.5" />
                <text x="48" y="88" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e293b">
                  Fixed ($)
                </text>
              </g>
              <g transform="translate(106,4)">
                <line x1="12" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="12" y1="12" x2="12" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="12" y1="72" x2="84" y2="16" stroke="#059669" strokeWidth="2.5" />
                <text x="48" y="88" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e293b">
                  Variable ($)
                </text>
              </g>
              <g transform="translate(204,4)">
                <line x1="12" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="12" y1="12" x2="12" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
                <polyline
                  points="12,56 36,56 36,38 60,38 60,20 84,20"
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="2.5"
                />
                <text x="48" y="88" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e293b">
                  Stepped Fixed
                </text>
              </g>
              <g transform="translate(302,4)">
                <line x1="12" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="12" y1="12" x2="12" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="12" y1="50" x2="84" y2="16" stroke="#0284c7" strokeWidth="2.5" />
                <text x="48" y="88" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e293b">
                  Semi-Variable
                </text>
              </g>
            </svg>
            <div className="grid grid-cols-3 gap-1.5 text-[11px] text-center">
              <div className="p-2 rounded-lg bg-[#FEF2F2] border border-rose-200">
                <div className="font-bold text-[#9F1239]">Prime Cost</div>
                <div className="text-slate-600">Direct Mat + Lab + Exp</div>
              </div>
              <div className="p-2 rounded-lg bg-sky-50 border border-sky-200">
                <div className="font-bold text-sky-900">+ Production OH</div>
                <div className="text-slate-600">= Total Production Cost</div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900 text-white">
                <div className="font-bold">+ Non-Production OH</div>
                <div className="text-slate-300">= Total Cost</div>
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'sampling_methods':
      return (
        <DiagramCard
          title="Visual Guide: ACCA MA Sampling Methods at a Glance"
          subtitle="Area B1 · Probability vs Non-Probability"
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
            {[
              {
                name: 'Stratified (Random)',
                rule: 'Split into groups (e.g. age/dept), then sample PROPORTIONALLY from EVERY group.',
                badge: 'Random',
                color: 'border-emerald-200 bg-emerald-50/60 text-emerald-950',
              },
              {
                name: 'Systematic (Quasi)',
                rule: 'Pick a random start, then take every nth item (e.g. every 10th invoice).',
                badge: 'Quasi-Random',
                color: 'border-sky-200 bg-sky-50/60 text-sky-950',
              },
              {
                name: 'Cluster (Random)',
                rule: 'Pick 1+ whole geographic area/school at random & survey 100% of items inside it.',
                badge: 'All in Group',
                color: 'border-rose-200 bg-rose-50/60 text-rose-950',
              },
              {
                name: 'Quota (Non-Random)',
                rule: 'Interviewer chooses convenient people until group quotas are filled (bias risk).',
                badge: 'Non-Random',
                color: 'border-amber-200 bg-amber-50/60 text-amber-950',
              },
            ].map((item) => (
              <div key={item.name} className={`p-2.5 rounded-lg border ${item.color} space-y-1`}>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold">{item.name}</span>
                </div>
                <p className="leading-snug opacity-90">{item.rule}</p>
              </div>
            ))}
          </div>
        </DiagramCard>
      );

    case 'high_low_regression':
      return (
        <DiagramCard
          title="Visual Guide: High-Low & Linear Regression (y = a + bx)"
          subtitle="Area B2 · Cost Estimation & Forecasting"
        >
          <div className="grid sm:grid-cols-2 gap-3 items-center">
            <svg
              viewBox="0 0 280 140"
              className="w-full h-auto bg-white rounded-lg border border-slate-200 p-1"
              role="img"
              aria-label="Linear cost line y equals a plus b x showing intercept a and slope b between lowest and highest activity"
            >
              <line x1="36" y1="114" x2="262" y2="114" stroke="#64748b" strokeWidth="1.5" />
              <line x1="36" y1="14" x2="36" y2="114" stroke="#64748b" strokeWidth="1.5" />
              {/* Intercept */}
              <line x1="36" y1="84" x2="244" y2="26" stroke="#C8102E" strokeWidth="2.4" />
              {/* Low & High points */}
              <circle cx="78" cy="72" r="4.5" fill="#0f172a" />
              <circle cx="222" cy="32" r="4.5" fill="#059669" />
              {/* Rise / Run dashed */}
              <line x1="78" y1="72" x2="222" y2="72" stroke="#0284c7" strokeDasharray="4 3" strokeWidth="1.5" />
              <line x1="222" y1="72" x2="222" y2="32" stroke="#0284c7" strokeDasharray="4 3" strokeWidth="1.5" />
              <text x="16" y="88" fontSize="9.5" fontWeight="700" fill="#C8102E">a</text>
              <text x="62" y="92" fontSize="8.5" fontWeight="600" fill="#0f172a">Low Activity</text>
              <text x="180" y="23" fontSize="8.5" fontWeight="600" fill="#059669">High Activity</text>
              <text x="150" y="84" textAnchor="middle" fontSize="8.5" fill="#0284c7">Run (High − Low Units)</text>
              <text x="245" y="54" textAnchor="middle" fontSize="8.5" fill="#0284c7">Rise ($)</text>
              <text x="150" y="131" textAnchor="middle" fontSize="9" fontWeight="600" fill="#475569">
                Activity Volume (x)
              </text>
            </svg>
            <div className="space-y-1.5 text-xs text-slate-700">
              <div className="p-2 rounded bg-white border border-slate-200">
                <strong className="text-slate-900">Slope b (Variable Cost/u):</strong> Rise ÷ Run = (Cost at High Activity − Cost at Low Activity) ÷ (High Units − Low Units)
              </div>
              <div className="p-2 rounded bg-white border border-slate-200">
                <strong className="text-slate-900">Intercept a (Fixed Cost):</strong> Total Cost − (b × Units)
              </div>
              <div className="p-2 rounded bg-amber-50 border border-amber-200 text-amber-950 text-[11px]">
                <strong>Trap:</strong> Always pick highest &amp; lowest <strong>ACTIVITY</strong>, never highest/lowest cost — and strip stepped fixed cost jumps first!
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'normal_curve':
      return (
        <DiagramCard
          title="Visual Guide: Normal Distribution Bell Curve & ACCA Page 4 Z-Table"
          subtitle="Area B3 · Symmetry = 0.5000 Left + 0.5000 Right"
        >
          <svg
            viewBox="0 0 420 145"
            className="w-full h-auto bg-slate-950 rounded-lg"
            role="img"
            aria-label="Normal distribution bell curve showing mean at center, Page 4 table area from mean to Z, and right tail area equal to 0.5000 minus table value"
          >
            {/* Bell curve fill */}
            <path
              d="M 20,115 C 85,115 125,95 160,55 C 185,26 198,18 210,18 C 222,18 235,26 260,55 C 295,95 335,115 400,115"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
            />
            {/* Mean-to-Z shaded region */}
            <path
              d="M 210,115 L 210,18 C 222,18 235,26 260,55 L 275,74 L 275,115 Z"
              fill="#0284c7"
              fillOpacity="0.45"
            />
            {/* Right tail shaded region */}
            <path
              d="M 275,115 L 275,74 C 305,100 342,115 400,115 Z"
              fill="#fb7185"
              fillOpacity="0.65"
            />
            {/* Axes & guides */}
            <line x1="20" y1="115" x2="400" y2="115" stroke="#64748b" strokeWidth="1.2" />
            <line x1="210" y1="15" x2="210" y2="115" stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1.2" />
            <line x1="275" y1="74" x2="275" y2="115" stroke="#fb7185" strokeWidth="1.8" />
            {/* Labels */}
            <text x="120" y="96" textAnchor="middle" fontSize="10" fontWeight="700" fill="#cbd5e1">
              Left Half = 0.5000
            </text>
            <text x="242" y="92" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#bae6fd">
              Page 4
            </text>
            <text x="242" y="104" textAnchor="middle" fontSize="8.5" fill="#bae6fd">
              Table
            </text>
            <text x="336" y="88" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fda4af">
              Right Tail =
            </text>
            <text x="336" y="101" textAnchor="middle" fontSize="9" fill="#fda4af">
              0.5000 − Table
            </text>
            <text x="210" y="132" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">
              Mean (μ) · Z = 0
            </text>
            <text x="275" y="132" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fb7185">
              Target x
            </text>
            <text x="210" y="12" textAnchor="middle" fontSize="9" fill="#fbbf24">
              Z = (x − μ) ÷ σ   |   Always check σ = √Variance!
            </text>
          </svg>
        </DiagramCard>
      );

    case 'eoq_sawtooth':
      return (
        <DiagramCard
          title="Visual Guide: EOQ Cost Trade-Off & Inventory Sawtooth Cycle"
          subtitle="Area C1 · Materials Control"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <svg
              viewBox="0 0 240 130"
              className="w-full h-auto bg-white rounded-lg border border-slate-200"
              role="img"
              aria-label="EOQ Cost Curves showing Holding Cost rising linearly, Ordering Cost falling, and Total Cost reaching minimum at EOQ"
            >
              <line x1="28" y1="106" x2="224" y2="106" stroke="#64748b" strokeWidth="1.2" />
              <line x1="28" y1="14" x2="28" y2="106" stroke="#64748b" strokeWidth="1.2" />
              {/* Holding Cost */}
              <line x1="28" y1="106" x2="215" y2="34" stroke="#0284c7" strokeWidth="2" />
              {/* Ordering Cost */}
              <path d="M 42,22 Q 72,82 215,98" fill="none" stroke="#d97706" strokeWidth="2" />
              {/* Total Cost */}
              <path d="M 42,16 Q 112,56 215,24" fill="none" stroke="#C8102E" strokeWidth="2.4" />
              {/* EOQ vertical */}
              <line x1="112" y1="36" x2="112" y2="106" stroke="#059669" strokeDasharray="3 3" strokeWidth="1.6" />
              <circle cx="112" cy="73" r="3.5" fill="#059669" />
              <text x="112" y="121" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#059669">
                EOQ (Min Total Cost)
              </text>
              <text x="176" y="20" fontSize="8.5" fontWeight="700" fill="#C8102E">Total Cost</text>
              <text x="176" y="47" fontSize="8" fill="#0284c7">Holding</text>
              <text x="174" y="92" fontSize="8" fill="#d97706">Ordering</text>
            </svg>

            <svg
              viewBox="0 0 240 130"
              className="w-full h-auto bg-white rounded-lg border border-slate-200"
              role="img"
              aria-label="Inventory Sawtooth cycle showing Maximum Level, Re-Order Level, Buffer Stock, and Lead Time"
            >
              <line x1="26" y1="106" x2="224" y2="106" stroke="#64748b" strokeWidth="1.2" />
              <line x1="26" y1="14" x2="26" y2="106" stroke="#64748b" strokeWidth="1.2" />
              {/* Sawtooth */}
              <polyline
                points="26,26 112,86 112,26 198,86 198,26"
                fill="none"
                stroke="#0f172a"
                strokeWidth="2.2"
              />
              {/* ROL */}
              <line x1="26" y1="62" x2="220" y2="62" stroke="#C8102E" strokeDasharray="4 3" strokeWidth="1.4" />
              {/* Buffer */}
              <line x1="26" y1="86" x2="220" y2="86" stroke="#059669" strokeDasharray="3 3" strokeWidth="1.4" />
              <text x="165" y="22" fontSize="8.5" fontWeight="700" fill="#0f172a">Order Qty (Q)</text>
              <text x="172" y="58" fontSize="8.5" fontWeight="700" fill="#C8102E">Re-Order Level</text>
              <text x="172" y="99" fontSize="8.5" fontWeight="700" fill="#059669">Buffer / Min Stock</text>
              <text x="122" y="121" textAnchor="middle" fontSize="9" fontWeight="600" fill="#475569">
                Time (Lead Time = Order Placed → Delivered)
              </text>
            </svg>
          </div>
        </DiagramCard>
      );

    case 'ac_vs_mc':
      return (
        <DiagramCard
          title="Visual Guide: Absorption vs Marginal Costing Profit Bridge"
          subtitle="Area C2 · Why Profits Differ When Inventory Changes"
        >
          <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
              <div className="font-bold text-emerald-950">When Inventory RISES (Production &gt; Sales)</div>
              <div className="text-[11.5px] text-emerald-900">
                Absorption Costing traps fixed overhead inside unsold closing inventory → <strong>Lower expense this month → AC Profit &gt; MC Profit</strong>.
              </div>
              <div className="font-mono text-[11px] bg-white px-2 py-1 rounded border border-emerald-200 text-emerald-900">
                AC Profit = MC Profit + (Δ Inventory × Fixed OAR)
              </div>
            </div>
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 space-y-1">
              <div className="font-bold text-rose-950">When Inventory FALLS (Sales &gt; Production)</div>
              <div className="text-[11.5px] text-rose-900">
                Absorption Costing releases last period&apos;s fixed overhead from opening inventory → <strong>Higher expense this month → MC Profit &gt; AC Profit</strong>.
              </div>
              <div className="font-mono text-[11px] bg-white px-2 py-1 rounded border border-rose-200 text-rose-900">
                AC Profit = MC Profit − (Δ Inventory × Fixed OAR)
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'process_costing':
      return (
        <DiagramCard
          title="Visual Guide: Process Costing Input → Output & Abnormal Gain/Loss"
          subtitle="Area C3 · Always Value Abnormal Units at Cost per Expected Unit"
        >
          <div className="grid sm:grid-cols-3 gap-2 items-center text-xs">
            <div className="p-3 rounded-lg bg-slate-900 text-white text-center space-y-1">
              <div className="font-bold">1. Total Input</div>
              <div className="text-[11px] text-slate-300">Direct Mat + Lab + OH</div>
              <div className="text-[10.5px] text-amber-300 font-mono">Less: Normal Loss Scrap</div>
            </div>
            <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-center space-y-1">
              <div className="font-bold text-sky-950">2. Cost per Expected Unit</div>
              <div className="font-mono text-[11px] text-sky-900">
                (Total Cost − Normal Scrap) ÷ Expected Output
              </div>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1 text-[11px]">
              <div className="font-bold text-emerald-950">3. Compare Actual vs Expected</div>
              <div>• Actual &lt; Expected → <strong>Abnormal Loss</strong> (Dr P&amp;L)</div>
              <div>• Actual &gt; Expected → <strong>Abnormal Gain</strong> (Cr P&amp;L net of lost scrap)</div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'budget_master_flow':
      return (
        <DiagramCard
          title="Visual Guide: Master Budget Sequence & Cash Budget Filter"
          subtitle="Area D1–D3 · Functional Budgets → Cash Budget"
        >
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              {[
                ['1. Principal Factor', 'Usually Sales Demand'],
                ['2. Production', 'Sales + Close − Open'],
                ['3. Material & Labour', 'Usage + Close − Open'],
                ['4. Cash Budget', 'Timing of CASH ONLY'],
              ].map(([step, note], idx) => (
                <div
                  key={step}
                  className={`p-2.5 rounded-lg border ${
                    idx === 3
                      ? 'bg-[#C8102E] text-white border-[#C8102E]'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="font-bold text-[11.5px]">{step}</div>
                  <div className={`text-[10.5px] mt-0.5 ${idx === 3 ? 'text-rose-100' : 'text-slate-500'}`}>
                    {note}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-2 text-[11px]">
              <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950">
                <strong>INCLUDE in Cash Budget:</strong> Cash sales, delayed credit receipts, supplier cash payments, asset cash purchases, wages paid.
              </div>
              <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-950">
                <strong>ALWAYS EXCLUDE:</strong> Depreciation, profit/loss on asset disposal, bad debt provisions, accrued unpaid expenses.
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'npv_irr_curve':
      return (
        <DiagramCard
          title="Visual Guide: NPV Profile Curve & IRR Linear Interpolation"
          subtitle="Area D4 · Higher Discount Rate → Lower NPV"
        >
          <div className="grid sm:grid-cols-2 gap-3 items-center">
            <svg
              viewBox="0 0 280 140"
              className="w-full h-auto bg-white rounded-lg border border-slate-200"
              role="img"
              aria-label="NPV versus Discount Rate curve sloping downward and crossing zero at the Internal Rate of Return"
            >
              {/* Zero NPV horizontal axis */}
              <line x1="30" y1="84" x2="262" y2="84" stroke="#64748b" strokeWidth="1.4" />
              <line x1="30" y1="14" x2="30" y2="124" stroke="#64748b" strokeWidth="1.4" />
              {/* Curve */}
              <path d="M 46,24 Q 130,68 242,116" fill="none" stroke="#C8102E" strokeWidth="2.4" />
              {/* Rate a (positive NPV) */}
              <circle cx="88" cy="48" r="4" fill="#059669" />
              <line x1="88" y1="48" x2="88" y2="84" stroke="#059669" strokeDasharray="3 2" />
              {/* IRR */}
              <circle cx="164" cy="84" r="4.5" fill="#0f172a" />
              {/* Rate b (negative NPV) */}
              <circle cx="218" cy="106" r="4" fill="#dc2626" />
              <line x1="218" y1="84" x2="218" y2="106" stroke="#dc2626" strokeDasharray="3 2" />
              <text x="64" y="42" fontSize="8.5" fontWeight="700" fill="#059669">+NPVₐ (a%)</text>
              <text x="164" y="75" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0f172a">
                IRR (NPV = $0)
              </text>
              <text x="218" y="121" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#dc2626">
                −NPV_b (b%)
              </text>
              <text x="16" y="87" fontSize="8.5" fill="#475569">$0</text>
            </svg>
            <div className="space-y-1.5 text-xs text-slate-700">
              <div className="p-2 rounded bg-white border border-slate-200 font-mono text-[11px]">
                IRR ≈ a + [NPVₐ ÷ (NPVₐ − NPV_b)] × (b − a)
              </div>
              <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-950 text-[11px]">
                <strong>Decision Rule:</strong> Accept if <strong>NPV &gt; $0</strong> (equivalently <strong>IRR &gt; Cost of Capital</strong>).
              </div>
              <div className="p-2 rounded bg-amber-50 border border-amber-200 text-amber-950 text-[11px]">
                <strong>Double-Negative Trap:</strong> Subtracting a negative NPV_b ADDS them together: `14,000 − (−6,000) = 20,000`.
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'variance_tree':
      return (
        <DiagramCard
          title="Visual Guide: ACCA MA Variance Decomposition Tree"
          subtitle="Area E2–E3 · Flexed to Actual Output"
        >
          <div className="space-y-2 text-[11px]">
            <div className="text-center">
              <span className="inline-block px-3 py-1 rounded-lg bg-slate-900 text-white font-bold">
                Budgeted Profit → (+ Fav / − Adv Variances) → Actual Profit
              </span>
            </div>
            <div className="grid sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                <div className="font-bold text-[#C8102E]">Direct Materials</div>
                <div>• <strong>Price:</strong> Based on kg <em>Purchased</em></div>
                <div>• <strong>Usage:</strong> Based on kg <em>Used</em> vs Std kg for Actual Output</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                <div className="font-bold text-sky-800">Direct Labour</div>
                <div>• <strong>Rate:</strong> Hours <em>PAID</em></div>
                <div>• <strong>Idle Time:</strong> Idle hrs × Std Rate (always A)</div>
                <div>• <strong>Efficiency:</strong> Hours <em>WORKED</em></div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                <div className="font-bold text-emerald-800">Fixed Overheads</div>
                <div>• <strong>Expenditure:</strong> Budgeted − Actual (AC &amp; MC)</div>
                <div>• <strong>Volume (AC Only):</strong> Splits into <em>Capacity</em> + <em>Efficiency</em></div>
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    case 'roi_ri_bsc':
      return (
        <DiagramCard
          title="Visual Guide: ROI Dysfunctional Zone & Balanced Scorecard"
          subtitle="Area F1–F2 · Divisional & Strategic Performance"
        >
          <div className="space-y-3 text-xs">
            <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-900 text-[11.5px]">
                ROI vs Residual Income Decision Zone (Example: WACC 12%, Division ROI 22%)
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10.5px] text-center">
                <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-950">
                  <div className="font-bold">&lt; 12% Project</div>
                  <div>Reject (ROI &amp; RI both reject)</div>
                </div>
                <div className="p-2 rounded bg-amber-100 border border-amber-300 text-amber-950">
                  <div className="font-bold">12% – 22% (Trap Zone!)</div>
                  <div>ROI Rejects ❌ · RI Accepts ✅</div>
                </div>
                <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-950">
                  <div className="font-bold">&gt; 22% Project</div>
                  <div>Accept (ROI &amp; RI both accept)</div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] text-center">
              {[
                ['Financial', 'ROI, RI, Profit Margin', 'bg-slate-900 text-white'],
                ['Customer', 'Satisfaction, Retention', 'bg-sky-50 border border-sky-200 text-sky-950'],
                ['Internal Processes', 'Cycle Time, Defect %', 'bg-emerald-50 border border-emerald-200 text-emerald-950'],
                ['Innovation & Learning', 'Training Hrs, New Products', 'bg-amber-50 border border-amber-200 text-amber-950'],
              ].map(([title, kpi, cls]) => (
                <div key={title} className={`p-2 rounded-lg ${cls}`}>
                  <div className="font-bold">{title}</div>
                  <div className="opacity-85 text-[10px] mt-0.5">{kpi}</div>
                </div>
              ))}
            </div>
          </div>
        </DiagramCard>
      );

    case 'vfm_3es':
      return (
        <DiagramCard
          title="Visual Guide: Not-for-Profit Value for Money (The 3Es)"
          subtitle="Area F2 · Inputs → Process → Outcomes"
        >
          <div className="grid sm:grid-cols-3 gap-2 text-xs">
            <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 space-y-1">
              <div className="font-bold text-sky-950">1. Economy (Inputs)</div>
              <div className="text-[11px] text-sky-900">
                Buying inputs of the right quality at the <strong>lowest cost</strong> (e.g. cheaper surgical gloves without cutting quality).
              </div>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-1">
              <div className="font-bold text-amber-950">2. Efficiency (Output ÷ Input)</div>
              <div className="text-[11px] text-amber-900">
                Maximising output per unit of input (e.g. more patients treated per nurse hour or lower cost per treatment).
              </div>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
              <div className="font-bold text-emerald-950">3. Effectiveness (Outcomes)</div>
              <div className="text-[11px] text-emerald-900">
                Achieving the organisation&apos;s <strong>stated mission/targets</strong> (e.g. wait times under 4 weeks, exam pass rate).
              </div>
            </div>
          </div>
        </DiagramCard>
      );

    default:
      return null;
  }
}

/**
 * Renders an AI-authored custom diagram spec (flow, steps, or side-by-side compare)
 * without ever injecting raw HTML or untrusted SVG markup.
 */
export function CustomVisualDiagram({ spec }: { spec: CustomDiagramSpec }) {
  if (spec.type === 'compare' && spec.columns && spec.columns.length >= 2) {
    return (
      <DiagramCard title={spec.title} subtitle={spec.caption || 'Visual Comparison'}>
        <div
          className={`grid gap-2.5 text-xs ${
            spec.columns.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
          }`}
        >
          {spec.columns.map((col, ci) => (
            <div key={ci} className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-900 border-b border-slate-100 pb-1">
                {col.heading}
              </div>
              <ul className="space-y-1 text-[11.5px] text-slate-700">
                {col.points.map((pt, pi) => (
                  <li key={pi} className="flex items-start gap-1.5">
                    <span className="text-[#C8102E] font-bold">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DiagramCard>
    );
  }

  if (spec.steps && spec.steps.length > 0) {
    return (
      <DiagramCard title={spec.title} subtitle={spec.caption || 'Step-by-Step Visual Flow'}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {spec.steps.map((st, si) => (
            <div
              key={si}
              className="p-3 rounded-lg bg-white border border-slate-200 flex flex-col justify-between space-y-1"
            >
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#C8102E] text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                  {si + 1}
                </span>
                <span className="font-bold text-slate-900 leading-tight">{st.label}</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{st.detail}</p>
            </div>
          ))}
        </div>
      </DiagramCard>
    );
  }

  return null;
}
