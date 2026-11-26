import { useMemo, useState } from 'react';
import { Search, AlertTriangle, ArrowRight } from 'lucide-react';
import {
  ESSENTIAL_READING_BANK,
  REVISION_CARDS,
  TOP_12_TRAPS,
} from '../data/accaData';
import type { SyllabusArea, SyllabusFilter } from '../types/acca';

type RevisionTab = 'cards' | 'essential' | 'traps';

interface RevisionViewProps {
  onPracticeArea: (area: SyllabusArea) => void;
}

export function RevisionView({ onPracticeArea }: RevisionViewProps) {
  const [subTab, setSubTab] = useState<RevisionTab>('cards');
  const [searchQuery, setSearchQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState<SyllabusFilter>('ALL');

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return REVISION_CARDS.filter((c) => {
      if (areaFilter !== 'ALL' && c.a !== areaFilter) return false;
      if (!q) return true;
      return `${c.title} ${c.formula} ${c.plain} ${c.example}`.toLowerCase().includes(q);
    });
  }, [searchQuery, areaFilter]);

  const filteredTraps = useMemo(() => {
    if (areaFilter === 'ALL') return TOP_12_TRAPS;
    return TOP_12_TRAPS.filter((t) => t.area === areaFilter);
  }, [areaFilter]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Revision Cards, Essential Reading &amp; Examiner Traps
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Plain-English formula decoders, worked plug-in numbers, and the 12 highest-frequency CBE traps.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70">
          {(
            [
              ['cards', 'Formula Cards'],
              ['essential', 'Essential Reading'],
              ['traps', 'Top 12 Traps'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                subTab === id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar for Cards & Traps */}
      {subTab !== 'essential' && (
        <div className="flex flex-wrap items-center gap-3">
          {subTab === 'cards' && (
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search formula, symbol, or topic (e.g., EOQ, High-Low, Variance, IRR)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#C8102E]"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-slate-200">
            {(['ALL', 'A', 'B', 'C', 'D', 'E', 'F'] as SyllabusFilter[]).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAreaFilter(a)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  areaFilter === a
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {a === 'ALL' ? 'All Areas' : `Area ${a}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: Formula Cards */}
      {subTab === 'cards' && (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredCards.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No formula cards match &ldquo;{searchQuery}&rdquo;. Try clearing your search or switching syllabus areas.
            </div>
          ) : (
            filteredCards.map((card) => (
              <div
                key={card.title}
                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display font-bold text-[15px] text-slate-900 leading-snug">
                      {card.title}
                    </h3>
                    <div className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                      <span>Area {card.a}</span>
                      <span className="mx-1.5">·</span>
                      <span
                        className={
                          card.tag.includes('GIVEN')
                            ? 'text-emerald-700 font-semibold'
                            : 'text-[#C8102E] font-semibold'
                        }
                      >
                        {card.tag === 'MUST MEMORISE' ? 'Must memorise' : 'Given on sheet'}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-900 text-amber-200 font-mono text-xs font-medium px-3.5 py-2.5 leading-relaxed">
                    {card.formula}
                  </div>

                  <p className="text-[13px] text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">Plain English: </span>
                    {card.plain}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-900">Plug-in Example: </span>
                  {card.example}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: BPP Essential Reading */}
      {subTab === 'essential' && (
        <div className="space-y-4">
          {(Object.entries(ESSENTIAL_READING_BANK) as [SyllabusArea, (typeof ESSENTIAL_READING_BANK)[SyllabusArea]][]).map(
            ([area, reading]) => (
              <div
                key={area}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display font-bold text-base text-slate-900">
                    {reading.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onPracticeArea(area)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C8102E] hover:bg-[#9F1239] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Practice Area {area} Kit Drill
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <ul className="list-disc pl-5 space-y-1.5 text-[13.5px] text-slate-700 leading-relaxed">
                  {reading.checklist.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>

                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-xs border-collapse text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2 px-3 font-semibold">Formula</th>
                        <th className="py-2 px-3 font-semibold">Expression</th>
                        <th className="py-2 px-3 font-semibold">Exam Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {reading.formulas.map(([name, expr, status], idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-semibold text-slate-900">{name}</td>
                          <td className="py-2 px-3 font-mono text-slate-800">{expr}</td>
                          <td
                            className={`py-2 px-3 font-semibold whitespace-nowrap ${
                              status.includes('GIVEN') ? 'text-emerald-700' : 'text-[#C8102E]'
                            }`}
                          >
                            {status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* TAB 3: Top 12 Examiner Traps */}
      {subTab === 'traps' && (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredTraps.map((trap) => (
            <div
              key={trap.title}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 font-display font-bold text-sm text-slate-900">
                  <AlertTriangle className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                  <span>{trap.title}</span>
                </div>
                <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                  Area {trap.area}
                </span>
              </div>
              <p className="text-[13px] text-slate-700 leading-relaxed pl-6">{trap.detail}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
