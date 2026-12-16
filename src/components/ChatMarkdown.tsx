import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import "katex/dist/katex.min.css";

// Allow tables, math (KaTeX) and basic formatting; block scripts/handlers/iframes
const sanitizeSchema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames || []),
    "table", "thead", "tbody", "tr", "th", "td",
    "math", "semantics", "mrow", "mi", "mo", "mn", "msup", "msub",
    "msubsup", "mfrac", "msqrt", "mroot", "mtext", "annotation", "span",
  ],
  attributes: {
    ...defaultSchema.attributes,
    "*": [
      ...((defaultSchema.attributes && defaultSchema.attributes["*"]) || []),
      "className", "style", "dir",
    ],
    span: [["className"], ["style"], "aria-hidden"],
  },
  // Strip any javascript: / data: URIs implicitly via defaultSchema's protocols
};
import FunctionChart from "@/components/solver/FunctionChart";
import DiagramRenderer from "@/components/solver/DiagramRenderer";
import OrthonormalChart, { type OrthonormalData } from "@/components/solver/OrthonormalChart";
import VariationTable, { type VariationTableData } from "@/components/solver/VariationTable";
import { diagramFallbackTitle, parseDiagramData, type DiagramData } from "@/lib/diagramContent";

interface ChatMarkdownProps {
  content: string;
}

interface GraphData {
  type?: string;
  title?: string;
  xLabel?: string;
  yLabel?: string;
  xMin?: number;
  xMax?: number;
  functions?: {
    expression: string;
    label?: string;
    color?: string;
    points: { x: number; y: number }[];
  }[];
  slices?: {
    label: string;
    value: number;
    color?: string;
  }[];
}

const GRAPH_REGEX = /```graph\s*([\s\S]*?)```/g;
const DIAGRAM_REGEX = /```diagram\s*([\s\S]*?)(?:```|$)/g;
const VARIATION_REGEX = /```variation\s*([\s\S]*?)```/g;

type Part =
  | { type: "text"; value: string }
  | { type: "graph"; value: GraphData }
  | { type: "diagram"; value: DiagramData }
  | { type: "diagram-error"; value: string }
  | { type: "orthonormal"; value: OrthonormalData }
  | { type: "variation"; value: VariationTableData };

export function extractParts(content: string): Part[] {
  const parts: Part[] = [];
  const allMatches: { index: number; length: number; part: Part }[] = [];

  for (const match of content.matchAll(GRAPH_REGEX)) {
    try {
      const graphData = JSON.parse(match[1]) as GraphData;
      if ((graphData as any).type === "orthonormal") {
        allMatches.push({ index: match.index!, length: match[0].length, part: { type: "orthonormal", value: graphData as unknown as OrthonormalData } });
      } else if (graphData.functions?.length || graphData.slices?.length) {
        allMatches.push({ index: match.index!, length: match[0].length, part: { type: "graph", value: graphData } });
      }
    } catch { /* invalid JSON */ }
  }

  for (const match of content.matchAll(DIAGRAM_REGEX)) {
    const diagramData = parseDiagramData(match[1]);
    allMatches.push({
      index: match.index!,
      length: match[0].length,
      part: diagramData
        ? { type: "diagram", value: diagramData }
        : { type: "diagram-error", value: diagramFallbackTitle(match[1]) },
    });
  }

  for (const match of content.matchAll(VARIATION_REGEX)) {
    try {
      const varData = JSON.parse(match[1]) as VariationTableData;
      if (Array.isArray(varData.xValues) && Array.isArray(varData.variations)) {
        allMatches.push({ index: match.index!, length: match[0].length, part: { type: "variation", value: varData } });
      }
    } catch { /* invalid JSON */ }
  }

  allMatches.sort((a, b) => a.index - b.index);

  let lastIndex = 0;
  for (const m of allMatches) {
    const before = content.slice(lastIndex, m.index);
    if (before.trim()) parts.push({ type: "text", value: before });
    parts.push(m.part);
    lastIndex = m.index + m.length;
  }

  const remaining = content.slice(lastIndex);
  if (remaining.trim()) parts.push({ type: "text", value: remaining });

  return parts.length ? parts : [{ type: "text", value: content }];
}

/** Inline KaTeX-aware text renderer for table cells */
const MathAwareText = ({ children }: { children: React.ReactNode }) => {
  if (typeof children !== "string") {
    return <>{children}</>;
  }
  const text = children;
  // Split on inline math $...$ and render with KaTeX
  const parts = text.split(/(\$[^$]+\$)/g);
  if (parts.length === 1) return <>{text}</>;
  
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
          const math = part.slice(1, -1);
          return (
            <ReactMarkdown
              key={i}
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeKatex]}
              components={{
                p: ({ children }) => <span className="inline">{children}</span>,
              }}
            >
              {`$${math}$`}
            </ReactMarkdown>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
};

