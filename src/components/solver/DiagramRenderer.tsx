import { useMemo } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

interface DiagramNode {
  id: string;
  label: string;
  color?: string;
}

interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

interface DiagramData {
  title?: string;
  direction?: "TB" | "LR" | "RL" | "BT";
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

const NODE_COLORS = ["#0891b2", "#16a34a", "#9333ea", "#dc2626", "#ea580c", "#2563eb", "#d97706"];

function wrapLabel(label: string, maxChars: number) {
  const words = label.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  if (lines.length <= 3) return lines;
  const kept = lines.slice(0, 3);
  kept[2] = `${kept[2].slice(0, Math.max(1, maxChars - 1))}…`;
  return kept;
}

interface LayoutNode {
  id: string;
  label: string;
  color: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LayoutEdge {
  from: LayoutNode;
  to: LayoutNode;
  label?: string;
}

const DiagramRenderer = ({ data }: { data: DiagramData }) => {
  const isMobile = useIsMobile();

  const { layoutNodes, layoutEdges, svgWidth, svgHeight } = useMemo(() => {
    // On mobile, force vertical layout
    const forceVertical = isMobile;
    const isVertical = forceVertical || !data.direction || data.direction === "TB" || data.direction === "BT";
    const nodeW = isMobile ? 140 : 180;
    const nodeH = isMobile ? 56 : 60;
    const gapX = isMobile ? 30 : 50;
    const gapY = isMobile ? 50 : 70;

    const adj = new Map<string, string[]>();
    const inDeg = new Map<string, number>();
    data.nodes.forEach(n => { adj.set(n.id, []); inDeg.set(n.id, 0); });
    data.edges.forEach(e => {
      adj.get(e.from)?.push(e.to);
      inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
    });

    const layers: string[][] = [];
    const visited = new Set<string>();
    let queue = data.nodes.filter(n => (inDeg.get(n.id) || 0) === 0).map(n => n.id);
    if (queue.length === 0) queue = [data.nodes[0]?.id].filter(Boolean);

    while (queue.length > 0) {
      const layer: string[] = [];
      const next: string[] = [];
      for (const id of queue) {
        if (visited.has(id)) continue;
        visited.add(id);
        layer.push(id);
        for (const child of (adj.get(id) || [])) {
          if (!visited.has(child)) next.push(child);
        }
      }
      if (layer.length) layers.push(layer);
      queue = next;
    }

    const remaining = data.nodes.filter(n => !visited.has(n.id));
    if (remaining.length) layers.push(remaining.map(n => n.id));

    const nodeMap = new Map<string, DiagramNode>();
    data.nodes.forEach(n => nodeMap.set(n.id, n));

    const positions = new Map<string, LayoutNode>();

    layers.forEach((layer, layerIdx) => {
      layer.forEach((id, colIdx) => {
        const node = nodeMap.get(id)!;
        const x = isVertical ? colIdx * (nodeW + gapX) : layerIdx * (nodeW + gapX);
        const y = isVertical ? layerIdx * (nodeH + gapY) : colIdx * (nodeH + gapY);
        positions.set(id, {
          id, label: node.label,
          color: node.color || NODE_COLORS[layerIdx % NODE_COLORS.length],
          x, y, w: nodeW, h: nodeH,
        });
      });
    });

    const totalLayerWidths = layers.map(layer => layer.length * (nodeW + gapX) - gapX);
    const maxLayerWidth = Math.max(...totalLayerWidths);
    layers.forEach((layer, layerIdx) => {
      const layerW = totalLayerWidths[layerIdx];
      const offset = (maxLayerWidth - layerW) / 2;
      layer.forEach(id => {
        const pos = positions.get(id)!;
        if (isVertical) pos.x += offset;
        else pos.y += offset;
      });
    });

    const lNodes = Array.from(positions.values());
    const lEdges: LayoutEdge[] = data.edges.map(e => ({
      from: positions.get(e.from)!,
      to: positions.get(e.to)!,
      label: e.label,
    })).filter(e => e.from && e.to);

    const padding = isMobile ? 30 : 50;
    const w = maxLayerWidth + nodeW + padding * 2;
    const h = layers.length * (nodeH + gapY) - gapY + nodeH + padding * 2;

    lNodes.forEach(n => { n.x += padding; n.y += padding; });

    return {
      layoutNodes: lNodes,
      layoutEdges: lEdges,
      svgWidth: isVertical ? w : layers.length * (nodeW + gapX) - gapX + nodeW + padding * 2,
      svgHeight: isVertical ? h : maxLayerWidth + nodeH + padding * 2,
    };
  }, [data, isMobile]);

  if (!data.nodes?.length) return null;

  const fontSize = isMobile ? 11 : 13;

  return (
    <div className="my-4 p-3 sm:p-5 bg-card border-2 border-border/60 rounded-2xl shadow-lg overflow-x-auto" dir="ltr">
      {data.title && <h3 className="text-sm sm:text-base font-bold text-foreground mb-4 text-center tracking-tight" dir="rtl">📊 {data.title}</h3>}
      <div className="flex justify-center">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="max-w-full h-auto"
          role="img"
          aria-label={data.title || "مخطط علمي"}
        >
          <defs>
            {layoutEdges.map((_, i) => (
              <marker key={`arrow-${i}`} id={`arrowhead-${i}`} markerWidth="12" markerHeight="8" refX="11" refY="4" orient="auto">
                <polygon points="0 0, 12 4, 0 8" fill="hsl(var(--muted-foreground))" opacity={0.7} />
              </marker>
            ))}
            <filter id="node-shadow" x="-10%" y="-10%" width="130%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="4" floodOpacity="0.15" />
            </filter>
          </defs>

          {layoutEdges.map((edge, i) => {
            const fx = edge.from.x + edge.from.w / 2;
            const fy = edge.from.y + edge.from.h;
            const tx = edge.to.x + edge.to.w / 2;
            const ty = edge.to.y;
            const midY = (fy + ty) / 2;
            return (
              <g key={`edge-${i}`}>
                <path d={`M ${fx} ${fy} C ${fx} ${midY}, ${tx} ${midY}, ${tx} ${ty}`}
                  fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth={2}
                  markerEnd={`url(#arrowhead-${i})`} opacity={0.6} />
                {edge.label && (
                  <>
                    <rect x={(fx + tx) / 2 - edge.label.length * 3.5 - 6} y={midY - 14}
                      width={edge.label.length * 7 + 12} height={18} rx={9}
                      fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth={1} />
                    <text x={(fx + tx) / 2} y={midY - 3} textAnchor="middle"
                      fill="hsl(var(--muted-foreground))" fontSize={isMobile ? 9 : 10}
                      fontFamily="'IBM Plex Sans Arabic', sans-serif" fontWeight={500}>
                      {edge.label}
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {layoutNodes.map((node) => (
            <g key={node.id} filter="url(#node-shadow)">
              <rect x={node.x} y={node.y} width={node.w} height={node.h} rx={14} ry={14}
                fill={node.color} opacity={0.12} />
              <rect x={node.x} y={node.y} width={node.w} height={node.h} rx={14} ry={14}
                fill="none" stroke={node.color} strokeWidth={2.5} />
              <rect x={node.x + node.w - 5} y={node.y + 10} width={4} height={node.h - 20}
                rx={2} fill={node.color} opacity={0.6} />
              <text x={node.x + node.w / 2} y={node.y + node.h / 2}
                textAnchor="middle" dominantBaseline="central"
                fill="hsl(var(--foreground))" fontSize={fontSize} fontWeight={600}
                fontFamily="'IBM Plex Sans Arabic', sans-serif">
                {wrapLabel(node.label, isMobile ? 17 : 23).map((line, lineIndex, lines) => (
                  <tspan
                    key={lineIndex}
                    x={node.x + node.w / 2}
                    y={node.y + node.h / 2 + (lineIndex - (lines.length - 1) / 2) * (fontSize + 4)}
                  >
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};

export default DiagramRenderer;
