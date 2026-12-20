"use client";
import { useRouter } from "next/navigation";
import { getSample } from "@/data/resumes";
import { getJob } from "@/data/jobs";
import { useStore } from "./store";

/** Create a workspace from a sample candidate and jump straight to the live agent run. */
export function useStartSample() {
  const router = useRouter();
  const create = useStore((s) => s.createWorkspace);
  return (id: string) => {
    const c = getSample(id);
    const j = c && getJob(c.defaultJobId);
    if (!c || !j) return;
    create({ resumeText: c.resumeText, jdText: j.text, jobId: j.id, githubUser: c.githubUser, portfolioText: c.portfolioText, techsnapIds: c.techsnapIds, sampleId: c.id });
    router.push("/run");
  };
}
