import { BadgeCheck, CalendarClock, Hourglass, ShieldQuestion, UserRound } from "lucide-react";
import type { CertStatus } from "@/lib/career";

export const CERT_STATUS: Record<CertStatus, { label: string; tone: "success" | "warn" | "danger" | "neutral" | "accent"; icon: React.ReactNode; blurb: string }> = {
  verified: { label: "Verified", tone: "success", icon: <BadgeCheck />, blurb: "Confirmed at the issuer and issued to you" },
  pending: { label: "Pending verification", tone: "warn", icon: <Hourglass />, blurb: "Not yet confirmed as yours" },
  unable: { label: "Unable to verify", tone: "danger", icon: <ShieldQuestion />, blurb: "Issuer couldn't confirm it" },
  expired: { label: "Expired", tone: "neutral", icon: <CalendarClock />, blurb: "Past its expiry date" },
  candidate: { label: "Candidate-provided", tone: "neutral", icon: <UserRound />, blurb: "Self-reported, no verification" },
};
