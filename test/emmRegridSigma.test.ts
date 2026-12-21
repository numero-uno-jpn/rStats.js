// emmeans with regrid, biasAdjust and sigma in the same call (1.48.0 A1, W3 plot-2 #71): test/fixtures/emmRegridSigma.json
// (oracle/emmRegridSigma.R). rStats.js adjusts once where the regrid undoes a transformation (R adjusts again in the
// summary: D1560), and keeps a given sigma for the summaries where the regrid has nothing to undo (an ordinal grid's
// latent mode), as R; without a valid sigma the summaries warn as R's.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { clm } from "../src/entries/regression.js";
import { emmeans, emmSummary, regrid } from "../src/entries/emmeans.js";
import { setWarningHandler } from "../src/index.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const fx = JSON.parse(readFileSync(new URL("./fixtures/emmRegridSigma.json", import.meta.url), "utf8"));
const d = fx.data;
const fp = glm("y ~ A + x", { y: d.y, A: d.A, x: d.x } as never, { family: "poisson" } as never);
const fo = clm("ord ~ A + x", { ord: d.ord, A: d.A, x: d.x } as never, { levels: { ord: ["lo", "mid", "hi"] } } as never);
const NO_SIGMA = /^Bias adjustment skipped: No valid 'sigma' provided/;

function run(f: () => unknown): { values: number[]; warnings: string[] } {
  const warnings: string[] = [];
  const prev = setWarningHandler((w: unknown) => { warnings.push(...[w].flat().map(String)); });
  try {
    const s = emmSummary(f() as never, { type: "response" }) as Any;
    return { values: (Object.values(s.data)[1] as number[]).map((v) => (v === null ? NaN : v)), warnings: [...new Set([...warnings, ...(s.warnings ?? [])])] };
  } finally {
    setWarningHandler(prev);
  }
}
const nums = (v: unknown): number[] => [v].flat().map((s) => (s === "NA" ? NaN : Number(s)));
// (R differentiates the inverse link numerically for the bias adjustment, rStats.js uses the closed forms: R's adjusted
// values are up to about 2e-8 relative off here, with sigma^2 / 2 = 1.125; experiments/feat135-emmeans-log.md, item 6)
const close = (a: number[], b: number[], tol = 1e-9): boolean => a.length === b.length && a.every((v, i) => (Number.isNaN(v) ? Number.isNaN(b[i]!) : Math.abs(v - b[i]!) <= tol * Math.abs(b[i]!)));
const ADJUSTED = new Set(["pois_sigma_only", "pois_regrid_after", "pois_regrid_after_sigma", "clm_latent_regrid_sigma", "clm_regrid_sigma"]);
const rWarns = (k: string): boolean => [fx[k].warnings].flat().some((w: string) => NO_SIGMA.test(w));

describe("emmeans: bias adjustment with regrid and sigma", () => {
  const cases: [string, () => unknown][] = [
    ["pois_regrid_log", () => emmeans(fp as never, ["A"], { regrid: "log", biasAdjust: true } as never)],
    ["pois_sigma_only", () => emmeans(fp as never, ["A"], { biasAdjust: true, sigma: 1.5 } as never)],
    ["pois_regrid_after", () => regrid(emmeans(fp as never, ["A"], { sigma: 1.5 } as never), { transform: "log", biasAdjust: true } as never)],
    ["pois_regrid_after_sigma", () => regrid(emmeans(fp as never, ["A"]), { transform: "log", biasAdjust: true, sigma: 1.5 } as never)],
    ["clm_latent_regrid", () => emmeans(fo as never, ["A"], { mode: "latent", regrid: "cloglog", biasAdjust: true } as never)],
    ["clm_latent_regrid_sigma", () => emmeans(fo as never, ["A"], { mode: "latent", regrid: "cloglog", biasAdjust: true, sigma: 1.5 } as never)],
    ["clm_regrid_sigma", () => emmeans(fo as never, ["A"], { regrid: "cloglog", biasAdjust: true, sigma: 1.5 } as never)],
  ];
  for (const [k, f] of cases) {
    it(`${k}: R's values and its warning about sigma`, () => {
      const r = run(f);
      expect(close(r.values, nums(fx[k].value), ADJUSTED.has(k) ? 1e-7 : 1e-9), JSON.stringify(r.values)).toBe(true);
      expect(r.warnings.some((w) => NO_SIGMA.test(w))).toBe(rWarns(k));
    });
  }
  it("pois_regrid_log_sigma: one adjustment, at the regrid (R adjusts the summary again: D1560)", () => {
    const r = run(() => emmeans(fp as never, ["A"], { regrid: "log", biasAdjust: true, sigma: 1.5 } as never));
    const once = nums(fx.pois_sigma_only.value);
    expect(close(r.values, once, 1e-7)).toBe(true);
    expect(close(nums(fx.pois_regrid_log_sigma.value), once.map((v) => v * (1 + 1.5 ** 2 / 2)), 1e-7)).toBe(true);
    expect(r.warnings).toEqual([]);
  });
});
