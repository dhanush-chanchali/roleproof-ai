import { Document, Link, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import { BASIS, type Dossier } from "@/lib/dossier";

const NAVY = "#0B1530";
const GOLD = "#A8852F";
const s = StyleSheet.create({
  page: { paddingVertical: 34, paddingHorizontal: 38, fontSize: 9.5, fontFamily: "Helvetica", color: "#111827", lineHeight: 1.4 },
  band: { backgroundColor: NAVY, color: "#fff", padding: 16, borderRadius: 6, marginBottom: 12 },
  eyebrow: { fontSize: 8, color: "#E5C77A", letterSpacing: 1.2, textTransform: "uppercase" },
  name: { fontSize: 19, fontFamily: "Helvetica-Bold", marginTop: 3 },
  sub: { fontSize: 9.5, color: "#CBD5E1", marginTop: 2 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  stat: { fontSize: 18, fontFamily: "Helvetica-Bold", color: "#fff", textAlign: "right" },
  statL: { fontSize: 7.5, color: "#CBD5E1", textAlign: "right" },
  h: { fontSize: 10, fontFamily: "Helvetica-Bold", color: NAVY, marginTop: 12, marginBottom: 5, paddingBottom: 3, borderBottomWidth: 0.75, borderBottomColor: GOLD, textTransform: "uppercase", letterSpacing: 0.6 },
  box: { borderWidth: 0.75, borderColor: "#E5E7EB", borderRadius: 4, padding: 7, marginBottom: 5 },
  q: { fontSize: 8, fontFamily: "Helvetica-Bold", color: GOLD, textTransform: "uppercase", marginBottom: 2 },
  muted: { color: "#4B5563" },
  small: { fontSize: 8, color: "#6B7280" },
  bold: { fontFamily: "Helvetica-Bold" },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#E5E7EB", paddingVertical: 3.5 },
  li: { flexDirection: "row", marginTop: 1.5 },
  foot: { position: "absolute", bottom: 18, left: 38, right: 38, fontSize: 7.5, color: "#9CA3AF", flexDirection: "row", justifyContent: "space-between" },
});
const STATUS = { met: "Met", partial: "Partially met", hidden: "Hidden", missing: "Missing" } as const;
const CERT = { verified: "Verified", pending: "Pending verification", unable: "Unable to verify", expired: "Expired", candidate: "Candidate-provided" } as const;

const Li = ({ children }: { children: string }) => (
  <View style={s.li}><Text style={{ width: 9 }}>•</Text><Text style={{ flex: 1 }}>{children}</Text></View>
);

export function DossierPdf({ d }: { d: Dossier }) {
  const must = d.requirements.filter((r) => r.type === "must-have");
  const backed = must.filter((r) => r.status === "met" && r.level && r.level !== "CLAIMED").length;
  return (
    <Document title={`Evidence Dossier — ${d.candidate.name}`} author="RoleProof AI">
      <Page size="A4" style={s.page}>
        <View style={s.band}>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.eyebrow}>Recruiter Evidence Dossier · RoleProof AI</Text>
              <Text style={s.name}>{d.candidate.name}</Text>
              <Text style={s.sub}>{d.target.role}{d.target.company ? ` · ${d.target.company}` : ""} · {d.target.seniority}</Text>
              {d.candidate.email ? <Text style={s.sub}>{d.candidate.email}</Text> : null}
            </View>
            <View style={{ flexDirection: "row", gap: 14 }}>
              <View><Text style={s.stat}>{d.fit.overall}</Text><Text style={s.statL}>Evidence fit</Text></View>
              <View><Text style={s.stat}>{backed}/{must.length}</Text><Text style={s.statL}>Must-haves backed</Text></View>
            </View>
          </View>
        </View>
        <Text style={s.muted}>{d.candidate.education}</Text>
        <Text style={s.muted}>{d.candidate.experience}</Text>
        <Text style={{ marginTop: 5 }}>{d.fit.why}</Text>

        <Text style={s.h}>Recruiter Lens</Text>
        <View style={s.box}><Text style={s.q}>Why shortlist?</Text><Text>{d.lens.shortlist}</Text></View>
        <View style={s.box}><Text style={s.q}>Strongly supported</Text>{d.lens.strongest.length ? d.lens.strongest.map((x) => <Li key={x}>{x}</Li>) : <Text style={s.muted}>No must-have backed beyond the resume yet.</Text>}</View>
        <View style={s.box}><Text style={s.q}>Needs verification</Text>{d.lens.verify.length ? d.lens.verify.map((x) => <Li key={x}>{x}</Li>) : <Text style={s.muted}>None.</Text>}</View>
        <View style={s.box}><Text style={s.q}>Investigate in the interview</Text>{d.lens.investigate.map((x) => <Li key={x}>{x}</Li>)}</View>
        <View style={s.box}><Text style={s.q}>What makes them different</Text><Text>{d.lens.differentiator}</Text></View>

        <Text style={s.h}>Requirement evidence</Text>
        {d.requirements.map((r) => (
          <View key={r.skill} style={s.tr} wrap={false}>
            <Text style={[s.bold, { width: "24%" }]}>{r.skill}{r.type === "must-have" ? " *" : ""}</Text>
            <Text style={{ width: "16%" }}>{STATUS[r.status]}</Text>
            <Text style={{ width: "18%" }}>{r.level ? BASIS[r.level] : "—"}</Text>
            <Text style={[s.muted, { width: "42%" }]}>{r.evidence.slice(0, 2).map((e) => `${e.label}: ${e.quote.slice(0, 110)}`).join("  |  ") || "No evidence found."}</Text>
          </View>
        ))}
        <Text style={s.small}>* must-have</Text>

        <Text style={s.h}>Strengths</Text>
        <Text style={s.bold}>Technical</Text>
        {d.strengths.technical.map((x) => <Li key={x}>{x}</Li>)}
        <Text style={[s.bold, { marginTop: 4 }]}>Communication</Text>
        {d.strengths.communication.length ? d.strengths.communication.map((x) => <Li key={x}>{x}</Li>) : <Text style={s.muted}>No communication evidence yet.</Text>}

        <Text style={s.h}>Project evidence</Text>
        {d.projects.map((p) => (
          <View key={p.title} style={{ marginBottom: 4 }} wrap={false}>
            <Text>{p.url ? <Link src={p.url}>{p.title}</Link> : p.title}<Text style={s.small}>  · {p.source} · {p.skills.slice(0, 8).join(", ")}</Text></Text>
            <Text style={s.muted}>{p.note.slice(0, 220)}</Text>
          </View>
        ))}
        <Text style={s.small}>Repository evidence shows a skill was used; it does not by itself prove authorship or mastery.</Text>

        <Text style={s.h}>Assessments & certifications</Text>
        {d.assessments.map((a, i) => <View key={i} style={s.tr} wrap={false}><Text style={{ width: "22%" }}>{a.kind}</Text><Text style={{ width: "62%" }}>{a.title}</Text><Text style={[s.bold, { width: "16%", textAlign: "right" }]}>{a.result}</Text></View>)}
        {d.certifications.map((c) => <View key={c.name} style={s.tr} wrap={false}><Text style={{ width: "22%" }}>Certification</Text><Text style={{ width: "50%" }}>{c.name} — {c.issuer || "issuer not given"}{c.flag ? ` (${c.flag})` : ""}</Text><Text style={[s.bold, { width: "28%", textAlign: "right" }]}>{CERT[c.status]}</Text></View>)}
        {d.assessments.length + d.certifications.length === 0 ? <Text style={s.muted}>None yet.</Text> : null}

        <Text style={s.h}>Unverified claims & gaps</Text>
        {d.unverified.map((u) => <Li key={u.skill}>{`${u.skill} (self-reported): ${u.why}`}</Li>)}
        {d.gaps.map((g) => <Li key={g.skill + g.kind}>{`${g.skill} — ${g.kind} gap: ${g.why}`}</Li>)}

        <Text style={s.h}>Recommended interview questions</Text>
        {d.interviewQuestions.map((q, i) => <View key={i} style={{ marginBottom: 3 }} wrap={false}><Text>{i + 1}. {q.q}</Text><Text style={s.small}>   {q.skill} · {q.why}</Text></View>)}

        <View style={s.foot} fixed>
          <Text>Evidence summary, not a hiring prediction · generated {d.generatedAt.slice(0, 10)} · {d.privacy.includesPrivateRepos ? "includes private repos (candidate's choice)" : "private repos excluded"}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function downloadDossierPdf(d: Dossier) {
  const blob = await pdf(<DossierPdf d={d} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${d.candidate.name.replace(/\s+/g, "_")}_Evidence_Dossier.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
