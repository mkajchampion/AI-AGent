import type { SyllabusArea } from '../src/types/acca.ts';

export interface ChapterLectureNoteSeed {
  chapterRef: string;
  areaCode: SyllabusArea;
  sessionDate: string;
  topic: string;
  explanationSummary: string;
  analogiesAndRules: string;
  workedExamples: string;
  sourceFile: string;
}

const SOURCE_LABEL = 'ma_weekend_class_notes.csv';

/**
 * Curated, syllabus-verified ACCA MA (F2) chapter teaching modules distilled from
 * the 20 classroom lecture sheets in server/data/ma_weekend_class_notes.csv.
 * All administrative/personal rows are stripped and every rule/figure is verified
 * against the official ACCA MA syllabus.
 */
export const CHAPTER_LECTURE_NOTES_SEED: ChapterLectureNoteSeed[] = [
  {
    chapterRef: 'Ch.1 · Area A',
    areaCode: 'A',
    sessionDate: '19.09',
    topic: 'Nature of Management Accounting, Data vs Information & CBE Exam Structure',
    explanationSummary:
      'Accounting has three distinct branches: Financial Accounting (external historical reporting following IFRS/IAS), Cost Accounting (measuring unit cost, inventory valuation, and cost per job/batch/process), and Management Accounting (forward-looking internal planning, control, and short-term decision making). Short-term operational/pricing/budgeting decisions sit in MA, whereas long-term capital structure and funding sit in FM.',
    analogiesAndRules:
      'Classroom Analogy (Data vs Information): Saying "74 students joined the session" is raw DATA (unprocessed fact). Breaking those 74 students down by country, syllabus score, or pass rate turns it into decision-useful INFORMATION. Key Exam Rule: ACCA MA CBE is 2 hours — Section A has 35 × 2-mark objective test questions (70 marks, zero partial marking) and Section B has 3 × 10-mark Multi-Task Questions (30 marks) covering Budgeting, Standard Costing, and Performance Measurement.',
    workedExamples:
      'Five Financial Statements (FA): Statement of Profit or Loss (SPL), Statement of Financial Position (SOFP), Statement of Changes in Equity (SOCE), Statement of Cash Flows (SOCF), and Notes to Accounts. MA contrasts: internal users only, no statutory format, mixes financial and non-financial data (defect rates, machine hours), future-oriented.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.1–2 · Area A',
    areaCode: 'A',
    sessionDate: '20.09',
    topic: 'Planning-Control-Decision Cycle, Anthony Hierarchy, ACCURATE Information & Sampling',
    explanationSummary:
      'Management follows a continuous Planning → Control → Decision-Making cycle. A Goal is a broad long-term aspiration; an Objective is SMART (Specific, Measurable, Achievable, Relevant, Time-bound). Anthony’s Hierarchy divides management into Strategic (board/long-term external direction), Tactical (middle management/SBU resource allocation), and Operational (supervisors/day-to-day task execution).',
    analogiesAndRules:
      'ACCURATE Mnemonic for Good Information: Accurate, Complete, Cost-beneficial (benefit > cost of producing it), User-targeted, Relevant, Authoritative, Timely, Easy to use. New-Product Launch Example: Strategic = decide to enter electric-bike market in 3 years; Tactical = set 12-month factory staffing and marketing budgets; Operational = schedule today’s assembly line shifts. Official ACCA Sampling Split: Probability/Random methods (Simple Random, Systematic, Stratified, Multi-stage, Cluster) give every item a known chance of selection; Non-probability/Non-random methods (Quota, Convenience) rely on interviewer judgement.',
    workedExamples:
      'Multi-Stage Sampling Classroom Example: Select 5 states out of 28 → within each state pick 5 cities → within each city survey 5 households → Sample size = 5 × 5 × 5 = 125 respondents without needing a full national sampling frame. Data Types: Qualitative vs Quantitative; Primary (collected fresh for purpose) vs Secondary (reused existing source); Discrete (whole counts) vs Continuous (measured on a scale); Nominal (named categories) vs Ordinal (ranked order).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.2–3 · Area A',
    areaCode: 'A',
    sessionDate: '26.09',
    topic: 'Cost Classification, Full Cost Card, Cost Behaviour & Big Data 5Vs',
    explanationSummary:
      'Costs are classified by Nature (materials, labour, expenses), Element (Direct vs Indirect), Function (Production vs Non-production: admin, selling, distribution, finance), and Behaviour (Fixed, Variable, Stepped Fixed, Semi-variable). The Cost Card builds unit cost sequentially from Prime Cost to Total Production Cost to Total Cost. Big Data is defined by the 5Vs: Volume, Velocity, Variety, Veracity, and Value.',
    analogiesAndRules:
      'Cost Card Ladder: Direct Material + Direct Labour + Direct Expenses = Prime Cost; Prime Cost + Production Overheads = Total Production Cost; Total Production Cost + Non-Production Overheads = Total Cost. Conversion Cost = Direct Labour + Production Overheads. Cost Behaviour Intuition: Total Fixed Cost stays flat, so Fixed Cost PER UNIT drops as volume rises (dilution effect); Variable Cost PER UNIT stays constant, so Total Variable Cost rises linearly. Cost Object = anything we want to cost; Cost Unit = 1 unit of output/service; Cost Centre = production or service department collecting costs.',
    workedExamples:
      'Fixed Cost Per-Unit Dilution: Rent = $1,000 → at 50 units = $20/u, at 100 units = $10/u, at 200 units = $5/u. Stepped Fixed Cost: Warehouse rent jumps each time floor space exceeds capacity. Semi-Variable Cost: Telephone line rental (fixed) + call charges (variable). Bulk Supplier Discounts: Retrospective discount applies to ALL units purchased once threshold is passed (creates a downward vertical drop on the total cost graph); Prospective discount applies ONLY to extra units above the threshold (flattens the slope above the threshold). Pie Chart Degrees: 120 ÷ 720 × 360° = 60°.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.3 · Area A',
    areaCode: 'A',
    sessionDate: '27.09',
    topic: 'Cost Coding Systems & Chart of Accounts Design',
    explanationSummary:
      'A cost coding system assigns concise alphanumeric codes to cost centres, cost units, and expense categories so transactions can be recorded, sorted, and summarised accurately in accounting software without long text descriptions.',
    analogiesAndRules:
      'Five Core ACCA Coding Systems: (1) Sequential/Progressive (1, 2, 3... simple, no grouping); (2) Block Codes (ranges reserved per category, e.g. 2000s Materials, 3000s Labour, 4000s Overheads, 5000s Non-production); (3) Significant Digit (part of the code is the actual physical measurement, e.g. 2050 = 50mm bolt); (4) Faceted (each digit position represents an independent attribute); (5) Hierarchical (each digit drills one level deeper inside the previous digit).',
    workedExamples:
      'Hierarchical Code Classroom Example — Code "2101": Digit 2 = Revenue account → Digit 1 = India region → Digit 01 = Product A. Good code qualities: unique, concise, expandable for new departments, consistent length, and logical to reduce data-entry errors.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.4 · Area B',
    areaCode: 'B',
    sessionDate: '27.09',
    topic: 'Forecasting: High-Low Method (Standard, Stepped FC & Capacity %) & Correlation',
    explanationSummary:
      'The High-Low method splits a semi-variable cost into Variable Cost per unit (b) and Total Fixed Cost (a) using ONLY the highest and lowest ACTIVITY levels (never highest/lowest cost!). Correlation (r, between −1 and +1) measures the strength and direction of a linear relationship; Coefficient of Determination (r²) shows the proportion of variation in y explained by variation in x.',
    analogiesAndRules:
      'Golden ACCA Trap Rules: (1) Always pick High and Low by ACTIVITY volume (units, hours, sq.m, % capacity). (2) If a Stepped Fixed Cost occurs between low and high activity, strip out the step-up from the high cost BEFORE computing variable cost b = (Adjusted High Cost − Low Cost) ÷ (High Activity − Low Activity). (3) Interpolation (forecasting within the observed data range) is reliable; Extrapolation (outside the observed range) is risky because cost behaviour may change.',
    workedExamples:
      'Stepped Fixed Cost Classroom Illustration: Fixed costs step up by $4,700 when area exceeds 14,000 sq.m — subtract $4,700 from the high-activity cost first to isolate pure variable rate per sq.m, then compute fixed cost at each tier. Capacity % Worked Example (Activity 7): At 100% capacity cost = $378,000; at 65% capacity cost = $290,500. Variable cost per 1% capacity = ($378,000 − $290,500) ÷ (100 − 65) = $87,500 ÷ 35 = $2,500 per 1% (or $250,000 at 100%). Fixed Cost = $378,000 − $250,000 = $128,000. Cross-check at 65%: (65 × $2,500) + $128,000 = $162,500 + $128,000 = $290,500. Correlation r² Example: If r = 0.90, then r² = 0.81 → 81% of cost changes are explained by volume, and 19% by other factors.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.4 · Area B',
    areaCode: 'B',
    sessionDate: '3.10',
    topic: 'Linear Regression & Time Series Analysis (Moving Averages & Seasonal Variations)',
    explanationSummary:
      'Linear Regression finds the mathematically exact line of best fit y = a + bx using ALL data pairs (more accurate than High-Low which uses only 2 points). Time Series decomposes historical results into four components: Trend (T — long-term direction), Seasonal Variation (S — predictable short-term calendar swings), Cyclical Variation (C — multi-year economic Boom → Recession → Depression → Recovery waves), and Random/Residual (R — unpredictable shocks).',
    analogiesAndRules:
      'Two Time Series Models: Additive Model Y = T + S (used when seasonal swings stay a constant dollar amount; average seasonal variations across a full cycle MUST sum to 0) vs Multiplicative/Proportional Model Y = T × S (used when seasonal swings grow proportionally with the trend; average seasonal factors across 4 quarters MUST average 1.00 / sum to 4.00). Even-Period Moving Average Rule: A 4-quarter moving average lands between Q2 and Q3, so you MUST take a second 2-point average (centering) to align the trend with an exact quarter.',
    workedExamples:
      'Seasonal Adjustment Step-by-Step: (1) Compute 4-quarter Moving Totals → divide by 4 for 4-MAV → average consecutive pairs to get Centered Trend (T). (2) Find raw Seasonal Variations: Additive S = Y − T; Multiplicative S = Y ÷ T. (3) Average S for each quarter (Q1–Q4). (4) Adjust if total ≠ 0 (additive: spread adjustment equally across 4 quarters) or ≠ 4.00 (multiplicative). (5) Forecast future quarter: extend Trend linearly (Trend_t + steps × average trend increment per quarter), then add (additive) or multiply (multiplicative) by that quarter’s adjusted seasonal variation.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.4–5 · Area B',
    areaCode: 'B',
    sessionDate: '4.10',
    topic: 'Index Numbers (Laspeyres, Paasche, Fisher), Big Data Analytics & Dispersion (CV)',
    explanationSummary:
      'Index numbers track relative changes in price or quantity over time against a base period (= 100), such as CPI (Consumer Price Index — cost of a standard household basket of essentials). Weighted aggregate indices account for each item’s economic importance: Laspeyres uses base-year weights, Paasche uses current-year weights, and Fisher’s Ideal Index is the geometric mean of both. Measures of central tendency (Mean, Median, Mode) describe the centre, while Variance, Standard Deviation (SD), and Coefficient of Variation (CV) measure spread/risk.',
    analogiesAndRules:
      'Index Memory Trick: Laspeyres = BASE weights (L comes early in alphabet → q₀); Paasche = CURRENT weights (P comes later → q₁). Laspeyres Price = (Σp₁q₀ ÷ Σp₀q₀) × 100; Paasche Price = (Σp₁q₁ ÷ Σp₀q₁) × 100; Fisher’s Ideal = √(Laspeyres × Paasche). Big Data 4 Analytics Levels: Descriptive (what happened?), Diagnostic (why did it happen?), Predictive (what will happen next?), Prescriptive (what action should we take?). Coefficient of Variation Rule: CV = SD ÷ Mean — use CV to compare relative risk/spread when two datasets have DIFFERENT means; lower CV = more consistent/less risky.',
    workedExamples:
      'Fisher’s Ideal Classroom Result: √(Laspeyres × Paasche) = 136.05 (bridges Laspeyres’s slight upward bias and Paasche’s slight downward bias). Relative Risk Comparison (Country A vs Country B): Country A has CV = 0.60 and Country B has CV = 0.75 → Country A shows lower relative dispersion per dollar of mean return, making it the steadier choice even if their raw standard deviations differ.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.5 · Area B',
    areaCode: 'B',
    sessionDate: '10.10',
    topic: 'Grouped Standard Deviation, Normal Distribution Z-Scores & Expected Values',
    explanationSummary:
      'For grouped frequency tables, calculate Mean x̄ = Σfx ÷ Σf using class midpoints (x), and Standard Deviation σ = √((Σfx² ÷ Σf) − x̄²). The Normal Distribution is a symmetrical bell curve around the mean μ (area left of μ = 0.5000, area right of μ = 0.5000, total area = 1.0000). Convert any value x into standard deviations from the mean using Z = (x − μ) ÷ σ, then read the ACCA Page 4 Normal Table (which ALWAYS gives the area between the mean 0 and +Z). Expected Value EV = Σ(outcome × probability) computes the long-run weighted average.',
    analogiesAndRules:
      'Normal Curve Symmetry Rules: (1) Always sketch a quick bell curve and shade the exact region before touching the table! (2) Area between Mean and Z = Table(Z). (3) Cumulative P(X < μ + Zσ) = 0.5000 + Table(Z). (4) Upper tail P(X > μ + Zσ) = 0.5000 − Table(Z). (5) Reverse Z problems: start from the target area between Mean and Z, look INSIDE the body of the Z-table to find Z, then solve x = μ + Zσ. Expected Value Limitation: EV works well for repetitive, routine decisions (like daily bakery inventory), but is misleading for one-off high-stakes decisions because EV ignores spread/risk and may not equal any actual possible outcome.',
    workedExamples:
      'Batch Dispersion Worked Example: Batch A SD = 28.28 (CV = 0.47) vs Batch B SD = 33.47 (CV = 0.56) → Batch A results are more consistent. Reverse Z-Score (80th Percentile): 80% below x means 0.50 below mean + 0.3000 above mean. Inside the ACCA Normal Table, area 0.3000 corresponds to Z = +0.84. Plugging into x = μ + 0.84σ yields the exact cutoff (e.g., x = 166.8). Equal 8-Part Split: 12.5% = 0.1250 from the mean corresponds to Z = 0.32 on the normal table.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.6 · Area C',
    areaCode: 'C',
    sessionDate: '11.10',
    topic: 'Materials Control: IAS 2, JIT Philosophy, Procurement Trail & Inventory Control Levels',
    explanationSummary:
      'Under IAS 2, inventory is valued at the lower of Cost and Net Realisable Value (NRV). Inventory management balances Holding Costs (warehousing, insurance, obsolescence, tied-up capital) against Ordering Costs and Stock-Out Costs (lost contribution, rush orders, idle machines). Just-in-Time (JIT) eliminates buffer stock by pulling materials from reliable suppliers right as production needs them.',
    analogiesAndRules:
      'JIT Real-World Analogy: Toyota and Apple operate near-zero warehouse inventory by syncing supplier deliveries straight to assembly lines — slashing holding costs, though requiring rock-solid supplier reliability. Full Procurement Document Chain (exam favourite): Material Requisition Note (MRN, factory → stores) → Purchase Requisition Note (PRN, stores → purchasing) → Supplier Quotation → Purchase Order (PO) → Delivery Note (supplier → goods-in) → Goods Received Note (GRN, goods-in → accounts) → 3-Way Invoice Match (PO + GRN + Supplier Invoice) → Debit/Credit Note (returns) & Material Return/Transfer Notes. Free Inventory = Physical Inventory in Hand + Inventory on Order − Requisitions Not Yet Issued.',
    workedExamples:
      'Inventory Control Level Formulas: Reorder Level (ROL) = Maximum Usage × Maximum Lead Time (guarantees zero stock-out even under worst-case demand and delivery delay). Maximum Inventory Level = ROL + Reorder Quantity − (Minimum Usage × Minimum Lead Time). Minimum (Buffer) Inventory Level = ROL − (Average Usage × Average Lead Time). Stocktaking: Periodic (full annual shutdown count) vs Continuous/Perpetual (rolling daily/weekly sample counts matched to bin cards without halting production).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.6 · Area C',
    areaCode: 'C',
    sessionDate: '17.10',
    topic: 'EOQ, Bulk Purchase Discounts, Economic Batch Quantity (EBQ) & FIFO/LIFO Valuation',
    explanationSummary:
      'Economic Order Quantity (EOQ) finds the single order size Q that minimises Total Annual Ordering + Holding Costs, assuming constant demand, constant lead time, and zero buffer stock. When suppliers offer bulk discounts, compare Total Annual Cost (Purchase + Ordering + Holding) at the EOQ against every minimum discount threshold. Economic Batch Quantity (EBQ) adapts EOQ for in-house manufacturing where units are produced and consumed simultaneously at rates R and D.',
    analogiesAndRules:
      'EOQ Golden Property: At the exact EOQ, Annual Ordering Cost = Annual Holding Cost! Formula: EOQ = √(2 × D × C₀ ÷ C_h), where D = annual demand, C₀ = cost per order, C_h = holding cost per unit per year. Bulk Discount 3-Step Rule: (1) Calculate EOQ (recalculate EOQ if C_h is a % of discounted purchase price!). (2) Compute Total Annual Cost = (D × P) + (D ÷ Q × C₀) + (½ × Q × C_h) at EOQ. (3) Recompute Total Annual Cost at each higher discount minimum order quantity and pick the LOWEST total cost. EBQ Formula: EBQ = √(2 × D × C₀ ÷ (C_h × (1 − D ÷ R))), and Average Inventory = ½ × Q × (1 − D ÷ R).',
    workedExamples:
      'EOQ Worked Proof: D = 25,000 units/yr, C₀ = $32/order → numerator 2 × 25,000 × 32 = 1,600,000. Bulk Discount Classroom Example (Illustration 3): Comparing EOQ against a 3% bulk discount at 60 units shows a net annual saving of $72 in total inventory costs, so ACCEPT the 3% discount. Activity 4: Base EOQ = 160 units ($45,720 total cost); when a 1% discount applies at 150+ units, recalculate EOQ with the discounted holding cost → New EOQ = 161 units, then compare against 2% at 300 units and 4% at 800 units. FIFO vs LIFO: In rising prices (inflation), FIFO charges older lower costs to COGS → higher closing inventory and higher reported profit; LIFO charges newest higher costs to COGS → lower closing stock and lower profit (LIFO is banned by IAS 2 for financial reporting).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.6–7 · Area C',
    areaCode: 'C',
    sessionDate: '18.10',
    topic: 'AVCO Inventory Valuation, Labour Pay Schemes, Overtime Premium Rules & Labour Ratios',
    explanationSummary:
      'Cumulative Weighted Average (AVCO) recalculates a fresh average unit cost ONLY after each new inventory receipt (never after an issue). Labour remuneration includes Time-Based pay, Straight & Differential Piecework (pay per unit produced, sometimes with guaranteed minimum), and Time-Saved Bonus schemes. Classifying overtime premiums correctly between Direct Labour and Indirect Production Overhead is a classic Section A exam test.',
    analogiesAndRules:
      'Overtime Premium Golden ACCA Rules: (1) Basic hourly pay for direct workers = ALWAYS Direct Labour. (2) Overtime PREMIUM caused by general factory workload/shortage = Indirect Production Overhead. (3) Overtime PREMIUM incurred at the SPECIFIC request of a customer to rush their job = Direct Labour cost of that job. (4) Direct worker doing indirect cleaning/maintenance = Indirect Labour; Indirect worker temporarily helping on the production line = Direct Labour. Labour Ratio Identity: Production Volume Ratio = Efficiency Ratio × Capacity Ratio!',
    workedExamples:
      'Labour Ratios Formulas: Efficiency Ratio = (Standard Hours for Actual Output ÷ Actual Hours Worked) × 100% (measures speed/productivity). Capacity Ratio = (Actual Hours Worked ÷ Budgeted Hours) × 100% (measures how much of available factory time was used). Production Volume Ratio = (Standard Hours for Actual Output ÷ Budgeted Hours) × 100%. Labour Turnover Rate = (Number of Leavers Replaced ÷ Average Number of Employees) × 100% (only count leavers who are REPLACED — downsizing redundancies are excluded!).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.8 · Area C',
    areaCode: 'C',
    sessionDate: '24.10–25.10',
    topic: 'Overhead Absorption (OAR), Service Dept Reapportionment & Over/Under Absorption',
    explanationSummary:
      'Absorption Costing assigns indirect production overheads to cost units in 3 sequential steps: (1) Allocation (whole cost items directly identifiable to one cost centre), (2) Apportionment (sharing common overheads like factory rent on a fair basis such as floor area, machine value, or headcount, followed by Service Department Reapportionment), and (3) Absorption into products using a predetermined Overhead Absorption Rate (OAR = Budgeted Production OH ÷ Budgeted Activity Level).',
    analogiesAndRules:
      'Blanket vs Departmental OAR: Use Departmental OARs whenever departments differ in capital vs labour intensity (e.g., Machining = Machine Hours, Assembly = Direct Labour Hours) — a single blanket OAR distorts product costs. Four Service Dept Reapportionment Methods: (1) Direct (ignore inter-service work); (2) Step-Down (one-way: reapportion the service dept that does more work for the other first, never go back); (3) Repeated Distribution (reciprocal back-and-forth until balances are tiny); (4) Algebraic Simultaneous Equations (exact reciprocal solution). Over/Under Absorption = Overhead Absorbed (Actual Activity × OAR) − Actual Overhead Incurred. Over-absorbed = Credit P&L (reduces cost); Under-absorbed = Debit P&L (increases cost).',
    workedExamples:
      'Algebraic Simultaneous Equations Classroom Proof: Initial allocated/apportioned totals = Dept A $108,200, Dept B $39,400, Stores (c) $90,800, Canteen (d) $23,600 (Total = $262,000). Reciprocal usage: Stores receives 15% of Canteen; Canteen receives 20% of Stores. Equations: c = 90,800 + 0.15d and d = 23,600 + 0.20c. Substitute d into c: c = 90,800 + 0.15(23,600 + 0.20c) = 90,800 + 3,540 + 0.03c → 0.97c = 94,340 → c = $97,258. Then d = 23,600 + 0.20(97,258) = $43,052. Finally reapportion c and d into Production Depts A & B using their exact percentages — total overheads still reconcile to $262,000!',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.9 · Area C',
    areaCode: 'C',
    sessionDate: '25.10–31.10',
    topic: 'Marginal Costing vs Absorption Costing & Profit Reconciliation (Goodtimes Co)',
    explanationSummary:
      'Marginal Costing values inventory at Variable Production Cost ONLY and writes off 100% of Fixed Production Overheads as a period expense in the P&L. Absorption Costing includes Fixed Production Overheads in inventory valuation (required by IAS 2 for external accounts). Contribution = Selling Price − ALL Variable Costs (both variable production and variable selling/distribution).',
    analogiesAndRules:
      'Golden Profit Reconciliation Formula: AC Profit − MC Profit = (Closing Inventory Units − Opening Inventory Units) × Fixed OAR per Unit. Memory Rule: When Production > Sales (Inventory RISES) → AC Profit > MC Profit because AC hides/defers part of this period’s fixed overhead inside Closing Inventory on the Balance Sheet. When Sales > Production (Inventory FALLS) → MC Profit > AC Profit because AC releases prior-period fixed overhead from Opening Inventory into COGS. Exam Insight: Under AC, managers can artificially inflate short-term profit simply by over-producing unsold inventory!',
    workedExamples:
      'Goodtimes Co Year 1 & Year 2 Classroom Proof: Comparing Marginal Costing P&L vs Absorption Costing P&L across two consecutive years proves that when closing stock builds up in Year 1, AC reports higher profit by (Δ Inventory × Fixed OAR) and also records any under/over-absorption adjustment; when that stock is sold off in Year 2, the exact profit difference reverses so cumulative 2-year profit is identical under both systems.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.10 · Area C',
    areaCode: 'C',
    sessionDate: '31.10',
    topic: 'Process Costing, Normal/Abnormal Losses & Joint vs By-Product Accounting',
    explanationSummary:
      'Process Costing applies to continuous mass manufacturing (chemicals, oil refining, food processing) where identical units flow through sequential stages. Normal Loss is expected unavoidable waste (scrap value reduces process cost); Abnormal Loss (actual loss > normal loss) and Abnormal Gain (actual loss < normal loss) are valued at the EXACT same normal cost per expected unit and taken to the P&L. Joint Products are two or more high-value outputs emerging at a split-off point; a By-Product is a minor incidental output of low realisable value.',
    analogiesAndRules:
      'Classroom Analogies: (1) Crude Oil Refining → Petrol, Diesel, and Kerosene = JOINT PRODUCTS (all major revenue drivers). (2) Processing Wood → Timber = Main Product, Sawdust = BY-PRODUCT (incidental minor scrap). Cost per Expected Unit = (Total Input Cost − Scrap Value of Normal Loss) ÷ (Input Units − Normal Loss Units). Joint Cost Apportionment: Physical Measurement (kg/litres) OR Relative Sales Value at Split-Off (watch out: use Sales Value of PRODUCTION produced, NOT Sales Revenue of units sold!). By-Product Rule: If regular/usual, deduct NRV of by-product from joint process costs before apportioning; if one-off/unusual, credit to Other Income. Further Processing Decision: Process further ONLY if Incremental Revenue > Incremental Further Processing Cost — ignore pre-split-off joint costs because they are SUNK!',
    workedExamples:
      'Abnormal Gain Trap Check: When actual output exceeds expected output, the Process Account is debited with the Abnormal Gain at full cost per expected unit, AND the Abnormal Gain Account is debited with the foregone scrap proceeds of those normal-loss units that did not happen, so Net P&L Credit = Abnormal Gain Units × (Cost/Unit − Scrap Value/Unit).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.11 · Area C',
    areaCode: 'C',
    sessionDate: '31.10',
    topic: 'Alternative Costing: ABC, Job/Batch, Target, Life-Cycle & Service Costing (SHIP)',
    explanationSummary:
      'Modern organisations go beyond traditional volume-based absorption costing using five specialist methods: Activity-Based Costing (ABC — links overheads to actual cost drivers), Job & Batch Costing (bespoke orders priced via Mark-up or Margin), Target Costing (market-driven backwards costing), Life-Cycle Costing (tracks all revenues and costs from R&D to disposal), and Service Costing (uses composite cost units for intangible services).',
    analogiesAndRules:
      'Everyday Classroom Analogies & Mnemonics: (1) ABC Household Analogy: Instead of splitting household expenses (groceries, fruits, kitchen utilities) blindly by bedroom size, group them into a Meal Prep Cost Pool and drive them by "Number of Meals Cooked" — just as factories like Unilever split setup/inspection pools by setups and inspections! (2) Service Costing SHIP Mnemonic: Simultaneity (produced & consumed together), Heterogeneity (varies every time), Intangibility (cannot touch/store), Perishability (unsold hotel room/airline seat tonight is lost forever). (3) Life-Cycle Golden Fact: ~90% of a product’s total lifecycle costs are committed/locked in during the Design & Development stage. (4) Target Costing: Price-takers compute Target Cost = Competitive Market Price − Desired Profit, then close any Cost Gap via value engineering (never by sacrificing perceived quality).',
    workedExamples:
      'Mark-up vs Margin Formula Distinction: Mark-up is % of COST → Selling Price = Cost × (1 + mark-up). Margin is % of SELLING PRICE → Selling Price = Cost ÷ (1 − margin). Quick check: Cost = $80; 25% Mark-up → Price = $80 × 1.25 = $100 (profit $20); 25% Margin → Price = $80 ÷ 0.75 = $106.67 (profit $26.67 = 25% of $106.67). Service Composite Cost Units: Passenger-kilometres (transport), Occupied Room-Nights (hotels), Patient-Days (hospitals), Chargeable Consultant Hours (audit firms).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.12 · Area D',
    areaCode: 'D',
    sessionDate: '14.11',
    topic: 'Functional Budgets, Principal Budget Factor & Capital vs Revenue Expenditure',
    explanationSummary:
      'Budgeting coordinates departments through a Budget Committee and Budget Manual. Always begin the functional budget sequence with the Principal Budget Factor (the limiting factor constraining activity — usually sales demand, occasionally scarce materials or machine capacity). Every downstream budget (production, material usage, material purchases, labour utilisation, cash) cascades mathematically from it.',
    analogiesAndRules:
      'Functional Budget Chain Formula: (1) Production Units = Budgeted Sales + Closing FG Inventory − Opening FG Inventory. (2) Material Usage (kg/litres) = Production Units × Material per Unit. (3) Material Purchases = Material Usage + Closing RM Inventory − Opening RM Inventory. Capital vs Revenue Expenditure Rule: Capital Expenditure (Capex) creates or improves the earning capacity/value of a non-current asset → Capitalised on Balance Sheet (SOFP). Revenue Expenditure (Revex) maintains or restores an asset back to its original condition → Written off immediately as an expense in P&L.',
    workedExamples:
      'Bakery Functional Budget Classroom Walkthrough: Three products (Sponge, Jam, Cream cakes) with budgeted sales revenues $360,000, $840,000, and $240,000. After adjusting for opening/closing finished goods, compute Flour usage (5 kg, 6 kg, 7 kg per cake → 10,800 + 28,800 + 7,560 = 47,160 kg × $0.50 = $23,580) and Milk usage (4 L, 5 L, 6 L per cake → 8,640 + 24,000 + 6,480 = 39,120 L × $0.70 = $27,384), then adjust for opening/closing ingredient stocks (e.g., closing milk stock = 8,160 litres) to arrive at the Material Purchases Budget and Mixer/Cook Labour Budgets.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.13 · Area D',
    areaCode: 'D',
    sessionDate: '15.11',
    topic: 'Cash Budgets, Credit Collection Lags & Cash Surplus/Deficit Management',
    explanationSummary:
      'A Cash Budget forecasts monthly cash inflows and outflows to spot liquidity shortfalls before they occur and plan short-term investments for surpluses. Structure: Total Cash Receipts (A) − Total Cash Payments (B) = Net Cash Flow (Surplus/Deficit), then + Opening Cash Balance = Closing Cash Balance (which becomes next month’s Opening Balance).',
    analogiesAndRules:
      'Critical Cash Budget Exclusion Rule: NEVER include non-cash items! Strip out depreciation, amortisation, profit/loss on asset disposal, bad debt provisions, and credit sales that have not yet been collected in cash. Always map receivables and payables using a month-by-month timing matrix (e.g. 20% cash sales in month 0, 50% received in month +1 net of settlement discount, 25% received in month +2, 5% irrecoverable debt never received). Note: Budgeting & Cash Budgets are a guaranteed Section B 10-mark MTQ pillar!',
    workedExamples:
      'Managing Forecast Positions: Temporary Deficit → arrange bank overdraft, defer non-urgent capex, tighten receivable collection, negotiate supplier credit; Long-term Deficit → raise equity/long-term debt or sell surplus assets. Temporary Surplus → invest in liquid money-market deposits or treasury bills; Long-term Surplus → expand operations, repay debt, or pay dividends.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.14 · Area D',
    areaCode: 'D',
    sessionDate: '21.11',
    topic: 'Time Value of Money: Compounding, EAR, Discounting, Delayed Annuities & Perpetuities',
    explanationSummary:
      'Money received today is worth more than the same amount in the future due to investment return opportunity, inflation, and risk. Compounding moves cash forward (FV = P(1 + r)^n); Discounting brings future cash back to Today’s Present Value (PV = FV × Discount Factor). When interest compounds more than once a year, convert the nominal rate into the true Effective Annual Rate (EAR) using (1 + R) = (1 + r)^n.',
    analogiesAndRules:
      'Simple vs Compound Intuition: At 10% simple interest, $100 earns $10/yr every year → $130 after 3 years. At 10% compound interest, interest earns interest ($100 → $110 → $121 → $133.10). Discounting vs Compounding: PV = FV × DF; FV = PV ÷ DF. Two Bulletproof Methods for Delayed Annuities (e.g., identical cash flows in Years 3 to 6): Method 1 (Subtraction) = [AF(n=6) − AF(n=2)] × CF; Method 2 (Discount Back) = [AF(n=4) × DF(n=2)] × CF. Perpetuity Formula: Standard (starts Year 1 forever) PV = CF ÷ r; Delayed (starts Year t forever) PV = (CF ÷ r) × DF(t − 1).',
    workedExamples:
      'Discounting Classroom Proof: What is $5,000 received in 1 year worth today at 10%? PV = $5,000 × (1 ÷ 1.10) = $5,000 × 0.9091 = $4,545. Check: If you invest $4,545 today at 10%, it grows to $4,545 × 1.10 = $5,000 in 1 year! 10% Discount Factors: Y1 = 0.909, Y2 = 0.826, Y3 = 0.751. EAR Example: 2% per quarter → (1.02)^4 − 1 = 8.24% effective annual rate (higher than the 8% nominal rate).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.14–15 · Area D',
    areaCode: 'D',
    sessionDate: '22.10',
    topic: 'Capital Investment Appraisal (Payback, NPV, IRR) & Relevant Costing Rules',
    explanationSummary:
      'Projects are appraised using Payback Period (years to recover initial outlay — ignores TVM and post-payback cash), Discounted Payback (uses cumulative PVs), Net Present Value (NPV = ΣPV of inflows − Initial Outlay), and Internal Rate of Return (IRR — the discount rate where NPV = 0). Only Relevant Costs (future, incremental cash flows arising directly from the decision) belong in project appraisals.',
    analogiesAndRules:
      'Decision Rules: NPV > 0 → ACCEPT (maximises shareholder wealth). IRR > Cost of Capital → ACCEPT; IRR < Cost of Capital → REJECT. IRR Formula: IRR ≈ a + [NPV_a ÷ (NPV_a − NPV_b)] × (b − a) — watch the double negative when NPV_b is negative! Mutually Exclusive Projects Trap: ALWAYS pick the project with the higher absolute NPV ($), NOT the higher IRR (%), because IRR is a relative percentage that ignores project scale. Unconventional cash flows (sign changes after Year 0) can produce multiple IRRs. Relevant vs Irrelevant Costs: RELEVANT = Avoidable costs, Opportunity costs (foregone benefit of next best alternative), Incremental/Differential costs, Specific fixed costs. IRRELEVANT = Sunk costs (already spent), Committed costs, General/apportioned fixed overheads, Non-cash depreciation.',
    workedExamples:
      'Kirby Co IRR Interpolation Concept: Compute NPV at a lower discount rate (positive NPV_a) and a higher discount rate (negative NPV_b — say a 5% gap), then interpolate where NPV hits $0. Example Payback Interpolation: If cumulative cash flows recover the initial investment 3 months into Year 4, Payback = 3 years and 3 months (3.25 years).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.16 · Area E',
    areaCode: 'E',
    sessionDate: '28.11',
    topic: 'Standard Costing, Four Types of Standards & Flexible vs Flexed Budgets',
    explanationSummary:
      'Standard Costing sets predetermined target unit costs and revenues (a Standard Cost Card) to measure efficiency and investigate variances. Under Absorption Costing, the standard cost card includes Fixed Production OH per unit; under Marginal Costing, it includes variable costs only. Standards should only be revised for uncontrollable external changes (inflation, new supplier tariffs), never to hide operational inefficiency.',
    analogiesAndRules:
      'Four Types of Standards: (1) Ideal Standard — assumes perfect zero-waste, zero-idle conditions (unachievable, often demotivates staff); (2) Attainable Standard — assumes efficient operations with realistic allowances for normal loss/downtime (best for motivation and budgeting); (3) Current Standard — based on existing working practices (no incentive to improve); (4) Basic Standard — old unchanged historical benchmark (useless for day-to-day control). Flexible vs Flexed Budget: A Flexible Budget is built BEFORE the period for several possible activity levels; a Flexed Budget is built AFTER the period by flexing variable standards to the ACTUAL output achieved so you compare apples with apples!',
    workedExamples:
      'Flexed Budget Classroom Walkthrough: Original budget = 1,000 units (Material 1 kg @ $2 = $2,000; Labour $3 = $3,000; VOH $0.75 = $750; Fixed OH $250; Total Cost $6,000; Revenue @ $10 = $10,000). Actual output = 1,200 units. Flexed Budget for 1,200 units: Material = 1,200 × $2 = $2,400 (Actual $2,100 → $300 F); Labour = 1,200 × $3 = $3,600 (Actual $3,300 → $300 F); VOH = 1,200 × $0.75 = $900 (Actual $800 → $100 F); Fixed OH stays $250 (Actual $230 → $20 F); Total Flexed Cost = $7,150 vs Actual $6,430 = $720 F Total Cost Variance! Flexed Revenue = $12,000 vs Actual $11,800 = $200 A Sales Price Variance.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.16–17 · Area E',
    areaCode: 'E',
    sessionDate: '28.11–29.11',
    topic: 'Direct Material, Direct Labour & Variable Overhead Variance Breakdown',
    explanationSummary:
      'Cost variances split total flexed budget vs actual cost differences into Price/Rate variances (paid more or less per unit of input) and Usage/Efficiency variances (used more or fewer kg/hours than standard for actual output). Always verify whether the variance helps profit (Favourable, F) or hurts profit (Adverse, A).',
    analogiesAndRules:
      'Zero-Error ACCA Variance Rules: (1) Material Price Variance uses Quantity PURCHASED (unless closing inventory is valued at actual cost) — Purchasing Manager’s responsibility. Material Usage Variance uses Quantity USED vs Standard Qty for ACTUAL output — Production Manager’s responsibility. (2) Labour Rate Variance uses Actual Hours PAID; Idle Time Variance = Idle Hours × Standard Rate (ALWAYS Adverse); Labour Efficiency Variance uses Actual Hours WORKED (excluding idle time!) vs Standard Hours for ACTUAL output. (3) Variable OH Efficiency Variance is simply the Labour Efficiency Variance in HOURS × Standard VOH Rate per hour!',
    workedExamples:
      'Interdependence Example: Buying cheaper lower-grade raw material creates a Favourable Material Price Variance, but extra scrap/rework triggers an Adverse Material Usage Variance and Adverse Labour Efficiency Variance. Variable OH Efficiency Classroom Check: If Labour Efficiency Variance = 40 hours Favourable and Standard VOH Rate = $1.50/hr, then Variable OH Efficiency Variance = 40 hrs F × $1.50 = $60 Favourable.',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Ch.17 · Area E',
    areaCode: 'E',
    sessionDate: '29.11',
    topic: 'Fixed Overhead Variances, Sales Variances & Operating Statements (AC vs MC)',
    explanationSummary:
      'Fixed Overhead and Sales Volume variances differ sharply between Standard Absorption Costing (AC) and Standard Marginal Costing (MC). Under MC, Fixed OH has ONLY an Expenditure Variance and Sales Volume uses Standard Contribution/unit. Under AC, Fixed OH Total Variance equals Over/Under-Absorption and splits into Expenditure + Volume (where Volume = Capacity + Efficiency), while Sales Volume uses Standard Profit/unit.',
    analogiesAndRules:
      'Saturday Study Analogy (Capacity vs Efficiency): Suppose you budget Saturday to study 3 chapters at 2.5 hrs each = 7.5 Budgeted Hours. (a) Capacity Variance asks: Did you put in more or fewer study hours than 7.5 hrs? Working 10 hours instead of 7.5 hrs = 2.5 hrs Favourable Capacity! (b) Efficiency Variance asks: How fast did you finish each chapter compared to the 2.5-hr standard? Taking 10 hours for 3 chapters (standard 7.5 hrs) = 2.5 hrs Adverse Efficiency! Together they explain your total Fixed OH Volume Variance. Operating Statement Reconciliation Ladder: Original Budgeted Profit + Sales Volume Variance = Flexed Budgeted Profit → + Sales Price Variance + All Cost Variances (F adds, A subtracts) = Actual Profit.',
    workedExamples:
      'AC Fixed OH Variance Equations: Expenditure = Budgeted FOH − Actual FOH. Volume = (Actual Units − Budgeted Units) × Fixed OAR/unit. Volume Capacity = (Actual Hours Worked − Budgeted Hours) × Fixed OAR/hr. Volume Efficiency = (Standard Hours for Actual Output − Actual Hours Worked) × Fixed OAR/hr. Cross-check: Capacity + Efficiency = Volume, and Expenditure + Volume = Total Fixed OH Variance (= Absorbed FOH − Actual FOH).',
    sourceFile: SOURCE_LABEL,
  },
  {
    chapterRef: 'Study Strategy · ALL',
    areaCode: 'A',
    sessionDate: '10.10',
    topic: 'ACCA MA (F2) Weekly Study Plan & Exam Revision Method',
    explanationSummary:
      'Consistent weekly consolidation beats last-minute cramming for ACCA MA because Chapters 1–18 build sequentially (Area A cost behaviour underpins Area B forecasting, Area C absorption/marginal underpins Area E variances and Area D budgets).',
    analogiesAndRules:
      'Proven 5-Step Classroom Mastery Routine: (1) Attend/review the chapter lesson and immediately work through every chapter illustration and activity MANUALLY (do not just read answers!). (2) Distill the chapter into a crisp 1-page summary sheet of key rules and traps. (3) Take an 8-hour retention break, then attempt 10 timed MCQs on that chapter to lock in active recall. (4) Revise 1–2 chapters per day using chapter summaries plus ACCA Study Hub & BPP Exam Kit practice — explicitly practising Section B 10-mark MTQs for Areas D, E, and F. (5) Complete a mixed question bank and sit 3 full timed 2-hour CBE mock exams before exam day.',
    workedExamples:
      'Section B High-Yield Exam Priority: Chapters covering Budgeting/Cash Budgets (Area D), Standard Costing & Variances (Area E), and Performance Measurement / ROI / RI / Balanced Scorecard (Area F) guarantee the 3 × 10-mark Section B MTQs (30% of the entire paper).',
    sourceFile: SOURCE_LABEL,
  },
];
