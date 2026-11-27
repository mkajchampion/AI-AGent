import type {
  EssentialReading,
  ExaminerTrap,
  PlanDay,
  QuizQuestion,
  RevisionCard,
  SectionBMTQ,
  SyllabusArea,
  TopicDrill,
} from '../types/acca';

export const SYLLABUS_AREA_NAMES: Record<SyllabusArea, string> = {
  A: 'Area A · Management Info & Costs',
  B: 'Area B · Data Analysis & Forecasting',
  C: 'Area C · Cost Accounting Techniques',
  D: 'Area D · Budgeting & Investment Appraisal',
  E: 'Area E · Standard Costing & Variances',
  F: 'Area F · Performance Measurement',
};

export const PLAN_14: PlanDay[] = [
  { d: 1, a: 'A', t: "Nature of MI, ACCURATE & Anthony's Hierarchy" },
  { d: 2, a: 'A', t: 'Cost Classification, Prime Cost & Cost Behaviour' },
  { d: 3, a: 'B', t: 'Sampling Methods, Big Data 5Vs & High-Low Method' },
  { d: 4, a: 'B', t: 'Regression (r, r²), Time Series & Index Numbers' },
  { d: 5, a: 'B', t: 'Normal Distribution Z-Table, Grouped SD & Spreadsheets' },
  { d: 6, a: 'C', t: 'Materials: EOQ, Bulk Discounts, ROL & FIFO/LIFO/AVCO' },
  { d: 7, a: 'C', t: 'Labour Costing, Overheads, OAR & Over/Under Absorption' },
  { d: 8, a: 'C', t: 'Absorption vs Marginal Costing & Process Costing' },
  { d: 9, a: 'C', t: 'Joint/By-Products, Job/Service Costing, ABC & Target' },
  { d: 10, a: 'D', t: 'Functional Budgets, Cash Budgets & Flexible Budgets' },
  { d: 11, a: 'D', t: 'Time Value of Money, NPV, Annuities, Payback & IRR' },
  { d: 12, a: 'E', t: 'Material, Labour (Paid vs Worked) & Overhead Variances' },
  { d: 13, a: 'E', t: 'Sales Variances, Reconciliation & Variance Investigation' },
  { d: 14, a: 'F', t: 'Ratios, Balanced Scorecard, ROI/RI, VFM 3Es & Mock Exam' },
];

export const REVISION_CARDS: RevisionCard[] = [
  {
    a: 'A',
    tag: 'MUST MEMORISE',
    title: 'Prime Cost & Production Cost',
    formula: 'Prime Cost = Direct Materials + Direct Labour + Direct Expenses',
    plain:
      'Add only costs directly traceable to 1 unit. Factory overheads are indirect and belong in Production Cost, never Prime Cost.',
    example: 'DM $10 + DL $6 + Direct Royalty $2 = Prime Cost $18 (ignore Factory Rent $4).',
  },
  {
    a: 'B',
    tag: 'MUST MEMORISE',
    title: 'High-Low Method (y = a + bx)',
    formula:
      'Variable Cost per unit (b) = (Cost at High Activity − Cost at Low Activity) ÷ (High Activity − Low Activity)',
    plain:
      'Always pick the highest and lowest ACTIVITY (units/hours), NEVER highest/lowest cost! Strip out stepped fixed costs & inflation first.',
    example: '50u=$7,310, 26u=$6,566 → b=(7310−6566)/(50−26)=$31/u; Fixed a=7310−(31×50)=$5,760.',
  },
  {
    a: 'B',
    tag: 'GIVEN (PAGE 1)',
    title: 'Linear Regression & Correlation (r, r²)',
    formula: 'b = (nΣxy − ΣxΣy) ÷ (nΣx² − (Σx)²),   a = ȳ − bx̄',
    plain:
      'r measures straight-line strength (−1 to +1). r² (Coefficient of Determination) is the % of change in y explained by x. Never proves causation!',
    example: 'If r = 0.80, then r² = 0.64 → 64% of cost variation is explained by output.',
  },
  {
    a: 'B',
    tag: 'GIVEN (PAGE 4)',
    title: 'Normal Distribution Z-Score',
    formula: 'Z = (Target Value x − Mean μ) ÷ Standard Deviation σ',
    plain:
      'Z counts how many standard deviations x is from the mean. ACCA Page 4 table gives area from 0 to Z only! Remember each half = 0.5000. Watch Variance vs SD (σ = √Variance)!',
    example: 'μ=100, σ=15, x=124 → Z=+1.60 → Table=0.4452 → P(X>124) = 0.5000 − 0.4452 = 5.48%.',
  },
  {
    a: 'B',
    tag: 'MUST MEMORISE',
    title: 'Laspeyres, Paasche & Fisher Indices',
    formula: 'Laspeyres = (ΣP₁Q₀ ÷ ΣP₀Q₀)×100  |  Paasche = (ΣP₁Q₁ ÷ ΣP₀Q₁)×100',
    plain:
      "L = Last (Base quantities Q₀). P = Present (Current quantities Q₁). Fisher's Ideal = √(Laspeyres × Paasche).",
    example: 'If Laspeyres = 110 and Paasche = 106, Fisher = √(110 × 106) = 107.98.',
  },
  {
    a: 'C',
    tag: 'GIVEN (PAGE 1)',
    title: 'Economic Order Quantity (EOQ)',
    formula: 'EOQ = √(2 × Order Cost Co × Annual Demand D ÷ Annual Holding Cost Ch)',
    plain:
      'Finds the exact order size where annual ordering cost equals annual holding cost. For bulk discounts, compare Total Annual Cost (Purchase + Ordering + Holding) and adjust Ch if it is a % of price!',
    example: 'D=40,000, Co=$20, Ch=$2.50 → EOQ = √(2×20×40000 / 2.50) = 800 units.',
  },
  {
    a: 'C',
    tag: 'MUST MEMORISE',
    title: 'Predetermined OAR & Over/Under Absorption',
    formula: 'OAR = Budgeted OH ÷ Budgeted Activity  |  Absorbed = Actual Activity × OAR',
    plain:
      'Absorbed > Actual = Over-absorbed (Credit P&L, increases profit). Absorbed < Actual = Under-absorbed (Debit P&L, reduces profit).',
    example: 'OAR $5/hr × 2,200 actual hrs = $11,000 absorbed vs $10,400 actual → $600 Over-absorbed.',
  },
  {
    a: 'C',
    tag: 'MUST MEMORISE',
    title: 'Absorption vs Marginal Profit Difference',
    formula: 'AC Profit − MC Profit = (Closing Inventory − Opening Inventory) × Fixed OAR/unit',
    plain:
      'When inventory RISES, AC hides fixed overhead in closing stock → AC profit is HIGHER. When inventory FALLS → MC profit is HIGHER.',
    example: 'Stock rises +700 units × $6 FOAR → AC profit is $4,200 higher than MC profit.',
  },
  {
    a: 'C',
    tag: 'MUST MEMORISE',
    title: 'Process Costing: Cost per Equivalent Unit',
    formula:
      'Cost/Unit = (Total Input Cost − Scrap Value of Normal Loss) ÷ (Input Units − Normal Loss Units)',
    plain:
      'Deduct ONLY Normal Loss scrap value from input costs — NEVER abnormal loss! Abnormal loss & gain are valued at full cost per good unit.',
    example: 'Input $24,000, 1,000u, NL 40u @ $12 scrap → ($24,000−$480)/(1,000−40) = $24.50/u.',
  },
  {
    a: 'D',
    tag: 'MUST MEMORISE',
    title: 'Compounding, Discounting & Effective Annual Rate (EAR)',
    formula: 'FV = PV(1+r)ⁿ  |  PV = FV(1+r)⁻ⁿ  |  EAR = (1 + periodic r)ᵐ − 1',
    plain:
      'Compounding moves money forward; Discounting brings future cash back to today. Nominal 2%/month is NOT 24% — EAR = (1.02)¹² − 1 = 26.82%!',
    example: '$100 at 10% for 5 yrs = $100 × 1.10⁵ = $161.05.',
  },
  {
    a: 'D',
    tag: 'MUST MEMORISE',
    title: 'IRR Linear Interpolation',
    formula: 'IRR ≈ L + [ NPV_L ÷ (NPV_L − NPV_H) ] × (H − L)',
    plain:
      'Estimates the discount rate where NPV = 0. Watch the DOUBLE NEGATIVE in the denominator when NPV_H is negative!',
    example: 'At 10% NPV=+$12k, at 15% NPV=−$8k → 10% + [12/(12−(−8))]×5% = 13.0%.',
  },
  {
    a: 'E',
    tag: 'MUST MEMORISE',
    title: 'Direct Labour Rate, Idle Time & Efficiency',
    formula:
      'Rate = (SR−AR)×Hrs Paid  |  Idle = Idle Hrs×SR (A)  |  Efficiency = (Std Hrs−Hrs Worked)×SR',
    plain:
      'Rate uses Hours PAID; Efficiency uses Hours WORKED (Paid − Idle). Idle Time is ALWAYS Adverse.',
    example: 'Paid 2,100h, Idle 150h → Worked 1,950h. Std 2,000h @ $10 → Eff = (2,000−1,950)×$10 = $500 (F).',
  },
  {
    a: 'E',
    tag: 'MUST MEMORISE',
    title: 'Sales Volume Variance (AC vs MC Trap)',
    formula:
      '(Actual Sales Units − Budgeted Sales Units) × Std Profit/u (AC) OR Std Contribution/u (MC)',
    plain:
      'NEVER value Sales Volume Variance at Standard Selling Price! Match Profit (AC) or Contribution (MC).',
    example: '+200 extra units × $15 Std Contribution = $3,000 (F) under Marginal Costing.',
  },
  {
    a: 'F',
    tag: 'MUST MEMORISE',
    title: 'Divisional ROI vs Residual Income (RI)',
    formula:
      'ROI = (Controllable Profit ÷ Capital Employed)×100%  |  RI = Profit − (Assets × Cost of Cap)',
    plain:
      'High-ROI managers may reject profitable projects that beat Cost of Capital if they dilute existing ROI. RI fixes this dysfunctional trap!',
    example:
      'Div ROI 20%, Cost of Cap 12%. Project earns 16% → ROI manager rejects; RI adds +$8k so RI accepts!',
  },
];

