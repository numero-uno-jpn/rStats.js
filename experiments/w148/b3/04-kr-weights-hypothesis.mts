// B3 item 1: is pbkrtest's Kenward-Roger of a weighted lmer (02-lmer-weights-downstream.txt, fw) the one of V = σ² I +
// Z G Z' (the prior weights left out of V) at the weighted fit's θ and σ? kenwardRogerAt on the unweighted structure
import { lmer } from "../../../src/entries/mixed.ts";
import { kenwardRogerAt } from "../../../src/models/kenwardRoger.ts";
import { mixedModelStructure } from "../../../src/models/mixedStructure.ts";
const d = {
  y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2],
  x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 4],
  A: ["p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "p"],
  w: [1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4, 2, 1, 1, 0.5],
  g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d", "a", "b", "c", "d"],
};
const fw = lmer("y ~ x * A + (1 | g)", d, { weights: d.w });
const s = mixedModelStructure("y ~ x * A + (1 | g)", d);
const kr = kenwardRogerAt(s, fw.theta, fw.sigma);
console.log("se (V without the weights)", kr.vcovAdj.map((r, i) => Math.sqrt(r[i]!)).map((v) => v.toPrecision(10)).join(" "));
console.log("df", [0, 1, 2, 3].map((i) => kr.ddf([[0, 1, 2, 3].map((j) => (j === i ? 1 : 0))])).map((v) => v.toPrecision(10)).join(" "));
console.log("R (02 fw): kr.se 1.28882873988645 0.420723480212242 1.72987942803143 0.653117050403822; kr.df 17.0400551129419 14.2439381927561 9.24284145812427 9.56207014026326");
// second hypothesis: V = σ² diag(w) + Z G Z' (the weights as variances): the rows of X and Z times 1/√w
const r = d.w.map((w) => 1 / Math.sqrt(w));
const s2 = { ...s, x: s.x.map((row, i) => row.map((v) => v * r[i]!)), z: s.z.map((c) => ({ rows: c.rows, values: c.values.map((v, k) => v * r[c.rows[k]!]!) })), terms: s.terms.map((t) => ({ ...t, matrix: t.matrix.map((row, i) => row.map((v) => v * r[i]!)) })) };
const kr2 = kenwardRogerAt(s2, fw.theta, fw.sigma);
console.log("se (V = σ² W + ZGZ')", kr2.vcovAdj.map((row, i) => Math.sqrt(row[i]!)).map((v) => v.toPrecision(10)).join(" "));
console.log("df", [0, 1, 2, 3].map((i) => kr2.ddf([[0, 1, 2, 3].map((j) => (j === i ? 1 : 0))])).map((v) => v.toPrecision(10)).join(" "));
