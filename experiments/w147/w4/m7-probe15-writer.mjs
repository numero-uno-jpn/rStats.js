// Writes experiments/w147/w4/15-emtrends-polr-clmm.R with the data of fuzz1351-gaps-emm case 331 (clm ord ~ A * x) and
// a grouping S = s1..s6 in turn: emtrends of polr and clmm fits in the probability modes, and maxDegree 2 of clm
import { readFileSync, writeFileSync } from "node:fs";
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-emm.json", "utf8"));
const d = e.cases[331].input.data;
const q = (v) => [v].flat().map((x) => JSON.stringify(String(x))).join(", ");
const n = (v) => [v].flat().join(", ");
writeFileSync("experiments/w147/w4/15-emtrends-polr-clmm.R", `# 1.47.0 W4 probe 15: emtrends of polr and clmm fits (ord ~ A + x, clmm with (1 | S); polr fails on A * x here) in the modes latent,
# linear.predictor, cum.prob, exc.prob, prob, mean.class, and of the clm with max.degree = 2 in mean.class and cum.prob
# (the data of fuzz1351-gaps-emm case 331, S = s1..s6 in turn; written by m7-probe15-writer.mjs). Public calls only.
suppressPackageStartupMessages({ library(emmeans); library(ordinal); library(MASS) })
D <- data.frame(ord = c(${q(d.ord)}), A = c(${q(d.A)}), x = c(${n(d.x)}), stringsAsFactors = FALSE)
D$ord <- factor(D$ord, ordered = TRUE)
D$S <- paste0("s", (seq_len(nrow(D)) - 1) %% 6 + 1)
num <- function(v) paste0("[", paste(ifelse(is.na(v), "NaN", sprintf("%.17g", v)), collapse = ", "), "]")
fits <- list(polr = polr(ord ~ A + x, data = D, Hess = TRUE), clmm = clmm(ord ~ A + x + (1 | S), data = D), clm = clm(ord ~ A * x, data = D))
for (k in c("polr", "clmm")) for (m in c("latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class")) {
  r <- tryCatch({
    s <- as.data.frame(summary(emtrends(fits[[k]], ~ A, var = "x", mode = m)))
    cat(sprintf("%s %s trend: %s\\n%s %s SE: %s\\n", k, m, num(s$x.trend), k, m, num(s$SE)))
  }, error = function(e) cat(k, m, "ERROR", conditionMessage(e), "\\n"))
}
for (m in c("mean.class", "cum.prob")) {
  s <- as.data.frame(summary(emtrends(fits$clm, ~ A | degree, var = "x", mode = m, max.degree = 2)))
  cat(sprintf("clm2 %s trend: %s\\nclm2 %s SE: %s\\n", m, num(s$x.trend), m, num(s$SE)))
}
`);
