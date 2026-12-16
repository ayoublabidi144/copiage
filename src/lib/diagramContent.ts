export interface DiagramNode {
  id: string;
  label: string;
  color?: string;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface DiagramData {
  title?: string;
  direction?: "TB" | "LR" | "RL" | "BT";
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

const DIRECTIONS = new Set(["TB", "LR", "RL", "BT"]);

function normalizedJson(source: string) {
  return source
    .trim()
    .replace(/^json\s*/i, "")
    .replace(/,\s*([}\]])/g, "$1");
}

function parseJsonCandidates(raw: string): unknown {
  const source = normalizedJson(raw);
  const start = source.indexOf("{");
  const end = source.lastIndexOf("}");
  const candidates = [source];
  if (start >= 0 && end > start) candidates.push(source.slice(start, end + 1));

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // Try the next candidate, then recover complete objects below.
    }
  }
  return null;
}

function readString(raw: string, key: string): string | undefined {
  const match = new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`).exec(raw);
  if (!match) return undefined;
  try {
    return JSON.parse(`"${match[1]}"`) as string;
  } catch {
    return match[1];
  }
}

function normalizeDiagram(value: any): DiagramData | null {
  if (!value || !Array.isArray(value.nodes)) return null;

  const nodes: DiagramNode[] = value.nodes.flatMap((node: any) => {
    if (!node || (typeof node.id !== "string" && typeof node.id !== "number")) return [];
    if (typeof node.label !== "string" || !node.label.trim()) return [];
    return [{
      id: String(node.id),
      label: node.label.trim(),
      ...(typeof node.color === "string" && /^#[0-9a-f]{3,8}$/i.test(node.color) ? { color: node.color } : {}),
    }];
  });
  if (!nodes.length) return null;

  const ids = new Set(nodes.map((node) => node.id));
  const edges: DiagramEdge[] = Array.isArray(value.edges)
    ? value.edges.flatMap((edge: any) => {
        if (!edge) return [];
        const from = String(edge.from ?? "");
        const to = String(edge.to ?? "");
        if (!ids.has(from) || !ids.has(to)) return [];
        return [{ from, to, ...(typeof edge.label === "string" ? { label: edge.label } : {}) }];
      })
    : [];

  return {
    title: typeof value.title === "string" ? value.title : undefined,
    direction: DIRECTIONS.has(value.direction) ? value.direction : "TB",
    nodes,
    edges,
  };
}

function recoverArrayObjects(raw: string, key: "nodes" | "edges"): any[] {
  const keyMatch = new RegExp(`"${key}"\\s*:\\s*\\[`, "i").exec(raw);
  if (!keyMatch) return [];

  const start = keyMatch.index + keyMatch[0].length;
  const remainder = raw.slice(start);
  const nextArray = remainder.search(/"(?:nodes|edges)"\s*:\s*\[/i);
  const section = nextArray >= 0 ? remainder.slice(0, nextArray) : remainder;

  return [...section.matchAll(/\{[^{}]*\}/g)].flatMap((match) => {
    const parsed = parseJsonCandidates(match[0]);
    return parsed && typeof parsed === "object" ? [parsed] : [];
  });
}

function recoverDiagram(raw: string): DiagramData | null {
  const nodes = recoverArrayObjects(raw, "nodes");
  if (!nodes.length) return null;
  const edges = recoverArrayObjects(raw, "edges");
  return normalizeDiagram({
    title: readString(raw, "title"),
    direction: readString(raw, "direction") || "TB",
    nodes,
    edges,
  });
}

/** Parse complete diagram JSON and recover valid stages from imperfect model output. */
export function parseDiagramData(raw: string): DiagramData | null {
  return normalizeDiagram(parseJsonCandidates(raw)) || recoverDiagram(raw);
}

export function diagramFallbackTitle(raw: string): string {
  return readString(raw, "title") || "المخطط العلمي";
}
