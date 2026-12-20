import type { CandidateProfile } from "../schemas";
import { categoryOf, findSkills } from "../taxonomy";
import { isBullet, stripBullet } from "../text";

const HEADINGS: Record<string, string> = {
  summary: "Summary", profile: "Summary", objective: "Summary", about: "Summary", "about me": "Summary",
  education: "Education", academics: "Education",
  skills: "Skills", "technical skills": "Skills", "key skills": "Skills", "core skills": "Skills", technologies: "Skills", "tech stack": "Skills",
  projects: "Projects", "academic projects": "Projects", "personal projects": "Projects", "key projects": "Projects",
  experience: "Experience", "work experience": "Experience", "professional experience": "Experience", internships: "Experience", internship: "Experience", employment: "Experience",
  achievements: "Achievements", awards: "Achievements", "honors and awards": "Achievements", accomplishments: "Achievements",
  certifications: "Certifications", certificates: "Certifications", courses: "Certifications", "courses & certifications": "Certifications", "certifications & courses": "Certifications",
  "extracurricular activities": "Activities", extracurriculars: "Activities", activities: "Activities", "positions of responsibility": "Activities", leadership: "Activities", volunteering: "Activities",
  publications: "Publications", languages: "Languages", interests: "Interests", hobbies: "Interests",
};

function headingOf(line: string): string | null {
  const clean = line.trim().replace(/[:\s]+$/, "").toLowerCase();
  if (HEADINGS[clean]) return HEADINGS[clean];
  if (clean.length > 2 && clean.length < 40 && line.trim() === line.trim().toUpperCase() && /^[A-Z &/]+:?$/.test(line.trim())) {
    return HEADINGS[clean] ?? line.trim().replace(/:$/, "").replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase());
  }
  return null;
}

/** Implication rules: work described in prose that proves skills the candidate didn't list. */
const RULES: { re: RegExp; skill: string; reason: string }[] = [
  { re: /\b(log ?in|sign[ -]?(in|up)|authenticat\w*|password)\b/i, skill: "Authentication", reason: "Building a login flow means handling credentials and sessions." },
  { re: /\b(log ?in|registration|sign[ -]?ups?)\b.*\b(website|app|portal|api)\b|\b(website|app|portal)\b.*\b(log ?in|registration)\b/i, skill: "REST APIs", reason: "Login and registration need client–server API calls." },
  { re: /\b(registration|sign[ -]?ups?|form)\b/i, skill: "Forms & Validation", reason: "Collecting registrations means building and validating forms." },
  { re: /\b(api|fetch(es|ed)? (live )?data|third[- ]party data)\b/i, skill: "REST APIs", reason: "Fetching live data means calling and handling REST APIs." },
  { re: /\b(only (supervisors|admins?)|admin dashboard|roles?)\b/i, skill: "Authorization", reason: "Restricting actions to certain users is role-based authorization." },
  { re: /\b(deployed|hosted|live at|netlify|vercel)\b/i, skill: "Deployment", reason: "Shipping it publicly means you've deployed a web app." },
  { re: /\b(responsive|works on mobile|mobile[- ]friendly)\b/i, skill: "Responsive Design", reason: "Making layouts work on mobile is responsive design." },
  { re: /\b(chart|charts|graph|dashboard|visuali[sz])/i, skill: "Data Visualization", reason: "Building charts or dashboards is data visualization." },
  { re: /\b(team of|coordinated|led|captain)\b/i, skill: "Teamwork", reason: "Working with or coordinating a team shows collaboration." },
  { re: /\b(missing values|cleaned|data cleaning|encoded categorical)\b/i, skill: "Data Cleaning", reason: "Handling missing values and encoding is data cleaning." },
  { re: /\b(encoded categorical|feature engineering|one-hot)/i, skill: "Feature Engineering", reason: "Encoding categorical variables is feature engineering." },
  { re: /\b(precision|recall|accuracy|f1)\b/i, skill: "Model Evaluation", reason: "Comparing precision and recall is model evaluation." },
  { re: /\b(survey|questionnaire)\b/i, skill: "Survey Analysis", reason: "Analyzing survey responses is survey analysis." },
  { re: /\b(presented|report(ed)? to|findings)\b/i, skill: "Data Storytelling", reason: "Presenting findings to an audience is data storytelling." },
  { re: /\b(presented|presentation|demoed)\b/i, skill: "Communication", reason: "Presenting your work to others shows communication skills." },
  { re: /\b(trend|trends|win rates|analy[sz]ed)\b/i, skill: "Data Analysis", reason: "Finding trends in a dataset is data analysis." },
  { re: /\b(root cause|defects?)\b/i, skill: "Problem Solving", reason: "Root-cause analysis is structured problem solving." },
  { re: /\b(automated|macros?)\b/i, skill: "Scripting", reason: "Automating a manual report is scripting." },
  { re: /\b(stored in the browser|localstorage|local storage)\b/i, skill: "Local Storage", reason: "Persisting data in the browser uses Web Storage APIs." },
  { re: /\b(add, edit, delete|crud|create, read)\b/i, skill: "CRUD", reason: "Add/edit/delete endpoints are CRUD operations." },
  { re: /\b(page load|load time|performance optimi[sz]ation|lighthouse)\b/i, skill: "Web Performance", reason: "Improving page load time is web performance work." },
  { re: /\b(ui bugs|fixed bugs|bug fixes)\b/i, skill: "Debugging", reason: "Fixing UI bugs is debugging." },
  { re: /\b(leetcode|codeforces|codechef)\b/i, skill: "Algorithms", reason: "Competitive programming practice builds algorithms skill." },
  { re: /\b(design club|figma|mockups?)\b/i, skill: "UI Design", reason: "Working with designers on the UI shows design collaboration." },
];

