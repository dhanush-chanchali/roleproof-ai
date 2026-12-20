"use client";
import { ArrowRight, Shield } from "lucide-react";
import Link from "next/link";
import { Gate } from "@/components/shell/gate";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/states";
import { QuestionCard } from "@/components/defense/question-card";
import { useStore } from "@/lib/store";

export default function DefensePage() {
  const update = useStore((s) => s.update);
  const logActivity = useStore((s) => s.log);
  const demo = useStore((s) => s.demoMode);
  return (
    <Gate>
      {({ w, d }) => {
        const qs = w.run!.defense;
        const defended = qs.filter((q) => (w.evaluations[q.id]?.evaluation.score ?? 0) >= 4).length;
        return (
          <div className="container max-w-4xl pb-10">
            <PageHeader
              eyebrow="SkillProof Defense"
              title="Can you explain how you built it?"
              description="Questions about your own projects, aimed at skills you claim but haven't proven. Score 4/5 or more and the skill moves to Defended."
            />
            <div className="mb-6 rounded-2xl border bg-surface p-4">
              <div className="mb-2 flex justify-between text-[13px]"><span className="text-muted">{defended} of {qs.length} skills defended</span><span className="tabular font-medium">{Math.round((defended / Math.max(1, qs.length)) * 100)}%</span></div>
              <Progress value={(defended / Math.max(1, qs.length)) * 100} barClassName="bg-lvl-defended" />
            </div>
            {qs.length === 0 ? (
              <EmptyState icon={<Shield />} title="Nothing to defend" body="Every relevant skill is already proven. Head to your career plan to verify them." action={{ label: "Open career plan", href: "/plan" }} />
            ) : (
              <div className="space-y-5">
                {qs.map((q, i) => (
                  <QuestionCard
                    key={q.id}
                    q={q}
                    index={i}
                    demoMode={demo || !!w.input.sampleId}
                    level={d.graph.skills.find((s) => s.skill === q.skill)?.level ?? null}
                    prior={w.evaluations[q.id]}
                    showSample={demo || !!w.input.sampleId}
                    onEvaluated={(answer, evaluation) => {
                      if (evaluation.score >= 4) logActivity("defense", `Defended ${q.skill} (${evaluation.score}/5)`, `def:${w.id}:${q.id}`);
                      update(w.id, (x) => {
                        const defendedMap = { ...x.progress.defended };
                        if (evaluation.score >= 4) defendedMap[q.skill] = { questionId: q.id, score: evaluation.score, answer };
                        else delete defendedMap[q.skill];
                        return { ...x, evaluations: { ...x.evaluations, [q.id]: { answer, evaluation } }, progress: { ...x.progress, defended: defendedMap } };
                      });
                    }}
                  />
                ))}
              </div>
            )}
            <div className="mt-8 flex justify-end">
              <Button asChild variant="secondary"><Link href="/plan">Next: close your gaps <ArrowRight /></Link></Button>
            </div>
          </div>
        );
      }}
    </Gate>
  );
}
