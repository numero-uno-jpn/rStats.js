# 1.35.1 P3 (p3m): BUG-reg-15, after survprobe2 (a term of -200 where the row's probability is out of range): where
# the floor starts (finer z), whether it carries -log(scale), the log-time Jacobian and the row's weight.
# Run: cat experiments/check1351-p3m-survprobe3.R | Rscript --vanilla -   (x86_64 R, rstats-oracle-amd64:4.6.2)
suppressPackageStartupMessages(library(survival))
base <- c(-0.5, 0, 0.5)
term <- function(z, ev = 1, dist = "extreme", scale = 1, w = 1, logt = FALSE) {
  y0 <- base * scale; yt <- z * scale
  if (logt) { y0 <- exp(y0); yt <- exp(yt) }
  fit <- function(y, e, ww) survreg(Surv(y, e) ~ 1, dist = dist, scale = scale, init = 0, weights = ww, control = survreg.control(maxiter = 0))$loglik[2]
  fit(c(y0, yt), c(rep(1, 3), ev), c(rep(1, 3), w)) - fit(y0, rep(1, 3), rep(1, 3))
}
p <- function(...) cat(..., "\n")
for (z in c(5.5, 6, 6.3, 6.5, 6.55, 6.6, 6.65, 6.7, 7)) p("extreme exact z", z, format(term(z), digits = 17), "true", format(z - exp(z), digits = 17))
for (z in c(-150, -200, -250, -300, -400, -500, -600, -700, -740, -744, -745, -746, -750)) p("extreme exact z", z, format(term(z), digits = 17))
for (z in c(6, 6.5, 6.6, 6.7)) p("extreme right z", z, format(term(z, 0), digits = 17), "true", format(-exp(z), digits = 17))
for (z in c(-37, -38, -38.5, -38.6, -39, -39.5)) p("gaussian exact z", z, format(term(z, 1, "gaussian"), digits = 17))
for (z in c(37, 38, 38.5, 38.6, 39)) p("gaussian right z", z, format(term(z, 0, "gaussian"), digits = 17))
for (z in c(-740, -744, -745, -746, 740, 745, 746)) p("logistic exact z", z, format(term(z, 1, "logistic"), digits = 17))
p("extreme exact z 10 scale 0.01", format(term(10, 1, scale = 0.01), digits = 17), "log(0.01)", log(0.01))
p("extreme exact z 3 scale 0.01", format(term(3, 1, scale = 0.01), digits = 17), "true", format(3 - exp(3) - log(0.01), digits = 17))
p("extreme exact z 10 weight 3", format(term(10, 1, w = 3), digits = 17))
p("extreme right z 10 weight 3", format(term(10, 0, w = 3), digits = 17))
p("weibull exact z 10", format(term(10, 1, "weibull", logt = TRUE), digits = 17), "true", format(10 - exp(10) - 10, digits = 17))
p("weibull exact z 3", format(term(3, 1, "weibull", logt = TRUE), digits = 17), "true", format(3 - exp(3) - 3, digits = 17))
p("weibull exact z 10 scale 0.01", format(term(10, 1, "weibull", scale = 0.01, logt = TRUE), digits = 17))
p("weibull exact z -1000 scale 0.01", format(term(-1000, 1, "weibull", scale = 0.01, logt = TRUE), digits = 17))
p("lognormal exact z 40", format(term(40, 1, "lognormal", logt = TRUE), digits = 17))
