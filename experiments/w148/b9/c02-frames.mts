// b9 item 2: cor, cov, covWt and cov2cor of data frames in rStats.js, and format() of their named matrices
// (compare with experiments/w148/b9/02-cor-dataframe.txt)
import { format } from "../../../src/format/index.js";
import { cor, cov } from "../../../src/descriptive/cov.js";
import { covWt, cov2cor } from "../../../src/multivariate/princomp.js";
const d = { a: [1, 2, 3, 4, 5], b: [2, 1, 4, 3, 6], c: [3, 5, 4, 8, 7] };
const d2 = { u: [5, 3, 4, 1, 2], v: [1, 1, 2, 3, 5] };
const show = (label: string, f: () => unknown): void => {
  try {
    const r = f();
    console.log("==", label);
    console.log(format(r as object, { digits: 7 }));
  } catch (e) { console.log("==", label, "\n", (e as Error).constructor.name, (e as Error).message); }
};
show("cor(d)", () => cor(d));
show("cov(d)", () => cov(d));
show("cor(d, d2)", () => cor(d, d2));
show("cov(d, d2)", () => cov(d, d2));
show("cor(d, spearman)", () => cor(d, { method: "spearman" }));
show("cor(d, kendall)", () => cor(d, { method: "kendall" }));
show("cov(d, kendall)", () => cov(d, { method: "kendall" }));
show("cor(d, d.a)", () => cor(d, d.a));
show("cor(d['a'])", () => cor({ a: d.a }));
show("cor(no rows)", () => cor({ a: [], b: [] }));
show("cor(no columns)", () => cor({}));
show("cor(character col)", () => cor({ a: [1, 2, 3], s: ["x", "y", "z"] }));
show("cov(character col)", () => cov({ a: [1, 2, 3], s: ["x", "y", "z"] }));
show("cor(logical col)", () => cor({ a: [1, 2, 3, 4], l: [true, false, true, true] }));
show("cov(logical col)", () => cov({ a: [1, 2, 3, 4], l: [true, false, true, true] }));
show("cor(d, character y)", () => cor({ a: [1, 2, 3], b: [2, 1, 4] }, { a: [1, 2, 3], s: ["x", "y", "z"] }));
show("cov(d, character y)", () => cov({ a: [1, 2, 3], b: [2, 1, 4] }, { a: [1, 2, 3], s: ["x", "y", "z"] }));
show("cov.wt(character col)", () => covWt({ a: [1, 2, 3], s: ["x", "y", "z"] }));
show("cov.wt(logical col)", () => covWt({ a: [1, 2, 3, 4], l: [true, false, true, true] }));
show("cov2cor(cov(d))", () => cov2cor(cov(d)));
show("cov.wt(d)", () => covWt(d));
show("cov.wt(d, wt, cor)", () => covWt(d, { wt: [1, 2, 1, 2, 4], cor: true }));
show("cov.wt(d, center FALSE)", () => covWt(d, { center: false }));
show("cov.wt(d, ML)", () => covWt(d, { method: "ML" }));
const dn = { a: [1, 2, null, 4, 5, 6], b: [2, 1, 4, null, 6, 5], c: [3, 5, 4, 8, 7, NaN] };
show("cor(dn)", () => cor(dn));
show("cor(dn, pairwise)", () => cor(dn, { use: "pairwise.complete.obs" }));
show("cor(dn, complete)", () => cor(dn, { use: "complete.obs" }));
show("cor(dn, all.obs)", () => cor(dn, { use: "all.obs" }));
show("cov.wt(dn)", () => covWt(dn));
show("cor(dk)", () => cor({ "x 1": [1, 2, 3, 4], "2y": [4, 3, 3, 1] }));
show("cor(d, d[1:2])", () => cor({ a: [1, 2, 3], b: [2, 1, 4] }, { a: [1, 2], b: [2, 1] }));
show("cor(matrix)", () => cor([[1, 2, 3], [2, 1, 5], [3, 4, 4], [4, 3, 8], [5, 6, 7]]));
show("cor(d) raw", () => JSON.stringify(cor(d)));
