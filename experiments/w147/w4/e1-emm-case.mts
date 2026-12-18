// Prints R's record and rStats.js's of cases of experiments/fuzz1351-gaps-emm.json (the grid kinds and contrast,
// pairs, summary, confint, test), column by column: run.sh e1-emm-case.mts <case> ...
import { readFileSync } from "node:fs";
import { glm, lm } from "../../../src/entries/tests.js";
import { lmer } from "../../../src/entries/mixed.js";
import { clm } from "../../../src/entries/regression.js";
import { contrast, emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, pairs, refGrid } from "../../../src/entries/emmeans.js";
import { manova } from "../../../src/entries/multivariate.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-emm.json", "utf8"));
const nums = (v: unknown) => [v].flat().map((s) => (s === "NA" ? NaN : Number(s)));
const FACTORS = new Set(["A", "B", "N", "S", "ord"]);
const frame = (d: Any) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, FACTORS.has(k) ? [v].flat() : nums(v)]));
const camel = (o: Any) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase()), v]));
function fitOf(i: Any): Any {
  const d: Any = frame(i.data);
  const f = i.formula;
  return f.startsWith("cbind(") ? manova(f, d) : i.kind === "lm" ? lm(f, d) : i.kind === "poisson" ? glm(f, d, { family: "poisson" })
    : i.kind === "poissonArg" ? glm(f, d, { family: "poisson", offset: "o" }) : i.kind === "binomial" ? glm(f, d, { family: "binomial" })
    : i.kind === "clm" ? clm(f, d) : i.kind === "clmScaled" ? clm(f, d, { scale: "~ B" }) : lmer(f, d, { REML: true });
}
function gridOpts(o: Any): Any {
  const out: Any = { ...o };
  if (typeof o.covKeep === "string") out.covKeep = [o.covKeep];
  if (typeof o.nuisance === "string") out.nuisance = [o.nuisance];
  if (o.multNames !== undefined) { out.multName = o.multNames; delete out.multNames; }
  return out;
}
for (const idx of process.argv.slice(2).map(Number)) {
  const c = e.cases[idx];
  const o = gridOpts(camel(c.opts));
  console.log(`#${idx} ${c.fn} ${JSON.stringify(c.opts)} ${c.input.formula ?? ""} ${c.input.kind ?? ""}`);
  let s: Any;
  try {
    const kind = c.fn.split(".")[0];
    const lmAB = () => lm("y ~ A * B", frame(c.input.data) as Any);
    if (kind === "joint_tests") s = jointTests(fitOf(c.input), o);
    else if (kind === "emmeans") s = emmSummary(emmeans(fitOf(c.input), "A", o) as Any);
    else if (kind === "emtrends") s = emmSummary(emtrends(fitOf(c.input), "A", { var: "x", ...o }) as Any);
    else if (kind === "ref_grid") s = emmSummary(refGrid(fitOf(c.input), o));
    else if (kind === "contrast") s = emmSummary(contrast(emmeans(lmAB(), "~ A * B") as Any, "pairwise", o));
    else if (kind === "pairs") s = emmSummary(pairs(emmeans(lmAB(), "~ A * B") as Any, o));
    else {
      const g = emmeans(lmAB(), "~ A | B") as Any;
      s = kind === "summary" ? emmSummary(g, o) : kind === "confint" ? emmConfint(g, o) : emmTest(g, o);
    }
  } catch (err) {
    console.log("  rStats.js:", String(err));
  }
  const r = c.r.value;
  if (c.r.error) console.log("  R error:", c.r.error);
  if (r) console.log("  R cols", JSON.stringify(r.cols), "mesg", JSON.stringify(r.mesg ?? r.note));
  if (s) console.log("  JS cols", JSON.stringify(s.columns), "mesg", JSON.stringify(s.messages));
  const keys = new Set([...(r?.cols ?? []), ...(s?.columns ?? [])]);
  for (const k of keys) console.log(`   ${k}: R ${JSON.stringify(r?.[k] ?? null).slice(0, 160)}\n   ${" ".repeat(k.length)}  JS ${JSON.stringify(s?.data?.[k] ?? null).slice(0, 160)}`);
}
