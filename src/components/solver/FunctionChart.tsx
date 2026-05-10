import { useMemo } from "react";
import {
  LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";

interface FunctionChartProps {
  data: {
    type?: "line" | "pie";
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
  };
}

const LINE_COLORS = ["#2563eb", "#dc2626", "#16a34a", "#9333ea", "#ea580c"];
const PIE_COLORS = ["#2563eb", "#dc2626", "#16a34a", "#eab308", "#9333ea", "#ea580c", "#0891b2", "#db2777", "#65a30d", "#6366f1"];

const CustomPieLabel = ({ cx, cy, midAngle, outerRadius, percent, label }: any) => {
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 28;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  if (percent < 0.03) return null;
  return (
    <text x={x} y={y} fill="currentColor" className="text-foreground" textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central" fontSize={12} fontWeight={600} fontFamily="'IBM Plex Sans Arabic', sans-serif">
      {label} ({(percent * 100).toFixed(1)}%)
    </text>
  );
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg">
      {label !== undefined && <p className="text-xs text-muted-foreground mb-1 font-mono">x = {label}</p>}
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-xs font-semibold" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === "number" ? entry.value.toFixed(2) : entry.value}
        </p>
      ))}
    </div>
  );
};

const FunctionChart = ({ data }: FunctionChartProps) => {
  const chartData = useMemo(() => {
    if (!data.functions?.length) return [];
    const xSet = new Map<number, Record<string, number>>();
    data.functions.forEach((fn, fi) => {
      const key = fn.label || fn.expression || `f${fi + 1}`;
      fn.points.forEach(({ x, y }) => {
        const existing = xSet.get(x) || { x };
        existing[key] = y;
        xSet.set(x, existing);
      });
    });
    return Array.from(xSet.values()).sort((a, b) => a.x - b.x);
  }, [data]);

  const lineKeys = useMemo(() => {
    return (data.functions || []).map((fn, i) => fn.label || fn.expression || `f${i + 1}`);
  }, [data]);

  if (data.type === "pie" && data.slices?.length) {
    return (
      <div className="my-5 p-6 bg-card border-2 border-border rounded-2xl shadow-sm" dir="ltr">
        {data.title && <h3 className="text-base font-bold text-foreground mb-5 text-center tracking-tight" dir="rtl">📊 {data.title}</h3>}
        <ResponsiveContainer width="100%" height={340}>
          <PieChart>
            <Pie data={data.slices} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={110}
              paddingAngle={1} label={CustomPieLabel}
              labelLine={{ stroke: "hsl(var(--muted-foreground))", strokeWidth: 1, strokeDasharray: "3 3" }}
              strokeWidth={2} stroke="hsl(var(--background))">
              {data.slices.map((s, i) => (
                <Cell key={i} fill={s.color || PIE_COLORS[i % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0];
              return (
                <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg">
                  <p className="text-xs font-semibold text-foreground">{d.name}</p>
                  <p className="text-xs text-muted-foreground">{`${d.value}`}</p>
                </div>
              );
            }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-wrap justify-center gap-4 mt-4 pt-3 border-t border-border/50">
          {data.slices.map((s, i) => (
            <div key={i} className="flex items-center gap-2 text-xs font-medium text-foreground/80">
              <div className="w-3.5 h-3.5 rounded-sm border border-border/30" style={{ background: s.color || PIE_COLORS[i % PIE_COLORS.length] }} />
              <span>{s.label} ({s.value})</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!chartData.length) return null;

  return (
    <div className="my-5 p-5 bg-card border-2 border-border rounded-2xl shadow-sm" dir="ltr">
      {data.title && <h3 className="text-base font-bold text-foreground mb-4 text-center tracking-tight" dir="rtl">📈 {data.title}</h3>}
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} margin={{ top: 15, right: 25, left: 15, bottom: 25 }}>
          <CartesianGrid strokeDasharray="4 4" stroke="hsl(var(--border))" opacity={0.6} />
          <XAxis dataKey="x" stroke="hsl(var(--muted-foreground))" fontSize={11} fontWeight={500}
            label={data.xLabel ? { value: data.xLabel, position: "bottom", offset: 5, fontSize: 13, fontWeight: 600, fill: "hsl(var(--foreground))" } : undefined} />
          <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} fontWeight={500}
            label={data.yLabel ? { value: data.yLabel, angle: -90, position: "insideLeft", offset: 5, fontSize: 13, fontWeight: 600, fill: "hsl(var(--foreground))" } : undefined} />
          <ReferenceLine x={0} stroke="hsl(var(--foreground))" strokeWidth={1.5} opacity={0.3} />
          <ReferenceLine y={0} stroke="hsl(var(--foreground))" strokeWidth={1.5} opacity={0.3} />
          <Tooltip content={<CustomTooltip />} />
          {lineKeys.map((key, i) => (
            <Line key={key} type="monotone" dataKey={key}
              stroke={data.functions![i]?.color || LINE_COLORS[i % LINE_COLORS.length]}
              strokeWidth={2.5}
              dot={{ r: 3, strokeWidth: 2, fill: "hsl(var(--background))" }}
              activeDot={{ r: 6, strokeWidth: 2 }}
              name={key} />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <div className="flex justify-center gap-5 mt-3 pt-3 border-t border-border/50 flex-wrap">
        {lineKeys.map((key, i) => (
          <div key={key} className="flex items-center gap-2 text-xs font-medium text-foreground/80">
            <div className="w-4 h-0.5 rounded-full" style={{ background: data.functions![i]?.color || LINE_COLORS[i % LINE_COLORS.length] }} />
            <span>{key}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FunctionChart;
