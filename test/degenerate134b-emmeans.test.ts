// Estimated marginal means on degenerate data against R (1.34.0, X3b; experiments/degenerate134b-emmeans.R,
// experiments/check134-X3b-log.md): a level with one observation, an empty cell (non-estimable means), a saturated
// fit, an exact fit, a constant covariate, a factor of one level, two-level poly and eff contrasts, emtrends with a
// trend not estimable, jointTests without residual df, separated glm data, lmer (Kenward-Roger df and vcovAdj).
import { describe, it } from "vitest";
import { glm, lm } from "../src/index.js";
import { lmer } from "../src/entries/mixed.js";
import { contrast, emmeans, emmSummary, emtrends, jointTests, kenwardRoger, pairs, type EmmSummary } from "../src/entries/emmeans.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134b-emmeans";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
/** The numeric columns of a summary (R's names), with the grid's warnings. */
const tab = (s: EmmSummary): Fields => {
  const o: Fields = { warnings: s.warnings };
  for (const c of s.columns) if (s.data[c]!.every((v) => typeof v === "number")) o[c] = s.data[c];
  return o;
};
const G = ["a", "a", "a", "b", "b", "b", "c", "c"];
const H = ["u", "v", "u", "v", "u", "v", "u", "u"];
const x = [1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 1.0, 2.2];
const y = [3.1, 4.0, 5.2, 6.1, 6.8, 8.2, 2.9, 3.6];
const d = { G, H, x, y };
const G1 = ["a", "a", "a", "b", "b", "b", "b", "c"];
const SAT = { G: ["a", "b", "c"], y: [1, 2, 4] };
const EXACT = { G, y: [1, 1, 1, 2, 2, 2, 4, 4] };
const ONE = { G: new Array<string>(8).fill("a"), y, x };

add("lm.one_obs", () => tab(emmSummary(emmeans(lm("y ~ G", { G: G1, y }), "G"))));
add("lm.one_obs_pairs", () => tab(emmSummary(pairs(emmeans(lm("y ~ G", { G: G1, y }), "G")))));
add("lm.empty_cell", () => tab(emmSummary(emmeans(lm("y ~ G * H", d), "~ G * H"))));
add("lm.empty_cell_g", () => tab(emmSummary(emmeans(lm("y ~ G * H", d), "G"))));
add("lm.empty_cell_pairs", () => tab(emmSummary(pairs(emmeans(lm("y ~ G * H", d), "~ H | G")))));
add("lm.saturated", () => tab(emmSummary(emmeans(lm("y ~ G", SAT), "G"))));
add("lm.saturated_pairs", () => tab(emmSummary(pairs(emmeans(lm("y ~ G", SAT), "G")))));
add("lm.exact", () => tab(emmSummary(emmeans(lm("y ~ G", EXACT), "G"))));
add("lm.exact_pairs", () => tab(emmSummary(pairs(emmeans(lm("y ~ G", EXACT), "G")))));
add("lm.const_cov", () => tab(emmSummary(emmeans(lm("y ~ G + z", { G, y, z: new Array<number>(8).fill(2) }), "G"))));
add("lm.one_level", () => tab(emmSummary(emmeans(lm("y ~ G + x", ONE), "G"))));
add("lm.one_level_pairs", () => tab(emmSummary(pairs(emmeans(lm("y ~ G + x", ONE), "G")))));
add("lm.poly2", () => tab(emmSummary(contrast(emmeans(lm("y ~ H", d), "H"), "poly"))));
add("lm.eff_two", () => tab(emmSummary(contrast(emmeans(lm("y ~ H", d), "H"), "eff"))));

add("emtrends.ordinary", () => tab(emmSummary(emtrends(lm("y ~ G * x", d), "G", { var: "x" }))), { tol: 1e-5 });
add("emtrends.const_within", () => tab(emmSummary(emtrends(lm("y ~ G * x", { G, y, x: [1, 2, 3, 1, 2, 3, 5, 5] }), "G", { var: "x" }))), { tol: 1e-5 });
add("emtrends.exact", () => tab(emmSummary(emtrends(lm("y ~ G * x", { G, x, y: x.map((v) => 1 + 2 * v) }), "G", { var: "x" }))), { tol: 1e-5 });

