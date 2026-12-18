// Writes experiments/w147/w4/13-emtrends-clm-scale.R with the data of fuzz1351-gaps-emm case 361 (a clm with a scale
// model ~ B, mode mean.class: R's trends -22.7, 32.4, -28.2)
import { readFileSync, writeFileSync } from "node:fs";
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-emm.json", "utf8"));
const k = Number(process.argv[2] ?? 361);
const c = e.cases[k];
const d = c.input.data;
const q = (v) => [v].flat().map((x) => JSON.stringify(String(x))).join(", ");
const n = (v) => [v].flat().join(", ");
const head = `# 1.47.0 W4 probe 13: emtrends of a clm with a scale model (scale = ~ B) in each mode, against the difference quotient
# of R's own emmeans at x0 and x0 + h (at = list(x = ...)), by A * B (no averaging over B) and by A; and the variables
# and notes of the reference grids. The data of fuzz1351-gaps-emm case 361 (written by m6-probe13-writer.mjs).
# Public calls only.
`;
const body = `suppressPackageStartupMessages({ library(emmeans); library(ordinal) })
D <- data.frame(ord = c(${q(d.ord)}), A = c(${q(d.A)}), B = c(${q(d.B)}), x = c(${n(d.x)}), stringsAsFactors = FALSE)
D$ord <- factor(D$ord, ordered = TRUE)
fit <- clm(ord ~ A * x, scale = ~ B, data = D)
fit0 <- clm(ord ~ A * x, data = D)
x0 <- mean(D$x)
h <- 0.001 * diff(range(D$x))
cat("x0", format(x0, digits = 17), "h", format(h, digits = 17), "\\n")
est <- function(g) { s <- as.data.frame(summary(g)); s[[which(names(s) %in% c("emmean", "prediction", "mean.class", "cumprob", "cum.prob", "exc.prob", "prob", "x.trend", "estimate"))[1]]] }
for (f in list(list("scaled", fit), list("plain", fit0))) for (m in c("latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class")) for (sp in c("A", "A*B")) {
  ff <- f[[2]]
  specs <- if (sp == "A") ~ A else ~ A * B
  r <- tryCatch({
    et <- emtrends(ff, specs, var = "x", mode = m)
    s <- summary(et)
    e0 <- emmeans(ff, specs, mode = m, at = list(x = x0))
    e1 <- emmeans(ff, specs, mode = m, at = list(x = x0 + h))
    fd <- (est(e1) - est(e0)) / h
    cat(sprintf("%-6s %-16s %-4s trend: %s\\n", f[[1]], m, sp, paste(format(s[[grep("trend", names(s))]], digits = 7), collapse = " ")))
    cat(sprintf("%-6s %-16s %-4s SE:    %s\\n", f[[1]], m, sp, paste(format(s$SE, digits = 7), collapse = " ")))
    cat(sprintf("%-6s %-16s %-4s FD:    %s\\n", f[[1]], m, sp, paste(format(fd, digits = 7), collapse = " ")))
    cat(sprintf("%-6s %-16s %-4s mesg:  %s\\n", f[[1]], m, sp, paste(attr(s, "mesg"), collapse = " | ")))
    cat(sprintf("%-6s %-16s %-4s cols:  %s\\n", f[[1]], m, sp, paste(names(s), collapse = " ")))
  }, error = function(e) cat(sprintf("%-6s %-16s %-4s ERROR %s\\n", f[[1]], m, sp, conditionMessage(e))))
}
rg <- ref_grid(fit, mode = "mean.class")
cat("ref_grid scaled mean.class levels:\\n"); print(rg@levels)
rg2 <- ref_grid(fit)
cat("ref_grid scaled latent levels:\\n"); print(rg2@levels)
print(summary(rg2))
`;
writeFileSync(k === 361 ? "experiments/w147/w4/13-emtrends-clm-scale.R" : `experiments/w147/w4/13b-emtrends-clm-scale-${k}.R`, head.replace("case 361", `case ${k}`) + body);
