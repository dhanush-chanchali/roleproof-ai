/**
 * Certificate authenticity signals — explainable, deterministic, honest.
 * These help decide WHAT to check; they never prove a certificate real or fake. Only the issuer can verify,
 * so nothing here can ever set a credential to "verified".
 */
import { z } from "zod";

export type SignalLevel = "ok" | "info" | "warn" | "risk";
export type SignalGroup = "ai" | "editing" | "content" | "issuer";
export type AuthSignal = { id: string; group: SignalGroup; level: SignalLevel; label: string; detail: string };
export type AiVerdict = "declared" | "likely" | "none-found" | "not-checkable";
export type AuthVerdict = "consistent" | "review" | "high-risk";

export const AuthenticitySchema = z.object({
  verdict: z.enum(["consistent", "review", "high-risk"]),
  ai: z.enum(["declared", "likely", "none-found", "not-checkable"]),
  score: z.number().min(0).max(100),
  summary: z.string(),
  source: z.enum(["pdf", "image", "text"]),
  analysedAt: z.string(),
  signals: z.array(z.object({ id: z.string(), group: z.enum(["ai", "editing", "content", "issuer"]), level: z.enum(["ok", "info", "warn", "risk"]), label: z.string(), detail: z.string() })),
  reviewer: z.object({ notes: z.array(z.string()), source: z.literal("llm") }).optional(),
});
export type Authenticity = z.infer<typeof AuthenticitySchema>;

export const AI_VERDICT_LABEL: Record<AiVerdict, string> = {
  declared: "AI-generated (declared in file)",
  likely: "Possibly AI-made or AI-edited",
  "none-found": "No AI-generation signals found",
  "not-checkable": "AI use can't be checked from this input",
};
export const VERDICT_LABEL: Record<AuthVerdict, string> = { consistent: "Looks consistent", review: "Needs a closer look", "high-risk": "High risk — verify with issuer" };

/** Issuers we recognise, with the domains their verification links legitimately live on. */
const ISSUER_HOSTS: { names: string[]; hosts: string[] }[] = [
  { names: ["Amazon Web Services", "AWS"], hosts: ["aws.amazon.com", "amazon.com", "credly.com", "aws.training"] },
  { names: ["Microsoft"], hosts: ["microsoft.com", "learn.microsoft.com", "credly.com"] },
  { names: ["Google Cloud", "Google"], hosts: ["google.com", "cloudskillsboost.google", "credly.com", "credential.net", "accredible.com", "grow.google", "coursera.org"] },
  { names: ["Coursera"], hosts: ["coursera.org"] },
  { names: ["IBM"], hosts: ["ibm.com", "credly.com", "coursera.org", "cognitiveclass.ai"] },
  { names: ["Oracle"], hosts: ["oracle.com", "credly.com", "brm-certview.oracle.com"] },
  { names: ["Cisco"], hosts: ["cisco.com", "netacad.com", "credly.com"] },
  { names: ["Meta"], hosts: ["coursera.org", "meta.com", "facebook.com"] },
  { names: ["Udemy"], hosts: ["udemy.com", "ude.my"] },
  { names: ["NPTEL"], hosts: ["nptel.ac.in", "swayam.gov.in"] },
  { names: ["HackerRank"], hosts: ["hackerrank.com"] },
  { names: ["freeCodeCamp"], hosts: ["freecodecamp.org"] },
  { names: ["LinkedIn Learning", "LinkedIn"], hosts: ["linkedin.com", "lnkd.in"] },
  { names: ["Salesforce"], hosts: ["salesforce.com", "trailhead.com", "credly.com"] },
  { names: ["CompTIA"], hosts: ["comptia.org", "credly.com", "certmetrics.com"] },
  { names: ["Infosys Springboard", "Infosys"], hosts: ["infosys.com", "onwingspan.com", "infytq.com"] },
  { names: ["MongoDB"], hosts: ["mongodb.com", "credly.com"] },
  { names: ["Red Hat"], hosts: ["redhat.com", "credly.com"] },
  { names: ["Databricks"], hosts: ["databricks.com", "credentials.databricks.com", "credly.com", "accredible.com"] },
  { names: ["edX"], hosts: ["edx.org"] },
  { names: ["Great Learning"], hosts: ["mygreatlearning.com", "greatlearning.in"] },
];
/** Neutral credential platforms many issuers use. */
const PLATFORM_HOSTS = ["credly.com", "credential.net", "accredible.com", "badgr.com", "badgr.io", "certifier.io", "verifiable.credential"];
const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "rb.gy", "cutt.ly", "is.gd", "shorturl.at"];
const ISSUER_WORDS = ["Coursera", "Microsoft", "Google", "Amazon", "Oracle", "Cisco", "Udemy", "Infosys", "HackerRank", "freeCodeCamp", "LinkedIn", "Salesforce", "CompTIA", "Databricks", "MongoDB", "Accenture", "Deloitte"];
/** Real English words that sit one or two edits from an issuer name. */
const COMMON_WORDS = new Set(["courses", "googled", "googles", "amazing", "amazons", "oracles", "linkedin", "linking", "deloitte"]);

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array<number>(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

const hostOf = (u: string): string | null => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};
const onHost = (host: string, list: string[]) => list.some((h) => host === h || host.endsWith(`.${h}`));

