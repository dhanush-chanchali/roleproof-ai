import {
  Award, BookOpen, Bot, Briefcase, Building2, ClipboardCheck, ClipboardList, FileSearch, FileText, FlaskConical, GitBranch, Gauge, GraduationCap,
  IdCard, Map, MessageSquareText, NotebookTabs, ScanSearch, Settings, Sparkles, Target, type LucideIcon, Network, Lightbulb,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; desc: string };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: Gauge, desc: "Readiness, progress and your next best action" },
      { href: "/mentor", label: "AI Career Mentor", icon: Bot, desc: "24/7 answers grounded in your profile and our content" },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { href: "/resume", label: "Resume Intelligence", icon: FileText, desc: "ATS analysis, honest rewrites, builder & templates" },
      { href: "/match", label: "Job Match", icon: Target, desc: "Contextual fit for your target job" },
      { href: "/proof", label: "Claim-to-Proof", icon: ScanSearch, desc: "Every claim mapped to evidence, plus gap intelligence" },
      { href: "/graph", label: "Evidence Graph", icon: Network, desc: "Skills, sources and requirements, visualised" },
      { href: "/github", label: "GitHub Intelligence", icon: GitBranch, desc: "Repository analysis and implementation evidence" },
    ],
  },
  {
    label: "Prove",
    items: [
      { href: "/defense", label: "SkillProof Defense", icon: MessageSquareText, desc: "Project-specific questions that test understanding" },
      { href: "/simulations", label: "Work Simulation", icon: FlaskConical, desc: "Job-derived practical challenges, auto-evaluated" },
      { href: "/achievements", label: "Achievement Discovery", icon: Lightbulb, desc: "An interview that surfaces what your resume left out" },
      { href: "/certifications", label: "Certifications", icon: Award, desc: "Issuer verification with honest statuses" },
    ],
  },
  {
    label: "Career",
    items: [
      { href: "/companies", label: "Company Explorer", icon: Building2, desc: "What companies ask for — from their own postings" },
      { href: "/jobs", label: "Job Discovery", icon: Briefcase, desc: "Live openings from permitted sources, matched to you" },
      { href: "/applications", label: "Application Tracker", icon: ClipboardList, desc: "Saved jobs, stages, notes and reminders" },
      { href: "/roadmap", label: "Career Roadmap", icon: Map, desc: "An adaptive week-by-week plan to your target" },
      { href: "/plan", label: "Skill Missions", icon: ClipboardCheck, desc: "Small verifiable tasks that close gaps" },
      { href: "/dossier", label: "Recruiter Dossier", icon: FileSearch, desc: "Recruiter Lens and a shareable evidence report" },
    ],
  },
  {
    label: "Learn",
    items: [
      { href: "/learn", label: "Free Courses", icon: GraduationCap, desc: "Original courses with live learning analysis" },
      { href: "/tests", label: "Mock Tests", icon: Sparkles, desc: "Timed topic, role and aptitude tests" },
      { href: "/cheatsheets", label: "Cheat Sheets", icon: NotebookTabs, desc: "Searchable quick references" },
    ],
  },
  {
    label: "Profile",
    items: [
      { href: "/passport", label: "Skill Passport", icon: IdCard, desc: "Your living, evidence-backed profile" },
      { href: "/settings", label: "Profile & Settings", icon: Settings, desc: "Account, privacy, integrations" },
    ],
  },
];

export const ALL_NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
export const EXTRA_TITLES: Record<string, string> = { "/workspace": "New analysis", "/run": "Agent run" };
export const BookIcon = BookOpen;