export const TOP_12_TRAPS: ExaminerTrap[] = [
  {
    area: 'B',
    title: '1. High-Low by Cost Instead of Activity',
    detail:
      'Always choose points with highest and lowest ACTIVITY (units/hours), never highest/lowest dollar cost, and strip out stepped fixed costs first.',
  },
  {
    area: 'B',
    title: '2. Normal Table Variance vs SD & 0.50 Rule',
    detail:
      'ACCA questions love giving Variance (σ²) instead of SD (σ = √Variance). Also remember Page 4 only gives area from 0 to Z—never forget to add or subtract 0.5000.',
  },
  {
    area: 'C',
    title: '3. Bulk Discount Ch Percentage Trap',
    detail:
      'When holding cost is a % of purchase price (e.g. 10%), you MUST recalculate Ch using the discounted price for each discount tier.',
  },
  {
    area: 'C',
    title: '4. Overtime Premium & Idle Time',
    detail:
      'General overtime premium and ALL idle time are Indirect Production Overheads. Only basic pay for direct production hours (or customer-specific OT) is Direct Labour.',
  },
  {
    area: 'C',
    title: '5. Absorbed OH Uses ACTUAL Activity',
    detail:
      'Absorbed OH = Predetermined OAR × ACTUAL activity (never budgeted activity). Over-absorbed = Credit P&L.',
  },
  {
    area: 'C',
    title: '6. Process Costing Abnormal Loss Scrap',
    detail:
      'NEVER deduct abnormal loss scrap value when calculating cost per equivalent unit—only deduct Normal Loss scrap value.',
  },
  {
    area: 'D',
    title: '7. Cash Budget Depreciation & Timing',
    detail:
      'Depreciation is a non-cash expense and NEVER enters a cash budget. Watch credit sales collection lags and settlement discounts!',
  },
  {
    area: 'D',
    title: '8. Flexing Fixed Costs',
    detail:
      'A flexible budget flexes variable costs and revenue to actual activity—NEVER flex fixed costs unless a step-cost threshold is crossed.',
  },
  {
    area: 'D',
    title: '9. IRR Double-Negative Denominator',
    detail:
      'In L + [N_L ÷ (N_L − N_H)]×(H−L), if N_H is −$8,000, then N_L − (−8,000) = N_L + 8,000.',
  },
  {
    area: 'E',
    title: '10. Labour Hours Paid vs Hours Worked',
    detail:
      'Rate variance uses Hours Paid; Efficiency variance uses Hours Worked (Paid minus Idle).',
  },
  {
    area: 'E',
    title: '11. Marginal Costing Fixed OH Volume',
    detail:
      'Under Marginal Costing there is NO Fixed Overhead Volume Variance—only Fixed Overhead Expenditure Variance.',
  },
  {
    area: 'F',
    title: '12. Zero Partial Marking in CBE',
    detail:
      'For "Select TWO" or Matrix questions, 1 right + 1 wrong = 0 marks out of 2. Always verify every option!',
  },
];

export const ESSENTIAL_READING_BANK: Record<SyllabusArea, EssentialReading> = {
  A: {
    title: 'Area A: Nature, Source & Purpose of Management Information',
    checklist: [
      'Financial accounts = historical, statutory, external; Management accounts = forward-looking, flexible, internal.',
      'ACCURATE: Accurate, Complete, Cost-beneficial, User-targeted, Relevant, Authoritative, Timely, Easy to use.',
      "Anthony's Hierarchy: Strategic (long-term, senior), Tactical (medium-term, middle), Operational (day-to-day, junior).",
      'Big Data 5Vs: Volume, Velocity, Variety, Veracity, Value.',
      'Responsibility Centres: Cost (costs only), Revenue (sales only), Profit (rev & costs), Investment (profit + capital/ROI).',
    ],
    formulas: [
      ['Prime Cost', 'DM + DL + Direct Expenses', 'MUST MEMORISE'],
      ['Conversion Cost', 'Direct Labour + Production Overheads', 'MUST MEMORISE'],
      ['Total Production Cost', 'Prime Cost + Production Overheads', 'MUST MEMORISE'],
    ],
  },
  B: {
    title: 'Area B: Data Analysis & Statistical Techniques',
    checklist: [
      'Sampling: Random (unbiased), Stratified (proportional subgroups), Systematic (every nth), Cluster (all in 1 chosen group), Quota (non-random street).',
      'High-Low: Pick highest/lowest ACTIVITY; adjust stepped fixed costs & inflation first.',
      'Time Series: Additive Y = T + S (seasonally adjusted = Y − S); Multiplicative Y = T × S (seasonally adjusted = Y ÷ S).',
      'Spreadsheets: $B$1 locks both column & row (absolute reference); watch n-count & ^0.5 square-root traps.',
      'Normal Distribution: Symmetrical around μ (0.50 each side); Upper Quartile Z ≈ +0.67; 95% within ±1.96σ.',
    ],
    formulas: [
      ['High-Low b', '(High Cost − Low Cost) ÷ (High Activity − Low Activity)', 'MUST MEMORISE'],
      ['Regression b & r', 'Given on Official Formulae Sheet Page 1', 'GIVEN (PAGE 1)'],
      ['Laspeyres / Paasche', '(ΣP₁Q₀÷ΣP₀Q₀)×100  /  (ΣP₁Q₁÷ΣP₀Q₁)×100', 'MUST MEMORISE'],
      ['Normal Z-Score', 'Z = (x − μ) ÷ σ  (use √Variance if σ² given)', 'MUST MEMORISE'],
    ],
  },
  C: {
    title: 'Area C: Cost Accounting Techniques',
    checklist: [
      'FIFO vs LIFO vs AVCO: Under rising prices, FIFO gives highest closing inventory & highest profit; LIFO gives lowest.',
      'Inventory Control: ROL = Max Usage × Max Lead Time; Free Stock = Physical + On Order − Allocated.',
      'Labour Ratios: Efficiency = Std Hrs/Actual Hrs; Capacity = Actual Hrs/Budgeted Hrs; Prod Vol = Efficiency × Capacity.',
      'Process Costing: Expected Output = Input − Normal Loss; Joint Costs apportioned by physical units or NRV at split-off; deduct by-product revenue from joint cost.',
      'Modern Techniques: ABC (cost drivers), Target Cost = Market Price − Desired Margin, TQM (Prevention, Appraisal, Internal & External Failure), CVP Break-even = Fixed Costs ÷ Contribution/u.',
    ],
    formulas: [
      ['EOQ', '√(2 × Co × D ÷ Ch)', 'GIVEN (PAGE 1)'],
      ['Average Inventory', 'Buffer Stock + (Order Qty ÷ 2)', 'MUST MEMORISE'],
      ['AC − MC Profit Diff', '(Closing Stock − Opening Stock) × Fixed OAR/unit', 'MUST MEMORISE'],
      ['Break-Even Units', 'Total Fixed Costs ÷ Contribution per Unit', 'MUST MEMORISE'],
    ],
  },
  D: {
    title: 'Area D: Budgeting & Capital Investment Appraisal',
    checklist: [
      'Principal Budget Factor (usually sales) MUST be budgeted first.',
      'Production Budget = Sales + Closing Inventory − Opening Inventory.',
      'Cash Budgets exclude depreciation & notional costs; adjust for receivables lag & settlement discounts.',
      'Relevant Cash Flows: Future, incremental cash flows + opportunity costs. Ignore sunk costs & apportioned fixed overheads.',
      'Delayed Annuity (e.g., Yr 3–6): (6-yr Annuity Factor − 2-yr Annuity Factor) × Annual Cash Flow.',
    ],
    formulas: [
      ['Compounding / Discounting', 'FV = PV(1+r)ⁿ  |  PV = FV(1+r)⁻ⁿ', 'MUST MEMORISE'],
      ['Effective Annual Rate', 'EAR = (1 + r_periodic)ᵐ − 1', 'MUST MEMORISE'],
      ['Perpetuity (T1→∞)', 'Annual Cash Flow ÷ r', 'MUST MEMORISE'],
      ['IRR Interpolation', 'L + [N_L ÷ (N_L − N_H)] × (H − L)', 'MUST MEMORISE'],
    ],
  },
  E: {
    title: 'Area E: Standard Costing & Variance Analysis',
    checklist: [
      'Standards: Ideal (perfect, demotivating), Attainable (best for motivation), Current (unchanged), Basic (long-term benchmark).',
      'Material Price Variance calculated on quantity PURCHASED if stock is valued at standard cost.',
      'Labour Rate uses Hours Paid; Idle Time = Idle Hrs × SR (always A); Efficiency uses Hours Worked.',
      'Marginal Costing has NO Fixed OH Volume Variance and values Sales Volume at Standard Contribution/unit.',
      'Investigate variances based on materiality, controllability, trend, interdependence (e.g. cheap material → adverse usage), and cost vs benefit.',
    ],
    formulas: [
      ['Material Price / Usage', '(SP−AP)×AQ  |  (SQ−AQ)×SP', 'MUST MEMORISE'],
      ['Fixed OH Volume', '(Actual Output − Budgeted Output) × FOAR/unit (AC only)', 'MUST MEMORISE'],
      ['Operating Statement', 'Budgeted Profit ± Sales Variances ± Cost Variances = Actual Profit', 'MUST MEMORISE'],
    ],
  },
  F: {
    title: 'Area F: Performance Measurement',
    checklist: [
      'ROCE = Operating Profit ÷ Capital Employed = Operating Profit Margin × Asset Turnover.',
      'Balanced Scorecard (Kaplan & Norton): Financial, Customer, Internal Business Processes, Innovation & Learning.',
      'Fitzgerald & Moon Building Blocks (Services): Dimensions (2 Results + 4 Determinants), Standards, Rewards.',
      'Not-for-Profit Value for Money (3Es): Economy (input cost), Efficiency (output/input), Effectiveness (achieving goals).',
      'Benchmarking: Internal, Competitive, Functional, Strategic. Prevent short-termism with non-financial KPIs & balanced incentives.',
    ],
    formulas: [
      ['ROI', '(Controllable Profit ÷ Capital Employed) × 100%', 'MUST MEMORISE'],
      ['Residual Income (RI)', 'Controllable Profit − (Capital Employed × Cost of Capital)', 'MUST MEMORISE'],
      ['Current / Quick Ratio', 'CA ÷ CL  |  (CA − Inventory) ÷ CL', 'MUST MEMORISE'],
    ],
  },
};

