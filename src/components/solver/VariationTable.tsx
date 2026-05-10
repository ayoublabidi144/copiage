import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

export interface VariationTableData {
  title?: string;
  /** Function name displayed in left column, e.g. "f(x)" or "f'(x)" */
  functionName?: string;
  /** Values on the x-axis row, in order. Use "-∞" / "+∞" for infinities. */
  xValues: string[];
  /** Sign row: one entry per interval (length = xValues.length - 1). Each: "+", "-", "0". */
  signs?: string[];
  /**
   * Variations row: one entry per interval describing the function's behavior.
   * Use "up" (↗ croissante), "down" (↘ décroissante), or "const" (constante).
   * Length = xValues.length - 1.
   */
  variations: ("up" | "down" | "const")[];
  /**
   * Optional values of f at each x (length = xValues.length).
   * Use "" or "||" for forbidden values / undefined points.
   */
  fValues?: string[];
}

const ArrowUp = () => (
  <svg viewBox="0 0 60 60" className="w-full h-10" preserveAspectRatio="none" aria-hidden="true">
    <line x1="5" y1="55" x2="55" y2="5" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinecap="round" />
    <polygon points="55,5 47,10 50,17" fill="hsl(var(--primary))" />
  </svg>
);

const ArrowDown = () => (
  <svg viewBox="0 0 60 60" className="w-full h-10" preserveAspectRatio="none" aria-hidden="true">
    <line x1="5" y1="5" x2="55" y2="55" stroke="hsl(var(--destructive))" strokeWidth="2.5" strokeLinecap="round" />
    <polygon points="55,55 47,50 50,43" fill="hsl(var(--destructive))" />
  </svg>
);

const ArrowConst = () => (
  <svg viewBox="0 0 60 60" className="w-full h-10" preserveAspectRatio="none" aria-hidden="true">
    <line x1="5" y1="30" x2="55" y2="30" stroke="hsl(var(--muted-foreground))" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const InlineMath = ({ text }: { text: string }) => {
  if (!text) return <span>—</span>;
  // Wrap raw text in $...$ if it contains math-y characters and isn't already wrapped
  const wrapped = text.includes("$") ? text : `$${text}$`;
  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{ p: ({ children }) => <span className="inline">{children}</span> }}
    >
      {wrapped}
    </ReactMarkdown>
  );
};

const SignCell = ({ value }: { value: string }) => {
  const v = value.trim();
  let color = "text-foreground";
  if (v === "+") color = "text-primary font-bold";
  else if (v === "-") color = "text-destructive font-bold";
  else if (v === "0") color = "text-muted-foreground font-bold";
  return <span className={`text-base ${color}`}>{v || "—"}</span>;
};

const VariationTable = ({ data }: { data: VariationTableData }) => {
  const { title, functionName = "f(x)", xValues, signs, variations, fValues } = data;
  const intervals = xValues.length - 1;
  if (intervals < 1) return null;

  // Grid: 1 label column + (intervals * 2 + 1) value/interval columns
  // Pattern: [label] [x0] [interval0] [x1] [interval1] [x2] ...
  const cols = 1 + xValues.length + intervals;
  const gridStyle = {
    gridTemplateColumns: `minmax(70px, auto) repeat(${cols - 1}, minmax(50px, 1fr))`,
  };

  return (
    <div className="my-5 rounded-xl border border-border/80 overflow-hidden shadow-sm bg-card" dir="ltr">
      {title && (
        <div className="bg-primary/15 px-4 py-2 text-sm font-bold text-primary text-center border-b border-border/60" dir="rtl">
          {title}
        </div>
      )}
      <div className="overflow-x-auto">
        <div className="grid min-w-[420px] text-sm" style={gridStyle}>
          {/* Row 1: x */}
          <div className="px-3 py-2 bg-muted/40 font-bold text-center border-b border-l border-border/40">
            <InlineMath text="x" />
          </div>
          {xValues.map((xv, i) => (
            <div key={`x-${i}`} className="contents">
              <div className="px-2 py-2 bg-muted/20 text-center border-b border-l border-border/40 font-medium">
                <InlineMath text={xv} />
              </div>
              {i < intervals && (
                <div className="bg-muted/20 border-b border-l border-border/40" />
              )}
            </div>
          ))}

          {/* Row 2: sign of f' (optional) */}
          {signs && signs.length === intervals && (
            <>
              <div className="px-3 py-2 font-bold text-center border-b border-l border-border/40 bg-muted/20">
                <InlineMath text={functionName.includes("'") ? functionName : `${functionName.replace("(x)", "")}'(x)`} />
              </div>
              {xValues.map((_, i) => (
                <div key={`s-${i}`} className="contents">
                  <div className="px-2 py-2 text-center border-b border-l border-border/40 text-muted-foreground">
                    {/* sign at boundary point — usually 0 if it's a root, blank otherwise */}
                  </div>
                  {i < intervals && (
                    <div className="px-2 py-2 text-center border-b border-l border-border/40 bg-background">
                      <SignCell value={signs[i]} />
                    </div>
                  )}
                </div>
              ))}
            </>
          )}

          {/* Row 3: variations of f */}
          <div className="px-3 py-2 font-bold text-center border-l border-border/40 bg-muted/20 flex items-center justify-center">
            <InlineMath text={functionName} />
          </div>
          {xValues.map((_, i) => (
            <div key={`v-${i}`} className="contents">
              <div className="px-2 py-2 text-center border-l border-border/40 bg-background flex items-center justify-center min-h-[60px]">
                {fValues?.[i] ? <InlineMath text={fValues[i]} /> : <span className="text-muted-foreground">—</span>}
              </div>
              {i < intervals && (
                <div className="border-l border-border/40 bg-background flex items-center justify-center px-2 py-2">
                  {variations[i] === "up" && <ArrowUp />}
                  {variations[i] === "down" && <ArrowDown />}
                  {variations[i] === "const" && <ArrowConst />}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default memo(VariationTable);
