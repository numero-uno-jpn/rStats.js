# 1.47.0 W4 probe 15: emtrends of polr and clmm fits (ord ~ A + x, clmm with (1 | S); polr fails on A * x here) in the modes latent,
# linear.predictor, cum.prob, exc.prob, prob, mean.class, and of the clm with max.degree = 2 in mean.class and cum.prob
# (the data of fuzz1351-gaps-emm case 331, S = s1..s6 in turn; written by m7-probe15-writer.mjs). Public calls only.
suppressPackageStartupMessages({ library(emmeans); library(ordinal); library(MASS) })
D <- data.frame(ord = c("c1", "c2", "c3", "c4", "c2", "c4", "c3", "c2", "c3", "c3", "c2", "c2", "c1", "c2", "c3", "c3", "c2", "c2", "c4", "c3", "c3", "c1", "c3", "c3"), A = c("a1", "a2", "a3", "a1", "a2", "a3", "a3", "a1", "a2", "a2", "a3", "a2", "a3", "a2", "a2", "a2", "a2", "a2", "a1", "a2", "a2", "a3", "a2", "a2"), x = c(4.931, 3.77, 3.863, 5.1150000000000002, 1.353, 1.2030000000000001, 3.7610000000000001, 3.3679999999999999, 3.6379999999999999, 5.3200000000000003, 10.521000000000001, 4.7240000000000002, 9.6560000000000006, 1.978, 7.633, 6.25, 5.6600000000000001, 7.3049999999999997, 6.1529999999999996, 4.9720000000000004, 7.8639999999999999, 3.718, 5.2670000000000003, 6.4710000000000001), stringsAsFactors = FALSE)
D$ord <- factor(D$ord, ordered = TRUE)
D$S <- paste0("s", (seq_len(nrow(D)) - 1) %% 6 + 1)
num <- function(v) paste0("[", paste(ifelse(is.na(v), "NaN", sprintf("%.17g", v)), collapse = ", "), "]")
fits <- list(polr = polr(ord ~ A + x, data = D, Hess = TRUE), clmm = clmm(ord ~ A + x + (1 | S), data = D), clm = clm(ord ~ A * x, data = D))
for (k in c("polr", "clmm")) for (m in c("latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class")) {
  r <- tryCatch({
    s <- as.data.frame(summary(emtrends(fits[[k]], ~ A, var = "x", mode = m)))
    cat(sprintf("%s %s trend: %s\n%s %s SE: %s\n", k, m, num(s$x.trend), k, m, num(s$SE)))
  }, error = function(e) cat(k, m, "ERROR", conditionMessage(e), "\n"))
}
for (m in c("mean.class", "cum.prob")) {
  s <- as.data.frame(summary(emtrends(fits$clm, ~ A | degree, var = "x", mode = m, max.degree = 2)))
  cat(sprintf("clm2 %s trend: %s\nclm2 %s SE: %s\n", m, num(s$x.trend), m, num(s$SE)))
}