export const TOPIC_DRILLS: TopicDrill[] = [
  { id: 'A1', area: 'A', label: "A1 · Accounting for Management (ACCURATE & Anthony's Hierarchy)", prompt: "Explain A1 Accounting for Management (Financial vs Management accounts, ACCURATE qualities, and Anthony's Strategic/Tactical/Operational hierarchy) with a clickable 2-mark MCQ." },
  { id: 'A2', area: 'A', label: 'A2 · Sources of Data, Discrete/Continuous & Big Data 5Vs', prompt: 'Explain A2 Sources of Data (Primary vs Secondary, Internal vs External, Discrete vs Continuous, and Big Data 5Vs) and quiz me with a clickable 2-mark MCQ.' },
  { id: 'A3', area: 'A', label: 'A3 · Cost Classification, Prime Cost & Cost Behaviour Diagrams', prompt: 'Explain Fixed, Variable, Stepped & Semi-Variable cost behaviour and Prime Cost vs Production Overheads with a 2-mark MCQ.' },
  { id: 'A4', area: 'A', label: 'A4 · Presenting Management Information (Charts, Tables & Reports)', prompt: 'Explain A4 Presenting Information (bar charts, pie charts, scatter diagrams, tables & reports) and test me with a 2-mark MCQ.' },
  { id: 'B1', area: 'B', label: 'B1 · Sampling Methods (Stratified, Cluster, Quota & Systematic)', prompt: 'Compare all ACCA MA Sampling Methods (Random, Stratified, Systematic, Multistage, Cluster, Quota) and quiz me with a clickable 2-mark MCQ.' },
  { id: 'B2a', area: 'B', label: 'B2 · High-Low Method & Linear Regression (r, r² & Extrapolation)', prompt: 'Walk through the High-Low method (stepped fixed cost & inflation traps) and Linear Regression (a, b, r, r²) with beginner formula breakdowns and a 2-mark MCQ.' },
  { id: 'B2b', area: 'B', label: 'B2 · Time Series (Additive vs Multiplicative) & Index Numbers', prompt: 'Explain Time Series (Additive Y=T+S vs Multiplicative Y=T×S) and Laspeyres, Paasche & Fisher Index Numbers with a clickable 2-mark MCQ.' },
  { id: 'B3', area: 'B', label: 'B3 · Mean, Grouped SD, CV, Expected Value & Normal Z-Table', prompt: 'Quiz me with a clickable 2-mark Normal Distribution Z-Table question covering the 0.50 symmetry rule and Variance vs SD trap.' },
  { id: 'B4', area: 'B', label: 'B4 · Spreadsheets ($B$1 Absolute Refs, Formulas & What-If)', prompt: 'Explain B4 Spreadsheets ($B$1 absolute vs relative referencing, formula traps, what-if analysis) with a 2-mark MCQ.' },
  { id: 'C1a', area: 'C', label: 'C1 · Materials (EOQ, EBQ, Bulk Discounts, ROL & FIFO/LIFO/AVCO)', prompt: 'Walk through EOQ, Bulk Discount holding-cost traps, Inventory Control Levels (ROL, Max, Free Stock), and FIFO/LIFO/AVCO under rising prices with a 2-mark MCQ.' },
  { id: 'C1b', area: 'C', label: 'C1 · Labour Costing (OT Premium, Idle Time & Efficiency Ratios)', prompt: 'Explain Direct vs Indirect Labour (Overtime Premium & Idle Time rules) plus Efficiency, Capacity, and Production Volume ratios with a 2-mark MCQ.' },
  { id: 'C1c', area: 'C', label: 'C1 · Overheads (Allocation, Reapportionment, OAR & Over/Under)', prompt: 'Explain Overhead Allocation, Apportionment, Predetermined OAR, and Over/Under Absorption P&L rules with a clickable 2-mark MCQ.' },
  { id: 'C2', area: 'C', label: 'C2 · Absorption Costing vs Marginal Costing Profit Reconciliation', prompt: 'Compare Absorption Costing vs Marginal Costing profit when inventory rises or falls, with a beginner formula walkthrough and 2-mark MCQ.' },
  { id: 'C3a', area: 'C', label: 'C3 · Job, Batch & Service Costing (Mark-up vs Margin)', prompt: 'Explain Job, Batch, and Service Costing (composite cost units and Mark-up vs Margin traps) with a clickable 2-mark MCQ.' },
  { id: 'C3b', area: 'C', label: 'C3 · Process Costing, Equivalent Units & Joint/By-Products', prompt: 'Explain Process Costing (Normal vs Abnormal Loss/Gain, scrap value rules) and Joint/By-Product apportionment with a clickable 2-mark MCQ.' },
  { id: 'C4', area: 'C', label: 'C4 · Alternative Costing (ABC, Target, Life Cycle, TQM & CVP)', prompt: 'Summarise ABC, Target Costing, Life Cycle Costing, TQM (4 quality costs), and CVP Break-even with a clickable 2-mark MCQ.' },
  { id: 'D1', area: 'D', label: 'D1–D2 · Principal Budget Factor, Functional & Cash Budgets', prompt: 'Explain the Principal Budget Factor, Production & Material Purchases budgets, and Cash Budget traps (depreciation & credit timing) with a 2-mark MCQ.' },
  { id: 'D3', area: 'D', label: 'D3 · Flexible Budgets vs Fixed Budgets & Budgetary Control', prompt: 'Quiz me on Flexible vs Fixed Budget control variances and explain why fixed costs are never flexed unless a step threshold is crossed.' },
  { id: 'D4a', area: 'D', label: 'D4 · Time Value of Money (Compounding, Discounting & EAR)', prompt: 'Explain Compounding vs Discounting and Nominal vs Effective Annual Rate (EAR) for a first-time learner with a clickable 2-mark MCQ.' },
  { id: 'D4b', area: 'D', label: 'D4 · Investment Appraisal (NPV, Delayed Annuities, Payback & IRR)', prompt: 'Explain Relevant Cash Flows, NPV, Delayed Annuities, Discounted Payback, and IRR Linear Interpolation (double-negative trap) with a clickable 2-mark MCQ.' },
  { id: 'D5', area: 'D', label: 'D5–D6 · Behavioural Aspects (Top-Down, Bottom-Up & Motivation)', prompt: 'Explain Top-Down vs Bottom-Up budgeting, budgetary slack, controllable costs, and managerial motivation with a 2-mark MCQ.' },
  { id: 'E1', area: 'E', label: 'E1 · Standard Costing Systems (Ideal, Attainable, Current & Basic)', prompt: 'Explain Ideal, Attainable, Current, and Basic standards and standard cost cards under AC vs MC with a 2-mark MCQ.' },
  { id: 'E2a', area: 'E', label: 'E2 · Direct Material & Direct Labour Variances (Paid vs Worked)', prompt: 'Quiz me on Material Price/Usage and Labour Rate (Paid), Idle Time, and Efficiency (Worked) variances with beginner formula breakdowns.' },
  { id: 'E2b', area: 'E', label: 'E2 · Variable OH, Fixed OH & Sales Variances (AC vs MC)', prompt: 'Explain Variable OH, Fixed OH (Expenditure vs Volume/Capacity/Efficiency), and Sales Price/Volume variances under AC vs MC with a 2-mark MCQ.' },
  { id: 'E3', area: 'E', label: 'E3 · Operating Statement Reconciliation & Variance Investigation', prompt: 'Explain Budgeted-to-Actual Profit Reconciliation (including working backwards) and Variance Investigation rules with a 2-mark MCQ.' },
  { id: 'F1', area: 'F', label: 'F1 · Financial Ratios & Balanced Scorecard (4 Perspectives)', prompt: "Explain Key Financial Ratios (ROCE, Margin, Asset Turnover, Current/Quick, Gearing) and Kaplan & Norton's 4 Balanced Scorecard perspectives with a 2-mark MCQ." },
  { id: 'F2a', area: 'F', label: 'F2 · Divisional Performance (ROI vs Residual Income Trap)', prompt: 'Give me a clickable Divisional ROI vs Residual Income dysfunctional decision trap MCQ and explain why RI improves goal congruence.' },
  { id: 'F2b', area: 'F', label: 'F2 · Service & NFP Performance (Value for Money 3Es)', prompt: "Explain Value for Money (Economy, Efficiency, Effectiveness) for Not-for-Profit organisations and Fitzgerald & Moon's Building Blocks with a 2-mark MCQ." },
  { id: 'F3', area: 'F', label: 'F3–F4 · Cost Reduction, Benchmarking & Short-Termism', prompt: 'Explain Value Analysis, Benchmarking types (Internal, Competitive, Functional, Strategic), and preventing Short-Termism with a 2-mark MCQ.' },
];