const MarkdownBlock = ({ content }: { content: string }) => (
  <ReactMarkdown
    remarkPlugins={[remarkMath, remarkGfm]}
    rehypePlugins={[rehypeRaw, [rehypeSanitize, sanitizeSchema], rehypeKatex]}
    components={{
      h2: ({ children }) => (
        <h2 className="text-base font-bold text-primary mt-5 mb-2 border-b border-border/60 pb-1.5 flex items-center gap-2">
          {children}
        </h2>
      ),
      h3: ({ children }) => (
        <h3 className="text-sm font-semibold text-secondary mt-4 mb-1.5">{children}</h3>
      ),
      p: ({ children }) => (
        <p className="mb-2.5 leading-[2.5] text-foreground/90">{children}</p>
      ),
      ul: ({ children }) => (
        <ul className="list-disc list-inside space-y-1.5 mr-3 text-foreground/85 mb-3">{children}</ul>
      ),
      ol: ({ children }) => (
        <ol className="list-decimal list-inside space-y-1.5 mr-3 text-foreground/85 mb-3">{children}</ol>
      ),
      li: ({ children }) => <li className="leading-[2.5]">{children}</li>,
      strong: ({ children }) => <strong className="text-foreground font-semibold">{children}</strong>,
      code: ({ children, className }) => {
        const isBlock = className?.includes("language-");
        if (isBlock) {
          return (
            <code className="block bg-muted rounded-lg p-3 text-xs font-mono overflow-x-auto my-2 text-foreground/80" dir="ltr">
              {children}
            </code>
          );
        }
        return (
          <code className="bg-primary/10 text-primary px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
        );
      },
      hr: () => <hr className="border-border/50 my-4" />,
      blockquote: ({ children }) => (
        <blockquote className="border-r-2 border-primary/40 pr-3 mr-1 my-3 text-muted-foreground italic">{children}</blockquote>
      ),
      // ===== Professional Table Components =====
      table: ({ children }) => (
        <div className="my-5 rounded-xl border border-border/80 overflow-hidden shadow-sm" dir="rtl">
          <div className="overflow-x-auto -webkit-overflow-scrolling-touch">
            <table className="w-full text-sm border-collapse min-w-[280px]">
              {children}
            </table>
          </div>
        </div>
      ),
      thead: ({ children }) => (
        <thead className="bg-primary/15 text-foreground">
          {children}
        </thead>
      ),
      tbody: ({ children }) => (
        <tbody>{children}</tbody>
      ),
      tr: ({ children, ...props }) => {
        // Check if inside tbody for zebra striping
        return (
          <tr className="border-b border-border/40 even:bg-muted/20 odd:bg-transparent hover:bg-muted/30 transition-colors">
            {children}
          </tr>
        );
      },
      th: ({ children }) => (
        <th className="px-3 py-2.5 text-right text-xs font-bold text-primary border-l border-border/30 first:border-l-0 whitespace-nowrap">
          <MathAwareText>{children as any}</MathAwareText>
        </th>
      ),
      td: ({ children }) => (
        <td className="px-3 py-2.5 text-right text-sm text-foreground/90 border-l border-border/20 first:border-l-0">
          <MathAwareText>{children as any}</MathAwareText>
        </td>
      ),
    }}
  >
    {content}
  </ReactMarkdown>
);

const ChatMarkdown = ({ content }: ChatMarkdownProps) => {
  const parts = useMemo(() => extractParts(content), [content]);

  return (
    <div className="prose prose-sm max-w-none text-right chat-markdown dark:prose-invert" dir="rtl">
      {parts.map((part, i) => {
        if (part.type === "graph") return <FunctionChart key={i} data={part.value as any} />;
        if (part.type === "diagram-error") return (
          <div key={i} role="note" className="my-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-center">
            <p className="font-semibold text-foreground">تعذّر عرض {part.value}</p>
            <p className="mt-1 text-xs leading-6 text-muted-foreground">بيانات الرسم غير مكتملة. أعد توليد الإجابة لإظهار المخطط بدلاً من الكود.</p>
          </div>
        );
        if (part.type === "diagram") return <div key={i} className="diagram-container"><DiagramRenderer data={part.value as DiagramData} /></div>;
        if (part.type === "orthonormal") return <div key={i} className="chart-container"><OrthonormalChart data={part.value as OrthonormalData} /></div>;
        if (part.type === "variation") return <VariationTable key={i} data={part.value as VariationTableData} />;
        return <MarkdownBlock key={i} content={part.value as string} />;
      })}
    </div>
  );
};

export default ChatMarkdown;
