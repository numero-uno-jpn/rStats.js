# 1.35.1 P3v: epi.ssequc's equality sample size against the normal formula 2 (z(alpha/2) + z(beta))^2 sigma^2 / D^2 per
# group (experiments/check1351-p3v-log.md). Run: Rscript --vanilla - < experiments/check1351-p3v-epiequc1.R
suppressPackageStartupMessages({ library(epiR); library(jsonlite) })
out <- list()
for (p in c(0.5, 0.8, 0.9)) for (s in c(1, 10)) for (r in c(1, 0.5, 2)) for (nf in c(TRUE, FALSE)) {
  z <- epi.ssequc(treat = 1, control = 0, sigma = s, delta = NA, n = NA, power = p, r = r, type = "equality", nfractional = nf, alpha = 0.05)
  out[[length(out) + 1]] <- list(power = p, sigma = s, r = r, nfractional = nf, n.total = z$n.total, n.treat = z$n.treat, n.control = z$n.control,
    formula = 2 * (qnorm(0.975) + qnorm(p))^2 * s^2)
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