export const EXAM_KIT_BANK: QuizQuestion[] = [
  { id: 'kA1', area: 'A', ref: 'Kaplan Q1', type: 'single', q: "Which level of Anthony's hierarchy is primarily concerned with long-term direction, external data, and summarised reports?", opts: ['Operational planning', 'Tactical planning', 'Strategic planning', 'Budgetary control'], ans: [2], exp: 'Strategic planning is performed by senior management using summarised, forward-looking, largely external data.', trap: 'Do not confuse Tactical (medium-term resource allocation) with Strategic (long-term objectives).' },
  { id: 'kA2', area: 'A', ref: 'BPP Kit A3', type: 'single', q: 'A batch incurs direct materials $12,000, direct labour $8,000, factory supervisor salary $4,000, and direct patent royalties (per unit produced) $1,500. What is the Prime Cost?', opts: ['$20,000', '$21,500', '$24,000', '$25,500'], ans: [1], exp: 'Prime Cost = Direct Materials ($12,000) + Direct Labour ($8,000) + Direct Expenses/Royalties ($1,500) = $21,500.', trap: 'Factory supervisor salary is an Indirect Production Overhead—never part of Prime Cost!' },
  { id: 'kA3', area: 'A', ref: 'Kaplan Q10', type: 'multi', q: 'Select TWO responsibilities of a divisional Investment Centre manager (Zero Partial Marking):', opts: ['Controlling divisional operating costs and revenues', 'Making capital investment decisions for the division', 'Setting group-wide statutory corporation tax policy', 'Approving external dividend payments to group shareholders'], ans: [0, 1], exp: 'An investment centre manager controls divisional costs, revenues, AND capital asset investments (measured via ROI or RI). Statutory tax policy and group dividends are Head Office / Board responsibilities.', trap: 'Zero Partial Marking: selecting only 1 right or adding a wrong option scores 0 out of 2 marks.' },
  { id: 'kB1', area: 'B', ref: 'BPP Kit B1', type: 'single', q: 'A researcher selects one secondary school at random and then surveys EVERY pupil in that school. Which sampling method is this?', opts: ['Stratified random sampling', 'Systematic sampling', 'Cluster sampling', 'Quota sampling'], ans: [2], exp: 'Cluster sampling randomly selects one (or a few) whole natural groups/clusters and surveys EVERY member inside the chosen cluster.', trap: 'Stratified takes a proportional sample from EVERY group; Cluster surveys ALL members of selected group(s).' },
  { id: 'kB2', area: 'B', ref: 'Kaplan High-Low', type: 'single', q: 'Monthly output and total cost observations are: 26 units ($6,566), 30 units ($6,510), 48 units ($7,380), and 50 units ($7,310). Using the high-low method, what is the variable cost per unit?', opts: ['$31.00', '$34.00', '$48.33', '$29.50'], ans: [0], exp: 'Pick highest & lowest ACTIVITY: 50u ($7,310) and 26u ($6,566). b = ($7,310 − $6,566) ÷ (50 − 26) = $744 ÷ 24 = $31.00/unit.', trap: 'NEVER pick 48u ($7,380) and 30u ($6,510) just because their costs are highest/lowest!' },
  { id: 'kB3', area: 'B', ref: 'BPP Normal Dist', type: 'single', q: 'A normal distribution has mean 200 and VARIANCE 100. What is the probability of a value exceeding 215? (Z=1.50 gives Page 4 table value 0.4332)', opts: ['43.32%', '6.68%', '93.32%', '15.87%'], ans: [1], exp: 'Standard deviation σ = √100 = 10. Z = (215 − 200) ÷ 10 = +1.50. Right tail = 0.5000 − 0.4332 = 0.0668 (6.68%).', trap: 'Examiner Trap: Variance is σ²! Dividing by 100 instead of √100 = 10 is the #1 error.' },
  { id: 'kB4', area: 'B', ref: 'Kaplan Q104', type: 'single', q: 'Time series trend Y = 500 + 20x (where Jan 20X1 is x = 1). Seasonal variation for March is −$40 (additive). What is the forecast for March 20X2?', opts: ['$760', '$740', '$800', '$840'], ans: [0], exp: 'Jan 20X1 = 1 → Jan 20X2 = 13 → March 20X2 = 15. Trend = 500 + 20(15) = 800. Forecast = 800 − 40 = $760.', trap: 'Count carefully! Jan 20X1 = 1 means 12 months later Jan 20X2 = 13, not 12.' },
  { id: 'kC1', area: 'C', ref: 'Kaplan Q245', type: 'single', q: "Charleville incurs joint costs of $277,000 producing P1 (10,000 units @ $18), P2 (20,000 units @ $25), P3 (20,000 units @ $20), and a by-product (3,500 units @ $2). By-product revenue reduces joint costs. Using the sales value of production basis, what is P3's cost per unit?", opts: ['$4.70', '$4.80', '$5.00', '$5.10'], ans: [2], exp: 'By-product rev = 3,500 × $2 = $7,000 → Net Joint Cost = $270,000. Sales values: P1=$180,000, P2=$500,000, P3=$400,000 (Total $1,080,000). P3 share = (400,000 ÷ 1,080,000) × $270,000 = $100,000 ÷ 20,000 units = $5.00/unit.', trap: 'Always deduct by-product revenue from joint costs BEFORE apportioning to main products.' },
  { id: 'kC2', area: 'C', ref: 'Kaplan Q246', type: 'single', q: 'A job has a prime cost of $6,840 and uses 156 direct labour hours. Budgeted fixed production overheads are $300,000 for 60,000 budgeted direct labour hours and are absorbed on a direct labour hour basis (there are no other overheads). The company prices jobs at a 20% mark-up on total cost. What is the selling price of the job?', opts: ['$7,620', '$8,382', '$9,144', '$9,525'], ans: [2], exp: 'OAR = $300,000 ÷ 60,000 hrs = $5.00/hr. Absorbed fixed OH = 156 × $5 = $780. Total Cost = $6,840 + $780 = $7,620. Selling Price (20% mark-up) = $7,620 × 1.20 = $9,144.', trap: 'Distinguish 20% mark-up on cost (× 1.20 = $9,144) from 20% profit margin on selling price (÷ 0.80 = $9,525).' },
  { id: 'kC3', area: 'C', ref: 'BPP Q8a.17', type: 'single', q: 'Input is 10,000 kg costing $150,000 in total; normal loss is 12% of input (scrap value $5/kg); actual output is 9,200 kg. What is the net credit to the Statement of Profit or Loss from the Abnormal Gain account (to the nearest $)?', opts: ['$4,260', '$4,545', '$4,818', '$6,818'], ans: [1], exp: 'Normal loss = 1,200 kg (scrap $6,000). Expected output = 8,800 kg → Abnormal Gain = 400 kg. Cost/kg = ($150,000 − $6,000) ÷ 8,800 = $16.3636. Net P&L credit = 400 × ($16.3636 − $5 lost scrap) = $4,545.45 ≈ $4,545.', trap: 'Debit the Abnormal Gain account with the lost scrap value ($5/kg) before transferring the net gain to P&L!' },
  { id: 'kC4', area: 'C', ref: 'Kaplan Q159', type: 'single', q: 'During a period of steadily RISING purchase prices, which inventory valuation method produces the HIGHEST closing inventory valuation and HIGHEST profit?', opts: ['LIFO', 'FIFO', 'Cumulative Weighted Average', 'Periodic Weighted Average'], ans: [1], exp: 'Under FIFO, oldest (cheapest) items go to Cost of Sales, leaving the newest (most expensive) items in Closing Inventory → lowest CoS and highest Profit.', trap: 'Students often reverse FIFO and LIFO—remember FIFO = First In (cheap) goes to CoS.' },
  { id: 'kD1', area: 'D', ref: 'BPP Q12b.16', type: 'single', q: 'An account pays 2% interest per month, compounded monthly. What is the Effective Annual Rate (EAR)?', opts: ['24.00%', '25.44%', '26.82%', '27.12%'], ans: [2], exp: 'EAR = (1 + 0.02)¹² − 1 = 1.26824 − 1 = 26.82%.', trap: 'Never just multiply 2% × 12 = 24%—that is the nominal rate, ignoring interest-on-interest!' },
  { id: 'kD2', area: 'D', ref: 'Kaplan Cash Budget', type: 'multi', q: "Which TWO of the following items are EXCLUDED from a company's monthly cash budget? (Zero Partial Marking)", opts: ['Depreciation of factory machinery', 'Cash receipts from credit customers', 'Profit on disposal of a non-current asset', 'Purchase of a new delivery van for cash'], ans: [0, 2], exp: 'Depreciation and profit (or loss) on disposal of non-current assets are non-cash accounting entries and are ALWAYS excluded from a cash budget. Cash receipts from customers and cash asset purchases are real cash flows and must be included.', trap: 'Non-cash items (depreciation, profit/loss on disposal, bad debt provisions) NEVER appear in a cash budget!' },
  { id: 'kD3', area: 'D', ref: 'BPP DCF Q12b.19', type: 'single', q: 'A project has NPV = +$14,000 at 10% and NPV = −$6,000 at 15%. What is the estimated IRR using linear interpolation?', opts: ['12.14%', '13.50%', '14.20%', '18.75%'], ans: [1], exp: 'IRR ≈ 10% + [14,000 ÷ (14,000 − (−6,000))] × (15% − 10%) = 10% + (14,000 ÷ 20,000) × 5% = 10% + 3.5% = 13.50%.', trap: 'Double negative! 14,000 − (−6,000) = 20,000 (not 8,000).' },
  { id: 'kE1', area: 'E', ref: 'BPP Q14a.11', type: 'single', q: 'Standard direct labour is 3 hours/unit at $10/hr. Actual results: 5,500 units produced, 14,000 hours worked (no idle time), wages paid $176,000. What are the Labour Rate and Labour Efficiency variances?', opts: ['$26,000 A & $25,000 F', '$36,000 A & $25,000 F', '$36,000 A & $10,000 F', '$26,000 A & $10,000 F'], ans: [1], exp: 'Rate: 14,000h should cost $140,000 vs $176,000 paid = $36,000 (A). Efficiency: 5,500u × 3h = 16,500 std hrs vs 14,000 worked = 2,500h (F) × $10 = $25,000 (F).', trap: 'Always flex standard hours to ACTUAL production (5,500 units), not budgeted production!' },
  { id: 'kE2', area: 'E', ref: 'BPP Q14a.12', type: 'single', q: 'Under standard absorption costing, budgeted fixed production overheads are $125,000 for 25,000 budgeted labour hours. Actual hours worked are 24,000 and standard hours for actual production are 27,000. What is the Fixed Overhead Capacity Variance?', opts: ['$5,000 Adverse', '$5,000 Favourable', '$10,000 Adverse', '$10,000 Favourable'], ans: [0], exp: 'FOAR = $125,000 ÷ 25,000 = $5/hr. Capacity = (Actual Hrs 24,000 − Budgeted Hrs 25,000) × $5 = $5,000 (A).', trap: 'Capacity compares Actual vs Budgeted hours; Efficiency compares Standard vs Actual hours. (Exists only under Absorption Costing!)' },
  { id: 'kE3', area: 'E', ref: 'BPP Q14a.8', type: 'single', q: 'Which of the following statements about an ADVERSE direct material total cost variance is TRUE?', opts: ['Both price and usage variances must be adverse', 'It can be a combination of a favourable price variance and a larger adverse usage variance', 'Both price and usage variances must be favourable', 'The usage variance must always be larger than the price variance'], ans: [1], exp: 'An overall adverse variance can arise when a smaller favourable price variance is outweighed by a larger adverse usage variance (classic variance interdependence!).', trap: 'Cheap poor-quality material often causes Favourable Price + larger Adverse Usage.' },
  { id: 'kF1', area: 'F', ref: 'Kaplan ROI/RI', type: 'single', q: 'Division X has ROI of 22% (company cost of capital 12%). A new project earns 17% ROI. What will happen if the manager is judged solely on ROI vs RI?', opts: ['Accepted under ROI, rejected under RI', 'Rejected under ROI, accepted under RI', 'Accepted under both', 'Rejected under both'], ans: [1], exp: "17% < 22% dilutes Division X's ROI so an ROI-judged manager rejects it, even though 17% > 12% adds positive Residual Income and shareholder wealth!", trap: 'Classic dysfunctional decision-making trap—RI promotes goal congruence.' },
  { id: 'kF2', area: 'F', ref: 'Kaplan NFP VFM', type: 'single', q: 'A public hospital reduces the cost of purchasing surgical gloves without lowering quality. Which VFM "E" is improved?', opts: ['Economy', 'Efficiency', 'Effectiveness', 'Equity'], ans: [0], exp: 'Economy = acquiring inputs of appropriate quality at minimum cost. Efficiency = output per input. Effectiveness = achieving objectives.', trap: 'Input cost = Economy; Output/Input ratio = Efficiency; Target achieved = Effectiveness.' },
  { id: 'kF3', area: 'F', ref: 'BPP BSC', type: 'multi', q: "Select TWO non-financial perspectives in Kaplan & Norton's Balanced Scorecard (Zero Partial Marking):", opts: ['Financial perspective', 'Customer perspective', 'Internal business processes perspective', 'Shareholder wealth perspective'], ans: [1, 2], exp: 'The 4 perspectives are Financial (financial) plus Customer, Internal Business Processes, and Innovation & Learning (3 non-financial).', trap: 'Read carefully: the question asks for TWO NON-FINANCIAL perspectives!' },
  { id: 'kA4', area: 'A', ref: 'Kaplan Q14', type: 'single', q: 'Which statement accurately defines SECONDARY data?', opts: ['Data collected specifically for the current investigation', 'Data originally collected for another purpose and reused', 'Data collected exclusively from internal ledgers', 'Data that has never been processed into information'], ans: [1], exp: 'Secondary data is data that already exists because it was originally collected for a different purpose (e.g., government statistics, trade journals).', trap: 'Do not confuse Secondary data with External data—secondary data can be internal OR external.' },
  { id: 'kA5', area: 'A', ref: 'Kaplan Q12', type: 'single', q: 'In a paint factory, paint is mixed in Mixing, coloured in Colour-Adding, and only poured into 1-litre tins in Pouring. Why is a "1-litre tin" NOT a suitable cost unit for the Mixing department?', opts: ['Tins are too expensive', 'The paint is not poured into tins until after the Colour-Adding department', 'Mixing is a profit centre', 'Cost units only apply to services'], ans: [1], exp: 'At the Mixing stage the paint is still bulk liquid (measured in litres), not yet in tins—so a litre is the appropriate cost unit for Mixing.', trap: 'Match the cost unit to the physical output at THAT specific cost centre.' },
  { id: 'kB5', area: 'B', ref: 'ACCA Exam Report', type: 'single', q: 'The correlation coefficient between machine hours and electricity cost is r = 0.85. What percentage of the variation in electricity cost is explained by machine hours?', opts: ['85.00%', '72.25%', '92.20%', '15.00%'], ans: [1], exp: 'Coefficient of determination r² = (0.85)² = 0.7225 = 72.25%. The remaining 27.75% is due to other factors.', trap: 'Never quote r (85%) as the percentage explained—you MUST square it to get r²!' },
  { id: 'kB6', area: 'B', ref: 'ACCA Exam Report', type: 'single', q: 'In an Excel spreadsheet, which IF formula is syntactically VALID to display "Adverse" if cell C5 is negative and "Favourable" otherwise?', opts: ['=IF(C5<0, Adverse, Favourable)', '=IF(C5<0, "Adverse", "Favourable")', '=IF(C5<0; Adverse; Favourable)', '=IF("C5<0", "Adverse", "Favourable")'], ans: [1], exp: 'Text strings inside Excel IF statements MUST be wrapped in double quotes ("Adverse", "Favourable"), while the logical test C5<0 must NOT be in quotes.', trap: 'Missing quotes around text returns #NAME? error.' },
  { id: 'kC5', area: 'C', ref: 'BPP Overheads', type: 'single', q: 'Budgeted fixed overheads were $80,000 for 20,000 budgeted labour hours. Actual hours were 21,500 and actual fixed overheads were $83,200. What is the over/under absorption?', opts: ['$2,800 Over-absorbed', '$2,800 Under-absorbed', '$3,200 Under-absorbed', '$6,000 Over-absorbed'], ans: [0], exp: 'Step 1: OAR = $80,000 ÷ 20,000 = $4/hr. Step 2: Absorbed = 21,500 actual hrs × $4 = $86,000. Step 3: Absorbed ($86,000) > Actual ($83,200) → $2,800 Over-absorbed (Credit P&L).', trap: 'Always multiply OAR by ACTUAL hours (21,500), never budgeted hours!' },
  { id: 'kD4', area: 'D', ref: 'Kaplan Budgets', type: 'single', q: 'Budgeted sales are 8,000 units. Opening finished goods inventory is 1,200 units and closing inventory is planned to be 1,500 units. Each unit uses 2 kg of material. How many kg are needed for production?', opts: ['15,400 kg', '16,000 kg', '16,600 kg', '17,000 kg'], ans: [2], exp: 'Step 1: Production = Sales (8,000) + Closing (1,500) − Opening (1,200) = 8,300 units. Step 2: Material usage = 8,300 × 2 kg = 16,600 kg.', trap: 'Adjust for finished goods inventory BEFORE multiplying by kg per unit.' },
  { id: 'kE4', area: 'E', ref: 'Working Backwards', type: 'single', q: 'Actual profit was $62,000. Total Favourable variances were $9,000 and total Adverse variances were $14,000. What was the original Budgeted Profit?', opts: ['$57,000', '$67,000', '$76,000', '$85,000'], ans: [1], exp: 'Re-anchor formula: Budgeted + Favourable − Adverse = Actual → Budgeted = Actual + Adverse − Favourable = $62,000 + $14,000 − $9,000 = $67,000.', trap: 'Going from Actual back to Budgeted REVERSES the signs (ADD Adverse, SUBTRACT Favourable).' },
  { id: 'kF4', area: 'F', ref: 'Kaplan Q437', type: 'single', q: 'A company wants to encourage an investment centre manager to make new value-adding investments. Which KPI best achieves this?', opts: ['ROI', 'ROCE', 'RI (Residual Income)', 'IRR'], ans: [2], exp: "Residual Income (RI) increases whenever a project earns more than the company's cost of capital, removing the dysfunctional rejection trap caused by ROI.", trap: 'ROI can cause high-performing divisions to reject profitable projects that dilute their existing percentage.' },
  { id: 'kF5', area: 'F', ref: 'Kaplan Q439', type: 'single', q: 'Which of the following is NOT one of the four recognised types of benchmarking in ACCA MA?', opts: ['Internal', 'Strategic', 'International', 'Functional'], ans: [2], exp: 'The 4 ACCA benchmarking types are Internal, Competitive, Functional, and Strategic. "International" is not a category.', trap: 'Memorise the 4 exact names: Internal, Competitive, Functional, Strategic.' },
  { id: 'kF6', area: 'F', ref: 'Kaplan Q440', type: 'single', q: 'In a responsibility accounting system, which cost is LEAST likely to appear on the performance report of a production department manager?', opts: ['Cost of direct labour', 'Rent of machinery', 'Repairs to machinery', 'Cost of materials used'], ans: [1], exp: 'Managers should only be evaluated on CONTROLLABLE costs. Machinery rent is usually a fixed committed cost negotiated by senior management/head office.', trap: 'Always apply the Controllability Principle—exclude committed/apportioned costs the manager cannot influence.' },
];

