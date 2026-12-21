// W3 batch 2, UNRESOLVED-roc-2: writes 25-smooth-density-scaled.R: pROC's density smoothing of cases 34, 63, 65 of
// fuzz1351-tests-roc as recorded and with the data times 2^k (k bringing the largest |value| near 1)
import { writeFileSync } from "node:fs";
import { cases, nums, g17 } from "./fx.mts";
const cs = cases("fuzz1351-tests-roc");
const lines = [
  "# W3 batch 2, UNRESOLVED-roc-2 (written by c24-gen-smooth.mts): pROC's smooth(method = \"density\") of cases 34, 63, 65",
  "# of fuzz1351-tests-roc as recorded and with the controls and cases times 2^k (exact): the sensitivities and",
  "# specificities should not depend on the units. Public calls only.",
  "suppressPackageStartupMessages(library(pROC))",
  "g <- function(x) paste(sprintf(\"%.10g\", x), collapse = \" \")",
];
for (const i of [34, 63, 65]) {
  const c = cs[i]!;
  const ctl = nums(c.input.controls), cas = nums(c.input.cases);
  const big = Math.max(...[...ctl, ...cas].map(Math.abs));
  const k = -Math.floor(Math.log2(big));
  const o = c.opts as Record<string, unknown>;
  const args = Object.entries(o).map(([key, v]) => `${key} = ${typeof v === "string" ? JSON.stringify(v) : String(v)}`).join(", ");
  lines.push(`ctl <- c(${ctl.map(g17).join(", ")})`, `cas <- c(${cas.map(g17).join(", ")})`);
  lines.push(`for (s in c(1, 2^${k})) { r <- roc(controls = ctl * s, cases = cas * s, quiet = TRUE); sm <- smooth(r, ${args}); n <- length(sm$sensitivities); j <- unique(round(seq(1, n, length.out = 12))); cat("case ${i} times", s, ": se", g(sm$sensitivities[j]), "\\n  sp", g(sm$specificities[j]), "\\n") }`);
}
writeFileSync("experiments/w147/w3/25-smooth-density-scaled.R", lines.join("\n") + "\n");
