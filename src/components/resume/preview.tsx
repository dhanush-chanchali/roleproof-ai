import { createContext, useContext } from "react";
import type { ResumeDoc } from "@/lib/resume-doc";
import type { ResumeTemplate } from "@/lib/store";
import { cn } from "@/lib/utils";

const Tpl = createContext<ResumeTemplate>("classic");
const H = ({ children }: { children: React.ReactNode }) => {
  const t = useContext(Tpl);
  if (t === "modern") return <p className="mb-1.5 mt-4 border-b-2 border-[#C9A24B] pb-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#0B1530]">{children}</p>;
  if (t === "compact") return <p className="mb-1 mt-2.5 border-b border-neutral-300 pb-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-800">{children}</p>;
  return <p className="mb-1.5 mt-4 border-b border-neutral-300 pb-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-neutral-800">{children}</p>;
};
const Line = ({ text, changed }: { text: string; changed?: boolean }) => (
  <li className={cn("relative pl-3 before:absolute before:left-0 before:content-['•']", changed && "-mx-1 rounded bg-amber-200/60 px-1")}>{text}</li>
);

export function ResumePreview({ doc, template = "classic" }: { doc: ResumeDoc; template?: ResumeTemplate }) {
  return (
    <Tpl.Provider value={template}>
    <div className={cn("rounded-xl bg-white text-neutral-700 shadow-lift", template === "compact" ? "p-5 text-[10.5px] leading-[1.38]" : "p-7 text-[11.5px] leading-[1.5]", template === "modern" && "border-t-[6px] border-[#0B1530]")}>
      <p className={cn("font-bold", template === "modern" ? "text-[22px] tracking-tight text-[#0B1530]" : template === "compact" ? "text-[17px] text-neutral-900" : "text-[20px] text-neutral-900")}>{doc.name}</p>
      {doc.headline && <p className="text-neutral-600">{doc.headline}</p>}
      {doc.contact && <p className="text-[10.5px] text-neutral-500">{doc.contact}</p>}
      {doc.summary && (<><H>Summary</H><p>{doc.summary}</p></>)}
      {doc.skills.length > 0 && <><H>Skills</H><p>{doc.skills.join(", ")}</p></>}
      {doc.experience.length > 0 && <H>Experience</H>}
      {doc.experience.map((e, i) => (
        <div key={i} className="mb-2">
          <div className="flex justify-between gap-2"><p className="font-semibold text-neutral-900">{e.title}{e.org ? `, ${e.org}` : ""}</p><p className="shrink-0 text-neutral-500">{e.period}</p></div>
          <ul>{e.bullets.map((b, j) => <Line key={j} {...b} />)}</ul>
        </div>
      ))}
      {doc.projects.length > 0 && <H>Projects</H>}
      {doc.projects.map((p, i) => (
        <div key={i} className="mb-2">
          <p><span className="font-semibold text-neutral-900">{p.name}</span>{p.tech.length > 0 && <span className="text-neutral-500"> | {p.tech.join(", ")}</span>}</p>
          <ul>{p.bullets.map((b, j) => <Line key={j} {...b} />)}</ul>
        </div>
      ))}
      {doc.education.length > 0 && <H>Education</H>}
      {doc.education.map((e, i) => (
        <div key={i} className="flex justify-between gap-2"><p><span className="font-semibold text-neutral-900">{e.degree}</span>{e.institution !== e.degree ? `, ${e.institution}` : ""}</p><p className="shrink-0 text-neutral-500">{e.period}</p></div>
      ))}
      {doc.extra.map((x) => (<div key={x.title}><H>{x.title}</H><ul>{x.lines.map((l, j) => <Line key={j} text={l} />)}</ul></div>))}
    </div>
    </Tpl.Provider>
  );
}
