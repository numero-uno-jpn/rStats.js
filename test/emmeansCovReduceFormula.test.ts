// emmeans' cov.reduce as a formula (1.48.0 B5, D0843): the covariate takes the value its regression on the right
// side predicts at each row of the grid. R's values: experiments/w148/b5/06-covreduce-values.R (.txt).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import { lm } from "../src/entries/tests.js";

const TXT = readFileSync("experiments/w148/b5/06-covreduce-values.txt", "utf8").split("\n");
const arr = (k: string): number[] => JSON.parse(new RegExp(`^${k}: (\\[.*\\])`).exec(TXT.find((l) => l.startsWith(`${k}: `))!)![1]!);
const R = new Map<string, Record<string, number[]>>();
let cur: Record<string, number[]> | undefined;
for (const line of TXT) {
  const h = /^---- (.*?)\s*$/.exec(line);
  if (h !== null) R.set(h[1]!, (cur = {}));
  const f = /^(emmean|SE): (\[.*\])\s*$/.exec(line);
  if (f !== null && cur !== undefined) cur[f[1]!] = JSON.parse(f[2]!);
}
const D: Record<string, (string | number)[]> = { A: [], B: [], z: arr("z"), w: arr("w"), y: arr("y") };
for (let r = 0; r < 3; r++) for (const b of ["b1", "b2"]) for (const a of ["a1", "a2", "a3"]) {
  D.A!.push(a);
  D.B!.push(b);
}
const fit = lm("y ~ A * B + z + w", D);
function like(label: string, g: ReturnType<typeof emmeans>): void {
  const s = emmSummary(g);
  const r = R.get(label)!;
  for (const k of ["emmean", "SE"]) {
    const v = s.data[k] as number[];
    expect(v, k).toHaveLength(r[k]!.length);
    r[k]!.forEach((x, i) => expect(v[i]!, `${k}[${i}]`).toBeCloseTo(x, 8));
  }
}
describe("emmeans with covReduce as a formula", () => {
  it("z ~ B, averaged over B", () => like("z-B", emmeans(fit, "~ A", { covReduce: { z: "z ~ B" } })));
  it("a list, the later covariate regressed on the earlier", () => like("list-AbyB", emmeans(fit, "~ A | B", { covReduce: { z: "z ~ B", w: "w ~ z" } })));
  it("an interaction on the right", () => like("z-A*B", emmeans(fit, "~ A * B", { covReduce: { z: "z ~ A * B" } })));
  it("a covariate on the right", () => like("w-z-only", emmeans(fit, "~ A | B", { covReduce: { w: "w ~ z" } })));
  it("the same formula for all covariates is not allowed to be one-sided, and names of variables must be in the grid", () => {
    expect(() => emmeans(fit, "~ A", { covReduce: { z: "~ B" } })).toThrow(/two-sided/);
    expect(() => emmeans(fit, "~ A", { covReduce: { z: "z ~ Q" } })).toThrow(/not a variable/);
  });
});