export type CertFields = { name: string; issuer: string; credentialId: string; url: string; issuedOn: string; expiresOn: string };

/** Signals from certificate text + extracted fields. Works for pasted text, PDF text, or form fields alone. */
export function textSignals(text: string, f: CertFields, ctx: { accountName?: string; today?: string } = {}): AuthSignal[] {
  const out: AuthSignal[] = [];
  const today = ctx.today ?? new Date().toISOString().slice(0, 10);
  const all = `${text}\n${f.name}\n${f.issuer}`;

  // 1. Template placeholders — a strong sign of an unfinished or fabricated template.
  const ph = all.match(/\[(?:your|recipient|student|participant|full)\s*name\]|lorem ipsum|\{\{[^}]{1,30}\}\}|<\s*name\s*>|insert (?:name|date|your)|\bjohn doe\b|\bjane doe\b|recipient name here|\bxxxx[-\s]?xxxx\b/i);
  if (ph) out.push({ id: "placeholder", group: "content", level: "risk", label: "Template placeholder text", detail: `Found "${ph[0]}" — real certificates are generated with the recipient's details filled in.` });

  // 2. Misspelled issuer names (e.g. "Micorsoft", "Coursea").
  const words = Array.from(new Set(all.match(/\b[A-Z][A-Za-z]{4,}\b/g) ?? []));
  let intended: string | null = null;
  for (const w of words) {
    const lw = w.toLowerCase();
    if (COMMON_WORDS.has(lw)) continue;
    for (const iss of ISSUER_WORDS) {
      const li = iss.toLowerCase();
      if (lw === li) continue;
      const dist = levenshtein(lw, li);
      if (dist === 1 || (dist === 2 && li.length >= 9 && lw.length >= 8)) {
        out.push({ id: `misspelt-${lw}`, group: "issuer", level: "risk", label: "Issuer name looks misspelled", detail: `"${w}" is very close to "${iss}". Misspelled brand names are a common sign of an edited or fake certificate.` });
        intended ??= iss;
        break;
      }
    }
  }

  // 3. Issuer recognised + link domain consistency.
  const issuerText = `${f.issuer} ${text.slice(0, 600)}`;
  const exact = ISSUER_HOSTS.find((i) => i.names.some((n) => new RegExp(`\\b${n.replace(/ /g, "\\s+")}\\b`, "i").test(issuerText)));
  // A misspelled brand still tells us which issuer it imitates — use it to check the link domain.
  const imitated = intended?.toLowerCase();
  const known = exact ?? (imitated ? ISSUER_HOSTS.find((i) => i.names.some((n) => n.toLowerCase().startsWith(imitated))) : undefined);
  if (exact) out.push({ id: "issuer-known", group: "issuer", level: "ok", label: "Recognised issuer", detail: `${exact.names[0]} — we know where its credentials are verified.` });
  else if (known) {
    /* imitated issuer — already flagged as misspelled */
  } else if (f.issuer.trim()) out.push({ id: "issuer-unknown", group: "issuer", level: "info", label: "Issuer not in our list", detail: `We don't have verification details for "${f.issuer.trim()}". That's common for colleges, events and smaller providers — ask for an official verification link.` });
  else out.push({ id: "issuer-missing", group: "issuer", level: "warn", label: "No issuer stated", detail: "A credential should name the organisation that issued it." });

  if (f.url) {
    const host = hostOf(f.url);
    if (!host) out.push({ id: "url-bad", group: "issuer", level: "warn", label: "Verification link isn't a valid URL", detail: f.url.slice(0, 120) });
    else {
      if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) out.push({ id: "url-ip", group: "issuer", level: "risk", label: "Link points to a raw IP address", detail: "Issuers verify credentials on their own domains, not bare IP addresses." });
      else if (onHost(host, SHORTENERS)) out.push({ id: "url-short", group: "issuer", level: "warn", label: "Shortened link", detail: `${host} hides the real destination. Ask for the full issuer link.` });
      else if (known && !onHost(host, known.hosts) && !onHost(host, PLATFORM_HOSTS)) out.push({ id: "url-mismatch", group: "issuer", level: "risk", label: "Link domain doesn't match the issuer", detail: `${known.names[0]} credentials aren't verified on ${host}. Expected ${known.hosts.slice(0, 3).join(", ")}.` });
      else if (known || onHost(host, PLATFORM_HOSTS)) out.push({ id: "url-ok", group: "issuer", level: "ok", label: "Link is on an expected domain", detail: host });
      if (/^http:\/\//i.test(f.url)) out.push({ id: "url-http", group: "issuer", level: "warn", label: "Link isn't HTTPS", detail: "Official verification pages use https." });
      if (/credly\.com\/badges\//i.test(f.url) && !/badges\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(f.url)) out.push({ id: "credly-format", group: "issuer", level: "risk", label: "Credly link has an invalid badge ID", detail: "Credly badge links end with a UUID like 72d5d493-664c-…" });
    }
  } else if (!f.credentialId) out.push({ id: "nothing-checkable", group: "issuer", level: "warn", label: "Nothing an employer can check", detail: "No verification link or credential ID. Add one so the credential can be confirmed with the issuer." });
  else out.push({ id: "id-only", group: "issuer", level: "info", label: "Credential ID only", detail: "An ID helps, but a verification link lets anyone confirm it in one click." });

  // 4. Dates.
  if (f.issuedOn && f.issuedOn > today) out.push({ id: "date-future", group: "content", level: "risk", label: "Issue date is in the future", detail: `Issued ${f.issuedOn}, which hasn't happened yet.` });
  if (f.issuedOn && f.expiresOn && f.expiresOn < f.issuedOn) out.push({ id: "date-order", group: "content", level: "risk", label: "Expires before it was issued", detail: `${f.expiresOn} is before ${f.issuedOn}.` });
  if (f.issuedOn && f.issuedOn < "1995-01-01") out.push({ id: "date-old", group: "content", level: "warn", label: "Unusually old issue date", detail: f.issuedOn });

  // 5. Recipient name vs account name (only when both are known).
  const recip = text.match(/(?:certif(?:y|ies) that|awarded to|presented to|granted to|issued to|this is to certify)\s*:?\s*(?:mr\.?|ms\.?|mrs\.?|dr\.?)?\s*([A-Z][A-Za-z'.-]+(?:\s+[A-Z][A-Za-z'.-]+){0,3})/);
  if (recip && ctx.accountName && ctx.accountName.trim().length > 1) {
    const a = new Set(ctx.accountName.toLowerCase().split(/\s+/).filter((x) => x.length > 1));
    const r = recip[1].toLowerCase().split(/\s+/).filter((x) => x.length > 1);
    if (r.length && !r.some((x) => a.has(x))) out.push({ id: "name-mismatch", group: "content", level: "warn", label: "Recipient name differs from your account", detail: `The certificate names "${recip[1]}". Employers will expect it to match your name.` });
    else if (r.length) out.push({ id: "name-match", group: "content", level: "ok", label: "Recipient name matches your account", detail: recip[1] });
  }

  if (text.trim().length > 0 && text.trim().length < 40) out.push({ id: "thin-text", group: "content", level: "info", label: "Very little text", detail: "Paste the full certificate text for a better check." });
  return out;
}

