"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Rocket } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Stepper } from "@/components/ui/stepper";
import { JobStep } from "@/components/workspace/job-step";
import { ProofStep } from "@/components/workspace/proof-step";
import { ResumeStep } from "@/components/workspace/resume-step";
import { TechsnapStep } from "@/components/workspace/techsnap-step";
import { getSample } from "@/data/resumes";
import { getJob } from "@/data/jobs";
import { useHydrated } from "@/lib/hooks";
import { WorkspaceInputSchema, type WorkspaceInput } from "@/lib/schemas";
import { useStore } from "@/lib/store";

type Draft = WorkspaceInput & { jobId?: string };
const EMPTY: Draft = { resumeText: "", jdText: "", githubUser: "", portfolioText: "", techsnapIds: [], sampleId: "" };

const STEPS = [
  { title: "Resume", hint: "Upload or paste" },
  { title: "Target job", hint: "Paste or pick a JD" },
  { title: "GitHub & portfolio", hint: "Optional" },
  { title: "Techsnap evidence", hint: "Optional" },
];

export default function WorkspacePage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const stored = useStore((s) => s.draft);
  const setDraft = useStore((s) => s.setDraft);
  const create = useStore((s) => s.createWorkspace);
  const [d, setD] = useState<Draft>(EMPTY);
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  useEffect(() => setFurthest((f) => Math.max(f, step)), [step]);
  const [errors, setErrors] = useState<{ resume?: string; jd?: string }>({});

  useEffect(() => {
    if (hydrated && stored) setD({ ...EMPTY, ...stored });
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (p: Partial<Draft>) => {
    const next = { ...d, ...p };
    setD(next);
    setDraft(next);
  };

  const checkResume = () => {
    const r = WorkspaceInputSchema.shape.resumeText.safeParse(d.resumeText.trim());
    setErrors((e) => ({ ...e, resume: r.success ? undefined : r.error.issues[0].message }));
    return r.success;
  };
  const checkJd = () => {
    const r = WorkspaceInputSchema.shape.jdText.safeParse(d.jdText.trim());
    setErrors((e) => ({ ...e, jd: r.success ? undefined : d.jdText.trim() ? r.error.issues[0].message : "Add a job description — paste one or pick a sample role." }));
    return r.success;
  };

  const next = () => {
    if (step === 0 && !checkResume()) return;
    if (step === 1 && !checkJd()) return;
    setStep((s) => Math.min(3, s + 1));
  };

  const pickSample = (id: string) => {
    const c = getSample(id);
    if (!c) return;
    const j = getJob(c.defaultJobId);
    patch({ resumeText: c.resumeText, githubUser: c.githubUser, portfolioText: c.portfolioText, techsnapIds: c.techsnapIds, sampleId: c.id, jdText: d.jdText || j?.text || "", jobId: d.jdText ? d.jobId : j?.id });
    setErrors({});
    toast.success(`Loaded ${c.name}'s resume`, { description: "GitHub, portfolio and Techsnap evidence were pre-filled too." });
  };

  const run = () => {
    if (!checkResume()) return setStep(0);
    if (!checkJd()) return setStep(1);
    const parsed = WorkspaceInputSchema.safeParse({ ...d, resumeText: d.resumeText.trim(), jdText: d.jdText.trim() });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    create({ ...parsed.data, jobId: d.jobId });
    router.push("/run");
  };

  if (!hydrated) return <PageSkeleton />;
  // Optional steps only count as done once the user has moved past them.
  const completed = [d.resumeText.trim().length >= 80, d.jdText.trim().length >= 60, furthest > 2, furthest > 3];

  return (
    <div className="container pb-10">
      <PageHeader
        eyebrow="Workspace setup"
        title="Give RoleProof the full picture."
        description="Your resume and a target job are all that's required. GitHub, portfolio and Techsnap evidence turn claims into proof."
      />
      <Stepper steps={STEPS} current={step} completed={completed} onSelect={(i) => (i <= 1 || (completed[0] && completed[1]) ? setStep(i) : undefined)} />
      <Card className="mt-6 p-5 md:p-7">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }}>
            <div className="mb-6">
              <h2 className="text-h2">{["Upload your resume", "What job are you aiming for?", "Connect your proof of work", "Import Techsnap evidence"][step]}</h2>
              <p className="mt-1 text-[13.5px] text-muted">
                {
                  [
                    "We detect sections, the skills you claim, and the hidden skills your projects imply.",
                    "RoleProof matches you to this role in context — must-haves weigh more than nice-to-haves.",
                    "Real work moves a skill from Claimed to Demonstrated. Skip this if you don't have any yet.",
                    "Quizzes and certificates you've earned on Techsnap can verify skills instantly.",
                  ][step]
                }
              </p>
            </div>
            {step === 0 && <ResumeStep value={d.resumeText} onChange={(v) => { patch({ resumeText: v, sampleId: "" }); if (errors.resume) setErrors((e) => ({ ...e, resume: undefined })); }} error={errors.resume} onPickSample={pickSample} />}
            {step === 1 && <JobStep value={d.jdText} jobId={d.jobId} onChange={(text, jobId) => { patch({ jdText: text, jobId }); if (errors.jd) setErrors((e) => ({ ...e, jd: undefined })); }} error={errors.jd} />}
            {step === 2 && <ProofStep github={d.githubUser} portfolio={d.portfolioText} onChange={patch} />}
            {step === 3 && <TechsnapStep selected={d.techsnapIds} onChange={(ids) => patch({ techsnapIds: ids })} />}
          </motion.div>
        </AnimatePresence>
        <div className="mt-8 flex items-center justify-between border-t pt-5">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            <ArrowLeft /> Back
          </Button>
          <div className="flex items-center gap-2">
            {step >= 2 && step < 3 && (
              <Button variant="ghost" onClick={() => setStep(3)}>
                Skip
              </Button>
            )}
            {step < 3 ? (
              <Button onClick={next}>
                Continue <ArrowRight />
              </Button>
            ) : (
              <Button onClick={run} size="lg">
                <Rocket /> Run analysis
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
