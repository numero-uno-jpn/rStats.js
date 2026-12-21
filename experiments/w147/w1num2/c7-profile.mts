// Item 7 (glmConfint's limits that are not roots): the profile z(b) of each case (the cases dumped from the tests'
// glmConfint calls, $CLAUDE_JOB_DIR/tmp/w1num2/zcases.json) on the doubling grid of the search and near the accepted
// root, from public glm fits with the coefficient moved into the offset (LRT only)
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const cases = JSON.parse(readFileSync(`${process.env.CLAUDE_JOB_DIR}/tmp/w1num2/zcases.json`, "utf8"));
const only = process.argv[2] === undefined ? undefined : process.argv[2].split(",").map(Number);
cases.forEach((d: any, i: number) => {
  if (only && !only.includes(i)) return;
  const fam = d.family; const intercept = d.cols.includes(0) && d.x.every((r: number[]) => r[0] === 1);
  const fitAt = (b: number): number => {
    const others = d.cols.filter((c: number) => c !== d.j && !(intercept && c === 0));
    const xs = d.x.map((r: number[]) => others.map((c: number) => r[c]));
    const off = d.x.map((r: number[], k: number) => d.off[k] + r[d.j] * b);
    const keepInt = intercept && d.j !== 0;
    try {
      const f = A.glm(xs.map((r: number[]) => (r.length ? r : [])), d.y, { family: fam, weights: d.w, offset: off, intercept: keepInt, maxit: 200, epsilon: 1e-12 });
      return f.converged ? f.deviance : NaN;
    } catch { return NaN; }
  };
  const z = (b: number): number => { const D = fitAt(b); return Math.sign(b - d.B) * Math.sqrt(Math.max(0, (D - d.dev) / d.disp)); };
  const dir = d.side === 0 ? -1 : 1;
  const grid: string[] = [];
  for (let e = 0; e <= 30; e += 2) { const b = d.B + dir * 2 ** e * d.se; grid.push(`${e}:${z(b).toPrecision(3)}`); }
  const near = [0.999, 0.9999, 1, 1.0001, 1.001].map((f) => z(d.B + (d.root - d.B) * f).toPrecision(4));
  console.log(`#${i} ${JSON.stringify(fam)} j${d.j} side${d.side} c ${d.c.toFixed(3)} B ${d.B.toPrecision(4)} se ${d.se.toPrecision(3)} root ${d.root.toPrecision(6)} zr ${d.zr.toPrecision(4)} disp ${d.disp.toPrecision(3)}`);
  console.log("   grid (e: z at B + dir 2^e se):", grid.join(" "));
  console.log("   near root (x0.999 .. x1.001):", near.join(" "));
});
