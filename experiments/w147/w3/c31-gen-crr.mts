// W3 batch 2, surv-1 / surv-6: writes 28e-crr-cases.R: crr of cases 305, 333, 358 of fuzz1351-tests-surv as recorded
// and with the times shifted (less their smallest nonzero value's integer part) or scaled by 2^k, with the zeros at
// 1e-7 of the smallest positive time
import { writeFileSync } from "node:fs";
import { cases, nums, g17 } from "./fx.mts";
const cs = cases("fuzz1351-tests-surv");
const L = [
  "# W3 batch 2, surv-1 / surv-6 (written by c31-gen-crr.mts): crr of cases 305, 333, 358 of fuzz1351-tests-surv as",
  "# recorded, with the times shifted or scaled (305: less 1e8; 333, 358: times 2^k), and with the zero times moved to",
  "# a tenth of the smallest positive time. Public calls only.",
  "suppressPackageStartupMessages(library(cmprsk))",
  "g <- function(x) paste(sprintf('%.10g', x), collapse = ' ')",
];
for (const i of [305, 333, 358]) {
  const c = cs[i]!;
  const o = c.opts as Record<string, unknown>;
  const ft = nums(c.input.ftime);
  const x = (c.input.cov1 as string[][]).map((r) => r.map(Number));
  const args = Object.entries(o).filter(([k]) => k !== "confLevel").map(([k, v]) => `${k} = ${Array.isArray(v) ? `c(${v.join(", ")})` : typeof v === "boolean" ? String(v).toUpperCase() : String(v)}`).join(", ");
  L.push(`ft <- c(${ft.map((v) => (Number.isNaN(v) ? "NA" : g17(v))).join(", ")})`, `fs <- c(${nums(c.input.fstatus).join(", ")})`, `x <- rbind(${x.map((r) => `c(${r.join(", ")})`).join(", ")})`);
  const pos = ft.filter((v) => v > 0);
  const big = Math.max(...pos), small = Math.min(...pos);
  const k = -Math.floor(Math.log2(big));
  const variants = [["as recorded", "ft"], i === 305 ? ["less 1e8", "ft - 1e8"] : [`times 2^${k}`, `ft * 2^${k}`], ["zeros at a tenth of the smallest", `ifelse(ft == 0, ${g17(small / 10)}, ft)`], ["zeros moved, times 2^k", `ifelse(ft == 0, ${g17(small / 10)}, ft) * 2^${k}`]];
  for (const [lab, expr] of variants) {
    L.push(`f <- NULL; invisible(capture.output(f <- crr(${expr}, fs, x, ${args}))); cat("case ${i} ${lab}: coef", g(f$coef), "loglik", g(f$loglik), if (!is.null(f$var)) paste("var", g(f$var)) else "", "\\n")`);
  }
}
writeFileSync("experiments/w147/w3/28e-crr-cases.R", L.join("\n") + "\n");
