import React from 'react';
import { toSafeExternalUrl } from '../utils/safeUrl';

function renderInlineTokens(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(\*\*[^*]+\*\*|`[^`]+`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s)]+))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    keyCounter += 1;

    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b-${keyCounter}`} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`c-${keyCounter}`}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (match[2] && match[3]) {
      const safe = toSafeExternalUrl(match[3]);
      if (safe) {
        nodes.push(
          <a
            key={`l-${keyCounter}`}
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#1D4ED8] underline decoration-[#1D4ED8]/40 underline-offset-2 hover:decoration-[#1D4ED8]"
          >
            {match[2]}
          </a>,
        );
      } else {
        nodes.push(match[2]);
      }
    } else if (match[4]) {
      const safe = toSafeExternalUrl(match[4]);
      if (safe) {
        nodes.push(
          <a
            key={`u-${keyCounter}`}
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#1D4ED8] underline decoration-[#1D4ED8]/40 underline-offset-2 hover:decoration-[#1D4ED8] break-all"
          >
            {safe}
          </a>,
        );
      } else {
        nodes.push(match[4]);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function SafeMarkdown({ content }: { content: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = content.split(/\r?\n/);
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code blocks
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blockKey += 1;
      blocks.push(
        <pre
          key={`code-${blockKey}`}
          className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      blockKey += 1;
      blocks.push(
        <h4
          key={`h-${blockKey}`}
          className="mt-3 mb-1 text-sm font-semibold text-slate-900 first:mt-0"
        >
          {renderInlineTokens(headingMatch[2])}
        </h4>,
      );
      i += 1;
      continue;
    }

    // Bullet lists
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
        i += 1;
      }
      blockKey += 1;
      blocks.push(
        <ul key={`ul-${blockKey}`} className="my-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineTokens(item)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Numbered lists
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      blockKey += 1;
      blocks.push(
        <ol
          key={`ol-${blockKey}`}
          className="my-1.5 list-decimal space-y-1 pl-5 text-sm text-slate-700"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineTokens(item)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Blank lines
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Paragraph
    blockKey += 1;
    blocks.push(
      <p key={`p-${blockKey}`} className="my-1.5 text-sm leading-relaxed text-slate-700 first:mt-0">
        {renderInlineTokens(line)}
      </p>,
    );
    i += 1;
  }

  return <div className="space-y-1">{blocks}</div>;
}
