import { describe, expect, it } from "vitest";
import { lm } from "../src/models/lm.js";
import { glm } from "../src/models/glm.js";
import { lmer } from "../src/models/lmer.js";
import { glmer } from "../src/models/glmer.js";
import { coxme } from "../src/models/coxme.js";
import { clm } from "../src/models/clm.js";
import { polr } from "../src/models/polr.js";
import { emmeans, emmConfint, emmSummary, pairs, contrast, regrid, jointTests } from "../src/models/emmeans.js";
import { refGrid } from "../src/models/emmGrid.js";
import { emmipData, emmPlotData } from "../src/plot/emmeans.js";

const col = (s: { data: Record<string, unknown[]> }, c: string): number[] => s.data[c] as number[];
const close = (a: readonly number[], b: readonly number[], d = 8): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, d));
};

// a small deterministic data set
const n = 48;
const A = Array.from({ length: n }, (_, i) => `a${(i % 3) + 1}`);
const B = Array.from({ length: n }, (_, i) => (Math.floor(i / 3) % 2 ? "v" : "u"));
const g = Array.from({ length: n }, (_, i) => `g${Math.floor(i / 6)}`);
const x = Array.from({ length: n }, (_, i) => 1 + ((i * 7) % 11) / 3);
const y = Array.from({ length: n }, (_, i) => 5 + (i % 3) * 1.5 + (B[i] === "v" ? 0.7 : 0) + 0.5 * x[i]! + ((i * 13) % 7) / 4 + (Math.floor(i / 6) % 3) / 2);
const w = Array.from({ length: n }, (_, i) => 1 + ((i * 5) % 4) + (B[i] === "v" ? (i % 2) : 0));

describe("E1: contrasts of a log2 or log10 response are ratios of the back-transformed means", () => {
  for (const [name, f] of [["log2", "log2(y)"], ["log10", "log10(y)"], ["log", "log(y)"], ["log10", "log(y, 10)"], ["log2", "log(y, base = 2)"]] as const) {
    it(f, () => {
      const emm = emmeans(lm(`${f} ~ A + x`, { y, A, x }), "A");
      const means = col(emmSummary(emm, { type: "response" }), "response" in emmSummary(emm, { type: "response" }).data ? "response" : "emmean");
      const base = name === "log2" ? 2 : name === "log10" ? 10 : Math.E;
      const eta = col(emmSummary(emm), "emmean");
      close(means, eta.map((e) => base ** e), 8);
      const c = pairs(emm);
      const s = emmSummary(c, { type: "response" });
      const ratios = [means[0]! / means[1]!, means[0]! / means[2]!, means[1]! / means[2]!];
      close(col(s, "ratio"), ratios);
      // SE by the delta method, limits back-transformed from the link scale
      const link = emmSummary(c);
      close(col(s, "SE"), col(link, "SE").map((se, i) => se * ratios[i]! * Math.log(base)));
      const ci = emmConfint(c, { type: "response" });
      const lci = emmConfint(c);
      close(col(ci, "lower.CL"), col(lci, "lower.CL").map((v) => base ** v));
      close(col(ci, "upper.CL"), col(lci, "upper.CL").map((v) => base ** v));
      // regrid of the contrasts
      close(col(emmSummary(regrid(c)), "estimate"), ratios);
      close(col(emmSummary(contrast(emm, "trt.vs.ctrl"), { type: "response" }), "ratio"), [means[1]! / means[0]!, means[2]! / means[0]!]);
      // plot data
      close(emmPlotData(c, { type: "response" }).layers.means.map((p) => p["the.emmean"] as number), ratios);
      // contrasts of contrasts
      const cc = emmSummary(contrast(c, "pairwise"), { type: "response" });
      expect(col(cc, "ratio")[0]).toBeCloseTo(ratios[0]! / ratios[1]!, 8);
    });
  }
  it("a constant added inside: log(y + 1, 10) back-transforms to y", () => {
    const emm = emmeans(lm("log(y + 1, 10) ~ A", { y, A }), "A");
    const eta = col(emmSummary(emm), "emmean");
    close(col(emmSummary(emm, { type: "response" }), "response"), eta.map((e) => 10 ** e - 1));
  });
});