// (R's joint_tests table has F.ratio rounded to 3 decimals; its p-values are from the unrounded F)
const F3 = { fieldTol: { "F.ratio": 1e-3 } };
add("joint.ordinary", () => tab(jointTests(lm("y ~ G + H", d))), F3);
add("joint.saturated", () => tab(jointTests(lm("y ~ G", SAT))), F3);
add("joint.empty_cell", () => tab(jointTests(lm("y ~ G * H", d))), F3);
add("joint.exact", () => tab(jointTests(lm("y ~ G", EXACT))), F3);

const KB = [0, 0, 0, 1, 1, 1, 0, 1];
add("glm.sep", () => tab(emmSummary(emmeans(glm("k ~ G", { G, k: KB }, { family: "binomial" }), "G"))), { tol: 1e-4 });
add("glm.sep_response", () => tab(emmSummary(emmeans(glm("k ~ G", { G, k: KB }, { family: "binomial" }), "G", { type: "response" }))), { tol: 1e-4 });
add("glm.zero_counts", () => tab(emmSummary(emmeans(glm("k ~ G", { G, k: [0, 0, 0, 2, 3, 1, 4, 2] }, { family: "poisson" }), "G"))), { tol: 1e-4 });

const G4 = ["p", "p", "q", "q", "r", "r", "s", "s"];
const YS = [3.1, 4.0, 5.2, 6.1, 6.8, 8.2, 2.9, 3.6];
const B = ["m", "m", "m", "m", "n", "n", "n", "n"];
const Y8 = [1, 2, 3, 4, 5, 6, 7, 8];
add("lmer.singular", () => tab(emmSummary(emmeans(lmer("y ~ H + (1 | g)", { y: Y8, H, g: G4 }), "H"))), { tol: 1e-5 });
add("lmer.singular_vcov", () => ({ vcovAdj: kenwardRoger(lmer("y ~ H + (1 | g)", { y: Y8, H, g: G4 })).vcovAdj.flat(), warnings: [] }), { tol: 1e-5 });
add("lmer.ordinary", () => tab(emmSummary(emmeans(lmer("y ~ H + (1 | g)", { y: YS, H, g: G4 }), "H"))), { tol: 1e-5 });
add("lmer.ordinary_vcov", () => ({ vcovAdj: kenwardRoger(lmer("y ~ H + (1 | g)", { y: YS, H, g: G4 })).vcovAdj.flat(), warnings: [] }), { tol: 1e-5 });
add("lmer.between", () => tab(emmSummary(emmeans(lmer("y ~ B + (1 | g)", { y: YS, B, g: G4 }), "B"))), { tol: 1e-5 });
add("lmer.between_pairs", () => tab(emmSummary(pairs(emmeans(lmer("y ~ B + (1 | g)", { y: YS, B, g: G4 }), "B")))), { tol: 1e-5 });

const RESIDUE = "an exact fit: the t and F statistics are ratios of rounding residue (R's standard errors 1e-16, rStats.js's 1e-32; X3's proposal P1)";
const SEPARATION = "separated data: rStats.js's glm adds its warning that the linear predictor was still changing (D0104); the means agree";
const KNOWN: Record<string, string> = {
  "lm.saturated":
    "no residual df: the intervals are NaN in both; R's qt with 0 df warns \"NaNs produced\", rStats.js does not (as X3's proposal P2 for confint)",
  "lm.exact_pairs": RESIDUE,
  "joint.exact": RESIDUE,
  "joint.empty_cell": "an empty cell: R's \"(confounded)\" row (df1 2) is computed from rounded F values (D1047; rStats.js has the row from 1.35.0); the rows of the terms agree",
  "glm.sep": SEPARATION,
  "glm.sep_response": SEPARATION,
  "glm.zero_counts": SEPARATION,
};

describe("estimated marginal means on degenerate data against R (experiments/degenerate134b-emmeans.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
