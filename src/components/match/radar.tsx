"use client";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import type { Subscores } from "@/lib/schemas";

const LABELS: Record<keyof Subscores, string> = {
  skills: "Skills",
  experienceRelevance: "Experience",
  projects: "Projects",
  impact: "Impact",
  atsReadability: "ATS readability",
  seniorityFit: "Seniority fit",
};

export function SubscoreRadar({ s }: { s: Subscores }) {
  const data = (Object.keys(LABELS) as (keyof Subscores)[]).map((k) => ({ k: LABELS[k], v: s[k] }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="hsl(var(--border))" />
        <PolarAngleAxis dataKey="k" tick={{ fill: "hsl(var(--muted))", fontSize: 11.5 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip
          cursor={false}
          contentStyle={{ background: "hsl(var(--surface))", border: "1px solid hsl(var(--border))", borderRadius: 10, fontSize: 12 }}
          labelStyle={{ color: "hsl(var(--fg))" }}
          itemStyle={{ color: "hsl(var(--fg))" }}
          formatter={(v) => [`${v}/100`, "Score"]}
        />
        <Radar dataKey="v" stroke="hsl(var(--accent))" fill="hsl(var(--accent))" fillOpacity={0.22} strokeWidth={2} isAnimationActive animationDuration={900} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function SubscoreList({ s }: { s: Subscores }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
      {(Object.keys(LABELS) as (keyof Subscores)[]).map((k) => (
        <div key={k}>
          <div className="flex justify-between text-[12px]"><span className="text-muted">{LABELS[k]}</span><span className="tabular font-medium">{s[k]}</span></div>
          <div className="mt-1 h-1 rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent/80" style={{ width: `${s[k]}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
