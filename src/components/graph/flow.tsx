"use client";
import { Background, BackgroundVariant, Controls, Handle, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import { Award, BookOpen, FileText, Lightbulb, ListChecks, MessageSquareText, Target, Trophy } from "lucide-react";
import { memo, useMemo } from "react";
import type { EvidenceGraph, JobRequirements, Level, MatchResult, ProjectEvidence, SkillNode } from "@/lib/schemas";
import { LEVEL_META, STATUS_META, levelColor } from "@/lib/levels";
import { canonical } from "@/lib/taxonomy";
import { Github } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** @xyflow v13 reads a numeric padding as pixels (0.12 would floor to 0). */
const FIT = { padding: "36px", maxZoom: 1.1 } as const;

type SkillData = { node: SkillNode; selected: boolean; dim: boolean };
type SourceData = { label: string; kind: string; count: number; dim: boolean };
type ReqData = { skill: string; type: string; status: keyof typeof STATUS_META; dim: boolean };

const SRC_ICON: Record<string, (p: { className?: string }) => React.ReactNode> = {
  resume: FileText, hidden: Lightbulb, github: Github, portfolio: FileText, quiz: ListChecks, certificate: Award, article: BookOpen, defense: MessageSquareText, mission: Trophy,
};

const SkillNodeView = memo(function SkillNodeView({ data }: NodeProps<Node<SkillData>>) {
  const m = LEVEL_META[data.node.level];
  return (
    <div className={cn("w-[190px] rounded-xl border bg-surface px-3 py-2 shadow-card transition-all", data.selected && "ring-2 ring-accent", data.dim && "opacity-25")} style={{ borderColor: `hsl(${m.hex} / 0.55)` }}>
      <Handle type="target" position={Position.Left} className="!size-1.5 !border-0 !bg-border" />
      <div className="flex items-center gap-2">
        <span className={cn("size-2 shrink-0 rounded-full", m.dot)} />
        <span className="truncate text-[12.5px] font-semibold text-fg">{data.node.skill}</span>
        <span className="tabular ml-auto text-[11px] text-muted">{data.node.confidence}</span>
      </div>
      <div className="mt-1.5 h-1 rounded-full bg-surface-2"><div className={cn("h-full rounded-full", m.dot)} style={{ width: `${data.node.confidence}%` }} /></div>
      <Handle type="source" position={Position.Right} className="!size-1.5 !border-0 !bg-border" />
    </div>
  );
});

const SourceNodeView = memo(function SourceNodeView({ data }: NodeProps<Node<SourceData>>) {
  const Icon = SRC_ICON[data.kind] ?? FileText;
  return (
    <div className={cn("flex w-[200px] items-center gap-2 rounded-xl border bg-surface-2 px-3 py-2 transition-opacity", data.dim && "opacity-25")}>
      <Icon className="size-3.5 shrink-0 text-muted" />
      <span className="truncate text-[12px] text-fg">{data.label}</span>
      <span className="tabular ml-auto text-[10.5px] text-subtle">{data.count}</span>
      <Handle type="source" position={Position.Right} className="!size-1.5 !border-0 !bg-border" />
    </div>
  );
});

const ReqNodeView = memo(function ReqNodeView({ data }: NodeProps<Node<ReqData>>) {
  return (
    <div className={cn("w-[180px] rounded-xl border border-dashed bg-surface px-3 py-2 transition-opacity", data.dim && "opacity-25")}>
      <Handle type="target" position={Position.Left} className="!size-1.5 !border-0 !bg-border" />
      <div className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-wider text-subtle"><Target className="size-3" />{data.type === "must-have" ? "Must-have" : "Nice-to-have"}</div>
      <div className="mt-0.5 flex items-center justify-between gap-2">
        <span className="truncate text-[12.5px] font-semibold">{data.skill}</span>
        <span className={cn("rounded-full px-1.5 py-px text-[10px] font-medium ring-1 ring-inset", STATUS_META[data.status].cls)}>{STATUS_META[data.status].label}</span>
      </div>
    </div>
  );
});

const nodeTypes = { skill: SkillNodeView, source: SourceNodeView, req: ReqNodeView };

export function EvidenceFlow({ graph, job, match, evidence, levels, onlyJob, selected, onSelect }: {
  graph: EvidenceGraph; job: JobRequirements; match: MatchResult; evidence: ProjectEvidence[]; levels: Set<Level>; onlyJob: boolean; selected: string | null; onSelect: (s: string | null) => void;
}) {
  const { nodes, edges, layoutKey } = useMemo(() => {
    const skills = graph.skills.filter((s) => levels.has(s.level) && (onlyJob ? s.requiredBy.length > 0 || match.requirements.some((r) => r.evidence.some((e) => s.sources.some((x) => x.id === e.id))) : s.explicit || s.hidden || s.requiredBy.length > 0)).slice(0, onlyJob ? 24 : 32);
    const keep = new Set(skills.map((s) => s.skill));

    // Source nodes (grouped)
    type Src = { id: string; label: string; kind: string; skills: Set<string> };
    const srcs = new Map<string, Src>();
    const add = (id: string, label: string, kind: string, skill: string) => {
      if (!keep.has(skill)) return;
      if (!srcs.has(id)) srcs.set(id, { id, label, kind, skills: new Set() });
      srcs.get(id)!.skills.add(skill);
    };
    for (const s of skills)
      for (const src of s.sources) {
        if (src.type === "resume") add("src-resume", "Resume claims", "resume", s.skill);
        else if (src.type === "hidden") add("src-hidden", "Implied by your work", "hidden", s.skill);
        else if (src.type === "defense") add("src-defense", "Defense answers", "defense", s.skill);
        else if (src.type === "mission") add("src-mission", "Verified missions", "mission", s.skill);
      }
    for (const e of evidence) for (const sk of e.skills) add(`src-${e.id}`, e.source === "github" ? e.title : e.title.replace(/^Techsnap /, ""), e.kind === "repo" ? "github" : e.kind, canonical(sk));

    const focus = selected ? new Set<string>([selected]) : null;
    const srcList = Array.from(srcs.values());
    const order = (r: { skill: string }) => { const i = skills.findIndex((x) => x.skill === canonical(r.skill)); return i < 0 ? 999 : i; };
    const reqList = [...job.requirements].sort((a, b) => order(a) - order(b));
    const GAP = 58;
    const colH = (n: number) => n * GAP;
    const H = Math.max(colH(srcList.length), colH(skills.length), colH(reqList.length));
    const off = (n: number) => (H - colH(n)) / 2;
    // Each requirement sits on the row of the skill it links to, so those edges run straight across.
    const skillY = new Map(skills.map((s, i) => [s.skill, off(skills.length) + i * GAP]));
    let prevY = off(skills.length) - GAP;
    const reqY = reqList.map((r) => {
      const y = Math.max(skillY.get(canonical(r.skill)) ?? prevY + GAP, prevY + GAP);
      prevY = y;
      return y;
    });

    const nodes: Node[] = [
      ...srcList.map((s, i) => ({ id: s.id, type: "source", position: { x: 0, y: off(srcList.length) + i * GAP }, data: { label: s.label, kind: s.kind, count: s.skills.size, dim: !!focus && !Array.from(s.skills).some((x) => focus.has(x)) } })),
      ...skills.map((s, i) => ({ id: `sk-${s.skill}`, type: "skill", position: { x: 400, y: off(skills.length) + i * GAP }, data: { node: s, selected: selected === s.skill, dim: !!focus && !focus.has(s.skill) } })),
      ...reqList.map((r, i) => {
        const m = match.requirements.find((x) => x.reqId === r.id);
        return { id: r.id, type: "req", position: { x: 800, y: reqY[i] }, data: { skill: r.skill, type: r.type, status: m?.status ?? "missing", dim: !!focus && !focus.has(canonical(r.skill)) } };
      }),
    ];
    const edges: Edge[] = [];
    for (const s of srcList)
      for (const sk of Array.from(s.skills)) {
        const node = skills.find((x) => x.skill === sk)!;
        const on = !focus || focus.has(sk);
        edges.push({ id: `${s.id}->${sk}`, source: s.id, target: `sk-${sk}`, style: { stroke: levelColor(node.level), strokeOpacity: on ? 0.55 : 0.06, strokeWidth: on && focus ? 2 : 1.2 }, animated: !!focus && on });
      }
    for (const r of reqList) {
      const sk = canonical(r.skill);
      if (!keep.has(sk)) continue;
      const node = skills.find((x) => x.skill === sk)!;
      const on = !focus || focus.has(sk);
      edges.push({ id: `sk-${sk}->${r.id}`, source: `sk-${sk}`, target: r.id, style: { stroke: levelColor(node.level), strokeOpacity: on ? 0.7 : 0.06, strokeWidth: 1.6, strokeDasharray: node.level === "CLAIMED" ? "4 4" : undefined } });
    }
    return { nodes, edges, layoutKey: nodes.map((n) => n.id).join("|") };
  }, [graph, job, match, evidence, levels, onlyJob, selected]);

  return (
    <ReactFlow
      key={layoutKey}
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      minZoom={0.2}
      nodesDraggable
      nodesConnectable={false}
      onNodeClick={(_, n) => (n.type === "skill" ? onSelect((n.data as SkillData).node.skill) : n.type === "req" ? onSelect(canonical((n.data as ReqData).skill)) : onSelect(null))}
      onPaneClick={() => onSelect(null)}
      style={{ width: "100%", height: "100%" }}
      fitViewOptions={FIT}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="hsl(var(--border))" />
      <Controls showInteractive={false} position="bottom-left" />
    </ReactFlow>
  );
}