const expand = (d: Record<string, unknown[]>, k: number[]): Record<string, never[]> =>
  Object.fromEntries(Object.entries(d).map(([nm, c]) => [nm, c.flatMap((v, i) => new Array(k[i]!).fill(v))])) as never;
const bin = Array.from({ length: n }, (_, i) => ((i * 7 + (i % 5)) % 9 < 4 + (i % 3) - (B[i] === "v" && i % 3 === 0 ? 3 : 0) ? 1 : 0));
const weightings = ["proportional", "outer", "cells"] as const;

describe("E2: lmer and glmer weights are in the grid's frequencies", () => {
  const d = { y: bin, A, B, g };
  const wfit = glmer("y ~ A*B + (1|g)", { ...d, w }, { family: "binomial", weights: w });
  const efit = glmer("y ~ A*B + (1|g)", expand(d, w), { family: "binomial" });
  for (const weights of weightings) {
    it(`glmer ${weights} equals the expanded rows`, () => {
      close(col(emmSummary(emmeans(wfit, "A", { weights })), "emmean"), col(emmSummary(emmeans(efit, "A", { weights })), "emmean"), 6);
    });
  }
  it("lmer frequencies are the summed weights, as lm's; plot data take them", () => {
    const data = { y, A, B, g, w };
    const fit = lmer("y ~ A*B + (1|g)", data, { weights: w });
    const named = lmer("y ~ A*B + (1|g)", data, { weights: "w" });
    const ref = refGrid(lm("y ~ A*B", data, { weights: w })).weights;
    expect(refGrid(fit).weights).toEqual(ref);
    expect(refGrid(named).weights).toEqual(ref);
    const want = col(emmSummary(emmeans(fit, "A", { weights: "proportional" })), "emmean");
    close(emmipData(fit, "~ A", { weights: "proportional" }).layers.lines.map((l) => l.yvar as number), want);
    close(emmPlotData(emmeans(fit, "A", { weights: "proportional" })).layers.means.map((p) => p["the.emmean"] as number), want);
  });
});

describe("E3: coxme weights are in the grid's frequencies", () => {
  const time = Array.from({ length: n }, (_, i) => 1 + ((i * 17) % 31) / 3 + (i % 3));
  const st = Array.from({ length: n }, (_, i) => (i % 5 === 0 ? 0 : 1));
  const d = { time, st, A, B, g };
  const wfit = coxme("Surv(time, st) ~ A*B + (1|g)", { ...d, w }, { weights: w, ties: "breslow", vfixed: [0.2] });
  const efit = coxme("Surv(time, st) ~ A*B + (1|g)", expand(d, w), { ties: "breslow", vfixed: [0.2] });
  const diffs = (f: object, weights: "proportional" | "outer" | "cells") => col(emmSummary(pairs(emmeans(f, "A", { weights }))), "estimate");
  for (const weights of weightings) {
    it(`${weights} equals the expanded rows (contrasts)`, () => close(diffs(wfit, weights), diffs(efit, weights), 5));
  }
  it("a weights column by name", () => {
    const named = coxme("Surv(time, st) ~ A*B + (1|g)", { ...d, w }, { weights: "w", ties: "breslow", vfixed: [0.2] });
    expect(refGrid(named).weights).toEqual(refGrid(wfit).weights);
  });
});

