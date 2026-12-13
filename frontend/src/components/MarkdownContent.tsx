import type { ReactNode } from "react";

interface MarkdownContentProps {
  content: string;
}

/**
 * Render inline markdown (**bold**, *italic*, `code`) into React elements
 * without dangerouslySetInnerHTML.
 */
function renderInline(text: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function renderTextBlock(block: string, blockKey: number): ReactNode {
  const lines = block.split("\n");
  const elements: ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keySuffix: string | number) => {
    if (!listItems) return;
    const ListTag = listItems.ordered ? "ol" : "ul";
    elements.push(
      <ListTag
        key={`list-${blockKey}-${keySuffix}`}
        className={`my-1.5 space-y-1 pl-5 ${
          listItems.ordered ? "list-decimal" : "list-disc"
        }`}
      >
        {listItems.items.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ListTag>,
    );
    listItems = null;
  };

  lines.forEach((line, idx) => {
    const unorderedMatch = line.match(/^\s*[-*]\s+(.*)$/);
    const orderedMatch = line.match(/^\s*\d+\.\s+(.*)$/);

    if (unorderedMatch) {
      if (listItems && listItems.ordered) flushList(idx);
      if (!listItems) listItems = { ordered: false, items: [] };
      listItems.items.push(unorderedMatch[1]);
      return;
    }

    if (orderedMatch) {
      if (listItems && !listItems.ordered) flushList(idx);
      if (!listItems) listItems = { ordered: true, items: [] };
      listItems.items.push(orderedMatch[1]);
      return;
    }

    flushList(idx);

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      elements.push(
        <p key={`h-${blockKey}-${idx}`} className="mt-2 mb-1 font-semibold">
          {renderInline(headingMatch[2])}
        </p>,
      );
      return;
    }

    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      elements.push(
        <hr
          key={`hr-${blockKey}-${idx}`}
          className="my-2 border-slate-200 dark:border-slate-800"
        />,
      );
      return;
    }

    if (line.trim() === "") {
      elements.push(<div key={`sp-${blockKey}-${idx}`} className="h-2" />);
      return;
    }

    elements.push(
      <p key={`p-${blockKey}-${idx}`} className="leading-relaxed">
        {renderInline(line)}
      </p>,
    );
  });

  flushList("end");
  return <div key={blockKey}>{elements}</div>;
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-1.5 break-words">
      {segments.map((segment, idx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]*\n/, "");
          return (
            <pre
              key={idx}
              className="my-2 overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-xs text-slate-100 dark:bg-slate-950"
            >
              <code>{inner}</code>
            </pre>
          );
        }
        return renderTextBlock(segment, idx);
      })}
    </div>
  );
}

