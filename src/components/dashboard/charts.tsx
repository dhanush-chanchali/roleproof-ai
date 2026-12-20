"use client";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LEVELS, type Level } from "@/lib/schemas";
import { LEVEL_META, levelColor } from "@/lib/levels";
import type { HistoryPoint } from "@/lib/store";

const tip = { contentStyle: { background: "hsl(var(--surface))", border: "1px solid hsl(var(--border))", borderRadius: 10, fontSize: 12 }, labelStyle: { color: "hsl(var(--fg))" }, itemStyle: { color: "hsl(var(--fg))" } };

export function LevelDistribution({ counts }: { counts: Record<Level, number> }) {
  const data = LEVELS.map((l) => ({ name: LEVEL_META[l].label, v: counts[l], l }));
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
        <XAxis dataKey="name" tick={{ fill: "hsl(var(--muted))", fontSize: 11.5 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--subtle))", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: "hsl(var(--surface-2))" }} {...tip} formatter={(v) => [v, "Skills"]} />
        <Bar dataKey="v" radius={[8, 8, 2, 2]} maxBarSize={56} animationDuration={800}>
          {data.map((d) => <Cell key={d.l} fill={levelColor(d.l)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HistoryChart({ history }: { history: HistoryPoint[] }) {
  const data = history.map((h, i) => ({ name: i === 0 ? "Initial" : `#${i}`, fit: h.fit, readiness: h.readiness }));
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
        <XAxis dataKey="name" tick={{ fill: "hsl(var(--muted))", fontSize: 11.5 }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fill: "hsl(var(--subtle))", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip {...tip} />
        <Line type="monotone" dataKey="readiness" name="Readiness" stroke="hsl(var(--accent))" strokeWidth={2.5} dot={{ r: 4, fill: "hsl(var(--accent))" }} animationDuration={800} />
        <Line type="monotone" dataKey="fit" name="Fit" stroke="hsl(var(--lvl-demonstrated))" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} animationDuration={800} />
      </LineChart>
    </ResponsiveContainer>
  );
}
