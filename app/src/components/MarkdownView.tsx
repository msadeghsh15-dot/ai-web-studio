"use client";

import React from "react";

/**
 * Lightweight, XSS-safe Markdown renderer for Persian study sections & exam night notes
 * (replaces raw whitespace-pre-line output flagged in Muse Round 5).
 */
function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-bold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          dir="ltr"
          className="rounded bg-paper px-1.5 py-0.5 font-mono text-xs text-brand"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export default function MarkdownView({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyPrefix}`} className="list-disc space-y-1 pr-5 text-sm leading-8">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith("### ")) {
      flushList(idx);
      blocks.push(
        <h4 key={idx} className="pt-2 text-sm font-extrabold text-ink">
          {renderInline(line.slice(4))}
        </h4>
      );
    } else if (line.startsWith("## ")) {
      flushList(idx);
      blocks.push(
        <h3 key={idx} className="pt-2 text-base font-extrabold text-ink">
          {renderInline(line.slice(3))}
        </h3>
      );
    } else if (line.startsWith("# ")) {
      flushList(idx);
      blocks.push(
        <h2 key={idx} className="pt-2 text-lg font-extrabold text-ink">
          {renderInline(line.slice(2))}
        </h2>
      );
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(line.slice(2));
    } else {
      flushList(idx);
      blocks.push(
        <p key={idx} className="text-sm leading-8 text-ink/90">
          {renderInline(line)}
        </p>
      );
    }
  });
  flushList(lines.length);

  return <div className="space-y-2">{blocks}</div>;
}
