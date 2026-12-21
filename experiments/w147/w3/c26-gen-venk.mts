// W3 batch 2, UNRESOLVED-roc-5: writes 26-venkatraman-scaled.R: roc.test(method = "venkatraman") of cases 185 and 222
// of fuzz1351-tests-roc as recorded and with the predictors times 2^k (k bringing the largest |value| near 1)
import { writeFileSync } from "node:fs";
import { cases, nums, g17 } from "./fx.mts";
const cs = cases("fuzz1351-tests-roc");
const lines = [
  "# W3 batch 2, UNRESOLVED-roc-5 (written by c26-gen-venk.mts): Venkatraman's test of cases 185 and 222 of",
  "# fuzz1351-tests-roc (seeded as the experiment) as recorded and with the predictors times 2^k: the permutation",
  "# p-value should not depend on the units. Public calls only.",
  "suppressPackageStartupMessages(library(pROC))",
];
for (const i of [185, 222]) {
  const c = cs[i]!;
  const p1 = nums(c.input.predictor1), p2 = nums(c.input.predictor2);
  const big = Math.max(...[...p1, ...p2].filter(Number.isFinite).map(Math.abs));
  const k = -Math.floor(Math.log2(big));
  const o = { ...(c.opts as Record<string, unknown>) };
  const args = Object.entries(o).map(([key, v]) => `${key} = ${Array.isArray(v) ? `c(${v.join(", ")})` : typeof v === "string" ? JSON.stringify(v) : String(v).toUpperCase() === "TRUE" || String(v).toUpperCase() === "FALSE" ? String(v).toUpperCase() : String(v)}`).join(", ");
  lines.push(`y <- c(${nums(c.input.response).join(", ")})`, `p1 <- c(${p1.map(g17).join(", ").replace(/NaN/g, "NA")})`, `p2 <- c(${p2.map(g17).join(", ").replace(/NaN/g, "NA")})`);
  lines.push(`for (s in c(1, 2^${k})) { set.seed(${nums(c.input.seed)[0]}); t <- roc.test(y, p1 * s, p2 * s, quiet = TRUE, ${args}); cat("case ${i} times", s, ": statistic", sprintf("%.17g", t$statistic), "p", t$p.value, "\\n") }`);
}
writeFileSync("experiments/w147/w3/26-venkatraman-scaled.R", lines.join("\n") + "\n");
