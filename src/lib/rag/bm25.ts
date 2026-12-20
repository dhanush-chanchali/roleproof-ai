/** Tiny BM25 retriever. Pure, isomorphic. */
export type RagDoc = { id: string; title: string; kind: string; href?: string; text: string; updatedAt?: string };
export type Hit = { doc: RagDoc; score: number };

const STOP = new Set("a an and are as at be by can could do does for from get got help how i if in is it make me my need of on or please should so tell that the this to want was what when where which who why will with would you your".split(" "));
/** Lower-case word tokens with a light stem: plural/-ing/-ed stripped, long words cut to 6 chars (certificate ≈ certification). */
export const tokenize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map((t) => (t.length > 4 ? t.replace(/(ing|ed|es|s)$/, "") : t))
    .map((t) => (t.length > 6 ? t.slice(0, 6) : t));

export class Bm25 {
  private tf: Map<string, number>[] = [];
  private len: number[] = [];
  private df = new Map<string, number>();
  private avg = 1;
  constructor(public docs: RagDoc[], private k1 = 1.4, private b = 0.72) {
    for (const d of docs) {
      const toks = tokenize(`${d.title} ${d.title} ${d.text}`);
      const m = new Map<string, number>();
      toks.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1));
      this.tf.push(m);
      this.len.push(toks.length);
      m.forEach((_, t) => this.df.set(t, (this.df.get(t) ?? 0) + 1));
    }
    this.avg = this.len.reduce((a, b) => a + b, 0) / Math.max(1, this.len.length);
  }
  search(q: string, k = 6, filter?: (d: RagDoc) => boolean): Hit[] {
    const qt = Array.from(new Set(tokenize(q)));
    const N = this.docs.length;
    const hits: Hit[] = [];
    this.docs.forEach((doc, i) => {
      if (filter && !filter(doc)) return;
      let s = 0;
      for (const t of qt) {
        const f = this.tf[i].get(t);
        if (!f) continue;
        const df = this.df.get(t) ?? 0;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        s += idf * ((f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * this.len[i]) / this.avg)));
      }
      if (s > 0) hits.push({ doc, score: s });
    });
    return hits.sort((a, b) => b.score - a.score).slice(0, k);
  }
}
