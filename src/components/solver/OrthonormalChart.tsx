import { useMemo } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

interface PointData { id: string; x: number; y: number; color?: string; }
interface SegmentData { from: string; to: string; color?: string; dashed?: boolean; label?: string; }
interface CircleData { center: string; radius: number; color?: string; fill?: boolean; }
interface FunctionCurve { expression?: string; label?: string; color?: string; points: { x: number; y: number }[]; }
interface VectorData { from: string; to: string; color?: string; label?: string; }

export interface OrthonormalData {
  type: "orthonormal";
  title?: string;
  xMin?: number; xMax?: number; yMin?: number; yMax?: number;
  unit?: number;
  points?: PointData[];
  segments?: SegmentData[];
  circles?: CircleData[];
  functions?: FunctionCurve[];
  vectors?: VectorData[];
}

const COLORS = ["#3b82f6", "#ef4444", "#22c55e", "#a855f7", "#f97316", "#06b6d4"];

const OrthonormalChart = ({ data }: { data: OrthonormalData }) => {
  const isMobile = useIsMobile();

  const config = useMemo(() => {
    const xMin = data.xMin ?? -5;
    const xMax = data.xMax ?? 6;
    const yMin = data.yMin ?? -2;
    const yMax = data.yMax ?? 7;
    const unit = data.unit ?? 1;
    const cellPx = isMobile ? 36 : 50;
    const width = (xMax - xMin) * cellPx;
    const height = (yMax - yMin) * cellPx;
    const margin = { top: 30, right: 30, bottom: 30, left: 30 };
    const svgW = width + margin.left + margin.right;
    const svgH = height + margin.top + margin.bottom;

    const toSvgX = (x: number) => margin.left + (x - xMin) * cellPx;
    const toSvgY = (y: number) => margin.top + (yMax - y) * cellPx;

    const pointMap = new Map<string, PointData>();
    data.points?.forEach(p => pointMap.set(p.id, p));

    return { xMin, xMax, yMin, yMax, unit, cellPx, svgW, svgH, margin, toSvgX, toSvgY, pointMap };
  }, [data, isMobile]);

  const { xMin, xMax, yMin, yMax, unit, cellPx, svgW, svgH, toSvgX, toSvgY, pointMap } = config;
  const originX = toSvgX(0);
  const originY = toSvgY(0);
  const tickFontSize = isMobile ? 11 : 13;
  const labelFontSize = isMobile ? 12 : 14;
  const pointRadius = isMobile ? 6 : 7;
  const font = "'IBM Plex Sans Arabic', 'Segoe UI', sans-serif";

  // Grid lines
  const gridLines: JSX.Element[] = [];
  for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
    if (x === 0) continue;
    gridLines.push(
      <line key={`gx-${x}`} x1={toSvgX(x)} y1={toSvgY(yMax)} x2={toSvgX(x)} y2={toSvgY(yMin)}
        stroke="#ffffff" strokeWidth={0.3} opacity={0.15} />
    );
  }
  for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) {
    if (y === 0) continue;
    gridLines.push(
      <line key={`gy-${y}`} x1={toSvgX(xMin)} y1={toSvgY(y)} x2={toSvgX(xMax)} y2={toSvgY(y)}
        stroke="#ffffff" strokeWidth={0.3} opacity={0.15} />
    );
  }

  // Tick marks
  const xTicks: JSX.Element[] = [];
  for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x += unit) {
    if (x === 0) continue;
    xTicks.push(
      <g key={`xt-${x}`}>
        <line x1={toSvgX(x)} y1={originY - 4} x2={toSvgX(x)} y2={originY + 4} stroke="#ffffff" strokeWidth={1.5} />
        <text x={toSvgX(x)} y={originY + 18} textAnchor="middle" fill="#ffffff" fontSize={tickFontSize} fontFamily={font} opacity={0.8}>{x}</text>
      </g>
    );
  }
  const yTicks: JSX.Element[] = [];
  for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y += unit) {
    if (y === 0) continue;
    yTicks.push(
      <g key={`yt-${y}`}>
        <line x1={originX - 4} y1={toSvgY(y)} x2={originX + 4} y2={toSvgY(y)} stroke="#ffffff" strokeWidth={1.5} />
        <text x={originX - 10} y={toSvgY(y) + 5} textAnchor="end" fill="#ffffff" fontSize={tickFontSize} fontFamily={font} opacity={0.8}>{y}</text>
      </g>
    );
  }

  return (
    <div className="my-4 rounded-2xl overflow-hidden shadow-lg" dir="ltr"
      style={{ background: "linear-gradient(145deg, #1a1a2e 0%, #16213e 50%, #0f172a 100%)" }}>
      {data.title && (
        <h3 className="text-base sm:text-lg font-bold text-white pt-4 pb-1 text-center tracking-tight" dir="rtl">
          📐 {data.title}
        </h3>
      )}
      <div className="flex justify-center p-3 sm:p-5 overflow-x-auto">
        <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="max-w-full h-auto">
          <defs>
            <marker id="ortho-arrow-x" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#ffffff" />
            </marker>
            <marker id="ortho-arrow-y" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#ffffff" />
            </marker>
            <marker id="ortho-arrow-vec" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0.5, 9 3.5, 0 6.5" fill="currentColor" />
            </marker>
          </defs>

          {/* Grid */}
          {gridLines}

          {/* Axes */}
          <line x1={toSvgX(xMin)} y1={originY} x2={toSvgX(xMax)} y2={originY}
            stroke="#ffffff" strokeWidth={2} markerEnd="url(#ortho-arrow-x)" />
          <line x1={originX} y1={toSvgY(yMin)} x2={originX} y2={toSvgY(yMax)}
            stroke="#ffffff" strokeWidth={2} markerEnd="url(#ortho-arrow-y)" />

          {/* Axis labels */}
          <text x={toSvgX(xMax) + 8} y={originY + 5} fill="#ffffff" fontSize={labelFontSize + 2} fontWeight="bold" fontFamily={font}>x</text>
          <text x={originX + 10} y={toSvgY(yMax) - 8} fill="#ffffff" fontSize={labelFontSize + 2} fontWeight="bold" fontFamily={font}>y</text>
          <text x={originX - 16} y={originY + 18} fill="#ffffff" fontSize={tickFontSize} fontWeight="600" fontFamily={font} opacity={0.7}>O</text>

          {/* Ticks */}
          {xTicks}
          {yTicks}

          {/* Functions */}
          {data.functions?.map((fn, fi) => {
            const color = fn.color || COLORS[fi % COLORS.length];
            const pathData = fn.points.map((p, i) => `${i === 0 ? "M" : "L"} ${toSvgX(p.x)} ${toSvgY(p.y)}`).join(" ");
            return (
              <g key={`fn-${fi}`}>
                <path d={pathData} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
                {fn.label && fn.points.length > 0 && (
                  <text x={toSvgX(fn.points[fn.points.length - 1].x) + 8} y={toSvgY(fn.points[fn.points.length - 1].y) - 8}
                    fill={color} fontSize={labelFontSize} fontWeight="bold" fontFamily={font}>{fn.label}</text>
                )}
              </g>
            );
          })}

          {/* Circles */}
          {data.circles?.map((c, ci) => {
            const center = pointMap.get(c.center);
            if (!center) return null;
            const color = c.color || COLORS[(ci + 2) % COLORS.length];
            const r = c.radius * cellPx;
            return (
              <circle key={`circle-${ci}`} cx={toSvgX(center.x)} cy={toSvgY(center.y)} r={r}
                fill={c.fill ? `${color}20` : "none"} stroke={color} strokeWidth={2}
                strokeDasharray={c.fill ? undefined : "6 3"} />
            );
          })}

          {/* Segments */}
          {data.segments?.map((seg, si) => {
            const from = pointMap.get(seg.from);
            const to = pointMap.get(seg.to);
            if (!from || !to) return null;
            const color = seg.color || "#ffffff";
            return (
              <g key={`seg-${si}`}>
                <line x1={toSvgX(from.x)} y1={toSvgY(from.y)} x2={toSvgX(to.x)} y2={toSvgY(to.y)}
                  stroke={color} strokeWidth={2} strokeDasharray={seg.dashed ? "6 4" : undefined} />
                {seg.label && (
                  <text x={(toSvgX(from.x) + toSvgX(to.x)) / 2 + 8} y={(toSvgY(from.y) + toSvgY(to.y)) / 2 - 8}
                    fill={color} fontSize={tickFontSize} fontWeight="600" fontFamily={font}>{seg.label}</text>
                )}
              </g>
            );
          })}

          {/* Vectors */}
          {data.vectors?.map((vec, vi) => {
            const from = pointMap.get(vec.from);
            const to = pointMap.get(vec.to);
            if (!from || !to) return null;
            const color = vec.color || COLORS[(vi + 1) % COLORS.length];
            return (
              <g key={`vec-${vi}`} style={{ color }}>
                <line x1={toSvgX(from.x)} y1={toSvgY(from.y)} x2={toSvgX(to.x)} y2={toSvgY(to.y)}
                  stroke={color} strokeWidth={2.5} markerEnd="url(#ortho-arrow-vec)" />
                {vec.label && (
                  <text x={(toSvgX(from.x) + toSvgX(to.x)) / 2 + 10} y={(toSvgY(from.y) + toSvgY(to.y)) / 2 - 10}
                    fill={color} fontSize={labelFontSize} fontWeight="bold" fontFamily={font}>
                    →{vec.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Points with projection lines */}
          {data.points?.map((p, pi) => {
            const color = p.color || COLORS[pi % COLORS.length];
            const px = toSvgX(p.x);
            const py = toSvgY(p.y);
            return (
              <g key={`pt-${p.id}`}>
                {/* Dashed projection lines to axes */}
                <line x1={px} y1={py} x2={px} y2={originY}
                  stroke={color} strokeWidth={1} strokeDasharray="4 3" opacity={0.5} />
                <line x1={px} y1={py} x2={originX} y2={py}
                  stroke={color} strokeWidth={1} strokeDasharray="4 3" opacity={0.5} />

                {/* Point glow */}
                <circle cx={px} cy={py} r={pointRadius + 4} fill={color} opacity={0.15} />
                {/* Point border */}
                <circle cx={px} cy={py} r={pointRadius} fill={color} stroke="#0f172a" strokeWidth={2.5} />

                {/* Label */}
                <text x={px + 12} y={py - 12} fill={color} fontSize={labelFontSize} fontWeight="bold" fontFamily={font}>
                  {p.id}({p.x},{p.y})
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default OrthonormalChart;
