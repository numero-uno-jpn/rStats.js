// A covariate kept as a factor (covKeep) that is nested in A:B (D1230, the lm cases match R in 1.48.0 B5; D1230 stays for the emmip probe): emmeans averages
// over each cell's own values. R's values: experiments/w148/b5/07-covkeep-nested.R (.txt).
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import { lm } from "../src/entries/tests.js";

const T = readFileSync("experiments/w148/b5/07-covkeep-nested.txt", "utf8").split("\n");
const g = (k: string): number[] => JSON.parse(T.find((l) => l.startsWith(`${k}: `))!.slice(k.length + 2));
const D: Record<string, (string | number)[]> = { A: [], B: [], x: g("x"), y: g("y"), x2: g("x2") };
for (let r = 0; r < 3; r++) for (const b of ["b1", "b2"]) for (const a of ["a1", "a2", "a3"]) {
  D.A!.push(a);
  D.B!.push(b);
}
const close = (a: readonly number[], b: readonly number[]): void => b.forEach((v, i) => expect(a[i]!).toBeCloseTo(v, 9));
it("x nested in A:B, by A:B and by A", () => {
  const m = lm("y ~ A * B + x", D);
  close(emmSummary(emmeans(m, "~ A * B", { covKeep: ["x"] })).data.emmean as number[], [6.5843, 6.80666666667, 7.1656, 5.4477, 6.23536666667, 7.538]);
  const a = emmSummary(emmeans(m, "~ A", { covKeep: ["x"] })).data;
  close(a.emmean as number[], [6.016, 6.52101666667, 7.3518]);
  close(a.SE as number[], [0.718207004248, 0.718207004248, 0.718207004248]);
});
it("a covariate with ties inside the cells", () => {
  const m = lm("y ~ A * B + x2", D);
  const a = emmSummary(emmeans(m, "~ A", { covKeep: ["x2"] })).data;
  close(a.emmean as number[], [6.016, 6.52101666667, 7.3518]);
  close(a.SE as number[], [0.818876598977, 0.818876598977, 0.818876598977]);
});
