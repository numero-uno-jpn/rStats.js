// W3 batch 2, UNRESOLVED-Ctd-1: writes 29-timeroc-units.R: timeROC with the Cox or Aalen weights of cases 5, 36
// (markers 1e8 + small), 45 (near 1e-300) and 41 (near 1e294) of fuzz1351-tests-Ctdroc, as recorded and with the
// marker less 1e8 or times 2^k; and prints rStats.js's AUC and survProb for the recorded case
import { writeFileSync } from "node:fs";
import { cases, nums, g17 } from "./fx.mts";
import { timeROC } from "../../../src/entries/tests.js";
const cs = cases("fuzz1351-tests-Ctdroc");
const L = [
  "# W3 batch 2, UNRESOLVED-Ctd-1 (written by c33-gen-td.mts): timeROC with the Cox or Aalen weights of cases 5, 36, 45, 41",
  "# of fuzz1351-tests-Ctdroc as recorded and with the marker less 1e8 (offset) or times 2^k (near 1e+-300): the",
  "# censoring model's fit should not depend on the marker's units. Public calls only.",
  "suppressPackageStartupMessages({ library(survival); library(timeROC) })",
  "g <- function(x) paste(sprintf('%.8g', x), collapse = ' ')",
  "w <- function(expr) withCallingHandlers(tryCatch(expr, error = function(e) { cat('  error:', conditionMessage(e), '\\n'); NULL }), warning = function(w) { cat('  warning:', conditionMessage(w), '\\n'); invokeRestart('muffleWarning') })",
];
for (const i of [5, 36, 45, 41]) {
  const c = cs[i]!;
  const o = c.opts as Record<string, unknown>;
  const m = nums(c.input.marker);
  const fin = m.filter(Number.isFinite);
  const offset = (c.axes ?? []).includes("offset");
  const k = -Math.floor(Math.log2(Math.max(...fin.map(Math.abs))));
  const args = Object.entries(o).map(([key, v]) => `${key} = ${Array.isArray(v) ? `c(${(v as unknown[]).map(Number).join(", ")})` : typeof v === "boolean" ? String(v).toUpperCase() : typeof v === "string" ? JSON.stringify(v) : String(v)}`).join(", ");
  const om = o.other_markers !== undefined ? `, other_markers = matrix(c(${nums(o.other_markers).join(", ")}), ncol = 1)` : "";
  const args2 = args.replace(/, ?other_markers = c\([^)]*\)/, "").replace(/^other_markers = c\([^)]*\), ?/, "");
  L.push(`T <- c(${nums(c.input.T).join(", ")}); delta <- c(${nums(c.input.delta).join(", ")}); mk <- c(${m.map((v) => (Number.isNaN(v) ? "NA" : g17(v))).join(", ")})`);
  for (const [lab, expr] of [["as recorded", "mk"], offset ? ["less 1e8", "mk - 1e8"] : [`times 2^${k}`, `mk * 2^${k}`]]) {
    L.push(`cat("case ${i} ${lab}:\\n"); r <- w(timeROC(T = T, delta = delta, marker = ${expr}, ${args2}${om}${o.cause === undefined ? ", cause = 1" : ""})); if (!is.null(r)) cat("  AUC", g(if (is.null(r$AUC)) r$AUC_1 else r$AUC), " survProb", g(r$survProb), "\\n")`);
  }
  try {
    const { other_markers: om2, ROC, times, ...rest } = o;
    const f = timeROC(nums(c.input.T), nums(c.input.delta), m, { ...rest, times: nums(times), ...(om2 === undefined ? {} : { otherMarkers: nums(om2).map((v) => [v]) }), ...(ROC === undefined ? {} : { roc: ROC }) } as never) as unknown as { auc?: number[]; auc1?: number[]; survProb: number[] };
    console.log(`case ${i} rStats.js: AUC`, (f.auc ?? f.auc1)?.map((v) => v.toPrecision(8)).join(" "), " survProb", f.survProb.map((v) => v.toPrecision(8)).join(" "));
  } catch (e) { console.log(`case ${i} rStats.js:`, (e as Error).message); }
}
writeFileSync("experiments/w147/w3/29-timeroc-units.R", L.join("\n") + "\n");
