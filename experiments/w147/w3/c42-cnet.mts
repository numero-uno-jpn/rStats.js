// W3 batch 3: Cnet-1: is R's Q.inconsistency Q - Q.heterogeneity less the multi-arm study's own Q (its three contrasts
// fitted alone)?
import { netmeta } from "../../../src/entries/tests.js";
const TE = [0.122, 0.335, 0.029, -0.917, 0.812, -0.524, 0.885, 0.373, 0.634, 0.262];
const seTE = [0.332, 0.131, 0.279, 0.133, 0.103, 0.262, 0.163, 0.29325756597230357, 0.29495762407505249, 0.31464265445104544];
const t1 = ["A", "B", "C", "C", "A", "B", "A", "A", "A", "B"], t2 = ["B", "C", "D", "A", "B", "A", "C", "B", "C", "C"];
const st = ["s01", "s02", "s03", "s04", "s05", "s06", "s07", "multi", "multi", "multi"];
const all = netmeta(TE, seTE, t1, t2, st) as any;
console.log("Q", all.Q, "Qhet", all.QHeterogeneity ?? all["Q.heterogeneity"], "Qinc", all.QInconsistency ?? all["Q.inconsistency"]);
console.log(Object.keys(all).filter((k) => /^Q|q/.test(k)).join(" "));
const m = netmeta(TE.slice(7), seTE.slice(7), t1.slice(7), t2.slice(7), st.slice(7)) as any;
console.log("multi alone Q", m.Q);
console.log("R Q.inconsistency 2.145476188328761; Q - Qhet - Qmulti", all.Q - (all.QHeterogeneity ?? all["Q.heterogeneity"]) - m.Q);
import { decompDesign } from "../../../src/entries/tests.js";
const dd = decompDesign(all) as any;
console.log("decompDesign", JSON.stringify(dd).slice(0, 1500));
// the design-level inputs: inverse-variance pooled A:B and A:C, the others as they are
const pool = (ys: number[], ss: number[]) => { const w = ss.map((s) => 1 / (s * s)); const sw = w.reduce((a, b) => a + b); return [ys.reduce((a, y, i) => a + w[i]! * y, 0) / sw, Math.sqrt(1 / sw)]; };
const [ab, sab] = pool([0.122, 0.812, 0.524], [0.332, 0.103, 0.262]);
const [ac, sac] = pool([0.917, 0.885], [0.133, 0.163]);
const des = netmeta([ab!, 0.335, 0.029, ac!, 0.373, 0.634, 0.262], [sab!, 0.131, 0.279, sac!, ...seTE.slice(7)], ["A", "B", "C", "A", "A", "A", "B"], ["B", "C", "D", "C", "B", "C", "C"], ["ab", "bc", "cd", "ac", "multi", "multi", "multi"]) as any;
console.log("design-level Q", des.Q, "Q.het", des["Q.heterogeneity"], "Q.inc", des["Q.inconsistency"]);
// the multi-arm study closed on its first treatment (B-C replaced by (A-C) - (A-B))
const TEc = [...TE]; TEc[9] = TE[8]! - TE[7]!;
const closed = netmeta(TEc, seTE, t1, t2, st) as any;
console.log("closed on A: Q", closed.Q, "Q.het", closed["Q.heterogeneity"], "Q.inc", closed["Q.inconsistency"], "R 2.145476188328761");