export const BASELINE_DIAGNOSTIC_BANK: Array<QuizQuestion & { area: SyllabusArea }> = [
  {
    id: 'diagA1',
    area: 'A',
    ref: 'Kaplan Q14 · Area A',
    type: 'single',
    marks: 2,
    q: 'Which of the following accurately describes SECONDARY data?',
    opts: [
      'Data that has not yet been processed into useful management information',
      'Data originally collected for another purpose and reused for the current investigation',
      'Data collected specifically for the purpose of the current survey or investigation',
      'Data collected exclusively from external government or trade publications',
    ],
    ans: [1],
    exp: 'Secondary data already exists because it was originally collected for a different purpose and is now being reused (it can be either internal or external). Primary data is collected specifically for the current investigation.',
    trap: 'Do not confuse Secondary data with External data — secondary data can come from internal company records as well as external sources.',
  },
  {
    id: 'diagA2',
    area: 'A',
    ref: 'BPP Kit A3 · Area A',
    type: 'single',
    marks: 2,
    q: 'A manufacturer incurs the following costs for a production batch: direct materials $12,000, direct labour $8,000, factory supervisor salary $4,000, and direct patent royalties (paid per unit produced) $1,500. What is the Prime Cost of the batch?',
    opts: ['$20,000', '$21,500', '$24,000', '$25,500'],
    ans: [1],
    exp: 'Prime Cost = Direct Materials ($12,000) + Direct Labour ($8,000) + Direct Expenses/Royalties ($1,500) = $21,500. Factory supervisor salary ($4,000) is an indirect production overhead.',
    trap: 'Factory supervisor salary is an indirect cost (production overhead) — never include it in Prime Cost!',
  },
  {
    id: 'diagB1',
    area: 'B',
    ref: 'ACCA Mock S20 Q14 · Area B',
    type: 'single',
    marks: 2,
    q: 'Which sampling method divides a population into geographical sub-divisions, selects one or more sub-divisions at random, and then surveys EVERY item within each selected sub-division?',
    opts: ['Stratified random sampling', 'Multi-stage sampling', 'Cluster sampling', 'Quota sampling'],
    ans: [2],
    exp: 'Cluster sampling randomly selects one (or a few) natural geographical sub-divisions/clusters and surveys 100% of items inside the chosen cluster(s). Multi-stage sampling takes a further sample within the chosen area instead of surveying everyone.',
    trap: 'Stratified samples proportionally from EVERY group; Multi-stage samples a subset of the final group; Cluster surveys EVERY item in the chosen cluster.',
  },
  {
    id: 'diagB2',
    area: 'B',
    ref: 'ACCA Normal Dist · Area B',
    type: 'single',
    marks: 2,
    q: 'A normal distribution has a mean (μ) of 200 and a VARIANCE (σ²) of 100. What is the probability of a randomly selected value exceeding 215? (Official ACCA Page 4 Z-table gives area 0.4332 for Z = 1.50.)',
    opts: ['43.32%', '6.68%', '93.32%', '15.87%'],
    ans: [1],
    exp: 'Step 1: Standard deviation σ = √Variance = √100 = 10. Step 2: Z = (215 − 200) ÷ 10 = +1.50. Step 3: Right tail P(X > 215) = 0.5000 − 0.4332 = 0.0668 = 6.68%.',
    trap: 'Examiner Trap: Variance is σ², NOT σ! Dividing by 100 instead of √100 = 10, or forgetting to subtract 0.4332 from 0.5000, are the two biggest ACCA errors.',
  },
  {
    id: 'diagC1',
    area: 'C',
    ref: 'ACCA RevNotes Q29 · Area C',
    type: 'single',
    marks: 2,
    q: 'A company uses a fixed production overhead absorption rate of $4.50 per unit. Last month, finished goods inventory INCREASED by 5,000 units and profit under marginal costing was $67,500. What was the profit under absorption costing?',
    opts: ['$45,000', '$67,500', '$90,000', '$112,500'],
    ans: [2],
    exp: 'Profit Difference = Change in Inventory × Fixed OAR = +5,000 units × $4.50 = $22,500. Because inventory INCREASED, absorption costing defers $22,500 of fixed overhead into closing inventory, so AC Profit = $67,500 + $22,500 = $90,000.',
    trap: 'Memory rule: Inventory RISES → Absorption Profit is HIGHER (add the fixed OH carried forward). Inventory FALLS → Marginal Profit is higher.',
  },
  {
    id: 'diagC2',
    area: 'C',
    ref: 'Kaplan Q246 · Area C',
    type: 'single',
    marks: 2,
    q: 'A job has a prime cost of $6,840 and uses 156 direct labour hours. Budgeted fixed production overheads are $300,000 for 60,000 budgeted direct labour hours and are absorbed on a direct labour hour basis (there are no other overheads). The company prices jobs at a 20% mark-up on total cost. What is the selling price of the job?',
    opts: ['$7,620', '$8,382', '$9,144', '$9,525'],
    ans: [2],
    exp: 'Step 1: OAR = $300,000 ÷ 60,000 hrs = $5.00/hr. Step 2: Absorbed fixed OH = 156 × $5 = $780. Step 3: Total Cost = $6,840 + $780 = $7,620. Step 4: Selling Price (20% mark-up) = $7,620 × 1.20 = $9,144.',
    trap: 'Do not confuse 20% mark-up on cost ($7,620 × 1.20 = $9,144) with 20% profit margin on selling price ($7,620 ÷ 0.80 = $9,525)!',
  },
  {
    id: 'diagD1',
    area: 'D',
    ref: 'ACCA Cash Budget · Area D',
    type: 'multi',
    marks: 2,
    q: "Which TWO of the following items are EXCLUDED when preparing a company's monthly cash budget? (Select TWO — Zero Partial Marking)",
    opts: [
      'Depreciation of factory machinery',
      'Cash receipts from credit customers',
      'Profit on disposal of a non-current asset',
      'Purchase of a new delivery van for cash',
    ],
    ans: [0, 2],
    exp: 'Depreciation and profit (or loss) on disposal of non-current assets are non-cash accounting entries and are ALWAYS excluded from a cash budget. Cash receipts from customers and cash purchases of non-current assets are actual cash flows and must be included.',
    trap: 'Zero Partial Marking: selecting only 1 correct item or including a real cash flow scores 0 out of 2 marks.',
  },
  {
    id: 'diagD2',
    area: 'D',
    ref: 'ACCA Specimen Q17 · Area D',
    type: 'single',
    marks: 2,
    q: 'ABC Co has a maximum capacity of 10,000 units. Flexed total production cost is $11,280 at 60% capacity (6,000 units) and $15,120 at 100% capacity (10,000 units). What is the flexed budgeted total production cost at 85% capacity (8,500 units)?',
    opts: ['$13,680', '$12,852', '$14,025', '$12,340'],
    ans: [0],
    exp: 'Step 1: Variable cost/unit = ($15,120 − $11,280) ÷ (10,000 − 6,000) = $3,840 ÷ 4,000 = $0.96/unit. Step 2: Fixed cost = $15,120 − (10,000 × $0.96) = $5,520. Step 3: Total cost at 8,500 units = $5,520 + (8,500 × $0.96) = $5,520 + $8,160 = $13,680.',
    trap: 'Never pro-rata total cost directly ($15,120 × 85% = $12,852 is WRONG because fixed costs do not flex with volume!).',
  },
  {
    id: 'diagE1',
    area: 'E',
    ref: 'ACCA Specimen Q16 · Area E',
    type: 'single',
    marks: 2,
    q: "A company's operating costs are 60% variable and 40% fixed. Which of the following variances would CHANGE in value if the company switched from standard marginal costing to standard absorption costing?",
    opts: [
      'Direct material usage variance',
      'Variable overhead efficiency variance',
      'Sales volume variance',
      'Fixed overhead expenditure variance',
    ],
    ans: [2],
    exp: 'Sales volume variance changes because Marginal Costing values volume differences at standard CONTRIBUTION per unit, whereas Absorption Costing values them at standard PROFIT per unit. All variable cost variances and the Fixed OH Expenditure variance remain identical.',
    trap: 'Fixed overhead VOLUME variance is introduced under absorption costing, but Fixed overhead EXPENDITURE variance (Budgeted FOH − Actual FOH) never changes!',
  },
  {
    id: 'diagE2',
    area: 'E',
    ref: 'ACCA Specimen Q13 · Area E',
    type: 'single',
    marks: 2,
    q: 'In a period, a company recorded a Sales Volume Variance of $10,000 (Adverse), a Sales Price Variance of $5,000 (Favourable), and a Total Cost Variance of $12,000 (Adverse). Standard profit on actual sales was $120,000. What was the original FIXED budget profit?',
    opts: ['$137,000', '$103,000', '$110,000', '$130,000'],
    ans: [3],
    exp: 'Operating statement bridge: Fixed Budget Profit − Sales Volume Variance ($10,000 A) = Standard Profit on Actual Sales ($120,000). Working backwards: Fixed Budget Profit = $120,000 + $10,000 = $130,000.',
    trap: 'Examiner Trap: Sales price and cost variances are applied AFTER Standard Profit on Actual Sales to arrive at Actual Profit — ignore them when stepping back to Fixed Budget Profit!',
  },
  {
    id: 'diagF1',
    area: 'F',
    ref: 'ACCA Specimen Q11 · Area F',
    type: 'single',
    marks: 2,
    q: "An investment centre has capital employed of $200,000, a company cost of capital of 12% per year, and a Residual Income (RI) of $36,000. What is the investment centre's Return on Investment (ROI)?",
    opts: ['30%', '12%', '18%', '22%'],
    ans: [0],
    exp: 'Step 1: Notional (imputed) interest = $200,000 × 12% = $24,000. Step 2: Controllable Profit = RI ($36,000) + Notional interest ($24,000) = $60,000. Step 3: ROI = ($60,000 ÷ $200,000) × 100% = 30%.',
    trap: 'Do not divide RI ($36,000) directly by Capital Employed ($200,000) to get 18% — you must ADD back the 12% notional interest first (18% + 12% = 30%).',
  },
  {
    id: 'diagF2',
    area: 'F',
    ref: 'BPP Balanced Scorecard · Area F',
    type: 'multi',
    marks: 2,
    q: "Select TWO non-financial perspectives from Kaplan & Norton's Balanced Scorecard (Select TWO — Zero Partial Marking):",
    opts: [
      'Financial perspective',
      'Customer perspective',
      'Internal business processes perspective',
      'Shareholder wealth perspective',
    ],
    ans: [1, 2],
    exp: 'The 4 Balanced Scorecard perspectives are Financial (financial) plus Customer, Internal Business Processes, and Innovation & Learning (3 non-financial perspectives).',
    trap: 'Read the stem carefully: it asks for TWO NON-FINANCIAL perspectives, so Financial perspective must be excluded.',
  },
];

