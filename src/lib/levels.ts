import type { Level, MatchStatus } from "./schemas";

export const LEVEL_META: Record<Level, { label: string; short: string; desc: string; text: string; bg: string; ring: string; dot: string; hex: string }> = {
  CLAIMED: { label: "Claimed", short: "Only stated in the resume", desc: "A recruiter has to take your word for it.", text: "text-lvl-claimed", bg: "bg-lvl-claimed/10", ring: "ring-lvl-claimed/30", dot: "bg-lvl-claimed", hex: "var(--lvl-claimed)" },
  DEMONSTRATED: { label: "Demonstrated", short: "Backed by GitHub, project or portfolio evidence", desc: "There is public work that shows it.", text: "text-lvl-demonstrated", bg: "bg-lvl-demonstrated/10", ring: "ring-lvl-demonstrated/30", dot: "bg-lvl-demonstrated", hex: "var(--lvl-demonstrated)" },
  DEFENDED: { label: "Defended", short: "Answered project-specific questions well", desc: "You explained how you actually built it.", text: "text-lvl-defended", bg: "bg-lvl-defended/10", ring: "ring-lvl-defended/30", dot: "bg-lvl-defended", hex: "var(--lvl-defended)" },
  VERIFIED: { label: "Verified", short: "Passed a mission or work simulation, or holds an issuer-verified credential", desc: "Independently checked against clear criteria.", text: "text-lvl-verified", bg: "bg-lvl-verified/10", ring: "ring-lvl-verified/30", dot: "bg-lvl-verified", hex: "var(--lvl-verified)" },
};

export const STATUS_META: Record<MatchStatus, { label: string; cls: string }> = {
  met: { label: "Met", cls: "bg-lvl-verified/10 text-lvl-verified ring-lvl-verified/30" },
  partial: { label: "Claimed only", cls: "bg-warn/10 text-warn ring-warn/30" },
  hidden: { label: "Hidden", cls: "bg-lvl-defended/10 text-lvl-defended ring-lvl-defended/30" },
  missing: { label: "Missing", cls: "bg-danger/10 text-danger ring-danger/30" },
};

export const levelColor = (l: Level) => `hsl(${LEVEL_META[l].hex})`;

export const UPGRADE_HINT: Record<Level, string> = {
  CLAIMED: "Link a repo or project that uses it to reach Demonstrated — or answer a Defense question about it.",
  DEMONSTRATED: "Answer a project-specific Defense question to reach Defended.",
  DEFENDED: "Pass a job-specific work simulation, complete a skill mission or add an issuer-verified certification to reach Verified.",
  VERIFIED: "Top level. Keep the evidence fresh with new work.",
};
