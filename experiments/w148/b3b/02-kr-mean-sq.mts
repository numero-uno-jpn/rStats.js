// B3b: lmerTest's KR anova Sum Sq vs rStats.js's (F sigma^2): is R's the unscaled Wald statistic times sigma^2?
import { readFileSync } from "node:fs";
import { lmer, lmerAnova } from "../../../src/entries/mixed.ts";
import { kenwardRoger } from "../../../src/models/kenwardRoger.ts";
for (const f of process.argv.slice(2)) {
  const c = JSON.parse(readFileSync(f, "utf8"));
  const d: Record<string, unknown[]> = {};
  for (const [k, v] of Object.entries(c.input.data)) d[k] = ["A", "S"].includes(k) ? (v as string[]) : (v as string[]).map((s) => (s === "NA" ? NaN : Number(s)));
  const fit = lmer(c.input.formula, d as never, { REML: c.input.REML });
  const a = lmerAnova(fit, { ddf: "Kenward-Roger" });
  const kr = kenwardRoger(fit);
  console.log(f, "terms", a.terms, "js SumSq", a.sumSq, "F", a.F, "sigma2", fit.sigma ** 2, "R SumSq", c.r.value["Sum Sq"]);
  // the L of each term: rows of the identity for its columns (Type III here: R's default)
  const names = fit.fixefNames;
  for (const [t, cols] of [["x", ["x"]], ["A", names.filter((n) => /^A[^:]*$/.test(n))], ["x:A", names.filter((n) => n.startsWith("x:A"))]] as const) {
    const L = (cols as string[]).map((cn) => names.map((n) => (n === cn ? 1 : 0)));
    if (L.length === 0) continue;
    console.log("  ", t, "scaling", kr.fScaling(L));
  }
}
