import React from 'react';
import type { CustomDiagramSpec, DiagramKey } from '../types/acca';
import { BuiltInTopicDiagram, CustomVisualDiagram } from './TopicDiagrams';

interface FormattedTutorTextProps {
  text: string;
  showCostBehaviourDiagram?: boolean;
  diagramKey?: DiagramKey | null;
  customDiagram?: CustomDiagramSpec | null;
}

function renderInlineSegments(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((segment, index) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    if (segment.startsWith('*') && segment.endsWith('*') && segment.length > 2) {
      return (
        <em key={index} className="italic text-slate-800">
          {segment.slice(1, -1)}
        </em>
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

function parseTableRow(line: string): string[] {
  return line
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(line);
}

/**
 * Pure React markdown renderer (no raw HTML injection) for AI tutor replies,
 * supporting headings, bullets, numbered lists, callout quotes, tables, and visual explanation diagrams.
 */
export function FormattedTutorText({
  text,
  showCostBehaviourDiagram,
  diagramKey,
  customDiagram,
}: FormattedTutorTextProps) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let ulBuffer: string[] = [];
  let olBuffer: string[] = [];
  let tableBuffer: string[] = [];

  const flushUl = (keyPrefix: string) => {
    if (ulBuffer.length === 0) return;
    blocks.push(
      <ul
        key={keyPrefix}
        className="list-disc pl-5 space-y-1 text-[13.5px] text-slate-700 leading-relaxed"
      >
        {ulBuffer.map((item, idx) => (
          <li key={idx}>{renderInlineSegments(item)}</li>
        ))}
      </ul>
    );
    ulBuffer = [];
  };

  const flushOl = (keyPrefix: string) => {
    if (olBuffer.length === 0) return;
    blocks.push(
      <ol
        key={keyPrefix}
        className="list-decimal pl-5 space-y-1 text-[13.5px] text-slate-700 leading-relaxed"
      >
        {olBuffer.map((item, idx) => (
          <li key={idx}>{renderInlineSegments(item)}</li>
        ))}
      </ol>
    );
    olBuffer = [];
  };

  const flushTable = (keyPrefix: string) => {
    if (tableBuffer.length === 0) return;
    const rows = tableBuffer
      .filter((r) => !isTableSeparator(r))
      .map((r) => parseTableRow(r));
    if (rows.length >= 2) {
      const [header, ...bodyRows] = rows;
      blocks.push(
        <div
          key={keyPrefix}
          className="my-2 overflow-x-auto rounded-lg border border-slate-200 bg-white"
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white">
                {header.map((cell, ci) => (
                  <th key={ci} className="px-3 py-2 font-semibold whitespace-nowrap">
                    {renderInlineSegments(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bodyRows.map((row, ri) => (
                <tr key={ri} className={ri % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 text-slate-700 align-top leading-snug">
                      {renderInlineSegments(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } else {
      rows.forEach((r, ri) => {
        blocks.push(
          <p key={`${keyPrefix}-p-${ri}`} className="text-[13.5px] text-slate-700 leading-relaxed">
            {renderInlineSegments(r.join(' · '))}
          </p>
        );
      });
    }
    tableBuffer = [];
  };

  const flushAll = (suffix: string) => {
    flushUl(`ul-${suffix}`);
    flushOl(`ol-${suffix}`);
    flushTable(`tbl-${suffix}`);
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushAll(`${idx}`);
      return;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(line)) {
      flushAll(`${idx}`);
      blocks.push(<hr key={`hr-${idx}`} className="border-slate-200 my-2" />);
      return;
    }

    // Markdown table line
    if (line.includes('|') && (line.startsWith('|') || isTableSeparator(line) || tableBuffer.length > 0)) {
      flushUl(`ul-${idx}`);
      flushOl(`ol-${idx}`);
      tableBuffer.push(line);
      return;
    }

    flushTable(`tbl-${idx}`);

    // Heading
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushUl(`ul-${idx}`);
      flushOl(`ol-${idx}`);
      blocks.push(
        <h4
          key={`h-${idx}`}
          className="font-display font-bold text-slate-900 text-[14.5px] pt-2.5 first:pt-0"
        >
          {renderInlineSegments(headingMatch[1])}
        </h4>
      );
      return;
    }

    // Blockquote / tip callout
    const quoteMatch = line.match(/^>\s+(.+)$/);
    if (quoteMatch) {
      flushUl(`ul-${idx}`);
      flushOl(`ol-${idx}`);
      blocks.push(
        <div
          key={`q-${idx}`}
          className="px-3.5 py-2.5 rounded-lg bg-amber-50/90 border-l-4 border-[#C8102E] text-xs text-slate-800 leading-relaxed"
        >
          {renderInlineSegments(quoteMatch[1])}
        </div>
      );
      return;
    }

    // Unordered list
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      flushOl(`ol-${idx}`);
      ulBuffer.push(bulletMatch[1]);
      return;
    }

    // Ordered list
    const numMatch = line.match(/^\d+\.\s+(.+)$/);
    if (numMatch) {
      flushUl(`ul-${idx}`);
      olBuffer.push(numMatch[1]);
      return;
    }

    flushUl(`ul-${idx}`);
    flushOl(`ol-${idx}`);
    blocks.push(
      <p key={`p-${idx}`} className="text-[13.5px] text-slate-700 leading-relaxed">
        {renderInlineSegments(line)}
      </p>
    );
  });

  flushAll('end');

  const effectiveDiagramKey: DiagramKey | null =
    diagramKey ?? (showCostBehaviourDiagram ? 'cost_behaviour' : null);

  return (
    <div className="space-y-2">
      {blocks}
      {effectiveDiagramKey && <BuiltInTopicDiagram diagramKey={effectiveDiagramKey} />}
      {customDiagram && <CustomVisualDiagram spec={customDiagram} />}
    </div>
  );
}
