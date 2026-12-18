// Writes the probe experiments/w147/w4/05-glmer-criterion.R (run.sh m5-probe-writer.mts <file.R> <case> ...): lme4's own criterion at its estimates and at rStats.js's (a refit
// started there with one evaluation), for the glmer.w4 cases where rStats.js's -2 log L is not lower
import { glmer } from "../../../src/entries/mixed.js";
import { readFileSync, writeFileSync } from "node:fs";

const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-mixed.json", "utf8"));
const nums = (v: unknown) => [v].flat().map((s) => (s === "NA" ? NaN : Number(s)));
const frame = (d: any) => {
  const o: any = {};
  for (const [k, v] of Object.entries(d)) o[k] = k === "A" || k === "S" ? [v].flat() : nums(v);
  return o;
};
const rv = (v: number[]) => `c(${v.map((x) => (Number.isNaN(x) ? "NA" : x.toPrecision(17))).join(", ")})`;
const rs = (v: string[]) => `c(${v.map((x) => JSON.stringify(x)).join(", ")})`;
const [file, ...rest] = process.argv.slice(2);
const ids = rest.map(Number);
const DEV = 'getME(%FIT%, "devcomp")$cmp[["dev"]]';
const out: string[] = [
  "# 1.47.0 W4 probe: glmer.w4 cases of fuzz1351-gaps-mixed. lme4's own criterion (devcomp's dev) of a refit started at",
  "# lme4's estimates and at rStats.js's (written below from rStats.js's fit) with one evaluation of the optimiser",
  "# (maxeval = 1), as experiments/check1351-mpost-probe3.R. Public calls only.",
  "suppressPackageStartupMessages(library(lme4))",
  'GT <- glmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))',
  'G1 <- glmerControl(optimizer = "nloptwrap", optCtrl = list(maxeval = 1), calc.derivs = FALSE)',
];
for (const i of ids) {
  const c = e.cases[i];
  const o = c.opts;
  const fam = o.family ?? "binomial";
  const link = o.link;
  const opts: any = { family: fam, ...(link ? { link } : {}) };
  const d = frame(c.input.data);
  if (o.weights !== undefined) opts.weights = Array.isArray(o.weights) ? nums(o.weights) : o.weights;
  if (o.offset !== undefined) opts.offset = Array.isArray(o.offset) ? nums(o.offset) : o.offset;
  if (o.contrasts) opts.contrasts = o.contrasts;
  if (o.levels) opts.levels = o.levels;
  if (o.start) opts.start = Object.fromEntries(Object.entries(o.start).map(([k, v]) => [k, nums(v)]));
  let js: any;
  try {
    js = glmer(c.input.formula, d, opts);
  } catch (err) {
    out.push("", `# case ${i}: rStats.js ${String(err)}`);
  }
  const cols = Object.entries(d).map(([k, v]: [string, any]) => `${k} = ${typeof v[0] === "string" ? rs(v) : rv(v)}`);
  out.push("", `D <- data.frame(${cols.join(", ")}, stringsAsFactors = FALSE)`);
  if (o.levels) for (const [k, v] of Object.entries(o.levels)) out.push(`D$${k} <- factor(D$${k}, levels = ${rs([v].flat() as string[])})`);
  if (o.contrasts) for (const [k, v] of Object.entries(o.contrasts)) out.push(`D$${k} <- factor(D$${k}); contrasts(D$${k}) <- ${JSON.stringify(v)}`);
  const w = opts.weights === undefined ? "NULL" : typeof opts.weights === "string" ? `D$${opts.weights}` : rv(opts.weights);
  const off = opts.offset === undefined ? "NULL" : typeof opts.offset === "string" ? `D$${opts.offset}` : rv(opts.offset);
  const famCall = fam === "inverse.gaussian" ? "inverse.gaussian" : fam;
  out.push(`W <- ${w}`, `OFF <- ${off}`, `FAM <- ${famCall}(link = ${JSON.stringify(link ?? "logit")})`, `FM <- ${c.input.formula}`);
  const st = o.start ? `list(${Object.entries(o.start).map(([k, v]) => `${k} = ${rv(nums(v))}`).join(", ")})` : "NULL";
  out.push(`fit <- glmer(FM, data = D, family = FAM, weights = W, offset = OFF, control = GT, start = ${st})`);
  out.push(`dev <- function(p) suppressWarnings(${DEV.replace("%FIT%", "glmer(FM, data = D, family = FAM, weights = W, offset = OFF, control = G1, start = list(theta = p[1], fixef = p[-1]))")})`);
  out.push(`pR <- c(getME(fit, "theta"), fixef(fit))`);
  if (js === undefined) {
    out.push(`cat("case ${i} (${fam}/${link ?? "default"}): lme4's fit", sprintf("%.12g", ${DEV.replace("%FIT%", "fit")}), " theta", sprintf("%.8g", getME(fit, "theta")), " fixef", sprintf("%.8g", fixef(fit)), "\\n")`);
    continue;
  }
  out.push(`pJ <- ${rv([...js.theta, ...js.fixef])}`);
  out.push(`cat("case ${i} (${fam}/${link ?? "default"}): lme4's fit", sprintf("%.12g", ${DEV.replace("%FIT%", "fit")}), "; one evaluation at lme4's estimates", sprintf("%.12g", dev(pR)), " at rStats.js's", sprintf("%.12g", dev(pJ)), " difference (rStats.js - lme4)", sprintf("%.3g", dev(pJ) - dev(pR)), "\\n")`);
  out.push(`cat("   theta R", sprintf("%.8g", getME(fit, "theta")), " rStats.js", sprintf("%.8g", pJ[1]), "; -2 logLik R", sprintf("%.12g", -2 * as.numeric(logLik(fit))), " rStats.js ${(-2 * js.logLik).toPrecision(12)}\\n")`);
}
writeFileSync(file!, `${out.join("\n")}\n`);