type Entry = { header: string; bullets: string[] };

function entriesOf(lines: string[]): Entry[] {
  const out: Entry[] = [];
  for (const raw of lines) {
    if (!raw.trim()) continue;
    const last = out[out.length - 1];
    const lastBullet = last?.bullets[last.bullets.length - 1];
    // A wrapped bullet continues on the next line: no header markers, and it starts lowercase or the bullet hadn't ended.
    if (!isBullet(raw) && lastBullet !== undefined && !/[|–—]/.test(raw) && (/^[a-z(]/.test(raw.trim()) || !/[.!?]$/.test(lastBullet))) {
      last.bullets[last.bullets.length - 1] = `${lastBullet} ${raw.trim()}`;
      continue;
    }
    if (isBullet(raw) && out.length) out[out.length - 1].bullets.push(stripBullet(raw));
    else if (isBullet(raw)) out.push({ header: "", bullets: [stripBullet(raw)] });
    else if (out.length && !out[out.length - 1].bullets.length && out[out.length - 1].header && raw.length > 90) out[out.length - 1].bullets.push(raw.trim());
    else out.push({ header: raw.trim(), bullets: [] });
  }
  return out;
}

const PERIOD_RE = /((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?\b(19|20)\d{2}\b(\s*[–-]\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?((19|20)\d{2}|present|current|now))?/i;

/** PDFs often glue a large-font name onto the next line ("Priya SharmaAspiring Developer"). Split it back. */
export function splitGluedName(lines: string[]): string[] {
  const i = lines.findIndex((l) => l.trim());
  if (i < 0) return lines;
  const m = lines[i].trim().match(/^((?:[A-Z][a-z]+|[A-Z]{2,})(?: (?:[A-Z][a-z]+|[A-Z]{2,})){0,3})([A-Z][a-z].*)$/);
  if (!m || /\s/.test(m[1]) === false) return lines;
  return [...lines.slice(0, i), m[1], m[2], ...lines.slice(i + 1)];
}

export function parseResumeOffline(text: string): CandidateProfile {
  const allLines = splitGluedName(text.replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+$/, "")));
  const sections: { title: string; lines: string[] }[] = [{ title: "Header", lines: [] }];
  let seenContent = false;
  for (const line of allLines) {
    // The first non-empty line is the candidate's name, never a heading.
    const h = line.trim() && seenContent ? headingOf(line) : null;
    if (line.trim()) seenContent = true;
    if (h) sections.push({ title: h, lines: [] });
    else if (line.trim()) sections[sections.length - 1].lines.push(line.trim());
  }
  const sec = (t: string) => sections.filter((s) => s.title === t).flatMap((s) => s.lines);

  const header = sections[0].lines;
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ?? "";
  const nameLine = header.find((l) => !/@|\d|http|github|linkedin|\|/.test(l)) ?? header[0] ?? "Candidate";
  const name = nameLine
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
  const headline = header.find((l) => l !== nameLine && !/@/.test(l)) ?? "";

  const education = sec("Education").map((l) => {
    const parts = l.split("|").map((p) => p.trim());
    const [degree, ...inst] = parts[0].split(/,\s+/);
    return {
      degree: degree ?? parts[0],
      institution: inst.join(", ") || parts[0],
      period: parts.slice(1).find((p) => PERIOD_RE.test(p)) ?? (l.match(PERIOD_RE)?.[0] ?? ""),
    };
  });

  const experience = entriesOf(sec("Experience")).map((e) => {
    // "Intern, Acme, Pune May 2024 – Jul 2024" (no separator) → split the trailing date range off.
    const pm = e.header.match(PERIOD_RE);
    const header = !e.header.includes("|") && pm?.index ? `${e.header.slice(0, pm.index).trim()} | ${pm[0]}` : e.header;
    const parts = header.split("|").map((p) => p.trim());
    const [title, ...org] = (parts[0] ?? "").split(/,\s+/);
    return {
      title: title || "Role",
      org: org.join(", "),
      period: parts.slice(1).find((p) => PERIOD_RE.test(p)) ?? (header.match(PERIOD_RE)?.[0] ?? ""),
      bullets: e.bullets,
    };
  });

  const projects = entriesOf(sec("Projects")).map((e) => {
    const [nameP, techP] = e.header.split(/\s+[|–—]\s+|\s+-\s+/);
    const techFromHeader = techP ? techP.split(/,\s*/).map((t) => t.trim()).filter(Boolean) : [];
    const tech = techFromHeader.length ? techFromHeader : findSkills(e.bullets.join(" ")).filter((h) => !["Professional", "Engineering"].includes(h.skill.category)).map((h) => h.skill.name).slice(0, 5);
    return { name: (nameP || e.header || "Project").trim(), description: e.bullets[0] ?? e.header, bullets: e.bullets, tech };
  });

  /* ---- explicit skills: Skills section, project tech lines, summary/headline ---- */
  const explicit = new Map<string, Set<string>>();
  const addExplicit = (skill: string, line: string) => {
    if (!explicit.has(skill)) explicit.set(skill, new Set());
    explicit.get(skill)!.add(line);
  };
  for (const l of [...sec("Skills"), headline, ...sec("Summary").filter((x) => x.length < 160)]) {
    for (const h of findSkills(l.replace(/^[^:]{2,30}:/, ""), { strict: l !== headline ? false : true })) addExplicit(h.skill.name, l);
  }
  for (const s of sections.filter((x) => x.title === "Projects")) {
    for (const l of s.lines) if (!isBullet(l) && /[|–—]/.test(l)) for (const h of findSkills(l.split(/[|–—]/).slice(1).join(" "))) addExplicit(h.skill.name, l);
  }
  for (const l of sec("Certifications")) for (const h of findSkills(l, { strict: true })) addExplicit(h.skill.name, l);

  /* ---- collect every line where an explicit skill also appears (more source lines = stronger claim) ---- */
  const proseLines = sections.filter((s) => s.title !== "Header").flatMap((s) => s.lines);
  for (const l of proseLines) for (const h of findSkills(l, { strict: true })) if (explicit.has(h.skill.name)) addExplicit(h.skill.name, l);

  const skills = Array.from(explicit.entries()).map(([n, lines]) => ({ name: n, category: categoryOf(n), sourceLines: Array.from(lines).slice(0, 4) }));

  /* ---- hidden skills: implied by prose but never listed ---- */
  const hidden = new Map<string, { reason: string; lines: Set<string> }>();
  const workLines = [...sections.filter((s) => ["Projects", "Experience", "Achievements", "Activities", "Summary"].includes(s.title)).flatMap((s) => s.lines)].filter((l) => isBullet(l) || l.length > 40);
  for (const raw of workLines) {
    const l = stripBullet(raw);
    for (const r of RULES) {
      if (!r.re.test(l) || explicit.has(r.skill)) continue;
      if (!hidden.has(r.skill)) hidden.set(r.skill, { reason: r.reason, lines: new Set() });
      hidden.get(r.skill)!.lines.add(l);
    }
    for (const h of findSkills(l, { strict: true })) {
      if (explicit.has(h.skill.name) || ["Languages"].includes(h.skill.category)) continue;
      if (!hidden.has(h.skill.name)) hidden.set(h.skill.name, { reason: `Your work mentions “${h.synonym}”, which shows ${h.skill.name} even though it isn't in your skills list.`, lines: new Set() });
      hidden.get(h.skill.name)!.lines.add(l);
    }
  }
  const hiddenSkills = Array.from(hidden.entries()).map(([n, v]) => ({ name: n, reason: v.reason, sourceLines: Array.from(v.lines).slice(0, 3) }));

  return {
    name,
    email,
    headline,
    education,
    experience,
    projects,
    skills,
    hiddenSkills,
    sections: sections.filter((s) => s.lines.length),
  };
}
