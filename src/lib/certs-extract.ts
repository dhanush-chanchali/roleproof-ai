/** Prefill helpers for certificate files. Extraction only — a file never proves a credential. */
const ISSUERS = ["Amazon Web Services", "AWS", "Microsoft", "Google Cloud", "Google", "Coursera", "Oracle", "Cisco", "IBM", "Meta", "NPTEL", "HackerRank", "freeCodeCamp", "Udemy", "LinkedIn Learning", "Salesforce", "MongoDB", "Red Hat", "CompTIA", "Databricks", "Snowflake", "HashiCorp", "Linux Foundation", "Infosys Springboard", "Great Learning", "edX"];
const MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";

/** Calendar date as written (no timezone shift: "March 3, 2031" → 2031-03-03 in every timezone). */
function isoDate(s: string): string {
  const clean = s.replace(/(\d)(st|nd|rd|th)\b/, "$1").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const t = new Date(clean);
  if (Number.isNaN(t.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

export function extractCertFields(text: string): { name: string; issuer: string; credentialId: string; url: string; issuedOn: string; expiresOn: string } {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const urls = text.match(/https?:\/\/[^\s)>"']+/g) ?? [];
  const url = urls.find((u) => /credly|verify|credential|certificate|badge/i.test(u)) ?? urls[0] ?? "";
  const credentialId = text.match(/(?:credential|certificate|license|verification)\s*(?:id|no\.?|number|code)\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{4,})/i)?.[1] ?? "";
  const issuer = ISSUERS.find((i) => new RegExp(`\\b${i.replace(/ /g, "\\s+")}\\b`, "i").test(text)) ?? "";
  const dateRe = new RegExp(`((?:${MONTHS})[a-z]*\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}\\s+(?:${MONTHS})[a-z]*\\s+\\d{4})`, "i");
  const issued = text.match(new RegExp(`(?:issued|completed|awarded|date)[^\\n]{0,20}?${dateRe.source}`, "i"))?.[1] ?? text.match(dateRe)?.[1] ?? "";
  const expires = text.match(new RegExp(`(?:expires|expiry|expiration|valid until|valid through)[^\\n]{0,20}?${dateRe.source}`, "i"))?.[1] ?? "";
  const completed = text.match(/(?:has (?:successfully )?completed|for (?:successfully )?completing|completion of|has earned|has achieved|has passed)\s*:?\s*(?:the\s+)?([^\n]{4,110}?)(?:\s+(?:on|with|in)\s+\w+\s+\d|\s*\n|$)/i)?.[1]?.trim();
  const generic = /^(certificate of (completion|achievement|participation|appreciation|excellence)|certificate)$/i;
  const name =
    completed ||
    (lines.find((l) => !generic.test(l) && /certified|certificate of|certification|specialization|professional|associate|practitioner|developer/i.test(l) && l.length < 100 && !/https?:/.test(l))?.replace(/^(this is to certify that|certificate of completion)\s*/i, "") ?? "");
  return { name, issuer, credentialId, url, issuedOn: issued ? isoDate(issued) : "", expiresOn: expires ? isoDate(expires) : "" };
}