export const SECTION_B_MTQ_BANK: Record<string, SectionBMTQ> = {
  horizon: {
    key: 'horizon',
    area: 'D',
    shortTitle: 'Area D · Horizon Mfg (Cash/Flex Budget)',
    title: 'Horizon Manufacturing Co — Functional, Cash & Flexed Budgets (Area D · 10 Marks)',
    scenario:
      'Horizon budgets sales of 4,000 units in Q1 (opening finished stock 400u, desired closing stock 600u). Each unit needs 3 kg of Material X (opening 1,000 kg, closing 1,400 kg). Budgeted variable cost is $18/unit and fixed overhead is $30,000 (including $6,000 depreciation). Actual Q1 output was 4,500 units with actual total cost $114,000.',
    tasks: [
      { marks: 2, area: 'D', type: 'single', q: 'Task 1: What is the budgeted production volume (units) for Q1?', opts: ['3,800 units', '4,000 units', '4,200 units', '4,600 units'], ans: [2], exp: 'Production = Sales (4,000) + Closing (600) − Opening (400) = 4,200 units.', trap: 'Always ADD closing inventory and SUBTRACT opening inventory.' },
      { marks: 2, area: 'D', type: 'single', q: 'Task 2: How many kg of Material X must be purchased for budgeted production of 4,200 units?', opts: ['12,200 kg', '12,600 kg', '13,000 kg', '14,000 kg'], ans: [2], exp: 'Usage = 4,200 × 3 kg = 12,600 kg. Purchases = 12,600 + 1,400 closing − 1,000 opening = 13,000 kg.', trap: 'Convert units to kg first, then adjust for raw material inventory.' },
      { marks: 2, area: 'D', type: 'single', q: 'Task 3: What is the flexed total budget cost for actual output of 4,500 units?', opts: ['$105,000', '$111,000', '$114,750', '$117,000'], ans: [1], exp: 'Flexed Variable = 4,500 × $18 = $81,000. Fixed stays $30,000 (never flexed!). Total = $111,000.', trap: 'NEVER flex fixed overhead ($30,000) to 4,500 units!' },
      { marks: 2, area: 'D', type: 'single', q: 'Task 4: What is the flexed budget total cost variance?', opts: ['$3,000 Adverse', '$3,000 Favourable', '$3,750 Favourable', '$9,000 Adverse'], ans: [0], exp: 'Flexed Budget $111,000 vs Actual $114,000 = $3,000 Adverse.', trap: 'Actual cost > Flexed budget cost = Adverse.' },
      { marks: 2, area: 'D', type: 'single', q: "Task 5: How much of the budgeted fixed overhead ($30,000) appears in Q1's Cash Budget?", opts: ['$30,000', '$24,000', '$6,000', '$0'], ans: [1], exp: 'Exclude non-cash depreciation: $30,000 − $6,000 = $24,000 cash outflow.', trap: 'Depreciation NEVER enters a cash budget.' },
    ],
  },
  solaris: {
    key: 'solaris',
    area: 'D',
    shortTitle: 'Area D · Solaris Project (NPV/IRR/Payback)',
    title: 'Solaris Capital Project — NPV, Payback & IRR (Area D · 10 Marks)',
    scenario:
      'Solaris considers a machine costing $100,000 at T0. Relevant annual cash inflows are $40,000/year for Years 1–4. Cost of capital is 10% (4-yr annuity factor at 10% = 3.170; at 20% = 2.589). $8,000 was already spent on a feasibility study.',
    tasks: [
      { marks: 2, area: 'D', type: 'single', q: 'Task 1: How should the $8,000 feasibility study be treated in the NPV calculation?', opts: ['Include as T0 outflow', 'Spread $2,000/yr over 4 years', 'Exclude as a sunk cost', 'Deduct from Year 1 inflow'], ans: [2], exp: 'Already spent = sunk cost = irrelevant to future decision.', trap: 'Sunk costs and depreciation are always excluded from NPV.' },
      { marks: 2, area: 'D', type: 'single', q: 'Task 2: What is the simple (non-discounted) payback period?', opts: ['2.0 years', '2.5 years', '3.0 years', '3.2 years'], ans: [1], exp: '$100,000 ÷ $40,000/yr = 2.5 years.', trap: 'Simple payback uses undiscounted cash flows.' },
      { marks: 2, area: 'D', type: 'single', q: "Task 3: What is the project's Net Present Value (NPV) at 10%?", opts: ['+$26,800', '+$18,800', '+$60,000', '+$3,560'], ans: [0], exp: 'PV of inflows = $40,000 × 3.170 = $126,800. NPV = $126,800 − $100,000 = +$26,800.', trap: 'Use the Page 3 Annuity Factor (3.170) for even inflows.' },
      { marks: 2, area: 'D', type: 'single', q: 'Task 4: Using the Annuity IRR shortcut, what 4-year cumulative discount factor gives NPV = 0?', opts: ['2.500', '3.170', '2.589', '0.400'], ans: [0], exp: 'Required 4-yr Annuity Factor = Initial Investment $100,000 ÷ Annual Inflow $40,000 = 2.500.', trap: 'Invert carefully: Investment ÷ Annual Inflow, not Inflow ÷ Investment.' },
      { marks: 2, area: 'D', type: 'single', q: 'Task 5: Given NPV at 10% is +$26,800 and NPV at 20% is +$3,560, what does that tell you about the exact IRR?', opts: ['IRR is below 10%', 'IRR is between 10% and 20%', 'IRR is above 20%', 'Project should be rejected'], ans: [2], exp: 'Since NPV is STILL positive (+$3,560) at 20%, you must discount even higher to hit zero → IRR > 20% (approx. 21.5%).', trap: 'Higher discount rate lowers NPV; positive NPV at 20% means IRR > 20%.' },
    ],
  },
  ringring: {
    key: 'ringring',
    area: 'E',
    shortTitle: 'Area E · Ring Ring Ltd (Marginal Variances)',
    title: 'Ring Ring Ltd — Standard Marginal Costing (Area E · 10 Marks)',
    scenario:
      'Ring Ring uses Standard Marginal Costing and holds zero inventory (production equals sales). Budget: 5,000 units, selling price $50, variable cost $30 (Material: 2kg @ $6/kg; Labour: 1hr @ $18/hr), fixed OH $40,000. Actual: 5,200 units produced and sold @ $49; 10,800 kg purchased & used costing $62,640; fixed OH $43,000.',
    tasks: [
      { marks: 2, area: 'E', type: 'single', q: 'Task 1: What is the Sales Price Variance?', opts: ['$5,200 Adverse', '$5,000 Adverse', '$5,200 Favourable', '$4,800 Adverse'], ans: [0], exp: '($49 actual − $50 std) × 5,200 actual units = $5,200 (A).', trap: 'Always multiply price difference by ACTUAL sales units.' },
      { marks: 2, area: 'E', type: 'single', q: 'Task 2: What is the Sales Volume Variance under Marginal Costing?', opts: ['$10,000 Favourable', '$4,000 Favourable', '$2,400 Favourable', '$4,000 Adverse'], ans: [1], exp: '(+200 extra units) × Standard Contribution ($50 − $30 = $20) = $4,000 (F).', trap: 'Marginal Costing values Sales Volume at Standard CONTRIBUTION ($20), never selling price ($50) or profit ($12).' },
      { marks: 2, area: 'E', type: 'single', q: 'Task 3: What is the Material Price Variance?', opts: ['$2,160 Favourable', '$2,160 Adverse', '$2,400 Adverse', '$240 Favourable'], ans: [0], exp: '10,800 kg should cost ($6) = $64,800 vs actual $62,640 = $2,160 (F).', trap: 'Cheaper than standard = Favourable.' },
      { marks: 2, area: 'E', type: 'single', q: 'Task 4: What is the Material Usage Variance?', opts: ['$2,400 Adverse', '$4,800 Adverse', '$2,400 Favourable', '$1,200 Adverse'], ans: [0], exp: 'Std kg for 5,200 actual units = 10,400 kg vs 10,800 kg used = 400 kg (A) × $6 = $2,400 (A).', trap: 'Flex standard kg to 5,200 actual units, not 5,000 budget!' },
      { marks: 2, area: 'E', type: 'single', q: "Task 5: What Fixed Overhead Variance(s) appear in Ring Ring's Marginal Costing Operating Statement?", opts: ['Expenditure $3,000 A only', 'Expenditure $3,000 A & Volume $1,600 F', 'Volume $1,600 F only', 'None'], ans: [0], exp: 'Marginal Costing has ONLY Fixed OH Expenditure Variance: $40,000 − $43,000 = $3,000 (A).', trap: 'NO Fixed Overhead Volume Variance exists under Marginal Costing!' },
    ],
  },
  apex: {
    key: 'apex',
    area: 'E',
    shortTitle: 'Area E · Apex Works (Absorption & Idle Time)',
    title: 'Apex Precision Works — Standard Absorption & Idle Time (Area E · 10 Marks)',
    scenario:
      'Apex uses Standard Absorption Costing. Budget: 2,000 units, 4 hrs/unit @ $12/hr, Fixed OH $48,000 (absorbed per labour hr). Actual: 2,200 units made; 9,000 hrs PAID ($112,500) including 400 IDLE hrs (8,600 hrs worked); Actual Fixed OH $51,000.',
    tasks: [
      { marks: 2, area: 'E', type: 'single', q: 'Task 1: What is the Direct Labour Rate Variance?', opts: ['$4,500 Adverse', '$4,300 Adverse', '$4,500 Favourable', '$9,300 Adverse'], ans: [0], exp: '9,000 hrs PAID should cost ($12) = $108,000 vs $112,500 paid = $4,500 (A).', trap: 'Labour Rate ALWAYS uses Hours PAID (9,000), not Hours Worked (8,600).' },
      { marks: 2, area: 'E', type: 'single', q: 'Task 2: What is the Idle Time Variance?', opts: ['$4,800 Adverse', '$5,000 Adverse', '$4,800 Favourable', '$2,400 Adverse'], ans: [0], exp: '400 idle hrs × $12 standard rate = $4,800 (A).', trap: 'Always valued at STANDARD rate and always Adverse.' },
      { marks: 2, area: 'E', type: 'single', q: 'Task 3: What is the Direct Labour Efficiency Variance?', opts: ['$2,400 Favourable', '$2,400 Adverse', '$7,200 Favourable', '$4,800 Favourable'], ans: [0], exp: 'Std hrs for 2,200u = 8,800h vs 8,600h WORKED = 200h (F) × $12 = $2,400 (F).', trap: 'Efficiency uses Hours WORKED (8,600), excluding idle time.' },
      { marks: 2, area: 'E', type: 'single', q: 'Task 4: What is the Fixed Overhead Expenditure Variance?', opts: ['$3,000 Adverse', '$1,800 Favourable', '$3,000 Favourable', '$4,800 Adverse'], ans: [0], exp: 'Budgeted $48,000 vs Actual $51,000 = $3,000 (A).', trap: 'Expenditure compares Budgeted total vs Actual total.' },
      { marks: 2, area: 'E', type: 'single', q: 'Task 5: What is the Fixed Overhead Volume Variance?', opts: ['$4,800 Favourable', '$4,800 Adverse', '$3,600 Favourable', '$6,000 Favourable'], ans: [0], exp: 'FOAR = $48,000 ÷ 2,000u = $24/unit ($6/hr). Volume = (2,200 − 2,000) × $24 = $4,800 (F).', trap: 'Producing more than budget over-absorbs fixed OH = Favourable.' },
    ],
  },
  orion: {
    key: 'orion',
    area: 'F',
    shortTitle: 'Area F · Orion Divisions (ROI vs RI & BSC)',
    title: 'Orion Divisions — ROI, Residual Income & Balanced Scorecard (Area F · 10 Marks)',
    scenario:
      "Orion's Alpha Division has Controllable Profit $180,000, Head Office Apportioned Costs $30,000, and Capital Employed $900,000. Company cost of capital is 12%. Alpha is offered a new machine costing $200,000 that generates $30,000 annual profit.",
    tasks: [
      { marks: 2, area: 'F', type: 'single', q: "Task 1: What is Alpha Division's current controllable ROI?", opts: ['16.67%', '20.00%', '23.33%', '15.00%'], ans: [1], exp: 'Use Controllable Profit: $180,000 ÷ $900,000 = 20.00%.', trap: 'Exclude uncontrollable head office apportionments when assessing the divisional manager.' },
      { marks: 2, area: 'F', type: 'single', q: "Task 2: What is Alpha Division's current Residual Income (RI)?", opts: ['$72,000', '$42,000', '$108,000', '$150,000'], ans: [0], exp: 'RI = $180,000 − ($900,000 × 12%) = $180,000 − $108,000 = $72,000.', trap: 'Imputed interest = Capital Employed × Cost of Capital.' },
      { marks: 2, area: 'F', type: 'single', q: "Task 3: If Alpha buys the new machine, what happens to Alpha's ROI and RI?", opts: ['ROI falls to 19.09%, RI rises to $78,000', 'ROI rises to 21%, RI falls', 'Both rise', 'Both fall'], ans: [0], exp: 'New Profit $210k ÷ New Assets $1,100k = 19.09% (down!). New RI = $210k − ($1,100k×12%) = $78,000 (+$6k up!).', trap: 'Project ROI (15%) is between 12% and 20% → lowers ROI but increases RI.' },
      { marks: 2, area: 'F', type: 'single', q: 'Task 4: Under which Balanced Scorecard perspective does "Employee Training Hours" belong?', opts: ['Financial', 'Customer', 'Internal Business Processes', 'Innovation & Learning'], ans: [3], exp: 'Staff training, skills, and R&D sit under Innovation & Learning.', trap: 'Internal Processes = cycle time/defects; Innovation & Learning = staff skills/new products.' },
      { marks: 2, area: 'F', type: 'single', q: 'Task 5: What is a major limitation of using Residual Income (RI) to compare two divisions of different sizes?', opts: ['It ignores cost of capital', 'It is an absolute dollar figure favouring larger divisions', 'It causes rejection of >WACC projects', 'It excludes controllable profit'], ans: [1], exp: 'A huge division easily earns a higher dollar RI than a tiny efficient division.', trap: 'ROI is better for comparing divisions of different sizes; RI is better for goal congruence.' },
    ],
  },
  nfs: {
    key: 'nfs',
    area: 'F',
    shortTitle: 'Area F · NFS Hospital (NFP Value for Money)',
    title: 'NFS Hospital (Kaplan Q468) — Not-for-Profit Value for Money (Area F · 10 Marks)',
    scenario:
      'NFS Hospital budgeted 13,000 patient treatments at total cost $1,950,000 ($150/treatment) using 26,000 nursing hours. Actual results: 14,000 patient treatments at total cost $2,030,000 ($145/treatment) using 28,700 nursing hours. Target waiting time < 4 weeks; actual waiting time rose from 3.5 to 4.8 weeks.',
    tasks: [
      { marks: 2, area: 'F', type: 'single', q: 'Task 1: By what percentage did actual patient treatments exceed budget?', opts: ['7.14%', '7.69%', '10.53%', '4.10%'], ans: [1], exp: '(14,000 − 13,000) ÷ 13,000 = 1,000 ÷ 13,000 = 7.69%.', trap: 'Always divide by the BUDGET/base figure (13,000), not actual (14,000).' },
      { marks: 2, area: 'F', type: 'single', q: 'Task 2: By what percentage did actual nursing hours exceed budgeted nursing hours?', opts: ['10.38%', '9.41%', '7.69%', '10.53%'], ans: [0], exp: '(28,700 − 26,000) ÷ 26,000 = 2,700 ÷ 26,000 = 10.38%.', trap: 'Compare actual hours to original budget hours using budget as denominator.' },
      { marks: 2, area: 'F', type: 'single', q: 'Task 3: Comparing unit cost ($145 vs $150) vs total cost ($2.03m vs $1.95m), what happened to cost Efficiency per patient?', opts: ['Worsened because total cost rose', 'Improved because cost per treatment fell by $5', 'Unchanged', 'Cannot be measured in NFP'], ans: [1], exp: 'Cost per treatment fell from $150 to $145 (−3.33%), showing improved unit cost efficiency despite higher volume.', trap: 'Never judge efficiency on total unflexed spend when output volume increased!' },
      { marks: 2, area: 'F', type: 'single', q: 'Task 4: Waiting times worsened from 3.5 weeks to 4.8 weeks (missing the <4 week target). Which "E" deteriorated?', opts: ['Economy', 'Efficiency', 'Effectiveness', 'Elasticity'], ans: [2], exp: 'Effectiveness measures whether strategic quality/service objectives (<4 week wait) were achieved.', trap: 'Targets & patient outcomes = Effectiveness.' },
      { marks: 2, area: 'F', type: 'multi', q: 'Task 5: Select TWO reasons why performance measurement is harder in NFP hospitals than private companies (Zero Partial Marking):', opts: ['Multiple conflicting stakeholder objectives', 'Exemption from financial accountability and audit', 'Absence of any annual budgets', 'Difficulty quantifying non-financial service quality outcomes'], ans: [0, 3], exp: 'NFP entities face multiple conflicting stakeholder objectives and hard-to-quantify outcomes (e.g., patient quality of life). They still prepare annual budgets and undergo strict financial audits!', trap: 'NFP organisations DO use budgets and ARE audited — never pick those distractors.' },
    ],
  },
};

