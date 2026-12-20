import { Document, Page, StyleSheet, Text, View, pdf, type Styles } from "@react-pdf/renderer";
import type { ResumeDoc } from "@/lib/resume-doc";
import type { ResumeTemplate } from "@/lib/store";

const s = StyleSheet.create({
  page: { paddingVertical: 36, paddingHorizontal: 42, fontSize: 10, fontFamily: "Helvetica", color: "#111827", lineHeight: 1.4 },
  name: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  headline: { fontSize: 10.5, color: "#374151", marginTop: 2 },
  contact: { fontSize: 9, color: "#4B5563", marginTop: 3 },
  h: { fontSize: 10.5, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 0.8, marginTop: 14, marginBottom: 5, paddingBottom: 3, borderBottomWidth: 0.75, borderBottomColor: "#D1D5DB" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold" },
  muted: { color: "#4B5563" },
  bullet: { flexDirection: "row", marginTop: 2, paddingLeft: 4 },
  dot: { width: 10 },
  item: { marginBottom: 7 },
});

function Bullets({ items }: { items: { text: string }[] }) {
  return (
    <>
      {items.map((b, i) => (
        <View key={i} style={s.bullet}>
          <Text style={s.dot}>•</Text>
          <Text style={{ flex: 1 }}>{b.text}</Text>
        </View>
      ))}
    </>
  );
}

/** Template variations stay single-column, real text — parser-safe for every ATS. */
const VARIANT: Record<ResumeTemplate, { page: Styles[string]; name: Styles[string]; h: Styles[string] }> = {
  classic: { page: {}, name: {}, h: {} },
  modern: { page: { borderTopWidth: 6, borderTopColor: "#0B1530", paddingTop: 30 }, name: { fontSize: 22, color: "#0B1530" }, h: { color: "#0B1530", borderBottomWidth: 1.5, borderBottomColor: "#C9A24B" } },
  compact: { page: { fontSize: 9, paddingVertical: 26, paddingHorizontal: 32, lineHeight: 1.3 }, name: { fontSize: 17 }, h: { fontSize: 9.5, marginTop: 9, marginBottom: 3 } },
};

function ResumePdf({ doc, template = "classic" }: { doc: ResumeDoc; template?: ResumeTemplate }) {
  const v = VARIANT[template];
  const sh = [s.h, v.h];
  return (
    <Document title={`${doc.name} — Resume`} author={doc.name} producer="RoleProof AI">
      <Page size="A4" style={[s.page, v.page]}>
        <Text style={[s.name, v.name]}>{doc.name}</Text>
        {doc.headline ? <Text style={s.headline}>{doc.headline}</Text> : null}
        {doc.contact ? <Text style={s.contact}>{doc.contact}</Text> : null}
        {doc.summary ? (
          <>
            <Text style={sh}>Summary</Text>
            <Text>{doc.summary}</Text>
          </>
        ) : null}
        {doc.skills.length > 0 && <Text style={sh}>Skills</Text>}
        {doc.skills.length > 0 && <Text>{doc.skills.join(", ")}</Text>}
        {doc.experience.length > 0 && <Text style={sh}>Experience</Text>}
        {doc.experience.map((e, i) => (
          <View key={i} style={s.item} wrap={false}>
            <View style={s.row}>
              <Text style={s.bold}>{e.title}{e.org ? `, ${e.org}` : ""}</Text>
              <Text style={s.muted}>{e.period}</Text>
            </View>
            <Bullets items={e.bullets} />
          </View>
        ))}
        {doc.projects.length > 0 && <Text style={sh}>Projects</Text>}
        {doc.projects.map((p, i) => (
          <View key={i} style={s.item} wrap={false}>
            <Text>
              <Text style={s.bold}>{p.name}</Text>
              {p.tech.length ? <Text style={s.muted}>{`  |  ${p.tech.join(", ")}`}</Text> : null}
            </Text>
            <Bullets items={p.bullets} />
          </View>
        ))}
        {doc.education.length > 0 && <Text style={sh}>Education</Text>}
        {doc.education.map((e, i) => (
          <View key={i} style={[s.row, { marginBottom: 3 }]}>
            <Text style={{ flex: 1 }}><Text style={s.bold}>{e.degree}</Text>{e.institution && e.institution !== e.degree ? `, ${e.institution}` : ""}</Text>
            <Text style={s.muted}>{e.period}</Text>
          </View>
        ))}
        {doc.extra.map((x) => (
          <View key={x.title}>
            <Text style={sh}>{x.title}</Text>
            <Bullets items={x.lines.map((t) => ({ text: t }))} />
          </View>
        ))}
      </Page>
    </Document>
  );
}

export async function downloadResumePdf(doc: ResumeDoc, template: ResumeTemplate = "classic") {
  const blob = await pdf(<ResumePdf doc={doc} template={template} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${doc.name.replace(/\s+/g, "_")}_Resume_RoleProof.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
