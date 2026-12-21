# 1.35.1 P3 clmm probe 3: do R's clmm and clm take the same latent distribution for the links loglog and cloglog?
# The data of case 320 of fuzz1351-mixed-clmm. At a standard deviation near 0 a clmm's log-likelihood is clm's at the
# same coefficients; clmm's value is from one evaluation of its optimiser started there (control eval.max = 1,
# iter.max = 1), clm's from the links' distribution functions written here (cloglog F(z) = 1 - exp(-exp(z)), loglog
# F(z) = exp(-exp(-z)), as ?clm describes them) and from clm itself at its optimum. Public calls only.
suppressPackageStartupMessages(library(ordinal))
GD <- data.frame(r = factor(c("c1", "c1", "c2", "c4", "c3", "c2", "c1", "c2", "c3", "c4", "c4", "c2", "c3", "c3", "c4", "c2", "c1", "c4", "c3", "c1", "c1", "c1", "c3", "c2", "c2", "c4", "c3", "c4")), x = as.numeric(c("7.5979999999999999", "4.8959999999999999", "4.6070000000000002", "5.7469999999999999", "4.0309999999999997", "6.5529999999999999", "3.9529999999999998", "3.2789999999999999", "5.9059999999999997", "6.3479999999999999", "6.1740000000000004", "4.5599999999999996", "5.601", "5.1260000000000003", "5.9029999999999996", "3.6659999999999999", "6.4139999999999997", "5.9370000000000003", "6.0069999999999997", "3.694", "3.2599999999999998", "3.867", "5.4870000000000001", "7.0149999999999997", "6.0919999999999996", "7.6159999999999997", "9.8339999999999996", "9.4879999999999995")), S = c("s01", "s01", "s01", "s02", "s02", "s02", "s03", "s03", "s03", "s03", "s03", "s03", "s04", "s04", "s04", "s04", "s04", "s04", "s04", "s04", "s05", "s05", "s05", "s05", "s05", "s05", "s05", "s05"))
Fs <- list(cloglog = function(z) 1 - exp(-exp(z)), loglog = function(z) exp(-exp(-z)), logit = plogis, probit = pnorm)
ll0 <- function(link, th, b) {
  F <- Fs[[link]]; eta <- b * GD$x; y <- as.integer(GD$r)
  sum(log(vapply(seq_along(y), function(i) (if (y[i] > length(th)) 1 else F(th[y[i]] - eta[i])) - (if (y[i] == 1) 0 else F(th[y[i] - 1] - eta[i])), 0)))
}
co <- c(1.2, 2.0, 2.9, 0.3)
for (link in names(Fs)) {
  m <- suppressWarnings(clmm(r ~ x + (1 | S), data = GD, link = link, start = c(co, log(1e-4)), control = clmm.control(eval.max = 1, iter.max = 1)))
  g <- clm(r ~ x, data = GD, link = link)
  cat(sprintf("%-8s clmm at sd 1e-4: %.8f   the formula at the same coefficients: %.8f   clm's maximum: %.8f  at %s; the formula there: %.8f\n",
    link, logLik(m), ll0(link, co[1:3], co[4]), logLik(g), paste(sprintf("%.5f", coef(g)), collapse = " "), ll0(link, coef(g)[1:3], coef(g)[4])))
}
