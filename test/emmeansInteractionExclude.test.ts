// contrast's exclude and include with interaction contrasts (1.48.0 B5, D1541): they apply to each variable's own
// levels (positions beyond a variable's levels and labels that are not its levels leave it as it is). R's values:
// experiments/w148/b5/02-interaction-exclude-values.R (.txt).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, emmeans, emmSummary } from "../src/entries/emmeans.js";
import { lm } from "../src/entries/tests.js";

const TXT = readFileSync("experiments/w148/b5/02-interaction-exclude-values.txt", "utf8").split("\n");
const Y = JSON.parse(/^y: (\[.*\])/.exec(TXT.find((l) => l.startsWith("y: "))!)![1]!) as number[];
const R = new Map<string, Record<string, number[]>>();
let cur: Record<string, number[]> | undefined;
for (const line of TXT) {
  const h = /^---- (.*?)\s*$/.exec(line);
  if (h !== null) R.set(h[1]!, (cur = {}));
  const f = /^(estimate|SE|p\.value): (\[.*\])\s*$/.exec(line);
  if (f !== null && cur !== undefined) cur[f[1]!] = JSON.parse(f[2]!);
}
const D: Record<string, (string | number)[]> = { A: [], B: [], C: [], y: Y };
for (let r = 0; r < 2; r++) for (const c of ["c1", "c2"]) for (const b of ["b1", "b2", "b3"]) for (const a of ["a1", "a2", "a3", "a4"]) {
  D.A!.push(a);
  D.B!.push(b);
  D.C!.push(c);
}
const fit = lm("y ~ A * B * C", D);
const e = emmeans(fit, "~ A * B");
const e2 = emmeans(fit, "~ A * B | C");

function like(label: string, g: ReturnType<typeof contrast>): void {
  const s = emmSummary(g);
  const r = R.get(label)!;
  for (const [js, rk] of [["estimate", "estimate"], ["SE", "SE"], ["p.value", "p.value"]] as const) {
    const v = s.data[js] as number[];
    expect(v, js).toHaveLength(r[rk]!.length);
    r[rk]!.forEach((x, i) => expect(v[i]!, `${js}[${i}]`).toBeCloseTo(x, 8));
  }
}

describe("contrast with interaction and exclude/include", () => {
  it("exclude a position (applied to each variable)", () => like("ex2-pw-pw", contrast(e, "eff", { interaction: ["pairwise", "pairwise"], exclude: 2 })));
  it("include positions, with consec", () => like("inc13-pw-consec", contrast(e, "eff", { interaction: ["pairwise", "consec"], include: [1, 3] })));
  it("a position beyond a variable's levels leaves it as it is", () => like("ex4-ctrl", contrast(e, "eff", { interaction: "trt.vs.ctrl", exclude: 4 })));
  it("by", () => like("ex1-by-C", contrast(e2, "eff", { interaction: ["eff", "pairwise"], exclude: 1 })));
  it("a label applies to the variable that has it", () => {
    like("ex-a2-label", contrast(e, "eff", { interaction: ["pairwise", "pairwise"], exclude: "a2" }));
    like("ex-b2-label-int", contrast(e, "eff", { interaction: ["pairwise", "pairwise"], exclude: "b2" }));
  });
  it("ref among the included levels", () => like("inc-c3-ref", contrast(e, "eff", { interaction: "trt.vs.ctrl", include: [2, 3, 4], ref: 2 })));
  it("an invalid position or label is still an error", () => {
    expect(() => contrast(e, "eff", { interaction: "pairwise", exclude: 9 })).toThrow(/invalid position/);
    expect(() => contrast(e, "eff", { interaction: "pairwise", exclude: "zz" })).toThrow(/not one of the levels/);
  });
});
