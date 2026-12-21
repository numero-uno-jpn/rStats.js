// Item 1 (D1425): metainf and metacum of fits with a missing study (01b-meta-mh-subsets.R)
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const NA = NaN;
const e1 = [12, 8, NA, 5, 15], n1 = [100, 80, 150, 60, 120], e2 = [18, 10, 25, 9, 14], n2 = [100, 85, 150, 62, 118];
const m = A.metabin(e1, n1, e2, n2);
for (const [name, f] of [["metainf", A.metainf], ["metacum", A.metacum]] as const) {
  const r = f(m); console.log("==", name, "metabin e1[3] NA"); console.log("TE", r.TE.join(" ")); console.log("seTE", r.seTE.join(" ")); console.log("k", (r.k ?? r.kw ?? []).join?.(" ") ?? JSON.stringify(Object.keys(r)));
}
const g = A.metagen([0.2, NA, 0.1, 0.35, -0.05], [0.1, 0.2, 0.15, 0.12, 0.25]);
for (const [name, f] of [["metainf", A.metainf], ["metacum", A.metacum]] as const) {
  const r = f(g); console.log("==", name, "metagen TE[2] NA"); console.log("TE", r.TE.join(" ")); console.log("seTE", r.seTE.join(" ")); console.log("k", (r.k ?? []).join?.(" ") ?? JSON.stringify(Object.keys(r)));
}
// subsets for the correct metainf of the metabin fit
for (const drop of [0, 1, 3, 4]) {
  const keep = [0, 1, 3, 4].filter((i) => i !== drop);
  const s = A.metabin(keep.map((i) => e1[i]), keep.map((i) => n1[i]), keep.map((i) => e2[i]), keep.map((i) => n2[i]));
  console.log("subset without", drop + 1, s["TE.common"], s["seTE.common"]);
}