const PENALTY: Record<SignalLevel, number> = { ok: 0, info: 0, warn: 12, risk: 30 };

/** Combine signals into an explainable verdict. */
export function summarise(signals: AuthSignal[], source: Authenticity["source"], aiOverride?: AiVerdict): Authenticity {
  const score = Math.max(0, 100 - signals.reduce((a, s) => a + PENALTY[s.level], 0));
  const risks = signals.filter((s) => s.level === "risk").length;
  const warns = signals.filter((s) => s.level === "warn").length;
  const verdict: AuthVerdict = risks > 0 || score < 55 ? "high-risk" : warns > 0 || score < 85 ? "review" : "consistent";
  const aiSignals = signals.filter((s) => s.group === "ai");
  const ai: AiVerdict = aiOverride ?? (aiSignals.some((s) => s.level === "risk") ? "declared" : aiSignals.some((s) => s.level === "warn") ? "likely" : source === "text" ? "not-checkable" : "none-found");
  const top = signals.filter((s) => s.level === "risk" || s.level === "warn").map((s) => s.label);
  const summary =
    verdict === "consistent"
      ? "No red flags in what we could check. This is not verification — confirm it with the issuer."
      : `${top.length} thing${top.length === 1 ? "" : "s"} to check: ${top.slice(0, 3).join(" · ")}${top.length > 3 ? " …" : ""}. Only the issuer can confirm a credential.`;
  return { verdict, ai, score, summary, source, analysedAt: new Date().toISOString(), signals };
}