export const FORMULA_SPEED_DRILL: Array<{ q: string; opt0: string; opt1: string; ans: 0 | 1 }> = [
  { q: 'Economic Order Quantity (EOQ)', opt0: 'GIVEN (Page 1)', opt1: 'MUST MEMORISE', ans: 0 },
  { q: 'High-Low Variable Cost per Unit (b)', opt0: 'GIVEN (Page 1)', opt1: 'MUST MEMORISE', ans: 1 },
  { q: 'IRR Linear Interpolation Formula', opt0: 'GIVEN (Page 1)', opt1: 'MUST MEMORISE', ans: 1 },
  { q: 'Linear Regression (a, b) & Correlation (r)', opt0: 'GIVEN (Page 1)', opt1: 'MUST MEMORISE', ans: 0 },
  { q: 'Normal Distribution Z = (x − μ) ÷ σ', opt0: 'GIVEN (Page 4)', opt1: 'MUST MEMORISE', ans: 1 },
  { q: 'Effective Annual Rate (EAR)', opt0: 'GIVEN (Page 2)', opt1: 'MUST MEMORISE', ans: 1 },
  { q: 'Economic Batch Quantity (EBQ)', opt0: 'GIVEN (Page 1)', opt1: 'MUST MEMORISE', ans: 0 },
  { q: 'Residual Income (RI) Formula', opt0: 'GIVEN (Page 1)', opt1: 'MUST MEMORISE', ans: 1 },
  { q: 'Laspeyres & Paasche Index Numbers', opt0: 'GIVEN (Page 1)', opt1: 'MUST MEMORISE', ans: 1 },
  { q: 'Discount Factors (1+r)⁻ⁿ for 1%–20%', opt0: 'GIVEN (Page 2)', opt1: 'MUST MEMORISE', ans: 0 },
];
