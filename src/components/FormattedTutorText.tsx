import React from 'react';

interface FormattedTutorTextProps {
  text: string;
  showCostBehaviourDiagram?: boolean;
}

function renderInlineSegments(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((segment, index) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    if (segment.startsWith('`') && segment.endsWith('`') && segment.length > 2) {
      return (
        <code
          key={index}
          className="px-1.5 py-0.5 rounded bg-slate-100 text-[#9F1239] font-mono text-[12px]"
        >
          {segment.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={index}>{segment}</React.Fragment>;
  });
}

export function CostBehaviourSvgGrid() {
  return (
    <div className="my-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
      <div className="text-[11px] font-medium text-slate-500 mb-2">
        Cost Behaviour Patterns (Total Cost vs Activity Level)
      </div>
      <svg viewBox="0 0 400 100" className="w-full h-auto" role="img" aria-label="Four cost behaviour graphs: Fixed, Variable, Stepped, Semi-Variable">
        <g transform="translate(8,4)">
          <line x1="12" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="12" y1="12" x2="12" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="12" y1="38" x2="84" y2="38" stroke="#c8102e" strokeWidth="2.4" />
          <text x="48" y="88" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1e293b">Fixed</text>
        </g>
        <g transform="translate(106,4)">
          <line x1="12" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="12" y1="12" x2="12" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="12" y1="72" x2="84" y2="16" stroke="#059669" strokeWidth="2.4" />
          <text x="48" y="88" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1e293b">Variable</text>
        </g>
        <g transform="translate(204,4)">
          <line x1="12" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="12" y1="12" x2="12" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
          <polyline points="12,56 36,56 36,38 60,38 60,20 84,20" fill="none" stroke="#d97706" strokeWidth="2.4" />
          <text x="48" y="88" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1e293b">Stepped</text>
        </g>
        <g transform="translate(302,4)">
          <line x1="12" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="12" y1="12" x2="12" y2="72" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="12" y1="50" x2="84" y2="16" stroke="#0284c7" strokeWidth="2.4" />
          <text x="48" y="88" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1e293b">Semi-Variable</text>
        </g>
      </svg>
    </div>
  );
}

/**
 * Pure React markdown renderer (no raw HTML injection) for AI tutor replies.
 */
export function FormattedTutorText({ text, showCostBehaviourDiagram }: FormattedTutorTextProps) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listBuffer: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listBuffer.length === 0) return;
    blocks.push(
      <ul key={keyPrefix} className="list-disc pl-5 space-y-1 text-[13.5px] text-slate-700 leading-relaxed">
        {listBuffer.map((item, idx) => (
          <li key={idx}>{renderInlineSegments(item)}</li>
        ))}
      </ul>
    );
    listBuffer = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`list-${idx}`);
      return;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushList(`list-${idx}`);
      blocks.push(
        <h4
          key={`h-${idx}`}
          className="font-display font-bold text-slate-900 text-[14px] pt-2 first:pt-0"
        >
          {renderInlineSegments(headingMatch[1])}
        </h4>
      );
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      listBuffer.push(bulletMatch[1]);
      return;
    }

    flushList(`list-${idx}`);
    blocks.push(
      <p key={`p-${idx}`} className="text-[13.5px] text-slate-700 leading-relaxed">
        {renderInlineSegments(line)}
      </p>
    );
  });

  flushList('list-end');

  return (
    <div className="space-y-2">
      {blocks}
      {showCostBehaviourDiagram && <CostBehaviourSvgGrid />}
    </div>
  );
}
