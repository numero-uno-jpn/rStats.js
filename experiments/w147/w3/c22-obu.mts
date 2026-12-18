// W3 finding (ii): rStats.js's Obuchowski variance and covariance of partial AUCs on 23b-obu-partial-curve.R's designed
// data and case 394 rescaled (uncorrected, and corrected / the correction's scale^2)
import { covRoc, roc, varRoc } from "../../../src/entries/tests.js";
import { qnorm } from "../../../src/distributions/normal.js";
const q = Array.from({ length: 30 }, (_, i) => qnorm((i + 0.5) / 30) as number);
const ctl = q, cas = q.map((v) => v * 1.3 + 1);
const y = [...Array(30).fill(0), ...Array(30).fill(1)];
const p1 = [...ctl, ...cas];
const p2 = [...ctl.map((v, i) => v * 0.8 + 0.3 * ctl[29 - i]!), ...cas.map((v, i) => v * 0.9 + 0.4 * cas[(i + 15) % 30]!)];
const show = (label: string, y: number[], a: number[], b: number[], partialAuc: [number, number]) => {
  const r1 = roc(y, a, { direction: "<" } as never), r2 = roc(y, b, { direction: "<" } as never);
  for (const correct of [false, true]) {
    const o = { method: "obuchowski", partialAuc, focus: "specificity", correct } as never;
    console.log(label, partialAuc, "correct", correct, "var", varRoc(r1, o).value, varRoc(r2, o).value, "cov12", covRoc(r1, r2, o).value, "cov11", covRoc(r1, r1, o).value);
  }
};
show("designed", y, p1, p2, [0.8, 1]);
show("designed", y, p1, p2, [0.6, 0.9]);