describe("E4: the offset option replaces the model's offset in every linear mode of an ordinal grid", () => {
  const off = Array.from({ length: n }, (_, i) => ((i * 3) % 5) / 4);
  const mean = off.reduce((a, b) => a + b, 0) / n;
  const o = Array.from({ length: n }, (_, i) => ["lo", "mid", "hi"][(i * 7 + (i % 5)) % 3]!);
  const data = { o, A, B, off, so: new Array<number>(n).fill(0.4) };
  const levels = { o: ["lo", "mid", "hi"] };
  const fits = {
    "clm offset() term": clm("o ~ A + offset(off)", data, { levels }),
    "clm with an offset in the scale": clm("o ~ A + offset(off)", data, { levels, scale: "~ offset(so)" }),
    "clm with a scale model": clm("o ~ A + offset(off)", data, { levels, scale: "~ B" }),
    "polr offset argument": polr("o ~ A", data, { levels, offset: off }),
  };
  for (const [name, fit] of Object.entries(fits)) {
    for (const [mode, opts] of [["linear.predictor", {}], ["latent", {}], ["latent", { rescale: [10, 2] as [number, number] }]] as const) {
      it(`${name}, ${mode} ${JSON.stringify(opts)}`, () => {
        const specs = mode === "latent" ? ["A"] : ["cut", "A"];
        const run = (extra: object) => col(emmSummary(emmeans(fit, specs, { mode, ...opts, ...extra })), "emmean");
        const def = run({});
        close(run({ offset: mean }), def);
        if (!name.startsWith("polr")) close(run({ offset: 2 }), run({ at: { off: [2] } }));
        // a larger offset raises the latent mean and lowers theta - eta
        const up = run({ offset: mean + 1 }).map((v, i) => v - def[i]!);
        for (const v of up) expect(mode === "latent" ? v : -v).toBeGreaterThan(0);
      });
    }
  }
});

describe("E5: tukey over several sets of pairwise comparisons is changed to sidak", () => {
  const e = pairs(emmeans(lm("y ~ A*B + x", { y, A, B, x }), "~ A | B"));
  const own = emmSummary(e);
  const joined = emmSummary(e, { by: null });
  it("by: null", () => {
    const raw = col(emmSummary(e, { adjust: "none" }), "p.value");
    close(col(joined, "p.value"), raw.map((p) => 1 - (1 - p) ** 6), 10);
    expect(joined.messages.join("\n")).toContain('adjust = "tukey" was changed to "sidak"');
    expect(joined.messages).toContain("P value adjustment: sidak method for 6 tests");
    expect(emmConfint(e, { by: null }).messages).toContain("Conf-level adjustment: sidak method for 6 estimates");
  });
  it("families that are the sets themselves, or parts of one, keep tukey", () => {
    expect(own.messages).toContain("P value adjustment: tukey method for comparing a family of 3 estimates");
    expect(emmSummary(e, { by: "B" }).messages.join("\n")).not.toContain("sidak");
    expect(emmSummary(pairs(emmeans(lm("y ~ A", { y, A }), "A")), { by: null }).messages.join("\n")).not.toContain("sidak");
  });
});

describe("E6, E7: options that would be ignored are refused", () => {
  const fit = lm("y ~ A*B + x", { y, A, B, x });
  it("jointTests with a grid", () => {
    const grid = refGrid(fit);
    expect(() => jointTests(grid, { df: 5 })).toThrow(/'df' is an option of the grid/);
    expect(() => jointTests(grid, { at: { A: ["a1", "a2"] } })).toThrow(/'at'/);
    expect(jointTests(grid, { by: "B", showconf: false }).data["p.value"]!.length).toBeGreaterThan(0);
  });
  it("at of a variable that is not a counterfactual", () => {
    expect(() => emmeans(fit, "A", { counterfactuals: "A", at: { x: [1] } })).toThrow(/'at' has no effect on 'x'/);
    expect(col(emmSummary(emmeans(fit, "A", { counterfactuals: "A", at: { A: ["a1", "a2"] } })), "emmean")).toHaveLength(2);
  });
});

describe("E8: log(y, base) is back-transformed", () => {
  it("log(y, 3)", () => {
    const emm = emmeans(lm("log(y, 3) ~ A", { y, A }), "A");
    const eta = col(emmSummary(emm), "emmean");
    close(col(emmSummary(emm, { type: "response" }), "response"), eta.map((e) => 3 ** e));
    close(col(emmSummary(pairs(emm), { type: "response" }), "ratio"), [3 ** (eta[0]! - eta[1]!), 3 ** (eta[0]! - eta[2]!), 3 ** (eta[1]! - eta[2]!)]);
  });
});
