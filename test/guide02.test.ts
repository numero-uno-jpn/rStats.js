// The examples of the analysis guide's second chapter (docs/guide/02-models-and-means.md and its Japanese version,
// 1.23.0) against R (test/fixtures/guide02.json from oracle/guide02.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm, type DataFrame } from "../src/index.js";
import { lmer } from "../src/entries/mixed.js";
import { contrast, emmeans, emmSummary, emtrends, jointTests, pairs, regrid, type EmmSummary } from "../src/entries/emmeans.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/guide02.json", import.meta.url), "utf8")) as Record<string, any>;
const r = fx.results;
/** A data frame of R's rows (jsonlite writes a data.frame by rows) as columns */
const cols = (rows: Record<string, unknown>[]): DataFrame => Object.fromEntries(Object.keys(rows[0]!).map((k) => [k, rows.map((x) => x[k])])) as DataFrame;
const num = (v: unknown): number => (v === "Inf" ? Infinity : Number(v));
function same(s: EmmSummary, rows: any[], tol = 1e-10, skip: string[] = []): void {
  for (const c of Object.keys(rows[0]).filter((x) => !skip.includes(x))) {
    rows.forEach((row, i) => {
      const e = row[c];
      const v = s.data[c]![i];
      if (typeof e === "number" || e === "Inf") {
        const ev = num(e);
        if (!Number.isFinite(ev)) expect(v).toBe(ev);
        // (tukey's p values: R's ptukey is accurate to about 1e-10 absolute, not relative)
        else if (c === "p.value") expect(Math.abs(Number(v) - ev), `${c}[${i}]`).toBeLessThan(1e-9);
        else expect(Math.abs(Number(v) - ev) / Math.max(Math.abs(ev), 1e-300), `${c}[${i}]`).toBeLessThan(tol);
      } else expect(String(v), `${c}[${i}]`).toBe(String(e));
    });
  }
}

describe("analysis guide 2: models and estimated marginal means", () => {
  const tg = cols(fx.toothgrowth);
  it("1. two factors with an interaction: joint tests, means by supp, pairs, interaction contrasts", () => {
    const f = lm("len ~ supp * factor(dose)", tg);
    const jt = jointTests(f);
    expect(jt.data["model term"]).toEqual(r.jt.map((x: any) => x["model term"]));
    // (R rounds F.ratio in its table)
    jt.data["p.value"]!.forEach((p, i) => expect(Math.abs(Number(p) - r.jt[i]["p.value"]) / r.jt[i]["p.value"]).toBeLessThan(1e-9));
    const e = emmeans(f, "~ dose | supp");
    same(emmSummary(e), r.emm_dose_supp);
    same(emmSummary(pairs(e)), r.pairs_dose_supp, 1e-8);
    same(emmSummary(emmeans(f, "supp")), r.emm_supp);
    same(emmSummary(contrast(emmeans(f, "~ supp * dose"), "eff", { interaction: ["pairwise", "consec"] })), r.interaction);
  });
  it("2. adjusted means with a covariate", () => {
    const f = lm("mpg ~ factor(cyl) + wt", cols(fx.mtcars));
    const e = emmeans(f, "cyl");
    same(emmSummary(e), r.emm_cyl);
    expect(e.linfct[0]![3]).toBeCloseTo(r.mean_wt, 14);
    same(emmSummary(pairs(e)), r.pairs_cyl, 1e-9);
    same(emmSummary(pairs(e), { adjust: "bonferroni" }), r.pairs_cyl_bonf);
    same(emmSummary(contrast(e, "trt.vs.ctrl"), { adjust: "sidak" }), r.cyl_trt);
  });
  it("3. counts: rates, rate ratios and differences of rates", () => {
    const e = emmeans(glm("breaks ~ wool * tension", cols(fx.warpbreaks), { family: "poisson" }), "~ tension | wool");
    same(emmSummary(e, { type: "response" }), r.rate, 1e-9);
    same(emmSummary(pairs(e), { type: "response" }), r.ratio, 1e-9);
    same(emmSummary(pairs(regrid(e))), r.diff_regrid, 1e-9);
  });
  // (this lmer's θ differs from lme4's by about 1e-5 for the random slope: the optimisers stop at different points)
  it("4. a mixed model: Kenward-Roger and Satterthwaite df, the slope of Days", () => {
    const f = lmer("Reaction ~ Days + (Days | Subject)", cols(fx.sleepstudy));
    same(emmSummary(emmeans(f, "Days", { at: { Days: [0, 4, 9] } })), r.days_kr, 3e-5);
    same(emmSummary(emmeans(f, "Days", { at: { Days: [0, 4, 9] }, lmerDf: "satterthwaite" })), r.days_sat, 3e-5);
    same(emmSummary(emtrends(f, "~ 1", { var: "Days" })), r.trend, 3e-5);
  });
});
